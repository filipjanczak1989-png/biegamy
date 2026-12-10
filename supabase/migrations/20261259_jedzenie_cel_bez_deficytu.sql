-- 20261259_jedzenie_cel_bez_deficytu.sql — Jedzenie: cel „deficyt” znika. Profile żywieniowe z celem 'deficit' przechodzą na 'maintain',
-- a baza przestaje przyjmować 'deficit' (CHECK zostaje przy 'maintain' i 'surplus').
--
-- 1. nutrition_profiles_cel_deficyt_kopia: konta przeniesione tą migracją (tylko identyfikator konta, bez uprawnień dla przeglądarki
--    i EF). Służy WYCOFANIU, żeby przywrócić dokładnie te same wiersze; po wycofaniu tabela znika.
--    Wiersz kopii jest powiązany kluczem obcym z profilem (on delete cascade): delete_my_account kasuje profil (nie kasuje konta w
--    auth.users, tylko je anonimizuje), więc kopia nie może przeżyć usunięcia konta; kasowanie auth.users też ją usunie przez profil.
-- 2. Wiersze z celem 'deficit' → 'maintain'. bmr i tdee nie zależą od celu; wyzwalacz calc_bmr_tdee przelicza je tylko dla profili
--    z płcią, wagą, wzrostem i wiekiem (dziś żaden nie ma wagi), updated_at odnawia się wtedy tylko w tych profilach.
-- 3. CHECK nutrition_profiles_goal_check: 'maintain' albo 'surplus' (null nadal dozwolony, jak dotąd).
-- Test po skutku (wycofana transakcja): tools/jedzenie-cel-test.sh (przed wdrożeniem z JCEL_Z_MIGRACJA=1).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-jedzenie-baza/supabase/migrations/20261259_jedzenie_cel_bez_deficytu.sql" ; echo "kod: $?"
-- Wycofanie: 20261259_WYCOFANIE_jedzenie_cel_bez_deficytu.sql.

begin;

do $$
begin
  if to_regclass('public.nutrition_profiles') is null then
    raise exception '20261259: brak tabeli nutrition_profiles; nic nie zmienione';
  end if;
end $$;

create table if not exists public.nutrition_profiles_cel_deficyt_kopia (
  athlete_id uuid primary key references public.nutrition_profiles (athlete_id) on delete cascade,
  przeniesiono_at timestamptz not null default now()
);
alter table public.nutrition_profiles_cel_deficyt_kopia enable row level security;
revoke all on table public.nutrition_profiles_cel_deficyt_kopia from public, anon, authenticated, service_role;
comment on table public.nutrition_profiles_cel_deficyt_kopia is 'Jedzenie (20261259): konta, którym cel deficyt zmieniono na utrzymanie. Tylko dla wycofania migracji.';

insert into public.nutrition_profiles_cel_deficyt_kopia (athlete_id)
  select p.athlete_id from public.nutrition_profiles p where p.goal = 'deficit'
  on conflict (athlete_id) do nothing;

update public.nutrition_profiles set goal = 'maintain' where goal = 'deficit';

alter table public.nutrition_profiles drop constraint if exists nutrition_profiles_goal_check;
alter table public.nutrition_profiles add constraint nutrition_profiles_goal_check check (goal = any (array['maintain'::text, 'surplus'::text]));

commit;
