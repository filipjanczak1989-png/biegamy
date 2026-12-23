/* Blizna #642 (24.12.2026) — karta „To ten sam trening?” na ekranie Dziś (js/powtorki.mjs, zawodnik.html, sw.js). Zegarek przysłał bieg, który może być wpisem
   zrobionym wcześniej z ręki. Pyta zawodnika, zapisuje jego odpowiedź przez funkcje bazy z migracji 20261285 (blizna-641) i pozwala ją cofnąć.
   Bez odpowiedzi nic się nie zmienia; bez migracji, sieci albo pytań karty nie ma. */
'use strict';
process.env.TZ = 'America/New_York';   // telefon w innej strefie: karta i tak mówi po polskiej godzinie
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r/g, '');
const MOD = czytaj('js/powtorki.mjs'), ZAW = czytaj('zawodnik.html');
const modul = (g = {}) => { new Function('globalThis', MOD)(g); return g.BM_POWTORKI; };
const P = modul(), TERAZ = new Date('2026-12-23T20:00:00+01:00');

function dokument() {
  const dok = { activeElement: null, createElement(tag) {
    const w = { tag, ownerDocument: dok, className: '', id: '', children: [], attrs: {}, listeners: {}, _t: '', hidden: false, disabled: false, tabIndex: 0,
      get textContent() { return this._t + this.children.map((c) => c.textContent).join(''); }, set textContent(t) { this._t = String(t); this.children = []; },
      appendChild(c) { this.children.push(c); return c; }, setAttribute(k, v) { this.attrs[k] = String(v); }, addEventListener(n, f) { (this.listeners[n] = this.listeners[n] || []).push(f); },
      focus() { dok.activeElement = this; }, contains(e) { return !!e && this.szukaj((x) => x === e).length > 0; }, szukaj(fn) { return (fn(this) ? [this] : []).concat(...this.children.map((c) => c.szukaj(fn))); } };
    return w; } };
  dok.head = dok.createElement('head');
  dok.getElementById = (id) => dok.head.szukaj((e) => e.id === id)[0] || null;
  return dok;
}
const pamiec = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), m }; };
/* Ekran z atrapą bazy: `baza` to odpowiedzi powtorki_moje i zapisów, `wolania` to wszystko, co poszło do bazy. */
function ekran(baza, o = {}) {
  const dok = dokument(), kontener = dok.createElement('div'), wolania = [], komunikaty = []; let zmian = 0; kontener.hidden = true;
  const sb = { rpc(nazwa, dane) { wolania.push([nazwa, dane]); const w = baza[nazwa]; return typeof w === 'function' ? w(dane) : Promise.resolve({ data: w, error: null }); } };
  const karta = P.karta(kontener, { sb, schowek: 'schowek' in o ? o.schowek : pamiec(), teraz: () => TERAZ, poZmianie: () => { zmian++; }, komunikat: (t) => komunikaty.push(t) });
  const guziki = () => kontener.szukaj((e) => e.tag === 'button'), guzik = (t) => { const g = guziki().filter((b) => b.textContent === t); assert.equal(g.length, 1, t + ': ' + g.length); return g[0]; };
  return { dok, kontener, karta, wolania, komunikaty, guziki, guzik, zmian: () => zmian, akapity: () => kontener.szukaj((e) => e.tag === 'p' && !e.hidden).map((e) => e.textContent),
    klik: (t) => { const b = guzik(t); assert.ok(!b.disabled, 'klik w wyłączony przycisk'); return Promise.all(b.listeners.click.map((f) => f())); } };
}
const A = { id: 'a', typ: 'Spokojny', km: 5, czas: '30:00', zapisany: '2026-12-23T07:05:00+00:00', opis: null }, B = { ...A, id: 'b', czas: null, zapisany: '2026-12-22T18:00:00+00:00', opis: 'z Kasią' };
const PYTANIE = { id: 'z', bieg: true, km: 5.02, czas: '30:10', start: '2026-12-23T06:30:00+00:00', wpisy: [A] };
const ODP = (decyzja) => ({ id: 'z', decyzja, bieg: true, km: 5.02, start: '2026-12-23T06:30:00+00:00' });
const NIC = { pytania: [], cofnij: [] };

