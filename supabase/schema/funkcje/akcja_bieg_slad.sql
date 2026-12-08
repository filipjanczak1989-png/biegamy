CREATE OR REPLACE FUNCTION public.akcja_bieg_slad(l training_logs)
 RETURNS text
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select md5(coalesce(l.distance_km::numeric::text, '') || '|' || coalesce(l.duration, '') || '|' || coalesce(extract(epoch from l.logged_at)::text, ''));
$function$
