-- 20261250_wpisy_dane_i_bezpieczenstwo.sql — paczka C1 „Wpisy”: dane i bezpieczeństwo (sama baza; bez frontu, bez RPC tablicy: to C2).
--
-- 1. Indeks training_logs (athlete_id, logged_at desc): dotychczasowy indeks po athlete_id jest częściowy (tylko treningi z zewnętrznym źródłem), więc nie obsługuje
--    treningów ręcznych i z OCR.
-- 2. wpisy_uprawnienia(): dla zalogowanego konta zwraca jsonb {dni_treningowe, wiek_konta_dni, moze_tekst, moze_zdjecie}. Dzień treningowy = inny dzień kalendarzowy
--    w Europe/Warsaw z treningiem o dystansie co najmniej 1 km, który nie jest odpoczynkiem ani odznaką (training_type 'odpoczynek', '__badge__…'); liczą się wszystkie
--    źródła (intervals, manual, ocr, circuit), dwa treningi tego samego dnia to jeden dzień. Tekst: co najmniej 1 dzień. Zdjęcie: co najmniej 3 dni i konto po
--    upływie 3 pełnych dób.
-- 3. Tabela wpisy: tresc 1–280 znaków po przycięciu, zdjecie_sciezka (<uuid konta>/<uuid pliku>.jpg), ukryty_at. RLS włączone, ZERO uprawnień i ZERO polityk dla
--    przeglądarki: czytanie przez RPC w C2, pisanie tylko przez wpis_dodaj().
-- 4. wpis_dodaj(tresc, zdjecie_sciezka): sprawdza uprawnienia, limit 10 wpisów na dobę (czas Europe/Warsaw), przycięcie, ścieżkę zdjęcia (musi zaczynać się od
--    identyfikatora konta wołającego). Błędy mają kod na początku komunikatu (WPIS_…).
-- 5. Tabele blokady i zgloszenia też bez uprawnień i bez polityk; dostęp tylko przez uzytkownik_zablokuj / uzytkownik_odblokuj / wpis_zglos. Wpis zgłoszony przez 3 różne
--    konta dostaje ukryty_at = now() (do ręcznej weryfikacji). Własne wiersze zwróci RPC listy w C2.
-- 6. Storage: kubełek profile-posts dostaje limit 1 MB i typ image/jpeg, a polityka zapisu „profile-posts owner upload” znika: przeglądarka nie zapisuje tam wcale
--    (pliki po moderacji zapisze funkcja serwerowa kluczem serwisowym). Publiczny odczyt i istniejące obiekty bez zmian.
-- Test po skutku (wycofana transakcja): tools/wpisy-c1-test.sh (przed wdrożeniem z WC_Z_MIGRACJA=1).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-wpisy-c1/supabase/migrations/20261250_wpisy_dane_i_bezpieczenstwo.sql" ; echo "kod: $?"
-- Wycofanie: 20261250_WYCOFANIE_wpisy_dane_i_bezpieczenstwo.sql.

begin;

do $$
begin
  if to_regclass('public.athletes') is null or to_regclass('public.training_logs') is null or to_regclass('storage.buckets') is null then
    raise exception '20261250: brak athletes, training_logs albo storage.buckets; nic nie zmienione';
  end if;
  if to_regclass('public.wpisy') is not null and not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'wpisy' and column_name = 'tresc') then
    raise exception '20261250: tabela wpisy istnieje w innym kształcie; nic nie zmienione';
  end if;
  if not exists (select 1 from storage.buckets where id = 'profile-posts') then
    raise exception '20261250: brak kubełka profile-posts; nic nie zmienione';
  end if;
end $$;

create temp table if not exists _wpisy_c1_komunikat (komunikat text) on commit drop;
truncate _wpisy_c1_komunikat;
insert into _wpisy_c1_komunikat
select 'wpisy C1: kubełek profile-posts przed: limit ' || coalesce(b.file_size_limit::text, 'brak') || ', typy ' || coalesce(b.allowed_mime_types::text, 'dowolne')
       || '; polityk zapisu na storage.objects dla profile-posts: ' || (select count(*) from pg_policies where schemaname = 'storage' and tablename = 'objects' and cmd in ('INSERT', 'UPDATE', 'DELETE', 'ALL') and (coalesce(qual, '') || coalesce(with_check, '')) like '%profile-posts%')
  from storage.buckets b where b.id = 'profile-posts';

