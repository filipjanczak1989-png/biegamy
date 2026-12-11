/* BLIZNA 543 (Filip 8.12.2026): zakładka Forma w wariancie B i jej stany.
   Zasady, których pilnuje ten plik:
   1) kilometry i sumy pochodzą z funkcji bazy forma_statystyki, forma (TSB, CTL, ATL) z renderFormaForAthlete, która liczy ją przez window.formaSeria;
      zakładka niczego nie sumuje z wpisów i nie ma własnej pętli formy;
   2) null w polu to „brak danych”, nie zero; zero z bazy zostaje zerem; poprzedni tydzień to zwykła liczba, bez procentów;
   3) rozwinięty naraz jeden wiersz; „Forma teraz” dopiero od progu danych, pod progiem jedno zdanie, ile brakuje;
   4) bloki bez danych (zegarek, strefy tętna, kalorie) są usuwane z DOM, nie chowane;
   5) stany: nowe konto (jedna karta z przyciskiem zapisu), wpisy bez czasu (zdanie i „Uzupełnij”), brak sieci (ostatni zapisany stan z „stan z ...”),
      błąd (komunikat i „Spróbuj ponownie”; gdy padł jeden blok, komunikat tylko w nim);
   6) brak Chart.js (bez sieci) nie zrywa formy: funkcja oddaje wynik z `wykres: false`;
   7) martwa tarcza i ozdobna krzywa banera zdjęte; tekst z danych wchodzi do strony tylko przez textContent.
   Wygląd i dotyk na 320 i 360 px sprawdza próba w prawdziwej przeglądarce (poza repo), nie ten plik. */
'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { zaladujSb, stabilnyDom } = require('./_srodowisko.js');

const KORZEN = path.join(__dirname, '..');
const SB = 'sb' + '.js';
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MODUL = czytaj('js/forma-zakladka.mjs');
const STRONA = czytaj('zawodnik.html');
const WIERSZE = ['forma', 'trend', 'obciazenie', 'predykcje', 'wiecej', 'porownaj'];

/* ── atrapa DOM: tyle, ile używa moduł; innerHTML rzuca błąd ── */
class El {
  constructor(tag) { this.tagName = String(tag).toUpperCase(); this.children = []; this.parentNode = null; this.style = {}; this.attrs = {}; this.className = ''; this.hidden = false; this._t = ''; this.id = ''; this.ls = {}; }
  appendChild(c) { if (c.fragment) { c.children.slice().forEach((x) => this.appendChild(x)); return c; } if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.push(c); return c; }
  insertBefore(c, ref) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; const i = ref ? this.children.indexOf(ref) : -1; if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); return c; }
  removeChild(c) { const i = this.children.indexOf(c); if (i < 0) throw new Error('removeChild: nie dziecko'); this.children.splice(i, 1); c.parentNode = null; return c; }
  get firstChild() { return this.children[0] || null; }
  set textContent(v) { this.children.forEach((c) => { c.parentNode = null; }); this.children = []; this._t = String(v); }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join(''); }
  set innerHTML(v) { throw new Error('innerHTML w zakładce Forma: ' + String(v).slice(0, 40)); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  addEventListener(t, f) { (this.ls[t] = this.ls[t] || []).push(f); }
  contains(x) { for (; x; x = x.parentNode) if (x === this) return true; return false; }
  closest(sel) { for (let x = this; x; x = x.parentNode) if (sel === '.fz-wn' && (' ' + x.className + ' ').includes(' fz-wn ')) return x; return null; }
  querySelectorAll() { return []; }
  cloneNode() { const k = new El(this.tagName); k.fragment = this.fragment; k.className = this.className; k.id = this.id; k.hidden = this.hidden; k._t = this._t; k.style = { ...this.style }; k.attrs = { ...this.attrs }; this.children.forEach((c) => k.appendChild(c.cloneNode())); return k; }
  click() { for (let x = this; x; x = x.parentNode) (x.ls.click || []).forEach((f) => f({ target: this })); if (this.onclick) this.onclick(); }
}
function szukaj(e, f, out) { if (f(e)) out.push(e); e.children.forEach((c) => szukaj(c, f, out)); return out; }
function swiat(opcje) {
  const o = opcje || {}, root = new El('body');
  const dodaj = (rodzic, tag, id, klasa) => { const e = new El(tag); e.id = id || ''; e.className = klasa || ''; rodzic.appendChild(e); return e; };
  const pasek = dodaj(root, 'div', 'fz-pasek'); pasek.hidden = true;
  dodaj(root, 'div', 'fz-gora');
  const reszta = dodaj(root, 'div', 'fz-reszta');
  const karta = dodaj(reszta, 'div', 'forma-km-longterm-card'); karta.style.display = 'none';
  ['km-lt-btn-week', 'km-lt-btn-month', 'km-lt-btn-year', 'forma-km-longterm', 'forma-km-longterm-sum'].forEach((id) => dodaj(karta, 'div', id));
  const lista = dodaj(reszta, 'div', 'fz-lista');
  dodaj(lista, 'div', 'fz-lista-blad').hidden = true;
  WIERSZE.forEach((k) => {
    const w = dodaj(lista, 'div', 'fz-w-' + k, 'fz-w'), n = dodaj(w, 'button', 'fz-n-' + k, 'fz-wn'); n.setAttribute('aria-expanded', 'false');
    dodaj(n, 'b', ''); dodaj(n, 'em', 'fz-l-' + k); const c = dodaj(w, 'div', 'fz-c-' + k, 'fz-wc'); c.hidden = true;
    if (k === 'forma') dodaj(c, 'div', 'fz-forma-kafle'); if (k === 'trend') dodaj(c, 'div', 'fz-trend-wykres'); if (k === 'obciazenie') dodaj(c, 'div', 'fz-obc-slupki');
    if (k === 'predykcje') w.hidden = true;
  });
  const wz = dodaj(root, 'template', 'fz-wiecej-wzor'); wz.content = new El('#fragment'); wz.content.fragment = true;
  [['kalendarz', 'forma-heatmap-k', false, ''], ['zegarek', 'forma-watch-acts', true, 'none'], ['tętno', 'forma-hrzones', true, 'none'], ['kalorie', 'forma-kcal-card', true, ''], ['rodzaje', 'forma-types-k', false, '']].forEach(([nazwa, id, gdy, disp]) => {
    const b = new El('div'); b.id = id; b.setAttribute('data-fz-nazwa', nazwa); if (gdy) b.setAttribute('data-fz-gdy-dane', ''); if (disp) b.style.display = disp; wz.content.appendChild(b);
  });
  const doc = {
    createElement: (t) => new El(t), createTextNode: (t) => { const e = new El('#text'); e._t = String(t); return e; },
    getElementById: (id) => szukaj(root, (e) => e.id === id, [])[0] || null,
  };
  const pamiecDane = {}, rysunki = [];
  const pamiec = { getItem: (k) => (k in pamiecDane ? pamiecDane[k] : null), setItem: (k, v) => { if (o.pamiecPelna) throw new Error('pełna'); pamiecDane[k] = String(v); } };
  const g = vm.createContext({ document: doc, localStorage: pamiec, navigator: { onLine: true }, BM_KARTA_KM: { rysuj: (box, sum, dane, tryb) => rysunki.push({ box: box.id, sum: sum.id, dane, tryb }) }, console });
  vm.runInContext(MODUL, g, { filename: 'js/forma-zakladka.mjs' });
  const $ = doc.getElementById;
  return { g, F: g.BM_FORMA_ZAKLADKA, doc, $, root, pamiec, pamiecDane, rysunki,
    klasa: (k) => szukaj(root, (e) => (' ' + e.className + ' ').includes(' ' + k + ' '), []),
    otwarte: () => WIERSZE.filter((k) => $('fz-n-' + k).getAttribute('aria-expanded') === 'true') };
}
const goly = (x) => JSON.parse(JSON.stringify(x));
const chwila = (ms) => new Promise((r) => setTimeout(r, ms || 5));

