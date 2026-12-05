-- 20261253_wpisy_komentarze.sql — paczka C4 „Wpisy”: komentarze pod wpisami, ich zgłoszenia, powiadomienia i push (sama baza, bez frontu).
--
-- Komentarze tylko pod wpisami (klucz p:<id>), płaskie, do 280 znaków, 30 na dobę (Europe/Warsaw), tylko konta z moze_tekst; nie pod ukrytym wpisem, nie pod wpisem konta z profilem prywatnym
-- (poza własnym) i nie przy blokadzie w którąkolwiek stronę (spolecznosc_zablokowani, jak na tablicy: BEZ wyjątku trenera).
-- Tabele wpisy_komentarze i komentarze_zgloszenia: RLS włączone, zero uprawnień i polityk dla przeglądarki; tylko funkcje (security definer, pusty search_path, EXECUTE tylko dla zalogowanych, nic dla anon).
-- RPC: wpis_komentarz_dodaj, wpis_komentarze (strony od najnowszych, wyświetlane rosnąco), wpis_komentarz_usun (autor komentarza albo autor wpisu), wpis_komentarz_zglos (tylko moze_tekst, nie własny,
--   trzy różne konta ukrywają komentarz), wpis_szczegol (jeden wpis jak zdarzenie tablicy + komentarze; niedostępny = null). Pomocniki wewnętrzne bez EXECUTE dla przeglądarki.
-- Powiadomienia: nowy typ wpis_komentarz w istniejących notifications (push idzie istniejącym wyzwalaczem notifications_send_push); odbiorcy: autor wpisu i wcześniejsi komentujący (do 20), bez piszącego
--   i bez zablokowanych; jedno powiadomienie na wpis na godzinę, kolejne komentarze w oknie podnoszą licznik w treści (UPDATE, bez nowego pusha). klucz = p:<wpis>:k:<komentarz> (otwarcie wpisu z dzwonka i z pusha).
--   Typ jest zakładany tylko po stronie bazy: powiadomienie_relacja nie zna go, więc przeglądarka nie może go wstawić sama. Usunięcie komentarza (także kaskadą z wpisu) kasuje jego powiadomienia (wyzwalacz).
-- spolecznosc_tablica i wpisy_osoby: do wpisu dopisane tylko pole „komentarze” (liczba widoczna dla pytającego); stare pola bez zmian.
-- Przed zmianą obie funkcje muszą mieć znaną treść (skrót md5 z bazy w chwili pisania; wpisy_osoby już po C3) albo zawierać zmianę; inna treść = wyjątek i nic nie zmienione.
-- Test po skutku (wycofana transakcja): tools/wpisy-c4-test.sh (przed wdrożeniem z WC4_Z_MIGRACJA=1).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-wpisy-c4/supabase/migrations/20261253_wpisy_komentarze.sql" ; echo "kod: $?"
-- Wycofanie: 20261253_WYCOFANIE_wpisy_komentarze.sql (przywraca stare funkcje, kasuje RPC, tabele, powiadomienia komentarzy).

begin;

do $$
declare r record;
begin
  if to_regclass('public.wpisy') is null or to_regclass('public.zgloszenia') is null or to_regprocedure('public.wpisy_uprawnienia()') is null
     or to_regprocedure('public.spolecznosc_zablokowani(uuid)') is null or to_regprocedure('public.kontakt_zablokowani(uuid)') is null or to_regclass('public.notifications') is null then
    raise exception '20261253: brak tabel albo funkcji z paczek C1–C3; nic nie zmienione';
  end if;
  for r in select * from (values
    ('public.spolecznosc_tablica(timestamp with time zone,text,integer,text)', '054c43276a6486af1cea78f450c45c0e'),
    ('public.wpisy_osoby(uuid,integer,timestamp with time zone)', '6f5bd7eb732f5f70afcd58f2178660cb')
  ) as v(sygnatura, skrot)
  loop
    if to_regprocedure(r.sygnatura) is null then raise exception '20261253: brak funkcji %; nic nie zmienione', r.sygnatura; end if;
    if md5(pg_get_functiondef(r.sygnatura::regprocedure)) is distinct from r.skrot and pg_get_functiondef(r.sygnatura::regprocedure) not like '%20261253%' then
      raise exception '20261253: % w nieznanej wersji (md5 %): nic nie zmienione', r.sygnatura, md5(pg_get_functiondef(r.sygnatura::regprocedure));
    end if;
  end loop;
end $$;

create temp table if not exists _wpisy_c4_komunikat (komunikat text) on commit drop;
truncate _wpisy_c4_komunikat;
insert into _wpisy_c4_komunikat values ('wpisy C4: komentarze pod wpisami, zgłoszenia, powiadomienia typu wpis_komentarz, wpis_szczegol; pole komentarze w tablicy i wpisy_osoby');

