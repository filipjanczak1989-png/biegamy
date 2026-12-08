CREATE OR REPLACE FUNCTION public.wpisy_komentarze_kasuj_powiadomienia()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  delete from public.notifications n where n.type = 'wpis_komentarz' and n.klucz = 'p:' || old.wpis_id::text || ':k:' || old.id::text;
  return old;
end $function$
