/* BLIZNA 488 (Filip 3.12 00:50): linia trasy w Kalendarzu B (zwiad okna 2 z 2.12 23:35, wariant A). Wpis z zegarka (source = intervals) z kształtem
   trasy dostaje w wierszu tygodnia linię ZAMIAST ilustracji, w tym samym polu 44 px (bez skoku), tło kafelka var(--st-karta2). Jedno zapytanie
   trasy?select=log_id,ksztalt&log_id=in.(…) na oglądany tydzień, pamięć po log_id (powrót do tygodnia bez zapytania), linia także rower i spacer,
   przy kilku wpisach linia wpisu z wiersza bez pożyczania; offline i błąd = ilustracja po cichu; trener bez zapytania; BM_DZIS.trasaMini
   i _icuDekodujKsztalt bez kopiowania; przy wczytaniu zapytanie równolegle z posiłkami przed _calDaneGotowe (pierwsza klatka z liniami). Bez migracji.
   17.12.2026 (627a): krok Stravy zdjęty z wczytywania (martwy kod), kolejność bez niego. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { pathToFileURL } = require('node:url');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const KAL = czytaj('kalendarz.html');
const MODUL = czytaj('js/dzis-nowy.mjs');
const WSPOLNY = czytaj('s' + 'b.js');
const KOD_DEK = (() => { const a = WSPOLNY.indexOf('window._icuDekodujKsztalt = function (napis) {'), b = WSPOLNY.indexOf('\nwindow._icuTrasaSvg', a); assert.ok(a >= 0 && b > a); return WSPOLNY.slice(a, b); })();
const DEK = (() => { const okno = {}; new Function('window', KOD_DEK)(okno); return okno._icuDekodujKsztalt; })();

function fn(nazwa) {
  let a = KAL.indexOf('\nfunction ' + nazwa + '(') + 1; if (a <= 0) a = KAL.indexOf('\nasync function ' + nazwa + '(') + 1; assert.ok(a > 0, 'funkcja ' + nazwa);
  const l1 = KAL.slice(a, KAL.indexOf('\n', a));
  if (/\}\s*$/.test(l1) && (l1.match(/\{/g) || []).length === (l1.match(/\}/g) || []).length) return l1;
  return KAL.slice(a, KAL.indexOf('\n}', a) + 2);
}
const linia = (p) => { const a = KAL.indexOf(p); assert.ok(a >= 0, p); return KAL.slice(a, KAL.indexOf('\n', a)); };
function zegar(iso) { const T = new Date(iso + 'T12:00:00').getTime(); return class extends Date { constructor(...a) { if (a.length) super(...a); else super(T); } static now() { return T; } }; }
const BIEGI = new Set(['spokojny', 'bieg spokojny', 'tempo', 'interwały', 'wybieganie', 'regeneracja', 'bieg', 'start']);
const SZK = KAL.slice(KAL.indexOf('<div id="mobile-days-container"></div>')).match(/<script>([\s\S]*?)<\/script>/)[1];
const odczekaj = () => new Promise((r) => setImmediate(r));
async function ksztalty() {
  const K = await import(pathToFileURL(path.join(KORZEN, 'supabase', 'functions', '_shared', 'trasa-ksztalt.mjs')).href), petla = [], prosta = [];
  for (let i = 0; i <= 40; i++) { const t = 0.3 + (i / 40) * 5.8; petla.push([900 * Math.cos(t) * 1.3, 900 * Math.sin(t) + 120 * Math.sin(3 * t)]); }
  for (let i = 0; i <= 20; i++) prosta.push([i * 150, 40 * Math.sin(i / 2)]);
  return { petla: K.koduj(K.normalizuj([petla])), prosta: K.koduj(K.normalizuj([prosta])) };
}
function modul(dzis) {
  const w = { isRunType: (t) => BIEGI.has(String(t || '').toLowerCase().trim()), _dzienWaw: (iso) => String(iso).slice(0, 10), _icuDekodujKsztalt: DEK,
    _parseTimeToSecs: (t) => { const p = String(t).split(':').map(Number); return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1]; } };
  vm.runInNewContext(MODUL, { window: w, document: { getElementById: () => null, documentElement: { classList: { contains: () => false } } }, Date: zegar(dzis), console });
  return w.BM_DZIS;
}
/* tydzień kalendarza z klientem bazy w atrapie: odpowiedź zapytania o trasy z `odp` (funkcja zwracająca obietnicę), dziennik zapytań w `zap` */
function strona({ dzis, trainings = {}, logi = {}, klasy = ['kal-b'], rola = 'athlete', online = true, odp }) {
  const el = {}, zap = []; const getEl = (id) => (el[id] = el[id] || { id, innerHTML: '', textContent: '', style: {} });
  const okno = { _calLogs: logi, _calDaneGotowe: true, _raceDays: [], _calWeatherMap: null, _calOffline: null, navigator: { onLine: online } };
  okno.BM_DZIS = modul(dzis);
  const sb = { from(t) { const q = { t }; zap.push(q); return { select(c) { q.select = c; return { in(k, ids) { q.in = [k, ids.slice()]; return odp ? odp(q) : Promise.resolve({ data: [], error: null }); } }; } }; } };
  const ctx = { window: okno, document: { getElementById: getEl, documentElement: { classList: { contains: (c) => klasy.includes(c) }, getAttribute: () => 'tiles' } }, Date: zegar(dzis), location: { search: '' }, URLSearchParams,
    Math, JSON, Map, Set, Promise, parseFloat, isNaN, Number, String, sb, _urlRole: rola, _calView: 'mobile',
    escapeHtml: (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), trainings, _initialDate: null, _tileMonth: null };
  vm.runInNewContext(SZK, ctx);
  const kod = ['getWeekStart', 'dateStr', 'addDays', '_miesiacTygodnia', '_matchDayLogs', '_calDzienNieznany', '_mIsKey', '_mDayState', '_mRing', '_mSpine', '_mCheckDisc', '_mPace', '_mVol', '_mRowParts', '_durMin', '_mFmtH', '_mPodsumowanie',
    '_kalB', '_kalBZrodlo', '_kalBPasek', '_kalBWiersz', '_kalBLogWiersza', '_kalBTrasyIdTygodnia', '_kalBTrasyPobierz', '_kalBTrasyDociagnij', '_kalBTresc', 'renderMobile'].map(fn).join('\n')
    + '\n' + linia('const _matchNorm = ') + '\n' + linia('var _M_KEY = ') + '\n' + linia('const _CAL_OFFLINE_TXT = ') + '\n' + linia('const _KAL_DNI = ')
    + '\n' + linia('window._calTrasy = window._calTrasy || {};') + '\n' + linia('var _calTrasyBlad = ');
  vm.runInNewContext(kod + '\nvar currentWeekStart = getWeekStart(new Date());\nthis.rysuj = renderMobile; this.pobierz = _kalBTrasyPobierz; this.addDays = addDays;', ctx);
  const dni = () => (el['mobile-days-container'].innerHTML.match(/<li class="dn-wiersz[\s\S]*?<\/li>/g) || []);
  const tydz = () => Array.from({ length: 7 }, (_, i) => ctx.addDays(ctx.currentWeekStart, i));
  return { ctx, okno, zap, dni, tydz, rysuj: () => ctx.rysuj(), pobierz: (d) => ctx.pobierz(d || tydz()) };
}
const log = (id, typ, dzien, source = 'intervals', km = 6) => ({ id, training_type: typ, distance_km: km, pace: '5:30', duration: '40:00', logged_at: dzien + 'T07:00:00Z', source });
const T0 = '2026-12-02';

test('(1) wczytanie: zapytanie rusza zaraz po wpisach, równolegle z posiłkami; czekamy na nie (najwyżej 2,5 s) przed _calDaneGotowe', () => {
  const w = fn('loadTrainingsFromDB');
  const a = w.indexOf('window._calLogs[ds].push(l);'), b = w.indexOf('const _trasyObietnica = _kalBTrasyPobierz(Array.from({ length: 7 }, (_, i) => addDays(currentWeekStart, i)));');
  /* 627a: odczyt aktywności Stravy usunięty (martwy kod; zasady Stravy), kolejność bez tego kroku */
  const d = w.indexOf('await loadMealsForWeek();'), e = w.indexOf("await Promise.race([_trasyObietnica.then(() => { _trasyNaCzas = true; }), new Promise((r) => setTimeout(r, 2500))]);");
  const f = w.indexOf('window._calDaneGotowe = true;');
  assert.ok(a > 0 && b > a && d > b && e > d && f > e, 'kolejność: wpisy → zapytanie o trasy → posiłki → czekanie na trasy → koniec szkieletu');
  assert.equal(w.indexOf('strava_activities'), -1, '627a: bez odczytu Stravy');
  assert.match(w, /_trasyObietnica\.then\(\(nowe\) => \{ if \(nowe && !_trasyNaCzas && _calView === 'mobile'\) renderMobile\(\); \}\);/, 'trasy po limicie: linia dochodzi w tym samym polu');
});

test('(2) jedno zapytanie na tydzień, tylko wpisy z zegarka tego tygodnia; pamięć po log_id; offline, trener i błąd bez zapytania lub bez ponawiania', async () => {
  const { petla } = await ksztalty();
  const logi = { '2026-11-30': [log('a', 'Spokojny', '2026-11-30'), log('b', 'Spokojny', '2026-11-30', 'manual')], '2026-12-01': [log('c', 'Rower', '2026-12-01')],
    '2026-12-02': [log('d', 'Spokojny', T0, 'strava')], '2026-11-25': [log('stary', 'Spokojny', '2026-11-25')] };
  const s = strona({ dzis: T0, logi, odp: () => Promise.resolve({ data: [{ log_id: 'a', ksztalt: petla }], error: null }) });
  assert.equal(await s.pobierz(), true);
  assert.equal(s.zap.length, 1); assert.deepEqual(JSON.parse(JSON.stringify(s.zap[0])), { t: 'trasy', select: 'log_id,ksztalt', in: ['log_id', ['a', 'c']] }, 'tylko source = intervals z tego tygodnia');
  assert.equal(s.okno._calTrasy.a, petla); assert.equal(s.okno._calTrasy.c, null, 'wpis bez trasy zapamiętany (bez ponawiania)');
  assert.equal(await s.pobierz(), false); assert.equal(s.zap.length, 1, 'powrót do tygodnia bez zapytania');
  for (const [opis, o] of [['offline', { online: false }], ['trener (bez kal-b)', { klasy: [] }], ['rola trenera', { rola: 'coach' }]]) {
    const x = strona(Object.assign({ dzis: T0, logi }, o)); assert.equal(await x.pobierz(), false); assert.equal(x.zap.length, 0, opis + ': bez zapytania');
  }
  const blad = strona({ dzis: T0, logi, odp: () => Promise.resolve({ data: null, error: { message: 'x' } }) });
  assert.equal(await blad.pobierz(), false); assert.deepEqual(JSON.parse(JSON.stringify(blad.okno._calTrasy)), {}, 'błąd: nic w pamięci');
  assert.equal(await blad.pobierz(), false); assert.equal(blad.zap.length, 1, 'błędne wpisy nie są ponawiane w tej wizycie');
  const rzut = strona({ dzis: T0, logi, odp: () => Promise.reject(new Error('sieć')) });
  assert.equal(await rzut.pobierz(), false, 'wyjątek sieci po cichu');
  const pusto = strona({ dzis: T0, logi: { '2026-12-01': [log('m', 'Spokojny', '2026-12-01', 'manual')] } });
  assert.equal(await pusto.pobierz(), false); assert.equal(pusto.zap.length, 0, 'tydzień bez wpisów z zegarka: zero zapytań');
});

test('(3) wiersz: linia zamiast ilustracji w polu 44 px (rower i spacer też); wpis bez trasy = ilustracja; kilka wpisów = wpis z wiersza, bez pożyczania; opis bez zmian', async () => {
  const { petla, prosta } = await ksztalty();
  const tr = { '2026-11-30': [{ _id: 'p1', type: 'Spokojny', dist: 8, pace: '5:30', status: 'done', _coachId: 'tr' }] };
  const logi = { '2026-11-30': [log('a', 'Spokojny', '2026-11-30')], '2026-12-01': [log('c', 'Rower', '2026-12-01')], '2026-12-02': [log('e', 'Spacer', T0, 'intervals', 3)],
    '2026-12-03': [log('f', 'Spokojny', '2026-12-03')], '2026-12-04': [log('g', 'Spokojny', '2026-12-04'), log('h', 'Spokojny', '2026-12-04')] };
  const bez = strona({ dzis: T0, trainings: tr, logi }); bez.rysuj(); const opisy = bez.dni().map((d) => d.match(/aria-label="[^"]*"/)[0]);
  const s = strona({ dzis: T0, trainings: tr, logi });
  Object.assign(s.okno._calTrasy, { a: petla, c: prosta, e: petla, f: prosta, g: null, h: petla });
  s.rysuj(); const d = s.dni(), B = s.okno.BM_DZIS;
  for (const [n, k] of [[0, petla], [1, prosta], [2, petla], [3, prosta]]) {
    assert.ok(d[n].includes(B.trasaMini(k)), 'linia z BM_DZIS.trasaMini: dzień ' + n); assert.doesNotMatch(d[n], /<img class="dn-ilu"/, 'bez ilustracji obok (to samo pole)');
  }
  assert.match(d[0], /kal-w--done/, 'zrobiony plan: linia wpisu dopasowanego do planu');
  assert.match(d[4], /<img class="dn-ilu"/, 'kilka wpisów: wiersz opisuje pierwszy (bez trasy) — ilustracja, bez pożyczania kształtu z drugiego');
  assert.doesNotMatch(d[4], /dn-trasa/);
  assert.deepEqual(d.map((x) => x.match(/aria-label="[^"]*"/)[0]), opisy, 'opis wiersza dla czytnika bez zmian');
  assert.match(B.trasaMini(petla), /^<span class="dn-trasa" aria-hidden="true"><svg viewBox="/);
  Object.assign(s.okno._calTrasy, { a: 'x'.repeat(4001) }); s.rysuj(); assert.match(s.dni()[0], /<img class="dn-ilu"/, 'kształt, którego moduł nie narysuje (za długi napis): ilustracja, nigdy pusta ramka');
});

test('(4) inny tydzień: ilustracja od razu, po odpowiedzi linia w tym samym polu (jedno odświeżenie, już bez zapytania)', async () => {
  const { petla } = await ksztalty();
  let oddaj; const s = strona({ dzis: T0, logi: { '2026-11-30': [log('a', 'Spokojny', '2026-11-30')] }, odp: () => new Promise((r) => { oddaj = r; }) });
  s.rysuj();
  assert.match(s.dni()[0], /<img class="dn-ilu"/, 'przed odpowiedzią: ilustracja'); assert.equal(s.zap.length, 1);
  oddaj({ data: [{ log_id: 'a', ksztalt: petla }], error: null }); await odczekaj(); await odczekaj();
  assert.match(s.dni()[0], /<span class="dn-trasa"/, 'po odpowiedzi: linia'); assert.equal(s.zap.length, 1, 'odświeżenie bez nowego zapytania');
  s.rysuj(); await odczekaj(); assert.equal(s.zap.length, 1, 'kolejne rysowanie: z pamięci');
});

test('(5) bez kopii: BM_DZIS.trasaMini i dekoder z sb.js; reguły .dn-trasa z modułu, tylko tło var(--st-karta2)', () => {
  assert.doesNotMatch(KAL, /function trasaMini\(|_icuDekodujKsztalt\s*=|function _icuDekodujKsztalt/, 'kalendarz nie ma własnego rysowania ani dekodera');
  assert.match(fn('_kalBTresc'), /tr = k \? B\.trasaMini\(k\) : ''/);
  const css = eval(MODUL.slice(MODUL.indexOf('var CSS = ') + 10, MODUL.lastIndexOf(';', MODUL.indexOf('function wstawCss'))));
  const m = (suf) => css.match(new RegExp('#dzis-nowy ' + suf.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\{([^}]*)\\}'))[1];
  const k = (suf) => { const x = KAL.match(new RegExp('html\\.kal-b #mobile-view ' + suf.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\{([^}]*)\\}')); assert.ok(x, suf); return x[1]; };
  assert.equal(k('.dn-trasa'), m('.dn-trasa').replace('background:var(--st-karta)', 'background:var(--st-karta2)'), 'kafelek jak w Dziś, tło jak pusty kafelek K2');
  assert.match(k('.dn-trasa'), /width:44px;height:44px/, 'to samo pole co ilustracja');
  assert.equal(k('.dn-trasa svg'), m('.dn-trasa svg')); assert.equal(k('.dn-trasa polyline'), m('.dn-trasa polyline'));
  assert.doesNotMatch(KAL.slice(KAL.indexOf('KALENDARZ B · LINIA TRASY')), /trasy_mapa|ksztalt_pub|trasa_mapa/, 'własny trening: pełny kształt z tabeli, bez wersji dla obcych');
});