create table if not exists public.wpisy_komentarze (
  id uuid primary key default gen_random_uuid(),
  wpis_id uuid not null references public.wpisy (id) on delete cascade,
  athlete_id uuid not null references public.athletes (id) on delete cascade,
  tresc text not null,
  created_at timestamptz not null default now(),
  ukryty_at timestamptz,
  constraint wpisy_komentarze_tresc_check check (char_length(btrim(tresc, ' ')) between 1 and 280 and tresc = btrim(tresc, ' '))
);
create table if not exists public.komentarze_zgloszenia (
  id uuid primary key default gen_random_uuid(),
  zglaszajacy_id uuid not null references public.athletes (id) on delete cascade,
  komentarz_id uuid not null references public.wpisy_komentarze (id) on delete cascade,
  powod text not null,
  created_at timestamptz not null default now(),
  constraint komentarze_zgloszenia_powod_check check (powod in ('spam', 'obraza', 'nieodpowiednie', 'prywatnosc', 'inne')),
  constraint komentarze_zgloszenia_unikalne unique (zglaszajacy_id, komentarz_id)
);
create index if not exists wpisy_komentarze_wpis_created_idx on public.wpisy_komentarze (wpis_id, created_at);
create index if not exists wpisy_komentarze_athlete_created_idx on public.wpisy_komentarze (athlete_id, created_at desc);
alter table public.wpisy_komentarze enable row level security;
alter table public.komentarze_zgloszenia enable row level security;
revoke all on table public.wpisy_komentarze, public.komentarze_zgloszenia from public, anon, authenticated;
comment on table public.wpisy_komentarze is 'Komentarze pod wpisami (C4, 20261253). Bez uprawnień i polityk dla przeglądarki: zapis i odczyt tylko przez RPC wpis_komentarz_*.';
comment on table public.komentarze_zgloszenia is 'Zgłoszenia komentarzy (C4, 20261253). Tylko przez wpis_komentarz_zglos; trzy różne konta ukrywają komentarz do ręcznej weryfikacji.';

-- wewnętrzny: autor wpisu, jeśli wpis jest widoczny dla p_ja (własny zawsze, cudzy: jawny, nieukryty, profil publiczny, bez blokady w którąkolwiek stronę, BEZ wyjątku trenera: tak jak tablica); inaczej null.
create or replace function public.wpis_widoczny_autor(p_wpis_id uuid, p_ja uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select w.athlete_id
    from public.wpisy w
    join public.athletes a on a.id = w.athlete_id
   where w.id = p_wpis_id and p_ja is not null
     and (w.athlete_id = p_ja or (w.ukryty_at is null and a.is_public is true and not (w.athlete_id = any (public.spolecznosc_zablokowani(p_ja)))))
$$;

-- wewnętrzny: strona komentarzy wpisu dla p_ja: najnowsze p_limit (rosnąco po czasie), p_przed = created_at najstarszego z poprzedniej strony; bez ukrytych (poza własnymi, z flagą)
-- i bez komentarzy kont zablokowanych w którąkolwiek stronę.
create or replace function public.wpis_komentarze_strona(p_wpis_id uuid, p_ja uuid, p_wpis_autor uuid, p_limit integer, p_przed timestamptz)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_n integer := least(50, greatest(1, coalesce(p_limit, 20)));
  v_zab uuid[] := public.spolecznosc_zablokowani(p_ja);
  v_lista jsonb; v_wiecej boolean; v_najstarszy timestamptz;
begin
  with k as (
    select c.id, c.athlete_id, c.tresc, c.created_at, c.ukryty_at
      from public.wpisy_komentarze c
     where c.wpis_id = p_wpis_id and (c.ukryty_at is null or c.athlete_id = p_ja) and not (c.athlete_id = any (v_zab))
       and (p_przed is null or c.created_at < p_przed)
     order by c.created_at desc, c.id desc
     limit v_n + 1
  ), r as (
    select k.*, row_number() over (order by k.created_at desc, k.id desc) as rn from k
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', r.id,
           'autor', jsonb_build_object('id', case when a.id = p_ja or a.is_public is true then a.id end, 'imie', public.spolecznosc_imie(a.full_name),
                      'awatar', (select extract(epoch from max(o.updated_at))::bigint from storage.objects o where o.bucket_id = 'biegamy-assets' and o.name = 'avatars/' || a.id::text || '.jpg.mini')),
           'tresc', r.tresc, 'kiedy', r.created_at, 'ja', a.id = p_ja, 'moje', a.id = p_ja,
           'moge_usunac', (a.id = p_ja or p_wpis_autor = p_ja), 'ukryty', r.ukryty_at is not null
         ) order by r.created_at, r.id) filter (where r.rn <= v_n), '[]'::jsonb),
         count(*) > v_n, min(r.created_at) filter (where r.rn <= v_n)
    into v_lista, v_wiecej, v_najstarszy
    from r join public.athletes a on a.id = r.athlete_id;
  return jsonb_build_object('komentarze', v_lista, 'dalej', case when v_wiecej then v_najstarszy end);
end $$;

