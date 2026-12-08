CREATE OR REPLACE FUNCTION public.akcja_filmy_konta(p_slug text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare a public.akcje; v_progi jsonb := '[]'::jsonb; v_widziane jsonb := '[]'::jsonb;
begin
  select * into a from public.akcje where slug = p_slug;
  if not found or a.wystartowala_at is null or auth.uid() is null then
    return jsonb_build_object('progi', '[]'::jsonb, 'obejrzane', '[]'::jsonb);
  end if;
  -- Progi: id i próg zawsze (front wie, kiedy zagrać), adres tylko na prawdziwej akcji przy zgodzie na wizerunek. Próba dostaje adresy z akcja-proba-wizerunek.
  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id', f->>'id', 'km', f->'km', 'pct', f->'pct',
                    'url', case when a.wizerunek_zgoda and not a.testowa then f->>'url' end)) order by n), '[]'::jsonb)
    into v_progi
    from jsonb_array_elements(a.filmy_progow) with ordinality as x(f, n)
   where coalesce(f->>'id', '') ~ '^[a-z0-9][a-z0-9-]{0,39}$' and (jsonb_typeof(f->'km') = 'number' or jsonb_typeof(f->'pct') = 'number');
  select coalesce(jsonb_agg(o.film order by o.obejrzano, o.film), '[]'::jsonb) into v_widziane
    from public.akcja_filmy_obejrzane o
   where o.user_id = auth.uid() and o.akcja_slug = p_slug and (not a.testowa or o.obejrzano >= a.wystartowala_at);
  return jsonb_build_object('progi', v_progi, 'obejrzane', v_widziane);
end $function$
