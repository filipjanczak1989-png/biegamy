CREATE OR REPLACE FUNCTION public.kontakt_zablokowani_moje()
 RETURNS uuid[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select public.kontakt_zablokowani((select a.id from public.athletes a where a.user_id = (select auth.uid()) order by a.created_at limit 1))
$function$
