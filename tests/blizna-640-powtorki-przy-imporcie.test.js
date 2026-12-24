// Blizna #640 (24.12.2026) — odwrotny błąd do K2: ten sam bieg policzony dwa razy. Kto wpisuje z ręki dwa równe biegi dnia, dostawał z zegarka trzeci
// (15 km zamiast 10), a gdy zegarek miał oba, cztery. Wpis zapisany przed końcem biegu na pewno go nie opisuje, więc nie konkuruje o dopasowanie i nie
// blokuje go jako „stara para”. Łączymy tylko, gdy zostaje dokładnie jeden możliwy wpis, zrobiony najwyżej 2 godziny po biegu; resztę rozstrzyga zawodnik
// (blizna-641 i 642).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
let M;
test.before(async () => { M = await import('../supabase/functions/_shared/kolizja-importu.mjs'); });

const utc = (g, m = 0) => new Date(Date.UTC(2026, 11, 23, g - 1, m)).toISOString();   // godzina polska, zimą UTC+1
const zegarek = (start, o = {}) => ({ distance_km: 5, isRun: true, duration: '30:00', start, ...o });
const wpis = (id, zapisany, o = {}) => ({ id, distance_km: 5, duration: '30:00', training_type: 'Spokojny', source: 'manual', external_source: 'app',
  external_id: 'klucz-' + id, logged_at: '2026-12-23T11:00:00+00:00', created_at: zapisany, ...o });
const polaczony = (id, zapisany, o = {}) => wpis(id, zapisany, { external_source: 'intervals', external_id: 'i' + id, ...o });
const osobny = (id, start, importowany, o = {}) => wpis(id, importowany, { source: 'intervals', external_source: 'intervals', external_id: 'i' + id, logged_at: start, ...o });
const RAZEM = (cel) => ({ akcja: 'wzbogac', cel, powod: 'jednoznaczna' }), OSOBNO = (powod) => ({ akcja: 'wstaw', powod });

test('(1) dwa równe wpisy, zegarek z wieczora: poranny wpis odpada, więc bieg trafia do wieczornego, w dowolnej kolejności listy', () => {
  const rano = wpis('A', utc(8, 5)), wieczor = wpis('B', utc(19), { source: 'ocr' });
  for (const lista of [[rano, wieczor], [wieczor, rano]]) assert.deepEqual(M.rozstrzygnijKolizje(zegarek(utc(18)), lista), RAZEM('B'));
  // Trzeci bieg dnia, po obu wpisach: oba odpadają, więc idzie osobno.
  assert.deepEqual(M.rozstrzygnijKolizje(zegarek(utc(20)), [rano, wieczor]), OSOBNO('wpis_sprzed_biegu'));
});

test('(2) zwykły dzień z dwoma biegami: poranny wpis z danymi z zegarka nie jest parą wieczornego', () => {
  assert.deepEqual(M.rozstrzygnijKolizje(zegarek(utc(18)), [polaczony('A', utc(8, 5)), wpis('B', utc(19))]), RAZEM('B'));
  assert.deepEqual(M.rozstrzygnijKolizje(zegarek(utc(18)), [polaczony('A', utc(8, 5))]), OSOBNO('brak_dopasowania'), 'połączony wpis nie wchłania drugiego biegu');
});

test('(3) bieg dodany osobno blokuje wpis tylko wtedy, gdy wpis mógł go opisywać', () => {
  const rano = wpis('A', utc(8, 5)), pozny = zegarek(utc(7, 30));
  assert.deepEqual(M.rozstrzygnijKolizje(pozny, [rano, osobny('W', utc(18), utc(18, 40))]), RAZEM('A'), 'wieczorny bieg jest późniejszy niż poranny wpis');
  const wieczor = wpis('B', utc(19));
  assert.deepEqual(M.rozstrzygnijKolizje(zegarek(utc(18)), [wieczor, osobny('R', utc(7, 30), utc(19, 30))]), OSOBNO('wpis_ma_juz_pare'), 'wieczorny wpis mógł opisywać oba biegi');
  assert.deepEqual(M.rozstrzygnijKolizje(pozny, [rano, osobny('W', utc(18), utc(18, 40), { duration: '45:00' })]), RAZEM('A'), 'inny czas to nie para');
  for (const o of [{ logged_at: null }, { logged_at: '2026-12-23T18:00:00' }]) {   // bez startu biegu nie ma dowodu; start sprzed poprawki strefy: blizna-638 (6)
    assert.deepEqual(M.rozstrzygnijKolizje(pozny, [rano, osobny('W', utc(18), utc(18, 40), o)]), OSOBNO('wpis_ma_juz_pare'), JSON.stringify(o));
  }
  // Wpis z południa o porannym biegu: wieczorny bieg obok niczego tu nie zmienia, więc wynik nie zależy od kolejności dostaw.
  const poludnie = wpis('A', utc(13));
  assert.deepEqual(M.rozstrzygnijKolizje(pozny, [poludnie]), RAZEM('A'));
  assert.deepEqual(M.rozstrzygnijKolizje(pozny, [poludnie, osobny('W', utc(18), utc(18, 40))]), RAZEM('A'));
});

