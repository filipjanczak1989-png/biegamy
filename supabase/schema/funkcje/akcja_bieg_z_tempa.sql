CREATE OR REPLACE FUNCTION public.akcja_bieg_z_tempa(u akcja_bieg_uczestnicy, b akcja_biegi)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select coalesce(public.akcja_bieg_czas_biegu(u, b) is not null and public.akcja_bieg_km_wyniku(u) > u.wynik_dystans_km + 0.49, false);
$function$
