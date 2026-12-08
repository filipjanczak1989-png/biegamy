-- Forma: test migracji 20261258 (runner: tools/forma-test.sh), jedna transakcja, zawsze wycofana. Pomocniki jak w teście moderacji.
create or replace function pg_temp.zakladam(p_ok boolean, p_opis text) returns void language plpgsql as $f$
begin
  if p_ok is not true then raise exception 'FAIL %', p_opis; end if;
  perform set_config('test.n', (coalesce(nullif(current_setting('test.n', true), ''), '0')::int + 1)::text, true);
end $f$;
create or replace function pg_temp.jako(p_uid uuid) returns void language plpgsql as $f$
begin
  if p_uid is null then execute 'set local role anon';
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
  exception when others then w := 'ERR ' || sqlstate || '|' || sqlerrm; end;
  execute 'reset role';
  return w;
end $f$;
create or replace function pg_temp.forma(p_uid uuid, p_cel uuid) returns text language plpgsql as $f$
begin
  return pg_temp.wartosc(p_uid, format('select public.forma_statystyki(%L)::text', p_cel));
end $f$;
/* suma_biegowa sprzed 20261258, przepisana z produkcji (8.12): wzorzec do porównania wyników */
create or replace function pg_temp.suma_przed(p_athlete_id uuid, p_od timestamptz, p_do timestamptz)
returns table(suma numeric, ile integer, najdluzszy numeric, sekundy bigint) language sql stable as $f$
  select coalesce(sum(t.distance_km), 0)::numeric, count(*)::integer, coalesce(max(t.distance_km), 0)::numeric,
    coalesce(sum(
      case when t.duration ~ '^[0-9]+:[0-9]{2}(:[0-9]{2})?$' then
        case when length(t.duration) - length(replace(t.duration, ':', '')) = 2
             then split_part(t.duration, ':', 1)::bigint * 3600 + split_part(t.duration, ':', 2)::bigint * 60 + split_part(t.duration, ':', 3)::bigint
             else split_part(t.duration, ':', 1)::bigint * 60 + split_part(t.duration, ':', 2)::bigint
        end
      else 0 end), 0)::bigint
  from public.training_logs t
  where t.athlete_id = p_athlete_id and t.logged_at >= p_od and t.logged_at < p_do and t.distance_km > 0
    and coalesce(t.training_type, '') not like '\_\_badge\_\_%' and public.is_run_type(t.training_type);
$f$;
create temp table _fw (id uuid, lok timestamp, km numeric, bieg boolean, inne boolean, liczy boolean) on commit drop;
/* wpis testowy: p_lok w czasie warszawskim; bieg / inne / liczy = oczekiwana klasyfikacja zapisana ręcznie, nie z is_run_type */
create or replace function pg_temp.wst(p_ath uuid, p_typ text, p_km numeric, p_czas text, p_el integer, p_hr integer, p_lok timestamp,
                                       p_bieg boolean, p_inne boolean, p_liczy boolean) returns uuid language plpgsql as $f$
declare v uuid;
begin
  insert into public.training_logs (athlete_id, distance_km, duration, training_type, elevation_gain, heart_rate, logged_at, source, created_at)
  values (p_ath, p_km, p_czas, p_typ, p_el, p_hr, p_lok at time zone 'Europe/Warsaw', 'manual', now()) returning id into v;
  insert into _fw values (v, p_lok, p_km, p_bieg, p_inne, p_liczy);
  return v;
end $f$;

do $T$
declare
  us uuid[]; a uuid; a_u uuid; c_u uuid; x uuid; x_u uuid; w text; j jsonb; jx jsonb; jc jsonb; n bigint; m bigint;
  teraz timestamp := now() at time zone 'Europe/Warsaw'; w0 timestamp; m0 timestamp; y0 timestamp; pol timestamp;
  t11 uuid; r1 uuid; r2 uuid; ok boolean;
