// Blizna #641 (24.12.2026) — „to ten sam trening?”: decyzja zawodnika w bazie (migracja 20261285, wycofanie, test po skutku tools/powtorki-test.sh).
// Import, który nie ma pewnej pary, wstawia osobny wiersz. Zawodnik mówi, czy to ten sam trening; nic nie łączy się i nie znika bez jego odpowiedzi,
// a odpowiedź da się cofnąć. Testy bazy idą na pustym PostgreSQL uruchomionym lokalnie (tools/lokalny-postgres.cjs), nigdy na produkcji.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { jest, uruchom } = require('../tools/lokalny-postgres.cjs');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r/g, '');
const MIG = czytaj('supabase/migrations/20261285_powtorki_treningow.sql'), WYC = czytaj('supabase/migrations/20261285_WYCOFANIE_powtorki_treningow.sql');
const TEST_SQL = czytaj('tools/powtorki-test.sql'), TEST_SH = czytaj('tools/powtorki-test.sh');
const kod = (s) => s.replace(/--.*$/gm, ''), bezTx = (s) => s.replace(/^begin;$/m, '').replace(/^commit;$/m, '');
const konto = (n) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0'), user = (n) => konto(100000 + n);
const jako = (n) => `set request.jwt.claims = '${JSON.stringify({ sub: user(n), role: 'authenticated' })}'; set role authenticated;\n`;

const SCHEMAT = `
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth; grant usage on schema auth to authenticated, service_role;
  create function auth.uid() returns uuid language sql stable as $$ select nullif(nullif(current_setting('request.jwt.claims', true), '')::json ->> 'sub', '')::uuid $$;
  -- Jak w Supabase: nowa funkcja i tabela są od razu otwarte, więc brak REVOKE w migracji byłoby widać. Bez nadań dla anon, bo tych bramka commita nie wpuszcza
  -- nawet do testu; funkcje i tak startują otwarte dla wszystkich, a tabele dla anon sprawdza asercja samej migracji i tools/powtorki-test.sh.
  alter default privileges in schema public grant execute on functions to authenticated, service_role;
  alter default privileges in schema public grant all on tables to authenticated, service_role;
  create table public.athletes (id uuid primary key, user_id uuid, coach_id uuid, created_at timestamptz default now());
  create table public.training_logs (id uuid primary key default gen_random_uuid(), athlete_id uuid references public.athletes(id), training_type text, distance_km numeric, duration text, pace text,
    heart_rate integer, feel text, comment text, coach_comment text, coach_gif text, read_by_coach boolean, attachment_url text, logged_at timestamptz default now(), elevation_gain numeric, source text,
    external_id text, external_source text, external_type text, calories integer, icu_load integer, cadence integer, gap_pace text, icu_intensity integer, created_at timestamptz default now(),
    planned_training_id uuid, icu_stream_types text[], icu_trainer boolean, icu_zrodlo text, icu_urzadzenie text);
  create unique index training_logs_external_uniq on public.training_logs (athlete_id, external_source, external_id) where external_source is not null and external_id is not null;
  alter table public.training_logs enable row level security;
  create policy swoje on public.training_logs for all to authenticated using (athlete_id in (select a.id from public.athletes a where a.user_id = auth.uid()));
  create policy trener on public.training_logs for select to authenticated using (athlete_id in (select a.id from public.athletes a where a.coach_id = auth.uid()));
  create table public.log_comments (id uuid primary key default gen_random_uuid(), log_id uuid, athlete_id uuid, body text, created_at timestamptz);
  create table public.log_reactions (id uuid primary key default gen_random_uuid(), log_id uuid, athlete_id uuid, reaction_type text, unique (log_id, athlete_id, reaction_type));
  create table public.trasy (log_id uuid primary key references public.training_logs(id) on delete cascade, athlete_id uuid not null, ksztalt text not null);
  create table public.trasy_mapa (log_id uuid primary key references public.training_logs(id) on delete cascade, athlete_id uuid not null, linia text not null);
  create table public.spolecznosc_brawa (id bigint generated always as identity primary key, kto uuid not null, komu uuid not null, klucz text not null, unique (kto, klucz));
  create table public.intervals_activities (id uuid primary key default gen_random_uuid(), athlete_id uuid, intervals_activity_id text, linked_training_log_id uuid);
  create table public.akcja_bieg_uczestnicy (id uuid primary key default gen_random_uuid(), konto_id uuid, wynik_log_id uuid references public.training_logs(id) on delete set null);
  ${czytaj('supabase/schema/funkcje/is_run_type.sql').trim()};
  ${czytaj('supabase/schema/funkcje/forma_czas_s.sql').trim()};
  insert into public.athletes (id, user_id, created_at) select ('00000000-0000-4000-8000-' || lpad(i::text, 12, '0'))::uuid, ('00000000-0000-4000-8000-' || lpad((100000 + i)::text, 12, '0'))::uuid,
    '2026-01-01'::timestamptz + i * interval '1 minute' from generate_series(1, 400) i;`;
