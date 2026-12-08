CREATE OR REPLACE FUNCTION public.akcja_bieg_weryfikuj(p_id uuid, p_decyzja text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare u public.akcja_bieg_uczestnicy; b public.akcja_biegi; v text := case p_decyzja when 'zatwierdz' then 'zatwierdzony' when 'odrzuc' then 'odrzucony' end;
begin
  if auth.uid() is null or not public.auth_is_coach() then raise exception 'akcja_bieg_weryfikuj: tylko trener' using errcode = '42501'; end if;
  if v is null then return jsonb_build_object('ok', false, 'powod', 'decyzja'); end if;
  select * into u from public.akcja_bieg_uczestnicy where id = p_id for update;
  if not found or u.wycofany_at is not null then return jsonb_build_object('ok', false, 'powod', 'nie_ma'); end if;
  if u.rodzaj <> 'ja' then return jsonb_build_object('ok', false, 'powod', 'dziecko'); end if;
  select * into b from public.akcja_biegi where id = u.bieg_id;
  if public.akcja_bieg_faza(b) in ('szkic', 'zapisy') then return jsonb_build_object('ok', false, 'powod', 'przed_biegiem'); end if;
  if (now() at time zone 'Europe/Warsaw')::date > coalesce(b.zalicz_do, b.wynik_do + 7) then return jsonb_build_object('ok', false, 'powod', 'za_pozno'); end if;
  if u.ukonczony_at is null or u.wynik_s is null then return jsonb_build_object('ok', false, 'powod', 'bez_wyniku'); end if;
  if u.weryfikacja is not distinct from v then return jsonb_build_object('ok', true, 'weryfikacja', v); end if;
  update public.akcja_bieg_uczestnicy set weryfikacja = v, weryfikacja_at = now(), weryfikacja_przez = auth.uid() where id = u.id;
  insert into public.notifications (athlete_id, type, from_athlete_id, message, read, created_at) values (u.konto_id, 'bieg_wynik', null,
    case when v = 'zatwierdzony' then 'Organizator sprawdził Twój wynik w biegu „' || b.nazwa || '”. Przy zgodzie na ranking czas i miejsce są na liście „ukończyli”.'
         else 'Organizator prosi o dowód Twojego wyniku w biegu „' || b.nazwa || '” (np. zapis z zegarka, zrzut z aplikacji). Do czasu sprawdzenia wynik jest poza rankingiem; ukończenie i dyplom zostają. Kontakt na stronie biegu.' end,
    false, now());
  return jsonb_build_object('ok', true, 'weryfikacja', v);
end $function$
