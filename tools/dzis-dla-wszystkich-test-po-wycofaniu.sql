-- Test po skutku 20261245, część 2: po 20261245_WYCOFANIE (w tej samej, wycofanej transakcji). Nie wypisuje kont.
do $test$
declare n int := coalesce(nullif(current_setting('bm.test_dzis_wszyscy_n', true), '')::int, 0); bez uuid := nullif(current_setting('bm.test_dzis_wszyscy_bez', true), '')::uuid; lista uuid;
begin
  if n < 9 or bez is null then raise exception 'FAIL W0: część 1 testu nie przeszła'; end if;
  -- W1. wycofanie: nowe_dla_wszystkich = false, nowe_wlaczone zostaje true
  if (select wartosc from public.dzis_ustawienia where klucz = 'nowe_dla_wszystkich') is distinct from 'false'
     or (select wartosc from public.dzis_ustawienia where klucz = 'nowe_wlaczone') is distinct from 'true' then raise exception 'FAIL W1: ustawienia po wycofaniu'; end if;
  -- W2. zawodnik spoza listy wraca na stary; konto z listy (jeśli jest) dalej nowy
  if public._test_dzis_wszyscy_jako(bez) <> 'stary' then raise exception 'FAIL W2a: po wycofaniu zawodnik spoza listy dalej nowy'; end if;
  select k.user_id into lista from public.dzis_nowe_konta k order by k.user_id limit 1;
  if lista is not null and public._test_dzis_wszyscy_jako(lista) <> 'nowy' then raise exception 'FAIL W2b: po wycofaniu konto z listy traci nowe'; end if;
  n := n + 3;
  raise exception 'TESTY DZIŚ DLA WSZYSTKICH ZIELONE: % sprawdzeń', n;
end $test$;
