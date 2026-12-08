CREATE OR REPLACE FUNCTION public.wpis_widoczny_autor(p_wpis_id uuid, p_ja uuid)
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select w.athlete_id
    from public.wpisy w
    join public.athletes a on a.id = w.athlete_id
   where w.id = p_wpis_id and p_ja is not null
     and (w.athlete_id = p_ja or (w.ukryty_at is null and a.is_public is true and not (w.athlete_id = any (public.spolecznosc_zablokowani(p_ja)))))
$function$
