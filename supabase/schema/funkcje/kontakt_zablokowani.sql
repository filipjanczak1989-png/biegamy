CREATE OR REPLACE FUNCTION public.kontakt_zablokowani(p_ja uuid)
 RETURNS uuid[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(array_agg(x.id), '{}'::uuid[])
    from (select b.zablokowany_id as id from public.blokady b where b.blokujacy_id = p_ja
          union
          select b.blokujacy_id from public.blokady b where b.zablokowany_id = p_ja) x
   where not exists (select 1 from public.athletes m join public.athletes o on o.id = x.id
                      where m.id = p_ja and ((m.coach_id is not null and m.coach_id = o.user_id) or (o.coach_id is not null and o.coach_id = m.user_id)))
$function$
