CREATE OR REPLACE FUNCTION public.akcja_ulica_publiczna(p_slug text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_start timestamptz; u public.akcja_ulica; v_odb text[] := '{}'; v_imiona jsonb; v_bez integer; v_cegly jsonb; v_n integer;
begin
  select wystartowala_at into v_start from public.akcje where slug = p_slug;
  if v_start is null then
    return jsonb_build_object('odblokowane', '[]'::jsonb, 'imiona', '[]'::jsonb, 'bez_imienia', 0, 'cegly', '[]'::jsonb, 'cegly_n', 0);
  end if;
  select * into u from public.akcja_ulica where akcja_slug = p_slug;
  if found and u.kwota_zl is not null and u.cel_zl is not null then
    if u.kwota_zl * 100 >= u.cel_zl * 25 then v_odb := v_odb || 'latarnie'::text; end if;
    if u.kwota_zl * 100 >= u.cel_zl * 50 then v_odb := v_odb || 'plac_zabaw'::text; end if;
    if u.kwota_zl * 100 >= u.cel_zl * 100 then v_odb := v_odb || 'park'::text; end if;
  end if;
  select coalesce(jsonb_agg(c.imie order by c.dodano, c.id) filter (where c.zgoda), '[]'::jsonb), (count(*) filter (where not c.zgoda))::integer, count(*)::integer
    into v_imiona, v_bez, v_n from public.akcja_cegielki c where c.akcja_slug = p_slug;
  -- Murek darczyńców (20261109_akcja_po_starcie): najpierw złote, potem najnowsze. Imię tylko przy zgodzie, bez kwoty. Najwyżej 500 (reszta jako cegly_n).
  select coalesce(jsonb_agg(jsonb_build_object('i', case when x.zgoda then x.imie end, 'z', x.zlota) order by x.dodano desc, x.id desc), '[]'::jsonb)
    into v_cegly from (select c.imie, c.zgoda, c.zlota, c.dodano, c.id from public.akcja_cegielki c where c.akcja_slug = p_slug
                        order by c.dodano desc, c.id desc limit 500) x;
  return jsonb_build_object('odblokowane', to_jsonb(v_odb), 'imiona', v_imiona, 'bez_imienia', v_bez, 'cegly', v_cegly, 'cegly_n', v_n);
exception when others then
  -- Woła ją licznik akcji: awaria dodatków do rysunku nie może zabrać licznika.
  return jsonb_build_object('odblokowane', '[]'::jsonb, 'imiona', '[]'::jsonb, 'bez_imienia', 0, 'cegly', '[]'::jsonb, 'cegly_n', 0);
end $function$
