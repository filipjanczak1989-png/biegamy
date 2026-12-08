CREATE OR REPLACE FUNCTION public.wpis_usun(p_wpis_id uuid, p_powod text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_ja uuid; v_autor uuid; v_zdj text; v_powod text;
begin
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  if v_ja is null then
    raise exception 'WPIS_USUN_BRAK_KONTA: konto nie ma profilu zawodnika';
  end if;
  select w.athlete_id, w.zdjecie_sciezka into v_autor, v_zdj from public.wpisy w where w.id = p_wpis_id for update;
  if v_autor is null or (v_autor <> v_ja and not public.wpisy_moderator_dla(auth.uid())) then
    raise exception 'WPIS_USUN_BRAK: nie ma takiego wpisu albo nie jest Twój';
  end if;
  if v_autor <> v_ja then
    v_powod := nullif(btrim(p_powod), '');
    if char_length(v_powod) > 200 then
      raise exception 'MODERACJA_POWOD_ZA_DLUGI: powód najwyżej 200 znaków';
    end if;
  end if;
  delete from public.spolecznosc_brawa b where b.klucz = 'p:' || p_wpis_id::text;
  delete from public.notifications n where n.type = 'brawa' and n.klucz = 'p:' || p_wpis_id::text;
  delete from public.wpisy w where w.id = p_wpis_id;
  if v_autor = v_ja then
    return jsonb_build_object('ok', true, 'zdjecie_sciezka', v_zdj);
  end if;
  insert into public.moderacja_dziennik (moderator_id, rodzaj, obiekt_id, wpis_id, bylo_zdjecie, powod)
  values (v_ja, 'wpis', p_wpis_id, p_wpis_id, v_zdj is not null, v_powod);
  return jsonb_build_object('ok', true, 'moderacja', true, 'zdjecie_w_kolejce', v_zdj is not null);
end $function$
