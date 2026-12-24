-- WYCOFANIE 20261291_zgoda_trenera_zdrowie.sql: zdejmuje wyzwalacz i trzy funkcje zgody trenera. Zapisanych zgód nr 4 NIE usuwa (to zapis woli osób).
-- Odmawia, gdy którakolwiek polityka RLS jeszcze woła trener_ma_zgode_zdrowie (najpierw wycofaj 20261292), bo zdjęcie funkcji zepsułoby odczyt.
-- Ręcznie: supabase db query --linked --workdir ~/.cache/sb-audit -f "<ścieżka bezwzględna>/supabase/migrations/20261291_WYCOFANIE_zgoda_trenera_zdrowie.sql"
begin;
set local lock_timeout = '5s';

do $w91$
begin
  if to_regprocedure('public.trener_ma_zgode_zdrowie(uuid)') is null then
    raise exception 'wycofanie 20261291: funkcji trener_ma_zgode_zdrowie nie ma; nic nie zmienione';
  end if;
  if exists (select 1 from pg_policies p where coalesce(p.qual, '') like '%trener_ma_zgode_zdrowie%' or coalesce(p.with_check, '') like '%trener_ma_zgode_zdrowie%') then
    raise exception 'wycofanie 20261291: polityka RLS nadal korzysta z trener_ma_zgode_zdrowie (najpierw wycofanie 20261292); nic nie zmienione';
  end if;
end $w91$;

drop trigger if exists athletes_wycofaj_zgode_trenera on public.athletes;
drop function public.athletes_wycofaj_zgode_trenera();
drop function public.zgoda_trenera_zdrowie_stan(uuid);
drop function public.trener_ma_zgode_zdrowie(uuid);

commit;

select 'WYCOFANO 20261291: bez funkcji i wyzwalacza zgody trenera; zapisane zgody nr 4 zostają w tabeli zgody' as wynik;
