-- Test po skutku 20261273 (bol_powiadom_trenera). W transakcji z .sh, zawsze wycofanej. Wiersze próbne powstają tylko w niej; nic nie jest wypisywane poza wynikiem.
do $test$
declare
  n int := 0; a_id uuid; c_user uuid; c_ath uuid; imie text; bez_id uuid; inj uuid; inj2 uuid;
  przed int; po int; r record; oczek text;
begin
  execute 'alter table public.notifications disable trigger notifications_send_push';

  select a.id, a.coach_id, nullif(split_part(btrim(coalesce(a.full_name, '')), ' ', 1), '')
    into a_id, c_user, imie
    from public.athletes a
   where a.coach_id is not null and exists (select 1 from public.athletes c where c.user_id = a.coach_id)
   order by a.created_at limit 1;
  if a_id is null then raise exception 'FAIL 0: brak pary zawodnik z trenerem do próby'; end if;
  select c.id into c_ath from public.athletes c where c.user_id = c_user order by c.created_at limit 1;
  oczek := coalesce(imie, 'Zawodnik') || ' zgłosił ból: kolano, boli mocno';

  -- 1. zgłoszenie bólu = jedno powiadomienie dla trenera, z właściwą treścią
  select count(*) into przed from public.notifications where type = 'bol_zgloszony';
  insert into public.injuries (athlete_id, poziom, miejsce, notatka) values (a_id, 2, 'kolano', 'TAJNA NOTATKA') returning id into inj;
  select * into r from public.notifications where type = 'bol_zgloszony' and klucz = 'bol:' || inj::text;
  if r.id is null then raise exception 'FAIL 1: brak powiadomienia po zgłoszeniu bólu'; end if;
  if r.athlete_id is distinct from c_ath then raise exception 'FAIL 1b: odbiorca to nie trener'; end if;
  if r.from_athlete_id is distinct from a_id then raise exception 'FAIL 1c: zły nadawca'; end if;
  if r.message is distinct from oczek then raise exception 'FAIL 1d: treść: %', r.message; end if;
  if r.message like '%TAJNA%' then raise exception 'FAIL 1e: notatka wyciekła do powiadomienia'; end if;
  if r.read is distinct from false then raise exception 'FAIL 1f: powiadomienie nie jest nieprzeczytane'; end if;
  n := n + 1;

  -- 2. drugie zgłoszenie w ciągu godziny nie dubluje powiadomienia
  insert into public.injuries (athlete_id, poziom, miejsce) values (a_id, 3, 'stopa') returning id into inj2;
  select count(*) into po from public.notifications where type = 'bol_zgloszony' and from_athlete_id = a_id and athlete_id = c_ath;
  if po <> 1 then raise exception 'FAIL 2: oczekiwano 1 powiadomienia w godzinie, jest %', po; end if;
  n := n + 1;

  -- 3. po godzinie nowe zgłoszenie powiadamia znowu
  update public.notifications set created_at = now() - interval '2 hours' where type = 'bol_zgloszony' and from_athlete_id = a_id;
  insert into public.injuries (athlete_id, poziom, miejsce) values (a_id, 1, 'udo');
  select count(*) into po from public.notifications where type = 'bol_zgloszony' and from_athlete_id = a_id and athlete_id = c_ath;
  if po <> 2 then raise exception 'FAIL 3: po godzinie oczekiwano 2 powiadomień, jest %', po; end if;
  n := n + 1;

  -- 4. zawodnik bez trenera: zgłoszenie się zapisuje, powiadomienia brak
  select a.id into bez_id from public.athletes a where a.coach_id is null order by a.created_at limit 1;
  if bez_id is null then raise exception 'FAIL 4: brak zawodnika bez trenera do próby'; end if;
  select count(*) into przed from public.notifications where type = 'bol_zgloszony';
  insert into public.injuries (athlete_id, poziom, miejsce) values (bez_id, 2, 'lydka');
  select count(*) into po from public.notifications where type = 'bol_zgloszony';
  if po <> przed then raise exception 'FAIL 4b: powiadomienie bez trenera'; end if;
  if not exists (select 1 from public.injuries where athlete_id = bez_id and miejsce = 'lydka') then raise exception 'FAIL 4c: zgłoszenie się nie zapisało'; end if;
  n := n + 1;

  -- 5. awaria powiadomienia nie blokuje zgłoszenia bólu
  update public.notifications set created_at = now() - interval '3 hours' where type = 'bol_zgloszony' and from_athlete_id = a_id;
  execute 'alter table public.notifications add constraint _bol_test_zakaz check (type <> ''bol_zgloszony'') not valid';
  insert into public.injuries (athlete_id, poziom, miejsce) values (a_id, 2, 'achilles') returning id into inj2;
  if not exists (select 1 from public.injuries where id = inj2) then raise exception 'FAIL 5: zgłoszenie przepadło przy awarii powiadomienia'; end if;
  n := n + 1;

  -- 6. funkcja nie jest wywoływalna przez anon ani zalogowanych
  if has_function_privilege('anon', 'public.bol_powiadom_trenera()', 'execute')
     or has_function_privilege('authenticated', 'public.bol_powiadom_trenera()', 'execute') then
    raise exception 'FAIL 6: funkcja triggera ma EXECUTE dla anon lub authenticated'; end if;
  n := n + 1;

  raise notice 'TESTY BOLU DLA TRENERA ZIELONE: %', n;
  perform set_config('bol.wynik', 'TESTY BOLU DLA TRENERA ZIELONE: ' || n, true);
end
$test$;
select current_setting('bol.wynik') as wynik;
