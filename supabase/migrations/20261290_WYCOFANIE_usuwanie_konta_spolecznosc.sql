-- WYCOFANIE 20261290_usuwanie_konta_spolecznosc.sql: delete_my_account znów bez jedenastu linii kasujących dane społeczności (stan sprzed 20261290).
-- Usuwa dokładnie wstawiony blok; gdy nie stoi w funkcji dokładnie raz, odmawia i nic nie zmienia (drugie wycofanie z rzędu też odmawia).
-- Skutek: po usunięciu konta wpisy, komentarze, zdjęcia wpisów, brawa, blokady, zgłoszenia i prośby o trenera znów zostają w bazie.
-- Ręcznie: supabase db query --linked --workdir ~/.cache/sb-audit -f "<ścieżka bezwzględna>/supabase/migrations/20261290_WYCOFANIE_usuwanie_konta_spolecznosc.sql"
begin;
set local lock_timeout = '5s';

do $w90$
declare
  def text;
  ile integer;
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
  select replace(pg_get_functiondef(p.oid), E'\r\n', E'\n') into def from pg_proc p where p.oid = to_regprocedure('public.delete_my_account()');
  if def is null then
    raise exception 'wycofanie 20261290: brak funkcji delete_my_account; nic nie zmienione';
  end if;
  ile := (length(def) - length(replace(def, blok, ''))) / length(blok);
  if ile is distinct from 1 then
    raise exception 'wycofanie 20261290: w delete_my_account nie ma dokładnie jednego bloku społeczności (% razy); nic nie zmienione', ile;
  end if;
  execute replace(def, blok, '');
end $w90$;

commit;

select 'WYCOFANO 20261290: delete_my_account bez kasowania danych społeczności' as wynik;
