/* BLIZNA 549 (Filip 8.12.2026, runda 2 zakładki Forma, paczka 4): „Ten tydzień” z punktem odniesienia.
   Co było źle: kilometry tygodnia stały bez planu, trzy kafle (miesiąc, rok, od początku) nie dawały porównania miesiąca z niczym,
   a „od początku” u konta założonego w tym roku powtarzało kafel roku. Jednostka w kaflach wychodziła wersalikami („KM”).
   Zasady, których pilnuje ten plik:
   1) kafle to bieżący miesiąc, poprzedni miesiąc i rok; poprzedni miesiąc pochodzi z listy miesięcy bazy, także przez granicę roku;
   2) „od początku” jest małą linią i tylko wtedy, gdy różni się od kafla roku;
   3) „w planie: N km” pokazuje kilometry z planu policzone przez ekran Dziś, tylko dla tego samego tygodnia i tylko gdy plan ma kilometry;
   4) jednostka „km” w kaflach jest osobnym, małym napisem;
   5) brak planu, błąd odczytu planu albo stary plan nie zatrzymują zakładki i nie zostawiają linii. */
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
function swiat() {
  const root = new El('body');
  const dodaj = (rodzic, tag, id) => { const e = new El(tag); e.id = id; rodzic.appendChild(e); return e; };
  ['fz-pasek', 'fz-forma-karta', 'fz-gora', 'fz-reszta'].forEach((id) => dodaj(root, 'div', id));
  const lista = dodaj(root.children[3], 'div', 'fz-lista'); dodaj(lista, 'div', 'fz-lista-blad');
  const doc = { createElement: (t) => new El(t), createTextNode: (t) => { const e = new El('#text'); e._t = String(t); return e; }, getElementById: (id) => szukaj(root, (e) => e.id === id, [])[0] || null };
  const dane = {}, pamiec = { get length() { return Object.keys(dane).length; }, key: (i) => Object.keys(dane)[i] || null, getItem: (k) => (k in dane ? dane[k] : null), setItem: (k, v) => { dane[k] = String(v); }, removeItem: (k) => { delete dane[k]; } };
  const g = vm.createContext({ document: doc, localStorage: pamiec, navigator: { onLine: true }, console });
  vm.runInContext(MODUL, g, { filename: 'js/forma-zakladka.mjs' });
  const klasa = (k) => szukaj(root, (e) => (' ' + e.className + ' ').includes(' ' + k + ' '), []);
  return { F: g.BM_FORMA_ZAKLADKA, doc, $: doc.getElementById, pamiec, klasa };
}
const okres = (od, km, n) => ({ od, treningi: n, liczba: n, km, czas_s: n * 3000, inne_liczba: 0, inne_km: 0 });
/* odpowiedź bazy na dany dzień: tydzień od poniedziałku `pon`, 12 miesięcy kończących się bieżącym (i-ty od końca ma 100 + i km) */
function odpowiedz(dzis, pon, zm) {
  const [r, m] = dzis.split('-').map(Number), miesiace = [];
  for (let i = 11; i >= 0; i--) miesiace.push(okres(new Date(Date.UTC(r, m - 1 - i, 1)).toISOString().slice(0, 10), i === 0 ? 64.3 : 100 + i, 10));
  return Object.assign({ dzis, tydzien: okres(pon, 18.24, 2), poprzedni_tydzien: okres('2000-01-03', 46.4, 4), miesiac: okres(dzis.slice(0, 8) + '01', 64.3, 6), rok: okres(r + '-01-01', 2105.4, 212),
    calosc: okres('2023-03-04', 3945.2, 480), tygodnie: [], miesiace, lata: [] }, zm || {});
}
const GRUDZIEN = () => odpowiedz('2026-12-08', '2026-12-07');
const goly = (x) => JSON.parse(JSON.stringify(x));

