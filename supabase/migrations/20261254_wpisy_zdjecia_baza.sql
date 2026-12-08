-- 20261254_wpisy_zdjecia_baza.sql — paczka E1 „Wpisy”: zdjęcia we wpisach, sama baza (bez Edge Function i bez frontu; to E2 i E3).
--
-- Zasada: zdjęcie trafia do wpisu WYŁĄCZNIE po moderacji. Przeglądarka nie zapisuje pliku (prywatny kubełek wpisy-zdjecia bez polityk zapisu) i nie podaje już ścieżki:
--   wpis_dodaj odrzuca niepustą ścieżkę (WPIS_ZDJECIE_TYLKO_Z_MODERACJA). Wpis ze zdjęciem tworzy wpis_dodaj_ze_zdjeciem, wykonywalna tylko przez service role
--   (Edge Function wpis-zdjecie po zatwierdzeniu i po wgraniu pliku); ustawia status „zatwierdzone”, kto ocenił (model:<id>) i kiedy.
-- Kolumny w wpisy: zdjecie_status (zatwierdzone | odrzucone), zdjecie_ocenil (model:<id> | admin), zdjecie_ocena_at; spójność CHECK-iem: ścieżka ⇔ zatwierdzone,
--   odrzucone tylko bez ścieżki (zdjęcie zdjęte ręcznie), brak zdjęcia = wszystkie puste. Jedna ścieżka = jeden wpis (indeks unikalny).
-- Kubełek wpisy-zdjecia: prywatny, 1 MB, tylko image/jpeg. Odczyt (i podpisywanie adresów przez Storage API) tylko dla zalogowanych i tylko pliku zatwierdzonego zdjęcia
--   wpisu, który pytający widzi (ta sama reguła co wpis: wpis_widoczny_autor — własny zawsze, cudzy gdy nie ukryty, profil publiczny i brak blokady w którąkolwiek stronę).
-- Kolejka pliki_do_usuniecia: wyzwalacz na wpisy wpisuje ścieżkę przy usunięciu wpisu (także kaskadą z konta) i przy zdjęciu/zmianie zdjęcia; pliki kasuje E2 przez Storage API
--   (SQL nie może kasować obiektów Storage: storage.protect_delete).
-- Log moderacji wpisy_zdjecia_log (bez obrazu i bez treści wpisu) i wpis_zdjecie_limity(uid) dla Edge Function: 3 zdjęcia i 5 prób na dobę (Europe/Warsaw), 3 odrzucenia z rzędu
--   wyłączają zdjęcia do końca doby. Tabele: RLS włączone, zero uprawnień i polityk dla przeglądarki.
-- wpisy_uprawnienia() liczy przez nową wewnętrzną wpisy_uprawnienia_dla(uid) (ta sama logika, wynik bez zmian), żeby funkcje service role znały uprawnienia konta bez tokenu.
-- Przed zmianą wpis_dodaj i wpisy_uprawnienia muszą mieć znaną treść (skrót md5 z bazy w chwili pisania) albo zawierać zmianę; inna treść = wyjątek i nic nie zmienione.
-- Test po skutku (wycofana transakcja): tools/wpisy-e1-test.sh (przed wdrożeniem z WE1_Z_MIGRACJA=1).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-wpisy-e1/supabase/migrations/20261254_wpisy_zdjecia_baza.sql" ; echo "kod: $?"
-- Wycofanie: 20261254_WYCOFANIE_wpisy_zdjecia_baza.sql (wymaga pustego kubełka; przywraca stare funkcje, kasuje nowe obiekty i kolumny).

begin;

