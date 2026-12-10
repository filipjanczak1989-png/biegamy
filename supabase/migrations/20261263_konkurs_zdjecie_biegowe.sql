-- 20261263_konkurs_zdjecie_biegowe.sql — konkurs „Najlepsze zdjęcie biegowe 2026” w Społeczności (decyzje Filipa 10.12.2026).
--
-- Zasady:
--   * jedno zdjęcie na osobę (zgłoszenie = wpis ze zdjęciem po moderacji); podmiana = zgłoszenie innego wpisu, stare zgłoszenie znika razem z jego brawami (głosy podmienionego zdjęcia zerują się);
--   * zgłaszając, autor zgadza się na pokazanie TEGO JEDNEGO zdjęcia zalogowanym, także gdy profil jest prywatny (profil publiczny nie jest wymagany);
--   * głosem jest brawo (spolecznosc_brawa, klucz p:<id wpisu>): jedno na osobę i zdjęcie, bez własnego (ograniczenia tabeli); do wyniku liczą się tylko brawa od kont z potwierdzonym
--     mailem (auth.users.email_confirmed_at) ORAZ z co najmniej jednym treningiem (dystans co najmniej 1 km, nie odpoczynek, nie wpis odznaki: ta sama definicja co wpisy_uprawnienia_dla),
--     oddane do końca konkursu, bez par zablokowanych, tylko dla wpisu nie ukrytego i ze zdjęciem zatwierdzonym;
--   * konkurs trwa do 31.12.2026 23:59 (Europe/Warsaw); po terminie brawa na zgłoszeniach są zamrożone (spolecznosc_brawo odpowiada „zamkniete”), wynik liczy konkurs_wynik;
--   * nagrody: publiczności (z brawa) i wybór trenerów (moderator wskazuje jedno zgłoszenie: konkurs_wybierz; wpis do moderacja_dziennik, rodzaj „konkurs”; moderator nie wybiera własnego zdjęcia);
--   * odznaka konkurs-zdjecie-2026 za zgłoszenie zdjęcia po moderacji, przyznawana tylko przez konkurs_zglos (na liście chronionych w achievements_chronione); zostaje, gdy autor sam wycofa wpis,
--     znika, gdy moderator usunie wpis (wpis_usun) albo zdejmie zdjęcie (wpis_zdjecie_zdejmij).
-- Start konkursu: wiersz konkursy ma start_at = NULL („nie rozpoczęty”); Filip startuje go jedną linią po włączeniu potwierdzania maila:
--   update public.konkursy set start_at = now() where slug = 'najlepsze-zdjecie-2026';
--   Zgłosić można wpis utworzony po start_at (stare wpisy z dużą liczbą braw nie wchodzą).
-- Zmieniane funkcje (6): spolecznosc_zdarzenie (zgłoszenie dostępne mimo profilu prywatnego i 7 dni), spolecznosc_brawo (zamrożenie po terminie, brak kasowania brawa zgłoszeń po 30 dniach),
--   wpis_zdjecie_widoczne (zdjęcie zgłoszenia czytelne dla zalogowanych), wpis_usun i wpis_zdjecie_zdejmij (wypadnięcie z konkursu i odznaka), achievements_chronione (konkurs-%).
--   Każda ma sprawdzaną treść (skrót md5 z bazy w chwili pisania) albo znacznik 20261263; inna treść = wyjątek i nic nie zmienione.
-- Nowe: tabele konkursy, konkurs_zgloszenia (RLS bez polityk i bez uprawnień), CHECK moderacja_dziennik rozszerzony o rodzaj „konkurs”, funkcje konkurs_zglos, konkurs_lista, konkurs_wynik,
--   konkurs_wybierz (EXECUTE tylko authenticated; wynik i wybór tylko dla moderatorów) oraz wewnętrzne konkurs_wpis_otwarty, konkurs_glosy, konkurs_zdejmij_zgloszenie (bez EXECUTE dla nikogo).
-- Front (karta zgłoszenia, lista konkursowa, komunikat „zamkniete”, grafika odznaki) nie jest w tej migracji.
-- Test po skutku (wycofana transakcja): tools/konkurs-test.sh (przed wdrożeniem z KON_Z_MIGRACJA=1).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-konkurs/supabase/migrations/20261263_konkurs_zdjecie_biegowe.sql" ; echo "kod: $?"
-- Wycofanie: 20261263_WYCOFANIE_konkurs_zdjecie_biegowe.sql (odmawia, gdy są zgłoszenia albo wpisy dziennika rodzaju „konkurs”; odznaki zostają).

