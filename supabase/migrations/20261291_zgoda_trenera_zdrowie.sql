-- 20261291_zgoda_trenera_zdrowie.sql (blizna 652, Privacy Shield II): zgoda zawodnika nr 4 na wgląd trenera w dane o zdrowiu. SAMA INFRASTRUKTURA.
-- PO CO: dziś trener czyta tętno, sen, HRV, gotowość i zgłoszenia bólu zawodnika na podstawie samej relacji trenerskiej (athletes.coach_id).
--   Relacja nie zastępuje zgody. Ta migracja daje bazie sposób, żeby o zgodę zapytać. NICZEGO NIE ODBIERA: reguły odczytu zmienia dopiero 20261292.
-- CO DODAJE:
--   1) trener_ma_zgode_zdrowie(p_athlete_id): true tylko gdy wołający jest trenerem tego zawodnika I zawodnik ma aktywną zgodę nr 4. Dla reguł RLS.
--   2) zgoda_trenera_zdrowie_stan(p_athlete_id): właściciel albo jego trener pyta, czy zgoda jest włączona (true / false); obcy dostaje null.
--      Trener odróżnia dzięki temu „zawodnik nie udostępnia” od „brak danych”.
--   3) wyzwalacz athletes_wycofaj_zgode_trenera: każda zmiana athletes.coach_id (nowy trener, inny trener, także NULL) wycofuje zgodę nr 4.
--      Zgoda dotyczy trenera, któremu zawodnik ją dał (ta sama zasada co flagi żywienia w 20261260).
-- NUMER 4: migracja 20261280 zostawiła numery 3-7 paczkom 627a/b/c, w kodzie nikt ich nie używa; 6 i 7 bierze brama AI (gałąź
--   codex/biegamy-run-prywatnosc-ai). Rejestr numerów: docs/prywatnosc/rejestr-zgod.md. Gdy w bazie stoi już zgoda nr 4 z inną wersją
--   niż trener-zdrowie-*, migracja staje (ktoś zajął numer).
-- Zgodę zapisuje i wycofuje sam zawodnik przez zgody_wyraz([4], wersja) i zgody_wycofaj([4]) z 20261280: bez nowych dróg zapisu.
-- Funkcje Edge (rola serwera) pytają jak dotąd przez ma_zgode(konto, 4).
-- Test bez produkcji: node --test tests/blizna-652-zgoda-trenera-baza.test.js (lokalny PostgreSQL, dane sztuczne).
-- Ręcznie (tylko po zgodzie Dyrektora na produkcję, docs/prywatnosc/status-wdrozen.md):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "<ścieżka bezwzględna>/supabase/migrations/20261291_zgoda_trenera_zdrowie.sql"
-- Wycofanie: 20261291_WYCOFANIE_zgoda_trenera_zdrowie.sql (odmawia, gdy reguły z 20261292 jeszcze korzystają z funkcji).
begin;
set local lock_timeout = '5s';

do $s91$
begin
  if to_regclass('public.zgody') is null or to_regprocedure('public.ma_zgode(uuid, integer)') is null then
    raise exception '20261291: brak tabeli zgody albo funkcji ma_zgode (najpierw 20261280); nic nie zapisane';
  end if;
  if exists (select 1 from public.zgody z where z.nr = 4 and z.wersja not like 'trener-zdrowie-%') then
    raise exception '20261291: w bazie stoi zgoda nr 4 z wersją inną niż trener-zdrowie-*: numer jest zajęty; nic nie zapisane';
  end if;
end $s91$;

