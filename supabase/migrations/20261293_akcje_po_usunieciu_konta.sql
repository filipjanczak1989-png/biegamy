-- 20261293_akcje_po_usunieciu_konta.sql (blizna 654, Privacy Shield II): usunięcie konta nie zmniejsza licznika akcji charytatywnej,
--   a zapis na bieg wirtualny traci imię (także imię dziecka) od razu, nie po 90 dniach.
-- STAN PRZED: 1) licznik akcji (akcja_km_okna) sumuje na żywo training_logs. delete_my_account kasuje treningi, więc kilometry usuniętego konta
--   znikały z sumy akcji, od której liczone są wpłaty za kilometr. 2) akcja_bieg_uczestnicy, akcja_bieg_maile i akcja_bieg_zgody usuniętego
--   konta zostawały do sprzątania 90 dni po biegu razem z imieniem zapisanej osoby i imionami dzieci.
-- CO ROBI:
--   1) akcja_km_po_usunieciu(akcja_id, dzien, km): suma kilometrów usuniętych kont na dzień akcji. BEZ konta, zawodnika i treningu: sama liczba.
--      RLS bez polityk i zero uprawnień dla przeglądarki.
--   2) akcja_km_okna dostaje nową treść: dotychczasowa funkcja zostaje pod nazwą akcja_km_okna_zywe (zmiana nazwy, treść nietknięta), a nowa
--      akcja_km_okna = żywe treningi + zapisane kilometry usuniętych kont. Z p_tylko (wkład jednej osoby) zapisanych kilometrów nie dolicza.
--      Wszystkie liczniki (akcja_licznik, akcja_tydzien, akcja_zamknij_dobe) wołają akcja_km_okna po nazwie, więc biorą nową sumę bez zmian u siebie.
--   3) akcje_przed_usunieciem_konta(p_athlete_id): woła ją delete_my_account TUŻ PRZED skasowaniem treningów. Dla każdej wystartowanej, nietestowej
--      akcji liczy kilometry konta dzień po dniu tą samą funkcją co licznik (te same limity dobowe, rodzaje i okno) i dopisuje je do tabeli z pkt 1.
--      Potem kasuje akcja_bieg_maile i akcja_bieg_zgody konta, a w akcja_bieg_uczestnicy zamienia imię na „Uczestnik” albo „Dziecko”, zdejmuje zgodę
--      na imię, na e-mail i na ranking. Wiersz zapisu zostaje (numer startowy, dystans, ukończenie, odznaka), więc liczby biegu się nie zmieniają.
--      Wynik biegu po skasowaniu treningu obsługują dotychczasowe wyzwalacze (20261219), tu bez zmian.
--   4) delete_my_account: jedna linia PERFORM przed kotwicą DELETE FROM public.training_logs (kotwica dokładnie raz, treść z bazy, jak 20261281).
-- CZEGO NIE ROBI: nie zachowuje deklaracji sponsora (akcja_sponsorzy): usunięcie konta wycofuje deklarację tak jak akcja_wycofaj_deklaracje.
--   To decyzja do potwierdzenia (docs/prywatnosc/akcje-usuwanie-kont.md, wariant S).
-- ⚠️ Dotyka funkcji trwającej akcji. Wdrażać poza godzinami ruchu i po teście na bazie połączonej w wycofanej transakcji.
-- Test bez produkcji: node --test tests/blizna-654-akcje-po-usunieciu-konta.test.js (lokalny PostgreSQL; akcja_km_okna i akcja_typ_liczy ze zrzutu z bazy).
-- Ręcznie (tylko po zgodzie Dyrektora na produkcję): supabase db query --linked --workdir ~/.cache/sb-audit -f "<ścieżka bezwzględna>/supabase/migrations/20261293_akcje_po_usunieciu_konta.sql"
-- Wycofanie: 20261293_WYCOFANIE_akcje_po_usunieciu_konta.sql (odmawia, gdy w tabeli są już zapisane kilometry).
begin;
set local lock_timeout = '5s';

do $s93$
declare
  t text;
