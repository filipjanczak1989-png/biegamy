-- 20261283_wellness_porzadki.sql (blizna 627b, paczka 627b): kasujemy zapisane wartości czterech nieużywanych pól wellness (decyzja Filipa 17.12, pkt 1).
-- PO CO: minimalizacja danych o zdrowiu. Od 627a intervals-sync zapisuje tylko tętno spoczynkowe, HRV, sen i gotowość; waga, ocena snu, VO2max
--   i SpO2 zostały w bazie z wcześniejszych synchronizacji. Migracja je zeruje, a wiersze, w których po zerowaniu nie zostaje żadna wartość, usuwa
--   (sam wiersz mówił tylko, że tego dnia był odczyt jednego z tych pól).
-- ⚠️ NIEODWRACALNE: wartości nie da się odtworzyć z bazy. Kopii nie robimy, bo to dane o zdrowiu, a celem jest ich usunięcie. Plik wycofania niczego
--   nie przywraca; ponowne zbieranie tych pól to zmiana w intervals-sync, nie migracja.
-- ⚠️ waga: funkcja wellness_waga (20261260) oddaje wellness.weight właścicielowi i trenerowi za zgodą. W html, js i funkcjach Edge nie ma jej wywołań
--   (sprawdzone 18.12); przed uruchomieniem Filip sprawdza jeszcze sb.js (komenda w raporcie 627b). Po migracji funkcja oddaje pustą listę.
-- KOLEJNOŚĆ: po wdrożeniu intervals-sync z 627a (inaczej najbliższa synchronizacja zapisze pola od nowa).
-- WIERSZE: kolumny z danymi liczone z katalogu (wszystkie poza athlete_id, date, updated_at, created_at i id), więc kolumna dodana po 20261260
--   z wartością chroni wiersz przed usunięciem. Ponowne uruchomienie nic nie zmienia.
-- Test po skutku (w transakcji, zawsze wycofanej): tools/wellness-porzadki-test.sh (przed wdrożeniem z trybem migracja).
-- Ręcznie: supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-627b/supabase/migrations/20261283_wellness_porzadki.sql"
-- Wycofanie: 20261283_WYCOFANIE_wellness_porzadki.sql (nic nie przywraca, tylko to opisuje).
begin;
set local lock_timeout = '5s';

do $u83$
declare
  warunek text;
begin
  if (select count(*) from information_schema.columns c where c.table_schema = 'public' and c.table_name = 'wellness'
       and c.column_name in ('weight', 'sleep_score', 'vo2max', 'spo2', 'resting_hr', 'hrv', 'sleep_secs', 'readiness')) is distinct from 8 then
    raise exception '20261283: wellness nie ma znanych ośmiu kolumn z danymi; nic nie zapisane';
  end if;
  update public.wellness set weight = null, sleep_score = null, vo2max = null, spo2 = null
   where weight is not null or sleep_score is not null or vo2max is not null or spo2 is not null;
  select string_agg(format('%I is null', c.column_name), ' and ' order by c.ordinal_position) into warunek
    from information_schema.columns c
   where c.table_schema = 'public' and c.table_name = 'wellness' and c.column_name not in ('athlete_id', 'date', 'updated_at', 'created_at', 'id');
  if warunek is null or position('resting_hr is null' in warunek) = 0 or position('readiness is null' in warunek) = 0 then
    raise exception '20261283: nie umiem ustalić kolumn z danymi wellness; nic nie zapisane';
  end if;
  execute 'delete from public.wellness where ' || warunek;
  if exists (select 1 from public.wellness w where w.weight is not null or w.sleep_score is not null or w.vo2max is not null or w.spo2 is not null) then
    raise exception '20261283: po zerowaniu zostały wartości; nic nie zapisane';
  end if;
end $u83$;

commit;

select 'ZASTOSOWANO 20261283: wellness bez wagi, oceny snu, VO2max i SpO2; wierszy ' || (select count(*) from public.wellness)
       || ', z którąś z tych wartości ' || (select count(*) from public.wellness w where w.weight is not null or w.sleep_score is not null or w.vo2max is not null or w.spo2 is not null) as wynik;
