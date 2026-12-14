-- Test wycofania 20261272: stan po migracji, wierszu próbnym 'plan' i wycofaniu, w jednej transakcji z .sh, zawsze wycofanej.
do $test$
declare n int := 0; u uuid;
begin
  if (select count(*) from public.ai_usage_log) is distinct from (select x.n from _przed x) then
    raise exception 'FAIL W1: po wycofaniu liczba wierszy inna niż przed migracją'; end if;
  n := n + 1;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'ai_usage_log' and column_name in ('model', 'rodzaj')) then
    raise exception 'FAIL W2: kolumny model lub rodzaj zostały'; end if;
  n := n + 1;
  select id into u from auth.users order by created_at limit 1;
  begin
    insert into public.ai_usage_log (athlete_id, mode, tokens_in, tokens_out) values (u, 'plan', 1, 1);
    raise exception 'FAIL W3: tryb plan nadal przechodzi';
  exception when check_violation then null; end;
  n := n + 1;
  insert into public.ai_usage_log (athlete_id, mode, tokens_in, tokens_out) values (u, 'recipe', 1, 1);
  n := n + 1;
  raise exception 'TESTY WYCOFANIA ZUZYCIA PLANU ZIELONE: % sprawdzeń', n;
end $test$;
