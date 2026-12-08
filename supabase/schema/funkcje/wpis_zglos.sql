CREATE OR REPLACE FUNCTION public.wpis_zglos(p_wpis_id uuid, p_powod text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_ath uuid; v_autor uuid; v_up jsonb; n integer; v_ukryty timestamptz;
begin
  select a.id into v_ath from public.athletes a where a.user_id = auth.uid() limit 1;
  if v_ath is null then
    raise exception 'ZGLOSZENIE_BRAK_KONTA: konto nie ma profilu zawodnika';
  end if;
  if p_powod is null or p_powod not in ('spam', 'obraza', 'nieodpowiednie', 'prywatnosc', 'inne') then
    raise exception 'ZGLOSZENIE_POWOD: powód spoza listy (spam, obraza, nieodpowiednie, prywatnosc, inne)';
  end if;
  v_up := public.wpisy_uprawnienia();
  if not (v_up ->> 'moze_tekst')::boolean then
    raise exception 'ZGLOSZENIE_ZA_MALO_TRENINGOW: zgłaszać wpisy mogą konta po pierwszym treningu od 1 km';
  end if;
  select w.athlete_id into v_autor from public.wpisy w where w.id = p_wpis_id;
  if v_autor is null or v_autor = any (public.spolecznosc_zablokowani(v_ath)) then   -- wpisu osoby zablokowanej (w którąkolwiek stronę) nie ma
    raise exception 'ZGLOSZENIE_NIE_ISTNIEJE: nie ma takiego wpisu';
  end if;
  if v_autor = v_ath then
    raise exception 'ZGLOSZENIE_WLASNY_WPIS: nie można zgłosić własnego wpisu';
  end if;
  begin
    insert into public.zgloszenia (zglaszajacy_id, wpis_id, powod) values (v_ath, p_wpis_id, p_powod);
  exception when unique_violation then
    raise exception 'ZGLOSZENIE_JUZ_ISTNIEJE: ten wpis jest już przez Ciebie zgłoszony';
  end;
  select count(*) into n from public.zgloszenia z where z.wpis_id = p_wpis_id;
  if n >= 3 then
    update public.wpisy set ukryty_at = now() where id = p_wpis_id and ukryty_at is null;
  end if;
  select w.ukryty_at into v_ukryty from public.wpisy w where w.id = p_wpis_id;
  return jsonb_build_object('ok', true, 'ukryty', v_ukryty is not null);
end $function$
