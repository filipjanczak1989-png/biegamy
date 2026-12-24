-- WYCOFANIE 20261292_zgoda_trenera_egzekwowanie.sql: trener znów czyta wellness i injuries swojego zawodnika po samej relacji (stan sprzed 20261292).
-- Warunki polityk słowo w słowo jak w migawce supabase/schema/rls (wellness.txt, injuries.txt). Zgody nr 4 i funkcje z 20261291 zostają.
-- Ręcznie: supabase db query --linked --workdir ~/.cache/sb-audit -f "<ścieżka bezwzględna>/supabase/migrations/20261292_WYCOFANIE_zgoda_trenera_egzekwowanie.sql"
begin;
set local lock_timeout = '5s';

do $w92$
begin
  if (select count(*) from pg_policies p where p.schemaname = 'public' and p.tablename in ('wellness', 'injuries') and p.policyname in ('wellness_coach', 'injuries_trener_select')
        and p.qual like '%trener_ma_zgode_zdrowie%') is distinct from 2 then
    raise exception 'wycofanie 20261292: polityki trenera nie są w stanie po 20261292; nic nie zmienione';
  end if;
end $w92$;

drop policy wellness_coach on public.wellness;
create policy wellness_coach on public.wellness for select to authenticated
  using (athlete_id in (select athletes.id from public.athletes where athletes.coach_id = auth.uid()));

drop policy injuries_trener_select on public.injuries;
create policy injuries_trener_select on public.injuries for select to authenticated
  using (athlete_id in (select athletes.id from public.athletes where athletes.coach_id = auth.uid()));

commit;

select 'WYCOFANO 20261292: trener czyta wellness i injuries po samej relacji trenerskiej' as wynik;
