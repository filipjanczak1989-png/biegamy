-- Test wycofania 20261277: stan po migracji, wierszach próbnych w nowych trybach i wycofaniu, w jednej transakcji z .sh, zawsze wycofanej.
do $test$
declare n int := 0; u uuid; v text;
begin
  if (select count(*) from public.ai_usage_log) is distinct from (select x.n from _przed x) then
    raise exception 'FAIL W1: po wycofaniu liczba wierszy inna niż przed migracją (stare wiersze muszą zostać, próbne zniknąć)'; end if;
  n := n + 1;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'ai_usage_log' and column_name in ('model', 'rodzaj')) then
    raise exception 'FAIL W2: kolumny model lub rodzaj zostały'; end if;
  if exists (select 1 from pg_constraint where conrelid = 'public.ai_usage_log'::regclass and conname in ('ai_usage_log_rodzaj_check', 'ai_usage_log_model_check')) then
    raise exception 'FAIL W2b: zostało ograniczenie modelu lub rodzaju'; end if;
  n := n + 1;
  select id into u from auth.users order by created_at limit 1;
  foreach v in array array['plan', 'coach_brief', 'report', 'czeslaw'] loop
    begin
      insert into public.ai_usage_log (athlete_id, mode, tokens_in, tokens_out) values (u, v, 1, 1);
      raise exception 'FAIL W3: tryb % nadal przechodzi', v;
    exception when check_violation then null; end;
  end loop;
  n := n + 1;
  foreach v in array array['vision', 'text', 'recipe'] loop
    insert into public.ai_usage_log (athlete_id, mode, tokens_in, tokens_out) values (u, v, 1, 1);
  end loop;
  n := n + 1;
  perform * from public.ai_usage_today limit 1;
  n := n + 1;
  raise exception 'TESTY WYCOFANIA DZIENNIKA KOSZTOW ZIELONE: % sprawdzeń', n;
end $test$;
