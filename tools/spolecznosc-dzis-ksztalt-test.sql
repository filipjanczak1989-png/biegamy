-- Testy 20261240_spolecznosc_dzis_ksztalt.sql (MAPKI, T4c). Jedna transakcja, zawsze wycofana (runner: tools/spolecznosc-dzis-ksztalt-test.sh).
-- Konta (istniejące, nic nie zostaje po rollback): A — autor biegu, X — widz. Bieg A jest wstawiany z chwilą „minutę temu”, więc jest najnowszy
-- i trafia do dwóch biegów kafla. Sprawdza: kształt publiczny tylko przy zgodzie I profilu publicznym; nigdy pełny; null w każdym innym przypadku;
-- kształt należy do TEGO biegu; reszta odpowiedzi w dawnym układzie; anon bez dostępu.
create or replace function pg_temp.kafel(p_uid uuid) returns jsonb language plpgsql as $f$
declare w jsonb;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select public.spolecznosc_dzis() into w;
  execute 'reset role';
  return w;
end $f$;
create or replace function pg_temp.bieg(p_kafel jsonb, p_ath uuid) returns jsonb language sql as $f$
  select e from jsonb_array_elements(p_kafel->'biegi') e where e->>'id' = p_ath::text limit 1;
$f$;

do $T$
declare a uuid; x_u uuid; log1 uuid; log2 uuid; k jsonb; b jsonb; w text; klucze text;
begin
  select d.id into a from public.athletes d where d.user_id is not null order by d.created_at limit 1;
  select q.user_id into x_u from public.athletes q where q.user_id is not null and q.id <> a order by q.created_at desc limit 1;
  if a is null or x_u is null then raise exception 'FAIL 0: brak dwóch kont'; end if;
  update public.athletes set is_public = true, trasy_publiczne = false where id = a;
  insert into public.training_logs (athlete_id, distance_km, duration, training_type, logged_at, source) values (a, 7.5, '40:00', 'Spokojny', now() - interval '1 minute', 'manual') returning id into log1;
  insert into public.trasy (log_id, athlete_id, ksztalt, ksztalt_pub, dystans_m) values (log1, a, '??_ibE_ibE_seK', '??_ibE', 7500);

  k := pg_temp.kafel(x_u); b := pg_temp.bieg(k, a);
  if b is null then raise exception 'FAIL K0: najnowszy bieg konta publicznego nie trafił do kafla (%)', k->'biegi'; end if;
  if not (b ? 'ksztalt') then raise exception 'FAIL K1: w biegu nie ma pola ksztalt (bez migracji: SK_Z_MIGRACJA=1)'; end if;
  if jsonb_typeof(b->'ksztalt') is distinct from 'null' then raise exception 'FAIL K2: kształt wyszedł BEZ zgody (%)', b->'ksztalt'; end if;
  select string_agg(x, ',' order by x) into klucze from jsonb_object_keys(b) x;
  if klucze is distinct from 'awatar,id,imie,kiedy,km,ksztalt,miasto,rodzaj' then raise exception 'FAIL K3: inne pola biegu niż dawne plus ksztalt (%)', klucze; end if;
  select string_agg(x, ',' order by x) into klucze from jsonb_object_keys(k) x;
  if klucze is distinct from 'biegi,km,miasta,od_polnocy,odznaka,osob' then raise exception 'FAIL K4: zmienił się układ odpowiedzi (%)', klucze; end if;
  if (b->>'km')::numeric is distinct from 7.5 or b->>'rodzaj' is distinct from 'Spokojny' then raise exception 'FAIL K5: dawne pola biegu zmienione (%)', b; end if;

  update public.athletes set trasy_publiczne = true where id = a;
  b := pg_temp.bieg(pg_temp.kafel(x_u), a);
  if b->>'ksztalt' is distinct from '??_ibE' then raise exception 'FAIL K6: przy zgodzie i profilu publicznym nie ma kształtu publicznego (%)', b->'ksztalt'; end if;
  if position('_seK' in (b::text)) > 0 then raise exception 'FAIL K7: w odpowiedzi jest pełny kształt'; end if;

  update public.trasy set ksztalt_pub = null where log_id = log1;
  b := pg_temp.bieg(pg_temp.kafel(x_u), a);
  if jsonb_typeof(b->'ksztalt') is distinct from 'null' then raise exception 'FAIL K8: brak wersji publicznej, a kształt wyszedł (%)', b->'ksztalt'; end if;
  update public.trasy set ksztalt_pub = '??_ibE' where log_id = log1;

  -- nowszy bieg bez trasy: kafel pokazuje ten nowszy i NIE pożycza kształtu ze starszego
  insert into public.training_logs (athlete_id, distance_km, duration, training_type, logged_at, source) values (a, 3, '18:00', 'Regeneracja', now() - interval '10 seconds', 'manual') returning id into log2;
  b := pg_temp.bieg(pg_temp.kafel(x_u), a);
  if (b->>'km')::numeric is distinct from 3 or jsonb_typeof(b->'ksztalt') is distinct from 'null' then raise exception 'FAIL K9: kształt z innego biegu (%)', b; end if;
  delete from public.training_logs where id = log2;

  delete from public.trasy where log_id = log1;
  b := pg_temp.bieg(pg_temp.kafel(x_u), a);
  if jsonb_typeof(b->'ksztalt') is distinct from 'null' then raise exception 'FAIL K10: bieg bez trasy ma kształt (%)', b->'ksztalt'; end if;
  insert into public.trasy (log_id, athlete_id, ksztalt, ksztalt_pub, dystans_m) values (log1, a, '??_ibE_ibE_seK', '??_ibE', 7500);

  update public.athletes set is_public = false where id = a;   -- zgoda zostaje włączona, profil prywatny
  if pg_temp.bieg(pg_temp.kafel(x_u), a) is not null then raise exception 'FAIL K11: konto prywatne w kaflu'; end if;
  if position('??_ibE' in pg_temp.kafel(x_u)::text) > 0 then raise exception 'FAIL K12: kształt konta prywatnego w odpowiedzi'; end if;

  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  execute 'set local role anon';
  begin perform public.spolecznosc_dzis(); w := 'ok'; exception when others then w := sqlstate; end;
  execute 'reset role';
  if w is distinct from '42501' then raise exception 'FAIL K13: anon wykonał funkcję (%)', w; end if;
end $T$;

create temp table _sk_wynik on commit drop as select 'TESTY KSZTALTU W KAFLU ZIELONE: 13 asercji (kształt tylko przy zgodzie i profilu publicznym, nigdy pełny, nie z innego biegu, układ odpowiedzi bez zmian, anon nic); transakcja wycofana' komunikat;
select komunikat from _sk_wynik;
