-- 20261258_forma_statystyki.sql — Forma, część bazy: sumy okresowe treningów jednej osoby jedną funkcją tylko do odczytu.
--
-- 1. forma_czas_s(text): parser czasu treningu wydzielony z suma_biegowa, ta sama reguła: „m:ss” / „mm:ss” albo „h:mm:ss”
--    (wzorzec ^[0-9]+:[0-9]{2}(:[0-9]{2})?$). Inny zapis (sama liczba, pusty, uszkodzony) = null. Bez uprawnień dla przeglądarki i EF:
--    wołają go tylko funkcje security definer poniżej.
-- 2. suma_biegowa(athlete, od, do): ciało przepisane na forma_czas_s, wynik bez zmian (karta miesiąca w share-card i miesiac-cron
--    liczą jak przedtem; test porównuje starą i nową wersję na wszystkich kontach i miesiącach żywej bazy). Sygnatura, ustawienia
--    i uprawnienia bez zmian (create or replace zachowuje granty: tylko service_role).
-- 3. forma_statystyki(p_athlete_id uuid) → jsonb. Okresy w czasie warszawskim: tydzień pn–nd, poprzedni tydzień, miesiąc, rok, całość,
--    26 tygodni, 12 miesięcy, lata, seria tygodni, najdłuższy bieg. Biegi = is_run_type i dystans > 0 (jak suma_biegowa); inne aktywności
--    osobno (liczba, km). Odpoczynek, odznaki (__badge__) i wpisy z przyszłości pominięte.
--    Dostęp: właściciel i jego trener → poziom „pelny” (z polem prywatne: tętno, typy aktywności w roku, id najdłuższego biegu);
--    zalogowany obcy przy profilu publicznym i bez blokady w żadną stronę → poziom „publiczny” (bez tętna i bez id treningu, także przy
--    hr_public); w każdym innym wypadku (prywatny, blokada, brak profilu) → null, bez rozróżnienia przyczyny. Brak zalogowania →
--    FORMA_NIEZALOGOWANY. EXECUTE tylko authenticated i service_role, anon nic. TSB i obciążenia baza nie liczy.
--    Najdłuższy bieg pomija biegi z tempem szybszym niż 2:30/km (150 s/km) i biegi ponad 100 km bez czasu; bez górnego limitu km.
-- Test po skutku (wycofana transakcja): tools/forma-test.sh (przed wdrożeniem z FORMA_Z_MIGRACJA=1).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-forma-baza/supabase/migrations/20261258_forma_statystyki.sql" ; echo "kod: $?"
-- Wycofanie: 20261258_WYCOFANIE_forma_statystyki.sql.

begin;

do $$
begin
  if to_regprocedure('public.suma_biegowa(uuid,timestamptz,timestamptz)') is null or to_regprocedure('public.is_run_type(text)') is null
     or to_regprocedure('public.spolecznosc_zablokowani(uuid)') is null then
    raise exception '20261258: brak suma_biegowa, is_run_type albo spolecznosc_zablokowani; nic nie zmienione';
  end if;
end $$;

create or replace function public.forma_czas_s(p_czas text)
returns bigint
language sql
immutable
set search_path = ''
as $$
  select case
    when p_czas !~ '^[0-9]+:[0-9]{2}(:[0-9]{2})?$' then null
    when length(p_czas) - length(replace(p_czas, ':', '')) = 2
      then split_part(p_czas, ':', 1)::bigint * 3600 + split_part(p_czas, ':', 2)::bigint * 60 + split_part(p_czas, ':', 3)::bigint
    else split_part(p_czas, ':', 1)::bigint * 60 + split_part(p_czas, ':', 2)::bigint
  end
$$;
comment on function public.forma_czas_s(text) is 'Forma (20261258): czas treningu w sekundach z „m:ss” albo „h:mm:ss” (reguła suma_biegowa); inny zapis = null.';
revoke all on function public.forma_czas_s(text) from public, anon, authenticated;
grant execute on function public.forma_czas_s(text) to service_role;

create or replace function public.suma_biegowa(p_athlete_id uuid, p_od timestamptz, p_do timestamptz)
returns table(suma numeric, ile integer, najdluzszy numeric, sekundy bigint)
language sql
stable
security definer
set search_path = 'public', 'pg_temp'
as $function$
  select
    coalesce(sum(t.distance_km), 0)::numeric                       as suma,
    count(*)::integer                                              as ile,
    coalesce(max(t.distance_km), 0)::numeric                       as najdluzszy,
    coalesce(sum(coalesce(public.forma_czas_s(t.duration), 0)), 0)::bigint as sekundy   -- 20261258: wspólny parser z forma_statystyki
  from public.training_logs t
  where t.athlete_id = p_athlete_id
    and t.logged_at >= p_od
    and t.logged_at <  p_do
    and t.distance_km > 0
    and coalesce(t.training_type, '') not like '\_\_badge\_\_%'
    and public.is_run_type(t.training_type);