begin;

do $$
declare r record;
begin
  if to_regclass('public.wpisy') is null or to_regclass('public.spolecznosc_brawa') is null or to_regclass('public.moderacja_dziennik') is null
     or to_regclass('public.achievements') is null or to_regprocedure('public.wpisy_moderator_dla(uuid)') is null or to_regprocedure('public.spolecznosc_zablokowani(uuid)') is null then
    raise exception '20261263: brak wpisów, braw, dziennika moderacji, odznak albo funkcji moderatora (20261257); nic nie zmienione';
  end if;
  if to_regclass('public.konkursy') is not null and not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'konkursy' and column_name = 'koniec_at') then
    raise exception '20261263: tabela konkursy istnieje w innym kształcie; nic nie zmienione';
  end if;
  for r in select * from (values
    ('public.achievements_chronione()', '4fd5e01961b316b5272e07c606d420dd'),
    ('public.spolecznosc_zdarzenie(text)', '125b7bbe91823764893e26c147348dd9'),
    ('public.spolecznosc_brawo(text)', '8f84420ff069a2a22862f49942ccc50f'),
    ('public.wpis_zdjecie_widoczne(text)', 'd05f176fa9dc60b1ee043d79941990bf'),
    ('public.wpis_usun(uuid,text)', 'c069ff29a7a4976fc3ed8998fd07d1ae'),
    ('public.wpis_zdjecie_zdejmij(uuid)', '07e1981d09740616d222d6c45cbfb104')
  ) as v(sygnatura, skrot)
  loop
    if to_regprocedure(r.sygnatura) is null then raise exception '20261263: brak funkcji %; nic nie zmienione', r.sygnatura; end if;
    if md5(pg_get_functiondef(r.sygnatura::regprocedure)) is distinct from r.skrot and pg_get_functiondef(r.sygnatura::regprocedure) not like '%20261263%' then
      raise exception '20261263: % w nieznanej wersji (md5 %): nic nie zmienione', r.sygnatura, md5(pg_get_functiondef(r.sygnatura::regprocedure));
    end if;
  end loop;
end $$;

create temp table if not exists _konkurs_komunikat (komunikat text) on commit drop;
truncate _konkurs_komunikat;
insert into _konkurs_komunikat values ('konkurs najlepsze-zdjecie-2026: tabele konkursy i konkurs_zgloszenia, 4 funkcje publiczne, 3 wewnętrzne, 6 funkcji zmienionych, odznaka konkurs-zdjecie-2026; konkurs nie rozpoczęty (start_at null)');

-- 1. tabele
create table if not exists public.konkursy (
  slug text primary key check (slug ~ '^[a-z0-9][a-z0-9-]{2,60}$'),
  tytul text not null check (char_length(tytul) between 3 and 120),
  start_at timestamptz,
  koniec_at timestamptz not null,
  odznaka text not null check (odznaka ~ '^konkurs-[a-z0-9-]{2,60}$'),
  utworzono timestamptz not null default now(),
  check (start_at is null or start_at < koniec_at)
);
create table if not exists public.konkurs_zgloszenia (
  wpis_id uuid primary key references public.wpisy (id) on delete cascade,
  konkurs text not null references public.konkursy (slug) on delete cascade,
  athlete_id uuid not null references public.athletes (id) on delete cascade,
  zgoda_at timestamptz not null,
  zgloszono_at timestamptz not null default now(),
  wybor_trenera_at timestamptz,
  wybral_id uuid references public.athletes (id) on delete set null,
  unique (konkurs, athlete_id)
);
create unique index if not exists konkurs_zgloszenia_jeden_wybor on public.konkurs_zgloszenia (konkurs) where wybor_trenera_at is not null;
alter table public.konkursy enable row level security;
alter table public.konkurs_zgloszenia enable row level security;
revoke all on table public.konkursy, public.konkurs_zgloszenia from public, anon, authenticated, service_role;
comment on table public.konkursy is 'Konkursy Społeczności (20261263). Bez uprawnień i polityk dla przeglądarki i EF; dostęp tylko przez funkcje konkurs_*.';
comment on table public.konkurs_zgloszenia is 'Zgłoszenia do konkursu (20261263): wpis ze zdjęciem po moderacji, jedno na osobę i konkurs.';
insert into public.konkursy (slug, tytul, start_at, koniec_at, odznaka)
values ('najlepsze-zdjecie-2026', 'Najlepsze zdjęcie biegowe 2026', null, timestamptz '2026-12-31 23:59:59+01', 'konkurs-zdjecie-2026')
on conflict (slug) do nothing;

