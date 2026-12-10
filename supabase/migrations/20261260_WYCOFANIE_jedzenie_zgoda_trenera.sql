-- 20261260_WYCOFANIE_jedzenie_zgoda_trenera.sql — cofa 20261260: trener znów czyta profile i posiłki swoich zawodników bez zgody
-- (polityki jak przed migracją), wellness wraca do stanu sprzed migracji (tabelowe SELECT dla authenticated, bez grantów kolumnowych),
-- bez wyzwalacza, funkcji zgody i flag (zgody znikają).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-jedzenie-baza/supabase/migrations/20261260_WYCOFANIE_jedzenie_zgoda_trenera.sql" ; echo "kod: $?"

begin;

revoke select on table public.wellness from authenticated;
grant select on table public.wellness to authenticated;

drop trigger if exists athletes_zeruj_zgody_jedzenia on public.athletes;
drop function if exists public.jedzenie_zeruj_zgody_przy_zmianie_trenera();

drop function if exists public.wellness_waga(uuid, date);
drop function if exists public.jedzenie_zgody_trenera(uuid);

drop policy if exists coach_reads_athletes_profile on public.nutrition_profiles;
create policy coach_reads_athletes_profile on public.nutrition_profiles for select to public
  using (exists (select 1 from public.athletes a where a.user_id = nutrition_profiles.athlete_id and a.coach_id = auth.uid()));

drop policy if exists coach_reads_athletes_meals on public.nutrition_meals;
create policy coach_reads_athletes_meals on public.nutrition_meals for select to public
  using (exists (select 1 from public.athletes a where a.user_id = nutrition_meals.athlete_id and a.coach_id = auth.uid()));

drop function if exists public.jedzenie_trener_ma_zgode(uuid, text);

alter table public.nutrition_profiles drop column if exists udostepnia_trenerowi_posilki;
alter table public.nutrition_profiles drop column if exists udostepnia_trenerowi_wage;

do $$
begin
  if exists (select 1 from pg_attribute a where a.attrelid = 'public.wellness'::regclass and a.attnum > 0 and not a.attisdropped and a.attacl is not null)
     or not has_table_privilege('authenticated', 'public.wellness', 'SELECT')
     or has_table_privilege('anon', 'public.wellness', 'SELECT')
     or exists (select 1 from pg_trigger t where t.tgname = 'athletes_zeruj_zgody_jedzenia')
     or to_regprocedure('public.wellness_waga(uuid,date)') is not null
     or exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'nutrition_profiles' and column_name like 'udostepnia\_trenerowi\_%') then
    raise exception 'wycofanie 20261260: stan niezgodny z oczekiwanym';
  end if;
end $$;

notify pgrst, 'reload schema';

commit;
