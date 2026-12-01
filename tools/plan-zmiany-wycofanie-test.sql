-- Po migracji 20261239 i jej WYCOFANIU (ta sama transakcja, zawsze wycofana): zabezpieczenia jak przed migracją, po funkcjach i tabeli ani śladu.
do $T$
declare p record;
begin
  select * into p from _pz_przed;
  if to_regclass('public.plan_zmiany') is not null then raise exception 'FAIL W1: tabela historii została po wycofaniu'; end if;
  if exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname like 'plan\_%' and proname in ('plan_akcent', 'plan__dzien', 'plan__rola', 'plan__starty', 'plan__powiadom', 'plan_przesun_podglad', 'plan_przesun', 'plan_edytuj', 'plan_odpusc', 'plan_usun', 'plan_cofnij')) then
    raise exception 'FAIL W2: funkcje zmian planu zostały po wycofaniu'; end if;
  if (select qual from pg_policies where schemaname = 'public' and tablename = 'trainings' and policyname = 'trainings_athlete_delete') is distinct from p.polityka then
    raise exception 'FAIL W3: polityka usuwania inna niż przed migracją'; end if;
  if (select md5(replace(prosrc, E'\r\n', E'\n')) from pg_proc where pronamespace = 'public'::regnamespace and proname = 'trainings_guard_coach_plan') is distinct from p.straznik then
    raise exception 'FAIL W4: strażnik planu inny niż przed migracją'; end if;
end $T$;
create temp table _pz_wynik_w on commit drop as select 'WYCOFANIE ZIELONE: po migracji i wycofaniu polityka usuwania i strażnik planu co do znaku jak przed, tabeli i funkcji brak; transakcja wycofana' komunikat;
select komunikat from _pz_wynik_w;