/* Przedwczoraj w Warszawie, minuta dnia jako chwila. */
const chwila = (minuta) => `(date_trunc('day', now() - interval '2 days', 'Europe/Warsaw') + ${minuta} * interval '1 minute')`;
const wiersz = (n, id, o) => `insert into public.training_logs (id, athlete_id, training_type, distance_km, duration, heart_rate, comment, feel, logged_at, created_at, source, external_source, external_id) values
  ('${id}', '${konto(n)}', '${o.typ || 'Spokojny'}', ${o.km || 5}, ${o.czas === null ? 'null' : `'${o.czas || '30:00'}'`}, ${o.tetno || 'null'}, ${o.opis ? `'${o.opis}'` : 'null'}, 'good',
   ${chwila(o.start === undefined ? 720 : o.start)}, ${chwila(o.zapis)}, '${o.zrodlo || 'manual'}', '${o.zewn || 'app'}', '${o.nr || id}');`;
const zegarek = (n, id, start, zapis, o = {}) => wiersz(n, id, { zrodlo: 'intervals', zewn: 'intervals', tetno: 140, start, zapis, ...o });
const blad = (fn) => { try { fn(); return ''; } catch (e) { return e.message; } };
const nowaBaza = (sql = '') => { const pg = uruchom(); pg.sql(SCHEMAT + sql); return pg; };
const odWczoraj = `update public.powtorki_ustawienia set od = now() - interval '10 days';\n`;

test('(1) pliki: transakcja, komenda dla Filipa, pola z zegarka te same co w imporcie, żadnego usuwania poza wierszem wskazanym przez zawodnika', async () => {
  for (const s of [MIG, WYC]) { assert.equal((s.match(/^begin;$/gm) || []).length, 1); assert.equal((s.match(/^commit;$/gm) || []).length, 1); }
  assert.ok(MIG.includes('supabase db query --linked --workdir ~/.cache/sb-audit -f "$PWD/supabase/migrations/20261285_powtorki_treningow.sql"'));
  assert.deepEqual(kod(MIG).match(/delete from [^;]+/g).map((x) => x.replace(/\s+/g, ' ')), ["delete from public.powtorki_decyzje d where d.kiedy < now() - interval '14 days'",
    'delete from public.training_logs l where l.id = z.id', 'delete from public.powtorki_decyzje x where x.zegarek_id = p_zegarek']);
  assert.doesNotMatch(kod(WYC), /training_logs|delete from/);
  const { POLA_WZBOGACENIA } = await import('../supabase/functions/_shared/kolizja-importu.mjs');
  for (const pole of POLA_WZBOGACENIA) assert.ok(MIG.includes(`n.${pole} := coalesce(z.${pole}, w.${pole});`), pole + ': dane z zegarka nie przechodzą');
  const pola = kod(MIG).match(/unnest\(array\[([\s\S]*?)\]\) as k\(pole\)/)[1].match(/[a-z_]+/g);
  assert.deepEqual([...new Set(kod(MIG).match(/n\.([a-z_]+) :=/g).map((x) => x.slice(2, -3)))].sort(), [...pola].sort(), 'lista pól do cofnięcia inna niż lista zmienianych');
  assert.deepEqual(kod(MIG).match(/set \(([\s\S]*?)\)\n/)[1].match(/[a-z_]+/g), pola);
  assert.deepEqual(kod(MIG).match(/r\.[a-z_]+/g).slice(0, pola.length).map((x) => x.slice(2)), pola);
  for (const czlowieka of ['distance_km', 'duration', 'training_type', 'logged_at', 'created_at', 'source']) assert.ok(!pola.includes(czlowieka), czlowieka);
  // Runner: jedna transakcja zakończona rollback, migracja tylko na wyraźne żądanie; test kończy się wyjątkiem, więc nic nie może zostać.
  assert.match(TEST_SH, /echo 'begin;'[\s\S]*echo 'rollback;'/);
  assert.match(TEST_SH, /if \[ "\$\{POWTORKI_Z_MIGRACJA:-0\}" = 1 \]; then bez_tx "\$MIG"; bez_tx "\$MIG"; fi/);
  assert.match(TEST_SQL, /raise exception 'TESTY POWTOREK ZIELONE: % asercji \(transakcja wycofana\)', n;\nend \$T\$;\n$/);
});

