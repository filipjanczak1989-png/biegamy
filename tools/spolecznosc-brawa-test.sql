-- Testy braw 20261247: jeden wpis w dzwonku na zdarzenie (push tylko przy pierwszym brawie), cofnięcia, lista osób i kto ją widzi.
-- Jedna transakcja, zawsze wycofana (runner: tools/spolecznosc-brawa-test.sh). Konta: pięć istniejących profili i jeden trener; w transakcji
-- dostają zmyślone imiona, trening i odznakę. Ich prawdziwe brawa i wpisy „brawa” w dzwonku znikają TYLKO w tej transakcji (prawdziwe brawo
-- innej osoby nie może wywrócić liczb testu).
-- Push: każdy INSERT do notifications dodaje żądanie do net.http_request_queue (wyzwalacz notifications_send_push); w wycofanej transakcji nic
-- nie wychodzi. Liczymy przyrost kolejki przy każdym brawie.
create or replace function pg_temp.sbr_jako(p_uid uuid, p_co text, p_klucz text) returns jsonb language plpgsql as $f$
declare r jsonb;
begin
  if p_uid is null then
    perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  else
    perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  end if;
  execute 'set local role authenticated';
  if p_co = 'brawo' then r := public.spolecznosc_brawo(p_klucz); else r := public.spolecznosc_brawa_osoby(p_klucz); end if;
  execute 'reset role';
  return r;
end $f$;
create or replace function pg_temp.sbr_kolejka() returns bigint language sql as $f$ select count(*) from net.http_request_queue $f$;
create or replace function pg_temp.sbr_imiona(r jsonb) returns text language sql as $f$
  select coalesce(string_agg(o->>'imie', ',' order by n), '') from jsonb_array_elements(coalesce(r->'osoby', '[]'::jsonb)) with ordinality as x(o, n)
$f$;

do $T$
declare
  n int := 0; ids uuid[]; uids uuid[];
  v uuid; a uuid; b uuid; c uuid; d uuid; v_u uuid; a_u uuid; b_u uuid; c_u uuid; d_u uuid; tr_u uuid; tr_id uuid;
  lg uuid; kt text; ko text; odz text; q0 bigint; r jsonb; nid uuid; nid2 uuid; t0 timestamptz; wiad text; ile int;
