-- Testy 20261239_plan_zmiany.sql. Jedna transakcja, zawsze wycofana (runner: tools/plan-zmiany-test.sh).
-- Konta (istniejące, nic nie zostaje po rollback): A z trenerem (C = konto logowania trenera), X bez związku z A ani z C.
-- Plan testowy w PRZYSZŁYM tygodniu konta A (prawdziwe wpisy A z tego tygodnia i cele startowe są na czas testu odsunięte; rollback je przywraca).
create or replace function pg_temp.jako(p_uid uuid) returns void language plpgsql as $f$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end $f$;
-- wynik zapytania jako napis; błąd jako 'BLAD <kod>'; p_uid null = anon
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
declare a uuid; a_u uuid; c_u uuid; x_u uuid; c_ath uuid; pon date; j jsonb; w text; n bigint; pow_przed bigint; zm uuid; zm2 uuid;
        g1 uuid; g2 uuid; g3 uuid; g4 uuid; c1 uuid; st uuid; oczek_pow integer;
begin
  if to_regclass('public.plan_zmiany') is null then raise exception 'FAIL 0: brak tabeli plan_zmiany (bez wdrożenia: PZ_Z_MIGRACJA=1)'; end if;
  select d.id, d.user_id, d.coach_id into a, a_u, c_u from public.athletes d where d.user_id is not null and d.coach_id is not null and d.coach_id <> d.user_id order by d.created_at limit 1;
  if a is null then raise exception 'FAIL 0: brak zawodnika z trenerem'; end if;
  select q.user_id into x_u from public.athletes q where q.user_id is not null and q.id <> a and q.user_id <> c_u and q.coach_id is distinct from c_u and q.coach_id is distinct from a_u order by q.created_at limit 1;
  if x_u is null then raise exception 'FAIL 0: brak obcego konta'; end if;
  select c.id into c_ath from public.athletes c where c.user_id = c_u order by c.created_at limit 1;
  oczek_pow := case when c_ath is null then 0 else 1 end;
  pon := (date_trunc('week', (now() at time zone 'Europe/Warsaw')::timestamp) + interval '7 days')::date;
  delete from public.trainings where athlete_id = a and date between pon and pon + 6;
  update public.athletes set race_goals = null where id = a;

  insert into public.trainings (athlete_id, coach_id, date, type, distance_km, status, plan_source) values (a, null, pon + 2, 'Interwały', 8, 'planned', 'generator') returning id into g1;
  insert into public.trainings (athlete_id, coach_id, date, type, distance_km, status, plan_source) values (a, null, pon + 4, 'Tempo', 10, 'planned', 'generator') returning id into g2;
  insert into public.trainings (athlete_id, coach_id, date, type, status, plan_source) values (a, null, pon + 3, 'Odpoczynek', 'planned', 'generator') returning id into g3;
  insert into public.trainings (athlete_id, coach_id, date, type, distance_km, description, status, plan_source) values (a, null, pon + 5, 'Bieg spokojny', 6, 'luźno', 'planned', 'generator') returning id into g4;
  insert into public.trainings (athlete_id, coach_id, date, type, distance_km, description, status, plan_source) values (a, c_u, pon + 1, 'Wybieganie', 14, 'od trenera', 'planned', 'coach') returning id into c1;
  insert into public.trainings (athlete_id, coach_id, date, type, distance_km, status, plan_source) values (a, null, pon + 6, 'Start', 10, 'planned', 'generator') returning id into st;
  select count(*) into pow_przed from public.notifications;

  -- ── kto może ──
  j := pg_temp.rpc(x_u, format('public.plan_przesun_podglad(%L, %L)', g1, pon + 3));
  if j->>'blokada' is distinct from 'brak' then raise exception 'FAIL P1: obcy dostał podgląd cudzego treningu (%)', j; end if;
  j := pg_temp.rpc(x_u, format('public.plan_przesun(%L, %L, ''plan'', true)', g1, pon + 3));
  if j->>'blokada' is distinct from 'brak' then raise exception 'FAIL P2: obcy przesunął cudzy trening (%)', j; end if;
  j := pg_temp.rpc(null, format('public.plan_przesun(%L, %L, ''plan'', true)', g1, pon + 3));
  if j->>'blad' is distinct from 'BLAD 42501' then raise exception 'FAIL P3: anon wykonał funkcję (%)', j; end if;
  w := pg_temp.pytaj(a_u, format('select public.plan__rola(%L, null)', a));
  if w is distinct from 'BLAD 42501' then raise exception 'FAIL P4: funkcja pomocnicza dostępna z przeglądarki (%)', w; end if;

  -- ── przesunięcie z ostrzeżeniem i zamianą dnia odpoczynku ──
  j := pg_temp.rpc(a_u, format('public.plan_przesun_podglad(%L, %L)', g1, pon + 3));
  if (j->>'ok')::boolean is not true or j->'ostrzezenia' is distinct from '["akcent_obok"]'::jsonb or (j->>'potwierdz')::boolean is not true or (j->>'zamiana_odpoczynku')::boolean is not true then
    raise exception 'FAIL P5: podgląd interwałów na dzień przed tempem (%)', j; end if;
  j := pg_temp.rpc(a_u, format('public.plan_przesun(%L, %L, ''plan'')', g1, pon + 3));
  if (j->>'ok')::boolean is not false or (j->>'wymaga_potwierdzenia')::boolean is not true then raise exception 'FAIL P6: przesunięcie z ostrzeżeniem przeszło bez drugiego potwierdzenia (%)', j; end if;
  if (select date from public.trainings where id = g1) is distinct from pon + 2 or (select count(*) from public.plan_zmiany where athlete_id = a) is distinct from 0 then raise exception 'FAIL P7: odmowa coś zmieniła'; end if;
  j := pg_temp.rpc(a_u, format('public.plan_przesun(%L, %L, ''plan'', true)', g1, pon + 3));
  if (j->>'ok')::boolean is not true then raise exception 'FAIL P8: przesunięcie po potwierdzeniu (%)', j; end if;
  zm := (j->>'zmiana')::uuid;
  if (select date from public.trainings where id = g1) is distinct from pon + 3 or (select date from public.trainings where id = g3) is distinct from pon + 2 then raise exception 'FAIL P9: dzień treningu albo zamiana odpoczynku'; end if;
  if (select plan_source from public.trainings where id = g1) is distinct from 'generator' then raise exception 'FAIL P10: przesunięcie zmieniło pochodzenie treningu'; end if;
  select count(*) into n from public.plan_zmiany z where z.id = zm and z.rodzaj = 'przesuniecie' and z.zrodlo = 'plan' and z.kto = a_u and not z.trenerski and z.przed->>'date' = (pon + 2)::text and z.po->>'date' = (pon + 3)::text and z.cofnieto_at is null;
  if n is distinct from 1 then raise exception 'FAIL P11: wpis historii przesunięcia'; end if;
  if (select count(*) from public.notifications) is distinct from pow_przed then raise exception 'FAIL P12: przesunięcie własnego treningu wysłało powiadomienie'; end if;
  -- cofnięcie
  j := pg_temp.rpc(x_u, format('public.plan_cofnij(%L)', zm));
  if j->>'blokada' is distinct from 'brak' then raise exception 'FAIL P13: obcy cofnął cudzą zmianę (%)', j; end if;
  j := pg_temp.rpc(a_u, format('public.plan_cofnij(%L)', zm));
  if (j->>'ok')::boolean is not true or (select date from public.trainings where id = g1) is distinct from pon + 2 or (select date from public.trainings where id = g3) is distinct from pon + 3 then raise exception 'FAIL P14: cofnięcie przesunięcia (%)', j; end if;
  if (select cofnieto_at from public.plan_zmiany where id = zm) is null then raise exception 'FAIL P15: cofnięcie bez znacznika'; end if;
  j := pg_temp.rpc(a_u, format('public.plan_cofnij(%L)', zm));
  if j->>'blokada' is distinct from 'juz_cofniete' then raise exception 'FAIL P16: drugie cofnięcie (%)', j; end if;

  -- ── blokady ──
  j := pg_temp.rpc(a_u, format('public.plan_przesun(%L, %L, ''plan'', true)', g1, pon + 8));
  if j->>'blokada' is distinct from 'inny_tydzien' then raise exception 'FAIL P17: przesunięcie do innego tygodnia (%)', j; end if;
  j := pg_temp.rpc(a_u, format('public.plan_przesun(%L, %L, ''plan'', true)', g1, pon - 1));
  if j->>'blokada' is distinct from 'inny_tydzien' then raise exception 'FAIL P18: przesunięcie do poprzedniego tygodnia (%)', j; end if;
  j := pg_temp.rpc(a_u, format('public.plan_przesun(%L, %L, ''plan'', true)', g1, pon + 2));
  if j->>'blokada' is distinct from 'ten_sam_dzien' then raise exception 'FAIL P19: ten sam dzień (%)', j; end if;
  j := pg_temp.rpc(a_u, format('public.plan_przesun(%L, %L, ''plan'', true)', g4, pon + 6));
  if j->>'blokada' is distinct from 'dzien_startu' then raise exception 'FAIL P20: przesunięcie na dzień startu (%)', j; end if;
  j := pg_temp.rpc(a_u, format('public.plan_przesun(%L, %L, ''sms'', true)', g4, pon));
  if j->>'blokada' is distinct from 'zrodlo' then raise exception 'FAIL P21: nieznane źródło (%)', j; end if;
  j := pg_temp.rpc(a_u, format('public.plan_przesun_podglad(%L, %L)', g2, pon + 5));
  if j->'ostrzezenia' is distinct from '["dwa_treningi", "przed_startem"]'::jsonb or (j->>'potwierdz')::boolean is not true or (j->>'zamiana_odpoczynku')::boolean is not false then raise exception 'FAIL P22: tempo na dzień przed startem, obok innego treningu (%)', j; end if;
  j := pg_temp.rpc(a_u, format('public.plan_przesun_podglad(%L, %L)', g4, pon));
  if j->'ostrzezenia' is distinct from '[]'::jsonb or (j->>'potwierdz')::boolean is not false then raise exception 'FAIL P23: spokojny bieg na pusty dzień powinien być bez ostrzeżeń (%)', j; end if;
  update public.athletes set race_goals = '[{"name":"Bieg testowy","date":"' || (pon)::text || '"}]' where id = a;
  j := pg_temp.rpc(a_u, format('public.plan_przesun(%L, %L, ''plan'', true)', g4, pon));
  if j->>'blokada' is distinct from 'dzien_startu' then raise exception 'FAIL P24: dzień startu z celów startowych (%)', j; end if;
  update public.athletes set race_goals = 'to nie jest json' where id = a;
  j := pg_temp.rpc(a_u, format('public.plan_przesun_podglad(%L, %L)', g4, pon));
  if (j->>'ok')::boolean is not true then raise exception 'FAIL P25: zepsuty napis celów wywraca podgląd (%)', j; end if;
  update public.athletes set race_goals = null where id = a;

  -- ── trening od trenera: wprost dalej zamknięte, przez funkcję ze śladem i powiadomieniem ──
  w := pg_temp.pytaj(a_u, format('with u as (update public.trainings set date = %L where id = %L returning 1) select count(*)::text from u', pon, c1));
  if w is distinct from 'BLAD 42501' then raise exception 'FAIL P26: zawodnik zmienił dzień treningu trenera wprost (%)', w; end if;
  w := pg_temp.pytaj(a_u, format('with u as (update public.trainings set type = ''Tempo'' where id = %L returning 1) select count(*)::text from u', c1));
  if w is distinct from 'BLAD 42501' then raise exception 'FAIL P27: zawodnik zmienił rodzaj treningu trenera wprost (%)', w; end if;
  j := pg_temp.rpc(a_u, format('public.plan_przesun(%L, %L, ''dzis'', true)', c1, pon));
  if (j->>'ok')::boolean is not true or (select date from public.trainings where id = c1) is distinct from pon then raise exception 'FAIL P28: przesunięcie treningu trenera przez funkcję (%)', j; end if;
  zm := (j->>'zmiana')::uuid;
  if (select coach_id from public.trainings where id = c1) is distinct from c_u or (select plan_source from public.trainings where id = c1) is distinct from 'coach' then raise exception 'FAIL P29: przesunięcie zmieniło autora treningu'; end if;
  if not (select trenerski from public.plan_zmiany where id = zm) or (select zrodlo from public.plan_zmiany where id = zm) is distinct from 'dzis' then raise exception 'FAIL P30: wpis historii treningu trenera'; end if;
  select count(*) into n from public.notifications where athlete_id = c_ath and from_athlete_id = a and type = 'plan_zmiana' and message like '%Wybieganie%przesunięty z wtorek%na poniedziałek%' and read is false;
  if n is distinct from oczek_pow then raise exception 'FAIL P31: powiadomienie trenera o przesunięciu (jest %, ma być %)', n, oczek_pow; end if;
  -- trener cofa zmianę zawodnika
  j := pg_temp.rpc(c_u, format('public.plan_cofnij(%L)', zm));
  if (j->>'ok')::boolean is not true or (select date from public.trainings where id = c1) is distinct from pon + 1 then raise exception 'FAIL P32: trener nie cofnął przesunięcia swojego treningu (%)', j; end if;
  -- trener nie cofa zmian zawodnika w treningu z generatora
  j := pg_temp.rpc(a_u, format('public.plan_przesun(%L, %L, ''plan'', true)', g4, pon));
  zm2 := (j->>'zmiana')::uuid;
  j := pg_temp.rpc(c_u, format('public.plan_cofnij(%L)', zm2));
  if j->>'blokada' is distinct from 'brak' then raise exception 'FAIL P33: trener cofnął zmianę w treningu nie swoim (%)', j; end if;
  j := pg_temp.rpc(a_u, format('public.plan_cofnij(%L)', zm2));

  -- ── edycja ──
  j := pg_temp.rpc(a_u, format('public.plan_edytuj(%L, %L::jsonb)', g4, '{"distance_km": 7, "description": "spokojnie", "type": "Bieg spokojny"}'));
  if (j->>'ok')::boolean is not true then raise exception 'FAIL E1: edycja treningu z generatora (%)', j; end if;
  zm := (j->>'zmiana')::uuid;
  if (select przed from public.plan_zmiany where id = zm) is distinct from '{"distance_km": 6, "description": "luźno"}'::jsonb or (select po from public.plan_zmiany where id = zm) is distinct from '{"distance_km": 7, "description": "spokojnie"}'::jsonb then
    raise exception 'FAIL E2: historia edycji ma trzymać tylko zmienione pola (%)', (select przed::text || ' → ' || po::text from public.plan_zmiany where id = zm); end if;
  if (select plan_source from public.trainings where id = g4) is distinct from 'generator' or (select distance_km from public.trainings where id = g4) is distinct from 7 then raise exception 'FAIL E3: edycja nie zapisała albo zmieniła pochodzenie'; end if;
  j := pg_temp.rpc(a_u, format('public.plan_edytuj(%L, %L::jsonb)', g4, '{"distance_km": 7}'));
  if (j->>'bez_zmian')::boolean is not true or (select count(*) from public.plan_zmiany where training_id = g4 and rodzaj = 'edycja') is distinct from 1 then raise exception 'FAIL E4: edycja bez zmian dopisała historię (%)', j; end if;
  update public.trainings set distance_km = 9 where id = g4;
  j := pg_temp.rpc(a_u, format('public.plan_cofnij(%L)', zm));
  if j->>'blokada' is distinct from 'zmieniony' or (select distance_km from public.trainings where id = g4) is distinct from 9 then raise exception 'FAIL E5: cofnięcie nadpisało późniejszą zmianę (%)', j; end if;
  update public.trainings set distance_km = 7 where id = g4;
  j := pg_temp.rpc(a_u, format('public.plan_cofnij(%L)', zm));
  if (j->>'ok')::boolean is not true or (select distance_km::text || '|' || description from public.trainings where id = g4) is distinct from '6|luźno' then raise exception 'FAIL E6: cofnięcie edycji (%)', j; end if;
  foreach w in array array['{"athlete_id": "00000000-0000-4000-8000-000000000000"}', '{"coach_id": null}', '{"status": "done"}', '{"date": "2030-01-01"}', '{"plan_source": "coach"}', '{"id": "00000000-0000-4000-8000-000000000000"}'] loop
    j := pg_temp.rpc(a_u, format('public.plan_edytuj(%L, %L::jsonb)', g4, w));
    if j->>'blokada' is distinct from 'pole' then raise exception 'FAIL E7: edycja pola spoza listy % (%)', w, j; end if;
  end loop;
  foreach w in array array['{"distance_km": -1}', '{"distance_km": 900}', '{"type": ""}', '{"distance_km": "dużo"}', '{"duration_min": 99999}'] loop
    j := pg_temp.rpc(a_u, format('public.plan_edytuj(%L, %L::jsonb)', g4, w));
    if j->>'blokada' is distinct from 'wartosc' then raise exception 'FAIL E8: zła wartość % (%)', w, j; end if;
  end loop;
  -- trening trenera: zawodnik tylko km, czas, tempo, tętno; ze śladem i powiadomieniem
  foreach w in array array['{"type": "Tempo"}', '{"description": "inaczej"}', '{"steps": []}'] loop
    j := pg_temp.rpc(a_u, format('public.plan_edytuj(%L, %L::jsonb)', c1, w));
    if j->>'blokada' is distinct from 'pole' then raise exception 'FAIL E9: zawodnik zmienił w treningu trenera % (%)', w, j; end if;
  end loop;
  j := pg_temp.rpc(a_u, format('public.plan_edytuj(%L, %L::jsonb)', c1, '{"distance_km": 10}'));
  if (j->>'ok')::boolean is not true or (select distance_km from public.trainings where id = c1) is distinct from 10 then raise exception 'FAIL E10: zmiana km w treningu trenera (%)', j; end if;
  select count(*) into n from public.notifications where athlete_id = c_ath and from_athlete_id = a and type = 'plan_zmiana' and message like '%zmiana w treningu%Wybieganie%14 → 10 km%';
  if n is distinct from oczek_pow then raise exception 'FAIL E11: powiadomienie trenera o zmianie km (jest %, ma być %)', n, oczek_pow; end if;
  j := pg_temp.rpc(c_u, format('public.plan_cofnij(%L)', (j->>'zmiana')::uuid));
  if (j->>'ok')::boolean is not true or (select distance_km from public.trainings where id = c1) is distinct from 14 then raise exception 'FAIL E12: trener nie cofnął zmiany km (%)', j; end if;
  j := pg_temp.rpc(x_u, format('public.plan_edytuj(%L, %L::jsonb)', g4, '{"distance_km": 1}'));
  if j->>'blokada' is distinct from 'brak' then raise exception 'FAIL E13: obcy edytuje cudzy trening (%)', j; end if;

  -- ── odpuszczenie i usunięcie ──
  j := pg_temp.rpc(a_u, format('public.plan_usun(%L)', c1));
  if j->>'blokada' is distinct from 'trenerski' or not exists (select 1 from public.trainings where id = c1) then raise exception 'FAIL U1: zawodnik usunął trening trenera przez funkcję (%)', j; end if;
  w := pg_temp.pytaj(a_u, format('with u as (delete from public.trainings where id = %L returning 1) select count(*)::text from u', c1));
  if w is distinct from '0' or not exists (select 1 from public.trainings where id = c1) then raise exception 'FAIL U2: zawodnik usunął trening trenera wprost (%)', w; end if;
  j := pg_temp.rpc(a_u, format('public.plan_odpusc(%L, %L)', c1, 'przeziębienie'));
  if (j->>'ok')::boolean is not true or (select status from public.trainings where id = c1) is distinct from 'missed' then raise exception 'FAIL U3: odpuszczenie treningu trenera (%)', j; end if;
  zm := (j->>'zmiana')::uuid;
  select count(*) into n from public.notifications where athlete_id = c_ath and from_athlete_id = a and type = 'plan_zmiana' and message like '%Wybieganie%odpuszczony (przeziębienie)%';
  if n is distinct from oczek_pow then raise exception 'FAIL U4: powiadomienie o odpuszczeniu (jest %, ma być %)', n, oczek_pow; end if;
  j := pg_temp.rpc(a_u, format('public.plan_przesun(%L, %L, ''plan'', true)', c1, pon));
  if j->>'blokada' is distinct from 'nie_zaplanowany' then raise exception 'FAIL U5: przesunięcie odpuszczonego treningu (%)', j; end if;
  j := pg_temp.rpc(a_u, format('public.plan_cofnij(%L)', zm));
  if (j->>'ok')::boolean is not true or (select status from public.trainings where id = c1) is distinct from 'planned' then raise exception 'FAIL U6: cofnięcie odpuszczenia (%)', j; end if;
  j := pg_temp.rpc(a_u, format('public.plan_usun(%L)', g4));
  if (j->>'ok')::boolean is not true or exists (select 1 from public.trainings where id = g4) then raise exception 'FAIL U7: usunięcie treningu z generatora (%)', j; end if;
  zm := (j->>'zmiana')::uuid;
  if (select przed->>'description' || '|' || (przed->>'distance_km') || '|' || (przed->>'plan_source') from public.plan_zmiany where id = zm) is distinct from 'luźno|6|generator' then raise exception 'FAIL U8: historia usunięcia nie trzyma całego treningu'; end if;
  j := pg_temp.rpc(a_u, format('public.plan_cofnij(%L)', zm));
  if (j->>'ok')::boolean is not true or (select type || '|' || date::text || '|' || distance_km::text || '|' || plan_source || '|' || status from public.trainings where id = g4) is distinct from 'Bieg spokojny|' || (pon + 5)::text || '|6|generator|planned' then
    raise exception 'FAIL U9: cofnięcie usunięcia nie przywróciło treningu (%)', j; end if;
  w := pg_temp.pytaj(a_u, format('with u as (delete from public.trainings where id = %L returning 1) select count(*)::text from u', g2));
  if w is distinct from '1' then raise exception 'FAIL U10: zawodnik nie usuwa już wprost własnego treningu bez trenera (%)', w; end if;
  j := pg_temp.rpc(c_u, format('public.plan_usun(%L)', c1));
  if (j->>'ok')::boolean is not true then raise exception 'FAIL U11: trener nie usunął własnego treningu przez funkcję (%)', j; end if;

  -- ── historia: kto czyta, nikt nie pisze ──
  if pg_temp.pytaj(a_u, format('select count(*)::text from public.plan_zmiany where athlete_id = %L', a))::int < 8 then raise exception 'FAIL H1: właściciel nie czyta swojej historii'; end if;
  if pg_temp.pytaj(c_u, format('select count(*)::text from public.plan_zmiany where athlete_id = %L', a))::int < 8 then raise exception 'FAIL H2: trener nie czyta historii podopiecznego'; end if;
  w := pg_temp.pytaj(x_u, format('select count(*)::text from public.plan_zmiany where athlete_id = %L', a));
  if w is distinct from '0' then raise exception 'FAIL H3: obcy czyta historię (%)', w; end if;
  w := pg_temp.pytaj(null, 'select count(*)::text from public.plan_zmiany');
  if w is distinct from 'BLAD 42501' then raise exception 'FAIL H4: anon czyta historię (%)', w; end if;
  w := pg_temp.pytaj(a_u, format('with u as (insert into public.plan_zmiany (athlete_id, kto, rodzaj, zrodlo, trenerski, przed) values (%L, %L, ''edycja'', ''plan'', false, ''{}'') returning 1) select count(*)::text from u', a, a_u));
  if w is distinct from 'BLAD 42501' then raise exception 'FAIL H5: przeglądarka dopisała historię (%)', w; end if;
  w := pg_temp.pytaj(a_u, format('with u as (update public.plan_zmiany set cofnieto_at = null where athlete_id = %L returning 1) select count(*)::text from u', a));
  if w is distinct from 'BLAD 42501' then raise exception 'FAIL H6: przeglądarka zmieniła historię (%)', w; end if;
  if not public.plan_akcent(' Interwały ') or not public.plan_akcent('START') or public.plan_akcent('Wybieganie') or public.plan_akcent('Odpoczynek') or public.plan_akcent(null) then raise exception 'FAIL H7: lista mocnych treningów'; end if;
end $T$;

create temp table _pz_wynik on commit drop as select 'TESTY ZMIAN PLANU ZIELONE: 64 asercji (przesunięcie z ostrzeżeniami i zamianą odpoczynku, edycja, odpuszczenie, usunięcie, cofanie, trener, obcy, anon, historia); transakcja wycofana' komunikat;
select komunikat from _pz_wynik;
