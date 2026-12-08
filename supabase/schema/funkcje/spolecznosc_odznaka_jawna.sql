CREATE OR REPLACE FUNCTION public.spolecznosc_odznaka_jawna(p_badge text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE PARALLEL SAFE
 SET search_path TO ''
AS $function$
  select p_badge is not null and p_badge not in ('akcja-sponsor', 'pionier_biegamy')
$function$
