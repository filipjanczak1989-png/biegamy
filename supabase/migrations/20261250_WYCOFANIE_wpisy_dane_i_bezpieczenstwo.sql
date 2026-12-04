-- 20261250_WYCOFANIE_wpisy_dane_i_bezpieczenstwo.sql — cofnięcie paczki C1 „Wpisy”.
-- Kasuje 5 funkcji i 3 tabele (wpisy, blokady, zgloszenia): wiersze PRZEPADAJĄ, komunikat na końcu podaje ile. Kubełek profile-posts wraca do ustawień sprzed C1
-- (bez limitu i bez ograniczenia typów), wraca polityka zapisu „profile-posts owner upload”. Indeks training_logs_athlete_logged_at_idx ZOSTAJE (nieszkodliwy).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-wpisy-c1/supabase/migrations/20261250_WYCOFANIE_wpisy_dane_i_bezpieczenstwo.sql" ; echo "kod: $?"

begin;

create temp table if not exists _wpisy_c1_wycofanie (komunikat text) on commit drop;
truncate _wpisy_c1_wycofanie;
do $$
declare w bigint := 0; b bigint := 0; z bigint := 0;
begin
  if to_regclass('public.zgloszenia') is not null then execute 'select count(*) from public.zgloszenia' into z; end if;
  if to_regclass('public.blokady') is not null then execute 'select count(*) from public.blokady' into b; end if;
  if to_regclass('public.wpisy') is not null then execute 'select count(*) from public.wpisy' into w; end if;
  insert into _wpisy_c1_wycofanie values ('wpisy C1 wycofane: przepadło wpisów ' || w || ', blokad ' || b || ', zgłoszeń ' || z || '; indeks training_logs zostaje');
end $$;

drop function if exists public.wpis_zglos(uuid, text);
drop function if exists public.uzytkownik_odblokuj(uuid);
drop function if exists public.uzytkownik_zablokuj(uuid);
drop function if exists public.wpis_dodaj(text, text);
drop function if exists public.wpisy_uprawnienia();

drop table if exists public.zgloszenia;
drop table if exists public.blokady;
drop table if exists public.wpisy;

update storage.buckets set file_size_limit = null, allowed_mime_types = null where id = 'profile-posts';
drop policy if exists "profile-posts owner upload" on storage.objects;
create policy "profile-posts owner upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'profile-posts' and (storage.foldername(name))[1] = (auth.uid())::text);

do $$
begin
  if to_regclass('public.wpisy') is not null or to_regclass('public.blokady') is not null or to_regclass('public.zgloszenia') is not null then
    raise exception 'wycofanie wpisy C1: tabela została';
  end if;
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname in ('wpisy_uprawnienia', 'wpis_dodaj', 'uzytkownik_zablokuj', 'uzytkownik_odblokuj', 'wpis_zglos')) then
    raise exception 'wycofanie wpisy C1: funkcja została';
  end if;
  if (select file_size_limit from storage.buckets where id = 'profile-posts') is not null or (select allowed_mime_types from storage.buckets where id = 'profile-posts') is not null then
    raise exception 'wycofanie wpisy C1: kubełek nie wrócił do ustawień sprzed C1';
  end if;
  if (select count(*) from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'profile-posts owner upload' and cmd = 'INSERT' and roles = array['authenticated']::name[]) is distinct from 1 then
    raise exception 'wycofanie wpisy C1: polityka zapisu nie wróciła';
  end if;
end $$;

notify pgrst, 'reload schema';

select komunikat from _wpisy_c1_wycofanie;
commit;
