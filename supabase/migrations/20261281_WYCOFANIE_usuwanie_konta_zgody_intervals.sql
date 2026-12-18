-- WYCOFANIE 20261281_usuwanie_konta_zgody_intervals.sql: delete_my_account znów bez kasowania zgód i bez zerowania pól intervals_* (stan po 20261280).
-- Usuwa dokładnie dwa wstawione kawałki; gdy któregoś nie ma dokładnie raz, odmawia i nic nie zmienia (drugie wycofanie z rzędu też odmawia).
-- Funkcja delete-account (627a) dalej zeruje pola intervals_* i odwołuje token przed wywołaniem; zgody usuniętych kont znów zostają w bazie.
-- Ręcznie: supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-627b/supabase/migrations/20261281_WYCOFANIE_usuwanie_konta_zgody_intervals.sql"
begin;
set local lock_timeout = '5s';

do $w81$
declare
  def text;
  ile integer;
  b1 text := E'DELETE FROM public.zgody              WHERE konto = v_uid;\n  ';
  b2 text := E'\n      intervals_athlete_id = NULL, intervals_connected_at = NULL, intervals_can_write = false, intervals_can_wellness = false, intervals_token_dead_at = NULL,';
begin
  select replace(pg_get_functiondef(p.oid), E'\r\n', E'\n') into def from pg_proc p where p.oid = to_regprocedure('public.delete_my_account()');
  if def is null then
    raise exception 'wycofanie 20261281: brak funkcji delete_my_account; nic nie zmienione';
  end if;
  ile := (length(def) - length(replace(def, b1, ''))) / length(b1);
  if ile is distinct from 1 then
    raise exception 'wycofanie 20261281: w delete_my_account nie ma dokładnie jednego bloku zgód (% razy); nic nie zmienione', ile;
  end if;
  ile := (length(def) - length(replace(def, b2, ''))) / length(b2);
  if ile is distinct from 1 then
    raise exception 'wycofanie 20261281: w delete_my_account nie ma dokładnie jednego bloku pól intervals (% razy); nic nie zmienione', ile;
  end if;
  execute replace(replace(def, b1, ''), b2, '');
end $w81$;

commit;

select 'WYCOFANO 20261281: delete_my_account bez kasowania zgód i bez zerowania pól intervals_*' as wynik;