test('(4) wątpliwość zostaje wątpliwością: bez dowodu, bez czasu i z innym czasem import idzie osobno', () => {
  assert.deepEqual(M.rozstrzygnijKolizje(zegarek(utc(7, 30)), [wpis('A', utc(8, 5)), wpis('B', utc(19))]), OSOBNO('wielu_kandydatow'), 'poranny bieg przyszedł po obu wpisach');
  assert.deepEqual(M.rozstrzygnijKolizje(zegarek(utc(18)), [wpis('A', null), wpis('B', utc(19))]), OSOBNO('wielu_kandydatow'), 'wpis bez chwili zapisu może być każdym');
  assert.deepEqual(M.rozstrzygnijKolizje(zegarek(null), [wpis('A', utc(8, 5)), wpis('B', utc(19))]), OSOBNO('wielu_kandydatow'), 'bez startu biegu nic nie odpada');
  assert.deepEqual(M.rozstrzygnijKolizje(zegarek(utc(18)), [wpis('A', utc(8, 5)), wpis('B', utc(19), { duration: null })]), OSOBNO('brak_czasu_wpisu'));
  assert.deepEqual(M.rozstrzygnijKolizje(zegarek(utc(18)), [wpis('A', utc(8, 5)), wpis('B', utc(19), { duration: '45:00' })]), OSOBNO('czas_rozny'));
  assert.deepEqual(M.rozstrzygnijKolizje(zegarek(utc(18)), [wpis('A', utc(19)), wpis('B', utc(19, 1), { duration: '45:00' })]), OSOBNO('wielu_kandydatow'),
    'dwa możliwe wpisy, z których jeden ma inny czas, to nadal decyzja zawodnika (reguła z 8.12)');
});

test('(5) w dniu z kilkoma równymi biegami wpis musi powstać najwyżej 2 godziny po tym biegu; przy jednym wpisie i jednym biegu zostaje reguła z 8.12', () => {
  const rano = wpis('A', utc(8, 5)), po = (g, m) => wpis('B', utc(g, m));   // bieg 13:00 do 13:30
  assert.deepEqual(M.rozstrzygnijKolizje(zegarek(utc(13)), [rano, po(15, 30)]), RAZEM('B'));
  assert.deepEqual(M.rozstrzygnijKolizje(zegarek(utc(13)), [rano, po(15, 31)]), OSOBNO('wpis_dlugo_po_biegu'));
  assert.deepEqual(M.rozstrzygnijKolizje(zegarek(utc(13)), [polaczony('A', utc(8, 5)), po(15, 31)]), OSOBNO('wpis_dlugo_po_biegu'), 'obok wpisu z danymi z zegarka tak samo');
  assert.deepEqual(M.rozstrzygnijKolizje(zegarek(utc(13)), [polaczony('A', utc(8, 5)), wpis('B', null)]), OSOBNO('wpis_dlugo_po_biegu'), 'bez chwili zapisu nie ma dowodu');
  assert.deepEqual(M.rozstrzygnijKolizje(zegarek(utc(13)), [po(22, 0)]), RAZEM('B'), 'jedyny wpis dnia może powstać wieczorem');
  assert.deepEqual(M.rozstrzygnijKolizje(zegarek(utc(13)), [polaczony('A', utc(8, 5), { distance_km: 9 }), po(22, 0)]), RAZEM('B'), 'inny dystans to nie jest równy bieg');
});

