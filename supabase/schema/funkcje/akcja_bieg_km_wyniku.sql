CREATE OR REPLACE FUNCTION public.akcja_bieg_km_wyniku(u akcja_bieg_uczestnicy)
 RETURNS numeric
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select coalesce((select l.distance_km from public.training_logs l where l.id = u.wynik_log_id and l.athlete_id = u.konto_id), (u.wynik_zamrozony ->> 'km')::numeric, u.wynik_dystans_km::numeric);
$function$