/* ── odpowiedź bazy w kształcie kontraktu 533; `prywatne` rzuca błąd przy odczycie (zakładka go nie potrzebuje) ── */
const okres = (od, km, liczba, inne, czas) => ({ od, treningi: (liczba || 0) + (inne || 0), liczba, km, czas_s: czas === undefined ? null : czas, czas_liczba: czas ? liczba : 0, przewyzszenie_m: null, przewyzszenie_liczba: 0, inne_liczba: inne || 0, inne_km: 0 });
function odpowiedz(zm) {
  const pon = Date.UTC(2026, 11, 7), tygodnie = [], miesiace = [];
  for (let i = 25; i >= 0; i--) tygodnie.push(okres(new Date(pon - i * 7 * 864e5).toISOString().slice(0, 10), i === 0 ? 18.24 : 30 + i, 4, 0));
  for (let i = 11; i >= 0; i--) miesiace.push(okres(new Date(Date.UTC(2026, 11 - i, 1)).toISOString().slice(0, 10), 100 + i, 12, 1));
  const w = { poziom: 'pelny', dzis: '2026-12-08', tydzien: okres('2026-12-07', 18.24, 2, 1, 6120), poprzedni_tydzien: okres('2026-11-30', 46.4, 4, 0, 14000),
    miesiac: okres('2026-12-01', 64.3, 6, 2), rok: okres('2026-01-01', 2105.4, 212, 14), calosc: okres('2023-03-04', 3945.2, 480, 40),
    tygodnie, miesiace, lata: [okres('2025-01-01', 1500.6, 150, 3), okres('2026-01-01', 2105.4, 212, 14)], seria_tygodni: 17, najdluzszy_bieg: null };
  Object.assign(w, zm || {});
  Object.defineProperty(w, 'prywatne', { enumerable: true, get() { throw new Error('zakładka czyta pole prywatne'); } });
  return w;
}
const forma = (zm) => Object.assign({ ctl: 52.4, atl: 58.1, tsb: -5.7, ctl30: 44.2, ctlStart: 38.6, logow: 40, bezCzasu: 0, bezCzasuId: null, wykres: true,
  tygodnie: [410, 455, 300, 520, 560, 380, 540, 210].map((trimp) => ({ trimp })), zegarek: Promise.resolve() }, zm || {});
const strefa = (tsb) => (tsb >= 15 ? 'Wypoczęty' : tsb >= 5 ? 'Optimum' : tsb >= -10 ? 'Neutralna' : 'Obciążenie');
function wejscie(s, stat, f, wiecej) {
  const zapis = { modal: 0, edycja: [], poFormie: 0, predykcje: 0 };
  const o = { doc: s.doc, athleteId: 'konto', pamiec: s.pamiec, strefa, teraz: Date.UTC(2026, 11, 8, 6, 40),
    sb: { rpc: (n, p) => { zapis.rpc = [n, p]; if (stat === 'wyjatek') throw new Error('sieć'); return Promise.resolve(stat === 'blad' ? { data: null, error: { message: 'x' } } : { data: stat, error: null }); } },
    forma: () => { if (wiecej) wiecej(s); if (f === 'wyjatek') throw new Error('x'); return Promise.resolve(f); },
    poFormie: () => { zapis.poFormie++; }, predykcje: () => { zapis.predykcje++; }, zapisTreningu: () => { zapis.modal++; }, uzupelnij: (id) => { zapis.edycja.push(id); } };
  return { o, zapis };
}

test('(1) model: liczby pierwszego ekranu prosto z odpowiedzi bazy; poprzedni tydzień zwykłą liczbą, inne aktywności osobno, trzy kafle', () => {
  const s = swiat(), m = s.F.model(odpowiedz());
  assert.equal(m.naglowek, 'Ten tydzień · 7–13 grudnia'); assert.equal(m.km, '18,2'); assert.equal(m.kmBrak, false);
  assert.equal(m.szczegoly, '2 biegi · 1 h 42 min'); assert.equal(m.poprzedni, 'poprzedni tydzień: 46,4 km'); assert.doesNotMatch(m.poprzedni + m.szczegoly, /%/, 'bez procentów');
  assert.equal(m.inne, '+ 1 inna aktywność'); assert.equal(m.pusto, false);
  assert.deepEqual(goly(m.kafle), [{ et: 'grudzień', v: '64,3 km', n: '64,3', brak: false }, { et: 'listopad', v: '101 km', n: '101', brak: false }, { et: 'rok 2026', v: '2105 km', n: '2105', brak: false }]);
  assert.equal(s.F.model(odpowiedz({ tydzien: okres('2026-11-30', 5, 5, 3, 3540) })).naglowek, 'Ten tydzień · 30 lis–6 gru', 'tydzień na przełomie miesięcy');
  const o = s.F.model(odpowiedz({ tydzien: Object.assign(okres('2026-12-07', 120.4, 22, 5, 3600), { inne_km: 31.26 }) }));
  assert.equal(o.km, '120'); assert.equal(o.szczegoly, '22 biegi · 1 h 0 min'); assert.equal(o.inne, '+ 5 innych aktywności · 31,3 km');
  assert.equal(s.F.model(odpowiedz({ tydzien: okres('2026-12-07', 3, 1, 3, 1500) })).szczegoly, '1 bieg · 25 min');
  assert.equal(s.F.model(odpowiedz({ tydzien: okres('2026-12-07', 3, 12, 2, 1500) })).inne, '+ 2 inne aktywności');
  assert.equal(s.F.model(odpowiedz({ tydzien: okres('2026-12-07', 3, 5, 0, 1500) })).szczegoly, '5 biegów · 25 min');
  assert.equal(s.F.model(odpowiedz({ tydzien: okres('2026-12-07', 99.96, 13, 0, 0) })).szczegoly, '13 biegów', 'czas zero: nie ma czego pokazać');
});

test('(2) null w polu to „brak danych”, zero z bazy zostaje zerem; nowe konto rozpoznane po liczbie treningów, nie po km', () => {
  const s = swiat();
  const b = s.F.model(odpowiedz({ tydzien: okres('2026-12-07', null, null, 0), poprzedni_tydzien: okres('2026-11-30', null, 0, 0), miesiac: okres('2026-12-01', null, 0, 0) }));
  assert.equal(b.km, 'brak danych'); assert.equal(b.kmBrak, true); assert.equal(b.szczegoly, ''); assert.equal(b.poprzedni, '', 'brak liczby: wiersza nie ma, nie „0 km”');
  assert.equal(b.kafle[0].v, 'brak danych'); assert.equal(b.kafle[0].brak, true); assert.equal(b.inne, '');
  const z = s.F.model(odpowiedz({ tydzien: okres('2026-12-07', 0, 0, 0), poprzedni_tydzien: okres('2026-11-30', 0, 0, 0) }));
  assert.equal(z.km, '0'); assert.equal(z.kmBrak, false); assert.equal(z.szczegoly, '0 biegów'); assert.equal(z.poprzedni, 'poprzedni tydzień: 0 km'); assert.equal(z.pusto, false);
  assert.equal(s.F.model(odpowiedz({ calosc: okres(null, 0, 0, 0) })).pusto, true);
  assert.equal(s.F.model(odpowiedz({ calosc: Object.assign(okres('2026-12-01', 0, 0, 0), { treningi: 2 }) })).pusto, false, 'są treningi bez km: to nie jest nowe konto');
  assert.equal(s.F.model(odpowiedz({ calosc: null })).pusto, false, 'brak pola to nie „zero treningów”');
  for (const zle of [null, undefined, 'x', 7, []]) assert.equal(typeof s.F.model(zle).km, 'string', 'zła odpowiedź nie rzuca');
  assert.equal(s.F.model({ tydzien: { km: 3, liczba: true } }).szczegoly, '', 'wartość logiczna to nie liczba');
  assert.equal(s.F.model({ tydzien: { km: -3 } }).km, 'brak danych'); assert.equal(s.F.model({ tydzien: { km: '12.5' } }).km, '12,5'); assert.equal(s.F.model({ tydzien: { km: '' } }).km, 'brak danych');
});

