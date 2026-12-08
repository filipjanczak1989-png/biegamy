CREATE OR REPLACE FUNCTION public.wpis_zdjecie_widoczne(p_nazwa text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (
    select 1 from public.wpisy w
     where w.zdjecie_sciezka = p_nazwa and w.zdjecie_status = 'zatwierdzone' and auth.uid() is not null
       and public.wpis_widoczny_autor(w.id, (select a.id from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1)) is not null)
$function$
