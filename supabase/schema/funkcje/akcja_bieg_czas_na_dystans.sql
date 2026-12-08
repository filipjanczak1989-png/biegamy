CREATE OR REPLACE FUNCTION public.akcja_bieg_czas_na_dystans(p_s integer, p_km numeric, p_d integer, p_z_tempa boolean)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select case when p_s is null or p_km is null or p_km <= 0 or p_d is null or p_d <= 0 then null
              when p_km <= p_d + 0.49 then p_s
              when p_z_tempa and p_km <= 2 * p_d + 0.49 then round(p_s * p_d / p_km)::integer end;
$function$
