-- WYCOFANIE 20261293_akcje_po_usunieciu_konta.sql: delete_my_account bez wywołania pomocniczego, akcja_km_okna z powrotem jako sama suma żywych treningów.
-- ODMAWIA, gdy akcja_km_po_usunieciu ma wiersze: wycofanie zmniejszyłoby licznik akcji o kilometry usuniętych kont. Wtedy decyzja i ręczne przeniesienie
--   liczb należą do Dyrektora. Imion zdjętych z zapisów na bieg wycofanie nie przywraca (nie ma ich skąd wziąć).
-- Ręcznie: supabase db query --linked --workdir ~/.cache/sb-audit -f "<ścieżka bezwzględna>/supabase/migrations/20261293_WYCOFANIE_akcje_po_usunieciu_konta.sql"
begin;
set local lock_timeout = '5s';

do $w93$
declare
  def text;
  ile integer;
  linia text := E'PERFORM public.akcje_przed_usunieciem_konta(v_athlete_id);\n  ';
begin
  if to_regprocedure('public.akcja_km_okna_zywe(uuid, date, date, uuid[])') is null or to_regclass('public.akcja_km_po_usunieciu') is null then
    raise exception 'wycofanie 20261293: migracja nie jest zastosowana; nic nie zmienione';
  end if;
  if exists (select 1 from public.akcja_km_po_usunieciu) then
    raise exception 'wycofanie 20261293: w akcja_km_po_usunieciu są zapisane kilometry; wycofanie zmniejszyłoby licznik akcji; nic nie zmienione';
  end if;
  select replace(pg_get_functiondef(p.oid), E'\r\n', E'\n') into def from pg_proc p where p.oid = to_regprocedure('public.delete_my_account()');
  ile := (length(def) - length(replace(def, linia, ''))) / length(linia);
  if ile is distinct from 1 then
    raise exception 'wycofanie 20261293: w delete_my_account nie ma dokładnie jednego wywołania pomocniczego (% razy); nic nie zmienione', ile;
  end if;
  execute replace(def, linia, '');
end $w93$;

drop function public.akcje_przed_usunieciem_konta(uuid);
drop function public.akcja_km_okna(uuid, date, date, uuid[]);
alter function public.akcja_km_okna_zywe(uuid, date, date, uuid[]) rename to akcja_km_okna;
drop table public.akcja_km_po_usunieciu;

commit;

select 'WYCOFANO 20261293: licznik akcji znów liczy tylko żywe treningi, usunięcie konta nie zapisuje kilometrów' as wynik;