test('(2) test po skutku: zielony przed wdrożeniem (w transakcji, bez śladu) i po nim, czerwony po wycofaniu', { skip: !jest && 'brak PostgreSQL' }, () => {
  const pg = nowaBaza();
  try {
    const caly = (...s) => blad(() => pg.sql('begin;\n' + s.join('\n') + '\nrollback;'));
    assert.match(caly(TEST_SQL), /FAIL 0/);
    assert.match(caly(bezTx(MIG), bezTx(MIG), TEST_SQL), /TESTY POWTOREK ZIELONE: 49 asercji/);
    assert.match(caly(bezTx(MIG), bezTx(WYC), TEST_SQL), /FAIL 0/);
    assert.equal(pg.sql("select count(*) from pg_class where relname like 'powtorki%'"), '0', 'próba zostawiła ślad');
    assert.match(pg.sql(MIG), /^ZASTOSOWANO 20261285: pytania o importy od \d{4}-/);
    assert.match(caly(TEST_SQL), /TESTY POWTOREK ZIELONE/);
    assert.equal(pg.sql('select count(*) from public.training_logs'), '0');
  } finally { pg.zamknij(); }
});

test('(3) historia: pytania dotyczą tylko importów po wdrożeniu; ponowna migracja nie przesuwa daty', { skip: !jest && 'brak PostgreSQL' }, () => {
  const pg = nowaBaza();
  try {
    pg.sql(MIG);
    pg.sql(wiersz(1, konto(901), { zapis: 485 }) + wiersz(1, konto(902), { zapis: 1140 }) + zegarek(1, konto(903), 450, 1170));
    const pytan = () => JSON.parse(pg.sql(jako(1) + 'select public.powtorki_moje();')).pytania.length;
    assert.equal(pytan(), 0, 'pytanie o import sprzed wdrożenia');
    pg.sql(odWczoraj);
    assert.equal(pytan(), 1);
    pg.sql(MIG);
    assert.equal(pytan(), 1, 'ponowna migracja przestawiła datę startu');
  } finally { pg.zamknij(); }
});

test('(4) kto i o co: najwyżej 5 pytań od najnowszego, bez wyników biegu akcji, trener nie odpowiada, drugi profil tej samej osoby nie miesza', { skip: !jest && 'brak PostgreSQL' }, () => {
  const pg = nowaBaza();
  try {
    pg.sql(MIG + odWczoraj);
    const ile = 7;
    for (let i = 0; i < ile; i++) pg.sql(wiersz(1, konto(1000 + i), { km: 10 + i, zapis: 1200 }) + zegarek(1, konto(1100 + i), 300 + i, 1260, { km: 10 + i, czas: null }));
    const moje = () => JSON.parse(pg.sql(jako(1) + 'select public.powtorki_moje();'));
    assert.deepEqual(moje().pytania.map((p) => p.id), [6, 5, 4, 3, 2].map((i) => konto(1100 + i)));
    pg.sql(`insert into public.akcja_bieg_uczestnicy (konto_id, wynik_log_id) values ('${konto(1)}', '${konto(1106)}')`);
    assert.deepEqual(moje().pytania.map((p) => p.id), [5, 4, 3, 2, 1].map((i) => konto(1100 + i)));
    assert.equal(pg.sql(jako(1) + `select public.powtorka_odpowiedz('${konto(1106)}', '${konto(1006)}');`), 'nieaktualne', 'wynik biegu akcji nie może zniknąć');
    // Trener widzi treningi zawodnika, ale nie jego pytania.
    pg.sql(`update public.athletes set coach_id = '${user(2)}' where id = '${konto(1)}'`);
    assert.equal(pg.sql(jako(2) + `select count(*) from public.training_logs;`), String(2 * ile));
    assert.deepEqual(JSON.parse(pg.sql(jako(2) + 'select public.powtorki_moje();')), { pytania: [], cofnij: [] });
    assert.equal(pg.sql(jako(2) + `select public.powtorka_odpowiedz('${konto(1105)}', '${konto(1005)}') || public.powtorka_odpowiedz('${konto(1105)}');`), 'nieaktualnenieaktualne');
    // Młodszy profil tego samego konta: funkcje biorą najstarszy.
    pg.sql(`insert into public.athletes values ('${konto(950)}', '${user(1)}', null, now())`);
    assert.equal(moje().pytania.length, 5);
    // Odznaki pomijają wszystkie wątpliwe biegi, nie tylko pięć pokazanych; to samo konto i ten sam profil.
    const sporne = (n) => JSON.parse(pg.sql(jako(n) + "select coalesce(jsonb_agg(jsonb_build_array(s.id, s.km) order by s.km), '[]') from public.powtorki_sporne() s;"));
    assert.deepEqual(sporne(1), [0, 1, 2, 3, 4, 5].map((i) => [konto(1100 + i), 10 + i]));
    assert.deepEqual(sporne(2), []);
    assert.match(blad(() => pg.sql(`set role service_role; select public.powtorki__pary('${konto(1)}')`)), /permission denied/);
  } finally { pg.zamknij(); }
});

