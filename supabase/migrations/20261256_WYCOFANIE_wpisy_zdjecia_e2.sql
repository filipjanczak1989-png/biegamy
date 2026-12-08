-- 20261256_WYCOFANIE_wpisy_zdjecia_e2.sql — cofnięcie paczki E2 „Wpisy” w bazie: cron sprzątania i dwie funkcje.
-- Kolejka pliki_do_usuniecia i pliki w kubełku zostają (należą do E1); bez crona pliki czekają w kolejce. Zdjęte zdjęcia zostają zdjęte.
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-wpisy-e2/supabase/migrations/20261256_WYCOFANIE_wpisy_zdjecia_e2.sql" ; echo "kod: $?"

begin;

select cron.unschedule('wpisy-zdjecia-sprzatanie') where exists (select 1 from cron.job where jobname = 'wpisy-zdjecia-sprzatanie');
drop function if exists public.wpis_zdjecie_zdejmij(uuid);
drop function if exists public.wpisy_zdjecia_osierocone();

do $$
begin
  if exists (select 1 from cron.job where jobname = 'wpisy-zdjecia-sprzatanie') then raise exception 'wycofanie wpisy E2: cron został'; end if;
  if to_regprocedure('public.wpis_zdjecie_zdejmij(uuid)') is not null or to_regprocedure('public.wpisy_zdjecia_osierocone()') is not null then
    raise exception 'wycofanie wpisy E2: funkcje zostały';
  end if;
end $$;

select 'wpisy E2 wycofane: bez crona sprzątania i funkcji zdejmowania; kolejka i kubełek bez zmian' as komunikat;
commit;
