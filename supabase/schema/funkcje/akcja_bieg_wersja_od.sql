CREATE OR REPLACE FUNCTION public.akcja_bieg_wersja_od(p_wersja text, p_min integer)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select coalesce(substring(p_wersja from '^2026-11-v([0-9]{1,4})$')::integer >= p_min, false);
$function$
