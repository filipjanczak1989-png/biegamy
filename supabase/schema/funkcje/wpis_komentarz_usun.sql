CREATE OR REPLACE FUNCTION public.wpis_komentarz_usun(p_komentarz_id uuid, p_powod text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_ja uuid; v_autor uuid; v_wpis uuid; v_autor_wpisu uuid; v_powod text;
begin
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  if v_ja is null then raise exception 'KOMENTARZ_USUN_BRAK_KONTA: konto nie ma profilu zawodnika'; end if;
  select c.athlete_id, c.wpis_id, w.athlete_id into v_autor, v_wpis, v_autor_wpisu
    from public.wpisy_komentarze c join public.wpisy w on w.id = c.wpis_id
   where c.id = p_komentarz_id for update of c;
  if v_autor is null or (v_ja <> v_autor and v_ja <> v_autor_wpisu and not public.wpisy_moderator_dla(auth.uid())) then
    raise exception 'KOMENTARZ_USUN_BRAK: nie ma takiego komentarza albo nie możesz go usunąć';
  end if;
  if v_ja = v_autor or v_ja = v_autor_wpisu then
    delete from public.wpisy_komentarze c where c.id = p_komentarz_id;
    return jsonb_build_object('ok', true);
  end if;
  v_powod := nullif(btrim(p_powod), '');
  if char_length(v_powod) > 200 then
    raise exception 'MODERACJA_POWOD_ZA_DLUGI: powód najwyżej 200 znaków';
  end if;
  delete from public.wpisy_komentarze c where c.id = p_komentarz_id;
  insert into public.moderacja_dziennik (moderator_id, rodzaj, obiekt_id, wpis_id, powod)
  values (v_ja, 'komentarz', p_komentarz_id, v_wpis, v_powod);
  return jsonb_build_object('ok', true, 'moderacja', true);
end $function$
