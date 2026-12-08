CREATE OR REPLACE FUNCTION public.wpis_komentarze_strona(p_wpis_id uuid, p_ja uuid, p_wpis_autor uuid, p_limit integer, p_przed timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_n integer := least(50, greatest(1, coalesce(p_limit, 20)));
  v_zab uuid[] := public.spolecznosc_zablokowani(p_ja);
  v_lista jsonb; v_wiecej boolean; v_najstarszy timestamptz;
begin
  with k as (
    select c.id, c.athlete_id, c.tresc, c.created_at, c.ukryty_at
      from public.wpisy_komentarze c
     where c.wpis_id = p_wpis_id and (c.ukryty_at is null or c.athlete_id = p_ja) and not (c.athlete_id = any (v_zab))
       and (p_przed is null or c.created_at < p_przed)
     order by c.created_at desc, c.id desc
     limit v_n + 1
  ), r as (
    select k.*, row_number() over (order by k.created_at desc, k.id desc) as rn from k
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', r.id,
           'autor', jsonb_build_object('id', case when a.id = p_ja or a.is_public is true then a.id end, 'imie', public.spolecznosc_imie(a.full_name),
                      'awatar', (select extract(epoch from max(o.updated_at))::bigint from storage.objects o where o.bucket_id = 'biegamy-assets' and o.name = 'avatars/' || a.id::text || '.jpg.mini')),
           'tresc', r.tresc, 'kiedy', r.created_at, 'ja', a.id = p_ja, 'moje', a.id = p_ja,
           'moge_usunac', (a.id = p_ja or p_wpis_autor = p_ja), 'ukryty', r.ukryty_at is not null
         ) order by r.created_at, r.id) filter (where r.rn <= v_n), '[]'::jsonb),
         count(*) > v_n, min(r.created_at) filter (where r.rn <= v_n)
    into v_lista, v_wiecej, v_najstarszy
    from r join public.athletes a on a.id = r.athlete_id;
  return jsonb_build_object('komentarze', v_lista, 'dalej', case when v_wiecej then v_najstarszy end);
end $function$
