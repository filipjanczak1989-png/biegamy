-- 20261251_wpisy_tablica_i_blokady.sql — paczka C2 „Wpisy”: wpisy na tablicy Społeczności, brawa dla wpisów, blokady na całej tablicy, lista wpisów osoby (sama baza, bez frontu).
--
-- Tablica (spolecznosc_tablica): nowy rodzaj zdarzenia „wpis” z kluczem p:<id> (treść, zdjecie_sciezka zawsze null do paczki E); bez wpisów ukrytych i bez wpisów kont z profilem
--   prywatnym (ta sama reguła osób co dla treningów); pola istniejących zdarzeń bez zmian, nowe tylko dopisane.
-- Blokady w obie strony na CAŁEJ tablicy: zdarzenia (wszystkie rodzaje), „Dla Ciebie” (obserwuje, brawa), podsumowanie tygodnia i „Dziś” pomijają konta zablokowane w którąkolwiek stronę;
--   brawa takich kont nie liczą się w licznikach ani na liście osób, a brawo dla zdarzenia osoby zablokowanej kończy się odpowiedzią „brak” (spolecznosc_zdarzenie jej nie zwraca).
-- spolecznosc_zdarzenie: klucz p:<uuid> (regex), jedno miejsce prawdy dla braw (limit 60/h, jedno na osobę, bez własnych, push z powiadomieniem w dzwonku, bez zmian) i listy braw.
-- Nowe RPC: wpisy_osoby(osoba, limit, przed), wpis_usun(wpis), moje_blokady(); pomocnik spolecznosc_zablokowani (bez EXECUTE dla przeglądarki). Wszystkie security definer, pusty search_path,
--   EXECUTE tylko dla zalogowanych.
-- wpis_zglos: tylko konta z moze_tekst (kod ZGLOSZENIE_ZA_MALO_TRENINGOW), wpis osoby zablokowanej to „nie istnieje”; własny wpis jak dotąd błąd.
-- Indeksy: wpisy (created_at desc) tylko jawne wpisy (tablica), blokady (zablokowany_id) (druga strona blokady).
-- Przed zmianą każda z 6 funkcji musi mieć znaną treść (skrót md5 z bazy w chwili pisania) albo już zawierać zmianę; inna treść = wyjątek i nic nie zmienione.
-- Test po skutku (wycofana transakcja): tools/wpisy-c2-test.sh (przed wdrożeniem z WC2_Z_MIGRACJA=1).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-wpisy-c2/supabase/migrations/20261251_wpisy_tablica_i_blokady.sql" ; echo "kod: $?"
-- Wycofanie: 20261251_WYCOFANIE_wpisy_tablica_i_blokady.sql (przywraca poprzednie definicje, kasuje nowe RPC i brawa kluczy p:).

begin;

do $$
declare r record;
begin
  if to_regclass('public.wpisy') is null or to_regclass('public.blokady') is null or to_regclass('public.zgloszenia') is null or to_regprocedure('public.wpisy_uprawnienia()') is null
     or to_regclass('public.spolecznosc_brawa') is null or to_regclass('public.notifications') is null then
    raise exception '20261251: brak tabel albo funkcji z paczki C1 (20261250) lub braw; nic nie zmienione';
  end if;
  for r in select * from (values
    ('public.spolecznosc_zdarzenie(text)', 'ec1018bc2e2ab357daa8232faa667e18', 'spolecznosc_zablokowani'),
    ('public.spolecznosc_brawo(text)', 'd83f1ae385cedcaec7637d6ad0ab8b41', 'spolecznosc_zablokowani'),
    ('public.spolecznosc_brawa_osoby(text)', '7f7a1027312f14b035487b453ad20791', 'spolecznosc_zablokowani'),
    ('public.spolecznosc_tablica(timestamp with time zone,text,integer,text)', '49e60dfa9426439ae8b93e0dcd502b07', 'spolecznosc_zablokowani'),
    ('public.spolecznosc_dzis()', '958af6f2e2e46fa7594ad5a8ca8eaeb5', 'spolecznosc_zablokowani'),
    ('public.wpis_zglos(uuid,text)', '31ce974cbed352ee3a3787fa774c42b7', 'ZGLOSZENIE_ZA_MALO_TRENINGOW')
  ) as v(sygnatura, skrot, znacznik)
  loop
    if to_regprocedure(r.sygnatura) is null then raise exception '20261251: brak funkcji %; nic nie zmienione', r.sygnatura; end if;
    if md5(pg_get_functiondef(r.sygnatura::regprocedure)) is distinct from r.skrot and pg_get_functiondef(r.sygnatura::regprocedure) not like '%' || r.znacznik || '%' then
      raise exception '20261251: % w nieznanej wersji (md5 %): nic nie zmienione', r.sygnatura, md5(pg_get_functiondef(r.sygnatura::regprocedure));
    end if;
  end loop;
