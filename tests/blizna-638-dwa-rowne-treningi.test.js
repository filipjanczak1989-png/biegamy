// Blizna #638 (23.12.2026) — K2: dwa równe treningi jednego dnia. Rano wpis z ręki, wieczorem równy bieg z zegarka. Reguła z 8.12 (blizna-541) łączyła
// je w jeden wiersz: drugi trening znikał z dziennika, statystyk i licznika akcji, a poranek dostawał wieczorne tętno. Dowodem jest chwila zapisu
// (created_at): wpis starszy niż koniec biegu z zegarka opisuje inny trening. Warunek może tylko odmówić scalenia.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
let M;
test.before(async () => { M = await import('../supabase/functions/_shared/kolizja-importu.mjs'); });

const zegarek = (start, o = {}) => ({ distance_km: 5, isRun: true, duration: '30:00', start, ...o });
const wpis = (id, zapisany, o = {}) => ({ id, distance_km: 5, duration: '30:00', training_type: 'Spokojny', source: 'manual', external_source: 'app',
  external_id: 'klucz-' + id, logged_at: '2026-12-23T11:00:00+00:00', created_at: zapisany, ...o });
const OSOBNO = { akcja: 'wstaw', powod: 'wpis_sprzed_biegu' }, RAZEM = (cel) => ({ akcja: 'wzbogac', cel, powod: 'jednoznaczna' });

test('(1) wpis z rana i równy bieg z zegarka wieczorem to dwa treningi, tak samo ręczny jak ze zrzutu', () => {
  for (const source of ['manual', 'ocr']) {
    assert.deepEqual(M.rozstrzygnijKolizje(zegarek('2026-12-23T17:00:00Z'), [wpis('A', '2026-12-23T07:05:12.482913+00:00', { source })]), OSOBNO, source);
  }
  // Zegarek ma oba biegi: poranny trafia do porannego wpisu, wieczorny idzie osobno, w dowolnej kolejności.
  const rano = wpis('A', '2026-12-23T07:05:00Z');
  assert.deepEqual(M.rozstrzygnijKolizje(zegarek('2026-12-23T06:00:00Z'), [rano]), RAZEM('A'));
  assert.deepEqual(M.rozstrzygnijKolizje(zegarek('2026-12-23T17:00:00Z'), [rano]), OSOBNO);
});

test('(2) ten sam trening nadal jest jeden: wpis minutę po mecie, godzinę później i dopiero wieczorem', () => {
  for (const zapisany of ['2026-12-23T06:31:00Z', '2026-12-23T07:30:00Z', '2026-12-23T19:00:00Z']) {
    assert.deepEqual(M.rozstrzygnijKolizje(zegarek('2026-12-23T06:00:00Z'), [wpis('A', zapisany)]), RAZEM('A'), zapisany);
  }
});

test('(3) granica to koniec biegu, z zapasem dwóch minut na różnicę zegarów', () => {
  const o = (zapisany) => M.rozstrzygnijKolizje(zegarek('2026-12-23T17:00:00Z'), [wpis('A', zapisany)]);
  assert.deepEqual(o('2026-12-23T17:28:00.000Z'), RAZEM('A'));
  assert.deepEqual(o('2026-12-23T17:27:59.999Z'), OSOBNO);
  assert.deepEqual(o('2026-12-23T17:10:00Z'), OSOBNO, 'wpis zapisany w trakcie biegu nie może go opisywać');
  // Bieg przez północ i start podany z przesunięciem strefy: liczą się chwile, a nie napisy.
  const noc = zegarek('2026-12-23T23:40:00+01:00');
  assert.deepEqual(M.rozstrzygnijKolizje(noc, [wpis('A', '2026-12-23T23:12:00Z')]), RAZEM('A'));
  assert.deepEqual(M.rozstrzygnijKolizje(noc, [wpis('A', '2026-12-23T22:50:00Z')]), OSOBNO);
});

