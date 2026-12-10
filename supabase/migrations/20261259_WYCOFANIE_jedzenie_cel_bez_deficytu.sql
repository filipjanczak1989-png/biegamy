-- 20261259_WYCOFANIE_jedzenie_cel_bez_deficytu.sql — cofa 20261259: CHECK znów przyjmuje 'deficit', a konta przeniesione tą migracją
-- wracają na 'deficit' (z tabeli kopii; konta, które w międzyczasie zmieniły cel na inny niż 'maintain', zostają bez ruchu).
-- Tabela kopii znika.
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-jedzenie-baza/supabase/migrations/20261259_WYCOFANIE_jedzenie_cel_bez_deficytu.sql" ; echo "kod: $?"

begin;

alter table public.nutrition_profiles drop constraint if exists nutrition_profiles_goal_check;
alter table public.nutrition_profiles add constraint nutrition_profiles_goal_check check (goal = any (array['maintain'::text, 'deficit'::text, 'surplus'::text]));

do $$
begin
  if to_regclass('public.nutrition_profiles_cel_deficyt_kopia') is not null then
    update public.nutrition_profiles p set goal = 'deficit'
      from public.nutrition_profiles_cel_deficyt_kopia k
      where k.athlete_id = p.athlete_id and p.goal = 'maintain';
  end if;
end $$;

drop table if exists public.nutrition_profiles_cel_deficyt_kopia;

commit;
