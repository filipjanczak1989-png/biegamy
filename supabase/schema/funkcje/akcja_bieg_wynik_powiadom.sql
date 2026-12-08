CREATE OR REPLACE FUNCTION public.akcja_bieg_wynik_powiadom(p_stary akcja_bieg_uczestnicy)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare u public.akcja_bieg_uczestnicy; b public.akcja_biegi; v_dz boolean; v_msg text;
begin
  select * into u from public.akcja_bieg_uczestnicy where id = p_stary.id;
  if not found then return; end if;
  select * into b from public.akcja_biegi where id = u.bieg_id;
  v_dz := u.rodzaj = 'dziecko';
  if u.wynik_usuniety_at is not null and p_stary.wynik_usuniety_at is null then
    v_msg := case when v_dz then 'Organizator usunął wynik dziecka ' || u.imie || ' w biegu „' || b.nazwa || '” (powód: ' || u.wynik_usuniety_powod || '). Dyplomu dziecka już nie ma.'
                  else 'Organizator usunął Twój wynik w biegu „' || b.nazwa || '” (powód: ' || u.wynik_usuniety_powod || '). Dyplomu i miejsca na liście już nie ma.' end
             || ' Jeśli to pomyłka, napisz do organizatora (kontakt na stronie biegu).';
  elsif u.ukonczony_at is not null and p_stary.ukonczony_at is null then
    v_msg := case when v_dz then 'Organizator zaliczył bieg dziecka ' || u.imie || ' („' || b.nazwa || '”).' else 'Organizator zaliczył Twój bieg „' || b.nazwa || '”.' end || ' Dyplom pobierzesz na stronie biegu.';
  elsif u.ukonczony_at is not null and (u.wynik_dystans_km, u.wynik_s, u.dystans_wlasny_km, u.wynik_log_id) is distinct from (p_stary.wynik_dystans_km, p_stary.wynik_s, p_stary.dystans_wlasny_km, p_stary.wynik_log_id) then
    v_msg := case when v_dz then 'Wynik dziecka ' || u.imie || ' w biegu „' || b.nazwa || '” się zmienił' else 'Twój wynik w biegu „' || b.nazwa || '” się zmienił' end || ' (poprawka organizatora), pobierz dyplom jeszcze raz.';
  else
    return;
  end if;
  insert into public.notifications (athlete_id, type, from_athlete_id, message, read, created_at) values (u.konto_id, 'bieg_wynik', null, v_msg, false, now());
end $function$
