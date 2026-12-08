CREATE OR REPLACE FUNCTION public.akcja_bieg_gorna_rankingu(u akcja_bieg_uczestnicy)
 RETURNS numeric
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select case when public.akcja_bieg_wersja_od((select b.regulamin_wersja from public.akcja_biegi b where b.id = u.bieg_id), 6) then 100000::numeric else u.wynik_dystans_km + 0.49 + u.wynik_dystans_km * public.akcja_bieg_wersja_od((select b.regulamin_wersja from public.akcja_biegi b where b.id = u.bieg_id), 5)::integer end;
$function$
