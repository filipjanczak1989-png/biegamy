CREATE OR REPLACE FUNCTION public.forma_statystyki(p_athlete_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
 SET jit TO 'off'
AS $function$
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
end $function$
