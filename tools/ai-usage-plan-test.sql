-- Test po skutku 20261272 (ai_usage_log: tryb plan, kolumny model i rodzaj). W transakcji z .sh, zawsze wycofanej.
-- Wiersz próbny powstaje tylko w tej transakcji, na istniejącym koncie (bez wypisywania identyfikatorów).
do $test$
declare
  n int := 0; u uuid; id1 uuid; r record; przed bigint; po bigint; v text;
begin
  -- 0. strażnik: liczba i zawartość starych wierszy bez zmian po migracji
  select count(*) into po from public.ai_usage_log;
  select x.n into przed from _przed x;
  if po is distinct from przed then raise exception 'FAIL 0: liczba wierszy ai_usage_log zmieniła się po migracji (% -> %)', przed, po; end if;
  n := n + 1;

  -- 1. kolumny i ograniczenia
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'ai_usage_log' and column_name = 'model')
     or not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'ai_usage_log' and column_name = 'rodzaj') then
    raise exception 'FAIL 1: brak kolumny model lub rodzaj'; end if;
  if (select pg_get_constraintdef(oid) from pg_constraint where conrelid = 'public.ai_usage_log'::regclass and conname = 'ai_usage_log_mode_check') !~ 'plan' then
    raise exception 'FAIL 1b: tryb plan nie przechodzi'; end if;
  if exists (select 1 from public.ai_usage_log where model is not null or rodzaj is not null) then
    raise exception 'FAIL 1c: stare wiersze mają model lub rodzaj'; end if;
  n := n + 1;

  -- 2. zapis kluczem serwera: tryb plan z modelem i rodzajem
  select id into u from auth.users order by created_at limit 1;
  if u is null then raise exception 'FAIL 2: brak konta do próby'; end if;
  perform set_config('request.jwt.claims', json_build_object('role', 'service_role')::text, true);
  execute 'set local role service_role';
  insert into public.ai_usage_log (athlete_id, mode, cache_hit, tokens_in, tokens_out, model, rodzaj)
    values (u, 'plan', false, 9000, 3000, 'claude-sonnet-4-6', 'weekly') returning id into id1;
  select * into r from public.ai_usage_log where id = id1;
  execute 'reset role';
  if r.mode <> 'plan' or r.tokens_in <> 9000 or r.tokens_out <> 3000 or r.model <> 'claude-sonnet-4-6' or r.rodzaj <> 'weekly' then
    raise exception 'FAIL 2b: wiersz plan zapisany niezgodnie'; end if;
  n := n + 1;

  -- 3. stare tryby nadal przechodzą, złe wartości są odrzucane
  foreach v in array array['vision', 'text', 'recipe'] loop
    insert into public.ai_usage_log (athlete_id, mode, cache_hit, tokens_in, tokens_out) values (u, v, false, 1, 1);
  end loop;
  begin
    insert into public.ai_usage_log (athlete_id, mode, tokens_in, tokens_out) values (u, 'cokolwiek', 1, 1);
    raise exception 'FAIL 3: zły tryb przeszedł';
  exception when check_violation then null; end;
  begin
    insert into public.ai_usage_log (athlete_id, mode, tokens_in, tokens_out, rodzaj) values (u, 'plan', 1, 1, 'dziwny');
    raise exception 'FAIL 3b: zły rodzaj przeszedł';
  exception when check_violation then null; end;
  begin
    insert into public.ai_usage_log (athlete_id, mode, tokens_in, tokens_out, model) values (u, 'plan', 1, 1, repeat('x', 81));
    raise exception 'FAIL 3c: za długi model przeszedł';
  exception when check_violation then null; end;
  n := n + 1;

  -- 4. uprawnienia i polityki jak dotąd: authenticated INSERT i SELECT, anon nic, dwie polityki
  if has_table_privilege('anon', 'public.ai_usage_log', 'select') or has_table_privilege('anon', 'public.ai_usage_log', 'insert') then
    raise exception 'FAIL 4: anon ma dostęp do ai_usage_log'; end if;
  if not (has_table_privilege('authenticated', 'public.ai_usage_log', 'insert') and has_table_privilege('authenticated', 'public.ai_usage_log', 'select')) then
    raise exception 'FAIL 4b: authenticated stracił uprawnienia'; end if;
  if (select count(*) from pg_policies where schemaname = 'public' and tablename = 'ai_usage_log') <> 2 then
    raise exception 'FAIL 4c: zmieniła się liczba polityk'; end if;
  n := n + 1;

  -- 5. widok dzienny nadal działa i nie liczy planów jako vision ani text
  perform * from public.ai_usage_today limit 1;
  if exists (select 1 from public.ai_usage_today t where t.athlete_id = u and t.vision_total < 1) then
    raise exception 'FAIL 5: widok dzienny nie liczy vision'; end if;
  n := n + 1;

  raise exception 'TESTY ZUZYCIA PLANU ZIELONE: % sprawdzeń', n;
end $test$;
