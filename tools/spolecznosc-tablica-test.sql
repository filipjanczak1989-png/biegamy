-- Testy tablicy Społeczności: 20261234 (E1) + 20261235 (S-B2: suma tygodnia i miniatury zdjęć) + 20261236 (S-B3: brawa) i reguły odznak w kaflu. Jedna transakcja (repeatable read), zawsze wycofana
-- (runner: tools/spolecznosc-tablica-test.sh). Konta: pięć istniejących profili bez aktywnego zapisu na bieg; w transakcji dostają zmyślone imiona,
-- miasta, treningi, zapisy, odznaki i obserwacje. Prawdziwe zdarzenia z 7 dni zostają w bazie: sprawdzamy wpisy testowe (najnowsze, sekundy przed
-- now()), kształt KAŻDEGO zdarzenia i kursor na całej liście.
-- Sprawdza (decyzje Filipa 30.11): tylko publiczni (na żywo), bez własnych, pierwsze imię, okno 7 dni, bez odpoczynku, wpisów odznak i przyszłości;
-- zapis i ukończenie biegu tylko 'ja' ze zgodą na imię, bez wycofanych, szkiców i akcji testowych, bez czasu; nic z wpisów organizatora;
-- odznaki złożone na osobę i dobę, bez sponsora, Pioniera i 'bieg-…'; „obserwowani”; „dla Ciebie”; kursor bez dziur i powtórek (także przy remisie
-- czasu); limit stron; uprawnienia (gość, pomocniki); kafel spolecznosc_dzis() bez sponsora i Pioniera.
create or replace function pg_temp.spt_jako(p_uid uuid, p_przed timestamptz default null, p_klucz text default null, p_ile int default 50, p_zakres text default 'wszyscy')
returns jsonb language plpgsql as $f$
declare r jsonb;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  r := public.spolecznosc_tablica(p_przed, p_klucz, p_ile, p_zakres);
  execute 'reset role';
  return r;
end $f$;
create or replace function pg_temp.spt_dzis(p_uid uuid) returns jsonb language plpgsql as $f$
declare r jsonb;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  r := public.spolecznosc_dzis();
  execute 'reset role';
  return r;
end $f$;
create or replace function pg_temp.spt_brawo(p_uid uuid, p_klucz text) returns jsonb language plpgsql as $f$
declare r jsonb;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  r := public.spolecznosc_brawo(p_klucz);
  execute 'reset role';
  return r;
end $f$;
create or replace function pg_temp.spt_ich(r jsonb, p_id uuid, p_rodzaj text default null) returns jsonb language sql as $f$
  select coalesce(jsonb_agg(e), '[]'::jsonb) from jsonb_array_elements(r->'zdarzenia') e
   where e->>'id' = p_id::text and (p_rodzaj is null or e->>'rodzaj' = p_rodzaj)
$f$;
create or replace function pg_temp.spt_klucze(e jsonb) returns text language sql as $f$
  select string_agg(k, ',' order by k collate "C") from jsonb_object_keys(e) k
$f$;

do $T$
declare
  n int := 0; ids uuid[]; uids uuid[];
  v uuid; a uuid; b uuid; c uuid; d uuid; v_u uuid; a_u uuid; b_u uuid; c_u uuid; d_u uuid;
  bo uuid; bs uuid; nr int; r1 jsonb; r2 jsonb; r3 jsonb; e jsonb; tekst text; t timestamptz; przed timestamptz; pk text; strony int := 0;
  klucze text[] := '{}'; poprz timestamptz; oczek text; nr_s int; g_s int; p oid := to_regprocedure('public.spolecznosc_tablica(timestamptz, text, integer, text)');
  ma_ja boolean := false; ma_ksztalt boolean := false; lg_a uuid; lg_s uuid; kv jsonb;
  ma_dla48 boolean := false; zast text;
  POLA_TRENING constant text := 'awatar,brawa,id,imie,kiedy,klucz,km,miasto,moje,rodzaj,typ';
  POLA_BIEG constant text := 'awatar,bieg,brawa,id,imie,kiedy,klucz,km,miasto,moje,rodzaj,slug';
  POLA_ODZNAKI constant text := 'awatar,brawa,id,ile,imie,kiedy,klucz,miasto,moje,odznaki,rodzaj';
  k_t text; k_o text; k_z text; k_c text; k_odp text; b1 jsonb; tb regclass;
  rb jsonb; mini text; wersja bigint; a_n int; a_km numeric;
