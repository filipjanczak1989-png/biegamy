-- K2: ile treningów mogło zniknąć przy imporcie z zegarka (runner: tools/k2-skala.sh, opis: docs/k2-dwa-treningi-2026-12-23.md). TYLKO ODCZYT:
-- transakcja read only, na końcu rollback, limit czasu. Same liczby: bez kont, nazw, treningów i dat. Niczego nie zmienia.
--
-- Import dopisywał bieg z zegarka do równego wpisu człowieka z tego dnia. Gdy wpis opisywał inny trening, bieg znikał. Taki wpis ma dziś numer z intervals
-- (external_source 'intervals' przy innym source). Baza nie pamięta startu wchłoniętego biegu, chyba że ktoś otworzył szczegóły treningu (intervals_activities).
-- Klasy mówią, co widać w bazie, a nie co się stało. Żadna nie jest dowodem:
--   wpis_przed_koncem  start znany, wpis zapisany przed końcem biegu (zapas 2 min): zniknął drugi trening albo ktoś wpisał ten sam bieg z góry
--   wpis_po_biegu      start znany i wpis zapisany po biegu albo wpis zapisany po całym dniu treningu: najpewniej ten sam trening, choć wpis mógł opisywać inny bieg tego dnia
--   start_nieznany     wpis zapisany w dniu treningu, start biegu nieznany
--   bez_chwili_zapisu  wpisy sprzed 16.08.2026: nie do oceny
-- czestosc: jak często zegarek ma jednego dnia dwa równe biegi od 2 km. Z niej runner liczy orientacyjny szacunek dla klasy start_nieznany.
-- powtorki: odwrotny błąd, czyli bieg z zegarka stojący obok wpisu o tym samym dystansie. jeden_wpis = pasuje dokładnie jeden, kilka_albo_bez_czasu = kilka albo
-- brak czasu, wpis_przed_koncem_albo_inny_czas = wpisy powstały przed końcem biegu albo mają inny czas. O tym, czy to ten sam trening, wie tylko zawodnik.
-- Do 1.12.2026 18:00 UTC import zapisywał czas lokalny jako UTC (blizna-444), stąd poprawka startu starszych wierszy.
begin;
set transaction read only;
set local statement_timeout = '30s';
set local lock_timeout = '2s';
set local timezone = 'UTC';

