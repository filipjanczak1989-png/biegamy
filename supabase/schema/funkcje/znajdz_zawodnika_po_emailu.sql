CREATE OR REPLACE FUNCTION public.znajdz_zawodnika_po_emailu(p_email text)
 RETURNS TABLE(id uuid, full_name text, coach_id uuid, user_id uuid)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select a.id, a.full_name, a.coach_id, a.user_id
    from public.athletes a
   where public.auth_is_coach()
     and lower(a.email) = lower(trim(coalesce(p_email, '')))
   limit 1;
$function$