test('(6) 6000 losowych dni: łączymy dokładnie wtedy, gdy został jeden możliwy wpis, a w dniu z kilkoma równymi biegami także świeży; wpis zapisany przed końcem biegu nigdy nie dostaje jego danych', () => {
  let ziarno = 640; const ile = { wzbogac: 0, kilka: 0, para: 0, dawno: 0 };
  const los = (n) => { ziarno = (ziarno * 48271) % 2147483647; return ziarno % n; };
  const s = (t) => t.split(':').reduce((a, x) => a * 60 + Number(x), 0), zgodny = (a, b) => Math.abs(s(a) - s(b)) <= Math.max(120, 0.1 * Math.max(s(a), s(b)));
  for (let i = 0; i < 6000; i++) {
    const chwila = () => utc(6 + los(16), los(60)), czas = () => (25 + los(8)) + ':00', akt = zegarek(chwila(), { duration: czas(), distance_km: 5 + los(2) });
    const dzien = Array.from({ length: los(5) }, (_, j) => {
      const o = { duration: los(8) ? czas() : null, distance_km: 5 + los(2) }, kiedy = los(9) ? chwila() : null;
      return [wpis, wpis, wpis, polaczony, (a, b, c) => osobny(a, chwila(), kiedy, c)][los(5)]('W' + j, kiedy, o);
    });
    // Ta sama zasada zapisana od nowa: kto na pewno nie, kto może, czy komuś innemu już się nie należy i czy przy kilku biegach wpis jest świeży.
    const koniec = (start, t) => Date.parse(start) + (s(t) - 120) * 1000, km = (k) => k.distance_km === akt.distance_km;
    const sprzed = (w, start, t) => w.created_at != null && Date.parse(w.created_at) < koniec(start, t);
    const ludzkie = dzien.filter((k) => km(k) && k.source !== 'intervals' && k.external_source !== 'intervals'), mozliwe = ludzkie.filter((k) => !sprzed(k, akt.start, akt.duration));
    const k = mozliwe[0], para = k && k.duration && dzien.some((z) => km(z) && z.source === 'intervals' && z.duration && zgodny(z.duration, k.duration) && !sprzed(k, z.logged_at, z.duration));
    const kilka = ludzkie.length > 1 || (k && k.duration && dzien.some((z) => km(z) && z.source !== 'intervals' && z.external_source === 'intervals' && z.duration && zgodny(z.duration, k.duration)));
    const swiezy = k && k.created_at != null && Date.parse(k.created_at) <= Date.parse(akt.start) + (s(akt.duration) + 2 * 3600) * 1000;
    const pasuje = mozliwe.length === 1 && k.duration && zgodny(k.duration, akt.duration) && !para, ma = pasuje && (!kilka || swiezy) ? k.id : null, w = M.rozstrzygnijKolizje(akt, dzien);
    assert.equal(w.akcja === 'wzbogac' ? w.cel : null, ma, JSON.stringify({ akt, dzien, w }));
    if (ma) ile.wzbogac++; if (ma && kilka) ile.kilka++; if (para) ile.para++; if (pasuje && !ma) ile.dawno++;
  }
  assert.ok(ile.wzbogac > 400 && ile.kilka > 50 && ile.para > 100 && ile.dawno > 100, JSON.stringify(ile));
});

test('(7) synchronizacja rozdziela biegi od najpóźniejszego startu, a obie funkcje czytają start i chwilę importu wierszy dnia', () => {
  const s = czytaj('supabase/functions/intervals-sync/index.ts'), w = czytaj('supabase/functions/intervals-webhook/index.ts');
  const kolejnosc = s.match(/for \(const r of (\[\.\.\.rows\]\.sort\(.*\))\) \{\n/);
  assert.ok(kolejnosc, 'pętla po biegach bez kolejności');
  const rows = [{ logged_at: utc(7, 30) }, { logged_at: utc(18) }, { logged_at: utc(12) }];
  assert.deepEqual(new Function('rows', 'return ' + kolejnosc[1])(rows).map((r) => r.logged_at), [utc(18), utc(12), utc(7, 30)]);
  assert.deepEqual(rows.map((r) => r.logged_at), [utc(7, 30), utc(18), utc(12)], 'kolejność zapisu do bazy bez zmian');
  for (const src of [s, w]) assert.match(src, /\.select\('id, logged_at, created_at, distance_km, training_type, duration, external_id, external_source, source'\)/);
});

test('(8) dwa wpisy i dostawy w tej samej chwili: każdy bieg jest w dzienniku dokładnie raz i żaden wpis nie dostaje dwóch', async () => {
  const { importy, wszystkiePrzeploty } = require('./_importy.js'), I = await importy(), O = '2026-12-23T19:30:00Z';
  const bieg = (id, start) => ({ id, type: 'Run', distance: 5000, moving_time: 1800, elapsed_time: 1800, average_heartrate: 140, start_date: start, start_date_local: new Date(Date.parse(start) + 3600e3).toISOString().slice(0, 19), timezone: 'Europe/Warsaw' });
  const R = bieg('i1', '2026-12-23T06:00:00Z'), W = bieg('i2', '2026-12-23T18:00:00Z'), s = (...a) => () => I.sync(a, O), w = (...a) => () => I.webhook(a, O);
  const wpis = (id, kiedy) => ({ id, athlete_id: I.KONTO, training_type: 'Spokojny', distance_km: 5, duration: '30:00', logged_at: '2026-12-23T11:00:00Z', created_at: kiedy, source: 'manual', external_source: 'app', external_id: id });
  let ile = 0;
  try {
    for (const [rano, wieczor] of [['06:31', '18:31'], ['06:31', '06:40'], ['19:00', '19:01']]) for (const dostawy of [[w(R), w(W)], [s(R, W), w(W)], [s(R, W), w(R)], [s(R, W), s(R, W)]]) {
      ile += await wszystkiePrzeploty(() => I.ustaw([wpis('A', `2026-12-23T${rano}:00Z`), wpis('B', `2026-12-23T${wieczor}:00Z`)]), dostawy, (kolejnosc) => {
        const d = I.dziennik(), opis = [rano, wieczor, kolejnosc].join(' | ');
        assert.deepEqual(d.map((x) => x.external_id).filter((x) => /^i/.test(x)).sort(), ['i1', 'i2'], opis);
        assert.deepEqual(d.filter((x) => x.source === 'manual').map((x) => x.id).sort(), ['A', 'B'], opis);
      });
    }
  } finally { I.koniec(); }
  assert.ok(ile > 500, 'przeplotów: ' + ile);
});
