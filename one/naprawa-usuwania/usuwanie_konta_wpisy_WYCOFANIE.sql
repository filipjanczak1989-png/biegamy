-- WYCOFANIE usuwanie_konta_wpisy.sql: delete_my_account bez kasowania śladów w Społeczności. Danych już skasowanych nie przywraca.
-- Gdy wywołania nie ma dokładnie raz, odmawia i nic nie zmienia (drugie wycofanie z rzędu też odmawia).
begin;
set local lock_timeout = '5s';
do $w$
declare
  def text;
  ile integer;
  linia text := E'PERFORM public.usun_slady_spolecznosci(v_athlete_id, v_uid);\n  ';
begin
  select replace(pg_get_functiondef(p.oid), E'\r\n', E'\n') into def from pg_proc p where p.oid = to_regprocedure('public.delete_my_account()');
  ile := coalesce((length(def) - length(replace(def, linia, ''))) / length(linia), 0);
  if ile is distinct from 1 then
    raise exception 'wycofanie usuwanie_konta_wpisy: w delete_my_account nie ma dokładnie jednego wywołania (% razy); nic nie zmienione', ile;
  end if;
  execute replace(def, linia, '');
end $w$;
drop function public.usun_slady_spolecznosci(uuid, uuid);
commit;
select 'WYCOFANO usuwanie_konta_wpisy' as wynik;