test('(4) bez dowodu reguła z 8.12 działa jak dotąd', () => {
  const start = '2026-12-23T17:00:00Z', rano = '2026-12-23T07:05:00Z';
  for (const created_at of [null, undefined, '', 'rano', '2026-12-23T07:05:00', '2026-12-23']) {
    assert.deepEqual(M.rozstrzygnijKolizje(zegarek(start), [wpis('A', created_at)]), RAZEM('A'), 'created_at: ' + created_at);
  }
  for (const s of [null, undefined, '', 'wieczorem', '2026-12-23T18:00:00', '2026-12-23']) {
    assert.deepEqual(M.rozstrzygnijKolizje(zegarek(s), [wpis('A', rano)]), RAZEM('A'), 'start: ' + s);
  }
  assert.equal(M.wpisanyPrzedKoncem({ created_at: '1970-01-01T00:00:00Z' }, zegarek(null)), false, 'brak startu to nie start w 1970 roku');
  assert.deepEqual(M.rozstrzygnijKolizje(zegarek(start), [wpis('A', null), wpis('B', '2026-12-23T18:00:00Z')]), { akcja: 'wstaw', powod: 'wielu_kandydatow' },
    'dwa podobne wpisy bez dowodu to nadal wątpliwość (z dowodem: blizna-640)');
});

test('(5) przy jednym podobnym wpisie warunek nigdy nie dodaje scalenia: na 4000 losowych dni tylko odmawia (kilka wpisów i pary: blizna-640)', () => {
  let ziarno = 638, odmowy = 0, scalenia = 0;
  const los = (n) => { ziarno = (ziarno * 48271) % 2147483647; return ziarno % n; };
  for (let i = 0; i < 4000; i++) {
    const o = Date.UTC(2026, 11, 23), chwila = () => new Date(o + los(1440) * 60000).toISOString();
    const akt = zegarek(chwila(), { distance_km: 5 + los(3), duration: (28 + los(5)) + ':00' });
    const dzien = Array.from({ length: los(4) }, (_, j) => wpis('W' + j, los(5) ? chwila() : null, { distance_km: 5 + los(3), duration: (28 + los(5)) + ':00',
      ...(los(6) ? {} : { source: 'intervals', external_source: 'intervals' }) }));
    if (dzien.filter((k) => k.distance_km === akt.distance_km).length > 1) continue;
    const { start, ...bez } = akt, dawniej = M.rozstrzygnijKolizje(bez, dzien), dzis = M.rozstrzygnijKolizje(akt, dzien);
    if (dzis.akcja === 'wzbogac') { scalenia++; assert.deepEqual(dzis, dawniej); }
    if (JSON.stringify(dzis) !== JSON.stringify(dawniej)) {
      odmowy++;
      const w = dzien.find((k) => k.id === dawniej.cel), minut = Number(akt.duration.split(':')[0]);
      assert.deepEqual([dawniej.akcja, dzis], ['wzbogac', OSOBNO]);
      assert.ok(Date.parse(w.created_at) < Date.parse(start) + (minut - 2) * 60000, 'odmowa tylko z dowodem');
    }
  }
  assert.ok(odmowy > 100 && scalenia > 100, odmowy + ' odmów, ' + scalenia + ' scaleń');
});

/* K2-A i K2-B z audytu Astry (codex/audyt-k2-46102326, 24.12.2026): wieczorny bieg doszedł przed porannym i stał się „parą” porannego wpisu, a ta sama
   aktywność dwa razy w jednej odpowiedzi trafiała raz do wpisu i raz obok niego. */