/* Granice pytania: szerzej niż import, bo samo pytanie niczego nie zmienia. Bieg z zegarka 18:00 do 18:30, wpis pod dzisiejszym południem, import o 21:00. */
test('(7) o co pytamy: zaokrąglony dystans i czas, wpis zrobiony z góry, bieg przez północ', { skip: !jest && 'brak PostgreSQL' }, () => {
  const pg = nowaBaza();
  const po = 1115, przed = 1000, TAK = 1, NIE = 0;   // chwila zapisu wpisu: 18:35 albo 16:40
  const biegi = [
    ['5,3 km po biegu', { km: 5.3, zapis: po }, {}, TAK], ['5,31 km po biegu', { km: 5.31, zapis: po }, {}, NIE],
    ['20 i 21 km po biegu', { km: 20, zapis: po }, { km: 21 }, TAK], ['20 i 21,2 km po biegu', { km: 20, zapis: po }, { km: 21.2 }, NIE],
    ['czas o 5 minut inny', { czas: '20:00', zapis: po }, { czas: '15:00' }, TAK], ['czas o 5 minut i sekundę inny', { czas: '20:01', zapis: po }, { czas: '15:00' }, NIE],
    ['czas o 20 % inny', { czas: '60:00', zapis: 1150 }, { czas: '48:00' }, TAK], ['czas o ponad 20 % inny', { czas: '60:01', zapis: 1150 }, { czas: '48:00' }, NIE],
    ['z góry, to samo', { zapis: przed }, {}, TAK], ['z góry, inny dystans', { km: 5.1, zapis: przed }, {}, NIE],
    ['z góry, czas o 3 minuty', { czas: '33:00', zapis: przed }, {}, TAK], ['z góry, czas o 4 minuty', { czas: '34:00', zapis: przed }, {}, NIE],
    ['dwie minuty przed metą liczymy jak po biegu', { km: 5.2, zapis: 1108 }, {}, TAK], ['trzy minuty przed metą już nie', { km: 5.2, zapis: 1107 }, {}, NIE],
    ['przez północ, wpis pod dniem startu', { start: 720, zapis: 1475 }, { start: 1425, import: 1480 }, TAK], ['przez północ, wpis pod dniem mety', { start: 2160, zapis: 1475 }, { start: 1425, import: 1480 }, TAK],
    ['wieczorny bieg, wpis pod następnym dniem', { start: 2160, zapis: po }, {}, NIE], ['wpis pod dniem wcześniejszym', { start: -720, zapis: po }, {}, NIE],
  ];
  try {
    pg.sql(MIG + odWczoraj + biegi.map(([, w, z], i) => wiersz(i + 1, konto(2000 + i), w) + zegarek(i + 1, konto(3000 + i), z.start ?? 1080, z.import ?? 1260, z)).join('\n'));
    for (let i = 0; i < biegi.length; i++) assert.equal(Number(pg.sql(`select count(*) from public.powtorki__pary('${konto(i + 1)}')`)), biegi[i][3], biegi[i][0]);
  } finally { pg.zamknij(); }
});

