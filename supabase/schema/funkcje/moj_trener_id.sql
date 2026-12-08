CREATE OR REPLACE FUNCTION public.moj_trener_id()
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select t.id
    from public.athletes a
    join public.athletes t on t.user_id = a.coach_id
   where a.user_id = auth.uid()
   limit 1;
$function$