do $$
declare r record; n bigint; b record;
begin
  if to_regclass('public.wpisy') is null or to_regclass('public.athletes') is null or to_regclass('storage.buckets') is null or to_regclass('storage.objects') is null
     or to_regprocedure('public.wpis_widoczny_autor(uuid,uuid)') is null or to_regprocedure('public.spolecznosc_zablokowani(uuid)') is null then
    raise exception '20261254: brak tabel albo funkcji z paczek C1–C4; nic nie zmienione';
  end if;
  for r in select * from (values
    ('public.wpis_dodaj(text,text)', '4fcf329bb88d3df19f95169489a281a4'),
    ('public.wpisy_uprawnienia()', '3e789c8899ea05b7914f7a88a8d3c2d8')
  ) as v(sygnatura, skrot)
  loop
    if to_regprocedure(r.sygnatura) is null then raise exception '20261254: brak funkcji %; nic nie zmienione', r.sygnatura; end if;
    if md5(pg_get_functiondef(r.sygnatura::regprocedure)) is distinct from r.skrot and pg_get_functiondef(r.sygnatura::regprocedure) not like '%20261254%' then
      raise exception '20261254: % w nieznanej wersji (md5 %): nic nie zmienione', r.sygnatura, md5(pg_get_functiondef(r.sygnatura::regprocedure));
    end if;
  end loop;
  if to_regclass('public.wpisy_zdjecia_log') is null then
    select count(*) into n from public.wpisy w where w.zdjecie_sciezka is not null;
    if n > 0 then raise exception '20261254: % wpisów ma ścieżkę zdjęcia sprzed moderacji; nic nie zmienione', n; end if;
  end if;
  select * into b from storage.buckets where id = 'wpisy-zdjecia';
  if found and (b.public is distinct from false or b.file_size_limit is distinct from 1048576 or b.allowed_mime_types is distinct from array['image/jpeg']) then
    raise exception '20261254: kubełek wpisy-zdjecia istnieje z innymi ustawieniami; nic nie zmienione';
  end if;
end $$;

create temp table if not exists _wpisy_e1_komunikat (komunikat text) on commit drop;
truncate _wpisy_e1_komunikat;
insert into _wpisy_e1_komunikat values ('wpisy E1: zdjęcia tylko po moderacji (wpis_dodaj_ze_zdjeciem dla service role), prywatny kubełek wpisy-zdjecia z odczytem jak wpis, kolejka pliki_do_usuniecia, log i limity moderacji');

-- kolumny moderacji
alter table public.wpisy add column if not exists zdjecie_status text;
alter table public.wpisy add column if not exists zdjecie_ocenil text;
alter table public.wpisy add column if not exists zdjecie_ocena_at timestamptz;
alter table public.wpisy drop constraint if exists wpisy_zdjecie_status_check;
alter table public.wpisy add constraint wpisy_zdjecie_status_check check (zdjecie_status is null or zdjecie_status in ('zatwierdzone', 'odrzucone'));
alter table public.wpisy drop constraint if exists wpisy_zdjecie_ocenil_check;
alter table public.wpisy add constraint wpisy_zdjecie_ocenil_check check (zdjecie_ocenil is null or zdjecie_ocenil = 'admin' or zdjecie_ocenil ~ '^model:[a-z0-9][a-z0-9.-]{0,63}$');
alter table public.wpisy drop constraint if exists wpisy_zdjecie_spojne;
alter table public.wpisy add constraint wpisy_zdjecie_spojne check (
  (zdjecie_sciezka is null and zdjecie_status is null and zdjecie_ocenil is null and zdjecie_ocena_at is null)
  or (zdjecie_status is not null and zdjecie_ocenil is not null and zdjecie_ocena_at is not null and (zdjecie_status = 'zatwierdzone') = (zdjecie_sciezka is not null)));
create unique index if not exists wpisy_zdjecie_sciezka_uq on public.wpisy (zdjecie_sciezka) where zdjecie_sciezka is not null;
comment on column public.wpisy.zdjecie_status is 'E1 (20261254): zatwierdzone (jest plik w wpisy-zdjecia) albo odrzucone (zdjęte ręcznie, ścieżka pusta); ustawia tylko service role.';

-- kubełek
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('wpisy-zdjecia', 'wpisy-zdjecia', false, 1048576, array['image/jpeg'])
on conflict (id) do nothing;