begin
  foreach t in array array['akcje', 'training_logs', 'akcja_bieg_uczestnicy', 'akcja_bieg_maile', 'akcja_bieg_zgody'] loop
    if to_regclass('public.' || t) is null then
      raise exception '20261293: brak tabeli %; nic nie zapisane', t;
    end if;
  end loop;
  if to_regprocedure('public.akcja_km_okna(uuid, date, date, uuid[])') is null or to_regprocedure('public.delete_my_account()') is null then
    raise exception '20261293: brak funkcji akcja_km_okna albo delete_my_account; nic nie zapisane';
  end if;
  if to_regprocedure('public.akcja_km_okna_zywe(uuid, date, date, uuid[])') is not null then
    raise exception '20261293: akcja_km_okna_zywe już istnieje (migracja była stosowana); nic nie zapisane';
  end if;
end $s93$;

create table public.akcja_km_po_usunieciu (
  akcja_id uuid not null references public.akcje (id) on delete cascade,
  dzien date not null,
  km numeric not null check (km > 0),
  primary key (akcja_id, dzien)
);
comment on table public.akcja_km_po_usunieciu is 'Privacy Shield (20261293): kilometry akcji policzone przed usunięciem kont, suma na dzień. Bez konta i treningu.';
alter table public.akcja_km_po_usunieciu enable row level security;
revoke all on table public.akcja_km_po_usunieciu from public, anon, authenticated;

alter function public.akcja_km_okna(uuid, date, date, uuid[]) rename to akcja_km_okna_zywe;

create function public.akcja_km_okna(p_akcja_id uuid, p_od date, p_do date, p_tylko uuid[] default null::uuid[])
returns numeric
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $f$
  select public.akcja_km_okna_zywe(p_akcja_id, p_od, p_do, p_tylko)
       + case when p_tylko is not null then 0 else coalesce((
           select sum(k.km) from public.akcja_km_po_usunieciu k join public.akcje a on a.id = k.akcja_id
            where k.akcja_id = p_akcja_id and not a.testowa
              and k.dzien >= greatest(a.start, p_od)
              and k.dzien <= least(p_do, coalesce(a.koniec, p_do), (now() at time zone 'Europe/Warsaw')::date)), 0) end;
$f$;
comment on function public.akcja_km_okna(uuid, date, date, uuid[]) is 'Privacy Shield (20261293): kilometry akcji = żywe treningi (akcja_km_okna_zywe) + kilometry zapisane przed usunięciem kont.';

-- nowa funkcja dostaje dokładnie te uprawnienia, które miała dotychczasowa (odczytane z bazy, nie z pamięci)
do $s93$
declare
  acl aclitem[];
  r record;
begin
  select p.proacl into acl from pg_proc p where p.oid = 'public.akcja_km_okna_zywe(uuid, date, date, uuid[])'::regprocedure;
  -- acl puste = uprawnienia domyślne, nowa funkcja ma wtedy takie same. Wpis bez nazwy roli (grantee 0) to domyślne prawo wywołania dla wszystkich:
  -- gdy dotychczasowa funkcja go nie miała, nowa też go traci; gdy miała, zostaje jak było. Niczego ponad stan sprzed migracji ta pętla nie nadaje.
  if acl is not null then
    if not exists (select 1 from aclexplode(acl) x where x.grantee = 0 and x.privilege_type = 'EXECUTE') then
      revoke all on function public.akcja_km_okna(uuid, date, date, uuid[]) from public;
    end if;
    for r in select x.grantee from aclexplode(acl) x where x.privilege_type = 'EXECUTE' and x.grantee <> 0 loop
      execute format('grant execute on function public.akcja_km_okna(uuid, date, date, uuid[]) to %I', (select rolname from pg_roles where oid = r.grantee));
    end loop;
  end if;
end $s93$;

create function public.akcje_przed_usunieciem_konta(p_athlete_id uuid)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $f$
declare
  a record;
begin
  if p_athlete_id is null then
    return;
  end if;
  for a in select x.id from public.akcje x where x.wystartowala_at is not null and not x.testowa loop
    insert into public.akcja_km_po_usunieciu (akcja_id, dzien, km)
    select a.id, q.d, q.km
      from (select dni.d, public.akcja_km_okna_zywe(a.id, dni.d, dni.d, array[p_athlete_id]) as km
              from (select distinct (l.logged_at at time zone 'Europe/Warsaw')::date as d
                      from public.training_logs l where l.athlete_id = p_athlete_id and l.distance_km > 0) dni) q
     where q.km > 0
    on conflict (akcja_id, dzien) do update set km = public.akcja_km_po_usunieciu.km + excluded.km;
  end loop;
  delete from public.akcja_bieg_maile where konto_id = p_athlete_id;
  delete from public.akcja_bieg_zgody where konto_id = p_athlete_id;
  update public.akcja_bieg_uczestnicy
     set imie = case when rodzaj = 'dziecko' then 'Dziecko' else 'Uczestnik' end,
         zgoda_imie = false, zgoda_email = false, ranking_zgoda_at = null
   where konto_id = p_athlete_id;
