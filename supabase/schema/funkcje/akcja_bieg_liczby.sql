CREATE OR REPLACE FUNCTION public.akcja_bieg_liczby(p_bieg uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select jsonb_build_object(
    'zapisani', count(*) filter (where u.wycofany_at is null),
    'zapisani_na', coalesce((select jsonb_object_agg(d::text, n) from (select y.dystans_km d, count(*) n from public.akcja_bieg_uczestnicy y where y.bieg_id = p_bieg and y.wycofany_at is null and y.rodzaj = 'ja' group by 1) q), '{}'::jsonb),
    'dzieci', count(*) filter (where u.wycofany_at is null and u.rodzaj = 'dziecko'),
    'ukonczyli_n', count(*) filter (where u.wycofany_at is null and u.ukonczony_at is not null)
                   + (select count(*) from public.akcja_bieg_wyniki_org o where o.bieg_id = p_bieg),   -- 20261233: wpisy organizatora, liczba = wiersze listy „ukończyli”
    'zlote', count(*) filter (where u.wycofany_at is null and u.odznaka = 'zlota'))
  from public.akcja_bieg_uczestnicy u where u.bieg_id = p_bieg;
$function$
