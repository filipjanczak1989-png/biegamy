CREATE OR REPLACE FUNCTION public.wpisy_osoby(p_athlete_id uuid, p_limit integer DEFAULT 20, p_przed timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := auth.uid();
  v_ile integer := least(50, greatest(1, coalesce(p_limit, 20)));
  v_od timestamptz := now() - interval '7 days';
  v_ja uuid; v_zab uuid[]; v_kz uuid[]; v_cel_id uuid; v_publiczny boolean; v_coach uuid;
  v_wlasne boolean; v_trener boolean; v_lista jsonb; v_dalej timestamptz;
begin
  if v_uid is null then return null; end if;
  select a.id into v_ja from public.athletes a where a.user_id = v_uid order by a.created_at limit 1;
  v_zab := public.spolecznosc_zablokowani(v_ja);
  v_kz := public.kontakt_zablokowani(v_ja);   -- 20261252: profil osoby zablokowanej (poza parą trener-zawodnik) pusty; brawa nadal liczone jak na tablicy (v_zab)
  select a.id, a.is_public is true, a.coach_id into v_cel_id, v_publiczny, v_coach from public.athletes a where a.id = p_athlete_id;
  v_wlasne := v_cel_id is not null and v_ja is not null and v_cel_id = v_ja;
  v_trener := v_cel_id is not null and v_coach is not null and v_coach = v_uid;
  if v_cel_id is null or (not v_wlasne and (v_cel_id = any (v_kz) or (not v_trener and not v_publiczny))) then
    return jsonb_build_object('wpisy', '[]'::jsonb, 'dalej', null);
  end if;
  select jsonb_agg(jsonb_build_object(
           'id', s.id, 'klucz', 'p:' || s.id::text, 'tresc', s.tresc, 'zdjecie_sciezka', case when s.zdjecie_sciezka is null or s.zdjecie_status is distinct from 'zatwierdzone' then null when public.wpis_zdjecie_widoczne(s.zdjecie_sciezka) then s.zdjecie_sciezka end /* 20261255 */, 'kiedy', s.created_at,
           'brawa', (select count(*) from public.spolecznosc_brawa b where b.klucz = 'p:' || s.id::text and not (b.kto = any (v_zab))),
           'moje', exists (select 1 from public.spolecznosc_brawa b where b.klucz = 'p:' || s.id::text and b.kto = v_ja),
           'ja', v_wlasne, 'ukryty', s.ukryty_at is not null,
           'brawo_mozliwe', (not v_wlasne and v_publiczny and s.ukryty_at is null and s.created_at > v_od and s.created_at <= now()),
           'komentarze', (select count(*) from public.wpisy_komentarze k where k.wpis_id = s.id and (k.ukryty_at is null or k.athlete_id = v_ja) and not (k.athlete_id = any (v_zab)))   -- 20261253
         ) order by s.created_at desc, s.id desc)
    into v_lista
    from (select w.id, w.tresc, w.created_at, w.ukryty_at, w.zdjecie_sciezka, w.zdjecie_status
            from public.wpisy w
           where w.athlete_id = p_athlete_id and (v_wlasne or w.ukryty_at is null) and (p_przed is null or w.created_at < p_przed)
           order by w.created_at desc, w.id desc
           limit v_ile + 1) s;
  v_lista := coalesce(v_lista, '[]'::jsonb);
  if jsonb_array_length(v_lista) > v_ile then
    v_lista := v_lista - v_ile;
    v_dalej := (v_lista -> (v_ile - 1) ->> 'kiedy')::timestamptz;
  end if;
  return jsonb_build_object('wpisy', v_lista, 'dalej', v_dalej);
end $function$