test('(3) karta Kilometry: 12 ostatnich tygodni, 12 miesięcy i lata z bazy; rok osi miesięcy w podpisie sumy', () => {
  const s = swiat(), w = s.F.model(odpowiedz()).wykres;
  assert.equal(w.tygodnie.length, 12); assert.deepEqual(goly(w.tygodnie[11]), { lbl: '07.12', km: 18, okres: '7–13 gru' });
  assert.deepEqual(goly(w.tygodnie[10]), { lbl: '30.11', km: 31, okres: '30 lis–6 gru' }); assert.equal(w.tygodnie[0].lbl, '21.09', 'okno 12 tygodni kończy się na bieżącym');
  assert.equal(w.miesiace.length, 12); assert.deepEqual(goly(w.miesiace[11]), { lbl: 'gru', km: 100, okres: 'gru 2026' }); assert.equal(w.miesiace[0].okres, 'sty 2026');
  assert.equal(w.zakresMiesiecy, "sty – gru '26", 'oba końce w tym samym roku: rok raz');
  assert.deepEqual(goly(w.lata), [{ lbl: '2025', km: 1501, okres: '2025' }, { lbl: '2026', km: 2105, okres: '2026' }]);
  const mies = []; for (let i = 11; i >= 0; i--) mies.push(okres(new Date(Date.UTC(2026, 7 - i, 1)).toISOString().slice(0, 10), i === 3 ? null : 10, 1, 0));
  const m2 = s.F.model(odpowiedz({ miesiace: mies })).wykres;
  assert.equal(m2.zakresMiesiecy, "wrz '25 – sie '26"); assert.equal(m2.miesiace[8].km, 0, 'null rysuje się jako pusty słupek');
  assert.equal(s.F.model(odpowiedz({ tygodnie: 'x', miesiace: null, lata: undefined })).wykres.tygodnie.length, 0);
  s.F.daneKm(odpowiedz()); s.F.km('month', s.doc);
  assert.equal(s.rysunki.length, 1); assert.equal(s.rysunki[0].tryb, 'month'); assert.equal(s.rysunki[0].box, 'forma-km-longterm'); assert.equal(s.rysunki[0].sum, 'forma-km-longterm-sum');
  assert.equal(s.rysunki[0].dane.miesiace.length, 12); assert.equal(s.$('forma-km-longterm-card').style.display, 'block');
  assert.equal(s.$('km-lt-btn-month').getAttribute('aria-pressed'), 'true'); assert.equal(s.$('km-lt-btn-week').getAttribute('aria-pressed'), 'false'); assert.equal(s.$('km-lt-btn-year').getAttribute('aria-pressed'), 'false');
  assert.equal(s.$('km-lt-btn-month').style.background, 'var(--st-akcent)'); assert.equal(s.$('km-lt-btn-week').style.background, 'transparent');
  s.F.km(undefined, s.doc); assert.equal(s.rysunki[1].tryb, 'month', 'bez trybu zostaje ostatnio wybrany');
  s.F.daneKm(null); s.F.km('week', s.doc); assert.equal(s.$('forma-km-longterm-card').style.display, 'none', 'bez danych karty nie ma'); assert.equal(s.rysunki.length, 2);
});

test('(4) wiersze: gotowa liczba z wyniku formy; próg 5 treningów i zdanie, ile brakuje; zdanie o wpisach bez czasu', () => {
  const s = swiat(), W = (f) => s.F.wiersze(f, strefa);
  const w = W(forma());
  assert.equal(w.podProgiem, false); assert.equal(w.forma, 'neutralna · forma −6'); assert.equal(w.trend, 'kondycja 39 → 52'); assert.equal(w.obciazenie, 'ostatni tydzień 540 pkt');
  assert.deepEqual(goly(w.liczby), { forma: '−6', kondycja: '52', zmeczenie: '58' }); assert.equal(w.zdanieProgu, ''); assert.equal(w.zdanieBezCzasu, '');
  assert.equal(W(forma({ tsb: 12.2 })).forma, 'optimum · forma +12'); assert.equal(W(forma({ tsb: 0.2 })).forma, 'neutralna · forma 0'); assert.equal(W(forma({ ctlStart: 0 })).trend, 'kondycja 52'); assert.equal(W(forma({ ctlStart: undefined })).trend, 'kondycja 52', 'blizna-556: wiersz pokazuje kondycję z początku okna, nie sprzed miesiąca');
  assert.equal(W(forma({ wykres: false })).trend, 'bez internetu'); assert.equal(W(forma({ tygodnie: [] })).obciazenie, ''); assert.equal(s.F.wiersze(forma()).forma, 'forma −6', 'bez funkcji strefy sama liczba z podpisem');
  assert.equal(s.F.PROG_FORMY, 5);
  const p4 = W(forma({ logow: 4 })), p5 = W(forma({ logow: 5 })), p0 = W(forma({ logow: 0 })), p3 = W(forma({ logow: 3 }));
  assert.equal(p5.podProgiem, false); assert.equal(p4.podProgiem, true); assert.equal(p4.forma, 'za mało danych'); assert.equal(p4.trend, '');
  assert.equal(p4.zdanieProgu, 'Formę pokażemy po 5 treningach z ostatnich 90 dni. Masz 4, brakuje 1.');
  assert.equal(p3.zdanieProgu, 'Formę pokażemy po 5 treningach z ostatnich 90 dni. Masz 3, brakuje 2.');
  assert.equal(p0.zdanieProgu, 'Formę pokażemy po 5 treningach z ostatnich 90 dni. Brakuje 5.');
  assert.equal(W(forma({ bezCzasu: 1 })).zdanieBezCzasu, '1 wpis nie ma czasu trwania, więc nie liczy się do formy.');
  assert.equal(W(forma({ bezCzasu: 3 })).zdanieBezCzasu, '3 wpisy nie mają czasu trwania, więc nie liczą się do formy.');
  assert.equal(W(forma({ bezCzasu: 12 })).zdanieBezCzasu, '12 wpisów nie ma czasu trwania, więc nie liczą się do formy.');
  assert.equal(W({}).podProgiem, true); assert.equal(W(null).liczby, null); assert.equal(W(forma({ atl: NaN })).liczby, null);
  for (const zdanie of [w.forma, w.trend, w.obciazenie, p4.zdanieProgu]) assert.doesNotMatch(zdanie, /dobrze|źle|świetn|słab|brawo|uważaj|powinien/i, 'same liczby i nazwa strefy, bez ocen');
});