test('(6) bieg dodany osobno blokuje wpis tylko wtedy, gdy wpis mógł go opisywać', () => {
  const rano = wpis('A', '2026-12-23T06:31:00Z'), poranny = zegarek('2026-12-23T06:00:00Z');
  const osobny = (o) => ({ ...rano, id: 'W', source: 'intervals', external_source: 'intervals', external_id: 'i2', logged_at: '2026-12-23T17:00:00+00:00', created_at: '2026-12-23T17:31:00Z', ...o });
  const BLOKADA = { akcja: 'wstaw', powod: 'wpis_ma_juz_pare' };
  assert.deepEqual(M.rozstrzygnijKolizje(poranny, [rano, osobny()]), RAZEM('A'));
  assert.deepEqual(M.rozstrzygnijKolizje(poranny, [rano, osobny({ created_at: null })]), RAZEM('A'), 'start po poprawce strefy wystarcza bez chwili importu');
  assert.deepEqual(M.rozstrzygnijKolizje(poranny, [rano, osobny({ logged_at: '2026-12-23T06:02:00Z' })]), BLOKADA, 'drugi zapis tego samego poranka to nadal stara para');
  assert.deepEqual(M.rozstrzygnijKolizje(poranny, [wpis('A', null), osobny()]), BLOKADA, 'bez chwili zapisu wpisu nie ma dowodu');
  assert.deepEqual(M.rozstrzygnijKolizje(poranny, [rano, osobny({ source: 'manual' })]), RAZEM('A'), 'wpis już połączony z zegarkiem jest swoją parą (blizna-640)');
  // Dzień sprzed 1.12: start zapisany z przesuniętą strefą niczego nie dowodzi, chyba że sam import był już po poprawce.
  const dawny = (o) => [{ ...rano, created_at: '2026-11-20T07:00:00Z' }, osobny({ logged_at: '2026-11-20T17:00:00Z', ...o })], bieg = zegarek('2026-11-20T06:00:00Z');
  assert.deepEqual(M.rozstrzygnijKolizje(bieg, dawny({ created_at: '2026-12-01T17:59:59Z' })), BLOKADA);
  assert.deepEqual(M.rozstrzygnijKolizje(bieg, dawny({ created_at: '2026-12-01T18:00:00Z' })), RAZEM('A'));
  const granica = (logged_at) => M.rozstrzygnijKolizje(zegarek('2026-12-01T06:00:00Z'), [{ ...rano, created_at: '2026-12-01T06:31:00Z' }, osobny({ created_at: null, logged_at })]);
  assert.deepEqual([granica('2026-12-01T18:59:59Z'), granica('2026-12-01T19:00:00Z')], [BLOKADA, RAZEM('A')]);
});

test('(7) dowolna kolejność i podział dostaw w obu importach: dwa treningi, 10 km, poranny bieg w porannym wpisie', async () => {
  const I = await require('./_importy.js').importy();
  const bieg = (id, start, tetno) => ({ id, type: 'Run', distance: 5000, moving_time: 1800, elapsed_time: 1800, average_heartrate: tetno, start_date: start, start_date_local: new Date(Date.parse(start) + 3600e3).toISOString().slice(0, 19), timezone: 'Europe/Warsaw' });
  const R = bieg('i1', '2026-12-23T06:00:00Z', 139), W = bieg('i2', '2026-12-23T18:00:00Z', 152);
  const dostawy = [[[R], [W]], [[W], [R]], [[R, W]], [[W, R]], [[W], [W, R]], [[W], [R, W]], [[R], [W, R]], [[R, R], [W]], [[W, W], [R, R]], [[R, W, R, W]], [[W, R], [R, W], [W]]];
  try {
    for (const zapisany of ['2026-12-23T06:31:00Z', '2026-12-23T12:00:00Z']) for (const dostawa of dostawy) for (const kanaly of [['sync'], ['webhook'], ['sync', 'webhook'], ['webhook', 'sync']]) {
      I.ustaw([{ ...wpis('A', zapisany), athlete_id: I.KONTO }]);
      for (let i = 0; i < dostawa.length; i++) await I[kanaly[i % kanaly.length]](dostawa[i], '2026-12-23T19:0' + i + ':00Z');
      const d = I.dziennik(), opis = JSON.stringify([zapisany, dostawa.map((p) => p.map((a) => a.id)), kanaly]);
      assert.deepEqual(d.map((w) => [w.source, w.external_id, w.heart_rate, Number(w.distance_km)]).sort(), [['intervals', 'i2', 152, 5], ['manual', 'i1', 139, 5]], opis);
    }
    // Sam wpis i ta sama aktywność dwa razy w jednej odpowiedzi: jeden trening.
    for (const kanal of ['sync', 'webhook']) {
      I.ustaw([{ ...wpis('A', '2026-12-23T06:31:00Z'), athlete_id: I.KONTO }]); await I[kanal]([R, R], '2026-12-23T19:00:00Z');
      assert.deepEqual(I.dziennik().map((w) => [w.source, w.external_id]), [['manual', 'i1']], kanal);
      I.ustaw([]); await I[kanal]([R, R], '2026-12-23T19:00:00Z'); assert.equal(I.dziennik().length, 1, kanal + ' bez wpisu');
    }
  } finally { I.koniec(); }
});

