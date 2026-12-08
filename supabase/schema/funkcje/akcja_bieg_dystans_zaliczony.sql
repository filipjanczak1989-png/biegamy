CREATE OR REPLACE FUNCTION public.akcja_bieg_dystans_zaliczony(p_dystanse integer[], p_km numeric)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select max(d) from unnest(p_dystanse) d where p_km >= d * 0.98;
$function$
