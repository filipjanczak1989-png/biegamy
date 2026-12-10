-- 20261260_jedzenie_zgoda_trenera.sql — Jedzenie: trener widzi dane żywieniowe zawodnika tylko po jego zgodzie.
--
-- 1. nutrition_profiles: dwie flagi, obie domyślnie wyłączone: udostepnia_trenerowi_posilki (posiłki) i udostepnia_trenerowi_wage
--    (waga, wzrost, wiek, bmr, tdee i inne pola profilu oraz waga z zegarka wellness.weight). Brak wiersza profilu = brak zgody.
--    Flagi zmienia wyłącznie właściciel profilu (istniejące polityki zapisu po koncie).
-- 2. Polityki odczytu trenera na nutrition_profiles i nutrition_meals dostają warunek flagi (przez funkcję pomocniczą security definer,
--    bo flaga posiłków leży w profilu, którego trener bez zgody na wagę nie widzi). Właściciel czyta swoje jak dotąd.
-- 3. jedzenie_zgody_trenera(p_athlete_id): trener (albo właściciel) pyta, co zawodnik udostępnia: { posilki, waga }. Dla obcego: null.
--    Pozwala odróżnić „zawodnik nie udostępnia” od „brak danych”.
-- 4. wellness.weight: polityka wierszowa nie ukrywa kolumny, więc odczyt kolumny weight odbieram przeglądarce (authenticated dostaje
--    SELECT na pozostałych kolumnach), a wagę z zegarka oddaje funkcja wellness_waga(p_athlete_id, p_od): właściciel zawsze,
--    trener tylko przy włączonej fladze wagi. Funkcje Edge (service_role) bez zmian. Nowa kolumna w wellness wymaga osobnego grantu.
--    Waga z ankiety startowej (athlete_intake_forms.weight_kg) bez zmian.
-- 5. Zgoda dotyczy trenera, któremu zawodnik ją dał: każda zmiana athletes.coach_id (nowy trener, inny trener, także NULL) zeruje obie
--    flagi (wyzwalacz athletes_zeruj_zgody_jedzenia). Nowy trener niczego nie widzi, dopóki zawodnik sam nie włączy zgody.
-- ŚWIADOMA DECYZJA (Filip, 9.12.2026): reszta wellness (tętno spoczynkowe, HRV, sen, gotowość, VO2max, SpO2) i waga z ankiety startowej
--    (athlete_intake_forms.weight_kg, diet_kcal_estimate) zostają widoczne dla trenera bez zgody: to sygnały, na których trener
--    opiera prowadzenie treningu. Flagi obejmują wyłącznie profil i posiłki żywieniowe oraz wagę z zegarka (wellness.weight).
-- ⚠️ W nutrition_profiles i nutrition_meals athlete_id to KONTO (athletes.user_id), w wellness to athletes.id. Funkcje biorą athletes.id.
-- Bez dostępu dla anon.
-- Test po skutku (wycofana transakcja): tools/jedzenie-zgoda-test.sh (przed wdrożeniem z JZGODA_Z_MIGRACJA=1).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-jedzenie-baza/supabase/migrations/20261260_jedzenie_zgoda_trenera.sql" ; echo "kod: $?"
-- Wycofanie: 20261260_WYCOFANIE_jedzenie_zgoda_trenera.sql (trener znów czyta bez zgody, jak przed migracją, a wellness wraca do tabelowego
-- SELECT dla authenticated; flagi zgody znikają).

begin;

do $$
begin
  if to_regclass('public.nutrition_profiles') is null or to_regclass('public.nutrition_meals') is null or to_regclass('public.wellness') is null then
    raise exception '20261260: brak tabel nutrition_profiles, nutrition_meals albo wellness; nic nie zmienione';
  end if;
end $$;

alter table public.nutrition_profiles add column if not exists udostepnia_trenerowi_posilki boolean not null default false;
alter table public.nutrition_profiles add column if not exists udostepnia_trenerowi_wage boolean not null default false;
comment on column public.nutrition_profiles.udostepnia_trenerowi_posilki is 'Jedzenie (20261260): zawodnik pozwala trenerowi czytać swoje posiłki. Domyślnie nie.';
comment on column public.nutrition_profiles.udostepnia_trenerowi_wage is 'Jedzenie (20261260): zawodnik pozwala trenerowi czytać wagę, wzrost, wiek, bmr, tdee i wagę z zegarka. Domyślnie nie.';

