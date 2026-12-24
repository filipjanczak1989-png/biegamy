-- 20261294_retencja_kontrolowana.sql (blizna 655, Privacy Shield II): terminy przechowywania jako dane w bazie, z podglądem i wyłącznikiem.
-- PO CO: kilka dzienników nie ma żadnego terminu usunięcia (raport Privacy Shield, R1). Zamiast wpisywać terminy w kod, baza dostaje listę:
--   tabela, kolumna czasu, liczba dni, włączone. NIC SIĘ NIE KASUJE, dopóki ktoś świadomie nie włączy wiersza. Sama migracja niczego nie usuwa
--   i nie zakłada żadnego harmonogramu.
-- CO DODAJE:
--   1) retencja_terminy: jeden wiersz na tabelę. Opcjonalny filtr „kolumna = wartość” (np. tylko wiersze o danym stanie). `wlaczone` domyślnie false.
--      Zapis blokuje wyzwalacz, gdy tabeli, kolumny czasu (date albo timestamp) lub kolumny filtra nie ma w schemacie public, więc literówka nie przejdzie.
--   2) retencja_podglad(): dla każdego wiersza liczba wierszy starszych niż termin i najstarsza chwila. Same liczby, bez treści. Działa też dla wyłączonych.
--   3) retencja_sprzataj(): kasuje wiersze starsze niż termin TYLKO w tabelach z wlaczone = true, zapisuje kiedy i ile. Zwraca liczbę usuniętych.
--   4) propozycje terminów (wszystkie wyłączone) dla tabel, które istnieją i mają podaną kolumnę czasu; reszta jest pomijana z komunikatem.
-- KTO MOŻE: tylko rola serwera i właściciel. Przeglądarka nie widzi tabeli i nie woła funkcji.
-- CZEGO NIE ROBI: nie kasuje plików ze Storage (np. skanów z ankiet): tabele, których wiersze wskazują pliki, nie stoją na liście propozycji.
-- WŁĄCZENIE (osobna decyzja Dyrektora na każdy wiersz, po przejrzeniu retencja_podglad):
--   update public.retencja_terminy set wlaczone = true where tabela = '<tabela>';
--   harmonogram raz na dobę: select cron.schedule('retencja-doba', '11 3 * * *', $$select public.retencja_sprzataj()$$);
-- Test bez produkcji: node --test tests/blizna-655-retencja.test.js.
-- Ręcznie (tylko po zgodzie Dyrektora na produkcję): supabase db query --linked --workdir ~/.cache/sb-audit -f "<ścieżka bezwzględna>/supabase/migrations/20261294_retencja_kontrolowana.sql"
-- Wycofanie: 20261294_WYCOFANIE_retencja_kontrolowana.sql.
begin;
set local lock_timeout = '5s';

create table if not exists public.retencja_terminy (
  tabela text primary key check (tabela ~ '^[a-z_][a-z0-9_]{0,62}$'),
  kolumna_czasu text not null check (kolumna_czasu ~ '^[a-z_][a-z0-9_]{0,62}$'),
  dni integer not null check (dni between 1 and 3650),
  filtr_kolumna text check (filtr_kolumna is null or filtr_kolumna ~ '^[a-z_][a-z0-9_]{0,62}$'),
  filtr_wartosc text check (filtr_wartosc is null or char_length(filtr_wartosc) between 1 and 60),
  wlaczone boolean not null default false,
  opis text not null check (char_length(opis) between 5 and 200),
  ostatnio_at timestamptz,
  ostatnio_usunieto integer,
  constraint retencja_filtr_w_parze check ((filtr_kolumna is null) = (filtr_wartosc is null))
);
alter table public.retencja_terminy enable row level security;
revoke all on table public.retencja_terminy from public, anon, authenticated;

create or replace function public.retencja_terminy_sprawdz()
returns trigger
language plpgsql
set search_path = ''
as $f$
begin
  if not exists (select 1 from information_schema.columns c where c.table_schema = 'public' and c.table_name = new.tabela and c.column_name = new.kolumna_czasu
                   and c.data_type in ('date', 'timestamp with time zone', 'timestamp without time zone')) then
    raise exception 'retencja: w public.% nie ma kolumny czasu % (date albo timestamp)', new.tabela, new.kolumna_czasu;
  end if;
  if new.filtr_kolumna is not null and not exists (select 1 from information_schema.columns c
       where c.table_schema = 'public' and c.table_name = new.tabela and c.column_name = new.filtr_kolumna and c.data_type in ('text', 'character varying')) then
    raise exception 'retencja: w public.% nie ma tekstowej kolumny filtra %', new.tabela, new.filtr_kolumna;
  end if;
  if new.tabela in ('retencja_terminy', 'zgody', 'athletes', 'training_logs', 'account_deletions_audit') then
    raise exception 'retencja: tabela % nie podlega automatycznemu kasowaniu', new.tabela;
  end if;
  return new;
end;
$f$;
drop trigger if exists retencja_terminy_sprawdz on public.retencja_terminy;
create trigger retencja_terminy_sprawdz before insert or update on public.retencja_terminy
  for each row execute function public.retencja_terminy_sprawdz();

