-- Treningi: raport kandydatów na duble (runner: tools/treningi-duble-raport.sh). TYLKO ODCZYT: transakcja read only, na końcu rollback.
-- Bez id kont i treningów w wyniku: same liczby. Nic nie jest usuwane ani oznaczane.
-- Grupa = to samo konto, ten sam dzień w Warszawie, ten sam dystans co do 0,1 km (dystans > 0, bez odznak __badge__). W grupie wpisy
-- po kolei według logged_at (przy równym czasie według id, żeby wynik był powtarzalny) tworzą pary sąsiadów (grupa z 3 wpisów = 2 pary). Para trafia do jednej klasy:
--   zrodla_rozne_czas_zgodny   zegarek (intervals, circuit) + wpis ręczny lub OCR, oba czasy podane, różnica ≤ max(2 min, 10 %): TEN SAM TRENING
--   zrodla_rozne_bez_czasu     zegarek + ręczny/OCR, w jednym brak czasu: najpewniej TEN SAM TRENING
--   zrodla_rozne_czas_rozny    zegarek + ręczny/OCR, czasy różne: NIEPEWNE
--   zrodlo_jedno_po_kolei      ten sam rodzaj źródła, drugi start po końcu pierwszego (start + czas): PRAWDZIWE DWA TRENINGI. Sprawdzane PRZED
--                              „start w 10 min” (blizna-542, 8.12): krótkie odcinki interwałów zapisane przez zegarek jako osobne aktywności
--                              (np. 1:30 co 8 min) to prawdziwe treningi, a do 8.12 trafiały do „ten sam trening” (10 par)
--   zrodlo_jedno_start_10min   ten sam rodzaj źródła (oba z zegarka albo oba ręczne/OCR), drugi start w ciągu 10 min, a pierwszy jeszcze trwa
--                              albo nie ma czasu: TEN SAM TRENING (dubel importu/zapisu)
--   zrodlo_jedno_niepewne      ten sam rodzaj źródła, starty > 10 min, ale bez czasu pierwszego albo się nakładają: NIEPEWNE
-- Czas: ta sama reguła co suma_biegowa (m:ss albo h:mm:ss; inny zapis = brak czasu).
begin;
set transaction read only;

with
t as (
  select l.id, l.athlete_id, l.logged_at, l.distance_km as km, public.is_run_type(l.training_type) as bieg,
         case when l.source in ('intervals', 'circuit') then 'zegarek' else 'reczny' end as rodzaj,
         case when l.duration ~ '^[0-9]+:[0-9]{2}(:[0-9]{2})?$' then
           case when length(l.duration) - length(replace(l.duration, ':', '')) = 2
                then split_part(l.duration, ':', 1)::bigint * 3600 + split_part(l.duration, ':', 2)::bigint * 60 + split_part(l.duration, ':', 3)::bigint
                else split_part(l.duration, ':', 1)::bigint * 60 + split_part(l.duration, ':', 2)::bigint end
         end as czas,
         (l.logged_at at time zone 'Europe/Warsaw')::date as dzien, round(l.distance_km, 1) as km1
    from public.training_logs l
   where l.distance_km > 0 and coalesce(l.training_type, '') not like '\_\_badge\_\_%'
),
grupy as (
  select athlete_id, dzien, km1 from t group by 1, 2, 3 having count(*) > 1
),
w as (
  select t.*, lead(t.logged_at) over g as nast_start, lead(t.rodzaj) over g as nast_rodzaj, lead(t.czas) over g as nast_czas
    from t join grupy using (athlete_id, dzien, km1)
  window g as (partition by t.athlete_id, t.dzien, t.km1 order by t.logged_at, t.id)
),
pary as (
  select athlete_id, km, bieg, logged_at,
         case
           when rodzaj <> nast_rodzaj and czas is not null and nast_czas is not null
                and abs(czas - nast_czas) <= greatest(120, 0.1 * greatest(czas, nast_czas)) then 'zrodla_rozne_czas_zgodny'
           when rodzaj <> nast_rodzaj and (czas is null or nast_czas is null) then 'zrodla_rozne_bez_czasu'
           when rodzaj <> nast_rodzaj then 'zrodla_rozne_czas_rozny'
           when czas is not null and nast_start >= logged_at + czas * interval '1 second' then 'zrodlo_jedno_po_kolei'
           when nast_start - logged_at < interval '10 minutes' then 'zrodlo_jedno_start_10min'
           else 'zrodlo_jedno_niepewne'
         end as klasa
    from w where nast_start is not null
)
select jsonb_build_object(
  'kiedy', now(),
  'wpisy', (select count(*) from t),
  'km_biegu', (select round(coalesce(sum(km), 0), 1) from t where bieg),
  'grupy', (select count(*) from grupy),
  'konta', (select count(distinct athlete_id) from grupy),
  'pary', (select count(*) from pary),
  'klasy', (select coalesce(jsonb_object_agg(klasa, x), '{}'::jsonb) from (
              select klasa, jsonb_build_object('pary', count(*), 'konta', count(distinct athlete_id),
                                               'km_biegu', round(coalesce(sum(km) filter (where bieg), 0), 1),
                                               'ostatnie_90_dni', count(*) filter (where logged_at > now() - interval '90 days')) as x
                from pary group by klasa) k)
) as raport;

rollback;
