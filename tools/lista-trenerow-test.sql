-- Test po skutku 20261275 (lista_trenerow). W transakcji z .sh, zawsze wycofanej. Zmiany avatara trenera w teście znikają razem z transakcją.
do $test$
declare n int := 0; k int; kol text; cid uuid; ok boolean; adres text := 'https://przyklad.example/avatars/test.webp';
begin
  -- 1. funkcja jest, zwraca wszystkich trenerów i tylko cztery kolumny
  if not exists (select 1 from pg_proc where proname = 'lista_trenerow' and pronamespace = 'public'::regnamespace and prosecdef) then raise exception 'FAIL 1: brak funkcji albo nie SECURITY DEFINER'; end if;
  select count(*) into k from public.lista_trenerow();
  if k < 2 or k <> (select count(*) from public.coaches) then raise exception 'FAIL 1b: funkcja zwraca % wierszy, trenerów jest %', k, (select count(*) from public.coaches); end if;
  select count(*) into k from information_schema.routines r join information_schema.parameters p on p.specific_name = r.specific_name where r.routine_schema = 'public' and r.routine_name = 'lista_trenerow' and p.parameter_mode = 'OUT';
  if k <> 4 then raise exception 'FAIL 1c: funkcja ma % kolumn wyniku, oczekiwano 4 (id, full_name, specialization, avatar_url)', k; end if;
  n := n + 1;

  -- 2. avatar konta trenera dociera do listy (jedno źródło: athletes.avatar_url)
  select c.id into cid from public.coaches c join public.athletes a on a.user_id = c.id order by c.full_name limit 1;
  if cid is null then raise exception 'FAIL 2: brak trenera z wierszem athletes'; end if;
  update public.athletes set avatar_url = adres where user_id = cid;
  if (select avatar_url from public.lista_trenerow() where id = cid) is distinct from adres then raise exception 'FAIL 2b: avatar trenera nie wyszedł z funkcji'; end if;
  update public.athletes set avatar_url = null where user_id = cid;
  if (select avatar_url from public.lista_trenerow() where id = cid) is not null then raise exception 'FAIL 2c: po usunięciu avatara funkcja nadal go zwraca'; end if;
  n := n + 1;

  -- 3. zalogowany zawodnik (bez własnego dostępu do athletes trenera) czyta listę
  perform set_config('request.jwt.claims', json_build_object('role', 'authenticated', 'sub', '00000000-0000-0000-0000-000000000000')::text, true);
  execute 'set local role authenticated';
  select count(*) into k from public.lista_trenerow();
  execute 'reset role';
  if k < 2 then raise exception 'FAIL 3: authenticated widzi % trenerów', k; end if;
  n := n + 1;

  -- 4. anon nie ma prawa wykonać funkcji
  ok := false;
  execute 'set local role anon';
  begin
    perform * from public.lista_trenerow();
  exception when insufficient_privilege then ok := true; end;
  execute 'reset role';
  if not ok then raise exception 'FAIL 4: anon może wykonać lista_trenerow'; end if;
  n := n + 1;

  perform set_config('trenerzy.wynik', 'TESTY LISTY TRENEROW ZIELONE: ' || n, true);
end
$test$;
select current_setting('trenerzy.wynik') as wynik;
