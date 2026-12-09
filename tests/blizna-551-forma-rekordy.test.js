/* BLIZNA 551 (Filip 8.12.2026, runda 2 zakładki Forma, paczka 6): „Twoje rekordy” jako zwinięty wiersz z gotową liczbą.
   Co było źle: zakładka nie mówiła nic o rekordach treningowych, choć funkcja bazy forma_statystyki oddaje najdłuższy bieg i serię tygodni.
   Zasady, których pilnuje ten plik:
   1) wiersz zwinięty pokazuje gotową liczbę („32,1 km · seria 14 tyg.”), kafle są dopiero po rozwinięciu;
   2) rekordy pochodzą wprost z odpowiedzi bazy; zakładka nie czyta treningów;
   3) seria jest rekordem od dwóch tygodni; najlepszy tydzień i miesiąc pojawiają się, gdy jest z czym porównać, i mówią, z ilu okresów pochodzą;
   4) bez rekordów wiersza nie ma (nie stoi pusty), także gdy padły kilometry;
   5) wiersz stoi po „Obciążeniu”, przed „Predykcjami”. */
'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MODUL = czytaj('js/forma-zakladka.mjs'), STRONA = czytaj('zawodnik.html');

class El {
  constructor(tag) { this.tagName = String(tag).toUpperCase(); this.children = []; this.parentNode = null; this.style = {}; this.attrs = {}; this.className = ''; this.hidden = false; this._t = ''; this.id = ''; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.push(c); return c; }
  insertBefore(c) { return this.appendChild(c); }
  removeChild(c) { const i = this.children.indexOf(c); if (i < 0) throw new Error('removeChild'); this.children.splice(i, 1); c.parentNode = null; return c; }
  get firstChild() { return this.children[0] || null; }
  set textContent(v) { this.children.forEach((c) => { c.parentNode = null; }); this.children = []; this._t = String(v); }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join(''); }
  set innerHTML(v) { throw new Error('innerHTML: ' + String(v).slice(0, 40)); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  addEventListener() {}
  querySelectorAll() { return []; }
}
function szukaj(e, f, out) { if (f(e)) out.push(e); e.children.forEach((c) => szukaj(c, f, out)); return out; }
function swiat(wiersze) {
  const root = new El('body');
  const dodaj = (rodzic, tag, id) => { const e = new El(tag); e.id = id; rodzic.appendChild(e); return e; };
  ['fz-pasek', 'fz-forma-karta', 'fz-gora', 'fz-reszta'].forEach((id) => dodaj(root, 'div', id));
  const lista = dodaj(root.children[3], 'div', 'fz-lista'); dodaj(lista, 'div', 'fz-lista-blad');
  /* wiersze jak w stronie: przycisk z liczbą i treść, zwinięte */
  for (const k of wiersze || ['forma', 'rekordy', 'predykcje']) {
    const w = dodaj(lista, 'div', 'fz-w-' + k), n = dodaj(w, 'button', 'fz-n-' + k), c = dodaj(w, 'div', 'fz-c-' + k);
    n.setAttribute('aria-expanded', 'false'); dodaj(n, 'em', 'fz-l-' + k); c.hidden = true; if (k === 'rekordy') { w.hidden = true; dodaj(c, 'div', 'fz-rekordy-kafle'); }
  }
  const doc = { createElement: (t) => new El(t), createTextNode: (t) => { const e = new El('#text'); e._t = String(t); return e; }, getElementById: (id) => szukaj(root, (e) => e.id === id, [])[0] || null };
  const dane = {}, pamiec = { get length() { return Object.keys(dane).length; }, key: (i) => Object.keys(dane)[i] || null, getItem: (k) => (k in dane ? dane[k] : null), setItem: (k, v) => { dane[k] = String(v); }, removeItem: (k) => { delete dane[k]; } };
  const g = vm.createContext({ document: doc, localStorage: pamiec, navigator: { onLine: true }, console });
  vm.runInContext(MODUL, g, { filename: 'js/forma-zakladka.mjs' });
  return { F: g.BM_FORMA_ZAKLADKA, doc, $: doc.getElementById, pamiec };
}
const okres = (od, km, n) => ({ od, treningi: n, liczba: n, km, czas_s: n * 3000, inne_liczba: 0, inne_km: 0 });
const PON = Date.UTC(2026, 11, 7);
/* tyg[i] = km tygodnia i-tego od końca (0 = bieżący); mies[i] tak samo dla miesięcy; reszta okresów ma zero */
function odpowiedz(zm, tyg, mies) {
  const tygodnie = [], miesiace = [];
  for (let i = 25; i >= 0; i--) tygodnie.push(okres(new Date(PON - i * 7 * 864e5).toISOString().slice(0, 10), (tyg || {})[i] || 0, (tyg || {})[i] ? 3 : 0));
  for (let i = 11; i >= 0; i--) miesiace.push(okres(new Date(Date.UTC(2026, 11 - i, 1)).toISOString().slice(0, 10), (mies || {})[i] || 0, (mies || {})[i] ? 9 : 0));
  return Object.assign({ dzis: '2026-12-08', tydzien: okres('2026-12-07', 18.2, 2), poprzedni_tydzien: okres('2026-11-30', 46.4, 4), miesiac: okres('2026-12-01', 64.3, 6), rok: okres('2026-01-01', 2105.4, 212),
    calosc: okres('2023-03-04', 3945.2, 480), tygodnie, miesiace, lata: [], seria_tygodni: 14, najdluzszy_bieg: { km: 32.14, data: '2026-10-18', czas_s: 10800, typ: 'Długi' } }, zm || {});
}
const goly = (x) => JSON.parse(JSON.stringify(x));
const NB = { n: '32,1', j: 'km', et: 'najdłuższy bieg', pod: '18 paź 2026 · 3 h 0 min' }, SE = { n: '14', j: 'tygodni', et: 'seria z rzędu', pod: 'tygodnie z biegiem' };