with
t as materialized (
  select l.id, l.athlete_id, l.created_at, l.external_id, l.external_type, l.training_type, l.distance_km as km, round(l.distance_km, 1) as km1,
         (l.logged_at at time zone 'Europe/Warsaw')::date as dzien, coalesce(public.is_run_type(l.training_type), false) as bieg,
         l.source is not distinct from 'intervals' as zegarek, l.source is distinct from 'intervals' and l.external_source is not distinct from 'intervals' as polaczony,
         case when l.created_at < '2026-12-01 18:00+00' then (l.logged_at at time zone 'UTC') at time zone 'Europe/Warsaw' else l.logged_at end as start,
         case when l.duration ~ '^[0-9]+:[0-9]{2}(:[0-9]{2})?$' then
           case when length(l.duration) - length(replace(l.duration, ':', '')) = 2
                then split_part(l.duration, ':', 1)::bigint * 3600 + split_part(l.duration, ':', 2)::bigint * 60 + split_part(l.duration, ':', 3)::bigint
                else split_part(l.duration, ':', 1)::bigint * 60 + split_part(l.duration, ':', 2)::bigint end
         end as czas
    from public.training_logs l
   where l.distance_km > 0 and coalesce(l.training_type, '') not like '\_\_badge\_\_%'
),
polaczone as (
  select t.*, x.start_biegu, coalesce(x.sekundy, t.czas) as czas_biegu
    from t
    left join lateral (
      select left(a.start_date_local::text, 19)::timestamp at time zone 'Europe/Warsaw' as start_biegu, a.moving_time::numeric as sekundy
        from public.intervals_activities a
       where a.athlete_id = t.athlete_id and a.intervals_activity_id = t.external_id
       limit 1) x on true
   where t.polaczony
),
klasy as (
  select p.*, floor(extract(epoch from p.created_at - (p.dzien::timestamp at time zone 'Europe/Warsaw')) / 3600)::int as godzina,   -- od północy dnia treningu
         case
           when created_at is null then 'bez_chwili_zapisu'
           when start_biegu is not null and czas_biegu is not null and created_at < start_biegu + (czas_biegu - 120) * interval '1 second' then 'wpis_przed_koncem'
           when start_biegu is not null and czas_biegu is not null then 'wpis_po_biegu'
           when created_at >= ((dzien + 1)::timestamp at time zone 'Europe/Warsaw') + coalesce(czas, 0) * interval '1 second' then 'wpis_po_biegu'
           else 'start_nieznany'
         end as klasa
    from polaczone p
),
dni as (
  select a.athlete_id, a.dzien, bool_or(b.id is not null) as dwa_rowne
    from t a
    left join t b on b.zegarek and b.bieg and b.athlete_id = a.athlete_id and b.dzien = a.dzien and b.km1 = a.km1
                 and b.start >= a.start + a.czas * interval '1 second' and abs(a.czas - b.czas) <= greatest(120, 0.1 * greatest(a.czas, b.czas))
   where a.zegarek and a.bieg and a.km >= 2 and a.czas is not null
   group by 1, 2
),
powtorki as (
  select z.id, z.km, coalesce(z.created_at >= '2026-12-08 00:00+01', false) as nowe,
         case when count(*) filter (where w.mozliwy) = 0 then 'wpis_przed_koncem_albo_inny_czas'
              when count(*) filter (where w.mozliwy) = 1 and bool_or(w.mozliwy and w.pewny) then 'jeden_wpis'
              else 'kilka_albo_bez_czasu' end as klasa
    from t z
    join lateral (
      select coalesce(abs(c.czas - z.czas) <= greatest(120, 0.1 * greatest(c.czas, z.czas)), true)
             and coalesce(c.created_at >= z.start + (z.czas - 120) * interval '1 second', true) as mozliwy,
             c.czas is not null and z.czas is not null and c.created_at is not null as pewny
        from t c
       where not c.zegarek and not c.polaczony and c.athlete_id = z.athlete_id and c.dzien = z.dzien and c.km1 = z.km1 and c.bieg = z.bieg
         and coalesce(c.created_at < z.created_at, true)) w on true
   where z.zegarek
   group by z.id, z.km, z.created_at
)
select jsonb_build_object(
  'kiedy', now(),
  'wpisy', (select count(*) from t),
  'polaczone', (select jsonb_build_object('treningi', count(*), 'konta', count(distinct athlete_id), 'km', round(coalesce(sum(km), 0), 1)) from klasy),
  'klasy', (select coalesce(jsonb_object_agg(klasa, x), '{}'::jsonb) from (
              select klasa, jsonb_build_object('treningi', count(*), 'konta', count(distinct athlete_id), 'km', round(sum(km), 1)) as x from klasy group by klasa) k),
  'pory', (select jsonb_build_object('do_12', count(*) filter (where godzina < 12), 'od_12_do_17', count(*) filter (where godzina between 12 and 16),
                                     'od_17_do_21', count(*) filter (where godzina between 17 and 20), 'po_21', count(*) filter (where godzina >= 21))
             from klasy where klasa = 'start_nieznany'),
  'akcja', (select coalesce(jsonb_object_agg(klasa, x), '{}'::jsonb) from (
              select k.klasa, jsonb_build_object('treningi', count(*), 'km', round(sum(k.km), 1)) as x
                from klasy k join public.akcje a on a.slug = 'dla-fabianka'
               where k.dzien >= a.start and k.dzien <= coalesce(a.koniec, k.dzien) and public.akcja_typ_liczy(k.training_type, k.external_type)
               group by k.klasa) f),
  'czestosc', (select jsonb_build_object('dni', count(*), 'dwa_rowne', count(*) filter (where dwa_rowne)) from dni),
  'powtorki', (select coalesce(jsonb_object_agg(okres, x), '{}'::jsonb) from (
                 select okres, jsonb_object_agg(klasa, n) as x from (
                   select case when nowe then 'od_8_12' else 'wczesniej' end as okres, klasa, jsonb_build_object('treningi', count(*), 'km', round(sum(km), 1)) as n
                     from powtorki group by 1, 2) o group by okres) p)
) as raport;

rollback;
