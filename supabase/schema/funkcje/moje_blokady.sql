CREATE OR REPLACE FUNCTION public.moje_blokady()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_ja uuid;
begin
  if auth.uid() is null then return null; end if;
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  return coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'imie', public.spolecznosc_imie(a.full_name), 'kiedy', b.created_at) order by b.created_at desc, a.id)
                     from public.blokady b join public.athletes a on a.id = b.zablokowany_id
                    where b.blokujacy_id = v_ja), '[]'::jsonb);
end $function$