alter table public.moderacja_dziennik drop constraint if exists moderacja_dziennik_rodzaj_check;
alter table public.moderacja_dziennik add constraint moderacja_dziennik_rodzaj_check check (rodzaj = any (array['wpis'::text, 'komentarz'::text, 'konkurs'::text]));

-- 2. funkcje wewnętrzne (bez EXECUTE dla nikogo; wołają je funkcje security definer)
create or replace function public.konkurs_wpis_otwarty(p_wpis_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.konkurs_zgloszenia z
      join public.konkursy k on k.slug = z.konkurs
      join public.wpisy w on w.id = z.wpis_id
     where z.wpis_id = p_wpis_id and k.start_at is not null and now() >= k.start_at
       and now() <= k.koniec_at + interval '7 days'
       and w.ukryty_at is null and w.zdjecie_status = 'zatwierdzone');
$$;

create or replace function public.konkurs_glosy(p_konkurs text)
returns table (wpis_id uuid, athlete_id uuid, zgloszono_at timestamptz, glosy integer)
language sql
stable
security definer
set search_path = ''
as $$
  select z.wpis_id, z.athlete_id, z.zgloszono_at,
         (select count(*)::integer
            from public.spolecznosc_brawa b
            join public.athletes ga on ga.id = b.kto
            join auth.users u on u.id = ga.user_id
           where b.klucz = 'p:' || z.wpis_id::text
             and b.kto <> z.athlete_id
             and b.utworzono <= k.koniec_at
             and u.email_confirmed_at is not null
             and exists (select 1 from public.training_logs t
                          where t.athlete_id = b.kto and t.logged_at is not null and t.distance_km >= 1
                            and coalesce(btrim(t.training_type), '') <> 'odpoczynek'
                            and coalesce(t.training_type, '') not like '\_\_badge\_\_%')
             and not exists (select 1 from public.blokady bl
                              where (bl.blokujacy_id = b.kto and bl.zablokowany_id = z.athlete_id)
                                 or (bl.blokujacy_id = z.athlete_id and bl.zablokowany_id = b.kto))) as glosy
    from public.konkurs_zgloszenia z
    join public.konkursy k on k.slug = z.konkurs
    join public.wpisy w on w.id = z.wpis_id
   where z.konkurs = p_konkurs and w.ukryty_at is null and w.zdjecie_status = 'zatwierdzone';
$$;

