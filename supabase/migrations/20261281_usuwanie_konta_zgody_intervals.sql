-- 20261281_usuwanie_konta_zgody_intervals.sql (blizna 627b, paczka 627b): usunięcie konta kasuje zgody konta i zeruje pola połączenia z intervals.icu.
-- PO CO:
--   1) zgody (20261280) mają klucz obcy do auth.users z kaskadą, ale delete_my_account nie usuwa wiersza auth.users, tylko go anonimizuje,
--      więc kaskada nigdy nie zadziała i zgody usuniętego konta zostawały (decyzja Filipa 17.12: zgody znikają razem z kontem).
--   2) pas bezpieczeństwa w bazie: intervals_athlete_id, intervals_connected_at, intervals_can_write, intervals_can_wellness i intervals_token_dead_at
--      wracają do stanu „niepołączony” (te same wartości co POLA_ROZLACZENIA w supabase/functions/_shared/intervals-zapytanie.mjs). Funkcja
--      delete-account robi to od 627a przed wywołaniem, razem z odwołaniem tokena u intervals (z bazy intervals wołać się nie da); tutaj to samo
--      dzieje się także wtedy, gdy ktoś zawoła delete_my_account inną drogą. Bez tego webhook intervals znajdował zanonimizowane konto po
--      intervals_athlete_id (zwiad 17.12, pkt 6).
-- JAK: dwie zmiany w treści funkcji wziętej z bazy (pg_get_functiondef, każda kotwica dokładnie raz, bez przepisywania z pamięci, jak 20261274).
--   Ponowne uruchomienie nic nie zmienia. Właściciel, uprawnienia, security definer i search_path zostają (create or replace).
-- Test po skutku (w transakcjach, zawsze wycofanych): bash tools/usuwanie-zgody-test.sh pelny przed wdrożeniem, bez argumentu po wdrożeniu.
-- Ręcznie: supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-627b/supabase/migrations/20261281_usuwanie_konta_zgody_intervals.sql"
-- Wycofanie: 20261281_WYCOFANIE_usuwanie_konta_zgody_intervals.sql.
begin;
set local lock_timeout = '5s';

do $u81$
declare
  def text;
  nowa text;
  ile integer;
  k1 text := 'UPDATE public.client_errors SET user_id = NULL WHERE user_id = v_uid;';
  n1 text := E'DELETE FROM public.zgody              WHERE konto = v_uid;\n  UPDATE public.client_errors SET user_id = NULL WHERE user_id = v_uid;';
  k2 text := 'strava_connected_at = NULL,';
  n2 text := E'strava_connected_at = NULL,\n      intervals_athlete_id = NULL, intervals_connected_at = NULL, intervals_can_write = false, intervals_can_wellness = false, intervals_token_dead_at = NULL,';
begin
  if to_regclass('public.zgody') is null then
    raise exception '20261281: brak tabeli zgody (najpierw 20261280); nic nie zapisane';
  end if;
  if (select count(*) from information_schema.columns c where c.table_schema = 'public' and c.table_name = 'athletes'
       and c.column_name in ('intervals_athlete_id', 'intervals_connected_at', 'intervals_can_write', 'intervals_can_wellness', 'intervals_token_dead_at')) is distinct from 5 then
    raise exception '20261281: w athletes brak któregoś z pięciu pól intervals_*; nic nie zapisane';
  end if;
  select replace(pg_get_functiondef(p.oid), E'\r\n', E'\n') into def from pg_proc p where p.oid = to_regprocedure('public.delete_my_account()');
  if def is null then
    raise exception '20261281: brak funkcji delete_my_account; nic nie zapisane';
  end if;
  nowa := def;
  if position('DELETE FROM public.zgody' in nowa) = 0 then
    ile := (length(nowa) - length(replace(nowa, k1, ''))) / length(k1);
    if ile is distinct from 1 then
      raise exception '20261281: delete_my_account ma inną treść niż znana (kotwica client_errors % razy); nic nie zapisane', ile;
    end if;
    nowa := replace(nowa, k1, n1);
  end if;
  if position('intervals_athlete_id = NULL' in nowa) = 0 then
    ile := (length(nowa) - length(replace(nowa, k2, ''))) / length(k2);
    if ile is distinct from 1 then
      raise exception '20261281: delete_my_account ma inną treść niż znana (kotwica strava_connected_at % razy); nic nie zapisane', ile;
    end if;
    nowa := replace(nowa, k2, n2);
  end if;
  if nowa is distinct from def then
    execute nowa;
  end if;
end $u81$;

do $u81$
declare
  src text;
begin
  select p.prosrc into src from pg_proc p where p.oid = 'public.delete_my_account()'::regprocedure;
  if (length(src) - length(replace(src, 'DELETE FROM public.zgody              WHERE konto = v_uid;', ''))) / length('DELETE FROM public.zgody              WHERE konto = v_uid;') is distinct from 1
     or position('intervals_athlete_id = NULL, intervals_connected_at = NULL, intervals_can_write = false, intervals_can_wellness = false, intervals_token_dead_at = NULL,' in src) = 0 then
    raise exception '20261281: zmiany w delete_my_account nie weszły; nic nie zapisane';
  end if;
  if (select not p.prosecdef or p.proconfig is distinct from array['search_path=pg_catalog, public'] from pg_proc p where p.oid = 'public.delete_my_account()'::regprocedure) then
    raise exception '20261281: delete_my_account bez security definer albo z innym search_path; nic nie zapisane';
  end if;
end $u81$;

commit;

select 'ZASTOSOWANO 20261281: delete_my_account kasuje zgody konta i zeruje pięć pól intervals_*' as wynik;
