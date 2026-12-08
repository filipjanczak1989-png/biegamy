CREATE OR REPLACE FUNCTION public.spolecznosc_brawa_osoby(p_klucz text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_ja uuid;
  v_komu uuid;
  v_autor boolean;
  v_wynik jsonb;
begin
  if auth.uid() is null or p_klucz is null then return null; end if;
  select z.komu into v_komu from public.spolecznosc_zdarzenie(p_klucz) z limit 1;
  if v_komu is null then return null; end if;   -- zdarzenia nie ma dziś na tablicy: listy też nie ma
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  v_autor := v_ja is not null and v_ja = v_komu;
  select jsonb_build_object(
           'ile', count(*),
           'ukrytych', count(*) filter (where not x.widac),
           'osoby', coalesce(jsonb_agg(jsonb_build_object('imie', x.imie, 'id', x.id, 'awatar', x.awatar, 'ja', x.ja) order by x.kiedy desc, x.bid desc) filter (where x.widac), '[]'::jsonb))
    into v_wynik
    from (select b.id as bid, b.utworzono as kiedy, coalesce(b.kto = v_ja, false) as ja,
                 (a.is_public is true or v_autor or coalesce(b.kto = v_ja, false)) as widac,
                 public.spolecznosc_imie(a.full_name) as imie,
                 case when a.is_public is true then a.id end as id,
                 case when a.is_public is true then (select extract(epoch from max(o.updated_at))::bigint from storage.objects o
                                                      where o.bucket_id = 'biegamy-assets' and o.name = 'avatars/' || a.id::text || '.jpg.mini') end as awatar
            from public.spolecznosc_brawa b
            join public.athletes a on a.id = b.kto
           where b.klucz = p_klucz and b.komu = v_komu and not (b.kto = any (public.spolecznosc_zablokowani(v_ja)))
           order by b.utworzono desc, b.id desc
           limit 200) x;
  return v_wynik;
end $function$