create or replace function public.konkurs_zdejmij_zgloszenie(p_wpis_id uuid, p_odbierz_odznake boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare v_ath uuid; v_odz text;
begin
  select z.athlete_id, k.odznaka into v_ath, v_odz
    from public.konkurs_zgloszenia z join public.konkursy k on k.slug = z.konkurs
   where z.wpis_id = p_wpis_id;
  if v_ath is null then return; end if;
  delete from public.konkurs_zgloszenia z where z.wpis_id = p_wpis_id;
  if p_odbierz_odznake then
    delete from public.achievements a where a.athlete_id = v_ath and a.badge_id = v_odz;
  end if;
end $$;

-- 3. funkcje dla zalogowanych
create or replace function public.konkurs_zglos(p_wpis_id uuid, p_zgoda boolean, p_konkurs text default 'najlepsze-zdjecie-2026')
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare v_ja uuid; k public.konkursy%rowtype; w public.wpisy%rowtype; v_stary uuid;
begin
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  if v_ja is null then
    raise exception 'KONKURS_BRAK_KONTA: konto nie ma profilu zawodnika';
  end if;
  select * into k from public.konkursy c where c.slug = p_konkurs;
  if not found then
    raise exception 'KONKURS_NIE_ISTNIEJE: nie ma takiego konkursu';
  end if;
  if k.start_at is null or now() < k.start_at then
    raise exception 'KONKURS_NIE_ROZPOCZETY: konkurs jeszcze się nie zaczął';
  end if;
  if now() > k.koniec_at then
    raise exception 'KONKURS_ZAMKNIETY: konkurs się zakończył';
  end if;
  if p_zgoda is not true then
    raise exception 'KONKURS_BRAK_ZGODY: zgłoszenie wymaga zgody na pokazanie zdjęcia w konkursie';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('konkurs:' || p_konkurs || ':' || v_ja::text, 0));
  select * into w from public.wpisy x where x.id = p_wpis_id for update;
  if not found or w.athlete_id <> v_ja then
    raise exception 'KONKURS_WPIS_NIE_TWOJ: nie ma takiego wpisu albo nie jest Twój';
  end if;
  if w.zdjecie_status is distinct from 'zatwierdzone' or w.zdjecie_sciezka is null or w.ukryty_at is not null then
    raise exception 'KONKURS_WPIS_BEZ_ZDJECIA: do konkursu wchodzi wpis ze zdjęciem zatwierdzonym przez moderację';
  end if;
  if w.created_at < k.start_at then
    raise exception 'KONKURS_WPIS_ZA_STARY: do konkursu wchodzą wpisy dodane po starcie konkursu';
  end if;
  select z.wpis_id into v_stary from public.konkurs_zgloszenia z where z.konkurs = p_konkurs and z.athlete_id = v_ja;
  if v_stary = p_wpis_id then
    return jsonb_build_object('ok', true, 'podmiana', false, 'wpis_id', p_wpis_id);
  end if;
  if v_stary is not null then
    delete from public.konkurs_zgloszenia z where z.wpis_id = v_stary;
    delete from public.spolecznosc_brawa b where b.klucz = 'p:' || v_stary::text;
    delete from public.notifications n where n.type = 'brawa' and n.klucz = 'p:' || v_stary::text;
  end if;
  insert into public.konkurs_zgloszenia (wpis_id, konkurs, athlete_id, zgoda_at) values (p_wpis_id, p_konkurs, v_ja, now());
  insert into public.achievements (athlete_id, badge_id) values (v_ja, k.odznaka) on conflict (athlete_id, badge_id) do nothing;
  return jsonb_build_object('ok', true, 'podmiana', v_stary is not null, 'wpis_id', p_wpis_id);
end $$;

create or replace function public.konkurs_lista(p_konkurs text default 'najlepsze-zdjecie-2026')
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare v_ja uuid; k public.konkursy%rowtype; v_wpisy jsonb; v_moje uuid;
begin
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  if v_ja is null then
    raise exception 'KONKURS_BRAK_KONTA: konto nie ma profilu zawodnika';
  end if;
  select * into k from public.konkursy c where c.slug = p_konkurs;
  if not found then
    raise exception 'KONKURS_NIE_ISTNIEJE: nie ma takiego konkursu';
  end if;
  select z.wpis_id into v_moje from public.konkurs_zgloszenia z where z.konkurs = p_konkurs and z.athlete_id = v_ja;
  if k.start_at is null or now() < k.start_at then
    return jsonb_build_object('konkurs', p_konkurs, 'tytul', k.tytul, 'start_at', k.start_at, 'koniec_at', k.koniec_at, 'stan', 'nie_rozpoczety', 'moje_zgloszenie', null, 'wpisy', '[]'::jsonb);
  end if;
  select coalesce(jsonb_agg(x.o order by x.zgloszono_at desc), '[]'::jsonb) into v_wpisy
    from (select g.zgloszono_at,
                 jsonb_build_object('wpis_id', g.wpis_id, 'klucz', 'p:' || g.wpis_id::text, 'zdjecie_sciezka', w.zdjecie_sciezka, 'tresc', left(w.tresc, 280),
                   'utworzono', w.created_at, 'moje', g.athlete_id = v_ja,
                   'autor_nazwa', case when g.athlete_id = v_ja or a.is_public is true then left(a.full_name, 80) end,
                   'glosy', g.glosy,
                   'moje_brawo', exists (select 1 from public.spolecznosc_brawa b where b.kto = v_ja and b.klucz = 'p:' || g.wpis_id::text)) as o
            from public.konkurs_glosy(p_konkurs) g
            join public.wpisy w on w.id = g.wpis_id
            join public.athletes a on a.id = g.athlete_id
           where (g.athlete_id = v_ja or not (g.athlete_id = any (public.spolecznosc_zablokowani(v_ja))))
           order by g.zgloszono_at desc
           limit 500) x;
  return jsonb_build_object('konkurs', p_konkurs, 'tytul', k.tytul, 'start_at', k.start_at, 'koniec_at', k.koniec_at,
                            'stan', case when now() > k.koniec_at then 'zakonczony' else 'trwa' end,
                            'moje_zgloszenie', v_moje, 'wpisy', v_wpisy);