end;
$f$;
comment on function public.akcje_przed_usunieciem_konta(uuid) is 'Privacy Shield (20261293): woła ją tylko delete_my_account przed skasowaniem treningów. Zapisuje kilometry akcji i zdejmuje imiona z zapisów na bieg.';
revoke all on function public.akcje_przed_usunieciem_konta(uuid) from public, anon, authenticated;

do $s93$
declare
  def text;
  ile integer;
  kotwica text := 'DELETE FROM public.training_logs       WHERE athlete_id = v_athlete_id;';
  linia text := E'PERFORM public.akcje_przed_usunieciem_konta(v_athlete_id);\n  ';
begin
  select replace(pg_get_functiondef(p.oid), E'\r\n', E'\n') into def from pg_proc p where p.oid = to_regprocedure('public.delete_my_account()');
  if position('akcje_przed_usunieciem_konta' in def) > 0 then
    raise exception '20261293: delete_my_account już woła akcje_przed_usunieciem_konta; nic nie zapisane';
  end if;
  ile := (length(def) - length(replace(def, kotwica, ''))) / length(kotwica);
  if ile is distinct from 1 then
    raise exception '20261293: delete_my_account ma inną treść niż znana (kotwica training_logs % razy); nic nie zapisane', ile;
  end if;
  execute replace(def, kotwica, linia || kotwica);
end $s93$;

do $s93$
declare
  src text;
begin
  select p.prosrc into src from pg_proc p where p.oid = 'public.delete_my_account()'::regprocedure;
  if position('PERFORM public.akcje_przed_usunieciem_konta(v_athlete_id);' in src) = 0
     or position('PERFORM public.akcje_przed_usunieciem_konta(v_athlete_id);' in src) > position('DELETE FROM public.training_logs ' in src) then
    raise exception '20261293: wywołanie nie stoi w delete_my_account przed kasowaniem treningów; nic nie zapisane';
  end if;
  if (select not p.prosecdef or p.proconfig is distinct from array['search_path=pg_catalog, public'] from pg_proc p where p.oid = 'public.delete_my_account()'::regprocedure) then
    raise exception '20261293: delete_my_account bez security definer albo z innym search_path; nic nie zapisane';
  end if;
  if has_function_privilege('anon', 'public.akcje_przed_usunieciem_konta(uuid)', 'execute') or has_function_privilege('authenticated', 'public.akcje_przed_usunieciem_konta(uuid)', 'execute')
     or has_table_privilege('anon', 'public.akcja_km_po_usunieciu', 'select') or has_table_privilege('authenticated', 'public.akcja_km_po_usunieciu', 'select')
     or has_any_column_privilege('authenticated', 'public.akcja_km_po_usunieciu', 'insert') then
    raise exception '20261293: tabela albo funkcja pomocnicza dostępna z przeglądarki; nic nie zapisane';
  end if;
  -- te same uprawnienia co dotychczasowa: porównanie zbiorów (rola, prawo), bo kolejność wpisów w acl bywa inna
  if (select array_agg(x.grantee::text || ':' || x.privilege_type order by x.grantee::text, x.privilege_type) from pg_proc p, aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) x
       where p.oid = 'public.akcja_km_okna(uuid, date, date, uuid[])'::regprocedure)
     is distinct from (select array_agg(x.grantee::text || ':' || x.privilege_type order by x.grantee::text, x.privilege_type) from pg_proc p, aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) x
       where p.oid = 'public.akcja_km_okna_zywe(uuid, date, date, uuid[])'::regprocedure) then
    raise exception '20261293: nowa akcja_km_okna ma inne uprawnienia niż dotychczasowa; nic nie zapisane';
  end if;
end $s93$;

commit;

select 'ZASTOSOWANO 20261293: kilometry usuwanych kont zostają w sumie akcji, zapis na bieg traci imię przy usunięciu konta' as wynik;
