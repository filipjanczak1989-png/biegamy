/* BLIZNA 485 (Filip 2.12 21:25): Kalendarz B, paczka K1 — szkielet zawodnika w stylu Dziś, zakładki „Tydzień | Miesiąc” 44 px, tokeny z 474,
   wybór zakładki pamiętany. Warunek Filipa: szkielet K1 zgadza się z pierwszą klatką z blizna-483 (etykieta, widok, zakładka) — bez nowego skoku.
   Taśma klatek z przesunięciami układu (layout-shift) przed/po: Downloads\biegamy-podglady\kalendarz\k1\tasma\ (CLS 483: 0,013–0,048, K1: ≤ 0,004).
   Co pilnuje:
   1) klasa kal-b w TYM SAMYM skrypcie nagłówka co data-kal-rola/data-kal-widok (483); trener bez zmian (role=coach);
   2) jedna para zakładek, zaznaczenie z atrybutu widoku (od pierwszej klatki), aria-selected od razu i w setView, wybór w localStorage (calendarView_athlete);
   3) przed danymi tydzień to neutralny szkielet z prawdziwymi datami (statyczny od pierwszej klatki i ten sam w renderMobile), wiersze jednej wysokości,
      pasek tygodnia o stałym układzie — dane i font nie przesuwają niczego;
   4) „tydzień 0” z generatora (blizna-478) od początku do końca: tydzienZero → wiersze jak w zawodnik.html → loader kalendarza → renderMobile. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const KAL = czytaj('kalendarz.html');
const ZAW = czytaj('zawodnik.html');
const G = require('../js/generator-planu.js');

/* funkcja najwyższego poziomu z kalendarza: od „function nazwa(” do „}” w kolumnie 0 (albo jednolinijkowa) */
function fn(nazwa) {
  const a = KAL.indexOf('\nfunction ' + nazwa + '(') + 1; assert.ok(a > 0, 'funkcja ' + nazwa);
  const l1 = KAL.slice(a, KAL.indexOf('\n', a));
  if (/\}\s*$/.test(l1) && (l1.match(/\{/g) || []).length === (l1.match(/\}/g) || []).length) return l1;
  return KAL.slice(a, KAL.indexOf('\n}', a) + 2);
}
const linia = (poczatek) => { const a = KAL.indexOf(poczatek); assert.ok(a >= 0, poczatek); return KAL.slice(a, KAL.indexOf('\n', a)); };
function zegar(iso) { const T = new Date(iso + 'T12:00:00').getTime(); return class extends Date { constructor(...a) { if (a.length) super(...a); else super(T); } static now() { return T; } }; }
const NAGL = KAL.match(/<script>(\(function \(\) \{ try \{ var h = document\.documentElement, r = [\s\S]*?)<\/script>/)[1];
function naglowek({ search = '', zapisany = null } = {}) {
  const atr = new Map(), klasy = new Set();
  vm.runInNewContext(NAGL, { document: { documentElement: { setAttribute: (k, v) => atr.set(k, v), classList: { add: (c) => klasy.add(c) } } }, location: { search }, URLSearchParams,
    localStorage: { getItem: (k) => (zapisany && zapisany[k] !== undefined ? zapisany[k] : null) } });
  return { atr, klasy };
}

/* atrapa widoku tygodnia: prawdziwe renderMobile i pomocnicze z kalendarza, stały zegar */
function tydzien({ dzis, trainings = {}, logi = {}, gotowe = true, klasy = ['kal-b'] }) {
  const el = {};
  const getEl = (id) => (el[id] = el[id] || { id, innerHTML: '', textContent: '', style: {} });
  const kod = ['getWeekStart', 'dateStr', 'addDays', '_miesiacTygodnia', '_matchDayLogs', '_calDzienNieznany', '_mIsKey', '_mDayState', '_mRing', '_mSpine', '_mCheckDisc',
    '_mPace', '_mVol', '_mRowParts', '_durMin', '_mFmtH', 'renderMobile'].map(fn).join('\n') + '\n' + linia('const _matchNorm = ') + '\n' + linia('var _M_KEY = ') + '\n' + linia('const _CAL_OFFLINE_TXT = ');
  const okno = { _calLogs: logi, _calDaneGotowe: gotowe, _raceDays: [], _calWeatherMap: null, _calOffline: null };
  const ctx = { window: okno, document: { getElementById: getEl, documentElement: { classList: { contains: (c) => klasy.includes(c) } } }, Date: zegar(dzis), Math, JSON, Map, Set, parseFloat, isNaN, Number, String,
    escapeHtml: (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), trainings, _initialDate: null, _tileMonth: null };
  vm.runInNewContext(kod + '\nvar currentWeekStart = getWeekStart(new Date());\nrenderMobile();', ctx);
  const wiersze = el['mobile-days-container'].innerHTML.split('<div class="mweek-sum">')[0];
  return { el, wiersze, dni: wiersze.split(/(?=<div class="mday )/).filter(Boolean) };
}
const tekst = (h) => h.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

test('(1) kal-b w tym samym skrypcie nagłówka co widok i rola z 483; trener bez kal-b; cały wygląd K1 tylko pod html.kal-b', () => {
  assert.deepEqual([...naglowek().klasy], ['kal-b']); assert.equal(naglowek().atr.get('data-kal-widok'), 'mobile');
  assert.deepEqual([...naglowek({ search: '?role=athlete' }).klasy], ['kal-b']);
  assert.equal(naglowek({ search: '?role=coach' }).klasy.size, 0, 'trener: dawny widok');
  assert.equal((KAL.match(/classList\.add\('kal-b'\)/g) || []).length, 1, 'jedno miejsce, bez drugiego skryptu w nagłówku');
  assert.ok(KAL.indexOf("h.classList.add('kal-b')") < KAL.indexOf('<body'), 'przed pierwszym malowaniem');
  const css = KAL.slice(KAL.indexOf('/* ── KALENDARZ B · K1'), KAL.indexOf('/* ── BACKGROUND PHOTO ')).replace(/\/\*[\s\S]*?\*\//g, '');
  const sel = css.replace(/\{[^}]*\}/g, ',').split(',').map((s) => s.trim()).filter(Boolean);
  assert.ok(sel.length >= 30);
  for (const s of sel) assert.ok(s.startsWith('html.kal-b') || s === '.kal-tytul' || s === '.kal-zakladki', 'reguła poza kal-b (rusza trenera): ' + s);
  for (const r of ['html.kal-b .nav-logo,html.kal-b #back-link,html.kal-b #role-label,html.kal-b #btn-new-training{display:none!important}', 'html.kal-b body::before{display:none}', 'html.kal-b .bm-hero{display:none}', 'html.kal-b .view-tabs{display:none!important}'])
    assert.ok(css.includes(r), r);
  assert.match(KAL, /<nav>\n  <h1 class="kal-tytul">Plan<\/h1>/);
});

test('(2) zakładki „Tydzień | Miesiąc”: jedna para, 44 px, zaznaczenie z atrybutu widoku od pierwszej klatki, aria-selected od razu i w setView, wybór zapamiętany', () => {
  assert.equal((KAL.match(/class="kal-zakladki"/g) || []).length, 1);
  assert.match(KAL, /<div class="kal-zakladki" role="tablist" aria-label="Widok planu"><button type="button" role="tab" class="kal-zakladka" data-widok="mobile" aria-selected="false" onclick="setView\('mobile'\)">Tydzień<\/button><button type="button" role="tab" class="kal-zakladka" data-widok="tiles" aria-selected="false" onclick="setView\('tiles'\)">Miesiąc<\/button><\/div>/);
  assert.match(KAL, /html\.kal-b \.kal-zakladka\{min-height:44px;/);
  assert.ok(KAL.includes('html.kal-b[data-kal-widok="mobile"] .kal-zakladka[data-widok="mobile"],html.kal-b[data-kal-widok="tiles"] .kal-zakladka[data-widok="tiles"]{background:rgba(255,122,69,.14);color:#ff7a45}'), 'zaznaczenie z atrybutu ustawionego w nagłówku');
  assert.doesNotMatch(KAL, /\.kal-zakladka\[aria-selected="true"\]\{/, 'wygląd zaznaczenia nie czeka na skrypt');
  const sk = KAL.slice(KAL.indexOf('<div class="kal-zakladki"')).match(/<script>([\s\S]*?)<\/script>/)[1];
  for (const v of ['mobile', 'tiles']) {
    const b = ['mobile', 'tiles'].map((w) => ({ w, a: { 'data-widok': w }, getAttribute(k) { return this.a[k]; }, setAttribute(k, x) { this.a[k] = x; } }));
    vm.runInNewContext(sk, { document: { documentElement: { getAttribute: () => v }, querySelectorAll: () => b } });
    assert.deepEqual(b.map((x) => x.a['aria-selected']), ['mobile', 'tiles'].map((w) => String(w === v)), 'aria-selected od razu: ' + v);
  }
  const sv = fn('setView');
  assert.ok(sv.indexOf("localStorage.setItem(_calViewKey, v);") < sv.indexOf("document.querySelectorAll('.kal-zakladka').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-widok') === v ? 'true' : 'false'); });"), 'setView: zapis wyboru, potem aria-selected');
  assert.match(sv, /document\.documentElement\.setAttribute\('data-kal-widok', v\);/, 'setView przestawia atrybut (483) — zaznaczenie idzie za wyborem');
  assert.equal(naglowek({ zapisany: { calendarView_athlete: 'tiles' } }).atr.get('data-kal-widok'), 'tiles', 'zapamiętany miesiąc wraca od pierwszej klatki');
  assert.match(sv, /if\(mBtn && document\.documentElement\.classList\.contains\('kal-b'\)\) mBtn\.style\.display = 'flex';/, '„+” także w miesiącu');
  const mv = KAL.indexOf('<div id="mobile-view"'), plus = KAL.indexOf('<button id="mobile-new-btn"'); let g = 0;
  for (const m of KAL.slice(mv, plus).matchAll(/<div\b|<\/div>/g)) g += m[0] === '</div>' ? -1 : 1;
  assert.ok(mv > 0 && plus > mv && g === 0, '„+” poza #mobile-view — w miesiącu rodzic ma display:none i chowałby przycisk');
});

test('(3) tokeny 474 i cele dotyku: karty #0f0f13, obwódki #2a2a30, przyciski i zakładki ≥ 44 px, napisy ≥ 12 px', () => {
  const css = KAL.slice(KAL.indexOf('/* ── KALENDARZ B · K1'), KAL.indexOf('/* ── BACKGROUND PHOTO '));
  assert.match(css, /html\.kal-b \.week-nav-btn\{width:44px;height:44px;border-radius:12px;border:1px solid #2a2a30;background:#0f0f13/);
  assert.match(css, /html\.kal-b \.today-btn\{display:inline-flex;[^}]*min-height:44px;[^}]*border:1px solid #2a2a30;[^}]*background:#0f0f13/);
  assert.match(css, /html\.kal-b #nav-goals-wrap>button\{[^}]*min-height:44px;/); assert.match(css, /html\.kal-b #nav-goals-list>div\{min-height:44px;/);
  assert.match(css, /html\.kal-b \.kal-zakladki\{[^}]*border:1px solid #2a2a30;[^}]*background:#0f0f13\}/);
  const px = [...css.matchAll(/font(?:-size)?:[^;}]*?(\d+)px/g)].map((m) => Number(m[1]));
  assert.ok(px.length >= 6 && px.every((x) => x >= 12), 'napisy ≥ 12 px: ' + px.join(','));
});

test('(4) bez nowego skoku: szkielet tygodnia od pierwszej klatki = szkielet z renderMobile; wiersze jednej wysokości; pasek o stałym układzie; „Brak celów” w rozmiarze K1', () => {
  const sk = KAL.slice(KAL.indexOf('<div id="mobile-days-container"></div>')).match(/<script>([\s\S]*?)<\/script>/)[1];
  const statyczny = (dzis, attr, klasy = ['kal-b'], search = '') => { const c = { innerHTML: '' };
    vm.runInNewContext(sk, { Date: zegar(dzis), location: { search }, URLSearchParams, document: { documentElement: { getAttribute: () => attr, classList: { contains: (x) => klasy.includes(x) } }, getElementById: () => c } }); return c.innerHTML; };
  for (const d of ['2026-12-02', '2026-12-31', '2027-01-03', '2026-11-30']) {
    const s = statyczny(d, 'mobile'), r = tydzien({ dzis: d, gotowe: false }).wiersze;
    assert.equal(s, r, 'pierwsza klatka = szkielet renderMobile przed danymi: ' + d);
    assert.equal((s.match(/class="mday mday--szkielet/g) || []).length, 7); assert.equal((s.match(/mday--today/g) || []).length, 1, 'dziś zaznaczone');
    assert.doesNotMatch(s, /Zaloguj|onclick/, 'szkielet bez stanu dnia i bez kliknięć');
  }
  assert.match(tekst(statyczny('2026-12-31', 'mobile')), /^PN 28 WT 29 ŚR 30 CZ 31 PT 1 SB 2 ND 3$/, 'zmiana roku, prawdziwe daty');
  assert.match(tekst(statyczny('2026-12-02', 'mobile', ['kal-b'], '?date=2026-03-05')), /^PN 2 WT 3 ŚR 4 CZ 5 PT 6 SB 7 ND 8$/, '?date= jak _initialDate');
  assert.equal(statyczny('2026-12-02', 'tiles'), '', 'miesiąc: bez szkieletu tygodnia');
  assert.equal(statyczny('2026-12-02', 'mobile', []), '', 'trener: bez zmian');
  assert.doesNotMatch(tydzien({ dzis: '2026-12-02', gotowe: false, klasy: [] }).wiersze, /mday--szkielet/, 'trener przed danymi bez szkieletu (jak dotąd)');
  const css = KAL.slice(KAL.indexOf('/* ── KALENDARZ B · K1'), KAL.indexOf('/* ── BACKGROUND PHOTO '));
  for (const r of ['html.kal-b .mday{min-height:80px}', 'html.kal-b .week-nav{flex:1 1 auto;min-width:0}', 'html.kal-b .week-label{flex:1 1 auto;min-width:0;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    'html.kal-b .toolbar-spacer{display:none}', 'html.kal-b .today-btn{flex:0 0 60px;justify-content:center;padding:0}', 'html.kal-b .kal-tytul{flex:0 0 88px}', 'html.kal-b #nav-goals-list:empty::before{font-size:12px;letter-spacing:0}'])
    assert.ok(css.includes(r), r);
  assert.match(css, /html\.kal-b #nav-goals-list span\{font-size:12px!important;letter-spacing:0!important\}/, 'napis „Brak celów” ma te 12 px co miejsce na niego');
  assert.ok(KAL.includes('<link rel="preload" href="https://filipjanczak1989-png.github.io/biegamy-assets/fonts/bebas-neue-400.woff2" as="font" type="font/woff2" crossorigin>'));
  /* koniec szkieletu: sieć, migawka offline, start strony także po błędzie */
  assert.equal((KAL.match(/window\._calDaneGotowe = true;/g) || []).length, 3);
  assert.match(KAL, /window\._calZaladowano = \{ ts: Date\.now\(\), dzien: dateStr\(new Date\(\)\) \};[^\n]*\n  window\._calDaneGotowe = true;/);
  assert.match(KAL, /if \(zakresy\.length\) DzisOffline\.pokazPasek\(m\.ts\);\n  window\._calDaneGotowe = true;/);
  assert.match(KAL, /loadTrainingsFromDB\(\)\.catch\(\(e\) => \{ console\.error\('\[plan\] wczytanie:', e\); \}\)\.then\(\(\) => \{ window\._calDaneGotowe = true; setView\(_calView\); \}\);/);
});

/* tydzień 0: prawdziwy generator → wiersze jak w zawodnik.html → loader kalendarza → renderMobile */
const doKalendarza = (() => { const a = ZAW.indexOf('const doKalendarza = wszystkie.map('); assert.ok(a > 0); const b = ZAW.indexOf('}));', a) + 3;
  return new Function('wszystkie', '_athleteId', 'return ' + ZAW.slice(a + 'const doKalendarza = '.length, b) + ';'); })();
const loader = (() => { const a = KAL.indexOf('  trainings = {};\n  data.forEach(t => {'); assert.ok(a > 0); const b = KAL.indexOf('\n  });\n', a) + 6;
  return new Function('data', 'let trainings;\n' + KAL.slice(a, b) + '\nreturn trainings;'); })();
function tydzien1(od) {   // 1. tydzień planu od poniedziałku: biegi wt, cz (akcent), sb, nd; reszta wolne
  return [0, 1, 2, 3, 4, 5, 6].map((i) => { const d = new Date(od + 'T12:00:00'); d.setDate(d.getDate() + i); const iso = d.toISOString().slice(0, 10), dow = d.getDay(), bieg = [2, 4, 6, 0].includes(dow);
    return { date: iso, day_of_week: dow, week_number: 1, workout_type: bieg ? (dow === 4 ? 'Tempo' : 'Bieg spokojny') : 'Odpoczynek', title: null, description: bieg ? 'Spokojnie.' : 'Wolne.', target_distance_km: bieg ? (dow === 0 ? 10 : 6) : null, target_pace: bieg ? '5:40/km' : null }; });
}
const log = (id, typ, km) => ({ id, training_type: typ, distance_km: km, pace: '5:30', duration: '40:00' });

test('(5) „tydzień 0” z generatora: od dziś do niedzieli spokojne biegi i odpoczynki, wcześniej w tym tygodniu bez planu; tempo „5:40 /km” jak w reszcie', () => {
  const t1 = tydzien1('2026-12-07');
  const zero = G.tydzienZero({ today: '2026-12-02', treningi: t1, tempoE: '5:40' }).treningi;
  assert.deepEqual(zero.map((x) => x.date.slice(8) + x.workout_type[0]), ['02O', '03B', '04O', '05B', '06B'], 'generator: od środy, biegi w dni biegowe 1. tygodnia');
  const wiersze = doKalendarza(zero.concat(t1), 'zaw-1');
  assert.ok(wiersze.every((w) => w.plan_source === 'generator' && w.status === 'planned' && w.coach_id === null));
  const t = loader(wiersze.map((w, i) => Object.assign({ id: 'g' + i }, w)));
  const w = tydzien({ dzis: '2026-12-02', trainings: t, logi: { '2026-11-30': [log('l1', 'Spokojny', 6.4)] } });
  assert.equal(w.dni.length, 7);
  const stan = w.dni.map((d) => (d.match(/mday--(log|empty-cta|empty-future|rest|ghost|done)/) || [])[1]);
  assert.deepEqual(stan, ['log', 'empty-cta', 'rest', 'ghost', 'rest', 'ghost', 'ghost'], 'pn wpis z zegarka, wt pusty (przed planem), śr–nd tydzień 0');
  assert.match(w.dni[2], /mday--today/); assert.match(tekst(w.dni[2]), /^ŚR 2 Odpoczynek$/, 'dziś: odpoczynek z planu');
  assert.match(tekst(w.dni[3]), /^CZ 3 Bieg spokojny 6 km 5:40 \/km/, 'czwartek: spokojny bieg z tygodnia 0 (akcent z 1. tygodnia nie wchodzi)');
  assert.match(tekst(w.dni[5]), /^SB 5 Bieg spokojny 6 km 5:40 \/km/); assert.match(tekst(w.dni[6]), /^ND 6 Bieg spokojny 6 km 5:40 \/km/, 'długość = najkrótszy spokojny z 1. tygodnia');
  assert.match(tekst(w.dni[1]), /^WT 1 \+ Zaloguj bieg$/, 'dzień przed planem bez wpisu: jak dotąd');
  assert.doesNotMatch(w.wiersze, /5:40\/km/, 'zapis tempa jak w pozostałych wierszach');
  assert.match(w.el['week-label'].textContent, /^30 Lis — 6 Gru 2026$/);
  const n = tydzien({ dzis: '2026-12-07', trainings: t }).dni.map((d) => (d.match(/mday--(log|empty-cta|empty-future|rest|ghost|done)/) || [])[1]);
  assert.deepEqual(n, ['rest', 'ghost', 'rest', 'ghost', 'rest', 'ghost', 'ghost'], 'następny tydzień = 1. tydzień planu');
  /* dziś już był bieg: tydzień 0 od jutra, dziś wiersz z wpisem */
  const z2 = G.tydzienZero({ today: '2026-12-02', treningi: t1, tempoE: '5:40', dzisJestWpis: true }).treningi;
  const t2 = loader(doKalendarza(z2.concat(t1), 'zaw-1').map((x, i) => Object.assign({ id: 'h' + i }, x)));
  const w2 = tydzien({ dzis: '2026-12-02', trainings: t2, logi: { '2026-12-02': [log('l2', 'Spokojny', 5)] } });
  assert.match(w2.dni[2], /mday--log/); assert.match(tekst(w2.dni[2]), /^ŚR 2 Spokojny 5\.0 km/, 'dziś wpis, nie plan');
  assert.match(tekst(w2.dni[3]), /^CZ 3 Bieg spokojny 6 km/);
});

test('(6) tempo w wierszu: „5:40/km” z generatora i „5:40” od trenera dają ten sam zapis', () => {
  const p = new Function(fn('_mPace') + '\nreturn _mPace;')();
  assert.deepEqual(['5:40/km', '5:40 / km', '4:30', '5:28 /km', '', null].map(p), ['5:40 /km', '5:40 /km', '4:30 /km', '5:28 /km', '', '']);
});
