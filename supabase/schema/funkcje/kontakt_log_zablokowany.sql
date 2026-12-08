CREATE OR REPLACE FUNCTION public.kontakt_log_zablokowany(p_log uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce((select l.athlete_id = any (public.kontakt_zablokowani_moje()) from public.training_logs l where l.id = p_log), false)
$function$
