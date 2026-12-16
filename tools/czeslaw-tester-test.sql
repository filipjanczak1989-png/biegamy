-- Testy po skutku migracji 20261279 (blizna 630): tester Czesława i zgłoszenie „Zła odpowiedź”. Jedna transakcja, zawsze wycofana.
-- Konta do prób są wybierane z bazy w chwili testu (trener, dwa konta bez uprawnień trenera); nic po teście nie zostaje.
do $T$
declare
  n int := 0; tr uuid; u1 uuid; u2 uuid; w text; c bigint; d text;
begin
  select c0.id into tr from public.coaches c0 join auth.users u on u.id = c0.id order by u.created_at limit 1;
  select u.id into u1 from auth.users u where not exists (select 1 from public.coaches c0 where c0.id = u.id) and not exists (select 1 from public.czeslaw_testerzy t where t.user_id = u.id) order by u.created_at limit 1;
  select u.id into u2 from auth.users u where u.id is distinct from u1 and not exists (select 1 from public.coaches c0 where c0.id = u.id) and not exists (select 1 from public.czeslaw_testerzy t where t.user_id = u.id) order by u.created_at desc limit 1;
  if tr is null or u1 is null or u2 is null then raise exception 'FAIL 0: brak kont do testu'; end if;
  delete from public.czeslaw_zgloszenia where kto in (tr, u1, u2);
  insert into public.czeslaw_testerzy (user_id) values (u1);

  -- 1. trener: rola, zapis, odrzucone dane, tabele zamknięte
  perform set_config('request.jwt.claims', json_build_object('sub', tr, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  if public.czeslaw_moja_rola() is distinct from 'trener' then raise exception 'FAIL 1a: rola trenera'; end if;
  w := public.czeslaw_zglos('ogolny', 'mozg', '  Jak często interwały?  ', 'Raz w tygodniu.', 'za krótko', 'diag');
  if w is distinct from 'zapisane' then raise exception 'FAIL 1b: zapis trenera: %', w; end if;
  if public.czeslaw_zglos('sesja', 'mozg', 'p', 'o') is distinct from 'zle-dane' then raise exception 'FAIL 1c: tryb sesji przyjęty'; end if;
  if public.czeslaw_zglos(null, 'mozg', 'p', 'o') is distinct from 'zle-dane' then raise exception 'FAIL 1d: brak trybu przyjęty'; end if;
  if public.czeslaw_zglos('ogolny', 'inne', 'p', 'o') is distinct from 'zle-dane' then raise exception 'FAIL 1e: złe źródło przyjęte'; end if;
  if public.czeslaw_zglos('ogolny', null, 'p', 'o') is distinct from 'zle-dane' then raise exception 'FAIL 1f: brak źródła przyjęty'; end if;
  if public.czeslaw_zglos('ogolny', 'mozg', 'p', '   ') is distinct from 'zle-dane' then raise exception 'FAIL 1g: pusta odpowiedź przyjęta'; end if;
  if public.czeslaw_zglos('ogolny', 'mozg', 'p', null) is distinct from 'zle-dane' then raise exception 'FAIL 1h: brak odpowiedzi przyjęty'; end if;
  if public.czeslaw_zglos('ogolny', 'mozg', repeat('a', 501), 'o') is distinct from 'zle-dane' then raise exception 'FAIL 1i: za długie pytanie'; end if;
  if public.czeslaw_zglos('ogolny', 'mozg', 'p', repeat('a', 1501)) is distinct from 'zle-dane' then raise exception 'FAIL 1j: za długa odpowiedź'; end if;
  if public.czeslaw_zglos('ogolny', 'mozg', 'p', 'o', repeat('a', 301)) is distinct from 'zle-dane' then raise exception 'FAIL 1k: za długa uwaga'; end if;
  if public.czeslaw_zglos('ogolny', 'mozg', 'p', 'o', '', repeat('a', 4001)) is distinct from 'zle-dane' then raise exception 'FAIL 1l: za długa diagnoza'; end if;
  if public.czeslaw_zglos('ogolny', 'gotowe', '', 'Ręce luźno!') is distinct from 'zapisane' then raise exception 'FAIL 1m: gotowe wejście bez pytania'; end if;
  if public.czeslaw_zglos('ogolny', 'awaryjny', repeat('a', 500), repeat('b', 1500), repeat('c', 300), repeat('d', 4000)) is distinct from 'zapisane' then raise exception 'FAIL 1n: wartości na granicy'; end if;
  begin perform count(*) from public.czeslaw_zgloszenia; raise exception 'FAIL 1o: zalogowany czyta zgłoszenia'; exception when insufficient_privilege then null; end;
  begin insert into public.czeslaw_zgloszenia (kto, rola, tryb, zrodlo, odpowiedz) values (tr, 'trener', 'ogolny', 'mozg', 'x'); raise exception 'FAIL 1p: zapis wprost'; exception when insufficient_privilege then null; end;
  begin perform count(*) from public.czeslaw_testerzy; raise exception 'FAIL 1q: zalogowany czyta listę testerów'; exception when insufficient_privilege then null; end;
  begin insert into public.czeslaw_testerzy (user_id) values (tr); raise exception 'FAIL 1r: zalogowany dopisuje testera'; exception when insufficient_privilege then null; end;
  n := n + 18;

  -- 2. zapisane wiersze trenera: treść przycięta, rola i źródło z funkcji
  reset role;
  select count(*) into c from public.czeslaw_zgloszenia where kto = tr;
  if c is distinct from 3 then raise exception 'FAIL 2a: wierszy trenera %', c; end if;
  if not exists (select 1 from public.czeslaw_zgloszenia where kto = tr and rola = 'trener' and tryb = 'ogolny' and zrodlo = 'mozg' and pytanie = 'Jak często interwały?' and odpowiedz = 'Raz w tygodniu.' and uwaga = 'za krótko' and diagnoza = 'diag') then raise exception 'FAIL 2b: treść zgłoszenia'; end if;
  if not exists (select 1 from public.czeslaw_zgloszenia where kto = tr and zrodlo = 'gotowe' and pytanie = '' and uwaga = '' and diagnoza = '') then raise exception 'FAIL 2c: wartości domyślne'; end if;
  begin insert into public.czeslaw_zgloszenia (kto, rola, tryb, zrodlo, odpowiedz) values (tr, 'trener', 'sesja', 'mozg', 'x'); raise exception 'FAIL 2d: tabela przyjęła tryb sesji'; exception when check_violation then null; end;
  begin insert into public.czeslaw_zgloszenia (kto, rola, tryb, zrodlo, odpowiedz) values (tr, 'kiosk', 'ogolny', 'mozg', 'x'); raise exception 'FAIL 2e: tabela przyjęła obcą rolę'; exception when check_violation then null; end;
  n := n + 5;

  -- 3. tester: rola, zapis z rolą testera; limit 20 na dobę liczony na konto
  perform set_config('request.jwt.claims', json_build_object('sub', u1, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  if public.czeslaw_moja_rola() is distinct from 'tester' then raise exception 'FAIL 3a: rola testera'; end if;
  if public.czeslaw_zglos('ogolny', 'mozg', 'p', 'o') is distinct from 'zapisane' then raise exception 'FAIL 3b: zapis testera'; end if;
  reset role;
  if not exists (select 1 from public.czeslaw_zgloszenia where kto = u1 and rola = 'tester') then raise exception 'FAIL 3c: rola testera w wierszu'; end if;
  insert into public.czeslaw_zgloszenia (kto, rola, tryb, zrodlo, odpowiedz) select u1, 'tester', 'ogolny', 'mozg', 'x' from generate_series(1, 18);
  execute 'set local role authenticated';
  if public.czeslaw_zglos('ogolny', 'mozg', 'p', 'dwudzieste') is distinct from 'zapisane' then raise exception 'FAIL 3d: dwudzieste zgłoszenie odrzucone'; end if;
  if public.czeslaw_zglos('ogolny', 'mozg', 'p', 'dwudzieste pierwsze') is distinct from 'limit' then raise exception 'FAIL 3e: limit nie zadziałał'; end if;
  reset role;
  select count(*) into c from public.czeslaw_zgloszenia where kto = u1;
  if c is distinct from 20 then raise exception 'FAIL 3f: wierszy testera %', c; end if;
  -- limit jest na konto i na dobę: trener dalej zapisuje, a wczorajsze zgłoszenia testera się nie liczą
  update public.czeslaw_zgloszenia set utworzono = now() - interval '2 days' where kto = u1 and odpowiedz = 'x';
  execute 'set local role authenticated';
  if public.czeslaw_zglos('ogolny', 'mozg', 'p', 'po zmianie dnia') is distinct from 'zapisane' then raise exception 'FAIL 3g: stare zgłoszenia liczone do limitu'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', tr, 'role', 'authenticated')::text, true);
  if public.czeslaw_zglos('ogolny', 'mozg', 'p', 'trener po limicie testera') is distinct from 'zapisane' then raise exception 'FAIL 3h: limit testera zablokował trenera'; end if;
  n := n + 8;

  -- 4. konto bez uprawnień i konto anonimowe
  perform set_config('request.jwt.claims', json_build_object('sub', u2, 'role', 'authenticated')::text, true);
  if public.czeslaw_moja_rola() is distinct from 'brak' then raise exception 'FAIL 4a: rola obcego konta'; end if;
  if public.czeslaw_zglos('ogolny', 'mozg', 'p', 'o') is distinct from 'odmowa' then raise exception 'FAIL 4b: obce konto zapisało'; end if;
  reset role;
  select count(*) into c from public.czeslaw_zgloszenia where kto = u2;
  if c is distinct from 0 then raise exception 'FAIL 4c: wiersz obcego konta'; end if;
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  execute 'set local role anon';
  begin perform public.czeslaw_zglos('ogolny', 'mozg', 'p', 'o'); raise exception 'FAIL 4d: anon woła zgłoszenie'; exception when insufficient_privilege then null; end;
  begin perform public.czeslaw_moja_rola(); raise exception 'FAIL 4e: anon woła rolę'; exception when insufficient_privilege then null; end;
  begin perform count(*) from public.czeslaw_zgloszenia; raise exception 'FAIL 4f: anon czyta zgłoszenia'; exception when insufficient_privilege then null; end;
  begin perform count(*) from public.czeslaw_testerzy; raise exception 'FAIL 4g: anon czyta testerów'; exception when insufficient_privilege then null; end;
  reset role;
  n := n + 7;

  -- 5. przechowywanie 90 dni: stare zgłoszenie znika przy następnym zapisie, młodsze zostaje
  insert into public.czeslaw_zgloszenia (kto, rola, tryb, zrodlo, odpowiedz, utworzono) values (u1, 'tester', 'ogolny', 'mozg', 'stare', now() - interval '91 days'), (u1, 'tester', 'ogolny', 'mozg', 'mlodsze', now() - interval '89 days');
  perform set_config('request.jwt.claims', json_build_object('sub', tr, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  if public.czeslaw_zglos('ogolny', 'mozg', 'p', 'sprzątanie') is distinct from 'zapisane' then raise exception 'FAIL 5a: zapis przy sprzątaniu'; end if;
  reset role;
  if exists (select 1 from public.czeslaw_zgloszenia where odpowiedz = 'stare') then raise exception 'FAIL 5b: zgłoszenie starsze niż 90 dni zostało'; end if;
  if not exists (select 1 from public.czeslaw_zgloszenia where odpowiedz = 'mlodsze') then raise exception 'FAIL 5c: zgłoszenie młodsze niż 90 dni usunięte'; end if;
  n := n + 3;

  -- 6. usunięcie z listy testerów odbiera rolę; dziennik kosztów przyjmuje tryb testera i dalej odrzuca nieznany
  delete from public.czeslaw_testerzy where user_id = u1;
  perform set_config('request.jwt.claims', json_build_object('sub', u1, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  if public.czeslaw_moja_rola() is distinct from 'brak' then raise exception 'FAIL 6a: rola po usunięciu z listy'; end if;
  if public.czeslaw_zglos('ogolny', 'mozg', 'p', 'o') is distinct from 'odmowa' then raise exception 'FAIL 6b: zapis po usunięciu z listy'; end if;
  reset role;
  select pg_get_constraintdef(oid) into d from pg_constraint where conrelid = 'public.ai_usage_log'::regclass and conname = 'ai_usage_log_mode_check';
  if d is null or position('''czeslaw_tester''' in d) = 0 or position('''czeslaw''' in d) = 0 or position('''coach_brief''' in d) = 0 then raise exception 'FAIL 6c: tryby dziennika'; end if;
  insert into public.ai_usage_log (athlete_id, mode, tokens_in, tokens_out, model) values (u1, 'czeslaw_tester', 1, 1, 'm');
  begin insert into public.ai_usage_log (athlete_id, mode, tokens_in, tokens_out, model) values (u1, 'czeslaw_inny', 1, 1, 'm'); raise exception 'FAIL 6d: nieznany tryb przyjęty'; exception when check_violation then null; end;
  if (select prosecdef from pg_proc where oid = 'public.czeslaw_zglos(text, text, text, text, text, text)'::regprocedure) is distinct from true then raise exception 'FAIL 6e: funkcja zgłoszenia bez uprawnień właściciela'; end if;
  select coalesce(array_to_string(proconfig, ','), '') into d from pg_proc where oid = 'public.czeslaw_zglos(text, text, text, text, text, text)'::regprocedure;
  if d is null or d not like 'search_path=%' or position('public' in d) > 0 then raise exception 'FAIL 6f: search_path funkcji zgłoszenia'; end if;
  n := n + 6;

  raise exception 'TESTY TESTERA CZESLAWA ZIELONE: % asercji (transakcja wycofana)', n;
end $T$;