test('(1) najdłuższy bieg i seria: gotowa liczba do wiersza i kafle; seria od dwóch tygodni; brak danych nie zostawia pustego kafla', () => {
  const F = swiat().F, R = (zm, t, m) => goly(F.model(odpowiedz(zm, t, m)).rekordy);
  assert.deepEqual(R(), { skrot: '32,1 km · seria 14 tyg.', kafle: [NB, SE] });
  /* seria: odmiana i próg */
  assert.equal(R({ seria_tygodni: 2 }).skrot, '32,1 km · seria 2 tyg.'); assert.deepEqual(R({ seria_tygodni: 2 }).kafle[1], { n: '2', j: 'tygodnie', et: 'seria z rzędu', pod: 'tygodnie z biegiem' });
  assert.equal(R({ seria_tygodni: 22 }).kafle[1].j, 'tygodnie'); assert.equal(R({ seria_tygodni: 5 }).kafle[1].j, 'tygodni'); assert.equal(R({ seria_tygodni: 12 }).skrot, '32,1 km · seria 12 tyg.');
  assert.equal(R({ seria_tygodni: '17' }).kafle[1].n, '17');
  for (const s of [1, 0, null, undefined, 'x', -3]) assert.deepEqual(R({ seria_tygodni: s }), { skrot: 'najdłuższy bieg 32,1 km', kafle: [NB] }, 'seria ' + s);
  /* najdłuższy bieg: liczba jak wszędzie (poniżej 100 km jedno miejsce po przecinku), data i czas, gdy są */
  assert.deepEqual(R({ najdluzszy_bieg: { km: 42.195, data: '2025-04-06', czas_s: 13260 } }).kafle[0], { n: '42,2', j: 'km', et: 'najdłuższy bieg', pod: '6 kwi 2025 · 3 h 41 min' });
  assert.equal(R({ najdluzszy_bieg: { km: 101.4, data: '2026-06-20', czas_s: null } }).kafle[0].n, '101'); assert.equal(R({ najdluzszy_bieg: { km: 101.4, data: '2026-06-20', czas_s: null } }).kafle[0].pod, '20 cze 2026');
  assert.equal(R({ najdluzszy_bieg: { km: 7.3, data: null, czas_s: 2700 } }).kafle[0].pod, '45 min'); assert.equal(R({ najdluzszy_bieg: { km: 7.3 } }).kafle[0].pod, ''); assert.equal(R({ najdluzszy_bieg: { km: 7.3, data: '2026-12-06', czas_s: 0 } }).kafle[0].pod, '6 gru 2026');
  for (const nb of [null, undefined, {}, { km: 0, data: '2026-12-06' }, { km: null }, { km: 'dużo' }, 'x']) assert.deepEqual(R({ najdluzszy_bieg: nb }), { skrot: 'seria 14 tyg.', kafle: [SE] }, JSON.stringify(nb));
  assert.deepEqual(R({ najdluzszy_bieg: null, seria_tygodni: 0 }), { skrot: '', kafle: [] });
  assert.deepEqual(goly(F.model(null).rekordy), { skrot: '', kafle: [] }); assert.deepEqual(goly(F.model({}).rekordy), { skrot: '', kafle: [] });
});