test('(5) wczytanie: jedno zapytanie do funkcji bazy, pierwszy ekran, karta km, wiersze, rozwinięta „Forma teraz”, zapis ostatniego stanu', async () => {
  const s = swiat(), { o, zapis } = wejscie(s, odpowiedz(), forma());
  assert.equal(await s.F.zaladuj(o), 'ok');
  assert.deepEqual(goly(zapis.rpc), ['forma_statystyki', { p_athlete_id: 'konto' }]);
  const gora = s.$('fz-gora').textContent;
  assert.equal(gora, 'Ten tydzień · 7–13 grudnia18,2 km2 biegi · 1 h 42 minpoprzedni tydzień: 46,4 km+ 1 inna aktywność64,3 kmgrudzień101 kmlistopad2105 kmrok 2026od początku: 3945 km');
  assert.equal(s.klasa('fz-kaf').length, 3); assert.equal(s.klasa('fz-brak').length, 0); assert.equal(s.rysunki.length, 1); assert.equal(s.rysunki[0].tryb, 'week'); assert.equal(s.rysunki[0].dane.tygodnie.length, 12);
  assert.equal(s.$('fz-l-forma').textContent, 'neutralna · forma −6'); assert.equal(s.$('fz-l-trend').textContent, 'kondycja 39 → 52'); assert.equal(s.$('fz-l-obciazenie').textContent, 'ostatni tydzień 540 pkt');
  assert.deepEqual(s.otwarte(), ['forma']); assert.equal(s.$('fz-c-forma').hidden, false); assert.equal(s.$('fz-forma-kafle').hidden, false);
  assert.equal(s.$('fz-pasek').hidden, true); assert.equal(s.$('fz-lista-blad').hidden, true); assert.equal(s.$('fz-reszta').hidden, false);
  assert.equal(zapis.poFormie, 1); assert.equal(zapis.predykcje, 1);
  assert.equal(s.klasa('fz-n-prog').length + s.klasa('fz-n-czas').length + s.klasa('fz-n-stan').length + s.klasa('fz-n-siec').length, 0);
  const stan = JSON.parse(s.pamiecDane['bm_forma_stan_konto']);
  assert.equal(stan.kiedy, '2026-12-08T06:40:00.000Z'); assert.equal(stan.w.tydzien.km, 18.24); assert.equal('prywatne' in stan.w, false, 'pole prywatne nie trafia do pamięci telefonu');
  assert.deepEqual(stan.f, { ctl: 52.4, atl: 58.1, tsb: -5.7, ctl30: 44.2, ctlStart: 38.6, logow: 40, bezCzasu: 0, tygodnie: [410, 455, 300, 520, 560, 380, 540, 210].map((trimp) => ({ trimp })) });
  /* null w polu na ekranie: „brak danych” z osobną klasą, bez jednostki */
  const sb = swiat(); await sb.F.zaladuj(wejscie(sb, odpowiedz({ tydzien: okres('2026-12-07', null, null, 0), rok: okres('2026-01-01', null, 0, 0) }), forma()).o);
  assert.equal(sb.klasa('fz-duza')[0].textContent, 'brak danych'); assert.equal(sb.klasa('fz-brak').length, 2); assert.equal(sb.klasa('fz-bok')[0].textContent, 'poprzedni tydzień: 46,4 km'); assert.equal(sb.klasa('fz-bok')[0].children.length, 1);
  const sp = swiat(); await sp.F.zaladuj(wejscie(sp, odpowiedz({ tydzien: okres('2026-12-07', null, null, 0), poprzedni_tydzien: okres('2026-11-30', null, 0, 0) }), forma()).o);
  assert.equal(sp.klasa('fz-bok')[0].children.length, 0, 'bez liczby nie ma pustego wiersza');
  const sd = swiat(); await sd.F.zaladuj(wejscie(sd, odpowiedz({ rok: okres('2026-01-01', 12345.6, 900, 0) }), forma()).o);
  assert.equal(sd.klasa('fz-dluga').length, 1, 'długa liczba dostaje mniejszą czcionkę'); assert.equal(sd.klasa('fz-dluga')[0].textContent, '12 346 km');
  /* drugie wejście nie zwija tego, co człowiek rozwinął */
  s.$('fz-n-trend').click(); assert.deepEqual(s.otwarte(), ['trend']);
  assert.equal(await s.F.zaladuj(o), 'ok'); assert.deepEqual(s.otwarte(), ['trend']); assert.equal(s.klasa('fz-kaf').length, 3, 'pierwszy ekran przerysowany, nie dopisany');
});

test('(6) rozwinięty naraz jeden wiersz; dotknięcie rozwiniętego go zwija', async () => {
  const s = swiat(), { o } = wejscie(s, odpowiedz(), forma());
  await s.F.zaladuj(o);
  for (const k of ['trend', 'obciazenie', 'wiecej', 'porownaj', 'forma']) {
    s.$('fz-n-' + k).click();
    assert.deepEqual(s.otwarte(), [k]); for (const x of WIERSZE) assert.equal(s.$('fz-c-' + x).hidden, x !== k, k + ' / ' + x);
  }
  s.$('fz-n-forma').click(); assert.deepEqual(s.otwarte(), []); for (const x of WIERSZE) assert.equal(s.$('fz-c-' + x).hidden, true);
  assert.equal(s.F.przelacz(s.doc, 'obciazenie'), 'obciazenie'); assert.equal(s.F.przelacz(s.doc, 'obciazenie'), null); assert.equal(s.F.przelacz(s.doc, 'nie-ma'), null);
  s.$('fz-n-forma').children[0].click(); assert.deepEqual(s.otwarte(), ['forma'], 'dotknięcie nazwy w środku przycisku też działa');
  await s.F.zaladuj(o); s.$('fz-n-trend').click(); assert.deepEqual(s.otwarte(), ['trend'], 'ponowne wejście nie podpina drugiego nasłuchu (dwa przełączenia zwinęłyby wiersz)');
});

test('(7) „Więcej”: bloki bez danych znikają z DOM (zegarek, strefy tętna, kalorie), także gdy odpowiedź przychodzi później; wzorzec wraca przy każdym wejściu', async () => {
  const s = swiat(); let pozniej;
  const { o } = wejscie(s, odpowiedz(), forma({ zegarek: new Promise((r) => { pozniej = r; }) }), (sw) => { sw.$('forma-kcal-card').style.display = 'none'; sw.$('forma-watch-acts').style.display = 'block'; sw.$('forma-hrzones').style.display = 'block'; });
  assert.equal(await s.F.zaladuj(o), 'ok');
  assert.equal(s.$('forma-kcal-card'), null, 'kalorie bez wagi: bloku nie ma w DOM'); assert.ok(s.$('forma-watch-acts')); assert.ok(s.$('forma-hrzones'));
  assert.equal(s.$('fz-l-wiecej').textContent, 'kalendarz, zegarek, tętno, rodzaje');
  s.$('forma-hrzones').style.display = 'none'; pozniej(); await chwila();
  assert.equal(s.$('forma-hrzones'), null, 'strefy tętna odpowiedziały pustką po chwili: blok usunięty'); assert.equal(s.$('fz-l-wiecej').textContent, 'kalendarz, zegarek, rodzaje');
  const s2 = swiat();
  await s2.F.zaladuj(wejscie(s2, odpowiedz(), forma()).o);
  assert.equal(s2.$('forma-watch-acts'), null); assert.equal(s2.$('forma-hrzones'), null); assert.ok(s2.$('forma-kcal-card')); assert.equal(s2.$('fz-l-wiecej').textContent, 'kalendarz, kalorie, rodzaje');
  assert.equal(s2.$('fz-c-wiecej').children.length, 3);
  await s2.F.zaladuj(wejscie(s2, odpowiedz(), forma(), (sw) => { sw.$('forma-watch-acts').style.display = 'block'; }).o);
  assert.ok(s2.$('forma-watch-acts'), 'po połączeniu zegarka blok wraca bez przeładowania strony'); assert.equal(s2.$('fz-c-wiecej').children.length, 4, 'bloki nie dublują się przy kolejnym wejściu');
  assert.equal(s2.$('fz-wiecej-wzor').content.children.length, 5, 'wzorzec zostaje nietknięty');
});

