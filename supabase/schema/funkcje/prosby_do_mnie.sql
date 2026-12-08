CREATE OR REPLACE FUNCTION public.prosby_do_mnie()
 RETURNS TABLE(id uuid, athlete_id uuid, imie text, utworzono timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select p.id, p.athlete_id, a.full_name, p.utworzono
    from public.prosby_trenera p join public.athletes a on a.id = p.athlete_id
   where p.status = 'oczekuje' and p.coach_id = auth.uid()
   order by p.utworzono, p.id
$function$