test('(2) najlepszy tydzień i miesiąc: z listy bazy, z podaniem okna; dopiero gdy jest z czym porównać; przy remisie okres późniejszy', () => {
  const F = swiat().F, R = (t, m) => goly(F.model(odpowiedz(null, t, m)).rekordy);
  let r = R({ 0: 18.2, 3: 61.44, 9: 55 }, { 0: 64.3, 1: 157.2, 5: 99.5 });
  assert.equal(r.skrot, '32,1 km · seria 14 tyg.', 'wiersz zwinięty zostaje krótki: najlepsze okresy są tylko w kaflach');
  assert.deepEqual(r.kafle.slice(2), [{ n: '61,4', j: 'km', et: 'najlepszy tydzień', pod: '16–22 lis · z ostatnich 26 tyg.' }, { n: '157', j: 'km', et: 'najlepszy miesiąc', pod: 'lis 2026 · z ostatnich 12 mies.' }]);
  /* tydzień na przełomie miesięcy i miesiąc z poprzedniego roku */
  r = R({ 1: 70, 5: 30 }, { 11: 180, 2: 20 }); assert.equal(r.kafle[2].pod, '30 lis–6 gru · z ostatnich 26 tyg.'); assert.equal(r.kafle[3].pod, 'sty 2026 · z ostatnich 12 mies.'); assert.equal(r.kafle[3].n, '180');
  /* bieżący okres też może być najlepszy */
  assert.equal(R({ 0: 80, 4: 30 }).kafle[2].pod, '7–13 gru · z ostatnich 26 tyg.');
  /* remis: późniejszy */
  assert.equal(R({ 8: 50, 2: 50 }).kafle[2].pod, '23–29 lis · z ostatnich 26 tyg.'); assert.equal(R(null, { 6: 120, 3: 120 }).kafle[2].pod, 'wrz 2026 · z ostatnich 12 mies.');
  /* jeden okres z biegiem to nie rekord; żadnego też nie */
  assert.equal(R({ 0: 12 }, { 0: 12 }).kafle.length, 2); assert.equal(R({}, {}).kafle.length, 2); assert.equal(R({ 0: 12, 1: 5 }, { 0: 17 }).kafle.length, 3);
  assert.deepEqual(R({ 0: 12, 1: 5 }, { 0: 17 }).kafle[2], { n: '12', j: 'km', et: 'najlepszy tydzień', pod: '7–13 gru · z ostatnich 26 tyg.' });
  /* okno bazy inne niż 26 i 12: podpis mówi prawdę o długości listy; śmieci na liście nie przeszkadzają */
  const w = odpowiedz(null, { 0: 12, 1: 5 }, { 0: 17, 1: 40 }); w.tygodnie = w.tygodnie.slice(-8).concat([null, { od: 'śmieć', km: 900 }, { od: '2026-12-14', km: null }]); w.miesiace = w.miesiace.slice(-3);
  r = goly(F.model(w).rekordy); assert.equal(r.kafle[2].pod, '7–13 gru · z ostatnich 11 tyg.'); assert.equal(r.kafle[3].pod, 'lis 2026 · z ostatnich 3 mies.');
  for (const zla of [undefined, null, 'x', 7]) { const z = odpowiedz(); z.tygodnie = zla; z.miesiace = zla; assert.equal(F.model(z).rekordy.kafle.length, 2, String(zla)); }
});

