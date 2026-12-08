-- Test tools/wpisy-moderacja-raport.sql na znanych danych (runner: tools/wpisy-moderacja-raport-test.sh, transakcja zawsze wycofana).
-- Log czyszczony i wypełniany w tej samej transakcji; konta = 4 najstarsze profile zawodników (ich id nie wychodzą poza transakcję).
-- Czasy „dziś” = początek doby (Warszawa) + ułamek czasu do teraz, więc test nie zależy od godziny uruchomienia.
do $$
declare
  a uuid; b uuid; c uuid; e uuid;
  d timestamptz := (date_trunc('day', now() at time zone 'Europe/Warsaw')) at time zone 'Europe/Warsaw';
  m timestamptz := (date_trunc('month', now() at time zone 'Europe/Warsaw')) at time zone 'Europe/Warsaw';
  stare timestamptz;
  f double precision;
begin
  select id into a from public.athletes order by created_at, id limit 1 offset 0;
  select id into b from public.athletes order by created_at, id limit 1 offset 1;
  select id into c from public.athletes order by created_at, id limit 1 offset 2;
  select id into e from public.athletes order by created_at, id limit 1 offset 3;
  if e is null then raise exception 'FAIL przygotowanie: potrzebne 4 profile zawodników'; end if;
  stare := least(m, now() - interval '8 days') - interval '1 hour';
  f := extract(epoch from (now() - d));
  delete from public.wpisy_zdjecia_log;
  insert into public.wpisy_zdjecia_log (athlete_id, kiedy, wynik, kategorie, model, tok_we, tok_wy) values
    (c, stare - interval '1 hour', 'zatwierdzone', '{}', 'claude-opus-5-5', 1000000, 0),
    (c, stare, 'odrzucone', '{nagosc:tak}', 'claude-opus-5-5', 0, 0),
    (c, stare + interval '1 minute', 'odrzucone', '{nagosc:tak}', 'claude-opus-5-5', 0, 0),
    (c, stare + interval '2 minutes', 'odrzucone', '{nagosc:tak}', 'claude-opus-5-5', 0, 0),
    (null, stare, 'budzet80', '{}', null, null, null),
    (e, d + f * 0.85 * interval '1 second', 'limit', '{}', null, null, null),
    (a, d + f * 0.1 * interval '1 second', 'odrzucone', '{dzieci:tak}', 'claude-opus-5-5', 1000000, 0),
    (b, d + f * 0.15 * interval '1 second', 'odrzucone', '{dzieci:niepewne}', 'claude-sonnet-5-5', 1000000, 0),
    (a, d + f * 0.2 * interval '1 second', 'odrzucone', '{tablice_rejestracyjne:niepewne}', 'claude-opus-5-5', 0, 50000),
    (a, d + f * 0.3 * interval '1 second', 'odrzucone', '{nagosc:tak,reklama:niepewne}', 'claude-opus-5-5', 0, 0),
    (b, d + f * 0.4 * interval '1 second', 'zatwierdzone', '{}', 'claude-haiku-5-5', 1000000, 0),
    (b, d + f * 0.5 * interval '1 second', 'odrzucone', '{przemoc:tak}', 'cos-nowego', 100000, 0),
    (c, d + f * 0.6 * interval '1 second', 'blad', '{}', 'claude-opus-5-5', 250000, 0),
    (c, d + f * 0.7 * interval '1 second', 'odrzucone', '{dokumenty_i_dane:tak}', null, 0, 0),
    (b, d + f * 0.8 * interval '1 second', 'budzet', '{}', null, null, null),
    (a, now() - interval '3 days', 'limit', '{}', null, null, null);
end $$;
