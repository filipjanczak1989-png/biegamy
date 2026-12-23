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

test('(6) sync i webhook podają regule obie chwile: start importu i chwilę zapisu wpisu', () => {
  const s = czytaj('supabase/functions/intervals-sync/index.ts'), w = czytaj('supabase/functions/intervals-webhook/index.ts');
  for (const [ef, src, start] of [['sync', s, 'start: r.logged_at }'], ['webhook', w, 'start: (row as any).logged_at }']]) {
    assert.match(src, /\.select\('id, logged_at, created_at, /, ef + ': wpisy dnia bez created_at');
    assert.ok(src.slice(src.indexOf('rozstrzygnijKolizje(', src.indexOf('Deno.serve'))).includes(start), ef + ': bez startu biegu');
    assert.match(src, /logged_at: chwilaStartu\(a\) \|\|/, ef + ': start to prawdziwa chwila (blizna-444)');
  }
});