test('(1) chwile po polsku i w czasie polskim, także przy zmianie czasu; złe dane nie dają „Invalid Date”', () => {
  assert.equal(P.kiedy('2026-12-23T06:30:00Z', TERAZ), 'dziś o 7:30');
  assert.equal(P.kiedy('2026-12-22T23:05:00Z', TERAZ), 'dziś o 0:05', 'północ liczy się po polsku');
  assert.equal(P.kiedy('2026-12-22T22:59:00Z', TERAZ), 'wczoraj o 23:59');
  assert.equal(P.kiedy('2026-12-09T18:00:00Z', TERAZ), '9.12 o 19:00');
  assert.equal(P.kiedy('2026-10-24T22:30:00Z', new Date('2026-10-26T08:00:00+01:00')), 'wczoraj o 0:30', 'doba z 25 godzinami');
  assert.equal(P.kiedy('2025-12-31T10:00:00Z', new Date('2026-01-01T10:00:00Z')), 'wczoraj o 11:00');
  for (const zle of [null, undefined, '', 'rano']) assert.equal(P.kiedy(zle, TERAZ), '');
  assert.deepEqual([5, 5.02, '10.10', 0, null, 'x'].map(P.km), ['5 km', '5,02 km', '10,1 km', '', '', '']);
  assert.equal(P.opisWpisu(B, TERAZ), 'Spokojny, 5 km, zapisany wczoraj o 19:00 („z Kasią”)');
});

test('(2) bez migracji, bez sieci, bez pytań i przy dziwnej odpowiedzi karty nie ma', async () => {
  for (const w of [() => Promise.resolve({ data: null, error: { message: 'function does not exist' } }), () => Promise.resolve({ data: { pytania: [PYTANIE], cofnij: [] }, error: { message: 'x' } }), () => Promise.reject(new Error('sieć')), () => { throw new Error('brak klienta'); },
    NIC, null, 'tekst', [], { pytania: 'x', cofnij: {} }, { pytania: [null, 7, {}, { id: 5 }, { id: 'z' }, { id: 'z', wpisy: [] }, { id: 'z', wpisy: [{ id: '' }] }] }]) {
    const e = ekran({ powtorki_moje: w });
    await e.karta.odswiez();
    assert.equal(e.kontener.hidden, true); assert.equal(e.kontener.textContent, ''); assert.equal(e.dok.getElementById('bm-powtorki-styl'), null, 'bez karty nie ma też stylów');
  }
});

test('(3) jeden podobny wpis: pytanie z obiema stronami, „To ten sam trening” zapisuje raz, odświeża ekran i zostawia „Cofnij”', async () => {
  let stan = { pytania: [PYTANIE], cofnij: [] }; const czekaja = [];
  const e = ekran({ powtorki_moje: () => Promise.resolve({ data: stan }), powtorka_odpowiedz: () => new Promise((ok) => czekaja.push(ok)) });
  await e.karta.odswiez();
  assert.equal(e.kontener.hidden, false); assert.equal(e.dok.activeElement, null, 'sama karta nie zabiera fokusu');
  assert.deepEqual(e.akapity(), ['Zegarek przysłał bieg: dziś o 7:30, 5,02 km, 30:10.', 'Masz już podobny wpis: Spokojny, 5 km, 30:00, zapisany dziś o 8:05.', 'Dopóki nie odpowiesz, liczymy oba.']);
  assert.deepEqual(e.guziki().map((b) => b.textContent), ['To ten sam trening', 'To osobny trening']);
  const zapis = e.klik('To ten sam trening');
  assert.ok(e.guziki().every((b) => b.disabled), 'w czasie zapisu przyciski stoją');
  const drugi = e.guzik('To osobny trening').listeners.click[0]();   // szybkie drugie dotknięcie, zanim baza odpowie
  await e.karta.odswiez(); assert.ok(e.guziki().every((b) => b.disabled), 'odświeżenie w trakcie zapisu nie podmienia karty');
  stan = { pytania: [], cofnij: [ODP('ten_sam')] }; czekaja.forEach((ok) => ok({ data: 'polaczony' })); await Promise.all([zapis, drugi]);
  assert.deepEqual(e.wolania.filter((w) => w[0] === 'powtorka_odpowiedz'), [['powtorka_odpowiedz', { p_zegarek: 'z', p_wpis: 'a' }]]);
  assert.equal(e.zmian(), 1);
  assert.deepEqual(e.akapity(), ['Został jeden wpis: dziś o 7:30, 5,02 km.']);
  assert.equal(e.dok.activeElement.tag, 'section', 'po odpowiedzi fokus zostaje przy karcie');
  await e.karta.odswiez(); assert.ok(e.kontener.contains(e.dok.activeElement), 'odświeżenie z dziennikiem też go nie gubi');
  e.dok.activeElement = null; await e.karta.odswiez(); assert.equal(e.dok.activeElement, null, 'a z innego miejsca strony go nie zabiera');
  assert.deepEqual(e.guziki().map((b) => [b.textContent, b.attrs['aria-label']]), [['Cofnij', 'Cofnij odpowiedź: dziś o 7:30, 5,02 km'], ['OK', 'OK, ukryj odpowiedź: dziś o 7:30, 5,02 km']]);
});

