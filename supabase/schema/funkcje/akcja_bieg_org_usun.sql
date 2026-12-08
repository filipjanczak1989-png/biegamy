CREATE OR REPLACE FUNCTION public.akcja_bieg_org_usun(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
  declare v_id uuid;
  begin
    if auth.uid() is null or not public.auth_is_coach() then raise exception 'akcja_bieg_org_usun: tylko trener' using errcode = '42501'; end if;
    delete from public.akcja_bieg_wyniki_org o where o.id = p_id and o.wpisal = auth.uid() returning o.id into v_id;
    if v_id is null then return jsonb_build_object('ok', false, 'powod', 'nie_ma'); end if;
    return jsonb_build_object('ok', true);
  end $function$