-- log moderacji i kolejka kasowania
create table if not exists public.wpisy_zdjecia_log (
  id bigint generated always as identity primary key,
  athlete_id uuid references public.athletes (id) on delete cascade,
  kiedy timestamptz not null default now(),
  wynik text not null,
  kategorie text[] not null default '{}',
  model text,
  tok_we integer,
  tok_wy integer,
  ms integer,
  powod text,
  constraint wpisy_zdjecia_log_wynik_check check (wynik in ('zatwierdzone', 'odrzucone', 'blad', 'limit', 'budzet', 'budzet80')),
  constraint wpisy_zdjecia_log_konto_check check (athlete_id is not null or wynik = 'budzet80'),
  constraint wpisy_zdjecia_log_powod_check check (powod is null or char_length(powod) <= 200),
  constraint wpisy_zdjecia_log_tokeny_check check (coalesce(tok_we, 0) >= 0 and coalesce(tok_wy, 0) >= 0 and coalesce(ms, 0) >= 0)
);
create index if not exists wpisy_zdjecia_log_konto_idx on public.wpisy_zdjecia_log (athlete_id, kiedy desc);
create index if not exists wpisy_zdjecia_log_kiedy_idx on public.wpisy_zdjecia_log (kiedy);
comment on table public.wpisy_zdjecia_log is 'E1 (20261254): próby moderacji zdjęć wpisów (bez obrazu i bez treści wpisu); limity doby i budżet miesiąca. Tylko service role.';

create table if not exists public.pliki_do_usuniecia (
  id bigint generated always as identity primary key,
  kubelek text not null,
  sciezka text not null,
  powod text not null,
  dodano timestamptz not null default now(),
  proby integer not null default 0,
  ostatni_blad text,
  constraint pliki_do_usuniecia_kubelek_check check (kubelek in ('wpisy-zdjecia')),
  constraint pliki_do_usuniecia_powod_check check (powod in ('wpis_usuniety', 'zdjecie_zdjete', 'osierocony')),
  constraint pliki_do_usuniecia_unikalne unique (kubelek, sciezka)
);
comment on table public.pliki_do_usuniecia is 'E1 (20261254): pliki Storage do skasowania przez Storage API (E2, service role). Wpisuje wyzwalacz na wpisy albo Edge Function (osierocony).';

alter table public.wpisy_zdjecia_log enable row level security;
alter table public.pliki_do_usuniecia enable row level security;
revoke all on table public.wpisy_zdjecia_log, public.pliki_do_usuniecia from public, anon, authenticated;

