CREATE OR REPLACE FUNCTION public.akcja_bieg_najlepszy_powiadom(p_uczestnik uuid, p_stary_log uuid, p_stary_dystans numeric, p_byl_wynik boolean)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare u public.akcja_bieg_uczestnicy;
begin
  if not coalesce(p_byl_wynik, false) or p_stary_log is null then return false; end if;
  select * into u from public.akcja_bieg_uczestnicy where id = p_uczestnik;
  if not found or u.rodzaj <> 'ja' or u.wycofany_at is not null or u.ukonczony_at is null or u.wynik_log_id is null or u.wynik_log_id = p_stary_log then return false; end if;
  if not exists (select 1 from public.training_logs l where l.id = p_stary_log and l.athlete_id = u.konto_id) then return false; end if;
  if u.wynik_dystans_km < p_stary_dystans then return false; end if;
  insert into public.notifications (athlete_id, type, from_athlete_id, message, read, created_at)
    values (u.konto_id, 'bieg_wynik', null, 'Masz nowy najlepszy wynik w biegu. Dyplom jest już zaktualizowany.', false, now());
  return true;
end $function$
