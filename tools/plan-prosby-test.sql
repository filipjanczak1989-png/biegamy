-- Testy 20261274_plan_prosby.sql. Jedna transakcja, zawsze wycofana (runner: tools/plan-prosby-test.sh).
-- Konta (istniejące, nic nie zostaje po rollback): A z trenerem (C = konto logowania trenera), X bez związku z A ani z C.
-- Plan testowy w PRZYSZŁYM tygodniu konta A (prawdziwe wpisy A z tego tygodnia są na czas testu odsunięte; rollback je przywraca).
create or replace function pg_temp.jako(p_uid uuid) returns void language plpgsql as $f$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end $f$;
create or replace function pg_temp.pytaj(p_uid uuid, p_sql text) returns text language plpgsql as $f$
declare w text;
begin
  if p_uid is null then perform set_config('request.jwt.claims', '{"role":"anon"}', true); execute 'set local role anon'; else perform pg_temp.jako(p_uid); end if;
  begin execute p_sql into w; exception when others then w := 'BLAD ' || sqlstate; end;
  execute 'reset role';
  return coalesce(w, 'null');
end $f$;
create or replace function pg_temp.rpc(p_uid uuid, p_sql text) returns jsonb language plpgsql as $f$
declare w text := pg_temp.pytaj(p_uid, 'select (' || p_sql || ')::text');
begin
  if w like 'BLAD %' or w = 'null' then return jsonb_build_object('blad', w); end if;
  return w::jsonb;
end $f$;

do $T$
declare a uuid; a_u uuid; c_u uuid; x_u uuid; c_ath uuid; pon date; j jsonb; w text; n bigint; pid uuid; zm uuid; oczek_pow integer; pow_przed bigint;
        t1 uuid; t2 uuid; t3 uuid; t4 uuid; t5 uuid; t6 uuid; t7 uuid; t8 uuid; ts uuid; wlasny uuid; nu uuid; ids uuid[] := '{}'; i integer;