test('(4) kilka wpisów: każdy ma swój przycisk, „Żaden” to osobny trening i nie przeładowuje ekranu; kolejne pytanie czeka', async () => {
  let stan = { pytania: [{ ...PYTANIE, bieg: false, wpisy: [A, B] }, PYTANIE, PYTANIE], cofnij: [] };
  const e = ekran({ powtorki_moje: () => Promise.resolve({ data: stan }), powtorka_odpowiedz: () => { stan = { pytania: [PYTANIE], cofnij: [ODP('osobny')] }; return Promise.resolve({ data: 'osobny' }); } });
  await e.karta.odswiez();
  assert.deepEqual(e.akapity(), ['Zegarek przysłał trening: dziś o 7:30, 5,02 km, 30:10.', 'Masz już podobne wpisy. Który opisuje ten sam trening?', 'Dopóki nie odpowiesz, liczymy wszystkie. Jeszcze 2 pytania.']);
  assert.deepEqual(e.guziki().map((b) => b.textContent), ['Spokojny, 5 km, 30:00, zapisany dziś o 8:05', 'Spokojny, 5 km, zapisany wczoraj o 19:00 („z Kasią”)', 'Żaden, to osobny trening']);
  await e.klik('Żaden, to osobny trening');
  assert.deepEqual(e.wolania[1], ['powtorka_odpowiedz', { p_zegarek: 'z', p_wpis: null }]);
  assert.equal(e.zmian(), 0);
  assert.deepEqual(e.akapity().slice(-2), ['Dopóki nie odpowiesz, liczymy oba.', 'Osobny trening: dziś o 7:30, 5,02 km.']);
  const f = ekran({ powtorki_moje: { pytania: [{ ...PYTANIE, wpisy: [A, B] }, PYTANIE], cofnij: [] }, powtorka_odpowiedz: 'polaczony' });
  await f.karta.odswiez();
  assert.match(f.akapity()[2], / Jeszcze 1 pytanie\.$/);
  await f.klik('Spokojny, 5 km, zapisany wczoraj o 19:00 („z Kasią”)');
  assert.deepEqual(f.wolania[1], ['powtorka_odpowiedz', { p_zegarek: 'z', p_wpis: 'b' }]);
});

test('(5) „Cofnij” wraca do pytania, „OK” chowa odpowiedź na stałe, a zablokowana pamięć przeglądarki niczego nie psuje', async () => {
  let stan = { pytania: [], cofnij: [ODP('ten_sam')] };
  const e = ekran({ powtorki_moje: () => Promise.resolve({ data: stan }), powtorka_cofnij: () => { stan = { pytania: [PYTANIE], cofnij: [] }; return Promise.resolve({ data: 'cofniety' }); } });
  await e.karta.odswiez(); await e.klik('Cofnij');
  assert.deepEqual(e.wolania[1], ['powtorka_cofnij', { p_zegarek: 'z' }]); assert.equal(e.zmian(), 1); e.guzik('To ten sam trening');
  const schowek = pamiec(), f = ekran({ powtorki_moje: { pytania: [], cofnij: [ODP('osobny'), { ...ODP('ten_sam'), id: 'y' }] } }, { schowek });
  await f.karta.odswiez(); await f.guziki()[1].listeners.click[0]();
  assert.equal(schowek.m.get(P.KLUCZ), '["z"]'); assert.equal(f.guziki().length, 2);
  await f.klik('OK'); assert.equal(f.kontener.hidden, true); assert.equal(f.wolania.filter((w) => w[0] !== 'powtorki_moje').length, 0, '„OK” niczego nie zapisuje w bazie');
  for (const zly of [{ getItem() { throw new Error('zablokowana'); }, setItem() { throw new Error('zablokowana'); } }, { getItem: () => '{zepsute', setItem() {} }, null]) {
    const h = ekran({ powtorki_moje: { pytania: [], cofnij: [ODP('ten_sam')] } }, { schowek: zly });
    await h.karta.odswiez(); await h.klik('OK'); assert.equal(h.guziki().length, 2);
  }
});