test('(1) kafle: bieżący miesiąc, poprzedni miesiąc z listy bazy (także przez granicę roku) i rok; brak miesiąca na liście to „brak danych”', () => {
  const F = swiat().F;
  let m = F.model(GRUDZIEN());
  assert.deepEqual(goly(m.kafle), [{ et: 'grudzień', v: '64,3 km', n: '64,3', brak: false }, { et: 'listopad', v: '101 km', n: '101', brak: false }, { et: 'rok 2026', v: '2105 km', n: '2105', brak: false }]);
  m = F.model(odpowiedz('2027-01-05', '2027-01-04'));
  assert.deepEqual(goly(m.kafle).map((k) => k.et + ' ' + k.v), ['styczeń 64,3 km', 'grudzień 101 km', 'rok 2027 2105 km'], 'styczeń: poprzedni miesiąc to grudzień poprzedniego roku');
  m = F.model(odpowiedz('2026-03-31', '2026-03-30'));
  assert.deepEqual(goly(m.kafle).map((k) => k.et), ['marzec', 'luty', 'rok 2026'], 'ostatni dzień marca: poprzedni miesiąc to luty, nie marzec');
  /* lista bez poprzedniego miesiąca albo z samym bieżącym: kafel uczciwie mówi „brak danych”, nie bierze innego miesiąca */
  const w = GRUDZIEN(); w.miesiace = w.miesiace.filter((x) => x.od !== '2026-11-01'); m = F.model(w);
  assert.deepEqual(goly(m.kafle[1]), { et: 'listopad', v: 'brak danych', n: '', brak: true });
  for (const zla of [undefined, null, [], 'x', [null, {}, { od: 'śmieć', km: 5 }]]) { const z = GRUDZIEN(); z.miesiace = zla; assert.equal(F.model(z).kafle[1].brak, true, String(zla)); }
  /* poprzedni miesiąc bez biegów to zero, nie brak */
  const zero = GRUDZIEN(); zero.miesiace[10].km = 0; assert.equal(F.model(zero).kafle[1].v, '0 km'); assert.equal(F.model(zero).kafle[1].brak, false);
  const nul = GRUDZIEN(); nul.miesiace[10].km = null; assert.equal(F.model(nul).kafle[1].brak, true);
  /* bez dnia bieżącego miesiąca podpisy są ogólne i nic nie jest zgadywane */
  const bez = GRUDZIEN(); bez.miesiac = null; bez.dzis = null; bez.tydzien = null; m = F.model(bez);
  assert.deepEqual(goly(m.kafle).map((k) => k.et + '|' + k.brak), ['ten miesiąc|true', 'poprzedni miesiąc|true', 'ten rok|false']);
});

test('(2) „od początku”: mała linia tylko wtedy, gdy mówi coś innego niż kafel roku', () => {
  const F = swiat().F;
  assert.equal(F.model(GRUDZIEN()).calosc, 'od początku: 3945 km');
  const nowe = GRUDZIEN(); nowe.calosc = okres('2026-02-01', 2105.4, 212); assert.equal(F.model(nowe).calosc, '', 'konto z tego roku: linia powtarzałaby kafel');
  const prawie = GRUDZIEN(); prawie.calosc = okres('2025-12-30', 2105.44, 213); assert.equal(F.model(prawie).calosc, '', 'różnica niewidoczna po zaokrągleniu też nie daje linii');
  const wiecej = GRUDZIEN(); wiecej.calosc = okres('2025-12-30', 2106.4, 213); assert.equal(F.model(wiecej).calosc, 'od początku: 2106 km');
  for (const pole of ['calosc', 'rok']) { const b = GRUDZIEN(); b[pole] = okres('2026-01-01', null, 0); assert.equal(F.model(b).calosc, '', 'brak liczby w ' + pole); }
});

