-- Testy 20261241_odznaki_straznik_sezonowych.sql. Jedna transakcja, zawsze wycofana (runner: tools/odznaki-sezonowe-test.sh).
-- CZĘŚĆ STAŁA (nie zależy od żywych danych): konto bez żadnego wpisu treningu; wpisy testowe dokładamy sami.
-- CZĘŚĆ „Z 1.12.2026” (dwa prawdziwe przypadki, każdy tylko gdy konto dalej spełnia warunek opisany przy nim; inaczej pominięty z notą w wyniku):
--   P: konto, które 1.12 wieczorem dostało fajerwerki, choinkę i płatek za prawdziwe treningi (ma być PRZYJĘTE),
--   O: konto, które 1.12 o 15:21 dostało odznaki sezonowe bez treningu w okresie (ma być ODRZUCONE).
create or replace function pg_temp.jako(p_uid uuid) returns void language plpgsql as $f$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end $f$;
-- wstawia odznaki jak strona (jedna paczka, konflikt pomijany) i oddaje to, co FAKTYCZNIE weszło, posortowane; błąd jako 'BLAD <kod>'
create or replace function pg_temp.paczka(p_uid uuid, p_ath uuid, p_kody text[]) returns text language plpgsql as $f$
declare w text;
begin
  perform pg_temp.jako(p_uid);
  begin
    with x as (insert into public.achievements (athlete_id, badge_id) select p_ath, k from unnest(p_kody) k on conflict (athlete_id, badge_id) do nothing returning badge_id)
    select coalesce(string_agg(badge_id, ',' order by badge_id), '') into w from x;
  exception when others then w := 'BLAD ' || sqlstate; end;
  execute 'reset role';
  return w;
end $f$;
create temp table _os_noty (nota text) on commit drop;

do $T$
declare z uuid; z_u uuid; p uuid; p_u uuid; o uuid; o_u uuid; w text; n bigint;
        SEZ constant text[] := array['swiateczny', 'nowy_rok', 'letnia_forma', 'zimowy_wojownik'];
