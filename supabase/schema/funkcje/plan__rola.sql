CREATE OR REPLACE FUNCTION public.plan__rola(p_athlete uuid, p_coach uuid)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select case when auth.uid() is null then null
              when exists (select 1 from public.athletes a where a.id = p_athlete and a.user_id = auth.uid()) then 'zawodnik'
              when p_coach is not null and p_coach = auth.uid() then 'trener' end;
$function$
