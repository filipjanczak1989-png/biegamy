-- WYCOFANIE 20261294_retencja_kontrolowana.sql: zdejmuje listę terminów i funkcje retencji. Niczego nie przywraca: wiersze usunięte przez
-- retencja_sprzataj zostają usunięte. Harmonogram, jeśli został założony, trzeba zdjąć osobno: select cron.unschedule('retencja-doba');
-- Ręcznie: supabase db query --linked --workdir ~/.cache/sb-audit -f "<ścieżka bezwzględna>/supabase/migrations/20261294_WYCOFANIE_retencja_kontrolowana.sql"
begin;
set local lock_timeout = '5s';

do $w94$
begin
  if to_regclass('public.retencja_terminy') is null then
    raise exception 'wycofanie 20261294: tabeli retencja_terminy nie ma; nic nie zmienione';
  end if;
end $w94$;

drop function public.retencja_sprzataj();
drop function public.retencja_podglad();
drop function public.retencja__warunek(public.retencja_terminy);
drop table public.retencja_terminy;
drop function public.retencja_terminy_sprawdz();

commit;

select 'WYCOFANO 20261294: bez listy terminów i funkcji retencji' as wynik;
