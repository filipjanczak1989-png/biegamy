-- 20261239_WYCOFANIE_plan_zmiany.sql — cofnięcie zmian planu ze śladem (etap 1 przesuwania).
-- Usuwa funkcje plan_*, tabelę historii (HISTORIA PRZEPADA: komunikat podaje, ile wpisów było, w tym niecofniętych), przywraca dawną politykę
-- usuwania (zawodnik usuwa każdy swój zaplanowany trening) i dawną treść strażnika planu (bez wyjątku dla funkcji bazy).
-- Same treningi zostają takie, jakie są: wycofanie nie cofa przesunięć ani edycji zrobionych przez ludzi.
-- Najpierw wdrożyć front, który nie woła plan_* (albo pogodzić się z komunikatem błędu przy „Przesuń”).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "$PWD/supabase/migrations/20261239_WYCOFANIE_plan_zmiany.sql"

begin;

create temp table if not exists _pz_wycofanie (komunikat text) on commit drop;
truncate _pz_wycofanie;

do $pz$
declare n bigint := 0; otwarte bigint := 0; def text; linia text := E'\n  if current_user not in (''authenticated'', ''anon'') then return new; end if;   -- 20261239: zapis przez funkcje bazy (plan_przesun i pokrewne)';
begin
  if to_regclass('public.plan_zmiany') is not null then
    execute 'select count(*), count(*) filter (where cofnieto_at is null) from public.plan_zmiany' into n, otwarte;
  end if;
  drop function if exists public.plan_cofnij(uuid);
  drop function if exists public.plan_usun(uuid, text);
  drop function if exists public.plan_odpusc(uuid, text, text);
  drop function if exists public.plan_edytuj(uuid, jsonb, text);
  drop function if exists public.plan_przesun(uuid, date, text, boolean);
  drop function if exists public.plan_przesun_podglad(uuid, date);
  drop function if exists public.plan__powiadom(uuid, uuid, text);
  drop function if exists public.plan__starty(uuid, date, date);
  drop function if exists public.plan__rola(uuid, uuid);
  drop function if exists public.plan__dzien(date);
  drop function if exists public.plan_akcent(text);
  drop table if exists public.plan_zmiany;

  if to_regclass('public.trainings') is not null then
    drop policy if exists trainings_athlete_delete on public.trainings;
    create policy trainings_athlete_delete on public.trainings for delete
      using (athlete_id in (select athletes.id from public.athletes where athletes.user_id = auth.uid()) and status = 'planned');
    select replace(pg_get_functiondef(p.oid), E'\r\n', E'\n') into def from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'trainings_guard_coach_plan';
    if def is not null and position(linia in def) > 0 then execute replace(def, linia, ''); end if;
  end if;
  insert into _pz_wycofanie values ('plan_zmiany wycofane: wpisów historii było ' || n || ' (niecofniętych ' || otwarte || '); polityka usuwania i strażnik planu jak przed 20261239');
end $pz$;

notify pgrst, 'reload schema';

select komunikat from _pz_wycofanie;
commit;
