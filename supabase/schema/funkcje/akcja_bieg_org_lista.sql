CREATE OR REPLACE FUNCTION public.akcja_bieg_org_lista(p_slug text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  declare b public.akcja_biegi;
  begin
    if auth.uid() is null or not public.auth_is_coach() then raise exception 'akcja_bieg_org_lista: tylko trener' using errcode = '42501'; end if;
    select * into b from public.akcja_biegi where slug = p_slug;
    if not found then return '[]'::jsonb; end if;
    return coalesce((select jsonb_agg(jsonb_build_object('id', o.id, 'imie', o.imie, 'dystans_km', o.dystans_km, 'wynik_s', o.wynik_s, 'moj', o.wpisal = auth.uid(), 'utworzono', o.utworzono)
                       order by o.utworzono desc) from public.akcja_bieg_wyniki_org o where o.bieg_id = b.id), '[]'::jsonb);
  end $function$
