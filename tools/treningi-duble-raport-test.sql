-- Test raportu dubli (runner: tools/treningi-duble-raport-test.sh, wycofana transakcja). Funkcję pg_temp.raport() z zapytaniem raportu
-- dokleja runner. Konto testowe dostaje pary o znanej klasie w dniach 2019 roku (bez prawdziwych treningów); liczone są PRZYROSTY klas.
create or replace function pg_temp.zakladam(p_ok boolean, p_opis text) returns void language plpgsql as $f$
begin
  if p_ok is not true then raise exception 'FAIL %', p_opis; end if;
  perform set_config('test.n', (coalesce(nullif(current_setting('test.n', true), ''), '0')::int + 1)::text, true);
end $f$;
create or replace function pg_temp.tr(p_ath uuid, p_typ text, p_km numeric, p_czas text, p_kiedy text, p_src text) returns void language plpgsql as $f$
begin
  insert into public.training_logs (athlete_id, distance_km, duration, training_type, logged_at, source, created_at)
  values (p_ath, p_km, p_czas, p_typ, (p_kiedy::timestamp) at time zone 'Europe/Warsaw', p_src, now());
end $f$;
create or replace function pg_temp.d(p_po jsonb, p_przed jsonb, p_klasa text, p_pole text) returns numeric language sql as $f$
  select coalesce((p_po -> 'klasy' -> p_klasa ->> p_pole)::numeric, 0) - coalesce((p_przed -> 'klasy' -> p_klasa ->> p_pole)::numeric, 0)
$f$;

