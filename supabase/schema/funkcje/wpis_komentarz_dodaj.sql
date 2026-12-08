CREATE OR REPLACE FUNCTION public.wpis_komentarz_dodaj(p_wpis_id uuid, p_tresc text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := auth.uid();
  v_ath uuid; v_imie text; v_tresc text; v_up jsonb; v_aut uuid; v_ukryty timestamptz; v_dzis integer; v_id uuid;
  v_zab uuid[]; r record; ex record; v_ile integer; v_tekst text;
begin
  if v_uid is null then raise exception 'KOMENTARZ_NIEZALOGOWANY: brak zalogowanego konta'; end if;
  select a.id, public.spolecznosc_imie(a.full_name) into v_ath, v_imie from public.athletes a where a.user_id = v_uid order by a.created_at limit 1;
  if v_ath is null then raise exception 'KOMENTARZ_BRAK_KONTA: konto nie ma profilu zawodnika'; end if;
  v_tresc := btrim(coalesce(p_tresc, ''), E' \t\r\n');
  if v_tresc = '' then raise exception 'KOMENTARZ_TRESC_PUSTA: komentarz nie może być pusty'; end if;
  if char_length(v_tresc) > 280 then raise exception 'KOMENTARZ_TRESC_ZA_DLUGA: komentarz ma najwyżej 280 znaków (jest %)', char_length(v_tresc); end if;
  perform pg_advisory_xact_lock(hashtextextended(v_ath::text, 1));
  v_up := public.wpisy_uprawnienia();
  if not (v_up ->> 'moze_tekst')::boolean then
    raise exception 'KOMENTARZ_ZA_MALO_TRENINGOW: komentarze odblokuje pierwszy trening od 1 km';
  end if;
  v_aut := public.wpis_widoczny_autor(p_wpis_id, v_ath);
  select w.ukryty_at into v_ukryty from public.wpisy w where w.id = p_wpis_id;
  if v_aut is null or v_ukryty is not null then raise exception 'KOMENTARZ_WPIS_NIE_ISTNIEJE: nie ma takiego wpisu'; end if;
  select count(*) into v_dzis from public.wpisy_komentarze c
   where c.athlete_id = v_ath and (c.created_at at time zone 'Europe/Warsaw')::date = (now() at time zone 'Europe/Warsaw')::date;
  if v_dzis >= 30 then raise exception 'KOMENTARZ_LIMIT_DOBOWY: najwyżej 30 komentarzy na dobę'; end if;
  insert into public.wpisy_komentarze (wpis_id, athlete_id, tresc) values (p_wpis_id, v_ath, v_tresc) returning id into v_id;

  -- powiadomienia: autor wpisu i wcześniejsi komentujący (do 20), bez piszącego i bez zablokowanych w obie strony; najwyżej jedno na wpis na godzinę (kolejne podnoszą licznik)
  v_zab := public.spolecznosc_zablokowani(v_ath);
  v_tekst := v_imie || ': ' || left(regexp_replace(v_tresc, '\s+', ' ', 'g'), 60);
  for r in
    select q.id from (
      select v_aut as id, 0 as ord, now() as t
      union all
      select c.athlete_id, 1, max(c.created_at) from public.wpisy_komentarze c where c.wpis_id = p_wpis_id and c.ukryty_at is null and c.id <> v_id group by c.athlete_id
    ) q
    where q.id <> v_ath and not (q.id = any (v_zab))
    group by q.id
    order by min(q.ord), max(q.t) desc
    limit 20
  loop
    select n.id, n.created_at into ex from public.notifications n
     where n.type = 'wpis_komentarz' and n.athlete_id = r.id and n.klucz like 'p:' || p_wpis_id::text || ':k:%' and n.created_at > now() - interval '1 hour'
     order by n.created_at desc limit 1;
    if ex.id is null then
      insert into public.notifications (athlete_id, from_athlete_id, type, message, read, klucz)
      values (r.id, v_ath, 'wpis_komentarz', v_tekst, false, 'p:' || p_wpis_id::text || ':k:' || v_id::text);
    else
      select count(*) into v_ile from public.wpisy_komentarze c
       where c.wpis_id = p_wpis_id and c.athlete_id <> r.id and c.ukryty_at is null and c.created_at >= ex.created_at
         and not (c.athlete_id = any (public.spolecznosc_zablokowani(r.id)));
      update public.notifications n
         set message = case when v_ile >= 2 then v_ile::text || ' ' || case when v_ile % 10 between 2 and 4 and v_ile % 100 not between 12 and 14 then 'nowe komentarze' else 'nowych komentarzy' end else v_tekst end,
             klucz = 'p:' || p_wpis_id::text || ':k:' || v_id::text, from_athlete_id = v_ath, read = false
       where n.id = ex.id;
    end if;
  end loop;
  return v_id;
end $function$
