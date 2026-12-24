-- 20261290_usuwanie_konta_spolecznosc.sql (blizna 650, Privacy Shield): usunięcie konta kasuje też wpisy, komentarze, brawa, blokady, zgłoszenia,
--   prośby o trenera, rolę moderatora, dziennik sprawdzania zdjęć i zgłoszenia testera Czesława.
-- PO CO: te tabele mają klucz obcy z kaskadą do athletes albo auth.users, ale delete_my_account nie usuwa żadnego z tych wierszy (konto jest
--   anonimizowane, patrz 20261268 i 20261281), więc kaskada nigdy się nie odpala. Po „usunięciu” konta zostawały: treść wpisów i komentarzy,
--   brawa, blokady i reszta. (Pliki zdjęć wpisów znikały już wcześniej: funkcja delete-account dopisuje do kolejki cały katalog osoby.)
-- ⚠️ WSTRZYMANA 24.12.2026: w drzewie One jest wcześniejsza naprawa tej samej luki przy tej samej kotwicy (one/naprawa-usuwania/, gałąź
--   codex/biegamy-rc3-zlozenie), pełniejsza o powiadomienia u innych osób i konta usunięte wcześniej. NIE STOSOWAĆ OBU. Wybór jednej: audyt.
--   Polityka prywatności, sekcja 9, obiecuje trwałe usunięcie postów. Zwiad: docs/prywatnosc/raport-privacy-shield-2026-12-24.md, punkt U1.
-- CO KASUJE (jedenaście linii przed kotwicą client_errors):
--   po athletes.id: komentarze_zgloszenia i zgloszenia (zgłaszający), wpisy_komentarze (autor), wpisy (autor; kaskada zabiera komentarze pod wpisem,
--   zgłoszenia wpisu i zgłoszenie konkursowe, a wyzwalacz wpisy_zdjecie_do_kolejki dopisuje plik zdjęcia do kolejki kasowania),
--   spolecznosc_brawa (dane i otrzymane), blokady (obie strony), prosby_trenera, moderatorzy, wpisy_zdjecia_log;
--   po koncie (auth.users.id): czeslaw_zgloszenia, czeslaw_testerzy.
-- CZEGO NIE RUSZA: akcja_bieg_* (bieg wirtualny i akcja mają własne sprzątanie po 90 dniach i liczniki zbiorcze; decyzja Filipa: akcji nie ruszać
--   do jej końca), moderacja_dziennik (ślad decyzji moderatora), przepisy_reczne.autor_id (przepis zostaje, autor wskazuje zanonimizowany wiersz).
-- JAK: jedna zmiana w treści funkcji wziętej z bazy (pg_get_functiondef, kotwica dokładnie raz, jak 20261281). Ponowne uruchomienie nic nie zmienia.
--   Właściciel, uprawnienia, security definer i search_path zostają (create or replace). Brak którejkolwiek tabeli = migracja staje bez zmian.
-- KOLEJNOŚĆ: niezależna od 20261281 (ta sama kotwica, inny wstawiany blok); wymaga migracji 20261250-20261257, 20261221 i 20261279.
-- Test bez produkcji (baza lokalna, dane sztuczne): bash tools/usuwanie-spolecznosc-test.sh lokalnie
-- Test po skutku na bazie połączonej (transakcje zawsze wycofane): bash tools/usuwanie-spolecznosc-test.sh pelny przed wdrożeniem, bez argumentu po.
-- Ręcznie: supabase db query --linked --workdir ~/.cache/sb-audit -f "<ścieżka bezwzględna>/supabase/migrations/20261290_usuwanie_konta_spolecznosc.sql"
-- Wycofanie: 20261290_WYCOFANIE_usuwanie_konta_spolecznosc.sql.
begin;
set local lock_timeout = '5s';