end $$;

create temp table if not exists _wpisy_c2_komunikat (komunikat text) on commit drop;
truncate _wpisy_c2_komunikat;
insert into _wpisy_c2_komunikat values ('wpisy C2: tablica, Dziś, brawa i lista braw z blokadami w obie strony; wpisy jako p:<id> na tablicy i w brawach; nowe RPC wpisy_osoby, wpis_usun, moje_blokady; wpis_zglos tylko dla kont po pierwszym treningu');

create index if not exists wpisy_created_idx on public.wpisy (created_at desc) where ukryty_at is null;
create index if not exists blokady_zablokowany_idx on public.blokady (zablokowany_id);

-- pomocnik: identyfikatory kont zablokowanych w którąkolwiek stronę (blokujący i zablokowani) względem konta p_ja; puste dla null. Bez EXECUTE dla przeglądarki:
-- wołają go tylko funkcje security definer poniżej.
create or replace function public.spolecznosc_zablokowani(p_ja uuid)
returns uuid[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(array_agg(x.id), '{}'::uuid[])
    from (select b.zablokowany_id as id from public.blokady b where b.blokujacy_id = p_ja
          union
          select b.blokujacy_id from public.blokady b where b.zablokowany_id = p_ja) x
$$;

-- lista wpisów jednej osoby (profil): właściciel widzi własne także ukryte (z flagą), trener wpisy swoich zawodników (bez ukrytych, także przy profilu prywatnym),
-- reszta tylko jawne wpisy osób z profilem publicznym, bez blokad w obie strony. Strona po p_przed (created_at ostatniego wpisu poprzedniej strony).
create or replace function public.wpisy_osoby(p_athlete_id uuid, p_limit integer default 20, p_przed timestamptz default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_ile integer := least(50, greatest(1, coalesce(p_limit, 20)));
  v_od timestamptz := now() - interval '7 days';
  v_ja uuid; v_zab uuid[]; v_cel_id uuid; v_publiczny boolean; v_coach uuid;
  v_wlasne boolean; v_trener boolean; v_lista jsonb; v_dalej timestamptz;
begin
  if v_uid is null then return null; end if;
  select a.id into v_ja from public.athletes a where a.user_id = v_uid order by a.created_at limit 1;
  v_zab := public.spolecznosc_zablokowani(v_ja);
  select a.id, a.is_public is true, a.coach_id into v_cel_id, v_publiczny, v_coach from public.athletes a where a.id = p_athlete_id;
  v_wlasne := v_cel_id is not null and v_ja is not null and v_cel_id = v_ja;
  v_trener := v_cel_id is not null and v_coach is not null and v_coach = v_uid;
  if v_cel_id is null or (not v_wlasne and (v_cel_id = any (v_zab) or (not v_trener and not v_publiczny))) then
    return jsonb_build_object('wpisy', '[]'::jsonb, 'dalej', null);
  end if;
  select jsonb_agg(jsonb_build_object(
           'id', s.id, 'klucz', 'p:' || s.id::text, 'tresc', s.tresc, 'zdjecie_sciezka', null::text, 'kiedy', s.created_at,
           'brawa', (select count(*) from public.spolecznosc_brawa b where b.klucz = 'p:' || s.id::text and not (b.kto = any (v_zab))),
           'moje', exists (select 1 from public.spolecznosc_brawa b where b.klucz = 'p:' || s.id::text and b.kto = v_ja),
           'ja', v_wlasne, 'ukryty', s.ukryty_at is not null,
           'brawo_mozliwe', (not v_wlasne and v_publiczny and s.ukryty_at is null and s.created_at > v_od and s.created_at <= now())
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
end $$;

-- twarde usunięcie WŁASNEGO wpisu razem z brawami, ich powiadomieniami w dzwonku i zgłoszeniami (kaskada); cudzy albo nieistniejący = ten sam błąd
create or replace function public.wpis_usun(p_wpis_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare v_ja uuid; v_zdj text; v_jest boolean;
begin
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  if v_ja is null then
    raise exception 'WPIS_USUN_BRAK_KONTA: konto nie ma profilu zawodnika';
  end if;
  select w.zdjecie_sciezka, true into v_zdj, v_jest from public.wpisy w where w.id = p_wpis_id and w.athlete_id = v_ja;
  if v_jest is not true then
    raise exception 'WPIS_USUN_BRAK: nie ma takiego wpisu albo nie jest Twój';
  end if;
  delete from public.spolecznosc_brawa b where b.klucz = 'p:' || p_wpis_id::text;
  delete from public.notifications n where n.type = 'brawa' and n.klucz = 'p:' || p_wpis_id::text;
  delete from public.wpisy w where w.id = p_wpis_id and w.athlete_id = v_ja;
  return jsonb_build_object('ok', true, 'zdjecie_sciezka', v_zdj);
end $$;

-- konta zablokowane przez wołającego (do ekranu Ustawień): id, imię (ta sama reguła co w Społeczności), kiedy; bez e-maili i innych danych
create or replace function public.moje_blokady()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare v_ja uuid;
begin
  if auth.uid() is null then return null; end if;
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  return coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'imie', public.spolecznosc_imie(a.full_name), 'kiedy', b.created_at) order by b.created_at desc, a.id)
                     from public.blokady b join public.athletes a on a.id = b.zablokowany_id
                    where b.blokujacy_id = v_ja), '[]'::jsonb);
end $$;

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
     where w.id = v_id and a.is_public is true and w.ukryty_at is null and not (w.athlete_id = any (v_zab))
       and w.created_at > v_od and w.created_at <= now();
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
  delete from public.spolecznosc_brawa b where b.utworzono < now() - interval '30 days';
  return jsonb_build_object('moje', v_moje, 'ile', (select count(*) from public.spolecznosc_brawa b where b.klucz = p_klucz and not (b.kto = any (public.spolecznosc_zablokowani(v_ja)))));
end $function$;

CREATE OR REPLACE FUNCTION public.spolecznosc_brawa_osoby(p_klucz text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_ja uuid;
  v_komu uuid;
  v_autor boolean;
  v_wynik jsonb;
begin
  if auth.uid() is null or p_klucz is null then return null; end if;
  select z.komu into v_komu from public.spolecznosc_zdarzenie(p_klucz) z limit 1;
  if v_komu is null then return null; end if;   -- zdarzenia nie ma dziś na tablicy: listy też nie ma
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  v_autor := v_ja is not null and v_ja = v_komu;
  select jsonb_build_object(
           'ile', count(*),
           'ukrytych', count(*) filter (where not x.widac),
           'osoby', coalesce(jsonb_agg(jsonb_build_object('imie', x.imie, 'id', x.id, 'awatar', x.awatar, 'ja', x.ja) order by x.kiedy desc, x.bid desc) filter (where x.widac), '[]'::jsonb))
    into v_wynik
    from (select b.id as bid, b.utworzono as kiedy, coalesce(b.kto = v_ja, false) as ja,
                 (a.is_public is true or v_autor or coalesce(b.kto = v_ja, false)) as widac,
                 public.spolecznosc_imie(a.full_name) as imie,
                 case when a.is_public is true then a.id end as id,
                 case when a.is_public is true then (select extract(epoch from max(o.updated_at))::bigint from storage.objects o
                                                      where o.bucket_id = 'biegamy-assets' and o.name = 'avatars/' || a.id::text || '.jpg.mini') end as awatar
            from public.spolecznosc_brawa b
            join public.athletes a on a.id = b.kto
           where b.klucz = p_klucz and b.komu = v_komu and not (b.kto = any (public.spolecznosc_zablokowani(v_ja)))
           order by b.utworzono desc, b.id desc
           limit 200) x;
  return v_wynik;
end $function$;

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
           jsonb_build_object('tresc', w.tresc, 'zdjecie_sciezka', null::text)   -- zdjęcia dopiero w paczce E (po moderacji)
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

CREATE OR REPLACE FUNCTION public.spolecznosc_dzis()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with osoby as (
    select a.id,
           public.spolecznosc_imie(a.full_name) as imie,   -- 20261248: jedna reguła imienia dla całej Społeczności
           nullif(left(btrim(coalesce(a.city, '')), 40), '') as miasto
      from public.athletes a
     where a.is_public is true
       and a.user_id is distinct from auth.uid()
       and not (a.id = any (public.spolecznosc_zablokowani((select me.id from public.athletes me where me.user_id = auth.uid() order by me.created_at limit 1))))   -- 20261251: blokada w obie strony
  ),
  biegi as (
    select l.id as log_id, l.athlete_id, l.training_type, l.distance_km, l.logged_at
      from public.training_logs l
      join osoby o on o.id = l.athlete_id
     where l.logged_at > now() - interval '24 hours'
       and l.logged_at <= now()
       and l.training_type not like '\_\_badge\_\_%'
       and public.is_run_type(l.training_type)
  ),
  ostatnie as (
    select b.log_id, b.athlete_id, b.training_type, b.distance_km, b.logged_at
      from (select distinct on (x.athlete_id) x.log_id, x.athlete_id, x.training_type, x.distance_km, x.logged_at
              from biegi x
             order by x.athlete_id, x.logged_at desc) b
     order by b.logged_at desc
     limit 2
  ),
  miasta as (
    select o.miasto, count(distinct b.athlete_id) as n
      from biegi b
      join osoby o on o.id = b.athlete_id
     where o.miasto is not null
     group by o.miasto
     order by n desc, o.miasto
     limit 3
  ),
  odznaka as (
    select ac.athlete_id, ac.badge_id, ac.earned_at,
           (ac.badge_id like 'akcja-%' or ac.badge_id like 'bieg-%') as akcji
      from public.achievements ac
      join osoby o on o.id = ac.athlete_id
     where ac.earned_at > now() - interval '7 days'
       and ac.earned_at <= now()
       and public.spolecznosc_odznaka_jawna(ac.badge_id)
     order by akcji, ac.earned_at desc
     limit 1
  )
  select jsonb_build_object(
    'osob', (select count(distinct b.athlete_id) from biegi b),
    'km', (select round(coalesce(sum(b.distance_km), 0)::numeric, 1) from biegi b),
    'miasta', coalesce((select jsonb_agg(m.miasto order by m.n desc, m.miasto) from miasta m), '[]'::jsonb),
    'od_polnocy', coalesce((select min(b.logged_at) from biegi b) >= (date_trunc('day', now() at time zone 'Europe/Warsaw') at time zone 'Europe/Warsaw'), true),
    'biegi', coalesce((select jsonb_agg(jsonb_build_object('id', s.athlete_id, 'imie', o.imie, 'miasto', o.miasto, 'rodzaj', left(s.training_type, 40),
                                                           'km', round(s.distance_km::numeric, 2), 'kiedy', s.logged_at,
                                                           'ksztalt', (select t.ksztalt_pub from public.trasy t join public.athletes az on az.id = t.athlete_id
                                                                        where t.log_id = s.log_id and t.athlete_id = s.athlete_id and az.is_public is true and az.trasy_publiczne is true),
                                                           'awatar', (select extract(epoch from max(so.updated_at))::bigint from storage.objects so where so.bucket_id = 'biegamy-assets' and so.name = 'avatars/' || s.athlete_id::text || '.jpg.mini')) order by s.logged_at desc)
                         from ostatnie s join osoby o on o.id = s.athlete_id), '[]'::jsonb),
    'odznaka', (select jsonb_build_object('id', z.athlete_id, 'imie', o.imie, 'odznaka', z.badge_id, 'akcji', z.akcji, 'kiedy', z.earned_at,
                                      'awatar', (select extract(epoch from max(so.updated_at))::bigint from storage.objects so where so.bucket_id = 'biegamy-assets' and so.name = 'avatars/' || z.athlete_id::text || '.jpg.mini'))
                    || (select jsonb_build_object('odznaki', to_jsonb((array_agg(x.badge_id order by x.earned_at desc, x.badge_id))[1:5]), 'ile', count(*))
                          from public.achievements x
                         where x.athlete_id = z.athlete_id
                           and x.earned_at > now() - interval '7 days'
                           and x.earned_at <= now()
                           and (x.earned_at at time zone 'Europe/Warsaw')::date = (z.earned_at at time zone 'Europe/Warsaw')::date
                           and public.spolecznosc_odznaka_jawna(x.badge_id))
                  from odznaka z join osoby o on o.id = z.athlete_id)
  )
$function$;

CREATE OR REPLACE FUNCTION public.wpis_zglos(p_wpis_id uuid, p_powod text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_ath uuid; v_autor uuid; v_up jsonb; n integer; v_ukryty timestamptz;
begin
  select a.id into v_ath from public.athletes a where a.user_id = auth.uid() limit 1;
  if v_ath is null then
    raise exception 'ZGLOSZENIE_BRAK_KONTA: konto nie ma profilu zawodnika';
  end if;
  if p_powod is null or p_powod not in ('spam', 'obraza', 'nieodpowiednie', 'prywatnosc', 'inne') then
    raise exception 'ZGLOSZENIE_POWOD: powód spoza listy (spam, obraza, nieodpowiednie, prywatnosc, inne)';
  end if;
  v_up := public.wpisy_uprawnienia();
  if not (v_up ->> 'moze_tekst')::boolean then
    raise exception 'ZGLOSZENIE_ZA_MALO_TRENINGOW: zgłaszać wpisy mogą konta po pierwszym treningu od 1 km';
  end if;
  select w.athlete_id into v_autor from public.wpisy w where w.id = p_wpis_id;
  if v_autor is null or v_autor = any (public.spolecznosc_zablokowani(v_ath)) then   -- wpisu osoby zablokowanej (w którąkolwiek stronę) nie ma
    raise exception 'ZGLOSZENIE_NIE_ISTNIEJE: nie ma takiego wpisu';
  end if;
  if v_autor = v_ath then
    raise exception 'ZGLOSZENIE_WLASNY_WPIS: nie można zgłosić własnego wpisu';
  end if;
  begin
    insert into public.zgloszenia (zglaszajacy_id, wpis_id, powod) values (v_ath, p_wpis_id, p_powod);
  exception when unique_violation then
    raise exception 'ZGLOSZENIE_JUZ_ISTNIEJE: ten wpis jest już przez Ciebie zgłoszony';
  end;
  select count(*) into n from public.zgloszenia z where z.wpis_id = p_wpis_id;
  if n >= 3 then
    update public.wpisy set ukryty_at = now() where id = p_wpis_id and ukryty_at is null;
  end if;
  select w.ukryty_at into v_ukryty from public.wpisy w where w.id = p_wpis_id;
  return jsonb_build_object('ok', true, 'ukryty', v_ukryty is not null);
end $function$;

revoke all on function public.spolecznosc_zablokowani(uuid) from public, anon, authenticated;
revoke all on function public.wpisy_osoby(uuid, integer, timestamptz) from public, anon, authenticated;
revoke all on function public.wpis_usun(uuid) from public, anon, authenticated;
revoke all on function public.moje_blokady() from public, anon, authenticated;
grant execute on function public.wpisy_osoby(uuid, integer, timestamptz) to authenticated;
grant execute on function public.wpis_usun(uuid) to authenticated;
grant execute on function public.moje_blokady() to authenticated;

do $$
declare f text;
begin
  foreach f in array array['public.wpisy_osoby(uuid,integer,timestamptz)', 'public.wpis_usun(uuid)', 'public.moje_blokady()', 'public.spolecznosc_zablokowani(uuid)'] loop
    if has_function_privilege('anon', f, 'EXECUTE') then raise exception 'wpisy C2: anon wykonuje %', f; end if;
    if not (select p.prosecdef and 'search_path=""' = any (coalesce(p.proconfig, array[]::text[])) from pg_proc p where p.oid = f::regprocedure) then
      raise exception 'wpisy C2: % bez security definer albo search_path', f;
    end if;
  end loop;
  foreach f in array array['public.wpisy_osoby(uuid,integer,timestamptz)', 'public.wpis_usun(uuid)', 'public.moje_blokady()'] loop
    if not has_function_privilege('authenticated', f, 'EXECUTE') then raise exception 'wpisy C2: zalogowany nie wykonuje %', f; end if;
  end loop;
  if has_function_privilege('authenticated', 'public.spolecznosc_zablokowani(uuid)', 'EXECUTE') then raise exception 'wpisy C2: pomocnik blokad dostępny dla przeglądarki'; end if;
  foreach f in array array['public.spolecznosc_zdarzenie(text)', 'public.spolecznosc_brawo(text)', 'public.spolecznosc_brawa_osoby(text)', 'public.spolecznosc_tablica(timestamptz,text,integer,text)', 'public.spolecznosc_dzis()', 'public.wpis_zglos(uuid,text)'] loop
    if has_function_privilege('anon', f, 'EXECUTE') then raise exception 'wpisy C2: anon wykonuje %', f; end if;
    if not (select p.prosecdef from pg_proc p where p.oid = f::regprocedure) then raise exception 'wpisy C2: % straciła security definer', f; end if;
  end loop;
end $$;

notify pgrst, 'reload schema';

select komunikat from _wpisy_c2_komunikat;
commit;