test('(3) rysunek: wiersz zwinięty z liczbą, kafle w rozwinięciu; bez rekordów i bez kilometrów wiersza nie ma', async () => {
  const forma = { ctl: 50, atl: 55, tsb: -5, ctl30: 44, logow: 30, bezCzasu: 0, wykres: true, tygodnie: [{ trimp: 100 }], zegarek: null };
  const wejscie = (s, stat) => ({ doc: s.doc, athleteId: 'A', pamiec: s.pamiec, teraz: Date.UTC(2026, 11, 8, 6, 40),
    sb: { rpc: () => (stat === 'blad' ? Promise.resolve({ data: null, error: { message: 'x' } }) : Promise.resolve({ data: stat, error: null })) }, forma: () => Promise.resolve(forma) });
  const s = swiat(); assert.equal(await s.F.zaladuj(wejscie(s, odpowiedz(null, { 0: 18.2, 3: 61.44 }, { 0: 64.3, 1: 157.2 }))), 'ok');
  const w = s.$('fz-w-rekordy'), n = s.$('fz-n-rekordy'), c = s.$('fz-c-rekordy'), box = s.$('fz-rekordy-kafle');
  assert.equal(w.hidden, false); assert.equal(s.$('fz-l-rekordy').textContent, '32,1 km · seria 14 tyg.');
  assert.equal(n.getAttribute('aria-expanded'), 'false', 'wiersz jest zwinięty'); assert.equal(c.hidden, true);
  assert.deepEqual(box.children.map((k) => k.className), ['fz-kaf', 'fz-kaf', 'fz-kaf', 'fz-kaf']);
  const k0 = box.children[0]; assert.deepEqual(k0.children.map((e) => e.tagName + '.' + e.className + ':' + e.textContent), ['B.:32,1 km', 'SPAN.:najdłuższy bieg', 'SPAN.fz-rek-pod:18 paź 2026 · 3 h 0 min']);
  assert.equal(k0.children[0]._t, '32,1', 'liczba bez jednostki'); assert.equal(k0.children[0].children[0].tagName, 'SMALL'); assert.equal(k0.children[0].children[0].textContent, ' km');
  assert.equal(box.children[1].textContent, '14 tygodniseria z rzędutygodnie z biegiem'); assert.equal(box.children[2].textContent, '61,4 kmnajlepszy tydzień16–22 lis · z ostatnich 26 tyg.');
  /* rozwinięcie: jeden wiersz naraz */
  assert.equal(s.F.przelacz(s.doc, 'rekordy'), 'rekordy'); assert.equal(n.getAttribute('aria-expanded'), 'true'); assert.equal(c.hidden, false); assert.equal(s.$('fz-c-forma').hidden, true);
  assert.equal(s.F.przelacz(s.doc, 'forma'), 'forma'); assert.equal(c.hidden, true); s.F.przelacz(s.doc, 'rekordy');
  /* kafel bez podpisu nie dostaje pustej linii */
  s.F.rekordy(s.doc, { skrot: 'x', kafle: [{ n: '7,3', j: 'km', et: 'najdłuższy bieg', pod: '' }] }); assert.equal(box.children.length, 1, 'stare kafle znikają'); assert.equal(box.children[0].children.length, 2); assert.equal(s.$('fz-l-rekordy').textContent, 'x');
  /* drugie wczytanie bez rekordów: wiersz znika, zwija się i nie zostawia starych kafli ani liczby */
  assert.equal(n.getAttribute('aria-expanded'), 'true');
  await s.F.zaladuj(wejscie(s, odpowiedz({ najdluzszy_bieg: null, seria_tygodni: 1 })));
  assert.equal(w.hidden, true); assert.equal(box.children.length, 0); assert.equal(s.$('fz-l-rekordy').textContent, ''); assert.equal(n.getAttribute('aria-expanded'), 'false'); assert.equal(c.hidden, true);
  await s.F.zaladuj(wejscie(s, odpowiedz())); assert.equal(w.hidden, false); assert.equal(box.children.length, 2);
  /* padły kilometry: rekordów nie ma skąd wziąć, forma dalej działa */
  const p = swiat(); await p.F.zaladuj(wejscie(p, odpowiedz())); assert.equal(p.$('fz-w-rekordy').hidden, false);
  /* bez zapamiętanego stanu, żeby błąd bazy nie został przykryty kopią z pamięci */
  for (let i = p.pamiec.length - 1; i >= 0; i--) p.pamiec.removeItem(p.pamiec.key(i));
  await p.F.zaladuj(wejscie(p, 'blad')); assert.equal(p.$('fz-w-rekordy').hidden, true); assert.equal(p.$('fz-rekordy-kafle').children.length, 0);
  for (const zle of [null, undefined, {}, { skrot: 'x' }, { skrot: 'x', kafle: 'y' }, { skrot: 'x', kafle: [] }]) { p.F.rekordy(p.doc, { skrot: 's', kafle: [NB] }); if (p.$('fz-n-rekordy').getAttribute('aria-expanded') !== 'true') p.F.przelacz(p.doc, 'rekordy'); assert.equal(p.$('fz-c-rekordy').hidden, false);
    p.F.rekordy(p.doc, zle); assert.equal(p.$('fz-w-rekordy').hidden, true, JSON.stringify(zle)); assert.equal(p.$('fz-l-rekordy').textContent, '');
    assert.equal(p.$('fz-c-rekordy').hidden, true, 'znikający wiersz zwija też treść'); assert.equal(p.$('fz-n-rekordy').getAttribute('aria-expanded'), 'false'); }
  /* strona bez wiersza (starsza kopia z pamięci podręcznej): bez wyjątku */
  const bez = swiat(['forma']); assert.equal(await bez.F.zaladuj(wejscie(bez, odpowiedz())), 'ok'); bez.F.rekordy(bez.doc, { skrot: 's', kafle: [NB] });
});