create or replace function public.wpis_komentarz_dodaj(p_wpis_id uuid, p_tresc text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_ath uuid; v_imie text; v_tresc text; v_up jsonb; v_aut uuid; v_ukryty timestamptz; v_dzis integer; v_id uuid;
  v_zab uuid[]; r record; ex record; v_ile integer; v_tekst text;
begin
  if v_uid is null then raise exception 'KOMENTARZ_NIEZALOGOWANY: brak zalogowanego konta'; end if;
  select a.id, public.spolecznosc_imie(a.full_name) into v_ath, v_imie from public.athletes a where a.user_id = v_uid order by a.created_at limit 1;
  if v_ath is null then raise exception 'KOMENTARZ_BRAK_KONTA: konto nie ma profilu zawodnika'; end if;
  v_tresc := btrim(coalesce(p_tresc, ''), E' \t\r\n');
  if v_tresc = '' then raise exception 'KOMENTARZ_TRESC_PUSTA: komentarz nie może być pusty'; end if;
  if char_length(v_tresc) > 280 then raise exception 'KOMENTARZ_TRESC_ZA_DLUGA: komentarz ma najwyżej 280 znaków (jest %)', char_length(v_tresc); end if;
  perform pg_advisory_xact_lock(hashtextextended(v_ath::text, 1));
  v_up := public.wpisy_uprawnienia();
  if not (v_up ->> 'moze_tekst')::boolean then
    raise exception 'KOMENTARZ_ZA_MALO_TRENINGOW: komentarze odblokuje pierwszy trening od 1 km';
  end if;
  v_aut := public.wpis_widoczny_autor(p_wpis_id, v_ath);
  select w.ukryty_at into v_ukryty from public.wpisy w where w.id = p_wpis_id;
  if v_aut is null or v_ukryty is not null then raise exception 'KOMENTARZ_WPIS_NIE_ISTNIEJE: nie ma takiego wpisu'; end if;
  select count(*) into v_dzis from public.wpisy_komentarze c
   where c.athlete_id = v_ath and (c.created_at at time zone 'Europe/Warsaw')::date = (now() at time zone 'Europe/Warsaw')::date;
  if v_dzis >= 30 then raise exception 'KOMENTARZ_LIMIT_DOBOWY: najwyżej 30 komentarzy na dobę'; end if;
  insert into public.wpisy_komentarze (wpis_id, athlete_id, tresc) values (p_wpis_id, v_ath, v_tresc) returning id into v_id;

  -- powiadomienia: autor wpisu i wcześniejsi komentujący (do 20), bez piszącego i bez zablokowanych w obie strony; najwyżej jedno na wpis na godzinę (kolejne podnoszą licznik)
  v_zab := public.spolecznosc_zablokowani(v_ath);
  v_tekst := v_imie || ': ' || left(regexp_replace(v_tresc, '\s+', ' ', 'g'), 60);
  for r in
    select q.id from (
      select v_aut as id, 0 as ord, now() as t
      union all
      select c.athlete_id, 1, max(c.created_at) from public.wpisy_komentarze c where c.wpis_id = p_wpis_id and c.ukryty_at is null and c.id <> v_id group by c.athlete_id
    ) q
    where q.id <> v_ath and not (q.id = any (v_zab))
    group by q.id
    order by min(q.ord), max(q.t) desc
    limit 20
  loop
    select n.id, n.created_at into ex from public.notifications n
     where n.type = 'wpis_komentarz' and n.athlete_id = r.id and n.klucz like 'p:' || p_wpis_id::text || ':k:%' and n.created_at > now() - interval '1 hour'
     order by n.created_at desc limit 1;
    if ex.id is null then
      insert into public.notifications (athlete_id, from_athlete_id, type, message, read, klucz)
      values (r.id, v_ath, 'wpis_komentarz', v_tekst, false, 'p:' || p_wpis_id::text || ':k:' || v_id::text);
    else
      select count(*) into v_ile from public.wpisy_komentarze c
       where c.wpis_id = p_wpis_id and c.athlete_id <> r.id and c.ukryty_at is null and c.created_at >= ex.created_at
         and not (c.athlete_id = any (public.spolecznosc_zablokowani(r.id)));
      update public.notifications n
         set message = case when v_ile >= 2 then v_ile::text || ' ' || case when v_ile % 10 between 2 and 4 and v_ile % 100 not between 12 and 14 then 'nowe komentarze' else 'nowych komentarzy' end else v_tekst end,
             klucz = 'p:' || p_wpis_id::text || ':k:' || v_id::text, from_athlete_id = v_ath, read = false
       where n.id = ex.id;
    end if;
  end loop;
  return v_id;
end $$;

create or replace function public.wpis_komentarze(p_wpis_id uuid, p_limit integer default 20, p_przed timestamptz default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare v_ja uuid; v_aut uuid;
begin
  if auth.uid() is null then return null; end if;
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  v_aut := public.wpis_widoczny_autor(p_wpis_id, v_ja);
  if v_aut is null then return null; end if;
  return public.wpis_komentarze_strona(p_wpis_id, v_ja, v_aut, p_limit, p_przed);
end $$;

create or replace function public.wpis_komentarz_usun(p_komentarz_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare v_ja uuid; v_jest boolean;
begin
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  if v_ja is null then raise exception 'KOMENTARZ_USUN_BRAK_KONTA: konto nie ma profilu zawodnika'; end if;
  select true into v_jest from public.wpisy_komentarze c join public.wpisy w on w.id = c.wpis_id
   where c.id = p_komentarz_id and (c.athlete_id = v_ja or w.athlete_id = v_ja);
  if v_jest is not true then raise exception 'KOMENTARZ_USUN_BRAK: nie ma takiego komentarza albo nie możesz go usunąć'; end if;
  delete from public.wpisy_komentarze c where c.id = p_komentarz_id;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.wpis_komentarz_zglos(p_komentarz_id uuid, p_powod text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare v_ath uuid; v_up jsonb; v_wpis uuid; v_autor uuid; v_ukryty timestamptz; n integer;
begin
  select a.id into v_ath from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  if v_ath is null then raise exception 'ZGLOSZENIE_KOMENTARZA_BRAK_KONTA: konto nie ma profilu zawodnika'; end if;
  if p_powod is null or p_powod not in ('spam', 'obraza', 'nieodpowiednie', 'prywatnosc', 'inne') then
    raise exception 'ZGLOSZENIE_KOMENTARZA_POWOD: powód spoza listy (spam, obraza, nieodpowiednie, prywatnosc, inne)';
  end if;
  v_up := public.wpisy_uprawnienia();
  if not (v_up ->> 'moze_tekst')::boolean then
    raise exception 'ZGLOSZENIE_KOMENTARZA_ZA_MALO_TRENINGOW: zgłaszać komentarze mogą konta po pierwszym treningu od 1 km';
  end if;
  select c.wpis_id, c.athlete_id, c.ukryty_at into v_wpis, v_autor, v_ukryty from public.wpisy_komentarze c where c.id = p_komentarz_id;
  if v_autor is null or public.wpis_widoczny_autor(v_wpis, v_ath) is null or v_autor = any (public.spolecznosc_zablokowani(v_ath)) or (v_ukryty is not null and v_autor <> v_ath) then
    raise exception 'ZGLOSZENIE_KOMENTARZA_NIE_ISTNIEJE: nie ma takiego komentarza';
  end if;
  if v_autor = v_ath then raise exception 'ZGLOSZENIE_KOMENTARZA_WLASNY: nie można zgłosić własnego komentarza'; end if;
  begin
    insert into public.komentarze_zgloszenia (zglaszajacy_id, komentarz_id, powod) values (v_ath, p_komentarz_id, p_powod);
  exception when unique_violation then
    raise exception 'ZGLOSZENIE_KOMENTARZA_JUZ_ISTNIEJE: ten komentarz jest już przez Ciebie zgłoszony';
  end;
  select count(*) into n from public.komentarze_zgloszenia z where z.komentarz_id = p_komentarz_id;
  if n >= 3 then
    update public.wpisy_komentarze set ukryty_at = now() where id = p_komentarz_id and ukryty_at is null;
  end if;
  select c.ukryty_at into v_ukryty from public.wpisy_komentarze c where c.id = p_komentarz_id;
  return jsonb_build_object('ok', true, 'ukryty', v_ukryty is not null);
end $$;

-- pojedynczy wpis tak jak zdarzenie z tablicy (te same pola) + liczba komentarzy i ostatnie 3; te same filtry widoczności i blokad; wpis niedostępny = null (push może wskazywać wpis spoza załadowanej strony tablicy).
create or replace function public.wpis_szczegol(p_wpis_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare v_ja uuid; v_aut uuid; v_zab uuid[]; v_wynik jsonb;
begin
  if auth.uid() is null then return null; end if;
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  v_aut := public.wpis_widoczny_autor(p_wpis_id, v_ja);
  if v_aut is null then return null; end if;
  v_zab := public.spolecznosc_zablokowani(v_ja);
  select jsonb_build_object(
           'rodzaj', 'wpis', 'klucz', 'p:' || w.id::text, 'id', case when a.id = v_ja or a.is_public is true then a.id end, 'imie', public.spolecznosc_imie(a.full_name),
           'miasto', nullif(left(btrim(coalesce(a.city, '')), 40), ''),
           'awatar', (select extract(epoch from max(o.updated_at))::bigint from storage.objects o where o.bucket_id = 'biegamy-assets' and o.name = 'avatars/' || a.id::text || '.jpg.mini'),
           'kiedy', w.created_at,
           'brawa', (select count(*) from public.spolecznosc_brawa b where b.klucz = 'p:' || w.id::text and not (b.kto = any (v_zab))),
           'moje', exists (select 1 from public.spolecznosc_brawa b where b.klucz = 'p:' || w.id::text and b.kto = v_ja),
           'ja', a.id = v_ja, 'tresc', w.tresc, 'zdjecie_sciezka', null::text,
           'komentarze', (select count(*) from public.wpisy_komentarze k where k.wpis_id = w.id and (k.ukryty_at is null or k.athlete_id = v_ja) and not (k.athlete_id = any (v_zab))),
           'ostatnie_komentarze', public.wpis_komentarze_strona(w.id, v_ja, v_aut, 3, null) -> 'komentarze',
           'ukryty', w.ukryty_at is not null)
    into v_wynik
    from public.wpisy w join public.athletes a on a.id = w.athlete_id
   where w.id = p_wpis_id;
  return v_wynik;
end $$;

-- komentarz znika (także kaskadą z wpisu, kontem albo ręcznie): znikają jego powiadomienia w dzwonku (klucz p:<wpis>:k:<komentarz>)
create or replace function public.wpisy_komentarze_kasuj_powiadomienia()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.notifications n where n.type = 'wpis_komentarz' and n.klucz = 'p:' || old.wpis_id::text || ':k:' || old.id::text;
  return old;
end $$;
drop trigger if exists wpisy_komentarze_kasuj_powiadomienia on public.wpisy_komentarze;
create trigger wpisy_komentarze_kasuj_powiadomienia after delete on public.wpisy_komentarze for each row execute function public.wpisy_komentarze_kasuj_powiadomienia();

CREATE OR REPLACE FUNCTION public.spolecznosc_tablica(p_przed timestamp with time zone DEFAULT NULL::timestamp with time zone, p_przed_klucz text DEFAULT NULL::text, p_ile integer DEFAULT 20, p_zakres text DEFAULT 'wszyscy'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_ile integer := least(50, greatest(1, coalesce(p_ile, 20)));
  v_obserwowani boolean := p_zakres is not distinct from 'obserwowani';
  v_od timestamptz := now() - interval '7 days';
  v_ja uuid;
  v_lista jsonb;
  v_dalej jsonb;
  v_dla jsonb;
  v_tydz jsonb;
  v_zab uuid[];
begin
  if auth.uid() is null then return null; end if;
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  v_zab := public.spolecznosc_zablokowani(v_ja);   -- 20261251: blokada w obie strony na całej tablicy (wszystkie rodzaje zdarzeń, Dla Ciebie i podsumowanie tygodnia)

  with osoby as (
    select a.id, public.spolecznosc_imie(a.full_name) as imie, nullif(left(btrim(coalesce(a.city, '')), 40), '') as miasto,
           (select extract(epoch from max(o.updated_at))::bigint from storage.objects o where o.bucket_id = 'biegamy-assets' and o.name = 'avatars/' || a.id::text || '.jpg.mini') as awatar
      from public.athletes a
     where a.is_public is true   -- 20261242: własne wpisy też (pole "ja"); w zakresie „obserwowani” siebie nie ma, bo siebie się nie obserwuje
       and (not v_obserwowani or exists (select 1 from public.follows f where f.follower_id = v_ja and f.following_id = a.id))
       and not (a.id = any (v_zab))
  ),
  zdarzenia as (
    select 'trening'::text as rodzaj, 't:' || l.id::text as klucz, l.athlete_id as id, l.logged_at as kiedy,
           jsonb_build_object('typ', left(btrim(l.training_type), 40),
                              'km', case when l.distance_km > 0 then round(l.distance_km::numeric, 2) end)
           /* 20261246: publiczny kształt trasy (bez współrzędnych, początek i koniec ucięte) TYLKO przy zgodzie autora; bez zgody pola nie ma wcale.
              Profil publiczny zapewnia już „osoby”; zgodę sprawdzamy tu, na żywo, jak w spolecznosc_dzis (20261240). */
           || coalesce((select jsonb_build_object('ksztalt', t.ksztalt_pub) from public.trasy t join public.athletes az on az.id = t.athlete_id
                         where t.log_id = l.id and t.athlete_id = l.athlete_id and az.is_public is true and az.trasy_publiczne is true and t.ksztalt_pub is not null), '{}'::jsonb) as dane
      from public.training_logs l
      join osoby o on o.id = l.athlete_id
     where l.logged_at > v_od and l.logged_at <= now()
       and l.training_type is not null
       and l.training_type not like '\_\_badge\_\_%'
       and lower(btrim(l.training_type)) <> 'odpoczynek'
    union all
    select 'zapis', 'z:' || u.id::text, u.konto_id, u.utworzono,
           jsonb_build_object('bieg', left(b.nazwa, 80), 'slug', b.slug, 'km', coalesce(u.dystans_km::numeric, u.dystans_wlasny_km))
      from public.akcja_bieg_uczestnicy u
      join osoby o on o.id = u.konto_id
      join public.akcja_biegi b on b.id = u.bieg_id
      join public.akcje ak on ak.slug = b.akcja_slug
     where u.rodzaj = 'ja' and u.zgoda_imie is true and u.wycofany_at is null
       and b.status <> 'szkic' and ak.testowa is not true
       and u.utworzono > v_od and u.utworzono <= now()
    union all
    select 'ukonczenie', 'u:' || u.id::text, u.konto_id, u.ukonczony_at,
           jsonb_build_object('bieg', left(b.nazwa, 80), 'slug', b.slug, 'km', coalesce(u.wynik_dystans_km::numeric, u.dystans_wlasny_km))
      from public.akcja_bieg_uczestnicy u
      join osoby o on o.id = u.konto_id
      join public.akcja_biegi b on b.id = u.bieg_id
      join public.akcje ak on ak.slug = b.akcja_slug
     where u.rodzaj = 'ja' and u.zgoda_imie is true and u.wycofany_at is null
       and b.status <> 'szkic' and ak.testowa is not true
       and u.ukonczony_at > v_od and u.ukonczony_at <= now()
    union all
    select 'odznaki', 'o:' || ac.athlete_id::text || ':' || ((ac.earned_at at time zone 'Europe/Warsaw')::date)::text, ac.athlete_id, max(ac.earned_at),
           jsonb_build_object('odznaki', to_jsonb((array_agg(ac.badge_id order by ac.earned_at desc, ac.badge_id))[1:5]), 'ile', count(*))
      from public.achievements ac
      join osoby o on o.id = ac.athlete_id
     where ac.earned_at > v_od and ac.earned_at <= now()
       and public.spolecznosc_odznaka_jawna(ac.badge_id)
       and ac.badge_id not like 'bieg-%'
     group by ac.athlete_id, (ac.earned_at at time zone 'Europe/Warsaw')::date
    union all
    select 'wpis', 'p:' || w.id::text, w.athlete_id, w.created_at,
           jsonb_build_object('tresc', w.tresc, 'zdjecie_sciezka', null::text,
                              'komentarze', (select count(*) from public.wpisy_komentarze k where k.wpis_id = w.id and (k.ukryty_at is null or k.athlete_id = v_ja) and not (k.athlete_id = any (v_zab))))   -- zdjęcia dopiero w paczce E (po moderacji); 20261253: liczba komentarzy widocznych dla pytającego
      from public.wpisy w
      join osoby o on o.id = w.athlete_id
     where w.ukryty_at is null and w.created_at > v_od and w.created_at <= now()
  )
  select jsonb_agg(jsonb_build_object('rodzaj', s.rodzaj, 'klucz', s.klucz, 'id', s.id, 'imie', o.imie, 'miasto', o.miasto, 'awatar', o.awatar, 'kiedy', s.kiedy,
                                      'brawa', (select count(*) from public.spolecznosc_brawa b where b.klucz = s.klucz and not (b.kto = any (v_zab))),
                                      'moje', exists (select 1 from public.spolecznosc_brawa b where b.klucz = s.klucz and b.kto = v_ja),
                                      'ja', coalesce(s.id = v_ja, false)) || s.dane
                   order by s.kiedy desc, s.klucz collate "C" desc)
    into v_lista
    from (select z.* from zdarzenia z
           where p_przed is null or z.kiedy < p_przed or (z.kiedy = p_przed and z.klucz collate "C" < coalesce(p_przed_klucz, '') collate "C")
           order by z.kiedy desc, z.klucz collate "C" desc
           limit v_ile + 1) s
    join osoby o on o.id = s.id;

  v_lista := coalesce(v_lista, '[]'::jsonb);
  if jsonb_array_length(v_lista) > v_ile then
    v_dalej := jsonb_build_object('kiedy', v_lista->(v_ile - 1)->'kiedy', 'klucz', v_lista->(v_ile - 1)->'klucz');
    v_lista := v_lista - v_ile;
  end if;

  if p_przed is null then
    v_dla := '[]'::jsonb;
    if v_ja is not null then
      select coalesce(jsonb_agg(jsonb_build_object('rodzaj', 'obserwuje', 'id', x.id, 'imie', x.imie, 'awatar', x.awatar, 'kiedy', x.kiedy) order by x.kiedy desc), '[]'::jsonb)
        into v_dla
        from (select a.id, public.spolecznosc_imie(a.full_name) as imie, f.created_at as kiedy,
                     (select extract(epoch from max(o.updated_at))::bigint from storage.objects o where o.bucket_id = 'biegamy-assets' and o.name = 'avatars/' || a.id::text || '.jpg.mini') as awatar
                from public.follows f
                join public.athletes a on a.id = f.follower_id
               where f.following_id = v_ja and a.is_public is true and not (a.id = any (v_zab))
                 and f.created_at > now() - interval '48 hours' and f.created_at <= now()   -- 20261248: „obserwuje Cię” 48 h
               order by f.created_at desc
               limit 3) x;
      -- brawa za WŁASNE zdarzenia (20261236; 20261248, decyzja Filipa 2.12): tylko NIEPRZECZYTANE wpisy „brawa” z dzwonka (wspólny stan z dzwonkiem),
      -- do 48 h od ostatniego brawa (każde nowe brawo przesuwa czas wpisu); jeden wiersz na zdarzenie: najnowsze imię i liczba wszystkich braw.
      -- Imiona widzi tylko autor (to jego „dla Ciebie”), także osób z profilem prywatnym; id tylko przy profilu publicznym.
      v_dla := v_dla || coalesce((
        select jsonb_agg(jsonb_build_object('rodzaj', 'brawa', 'klucz', g.klucz, 'kiedy', g.kiedy, 'ile', g.ile, 'osoby', g.osoby, 'co', g.co) order by g.kiedy desc)
          from (select n.klucz, n.created_at as kiedy,
                       (select count(*) from public.spolecznosc_brawa b where b.klucz = n.klucz and b.komu = v_ja and not (b.kto = any (v_zab))) as ile,
                       (select jsonb_agg(jsonb_build_object('id', case when a.is_public is true then a.id end, 'imie', public.spolecznosc_imie(a.full_name)))
                          from (select b2.kto from public.spolecznosc_brawa b2 where b2.klucz = n.klucz and b2.komu = v_ja and not (b2.kto = any (v_zab)) order by b2.utworzono desc, b2.id desc limit 1) o
                          join public.athletes a on a.id = o.kto) as osoby,
                       (select z.opis from public.spolecznosc_zdarzenie(n.klucz) z) as co
                  from public.notifications n
                 where n.athlete_id = v_ja and n.type = 'brawa' and n.read is not true and n.klucz is not null
                   and n.created_at > now() - interval '48 hours' and n.created_at <= now()
                 order by n.created_at desc
                 limit 3) g
         where g.co is not null and g.ile > 0), '[]'::jsonb);
    end if;
  end if;

  -- tydzień (20261235, tylko pierwsza strona): te same osoby i reguły co zdarzenia, PLUS własne treningi i odznaki pytającego (decyzja Filipa 30.11)
  if p_przed is null then
    -- km razem: tylko aktywności na nogach (rodzaje biegowe z is_run_type + spacer, marsz, nordic walking); rower, siłownia, pływanie i inne
    -- liczą się do treningów i osób, ale nie do kilometrów (decyzja Filipa 30.11)
    select jsonb_build_object('km', round(coalesce(sum(l.distance_km) filter (where l.distance_km > 0
                                and (public.is_run_type(l.training_type) or lower(btrim(l.training_type)) in ('spacer', 'marsz', 'nordic walking'))), 0)::numeric, 1),
                              'osob', count(distinct l.athlete_id), 'treningow', count(*))
      into v_tydz
      from public.training_logs l
      join public.athletes a on a.id = l.athlete_id
     where l.logged_at > v_od and l.logged_at <= now()
       and l.training_type is not null
       and l.training_type not like '\_\_badge\_\_%'
       and lower(btrim(l.training_type)) <> 'odpoczynek'
       and (a.id = v_ja or (a.is_public is true and not (a.id = any (v_zab)) and (not v_obserwowani or exists (select 1 from public.follows f where f.follower_id = v_ja and f.following_id = a.id))));
    v_tydz := v_tydz || jsonb_build_object('odznak', (
      select count(*) from public.achievements ac
        join public.athletes a on a.id = ac.athlete_id
       where ac.earned_at > v_od and ac.earned_at <= now()
         and public.spolecznosc_odznaka_jawna(ac.badge_id)
         and ac.badge_id not like 'bieg-%'
         and (a.id = v_ja or (a.is_public is true and not (a.id = any (v_zab)) and (not v_obserwowani or exists (select 1 from public.follows f where f.follower_id = v_ja and f.following_id = a.id))))));
  end if;

  return jsonb_build_object('zdarzenia', v_lista, 'dalej', v_dalej, 'dla_ciebie', v_dla, 'tydzien', v_tydz);
end $function$;

CREATE OR REPLACE FUNCTION public.wpisy_osoby(p_athlete_id uuid, p_limit integer DEFAULT 20, p_przed timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := auth.uid();
  v_ile integer := least(50, greatest(1, coalesce(p_limit, 20)));
  v_od timestamptz := now() - interval '7 days';
  v_ja uuid; v_zab uuid[]; v_kz uuid[]; v_cel_id uuid; v_publiczny boolean; v_coach uuid;
  v_wlasne boolean; v_trener boolean; v_lista jsonb; v_dalej timestamptz;
begin
  if v_uid is null then return null; end if;
  select a.id into v_ja from public.athletes a where a.user_id = v_uid order by a.created_at limit 1;
  v_zab := public.spolecznosc_zablokowani(v_ja);
  v_kz := public.kontakt_zablokowani(v_ja);   -- 20261252: profil osoby zablokowanej (poza parą trener-zawodnik) pusty; brawa nadal liczone jak na tablicy (v_zab)
  select a.id, a.is_public is true, a.coach_id into v_cel_id, v_publiczny, v_coach from public.athletes a where a.id = p_athlete_id;
  v_wlasne := v_cel_id is not null and v_ja is not null and v_cel_id = v_ja;
  v_trener := v_cel_id is not null and v_coach is not null and v_coach = v_uid;
  if v_cel_id is null or (not v_wlasne and (v_cel_id = any (v_kz) or (not v_trener and not v_publiczny))) then
    return jsonb_build_object('wpisy', '[]'::jsonb, 'dalej', null);
  end if;
  select jsonb_agg(jsonb_build_object(
           'id', s.id, 'klucz', 'p:' || s.id::text, 'tresc', s.tresc, 'zdjecie_sciezka', null::text, 'kiedy', s.created_at,
           'brawa', (select count(*) from public.spolecznosc_brawa b where b.klucz = 'p:' || s.id::text and not (b.kto = any (v_zab))),
           'moje', exists (select 1 from public.spolecznosc_brawa b where b.klucz = 'p:' || s.id::text and b.kto = v_ja),
           'ja', v_wlasne, 'ukryty', s.ukryty_at is not null,
           'brawo_mozliwe', (not v_wlasne and v_publiczny and s.ukryty_at is null and s.created_at > v_od and s.created_at <= now()),
           'komentarze', (select count(*) from public.wpisy_komentarze k where k.wpis_id = s.id and (k.ukryty_at is null or k.athlete_id = v_ja) and not (k.athlete_id = any (v_zab)))   -- 20261253
         ) order by s.created_at desc, s.id desc)
    into v_lista
    from (select w.id, w.tresc, w.created_at, w.ukryty_at
            from public.wpisy w
           where w.athlete_id = p_athlete_id and (v_wlasne or w.ukryty_at is null) and (p_przed is null or w.created_at < p_przed)
           order by w.created_at desc, w.id desc
           limit v_ile + 1) s;
  v_lista := coalesce(v_lista, '[]'::jsonb);
  if jsonb_array_length(v_lista) > v_ile then
    v_lista := v_lista - v_ile;
    v_dalej := (v_lista -> (v_ile - 1) ->> 'kiedy')::timestamptz;
  end if;
  return jsonb_build_object('wpisy', v_lista, 'dalej', v_dalej);
end $function$;

revoke all on function public.wpis_komentarz_dodaj(uuid, text) from public, anon, authenticated;
revoke all on function public.wpis_komentarze(uuid, integer, timestamptz) from public, anon, authenticated;
revoke all on function public.wpis_komentarz_usun(uuid) from public, anon, authenticated;
revoke all on function public.wpis_komentarz_zglos(uuid, text) from public, anon, authenticated;
revoke all on function public.wpis_szczegol(uuid) from public, anon, authenticated;
revoke all on function public.wpis_widoczny_autor(uuid, uuid) from public, anon, authenticated;
revoke all on function public.wpis_komentarze_strona(uuid, uuid, uuid, integer, timestamptz) from public, anon, authenticated;
revoke all on function public.wpisy_komentarze_kasuj_powiadomienia() from public, anon, authenticated;
grant execute on function public.wpis_komentarz_dodaj(uuid, text) to authenticated;
grant execute on function public.wpis_komentarze(uuid, integer, timestamptz) to authenticated;
grant execute on function public.wpis_komentarz_usun(uuid) to authenticated;
grant execute on function public.wpis_komentarz_zglos(uuid, text) to authenticated;
grant execute on function public.wpis_szczegol(uuid) to authenticated;

do $$
declare f text;
begin
  foreach f in array array['public.wpis_komentarz_dodaj(uuid,text)', 'public.wpis_komentarze(uuid,integer,timestamptz)', 'public.wpis_komentarz_usun(uuid)', 'public.wpis_komentarz_zglos(uuid,text)', 'public.wpis_szczegol(uuid)', 'public.wpis_widoczny_autor(uuid,uuid)', 'public.wpis_komentarze_strona(uuid,uuid,uuid,integer,timestamptz)', 'public.wpisy_komentarze_kasuj_powiadomienia()'] loop
    if has_function_privilege('anon', f, 'EXECUTE') then raise exception 'wpisy C4: anon wykonuje %', f; end if;
    if not (select p.prosecdef and 'search_path=""' = any (coalesce(p.proconfig, array[]::text[])) from pg_proc p where p.oid = f::regprocedure) then
      raise exception 'wpisy C4: % bez security definer albo search_path', f;
    end if;
  end loop;
  foreach f in array array['public.wpis_komentarz_dodaj(uuid,text)', 'public.wpis_komentarze(uuid,integer,timestamptz)', 'public.wpis_komentarz_usun(uuid)', 'public.wpis_komentarz_zglos(uuid,text)', 'public.wpis_szczegol(uuid)'] loop
    if not has_function_privilege('authenticated', f, 'EXECUTE') then raise exception 'wpisy C4: zalogowany nie wykonuje %', f; end if;
  end loop;
  foreach f in array array['public.wpis_widoczny_autor(uuid,uuid)', 'public.wpis_komentarze_strona(uuid,uuid,uuid,integer,timestamptz)', 'public.wpisy_komentarze_kasuj_powiadomienia()'] loop
    if has_function_privilege('authenticated', f, 'EXECUTE') then raise exception 'wpisy C4: pomocnik wewnętrzny dostępny dla przeglądarki: %', f; end if;
  end loop;
  foreach f in array array['public.spolecznosc_tablica(timestamptz,text,integer,text)', 'public.wpisy_osoby(uuid,integer,timestamptz)'] loop
    if has_function_privilege('anon', f, 'EXECUTE') or not has_function_privilege('authenticated', f, 'EXECUTE') then raise exception 'wpisy C4: uprawnienia % zmienione', f; end if;
    if not (select p.prosecdef from pg_proc p where p.oid = f::regprocedure) then raise exception 'wpisy C4: % straciła security definer', f; end if;
  end loop;
  if exists (select 1 from information_schema.column_privileges where table_schema = 'public' and table_name in ('wpisy_komentarze', 'komentarze_zgloszenia') and grantee in ('anon', 'authenticated', 'PUBLIC'))
     or exists (select 1 from information_schema.table_privileges where table_schema = 'public' and table_name in ('wpisy_komentarze', 'komentarze_zgloszenia') and grantee in ('anon', 'authenticated', 'PUBLIC')) then
    raise exception 'wpisy C4: tabele komentarzy mają uprawnienia dla przeglądarki';
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename in ('wpisy_komentarze', 'komentarze_zgloszenia')) then raise exception 'wpisy C4: tabele komentarzy mają polityki'; end if;
  if not (select c.relrowsecurity from pg_class c where c.oid = 'public.wpisy_komentarze'::regclass) or not (select c.relrowsecurity from pg_class c where c.oid = 'public.komentarze_zgloszenia'::regclass) then
    raise exception 'wpisy C4: RLS wyłączone';
  end if;
end $$;

notify pgrst, 'reload schema';

select komunikat from _wpisy_c4_komunikat;
commit;
