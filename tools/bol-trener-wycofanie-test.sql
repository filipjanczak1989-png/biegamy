-- Test po wycofaniu 20261273: trigger i funkcja zniknęły, zgłoszenie bólu działa jak przed zmianą. W transakcji z .sh, zawsze wycofanej.
do $test$
declare a_id uuid; przed int; po int;
begin
  execute 'alter table public.notifications disable trigger notifications_send_push';
  if exists (select 1 from pg_trigger where tgname = 'injuries_powiadom_trenera' and tgrelid = 'public.injuries'::regclass) then raise exception 'FAIL W1: trigger został'; end if;
  if exists (select 1 from pg_proc where proname = 'bol_powiadom_trenera' and pronamespace = 'public'::regnamespace) then raise exception 'FAIL W2: funkcja została'; end if;
  select a.id into a_id from public.athletes a where a.coach_id is not null order by a.created_at limit 1;
  select count(*) into przed from public.notifications where type = 'bol_zgloszony';
  insert into public.injuries (athlete_id, poziom, miejsce) values (a_id, 2, 'kolano');
  select count(*) into po from public.notifications where type = 'bol_zgloszony';
  if po <> przed then raise exception 'FAIL W3: po wycofaniu powstało powiadomienie'; end if;
  perform set_config('bol.wynik', 'TESTY WYCOFANIA BOLU DLA TRENERA ZIELONE', true);
end
$test$;
select current_setting('bol.wynik') as wynik;
