CREATE OR REPLACE FUNCTION public.nowe_konta_trenera()
 RETURNS TABLE(id uuid, full_name text, created_at timestamp with time zone, goal text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select a.id, a.full_name, a.created_at, a.goal
    from public.athletes a
   where public.auth_is_coach()
   order by a.created_at desc
   limit 10;
$function$