test('(3) „w planie”: kilometry z planu tylko dla tego samego tygodnia i tylko gdy plan ma kilometry', () => {
  const F = swiat().F, w = GRUDZIEN();
  assert.equal(F.model(w, { od: '2026-12-07', km: 42 }).plan, 'w planie: 42 km'); assert.equal(F.model(w, { od: '2026-12-07', km: 41.26 }).plan, 'w planie: 41,3 km'); assert.equal(F.model(w, { od: '2026-12-07', km: '36.5' }).plan, 'w planie: 36,5 km');
  assert.equal(F.model(w, { od: '2026-11-30', km: 42 }).plan, '', 'plan z poprzedniego tygodnia (ekran Dziś otwarty przed północą w niedzielę)');
  assert.equal(F.model(w, { od: '2026-12-14', km: 42 }).plan, '');
  for (const zly of [undefined, null, 'x', 7, {}, { od: '2026-12-07' }, { od: '2026-12-07', km: 0 }, { od: '2026-12-07', km: -3 }, { od: '2026-12-07', km: null }, { od: '2026-12-07', km: 'dużo' }, { od: null, km: 42 }, { km: 42 }])
    assert.equal(F.model(w, zly).plan, '', JSON.stringify(zly));
  const bezTyg = GRUDZIEN(); bezTyg.tydzien = null; assert.equal(F.model(bezTyg, { od: '2026-12-07', km: 42 }).plan, '', 'bez tygodnia z bazy nie ma do czego przyłożyć planu');
  assert.equal(F.model(w).plan, '', 'model bez planu działa jak dotąd');
});

test('(4) rysunek i wczytanie: linia planu nad szczegółami, „km” małym napisem, „od początku” pod kaflami; błąd planu nie zatrzymuje zakładki', async () => {
  const forma = { ctl: 50, atl: 55, tsb: -5, ctl30: 44, logow: 30, bezCzasu: 0, wykres: true, tygodnie: [{ trimp: 100 }], zegarek: null };
  const wejscie = (s, stat, plan, f) => ({ doc: s.doc, athleteId: 'A', pamiec: s.pamiec, teraz: Date.UTC(2026, 11, 8, 6, 40), planTygodnia: plan,
    sb: { rpc: () => (stat === 'blad' ? Promise.resolve({ data: null, error: { message: 'x' } }) : Promise.resolve({ data: stat, error: null })) }, forma: () => Promise.resolve(f || forma) });
  let s = swiat(); assert.equal(await s.F.zaladuj(wejscie(s, GRUDZIEN(), () => ({ od: '2026-12-07', km: 42 }))), 'ok');
  const bok = s.klasa('fz-bok')[0]; assert.deepEqual(bok.children.map((e) => e.textContent), ['w planie: 42 km', '2 biegi · 1 h 40 min', 'poprzedni tydzień: 46,4 km']); assert.equal(bok.children[0].className, 'fz-wplanie');
  const kafle = s.klasa('fz-kaf'); assert.equal(kafle.length, 3);
  for (const k of kafle) { const b = k.children[0], mala = b.children[0]; assert.equal(mala.tagName, 'SMALL'); assert.equal(mala.textContent, ' km'); assert.match(b._t, /^[0-9 ,]+$/, 'w liczbie nie ma jednostki: ' + b._t); }
  assert.deepEqual(kafle.map((k) => k.textContent), ['64,3 kmgrudzień', '101 kmlistopad', '2105 kmrok 2026']);
  assert.deepEqual(s.klasa('fz-calosc').map((e) => e.textContent), ['od początku: 3945 km']);
  const karta = s.$('fz-gora').children[0]; assert.equal(karta.children[karta.children.length - 1].className, 'fz-calosc', '„od początku” pod kaflami'); assert.equal(karta.children[karta.children.length - 2].className, 'fz-trzy');
  /* kafel bez danych: napis bez dopisanej jednostki */
  const brak = GRUDZIEN(); brak.miesiace = []; s = swiat(); await s.F.zaladuj(wejscie(s, brak));
  const pusty = s.klasa('fz-kaf')[1].children[0]; assert.equal(pusty.textContent, 'brak danych'); assert.equal(pusty.children.length, 0); assert.equal(s.klasa('fz-wplanie').length, 0, 'bez funkcji planu linii nie ma');
  /* plan nieznany, z innego tygodnia, rzucający: zakładka działa, linii nie ma */
  for (const [opis, plan] of [['null', () => null], ['inny tydzień', () => ({ od: '2026-11-30', km: 42 })], ['rzuca', () => { throw new Error('x'); }], ['zero', () => ({ od: '2026-12-07', km: 0 })]]) {
    s = swiat(); assert.equal(await s.F.zaladuj(wejscie(s, GRUDZIEN(), plan)), 'ok', opis); assert.equal(s.klasa('fz-wplanie').length, 0, opis); assert.equal(s.klasa('fz-kaf').length, 3, opis);
  }
  /* konto z tego roku: bez linii „od początku” */
  const nowe = GRUDZIEN(); nowe.calosc = okres('2026-02-01', 2105.4, 212); s = swiat(); await s.F.zaladuj(wejscie(s, nowe)); assert.equal(s.klasa('fz-calosc').length, 0);
  /* stan z pamięci (bez sieci): plan z ekranu Dziś nadal przykładany do tygodnia z zapisu */
  s = swiat(); await s.F.zaladuj(wejscie(s, GRUDZIEN())); assert.equal(await s.F.zaladuj(wejscie(s, 'blad', () => ({ od: '2026-12-07', km: 42 }), { blad: true })), 'stan');
  assert.deepEqual(s.klasa('fz-wplanie').map((e) => e.textContent), ['w planie: 42 km']);
});

