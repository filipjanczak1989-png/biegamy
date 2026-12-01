-- 20261241_WYCOFANIE_odznaki_straznik_sezonowych.sql — zdjęcie strażnika odznak sezonowych (wyzwalacz i funkcja).
-- Po wycofaniu baza znów przyjmuje odznakę sezonową od każdej wersji strony; pozostałe wyzwalacze odznak (okna, chronione) zostają.
-- Odznak już zapisanych nie rusza.
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "$PWD/supabase/migrations/20261241_WYCOFANIE_odznaki_straznik_sezonowych.sql"

begin;

create temp table if not exists _os_wycofanie (komunikat text) on commit drop;
truncate _os_wycofanie;
do $os$
begin
  if to_regclass('public.achievements') is null then insert into _os_wycofanie values ('brak tabeli odznak: nic do zrobienia'); return; end if;
  insert into _os_wycofanie select case when exists (select 1 from pg_trigger where tgrelid = 'public.achievements'::regclass and tgname = 'achievements_sezonowe')
    then 'strażnik odznak sezonowych zdjęty' else 'strażnika odznak sezonowych nie było: nic do zrobienia' end;
  drop trigger if exists achievements_sezonowe on public.achievements;
  drop function if exists public.achievements_sezonowe();
  if (select count(*) from pg_trigger where tgrelid = 'public.achievements'::regclass and tgname in ('achievements_chronione', 'achievements_okno')) is distinct from 2 then
    raise exception 'wycofanie: zniknął któryś z dotychczasowych wyzwalaczy odznak'; end if;
end $os$;

select komunikat from _os_wycofanie;
commit;