create or replace function public.retencja__warunek(r public.retencja_terminy)
returns text
language sql
stable
set search_path = ''
as $f$
  select format('%I < (now() - make_interval(days => %s))', r.kolumna_czasu, r.dni)
      || case when r.filtr_kolumna is null then '' else format(' and %I = %L', r.filtr_kolumna, r.filtr_wartosc) end;
$f$;

create or replace function public.retencja_podglad()
returns table (tabela text, dni integer, wlaczone boolean, do_usuniecia bigint, najstarszy timestamptz, ostatnio_at timestamptz, ostatnio_usunieto integer)
language plpgsql
security definer
set search_path = ''
as $f$
declare
  r public.retencja_terminy;
begin
  for r in select * from public.retencja_terminy t order by t.tabela loop
    tabela := r.tabela; dni := r.dni; wlaczone := r.wlaczone; ostatnio_at := r.ostatnio_at; ostatnio_usunieto := r.ostatnio_usunieto;
    execute format('select count(*), min(%I)::timestamptz from public.%I where %s', r.kolumna_czasu, r.tabela, public.retencja__warunek(r)) into do_usuniecia, najstarszy;
    return next;
  end loop;
end;
$f$;

create or replace function public.retencja_sprzataj()
returns integer
language plpgsql
security definer
set search_path = ''
as $f$
declare
  r public.retencja_terminy;
  n integer;
  razem integer := 0;
begin
  for r in select * from public.retencja_terminy t where t.wlaczone order by t.tabela loop
    execute format('delete from public.%I where %s', r.tabela, public.retencja__warunek(r));
    get diagnostics n = row_count;
    update public.retencja_terminy t set ostatnio_at = now(), ostatnio_usunieto = n where t.tabela = r.tabela;
    razem := razem + n;
  end loop;
  return razem;
end;
$f$;

revoke all on function public.retencja_terminy_sprawdz(), public.retencja__warunek(public.retencja_terminy), public.retencja_podglad(), public.retencja_sprzataj() from public, anon, authenticated;
grant execute on function public.retencja_podglad(), public.retencja_sprzataj() to service_role;

-- propozycje, wszystkie wyłączone; brak tabeli albo kolumny = pominięcie z komunikatem (terminy do decyzji: docs/prywatnosc/do-konsultacji-prawnej-2026-12-24.md, część 6)
do $s94$
declare
  p record;
  pominiete text := '';
begin
  for p in select * from (values
      ('ai_usage_log', 'created_at', 90, 'dziennik użycia AI: rozliczenie kosztów i nadużyć'),
      ('client_errors', 'created_at', 90, 'dziennik błędów aplikacji: diagnostyka'),
      ('security_events', 'created_at', 365, 'zdarzenia bezpieczeństwa: ślad nadużyć'),
      ('notifications', 'created_at', 90, 'powiadomienia w aplikacji'),
      ('daily_briefs', 'generated_at', 30, 'brief dnia trenera: dokument roboczy'),
      ('ai_alerts', 'created_at', 365, 'alerty AI dla trenera'),
      ('wpisy_zdjecia_log', 'kiedy', 90, 'dziennik sprawdzania zdjęć we wpisach'),
      ('czeslaw_zgloszenia', 'utworzono', 180, 'zgłoszenia testera o złej odpowiedzi Czesława'),
      ('generator_proby', 'created_at', 180, 'próby generatora planów')
    ) as v(tabela, kolumna, dni, opis) loop
    begin
      insert into public.retencja_terminy (tabela, kolumna_czasu, dni, opis) values (p.tabela, p.kolumna, p.dni, p.opis) on conflict (tabela) do nothing;
    exception when raise_exception then
      pominiete := pominiete || ' ' || p.tabela;
    end;
  end loop;
  perform set_config('bm.retencja_pominiete', btrim(pominiete), false);
end $s94$;

do $s94$
begin
  if has_table_privilege('anon', 'public.retencja_terminy', 'select') or has_table_privilege('authenticated', 'public.retencja_terminy', 'select')
     or has_function_privilege('anon', 'public.retencja_sprzataj()', 'execute') or has_function_privilege('authenticated', 'public.retencja_sprzataj()', 'execute')
     or has_function_privilege('authenticated', 'public.retencja_podglad()', 'execute') then
    raise exception '20261294: retencja dostępna z przeglądarki; nic nie zapisane';
  end if;
  if exists (select 1 from public.retencja_terminy where wlaczone) then
    raise exception '20261294: po migracji żaden termin nie może być włączony; nic nie zapisane';
  end if;
end $s94$;

commit;

select 'ZASTOSOWANO 20261294: retencja gotowa, wszystkie terminy WYŁĄCZONE. Wierszy: ' || (select count(*) from public.retencja_terminy)
       || '; pominięte (brak tabeli albo kolumny czasu): ' || coalesce(nullif(current_setting('bm.retencja_pominiete', true), ''), 'żadna') as wynik;