begin
  if to_regprocedure('public.spolecznosc_brawa_osoby(text)') is null or to_regprocedure('public.spolecznosc_brawa_powiadom(uuid, text, boolean)') is null then
    raise exception 'FAIL 0: brak spolecznosc_brawa_osoby/powiadom (bez wdrożenia: SBR_Z_MIGRACJA=1)';
  end if;
  select array_agg(id order by created_at), array_agg(user_id order by created_at) into ids, uids
    from (select x.id, x.user_id, x.created_at from public.athletes x where x.user_id is not null order by x.created_at limit 5) q;
  if coalesce(array_length(ids, 1), 0) < 5 then raise exception 'FAIL 0: za mało kont'; end if;
  v := ids[1]; a := ids[2]; b := ids[3]; c := ids[4]; d := ids[5];
  v_u := uids[1]; a_u := uids[2]; b_u := uids[3]; c_u := uids[4]; d_u := uids[5];
  select co.id, coalesce((to_jsonb(co)->>'user_id')::uuid, co.id) into tr_id, tr_u from public.coaches co
   where coalesce((to_jsonb(co)->>'user_id')::uuid, co.id) <> all (uids) order by co.id limit 1;
  if tr_id is null then raise exception 'FAIL 0: brak trenera'; end if;

  delete from public.spolecznosc_brawa where kto = any (ids) or komu = any (ids);
  delete from public.achievements where athlete_id = any (ids) and earned_at > now() - interval '8 days';   -- prawdziwe odznaki z tygodnia zmieniałyby liczbę w opisie
  delete from public.notifications where athlete_id = any (ids) and type = 'brawa';
  update public.athletes set is_public = true,  full_name = 'Widz Testowy'    where id = v;
  update public.athletes set is_public = true,  full_name = 'Autorka Testowa', coach_id = tr_id where id = a;
  update public.athletes set is_public = true,  full_name = 'Bartek Testowy'  where id = b;
  update public.athletes set is_public = false, full_name = 'Cichy Testowy'   where id = c;
  update public.athletes set is_public = true,  full_name = 'Dorota Testowa'  where id = d;
  insert into public.training_logs (athlete_id, distance_km, duration, training_type, logged_at, source)
  values (a, 8.21, '45:00', 'Wybieganie', now() - interval '2 seconds', 'manual') returning id into lg;
  kt := 't:' || lg::text;
  select x into odz from unnest(array['akcja-1km', '5_dni_ruchu', '50km_miesiaca', 'nowy_rekord', 'bez_skipa']) x
   where public.spolecznosc_odznaka_jawna(x) and not exists (select 1 from public.achievements ac where ac.athlete_id = a and ac.badge_id = x) limit 1;
  if odz is not null then
    insert into public.achievements (athlete_id, badge_id, earned_at) values (a, 'test_sbr_1', now() - interval '1 second');
    update public.achievements set badge_id = odz where athlete_id = a and badge_id = 'test_sbr_1';
    ko := 'o:' || a::text || ':' || to_char((now() at time zone 'Europe/Warsaw')::date, 'YYYY-MM-DD');
  end if;

  -- 1. pierwsze brawo: jeden wpis w dzwonku autora, jeden push, treść z imieniem i treningiem
  q0 := pg_temp.sbr_kolejka();
  r := pg_temp.sbr_jako(v_u, 'brawo', kt);
  if (r->>'moje')::boolean is distinct from true or (r->>'ile')::int is distinct from 1 then raise exception 'FAIL 1a: brawo nie weszło: %', r; end if;
  select count(*), min(id::text)::uuid, min(message), min(created_at) into ile, nid, wiad, t0 from public.notifications where athlete_id = a and type = 'brawa' and klucz = kt;
  if ile <> 1 then raise exception 'FAIL 1b: wpisów w dzwonku %', ile; end if;
  if wiad is distinct from 'Widz — brawa za Twój trening: Wybieganie 8,2 km' then raise exception 'FAIL 1c: treść %', wiad; end if;
  if pg_temp.sbr_kolejka() - q0 <> 1 then raise exception 'FAIL 1d: pushy przy pierwszym brawie: %', pg_temp.sbr_kolejka() - q0; end if;
  if (select from_athlete_id from public.notifications where id = nid) is distinct from v then raise exception 'FAIL 1e: od kogo'; end if;
  n := n + 5;

  -- 2. kolejne brawa: ten sam wpis, bez pusha, znów nieprzeczytany i na górze; osoba z profilem prywatnym w treści autora jest
  update public.notifications set read = true, created_at = now() - interval '1 hour' where id = nid;
  q0 := pg_temp.sbr_kolejka();
  r := pg_temp.sbr_jako(c_u, 'brawo', kt);
  select count(*), min(id::text)::uuid, min(message) into ile, nid2, wiad from public.notifications where athlete_id = a and type = 'brawa' and klucz = kt;
  if ile <> 1 or nid2 <> nid then raise exception 'FAIL 2a: drugie brawo dało nowy wpis (%)', ile; end if;
  if wiad is distinct from 'Cichy i Widz — brawa za Twój trening: Wybieganie 8,2 km' then raise exception 'FAIL 2b: treść %', wiad; end if;
  if (select read from public.notifications where id = nid) is distinct from false then raise exception 'FAIL 2c: wpis został przeczytany'; end if;
  if (select created_at from public.notifications where id = nid) < now() - interval '1 minute' then raise exception 'FAIL 2d: wpis nie wrócił na górę'; end if;
  r := pg_temp.sbr_jako(d_u, 'brawo', kt);
  select min(message) into wiad from public.notifications where id = nid;
  if wiad is distinct from 'Dorota i 2 inne osoby — brawa za Twój trening: Wybieganie 8,2 km' then raise exception 'FAIL 2e: treść %', wiad; end if;
  if pg_temp.sbr_kolejka() - q0 <> 0 then raise exception 'FAIL 2f: kolejne brawa wysłały push (%)', pg_temp.sbr_kolejka() - q0; end if;
  n := n + 6;

  -- 3. lista: autor widzi wszystkich (prywatny bez zdjęcia i linku), obcy i trener tylko publicznych + liczba ukrytych
  r := pg_temp.sbr_jako(a_u, 'osoby', kt);
  if pg_temp.sbr_imiona(r) is distinct from 'Dorota,Cichy,Widz' or (r->>'ile')::int <> 3 or (r->>'ukrytych')::int <> 0 then raise exception 'FAIL 3a: autor: %', r; end if;
  if (select count(*) from jsonb_array_elements(r->'osoby') o where o->>'imie' = 'Cichy' and o->>'id' is null and o->>'awatar' is null) <> 1 then raise exception 'FAIL 3b: prywatny u autora ze zdjęciem albo linkiem: %', r; end if;
  if (select o->>'id' from jsonb_array_elements(r->'osoby') o where o->>'imie' = 'Dorota') is distinct from d::text then raise exception 'FAIL 3c: publiczny bez linku'; end if;
  r := pg_temp.sbr_jako(b_u, 'osoby', kt);
  if pg_temp.sbr_imiona(r) is distinct from 'Dorota,Widz' or (r->>'ukrytych')::int <> 1 or (r->>'ile')::int <> 3 then raise exception 'FAIL 3d: obcy: %', r; end if;
  if r::text ~ 'Cichy' or r::text ~ c::text then raise exception 'FAIL 3e: obcy widzi osobę z profilem prywatnym'; end if;
  r := pg_temp.sbr_jako(tr_u, 'osoby', kt);
  if pg_temp.sbr_imiona(r) is distinct from 'Dorota,Widz' or (r->>'ukrytych')::int <> 1 or r::text ~ 'Cichy' then raise exception 'FAIL 3f: trener autora: %', r; end if;
  r := pg_temp.sbr_jako(c_u, 'osoby', kt);
  if pg_temp.sbr_imiona(r) is distinct from 'Dorota,Cichy,Widz' or (select count(*) from jsonb_array_elements(r->'osoby') o where (o->>'ja')::boolean) <> 1 then raise exception 'FAIL 3g: osoba prywatna nie widzi siebie: %', r; end if;
  if pg_temp.sbr_jako(null, 'osoby', kt) is not null then raise exception 'FAIL 3h: niezalogowany dostał listę'; end if;
  if has_function_privilege('anon', 'public.spolecznosc_brawa_osoby(text)', 'EXECUTE') then raise exception 'FAIL 3i: anon może wykonać listę'; end if;
  if has_function_privilege('authenticated', 'public.spolecznosc_brawa_powiadom(uuid, text, boolean)', 'EXECUTE') then raise exception 'FAIL 3j: przeglądarka może pisać powiadomienia'; end if;
  if pg_temp.sbr_jako(b_u, 'osoby', 't:' || gen_random_uuid()::text) is not null or pg_temp.sbr_jako(b_u, 'osoby', 'zly klucz') is not null then raise exception 'FAIL 3k: lista dla nieistniejącego zdarzenia'; end if;
  n := n + 11;

  -- 4. tablica dalej nie oddaje imion braw nikomu poza autorem (S-B3, 1.12)
  perform set_config('request.jwt.claims', json_build_object('sub', b_u, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  r := public.spolecznosc_tablica(null, null, 50, 'wszyscy');
  execute 'reset role';
  if r::text ~ '(Cichy|Dorota|Widz)' and exists (select 1 from jsonb_array_elements(r->'dla_ciebie') x where x->>'rodzaj' = 'brawa') then raise exception 'FAIL 4: obcy dostał imiona braw na tablicy'; end if;
  n := n + 1;

  -- 5. cofnięcia: treść bez tej osoby, bez pusha; przy zerze wpis znika
  q0 := pg_temp.sbr_kolejka();
  update public.notifications set read = true, created_at = now() - interval '1 hour' where id = nid;
  r := pg_temp.sbr_jako(v_u, 'brawo', kt);
  if (r->>'moje')::boolean is distinct from false then raise exception 'FAIL 5a: cofnięcie: %', r; end if;
  if (select read from public.notifications where id = nid) is distinct from true or (select created_at from public.notifications where id = nid) > now() - interval '59 minutes' then
    raise exception 'FAIL 5h: cofnięcie oznaczyło wpis jako nowy albo przeniosło go na górę'; end if;
  select min(message) into wiad from public.notifications where id = nid;
  if wiad is distinct from 'Dorota i Cichy — brawa za Twój trening: Wybieganie 8,2 km' then raise exception 'FAIL 5b: treść po cofnięciu %', wiad; end if;
  r := pg_temp.sbr_jako(b_u, 'osoby', kt);
  if pg_temp.sbr_imiona(r) is distinct from 'Dorota' or (r->>'ukrytych')::int <> 1 then raise exception 'FAIL 5c: lista po cofnięciu: %', r; end if;
  perform pg_temp.sbr_jako(c_u, 'brawo', kt);
  select min(message) into wiad from public.notifications where id = nid;
  if wiad is distinct from 'Dorota — brawa za Twój trening: Wybieganie 8,2 km' then raise exception 'FAIL 5d: treść %', wiad; end if;
  perform pg_temp.sbr_jako(d_u, 'brawo', kt);
  if exists (select 1 from public.notifications where athlete_id = a and type = 'brawa' and klucz = kt) then raise exception 'FAIL 5e: po cofnięciu wszystkich braw wpis został'; end if;
  if pg_temp.sbr_kolejka() - q0 <> 0 then raise exception 'FAIL 5f: cofnięcia wysłały push'; end if;
  r := pg_temp.sbr_jako(b_u, 'osoby', kt);
  if (r->>'ile')::int <> 0 or jsonb_array_length(r->'osoby') <> 0 then raise exception 'FAIL 5g: lista po cofnięciu wszystkich: %', r; end if;
  n := n + 8;

  -- 6. profil autora prywatny: brawa i lista niewidoczne dla nikogo (jak trening na tablicy)
  perform pg_temp.sbr_jako(b_u, 'brawo', kt);
  update public.athletes set is_public = false where id = a;
  if pg_temp.sbr_jako(b_u, 'osoby', kt) is not null or pg_temp.sbr_jako(a_u, 'osoby', kt) is not null then raise exception 'FAIL 6a: lista przy profilu prywatnym autora'; end if;
  if pg_temp.sbr_jako(d_u, 'brawo', kt)->>'blad' is distinct from 'brak' then raise exception 'FAIL 6b: brawo przy profilu prywatnym'; end if;
  update public.athletes set is_public = true where id = a;
  n := n + 2;

  -- 7. odznaki: osobny wpis z własną treścią
  if ko is not null then
    perform pg_temp.sbr_jako(v_u, 'brawo', ko);
    select min(message) into wiad from public.notifications where athlete_id = a and type = 'brawa' and klucz = ko;
    if wiad is distinct from 'Widz — brawa za Twoją nową odznakę' then raise exception 'FAIL 7a: treść za odznakę %', wiad; end if;
    if (select count(*) from public.notifications where athlete_id = a and type = 'brawa') <> 2 then raise exception 'FAIL 7b: wpisy osobno na zdarzenie'; end if;
    n := n + 2;
  end if;

  -- 8. błąd powiadomienia nie blokuje brawa (ograniczenie blokujące wpisy „brawa” tylko w tej transakcji)
  begin
    execute 'alter table public.notifications add constraint sbr_test_blokada check (type <> ''brawa'') not valid';
  exception when others then
    raise exception 'FAIL 8 (narzędzie): nie da się założyć blokady testowej: %', sqlerrm;
  end;
  r := pg_temp.sbr_jako(d_u, 'brawo', kt);
  if (r->>'moje')::boolean is distinct from true then raise exception 'FAIL 8a: błąd dzwonka zablokował brawo: %', r; end if;
  if not exists (select 1 from public.spolecznosc_brawa where kto = d and klucz = kt) then raise exception 'FAIL 8b: brawo nie zapisane'; end if;
  execute 'alter table public.notifications drop constraint sbr_test_blokada';
  n := n + 2;

  create temp table if not exists _sbr_wynik (wynik text) on commit drop;
  insert into _sbr_wynik values ('TESTY BRAW ZIELONE: ' || n || ' asercji');
end $T$;
select wynik from _sbr_wynik;