create or replace function public.jedzenie_trener_ma_zgode(p_konto uuid, p_rodzaj text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null and exists (
    select 1
      from public.athletes a
      join public.nutrition_profiles p on p.athlete_id = a.user_id
     where a.user_id = p_konto
       and a.coach_id = auth.uid()
       and case p_rodzaj when 'posilki' then p.udostepnia_trenerowi_posilki when 'waga' then p.udostepnia_trenerowi_wage else false end);
$$;
comment on function public.jedzenie_trener_ma_zgode(uuid, text) is 'Jedzenie (20261260): czy wołający jest trenerem konta p_konto i konto włączyło zgodę (posilki albo waga). Dla polityk RLS.';
revoke all on function public.jedzenie_trener_ma_zgode(uuid, text) from public, anon;
grant execute on function public.jedzenie_trener_ma_zgode(uuid, text) to authenticated, service_role;

drop policy if exists coach_reads_athletes_profile on public.nutrition_profiles;
create policy coach_reads_athletes_profile on public.nutrition_profiles for select to authenticated
  using (public.jedzenie_trener_ma_zgode(athlete_id, 'waga'));

drop policy if exists coach_reads_athletes_meals on public.nutrition_meals;
create policy coach_reads_athletes_meals on public.nutrition_meals for select to authenticated
  using (public.jedzenie_trener_ma_zgode(athlete_id, 'posilki'));

create or replace function public.jedzenie_zgody_trenera(p_athlete_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare v_konto uuid; v_coach uuid; r record;
begin
  if auth.uid() is null then return null; end if;
  select a.user_id, a.coach_id into v_konto, v_coach from public.athletes a where a.id = p_athlete_id;
  if v_konto is null or (v_konto is distinct from auth.uid() and v_coach is distinct from auth.uid()) then return null; end if;
  select coalesce(p.udostepnia_trenerowi_posilki, false) as posilki, coalesce(p.udostepnia_trenerowi_wage, false) as waga into r
    from (select 1) x left join public.nutrition_profiles p on p.athlete_id = v_konto;
  return jsonb_build_object('posilki', coalesce(r.posilki, false), 'waga', coalesce(r.waga, false));
end;
$$;
comment on function public.jedzenie_zgody_trenera(uuid) is 'Jedzenie (20261260): co zawodnik (athletes.id) udostępnia trenerowi; zwraca { posilki, waga } właścicielowi i jego trenerowi, innym null.';
revoke all on function public.jedzenie_zgody_trenera(uuid) from public, anon;
grant execute on function public.jedzenie_zgody_trenera(uuid) to authenticated, service_role;

create or replace function public.wellness_waga(p_athlete_id uuid, p_od date default null)
returns table (date date, weight numeric)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare v_konto uuid; v_coach uuid;
begin
  if auth.uid() is null then return; end if;
  select a.user_id, a.coach_id into v_konto, v_coach from public.athletes a where a.id = p_athlete_id;
  if v_konto is null then return; end if;
  if v_konto is distinct from auth.uid() and not (v_coach is not distinct from auth.uid() and public.jedzenie_trener_ma_zgode(v_konto, 'waga')) then return; end if;
  return query select w.date, w.weight from public.wellness w where w.athlete_id = p_athlete_id and w.weight is not null and (p_od is null or w.date >= p_od) order by w.date;
end;
$$;
comment on function public.wellness_waga(uuid, date) is 'Jedzenie (20261260): waga z zegarka (wellness.weight, athletes.id). Właściciel zawsze; trener tylko przy zgodzie na wagę; reszta nic.';
revoke all on function public.wellness_waga(uuid, date) from public, anon;
grant execute on function public.wellness_waga(uuid, date) to authenticated, service_role;

create or replace function public.jedzenie_zeruj_zgody_przy_zmianie_trenera()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.user_id is not null then
    update public.nutrition_profiles
       set udostepnia_trenerowi_posilki = false, udostepnia_trenerowi_wage = false
     where athlete_id = new.user_id and (udostepnia_trenerowi_posilki or udostepnia_trenerowi_wage);
  end if;
  return null;
end;
$$;
comment on function public.jedzenie_zeruj_zgody_przy_zmianie_trenera() is 'Jedzenie (20261260): zmiana athletes.coach_id (także na NULL) zeruje obie zgody żywieniowe zawodnika. Wyzwalacz, bez dostępu dla przeglądarki.';
revoke all on function public.jedzenie_zeruj_zgody_przy_zmianie_trenera() from public, anon, authenticated;
drop trigger if exists athletes_zeruj_zgody_jedzenia on public.athletes;
create trigger athletes_zeruj_zgody_jedzenia after update of coach_id on public.athletes
  for each row when (old.coach_id is distinct from new.coach_id)
  execute function public.jedzenie_zeruj_zgody_przy_zmianie_trenera();

revoke select on table public.wellness from authenticated;
grant select (athlete_id, date, resting_hr, hrv, sleep_secs, updated_at, readiness, sleep_score, vo2max, spo2) on table public.wellness to authenticated;

notify pgrst, 'reload schema';

commit;