test('(4) strona: wiersz po „Obciążeniu”, przed „Predykcjami”, domyślnie schowany i zwinięty; moduł nie czyta treningów', () => {
  const wiersz = '<div class="fz-w" id="fz-w-rekordy" hidden><button type="button" class="fz-wn" id="fz-n-rekordy" aria-expanded="false" aria-controls="fz-c-rekordy"><b>Twoje rekordy</b><em id="fz-l-rekordy"></em><i aria-hidden="true"></i></button><div class="fz-wc" id="fz-c-rekordy" hidden><div class="fz-rek-gl" id="fz-rekordy-gl" hidden></div><div class="fz-rekordy" id="fz-rekordy-kafle"></div></div></div>';
  assert.equal(STRONA.split(wiersz).length - 1, 1);
  const kolej = ['fz-w-forma', 'fz-w-trend', 'fz-w-obciazenie', 'fz-w-rekordy', 'fz-w-predykcje', 'fz-w-wiecej', 'fz-w-porownaj'].map((id) => STRONA.indexOf('id="' + id + '"'));
  assert.ok(kolej.every((p, i) => p > 0 && (i === 0 || p > kolej[i - 1])), 'kolejność wierszy: ' + kolej.join(','));
  assert.match(STRONA, /\.fz-rekordy\{display:grid;grid-template-columns:1fr 1fr;/); assert.match(STRONA, /\.fz-rekordy \.fz-kaf span\.fz-rek-pod\{white-space:normal;/, 'podpis kafla może się zawinąć na 320 px');
  assert.match(MODUL, /var WIERSZE = \["forma", "trend", "obciazenie", "rekordy", "start", "predykcje", "wiecej", "porownaj"\];/);
  assert.match(MODUL, /var SERIA_MIN = 2;/); assert.match(MODUL, /var OKRESY_REKORDU = 2;/);
  assert.doesNotMatch(MODUL, /training_logs|distance_km|\.from\(/, 'rekordy z odpowiedzi bazy, nie z treningów');
  const t0 = czytaj('tests/blizna-551-forma-rekordy.test.js');
  assert.doesNotMatch(t0, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i); assert.doesNotMatch(t0, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
});