begin
  if p is null then raise exception 'FAIL 0: brak funkcji spolecznosc_tablica() (bez wdrożenia: SPT_Z_MIGRACJA=1)'; end if;
  select array_agg(id order by created_at), array_agg(user_id order by created_at) into ids, uids
    from (select x.id, x.user_id, x.created_at from public.athletes x
           where x.user_id is not null
             and not exists (select 1 from public.akcja_bieg_uczestnicy u where u.konto_id = x.id and u.wycofany_at is null)
           order by x.created_at limit 5) q;
  if coalesce(array_length(ids, 1), 0) < 5 then raise exception 'FAIL 0: za mało kont bez zapisu na bieg'; end if;
  v := ids[1]; a := ids[2]; b := ids[3]; c := ids[4]; d := ids[5];
  v_u := uids[1]; a_u := uids[2]; b_u := uids[3]; c_u := uids[4]; d_u := uids[5];
  /* Konta testowe to prawdziwe konta: ich PRAWDZIWE odznaki z ostatnich dni nie mogą mieszać się z odznakami testu (1.12.2026 test padał na 4a,
     choć funkcja działała poprawnie; ta sama klasa co 8a w teście kafla). Usunięcie w tej samej wycofywanej transakcji: w bazie nic nie znika. */
  delete from public.achievements where athlete_id = any (ids) and earned_at > now() - interval '8 days';
  /* to samo z PRAWDZIWYMI brawami tych kont (2.12.2026 17:07 ktoś dał brawo prawdziwemu wpisowi konta B i test padł na 13i, choć funkcja
     działała poprawnie). Usunięcie w tej samej wycofywanej transakcji: w bazie nic nie znika. */
  delete from public.spolecznosc_brawa where komu = any (ids) or kto = any (ids);
  /* dwie wersje funkcji: sprzed 20261242 (własnych wpisów nie ma) i po niej (własne są, z polem ja = true) */
  ma_ja := position('''ja'',' in pg_get_functiondef('public.spolecznosc_tablica(timestamp with time zone, text, integer, text)'::regprocedure)) > 0;
  /* i wersja po 20261246 (publiczny kształt trasy przy treningu, tylko przy zgodzie autora) */
  /* 20261248: „dla Ciebie” z nieprzeczytanych wpisów dzwonka (jedno imię na zdarzenie) i zastępnik imienia z funkcji (Zawodnik → Ktoś z BiegaMy) */
  ma_dla48 := position('n.read is not true' in pg_get_functiondef('public.spolecznosc_tablica(timestamp with time zone, text, integer, text)'::regprocedure)) > 0;
  zast := public.spolecznosc_imie('Al Bo');
  ma_ksztalt := position('''ksztalt''' in pg_get_functiondef('public.spolecznosc_tablica(timestamp with time zone, text, integer, text)'::regprocedure)) > 0;
  select bg.id into bo from public.akcja_biegi bg join public.akcje ak on ak.slug = bg.akcja_slug
   where bg.status <> 'szkic' and ak.testowa is not true order by bg.dzien_od desc limit 1;
  select bg.id into bs from public.akcja_biegi bg left join public.akcje ak on ak.slug = bg.akcja_slug
   where bg.status = 'szkic' or ak.testowa is true order by bg.dzien_od desc limit 1;
  if bo is null or bs is null then raise exception 'FAIL 0: potrzebny bieg otwarty i bieg-szkic albo testowy'; end if;

  -- profile: V pyta (publiczny), A publiczny z nazwiskiem i tabem, B publiczny z adresem w imieniu, C prywatny, D publiczny z krótkim imieniem
  update public.athletes set is_public = true,  full_name = 'Widz Testowy',                city = 'Testowo' where id = v;
  update public.athletes set is_public = true,  full_name = E'  Zuzanna\tTestowa-Kowal ', city = 'Testowo' where id = a;
  update public.athletes set is_public = true,  full_name = 'ktos.testowy@przyklad.test', city = 'Testowo' where id = b;
  update public.athletes set is_public = false, full_name = 'Cichy Testowy',              city = 'Ukryte'  where id = c;
  update public.athletes set is_public = true,  full_name = '  Al  Bo  ',                 city = null      where id = d;
  -- prawdziwe odznaki tych kont z ostatnich dni odsuwamy (achievements ma wyzwalacze tylko przy wstawianiu), żeby liczyć same testowe
  update public.achievements set earned_at = now() - interval '30 days' where athlete_id = any (ids) and earned_at > now() - interval '8 days';

  -- treningi (najnowsze w bazie); A ma też wpisy, które NIE mogą się pokazać
  insert into public.training_logs (athlete_id, distance_km, duration, training_type, logged_at, source) values
    (a, 8.2,  '45:00', 'Wybieganie',       now() - interval '2 seconds',            'manual'),
    (a, 0,    '40:00', 'Siłownia',         now() - interval '3 seconds',            'manual'),
    (a, 5.0,  '00:00', 'Odpoczynek',       now() - interval '1 second',             'manual'),
    (a, 1.0,  '00:00', ' odpoczynek ',     now() - interval '1200 milliseconds',    'manual'),
    (a, 1.0,  '05:00', '__badge__test_spt', now() - interval '500 milliseconds',    'manual'),
    (a, 9.0,  '45:00', 'Spokojny',         now() + interval '1 hour',               'manual'),
    (a, 7.0,  '35:00', 'Spokojny',         now() - interval '8 days',               'manual'),
    (a, 6.0,  '30:00', 'Spokojny',         now() - interval '6 days 23 hours',      'manual'),
    (c, 7.0,  '35:00', 'Spokojny',         now() - interval '1500 milliseconds',    'manual'),
    (v, 5.0,  '25:00', 'Spokojny',         now() - interval '1 second',             'manual'),
    (d, 4.0,  '22:00', 'Spokojny',         now() - interval '4 seconds',            'manual'),
    (b, 3.0,  '16:00', 'Spokojny',         now() - interval '5 seconds',            'manual');

  -- zapisy na bieg: A ze zgodą (zapis + ukończenie, z czasem w bazie), B bez zgody, C prywatny, D dziecko, D w szkicu/teście, V wycofany
  select coalesce(max(u.numer), 0) + 100 into nr from public.akcja_bieg_uczestnicy u where u.bieg_id in (bo, bs);
  insert into public.akcja_bieg_uczestnicy (bieg_id, konto_id, rodzaj, imie, zgoda_imie, numer, dystans_km, oswiadczenie_rodzica_at, regulamin_wersja,
                                            utworzono, ukonczony_at, wynik_s, wynik_dystans_km, wycofany_at) values
    (bo, a, 'ja',      'Rejestrka', true,  nr + 1, 10,   null,  'test', now() - interval '6 seconds',   now() - interval '2500 milliseconds', 3000, 10, null),
    (bo, b, 'ja',      'Rejestrka', false, nr + 2, 5,    null,  'test', now() - interval '6500 milliseconds', now() - interval '2600 milliseconds', 1500, 5, null),
    (bo, c, 'ja',      'Rejestrka', true,  nr + 3, 5,    null,  'test', now() - interval '6600 milliseconds', now() - interval '2700 milliseconds', 1500, 5, null),
    (bo, d, 'dziecko', 'Dzieciak',  true,  nr + 4, null, now(), 'test', now() - interval '7 seconds',   now() - interval '2800 milliseconds', 900,  null, null),
    (bs, d, 'ja',      'Rejestrka', true,  nr + 5, 5,    null,  'test', now() - interval '7500 milliseconds', now() - interval '2900 milliseconds', 1500, 5, null),
    (bo, v, 'ja',      'Rejestrka', true,  nr + 6, 5,    null,  'test', now() - interval '8 seconds',   now() - interval '3100 milliseconds', 1500, 5, now() - interval '1 second');
  insert into public.akcja_bieg_wyniki_org (bieg_id, imie, dystans_km, wynik_s, pelnoletnia, zgoda_imie) values (bo, 'Organizatorka', 10, 3100, true, true);

  -- odznaki A: trzy osobiste dziś, jedna sprzed 2 dni; sponsor, Pionier i bieg wirtualny (przez podmianę id: wyzwalacz okna działa tylko przy wstawianiu)
  delete from public.achievements where athlete_id = a and badge_id in ('akcja-sponsor', 'pionier_biegamy', 'akcja-1km');
  insert into public.achievements (athlete_id, badge_id, earned_at) values
    (a, 'test_spt_a1', now() - interval '10 seconds'), (a, 'test_spt_a2', now() - interval '11 seconds'), (a, 'test_spt_a3', now() - interval '12 seconds'),
    (a, 'test_spt_stara', now() - interval '2 days'), (a, 'test_spt_s', now() - interval '9 seconds'), (a, 'test_spt_p', now() - interval '9 seconds'),
    (a, 'bieg-test-spt', now() - interval '9 seconds'), (v, 'test_spt_widz', now() - interval '9 seconds');
  update public.achievements set badge_id = 'akcja-sponsor' where athlete_id = a and badge_id = 'test_spt_s';
  update public.achievements set badge_id = 'pionier_biegamy' where athlete_id = a and badge_id = 'test_spt_p';
  if (select count(*) from public.achievements where athlete_id = a and earned_at > now() - interval '1 minute'
        and badge_id in ('test_spt_a1', 'test_spt_a2', 'test_spt_a3', 'akcja-sponsor', 'pionier_biegamy', 'bieg-test-spt')) <> 6 then
    raise exception 'FAIL 0: odznaki testowe nie weszły'; end if;

  -- obserwacje: A i C (prywatny) obserwują V; B obserwuje V od 8 dni; V obserwuje A i C, nie B ani D
  delete from public.follows where (follower_id, following_id) in ((a, v), (c, v), (b, v), (v, a), (v, b), (v, c), (v, d), (a, d));
  insert into public.follows (follower_id, following_id, created_at) values
    (a, v, now() - interval '3 seconds'), (c, v, now() - interval '2 seconds'), (b, v, now() - interval '8 days'),
    (v, a, now() - interval '1 hour'), (v, c, now() - interval '1 hour');

  r1 := pg_temp.spt_jako(v_u);

  -- 1. treningi: publiczni bez własnych i prywatnych, wszystkie aktywności poza odpoczynkiem, bez odznak w treningach, przyszłości i spoza 7 dni
  select coalesce(jsonb_agg(x order by (x->>'kiedy')::timestamptz desc), '[]'::jsonb) into r2 from jsonb_array_elements(pg_temp.spt_ich(r1, a, 'trening')) x
   where (x->>'kiedy')::timestamptz > now() - interval '1 minute';
  if jsonb_array_length(r2) <> 2 then raise exception 'FAIL 1a: treningi A na pierwszej stronie: % (oczekiwane 2: wybieganie i siłownia)', jsonb_array_length(r2); end if;
  if r2->0->>'typ' <> 'Wybieganie' or (r2->0->>'km')::numeric <> 8.2 or (r2->0->>'kiedy')::timestamptz <> now() - interval '2 seconds' then raise exception 'FAIL 1b: %', r2->0; end if;
  if r2->1->>'typ' <> 'Siłownia' or jsonb_typeof(r2->1->'km') <> 'null' then raise exception 'FAIL 1c: siłownia bez km: %', r2->1; end if;
  if jsonb_array_length(pg_temp.spt_ich(r1, c)) <> 0 then raise exception 'FAIL 1d: prywatny C na tablicy'; end if;
  if not ma_ja then
    if jsonb_array_length(pg_temp.spt_ich(r1, v)) <> 0 then raise exception 'FAIL 1e: V widzi siebie (wersja sprzed 20261242)'; end if;
  else
    if jsonb_array_length(pg_temp.spt_ich(r1, v, 'trening')) is distinct from 1 then raise exception 'FAIL 1e: V (profil publiczny) nie widzi własnego treningu: %', pg_temp.spt_ich(r1, v); end if;
    if (pg_temp.spt_ich(r1, v, 'trening')->0->>'ja')::boolean is distinct from true then raise exception 'FAIL 1e2: własny wpis bez ja = true'; end if;
    if exists (select 1 from jsonb_array_elements(r1->'zdarzenia') x where (x->>'id')::uuid is distinct from v and (x->>'ja')::boolean is distinct from false) then raise exception 'FAIL 1e3: cudzy wpis z ja innym niż false'; end if;
    if (pg_temp.spt_ich(pg_temp.spt_jako(a_u), v, 'trening')->0->>'ja')::boolean is distinct from false then raise exception 'FAIL 1e4: dla A wpis V oznaczony jako własny'; end if;
    if jsonb_array_length(pg_temp.spt_ich(pg_temp.spt_jako(c_u), c)) is distinct from 0 then raise exception 'FAIL 1e5: prywatny C widzi siebie na tablicy (własne tylko przy profilu publicznym)'; end if;
    if jsonb_array_length(pg_temp.spt_ich(pg_temp.spt_jako(v_u, null, null, 20, 'obserwowani'), v)) is distinct from 0 then raise exception 'FAIL 1e6: własne wpisy w zakresie „obserwowani”'; end if;
  end if;
  if jsonb_array_length(pg_temp.spt_ich(pg_temp.spt_jako(a_u), v, 'trening')) <> 1 then raise exception 'FAIL 1f: dla A trening V (publiczny) powinien być'; end if;
  if (pg_temp.spt_ich(r1, d, 'trening')->0->>'imie') is distinct from public.spolecznosc_imie('Al Bo') or jsonb_typeof(pg_temp.spt_ich(r1, d, 'trening')->0->'miasto') <> 'null' then raise exception 'FAIL 1g: krótkie imię D albo puste miasto'; end if;
  if (pg_temp.spt_ich(r1, b, 'trening')->0->>'imie') is distinct from public.spolecznosc_imie('ktos@przyklad.test') or (pg_temp.spt_ich(r1, b, 'trening')->0->>'imie') ~ '@' then raise exception 'FAIL 1h: adres w imieniu B nie zamieniony'; end if;
  r3 := pg_temp.spt_jako(v_u, now() - interval '6 days 22 hours', null, 50);
  if not exists (select 1 from jsonb_array_elements(pg_temp.spt_ich(r3, a, 'trening')) x where (x->>'kiedy')::timestamptz = now() - interval '6 days 23 hours') then
    raise exception 'FAIL 1i: trening sprzed 6 dni 23 h (w oknie 7 dni) nie wrócił na dalszej stronie'; end if;
  if exists (select 1 from jsonb_array_elements(pg_temp.spt_ich(r3, a, 'trening')) x where (x->>'kiedy')::timestamptz <= now() - interval '7 days') then
    raise exception 'FAIL 1j: trening spoza 7 dni'; end if;
  n := n + 10;

  -- 2. kształt: pola wyniku i KAŻDEGO zdarzenia (także prawdziwych), nic z nazwiska, adresu, prywatnych, zapisów, dzieci ani organizatora
  if pg_temp.spt_klucze(r1) <> 'dalej,dla_ciebie,tydzien,zdarzenia' then raise exception 'FAIL 2a: pola wyniku %', pg_temp.spt_klucze(r1); end if;
  for e in select x from jsonb_array_elements(r1->'zdarzenia') x loop
    select case e->>'rodzaj' when 'trening' then POLA_TRENING when 'zapis' then POLA_BIEG when 'ukonczenie' then POLA_BIEG when 'odznaki' then POLA_ODZNAKI end into oczek;
    if pg_temp.spt_klucze(e - 'ja' - 'ksztalt') is distinct from oczek or (ma_ja and not (e ? 'ja')) or ((e ? 'ksztalt') and not (ma_ksztalt and e->>'rodzaj' = 'trening')) then
      raise exception 'FAIL 2b: zdarzenie % ma pola %', e->>'rodzaj', pg_temp.spt_klucze(e); end if;
    if position('@' in coalesce(e->>'imie', '@')) > 0 then raise exception 'FAIL 2c: imię z adresem albo puste'; end if;
  end loop;
  tekst := r1::text;
  if tekst ~* (case when ma_ja then '(Testowa|Kowal|przyklad|Cichy|Ukryte|Testowy|Rejestrka|Dzieciak|Organizatorka)' else '(Testowa|Kowal|przyklad|Cichy|Ukryte|Widz|Rejestrka|Dzieciak|Organizatorka)' end) then
    raise exception 'FAIL 2d: w wyniku jest nazwisko, adres, profil prywatny albo własny, imię z zapisu, dziecka albo wpis organizatora'; end if;
  if exists (select 1 from (select jsonb_object_keys(r1) k
                             union all select jsonb_object_keys(x) from jsonb_array_elements(r1->'zdarzenia') x
                             union all select jsonb_object_keys(x) from jsonb_array_elements(r1->'dla_ciebie') x) q
              where q.k ~* '^(wynik_s|czas|czas_s|numer|tempo|pace|duration|kwota.*|stawka.*|.*_zl|.*_gr|comment|feel|strava_link|external_id|avatar_url|full_name|email)$') then
    raise exception 'FAIL 2e: zakazane pole w wyniku'; end if;
  n := n + 5;

  -- 3. zapis i ukończenie biegu: tylko A (publiczny, 'ja', zgoda); nazwa biegu z bazy; km bez czasu
  r2 := pg_temp.spt_ich(r1, a, 'zapis');
  if jsonb_array_length(r2) <> 1 or r2->0->>'bieg' <> (select left(nazwa, 80) from public.akcja_biegi where id = bo)
     or r2->0->>'slug' <> (select slug from public.akcja_biegi where id = bo) or (r2->0->>'km')::numeric <> 10 or r2->0->>'imie' <> 'Zuzanna' then
    raise exception 'FAIL 3a: zapis A %', r2; end if;
  r2 := pg_temp.spt_ich(r1, a, 'ukonczenie');
  if jsonb_array_length(r2) <> 1 or (r2->0->>'km')::numeric <> 10 or (r2->0->>'kiedy')::timestamptz <> now() - interval '2500 milliseconds' then
    raise exception 'FAIL 3b: ukończenie A %', r2; end if;
  if exists (select 1 from jsonb_array_elements(r1->'zdarzenia') x where x->>'id' = any (array[b::text, c::text, d::text]) and x->>'rodzaj' in ('zapis', 'ukonczenie')) then
    raise exception 'FAIL 3c: zapis bez zgody, prywatny, dziecka albo w szkicu/teście na tablicy'; end if;
  if jsonb_array_length(pg_temp.spt_ich(pg_temp.spt_jako(a_u), v, 'zapis')) <> 0 then raise exception 'FAIL 3d: wycofany zapis V na tablicy'; end if;
  n := n + 4;

  -- 4. odznaki: jeden wiersz na osobę i dobę; bez sponsora, Pioniera i biegu; starsza doba osobno
  /* tylko wiersz dzisiejszy: to, czy pierwsza strona (50 zdarzeń) sięga do odznaki sprzed 2 dni, zależy od ruchu w bazie (1.12.2026: sięgała, test padał) */
  select coalesce(jsonb_agg(x), '[]'::jsonb) into r2 from jsonb_array_elements(pg_temp.spt_ich(r1, a, 'odznaki')) x where (x->>'kiedy')::timestamptz > now() - interval '1 minute';
  if jsonb_array_length(r2) <> 1 or (r2->0->>'ile')::int <> 3 or r2->0->'odznaki' <> '["test_spt_a1", "test_spt_a2", "test_spt_a3"]'::jsonb
     or (r2->0->>'kiedy')::timestamptz <> now() - interval '10 seconds' then
    raise exception 'FAIL 4a: odznaki A dziś % (sponsor, Pionier albo bieg przeszły?)', r2; end if;
  if tekst ~ '(akcja-sponsor|pionier_biegamy|bieg-test-spt)' then raise exception 'FAIL 4b: sponsor, Pionier albo odznaka biegu w wyniku'; end if;
  r3 := pg_temp.spt_jako(v_u, now() - interval '2 days' + interval '1 microsecond', null, 50);
  if not (pg_temp.spt_ich(r3, a, 'odznaki') @> '[{"odznaki": ["test_spt_stara"], "ile": 1}]'::jsonb) then raise exception 'FAIL 4c: odznaka sprzed 2 dni osobno'; end if;
  n := n + 3;

  -- 5. profil przestawiony na prywatny znika od razu (treningi, zapis, ukończenie, odznaki, „dla Ciebie”); z powrotem = jak na początku
  update public.athletes set is_public = false where id = a;
  r2 := pg_temp.spt_jako(v_u);
  if jsonb_array_length(pg_temp.spt_ich(r2, a)) <> 0 or r2->'dla_ciebie' @> jsonb_build_array(jsonb_build_object('id', a)) then raise exception 'FAIL 5a: A prywatny, a dalej na tablicy'; end if;
  update public.athletes set is_public = true where id = a;
  if pg_temp.spt_jako(v_u) <> r1 then raise exception 'FAIL 5b: A z powrotem publiczny, a wynik inny niż na początku'; end if;
  n := n + 2;

  -- 6. „dla Ciebie”: A (publiczny, 3 s temu) tak; C (prywatny) i B (8 dni) nie; tylko pytający; tylko pierwsza strona
  if not (r1->'dla_ciebie' @> jsonb_build_array(jsonb_build_object('rodzaj', 'obserwuje', 'id', a, 'imie', 'Zuzanna', 'kiedy', now() - interval '3 seconds'))) then
    raise exception 'FAIL 6a: brak A w „dla Ciebie”: %', r1->'dla_ciebie'; end if;
  if r1->'dla_ciebie' @> jsonb_build_array(jsonb_build_object('id', c)) or r1->'dla_ciebie' @> jsonb_build_array(jsonb_build_object('id', b))
     or jsonb_array_length(r1->'dla_ciebie') > 3 then raise exception 'FAIL 6b: prywatny, stary albo za dużo w „dla Ciebie”'; end if;
  if exists (select 1 from jsonb_array_elements(r1->'dla_ciebie') x where x->>'rodzaj' = 'obserwuje' and pg_temp.spt_klucze(x) <> 'awatar,id,imie,kiedy,rodzaj') then raise exception 'FAIL 6c: pola „dla Ciebie”'; end if;
  if pg_temp.spt_jako(d_u)->'dla_ciebie' @> jsonb_build_array(jsonb_build_object('id', a, 'kiedy', now() - interval '3 seconds')) then raise exception 'FAIL 6d: cudza obserwacja w „dla Ciebie”'; end if;
  if jsonb_typeof(pg_temp.spt_jako(v_u, now(), null, 5)->'dla_ciebie') <> 'null' then raise exception 'FAIL 6e: „dla Ciebie” na dalszej stronie'; end if;
  n := n + 5;

  -- 7. „obserwowani”: tylko osoby, które V obserwuje, i tylko publiczne
  r2 := pg_temp.spt_jako(v_u, null, null, 50, 'obserwowani');
  if (select count(*) from jsonb_array_elements(pg_temp.spt_ich(r2, a, 'trening')) x where (x->>'kiedy')::timestamptz > now() - interval '1 minute') <> 2 then
    raise exception 'FAIL 7a: obserwowany A bez treningów'; end if;
  if exists (select 1 from jsonb_array_elements(r2->'zdarzenia') x
              where not exists (select 1 from public.follows f where f.follower_id = v and f.following_id::text = x->>'id')) then
    raise exception 'FAIL 7b: w „obserwowanych” ktoś, kogo V nie obserwuje'; end if;
  if jsonb_array_length(pg_temp.spt_ich(r2, c)) <> 0 or jsonb_array_length(pg_temp.spt_ich(r2, d)) <> 0 then raise exception 'FAIL 7c: prywatny albo nieobserwowany'; end if;
  if pg_temp.spt_jako(v_u, null, null, 50, 'cokolwiek') <> r1 then raise exception 'FAIL 7d: nieznany zakres = wszyscy'; end if;
  n := n + 4;

  -- 8. kursor: cała lista stronami po 7 = bez powtórek, malejąco, koniec z dalej = null; początek = jedna strona 50
  przed := null; pk := null;
  loop
    r2 := pg_temp.spt_jako(v_u, przed, pk, 7);
    if przed is not null and jsonb_typeof(r2->'dla_ciebie') <> 'null' then raise exception 'FAIL 8a: „dla Ciebie” na stronie %', strony; end if;
    if jsonb_array_length(r2->'zdarzenia') > 7 then raise exception 'FAIL 8b: strona większa niż p_ile'; end if;
    for e in select x from jsonb_array_elements(r2->'zdarzenia') x loop
      if poprz is not null and (e->>'kiedy')::timestamptz > poprz then raise exception 'FAIL 8c: kolejność nie malejąca'; end if;
      poprz := (e->>'kiedy')::timestamptz; klucze := klucze || (e->>'klucz');
    end loop;
    strony := strony + 1;
    if strony > 300 then raise exception 'FAIL 8d: kursor się zapętla'; end if;
    exit when jsonb_typeof(r2->'dalej') is distinct from 'object';
    if jsonb_array_length(r2->'zdarzenia') <> 7 then raise exception 'FAIL 8e: niepełna strona, a dalej nie jest puste'; end if;
    przed := (r2->'dalej'->>'kiedy')::timestamptz; pk := r2->'dalej'->>'klucz';
  end loop;
  if (select count(distinct k) from unnest(klucze) k) <> coalesce(array_length(klucze, 1), 0) then raise exception 'FAIL 8f: powtórki na kolejnych stronach'; end if;
  if klucze[1:50] is distinct from (select array_agg(x->>'klucz' order by i) from jsonb_array_elements(r1->'zdarzenia') with ordinality q(x, i)) then
    raise exception 'FAIL 8g: strony po 7 nie dają tej samej kolejności co jedna strona 50'; end if;
  if (array_length(klucze, 1) > 50) <> (jsonb_typeof(r1->'dalej') = 'object') then raise exception 'FAIL 8h: dalej na stronie 50 niezgodne z długością listy'; end if;
  -- remis czasu na granicy stron: dwie chwile po pięć treningów (id z md5, więc kolejność kluczy znana); jedna grupa zapisana rosnąco po kluczu,
  -- druga malejąco — kolejność bez klucza wychodzi na jednej z nich niezależnie od planu (skan indeksu albo tabeli oddaje remisy w kolejności zapisu).
  -- Strony po 1 = wszystkie pięć, każdy raz, malejąco po kluczu.
  for nr_s in 1..2 loop
    t := now() - (20 + 10 * nr_s) * interval '1 second';
    insert into public.training_logs (id, athlete_id, distance_km, duration, training_type, logged_at, source)
    select q.id, case when q.g % 2 = 0 then a else d end, 2.0, '10:00', 'Spokojny', t, 'manual'
      from (select g, md5('spt-remis-' || nr_s || '-' || g)::uuid as id from generate_series(1, 5) g) q
     order by case when nr_s = 1 then ('t:' || q.id::text) collate "C" end asc, case when nr_s = 2 then ('t:' || q.id::text) collate "C" end desc;
    klucze := '{}'; przed := t + interval '1 microsecond'; pk := null;
    for g_s in 1..5 loop
      r2 := pg_temp.spt_jako(v_u, przed, pk, 1);
      if (r2->'zdarzenia'->0->>'kiedy')::timestamptz is distinct from t then raise exception 'FAIL 8i: remis czasu (grupa %): strona % bez zdarzenia z chwili remisu', nr_s, g_s; end if;
      klucze := klucze || (r2->'zdarzenia'->0->>'klucz'); przed := (r2->'dalej'->>'kiedy')::timestamptz; pk := r2->'dalej'->>'klucz';
    end loop;
    if klucze is distinct from (select array_agg('t:' || l.id::text order by ('t:' || l.id::text) collate "C" desc) from public.training_logs l
                                 where l.logged_at = t and l.athlete_id in (a, d)) then
      raise exception 'FAIL 8k: remis czasu (grupa %): strony po 1 zgubiły, powtórzyły albo przestawiły zdarzenia', nr_s; end if;
  end loop;
  if jsonb_array_length(pg_temp.spt_jako(v_u, null, null, 0)->'zdarzenia') <> 1 or jsonb_array_length(pg_temp.spt_jako(v_u, null, null, 500)->'zdarzenia') > 50 then
    raise exception 'FAIL 8j: p_ile poza 1–50'; end if;
  n := n + 11;

  -- 11. (20261235) tydzień: te same osoby co zdarzenia PLUS własne; prywatni nie; odpoczynek, wpisy odznak, przyszłość i starsze niż 7 dni nie;
  --     tylko pierwsza strona; „obserwowani” zawęża. Prawdziwe dane zostają w bazie, więc liczymy różnicą.
  rb := pg_temp.spt_jako(v_u);
  if pg_temp.spt_klucze(rb->'tydzien') <> 'km,odznak,osob,treningow' then raise exception 'FAIL 11a: pola tygodnia %', pg_temp.spt_klucze(rb->'tydzien'); end if;
  update public.athletes set is_public = false where id = a;
  r2 := pg_temp.spt_jako(v_u);
  update public.athletes set is_public = true where id = a;
  -- A w oknie (testowe: wybieganie 8,2, siłownia bez km, spokojny 6,0 sprzed 6 dni 23 h, 3 remisowe; plus prawdziwe treningi tego konta): liczone osobnym zapytaniem
  select count(*), coalesce(sum(l.distance_km) filter (where l.distance_km > 0 and (public.is_run_type(l.training_type) or lower(btrim(l.training_type)) in ('spacer', 'marsz', 'nordic walking'))), 0) into a_n, a_km from public.training_logs l
   where l.athlete_id = a and l.logged_at > now() - interval '7 days' and l.logged_at <= now() and l.training_type is not null
     and l.training_type not like '\_\_badge\_\_%' and lower(btrim(l.training_type)) <> 'odpoczynek';
  if a_n < 6 then raise exception 'FAIL 11b: A ma w oknie % treningów (testowych jest 6)', a_n; end if;
  if (rb->'tydzien'->>'treningow')::int - (r2->'tydzien'->>'treningow')::int <> a_n or (rb->'tydzien'->>'osob')::int - (r2->'tydzien'->>'osob')::int <> 1
     or abs((rb->'tydzien'->>'km')::numeric - (r2->'tydzien'->>'km')::numeric - a_km) > 0.11 then
    raise exception 'FAIL 11b: tydzień bez A: % → % (odpoczynek, wpis odznaki, przyszłość albo 8 dni policzone? prywatny dalej w sumie?)', rb->'tydzien', r2->'tydzien'; end if;
  if (rb->'tydzien'->>'odznak')::int - (r2->'tydzien'->>'odznak')::int <> 4 then
    raise exception 'FAIL 11c: odznaki tygodnia A: % (sponsor, Pionier albo odznaka biegu policzone?)', (rb->'tydzien'->>'odznak')::int - (r2->'tydzien'->>'odznak')::int; end if;
  -- własne wchodzą do sumy także przy profilu prywatnym; dla innych prywatny V znika z sumy
  r3 := pg_temp.spt_jako(d_u);
  update public.athletes set is_public = false where id = v;
  if pg_temp.spt_jako(v_u)->'tydzien' <> rb->'tydzien' then raise exception 'FAIL 11d: własne treningi przy profilu prywatnym wypadły z sumy'; end if;
  if (r3->'tydzien'->>'treningow')::int - (pg_temp.spt_jako(d_u)->'tydzien'->>'treningow')::int <> 1 then raise exception 'FAIL 11e: prywatny V dalej w cudzej sumie'; end if;
  update public.athletes set is_public = true where id = v;
  -- własny nowy trening od razu w sumie (wyzwalacz nie pozwala przesuwać cudzych wpisów w czasie, więc dokładamy wpis)
  insert into public.training_logs (athlete_id, distance_km, duration, training_type, logged_at, source) values (v, 3.3, '20:00', 'Spokojny', now() - interval '900 milliseconds', 'manual');
  r3 := pg_temp.spt_jako(v_u);
  if (r3->'tydzien'->>'treningow')::int - (rb->'tydzien'->>'treningow')::int <> 1 or abs((r3->'tydzien'->>'km')::numeric - (rb->'tydzien'->>'km')::numeric - 3.3) > 0.11
     or (r3->'tydzien'->>'osob')::int <> (rb->'tydzien'->>'osob')::int then raise exception 'FAIL 11f: własny trening V nie wszedł do sumy: % → %', rb->'tydzien', r3->'tydzien'; end if;
  if jsonb_typeof(pg_temp.spt_jako(v_u, now(), null, 5)->'tydzien') <> 'null' then raise exception 'FAIL 11g: tydzień na dalszej stronie'; end if;
  -- km razem tylko na nogach: długi rower, pływanie i siłownia z km dokładają treningi, ale nie kilometry; spacer, marsz i nordic walking dokładają km
  insert into public.training_logs (athlete_id, distance_km, duration, training_type, logged_at, source) values
    (a, 80.0, '3:00:00', 'Rower', now() - interval '700 milliseconds', 'manual'), (a, 2.5, '50:00', 'Pływanie', now() - interval '710 milliseconds', 'manual'),
    (a, 4.0, '40:00', 'Siłownia', now() - interval '720 milliseconds', 'manual'), (a, 9.0, '60:00', 'Zastępczy', now() - interval '730 milliseconds', 'manual');
  r2 := pg_temp.spt_jako(v_u);
  if (r2->'tydzien'->>'km')::numeric <> (r3->'tydzien'->>'km')::numeric or (r2->'tydzien'->>'treningow')::int - (r3->'tydzien'->>'treningow')::int <> 4 then
    raise exception 'FAIL 11j: rower, pływanie, siłownia albo „zastępczy” w km razem: % → %', r3->'tydzien', r2->'tydzien'; end if;
  insert into public.training_logs (athlete_id, distance_km, duration, training_type, logged_at, source) values
    (a, 3.0, '35:00', 'Spacer', now() - interval '740 milliseconds', 'manual'), (a, 2.0, '25:00', ' nordic walking ', now() - interval '750 milliseconds', 'manual'),
    (a, 1.5, '20:00', 'Marsz', now() - interval '760 milliseconds', 'manual'), (a, 5.0, '25:00', 'Tempo', now() - interval '770 milliseconds', 'manual');
  if abs((pg_temp.spt_jako(v_u)->'tydzien'->>'km')::numeric - (r2->'tydzien'->>'km')::numeric - 11.5) > 0.11 then
    raise exception 'FAIL 11k: spacer, nordic walking, marsz i bieg tempowy powinny dodać 11,5 km: % → %', r2->'tydzien'->>'km', pg_temp.spt_jako(v_u)->'tydzien'->>'km'; end if;
  r2 := pg_temp.spt_jako(v_u, null, null, 50, 'obserwowani');
  delete from public.follows where follower_id = v and following_id = a;
  r3 := pg_temp.spt_jako(v_u, null, null, 50, 'obserwowani');
  if (r2->'tydzien'->>'treningow')::int - (r3->'tydzien'->>'treningow')::int <> a_n + 8 or (r2->'tydzien'->>'osob')::int - (r3->'tydzien'->>'osob')::int <> 1 then
    raise exception 'FAIL 11h: tydzień „obserwowanych” nie zawęża do obserwowanych: % → %', r2->'tydzien', r3->'tydzien'; end if;
  if (r2->'tydzien'->>'treningow')::int >= (pg_temp.spt_jako(v_u)->'tydzien'->>'treningow')::int then raise exception 'FAIL 11i: „obserwowani” liczą wszystkich'; end if;
  insert into public.follows (follower_id, following_id, created_at) values (v, a, now() - interval '1 hour');
  n := n + 11;

  -- 12. (20261235) miniatura zdjęcia: znacznik czasu pliku avatars/<id>.jpg.mini albo null; inna nazwa się nie liczy; także w „dla Ciebie”
  mini := 'avatars/' || a::text || '.jpg.mini';
  if not exists (select 1 from storage.objects o where o.bucket_id = 'biegamy-assets' and o.name = mini) then
    insert into storage.objects (bucket_id, name) values ('biegamy-assets', mini);
  end if;
  if not exists (select 1 from storage.objects o where o.bucket_id = 'biegamy-assets' and o.name = 'avatars/' || d::text || '.mini.jpg') then
    insert into storage.objects (bucket_id, name) values ('biegamy-assets', 'avatars/' || d::text || '.mini.jpg');
  end if;
  select extract(epoch from max(o.updated_at))::bigint into wersja from storage.objects o where o.bucket_id = 'biegamy-assets' and o.name = mini;
  r2 := pg_temp.spt_jako(v_u);
  if wersja is null or exists (select 1 from jsonb_array_elements(pg_temp.spt_ich(r2, a)) x where (x->>'awatar')::bigint is distinct from wersja) or jsonb_array_length(pg_temp.spt_ich(r2, a)) = 0 then
    raise exception 'FAIL 12a: awatar A w zdarzeniach inny niż znacznik pliku %', wersja; end if;
  if exists (select 1 from jsonb_array_elements(pg_temp.spt_ich(r2, d)) x
              where (x->>'awatar')::bigint is distinct from (select extract(epoch from max(o.updated_at))::bigint from storage.objects o where o.bucket_id = 'biegamy-assets' and o.name = 'avatars/' || d::text || '.jpg.mini')) then
    raise exception 'FAIL 12b: awatar D z pliku o innej nazwie'; end if;
  if not (r2->'dla_ciebie' @> jsonb_build_array(jsonb_build_object('id', a, 'awatar', wersja))) then raise exception 'FAIL 12c: awatar w „dla Ciebie”: %', r2->'dla_ciebie'; end if;
  if r2::text ~ 'jpg\.mini|storage|biegamy-assets' then raise exception 'FAIL 12d: w wyniku jest adres albo nazwa pliku (ma być sama liczba)'; end if;
  n := n + 4;

  -- 13. (20261236) brawa: każdy widzi liczbę i własne; tylko autor imiona; nie sobie; tylko zdarzenia z tablicy; limit; tabela zamknięta
  tb := to_regclass('public.spolecznosc_brawa');
  if tb is null then raise exception 'FAIL 13: brak tabeli braw (bez wdrożenia: SPT_Z_MIGRACJA=1)'; end if;
  rb := pg_temp.spt_jako(v_u);
  k_t := (select x->>'klucz' from jsonb_array_elements(pg_temp.spt_ich(rb, a, 'trening')) x where x->>'typ' = 'Wybieganie' limit 1);
  k_o := (select x->>'klucz' from jsonb_array_elements(pg_temp.spt_ich(rb, a, 'odznaki')) x order by (x->>'kiedy')::timestamptz desc limit 1);
  k_z := pg_temp.spt_ich(rb, a, 'zapis')->0->>'klucz';
  if k_t is null or k_o is null or k_z is null then raise exception 'FAIL 13a: brak kluczy zdarzeń A (%, %, %)', k_t, k_o, k_z; end if;
  if exists (select 1 from jsonb_array_elements(rb->'zdarzenia') x where (x->>'brawa')::int <> (select count(*) from public.spolecznosc_brawa b where b.klucz = x->>'klucz') or (x->>'moje')::boolean) then
    raise exception 'FAIL 13b: liczniki braw przed pierwszym brawem'; end if;
  b1 := pg_temp.spt_brawo(v_u, k_t);
  if b1 <> '{"moje": true, "ile": 1}'::jsonb then raise exception 'FAIL 13c: pierwsze brawo V: %', b1; end if;
  b1 := pg_temp.spt_brawo(d_u, k_t);
  if b1 <> '{"moje": true, "ile": 2}'::jsonb then raise exception 'FAIL 13d: drugie brawo (D): %', b1; end if;
  if pg_temp.spt_brawo(c_u, k_t) <> '{"moje": true, "ile": 3}'::jsonb then raise exception 'FAIL 13e: brawo od profilu prywatnego (C)'; end if;
  if pg_temp.spt_brawo(v_u, k_o) ->> 'ile' <> '1' or pg_temp.spt_brawo(v_u, k_z) ->> 'ile' <> '1' then raise exception 'FAIL 13f: brawo dla odznak i zapisu na bieg'; end if;
  r2 := pg_temp.spt_jako(v_u);
  if not (pg_temp.spt_ich(r2, a) @> jsonb_build_array(jsonb_build_object('klucz', k_t, 'brawa', 3, 'moje', true), jsonb_build_object('klucz', k_o, 'brawa', 1, 'moje', true))) then
    raise exception 'FAIL 13g: liczniki w tablicy V'; end if;
  r3 := pg_temp.spt_jako(b_u);
  if not (pg_temp.spt_ich(r3, a) @> jsonb_build_array(jsonb_build_object('klucz', k_t, 'brawa', 3, 'moje', false))) then raise exception 'FAIL 13h: B widzi liczbę, a nie „moje”'; end if;
  if r3::text ~ '(Cichy|"osoby")' or r2::text ~ '(Cichy|"osoby")' or exists (select 1 from jsonb_array_elements(r3->'dla_ciebie') x where x->>'rodzaj' = 'brawa') then
    raise exception 'FAIL 13i: ktoś poza autorem widzi, kto bił brawo'; end if;
  -- autor (A) widzi imiona w „dla Ciebie”: do 3 osób na zdarzenie, id tylko publicznych; D ma krótkie imię → Zawodnik
  r3 := pg_temp.spt_jako(a_u);
  select x into b1 from jsonb_array_elements(r3->'dla_ciebie') x where x->>'rodzaj' = 'brawa' and x->>'klucz' = k_t;
  if b1 is null or (b1->>'ile')::int <> 3 or pg_temp.spt_klucze(b1) <> 'co,ile,kiedy,klucz,osoby,rodzaj' or b1->'co'->>'typ' <> 'Wybieganie' or (b1->'co'->>'km')::numeric <> 8.2 then
    raise exception 'FAIL 13j: brawa w „dla Ciebie” autora: %', b1; end if;
  if ma_dla48 then   -- 20261248: jeden wiersz, najnowsze imię (C, profil prywatny: autor widzi imię, bez id)
    if jsonb_array_length(b1->'osoby') <> 1 or b1->'osoby'->0->>'imie' is distinct from 'Cichy' or jsonb_typeof(b1->'osoby'->0->'id') <> 'null' then
      raise exception 'FAIL 13k: najnowsze imię w „dla Ciebie” (20261248): %', b1->'osoby'; end if;
  elsif not (b1->'osoby' @> jsonb_build_array(jsonb_build_object('id', v, 'imie', 'Widz'), jsonb_build_object('id', d, 'imie', zast), jsonb_build_object('imie', 'Cichy')))
     or exists (select 1 from jsonb_array_elements(b1->'osoby') x where x->>'imie' = 'Cichy' and jsonb_typeof(x->'id') <> 'null') or jsonb_array_length(b1->'osoby') <> 3 then
    raise exception 'FAIL 13k: imiona bijących brawo (id prywatnego ma być puste): %', b1->'osoby'; end if;
  if b1::text ~ '(Testowy|Bo)' then raise exception 'FAIL 13l: nazwisko w brawach'; end if;
  if (select count(*) from jsonb_array_elements(r3->'dla_ciebie') x where x->>'rodzaj' = 'brawa') <> 3 then raise exception 'FAIL 13m: trzy zdarzenia A z brawami'; end if;
  if exists (select 1 from jsonb_array_elements(pg_temp.spt_jako(d_u)->'dla_ciebie') x where x->>'rodzaj' = 'brawa' and x->>'klucz' = k_t) then raise exception 'FAIL 13n: cudze brawa w „dla Ciebie”'; end if;
  -- cofnięcie; nie sobie; tylko zdarzenia z tablicy
  if pg_temp.spt_brawo(v_u, k_t) <> '{"moje": false, "ile": 2}'::jsonb then raise exception 'FAIL 13o: cofnięcie brawa'; end if;
  if pg_temp.spt_brawo(a_u, k_t) <> '{"blad": "wlasne"}'::jsonb then raise exception 'FAIL 13p: brawo sobie'; end if;
  k_c := 't:' || (select l.id::text from public.training_logs l where l.athlete_id = c order by l.logged_at desc limit 1);
  k_odp := 't:' || (select l.id::text from public.training_logs l where l.athlete_id = a and l.training_type = 'Odpoczynek' order by l.logged_at desc limit 1);
  if pg_temp.spt_brawo(v_u, k_c) <> '{"blad": "brak"}'::jsonb then raise exception 'FAIL 13q: brawo dla treningu profilu prywatnego'; end if;
  if pg_temp.spt_brawo(v_u, k_odp) <> '{"blad": "brak"}'::jsonb then raise exception 'FAIL 13r: brawo dla odpoczynku'; end if;
  if pg_temp.spt_brawo(v_u, 't:' || (select l.id::text from public.training_logs l where l.athlete_id = a and l.logged_at = now() - interval '8 days')) <> '{"blad": "brak"}'::jsonb then raise exception 'FAIL 13s: brawo dla treningu sprzed 8 dni'; end if;
  if pg_temp.spt_brawo(v_u, 'z:' || (select u.id::text from public.akcja_bieg_uczestnicy u where u.konto_id = b and u.bieg_id = bo)) <> '{"blad": "brak"}'::jsonb then raise exception 'FAIL 13t: brawo dla zapisu bez zgody na imię'; end if;
  if exists (select 1 from unnest(array['x', '', 't:nie-uuid', 'o:' || a::text || ':2026-13-45', 'o:' || a::text, 't:' || a::text, k_t || ' ', k_t || E'\n', 'T:' || substr(k_t, 3)]) kl where pg_temp.spt_brawo(v_u, kl) <> '{"blad": "brak"}'::jsonb)
     or pg_temp.spt_brawo(v_u, null) <> '{"blad": "brak"}'::jsonb then raise exception 'FAIL 13u: zły klucz nie daje „brak”'; end if;
  if (select count(*) from public.spolecznosc_brawa where kto = v) <> 2 then raise exception 'FAIL 13v: po odmowach liczba braw V się zmieniła'; end if;
  -- profil autora prywatny: brawa niemożliwe i niewidoczne; po powrocie są z powrotem
  update public.athletes set is_public = false where id = a;
  if pg_temp.spt_brawo(d_u, k_o) <> '{"blad": "brak"}'::jsonb then raise exception 'FAIL 13w: brawo dla zdarzenia profilu, który stał się prywatny'; end if;
  if exists (select 1 from jsonb_array_elements(pg_temp.spt_jako(a_u)->'dla_ciebie') x where x->>'rodzaj' = 'brawa') then raise exception 'FAIL 13x: brawa przy profilu prywatnym autora'; end if;
  update public.athletes set is_public = true where id = a;
  if not (pg_temp.spt_ich(pg_temp.spt_jako(b_u), a) @> jsonb_build_array(jsonb_build_object('klucz', k_t, 'brawa', 2))) then raise exception 'FAIL 13y: brawa po powrocie profilu na publiczny'; end if;
  -- limit 60 nowych braw na godzinę; cofnięcie działa mimo limitu; sprzątanie starszych niż 30 dni
  if (pg_temp.spt_brawo(b_u, k_o)->>'moje')::boolean is distinct from true then raise exception 'FAIL 13yy: brawo B przed limitem'; end if;
  insert into public.spolecznosc_brawa (kto, komu, klucz, utworzono) select b, a, 'test-limit-' || g, now() - interval '10 minutes' from generate_series(1, 60) g;
  insert into public.spolecznosc_brawa (kto, komu, klucz, utworzono) values (b, a, 'test-stare', now() - interval '31 days');
  if pg_temp.spt_brawo(b_u, k_t) <> '{"blad": "limit"}'::jsonb then raise exception 'FAIL 13z: limit 60 na godzinę'; end if;
  if (pg_temp.spt_brawo(d_u, k_t)->>'moje')::boolean then raise exception 'FAIL 13za: cofnięcie brawa D'; end if;
  if (pg_temp.spt_brawo(b_u, k_o)->>'moje')::boolean is distinct from false then raise exception 'FAIL 13zh: przy limicie nie da się cofnąć własnego brawa'; end if;
  if exists (select 1 from public.spolecznosc_brawa where klucz = 'test-stare') then raise exception 'FAIL 13zb: brawa starsze niż 30 dni nie posprzątane'; end if;
  -- tabela zamknięta dla przeglądarki; gość nie woła; pomocnik zamknięty; kaskada z kontem
  if has_table_privilege('authenticated', tb, 'SELECT') or has_table_privilege('authenticated', tb, 'INSERT') or has_table_privilege('authenticated', tb, 'DELETE') or has_table_privilege('anon', tb, 'SELECT')
     or not (select relrowsecurity from pg_class where oid = tb) or exists (select 1 from pg_policies where tablename = 'spolecznosc_brawa') then raise exception 'FAIL 13zc: tabela braw otwarta dla przeglądarki'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', v_u, 'role', 'authenticated')::text, true); execute 'set local role authenticated';
  begin perform 1 from public.spolecznosc_brawa limit 1; raise exception 'FAIL 13zd: zalogowany czyta tabelę braw'; exception when insufficient_privilege then null; end;
  begin perform public.spolecznosc_zdarzenie(k_t); raise exception 'FAIL 13ze: zalogowany woła pomocnika'; exception when insufficient_privilege then null; end;
  reset role;
  perform set_config('request.jwt.claims', '{"role":"anon"}', true); execute 'set local role anon';
  begin perform public.spolecznosc_brawo(k_t); raise exception 'FAIL 13zf: gość bije brawo'; exception when insufficient_privilege then null; end;
  reset role;
  if (select count(*) from pg_constraint where conrelid = tb and contype = 'f' and confdeltype = 'c') <> 2 then raise exception 'FAIL 13zg: brawa nie znikają z kontem (brak kaskady)'; end if;
  n := n + 35;

  -- 9. gość odrzucony; bez konta w żądaniu = null; pomocniki zamknięte; ustawienia funkcji
  perform set_config('request.jwt.claims', '{"role":"anon"}', true); execute 'set local role anon';
  begin perform public.spolecznosc_tablica(); raise exception 'FAIL 9a: gość woła funkcję'; exception when insufficient_privilege then null; end;
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', v_u, 'role', 'authenticated')::text, true); execute 'set local role authenticated';
  begin perform public.spolecznosc_odznaka_jawna('x'); raise exception 'FAIL 9b: zalogowany woła pomocnika'; exception when insufficient_privilege then null; end;
  begin perform public.spolecznosc_imie('x'); raise exception 'FAIL 9c: zalogowany woła pomocnika'; exception when insufficient_privilege then null; end;
  reset role;
  perform set_config('request.jwt.claims', '', true);
  if public.spolecznosc_tablica() is not null then raise exception 'FAIL 9d: bez konta w żądaniu wynik nie jest pusty'; end if;
  if has_function_privilege('anon', p, 'EXECUTE') or not has_function_privilege('authenticated', p, 'EXECUTE') then raise exception 'FAIL 9e: uprawnienia'; end if;
  if exists (select 1 from pg_proc, aclexplode(proacl) x where pg_proc.oid = p and x.grantee = 0 and x.privilege_type = 'EXECUTE') then raise exception 'FAIL 9f: PUBLIC ma EXECUTE'; end if;
  if not (select prosecdef and provolatile = 's' and 'search_path=""' = any (proconfig) from pg_proc where oid = p) then raise exception 'FAIL 9g: SECURITY DEFINER, STABLE, stały search_path'; end if;
  n := n + 7;

  -- 10. kafel: sponsor i Pionier nigdy; inna odznaka akcji dalej tak
  r2 := pg_temp.spt_dzis(v_u);
  if pg_temp.spt_klucze(r2) <> 'biegi,km,miasta,od_polnocy,odznaka,osob' then raise exception 'FAIL 10a: pola kafla %', pg_temp.spt_klucze(r2); end if;
  update public.achievements set earned_at = now() - interval '8 days'
   where athlete_id = a and badge_id not in ('akcja-sponsor', 'pionier_biegamy') and earned_at > now() - interval '7 days';
  update public.athletes x set is_public = false
   where x.id not in (a, v) and exists (select 1 from public.achievements ac where ac.athlete_id = x.id and ac.earned_at > now() - interval '7 days' and ac.earned_at <= now());
  r2 := pg_temp.spt_dzis(v_u);
  if jsonb_typeof(r2->'odznaka') <> 'null' then raise exception 'FAIL 10b: kafel pokazuje %', r2->'odznaka'; end if;
  insert into public.achievements (athlete_id, badge_id, earned_at) values (a, 'test_spt_1km', now() - interval '20 seconds');
  update public.achievements set badge_id = 'akcja-1km' where athlete_id = a and badge_id = 'test_spt_1km';
  r2 := pg_temp.spt_dzis(v_u);
  if r2->'odznaka'->>'odznaka' is distinct from 'akcja-1km' or (r2->'odznaka'->>'id')::uuid <> a then raise exception 'FAIL 10c: odznaka akcji (nie sponsor) powinna zostać: %', r2->'odznaka'; end if;
  n := n + 3;

  -- 12. (20261246) publiczny kształt trasy przy treningu: tylko ksztalt_pub, tylko przy zgodzie autora i profilu publicznym, na żywo
  select id into lg_a from public.training_logs where athlete_id = a and training_type = 'Wybieganie' and logged_at = (select max(logged_at) from public.training_logs where athlete_id = a and training_type = 'Wybieganie' and logged_at <= now());
  select id into lg_s from public.training_logs where athlete_id = a and training_type = 'Siłownia' order by logged_at desc limit 1;
  if lg_a is null or lg_s is null then raise exception 'FAIL 12 (narzędzie): brak treningów A'; end if;
  delete from public.trasy where log_id in (lg_a, lg_s);
  insert into public.trasy (log_id, athlete_id, ksztalt, ksztalt_pub, dystans_m, wersja) values (lg_a, a, 'PELNY_SPT_ksztalt', 'PUBLICZNY_SPT_ksztalt', 8200, 2);
  update public.athletes set trasy_publiczne = false where id = a;
  kv := pg_temp.spt_ich(pg_temp.spt_jako(v_u), a, 'trening');
  if exists (select 1 from jsonb_array_elements(kv) x where x ? 'ksztalt') then raise exception 'FAIL 12a: kształt bez zgody autora: %', kv; end if;
  update public.athletes set trasy_publiczne = true where id = a;
  kv := pg_temp.spt_ich(pg_temp.spt_jako(v_u), a, 'trening');
  if not ma_ksztalt then
    if exists (select 1 from jsonb_array_elements(kv) x where x ? 'ksztalt') then raise exception 'FAIL 12b: wersja sprzed 20261246 oddaje kształt'; end if;
  else
    if (select x->>'ksztalt' from jsonb_array_elements(kv) x where x->>'klucz' = 't:' || lg_a) is distinct from 'PUBLICZNY_SPT_ksztalt' then raise exception 'FAIL 12c: przy zgodzie brak publicznego kształtu: %', kv; end if;
    if kv::text like '%PELNY_SPT%' then raise exception 'FAIL 12d: tablica oddaje PEŁNY kształt (z początkiem i końcem trasy)'; end if;
    if exists (select 1 from jsonb_array_elements(kv) x where x->>'klucz' = 't:' || lg_s and x ? 'ksztalt') then raise exception 'FAIL 12e: kształt przy treningu bez trasy'; end if;
    if (select x->>'ksztalt' from jsonb_array_elements(pg_temp.spt_ich(pg_temp.spt_jako(d_u), a, 'trening')) x where x->>'klucz' = 't:' || lg_a) is distinct from 'PUBLICZNY_SPT_ksztalt' then raise exception 'FAIL 12f: inny obcy nie widzi kształtu przy zgodzie'; end if;
    if ma_ja and (select x->>'ksztalt' from jsonb_array_elements(pg_temp.spt_ich(pg_temp.spt_jako(a_u), a, 'trening')) x where x->>'klucz' = 't:' || lg_a) is distinct from 'PUBLICZNY_SPT_ksztalt' then raise exception 'FAIL 12g: autor nie widzi swojego publicznego kształtu na tablicy'; end if;
    update public.trasy set ksztalt_pub = null where log_id = lg_a;
    if exists (select 1 from jsonb_array_elements(pg_temp.spt_ich(pg_temp.spt_jako(v_u), a, 'trening')) x where x ? 'ksztalt') then raise exception 'FAIL 12h: kształt bez wersji publicznej (za krótka trasa po ucięciu)'; end if;
    update public.trasy set ksztalt_pub = 'PUBLICZNY_SPT_ksztalt' where log_id = lg_a;
    update public.athletes set trasy_publiczne = false where id = a;
    if exists (select 1 from jsonb_array_elements(pg_temp.spt_ich(pg_temp.spt_jako(v_u), a, 'trening')) x where x ? 'ksztalt') then raise exception 'FAIL 12i: po cofnięciu zgody kształt dalej na tablicy'; end if;
    update public.athletes set trasy_publiczne = true, is_public = false where id = a;
    if jsonb_array_length(pg_temp.spt_ich(pg_temp.spt_jako(v_u), a)) <> 0 then raise exception 'FAIL 12j: profil prywatny na tablicy'; end if;
    update public.athletes set is_public = true where id = a;
    if pg_temp.spt_jako(null) is not null then raise exception 'FAIL 12k: gość dostał tablicę'; end if;
    n := n + 9;
  end if;
  n := n + 1;

  create temp table if not exists _spt_wynik (wynik text) on commit drop;
  insert into _spt_wynik values ('TESTY SPOLECZNOSC_TABLICA ZIELONE: ' || n || ' asercji');
end $T$;
select wynik from _spt_wynik;
