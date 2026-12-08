CREATE OR REPLACE FUNCTION public.akcja_kafel_ukryty(p_slug text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select auth.uid() is not null and exists (select 1 from public.akcja_ukryte where user_id = auth.uid() and akcja_slug = p_slug);
$function$