begin
  if to_regclass('public.plan_prosby') is null then raise exception 'FAIL 0: brak tabeli plan_prosby (bez wdrożenia: PP_Z_MIGRACJA=1)'; end if;
  select d.id, d.user_id, d.coach_id into a, a_u, c_u from public.athletes d where d.user_id is not null and d.coach_id is not null and d.coach_id <> d.user_id order by d.created_at limit 1;
  if a is null then raise exception 'FAIL 0: brak zawodnika z trenerem'; end if;
  select q.user_id into x_u from public.athletes q where q.user_id is not null and q.id <> a and q.user_id <> c_u and q.coach_id is distinct from c_u and q.coach_id is distinct from a_u order by q.created_at limit 1;
  if x_u is null then raise exception 'FAIL 0: brak obcego konta'; end if;
  select c.id into c_ath from public.athletes c where c.user_id = c_u order by c.created_at limit 1;
  oczek_pow := case when c_ath is null then 0 else 1 end;
  pon := (date_trunc('week', (now() at time zone 'Europe/Warsaw')::timestamp) + interval '7 days')::date;
  delete from public.trainings where athlete_id = a and date between pon and pon + 13;

  insert into public.trainings (athlete_id, coach_id, date, type, distance_km, duration_min, status, plan_source, steps) values (a, c_u, pon + 1, 'Interwały', 8, 50, 'planned', 'coach', '[{"x":1}]'::jsonb) returning id into t1;
  insert into public.trainings (athlete_id, coach_id, date, type, distance_km, duration_min, status, plan_source) values (a, c_u, pon + 2, 'Bieg spokojny', 12, 70, 'planned', 'coach') returning id into t2;
  insert into public.trainings (athlete_id, coach_id, date, type, distance_km, status, plan_source) values (a, c_u, pon + 3, 'Tempo', 10, 'planned', 'coach') returning id into t3;
  insert into public.trainings (athlete_id, coach_id, date, type, distance_km, status, plan_source) values (a, c_u, pon + 4, 'Długi', 20, 'planned', 'coach') returning id into t4;
  insert into public.trainings (athlete_id, coach_id, date, type, distance_km, status, plan_source) values (a, c_u, pon + 5, 'Bieg spokojny', 5, 'planned', 'coach') returning id into t5;
  insert into public.trainings (athlete_id, coach_id, date, type, status, plan_source) values (a, c_u, pon + 6, 'Odpoczynek', 'planned', 'coach') returning id into t6;
  insert into public.trainings (athlete_id, coach_id, date, type, distance_km, status, plan_source) values (a, c_u, pon + 8, 'Start', 10, 'planned', 'coach') returning id into ts;
  insert into public.trainings (athlete_id, coach_id, date, type, distance_km, status, plan_source) values (a, null, pon + 9, 'Bieg spokojny', 6, 'planned', 'generator') returning id into wlasny;
  select count(*) into pow_przed from public.notifications;

  -- ── dostęp ──
  j := pg_temp.rpc(null, format('public.plan_prosba_zloz(%L, ''pomin'', ''{}'', null)', t1));
  if j->>'blad' is distinct from 'BLAD 42501' then raise exception 'FAIL R1: anon wykonał funkcję (%)', j; end if;
  j := pg_temp.rpc(x_u, format('public.plan_prosba_zloz(%L, ''pomin'', ''{}'', null)', t1));
  if (j->>'ok')::boolean is not false then raise exception 'FAIL R2: obcy złożył prośbę na cudzy trening (%)', j; end if;
  w := pg_temp.pytaj(a_u, format('insert into public.plan_prosby (athlete_id, training_id, trener_user_id, rodzaj, trening) values (%L, %L, %L, ''pomin'', ''{}''::jsonb)', a, t1, c_u));
  if w is distinct from 'BLAD 42501' then raise exception 'FAIL R3: zawodnik zapisał prośbę wprost (%)', w; end if;
  w := pg_temp.pytaj(a_u, 'select public.plan__prosby_wygas(null)::text');
  if w is distinct from 'BLAD 42501' then raise exception 'FAIL R4: funkcja pomocnicza dostępna z przeglądarki (%)', w; end if;

  -- ── złożenie: reguły ──
  j := pg_temp.rpc(a_u, format('public.plan_prosba_zloz(%L, ''pomin'', ''{}'', null)', wlasny));
  if j->>'blokada' is distinct from 'nie_trenerski' then raise exception 'FAIL Z1: prośba na własny trening bez trenera (%)', j; end if;
  j := pg_temp.rpc(a_u, format('public.plan_prosba_zloz(%L, ''pomin'', ''{}'', null)', t6));
  if j->>'blokada' is distinct from 'odpoczynek' then raise exception 'FAIL Z2: prośba o dzień odpoczynku (%)', j; end if;
  j := pg_temp.rpc(a_u, format('public.plan_prosba_zloz(%L, ''pomin'', ''{}'', null)', ts));
  if j->>'blokada' is distinct from 'start' then raise exception 'FAIL Z3: prośba o start (%)', j; end if;
  j := pg_temp.rpc(a_u, format('public.plan_prosba_zloz(%L, ''skroc'', ''{"procent": 30}'', null)', t2));
  if j->>'blokada' is distinct from 'za_krotki' then raise exception 'FAIL Z4: skrócenie o 30%% (%)', j; end if;
  j := pg_temp.rpc(a_u, format('public.plan_prosba_zloz(%L, ''skroc'', ''{"procent": 50}'', null)', t5));
  if j->>'blokada' is distinct from 'za_krotki' then raise exception 'FAIL Z5: skrócenie 5 km o połowę poniżej minimum (%)', j; end if;
  j := pg_temp.rpc(a_u, format('public.plan_prosba_zloz(%L, ''spokojny'', ''{}'', null)', t2));
  if j->>'blokada' is distinct from 'juz_spokojny' then raise exception 'FAIL Z6: spokojny na spokojnym (%)', j; end if;
  j := pg_temp.rpc(a_u, format('public.plan_prosba_zloz(%L, ''przesun'', %L, null)', t1, jsonb_build_object('na', pon + 8)));
  if j->>'blokada' is distinct from 'inny_tydzien' then raise exception 'FAIL Z7: przesunięcie do innego tygodnia (%)', j; end if;
  j := pg_temp.rpc(a_u, format('public.plan_prosba_zloz(%L, ''przesun'', ''{}'', null)', t1));
  if j->>'blokada' is distinct from 'parametry' then raise exception 'FAIL Z8: przesunięcie bez dnia (%)', j; end if;
  j := pg_temp.rpc(a_u, format('public.plan_prosba_zloz(%L, ''cokolwiek'', ''{}'', null)', t1));
  if j->>'blokada' is distinct from 'rodzaj' then raise exception 'FAIL Z9: nieznany rodzaj (%)', j; end if;
  if (select count(*) from public.plan_prosby where athlete_id = a) <> 0 then raise exception 'FAIL Z10: odmowy zostawiły wiersze'; end if;

  -- ── prośba, powiadomienie, odczyt, limity ──
  j := pg_temp.rpc(a_u, format('public.plan_prosba_zloz(%L, ''przesun'', %L, ''  boli mnie wtorek  '')', t1, jsonb_build_object('na', pon + 2)));
  if (j->>'ok')::boolean is not true then raise exception 'FAIL Z11: poprawna prośba odrzucona (%)', j; end if;
  pid := (j->>'id')::uuid;
  if (select count(*) from public.notifications where type = 'prosba_zmiany' and klucz = 'prosba:' || pid::text and athlete_id = c_ath and from_athlete_id = a) is distinct from oczek_pow then
    raise exception 'FAIL Z12: powiadomienie trenera (oczekiwano %)', oczek_pow; end if;
  if (select count(*) from public.notifications where type = 'prosba_zmiany' and message like '%boli%') <> 0 then raise exception 'FAIL Z13: komentarz zawodnika w treści powiadomienia'; end if;
  if (select komentarz from public.plan_prosby where id = pid) is distinct from 'boli mnie wtorek' then raise exception 'FAIL Z14: komentarz nieprzycięty'; end if;
  j := pg_temp.rpc(a_u, format('public.plan_prosba_zloz(%L, ''pomin'', ''{}'', null)', t1));
  if j->>'blokada' is distinct from 'juz_jest' then raise exception 'FAIL Z15: druga prośba na ten sam trening (%)', j; end if;
  if pg_temp.pytaj(a_u, format('select count(*)::text from public.plan_prosby where athlete_id = %L', a))::int <> 1 then raise exception 'FAIL Z16: zawodnik nie czyta swojej prośby'; end if;
  if pg_temp.pytaj(c_u, format('select count(*)::text from public.plan_prosby where athlete_id = %L', a))::int <> 1 then raise exception 'FAIL Z17: trener nie czyta prośby podopiecznego'; end if;
  if pg_temp.pytaj(x_u, format('select count(*)::text from public.plan_prosby where athlete_id = %L', a))::int <> 0 then raise exception 'FAIL Z18: obcy czyta cudzą prośbę'; end if;
  if pg_temp.pytaj(null, 'select count(*)::text from public.plan_prosby') is distinct from 'BLAD 42501' then raise exception 'FAIL Z19: anon czyta prośby'; end if;
  w := pg_temp.pytaj(c_u, format('update public.plan_prosby set status = ''zaakceptowana'' where id = %L returning 1', pid));
  if w is distinct from 'BLAD 42501' then raise exception 'FAIL Z20: trener zmienił status wprost (%)', w; end if;

  -- limit 5 czekających (jedna już jest)
  for i in 1..4 loop
    insert into public.trainings (athlete_id, coach_id, date, type, distance_km, status, plan_source) values (a, c_u, pon + 7 + (i % 5), 'Bieg spokojny', 6, 'planned', 'coach') returning id into nu;
    ids := ids || nu;
    j := pg_temp.rpc(a_u, format('public.plan_prosba_zloz(%L, ''pomin'', ''{}'', null)', ids[i]));
    if (j->>'ok')::boolean is not true then raise exception 'FAIL L1: prośba % z limitu odrzucona (%)', i + 1, j; end if;
  end loop;
  insert into public.trainings (athlete_id, coach_id, date, type, distance_km, status, plan_source) values (a, c_u, pon + 12, 'Bieg spokojny', 6, 'planned', 'coach') returning id into t8;
  j := pg_temp.rpc(a_u, format('public.plan_prosba_zloz(%L, ''pomin'', ''{}'', null)', t8));
  if j->>'blokada' is distinct from 'limit_otwartych' then raise exception 'FAIL L2: szósta czekająca prośba (%)', j; end if;

  -- wycofanie
  j := pg_temp.rpc(x_u, format('public.plan_prosba_wycofaj(%L)', (select id from public.plan_prosby where training_id = ids[1])));
  if j->>'blokada' is distinct from 'brak' then raise exception 'FAIL W1: obcy wycofał cudzą prośbę (%)', j; end if;
  j := pg_temp.rpc(a_u, format('public.plan_prosba_wycofaj(%L)', (select id from public.plan_prosby where training_id = ids[1])));
  if (j->>'ok')::boolean is not true or (select status from public.plan_prosby where training_id = ids[1]) is distinct from 'wycofana' then raise exception 'FAIL W2: wycofanie (%)', j; end if;
  j := pg_temp.rpc(a_u, format('public.plan_prosba_wycofaj(%L)', (select id from public.plan_prosby where training_id = ids[1])));
  if j->>'blokada' is distinct from 'rozstrzygnieta' then raise exception 'FAIL W3: drugie wycofanie (%)', j; end if;

  -- ── rozstrzyganie: kto może ──
  j := pg_temp.rpc(a_u, format('public.plan_prosba_rozstrzygnij(%L, ''akceptuj'', null, true)', pid));
  if j->>'blokada' is distinct from 'brak' then raise exception 'FAIL D1: zawodnik rozstrzygnął własną prośbę (%)', j; end if;
  j := pg_temp.rpc(x_u, format('public.plan_prosba_rozstrzygnij(%L, ''akceptuj'', null, true)', pid));
  if j->>'blokada' is distinct from 'brak' then raise exception 'FAIL D2: obcy rozstrzygnął prośbę (%)', j; end if;
  j := pg_temp.rpc(null, format('public.plan_prosba_rozstrzygnij(%L, ''akceptuj'', null, true)', pid));
  if j->>'blad' is distinct from 'BLAD 42501' then raise exception 'FAIL D3: anon rozstrzygnął (%)', j; end if;
  j := pg_temp.rpc(c_u, format('public.plan_prosba_rozstrzygnij(%L, ''cokolwiek'', null, true)', pid));
  if j->>'blokada' is distinct from 'brak' then raise exception 'FAIL D4: nieznana decyzja (%)', j; end if;

  -- ── akceptacja przesunięcia: ostrzeżenie (interwały dzień przed biegiem… t1 wtorek→środa, t2 spokojny środa, t3 tempo czwartek: akcent_obok) ──
  j := pg_temp.rpc(c_u, format('public.plan_prosba_rozstrzygnij(%L, ''podglad'', null, false)', pid));
  if (j->>'ok')::boolean is not true or j->>'opis' not like 'przesunięcie „Interwały”%' then raise exception 'FAIL A1: podgląd (%)', j; end if;
  if (select date from public.trainings where id = t1) is distinct from pon + 1 then raise exception 'FAIL A2: podgląd zmienił plan'; end if;
  insert into public.trainings (athlete_id, coach_id, date, type, distance_km, status, plan_source) values (a, c_u, pon + 3, 'Progresja', 8, 'planned', 'coach') returning id into nu;
  -- teraz dzień docelowy (środa pon+2) sąsiaduje z czwartkowym tempem i progresją (pon+3): akcent obok akcentu
  j := pg_temp.rpc(c_u, format('public.plan_prosba_rozstrzygnij(%L, ''akceptuj'', ''ok'', false)', pid));
  if (j->>'wymaga_potwierdzenia')::boolean is not true or (select date from public.trainings where id = t1) is distinct from pon + 1 or (select status from public.plan_prosby where id = pid) is distinct from 'czeka' then
    raise exception 'FAIL A3: ostrzeżenie bez drugiego potwierdzenia nic nie wstrzymało (%)', j; end if;
  j := pg_temp.rpc(c_u, format('public.plan_prosba_rozstrzygnij(%L, ''akceptuj'', ''dobrze'', true)', pid));
  if (j->>'ok')::boolean is not true or (select date from public.trainings where id = t1) is distinct from pon + 2 then raise exception 'FAIL A4: akceptacja przesunięcia (%)', j; end if;
  zm := (j->>'zmiana')::uuid;
  if not exists (select 1 from public.plan_zmiany z where z.id = zm and z.rodzaj = 'przesuniecie' and z.kto = c_u) then raise exception 'FAIL A5: brak wpisu historii'; end if;
  if (select status || '|' || coalesce(odpowiedz, '') || '|' || (zmiana_id = zm)::text from public.plan_prosby where id = pid) is distinct from 'zaakceptowana|dobrze|true' then raise exception 'FAIL A6: stan prośby po akceptacji'; end if;
  if (select count(*) from public.notifications where type = 'prosba_odpowiedz' and athlete_id = a and klucz = 'prosba-odp:' || pid::text) <> 1 then raise exception 'FAIL A7: powiadomienie zawodnika'; end if;
  j := pg_temp.rpc(c_u, format('public.plan_prosba_rozstrzygnij(%L, ''akceptuj'', null, true)', pid));
  if j->>'blokada' is distinct from 'rozstrzygnieta' then raise exception 'FAIL A8: druga akceptacja (%)', j; end if;
  j := pg_temp.rpc(c_u, format('public.plan_cofnij(%L)', zm));
  if (j->>'ok')::boolean is not true or (select date from public.trainings where id = t1) is distinct from pon + 1 then raise exception 'FAIL A9: cofnięcie przesunięcia (%)', j; end if;

  update public.plan_prosby set utworzono = now() - interval '2 days' where athlete_id = a and status <> 'czeka';

  -- ── skrócenie ──
  j := pg_temp.rpc(a_u, format('public.plan_prosba_zloz(%L, ''skroc'', ''{"procent": 25}'', null)', t2));
  pid := (j->>'id')::uuid;
  j := pg_temp.rpc(c_u, format('public.plan_prosba_rozstrzygnij(%L, ''akceptuj'', null, false)', pid));
  if (j->>'ok')::boolean is not true or (select distance_km from public.trainings where id = t2) is distinct from 9 or (select duration_min from public.trainings where id = t2) is distinct from 53 then
    raise exception 'FAIL S1: skrócenie 12 km o 25%% (%)', j; end if;
  j := pg_temp.rpc(a_u, format('public.plan_prosba_zloz(%L, ''skroc'', ''{"procent": 50}'', null)', t1));
  pid := (j->>'id')::uuid;
  j := pg_temp.rpc(c_u, format('public.plan_prosba_rozstrzygnij(%L, ''akceptuj'', null, false)', pid));
  if (select distance_km from public.trainings where id = t1) is distinct from 4 and (select distance_km from public.trainings where id = t1) <> 4.0 then raise exception 'FAIL S2: 8 km o połowę (%)', j; end if;
  if (select steps from public.trainings where id = t1) is not null then raise exception 'FAIL S3: rozpiska kroków została po skróceniu'; end if;

  -- ── zamiana na spokojny ──
  j := pg_temp.rpc(a_u, format('public.plan_prosba_zloz(%L, ''spokojny'', ''{}'', null)', t3));
  pid := (j->>'id')::uuid;
  j := pg_temp.rpc(c_u, format('public.plan_prosba_rozstrzygnij(%L, ''akceptuj'', null, false)', pid));
  if (j->>'ok')::boolean is not true or (select type from public.trainings where id = t3) is distinct from 'Bieg spokojny' or (select pace from public.trainings where id = t3) is not null then
    raise exception 'FAIL K1: zamiana na spokojny (%)', j; end if;

  -- ── pominięcie za zgodą: status excused, cofnięcie ──
  j := pg_temp.rpc(a_u, format('public.plan_prosba_zloz(%L, ''pomin'', ''{}'', ''przeziębienie'')', t4));
  pid := (j->>'id')::uuid;
  j := pg_temp.rpc(c_u, format('public.plan_prosba_rozstrzygnij(%L, ''akceptuj'', null, false)', pid));
  if (j->>'ok')::boolean is not true or (select status from public.trainings where id = t4) is distinct from 'excused' then raise exception 'FAIL P1: pominięcie za zgodą (%)', j; end if;
  zm := (j->>'zmiana')::uuid;
  j := pg_temp.rpc(c_u, format('public.plan_cofnij(%L)', zm));
  if (j->>'ok')::boolean is not true or (select status from public.trainings where id = t4) is distinct from 'planned' then raise exception 'FAIL P2: cofnięcie pominięcia (%)', j; end if;

  -- ── odrzucenie ──
  j := pg_temp.rpc(a_u, format('public.plan_prosba_zloz(%L, ''pomin'', ''{}'', null)', t4));
  pid := (j->>'id')::uuid;
  j := pg_temp.rpc(c_u, format('public.plan_prosba_rozstrzygnij(%L, ''odrzuc'', ''zrób to'', false)', pid));
  if (j->>'ok')::boolean is not true or (select status || '|' || odpowiedz from public.plan_prosby where id = pid) is distinct from 'odrzucona|zrób to' or (select status from public.trainings where id = t4) is distinct from 'planned' then
    raise exception 'FAIL O1: odrzucenie (%)', j; end if;

  -- ── nieaktualna: trener zmienił trening po prośbie ──
  j := pg_temp.rpc(a_u, format('public.plan_prosba_zloz(%L, ''pomin'', ''{}'', null)', t4));
  pid := (j->>'id')::uuid;
  update public.trainings set distance_km = 21 where id = t4;
  j := pg_temp.rpc(c_u, format('public.plan_prosba_rozstrzygnij(%L, ''akceptuj'', null, false)', pid));
  if j->>'blokada' is distinct from 'nieaktualna' or (select status from public.plan_prosby where id = pid) is distinct from 'nieaktualna' or (select status from public.trainings where id = t4) is distinct from 'planned' then
    raise exception 'FAIL N1: prośba o zmienionym treningu (%)', j; end if;

  -- ── wygasanie ──
  j := pg_temp.rpc(a_u, format('public.plan_prosba_zloz(%L, ''pomin'', ''{}'', null)', t4));
  pid := (j->>'id')::uuid;
  update public.plan_prosby set utworzono = now() - interval '15 days' where id = pid;
  j := pg_temp.rpc(a_u, 'public.plan_prosby_odswiez()');
  if (j->>'ok')::boolean is not true or (select status from public.plan_prosby where id = pid) is distinct from 'wygasla' then raise exception 'FAIL E1: wygasanie po 14 dniach (%)', j; end if;

  insert into public.plan_prosby (athlete_id, training_id, trener_user_id, rodzaj, trening, status, utworzono) select a, gen_random_uuid(), c_u, 'pomin', '{"date":"2999-01-01"}'::jsonb, 'wycofana', now() from generate_series(1, 10);
  j := pg_temp.rpc(a_u, format('public.plan_prosba_zloz(%L, ''pomin'', ''{}'', null)', t5));
  if j->>'blokada' is distinct from 'limit_dobowy' then raise exception 'FAIL L3: jedenasta próba w dobie (%)', j; end if;

  -- ── zmiany bezpośrednie zawodnika na treningu trenera ──
  j := pg_temp.rpc(a_u, format('public.plan_edytuj(%L, ''{"distance_km": 5}'', ''plan'')', t5));
  if j->>'blokada' is distinct from 'trenerski_prosba' then raise exception 'FAIL B1: zawodnik skrócił trening trenera wprost (%)', j; end if;
  j := pg_temp.rpc(a_u, format('public.plan_odpusc(%L, null, ''plan'')', t5));
  if j->>'blokada' is distinct from 'trenerski_prosba' then raise exception 'FAIL B2: zawodnik odpuścił trening trenera wprost (%)', j; end if;
  j := pg_temp.rpc(a_u, format('public.plan_przesun(%L, %L, ''plan'', true)', t5, pon + 4));
  if (j->>'ok')::boolean is not true then raise exception 'FAIL B3: przesunięcie w tygodniu przestało działać (%)', j; end if;
  j := pg_temp.rpc(a_u, format('public.plan_edytuj(%L, ''{"distance_km": 7}'', ''plan'')', wlasny));
  if (j->>'ok')::boolean is not true then raise exception 'FAIL B4: edycja własnego treningu bez trenera (%)', j; end if;
  j := pg_temp.rpc(c_u, format('public.plan_edytuj(%L, ''{"distance_km": 18}'', ''plan'')', t4));
  if (j->>'ok')::boolean is not true then raise exception 'FAIL B5: trener nie edytuje swojego treningu (%)', j; end if;

  -- ── status excused w tabeli i odrzucenie śmieci ──
  update public.trainings set status = 'excused' where id = t5;
  update public.trainings set status = 'planned' where id = t5;
  begin update public.trainings set status = 'cokolwiek' where id = t5; raise exception 'FAIL C1: ograniczenie statusu przepuściło śmieć';
  exception when check_violation then null; end;

  -- ── kasowanie konta ──
  if (select position('plan_prosby' in prosrc) from pg_proc where pronamespace = 'public'::regnamespace and proname = 'delete_my_account') = 0 then raise exception 'FAIL X1: delete_my_account nie kasuje próśb'; end if;
  if (select count(*) from pg_policies where tablename = 'plan_prosby' and cmd <> 'SELECT') <> 0 then raise exception 'FAIL X2: polityka zapisu na plan_prosby'; end if;
  if has_table_privilege('anon', 'public.plan_prosby', 'select') or has_table_privilege('authenticated', 'public.plan_prosby', 'insert') or has_table_privilege('authenticated', 'public.plan_prosby', 'update') or has_table_privilege('authenticated', 'public.plan_prosby', 'delete') then
    raise exception 'FAIL X3: granty tabeli próśb'; end if;

end $T$;

create temp table _pp_wynik on commit drop as select 'TESTY PROSB ZIELONE: ok'::text as komunikat;
select komunikat from _pp_wynik;