$function$;

create or replace function public.forma_statystyki(p_athlete_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
set jit = off
as $$
declare
  v_ja uuid; v_cel record; v_pelny boolean; v_teraz timestamp; v_w0 timestamp; v_m0 timestamp; v_y0 timestamp;
  v_wynik jsonb;
begin
  if auth.uid() is null then
    raise exception 'FORMA_NIEZALOGOWANY: brak zalogowanego konta';
  end if;
  select a.id, a.user_id, a.coach_id, a.is_public into v_cel from public.athletes a where a.id = p_athlete_id;
  if v_cel.id is null then return null; end if;
  v_pelny := v_cel.user_id = auth.uid() or v_cel.coach_id = auth.uid();
  if not coalesce(v_pelny, false) then
    v_pelny := false;
    if v_cel.is_public is not true then return null; end if;
    select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
    if v_ja is not null and v_cel.id = any (public.spolecznosc_zablokowani(v_ja)) then return null; end if;
  end if;

  v_teraz := now() at time zone 'Europe/Warsaw';
  v_w0 := date_trunc('week', v_teraz);
  v_m0 := date_trunc('month', v_teraz);
  v_y0 := date_trunc('year', v_teraz);

  with t as (
    select l.id, l.logged_at at time zone 'Europe/Warsaw' as lok, lower(btrim(l.training_type)) as typ,
           coalesce(public.is_run_type(l.training_type), false) and coalesce(l.distance_km, 0) > 0 as bieg,
           coalesce(public.is_run_type(l.training_type), false) as run,
           case when l.distance_km > 0 then l.distance_km end as km,
           nullif(public.forma_czas_s(l.duration), 0) as czas, l.elevation_gain as el, l.heart_rate as hr
      from public.training_logs l
     where l.athlete_id = v_cel.id
       and l.logged_at <= now()
       and l.training_type is not null
       and l.training_type not like '\_\_badge\_\_%'
       and lower(btrim(l.training_type)) <> 'odpoczynek'
  ),
  okresy(grupa, nr, od, do_) as (
    select 'tydzien', 0, v_w0, v_w0 + interval '7 days'
    union all select 'poprzedni_tydzien', 0, v_w0 - interval '7 days', v_w0
    union all select 'miesiac', 0, v_m0, v_m0 + interval '1 month'
    union all select 'rok', 0, v_y0, v_y0 + interval '1 year'
    union all select 'calosc', 0, (select date_trunc('day', min(t.lok)) from t), 'infinity'::timestamp
    union all select 'tygodnie', g, v_w0 - (25 - g) * interval '7 days', v_w0 - (24 - g) * interval '7 days' from generate_series(0, 25) g
    union all select 'miesiace', g, v_m0 - (11 - g) * interval '1 month', v_m0 - (10 - g) * interval '1 month' from generate_series(0, 11) g
    union all select 'lata', g, make_timestamp(g, 1, 1, 0, 0, 0), make_timestamp(g + 1, 1, 1, 0, 0, 0)
      from generate_series((select extract(year from min(t.lok))::integer from t), extract(year from v_teraz)::integer) g
  ),
  wyniki as (
    select o.grupa, o.nr, jsonb_build_object(
             'od', o.od::date,
             'treningi', count(t.lok),
             'liczba', count(t.lok) filter (where t.bieg),
             'km', round(coalesce(sum(t.km) filter (where t.bieg), 0), 2),
             'czas_s', sum(t.czas) filter (where t.bieg),
             'czas_liczba', count(t.czas) filter (where t.bieg),
             'przewyzszenie_m', sum(t.el) filter (where t.bieg),
             'przewyzszenie_liczba', count(t.el) filter (where t.bieg),
             'inne_liczba', count(t.lok) filter (where not t.run),
             'inne_km', round(coalesce(sum(t.km) filter (where not t.run), 0), 2)) as w
      from okresy o
      left join t on t.lok >= o.od and t.lok < o.do_
     group by o.grupa, o.nr, o.od
  ),
  najd as (
    select t.id, jsonb_build_object('km', round(t.km, 2), 'data', t.lok::date, 'czas_s', t.czas, 'typ', t.typ) as w
      from t
     where t.bieg
       and not (t.czas is not null and t.czas < 150 * t.km)
       and not (t.km > 100 and t.czas is null)
     order by t.km desc, t.lok
     limit 1
  ),
  tyg as (select distinct date_trunc('week', t.lok) as d from t),
  start as (select case when exists (select 1 from tyg where tyg.d = v_w0) then v_w0 else v_w0 - interval '7 days' end as s),
  kolejne as (select tyg.d, row_number() over (order by tyg.d desc) as rn from tyg, start where tyg.d <= start.s),
  tetno as (
    select o.k, jsonb_build_object('sr', round(avg(t.hr))::integer, 'liczba', count(t.hr)) as w
      from (values ('tydzien', v_w0, v_w0 + interval '7 days'), ('poprzedni_tydzien', v_w0 - interval '7 days', v_w0),
                   ('miesiac', v_m0, v_m0 + interval '1 month'), ('rok', v_y0, v_y0 + interval '1 year'),
                   ('calosc', '-infinity'::timestamp, 'infinity'::timestamp)) o(k, od, do_)
      left join t on t.bieg and t.hr between 30 and 230 and t.lok >= o.od and t.lok < o.do_
     group by o.k
  ),
  typy as (
    select left(t.typ, 40) as typ, count(*) as n, round(coalesce(sum(t.km), 0), 2) as km, sum(t.czas) as cz
      from t where t.lok >= v_y0 group by 1
  )
  select jsonb_build_object(
    'poziom', case when v_pelny then 'pelny' else 'publiczny' end,
    'athlete_id', v_cel.id,
    'dzis', v_teraz::date,
    'tydzien', (select w from wyniki where grupa = 'tydzien'),
    'poprzedni_tydzien', (select w from wyniki where grupa = 'poprzedni_tydzien'),
    'miesiac', (select w from wyniki where grupa = 'miesiac'),
    'rok', (select w from wyniki where grupa = 'rok'),
    'calosc', (select w from wyniki where grupa = 'calosc'),
    'tygodnie', (select jsonb_agg(w order by nr) from wyniki where grupa = 'tygodnie'),
    'miesiace', (select jsonb_agg(w order by nr) from wyniki where grupa = 'miesiace'),
    'lata', coalesce((select jsonb_agg(w order by nr) from wyniki where grupa = 'lata'), '[]'::jsonb),
    'seria_tygodni', (select count(*) from kolejne, start where kolejne.d = start.s - (kolejne.rn - 1) * interval '7 days'),
    'najdluzszy_bieg', (select w from najd),
    'prywatne', case when v_pelny then jsonb_build_object(
                  'najdluzszy_bieg_id', (select id from najd),
                  'tetno', (select jsonb_object_agg(k, w) from tetno),
                  'typy_rok', coalesce((select jsonb_agg(jsonb_build_object('typ', typ, 'liczba', n, 'km', km, 'czas_s', cz) order by n desc, typ) from typy), '[]'::jsonb)) end)
    into v_wynik;
  return v_wynik;
end $$;
comment on function public.forma_statystyki(uuid) is 'Forma (20261258): sumy okresowe treningów (czas warszawski); właściciel i trener pełny zestaw, obcy przy profilu publicznym bez blokady pola publiczne, inaczej null.';
revoke all on function public.forma_statystyki(uuid) from public, anon;
grant execute on function public.forma_statystyki(uuid) to authenticated, service_role;

do $$
begin
  if to_regprocedure('public.forma_statystyki(uuid)') is null or to_regprocedure('public.forma_czas_s(text)') is null
     or has_function_privilege('anon', 'public.forma_statystyki(uuid)', 'EXECUTE')
     or not has_function_privilege('authenticated', 'public.forma_statystyki(uuid)', 'EXECUTE')
     or has_function_privilege('authenticated', 'public.forma_czas_s(text)', 'EXECUTE')
     or has_function_privilege('anon', 'public.forma_czas_s(text)', 'EXECUTE')
     or has_function_privilege('authenticated', 'public.suma_biegowa(uuid,timestamptz,timestamptz)', 'EXECUTE')
     or has_function_privilege('anon', 'public.suma_biegowa(uuid,timestamptz,timestamptz)', 'EXECUTE')
     or not has_function_privilege('service_role', 'public.suma_biegowa(uuid,timestamptz,timestamptz)', 'EXECUTE') then
    raise exception '20261258: stan po migracji niezgodny z oczekiwanym (funkcje albo uprawnienia)';
  end if;
end $$;

notify pgrst, 'reload schema';

select '20261258: forma_czas_s, suma_biegowa (wspólny parser), forma_statystyki gotowe' as komunikat;
commit;