test('(8) nowe konto: jedna karta z przyciskiem zapisu treningu, bez kafli, wykresów i wierszy; nic nie trafia do pamięci', async () => {
  const s = swiat(), { o, zapis } = wejscie(s, odpowiedz({ calosc: okres(null, 0, 0, 0), tydzien: okres('2026-12-07', 0, 0, 0) }), forma({ logow: 0, tsb: 0, ctl: 0, atl: 0 }));
  assert.equal(await s.F.zaladuj(o), 'pusto');
  assert.equal(s.$('fz-reszta').hidden, true); assert.equal(s.klasa('fz-kaf').length, 0); assert.equal(s.rysunki.length, 0);
  assert.equal(s.$('fz-gora').children.length, 1); assert.equal(s.$('fz-gora').textContent, 'Tu pojawią się Twoje kilometry i forma.Wystarczy pierwszy trening. Formę pokażemy po 5 treningach.Zapisz trening');
  const b = s.klasa('fz-przycisk'); assert.equal(b.length, 1); b[0].click(); assert.equal(zapis.modal, 1);
  assert.equal(Object.keys(s.pamiecDane).length, 0); assert.equal(zapis.poFormie, 0);
  /* po pierwszym treningu zakładka wraca do zwykłego widoku */
  assert.equal(await s.F.zaladuj(wejscie(s, odpowiedz(), forma()).o), 'ok'); assert.equal(s.$('fz-reszta').hidden, false); assert.equal(s.klasa('fz-pusto').length, 0);
  assert.equal(await s.F.zaladuj(o), 'pusto'); assert.equal(s.$('fz-gora').children.length, 1, 'karta nowego konta zastępuje pierwszy ekran, nie dopisuje się'); assert.equal(s.klasa('fz-kaf').length, 0);
});

test('(9) pod progiem danych: jedno zdanie zamiast kafli formy; wpisy bez czasu: zdanie z „Uzupełnij”, które otwiera wpis', async () => {
  const s = swiat();
  assert.equal(await s.F.zaladuj(wejscie(s, odpowiedz(), forma({ logow: 3, bezCzasu: 2, bezCzasuId: 'wpis-9' })).o), 'ok');
  assert.equal(s.$('fz-forma-kafle').hidden, true); assert.equal(s.klasa('fz-n-prog').length, 1); assert.equal(s.klasa('fz-n-prog')[0].textContent, 'Formę pokażemy po 5 treningach z ostatnich 90 dni. Masz 3, brakuje 2.');
  assert.equal(s.klasa('fz-n-czas').length, 0, 'pod progiem jedno zdanie, nie dwa'); assert.equal(s.$('fz-l-forma').textContent, 'za mało danych');
  assert.equal(s.$('fz-c-forma').children[0].className, 'fz-notka fz-n-prog', 'zdanie stoi nad kaflami'); assert.deepEqual(s.otwarte(), ['forma']);
  const w = wejscie(s, odpowiedz(), forma({ bezCzasu: 3, bezCzasuId: 'wpis-9' }));
  assert.equal(await s.F.zaladuj(w.o), 'ok');
  assert.equal(s.klasa('fz-n-prog').length, 0, 'stare zdanie znika'); assert.equal(s.$('fz-forma-kafle').hidden, false);
  const n = s.klasa('fz-n-czas'); assert.equal(n.length, 1); assert.equal(n[0].textContent, '3 wpisy nie mają czasu trwania, więc nie liczą się do formy. Uzupełnij');
  s.klasa('fz-odnosnik')[0].click(); assert.deepEqual(w.zapis.edycja, ['wpis-9']);
  await s.F.zaladuj(wejscie(s, odpowiedz(), forma({ bezCzasu: 3, bezCzasuId: null })).o);
  assert.equal(s.klasa('fz-n-czas').length, 1); assert.equal(s.klasa('fz-odnosnik').length, 0, 'bez identyfikatora wpisu nie ma odnośnika donikąd');
  await s.F.zaladuj(wejscie(s, odpowiedz(), forma()).o); assert.equal(s.klasa('fz-n-czas').length, 0);
});

test('(10) błąd jednego bloku: komunikat tylko w nim, reszta działa; błąd wszystkiego: jeden komunikat i „Spróbuj ponownie”', async () => {
  /* padły tylko kilometry */
  let s = swiat(), w = wejscie(s, 'blad', forma());
  assert.equal(await s.F.zaladuj(w.o), 'ok');
  assert.equal(s.$('fz-gora').textContent, 'Nie udało się wczytać kilometrów.Spróbuj ponownie'); assert.equal(s.klasa('fz-kaf').length, 0); assert.equal(s.$('forma-km-longterm-card').style.display, 'none');
  assert.equal(s.$('fz-l-forma').textContent, 'neutralna · forma −6'); assert.equal(s.$('fz-lista-blad').hidden, true); assert.equal(s.$('fz-pasek').hidden, true); assert.equal(Object.keys(s.pamiecDane).length, 0, 'połowiczny stan nie nadpisuje pamięci');
  for (const st of [{ data: 'x', error: null }, { data: null, error: null }]) { const sx = swiat(), wx = wejscie(sx, odpowiedz(), forma()); wx.o.sb.rpc = () => Promise.resolve(st); assert.equal(await sx.F.zaladuj(wx.o), 'ok'); assert.match(sx.$('fz-gora').textContent, /^Nie udało się wczytać kilometrów\./, 'odpowiedź bez obiektu to błąd, nie nowe konto'); }
  /* kilometry padły po udanym wejściu, a w pamięci nic nie ma: stare liczby nie zostają na ekranie */
  { const sx = swiat({ pamiecPelna: true }); assert.equal(await sx.F.zaladuj(wejscie(sx, odpowiedz(), forma()).o), 'ok'); assert.equal(await sx.F.zaladuj(wejscie(sx, 'blad', forma()).o), 'ok');
    assert.equal(sx.$('fz-gora').textContent, 'Nie udało się wczytać kilometrów.Spróbuj ponownie'); assert.equal(sx.$('forma-km-longterm-card').style.display, 'none'); assert.equal(sx.rysunki.length, 1); }
  /* padła tylko forma */
  s = swiat(); w = wejscie(s, odpowiedz(), { blad: true });
  assert.equal(await s.F.zaladuj(w.o), 'blad-formy');
  assert.equal(s.klasa('fz-kaf').length, 3); assert.equal(s.rysunki.length, 1); assert.equal(s.$('fz-lista-blad').hidden, false); assert.equal(s.$('fz-lista-blad').textContent, 'Nie udało się wczytać formy.Spróbuj ponownie');
  for (const k of ['forma', 'trend', 'obciazenie', 'wiecej']) assert.equal(s.$('fz-w-' + k).hidden, true, k);
  assert.equal(s.$('fz-w-porownaj').hidden, false); assert.deepEqual(s.otwarte(), []);
  assert.equal(Object.keys(s.pamiecDane).length, 0); assert.equal(w.zapis.predykcje, 1, 'predykcje nie zależą od formy');
  for (const zly of ['wyjatek', null, undefined]) { const sx = swiat(); assert.equal(await sx.F.zaladuj(wejscie(sx, odpowiedz(), zly).o), 'blad-formy', String(zly)); }
  /* po udanym ponowieniu wiersze formy wracają */
  assert.equal(await s.F.zaladuj(wejscie(s, odpowiedz(), forma()).o), 'ok'); assert.equal(s.$('fz-lista-blad').hidden, true); assert.equal(s.$('fz-lista-blad').children.length, 0);
  for (const k of ['forma', 'trend', 'obciazenie', 'wiecej']) assert.equal(s.$('fz-w-' + k).hidden, false, k);
  /* padło wszystko, w pamięci nic nie ma */
  for (const st of ['blad', 'wyjatek']) {
    s = swiat(); w = wejscie(s, st, { blad: true });
    assert.equal(await s.F.zaladuj(w.o), 'blad', String(st));
    assert.equal(s.$('fz-pasek').hidden, false); assert.equal(s.$('fz-pasek').textContent, 'Nie udało się wczytać Formy. Twoje treningi są bezpieczne, to tylko kłopot z połączeniem.Spróbuj ponownie');
    assert.equal(s.$('fz-reszta').hidden, true); assert.equal(s.$('fz-gora').hidden, true); assert.equal(s.$('fz-gora').children.length, 0); assert.equal(w.zapis.poFormie, 0); assert.equal(s.rysunki.length, 0);
  }
  /* „Spróbuj ponownie” wczytuje od nowa i sprząta komunikat */
  let proba = 0; s = swiat(); w = wejscie(s, odpowiedz(), forma());
  const rpc = w.o.sb.rpc, f = w.o.forma;
  w.o.sb.rpc = (...a) => (proba ? rpc(...a) : Promise.resolve({ data: null, error: { message: 'x' } })); w.o.forma = () => (proba ? f() : Promise.resolve({ blad: true }));
  assert.equal(await s.F.zaladuj(w.o), 'blad'); proba = 1; s.klasa('fz-przycisk')[0].click(); await chwila(10);
  assert.equal(s.$('fz-pasek').hidden, true); assert.equal(s.$('fz-pasek').children.length, 0); assert.equal(s.$('fz-reszta').hidden, false); assert.equal(s.$('fz-gora').hidden, false); assert.equal(s.klasa('fz-kaf').length, 3);
});