do $u90$
declare
  def text;
  ile integer;
  t text;
  kotwica text := 'UPDATE public.client_errors SET user_id = NULL WHERE user_id = v_uid;';
  blok text := E'DELETE FROM public.komentarze_zgloszenia WHERE zglaszajacy_id = v_athlete_id;\n'
    || E'  DELETE FROM public.zgloszenia            WHERE zglaszajacy_id = v_athlete_id;\n'
    || E'  DELETE FROM public.wpisy_komentarze      WHERE athlete_id = v_athlete_id;\n'
    || E'  DELETE FROM public.wpisy                 WHERE athlete_id = v_athlete_id;\n'
    || E'  DELETE FROM public.spolecznosc_brawa     WHERE kto = v_athlete_id OR komu = v_athlete_id;\n'
    || E'  DELETE FROM public.blokady               WHERE blokujacy_id = v_athlete_id OR zablokowany_id = v_athlete_id;\n'
    || E'  DELETE FROM public.prosby_trenera        WHERE athlete_id = v_athlete_id;\n'
    || E'  DELETE FROM public.moderatorzy           WHERE athlete_id = v_athlete_id;\n'
    || E'  DELETE FROM public.wpisy_zdjecia_log     WHERE athlete_id = v_athlete_id;\n'
    || E'  DELETE FROM public.czeslaw_zgloszenia    WHERE kto = v_uid;\n'
    || E'  DELETE FROM public.czeslaw_testerzy      WHERE user_id = v_uid;\n  ';
begin
  foreach t in array array['komentarze_zgloszenia', 'zgloszenia', 'wpisy_komentarze', 'wpisy', 'spolecznosc_brawa', 'blokady', 'prosby_trenera',
                           'moderatorzy', 'wpisy_zdjecia_log', 'czeslaw_zgloszenia', 'czeslaw_testerzy'] loop
    if to_regclass('public.' || t) is null then
      raise exception '20261290: brak tabeli % (najpierw jej migracja); nic nie zapisane', t;
    end if;
  end loop;
  select replace(pg_get_functiondef(p.oid), E'\r\n', E'\n') into def from pg_proc p where p.oid = to_regprocedure('public.delete_my_account()');
  if def is null then
    raise exception '20261290: brak funkcji delete_my_account; nic nie zapisane';
  end if;
  if position('DELETE FROM public.wpisy ' in def) = 0 then
    ile := (length(def) - length(replace(def, kotwica, ''))) / length(kotwica);
    if ile is distinct from 1 then
      raise exception '20261290: delete_my_account ma inną treść niż znana (kotwica client_errors % razy); nic nie zapisane', ile;
    end if;
    execute replace(def, kotwica, blok || kotwica);
  end if;
end $u90$;

do $u90$
declare
  src text;
  linia text;
begin
  select p.prosrc into src from pg_proc p where p.oid = 'public.delete_my_account()'::regprocedure;
  foreach linia in array array[
    'DELETE FROM public.komentarze_zgloszenia WHERE zglaszajacy_id = v_athlete_id;',
    'DELETE FROM public.zgloszenia            WHERE zglaszajacy_id = v_athlete_id;',
    'DELETE FROM public.wpisy_komentarze      WHERE athlete_id = v_athlete_id;',
    'DELETE FROM public.wpisy                 WHERE athlete_id = v_athlete_id;',
    'DELETE FROM public.spolecznosc_brawa     WHERE kto = v_athlete_id OR komu = v_athlete_id;',
    'DELETE FROM public.blokady               WHERE blokujacy_id = v_athlete_id OR zablokowany_id = v_athlete_id;',
    'DELETE FROM public.prosby_trenera        WHERE athlete_id = v_athlete_id;',
    'DELETE FROM public.moderatorzy           WHERE athlete_id = v_athlete_id;',
    'DELETE FROM public.wpisy_zdjecia_log     WHERE athlete_id = v_athlete_id;',
    'DELETE FROM public.czeslaw_zgloszenia    WHERE kto = v_uid;',
    'DELETE FROM public.czeslaw_testerzy      WHERE user_id = v_uid;'] loop
    if (length(src) - length(replace(src, linia, ''))) / length(linia) is distinct from 1 then
      raise exception '20261290: linia „%” nie stoi w delete_my_account dokładnie raz; nic nie zapisane', linia;
    end if;
  end loop;
  if (select not p.prosecdef or p.proconfig is distinct from array['search_path=pg_catalog, public'] from pg_proc p where p.oid = 'public.delete_my_account()'::regprocedure) then
    raise exception '20261290: delete_my_account bez security definer albo z innym search_path; nic nie zapisane';
  end if;
end $u90$;

commit;

select 'ZASTOSOWANO 20261290: delete_my_account kasuje wpisy, komentarze, brawa, blokady, zgłoszenia, prośby o trenera, moderatora, dziennik zdjęć i zgłoszenia testera' as wynik;
