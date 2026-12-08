CREATE OR REPLACE FUNCTION public.athletes_trasy_odpowiedz()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  new.trasy_odpowiedz := case when new.trasy_publiczne then 'tak' else 'profil' end;
  new.trasy_odpowiedz_at := now();
  return new;
end $function$
