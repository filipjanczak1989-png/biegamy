CREATE OR REPLACE FUNCTION public.wpis_szczegol(p_wpis_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_ja uuid; v_aut uuid; v_zab uuid[]; v_wynik jsonb;
begin
  if auth.uid() is null then return null; end if;
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  v_aut := public.wpis_widoczny_autor(p_wpis_id, v_ja);
  if v_aut is null then return null; end if;
  v_zab := public.spolecznosc_zablokowani(v_ja);
  select jsonb_build_object(
           'rodzaj', 'wpis', 'klucz', 'p:' || w.id::text, 'id', case when a.id = v_ja or a.is_public is true then a.id end, 'imie', public.spolecznosc_imie(a.full_name),
           'miasto', nullif(left(btrim(coalesce(a.city, '')), 40), ''),
           'awatar', (select extract(epoch from max(o.updated_at))::bigint from storage.objects o where o.bucket_id = 'biegamy-assets' and o.name = 'avatars/' || a.id::text || '.jpg.mini'),
           'kiedy', w.created_at,
           'brawa', (select count(*) from public.spolecznosc_brawa b where b.klucz = 'p:' || w.id::text and not (b.kto = any (v_zab))),
           'moje', exists (select 1 from public.spolecznosc_brawa b where b.klucz = 'p:' || w.id::text and b.kto = v_ja),
           'ja', a.id = v_ja, 'tresc', w.tresc, 'zdjecie_sciezka', case when w.zdjecie_sciezka is null or w.zdjecie_status is distinct from 'zatwierdzone' then null when public.wpis_zdjecie_widoczne(w.zdjecie_sciezka) then w.zdjecie_sciezka end /* 20261255 */,
           'komentarze', (select count(*) from public.wpisy_komentarze k where k.wpis_id = w.id and (k.ukryty_at is null or k.athlete_id = v_ja) and not (k.athlete_id = any (v_zab))),
           'ostatnie_komentarze', public.wpis_komentarze_strona(w.id, v_ja, v_aut, 3, null) -> 'komentarze',
           'ukryty', w.ukryty_at is not null)
    into v_wynik
    from public.wpisy w join public.athletes a on a.id = w.athlete_id
   where w.id = p_wpis_id;
  return v_wynik;
end $function$
