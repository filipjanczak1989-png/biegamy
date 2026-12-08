CREATE OR REPLACE FUNCTION public.plan__dzien(p_d date)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE PARALLEL SAFE
 SET search_path TO 'pg_catalog'
AS $function$
  select (array['poniedziałek', 'wtorek', 'środę', 'czwartek', 'piątek', 'sobotę', 'niedzielę'])[extract(isodow from p_d)::int] || ' ' || extract(day from p_d)::int || '.' || lpad(extract(month from p_d)::int::text, 2, '0');
$function$
