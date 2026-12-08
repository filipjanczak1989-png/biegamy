CREATE OR REPLACE FUNCTION public.wpis_komentarz_zglos(p_komentarz_id uuid, p_powod text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_ath uuid; v_up jsonb; v_wpis uuid; v_autor uuid; v_ukryty timestamptz; n integer;
begin
  select a.id into v_ath from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  if v_ath is null then raise exception 'ZGLOSZENIE_KOMENTARZA_BRAK_KONTA: konto nie ma profilu zawodnika'; end if;
  if p_powod is null or p_powod not in ('spam', 'obraza', 'nieodpowiednie', 'prywatnosc', 'inne') then
    raise exception 'ZGLOSZENIE_KOMENTARZA_POWOD: powód spoza listy (spam, obraza, nieodpowiednie, prywatnosc, inne)';
  end if;
  v_up := public.wpisy_uprawnienia();
  if not (v_up ->> 'moze_tekst')::boolean then
    raise exception 'ZGLOSZENIE_KOMENTARZA_ZA_MALO_TRENINGOW: zgłaszać komentarze mogą konta po pierwszym treningu od 1 km';
  end if;
  select c.wpis_id, c.athlete_id, c.ukryty_at into v_wpis, v_autor, v_ukryty from public.wpisy_komentarze c where c.id = p_komentarz_id;
  if v_autor is null or public.wpis_widoczny_autor(v_wpis, v_ath) is null or v_autor = any (public.spolecznosc_zablokowani(v_ath)) or (v_ukryty is not null and v_autor <> v_ath) then
    raise exception 'ZGLOSZENIE_KOMENTARZA_NIE_ISTNIEJE: nie ma takiego komentarza';
  end if;
  if v_autor = v_ath then raise exception 'ZGLOSZENIE_KOMENTARZA_WLASNY: nie można zgłosić własnego komentarza'; end if;
  begin
    insert into public.komentarze_zgloszenia (zglaszajacy_id, komentarz_id, powod) values (v_ath, p_komentarz_id, p_powod);
  exception when unique_violation then
    raise exception 'ZGLOSZENIE_KOMENTARZA_JUZ_ISTNIEJE: ten komentarz jest już przez Ciebie zgłoszony';
  end;
  select count(*) into n from public.komentarze_zgloszenia z where z.komentarz_id = p_komentarz_id;
  if n >= 3 then
    update public.wpisy_komentarze set ukryty_at = now() where id = p_komentarz_id and ukryty_at is null;
  end if;
  select c.ukryty_at into v_ukryty from public.wpisy_komentarze c where c.id = p_komentarz_id;
  return jsonb_build_object('ok', true, 'ukryty', v_ukryty is not null);
end $function$
