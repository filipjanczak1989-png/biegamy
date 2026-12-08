CREATE OR REPLACE FUNCTION public.wpisy_moderator_dla(p_uid uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select p_uid is not null and exists (
    select 1 from public.moderatorzy m join public.athletes a on a.id = m.athlete_id where a.user_id = p_uid);
$function$
