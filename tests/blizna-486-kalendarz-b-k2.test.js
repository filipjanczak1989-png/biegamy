/* BLIZNA 486 (Filip 2.12 22:35): Kalendarz B, paczka K2 — tydzień zawodnika jak lista Dziś. U góry ten sam pasek tygodnia co w Dziś (km z planem,
   7 słupków), pod nim 7 dni jak lista Dziś (ilustracja rodzaju, rodzaj, „plan · zrobione”, km dużą liczbą). WSPÓLNE FUNKCJE, NIE KOPIA: kalendarz
   wczytuje js/dzis-nowy.mjs z tą samą wersją co zawodnik.html i woła window.BM_DZIS (policzTydzien, tydzienKmHtml, tydzienLinia, slupkiPaska,
   ilustracjaRodzaju, wariantyWpisow, km, czas). CSS paska i wierszy przepisany z modułu (ten test pilnuje równości reguł).
   Bez nowego skoku: szkielet przed danymi to JEDNA funkcja (window._kalBSzkielet) — pierwsza klatka i renderMobile; taśma klatek z layout-shift
   przed/po: Downloads\biegamy-podglady\kalendarz\k2\. Trener i brak modułu: wiersze jak w K1. Linia trasy przy treningu z zegarka — osobna paczka. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const KAL = czytaj('kalendarz.html');
const ZAW = czytaj('zawodnik.html');
const MODUL = czytaj('js/dzis-nowy.mjs');
const G = require('../js/generator-planu.js');

function fn(nazwa) {
  let a = KAL.indexOf('\nfunction ' + nazwa + '(') + 1; if (a <= 0) a = KAL.indexOf('\nasync function ' + nazwa + '(') + 1; assert.ok(a > 0, 'funkcja ' + nazwa);
  const l1 = KAL.slice(a, KAL.indexOf('\n', a));
  if (/\}\s*$/.test(l1) && (l1.match(/\{/g) || []).length === (l1.match(/\}/g) || []).length) return l1;
  return KAL.slice(a, KAL.indexOf('\n}', a) + 2);
}
const linia = (poczatek) => { const a = KAL.indexOf(poczatek); assert.ok(a >= 0, poczatek); return KAL.slice(a, KAL.indexOf('\n', a)); };
function zegar(iso) { const T = new Date(iso + 'T12:00:00').getTime(); return class extends Date { constructor(...a) { if (a.length) super(...a); else super(T); } static now() { return T; } }; }
const BIEGI = new Set(['spokojny', 'bieg spokojny', 'tempo', 'interwały', 'wybieganie', 'regeneracja', 'bieg', 'start']);
const SZK = KAL.slice(KAL.indexOf('<div id="mobile-days-container"></div>')).match(/<script>([\s\S]*?)<\/script>/)[1];

/* moduł Dziś w VM: tylko to, czego używa kalendarz (bieg, doba warszawska ≈ data z wpisu, czas) */
function modul(dzis) {
  const w = { isRunType: (t) => BIEGI.has(String(t || '').toLowerCase().trim()), _dzienWaw: (iso) => String(iso).slice(0, 10),
    _parseTimeToSecs: (t) => { const p = String(t).split(':').map(Number); return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1]; } };
  vm.runInNewContext(MODUL, { window: w, document: { getElementById: () => null, documentElement: { classList: { contains: () => false } } }, Date: zegar(dzis), console });
  return w.BM_DZIS;
}
/* tydzień kalendarza: prawdziwe renderMobile i pomocnicze, szkielet ze skryptu pod kontenerem, stały zegar */
function tydzien({ dzis, trainings = {}, logi = {}, gotowe = true, klasy = ['kal-b'], zModulem = true }) {
  const el = {}; const getEl = (id) => (el[id] = el[id] || { id, innerHTML: '', textContent: '', style: {} });
  const okno = { _calLogs: logi, _calDaneGotowe: gotowe, _raceDays: [], _calWeatherMap: null, _calOffline: null };
  if (zModulem) okno.BM_DZIS = modul(dzis);
  const doc = { getElementById: getEl, documentElement: { classList: { contains: (c) => klasy.includes(c) }, getAttribute: () => 'tiles' } };
  const ctx = { window: okno, document: doc, Date: zegar(dzis), location: { search: '' }, URLSearchParams, Math, JSON, Map, Set, parseFloat, isNaN, Number, String,
    escapeHtml: (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), trainings, _initialDate: null, _tileMonth: null };
  vm.runInNewContext(SZK, ctx);   // definiuje window._kalBSzkielet (pierwsza klatka: tu widok „tiles”, więc kontenera nie rusza)
  const kod = ['getWeekStart', 'dateStr', 'addDays', '_miesiacTygodnia', '_matchDayLogs', '_calDzienNieznany', '_mIsKey', '_mDayState', '_mRing', '_mSpine', '_mCheckDisc',
    '_mPace', '_mVol', '_mRowParts', '_durMin', '_mFmtH', '_mPodsumowanie', '_kalB', '_kalBZrodlo', '_kalBPasek', '_kalBWiersz', '_kalBLogWiersza', '_kalBTrasyIdTygodnia', '_kalBTrasyPobierz',
    '_kalBTrasyDociagnij', '_kalBTresc', 'renderMobile'].map(fn).join('\n')   // od blizna-488 _kalBTresc woła też funkcje linii trasy (tu bez klienta bazy: zostają ilustracje)
    + '\n' + linia('const _matchNorm = ') + '\n' + linia('var _M_KEY = ') + '\n' + linia('const _CAL_OFFLINE_TXT = ') + '\n' + linia('const _KAL_DNI = ') + '\n' + linia('var _calTrasyBlad = ');
  vm.runInNewContext(kod + '\nvar currentWeekStart = getWeekStart(new Date());\nrenderMobile();', ctx);
  const html = el['mobile-days-container'].innerHTML.split('<div class="mweek-sum">')[0];
  return { el, html, okno, dni: (html.match(/<li class="dn-wiersz[\s\S]*?<\/li>/g) || []) };
}
function pierwszaKlatka(dzis, attr = 'mobile', klasy = ['kal-b'], search = '') {
  const c = { innerHTML: '' }, okno = {};
  vm.runInNewContext(SZK, { window: okno, Date: zegar(dzis), location: { search }, URLSearchParams, document: { documentElement: { getAttribute: () => attr, classList: { contains: (x) => klasy.includes(x) } }, getElementById: () => c } });
  return c.innerHTML;
}
const tekst = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const log = (id, typ, km, dzien, pace = '5:30', duration = '40:00') => ({ id, training_type: typ, distance_km: km, pace, duration, logged_at: dzien + 'T07:00:00Z' });

test('(1) wspólne funkcje, nie kopia: kalendarz wczytuje moduł Dziś w tej samej wersji co zawodnik.html; moduł przy wczytaniu tylko definiuje BM_DZIS', () => {
  const V = crypto.createHash('sha256').update(fs.readFileSync(path.join(KORZEN, 'js/dzis-nowy.mjs'))).digest('hex').slice(0, 10);
  assert.ok(KAL.includes('<script src="js/dzis-nowy.mjs"></script>'), 'w repo bez ?v= (blizna-47/353): wersję dokłada artefakt');
  assert.equal((KAL.match(/<script src="js\/dzis-nowy\.mjs/g) || []).length, 1, 'jeden znacznik skryptu');
  const { odwolania } = require('../tools/wersjonuj-zasoby.js');
  assert.ok(odwolania(KAL).some((o) => o.sciezka === 'js/dzis-nowy.mjs'), 'narzędzie wersjonujące widzi znacznik');
  assert.ok(ZAW.includes("MODUL_V = '" + V + "'"), 'zawodnik.html ładuje ten sam skrót treści, który artefakt dopisze w kalendarzu — jeden plik w pamięci');
  assert.ok(KAL.indexOf('js/dzis-nowy.mjs') < KAL.indexOf('function renderMobile()') && KAL.indexOf('<script src="js/dzis-nowy.mjs') < KAL.indexOf('<script>\n', KAL.indexOf('<script src="js/plan-zmiany.mjs"')), 'przed kodem, który rysuje tydzień');
  const gora = MODUL.split('\n').filter((l) => /^  [^ /*}]/.test(l) && !/^  (var|function|const|let) /.test(l) && l !== '  "use strict";');
  assert.deepEqual(gora.map((l) => l.slice(0, 16)), ['  w.BM_DZIS = { '], 'moduł na najwyższym poziomie tylko przypisuje BM_DZIS (żadnych nasłuchów ani startu)');
  for (const f of ['policzTydzien', 'tydzienKmHtml', 'tydzienLinia', 'slupkiPaska', 'ilustracjaRodzaju', 'wariantyWpisow', 'km', 'czas'])
    assert.equal(typeof modul('2026-12-02')[f], 'function', 'BM_DZIS.' + f);
  for (const f of ['policzTydzien', 'tydzienKmHtml', 'tydzienLinia', 'slupkiPaska', 'ilustracjaRodzaju', 'wariantyWpisow'])
    assert.doesNotMatch(KAL, new RegExp('function ' + f + '\\('), 'bez kopii funkcji ' + f + ' w kalendarzu');
});

test('(2) CSS paska i wierszy = reguły modułu (#dzis-nowy → html.kal-b #mobile-view); karta listy na tokenach kafla Dziś', () => {
  const css = eval(MODUL.slice(MODUL.indexOf('var CSS = ') + 10, MODUL.lastIndexOf(';', MODUL.indexOf('function wstawCss'))));
  const suf = ['.dn-tp', '.dn-tp-l', '.dn-tp-e', '.dn-tp-km', '.dn-tp-km b', '.dn-tp-sl', '.dn-tp-d', '.dn-tp-p', '.dn-tp-p i', '.dn-tp-p i.plan', '.dn-tp-p i.zrob', '.dn-tp-dz',
    '.dn-tp-d.dzis .dn-tp-dz', 'img.dn-ilu', '.dn-wiersze', '.dn-wiersz', '.dn-wiersz:first-child', '.dn-wiersz:last-child', '.dn-w-co', '.dn-w-co small', '.dn-w-ile', '.dn-w-ile b', '.dn-w-jedn', '.dn-ukryte'];
  const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const x of suf) {
    const m = css.match(new RegExp('#dzis-nowy ' + esc(x) + '\\{([^}]*)\\}')), k = KAL.match(new RegExp('html\\.kal-b #mobile-view ' + esc(x) + '\\{([^}]*)\\}'));
    assert.ok(m && k, x); assert.equal(k[1], m[1], 'reguła jak w Dziś: ' + x);
  }
  const kafel = css.match(/#dzis-nowy \.dn-kafel\{([^}]*)\}/)[1];
  for (const t of ['background:var\(--st-karta\)', 'border:1px solid var\(--st-karta2\)', 'border-radius:18px', 'padding:12px']) { assert.ok(kafel.includes(t), 'kafel Dziś: ' + t); assert.match(KAL, new RegExp('html\\.kal-b #mobile-view \\.kal-lista\\{[^}]*' + esc(t))); }
});

test('(3) bez nowego skoku: pierwsza klatka = szkielet renderMobile przed danymi (jedna funkcja); pasek szkieletu = slupkiPaska modułu dla pustego tygodnia', () => {
  for (const d of ['2026-12-02', '2026-12-31', '2027-01-03', '2026-11-30']) {
    const s = pierwszaKlatka(d), r = tydzien({ dzis: d, gotowe: false }).html;
    assert.equal(s, r, 'pierwsza klatka = szkielet z kodu: ' + d);
    assert.equal((s.match(/class="dn-wiersz kal-w kal-w--szkielet/g) || []).length, 7); assert.equal((s.match(/kal-w--dzis/g) || []).length, 1);
    assert.doesNotMatch(s, /Zaloguj|onclick|Bez planu/, 'szkielet bez stanu dnia i bez kliknięć');
    assert.equal((s.match(/<span class="kal-ilu"><\/span><span class="dn-w-co"><span class="kal-szk"><\/span><span class="kal-szk k"><\/span><\/span><\/li>/g) || []).length, 7, 'miejsce na ilustrację 44 px i dwa paski: wysokość jak wiersz z danymi');
    const B = modul(d), dni = [0, 1, 2, 3, 4, 5, 6].map((i) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + (x.getDay() === 0 ? -6 : 1 - x.getDay()) + i); return x.toISOString().slice(0, 10); });
    const z = { od: dni[0], do: dni[6], poprzOd: '', dzis: d, dni };
    assert.ok(s.includes('<span class="dn-tp-sl" aria-hidden="true">' + B.slupkiPaska(B.policzTydzien([], [], z), z) + '</span>'), 'słupki szkieletu = moduł dla pustego tygodnia: ' + d);
  }
  assert.match(tekst(pierwszaKlatka('2026-12-31')), /^Ten tydzień pn wt śr cz pt sb nd dystans czas treningi obciążenie PN 28 WT 29 ŚR 30 CZ 31 PT 1 SB 2 ND 3$/, 'zmiana roku, prawdziwe daty (od blizna-489 z miejscami podsumowania)');
  assert.match(tekst(pierwszaKlatka('2026-12-02', 'mobile', ['kal-b'], '?date=2026-03-05')), /^Tydzień pn wt śr cz pt sb nd dystans czas treningi obciążenie PN 2 WT 3 ŚR 4 CZ 5 PT 6 SB 7 ND 8$/, '?date=: inny tydzień bez „Ten”');
  assert.equal(pierwszaKlatka('2026-12-02', 'tiles'), ''); assert.equal(pierwszaKlatka('2026-12-02', 'mobile', []), '', 'trener: bez zmian');
  assert.match(KAL, /container\.innerHTML = _kalB\(\) \? _kalBTresc\(days, today\) : days\.map\(function\(ds\) \{/);
  assert.match(fn('_kalBTresc'), /if \(!window\._calDaneGotowe\) return window\._kalBSzkielet\(new Date\(days\[0\] \+ 'T12:00:00'\), today\);/);
});

test('(4) dane: pasek z liczb modułu, wiersze jak lista Dziś — zrobione, plan dziś, z zegarka bez planu, odpoczynek, pusty dzień, bez planu', () => {
  const tr = {
    '2026-11-30': [{ _id: 'p1', type: 'Tempo', dist: 9, pace: '4:50', status: 'done', _coachId: 'tr' }],
    '2026-12-02': [{ _id: 'p2', type: 'Interwały', dist: 8, pace: '4:30', status: 'planned', _coachId: 'tr' }],
    '2026-12-03': [{ _id: 'p3', type: 'Odpoczynek', dist: 0, pace: '', status: 'planned', plan_source: 'generator' }],
    '2026-12-04': [{ _id: 'p4', type: 'Bieg spokojny', dist: 6, pace: '5:40/km', status: 'planned', plan_source: 'generator' }] };
  const lg = { '2026-11-30': [log('l1', 'Tempo', 6.4, '2026-11-30', '5:28', '35:02')], '2026-12-01': [log('l2', 'Spokojny', 8.2, '2026-12-01', '5:26', '44:36')] };
  const w = tydzien({ dzis: '2026-12-02', trainings: tr, logi: lg });
  assert.equal(w.dni.length, 7);
  assert.match(w.html, /^<div class="dn-tp kal-tp"><span class="dn-ukryte">Ten tydzień: <b>15<\/b> z 23 km/, 'zdanie dla czytnika z modułu');
  assert.match(w.html, /<span class="dn-tp-km"><b>15<\/b>z 23 km<\/span>/, 'km z planem jak w Dziś (14,6 zrobione z 23 planu; odpoczynek się nie liczy)');
  assert.match(w.html, /<span class="dn-tp-d dzis"><span class="dn-tp-p"><i class="plan"/, 'dziś wyróżnione, plan kreską');
  const t = w.dni.map(tekst);
  assert.deepEqual(t, ['PN 30 Tempo ✓ zrobione · plan 9,0 km 6,4 km', 'WT 1 Spokojny bez planu · 44:36 · 5:26 /km 8,2 km', 'ŚR 2 Interwały dziś · od trenera · 4:30 /km 8,0 km',
    'CZ 3 Odpoczynek z generatora', 'PT 4 Bieg spokojny z generatora · 5:40 /km 6,0 km', 'SB 5 Bez planu', 'ND 6 Bez planu']);
  assert.match(w.dni[0], /class="dn-wiersz kal-w kal-w--done"/); assert.match(w.dni[2], /kal-w--ghost kal-w--dzis/);
  assert.match(w.dni[0], /onclick="_tileClick\('2026-11-30'\)"/, 'dotknięcie = ekran dnia jak dotąd');
  assert.match(w.dni[0], /<img class="dn-ilu" src="assets\/ui\/rodzaje\/tempo-\d-96\.webp"/); assert.match(w.dni[2], /rodzaje\/interwaly-\d-96/); assert.match(w.dni[1], /rodzaje\/bieg-\d-96/);
  assert.match(w.dni[5], /<span class="kal-ilu"><\/span>/, 'dzień bez niczego: puste miejsce na ilustrację (ta sama wysokość)');
  const B = modul('2026-12-02'), wpisy = [{ id: 'p1', training_type: 'Tempo' }, { id: 'l2', training_type: 'Spokojny' }, { id: 'p2', training_type: 'Interwały' }, { id: 'p3', training_type: 'Odpoczynek' }, { id: 'p4', training_type: 'Bieg spokojny' }];
  const war = B.wariantyWpisow(wpisy);
  wpisy.forEach((x, n) => assert.ok(w.dni[n].includes(B.ilustracjaRodzaju(x.training_type, war[n], 44)), 'ilustracja i wariant jak w Dziś: ' + x.training_type));
  assert.doesNotMatch(w.dni[5], /onclick="openLogModal/, 'przyszły pusty dzień: ekran dnia, nie zapis');
  const przed = tydzien({ dzis: '2026-12-02', logi: {} }).dni.map(tekst);
  assert.equal(przed[0], 'PN 30 + Zaloguj bieg bez planu', 'miniony pusty dzień: zapis biegu');
  assert.match(tydzien({ dzis: '2026-12-02', logi: {} }).dni[0], /onclick="openLogModal\(event,'2026-11-30',0\)"/);
  assert.match(w.dni[0], /aria-label="PN 30: Tempo, zrobione · plan 9,0 km, 6,4 km"/, 'opis wiersza dla czytnika');
});

const doKalendarza = (() => { const a = ZAW.indexOf('const doKalendarza = wszystkie.map('); const b = ZAW.indexOf('}));', a) + 3; return new Function('wszystkie', '_athleteId', 'return ' + ZAW.slice(a + 'const doKalendarza = '.length, b) + ';'); })();
const loader = (() => { const a = KAL.indexOf('  trainings = {};\n  data.forEach(t => {'); const b = KAL.indexOf('\n  });\n', a) + 6; return new Function('data', 'let trainings;\n' + KAL.slice(a, b) + '\nreturn trainings;'); })();
function tydzien1(od) {
  return [0, 1, 2, 3, 4, 5, 6].map((i) => { const d = new Date(od + 'T12:00:00'); d.setDate(d.getDate() + i); const iso = d.toISOString().slice(0, 10), dow = d.getDay(), bieg = [2, 4, 6, 0].includes(dow);
    return { date: iso, day_of_week: dow, week_number: 1, workout_type: bieg ? (dow === 4 ? 'Tempo' : 'Bieg spokojny') : 'Odpoczynek', title: null, description: bieg ? 'Spokojnie.' : 'Wolne.', target_distance_km: bieg ? (dow === 0 ? 10 : 6) : null, target_pace: bieg ? '5:40/km' : null }; });
}

test('(5) tydzień 0 z generatora w K2: od dziś do niedzieli „z generatora”, spokojne biegi 6 km, wcześniej w tygodniu wpisy; pasek liczy plan tygodnia 0', () => {
  const t1 = tydzien1('2026-12-07'), zero = G.tydzienZero({ today: '2026-12-02', treningi: t1, tempoE: '5:40' }).treningi;
  const t = loader(doKalendarza(zero.concat(t1), 'zaw-1').map((x, i) => Object.assign({ id: 'g' + i }, x)));
  assert.equal(t['2026-12-03'][0].plan_source, 'generator', 'loader niesie plan_source');
  const w = tydzien({ dzis: '2026-12-02', trainings: t, logi: { '2026-11-30': [log('l1', 'Spokojny', 6.4, '2026-11-30')] } });
  assert.deepEqual(w.dni.map(tekst), ['PN 30 Spokojny bez planu · 40:00 · 5:30 /km 6,4 km', 'WT 1 + Zaloguj bieg bez planu', 'ŚR 2 Odpoczynek z generatora',
    'CZ 3 Bieg spokojny z generatora · 5:40 /km 6,0 km', 'PT 4 Odpoczynek z generatora', 'SB 5 Bieg spokojny z generatora · 5:40 /km 6,0 km', 'ND 6 Bieg spokojny z generatora · 5:40 /km 6,0 km']);
  assert.match(w.html, /<span class="dn-tp-km"><b>6<\/b>z 18 km<\/span>/, 'tydzień 0 w pasku: 6 z 18 km (3 × 6 km planu)');
});

test('(6) trener i brak modułu: wiersze jak w K1; plan_source w obu mapowaniach planów (sieć i migawka offline)', () => {
  const tr = { '2026-12-02': [{ _id: 'p2', type: 'Interwały', dist: 8, pace: '4:30', status: 'planned', _coachId: 'tr' }] };
  const trener = tydzien({ dzis: '2026-12-02', trainings: tr, klasy: [] });
  assert.equal(trener.dni.length, 0); assert.match(trener.html, /class="mday /, 'trener: dawne wiersze');
  const bez = tydzien({ dzis: '2026-12-02', trainings: tr, zModulem: false });
  assert.equal(bez.dni.length, 0); assert.match(bez.html, /class="mday /, 'brak modułu: wiersze K1, nigdy pusto');
  assert.match(KAL, /_id: t\.id, _coachId: t\.coach_id \|\| null, plan_source: t\.plan_source \|\| null, type: t\.type \|\| 'Spokojny'/, 'migawka offline');
  assert.match(KAL, /        _coachId: t\.coach_id \|\| null,\n        plan_source: t\.plan_source \|\| null,/, 'wczytanie z sieci');
});
