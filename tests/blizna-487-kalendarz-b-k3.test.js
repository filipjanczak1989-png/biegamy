/* BLIZNA 487 (Filip 2.12 23:58): Kalendarz B, paczka K3 — miesiąc zawodnika z kierunku A. Siatka pełnych komórek: numer dnia i kropka stanu
   (zrobione / plan trenera / z generatora / twój plan, ★ start), dziś w obwódce, dni sąsiednich miesięcy wyciszone, legenda; dotknięcie dnia = ekran
   dnia jak dotąd. Szkielet miesiąca od pierwszej klatki (prawdziwe daty bieżącego miesiąca, zasada 471, ?date=) to TA SAMA funkcja co renderTiles
   przed danymi; po danych te same komórki z kropką na stałym miejscu — bez skoku (taśma klatek z layout-shift: Downloads\biegamy-podglady\kalendarz\k3\).
   Komórka ≥ 44 px także przy 360. Trener: kafle jak dotąd. Nota „Offline — znane dni” jedna dla obu (_calNotaOffline). */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KAL = fs.readFileSync(path.join(__dirname, '..', 'kalendarz.html'), 'utf8').replace(/\r\n/g, '\n');
function fn(nazwa) {
  const a = KAL.indexOf('\nfunction ' + nazwa + '(') + 1; assert.ok(a > 0, 'funkcja ' + nazwa);
  const l1 = KAL.slice(a, KAL.indexOf('\n', a));
  if (/\}\s*$/.test(l1) && (l1.match(/\{/g) || []).length === (l1.match(/\}/g) || []).length) return l1;
  return KAL.slice(a, KAL.indexOf('\n}', a) + 2);
}
const linia = (p) => { const a = KAL.indexOf(p); assert.ok(a >= 0, p); return KAL.slice(a, KAL.indexOf('\n', a)); };
function zegar(iso) { const T = new Date(iso + 'T12:00:00').getTime(); return class extends Date { constructor(...a) { if (a.length) super(...a); else super(T); } static now() { return T; } }; }
const SZK = KAL.slice(KAL.indexOf('<div id="tiles-grid"')).match(/<script>([\s\S]*?)<\/script>/)[1];

function pierwszaKlatka(dzis, attr = 'tiles', klasy = ['kal-b'], search = '') {
  const c = { innerHTML: '' };
  vm.runInNewContext(SZK, { window: {}, Date: zegar(dzis), location: { search }, URLSearchParams, document: { documentElement: { getAttribute: () => attr, classList: { contains: (x) => klasy.includes(x) } }, getElementById: () => c } });
  return c.innerHTML;
}
function miesiac({ dzis, trainings = {}, logi = {}, gotowe = true, klasy = ['kal-b'], wyscigi = [], offline = null }) {
  const el = {}; const getEl = (id) => (el[id] = el[id] || { id, innerHTML: '', textContent: '', style: {} });
  const okno = { _calLogs: logi, _calDaneGotowe: gotowe, _raceDays: wyscigi, _calOffline: offline };
  const ctx = { window: okno, document: { getElementById: getEl, documentElement: { classList: { contains: (c) => klasy.includes(c) }, getAttribute: () => 'mobile' } }, Date: zegar(dzis), location: { search: '' }, URLSearchParams,
    escapeHtml: (s) => String(s), trainings, _tileMonth: null, _initialDate: null, _heroUrl: () => '', _tileGradClass: () => '', _loadTileBgs: () => {},
    DzisOffline: { dzienWZakresach: (z, ds) => z.some((x) => ds >= x.od && ds <= x.do), dataLokalna: (t) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); } } };
  vm.runInNewContext(SZK, ctx);   // window._kalBMiesiac (widok „mobile” w atrapie: kontenera nie rusza)
  const kod = ['getWeekStart', 'dateStr', 'addDays', '_miesiacTygodnia', '_calDzienNieznany', '_calNotaOffline', '_kalBM', '_kalBKropki', 'renderTiles'].map(fn).join('\n') + '\n' + linia('const _CAL_OFFLINE_TXT = ');
  vm.runInNewContext(kod + '\nvar currentWeekStart = getWeekStart(new Date());\nrenderTiles();', ctx);
  return { siatka: el['tiles-grid'].innerHTML, nota: el['tiles-month-progress'].innerHTML, etykieta: el['week-label'].textContent };
}
const komorki = (h) => h.match(/<(span|button) [^>]*class="kal-m-d[^"]*"[\s\S]*?<\/\1>/g) || [];
const tekst = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

