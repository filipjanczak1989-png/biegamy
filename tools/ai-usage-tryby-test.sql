-- Test po skutku 20261277 (ai_usage_log: wszystkie tryby z kodu funkcji, kolumny model i rodzaj). W transakcji z .sh, zawsze wycofanej.
-- Wiersze próbne powstają tylko w tej transakcji, na istniejącym koncie (bez wypisywania identyfikatorów). Działa przed wdrożeniem funkcji i po nim.
do $test$
declare
  n int := 0; u uuid; r record; przed bigint; po bigint; v text; k int; w1 jsonb; w2 jsonb;
  tryby text[] := array['vision', 'text', 'recipe', 'plan', 'coach_brief', 'report', 'czeslaw'];
begin
  -- 0. strażnik: liczba starych wierszy bez zmian po migracji
  select count(*) into po from public.ai_usage_log;
  select x.n into przed from _przed x;
  if po is distinct from przed then raise exception 'FAIL 0: liczba wierszy ai_usage_log zmieniła się po migracji (% -> %)', przed, po; end if;
  n := n + 1;

  -- 1. kolumny: model i rodzaj są i nie są wymagane; athlete_id nadal wymagane
  select count(*) into k from information_schema.columns c
   where c.table_schema = 'public' and c.table_name = 'ai_usage_log' and c.column_name in ('model', 'rodzaj') and c.is_nullable = 'YES';
  if k is distinct from 2 then raise exception 'FAIL 1: brak kolumny model lub rodzaj albo kolumna jest wymagana (%)', k; end if;
  if (select c.is_nullable from information_schema.columns c where c.table_schema = 'public' and c.table_name = 'ai_usage_log' and c.column_name = 'athlete_id') is distinct from 'NO' then
    raise exception 'FAIL 1b: athlete_id przestało być wymagane'; end if;
  n := n + 1;

  -- 2. zapis kluczem serwera: KAŻDY tryb z kodu przechodzi, z modelem i bez
  select id into u from auth.users order by created_at limit 1;
  if u is null then raise exception 'FAIL 2: brak konta do próby'; end if;
  perform set_config('request.jwt.claims', json_build_object('role', 'service_role')::text, true);
  execute 'set local role service_role';
  foreach v in array tryby loop
    begin
      insert into public.ai_usage_log (athlete_id, mode, cache_hit, tokens_in, tokens_out, model, rodzaj) values (u, v, false, 9000, 3000, 'proba-613', null);
      insert into public.ai_usage_log (athlete_id, mode, cache_hit, tokens_in, tokens_out) values (u, v, true, 0, 0);
    exception when others then
      execute 'reset role';
      raise exception 'FAIL 2a: tryb % nie przechodzi (%)', v, sqlerrm;
    end;
  end loop;
  select count(*), count(distinct l.mode) into k, po from public.ai_usage_log l where l.athlete_id = u and l.model = 'proba-613' and l.tokens_in = 9000 and l.tokens_out = 3000;
  execute 'reset role';
  if k is distinct from 7 or po is distinct from 7 then raise exception 'FAIL 2b: zapisane wiersze próbne: %, trybów %', k, po; end if;
  insert into public.ai_usage_log (athlete_id, mode, cache_hit, tokens_in, tokens_out, model, rodzaj) values (u, 'plan', false, 1, 1, 'proba-613-plan', 'weekly');
  n := n + 1;

  -- 3. złe wartości są odrzucane: nieznany tryb, pusty tryb, zły rodzaj, za długi model, brak konta
  foreach v in array array['cokolwiek', 'Czeslaw', 'coach-brief', 'raport', ''] loop
    begin
      insert into public.ai_usage_log (athlete_id, mode, tokens_in, tokens_out) values (u, v, 1, 1);
      raise exception 'FAIL 3: nieznany tryb „%” przeszedł', v;
    exception when check_violation then null; end;
  end loop;
  begin
    insert into public.ai_usage_log (athlete_id, mode, tokens_in, tokens_out, rodzaj) values (u, 'plan', 1, 1, 'dziwny');
    raise exception 'FAIL 3b: zły rodzaj przeszedł';
  exception when check_violation then null; end;
  begin
    insert into public.ai_usage_log (athlete_id, mode, tokens_in, tokens_out, model) values (u, 'report', 1, 1, repeat('x', 81));
    raise exception 'FAIL 3c: za długi model przeszedł';
  exception when check_violation then null; end;
  begin
    insert into public.ai_usage_log (athlete_id, mode, tokens_in, tokens_out) values (null, 'coach_brief', 1, 1);
    raise exception 'FAIL 3d: wiersz bez konta przeszedł';
  exception when not_null_violation then null; end;
  n := n + 1;

  -- 4. uprawnienia i polityki jak dotąd: authenticated INSERT i SELECT, anon nic, dwie polityki
  if has_table_privilege('anon', 'public.ai_usage_log', 'select') or has_table_privilege('anon', 'public.ai_usage_log', 'insert') then
    raise exception 'FAIL 4: anon ma dostęp do ai_usage_log'; end if;
  if not (has_table_privilege('authenticated', 'public.ai_usage_log', 'insert') and has_table_privilege('authenticated', 'public.ai_usage_log', 'select')) then
    raise exception 'FAIL 4b: authenticated stracił uprawnienia'; end if;
  if has_table_privilege('authenticated', 'public.ai_usage_log', 'update') or has_table_privilege('authenticated', 'public.ai_usage_log', 'delete') then
    raise exception 'FAIL 4c: authenticated może zmieniać albo usuwać wiersze dziennika'; end if;
  if (select count(*) from pg_policies where schemaname = 'public' and tablename = 'ai_usage_log') is distinct from 2 then
    raise exception 'FAIL 4d: zmieniła się liczba polityk'; end if;
  n := n + 1;

  -- 5. widok dzienny działa i nowe tryby go nie ruszają: wiersz konta w widoku taki sam przed dopisaniem trybów spoza vision i text i po nim
  select to_jsonb(t) into w1 from public.ai_usage_today t where t.athlete_id = u;
  foreach v in array array['plan', 'coach_brief', 'report', 'czeslaw', 'recipe'] loop
    insert into public.ai_usage_log (athlete_id, mode, cache_hit, tokens_in, tokens_out) values (u, v, false, 5, 5);
  end loop;
  select to_jsonb(t) into w2 from public.ai_usage_today t where t.athlete_id = u;
  if w1 is null or w2 is distinct from w1 then raise exception 'FAIL 5: widok dzienny zmienił się po wierszach spoza vision i text albo nie pokazuje konta'; end if;
  n := n + 1;

  -- 6. limit dzienny da się policzyć tak, jak liczą go funkcje (konto, tryb, bez trafień w zapas, od chwili); od początku tej transakcji, żeby prawdziwe wpisy konta nie wchodziły do wyniku
  select count(*) into k from public.ai_usage_log l where l.athlete_id = u and l.mode = 'czeslaw' and l.cache_hit = false and l.created_at >= now();
  if k is distinct from 2 then raise exception 'FAIL 6: licznik trybu czeslaw dał % zamiast 2', k; end if;
  n := n + 1;

  raise exception 'TESTY DZIENNIKA KOSZTOW ZIELONE: % sprawdzeń', n;
end $test$;