test('(11) bez internetu: ostatni zapisany stan z dopiskiem „stan z ...”, trend z zastępczym zdaniem; po powrocie sieci ślady znikają', async () => {
  const s = swiat();
  assert.equal(await s.F.zaladuj(wejscie(s, odpowiedz(), forma()).o), 'ok');
  const przed = s.$('fz-gora').textContent;
  s.g.navigator.onLine = false;
  assert.equal(await s.F.zaladuj(wejscie(s, 'blad', { blad: true }).o), 'stan');
  assert.equal(s.$('fz-pasek').hidden, false); assert.equal(s.$('fz-pasek').textContent, 'Bez internetu. Pokazuję stan z 8.12, 7:40.Spróbuj ponownie', 'godzina w czasie warszawskim');
  assert.equal(s.$('fz-gora').textContent, przed); assert.equal(s.rysunki.length, 2, 'karta Kilometry rysuje się z zapisanego stanu');
  assert.equal(s.$('fz-l-forma').textContent, 'neutralna · forma −6'); assert.equal(s.$('fz-forma-kafle').hidden, true); assert.equal(s.$('fz-l-obciazenie').textContent, 'ostatni tydzień 540 pkt');
  assert.equal(s.klasa('fz-n-stan').length, 1); assert.equal(s.klasa('fz-n-stan')[0].textContent, '−6forma52kondycja58zmęczenie');
  assert.equal(s.$('fz-trend-wykres').hidden, true); assert.equal(s.$('fz-c-trend').children[0].textContent, 'Wykres trendu wymaga internetu. Liczby formy są z ostatniego odczytu.');
  assert.equal(s.$('fz-obc-slupki').hidden, true); assert.equal(s.$('fz-c-obciazenie').children[0].textContent, 'Słupki obciążenia wrócą razem z internetem.'); assert.equal(s.$('fz-w-wiecej').hidden, true);
  assert.equal(JSON.parse(s.pamiecDane['bm_forma_stan_konto']).kiedy, '2026-12-08T06:40:00.000Z', 'odczyt z pamięci nie odświeża daty zapisu');
  /* sieć jest, ale zapytania padły: inny początek, ten sam stan */
  s.g.navigator.onLine = true;
  assert.equal(await s.F.zaladuj(wejscie(s, 'blad', { blad: true }).o), 'stan'); assert.match(s.$('fz-pasek').textContent, /^Nie udało się odświeżyć\. Pokazuję stan z 8\.12, 7:40\./); assert.equal(s.$('fz-pasek').children.length, 1, 'pasek się nie dubluje');
  /* padły tylko kilometry: zapisane kilometry z dopiskiem, forma żywa */
  assert.equal(await s.F.zaladuj(wejscie(s, 'blad', forma({ tsb: 9 })).o), 'stan'); assert.equal(s.$('fz-l-forma').textContent, 'optimum · forma +9'); assert.equal(s.$('fz-forma-kafle').hidden, false); assert.equal(s.klasa('fz-n-stan').length, 0);
  assert.equal(s.$('fz-w-wiecej').hidden, false); assert.equal(s.klasa('fz-kaf').length, 3); assert.equal(JSON.parse(s.pamiecDane['bm_forma_stan_konto']).f.tsb, -5.7, 'połowiczne wczytanie nie nadpisuje zapisanego stanu');
  /* wszystko wraca */
  assert.equal(await s.F.zaladuj(wejscie(s, odpowiedz(), forma()).o), 'ok');
  assert.equal(s.$('fz-pasek').hidden, true); assert.equal(s.klasa('fz-n-stan').length + s.klasa('fz-n-siec').length, 0); assert.equal(s.$('fz-trend-wykres').hidden, false); assert.equal(s.$('fz-obc-slupki').hidden, false); assert.equal(s.$('fz-w-wiecej').hidden, false);
  /* Chart.js nie doszedł, reszta tak: zdanie tylko w trendzie */
  assert.equal(await s.F.zaladuj(wejscie(s, odpowiedz(), forma({ wykres: false })).o), 'ok');
  assert.equal(s.$('fz-trend-wykres').hidden, true); assert.equal(s.$('fz-c-trend').children[0].textContent, 'Wykres trendu wymaga internetu.'); assert.equal(s.$('fz-forma-kafle').hidden, false); assert.equal(s.$('fz-l-trend').textContent, 'bez internetu');
  assert.equal(s.$('fz-obc-slupki').hidden, false); assert.equal(s.klasa('fz-n-siec').length, 1);
  /* zapisany stan bez liczb formy (forma wtedy padła): kilometry z pamięci, w liście komunikat */
  const s5 = swiat(); s5.F.zapisz(s5.pamiec, 'konto', odpowiedz(), { blad: true }, Date.UTC(2026, 11, 8, 6, 40));
  assert.equal(JSON.parse(s5.pamiecDane['bm_forma_stan_konto']).f, null);
  assert.equal(await s5.F.zaladuj(wejscie(s5, 'blad', { blad: true }).o), 'stan'); assert.equal(s5.klasa('fz-kaf').length, 3); assert.equal(s5.$('fz-lista-blad').hidden, false);
  /* cudzy stan i zepsuta pamięć nie wchodzą na ekran */
  const s3 = swiat(); s3.pamiecDane['bm_forma_stan_inne-konto'] = s.pamiecDane['bm_forma_stan_konto']; s3.pamiecDane['bm_forma_stan_konto'] = '{zepsute';
  assert.equal(await s3.F.zaladuj(wejscie(s3, 'blad', { blad: true }).o), 'blad');
  for (const zly of ['null', '7', '{"kiedy":"x","w":{}}', '{"kiedy":"2026-12-08T06:40:00.000Z"}', '{"kiedy":"2026-12-08T06:40:00.000Z","w":5}', '{"kiedy":5,"w":{}}']) { s3.pamiecDane['bm_forma_stan_konto'] = zly; assert.equal(s3.F.odczytaj(s3.pamiec, 'konto'), null, zly); }
  assert.equal(s3.F.KLUCZ, 'bm_forma_stan_');
  const s4 = swiat({ pamiecPelna: true }); assert.equal(await s4.F.zaladuj(wejscie(s4, odpowiedz(), forma()).o), 'ok', 'pełna pamięć telefonu nie psuje zakładki');
});

