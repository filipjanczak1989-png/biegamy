CREATE OR REPLACE FUNCTION public.spolecznosc_zablokowani(p_ja uuid)
 RETURNS uuid[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(array_agg(x.id), '{}'::uuid[])
    from (select b.zablokowany_id as id from public.blokady b where b.blokujacy_id = p_ja
          union
          select b.blokujacy_id from public.blokady b where b.zablokowany_id = p_ja) x
$function$