-- uprawnienia konta bez tokenu (ta sama logika co wpisy_uprawnienia sprzed E1)
create or replace function public.wpisy_uprawnienia_dla(p_uid uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_ath uuid; v_utw timestamptz; v_dni integer := 0; v_wiek integer := 0;
begin
  if p_uid is null then
    raise exception 'WPIS_NIEZALOGOWANY: brak zalogowanego konta';
  end if;
  select a.id, a.created_at into v_ath, v_utw from public.athletes a where a.user_id = p_uid limit 1;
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

CREATE OR REPLACE FUNCTION public.wpisy_uprawnienia()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  /* 20261254: logika w wpisy_uprawnienia_dla(uid), wynik bez zmian */
  if auth.uid() is null then
    raise exception 'WPIS_NIEZALOGOWANY: brak zalogowanego konta';
  end if;
  return public.wpisy_uprawnienia_dla(auth.uid());
end $function$;

-- wpis z przeglądarki: tylko tekst (luka C1 zamknięta: ścieżki zdjęcia nie podaje przeglądarka)
CREATE OR REPLACE FUNCTION public.wpis_dodaj(p_tresc text, p_zdjecie_sciezka text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := auth.uid();
  v_ath uuid; v_tresc text; v_up jsonb; v_dzis integer; v_id uuid;
  v_zdj text := nullif(btrim(p_zdjecie_sciezka), '');
begin
  if v_uid is null then
    raise exception 'WPIS_NIEZALOGOWANY: brak zalogowanego konta';
  end if;
  /* 20261254: zdjęcie tylko po moderacji (Edge Function wpis-zdjecie → wpis_dodaj_ze_zdjeciem) */
  if v_zdj is not null then
    raise exception 'WPIS_ZDJECIE_TYLKO_Z_MODERACJA: zdjęcie dodaje się tylko przez sprawdzenie zdjęcia';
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
  select count(*) into v_dzis from public.wpisy w
   where w.athlete_id = v_ath and (w.created_at at time zone 'Europe/Warsaw')::date = (now() at time zone 'Europe/Warsaw')::date;
  if v_dzis >= 10 then
    raise exception 'WPIS_LIMIT_DOBOWY: najwyżej 10 wpisów na dobę';
  end if;
  insert into public.wpisy (athlete_id, tresc) values (v_ath, v_tresc) returning id into v_id;
  return v_id;
end $function$;

-- wpis ze zdjęciem: tylko service role (Edge Function po zatwierdzeniu i po wgraniu pliku)
create or replace function public.wpis_dodaj_ze_zdjeciem(p_uid uuid, p_tresc text, p_zdjecie_sciezka text, p_model text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ath uuid; v_tresc text; v_up jsonb; v_dzis integer; v_zdj_dzis integer; v_id uuid;
  v_zdj text := nullif(btrim(coalesce(p_zdjecie_sciezka, '')), '');
  v_model text := nullif(btrim(coalesce(p_model, '')), '');
begin
  if p_uid is null then
    raise exception 'WPIS_NIEZALOGOWANY: brak zalogowanego konta';
  end if;
  select a.id into v_ath from public.athletes a where a.user_id = p_uid order by a.created_at limit 1;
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
  if v_model is null or v_model !~ '^[a-z0-9][a-z0-9.-]{0,63}$' then
    raise exception 'WPIS_ZDJECIE_MODEL: brak albo zły identyfikator modelu moderacji';
  end if;
  if v_zdj is null or left(v_zdj, char_length(p_uid::text) + 1) is distinct from (p_uid::text || '/')
     or v_zdj !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$' then
    raise exception 'WPIS_ZDJECIE_SCIEZKA: ścieżka zdjęcia nie należy do tego konta albo ma zły format';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(v_ath::text, 0));
  v_up := public.wpisy_uprawnienia_dla(p_uid);
  if not (v_up ->> 'moze_tekst')::boolean then
    raise exception 'WPIS_ZA_MALO_TRENINGOW: wpisy odblokuje pierwszy trening od 1 km';
  end if;
  if not (v_up ->> 'moze_zdjecie')::boolean then
    raise exception 'WPIS_ZDJECIE_NIEDOSTEPNE: zdjęcia wymagają 3 dni treningowych i konta starszego niż 3 dni';
  end if;
  if not exists (select 1 from storage.objects o where o.bucket_id = 'wpisy-zdjecia' and o.name = v_zdj) then
    raise exception 'WPIS_ZDJECIE_BRAK_PLIKU: pliku zdjęcia nie ma w kubełku';
  end if;
  if exists (select 1 from public.wpisy w where w.zdjecie_sciezka = v_zdj) then
    raise exception 'WPIS_ZDJECIE_SCIEZKA_ZAJETA: ta ścieżka należy już do innego wpisu';
  end if;
  select count(*), count(*) filter (where w.zdjecie_sciezka is not null) into v_dzis, v_zdj_dzis from public.wpisy w
   where w.athlete_id = v_ath and (w.created_at at time zone 'Europe/Warsaw')::date = (now() at time zone 'Europe/Warsaw')::date;
  if v_dzis >= 10 then
    raise exception 'WPIS_LIMIT_DOBOWY: najwyżej 10 wpisów na dobę';
  end if;
  if v_zdj_dzis >= 3 then
    raise exception 'WPIS_ZDJECIE_LIMIT_DOBOWY: najwyżej 3 zdjęcia na dobę';
  end if;
  insert into public.wpisy (athlete_id, tresc, zdjecie_sciezka, zdjecie_status, zdjecie_ocenil, zdjecie_ocena_at)
  values (v_ath, v_tresc, v_zdj, 'zatwierdzone', 'model:' || v_model, now()) returning id into v_id;
  return v_id;
end $$;

-- limity moderacji dla Edge Function (przed wysłaniem do modelu)
create or replace function public.wpis_zdjecie_limity(p_uid uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_ath uuid; v_up jsonb; v_proby integer := 0; v_zdj integer := 0; v_rzad integer := 0; v_powod text;
  v_od timestamptz := (date_trunc('day', now() at time zone 'Europe/Warsaw')) at time zone 'Europe/Warsaw';
begin
  if p_uid is null then
    raise exception 'WPIS_NIEZALOGOWANY: brak zalogowanego konta';
  end if;
  select a.id into v_ath from public.athletes a where a.user_id = p_uid order by a.created_at limit 1;
  if v_ath is null then
    raise exception 'WPIS_BRAK_KONTA: konto nie ma profilu zawodnika';
  end if;
  v_up := public.wpisy_uprawnienia_dla(p_uid);
  select count(*) into v_proby from public.wpisy_zdjecia_log l
   where l.athlete_id = v_ath and l.kiedy >= v_od and l.wynik in ('zatwierdzone', 'odrzucone', 'blad');
  select count(*) into v_zdj from public.wpisy w
   where w.athlete_id = v_ath and w.zdjecie_sciezka is not null and w.created_at >= v_od;
  select count(*) into v_rzad from public.wpisy_zdjecia_log l
   where l.athlete_id = v_ath and l.kiedy >= v_od and l.wynik = 'odrzucone'
     and l.kiedy > coalesce((select max(z.kiedy) from public.wpisy_zdjecia_log z where z.athlete_id = v_ath and z.kiedy >= v_od and z.wynik = 'zatwierdzone'), '-infinity'::timestamptz);
  v_powod := case
    when not (v_up ->> 'moze_zdjecie')::boolean then 'uprawnienia'
    when v_zdj >= 3 then 'zdjecia_dzis'
    when v_proby >= 5 then 'proby_dzis'
    when v_rzad >= 3 then 'odrzucone_z_rzedu'
  end;
  return jsonb_build_object('mozna', v_powod is null, 'powod', v_powod, 'proby_dzis', v_proby, 'zdjecia_dzis', v_zdj, 'odrzucone_z_rzedu', v_rzad,
                            'limit_prob', 5, 'limit_zdjec', 3, 'limit_odrzucen', 3);
end $$;

-- kolejka kasowania: wyzwalacz na wpisy
create or replace function public.wpisy_zdjecie_do_kolejki()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    if old.zdjecie_sciezka is not null then
      insert into public.pliki_do_usuniecia (kubelek, sciezka, powod) values ('wpisy-zdjecia', old.zdjecie_sciezka, 'wpis_usuniety') on conflict (kubelek, sciezka) do nothing;
    end if;
  elsif old.zdjecie_sciezka is not null and new.zdjecie_sciezka is distinct from old.zdjecie_sciezka then
    insert into public.pliki_do_usuniecia (kubelek, sciezka, powod) values ('wpisy-zdjecia', old.zdjecie_sciezka, 'zdjecie_zdjete') on conflict (kubelek, sciezka) do nothing;
  end if;
  return null;
end $$;
drop trigger if exists wpisy_zdjecie_do_kolejki on public.wpisy;
create trigger wpisy_zdjecie_do_kolejki after delete or update of zdjecie_sciezka on public.wpisy for each row execute function public.wpisy_zdjecie_do_kolejki();

-- odczyt pliku (i podpisywanie adresu) = widoczność wpisu
create or replace function public.wpis_zdjecie_widoczne(p_nazwa text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.wpisy w
     where w.zdjecie_sciezka = p_nazwa and w.zdjecie_status = 'zatwierdzone' and auth.uid() is not null
       and public.wpis_widoczny_autor(w.id, (select a.id from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1)) is not null)
$$;

drop policy if exists wpisy_zdjecia_odczyt_widocznych on storage.objects;
create policy wpisy_zdjecia_odczyt_widocznych on storage.objects for select to authenticated
  using (bucket_id = 'wpisy-zdjecia' and public.wpis_zdjecie_widoczne(name));

revoke all on function public.wpisy_uprawnienia_dla(uuid) from public, anon, authenticated;
revoke all on function public.wpis_dodaj_ze_zdjeciem(uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.wpis_zdjecie_limity(uuid) from public, anon, authenticated;
revoke all on function public.wpisy_zdjecie_do_kolejki() from public, anon, authenticated;
revoke all on function public.wpis_zdjecie_widoczne(text) from public, anon, authenticated;
grant execute on function public.wpis_dodaj_ze_zdjeciem(uuid, text, text, text) to service_role;
grant execute on function public.wpis_zdjecie_limity(uuid) to service_role;
grant execute on function public.wpis_zdjecie_widoczne(text) to authenticated;

do $$
declare f text;
begin
  foreach f in array array['public.wpisy_uprawnienia_dla(uuid)', 'public.wpis_dodaj_ze_zdjeciem(uuid,text,text,text)', 'public.wpis_zdjecie_limity(uuid)', 'public.wpisy_zdjecie_do_kolejki()',
                           'public.wpis_zdjecie_widoczne(text)', 'public.wpis_dodaj(text,text)', 'public.wpisy_uprawnienia()'] loop
    if has_function_privilege('anon', f, 'EXECUTE') then raise exception 'wpisy E1: anon wykonuje %', f; end if;
    if not (select p.prosecdef and 'search_path=""' = any (coalesce(p.proconfig, array[]::text[])) from pg_proc p where p.oid = f::regprocedure) then
      raise exception 'wpisy E1: % bez security definer albo search_path', f;
    end if;
  end loop;
  foreach f in array array['public.wpisy_uprawnienia_dla(uuid)', 'public.wpis_dodaj_ze_zdjeciem(uuid,text,text,text)', 'public.wpis_zdjecie_limity(uuid)', 'public.wpisy_zdjecie_do_kolejki()'] loop
    if has_function_privilege('authenticated', f, 'EXECUTE') then raise exception 'wpisy E1: przeglądarka wykonuje %', f; end if;
  end loop;
  foreach f in array array['public.wpis_dodaj(text,text)', 'public.wpisy_uprawnienia()', 'public.wpis_zdjecie_widoczne(text)'] loop
    if not has_function_privilege('authenticated', f, 'EXECUTE') then raise exception 'wpisy E1: zalogowany nie wykonuje %', f; end if;
  end loop;
  if not has_function_privilege('service_role', 'public.wpis_dodaj_ze_zdjeciem(uuid,text,text,text)', 'EXECUTE') or not has_function_privilege('service_role', 'public.wpis_zdjecie_limity(uuid)', 'EXECUTE') then
    raise exception 'wpisy E1: service role nie wykonuje funkcji zdjęć';
  end if;
  if exists (select 1 from information_schema.table_privileges where table_schema = 'public' and table_name in ('wpisy_zdjecia_log', 'pliki_do_usuniecia') and grantee in ('anon', 'authenticated', 'PUBLIC'))
     or exists (select 1 from information_schema.column_privileges where table_schema = 'public' and table_name in ('wpisy_zdjecia_log', 'pliki_do_usuniecia') and grantee in ('anon', 'authenticated', 'PUBLIC')) then
    raise exception 'wpisy E1: nowe tabele mają uprawnienia dla przeglądarki';
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename in ('wpisy_zdjecia_log', 'pliki_do_usuniecia')) then raise exception 'wpisy E1: nowe tabele mają polityki'; end if;
  if not (select c.relrowsecurity from pg_class c where c.oid = 'public.wpisy_zdjecia_log'::regclass) or not (select c.relrowsecurity from pg_class c where c.oid = 'public.pliki_do_usuniecia'::regclass) then
    raise exception 'wpisy E1: RLS wyłączone';
  end if;
  if not exists (select 1 from storage.buckets b where b.id = 'wpisy-zdjecia' and b.public is false and b.file_size_limit = 1048576 and b.allowed_mime_types = array['image/jpeg']) then
    raise exception 'wpisy E1: kubełek wpisy-zdjecia bez wymaganych ustawień';
  end if;
  if (select count(*) from pg_policies p where p.schemaname = 'storage' and p.tablename = 'objects' and (coalesce(p.qual, '') || coalesce(p.with_check, '')) like '%wpisy-zdjecia%') <> 1
     or not exists (select 1 from pg_policies p where p.schemaname = 'storage' and p.tablename = 'objects' and p.policyname = 'wpisy_zdjecia_odczyt_widocznych' and p.cmd = 'SELECT' and p.roles = array['authenticated']::name[]) then
    raise exception 'wpisy E1: kubełek wpisy-zdjecia ma inne polityki niż sam odczyt dla zalogowanych';
  end if;
end $$;

notify pgrst, 'reload schema';

select komunikat from _wpisy_e1_komunikat;
commit;