end $$;

create or replace function public.konkurs_wynik(p_konkurs text default 'najlepsze-zdjecie-2026')
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare k public.konkursy%rowtype; v_pub jsonb; v_wybor jsonb;
begin
  if auth.uid() is not null then
    if not public.wpisy_moderator_dla(auth.uid()) then
      raise exception 'KONKURS_TYLKO_MODERATOR: wynik widzą tylko moderatorzy';
    end if;
  elsif current_user in ('anon', 'authenticated') then
    raise exception 'KONKURS_TYLKO_MODERATOR: wynik widzą tylko moderatorzy';
  end if;
  select * into k from public.konkursy c where c.slug = p_konkurs;
  if not found then
    raise exception 'KONKURS_NIE_ISTNIEJE: nie ma takiego konkursu';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('miejsce', q.miejsce, 'wpis_id', q.wpis_id, 'athlete_id', q.athlete_id, 'nazwa', q.nazwa, 'glosy', q.glosy) order by q.miejsce, q.zgloszono_at), '[]'::jsonb) into v_pub
    from (select g.wpis_id, g.athlete_id, g.zgloszono_at, g.glosy, left(a.full_name, 80) as nazwa, rank() over (order by g.glosy desc) as miejsce
            from public.konkurs_glosy(p_konkurs) g join public.athletes a on a.id = g.athlete_id) q
   where q.miejsce <= 10;
  select jsonb_build_object('wpis_id', z.wpis_id, 'athlete_id', z.athlete_id, 'nazwa', left(a.full_name, 80), 'kiedy', z.wybor_trenera_at) into v_wybor
    from public.konkurs_zgloszenia z join public.athletes a on a.id = z.athlete_id
   where z.konkurs = p_konkurs and z.wybor_trenera_at is not null;
  return jsonb_build_object('konkurs', p_konkurs, 'zamkniety', now() > k.koniec_at, 'koniec_at', k.koniec_at, 'publicznosc', v_pub, 'wybor_trenerow', v_wybor);
end $$;

