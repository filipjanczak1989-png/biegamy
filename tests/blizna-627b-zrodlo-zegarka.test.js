/* BLIZNA 627b (2) (decyzja Filipa 17.12.2026, pkt 9): źródło i urządzenie treningu z zegarka. Warunki API intervals.icu (pkt 11.2, Załącznik 1):
   flagi źródła i nazwę urządzenia zachowujemy, a dane z Garmina podpisujemy „Garmin <model>”. Moduł js/zrodlo-zegarka.mjs (BM_ZEGAREK) czyści
   pola aktywności (source, device_name) do kolumn training_logs.icu_zrodlo i icu_urzadzenie (migracja 20261282, długości 40 i 80). Piszą je
   intervals-sync, intervals-webhook, wydmuszka i wzbogacenie wpisu ręcznego; szczegół treningu w profilu pokazuje podpis przez escHtml.
   Obcy czyta widok public_training_logs bez tych kolumn, więc podpisu nie dostaje. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const KORZEN = path.join(__dirname, '..');
const F = 'supabase/functions/';
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r/g, '');
const zaladuj = (p) => import(pathToFileURL(path.join(KORZEN, p)).href);
const MODUL = 'js/zrodlo-zegarka.mjs';
const MIG = 'supabase/migrations/20261282_treningi_zrodlo_urzadzenie.sql';
const STER = String.fromCharCode(0) + String.fromCharCode(9) + String.fromCharCode(10) + String.fromCharCode(127);
const BIEGACZ = String.fromCodePoint(0x1F3C3);
const ESC = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let Z = null;
test.before(async () => { await zaladuj(MODUL); Z = globalThis.BM_ZEGAREK; });

test('(1) moduł: BM_ZEGAREK zamrożony, sześć kluczy; bez instrukcji modułowych; linie ze słowem import/export bez cudzysłowów (wdrożenie --use-api)', () => {
  assert.ok(Z && Object.isFrozen(Z));
  assert.deepEqual(Object.keys(Z).sort(), ['MAX_URZADZENIE', 'MAX_ZRODLO', 'podpis', 'pola', 'urzadzenie', 'zrodlo']);
  assert.equal(Z.MAX_ZRODLO, 40); assert.equal(Z.MAX_URZADZENIE, 80);
  const t = czytaj(MODUL);
  assert.doesNotMatch(t, /^\s*(import|export)\b/m, 'plik działa jako zwykły <script src> (blizna-353)');
  for (const linia of t.split('\n')) if (/import|export/i.test(linia)) assert.doesNotMatch(linia, /["'`]/, 'linia: ' + linia);
});

test('(2) zrodlo i urzadzenie: brak, pusty, obiekt = null; znaki sterujące i odstępy zwinięte; źródło wielkimi literami; cięcie po znakach do 40 i 80', () => {
  for (const v of [undefined, null, '', '   ', STER, {}, [], { toString: () => 'GARMIN' }]) {
    assert.equal(Z.zrodlo({ source: v }), null, JSON.stringify(v)); assert.equal(Z.urzadzenie({ device_name: v }), null, JSON.stringify(v));
  }
  assert.equal(Z.zrodlo(null), null); assert.equal(Z.urzadzenie(undefined), null); assert.equal(Z.zrodlo({}), null);
  assert.equal(Z.zrodlo({ source: ' garmin_connect' + STER }), 'GARMIN_CONNECT');
  assert.equal(Z.urzadzenie({ device_name: 'Garmin' + STER + '  Forerunner   965 ' }), 'Garmin Forerunner 965');
  assert.equal(Z.zrodlo({ source: 7 }), '7');
  assert.equal(Z.urzadzenie({ device_name: 'a'.repeat(79) + BIEGACZ + 'b' }), 'a'.repeat(79) + BIEGACZ, 'cięcie po znakach, nie po połówkach pary UTF-16');
  assert.equal(Array.from(Z.urzadzenie({ device_name: BIEGACZ.repeat(100) })).length, 80);
  assert.equal(Array.from(Z.zrodlo({ source: 'x'.repeat(100) })).length, 40);
  assert.equal(Z.urzadzenie({ device_name: 'a'.repeat(79) + ' b' }), 'a'.repeat(79), 'po cięciu bez odstępu na końcu');
  assert.deepEqual(Z.pola({ source: 'coros', device_name: 'COROS PACE 3' }), { icu_zrodlo: 'COROS', icu_urzadzenie: 'COROS PACE 3' });
  assert.deepEqual(Z.pola(null), { icu_zrodlo: null, icu_urzadzenie: null });
});

test('(3) długości modułu = warunki kolumn w migracji 20261282; pusty napis nie trafia do bazy (warunek od 1 znaku)', () => {
  const m = czytaj(MIG);
  const z = m.match(/check \(icu_zrodlo is null or char_length\(icu_zrodlo\) between 1 and (\d+)\)/), u = m.match(/check \(icu_urzadzenie is null or char_length\(icu_urzadzenie\) between 1 and (\d+)\)/);
  assert.ok(z && u, 'warunki długości w migracji');
  assert.equal(Number(z[1]), Z.MAX_ZRODLO); assert.equal(Number(u[1]), Z.MAX_URZADZENIE);
  for (const a of [{ source: 'q'.repeat(500), device_name: BIEGACZ.repeat(500) }, { source: ' ', device_name: STER }]) {
    for (const v of Object.values(Z.pola(a))) assert.ok(v === null || (Array.from(v).length >= 1 && Array.from(v).length <= 80 && v === v.trim()), JSON.stringify(v));
    const p = Z.pola(a); assert.ok(p.icu_zrodlo === null || Array.from(p.icu_zrodlo).length <= Number(z[1]));
  }
});

test('(4) podpis: „Garmin <model>” przy fladze GARMIN_* albo nazwie od „Garmin”; samo „Garmin” bez modelu; inne marki i podobne nazwy bez podpisu', () => {
  const przypadki = [
    ['GARMIN_CONNECT', 'Garmin Forerunner 965', 'Garmin Forerunner 965'],
    ['GARMIN_CONNECT', 'Forerunner 965', 'Garmin Forerunner 965'],
    ['garmin_connect', null, 'Garmin'],
    ['GARMIN_CONNECT', 'Garmin', 'Garmin'],
    [null, 'Garmin Edge 540', 'Garmin Edge 540'],
    [null, 'garmin fenix 7', 'Garmin fenix 7'],
    [null, 'Garmin: Venu 3', 'Garmin Venu 3'],
    [null, 'Garmin-Venu 3', 'Garmin Venu 3'],
    ['COROS', 'COROS PACE 3', ''],
    ['POLAR', 'Polar Vantage V3', ''],
    ['SUUNTO', null, ''],
    [null, 'Garminator 2000', ''],
    [null, 'Mój Garmin 965', ''],
    [null, null, ''],
    ['', '', ''],
    [undefined, undefined, ''],
  ];
  for (const [z, u, ocz] of przypadki) assert.equal(Z.podpis(z, u), ocz, JSON.stringify([z, u]));
  assert.equal(Z.podpis(null, 'Garmin' + String.fromCharCode(10) + 'Forerunner' + String.fromCharCode(0) + '965'), 'Garmin Forerunner 965', 'znaki sterujące nie wchodzą do podpisu');
  assert.equal(Z.podpis('GARMIN_CONNECT', 'Garmin <img src=x onerror=alert(1)>'), 'Garmin <img src=x onerror=alert(1)>', 'moduł oddaje tekst; ucieczkę robi strona (test 5)');
  assert.equal(Z.podpis(Z.zrodlo({ source: 'garmin_connect' }), Z.urzadzenie({ device_name: 'Forerunner 265' })), 'Garmin Forerunner 265', 'z pól zapisanych przez import');
});

test('(5) profil.html: moduł wczytany raz, przed skryptem strony, bez ?v=; podpis w szczególe treningu przez escHtml, z osłoną braku modułu', () => {
  const h = czytaj('profil.html');
  const TAG = '<script src="js/zrodlo-zegarka.mjs"></script>';
  assert.equal(h.split(TAG).length - 1, 1, 'jeden znacznik modułu');
  assert.doesNotMatch(h, /zrodlo-zegarka\.mjs\?/);
  const def = h.indexOf('function _openTrainingDetail(logId) {'), kod = h.indexOf('var _zegarek = ');
  assert.ok(h.indexOf(TAG) > 0 && h.indexOf(TAG) < def && def < kod && kod < h.indexOf('if (dist) {', def), 'podpis w szczególe treningu, pod nagłówkiem, przed dystansem');
  assert.match(h.slice(def, kod), /sb\.from\(_canSeeFull \? 'training_logs' : 'public_training_logs'\)\.select\('\*'\)/, 'swój i trener czytają wiersz z kolumnami zegarka, obcy widok publiczny');
  const linie = h.slice(kod).split('\n').slice(0, 2).join('\n');
  assert.match(linie, /\+escHtml\(_zegarek\)\+/);
  const uruchom = (okno, l) => new Function('window', 'l', 'escHtml', 'var h = "";\n' + linie + '\nreturn h;')(okno, l, ESC);
  const okno = { BM_ZEGAREK: Z };
  assert.equal(uruchom(okno, { icu_zrodlo: 'COROS', icu_urzadzenie: 'COROS PACE 3' }), '', 'bez podpisu poza Garminem');
  assert.equal(uruchom(okno, { id: 'x', training_type: 'Easy' }), '', 'obcy (widok publiczny bez kolumn zegarka): bez podpisu');
  assert.equal(uruchom(okno, { icu_zrodlo: 'GARMIN_CONNECT', icu_urzadzenie: 'Garmin Forerunner 965' }).replace(/ style="[^"]*"/, ''), '<div id="td-zegarek">Garmin Forerunner 965</div>');
  const zly = uruchom(okno, { icu_zrodlo: 'GARMIN_CONNECT', icu_urzadzenie: 'Garmin <img src=x onerror=alert(1)>' });
  assert.match(zly, /^<div id="td-zegarek"[^>]*>Garmin &lt;img src=x onerror=alert\(1\)&gt;<\/div>$/); assert.doesNotMatch(zly, /<img/);
  assert.equal(uruchom({}, { icu_zrodlo: 'GARMIN_CONNECT', icu_urzadzenie: 'Garmin Forerunner 965' }), '', 'bez modułu strona działa, tylko bez podpisu');
  assert.equal(uruchom({ BM_ZEGAREK: {} }, { icu_zrodlo: 'GARMIN_CONNECT' }), '');
});

test('(6) wydmuszka i wzbogacenie wpisu ręcznego niosą oba pola; puste pola nie nadpisują wpisu', async () => {
  const W = await zaladuj(F + '_shared/wydmuszka.mjs'), K = await zaladuj(F + '_shared/kolizja-importu.mjs');
  const a = { id: 'i77', source: 'garmin_connect', device_name: '  Garmin  Forerunner 965 ', start_date_local: '2026-12-01T07:00:00', start_date: '2026-12-01T06:00:00Z' };
  const w = W.wierszWydmuszki(a, 'ath-1', 'Easy', 'Run');
  assert.equal(w.icu_zrodlo, 'GARMIN_CONNECT'); assert.equal(w.icu_urzadzenie, 'Garmin Forerunner 965');
  const bez = W.wierszWydmuszki({ id: 'i78', start_date: '2026-12-01T06:00:00Z' }, 'ath-1', 'Easy', null);
  assert.equal(bez.icu_zrodlo, null); assert.equal(bez.icu_urzadzenie, null);
  assert.ok(K.POLA_WZBOGACENIA.includes('icu_zrodlo') && K.POLA_WZBOGACENIA.includes('icu_urzadzenie'));
  const wz = K.zbudujWzbogacenie({ heart_rate: 140, icu_zrodlo: 'GARMIN_CONNECT', icu_urzadzenie: 'Garmin Forerunner 965', external_id: 'i77' });
  assert.equal(wz.icu_zrodlo, 'GARMIN_CONNECT'); assert.equal(wz.icu_urzadzenie, 'Garmin Forerunner 965');
  const wzBez = K.zbudujWzbogacenie({ heart_rate: 140, icu_zrodlo: null, icu_urzadzenie: null, external_id: 'i79' });
  assert.ok(!('icu_zrodlo' in wzBez) && !('icu_urzadzenie' in wzBez), 'brak źródła nie kasuje zapisanego');
});

test('(7) intervals-sync i intervals-webhook: moduł wczytany raz, oba pola w wierszu importu obok external_id; każdy zapis wiersza z intervals je niesie', () => {
  for (const p of [F + 'intervals-sync/index.ts', F + 'intervals-webhook/index.ts']) {
    const t = czytaj(p);
    assert.equal(t.split('import "../../../js/zrodlo-zegarka.mjs";').length - 1, 1, p + ': import modułu (cudzysłów jak przy innych modułach z js/ w funkcjach)');
    assert.equal(t.split('const ZEGAREK = (globalThis as any).BM_ZEGAREK;').length - 1, 1, p);
    const i = t.indexOf('external_id: String(a.id),'), blok = t.slice(i, t.indexOf('}', i));
    assert.ok(i > 0, p + ': wiersz importu');
    assert.match(blok, /\n\s*icu_zrodlo: ZEGAREK\.zrodlo\(a\),/, p + ': źródło w tym samym wierszu');
    assert.match(blok, /\n\s*icu_urzadzenie: ZEGAREK\.urzadzenie\(a\),/, p + ': urządzenie w tym samym wierszu');
    assert.equal((t.match(/icu_zrodlo:/g) || []).length, 1, p); assert.equal((t.match(/icu_urzadzenie:/g) || []).length, 1, p);
  }
  const pisarze = [];
  (function idz(d) {
    for (const e of fs.readdirSync(path.join(KORZEN, d), { withFileTypes: true })) {
      const p = d + '/' + e.name;
      if (e.isDirectory()) idz(p); else if (/\.(ts|mjs)$/.test(e.name) && /(?:^|[\s{,])external_source:\s*['"]intervals['"]/m.test(czytaj(p))) pisarze.push(p);   /* pole obiektu, nie wzmianka w komentarzu */
    }
  })('supabase/functions');
  assert.deepEqual(pisarze.sort(), [F + '_shared/wydmuszka.mjs', F + 'intervals-sync/index.ts', F + 'intervals-webhook/index.ts'], 'nowy pisarz wierszy z intervals: dopisz pola zegarka');
  for (const p of pisarze) assert.match(czytaj(p), /icu_zrodlo: ZEGAREK\.zrodlo\(a\),[\s\S]{0,120}icu_urzadzenie: ZEGAREK\.urzadzenie\(a\),/, p);
});
