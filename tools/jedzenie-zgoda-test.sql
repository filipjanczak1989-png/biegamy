-- Jedzenie, zgoda zawodnika na wgląd trenera: test migracji 20261260 (runner: tools/jedzenie-zgoda-test.sh), jedna transakcja, zawsze wycofana.
create or replace function pg_temp.zakladam(p_ok boolean, p_opis text) returns void language plpgsql as $f$
begin
  if p_ok is not true then raise exception 'FAIL %', p_opis; end if;
  perform set_config('test.n', (coalesce(nullif(current_setting('test.n', true), ''), '0')::int + 1)::text, true);
end $f$;
create or replace function pg_temp.jako(p_uid uuid) returns void language plpgsql as $f$
begin
  if p_uid is null then
    perform set_config('request.jwt.claims', '', true);
    execute 'set local role anon';
  else
    perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
  end if;
end $f$;
create or replace function pg_temp.wartosc(p_uid uuid, p_sql text) returns text language plpgsql as $f$
declare w text;
begin
  perform pg_temp.jako(p_uid);
  begin execute p_sql into w; w := coalesce(w, 'NULL');
  exception when others then w := 'ERR ' || sqlstate || ' ' || sqlerrm; end;
  execute 'reset role';
  return w;
end $f$;
create or replace function pg_temp.serwis(p_sql text) returns text language plpgsql as $f$
declare w text;
begin
  perform set_config('request.jwt.claims', json_build_object('role', 'service_role')::text, true);
  execute 'set local role service_role';
  begin execute p_sql into w; w := coalesce(w, 'NULL');
  exception when others then w := 'ERR ' || sqlstate || ' ' || sqlerrm; end;
  execute 'reset role';
  return w;
end $f$;

do $T$
declare
  v_nowy uuid; v_f1 boolean; v_f2 boolean; a_ath uuid; a_uid uuid; c_uid uuid; o_uid uuid; b_uid uuid; w text; wycofane boolean := current_setting('test.wycofane', true) = '1';
  q_prof text; q_posil text; q_waga_f text; q_waga_k text; q_zgody text; q_wel_kol text; q_wel_ok text;
