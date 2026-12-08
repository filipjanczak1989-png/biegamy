CREATE OR REPLACE FUNCTION public.athletes_trasy_mapa_kasuj()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  if new.trasy_publiczne is not true or new.is_public is not true then
    delete from public.trasy_mapa where athlete_id = new.id;
  end if;
  return null;
end $function$