begin
  if not exists (select 1 from pg_trigger where tgrelid = 'public.achievements'::regclass and tgname = 'achievements_sezonowe') then
    raise exception 'FAIL 0: brak wyzwalacza achievements_sezonowe (bez wdrożenia: OS_Z_MIGRACJA=1)'; end if;

  -- ── część stała: konto bez wpisów treningu ──
  select a.id, a.user_id into z, z_u from public.athletes a where a.user_id is not null and not exists (select 1 from public.training_logs l where l.athlete_id = a.id) order by a.created_at limit 1;
  if z is null then raise exception 'FAIL 0: brak konta bez wpisów treningu'; end if;
  delete from public.achievements where athlete_id = z;

  w := pg_temp.paczka(z_u, z, SEZ);
  if w is distinct from '' then raise exception 'FAIL S1: konto bez treningów dostało odznaki sezonowe (%)', w; end if;
  w := pg_temp.paczka(z_u, z, SEZ || array['pierwszy_krok_test_k1']);
  if w is distinct from 'pierwszy_krok_test_k1' then raise exception 'FAIL S2: paczka z odznaką sezonową i zwykłą: zwykła ma wejść, sezonowa nie, bez błędu (%)', w; end if;
  if (select count(*) from public.achievements where athlete_id = z) is distinct from 1 then raise exception 'FAIL S3: w bazie inna liczba odznak niż jedna zwykła'; end if;

  -- wpis techniczny odznaki w lipcu się nie liczy; trening w październiku nie daje żadnej sezonowej
  insert into public.training_logs (athlete_id, distance_km, duration, training_type, logged_at, source) values
    (z, 0, '00:00', '__badge__test_k1', timestamptz '2026-07-10 12:00 Europe/Warsaw', 'manual'),
    (z, 5, '25:00', 'Spokojny', timestamptz '2026-10-15 12:00 Europe/Warsaw', 'manual');
  w := pg_temp.paczka(z_u, z, SEZ);
  if w is distinct from '' then raise exception 'FAIL S4: wpis techniczny albo trening spoza okresów dał odznakę (%)', w; end if;

  -- lato
  insert into public.training_logs (athlete_id, distance_km, duration, training_type, logged_at, source) values (z, 5, '25:00', 'Spokojny', timestamptz '2026-07-10 12:00 Europe/Warsaw', 'manual');
  w := pg_temp.paczka(z_u, z, SEZ);
  if w is distinct from 'letnia_forma' then raise exception 'FAIL S5: trening w lipcu ma dać tylko letnią formę (%)', w; end if;
  -- 31 grudnia 23:30 czasu polskiego: zima tak, Nowy Rok nie, Święta nie (doba warszawska, nie UTC)
  insert into public.training_logs (athlete_id, distance_km, duration, training_type, logged_at, source) values (z, 5, '25:00', 'Spokojny', timestamptz '2025-12-31 23:30 Europe/Warsaw', 'manual');
  w := pg_temp.paczka(z_u, z, SEZ);
  if w is distinct from 'zimowy_wojownik' then raise exception 'FAIL S6: trening 31.12 o 23:30 ma dać tylko zimowego wojownika (%)', w; end if;
  -- 1 stycznia 00:30 czasu polskiego (31.12 23:30 UTC): Nowy Rok tak
  insert into public.training_logs (athlete_id, distance_km, duration, training_type, logged_at, source) values (z, 5, '25:00', 'Spokojny', timestamptz '2026-01-01 00:30 Europe/Warsaw', 'manual');
  w := pg_temp.paczka(z_u, z, SEZ);
  if w is distinct from 'nowy_rok' then raise exception 'FAIL S7: trening 1.01 o 00:30 czasu polskiego ma dać Nowy Rok (%)', w; end if;
  -- 23 grudnia i 27 grudnia to nie Święta; 26 grudnia tak
  insert into public.training_logs (athlete_id, distance_km, duration, training_type, logged_at, source) values
    (z, 5, '25:00', 'Spokojny', timestamptz '2025-12-23 12:00 Europe/Warsaw', 'manual'), (z, 5, '25:00', 'Spokojny', timestamptz '2025-12-27 00:10 Europe/Warsaw', 'manual');
  w := pg_temp.paczka(z_u, z, SEZ);
  if w is distinct from '' then raise exception 'FAIL S8: 23 i 27 grudnia dały odznakę świąteczną (%)', w; end if;
  insert into public.training_logs (athlete_id, distance_km, duration, training_type, logged_at, source) values (z, 5, '25:00', 'Spokojny', timestamptz '2025-12-26 23:50 Europe/Warsaw', 'manual');
  w := pg_temp.paczka(z_u, z, SEZ);
  if w is distinct from 'swiateczny' then raise exception 'FAIL S9: trening 26.12 ma dać odznakę świąteczną (%)', w; end if;
  if (select count(*) from public.achievements where athlete_id = z and badge_id = any (SEZ)) is distinct from 4 then raise exception 'FAIL S10: po czterech treningach w okresach konto ma mieć cztery odznaki sezonowe'; end if;
  w := pg_temp.paczka(z_u, z, SEZ);
  if w is distinct from '' then raise exception 'FAIL S11: druga taka sama paczka coś dopisała (%)', w; end if;

  -- skrypt serwisowy (nie przeglądarka) przechodzi obok strażnika: przywrócenie z kopii musi działać
  delete from public.achievements where athlete_id = z and badge_id = 'letnia_forma';
  delete from public.training_logs where athlete_id = z and logged_at = timestamptz '2026-07-10 12:00 Europe/Warsaw' and training_type = 'Spokojny';
  insert into public.achievements (athlete_id, badge_id) values (z, 'letnia_forma');
  if (select count(*) from public.achievements where athlete_id = z and badge_id = 'letnia_forma') is distinct from 1 then raise exception 'FAIL S12: zapis serwisowy zatrzymany przez strażnika'; end if;
  -- dotychczasowe wyzwalacze odznak dalej działają
  w := pg_temp.paczka(z_u, z, array['bieg-test-k1']);
  if w is distinct from '' then raise exception 'FAIL S13: odznaka chroniona przeszła z przeglądarki (%)', w; end if;

  -- ── przypadek P z 1.12.2026: konto z prawdziwymi treningami (fajerwerki przyznane 1.12 po 20:00) ──
  select ac.athlete_id, a.user_id into p, p_u from public.achievements ac join public.athletes a on a.id = ac.athlete_id
   where ac.badge_id = 'nowy_rok' and ac.earned_at >= timestamptz '2026-12-01 20:00 Europe/Warsaw' and ac.earned_at < timestamptz '2026-12-01 21:00 Europe/Warsaw' and a.user_id is not null limit 1;
  if p is null then insert into _os_noty values ('P pominięty: nie ma już konta z fajerwerkami z 1.12 wieczorem');
  else
    delete from public.achievements where athlete_id = p and badge_id = any (SEZ);
    w := pg_temp.paczka(p_u, p, array['swiateczny', 'nowy_rok', 'zimowy_wojownik']);
    if w is distinct from 'nowy_rok,swiateczny,zimowy_wojownik' then raise exception 'FAIL P1: konto z prawdziwymi treningami 25–26.12, 1.01 i zimą nie dostało trzech odznak (%)', w; end if;
    insert into _os_noty values ('P sprawdzony: trzy odznaki przyjęte');
  end if;

  -- ── przypadek O z 1.12.2026: konto z 15:21 (płatek przyznany o 15:21 bez treningu zimą) ──
  select ac.athlete_id, a.user_id into o, o_u from public.achievements ac join public.athletes a on a.id = ac.athlete_id
   where ac.badge_id = 'zimowy_wojownik' and ac.earned_at >= timestamptz '2026-12-01 15:21 Europe/Warsaw' and ac.earned_at < timestamptz '2026-12-01 15:22 Europe/Warsaw' and a.user_id is not null limit 1;
  select count(*) into n from public.training_logs l where l.athlete_id = o and l.training_type not like '\_\_badge\_\_%' and to_char(l.logged_at at time zone 'Europe/Warsaw', 'MM') in ('12', '01', '02');
  if o is null then insert into _os_noty values ('O pominięty: nie ma już konta z płatkiem z 15:21');
  elsif n > 0 then insert into _os_noty values ('O pominięty: konto ma już trening zimą (' || n || '), odznaka należałaby mu się uczciwie');
  else
    delete from public.achievements where athlete_id = o and badge_id = any (SEZ);
    w := pg_temp.paczka(o_u, o, array['swiateczny', 'zimowy_wojownik']);
    if w is distinct from '' then raise exception 'FAIL O1: konto bez treningu w okresie dostało odznaki sezonowe jak 1.12 o 15:21 (%)', w; end if;
    insert into _os_noty values ('O sprawdzony: obie odznaki odrzucone');
  end if;
end $T$;

create temp table _os_wynik on commit drop as select 'TESTY STRAZNIKA ODZNAK ZIELONE: 13 asercji stałych + przypadki z 1.12 (' || (select string_agg(nota, '; ') from _os_noty) || '); transakcja wycofana' komunikat;
select komunikat from _os_wynik;