test('(12) odpowiedź, która wraca po nowszym wejściu, niczego nie rysuje; wiersz Predykcje tylko z rekordami', async () => {
  const s = swiat(); let pusc;
  const wolne = wejscie(s, odpowiedz({ tydzien: okres('2026-12-07', 99, 9, 0) }), forma());
  const rpc = wolne.o.sb.rpc; wolne.o.sb.rpc = (...a) => new Promise((r) => { pusc = () => r(rpc(...a)); });
  const p1 = s.F.zaladuj(wolne.o); await chwila();
  assert.equal(await s.F.zaladuj(wejscie(s, odpowiedz(), forma()).o), 'ok');
  pusc(); assert.equal(await p1, 'nieaktualne'); assert.match(s.$('fz-gora').textContent, /18,2 km/); assert.doesNotMatch(s.$('fz-gora').textContent, /99/); assert.equal(wolne.zapis.poFormie, 0);
  assert.equal(s.$('fz-w-predykcje').hidden, true);
  s.F.predykcje(s.doc, [{ n: '5 km', czas: '23:35' }, { n: 'Półmaraton', czas: '1:48:29' }, { n: 'Maraton', czas: '3:50:00' }]);
  assert.equal(s.$('fz-w-predykcje').hidden, false); assert.equal(s.$('fz-l-predykcje').textContent, 'maraton 3:50:00', 'blizna-556: jeden rekord (bez lat ostatni z listy); tu bez modułu zdań, więc bez „z rekordu:”');
  s.F.predykcje(s.doc, []); assert.equal(s.$('fz-w-predykcje').hidden, true); assert.equal(s.$('fz-l-predykcje').textContent, '');
  s.F.predykcje(s.doc, [{ n: '10 km', czas: '49:10' }]); assert.equal(s.$('fz-l-predykcje').textContent, '10 km 49:10');
  s.F.predykcje(s.doc, null); assert.equal(s.$('fz-w-predykcje').hidden, true);
});

