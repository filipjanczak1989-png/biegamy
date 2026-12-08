CREATE OR REPLACE FUNCTION public.trasy_mapa_tylko_ze_zgoda()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  if not exists (select 1 from public.athletes a where a.id = new.athlete_id and a.is_public is true and a.trasy_publiczne is true) then return null; end if;
  if not exists (select 1 from public.training_logs l where l.id = new.log_id and l.athlete_id = new.athlete_id) then return null; end if;
  return new;
end $function$
