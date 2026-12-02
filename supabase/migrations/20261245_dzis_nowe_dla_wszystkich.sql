-- 20261245_dzis_nowe_dla_wszystkich.sql — nowe Dziś dla WSZYSTKICH (decyzja Filipa 2.12.2026 15:16): dzis_wersja() → 'nowy' dla każdego zalogowanego.
--   Bez zmiany funkcji z 20261225: same dane w dzis_ustawienia (nowe_wlaczone = 'true', nowe_dla_wszystkich = 'true').
--   Stan przed (2.12 15:18, odczyt): nowe_wlaczone = true, nowe_dla_wszystkich = false, lista dzis_nowe_konta: 1 konto → „nowy” miało 1 konto z 228.
--   Konta bez wiersza zawodnika i tak zostają na starym ekranie z „pierwszymi krokami”: front pyta o wersję dopiero, gdy jest wiersz zawodnika.
--   Wiersze zawodników, plany i wpisy bez zmian — przełącznik służy wyłącznie widoczności.
-- Test po skutku (w transakcji, zawsze wycofanej): tools/dzis-dla-wszystkich-test.sh (przed wdrożeniem z DZIS_WSZYSCY_Z_MIGRACJA=1);
--   sprawdza zawodnika z trenerem, bez trenera i konto próby akcji (wszyscy „nowy”) oraz to wycofanie.
-- Wycofanie: 20261245_WYCOFANIE_dzis_nowe_dla_wszystkich.sql (nowe_dla_wszystkich = 'false'; lista kont zostaje).

begin;

do $$ begin
  if to_regclass('public.dzis_ustawienia') is null or to_regprocedure('public.dzis_wersja()') is null then
    raise exception '20261245: brak przełącznika nowego Dziś (migracja 20261225 nie weszła)';
  end if;
end $$;

update public.dzis_ustawienia set wartosc = 'true', zmieniono = now() where klucz in ('nowe_wlaczone', 'nowe_dla_wszystkich');

do $$ begin
  if (select count(*) from public.dzis_ustawienia where klucz in ('nowe_wlaczone', 'nowe_dla_wszystkich') and wartosc = 'true') <> 2 then
    raise exception '20261245: po zmianie nie oba ustawienia są true';
  end if;
  if has_function_privilege('anon', 'public.dzis_wersja()', 'EXECUTE') then raise exception '20261245: anon może wołać dzis_wersja — nie wdrażamy'; end if;
end $$;

commit;

select '20261245: nowe Dziś dla wszystkich — nowe_wlaczone i nowe_dla_wszystkich = true' as wynik;
