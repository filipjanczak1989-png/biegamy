-- Przygotowanie testu 20261283 (runner: tools/wellness-porzadki-test.sh, tryb migracja): stan przed migracją i cztery wiersze próbne
-- z datami z 1990 roku u najstarszego konta zawodnika. Jedna transakcja, zawsze wycofana.
do $p$
declare
  ath uuid;
begin
  select x.id into ath from public.athletes x where x.user_id is not null and x.full_name is distinct from 'Usunięty użytkownik' order by x.created_at limit 1;
  if ath is null then raise exception 'FAIL P0 brak konta zawodnika do wierszy próbnych'; end if;
  perform set_config('test.ath', ath::text, true);
  delete from public.wellness w where w.athlete_id = ath and w.date between date '1990-01-01' and date '1990-01-04';
  insert into public.wellness (athlete_id, date, spo2, updated_at) values (ath, date '1990-01-01', 97, now());
  insert into public.wellness (athlete_id, date, hrv, vo2max, updated_at) values (ath, date '1990-01-02', 55, 52, now());
  insert into public.wellness (athlete_id, date, weight, sleep_score, updated_at) values (ath, date '1990-01-03', 70, 81, now());
  insert into public.wellness (athlete_id, date, resting_hr, sleep_secs, readiness, updated_at) values (ath, date '1990-01-04', 48, 27000, 80, now());
end $p$;
create temp table przed_627b as
select count(*) as wiersze, count(w.resting_hr) as rhr, count(w.hrv) as hrv, count(w.sleep_secs) as sen, count(w.readiness) as gotowosc
  from public.wellness w;
