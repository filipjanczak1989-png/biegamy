-- Test po wycofaniu 20261275: funkcji nie ma, trenerzy bez zmian. W transakcji z .sh, zawsze wycofanej.
do $test$
begin
  if exists (select 1 from pg_proc where proname = 'lista_trenerow' and pronamespace = 'public'::regnamespace) then raise exception 'FAIL W1: funkcja została'; end if;
  if (select count(*) from public.coaches) < 2 then raise exception 'FAIL W2: trenerzy zniknęli'; end if;
  perform set_config('trenerzy.wynik', 'TESTY WYCOFANIA LISTY TRENEROW ZIELONE', true);
end
$test$;
select current_setting('trenerzy.wynik') as wynik;