test('(5) wycofanie: bez kopii znika wszystko, z kopiami tabele zostają, a po ponownej migracji odpowiedź nadal da się cofnąć', { skip: !jest && 'brak PostgreSQL' }, () => {
  const pg = nowaBaza();
  try {
    pg.sql(MIG);
    assert.match(pg.sql(WYC), /WYCOFANO 20261285: funkcje 0, tabele usunięte/);
    assert.match(pg.sql(WYC), /tabele usunięte/, 'drugie wycofanie nic nie psuje');
    pg.sql(MIG + odWczoraj + wiersz(1, konto(901), { zapis: 1140 }) + zegarek(1, konto(902), 450, 1170, { czas: null }));
    const przed = pg.sql('select jsonb_agg(to_jsonb(l) order by l.id) from public.training_logs l');
    assert.equal(pg.sql(jako(1) + `select public.powtorka_odpowiedz('${konto(902)}', '${konto(901)}');`), 'polaczony');
    assert.match(pg.sql(WYC), /funkcje 0, tabele zostały, kopii do cofnięcia: 1/);
    assert.match(blad(() => pg.sql(jako(1) + 'select public.powtorki_moje();')), /does not exist/);
    pg.sql(MIG);
    assert.equal(pg.sql(jako(1) + `select public.powtorka_cofnij('${konto(902)}');`), 'cofniety');
    assert.equal(pg.sql('select jsonb_agg(to_jsonb(l) order by l.id) from public.training_logs l'), przed);
    // Inny schemat niż zakładany: migracja staje i nic nie zapisuje.
    pg.sql(WYC + 'alter table public.training_logs drop column icu_urzadzenie;');
    assert.match(blad(() => pg.sql(MIG)), /20261285: brak kolumny training_logs\.icu_urzadzenie; nic nie zapisane/);
    pg.sql('alter table public.training_logs add column icu_urzadzenie text; alter table public.training_logs add column licznik numeric generated always as (distance_km * 2) stored;');
    assert.match(blad(() => pg.sql(MIG)), /kolumnę liczoną przez bazę/);
    assert.equal(pg.sql("select count(*) from pg_class where relname like 'powtorki%'"), '0');
  } finally { pg.zamknij(); }
});

/* Dni złożone z prawdziwych biegów: każdy ma start, czasem zegarek, czasem wpis z ręki (po biegu), a import przychodzi kiedyś po biegu. Reguła importu działa tak jak
   w funkcjach (zegarek po kolei), pytania zadaje baza, a zawodnik odpowiada zgodnie z prawdą. Po odpowiedziach dziennik ma mieć dokładnie tyle treningów, ile było. */