test('(6) nieudany zapis mówi o tym i pozwala spróbować znowu; zmienione dane tylko odświeżają kartę', async () => {
  for (const zle of [() => Promise.resolve({ data: null, error: { message: 'x' } }), () => Promise.reject(new Error('sieć')), 'odmowa', 'zle-dane', undefined]) {
    const e = ekran({ powtorki_moje: { pytania: [PYTANIE], cofnij: [] }, powtorka_odpowiedz: zle });
    await e.karta.odswiez(); await e.klik('To ten sam trening');
    assert.equal(e.akapity().at(-1), 'Nie udało się zapisać. Spróbuj ponownie.'); assert.equal(e.zmian(), 0);
    assert.ok(e.guziki().every((b) => !b.disabled)); assert.equal(e.wolania.length, 2, 'karta zostaje, bez nowego odczytu');
    await e.klik('To osobny trening'); assert.deepEqual(e.wolania[2], ['powtorka_odpowiedz', { p_zegarek: 'z', p_wpis: null }]);
  }
  let stan = { pytania: [PYTANIE], cofnij: [] };
  const e = ekran({ powtorki_moje: () => Promise.resolve({ data: stan }), powtorka_odpowiedz: () => { stan = NIC; return Promise.resolve({ data: 'nieaktualne' }); } });
  await e.karta.odswiez(); await e.klik('To osobny trening');
  assert.deepEqual(e.komunikaty, ['Te treningi już się zmieniły. Pokazujemy aktualne.']); assert.equal(e.kontener.hidden, true); assert.equal(e.zmian(), 1);
});

test('(7) spóźniona odpowiedź bazy nie podmienia nowszej, a tekst z bazy nigdy nie jest kodem strony', async () => {
  const kolejka = []; const e = ekran({ powtorki_moje: () => new Promise((ok) => kolejka.push(ok)) });
  const a = e.karta.odswiez(), b = e.karta.odswiez(); await null; await null;
  kolejka[1]({ data: NIC }); await b; kolejka[0]({ data: { pytania: [PYTANIE], cofnij: [] } }); await a;
  assert.equal(e.kontener.hidden, true);
  const f = ekran({ powtorki_moje: { pytania: [{ ...PYTANIE, wpisy: [{ ...A, typ: '<img src=x onerror=alert(1)>', opis: '<b>x</b>' }] }], cofnij: [] } });
  await f.karta.odswiez();
  assert.equal(f.kontener.szukaj((x) => x.tag === 'img').length, 0); assert.match(f.akapity()[1], /<img src=x onerror=alert\(1\)>/);
  assert.doesNotMatch(MOD.replace(/^\s*\/\/.*$/gm, ''), /innerHTML|insertAdjacentHTML|document\.write|\bimport\b|\bexport\b/);
  for (const t of Object.values(P.TEKST)) assert.doesNotMatch(t, /[—–]/, t);
});

test('(8) zawodnik.html i sw.js: karta nad Dziś, tylko na Dziś, odświeżana z dziennikiem; awaria karty nie zatrzymuje ekranu', () => {
  const nr = (s) => { assert.equal(ZAW.split(s).length, 2, 'raz na stronie: ' + s); return ZAW.indexOf(s); };   // bez assert.match na całej stronie: błąd drukowałby 4 MB
  assert.ok(nr('<div id="powtorki" hidden></div>') < nr('<div id="plan-ocena"') && nr('<div id="powtorki" hidden></div>') < nr('<div id="dzis-nowy" hidden>'));
  assert.ok(!ZAW.slice(0, ZAW.indexOf('</head>')).includes('#powtorki'), 'żadna reguła nowego Dziś jej nie chowa');
  assert.ok(nr('<script src="js/powtorki.mjs"></script>') < nr('async function loadLogs() {'));
  const wczytanie = ZAW.slice(nr('async function loadLogs() {'), nr('async function updateWeekProgress() {'));
  assert.ok(wczytanie.includes("if (_zSieci) { try { _odswiezPowtorki(); } catch (e) { console.error('powtorki:', e); } }"));
  nr("const _pw = document.getElementById('powtorki'); if (_pw) _pw.style.display = name === 'home' ? '' : 'none';");
  // Prawdziwa funkcja strony: jedna karta na cały czas, ten sam hak co po synchronizacji zegarka.
  const fn = ZAW.slice(nr('let _powtorki = null;'), ZAW.indexOf('\n}\n', nr('function _odswiezPowtorki() {')) + 3), log = [], el = {};
  const okno = { BM_POWTORKI: { karta: (k, o) => { log.push(['karta', k === el, Object.keys(o)]); okno.o = o; return { odswiez: () => log.push('odswiez') }; } }, _onWatchSynced: () => log.push('hak') };
  const f = new Function('window', 'document', 'sb', 'toast', fn + '; return _odswiezPowtorki;')(okno, { getElementById: () => el }, {}, () => {});
  f(); f(); okno.o.poZmianie();
  assert.deepEqual(log, [['karta', true, ['sb', 'komunikat', 'poZmianie']], 'odswiez', 'odswiez', 'hak']);
  nr("window._onWatchSynced = function(){\n  if (typeof loadLogs === 'function') loadLogs();");
  assert.match(czytaj('sw.js'), /\n {2}'\/js\/powtorki\.mjs',/);
});
