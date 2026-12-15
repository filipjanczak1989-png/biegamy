-- Po migracji 20261274 i jej WYCOFANIU (ta sama transakcja, zawsze wycofana): funkcje planu co do znaku jak przed migracją, po prośbach ani śladu.
do $T$
declare p record;
begin
  select * into p from _pp_przed;
  if to_regclass('public.plan_prosby') is not null then raise exception 'FAIL W1: tabela próśb została po wycofaniu'; end if;
  if exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and (proname like 'plan\_prosb%' or proname in ('plan__prosby_wygas', 'plan__skrocenie', 'plan__prosba_opis', 'plan__prosba_powiadom'))) then
    raise exception 'FAIL W2: funkcje próśb zostały po wycofaniu'; end if;
  if (select md5(replace(prosrc, E'\r\n', E'\n')) from pg_proc where pronamespace = 'public'::regnamespace and proname = 'plan_edytuj') is distinct from p.edytuj then raise exception 'FAIL W3: plan_edytuj inny niż przed'; end if;
  if (select md5(replace(prosrc, E'\r\n', E'\n')) from pg_proc where pronamespace = 'public'::regnamespace and proname = 'plan_odpusc') is distinct from p.odpusc then raise exception 'FAIL W4: plan_odpusc inny niż przed'; end if;
  if (select md5(replace(prosrc, E'\r\n', E'\n')) from pg_proc where pronamespace = 'public'::regnamespace and proname = 'plan_cofnij') is distinct from p.cofnij then raise exception 'FAIL W5: plan_cofnij inny niż przed'; end if;
  if (select md5(replace(prosrc, E'\r\n', E'\n')) from pg_proc where pronamespace = 'public'::regnamespace and proname = 'delete_my_account') is distinct from p.konto then raise exception 'FAIL W6: delete_my_account inny niż przed'; end if;
  begin update public.trainings set status = 'excused' where false; exception when others then null; end;
  if exists (select 1 from pg_constraint where conname = 'trainings_status_check' and pg_get_constraintdef(oid) like '%excused%') then raise exception 'FAIL W7: ograniczenie statusu wciąż zna excused'; end if;
end $T$;
create temp table _pp_wynik_w on commit drop as select 'WYCOFANIE ZIELONE: funkcje planu i konta co do znaku jak przed migracją, tabeli i funkcji próśb brak'::text as komunikat;
select komunikat from _pp_wynik_w;