test('(6) 300 losowych dni od importu do odpowiedzi: nadmiar zawsze ma pytanie, a po prawdziwych odpowiedziach liczba treningów się zgadza', { skip: !jest && 'brak PostgreSQL' }, async () => {
  const { rozstrzygnijKolizje } = await import('../supabase/functions/_shared/kolizja-importu.mjs');
  let ziarno = 641, id = 5000; const los = (n) => { ziarno = (ziarno * 48271) % 2147483647; return ziarno % n; };
  const baza = Date.UTC(2026, 11, 21, 23), iso = (m) => new Date(baza + m * 60000).toISOString(), dni = [], sql = [], obce = [];
  for (let n = 1; n <= 300; n++) {
    const biegi = Array.from({ length: 1 + los(3) }, (_, i) => { const start = 300 + i * 330 + los(200), koniec = start + 30; const z = los(4) > 0;
      return { start, koniec, zegarek: z, wpis: !z || los(3) > 0 ? koniec + 1 + los(los(2) ? 60 : 700) : null, import: koniec + 1.5 + los(los(2) ? 20 : 700), czas: los(7) ? (29 + los(3)) + ':00' : null }; });
    const zdarzenia = biegi.flatMap((b, i) => [b.wpis != null && { t: b.wpis, i, co: 'wpis' }, b.zegarek && { t: b.import, i, co: 'zegarek' }]).filter(Boolean).sort((a, b) => a.t - b.t || a.i - b.i);
    const log = [], prawda = {}; let zle = false;
    for (const z of zdarzenia) {
      const b = biegi[z.i], nowy = konto(id++);
      if (z.co === 'wpis') {
        // Formularz pyta, gdy taki trening już jest. Zawodnik nie wpisuje drugi raz biegu, który zegarek zdążył przysłać.
        if (log.some((l) => prawda[l.id].includes(z.i))) continue;
        log.push({ id: nowy, distance_km: 5, duration: b.czas, training_type: 'Spokojny', source: 'manual', external_source: 'app', external_id: nowy, logged_at: iso(720), created_at: iso(z.t), _m: 720, _t: z.t });
        prawda[nowy] = [z.i];
      } else {
        const d = rozstrzygnijKolizje({ distance_km: 5, isRun: true, duration: '30:00', start: iso(b.start) }, log);
        if (d.akcja === 'wzbogac') {
          const w = log.find((l) => l.id === d.cel); w.external_source = 'intervals'; w.external_id = nowy;
          if (!prawda[w.id].includes(z.i)) { zle = true; prawda[w.id].push(z.i); obce.push({ n, jedyny: log.length === 1, po: w._t - b.koniec, wpis: b.wpis, import: b.import }); }
        }
        else { log.push({ id: nowy, distance_km: 5, duration: '30:00', training_type: 'Spokojny', source: 'intervals', external_source: 'intervals', external_id: nowy, logged_at: iso(b.start), created_at: iso(z.t), _m: b.start, _t: z.t }); prawda[nowy] = [z.i]; }
      }
    }
    dni.push({ n, biegi, prawda, zle, start: log.length, wZegarku: new Set(biegi.map((b, i) => (b.zegarek || b.wpis != null ? i : -1)).filter((i) => i >= 0)).size });
    for (const l of log) sql.push(wiersz(n, l.id, { czas: l.duration, start: l._m, zapis: l._t, zrodlo: l.source, zewn: l.external_source, nr: l.external_id }));
  }
  const pg = nowaBaza();
  try {
    pg.sql(MIG + odWczoraj + sql.join('\n'));
    const pary = () => { const m = new Map(); for (const [n, z, w] of JSON.parse(pg.sql(`select coalesce(jsonb_agg(jsonb_build_array(right(a.id::text, 6)::int, p.zegarek_id, p.wpis_id)), '[]') from public.athletes a, public.powtorki__pary(a.id) p`))) {
      if (!m.has(n)) m.set(n, new Map()); const q = m.get(n); if (!q.has(z)) q.set(z, []); q.get(z).push(w); } return m; };
    const ile = () => new Map(JSON.parse(pg.sql(`select jsonb_agg(jsonb_build_array(right(l.athlete_id::text, 6)::int, l.n)) from (select athlete_id, count(*) n from public.training_logs group by 1) l`)));
    let p = pary(); const poczatek = ile(), licz = { nadmiar: 0, pytania: 0, osobne: 0 };
    for (const d of dni) {
      if (!d.zle && poczatek.get(d.n) > d.wZegarku) { licz.nadmiar++; assert.ok(p.has(d.n), 'nadmiar bez pytania: ' + JSON.stringify(d)); }
    }
    for (let runda = 0; runda < 6 && p.size; runda++) {
      const odp = [];
      for (const [n, q] of p) {
        const d = dni[n - 1], [z, wpisy] = [...q][0], ten = wpisy.find((w) => d.prawda[w].some((i) => d.prawda[z].includes(i)));
        licz.pytania++; if (!ten) licz.osobne++;
        odp.push(jako(n) + `do $$ begin if public.powtorka_odpowiedz('${z}', ${ten ? `'${ten}'` : 'null'}) <> '${ten ? 'polaczony' : 'osobny'}' then raise exception 'odpowiedź ${n}'; end if; end $$; reset role;`);
      }
      pg.sql(odp.join('\n')); p = pary();
    }
    assert.equal(p.size, 0, 'pytania się nie skończyły');
    const koniec = ile();
    for (const d of dni) if (!d.zle) assert.equal(koniec.get(d.n), d.wZegarku, JSON.stringify(d));
    // Bieg dopisany do cudzego wpisu, czego już nie widać (docs/powtorki-treningow-2026-12-24.md, „Co zostaje”): tylko przy jedynym wpisie dnia, jak od 8.12,
    // albo w dniu z kilkoma biegami przy wpisie zrobionym najwyżej 2 godziny po nim. Trening ginie tylko wtedy, gdy ten bieg nie miał jeszcze swojego wpisu.
    for (const x of obce) {
      assert.ok(x.jedyny || x.po <= 120, JSON.stringify(x));
      if (koniec.get(x.n) < dni[x.n - 1].wZegarku) assert.ok(x.wpis == null || x.wpis > x.import, JSON.stringify(x));
    }
    assert.ok(licz.nadmiar > 30 && licz.pytania > 40 && licz.osobne > 0 && obce.length < 15, JSON.stringify({ ...licz, obce: obce.length }));
  } finally { pg.zamknij(); }
});
