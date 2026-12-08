-- 20261254_WYCOFANIE_wpisy_zdjecia_baza.sql — cofnięcie paczki E1 „Wpisy” (zdjęcia, baza).
-- Wymaga PUSTEGO kubełka wpisy-zdjecia (pliki kasuje się tylko przez Storage API: najpierw kolejka E2 albo ręcznie); inaczej wyjątek i nic nie zmienione.
-- Przywraca poprzednie definicje wpis_dodaj i wpisy_uprawnienia (zrzut z bazy sprzed E1; po przywróceniu skrót md5 każdej musi zgadzać się z zapisanym), kasuje funkcje,
-- wyzwalacz, politykę odczytu, tabele wpisy_zdjecia_log i pliki_do_usuniecia, kolumny moderacji i kubełek. Ścieżki zdjęć we wpisach są zerowane (plików już nie ma); komunikat podaje ile.
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-wpisy-e1/supabase/migrations/20261254_WYCOFANIE_wpisy_zdjecia_baza.sql" ; echo "kod: $?"

begin;

create temp table if not exists _wpisy_e1_wycofanie (komunikat text) on commit drop;
truncate _wpisy_e1_wycofanie;
do $$
declare o bigint; z bigint := 0; l bigint := 0; k bigint := 0;
begin
  select count(*) into o from storage.objects where bucket_id = 'wpisy-zdjecia';
  if o > 0 then raise exception 'wycofanie wpisy E1: w kubełku wpisy-zdjecia jest % plików; najpierw skasuj je przez Storage API (nic nie zmienione)', o; end if;
  select count(*) into z from public.wpisy where zdjecie_sciezka is not null;
  if to_regclass('public.wpisy_zdjecia_log') is not null then select count(*) into l from public.wpisy_zdjecia_log; end if;
  if to_regclass('public.pliki_do_usuniecia') is not null then select count(*) into k from public.pliki_do_usuniecia; end if;
  insert into _wpisy_e1_wycofanie values ('wpisy E1 wycofane: wyzerowano ścieżek zdjęć ' || z || ', przepadło wpisów logu moderacji ' || l || ', pozycji kolejki ' || k || '; wpis_dodaj i wpisy_uprawnienia jak przed E1');
end $$;

drop policy if exists wpisy_zdjecia_odczyt_widocznych on storage.objects;
drop trigger if exists wpisy_zdjecie_do_kolejki on public.wpisy;
update public.wpisy set zdjecie_sciezka = null where zdjecie_sciezka is not null;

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
end $function$;

CREATE OR REPLACE FUNCTION public.wpisy_uprawnienia()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
end $function$;

drop function if exists public.wpis_zdjecie_widoczne(text);
drop function if exists public.wpisy_zdjecie_do_kolejki();
drop function if exists public.wpis_zdjecie_limity(uuid);
drop function if exists public.wpis_dodaj_ze_zdjeciem(uuid, text, text, text);
drop function if exists public.wpisy_uprawnienia_dla(uuid);
drop table if exists public.pliki_do_usuniecia;
drop table if exists public.wpisy_zdjecia_log;
drop index if exists public.wpisy_zdjecie_sciezka_uq;
alter table public.wpisy drop constraint if exists wpisy_zdjecie_spojne;
alter table public.wpisy drop constraint if exists wpisy_zdjecie_ocenil_check;
alter table public.wpisy drop constraint if exists wpisy_zdjecie_status_check;
alter table public.wpisy drop column if exists zdjecie_ocena_at;
alter table public.wpisy drop column if exists zdjecie_ocenil;
alter table public.wpisy drop column if exists zdjecie_status;
select set_config('storage.allow_delete_query', 'true', true);
delete from storage.buckets where id = 'wpisy-zdjecia';
select set_config('storage.allow_delete_query', 'false', true);

do $$
declare r record;
begin
  for r in select * from (values
    ('public.wpis_dodaj(text,text)', '4fcf329bb88d3df19f95169489a281a4'),
    ('public.wpisy_uprawnienia()', '3e789c8899ea05b7914f7a88a8d3c2d8')
  ) as v(sygnatura, skrot)
  loop
    if md5(pg_get_functiondef(r.sygnatura::regprocedure)) is distinct from r.skrot then raise exception 'wycofanie wpisy E1: % nie wróciła do poprzedniej treści', r.sygnatura; end if;
    if has_function_privilege('anon', r.sygnatura, 'EXECUTE') or not has_function_privilege('authenticated', r.sygnatura, 'EXECUTE') then raise exception 'wycofanie wpisy E1: uprawnienia % zmienione', r.sygnatura; end if;
  end loop;
  if exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('wpis_zdjecie_widoczne', 'wpisy_zdjecie_do_kolejki', 'wpis_zdjecie_limity', 'wpis_dodaj_ze_zdjeciem', 'wpisy_uprawnienia_dla'))
     or to_regclass('public.wpisy_zdjecia_log') is not null or to_regclass('public.pliki_do_usuniecia') is not null
     or exists (select 1 from storage.buckets where id = 'wpisy-zdjecia')
     or exists (select 1 from pg_policies where schemaname = 'storage' and policyname = 'wpisy_zdjecia_odczyt_widocznych')
     or exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'wpisy' and column_name in ('zdjecie_status', 'zdjecie_ocenil', 'zdjecie_ocena_at')) then
    raise exception 'wycofanie wpisy E1: nowy obiekt został';
  end if;
end $$;

notify pgrst, 'reload schema';

select komunikat from _wpisy_e1_wycofanie;
commit;