begin
  if current_setting('test.wycofane', true) = '1' then
    raise exception 'FAIL 0: (oczekiwane po wycofaniu) forma_statystyki: %, forma_czas_s: %, suma_biegowa jak przed: %',
      case when to_regprocedure('public.forma_statystyki(uuid)') is null then 'brak' else 'JEST' end,
      case when to_regprocedure('public.forma_czas_s(text)') is null then 'brak' else 'JEST' end,
      case when md5(replace((select p.prosrc from pg_proc p where p.oid = 'public.suma_biegowa(uuid,timestamptz,timestamptz)'::regprocedure), chr(13), '')) = current_setting('test.suma_przed', true) then 'tak' else 'NIE' end;
  end if;
  if to_regprocedure('public.forma_statystyki(uuid)') is null then raise exception 'FAIL 0: brak funkcji forma_statystyki(uuid) (bez wdrożenia: FORMA_Z_MIGRACJA=1)'; end if;

  -- P: wspólny parser czasu (reguła suma_biegowa)
  perform pg_temp.zakladam(public.forma_czas_s('30:00') = 1800 and public.forma_czas_s('5:07') = 307 and public.forma_czas_s('1:05:30') = 3930
                           and public.forma_czas_s('100:00:00') = 360000, 'P1: m:ss i h:mm:ss');
  perform pg_temp.zakladam(public.forma_czas_s('105') is null and public.forma_czas_s('') is null and public.forma_czas_s(null) is null
                           and public.forma_czas_s('01:19:5') is null and public.forma_czas_s('31:0') is null and public.forma_czas_s('1:2:3:4') is null
                           and public.forma_czas_s(' 30:00') is null and public.forma_czas_s('30:00 ') is null, 'P2: inny zapis = null');

  -- S: suma_biegowa po zmianie daje to samo co przed, na wszystkich kontach z treningami, w każdym miesiącu i w całości
  select count(*), count(*) filter (where s.nowa is distinct from s.stara) into n, m
    from (select (select row(q.*)::text from public.suma_biegowa(k.athlete_id, o.od, o.do_) q) as nowa,
                 (select row(q.*)::text from pg_temp.suma_przed(k.athlete_id, o.od, o.do_) q) as stara
            from (select distinct athlete_id from public.training_logs) k
           cross join lateral (select g as od, g + interval '1 month' as do_ from generate_series(timestamptz '2025-07-01', now(), interval '1 month') g
                               union all select '-infinity'::timestamptz, 'infinity'::timestamptz) o) s;
  perform pg_temp.zakladam(n > 1000 and m = 0, 'S1: suma_biegowa po zmianie różni się od wersji sprzed (' || m || ' z ' || n || ')');
  select count(*) into n from (select distinct athlete_id from public.training_logs) k, public.suma_biegowa(k.athlete_id, '-infinity', 'infinity') q where q.sekundy > 0;
  perform pg_temp.zakladam(n > 10, 'S2: kontrola: suma_biegowa liczy czas u wielu kont (' || n || ')');

  -- U: uprawnienia
  perform pg_temp.zakladam(not has_function_privilege('anon', 'public.forma_statystyki(uuid)', 'EXECUTE')
                           and has_function_privilege('authenticated', 'public.forma_statystyki(uuid)', 'EXECUTE')
                           and has_function_privilege('service_role', 'public.forma_statystyki(uuid)', 'EXECUTE'), 'U1: forma_statystyki: anon nie, authenticated i service_role tak');
  perform pg_temp.zakladam(not has_function_privilege('anon', 'public.forma_czas_s(text)', 'EXECUTE')
                           and not has_function_privilege('authenticated', 'public.forma_czas_s(text)', 'EXECUTE'), 'U2: forma_czas_s bez przeglądarki');
  perform pg_temp.zakladam(not has_function_privilege('anon', 'public.suma_biegowa(uuid,timestamptz,timestamptz)', 'EXECUTE')
                           and not has_function_privilege('authenticated', 'public.suma_biegowa(uuid,timestamptz,timestamptz)', 'EXECUTE')
                           and has_function_privilege('service_role', 'public.suma_biegowa(uuid,timestamptz,timestamptz)', 'EXECUTE'), 'U3: suma_biegowa: uprawnienia bez zmian');
  perform pg_temp.zakladam((select p.prosecdef and p.provolatile = 's' and array_to_string(p.proconfig, ',') ~ 'search_path=""' and array_to_string(p.proconfig, ',') ~ 'jit=off'
                              from pg_proc p where p.oid = 'public.forma_statystyki(uuid)'::regprocedure), 'U4: security definer, stable, pusty search_path, jit off');

  -- konta: A (cel), C (trener A), X (obcy)
  select c.id into c_u from public.coaches c order by c.id limit 1;
  select array_agg(q.user_id order by q.created_at) into us
    from (select distinct on (d.user_id) d.user_id, d.created_at from public.athletes d
           where d.user_id is not null and d.user_id is distinct from c_u order by d.user_id, d.created_at) q;
  if c_u is null or coalesce(array_length(us, 1), 0) < 2 then raise exception 'FAIL 0: potrzebny trener i 2 konta z user_id'; end if;
  a_u := us[1]; x_u := us[2];
  select id into a from public.athletes where user_id = a_u order by created_at limit 1;
  select id into x from public.athletes where user_id = x_u order by created_at limit 1;
  update public.athletes set coach_id = c_u, is_public = true, hr_public = false where id = a;
  update public.athletes set coach_id = null where user_id = x_u and coach_id is not null;
  update public.athletes set coach_id = null where user_id = c_u and coach_id = x_u;
  delete from public.blokady where (blokujacy_id = a and zablokowany_id = x) or (blokujacy_id = x and zablokowany_id = a);
  delete from public.training_logs where athlete_id in (a, x);

  -- D: dane A; czasy w Warszawie względem bieżącego tygodnia
  w0 := date_trunc('week', teraz); m0 := date_trunc('month', teraz); y0 := date_trunc('year', teraz);
  pol := w0 + (teraz - w0) / 2;
  perform pg_temp.wst(a, 'Spokojny', 10, '50:00', 100, 150, pol, true, false, true);
  perform pg_temp.wst(a, 'Spacer', 5, '1:00:00', null, null, pol, false, true, true);
  perform pg_temp.wst(a, 'Spokojny', null, '20:00', null, 140, pol, false, false, true);           -- bieg bez dystansu: tylko „treningi”
  perform pg_temp.wst(a, 'Regeneracja', 6, '105', null, null, pol, true, false, true);             -- czas „105” = brak czasu
  perform pg_temp.wst(a, 'Spokojny', 7, '35:00', null, null, teraz + interval '1 day', false, false, false);   -- przyszły: pominięty
  perform pg_temp.wst(a, 'Tempo', 12, '1:00:00', null, 160, w0 - interval '5 days' + interval '10 hours', true, false, true);
  perform pg_temp.wst(a, 'Rower', 30, '1:30:00', 300, null, w0 - interval '5 days' + interval '11 hours', false, true, true);   -- przewyższenie roweru nie liczy się do biegu
  perform pg_temp.wst(a, 'Odpoczynek', 5, '30:00', null, null, w0 - interval '5 days' + interval '12 hours', false, false, false);
  perform pg_temp.wst(a, '__badge__forma_test', 5, '30:00', null, null, w0 - interval '5 days' + interval '13 hours', false, false, false);
  perform pg_temp.wst(a, 'Spokojny', 3, '15:00', null, null, w0 - interval '7 days' + interval '30 minutes', true, false, true);  -- pn 00:30 w Warszawie: poprzedni tydzień
  perform pg_temp.wst(a, 'Spokojny', 4, '20:00', null, null, w0 - interval '7 days' - interval '30 minutes', true, false, true);  -- nd 23:30: dwa tygodnie temu
  perform pg_temp.wst(a, 'Wybieganie', 21.1, '1:45:30', 250, 250, w0 - interval '140 days' + interval '2 days 10 hours', true, false, true);  -- tętno 250 poza zakresem
  perform pg_temp.wst(a, 'Spokojny', 8, '40:00', null, null, w0 - interval '210 days' + interval '2 days 10 hours', true, false, true);       -- poza 26 tygodniami
  perform pg_temp.wst(a, 'Start', 42.2, '3:30:00', null, null, y0 - interval '2 months' + interval '10 days 10 hours', true, false, true);   -- zeszły rok
  perform pg_temp.wst(a, 'Interwały', 280, '5:00:00', null, null, w0 - interval '70 days' + interval '2 days 10 hours', true, false, true);  -- 64 s/km: nie „najdłuższy”
  perform pg_temp.wst(a, 'Start', 300, null, null, null, w0 - interval '105 days' + interval '2 days 10 hours', true, false, true);         -- ponad 100 km bez czasu
  t11 := pg_temp.wst(a, 'Start', 260, '30:00:00', null, null, w0 - interval '84 days' + interval '2 days 10 hours', true, false, true);    -- bieg dobowy: zostaje
  perform pg_temp.wst(a, 'Spokojny', 5, '25:00', null, null, y0 - interval '3 years' + interval '100 days 10 hours', true, false, true);   -- trzy lata temu: rok przerwy w „lata”

  -- O: okresy u właściciela
  j := pg_temp.forma(a_u, a)::jsonb;
  perform pg_temp.zakladam(j ->> 'poziom' = 'pelny' and (j ->> 'athlete_id')::uuid = a and (j ->> 'dzis')::date = teraz::date, 'O0: właściciel: poziom pełny, id, dziś (' || left(j::text, 120) || ')');
  perform pg_temp.zakladam(j -> 'tydzien' = jsonb_build_object('od', w0::date, 'treningi', 4, 'liczba', 2, 'km', 16, 'czas_s', 3000, 'czas_liczba', 1,
                           'przewyzszenie_m', 100, 'przewyzszenie_liczba', 1, 'inne_liczba', 1, 'inne_km', 5), 'O1: tydzień (' || (j -> 'tydzien')::text || ')');
  perform pg_temp.zakladam(j -> 'poprzedni_tydzien' = jsonb_build_object('od', (w0 - interval '7 days')::date, 'treningi', 3, 'liczba', 2, 'km', 15, 'czas_s', 4500, 'czas_liczba', 2,
                           'przewyzszenie_m', null, 'przewyzszenie_liczba', 0, 'inne_liczba', 1, 'inne_km', 30), 'O2: poprzedni tydzień (pn 00:30 w nim, nd 23:30 nie; bez odpoczynku i odznaki) (' || (j -> 'poprzedni_tydzien')::text || ')');
  perform pg_temp.zakladam(j -> 'calosc' = jsonb_build_object('od', (select min(lok)::date from _fw where liczy), 'treningi', 15, 'liczba', 12, 'km', 951.3, 'czas_s', 157530, 'czas_liczba', 10,
                           'przewyzszenie_m', 350, 'przewyzszenie_liczba', 2, 'inne_liczba', 2, 'inne_km', 35), 'O3: całość (' || (j -> 'calosc')::text || ')');
  perform pg_temp.zakladam((j -> 'miesiac' ->> 'km')::numeric = (select coalesce(sum(km), 0) from _fw where bieg and lok >= m0 and lok <= teraz)
                           and (j -> 'miesiac' ->> 'treningi')::int = (select count(*) from _fw where liczy and lok >= m0)
                           and (j -> 'miesiac' ->> 'od')::date = m0::date, 'O4: miesiąc (' || (j -> 'miesiac')::text || ')');
  perform pg_temp.zakladam((j -> 'rok' ->> 'km')::numeric = (select coalesce(sum(km), 0) from _fw where bieg and lok >= y0 and lok <= teraz)
                           and (j -> 'rok' ->> 'treningi')::int = (select count(*) from _fw where liczy and lok >= y0)
                           and (j -> 'rok' ->> 'inne_km')::numeric = (select coalesce(sum(km), 0) from _fw where inne and lok >= y0), 'O5: rok (' || (j -> 'rok')::text || ')');

  -- W: 26 tygodni, 12 miesięcy, lata
  perform pg_temp.zakladam(jsonb_array_length(j -> 'tygodnie') = 26 and (j -> 'tygodnie' -> 25 ->> 'od')::date = w0::date
                           and (select bool_and(extract(isodow from (e ->> 'od')::date) = 1) from jsonb_array_elements(j -> 'tygodnie') e)
                           and (select bool_and((j -> 'tygodnie' -> (i + 1) ->> 'od')::date - (j -> 'tygodnie' -> i ->> 'od')::date = 7) from generate_series(0, 24) i),
                           'W1: 26 poniedziałków co 7 dni, ostatni = bieżący (także przez zmianę czasu)');
  perform pg_temp.zakladam((j -> 'tygodnie' -> 25 ->> 'km')::numeric = 16 and (j -> 'tygodnie' -> 24 ->> 'km')::numeric = 15 and (j -> 'tygodnie' -> 23 ->> 'km')::numeric = 4
                           and (j -> 'tygodnie' -> 15 ->> 'km')::numeric = 280 and (j -> 'tygodnie' -> 13 ->> 'km')::numeric = 260 and (j -> 'tygodnie' -> 10 ->> 'km')::numeric = 300
                           and (j -> 'tygodnie' -> 5 ->> 'km')::numeric = 21.1 and (j -> 'tygodnie' -> 24 ->> 'inne_km')::numeric = 30
                           and (select sum((e ->> 'km')::numeric) from jsonb_array_elements(j -> 'tygodnie') e) = 896.1
                           and (j -> 'tygodnie' -> 0 ->> 'czas_s') is null and (j -> 'tygodnie' -> 0 ->> 'treningi')::int = 0, 'W2: km w tygodniach (' || (j -> 'tygodnie')::text || ')');
  perform pg_temp.zakladam(jsonb_array_length(j -> 'miesiace') = 12 and (j -> 'miesiace' -> 11 ->> 'od')::date = m0::date
                           and (select bool_and(extract(day from (e ->> 'od')::date) = 1) from jsonb_array_elements(j -> 'miesiace') e)
                           and (select sum((e ->> 'km')::numeric) from jsonb_array_elements(j -> 'miesiace') e) = (select coalesce(sum(km), 0) from _fw where bieg and lok >= m0 - interval '11 months' and lok <= teraz),
                           'W3: 12 miesięcy (' || (j -> 'miesiace')::text || ')');
  perform pg_temp.zakladam(jsonb_array_length(j -> 'lata') = extract(year from teraz)::int - (select extract(year from min(lok))::int from _fw where liczy) + 1
                           and (j -> 'lata' -> -1 ->> 'od')::date = y0::date
                           and (select sum((e ->> 'km')::numeric) from jsonb_array_elements(j -> 'lata') e) = 951.3
                           and (select sum((e ->> 'treningi')::int) from jsonb_array_elements(j -> 'lata') e) = 15, 'W4: lata (' || (j -> 'lata')::text || ')');
  perform pg_temp.zakladam(jsonb_array_length(j -> 'lata') >= 4 and (j -> 'lata' -> 1 ->> 'treningi')::int = 0 and (j -> 'lata' -> 1 ->> 'km')::numeric = 0
                           and (j -> 'lata' -> 1 ->> 'od')::date = (y0 - interval '2 years')::date, 'W5: rok bez treningów zostaje w „lata” jako zero');

  -- N: najdłuższy bieg (F4), seria, tętno, typy
  perform pg_temp.zakladam(j -> 'najdluzszy_bieg' = jsonb_build_object('km', 260, 'data', (w0 - interval '84 days' + interval '2 days 10 hours')::date, 'czas_s', 108000, 'typ', 'start')
                           and (j -> 'prywatne' ->> 'najdluzszy_bieg_id')::uuid = t11, 'N1: najdłuższy = bieg dobowy 260 km (bez 280 km w 64 s/km i 300 km bez czasu) (' || (j -> 'najdluzszy_bieg')::text || ')');
  perform pg_temp.zakladam((j ->> 'seria_tygodni')::int = 3, 'N2: seria 3 tygodnie (' || (j ->> 'seria_tygodni') || ')');
  perform pg_temp.zakladam(j -> 'prywatne' -> 'tetno' -> 'tydzien' = '{"sr": 150, "liczba": 1}'::jsonb and j -> 'prywatne' -> 'tetno' -> 'poprzedni_tydzien' = '{"sr": 160, "liczba": 1}'::jsonb
                           and j -> 'prywatne' -> 'tetno' -> 'calosc' = '{"sr": 155, "liczba": 2}'::jsonb, 'N3: tętno biegów 30–230 (bez 250 i bez biegu bez dystansu) (' || (j -> 'prywatne' -> 'tetno')::text || ')');
  perform pg_temp.zakladam((select sum((e ->> 'liczba')::int) from jsonb_array_elements(j -> 'prywatne' -> 'typy_rok') e) = (j -> 'rok' ->> 'treningi')::int
                           and not exists (select 1 from jsonb_array_elements(j -> 'prywatne' -> 'typy_rok') e where e ->> 'typ' in ('odpoczynek', '__badge__forma_test')), 'N4: typy w roku = treningi roku, bez odpoczynku i odznak');

  -- A: dostęp
  jc := pg_temp.forma(c_u, a)::jsonb;
  perform pg_temp.zakladam(jc = j, 'A1: trener widzi to samo co właściciel');
  jx := pg_temp.forma(x_u, a)::jsonb;
  perform pg_temp.zakladam(jx ->> 'poziom' = 'publiczny' and jx -> 'prywatne' = 'null'::jsonb and (jx - 'poziom' - 'prywatne') = (j - 'poziom' - 'prywatne')
                           and jx::text !~ 'najdluzszy_bieg_id|tetno|typy_rok', 'A2: obcy przy profilu publicznym: te same pola publiczne, bez prywatnych (' || left(jx::text, 120) || ')');
  update public.athletes set hr_public = true where id = a;
  perform pg_temp.zakladam(pg_temp.forma(x_u, a)::jsonb -> 'prywatne' = 'null'::jsonb, 'A3: hr_public nie otwiera tętna w Formie');
  update public.athletes set is_public = false where id = a;
  perform pg_temp.zakladam(pg_temp.forma(x_u, a) = 'NULL', 'A4: profil prywatny: obcy nic');
  perform pg_temp.zakladam(pg_temp.forma(a_u, a)::jsonb ->> 'poziom' = 'pelny' and pg_temp.forma(c_u, a)::jsonb ->> 'poziom' = 'pelny', 'A5: profil prywatny: właściciel i trener dalej pełny');
  update public.athletes set is_public = true where id = a;
  insert into public.blokady (blokujacy_id, zablokowany_id) values (a, x);
  perform pg_temp.zakladam(pg_temp.forma(x_u, a) = 'NULL', 'A6: A zablokował X: X nic');
  delete from public.blokady where blokujacy_id = a and zablokowany_id = x;
  insert into public.blokady (blokujacy_id, zablokowany_id) values (x, a);
  perform pg_temp.zakladam(pg_temp.forma(x_u, a) = 'NULL', 'A7: X zablokował A: X nic');
  delete from public.blokady where blokujacy_id = x and zablokowany_id = a;
  perform pg_temp.zakladam(pg_temp.forma(x_u, a)::jsonb ->> 'poziom' = 'publiczny', 'A8: po zdjęciu blokad X znów widzi pola publiczne');
  w := pg_temp.forma(null, a);
  perform pg_temp.zakladam(w like 'ERR 42501%', 'A9: anon bez dostępu (' || w || ')');
  perform set_config('request.jwt.claims', json_build_object('role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin perform public.forma_statystyki(a); w := 'przeszło'; exception when others then w := sqlerrm; end;
  execute 'reset role';
  perform pg_temp.zakladam(w like 'FORMA_NIEZALOGOWANY%', 'A10: rola authenticated bez konta: FORMA_NIEZALOGOWANY (' || w || ')');
  perform pg_temp.zakladam(pg_temp.forma(x_u, gen_random_uuid()) = 'NULL' and pg_temp.forma(x_u, null) = 'NULL', 'A11: nieistniejący profil i null: nic');
  w := pg_temp.wartosc(x_u, format('select count(*)::text from public.training_logs where athlete_id = %L and feel is not null', a));
  perform pg_temp.zakladam(w = '0', 'A12: kontrola: obcy dalej nie czyta tabeli treningów (' || w || ')');

  -- Z: profil bez treningów
  update public.athletes set is_public = true where id = x;
  j := pg_temp.forma(a_u, x)::jsonb;
  perform pg_temp.zakladam(j ->> 'poziom' = 'publiczny' and j -> 'calosc' = jsonb_build_object('od', null, 'treningi', 0, 'liczba', 0, 'km', 0, 'czas_s', null, 'czas_liczba', 0,
                           'przewyzszenie_m', null, 'przewyzszenie_liczba', 0, 'inne_liczba', 0, 'inne_km', 0)
                           and j -> 'lata' = '[]'::jsonb and jsonb_array_length(j -> 'tygodnie') = 26 and jsonb_array_length(j -> 'miesiace') = 12
                           and j -> 'najdluzszy_bieg' = 'null'::jsonb and (j ->> 'seria_tygodni')::int = 0, 'Z1: bez treningów: zera, null przy braku danych, puste lata (' || left(j::text, 200) || ')');

  -- G: granice F4 i seria bez bieżącego tygodnia
  delete from public.training_logs where athlete_id = a and distance_km in (280, 300, 260);
  r1 := pg_temp.wst(a, 'Spokojny', 60, '2:30:00', null, null, w0 - interval '35 days' + interval '2 days 10 hours', true, false, true);   -- równo 2:30/km: zostaje
  r2 := pg_temp.wst(a, 'Spokojny', 100, null, null, null, w0 - interval '42 days' + interval '2 days 10 hours', true, false, true);       -- 100 km bez czasu: zostaje
  perform pg_temp.wst(a, 'Spokojny', 100.5, null, null, null, w0 - interval '49 days' + interval '2 days 10 hours', true, false, true);   -- ponad 100 km bez czasu: nie
  perform pg_temp.zakladam((pg_temp.forma(a_u, a)::jsonb -> 'najdluzszy_bieg' ->> 'km')::numeric = 100, 'G1: 100 km bez czasu zostaje, 100,5 km bez czasu nie');
  delete from public.training_logs where id = r2;
  perform pg_temp.zakladam((pg_temp.forma(a_u, a)::jsonb -> 'najdluzszy_bieg' ->> 'km')::numeric = 60, 'G2: równo 2:30/km zostaje');
  update public.training_logs set duration = '2:29:59' where id = r1;
  perform pg_temp.zakladam((pg_temp.forma(a_u, a)::jsonb -> 'najdluzszy_bieg' ->> 'km')::numeric = 42.2, 'G3: szybciej niż 2:30/km wypada');
  delete from public.training_logs where athlete_id = a and logged_at >= w0 at time zone 'Europe/Warsaw' and logged_at <= now();
  j := pg_temp.forma(a_u, a)::jsonb;
  perform pg_temp.zakladam((j ->> 'seria_tygodni')::int = 2 and (j -> 'tydzien' ->> 'treningi')::int = 0 and (j -> 'tydzien' ->> 'km')::numeric = 0
                           and (j -> 'tydzien' ->> 'czas_s') is null, 'G4: pusty bieżący tydzień: seria liczona od poprzedniego (2), tydzień zerowy');

  raise notice 'ok';
  perform set_config('test.wynik', 'TESTY FORMY ZIELONE: ' || current_setting('test.n') || ' asercji (parser czasu, suma_biegowa bez zmian na całej bazie, uprawnienia, okresy w Warszawie, 26 tygodni, 12 miesięcy, lata, najdłuższy bieg F4, seria, tętno i typy tylko dla pełnego, trener, obcy, prywatny, blokady w obie strony, anon, bez treningów); transakcja wycofana', true);
end $T$;
select current_setting('test.wynik') as wynik;
