-- 20261284_intervals_klucze_api_kasacja.sql (blizna 627b, paczka 627b): 31.12.2026 kasujemy zapisane klucze API intervals.icu (decyzja Filipa 17.12, pkt 5).
-- PO CO: warunki API intervals.icu od 31.12.2026 (pkt 3.1): aplikacja łączy się wyłącznie przez OAuth. Od 627a nie przyjmujemy nowych kluczy, a konta
--   ze starym kluczem dostały jedno powiadomienie z prośbą o ponowne połączenie („przestanie działać 31.12.2026”). Od 31.12.2026 00:00 czasu
--   warszawskiego funkcje nie składają już nagłówka z kluczem (KONIEC_KLUCZY_API w supabase/functions/_shared/intervals-zapytanie.mjs).
--   Ta migracja usuwa same klucze z bazy.
-- CO:
--   1) konto tylko z kluczem (bez tokena OAuth): rozłączenie jak rozlacz() w intervals-zapytanie.mjs, bez odwołania (klucza nie da się odwołać z naszej
--      strony; osoba może go usunąć w ustawieniach intervals.icu): poświadczenia usunięte, pięć pól intervals_* w stanie „niepołączony”, wiersz
--      intervals_status usunięty. Zaimportowane treningi, wellness i kopia szczegółów zostają (nikt nie wybrał ich usunięcia; przy odłączeniu
--      z profilu decyduje osoba, decyzja 4).
--   2) konto z tokenem OAuth i starym kluczem: klucz wyzerowany, połączenie zostaje.
--   3) intervals_connections (dawna tabela, bez kodu w funkcjach i na stronach): kolumna api_key, jeśli jest, wyzerowana; gdy nie przyjmuje NULL,
--      wiersze z kluczem usunięte (nic ich nie czyta).
-- STRAŻNIK DATY: przed 31.12.2026 00:00 czasu warszawskiego migracja odmawia. Test podaje chwilę przez ustawienie biegamy.teraz_627b, tylko
--   w swojej wycofanej transakcji. Ponowne uruchomienie nic nie zmienia.
-- Test po skutku (w transakcji, zawsze wycofanej): tools/klucze-api-test.sh (tryb pelny).
-- Ręcznie, 31.12.2026 albo później: supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-627b/supabase/migrations/20261284_intervals_klucze_api_kasacja.sql"
-- Wycofanie: 20261284_WYCOFANIE_intervals_klucze_api_kasacja.sql (nic nie przywraca: kluczy nie ma z czego odtworzyć i nie wolno ich już używać).
begin;
set local lock_timeout = '5s';

do $u84$
declare
  teraz timestamptz := coalesce(nullif(current_setting('biegamy.teraz_627b', true), '')::timestamptz, now());
  tylko uuid[];
  nullable text;
begin
  if teraz < timestamptz '2026-12-31 00:00:00+01' then
    raise exception '20261284: klucze API działają do końca 30.12.2026; migracja od 31.12.2026 00:00 czasu warszawskiego; nic nie zapisane';
  end if;
  if (select count(*) from information_schema.columns c where c.table_schema = 'public' and c.table_name = 'intervals_credentials'
       and c.column_name in ('athlete_id', 'api_key', 'access_token')) is distinct from 3 then
    raise exception '20261284: intervals_credentials bez kolumn athlete_id, api_key, access_token; nic nie zapisane';
  end if;
  select coalesce(array_agg(c.athlete_id), '{}'::uuid[]) into tylko from public.intervals_credentials c where c.api_key is not null and c.access_token is null;
  update public.athletes a set intervals_athlete_id = null, intervals_connected_at = null, intervals_can_write = false, intervals_can_wellness = false, intervals_token_dead_at = null
   where a.id = any (tylko);
  delete from public.intervals_status s where s.athlete_id = any (tylko);
  delete from public.intervals_credentials c where c.athlete_id = any (tylko);
  update public.intervals_credentials c set api_key = null where c.api_key is not null;
  select c.is_nullable into nullable from information_schema.columns c where c.table_schema = 'public' and c.table_name = 'intervals_connections' and c.column_name = 'api_key';
  if nullable = 'YES' then
    execute 'update public.intervals_connections set api_key = null where api_key is not null';
  elsif nullable = 'NO' then
    execute 'delete from public.intervals_connections where api_key is not null';
  end if;
  if exists (select 1 from public.intervals_credentials c where c.api_key is not null) then
    raise exception '20261284: po kasacji zostały klucze API; nic nie zapisane';
  end if;
  if nullable is not null then
    execute 'select exists (select 1 from public.intervals_connections where api_key is not null)' into nullable;
    if nullable = 'true' then raise exception '20261284: w intervals_connections zostały klucze API; nic nie zapisane'; end if;
  end if;
end $u84$;

commit;

select 'ZASTOSOWANO 20261284: klucze API w intervals_credentials ' || (select count(*) from public.intervals_credentials c where c.api_key is not null)
       || ', połączenia OAuth ' || (select count(*) from public.intervals_credentials c where c.access_token is not null)
       || ', wiersze intervals_connections ' || (select count(*) from public.intervals_connections) as wynik;
