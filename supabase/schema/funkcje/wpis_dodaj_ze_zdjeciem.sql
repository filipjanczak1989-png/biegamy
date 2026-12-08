CREATE OR REPLACE FUNCTION public.wpis_dodaj_ze_zdjeciem(p_uid uuid, p_tresc text, p_zdjecie_sciezka text, p_model text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_ath uuid; v_tresc text; v_up jsonb; v_dzis integer; v_zdj_dzis integer; v_id uuid;
  v_zdj text := nullif(btrim(coalesce(p_zdjecie_sciezka, '')), '');
  v_model text := nullif(btrim(coalesce(p_model, '')), '');
begin
  if p_uid is null then
    raise exception 'WPIS_NIEZALOGOWANY: brak zalogowanego konta';
  end if;
  select a.id into v_ath from public.athletes a where a.user_id = p_uid order by a.created_at limit 1;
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
  if v_model is null or v_model !~ '^[a-z0-9][a-z0-9.-]{0,63}$' then
    raise exception 'WPIS_ZDJECIE_MODEL: brak albo zły identyfikator modelu moderacji';
  end if;
  if v_zdj is null or left(v_zdj, char_length(p_uid::text) + 1) is distinct from (p_uid::text || '/')
     or v_zdj !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$' then
    raise exception 'WPIS_ZDJECIE_SCIEZKA: ścieżka zdjęcia nie należy do tego konta albo ma zły format';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(v_ath::text, 0));
  v_up := public.wpisy_uprawnienia_dla(p_uid);
  if not (v_up ->> 'moze_tekst')::boolean then
    raise exception 'WPIS_ZA_MALO_TRENINGOW: wpisy odblokuje pierwszy trening od 1 km';
  end if;
  if not (v_up ->> 'moze_zdjecie')::boolean then
    raise exception 'WPIS_ZDJECIE_NIEDOSTEPNE: zdjęcia wymagają 3 dni treningowych i konta starszego niż 3 dni';
  end if;
  if not exists (select 1 from storage.objects o where o.bucket_id = 'wpisy-zdjecia' and o.name = v_zdj) then
    raise exception 'WPIS_ZDJECIE_BRAK_PLIKU: pliku zdjęcia nie ma w kubełku';
  end if;
  if exists (select 1 from public.wpisy w where w.zdjecie_sciezka = v_zdj) then
    raise exception 'WPIS_ZDJECIE_SCIEZKA_ZAJETA: ta ścieżka należy już do innego wpisu';
  end if;
  select count(*), count(*) filter (where w.zdjecie_sciezka is not null) into v_dzis, v_zdj_dzis from public.wpisy w
   where w.athlete_id = v_ath and (w.created_at at time zone 'Europe/Warsaw')::date = (now() at time zone 'Europe/Warsaw')::date;
  if v_dzis >= 10 then
    raise exception 'WPIS_LIMIT_DOBOWY: najwyżej 10 wpisów na dobę';
  end if;
  if v_zdj_dzis >= 3 then
    raise exception 'WPIS_ZDJECIE_LIMIT_DOBOWY: najwyżej 3 zdjęcia na dobę';
  end if;
  insert into public.wpisy (athlete_id, tresc, zdjecie_sciezka, zdjecie_status, zdjecie_ocenil, zdjecie_ocena_at)
  values (v_ath, v_tresc, v_zdj, 'zatwierdzone', 'model:' || v_model, now()) returning id into v_id;
  return v_id;
end $function$