create or replace function public.trener_ma_zgode_zdrowie(p_athlete_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $f$
  select exists (
    select 1 from public.athletes a
      join public.zgody z on z.konto = a.user_id and z.nr = 4 and z.wycofana is null
     where a.id = p_athlete_id and a.coach_id = (select auth.uid()));
$f$;
comment on function public.trener_ma_zgode_zdrowie(uuid) is 'Privacy Shield (20261291): wołający jest trenerem zawodnika i zawodnik ma aktywną zgodę nr 4 na wgląd trenera w dane o zdrowiu. Dla polityk RLS.';
revoke all on function public.trener_ma_zgode_zdrowie(uuid) from public, anon;
grant execute on function public.trener_ma_zgode_zdrowie(uuid) to authenticated, service_role;

create or replace function public.zgoda_trenera_zdrowie_stan(p_athlete_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $f$
declare
  v_ja uuid := auth.uid();
  v_konto uuid;
  v_trener uuid;
begin
  if v_ja is null or p_athlete_id is null then
    return null;
  end if;
  select a.user_id, a.coach_id into v_konto, v_trener from public.athletes a where a.id = p_athlete_id;
  if not found or v_konto is null or (v_konto <> v_ja and v_trener is distinct from v_ja) then
    return null;
  end if;
  return exists (select 1 from public.zgody z where z.konto = v_konto and z.nr = 4 and z.wycofana is null);
end;
$f$;
comment on function public.zgoda_trenera_zdrowie_stan(uuid) is 'Privacy Shield (20261291): czy zawodnik ma włączoną zgodę nr 4. Odpowiada właścicielowi i jego trenerowi; obcy dostaje null.';
revoke all on function public.zgoda_trenera_zdrowie_stan(uuid) from public, anon;
grant execute on function public.zgoda_trenera_zdrowie_stan(uuid) to authenticated;

create or replace function public.athletes_wycofaj_zgode_trenera()
returns trigger
language plpgsql
security definer
set search_path = ''
as $f$
begin
  if new.coach_id is distinct from old.coach_id and new.user_id is not null then
    update public.zgody z set wycofana = greatest(clock_timestamp(), z.wyrazona)
     where z.konto = new.user_id and z.nr = 4 and z.wycofana is null;
  end if;
  return null;
end;
$f$;
revoke all on function public.athletes_wycofaj_zgode_trenera() from public, anon, authenticated;
drop trigger if exists athletes_wycofaj_zgode_trenera on public.athletes;
create trigger athletes_wycofaj_zgode_trenera after update of coach_id on public.athletes
  for each row execute function public.athletes_wycofaj_zgode_trenera();

do $s91$
declare
  f text;
  d text;
begin
  if has_function_privilege('anon', 'public.trener_ma_zgode_zdrowie(uuid)', 'execute') or has_function_privilege('anon', 'public.zgoda_trenera_zdrowie_stan(uuid)', 'execute')
     or has_function_privilege('anon', 'public.athletes_wycofaj_zgode_trenera()', 'execute') or has_function_privilege('authenticated', 'public.athletes_wycofaj_zgode_trenera()', 'execute') then
    raise exception '20261291: funkcja zgody trenera dostępna dla anon albo wyzwalacz wołalny z przeglądarki; nic nie zapisane';
  end if;
  if not has_function_privilege('authenticated', 'public.trener_ma_zgode_zdrowie(uuid)', 'execute') or not has_function_privilege('authenticated', 'public.zgoda_trenera_zdrowie_stan(uuid)', 'execute') then
    raise exception '20261291: zalogowany nie może zapytać o zgodę trenera; nic nie zapisane';
  end if;
  foreach f in array array['public.trener_ma_zgode_zdrowie(uuid)', 'public.zgoda_trenera_zdrowie_stan(uuid)', 'public.athletes_wycofaj_zgode_trenera()'] loop
    select coalesce(array_to_string(p.proconfig, ','), '') into d from pg_proc p where p.oid = f::regprocedure and p.prosecdef;
    if d is null or d not in ('search_path=', 'search_path=""') then
      raise exception '20261291: funkcja % bez uprawnień właściciela albo z niepustym search_path (%); nic nie zapisane', f, d;
    end if;
  end loop;
  if not exists (select 1 from pg_trigger t where t.tgrelid = 'public.athletes'::regclass and t.tgname = 'athletes_wycofaj_zgode_trenera' and not t.tgisinternal) then
    raise exception '20261291: brak wyzwalacza athletes_wycofaj_zgode_trenera; nic nie zapisane';
  end if;
end $s91$;

commit;

select 'ZASTOSOWANO 20261291: zgoda nr 4 (wgląd trenera w dane o zdrowiu) gotowa do zbierania; reguły odczytu bez zmian. Aktywnych zgód nr 4: '
       || (select count(*) from public.zgody where nr = 4 and wycofana is null) as wynik;