create or replace function public.konkurs_wybierz(p_wpis_id uuid, p_powod text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare v_ja uuid; v_konkurs text; v_autor uuid; v_powod text; v_start timestamptz;
begin
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  if v_ja is null or not public.wpisy_moderator_dla(auth.uid()) then
    raise exception 'KONKURS_TYLKO_MODERATOR: wyboru trenerów dokonują moderatorzy';
  end if;
  v_powod := nullif(btrim(p_powod), '');
  if char_length(v_powod) > 200 then
    raise exception 'MODERACJA_POWOD_ZA_DLUGI: powód najwyżej 200 znaków';
  end if;
  select z.konkurs, z.athlete_id, k.start_at into v_konkurs, v_autor, v_start
    from public.konkurs_zgloszenia z join public.konkursy k on k.slug = z.konkurs
    join public.wpisy w on w.id = z.wpis_id
   where z.wpis_id = p_wpis_id and w.ukryty_at is null and w.zdjecie_status = 'zatwierdzone'
   for update of z;
  if v_konkurs is null or v_start is null then
    raise exception 'KONKURS_WYBOR_BRAK: nie ma takiego zgłoszenia';
  end if;
  if v_autor = v_ja then
    raise exception 'KONKURS_WYBOR_WLASNE: moderator nie wybiera własnego zdjęcia';
  end if;
  update public.konkurs_zgloszenia z set wybor_trenera_at = null, wybral_id = null where z.konkurs = v_konkurs and z.wybor_trenera_at is not null and z.wpis_id <> p_wpis_id;
  update public.konkurs_zgloszenia z set wybor_trenera_at = now(), wybral_id = v_ja where z.wpis_id = p_wpis_id;
  insert into public.moderacja_dziennik (moderator_id, rodzaj, obiekt_id, wpis_id, bylo_zdjecie, powod) values (v_ja, 'konkurs', p_wpis_id, p_wpis_id, true, v_powod);
  return jsonb_build_object('ok', true, 'konkurs', v_konkurs, 'wpis_id', p_wpis_id);
end $$;

revoke all on function public.konkurs_wpis_otwarty(uuid) from public, anon, authenticated, service_role;
revoke all on function public.konkurs_glosy(text) from public, anon, authenticated, service_role;
revoke all on function public.konkurs_zdejmij_zgloszenie(uuid, boolean) from public, anon, authenticated, service_role;
revoke all on function public.konkurs_zglos(uuid, boolean, text) from public, anon;
revoke all on function public.konkurs_lista(text) from public, anon;
revoke all on function public.konkurs_wynik(text) from public, anon;
revoke all on function public.konkurs_wybierz(uuid, text) from public, anon;
grant execute on function public.konkurs_zglos(uuid, boolean, text) to authenticated;
grant execute on function public.konkurs_lista(text) to authenticated;
grant execute on function public.konkurs_wynik(text) to authenticated;
grant execute on function public.konkurs_wybierz(uuid, text) to authenticated;

-- 4. zmienione funkcje (treść: dotychczasowa plus oznaczone zmiany 20261263)
CREATE OR REPLACE FUNCTION public.achievements_chronione()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  /* 20261263: odznaki konkursowe (konkurs-%) przyznaje tylko funkcja konkurs_zglos */
  if current_user not in ('authenticated', 'anon') then return new; end if;
  if new.badge_id like 'bieg-%' or new.badge_id like 'konkurs-%' or new.badge_id in ('akcja-sponsor', 'pierwsza_z_pierwszych', 'pionier_biegamy') then return null; end if;
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.spolecznosc_zdarzenie(p_klucz text)
 RETURNS TABLE(komu uuid, kiedy timestamp with time zone, opis jsonb)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_od timestamptz := now() - interval '7 days';
  v_rodzaj text := left(coalesce(p_klucz, ''), 1);
  v_id uuid;
  v_dzien date;
  v_ja uuid;
  v_zab uuid[];
begin
  if p_klucz is null or p_klucz !~ '^([tzup]:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|o:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}:[0-9]{4}-[0-9]{2}-[0-9]{2})$' then
    return;
  end if;
  /* 20261251: blokada w obie strony: zdarzenia zablokowanego (i blokującego) nie ma dla pytającego, więc nie da się mu dać braw ani zobaczyć listy braw */
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  v_zab := public.spolecznosc_zablokowani(v_ja);
  v_id := substr(p_klucz, 3, 36)::uuid;
  if v_rodzaj = 't' then
    return query
    select l.athlete_id, l.logged_at,
           jsonb_build_object('rodzaj', 'trening', 'typ', left(btrim(l.training_type), 40), 'km', case when l.distance_km > 0 then round(l.distance_km::numeric, 2) end)
      from public.training_logs l
      join public.athletes a on a.id = l.athlete_id
     where l.id = v_id and a.is_public is true and not (l.athlete_id = any (v_zab))
       and l.logged_at > v_od and l.logged_at <= now()
       and l.training_type is not null
       and l.training_type not like '\_\_badge\_\_%'
       and lower(btrim(l.training_type)) <> 'odpoczynek';
  elsif v_rodzaj in ('z', 'u') then
    return query
    select u.konto_id, case when v_rodzaj = 'z' then u.utworzono else u.ukonczony_at end,
           jsonb_build_object('rodzaj', case when v_rodzaj = 'z' then 'zapis' else 'ukonczenie' end, 'bieg', left(b.nazwa, 80))
      from public.akcja_bieg_uczestnicy u
      join public.athletes a on a.id = u.konto_id
      join public.akcja_biegi b on b.id = u.bieg_id
      join public.akcje ak on ak.slug = b.akcja_slug
     where u.id = v_id and a.is_public is true and not (u.konto_id = any (v_zab))
       and u.rodzaj = 'ja' and u.zgoda_imie is true and u.wycofany_at is null
       and b.status <> 'szkic' and ak.testowa is not true
       and case when v_rodzaj = 'z' then u.utworzono else u.ukonczony_at end > v_od
       and case when v_rodzaj = 'z' then u.utworzono else u.ukonczony_at end <= now();
  elsif v_rodzaj = 'p' then
    return query
    select w.athlete_id, w.created_at, jsonb_build_object('rodzaj', 'wpis', 'tresc', left(w.tresc, 280))
      from public.wpisy w
      join public.athletes a on a.id = w.athlete_id
     where w.id = v_id and w.ukryty_at is null and not (w.athlete_id = any (v_zab))
       and w.created_at <= now()
       /* 20261263: zgłoszenie konkursowe jest dostępne mimo profilu prywatnego i mimo 7 dni (zgoda przy zgłoszeniu, okno do końca konkursu plus 7 dni) */
       and ((a.is_public is true and w.created_at > v_od) or public.konkurs_wpis_otwarty(w.id));
  else
    begin
      v_dzien := substr(p_klucz, 40)::date;
    exception when others then
      return;
    end;
    return query
    select ac.athlete_id, max(ac.earned_at), jsonb_build_object('rodzaj', 'odznaki', 'ile', count(*))
      from public.achievements ac
      join public.athletes a on a.id = ac.athlete_id
     where ac.athlete_id = v_id and a.is_public is true and not (ac.athlete_id = any (v_zab))
       and ac.earned_at > v_od and ac.earned_at <= now()
       and public.spolecznosc_odznaka_jawna(ac.badge_id)
       and ac.badge_id not like 'bieg-%'
       and (ac.earned_at at time zone 'Europe/Warsaw')::date = v_dzien
     group by ac.athlete_id;
  end if;
end $function$;

CREATE OR REPLACE FUNCTION public.spolecznosc_brawo(p_klucz text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_ja uuid;
  v_komu uuid;
  v_moje boolean;
begin
  if auth.uid() is null then return null; end if;
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  if v_ja is null then return jsonb_build_object('blad', 'konto'); end if;
  select z.komu into v_komu from public.spolecznosc_zdarzenie(p_klucz) z limit 1;
  if v_komu is null then return jsonb_build_object('blad', 'brak'); end if;
  if v_komu = v_ja then return jsonb_build_object('blad', 'wlasne'); end if;
  /* 20261263: po terminie konkursu brawa na zgłoszeniu są zamrożone (nie da się ani dodać, ani cofnąć) */
  if exists (select 1 from public.konkurs_zgloszenia z join public.konkursy k on k.slug = z.konkurs where 'p:' || z.wpis_id::text = p_klucz and now() > k.koniec_at) then
    return jsonb_build_object('blad', 'zamkniete');
  end if;
  if exists (select 1 from public.spolecznosc_brawa b where b.kto = v_ja and b.klucz = p_klucz) then
    delete from public.spolecznosc_brawa b where b.kto = v_ja and b.klucz = p_klucz;
    v_moje := false;
  else
    if (select count(*) from public.spolecznosc_brawa b where b.kto = v_ja and b.utworzono > now() - interval '1 hour') >= 60 then
      return jsonb_build_object('blad', 'limit');
    end if;
    insert into public.spolecznosc_brawa (kto, komu, klucz) values (v_ja, v_komu, p_klucz) on conflict (kto, klucz) do nothing;
    v_moje := true;
  end if;
  /* 20261247: jedno powiadomienie na zdarzenie (pierwsze brawo = nowy wpis w dzwonku = push; kolejne i cofnięcia tylko go aktualizują albo
     usuwają). Osobny blok: błąd powiadomienia NIGDY nie blokuje ani nie cofa samego brawa. */
  begin
    perform public.spolecznosc_brawa_powiadom(v_komu, p_klucz, v_moje);
  exception when others then
    null;
  end;
  /* 20261263: brawa zgłoszeń konkursowych nie wygasają po 30 dniach (liczą się do wyniku) */
  delete from public.spolecznosc_brawa b where b.utworzono < now() - interval '30 days'
    and not exists (select 1 from public.konkurs_zgloszenia z where 'p:' || z.wpis_id::text = b.klucz);
  return jsonb_build_object('moje', v_moje, 'ile', (select count(*) from public.spolecznosc_brawa b where b.klucz = p_klucz and not (b.kto = any (public.spolecznosc_zablokowani(v_ja)))));
end $function$;

CREATE OR REPLACE FUNCTION public.wpis_zdjecie_widoczne(p_nazwa text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (
    select 1 from public.wpisy w
     where w.zdjecie_sciezka = p_nazwa and w.zdjecie_status = 'zatwierdzone' and auth.uid() is not null
       and (public.wpis_widoczny_autor(w.id, (select a.id from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1)) is not null
            /* 20261263: zdjęcie zgłoszone do konkursu widzą zalogowani mimo profilu prywatnego autora (zgoda przy zgłoszeniu), poza blokadą i wpisem ukrytym */
            or (public.konkurs_wpis_otwarty(w.id) and w.ukryty_at is null
                and not (w.athlete_id = any (public.spolecznosc_zablokowani((select a.id from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1)))))))
$function$;

CREATE OR REPLACE FUNCTION public.wpis_usun(p_wpis_id uuid, p_powod text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_ja uuid; v_autor uuid; v_zdj text; v_powod text;
begin
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  if v_ja is null then
    raise exception 'WPIS_USUN_BRAK_KONTA: konto nie ma profilu zawodnika';
  end if;
  select w.athlete_id, w.zdjecie_sciezka into v_autor, v_zdj from public.wpisy w where w.id = p_wpis_id for update;
  if v_autor is null or (v_autor <> v_ja and not public.wpisy_moderator_dla(auth.uid())) then
    raise exception 'WPIS_USUN_BRAK: nie ma takiego wpisu albo nie jest Twój';
  end if;
  if v_autor <> v_ja then
    v_powod := nullif(btrim(p_powod), '');
    if char_length(v_powod) > 200 then
      raise exception 'MODERACJA_POWOD_ZA_DLUGI: powód najwyżej 200 znaków';
    end if;
  end if;
  /* 20261263: moderator usuwa zgłoszenie konkursowe razem z odznaką (autor usuwający własny wpis zachowuje odznakę) */
  if v_autor <> v_ja then
    perform public.konkurs_zdejmij_zgloszenie(p_wpis_id, true);
  end if;
  delete from public.spolecznosc_brawa b where b.klucz = 'p:' || p_wpis_id::text;
  delete from public.notifications n where n.type = 'brawa' and n.klucz = 'p:' || p_wpis_id::text;
  delete from public.wpisy w where w.id = p_wpis_id;
  if v_autor = v_ja then
    return jsonb_build_object('ok', true, 'zdjecie_sciezka', v_zdj);
  end if;
  insert into public.moderacja_dziennik (moderator_id, rodzaj, obiekt_id, wpis_id, bylo_zdjecie, powod)
  values (v_ja, 'wpis', p_wpis_id, p_wpis_id, v_zdj is not null, v_powod);
  return jsonb_build_object('ok', true, 'moderacja', true, 'zdjecie_w_kolejce', v_zdj is not null);
end $function$;

CREATE OR REPLACE FUNCTION public.wpis_zdjecie_zdejmij(p_wpis_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_sciezka text; v_jest boolean;
begin
  select true, w.zdjecie_sciezka into v_jest, v_sciezka from public.wpisy w where w.id = p_wpis_id for update;
  if v_jest is null then
    raise exception 'WPIS_NIE_ISTNIEJE: nie ma wpisu o tym id';
  end if;
  if v_sciezka is null then
    raise exception 'WPIS_BEZ_ZDJECIA: ten wpis nie ma zdjęcia do zdjęcia';
  end if;
  /* 20261263: zdjęcie zdjęte przez admina wypada z konkursu razem z odznaką */
  perform public.konkurs_zdejmij_zgloszenie(p_wpis_id, true);
  update public.wpisy
     set zdjecie_sciezka = null, zdjecie_status = 'odrzucone', zdjecie_ocenil = 'admin', zdjecie_ocena_at = now()
   where id = p_wpis_id;
  return jsonb_build_object('wpis_id', p_wpis_id, 'zdjecie_zdjete', true, 'plik_w_kolejce', exists (
    select 1 from public.pliki_do_usuniecia q where q.kubelek = 'wpisy-zdjecia' and q.sciezka = v_sciezka));
end $function$;

-- kontrola końcowa
do $$
declare v_pub text;
begin
  if (select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('konkurs_zglos', 'konkurs_lista', 'konkurs_wynik', 'konkurs_wybierz', 'konkurs_wpis_otwarty', 'konkurs_glosy', 'konkurs_zdejmij_zgloszenie')) <> 7 then
    raise exception '20261263: nie powstało 7 funkcji konkurs_*';
  end if;
  if (select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('spolecznosc_zdarzenie', 'spolecznosc_brawo', 'wpis_zdjecie_widoczne', 'wpis_usun', 'wpis_zdjecie_zdejmij', 'achievements_chronione')
        and pg_get_functiondef(p.oid) like '%20261263%') <> 6 then
    raise exception '20261263: nie wszystkie 6 funkcji ma zmianę';
  end if;
end $$;

select komunikat from _konkurs_komunikat;

commit;

notify pgrst, 'reload schema';