test('(13) sb.js: forma w zakładce bez Chart.js i bez własnej pętli; wynik funkcji równy wzorcowi; błąd pobrania oddaje { blad: true }', async () => {
  const ctx = zaladujSb(), dom = stabilnyDom(ctx);
  ctx.document.head = { appendChild(sk) { if (sk.onerror) sk.onerror(new Error('brak sieci')); } };
  const T = Date.UTC(2026, 11, 8, 11, 0, 0), D = ctx.Date;
  ctx.Date = class extends D { constructor(...a) { super(...(a.length ? a : [T])); } static now() { return T; } };
  const logi = [];
  for (let i = 0; i < 30; i++) logi.push({ id: 'w' + i, logged_at: new Date(T - (60 - i * 2) * 864e5).toISOString().slice(0, 19), duration: i % 10 === 0 ? null : '50:00', training_type: i % 10 === 5 ? 'Odpoczynek' : 'Spokojny', feel: 3, distance_km: 9 });
  logi[5].duration = '';
  const klient = (wynik) => ({ from(tab) { const b = { then: (r, j) => Promise.resolve(tab === 'training_logs' ? wynik : { data: tab === 'trainings' ? [] : null, error: null }).then(r, j), maybeSingle: () => Promise.resolve({ data: null, error: null }) };
    for (const m of ['select', 'eq', 'not', 'gte', 'lte', 'gt', 'order', 'limit', 'in']) b[m] = () => b; return b; }, rpc: () => Promise.resolve({ data: null, error: null }) });
  ctx.sb = klient({ data: logi, error: null });
  const r = await vm.runInContext("window.renderFormaForAthlete('A', 'forma', { visibleMetrics: { tsb: true, ctl: true, atl: false } })", ctx);
  assert.equal(r.wykres, false, 'bez Chart.js funkcja dochodzi do końca'); assert.equal(r.blad, undefined);
  const { formaSeria } = await import('file://' + path.join(KORZEN, 'supabase/functions/_shared/reguly-treningow.mjs').replace(/\\/g, '/'));
  const wz = formaSeria(logi, { koniec: new Date(T), dni: 90 }), ost = wz.seria[wz.seria.length - 1], mies = wz.seria[wz.seria.length - 31];
  assert.equal(r.ctl, ost.ctl); assert.equal(r.atl, ost.atl); assert.equal(r.tsb, ost.tsb); assert.equal(r.ctl30, mies.ctl, 'kondycja sprzed 30 dni z tej samej serii'); assert.ok(r.ctl > 5 && r.ctl30 > 0 && r.ctl30 !== r.ctl, 'próbka niezerowa: ' + r.ctl + ' / ' + r.ctl30);
  assert.equal(r.logow, 30); assert.equal(r.bezCzasu, 3, 'trzy wpisy bez czasu; odpoczynek bez czasu się nie liczy'); assert.equal(r.bezCzasuId, 'w20', 'najnowszy wpis bez czasu');
  assert.equal(r.tygodnie.length, 8); assert.ok(r.tygodnie.every((b) => typeof b.trimp === 'number')); assert.ok(r.tygodnie.some((b) => b.trimp > 0)); assert.equal(typeof r.zegarek.then, 'function');
  assert.equal(String(dom.daj('forma-ctl-val').textContent), String(Math.round(ost.ctl)), 'kafel pokazuje liczbę z formaSeria');
  ctx.sb = klient({ data: null, error: { message: 'x' } });
  assert.deepEqual(goly(await vm.runInContext("window.renderFormaForAthlete('A', 'forma', {})", ctx)), { blad: true });
  const sb = czytaj(SB), a = sb.indexOf('\n  window.renderFormaForAthlete = async function('), cialo = sb.slice(a, sb.indexOf('\n  };\n', a));
  assert.equal(cialo.split('window.formaSeria(logs || [], { koniec: today, dni: 90 })').length, 2, 'historia 90 dni z jednej funkcji');
  assert.equal(cialo.split('if (chartEl && _jestWykres) {').length, 2); assert.equal(cialo.split('if (trimpBarsEl && _jestWykres) {').length, 2);
  assert.equal(cialo.split('s.onerror = reject').length, 2, 'jedno miejsce ładowania skryptów, w try'); assert.match(cialo, /try \{\n\s+if \(typeof Chart === 'undefined'\) await _doladuj\(/);
  assert.match(sb, /const p = Math\.max\(0, Math\.min\(1, \(now - t0\) \/ dur\)\);/, 'licznik w kaflach nie wychodzi poza zakres start..cel');
});

test('(14) zawodnik.html: wariant B w znacznikach; tarcza i krzywa banera zdjęte; strona nie liczy km ani formy sama', () => {
  const a = STRONA.indexOf('<div id="section-forma"'), sek = STRONA.slice(a, STRONA.indexOf('(function resolveDataIc(){', a));
  for (const martwe of ['forma-dial-', 'pulsGrad', 'pulsGlow', 'Puls formy', 'FORMA-PREMIUM-PULS', 'FORMA-PREMIUM-DIAL']) assert.ok(!sek.includes(martwe), 'zostało: ' + martwe);
  const nazwy = [...sek.matchAll(/<div class="fz-w" id="fz-w-([a-z]+)"(?: hidden)?><button type="button" class="fz-wn" id="fz-n-\1" aria-expanded="false" aria-controls="fz-c-\1"><b>([^<]+)<\/b><em id="fz-l-\1"><\/em><i aria-hidden="true"><\/i><\/button><div class="fz-wc" id="fz-c-\1" hidden>/g)].map((m) => m[1] + ':' + m[2]);
  assert.deepEqual(nazwy, ['forma:Forma teraz', 'trend:Trend 90 dni', 'obciazenie:Obciążenie', 'rekordy:Twoje rekordy', 'start:Do startu', 'predykcje:Przewidywane czasy', 'wiecej:Więcej', 'porownaj:Porównaj ze znajomym']);
  assert.match(sek, /\.fz-wn b\{[^}]*white-space:nowrap;/, 'nazwy wierszy się nie zawijają'); assert.match(sek, /\.fz-wn\{[^}]*min-height:52px;/); assert.match(sek, /#section-forma \[hidden\]\{display:none !important;\}/);
  assert.match(sek, /\.fz-przycisk\{min-height:44px;/); assert.match(sek, /\.fz-odnosnik\{[^}]*min-height:44px;/);
  const kol = ['id="fz-pasek" hidden', 'id="fz-forma-karta" hidden', 'id="fz-gora"', 'id="fz-reszta"', 'id="forma-km-longterm-card"', 'id="fz-lista"', 'id="fz-lista-blad" hidden', 'id="fz-w-forma"', 'id="fz-forma-kafle"', 'id="forma-tsb-tile"', 'id="fz-w-trend"', 'id="fz-trend-wykres"', 'id="forma-chart"',
    'id="fz-w-obciazenie"', 'id="fz-obc-slupki"', 'id="forma-weekly-bars"', 'id="fz-w-predykcje" hidden', 'id="forma-predykcje-tabela"', 'id="fz-w-wiecej"', 'id="fz-w-porownaj"', 'id="forma-compare-result"',
    '<template id="fz-wiecej-wzor">', 'id="forma-heatmap"', 'id="forma-watch-acts"', 'id="forma-hrzones"', 'id="forma-kcal-card"', 'id="forma-types-content"', '</template>'];
  let p = -1; for (const k of kol) { assert.equal(sek.split(k).length, 2, 'raz: ' + k); const i = sek.indexOf(k); assert.ok(i > p, 'kolejność: ' + k); p = i; }
  assert.match(sek, /id="fz-c-wiecej" hidden>\n {4}<\/div><\/div>/, 'wiersz „Więcej” jest pusty, bloki przychodzą z wzorca');
  for (const b of ['<div id="forma-watch-acts" data-fz-gdy-dane data-fz-nazwa="zegarek"', '<div id="forma-hrzones" data-fz-gdy-dane data-fz-nazwa="tętno"', '<div id="forma-kcal-card" data-fz-gdy-dane data-fz-nazwa="kalorie"', '<div data-fz-nazwa="kalendarz"', '<div data-fz-nazwa="rodzaje"']) assert.equal(sek.split(b).length, 2, b);
  assert.deepEqual([...sek.matchAll(/id="km-lt-btn-(week|month|year)"[^>]*>([^<]+)<\/button>/g)].map((m) => m[2]), ['Tydzień', 'Miesiąc', 'Rok']);
  const f = STRONA.slice(STRONA.indexOf('window._renderKmLongterm = function(tryb) {'), STRONA.indexOf('/* blizna-548: kontekst konta do JEDNEGO zdania o formie'));
  assert.ok(f.length > 300 && f.length < 1900, 'wejście zakładki jest krótkie: ' + f.length);
  assert.doesNotMatch(f, /\.from\(|\.rpc\(|_kmLtLogs|getFullYear|setDate|isRunType|distance_km/, 'strona nie pobiera wpisów i nie liczy okresów');
  assert.ok(!STRONA.includes('_kmLtLogs'), 'pamięć wpisów starej karty zdjęta');
  assert.equal(f.split("window.BM_FORMA_ZAKLADKA.km(tryb || 'week');").length, 2);
  assert.equal(f.split('window.BM_FORMA_ZAKLADKA.zaladuj({').length, 2); assert.equal(f.split("window.renderFormaForAthlete(_athleteId, 'forma', { visibleMetrics: getFormaToggles(), animate: true })").length, 2);
  assert.match(f, /athleteId: _athleteId, sb: sb,/); assert.match(f, /if \(!_athleteId\) return;/);
  assert.match(f, /zapisTreningu: function\(\) \{ openModal\(\); \}/); assert.match(f, /uzupelnij: function\(id\) \{ editFeedLog\(id\); \}/);
  assert.equal(STRONA.split('<script src="js/karta-km.mjs"></script><script src="js/forma-zdanie.mjs"></script><script src="js/forma-zakladka.mjs"></script>').length, 2, 'moduł dołączony raz, po karcie km i po stałych zdań (blizna-547)');
  assert.equal(STRONA.split('if (window.BM_FORMA_ZAKLADKA) window.BM_FORMA_ZAKLADKA.predykcje(document, majace.map(p => ({ n: p.n, czas: window._secsToTime(p.s), rok: p.kiedy })));').length, 2);
  assert.ok(STRONA.indexOf('window.BM_FORMA_ZAKLADKA.predykcje(document, majace.map') < STRONA.indexOf("if (!majace.length) { box.style.display = 'none'; return; }"), 'wiersz chowa się także wtedy, gdy rekordów nie ma');
  const sw = czytaj('sw.js'), lista = sw.slice(sw.indexOf('PRECACHE_URLS'), sw.indexOf('];', sw.indexOf('PRECACHE_URLS')));
  assert.equal(lista.split(/\n {2}'\/js\/forma-zakladka\.mjs',/).length, 2, 'zakładka działa bez sieci: moduł w precache');
});

test('(15) moduł: bez innerHTML, bez zapytań o tabele, bez wzoru formy i bez liczenia okresów z zegara urządzenia; w nowych plikach brak UUID i adresów', () => {
  const kod = MODUL.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\n)\s*\/\/[^\n]*/g, '$1');
  assert.doesNotMatch(kod, /innerHTML|insertAdjacentHTML|outerHTML|document\.write/); assert.doesNotMatch(kod, /\.from\(|fetch\(|XMLHttpRequest/);
  assert.equal(kod.split('.rpc(').length, 2); assert.equal(kod.split('.rpc("forma_statystyki", { p_athlete_id: id })').length, 2);
  assert.doesNotMatch(kod, /\/ 42|\/ 7\b|formaTRIMP|training_logs|distance_km|getDay\(\)|getMonth\(\)|getFullYear\(\)|setDate\(/, 'zakładka nie liczy formy ani tygodni');
  assert.doesNotMatch(kod, /\bimport\b|\bexport\b/, 'zwykły skrypt, bez import/export');
  assert.equal(kod.split('Date.now()').length, 2, 'zegar tylko w dacie zapisu stanu');
  for (const p of ['js/forma-zakladka.mjs', 'tests/blizna-543-forma-zakladka.test.js', 'tests/_forma-odpowiedz.js']) {
    const t = czytaj(p);
    assert.doesNotMatch(t, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, p); assert.doesNotMatch(t, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i, p);
  }
  const s = swiat(); assert.equal(s.F.kiedyTekst('2026-07-01T22:05:00.000Z'), '2.07, 0:05', 'czas letni, po północy w Warszawie'); assert.equal(s.F.kiedyTekst('śmieci'), '');
});
