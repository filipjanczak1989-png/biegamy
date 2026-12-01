-- 20261241_odznaki_straznik_sezonowych.sql — baza nie przyjmuje odznaki sezonowej bez treningu w jej okresie (decyzja 1.12.2026).
--
-- PO CO: odznaki przyznaje przeglądarka. Od blizny-432 strona daje cztery odznaki sezonowe dopiero za trening z datą w okresie odznaki, ale telefon
--   ze STARĄ wersją strony w pamięci podręcznej dalej dawał je za samo wejście do aplikacji (1.12 o 15:21, już po poprawce). Baza musi pilnować
--   tej reguły niezależnie od wersji strony, tak jak pilnuje już okien odznak (achievements_okno) i odznak chronionych (achievements_chronione).
-- REGUŁA (ta sama co w zawodnik.html, doba warszawska, dowolny rok; wpisy techniczne odznak się nie liczą):
--   swiateczny       trening 24, 25 albo 26 grudnia
--   nowy_rok         trening 1 stycznia
--   letnia_forma     trening w czerwcu, lipcu albo sierpniu
--   zimowy_wojownik  trening w grudniu, styczniu albo lutym
-- JAK: wyzwalacz PRZED wstawieniem (funkcja z uprawnieniami wstawiającego, jak achievements_chronione). Odznaka sezonowa bez takiego treningu jest po cichu pomijana (bez błędu): strona zapisuje odznaki paczką
--   i błąd jednej wywróciłby całą paczkę razem z uczciwymi; pominięty wiersz nie wraca do strony, więc nie ma ani dymka, ani powiadomienia.
--   Dotyczy zapisów z przeglądarki (role authenticated i anon), jak achievements_chronione; skrypty serwisowe (np. przywrócenie z kopii) przechodzą.
--   Odznak już przyznanych wyzwalacz nie rusza (decyzja: nie odbieramy).
-- Test po skutku (w transakcji, zawsze wycofanej): tools/odznaki-sezonowe-test.sh (przed wdrożeniem z OS_Z_MIGRACJA=1).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "$PWD/supabase/migrations/20261241_odznaki_straznik_sezonowych.sql"
-- Wycofanie: 20261241_WYCOFANIE_odznaki_straznik_sezonowych.sql.

begin;

create temp table if not exists _os_komunikat (komunikat text) on commit drop;
truncate _os_komunikat;

do $os$
begin
  if to_regclass('public.achievements') is null or to_regclass('public.training_logs') is null then
    insert into _os_komunikat values ('odznaki_straznik: brak tabel odznak albo treningów (pusta baza): nic nie zmienione'); return;
  end if;
  insert into _os_komunikat select case when exists (select 1 from pg_trigger where tgrelid = 'public.achievements'::regclass and tgname = 'achievements_sezonowe')
    then 'strażnik odznak sezonowych już był: funkcja i wyzwalacz ustawione od nowa' else 'dodano strażnika odznak sezonowych (achievements_sezonowe)' end;

  execute $f$
create or replace function public.achievements_sezonowe() returns trigger
language plpgsql set search_path = public, pg_temp as $$   -- BEZ security definer: current_user ma mówić, czy pisze przeglądarka; własne treningi zawodnik i tak czyta
declare v_mmdd text[];
begin
  if current_user not in ('authenticated', 'anon') then return new; end if;
  if new.badge_id is null or new.badge_id !~ '^(swiateczny|nowy_rok|letnia_forma|zimowy_wojownik)$' then return new; end if;
  select array_agg(distinct to_char(l.logged_at at time zone 'Europe/Warsaw', 'MM-DD')) into v_mmdd
    from public.training_logs l
   where l.athlete_id = new.athlete_id and l.logged_at is not null and l.training_type not like '\_\_badge\_\_%';
  if v_mmdd is null then return null; end if;
  if new.badge_id = 'swiateczny' and exists (select 1 from unnest(v_mmdd) d where d between '12-24' and '12-26') then return new; end if;
  if new.badge_id = 'nowy_rok' and '01-01' = any (v_mmdd) then return new; end if;
  if new.badge_id = 'letnia_forma' and exists (select 1 from unnest(v_mmdd) d where left(d, 2) ~ '^(06|07|08)$') then return new; end if;
  if new.badge_id = 'zimowy_wojownik' and exists (select 1 from unnest(v_mmdd) d where left(d, 2) ~ '^(12|01|02)$') then return new; end if;
  return null;   -- odznaka sezonowa bez treningu w jej okresie: pomijamy po cichu
end $$ $f$;
  execute 'revoke all on function public.achievements_sezonowe() from public, anon, authenticated';
  execute 'drop trigger if exists achievements_sezonowe on public.achievements';
  execute 'create trigger achievements_sezonowe before insert on public.achievements for each row execute function public.achievements_sezonowe()';
end $os$;

-- ── asercje: przy błędzie wyjątek i nic nie zmienione ──
do $os$
begin
  if to_regclass('public.achievements') is null then return; end if;
  if (select count(*) from pg_trigger where tgrelid = 'public.achievements'::regclass and tgname = 'achievements_sezonowe' and tgenabled = 'O' and (tgtype & 2) = 2 and (tgtype & 4) = 4) is distinct from 1 then
    raise exception 'odznaki_straznik: wyzwalacz nie jest włączonym wyzwalaczem PRZED wstawieniem'; end if;
  if has_function_privilege('anon', 'public.achievements_sezonowe()', 'EXECUTE') or has_function_privilege('authenticated', 'public.achievements_sezonowe()', 'EXECUTE') then
    raise exception 'odznaki_straznik: funkcja wyzwalacza dostępna z przeglądarki'; end if;
  if (select count(*) from pg_trigger where tgrelid = 'public.achievements'::regclass and tgname in ('achievements_chronione', 'achievements_okno')) is distinct from 2 then
    raise exception 'odznaki_straznik: zniknął któryś z dotychczasowych wyzwalaczy odznak'; end if;
end $os$;

select komunikat from _os_komunikat;
commit;