test('(5) zawodnik.html: plan tygodnia z ekranu Dziś, bez własnego liczenia; wygląd jednostki i linii „od początku”', () => {
  const a = STRONA.indexOf('window.loadFormaSection = async function() {'), wej = STRONA.slice(a, STRONA.indexOf('\n};\n', a));
  assert.equal(wej.split("    planTygodnia: function() { var t = window.BM_DZIS && window.BM_DZIS.tydzien ? window.BM_DZIS.tydzien() : null; return t ? { od: t.od, km: t.planKm } : null; },\n").length, 2);
  assert.doesNotMatch(wej, /\.from\(|distance_km|isRunType/, 'wejście zakładki nie pobiera planu i nie liczy kilometrów samo');
  const dzis = czytaj('js/dzis-nowy.mjs');
  assert.match(dzis, /tydzien: function \(\) \{ return dane\.tydzien; \}/, 'ekran Dziś oddaje policzony tydzień'); assert.match(dzis, /o = \{ od: z\.od, do: z\.do, km: 0, kmInne: 0, planKm: 0,/, 'wynik niesie początek tygodnia i kilometry z planu');
  /* uruchomienie linii na atrapach */
  const m = /    planTygodnia: (function\(\) \{[^\n]*\}),\n/.exec(wej), uruchom = (BM_DZIS) => vm.runInNewContext('(' + m[1] + ')()', { window: { BM_DZIS } });
  assert.deepEqual(goly(uruchom({ tydzien: () => ({ od: '2026-12-07', planKm: 42, km: 18 }) })), { od: '2026-12-07', km: 42 });
  assert.equal(uruchom({ tydzien: () => null }), null); assert.equal(uruchom(undefined), null); assert.equal(uruchom({}), null);
  const sek = STRONA.slice(STRONA.indexOf('<div id="section-forma"'));
  assert.match(sek, /\.fz-kaf b small\{font:500 11px\/1 DM Sans,sans-serif;[^}]*letter-spacing:0;\}/, 'jednostka krojem z małymi literami'); assert.match(sek, /\.fz-calosc\{[^}]*text-align:center;/); assert.match(sek, /\.fz-wplanie\{color:#fff;\}/);
  const t = czytaj('tests/blizna-549-forma-tydzien-plan.test.js');
  assert.doesNotMatch(t, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i); assert.doesNotMatch(t, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
});
