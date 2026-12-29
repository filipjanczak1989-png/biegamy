-- Audyt liczników akcji: ile kilometrów może pochodzić z tego samego biegu zapisanego dwa albo trzy razy. TYLKO ODCZYT.
-- Transakcja jest otwarta w trybie do odczytu, więc baza sama odrzuci każdy zapis. Niczego nie poprawia, nie dotyka wpłat ani ogłoszonych wyników.
-- W wyniku są same sumy na akcję: bez osób, nazwisk, dat biegów i numerów treningów.
--
--   licznik_km               to, co dziś pokazuje funkcja akcja_km_okna
--   kontrola_km              ta sama suma policzona tutaj. Musi być równa licznik_km, inaczej reszty wiersza nie wolno używać
--   pewne_powtorzenia        zapisy z różnych źródeł, zgodne co do 10 metrów i 2 sekund: ten sam start albo wpis z ręki z tego samego lub sąsiedniego dnia
--   nadwyzka_km              o tyle licznik byłby niższy, gdyby każdy taki bieg liczył się raz (z limitem kilometrów na dobę)
--   do_sprawdzenia           podobne zapisy z różnych źródeł z tego samego dnia. To mogą być dwa prawdziwe biegi, rozstrzyga zawodnik
--   do_sprawdzenia_km        o tyle najwyżej spadłby licznik, gdyby wszystkie okazały się powtórzeniami
begin transaction read only;
with akcje as (
  select a.id, a.slug, a.start, least(coalesce(a.koniec, 'infinity'::date), (now() at time zone 'Europe/Warsaw')::date) as do_dnia,
         coalesce(a.koniec < (now() at time zone 'Europe/Warsaw')::date, false) as zakonczona, coalesce(a.wyprawa_athlete_ids, '{}'::uuid[]) as wyprawa,
         a.cap_km_doba, a.cap_km_doba_wyprawa
  from public.akcje a where not a.testowa and a.wystartowala_at is not null
), zapisy as (
  select l.id, l.athlete_id, l.distance_km::numeric as km, l.logged_at, l.created_at, (l.logged_at at time zone 'Europe/Warsaw')::date as d, l.external_source, l.external_id,
         case when l.duration::text ~ '^\d+:\d{1,2}:\d{1,2}$' then split_part(l.duration::text, ':', 1)::int * 3600 + split_part(l.duration::text, ':', 2)::int * 60 + split_part(l.duration::text, ':', 3)::int
              when l.duration::text ~ '^\d+:\d{1,2}$' then split_part(l.duration::text, ':', 1)::int * 60 + split_part(l.duration::text, ':', 2)::int end as s,
         case when l.source = 'intervals' or l.external_source = 'intervals' then 1 when coalesce(l.source, '') || ' ' || coalesce(l.external_source, '') ~* 'strava' then 2 else 3 end as zrodlo
  from public.training_logs l
  where l.distance_km > 0 and coalesce(l.training_type, '') not like '\_\_badge\_\_%' and public.akcja_typ_liczy(l.training_type, l.external_type)
), pewne as (
  select distinct x.id from zapisy x join zapisy z on z.athlete_id = x.athlete_id and z.id <> x.id
    and (z.zrodlo < x.zrodlo or z.zrodlo = 1 and x.zrodlo = 1 and z.external_id = x.external_id and (z.created_at, z.id) < (x.created_at, x.id))
    and abs(z.km - x.km) <= 0.01 and abs(z.s - x.s) <= 2
    and (abs(extract(epoch from z.logged_at - x.logged_at)) <= 120 or x.zrodlo = 3 and abs(z.d - x.d) <= 1)
), podobne as (
  select distinct x.id from zapisy x join zapisy z on z.athlete_id = x.athlete_id and z.zrodlo < x.zrodlo and z.d = x.d
    and abs(z.km - x.km) <= greatest(0.15, 0.03 * greatest(z.km, x.km)) and (z.s is null or x.s is null or abs(z.s - x.s) <= greatest(120, 0.1 * greatest(z.s, x.s)))
  where x.id not in (select id from pewne)
), dni as (
  select a.id as akcja, z.athlete_id, z.d, case when z.athlete_id = any(a.wyprawa) then a.cap_km_doba_wyprawa else a.cap_km_doba end as limit_km, sum(z.km) as razem,
         coalesce(sum(z.km) filter (where p.id is null), 0) as bez_pewnych, coalesce(sum(z.km) filter (where p.id is null and q.id is null), 0) as bez_podobnych,
         count(p.id) as ile_pewnych, count(q.id) as ile_podobnych
  from akcje a join zapisy z on z.d between a.start and a.do_dnia left join pewne p on p.id = z.id left join podobne q on q.id = z.id
  group by 1, 2, 3, 4
), sumy as (
  select akcja, sum(least(razem, limit_km)) as razem, sum(least(bez_pewnych, limit_km)) as bez_pewnych, sum(least(bez_podobnych, limit_km)) as bez_podobnych,
         sum(ile_pewnych) as pewne, sum(ile_podobnych) as podobne, count(distinct athlete_id) filter (where ile_pewnych > 0) as osoby
  from dni group by 1
)
select a.slug as akcja, a.zakonczona, round(public.akcja_km_okna(a.id, a.start, a.do_dnia), 2) as licznik_km, round(coalesce(s.razem, 0), 2) as kontrola_km,
       coalesce(s.pewne, 0) as pewne_powtorzenia, coalesce(s.osoby, 0) as osob, round(coalesce(s.razem - s.bez_pewnych, 0), 2) as nadwyzka_km,
       coalesce(s.podobne, 0) as do_sprawdzenia, round(coalesce(s.bez_pewnych - s.bez_podobnych, 0), 2) as do_sprawdzenia_km
  from akcje a left join sumy s on s.akcja = a.id order by a.start desc, a.slug;
commit;
