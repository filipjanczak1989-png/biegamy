CREATE OR REPLACE FUNCTION public.wpis_komentarze(p_wpis_id uuid, p_limit integer DEFAULT 20, p_przed timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_ja uuid; v_aut uuid;
begin
  if auth.uid() is null then return null; end if;
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  v_aut := public.wpis_widoczny_autor(p_wpis_id, v_ja);
  if v_aut is null then return null; end if;
  return public.wpis_komentarze_strona(p_wpis_id, v_ja, v_aut, p_limit, p_przed);
end $function$