-- 1. indeks
create index if not exists training_logs_athlete_logged_at_idx on public.training_logs (athlete_id, logged_at desc);

-- 3. tabele
create table if not exists public.wpisy (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.athletes (id) on delete cascade,
  tresc text not null check (char_length(btrim(tresc, E' \t\r\n')) between 1 and 280 and tresc = btrim(tresc, E' \t\r\n')),
  zdjecie_sciezka text check (zdjecie_sciezka is null or (zdjecie_sciezka ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$' and zdjecie_sciezka !~ '\.\.')),
  created_at timestamptz not null default now(),
  ukryty_at timestamptz
);
create index if not exists wpisy_athlete_created_idx on public.wpisy (athlete_id, created_at desc);

create table if not exists public.blokady (
  blokujacy_id uuid not null references public.athletes (id) on delete cascade,
  zablokowany_id uuid not null references public.athletes (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blokujacy_id, zablokowany_id),
  check (blokujacy_id <> zablokowany_id)
);

create table if not exists public.zgloszenia (
  id uuid primary key default gen_random_uuid(),
  zglaszajacy_id uuid not null references public.athletes (id) on delete cascade,
  wpis_id uuid not null references public.wpisy (id) on delete cascade,
  powod text not null check (powod in ('spam', 'obraza', 'nieodpowiednie', 'prywatnosc', 'inne')),
  created_at timestamptz not null default now(),
  unique (zglaszajacy_id, wpis_id)
);

alter table public.wpisy enable row level security;
alter table public.blokady enable row level security;
alter table public.zgloszenia enable row level security;
revoke all on table public.wpisy, public.blokady, public.zgloszenia from public, anon, authenticated;

comment on table public.wpisy is 'Wpisy użytkowników (C1, 20261250). Bez uprawnień i polityk dla przeglądarki: zapis wpis_dodaj(), odczyt RPC z C2.';
comment on table public.blokady is 'Blokady użytkowników (C1, 20261250). Tylko przez uzytkownik_zablokuj / uzytkownik_odblokuj.';
comment on table public.zgloszenia is 'Zgłoszenia wpisów (C1, 20261250). Tylko przez wpis_zglos; trzy różne konta ukrywają wpis do ręcznej weryfikacji.';

-- 2. uprawnienia do pisania
create or replace function public.wpisy_uprawnienia()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_ath uuid; v_utw timestamptz; v_dni integer := 0; v_wiek integer := 0;
begin
  if v_uid is null then
    raise exception 'WPIS_NIEZALOGOWANY: brak zalogowanego konta';
  end if;
  select a.id, a.created_at into v_ath, v_utw from public.athletes a where a.user_id = v_uid limit 1;
  if v_ath is not null then
    select count(distinct (t.logged_at at time zone 'Europe/Warsaw')::date) into v_dni
      from public.training_logs t
     where t.athlete_id = v_ath
       and t.logged_at is not null
       and t.distance_km >= 1
       and coalesce(btrim(t.training_type), '') <> 'odpoczynek'
       and coalesce(t.training_type, '') not like '\_\_badge\_\_%';
    v_wiek := greatest(0, floor(extract(epoch from (now() - v_utw)) / 86400))::integer;
  end if;
  return jsonb_build_object('dni_treningowe', v_dni, 'wiek_konta_dni', v_wiek, 'moze_tekst', v_dni >= 1, 'moze_zdjecie', v_dni >= 3 and v_wiek >= 3);
end $$;

-- 4. dodawanie wpisu
create or replace function public.wpis_dodaj(p_tresc text, p_zdjecie_sciezka text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_ath uuid; v_tresc text; v_up jsonb; v_dzis integer; v_id uuid;
  v_zdj text := nullif(btrim(p_zdjecie_sciezka), '');
begin
  if v_uid is null then
    raise exception 'WPIS_NIEZALOGOWANY: brak zalogowanego konta';
  end if;
  select a.id into v_ath from public.athletes a where a.user_id = v_uid limit 1;
  if v_ath is null then
    raise exception 'WPIS_BRAK_KONTA: konto nie ma profilu zawodnika';
  end if;
  v_tresc := btrim(coalesce(p_tresc, ''), E' \t\r\n');
  if v_tresc = '' then
    raise exception 'WPIS_TRESC_PUSTA: wpis nie może być pusty';
  end if;
  if char_length(v_tresc) > 280 then
    raise exception 'WPIS_TRESC_ZA_DLUGA: wpis ma najwyżej 280 znaków (jest %)', char_length(v_tresc);
  end if;
  perform pg_advisory_xact_lock(hashtextextended(v_ath::text, 0));
  v_up := public.wpisy_uprawnienia();
  if not (v_up ->> 'moze_tekst')::boolean then
    raise exception 'WPIS_ZA_MALO_TRENINGOW: wpisy odblokuje pierwszy trening od 1 km';
  end if;
  if v_zdj is not null then
    if not (v_up ->> 'moze_zdjecie')::boolean then
      raise exception 'WPIS_ZDJECIE_NIEDOSTEPNE: zdjęcia wymagają 3 dni treningowych i konta starszego niż 3 dni';
    end if;
    if left(v_zdj, char_length(v_uid::text) + 1) is distinct from (v_uid::text || '/')
       or v_zdj !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$' then
      raise exception 'WPIS_ZDJECIE_SCIEZKA: ścieżka zdjęcia nie należy do tego konta albo ma zły format';
    end if;
  end if;
  select count(*) into v_dzis from public.wpisy w
   where w.athlete_id = v_ath and (w.created_at at time zone 'Europe/Warsaw')::date = (now() at time zone 'Europe/Warsaw')::date;
  if v_dzis >= 10 then
    raise exception 'WPIS_LIMIT_DOBOWY: najwyżej 10 wpisów na dobę';
  end if;
  insert into public.wpisy (athlete_id, tresc, zdjecie_sciezka) values (v_ath, v_tresc, v_zdj) returning id into v_id;
  return v_id;
end $$;

-- 5. blokady i zgłoszenia
create or replace function public.uzytkownik_zablokuj(p_athlete_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare v_ath uuid; n integer;
begin
  select a.id into v_ath from public.athletes a where a.user_id = auth.uid() limit 1;
  if v_ath is null then
    raise exception 'BLOKADA_BRAK_KONTA: konto nie ma profilu zawodnika';
  end if;
  if p_athlete_id is null or p_athlete_id = v_ath then
    raise exception 'BLOKADA_SAMEGO_SIEBIE: nie można zablokować siebie';
  end if;
  if not exists (select 1 from public.athletes a where a.id = p_athlete_id) then
    raise exception 'BLOKADA_NIE_ISTNIEJE: nie ma takiego konta';
  end if;
  insert into public.blokady (blokujacy_id, zablokowany_id) values (v_ath, p_athlete_id) on conflict do nothing;
  get diagnostics n = row_count;
  return n > 0;
end $$;

create or replace function public.uzytkownik_odblokuj(p_athlete_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare v_ath uuid; n integer;
begin
  select a.id into v_ath from public.athletes a where a.user_id = auth.uid() limit 1;
  if v_ath is null then
    raise exception 'BLOKADA_BRAK_KONTA: konto nie ma profilu zawodnika';
  end if;
  delete from public.blokady where blokujacy_id = v_ath and zablokowany_id = p_athlete_id;
  get diagnostics n = row_count;
  return n > 0;
end $$;

create or replace function public.wpis_zglos(p_wpis_id uuid, p_powod text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare v_ath uuid; v_autor uuid; n integer; v_ukryty timestamptz;
begin
  select a.id into v_ath from public.athletes a where a.user_id = auth.uid() limit 1;
  if v_ath is null then
    raise exception 'ZGLOSZENIE_BRAK_KONTA: konto nie ma profilu zawodnika';
  end if;
  if p_powod is null or p_powod not in ('spam', 'obraza', 'nieodpowiednie', 'prywatnosc', 'inne') then
    raise exception 'ZGLOSZENIE_POWOD: powód spoza listy (spam, obraza, nieodpowiednie, prywatnosc, inne)';
  end if;
  select w.athlete_id into v_autor from public.wpisy w where w.id = p_wpis_id;
  if v_autor is null then
    raise exception 'ZGLOSZENIE_NIE_ISTNIEJE: nie ma takiego wpisu';
  end if;
  if v_autor = v_ath then
    raise exception 'ZGLOSZENIE_WLASNY_WPIS: nie można zgłosić własnego wpisu';
  end if;
  begin
    insert into public.zgloszenia (zglaszajacy_id, wpis_id, powod) values (v_ath, p_wpis_id, p_powod);
  exception when unique_violation then
    raise exception 'ZGLOSZENIE_JUZ_ISTNIEJE: ten wpis jest już przez Ciebie zgłoszony';
  end;
  select count(*) into n from public.zgloszenia z where z.wpis_id = p_wpis_id;
  if n >= 3 then
    update public.wpisy set ukryty_at = now() where id = p_wpis_id and ukryty_at is null;
  end if;
  select w.ukryty_at into v_ukryty from public.wpisy w where w.id = p_wpis_id;
  return jsonb_build_object('ok', true, 'ukryty', v_ukryty is not null);
end $$;

revoke all on function public.wpisy_uprawnienia() from public, anon, authenticated;
revoke all on function public.wpis_dodaj(text, text) from public, anon, authenticated;
revoke all on function public.uzytkownik_zablokuj(uuid) from public, anon, authenticated;
revoke all on function public.uzytkownik_odblokuj(uuid) from public, anon, authenticated;
revoke all on function public.wpis_zglos(uuid, text) from public, anon, authenticated;
grant execute on function public.wpisy_uprawnienia() to authenticated;
grant execute on function public.wpis_dodaj(text, text) to authenticated;
grant execute on function public.uzytkownik_zablokuj(uuid) to authenticated;
grant execute on function public.uzytkownik_odblokuj(uuid) to authenticated;
grant execute on function public.wpis_zglos(uuid, text) to authenticated;

-- 6. storage: profile-posts bez zapisu z przeglądarki
update storage.buckets set file_size_limit = 1048576, allowed_mime_types = array['image/jpeg'] where id = 'profile-posts';
drop policy if exists "profile-posts owner upload" on storage.objects;

-- asercje
do $$
declare f text;
begin
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'profile-posts public read' and cmd = 'SELECT') then
    raise exception 'wpisy C1: zniknął publiczny odczyt profile-posts';
  end if;
  if exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and cmd in ('INSERT', 'UPDATE', 'DELETE', 'ALL') and (coalesce(qual, '') || coalesce(with_check, '')) like '%profile-posts%') then
    raise exception 'wpisy C1: została polityka zapisu storage.objects dla profile-posts';
  end if;
  if (select file_size_limit from storage.buckets where id = 'profile-posts') is distinct from 1048576 or (select allowed_mime_types from storage.buckets where id = 'profile-posts') is distinct from array['image/jpeg'] then
    raise exception 'wpisy C1: kubełek profile-posts bez limitu albo typu';
  end if;
  if has_table_privilege('anon', 'public.wpisy', 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER') or has_table_privilege('authenticated', 'public.wpisy', 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER')
     or has_table_privilege('anon', 'public.blokady', 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER') or has_table_privilege('authenticated', 'public.blokady', 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER')
     or has_table_privilege('anon', 'public.zgloszenia', 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER') or has_table_privilege('authenticated', 'public.zgloszenia', 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER') then
    raise exception 'wpisy C1: przeglądarka ma uprawnienia do tabel';
  end if;
  if exists (select 1 from information_schema.column_privileges where table_schema = 'public' and table_name in ('wpisy', 'blokady', 'zgloszenia') and grantee in ('anon', 'authenticated', 'PUBLIC')) then
    raise exception 'wpisy C1: przeglądarka ma uprawnienia kolumnowe';
  end if;
  if exists (select 1 from pg_class c where c.oid in ('public.wpisy'::regclass, 'public.blokady'::regclass, 'public.zgloszenia'::regclass) and not c.relrowsecurity) then
    raise exception 'wpisy C1: RLS wyłączone';
  end if;
  foreach f in array array['public.wpisy_uprawnienia()', 'public.wpis_dodaj(text,text)', 'public.uzytkownik_zablokuj(uuid)', 'public.uzytkownik_odblokuj(uuid)', 'public.wpis_zglos(uuid,text)'] loop
    if has_function_privilege('anon', f, 'EXECUTE') then
      raise exception 'wpisy C1: anon wykonuje %', f;
    end if;
    if not has_function_privilege('authenticated', f, 'EXECUTE') then
      raise exception 'wpisy C1: zalogowany nie wykonuje %', f;
    end if;
    if not (select p.prosecdef and 'search_path=""' = any (coalesce(p.proconfig, array[]::text[])) from pg_proc p where p.oid = f::regprocedure) then
      raise exception 'wpisy C1: % bez security definer albo search_path', f;
    end if;
  end loop;
end $$;

notify pgrst, 'reload schema';

select komunikat from _wpisy_c1_komunikat;
commit;
