-- Przygotowanie testu 20261284 (runner: tools/klucze-api-test.sh): trzy konta próbne z bazy (trzy najstarsze konta zawodników)
-- z poświadczeniami ustawionymi na czas testu: X tylko klucz API, Y klucz i token OAuth, Z tylko token. Jedna transakcja, zawsze wycofana.
do $p$
declare
  k uuid[];
begin
  select array_agg(q.id order by q.created_at) into k from (
    select x.id, x.created_at from public.athletes x where x.user_id is not null and x.full_name is distinct from 'Usunięty użytkownik' order by x.created_at limit 3) q;
  if coalesce(cardinality(k), 0) is distinct from 3 then raise exception 'FAIL P0 brak trzech kont zawodników do prób'; end if;
  perform set_config('test.x', k[1]::text, true);
  perform set_config('test.y', k[2]::text, true);
  perform set_config('test.z', k[3]::text, true);
  delete from public.intervals_status s where s.athlete_id = any (k);
  delete from public.intervals_credentials c where c.athlete_id = any (k);
  insert into public.intervals_credentials (athlete_id, api_key, access_token, updated_at) values
    (k[1], 'test-klucz-627b-x', null, now()), (k[2], 'test-klucz-627b-y', 'test-token-627b-y', now()), (k[3], null, 'test-token-627b-z', now());
  insert into public.intervals_status (athlete_id, ogniwo, szczegoly) values (k[1], 'ok', '{"klucz_api": true}'::jsonb), (k[3], 'ok', '{}'::jsonb);
  update public.athletes set intervals_athlete_id = 'i0627011', intervals_connected_at = now(), intervals_can_write = true, intervals_can_wellness = true, intervals_token_dead_at = null where id = k[1];
  update public.athletes set intervals_athlete_id = 'i0627012', intervals_connected_at = now(), intervals_can_write = true, intervals_can_wellness = false, intervals_token_dead_at = null where id = k[2];
  update public.athletes set intervals_athlete_id = 'i0627013', intervals_connected_at = now(), intervals_can_write = false, intervals_can_wellness = false, intervals_token_dead_at = null where id = k[3];
  perform set_config('test.x_treningi', (select count(*) from public.training_logs t where t.athlete_id = k[1])::text, true);
  perform set_config('test.x_wellness', (select count(*) from public.wellness w where w.athlete_id = k[1])::text, true);
end $p$;