test('(1) pierwsza klatka = szkielet renderTiles przed danymi (jedna funkcja); bieżący miesiąc z prawdziwymi datami, dziś w obwódce, bez kropek i kliknięć', () => {
  for (const d of ['2026-12-02', '2026-12-31', '2027-01-01', '2026-11-30', '2026-03-01']) {
    const s = pierwszaKlatka(d), r = miesiac({ dzis: d, gotowe: false }).siatka;
    assert.equal(s, r, 'pierwsza klatka = szkielet z kodu: ' + d);
    assert.doesNotMatch(s.split('<p class="kal-m-leg">')[0], /onclick|<button|kal-m-k (zrob|trener|gen|wlasny|start)"/, 'szkielet bez kropek i kliknięć (legenda osobno)'); assert.match(s, /aria-busy="true"/);
    assert.equal((s.match(/class="kal-m-d dzis"/g) || []).length, 1, 'dziś w obwódce: ' + d);
  }
  const g = pierwszaKlatka('2026-12-02'), k = komorki(g);
  assert.equal(k.length, 35, 'grudzień 2026: pn 30.11 … nd 3.01 = 5 tygodni');
  assert.equal(tekst(k.slice(0, 3).join(' ')), '30 1 2'); assert.match(k[0], /class="kal-m-d inny" aria-hidden="true"/, 'dzień poprzedniego miesiąca wyciszony');
  assert.equal(tekst(k.slice(-3).join(' ')), '1 2 3'); assert.match(k[34], /inny/);
  assert.match(tekst(g), /^pn wt śr cz pt so nd /, 'litery dni od poniedziałku');
  assert.match(g, /<p class="kal-m-leg"><span><i class="kal-m-k zrob"><\/i>zrobione<\/span><span><i class="kal-m-k trener"><\/i>plan trenera<\/span><span><i class="kal-m-k gen"><\/i>z generatora<\/span><span><i class="kal-m-k wlasny"><\/i>twój plan<\/span><\/p>/, 'legenda od pierwszej klatki (bez skoku)');
  assert.equal(komorki(pierwszaKlatka('2026-03-01')).length, 42, 'marzec 2026 zaczyna się w niedzielę: 6 tygodni');
  const luty = komorki(pierwszaKlatka('2026-12-02', 'tiles', ['kal-b'], '?date=2027-02-10'));
  assert.equal(tekst(luty[0]), '1', '?date= w lutym 2027: luty zaczyna się w poniedziałek, więc bez dni stycznia');
  assert.equal(luty.length, 28, 'luty 2027: dokładnie 4 tygodnie'); assert.doesNotMatch(luty.join(''), /dzis/, 'dziś (grudzień) poza tym miesiącem');
  assert.equal(pierwszaKlatka('2026-12-02', 'mobile'), '', 'tydzień: bez szkieletu miesiąca'); assert.equal(pierwszaKlatka('2026-12-02', 'tiles', []), '', 'trener: bez zmian');
});

test('(2) dane: kropka stanu na stałym miejscu, dotknięcie = ekran dnia, opis dla czytnika; komórki te same co w szkielecie', () => {
  const tr = {
    '2026-12-01': [{ _id: 'a', type: 'Tempo', status: 'done', _coachId: 'tr' }],
    '2026-12-02': [{ _id: 'b', type: 'Interwały', status: 'planned', _coachId: 'tr' }],
    '2026-12-03': [{ _id: 'c', type: 'Bieg spokojny', status: 'planned', plan_source: 'generator' }],
    '2026-12-04': [{ _id: 'd', type: 'Spokojny', status: 'planned' }],
    '2026-12-05': [{ _id: 'e', type: 'Odpoczynek', status: 'planned', plan_source: 'generator' }],
    '2026-12-06': [{ _id: 'f', type: 'Spokojny', status: 'planned', _coachId: 'tr' }] };
  const m = miesiac({ dzis: '2026-12-02', trainings: tr, logi: { '2026-12-07': [{ id: 'l', distance_km: 5 }] }, wyscigi: [{ date: '2026-12-06', name: 'Mikołajki' }] });
  const k = komorki(m.siatka), dzien = (n) => k[n];   // k[0] = 30 listopada
  assert.equal(k.length, komorki(miesiac({ dzis: '2026-12-02', gotowe: false }).siatka).length, 'te same komórki co szkielet');
  assert.match(dzien(1), /^<button type="button" class="kal-m-d" onclick="_tileClick\('2026-12-01'\)" aria-label="1 grudnia: zrobione">1<span class="kal-m-k zrob"><\/span><\/button>$/);
  assert.match(dzien(2), /class="kal-m-d dzis" onclick="_tileClick\('2026-12-02'\)" aria-label="2 grudnia: plan trenera, dziś">2<span class="kal-m-k trener">/);
  assert.match(dzien(3), /aria-label="3 grudnia: z generatora">3<span class="kal-m-k gen">/);
  assert.match(dzien(4), /aria-label="4 grudnia: twój plan">4<span class="kal-m-k wlasny">/);
  assert.match(dzien(5), /aria-label="5 grudnia">5<span class="kal-m-k"><\/span>/, 'odpoczynek bez kropki');
  assert.match(dzien(6), /aria-label="6 grudnia: start">6<span class="kal-m-k start">★<\/span>/, 'start ma pierwszeństwo przed planem');
  assert.match(dzien(7), /aria-label="7 grudnia: zrobione">7<span class="kal-m-k zrob">/, 'wpis bez planu = zrobione');
  assert.match(dzien(8), /aria-label="8 grudnia">8<span class="kal-m-k"><\/span>/);
  assert.match(m.siatka, /^<div class="kal-mies"><div class="kal-m-tyg"/, 'po danych bez aria-busy');
  assert.equal(m.etykieta, 'Grudzień 2026', 'etykieta paska jak dotąd');
  assert.equal(m.nota, '', 'bez noty online');
});

test('(3) offline: dni spoza znanych zakresów wyciszone; nota „Offline — znane dni” ta sama co w kaflach trenera', () => {
  const offline = { zakresy: [{ od: '2026-11-30', do: '2026-12-13' }], ts: 1 };
  const m = miesiac({ dzis: '2026-12-02', offline });
  const k = komorki(m.siatka);
  assert.match(k[3], /class="kal-m-d" onclick="_tileClick\('2026-12-03'\)" aria-label="3 grudnia">/, 'znany dzień: zwykła komórka');
  assert.match(k[20], /class="kal-m-d nieznany" onclick="_tileClick\('2026-12-20'\)" aria-label="20 grudnia: niedostępny offline">/);
  assert.match(m.nota, /^<div style="margin-top:8px;[^"]*">Offline — znane dni: 30\.11–13\.12\. Pozostałe: /);
  const trener = miesiac({ dzis: '2026-12-02', offline, klasy: [] });
  assert.ok(trener.nota.endsWith(m.nota), 'kafle trenera: ta sama nota pod paskiem miesiąca');
  assert.match(trener.siatka, /class="tile-day/, 'trener: kafle jak dotąd'); assert.doesNotMatch(trener.siatka, /kal-m-d/);
});

test('(4) komórka ≥ 44 px przy 360: marginesy siatki 8, karta 8 + obwódka 1, odstęp 3, wysokość 52; tylko pod html.kal-b', () => {
  const css = KAL.slice(KAL.indexOf('/* ── KALENDARZ B · K3'), KAL.indexOf('/* ── BACKGROUND PHOTO '));
  const px = (re) => { const m = css.match(re); assert.ok(m, String(re)); return Number(m[1]); };
  const marg = px(/html\.kal-b #tiles-grid\{padding:0 (\d+)px /), pad = px(/html\.kal-b \.kal-mies\{padding:12px (\d+)px;border:1px/), gap = px(/repeat\(7,minmax\(0,1fr\)\);gap:(\d+)px\}/);
  assert.ok((360 - 2 * marg - 2 * (pad + 1) - 6 * gap) / 7 >= 44, 'szerokość komórki przy 360: ' + (360 - 2 * marg - 2 * (pad + 1) - 6 * gap) / 7);
  assert.ok(px(/\.kal-m-d\{[^}]*min-height:(\d+)px/) >= 44);
  assert.match(css, /html\.kal-b \.kal-mies\{padding:12px 8px;border:1px solid #232329;border-radius:18px;background:var\(--st-karta\)\}/, 'tokeny kafla Dziś');
  const sel = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{[^}]*\}/g, ',').split(',').map((x) => x.trim()).filter(Boolean);
  for (const x of sel) assert.ok(x.startsWith('html.kal-b'), 'reguła poza kal-b (rusza trenera): ' + x);
  assert.match(css, /\.kal-m-k\{display:block;width:8px;height:8px;/, 'miejsce na kropkę zawsze to samo (także pusta)');
  const k3 = css.slice(css.indexOf('KALENDARZ B · K3'));
  const rozmiary = [...k3.matchAll(/font(?:-size)?:[^;}]*?(\d+)px/g)].map((m) => Number(m[1]));
  assert.ok(rozmiary.length >= 4 && rozmiary.every((x) => x >= 12), 'napisy ≥ 12 px (zasada 474): ' + rozmiary.join(','));
});
