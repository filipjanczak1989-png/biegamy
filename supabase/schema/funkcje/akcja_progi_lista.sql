CREATE OR REPLACE FUNCTION public.akcja_progi_lista(p_cel numeric, p_suma numeric)
 RETURNS SETOF numeric
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select p from generate_series(1000::numeric, floor(coalesce(p_suma, 0) / 1000) * 1000, 1000::numeric) p where p_cel is null or p < p_cel
  union
  select p_cel where p_cel is not null and coalesce(p_suma, 0) >= p_cel
$function$