do $T$
declare a uuid; r0 jsonb; r1 jsonb;
begin
  select id into a from public.athletes order by created_at limit 1;
  if a is null then raise exception 'FAIL 0: brak konta'; end if;
  if exists (select 1 from public.training_logs where athlete_id = a and logged_at < '2020-01-01') then raise exception 'FAIL 0: konto ma treningi z 2019'; end if;
  r0 := pg_temp.raport();
  perform pg_temp.tr(a, 'Spokojny', 10, '50:00', '2019-03-01 08:00', 'intervals');      -- zegarek + ręczny, czas zgodny (51:00 w 2 min)
  perform pg_temp.tr(a, 'Spokojny', 10, '51:00', '2019-03-01 08:05', 'manual');
  perform pg_temp.tr(a, 'Spacer', 3, '40:00', '2019-03-02 08:00', 'intervals');         -- to samo, ale nie bieg: para bez km biegu
  perform pg_temp.tr(a, 'Spacer', 3, '40:00', '2019-03-02 09:00', 'manual');
  perform pg_temp.tr(a, 'Spokojny', 12, '1:00:00', '2019-03-03 08:00', 'intervals');    -- zegarek + ręczny bez czasu
  perform pg_temp.tr(a, 'Spokojny', 12, null, '2019-03-03 20:00', 'manual');
  perform pg_temp.tr(a, 'Spokojny', 8, '40:00', '2019-03-04 08:00', 'intervals');       -- zegarek + OCR, czasy różne (15 min > 10 %)
  perform pg_temp.tr(a, 'Spokojny', 8, '55:00', '2019-03-04 09:00', 'ocr');
  perform pg_temp.tr(a, 'Spokojny', 5, '25:00', '2019-03-05 07:00', 'intervals');       -- to samo źródło, starty 3 min od siebie
  perform pg_temp.tr(a, 'Spokojny', 5, '25:10', '2019-03-05 07:03', 'intervals');
  perform pg_temp.tr(a, 'Spokojny', 6, '30:00', '2019-03-06 07:00', 'manual');          -- to samo źródło, jeden po drugim
  perform pg_temp.tr(a, 'Spokojny', 6, '30:00', '2019-03-06 18:00', 'manual');
  perform pg_temp.tr(a, 'Spokojny', 7, '1:00:00', '2019-03-07 07:00', 'intervals');     -- to samo źródło, nakładają się (start 30 min po starcie godzinnego)
  perform pg_temp.tr(a, 'Spokojny', 7, '40:00', '2019-03-07 07:30', 'intervals');
  perform pg_temp.tr(a, 'Spokojny', 4, '20:00', '2019-03-08 06:00', 'manual');          -- trzy w grupie = dwie pary po kolei
  perform pg_temp.tr(a, 'Spokojny', 4, '20:00', '2019-03-08 12:00', 'manual');
  perform pg_temp.tr(a, 'Spokojny', 4, '20:00', '2019-03-08 18:00', 'manual');
  perform pg_temp.tr(a, 'Spokojny', 10, '50:00', '2019-03-09 08:00', 'intervals');      -- inny dystans (10,0 i 10,2): nie grupa
  perform pg_temp.tr(a, 'Spokojny', 10.2, '50:00', '2019-03-09 08:01', 'manual');
  perform pg_temp.tr(a, '__badge__test', 9, '50:00', '2019-03-10 08:00', 'intervals');  -- odznaki i zero km pominięte
  perform pg_temp.tr(a, '__badge__test', 9, '50:00', '2019-03-10 08:01', 'manual');
  perform pg_temp.tr(a, 'Spokojny', 0, '50:00', '2019-03-11 08:00', 'intervals');
  perform pg_temp.tr(a, 'Spokojny', 0, '50:00', '2019-03-11 08:01', 'manual');
  perform pg_temp.tr(a, 'Spokojny', 9, '45:00', '2019-03-12 23:30', 'intervals');       -- 23:30 i 00:30 w Warszawie: dwa różne dni
  perform pg_temp.tr(a, 'Spokojny', 9, '45:00', '2019-03-13 00:30', 'manual');
  perform pg_temp.tr(a, 'Spokojny', 0.4, '1:30', '2019-03-14 07:00', 'intervals');      -- odcinki interwałów z zegarka co 8 min (blizna-542): prawdziwe treningi
  perform pg_temp.tr(a, 'Spokojny', 0.4, '1:32', '2019-03-14 07:08', 'intervals');
  perform pg_temp.tr(a, 'Spokojny', 0.4, '1:29', '2019-03-14 07:16', 'intervals');
  r1 := pg_temp.raport();
  perform pg_temp.zakladam((r1 ->> 'wpisy')::int - (r0 ->> 'wpisy')::int = 24, 'R1: wpisy z dystansem +24 (bez odznak i zera km)');
  perform pg_temp.zakladam((r1 ->> 'grupy')::int - (r0 ->> 'grupy')::int = 9 and (r1 ->> 'pary')::int - (r0 ->> 'pary')::int = 11, 'R2: +9 grup i +11 par');
  perform pg_temp.zakladam(pg_temp.d(r1, r0, 'zrodla_rozne_czas_zgodny', 'pary') = 2 and pg_temp.d(r1, r0, 'zrodla_rozne_czas_zgodny', 'km_biegu') = 10, 'R3: zegarek + ręczny, czas zgodny: +2 pary, +10 km biegu (spacer bez km)');
  perform pg_temp.zakladam(pg_temp.d(r1, r0, 'zrodla_rozne_bez_czasu', 'pary') = 1 and pg_temp.d(r1, r0, 'zrodla_rozne_bez_czasu', 'km_biegu') = 12, 'R4: bez czasu w jednym');
  perform pg_temp.zakladam(pg_temp.d(r1, r0, 'zrodla_rozne_czas_rozny', 'pary') = 1 and pg_temp.d(r1, r0, 'zrodla_rozne_czas_rozny', 'km_biegu') = 8, 'R5: czasy różne');
  perform pg_temp.zakladam(pg_temp.d(r1, r0, 'zrodlo_jedno_start_10min', 'pary') = 1 and pg_temp.d(r1, r0, 'zrodlo_jedno_start_10min', 'km_biegu') = 5, 'R6: to samo źródło, start w 10 min');
  perform pg_temp.zakladam(pg_temp.d(r1, r0, 'zrodlo_jedno_po_kolei', 'pary') = 5 and pg_temp.d(r1, r0, 'zrodlo_jedno_po_kolei', 'km_biegu') = 14.8, 'R7: jeden po drugim: +5 par (grupa z trzech ręcznych i trzy odcinki interwałów co 8 min)');
  perform pg_temp.zakladam(pg_temp.d(r1, r0, 'zrodlo_jedno_niepewne', 'pary') = 1 and pg_temp.d(r1, r0, 'zrodlo_jedno_niepewne', 'km_biegu') = 7, 'R8: nakładające się');
  perform pg_temp.zakladam(r1::text !~ '[0-9a-f]{8}-[0-9a-f]{4}-' , 'R9: w wyniku nie ma żadnego id');
  perform set_config('test.wynik', 'TESTY RAPORTU DUBLI ZIELONE: ' || current_setting('test.n') || ' asercji (klasy par, grupy, odznaki i zero km, granica dnia w Warszawie, bez id); transakcja wycofana', true);
end $T$;
select current_setting('test.wynik') as wynik;