test('(9) dwie dostawy naraz, wszystkie przeploty poleceń: żaden bieg nie ginie i żaden nie liczy się dwa razy', async () => {
  const { importy, wszystkiePrzeploty } = require('./_importy.js'), I = await importy(), O = '2026-12-23T19:30:00Z';
  const bieg = (id, start) => ({ id, type: 'Run', distance: 5000, moving_time: 1800, elapsed_time: 1800, average_heartrate: 140, start_date: start, start_date_local: new Date(Date.parse(start) + 3600e3).toISOString().slice(0, 19), timezone: 'Europe/Warsaw' });
  const R = bieg('i1', '2026-12-23T06:00:00Z'), W = bieg('i2', '2026-12-23T18:00:00Z'), s = (...a) => () => I.sync(a, O), w = (...a) => () => I.webhook(a, O);
  const uklady = [['webhook rano, webhook wieczór', [w(R), w(W)]], ['webhook wieczór, webhook rano', [w(W), w(R)]], ['sync obu, webhook rano', [s(R, W), w(R)]], ['sync obu, webhook wieczór', [s(R, W), w(W)]],
    ['sync obu, webhook obu', [s(R, W), w(R, W)]], ['dwa razy sync obu', [s(R, W), s(R, W)]], ['trzy naraz: sync obu i dwa webhooki', [s(R, W), w(R), w(W)]]];
  let ile = 0;
  try {
    // Wpis z rana opisuje tylko poranny bieg, wpis z wieczora mógł opisać każdy z nich. Tak czy inaczej są to dwa treningi.
    for (const zapisany of ['2026-12-23T06:31:00Z', '2026-12-23T19:00:00Z']) for (const [nazwa, dostawy] of uklady) {
      ile += await wszystkiePrzeploty(() => I.ustaw([{ ...wpis('A', zapisany), athlete_id: I.KONTO }]), dostawy, (kolejnosc) => {
        const d = I.dziennik(), opis = [nazwa, zapisany, kolejnosc].join(' | ');
        assert.deepEqual(d.map((x) => x.external_id).sort(), ['i1', 'i2'], opis);
        assert.equal(d.reduce((a, x) => a + Number(x.distance_km), 0), 10, opis);
      });
    }
    for (const [nazwa, dostawy] of [['sync i webhook', [s(R), w(R)]], ['dwa webhooki', [w(R), w(R)]], ['dwa sync', [s(R), s(R)]]]) for (const wpisy of [[{ ...wpis('A', '2026-12-23T06:31:00Z'), athlete_id: I.KONTO }], []]) {
      ile += await wszystkiePrzeploty(() => I.ustaw(wpisy), dostawy, (kolejnosc) => assert.deepEqual(I.dziennik().map((x) => x.external_id), ['i1'], [nazwa, wpisy.length, kolejnosc].join(' | ')));
    }
  } finally { I.koniec(); }
  assert.ok(ile > 3000, 'przeplotów: ' + ile);
});

test('(8) sync i webhook podają regule obie chwile: start importu i chwilę zapisu wpisu', () => {
  const s = czytaj('supabase/functions/intervals-sync/index.ts'), w = czytaj('supabase/functions/intervals-webhook/index.ts');
  for (const [ef, src, start] of [['sync', s, 'start: r.logged_at }'], ['webhook', w, 'start: (row as any).logged_at }']]) {
    assert.match(src, /\.select\('id, logged_at, created_at, /, ef + ': wpisy dnia bez created_at');
    assert.ok(src.slice(src.indexOf('rozstrzygnijKolizje(', src.indexOf('Deno.serve'))).includes(start), ef + ': bez startu biegu');
    assert.match(src, /logged_at: chwilaStartu\(a\) \|\|/, ef + ': start to prawdziwa chwila (blizna-444)');
  }
});
