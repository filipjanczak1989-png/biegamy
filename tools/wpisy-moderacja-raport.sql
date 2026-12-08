-- Wpisy: raport moderacji zdjęć z wpisy_zdjecia_log (runner: tools/wpisy-moderacja-raport.sh). TYLKO ODCZYT: transakcja read only, na końcu rollback.
-- Bez id kont w wyniku: same liczby. Koszt liczony jak w EF wpis-zdjecie (budzet.mjs): od północy 1. dnia miesiąca w Warszawie, wiersze
-- zatwierdzone / odrzucone / blad, ceny za 1 mln tokenów jak CENY w budzet.mjs (nieznany model 10 / 50). Pilnuje tego blizna-524.
-- „odrzucone” = co najmniej jedna kategoria „tak”; „niepewne” = odrzucone wyłącznie przez „niepewne” (decyzja Filipa 8.12: niepewne = odrzuć).
-- Seria odrzuceń konta = odrzucone po ostatnim zatwierdzonym (cała historia); „dziś zablokowane” = seria od początku doby ≥ 3, jak w wpis_zdjecie_limity.
begin;
set transaction read only;

with
granice as (
  select (date_trunc('month', now() at time zone 'Europe/Warsaw')) at time zone 'Europe/Warsaw' as od_miesiaca,
         (date_trunc('day', now() at time zone 'Europe/Warsaw')) at time zone 'Europe/Warsaw' as od_doby,
         now() - interval '7 days' as od_tygodnia
),
ceny (model, we, wy) as (
  values ('claude-opus-5-5', 4::numeric, 20::numeric), ('claude-sonnet-5-5', 2::numeric, 10::numeric), ('claude-haiku-5-5', 0.1::numeric, 0.5::numeric)
),
miesiac as (
  select coalesce(sum((coalesce(l.tok_we, 0) * coalesce(c.we, 10) + coalesce(l.tok_wy, 0) * coalesce(c.wy, 50)) / 1000000.0), 0) as usd,
         count(*) as proby, coalesce(sum(l.tok_we), 0) as tok_we, coalesce(sum(l.tok_wy), 0) as tok_wy
    from public.wpisy_zdjecia_log l
    left join ceny c on c.model = l.model
   cross join granice g
   where l.kiedy >= g.od_miesiaca and l.wynik in ('zatwierdzone', 'odrzucone', 'blad')
),
tydzien as (
  select count(*) filter (where l.wynik = 'zatwierdzone') as zatwierdzone,
         count(*) filter (where l.wynik = 'odrzucone' and exists (select 1 from unnest(l.kategorie) k where k like '%:tak')) as odrzucone,
         count(*) filter (where l.wynik = 'odrzucone' and not exists (select 1 from unnest(l.kategorie) k where k like '%:tak')) as niepewne,
         count(*) filter (where l.wynik = 'blad') as blad,
         count(*) filter (where l.wynik = 'limit') as limit_doby,
         count(*) filter (where l.wynik = 'budzet') as budzet,
         count(distinct l.athlete_id) filter (where l.wynik in ('zatwierdzone', 'odrzucone', 'blad')) as konta
    from public.wpisy_zdjecia_log l cross join granice g
   where l.kiedy >= g.od_tygodnia
),
kategorie_tygodnia as (
  select coalesce(jsonb_object_agg(k, n order by k), '{}'::jsonb) as kategorie
    from (select k, count(*) as n
            from public.wpisy_zdjecia_log l cross join granice g cross join unnest(l.kategorie) k
           where l.kiedy >= g.od_tygodnia and l.wynik = 'odrzucone'
           group by k) x
),
serie as (
  select l.athlete_id,
         count(*) filter (where l.wynik = 'odrzucone'
                            and l.kiedy > coalesce((select max(z.kiedy) from public.wpisy_zdjecia_log z where z.athlete_id = l.athlete_id and z.wynik = 'zatwierdzone'), '-infinity'::timestamptz)) as seria,
         count(*) filter (where l.wynik = 'odrzucone' and l.kiedy >= g.od_doby
                            and l.kiedy > coalesce((select max(z.kiedy) from public.wpisy_zdjecia_log z where z.athlete_id = l.athlete_id and z.wynik = 'zatwierdzone' and z.kiedy >= g.od_doby), '-infinity'::timestamptz)) as seria_dzis
    from public.wpisy_zdjecia_log l cross join granice g
   where l.athlete_id is not null
   group by l.athlete_id
),
rozklad as (
  select count(*) filter (where seria = 1) as s1, count(*) filter (where seria = 2) as s2, count(*) filter (where seria >= 3) as s3,
         coalesce(max(seria), 0) as najdluzsza, count(*) filter (where seria_dzis >= 3) as zablokowane_dzis
    from serie
)
select jsonb_build_object(
  'miesiac_od', (select od_miesiaca from granice),
  'koszt_usd', round((select usd from miesiac), 4),
  'proby_miesiaca', (select proby from miesiac), 'tok_we', (select tok_we from miesiac), 'tok_wy', (select tok_wy from miesiac),
  'ostrzezenie_80_w_miesiacu', exists (select 1 from public.wpisy_zdjecia_log l cross join granice g where l.wynik = 'budzet80' and l.kiedy >= g.od_miesiaca),
  'tydzien', (select to_jsonb(t) from tydzien t),
  'kategorie_tygodnia', (select kategorie from kategorie_tygodnia),
  'serie', (select to_jsonb(r) from rozklad r)
) as raport;

rollback;
