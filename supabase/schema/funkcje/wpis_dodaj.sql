CREATE OR REPLACE FUNCTION public.wpis_dodaj(p_tresc text, p_zdjecie_sciezka text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := auth.uid();
  v_ath uuid; v_tresc text; v_up jsonb; v_dzis integer; v_id uuid;
  v_zdj text := nullif(btrim(p_zdjecie_sciezka), '');
begin
  if v_uid is null then
    raise exception 'WPIS_NIEZALOGOWANY: brak zalogowanego konta';
  end if;
  /* 20261254: zdjęcie tylko po moderacji (Edge Function wpis-zdjecie → wpis_dodaj_ze_zdjeciem) */
  if v_zdj is not null then
    raise exception 'WPIS_ZDJECIE_TYLKO_Z_MODERACJA: zdjęcie dodaje się tylko przez sprawdzenie zdjęcia';
  end if;
  select a.id into v_ath from public.athletes a where a.user_id = v_uid limit 1;
  if v_ath is null then
    raise exception 'WPIS_BRAK_KONTA: konto nie ma profilu zawodnika';
  end if;
  v_tresc := btrim(coalesce(p_tresc, ''), E' \t\r\n');
  if v_tresc = '' then
    raise exception 'WPIS_TRESC_PUSTA: wpis nie może być pusty';
  end if;
  if char_length(v_tresc) > 280 then
    raise exception 'WPIS_TRESC_ZA_DLUGA: wpis ma najwyżej 280 znaków (jest %)', char_length(v_tresc);
  end if;
  perform pg_advisory_xact_lock(hashtextextended(v_ath::text, 0));
  v_up := public.wpisy_uprawnienia();
  if not (v_up ->> 'moze_tekst')::boolean then
    raise exception 'WPIS_ZA_MALO_TRENINGOW: wpisy odblokuje pierwszy trening od 1 km';
  end if;
  select count(*) into v_dzis from public.wpisy w
   where w.athlete_id = v_ath and (w.created_at at time zone 'Europe/Warsaw')::date = (now() at time zone 'Europe/Warsaw')::date;
  if v_dzis >= 10 then
    raise exception 'WPIS_LIMIT_DOBOWY: najwyżej 10 wpisów na dobę';
  end if;
  insert into public.wpisy (athlete_id, tresc) values (v_ath, v_tresc) returning id into v_id;
  return v_id;
end $function$