begin
  select a.id, a.user_id, a.coach_id into a_ath, a_uid, c_uid from public.athletes a
    where a.user_id is not null and a.coach_id is not null and a.coach_id <> a.user_id order by a.created_at limit 1;
  if a_ath is null then raise exception 'FAIL 0: brak zawodnika z trenerem'; end if;
  select u.id into o_uid from auth.users u where u.id not in (a_uid, c_uid) and not exists (select 1 from public.athletes z where z.user_id = a_uid and z.coach_id = u.id)
    order by (exists (select 1 from public.athletes z where z.coach_id = u.id)) desc, u.created_at limit 1;
  select u.id into b_uid from auth.users u where u.id not in (a_uid, c_uid, o_uid) and exists (select 1 from public.athletes z where z.user_id = u.id) limit 1;
  if o_uid is null or b_uid is null then raise exception 'FAIL 0: potrzebne konta: obcy trener i inny zawodnik'; end if;

  if to_regprocedure('public.jedzenie_zgody_trenera(uuid)') is null then
    if wycofane then
      /* stan po WYCOFANIU: dostęp ma być taki jak przed migracją (trener czyta bez zgody, wellness z tabelowym SELECT), nic nie zostaje */
      insert into public.nutrition_profiles (athlete_id, goal) values (a_uid, 'maintain') on conflict (athlete_id) do nothing;
      insert into public.nutrition_meals (athlete_id, name, kcal) values (a_uid, 'posilek testowy', 100);
      insert into public.wellness (athlete_id, date, hrv, weight) values (a_ath, date '2000-01-01', 55, 70.5)
        on conflict (athlete_id, date) do update set hrv = 55, weight = 70.5;
      perform pg_temp.zakladam(pg_temp.wartosc(c_uid, format('select count(*)::text from public.nutrition_profiles where athlete_id = %L', a_uid)) = '1', 'po wycofaniu trener znów czyta profil');
      perform pg_temp.zakladam(pg_temp.wartosc(c_uid, format('select count(*)::text from public.nutrition_meals where athlete_id = %L and name = %L', a_uid, 'posilek testowy')) = '1', 'po wycofaniu trener znów czyta posiłki');
      perform pg_temp.zakladam(pg_temp.wartosc(c_uid, format('select weight::text from public.wellness where athlete_id = %L and date = date %L', a_ath, '2000-01-01')) = '70.50', 'po wycofaniu trener znów czyta wellness.weight');
      perform pg_temp.zakladam(pg_temp.wartosc(a_uid, format('select weight::text from public.wellness where athlete_id = %L and date = date %L', a_ath, '2000-01-01')) = '70.50', 'po wycofaniu właściciel czyta wellness.weight');
      perform pg_temp.zakladam(pg_temp.wartosc(o_uid, format('select count(*)::text from public.nutrition_profiles where athlete_id = %L', a_uid)) = '0'
        and pg_temp.wartosc(b_uid, format('select count(*)::text from public.nutrition_meals where athlete_id = %L', a_uid)) = '0', 'po wycofaniu obcy trener i inny zawodnik dalej nic');
      perform pg_temp.zakladam(pg_temp.wartosc(null, format('select count(*)::text from public.nutrition_profiles where athlete_id = %L', a_uid)) in ('0') or pg_temp.wartosc(null, format('select count(*)::text from public.nutrition_profiles where athlete_id = %L', a_uid)) like 'ERR%', 'po wycofaniu anon dalej nic');
      perform pg_temp.zakladam(has_table_privilege('authenticated', 'public.wellness', 'SELECT') and not has_table_privilege('anon', 'public.wellness', 'SELECT'), 'po wycofaniu tabelowe SELECT na wellness dla authenticated, anon bez');
      perform pg_temp.zakladam(not exists (select 1 from pg_attribute x where x.attrelid = 'public.wellness'::regclass and x.attnum > 0 and not x.attisdropped and x.attacl is not null), 'po wycofaniu brak grantów kolumnowych na wellness (stan sprzed migracji)');
      perform pg_temp.zakladam((select p.roles = array['public']::name[] from pg_policies p where p.tablename = 'nutrition_profiles' and p.policyname = 'coach_reads_athletes_profile')
        and (select p.roles = array['public']::name[] from pg_policies p where p.tablename = 'nutrition_meals' and p.policyname = 'coach_reads_athletes_meals'), 'po wycofaniu polityki trenera wróciły do roli public');
      perform pg_temp.zakladam(not exists (select 1 from information_schema.columns where table_name = 'nutrition_profiles' and column_name like 'udostepnia%')
        and not exists (select 1 from pg_trigger t where t.tgname = 'athletes_zeruj_zgody_jedzenia')
        and to_regprocedure('public.wellness_waga(uuid,date)') is null and to_regprocedure('public.jedzenie_trener_ma_zgode(uuid,text)') is null, 'po wycofaniu flagi, wyzwalacz i funkcje zgody znikły');
      raise exception 'FAIL 0: po wycofaniu nie ma funkcji zgody (oczekiwane); dostęp wrócił do stanu sprzed migracji, asercji: %', current_setting('test.n');
    end if;
    raise exception 'FAIL 0: brak funkcji jedzenie_zgody_trenera (bez wdrożenia: JZGODA_Z_MIGRACJA=1)';
  end if;

  insert into public.nutrition_profiles (athlete_id) select u.id from auth.users u where not exists (select 1 from public.nutrition_profiles p where p.athlete_id = u.id) limit 1
    returning athlete_id, udostepnia_trenerowi_posilki, udostepnia_trenerowi_wage into v_nowy, v_f1, v_f2;
  if v_nowy is null then raise exception 'FAIL 0: brak konta bez profilu do sprawdzenia wartości domyślnych'; end if;
  perform pg_temp.zakladam(v_f1 is false and v_f2 is false, 'nowy profil: obie flagi domyślnie wyłączone');
  insert into public.nutrition_profiles (athlete_id, goal) values (a_uid, 'maintain')
    on conflict (athlete_id) do update set udostepnia_trenerowi_posilki = false, udostepnia_trenerowi_wage = false;
  insert into public.nutrition_meals (athlete_id, name, kcal) values (a_uid, 'posilek testowy', 100);
  insert into public.wellness (athlete_id, date, hrv, weight) values (a_ath, date '2000-01-01', 55, 70.5)
    on conflict (athlete_id, date) do update set hrv = 55, weight = 70.5;

  q_prof := format('select count(*)::text from public.nutrition_profiles where athlete_id = %L', a_uid);
  q_posil := format('select count(*)::text from public.nutrition_meals where athlete_id = %L and name = %L', a_uid, 'posilek testowy');
  q_waga_f := format('select count(*)::text from public.wellness_waga(%L)', a_ath);
  q_waga_k := format('select coalesce(max(weight)::text, %L) from public.wellness_waga(%L)', 'brak', a_ath);
  q_zgody := format('select public.jedzenie_zgody_trenera(%L)::text', a_ath);
  q_wel_kol := format('select weight::text from public.wellness where athlete_id = %L and date = date %L', a_ath, '2000-01-01');
  q_wel_ok := format('select count(*)::text from public.wellness where athlete_id = %L and date = date %L and hrv = 55', a_ath, '2000-01-01');

  /* 1. domyślnie obie flagi wyłączone; trener, obcy trener, inny zawodnik i anon nic */
  perform pg_temp.zakladam((select not udostepnia_trenerowi_posilki and not udostepnia_trenerowi_wage from public.nutrition_profiles where athlete_id = a_uid), 'flagi domyślnie wyłączone');
  perform pg_temp.zakladam(pg_temp.wartosc(c_uid, q_prof) = '0', 'trener bez zgody: profil 0 wierszy');
  perform pg_temp.zakladam(pg_temp.wartosc(c_uid, q_posil) = '0', 'trener bez zgody: posiłki 0 wierszy');
  perform pg_temp.zakladam(pg_temp.wartosc(c_uid, q_waga_f) = '0', 'trener bez zgody: waga z zegarka 0 wierszy');
  perform pg_temp.zakladam(pg_temp.wartosc(c_uid, q_zgody) = '{"waga": false, "posilki": false}', 'trener widzi stan zgód: brak, było: ' || pg_temp.wartosc(c_uid, q_zgody));
  perform pg_temp.zakladam(pg_temp.wartosc(c_uid, q_wel_kol) like 'ERR%', 'trener nie czyta kolumny weight z tabeli wellness');
  perform pg_temp.zakladam(pg_temp.wartosc(c_uid, q_wel_ok) = '1', 'trener nadal czyta pozostałe pola wellness (hrv)');
  perform pg_temp.zakladam(pg_temp.wartosc(a_uid, q_prof) = '1', 'właściciel czyta swój profil');
  perform pg_temp.zakladam(pg_temp.wartosc(a_uid, q_posil) = '1', 'właściciel czyta swoje posiłki');
  perform pg_temp.zakladam(pg_temp.wartosc(a_uid, q_waga_k) = '70.50', 'właściciel czyta wagę z zegarka przez funkcję, było: ' || pg_temp.wartosc(a_uid, q_waga_k));
  perform pg_temp.zakladam(pg_temp.wartosc(a_uid, q_wel_ok) = '1', 'właściciel czyta swoje wellness');
  perform pg_temp.zakladam(pg_temp.serwis(q_wel_kol) = '70.50', 'service_role czyta wellness.weight dalej');
  perform pg_temp.zakladam(pg_temp.wartosc(c_uid, format('with u as (update public.nutrition_profiles set udostepnia_trenerowi_wage = true where athlete_id = %L returning 1) select count(*)::text from u', a_uid)) in ('0') or pg_temp.wartosc(c_uid, 'select 1') is null, 'trener nie przestawi cudzej flagi');
  perform pg_temp.zakladam((select not udostepnia_trenerowi_wage from public.nutrition_profiles where athlete_id = a_uid), 'flaga po próbie trenera nadal wyłączona');
  foreach w in array array['o', 'b', 'anon'] loop
    declare u uuid := case w when 'o' then o_uid when 'b' then b_uid else null end;
    begin
      perform pg_temp.zakladam(pg_temp.wartosc(u, q_prof) in ('0') or pg_temp.wartosc(u, q_prof) like 'ERR%', w || ': profil nic');
      perform pg_temp.zakladam(pg_temp.wartosc(u, q_posil) in ('0') or pg_temp.wartosc(u, q_posil) like 'ERR%', w || ': posiłki nic');
      perform pg_temp.zakladam(pg_temp.wartosc(u, q_waga_f) in ('0') or pg_temp.wartosc(u, q_waga_f) like 'ERR%', w || ': waga z zegarka nic');
      perform pg_temp.zakladam(pg_temp.wartosc(u, q_zgody) in ('NULL') or pg_temp.wartosc(u, q_zgody) like 'ERR%', w || ': stan zgód nic');
    end;
  end loop;

  /* 2. zgoda na posiłki */
  perform pg_temp.zakladam(pg_temp.wartosc(a_uid, format('with u as (update public.nutrition_profiles set udostepnia_trenerowi_posilki = true where athlete_id = %L returning 1) select count(*)::text from u', a_uid)) = '1', 'właściciel włącza zgodę na posiłki');
  perform pg_temp.zakladam(pg_temp.wartosc(c_uid, q_posil) = '1', 'trener po zgodzie na posiłki: dostaje posiłki');
  perform pg_temp.zakladam(pg_temp.wartosc(c_uid, q_prof) = '0', 'zgoda na posiłki nie otwiera profilu');
  perform pg_temp.zakladam(pg_temp.wartosc(c_uid, q_waga_f) = '0', 'zgoda na posiłki nie otwiera wagi z zegarka');
  perform pg_temp.zakladam(pg_temp.wartosc(c_uid, q_zgody) = '{"waga": false, "posilki": true}', 'stan zgód: posiłki');
  perform pg_temp.zakladam(pg_temp.wartosc(o_uid, q_posil) = '0', 'obcy trener nadal 0 posiłków');
  perform pg_temp.zakladam(pg_temp.wartosc(b_uid, q_posil) = '0', 'inny zawodnik nadal 0 posiłków');

  /* 3. zgoda na wagę (posiłki wyłączone) */
  perform pg_temp.zakladam(pg_temp.wartosc(a_uid, format('with u as (update public.nutrition_profiles set udostepnia_trenerowi_posilki = false, udostepnia_trenerowi_wage = true where athlete_id = %L returning 1) select count(*)::text from u', a_uid)) = '1', 'właściciel włącza zgodę na wagę, wyłącza posiłki');
  perform pg_temp.zakladam(pg_temp.wartosc(c_uid, q_prof) = '1', 'trener po zgodzie na wagę: dostaje profil');
  perform pg_temp.zakladam(pg_temp.wartosc(c_uid, q_waga_k) = '70.50', 'trener po zgodzie na wagę: dostaje wagę z zegarka');
  perform pg_temp.zakladam(pg_temp.wartosc(c_uid, q_posil) = '0', 'zgoda na wagę nie otwiera posiłków');
  perform pg_temp.zakladam(pg_temp.wartosc(c_uid, q_wel_kol) like 'ERR%', 'trener nadal nie czyta kolumny weight wprost');
  perform pg_temp.zakladam(pg_temp.wartosc(c_uid, q_zgody) = '{"waga": true, "posilki": false}', 'stan zgód: waga');
  perform pg_temp.zakladam(pg_temp.wartosc(o_uid, q_prof) = '0' and pg_temp.wartosc(o_uid, q_waga_f) = '0', 'obcy trener nadal 0 (profil, waga z zegarka)');
  perform pg_temp.zakladam(pg_temp.wartosc(b_uid, q_prof) = '0' and pg_temp.wartosc(b_uid, q_waga_f) = '0', 'inny zawodnik nadal 0 (profil, waga z zegarka)');

  /* 4. wyłączenie: znów 0 */
  perform pg_temp.zakladam(pg_temp.wartosc(a_uid, format('with u as (update public.nutrition_profiles set udostepnia_trenerowi_wage = false where athlete_id = %L returning 1) select count(*)::text from u', a_uid)) = '1', 'właściciel wyłącza zgodę');
  perform pg_temp.zakladam(pg_temp.wartosc(c_uid, q_prof) = '0' and pg_temp.wartosc(c_uid, q_posil) = '0' and pg_temp.wartosc(c_uid, q_waga_f) = '0', 'po wyłączeniu trener znów dostaje 0');
  perform pg_temp.zakladam(pg_temp.wartosc(a_uid, q_prof) = '1' and pg_temp.wartosc(a_uid, q_posil) = '1', 'właściciel nadal widzi swoje');

  /* 5. zmiana trenera zeruje zgody */
  update public.nutrition_profiles set udostepnia_trenerowi_posilki = true, udostepnia_trenerowi_wage = true where athlete_id = a_uid;
  perform pg_temp.zakladam(pg_temp.wartosc(c_uid, q_prof) = '1' and pg_temp.wartosc(c_uid, q_posil) = '1', 'zgoda włączona: obecny trener widzi profil i posiłki');
  update public.athletes set coach_id = coach_id where id = a_ath;
  perform pg_temp.zakladam((select udostepnia_trenerowi_posilki and udostepnia_trenerowi_wage from public.nutrition_profiles where athlete_id = a_uid), 'aktualizacja bez zmiany trenera nie zeruje zgód');
  update public.athletes set coach_id = o_uid where id = a_ath;
  perform pg_temp.zakladam((select not udostepnia_trenerowi_posilki and not udostepnia_trenerowi_wage from public.nutrition_profiles where athlete_id = a_uid), 'zmiana trenera zeruje obie zgody');
  perform pg_temp.zakladam(pg_temp.wartosc(o_uid, q_prof) = '0' and pg_temp.wartosc(o_uid, q_posil) = '0' and pg_temp.wartosc(o_uid, q_waga_f) = '0', 'nowy trener po zmianie dostaje 0 (profil, posiłki, waga z zegarka)');
  perform pg_temp.zakladam(pg_temp.wartosc(c_uid, q_prof) = '0' and pg_temp.wartosc(c_uid, q_posil) = '0' and pg_temp.wartosc(c_uid, q_waga_f) = '0', 'stary trener po zmianie też 0');
  update public.nutrition_profiles set udostepnia_trenerowi_posilki = true where athlete_id = a_uid;
  perform pg_temp.zakladam(pg_temp.wartosc(o_uid, q_posil) = '1' and pg_temp.wartosc(c_uid, q_posil) = '0', 'zawodnik włącza zgodę nowemu trenerowi: widzi tylko on');
  update public.athletes set coach_id = null where id = a_ath;
  perform pg_temp.zakladam((select not udostepnia_trenerowi_posilki and not udostepnia_trenerowi_wage from public.nutrition_profiles where athlete_id = a_uid), 'odpięcie trenera (NULL) zeruje zgody');
  perform pg_temp.zakladam(pg_temp.wartosc(o_uid, q_posil) = '0' and pg_temp.wartosc(c_uid, q_posil) = '0', 'bez trenera nikt nie czyta posiłków');
  update public.athletes set coach_id = c_uid where id = a_ath;
  perform pg_temp.zakladam(has_function_privilege('authenticated', 'public.jedzenie_zeruj_zgody_przy_zmianie_trenera()', 'execute') is false and has_function_privilege('anon', 'public.jedzenie_zeruj_zgody_przy_zmianie_trenera()', 'execute') is false, 'wyzwalacz zerujący zgody niedostępny dla przeglądarki');

  perform pg_temp.zakladam(has_function_privilege('anon', 'public.jedzenie_zgody_trenera(uuid)', 'execute') is false, 'anon bez EXECUTE na jedzenie_zgody_trenera');
  perform pg_temp.zakladam(has_function_privilege('anon', 'public.wellness_waga(uuid,date)', 'execute') is false, 'anon bez EXECUTE na wellness_waga');
  perform pg_temp.zakladam(has_function_privilege('anon', 'public.jedzenie_trener_ma_zgode(uuid,text)', 'execute') is false, 'anon bez EXECUTE na jedzenie_trener_ma_zgode');
  perform set_config('test.wynik', format('TESTY ZGODY ZIELONE: %s asercji', current_setting('test.n')), true);
end $T$;
select current_setting('test.wynik') as wynik;
