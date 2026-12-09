/* BLIZNA 548 (Filip 8.12.2026, runda 2 zakładki Forma, paczka 3): karta formy na górze zakładki.
   Co było źle: zakładkę otwierał baner z liczbą bez podpisu (gotowość 0–100, czyli forma plus 50), a na dole stał blok „Twoja gotowość” z tą samą liczbą,
   własnymi progami, strzałką trendu wpisaną na stałe i skrótami TSB, CTL, ATL. Dwie skale tej samej rzeczy i zdania, których nie dało się obronić liczbami.
   Zasady, których pilnuje ten plik:
   1) na górze stoi karta: etykieta stanu, JEDNO zdanie z modułu zdań, „Dziś w planie” (konto z trenerem) i pasek trzech stref ze znacznikiem formy;
   2) pod progiem danych karta pokazuje licznik treningów i zdanie o brakujących, bez paska;
   3) sygnał z zegarka liczy jedna funkcja z progów modułu zdań i ma pierwszeństwo przed wszystkim;
   4) liczba gotowości, baner i blok „Twoja gotowość” nie wracają; strona nie liczy formy sama;
   5) brak kontekstu konta (błąd sieci, brak zegarka) nie zatrzymuje zakładki;
   6) `bm_gotowosc` w pamięci telefonu niesie identyfikator konta i znika przy wylogowaniu oraz przy wejściu innego konta. */
'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { zaladujSb } = require('./_srodowisko.js');

const KORZEN = path.join(__dirname, '..');
const SB = 'sb' + '.js';
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MODUL = czytaj('js/forma-zakladka.mjs'), ZDANIA = czytaj('js/forma-zdanie.mjs'), STRONA = czytaj('zawodnik.html');
const WIERSZE = ['forma', 'trend', 'obciazenie', 'predykcje', 'wiecej', 'porownaj'];

class El {
  constructor(tag) { this.tagName = String(tag).toUpperCase(); this.children = []; this.parentNode = null; this.style = {}; this.attrs = {}; this.className = ''; this.hidden = false; this._t = ''; this.id = ''; this.ls = {}; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.push(c); return c; }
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
  closest() { return null; }
  querySelectorAll() { return []; }
  cloneNode() { return new El(this.tagName); }
}
function szukaj(e, f, out) { if (f(e)) out.push(e); e.children.forEach((c) => szukaj(c, f, out)); return out; }
function swiat(opcje) {
  const o = opcje || {}, root = new El('body');
  const dodaj = (rodzic, tag, id, klasa) => { const e = new El(tag); e.id = id || ''; e.className = klasa || ''; rodzic.appendChild(e); return e; };
  dodaj(root, 'div', 'fz-pasek').hidden = true; dodaj(root, 'div', 'fz-forma-karta').hidden = true; dodaj(root, 'div', 'fz-gora');
  const reszta = dodaj(root, 'div', 'fz-reszta'), lista = dodaj(reszta, 'div', 'fz-lista');
  dodaj(lista, 'div', 'fz-lista-blad').hidden = true;
  WIERSZE.forEach((k) => {
    const w = dodaj(lista, 'div', 'fz-w-' + k, 'fz-w'), n = dodaj(w, 'button', 'fz-n-' + k, 'fz-wn'); n.setAttribute('aria-expanded', 'false');
    dodaj(n, 'em', 'fz-l-' + k); const c = dodaj(w, 'div', 'fz-c-' + k, 'fz-wc'); c.hidden = true;
    if (k === 'forma') dodaj(c, 'div', 'fz-forma-kafle');
  });
  const doc = { createElement: (t) => new El(t), createTextNode: (t) => { const e = new El('#text'); e._t = String(t); return e; }, getElementById: (id) => szukaj(root, (e) => e.id === id, [])[0] || null };
  const dane = {}, pamiec = { get length() { return Object.keys(dane).length; }, key: (i) => Object.keys(dane)[i] || null, getItem: (k) => (k in dane ? dane[k] : null), setItem: (k, v) => { dane[k] = String(v); }, removeItem: (k) => { delete dane[k]; } };
  const g = vm.createContext({ document: doc, localStorage: pamiec, navigator: { onLine: true }, console });
  if (o.bezZdan !== true) vm.runInContext(ZDANIA, g, { filename: 'js/forma-zdanie.mjs' });
  vm.runInContext(MODUL, g, { filename: 'js/forma-zakladka.mjs' });
  const klasa = (k, od) => szukaj(od || root, (e) => (' ' + e.className + ' ').includes(' ' + k + ' '), []);
  return { g, F: g.BM_FORMA_ZAKLADKA, Z: g.BM_FORMA_ZDANIE, doc, $: doc.getElementById, root, pamiec, dane, klasa, karta: () => doc.getElementById('fz-forma-karta') };
}
const forma = (tsb, ctl, ctl30, logow, inne) => Object.assign({ ctl, atl: ctl - tsb, tsb, ctl30, logow: logow === undefined ? 30 : logow, bezCzasu: 0, wykres: true, tygodnie: [{ trimp: 100 }], zegarek: null, starty: [], kadencja: null }, inne || {});
const okres = (km, n) => ({ od: '2026-12-07', treningi: n, liczba: n, km, czas_s: null, inne_liczba: 0, inne_km: 0 });
const ODP = { dzis: '2026-12-08', tydzien: okres(18, 2), poprzedni_tydzien: okres(40, 4), miesiac: okres(60, 6), rok: okres(2000, 200), calosc: okres(3000, 300), tygodnie: [], miesiace: [], lata: [] };
const wejscie = (s, f, kontekst, stat) => ({ doc: s.doc, athleteId: 'A', pamiec: s.pamiec, teraz: Date.UTC(2026, 11, 8, 6, 40), kontekst,
  sb: { rpc: () => (stat === 'blad' ? Promise.reject(new Error('x')) : Promise.resolve({ data: stat || ODP, error: null })) }, forma: () => (f === 'blad' ? Promise.reject(new Error('x')) : Promise.resolve(f)) });
const teksty = (s, k) => s.klasa(k, s.karta()).map((e) => e.textContent);

test('(1) sygnał z zegarka i pasek stref: liczy je moduł zdań z własnych progów; granice działają razem z progiem', () => {
  const s = swiat(), Z = s.Z, P = Z.PROGI;
  const dni = (dzis, baza) => [dzis].concat(Array.from({ length: 6 }, () => baza));
  assert.equal(Z.sygnalZegarka([]), false); assert.equal(Z.sygnalZegarka(null), false); assert.equal(Z.sygnalZegarka([{ resting_hr: 80, hrv: 10 }]), false, 'jeden pomiar nie ma się do czego odnieść');
  assert.equal(Z.sygnalZegarka(dni({ resting_hr: 50 + P.zegarekTetno }, { resting_hr: 50 })), false, 'równo na progu: bez sygnału');
  assert.equal(Z.sygnalZegarka(dni({ resting_hr: 50 + P.zegarekTetno + 1 }, { resting_hr: 50 })), true);
  assert.equal(Z.sygnalZegarka(dni({ hrv: 100 - P.zegarekHrvProc }, { hrv: 100 })), false); assert.equal(Z.sygnalZegarka(dni({ hrv: 100 - P.zegarekHrvProc - 1 }, { hrv: 100 })), true);
  assert.equal(Z.sygnalZegarka([{ readiness: P.zegarekGotowosc }]), false); assert.equal(Z.sygnalZegarka([{ readiness: P.zegarekGotowosc - 1 }]), true);
  assert.equal(Z.sygnalZegarka(dni({ resting_hr: null, hrv: null, readiness: null }, { resting_hr: 50, hrv: 60 })), false, 'brak dzisiejszego pomiaru to nie sygnał');
  assert.equal(Z.sygnalZegarka(dni({ resting_hr: 70 }, { resting_hr: null })), false, 'brak wcześniejszych pomiarów to nie sygnał');
  P.zegarekTetno = 30; assert.equal(Z.sygnalZegarka(dni({ resting_hr: 70 }, { resting_hr: 50 })), false, 'zmiana progu to jedna linia w PROGI');
  const T = swiat().Z, p = T.pasek(0);
  assert.deepEqual(Array.from(p.nazwy), [T.NAZWY.zmeczony, T.NAZWY.rytm, T.NAZWY.swiezy]);
  assert.ok(Math.abs(p.strefy[0] + p.strefy[1] + p.strefy[2] - 100) < 1e-9); assert.ok(p.strefy.every((x) => x > 0));
  assert.ok(Math.abs(T.pasek(T.PROGI.zmeczony).znacznik - p.strefy[0]) < 1e-9, 'próg „zmęczony” leży na granicy pierwszej strefy');
  assert.ok(Math.abs(T.pasek(T.PROGI.swiezy).znacznik - (p.strefy[0] + p.strefy[1])) < 1e-9, 'próg „wypoczęty” leży na granicy trzeciej strefy');
  assert.equal(T.pasek(T.PROGI.zmeczony - T.PROGI.pasekZapas).znacznik, 0, 'skala zaczyna się o zapas poniżej progu „zmęczony”'); assert.ok(T.pasek(T.PROGI.zmeczony - T.PROGI.pasekZapas + 1).znacznik > 0);
  assert.equal(T.pasek(T.PROGI.swiezy + T.PROGI.pasekZapas).znacznik, 100); assert.ok(T.pasek(T.PROGI.swiezy + T.PROGI.pasekZapas - 1).znacznik < 100);
  assert.equal(T.pasek(-500).znacznik, 0); assert.equal(T.pasek(500).znacznik, 100); assert.equal(T.pasek(null).znacznik, null);
  assert.ok(T.pasek(-20).znacznik < T.pasek(0).znacznik && T.pasek(0).znacznik < T.pasek(20).znacznik);
});

test('(2) karta formy: etykieta stanu, jedno zdanie i pasek dla każdej kombinacji stanu i kierunku; brzmienia z modułu zdań', () => {
  const s = swiat(), Z = s.Z;
  const stany = { zmeczony: Z.PROGI.zmeczony - 5, rytm: 0, swiezy: Z.PROGI.swiezy + 5 }, kier = { rosnie: [60, 50], stoi: [50, 50], spada: [40, 50] };
  for (const [stan, tsb] of Object.entries(stany)) for (const [k, [ctl, ctl30]] of Object.entries(kier)) {
    const z = s.F.kartaFormy(s.doc, forma(tsb + 0.3, ctl, ctl30), {}, '2026-12-08'), opis = stan + ' ' + k;
    const wzor = Z.zdanie({ treningow: 30, forma: Math.round(tsb + 0.3), kondycja: ctl, kondycja30: ctl30 });
    assert.equal(z.stan, stan, opis); assert.equal(z.kierunek, k, opis); assert.equal(s.karta().hidden, false);
    assert.deepEqual(teksty(s, 'fz-et'), ['Forma']); assert.deepEqual(teksty(s, 'fz-stan'), [Z.NAZWY[stan]], opis); assert.equal(s.klasa('fz-stan-' + stan, s.karta()).length, 1);
    assert.deepEqual(teksty(s, 'fz-zdanie'), [wzor.zdanie], opis); assert.ok(wzor.zdanie.length > 10 && !wzor.zdanie.includes('{'));
    assert.equal(s.klasa('fz-licznik', s.karta()).length, 0); assert.equal(s.klasa('fz-plan', s.karta()).length, 0, 'bez trenera nie ma linii planu');
    const tor = s.klasa('fz-pasek3-tor', s.karta())[0], seg = tor.children.filter((e) => e.tagName === 'I'), zn = s.klasa('fz-pasek3-zn', s.karta());
    assert.equal(seg.length, 3); assert.equal(zn.length, 1); assert.equal(seg.filter((e) => e.className.includes('fz-s-on')).length, 1); assert.ok(seg[['zmeczony', 'rytm', 'swiezy'].indexOf(stan)].className.includes('fz-s-on'), opis);
    const lewo = parseFloat(zn[0].style.left), szer = seg.map((e) => parseFloat(e.style.width)), pocz = [0, szer[0], szer[0] + szer[1], 100], nr = ['zmeczony', 'rytm', 'swiezy'].indexOf(stan);
    assert.ok(lewo >= pocz[nr] && lewo <= pocz[nr + 1], 'znacznik w swojej strefie: ' + opis + ' ' + lewo);
    assert.deepEqual(s.klasa('fz-pasek3-pod', s.karta())[0].children.map((e) => e.textContent), [Z.NAZWY.zmeczony, Z.NAZWY.rytm, Z.NAZWY.swiezy]);
    assert.doesNotMatch(s.karta().textContent, /TSB|CTL|ATL|gotowo|\/100|świeżo/i, opis);
  }
  /* druga karta nie dokleja się do pierwszej */
  s.F.kartaFormy(s.doc, forma(0, 50, 50), {}, '2026-12-08'); s.F.kartaFormy(s.doc, forma(0, 50, 50), {}, '2026-12-08'); assert.equal(s.karta().children.length, 1);
  /* znacznik nie wychodzi poza pasek */
  s.F.kartaFormy(s.doc, forma(90, 50, 50), {}, '2026-12-08'); assert.ok(parseFloat(s.klasa('fz-pasek3-zn', s.karta())[0].style.left) <= 99);
  s.F.kartaFormy(s.doc, forma(-25, 50, 50), {}, '2026-12-08'); assert.ok(parseFloat(s.klasa('fz-pasek3-zn', s.karta())[0].style.left) >= 1);
});

test('(3) karta formy: trener, kontuzja, zegarek, start i próg danych zmieniają zdanie tak, jak mówi moduł zdań', () => {
  const s = swiat(), Z = s.Z, wyp = Z.PROGI.swiezy + 5;
  /* konto z trenerem: sam opis i linia planu */
  let z = s.F.kartaFormy(s.doc, forma(wyp, 60, 50), { trener: true, planDzis: 'Spokojny 8 km' }, '2026-12-08');
  assert.deepEqual(teksty(s, 'fz-zdanie'), [Z.ZDANIA['swiezy|rosnie'][1]]); assert.deepEqual(teksty(s, 'fz-plan'), [Z.PLAN_DZIS.replace('{T}', 'Spokojny 8 km')]);
  s.F.kartaFormy(s.doc, forma(wyp, 60, 50), { trener: true, planDzis: null }, '2026-12-08'); assert.equal(s.klasa('fz-plan', s.karta()).length, 0, 'bez planu na dziś linii nie ma');
  s.F.kartaFormy(s.doc, forma(wyp, 60, 50), { trener: false, planDzis: 'Spokojny 8 km' }, '2026-12-08'); assert.equal(s.klasa('fz-plan', s.karta()).length, 0, 'plan tylko dla konta z trenerem');
  /* kontuzja: sam opis */
  z = s.F.kartaFormy(s.doc, forma(wyp, 60, 50), { kontuzja: true }, '2026-12-08'); assert.equal(z.wyjatek, 'kontuzja'); assert.deepEqual(teksty(s, 'fz-zdanie'), [Z.ZDANIA['swiezy|rosnie'][1]]);
  /* zegarek ma pierwszeństwo, także przed startem i progiem danych */
  z = s.F.kartaFormy(s.doc, forma(wyp, 60, 50, 30, { starty: ['2026-12-10'] }), { zegarek: true }, '2026-12-08'); assert.equal(z.wyjatek, 'zegarek'); assert.deepEqual(teksty(s, 'fz-zdanie'), [Z.WYJATKI.zegarek[0]]);
  z = s.F.kartaFormy(s.doc, forma(wyp, 60, 50, 30), { zegarek: true, trener: true }, '2026-12-08'); assert.deepEqual(teksty(s, 'fz-zdanie'), [Z.WYJATKI.zegarek[1]]);
  /* start: dni liczone z dat kalendarza od dnia z bazy */
  z = s.F.kartaFormy(s.doc, forma(wyp, 60, 50, 30, { starty: ['2026-11-01', '2026-12-13', '2027-04-18'] }), {}, '2026-12-08'); assert.equal(z.wyjatek, 'start'); assert.deepEqual(teksty(s, 'fz-zdanie'), [Z.WYJATKI.start.replace('{N}', Z.dni(5))]);
  z = s.F.kartaFormy(s.doc, forma(wyp, 60, 50, 30, { starty: ['2026-12-08'] }), {}, '2026-12-08'); assert.deepEqual(teksty(s, 'fz-zdanie'), [Z.WYJATKI.startDzis]);
  z = s.F.kartaFormy(s.doc, forma(wyp, 60, 50, 30, { starty: ['2026-12-07'] }), {}, '2026-12-08'); assert.equal(z.wyjatek, null, 'wczorajszy start to nie start przed sobą');
  z = s.F.kartaFormy(s.doc, forma(0, 60, 50, 30, { starty: ['2026-12-10'] }), {}, '2026-12-08'); assert.equal(z.wyjatek, null, 'zdanie o starcie tylko przy formie „wypoczęty”');
  assert.equal(s.F.startZaDni(['2026-12-20', '2026-12-10T08:00:00', 'śmieć', null, '2026-12-01'], '2026-12-08'), 2); assert.equal(s.F.startZaDni(['2026-12-08'], '2026-12-08'), 0);
  assert.equal(s.F.startZaDni(['2026-12-07'], '2026-12-08'), null, 'wczorajszy start'); assert.equal(s.F.startZaDni([], '2026-12-08'), null); assert.equal(s.F.startZaDni(['2026-12-10'], null), null); assert.equal(s.F.startZaDni(null, '2026-12-08'), null);
  assert.equal(s.F.startZaDni(['2027-01-02'], '2026-12-30'), 3, 'przez granicę roku');
  /* pod progiem danych: licznik i zdanie o brakujących, bez paska */
  const prog = Z.PROGI.progDanych;
  z = s.F.kartaFormy(s.doc, forma(wyp, 5, null, prog - 2), {}, '2026-12-08'); assert.equal(z.stan, null); assert.equal(z.wyjatek, 'prog');
  assert.deepEqual(teksty(s, 'fz-stan'), [Z.NAZWY.brak]); assert.deepEqual(teksty(s, 'fz-licznik'), [(prog - 2) + '/' + prog + ' treningów']); assert.equal(s.klasa('fz-pasek3', s.karta()).length, 0);
  assert.deepEqual(teksty(s, 'fz-zdanie'), [Z.WYJATKI.brakuje.replace('{MA}', Z.treningi(prog - 2)).replace('{BRAK}', '2 treningów')]);
  z = s.F.kartaFormy(s.doc, forma(wyp, 60, 50, prog), {}, '2026-12-08'); assert.equal(z.stan, 'swiezy', 'równo na progu forma już jest'); assert.equal(s.klasa('fz-licznik', s.karta()).length, 0);
  z = s.F.kartaFormy(s.doc, forma(NaN, 60, 50, 30), {}, '2026-12-08'); assert.equal(z.stan, null, 'bez policzonej formy karta nie udaje stanu'); assert.deepEqual(teksty(s, 'fz-licznik'), [prog + '/' + prog + ' treningów'], 'licznik nie wychodzi ponad próg'); assert.equal(s.klasa('fz-pasek3', s.karta()).length, 0);
  /* bez modułu zdań albo bez formy karty nie ma */
  const bez = swiat({ bezZdan: true }); assert.equal(bez.F.kartaFormy(bez.doc, forma(0, 50, 50), {}, '2026-12-08'), null); assert.equal(bez.karta().hidden, true);
  assert.equal(s.F.kartaFormy(s.doc, null, {}, '2026-12-08'), null); assert.equal(s.karta().hidden, true); assert.equal(s.karta().children.length, 0);
});

test('(4) wczytanie zakładki: karta z kontekstem konta; błąd albo brak kontekstu nie zatrzymuje zakładki; bez formy karty nie ma', async () => {
  let s = swiat(); const Z = s.Z;
  assert.equal(await s.F.zaladuj(wejscie(s, forma(Z.PROGI.swiezy + 5, 60, 50, 30, { kadencja: 171.6 }), () => Promise.resolve({ trener: true, planDzis: 'Tempo 10 km', zegarek: false }))), 'ok');
  assert.equal(s.karta().hidden, false); assert.deepEqual(teksty(s, 'fz-zdanie'), [Z.ZDANIA['swiezy|rosnie'][1]]); assert.deepEqual(teksty(s, 'fz-plan'), ['Dziś w planie: Tempo 10 km']);
  /* dopisek o szacunku stoi w rozwinięciu „Forma teraz”, nie w karcie; zdanie o kadencji zdjęte (blizna-556: kadencja zostaje w szczegółach treningu) */
  const rozw = s.$('fz-c-forma');
  assert.deepEqual(s.klasa('fz-n-szacunek', rozw).map((e) => e.textContent), [Z.DOPISEK]); assert.equal(s.klasa('fz-n-kadencja', rozw).length, 0); assert.doesNotMatch(s.root.textContent, /[Kk]adencj/);
  assert.ok(!s.karta().textContent.includes(Z.DOPISEK)); assert.doesNotMatch(s.root.textContent, /gotowo|\/100/i, 'liczba gotowości nie wraca');
  /* kontekst synchroniczny, pusty, rzucający i odrzucony: zakładka działa, zdanie bez szczegółów konta */
  for (const [opis, k] of [['obiekt', () => ({ zegarek: true })], ['brak funkcji', undefined], ['null', () => null], ['rzuca', () => { throw new Error('x'); }], ['odrzucony', () => Promise.reject(new Error('x'))], ['napis', () => 'x']]) {
    s = swiat(); assert.equal(await s.F.zaladuj(wejscie(s, forma(0, 50, 50), k)), 'ok', opis); assert.equal(s.karta().hidden, false, opis);
    assert.deepEqual(teksty(s, 'fz-zdanie'), [opis === 'obiekt' ? s.Z.WYJATKI.zegarek[0] : s.Z.ZDANIA['rytm|stoi'][0]], opis);
    assert.equal(s.klasa('fz-n-kadencja').length, 0, 'bez kadencji nie ma zdania o kadencji');
  }
  /* pod progiem: karta z licznikiem; w rozwinięciu bez dopisku o szacunku */
  s = swiat(); assert.equal(await s.F.zaladuj(wejscie(s, forma(0, 3, null, 3))), 'ok'); assert.deepEqual(teksty(s, 'fz-licznik'), ['3/' + s.Z.PROGI.progDanych + ' treningów']); assert.equal(s.klasa('fz-n-szacunek').length, 0);
  /* dzień z bazy trafia do karty: start za 5 dni od „dziś” z odpowiedzi funkcji bazy */
  s = swiat(); await s.F.zaladuj(wejscie(s, forma(s.Z.PROGI.swiezy + 5, 60, 50, 30, { starty: ['2026-12-13'] }))); assert.deepEqual(teksty(s, 'fz-zdanie'), [s.Z.WYJATKI.start.replace('{N}', s.Z.dni(5))]);
  /* karta widoczna z poprzedniego wejścia znika, gdy konto okazuje się puste albo forma się nie wczyta */
  for (const [f2, stat2, wynik2] of [[forma(0, 0, 0, 0), Object.assign({}, ODP, { calosc: okres(0, 0) }), 'pusto'], ['blad', undefined, 'blad-formy']]) {
    s = swiat(); await s.F.zaladuj(wejscie(s, forma(0, 50, 50))); assert.equal(s.karta().hidden, false); s.pamiec.removeItem(s.F.KLUCZ + 'A');
    assert.equal(await s.F.zaladuj(wejscie(s, f2, null, stat2)), wynik2); assert.equal(s.karta().hidden, true, wynik2);
  }
  s = swiat(); await s.F.zaladuj(wejscie(s, forma(0, 50, 50))); s.pamiec.removeItem(s.F.KLUCZ + 'A'); assert.equal(await s.F.zaladuj(wejscie(s, 'blad', null, 'blad')), 'blad'); assert.equal(s.karta().hidden, true, 'błąd wszystkiego');
  /* nowe konto, błąd formy, błąd wszystkiego: karty nie ma */
  s = swiat(); const pusta = Object.assign({}, ODP, { calosc: okres(0, 0) }); assert.equal(await s.F.zaladuj(wejscie(s, forma(0, 0, 0, 0), null, pusta)), 'pusto'); assert.equal(s.karta().hidden, true);
  s = swiat(); assert.equal(await s.F.zaladuj(wejscie(s, 'blad')), 'blad-formy'); assert.equal(s.karta().hidden, true);
  s = swiat(); assert.equal(await s.F.zaladuj(wejscie(s, 'blad', null, 'blad')), 'blad'); assert.equal(s.karta().hidden, true);
  /* po błędzie i ponownym wczytaniu karta wraca */
  s = swiat(); await s.F.zaladuj(wejscie(s, 'blad')); assert.equal(await s.F.zaladuj(wejscie(s, forma(0, 50, 50))), 'ok'); assert.equal(s.karta().hidden, false);
  /* stan z pamięci (bez sieci): karta z ostatnich liczb, bez zdania o kadencji */
  s = swiat(); await s.F.zaladuj(wejscie(s, forma(0, 50, 50, 30, { kadencja: 170 }))); assert.equal(await s.F.zaladuj(wejscie(s, 'blad', null, 'blad')), 'stan');
  assert.equal(s.karta().hidden, false); assert.deepEqual(teksty(s, 'fz-zdanie'), [s.Z.ZDANIA['rytm|stoi'][0]]); assert.equal(s.klasa('fz-n-kadencja').length, 0);
});

test('(5) zawodnik.html: baner, blok „Twoja gotowość” i martwe bloki zdjęte; kontekst konta bez własnych progów i bez liczenia formy', async () => {
  const a = STRONA.indexOf('<div id="section-forma"'), sek = STRONA.slice(a, STRONA.indexOf('(function resolveDataIc(){', a));
  for (const zdjete of ['forma-hero-banner', 'forma-baner-wynik', 'forma-baner-num', 'baner-forma-bg', 'id="odprawa"', 'odprawa-tresc', 'odprawa-data', 'Twoja gotowość', 'id="forma-story', 'id="forma-zone"', 'WCZYTUJĘ FORMĘ'])
    assert.ok(!STRONA.includes(zdjete), 'zostało: ' + zdjete);
  for (const zdjete of ['_renderOdprawa', '_sparkT', 'Co wpływa na gotowość', 'Organizm jeszcze pracuje', 'GOTOWOSC-GPT', '_gval', 'formaSeria(']) assert.ok(!STRONA.includes(zdjete), 'zostało: ' + zdjete);
  const kol = ['id="fz-pasek" hidden', 'id="fz-forma-karta" hidden', 'id="fz-gora"', 'id="fz-reszta"', 'id="forma-km-longterm-card"', 'id="fz-lista"'];
  let p = -1; for (const k of kol) { assert.equal(sek.split(k).length, 2, 'raz: ' + k); const i = sek.indexOf(k); assert.ok(i > p, 'kolejność: ' + k); p = i; }
  for (const klasa of ['.fz-stan{', '.fz-zdanie{', '.fz-plan{', '.fz-licznik{', '.fz-pasek3-tor{', '.fz-pasek3-zn{', '.fz-pasek3-pod{', '.fz-stan-zmeczony{', '.fz-stan-rytm{', '.fz-stan-swiezy{']) assert.equal(sek.split(klasa).length, 2, klasa);
  assert.match(sek, /\.fz-zdanie\{[^}]*overflow-wrap:anywhere;/, 'długie zdanie się zawija'); assert.match(sek, /\.fz-stan\{[^}]*white-space:nowrap;/);
  const wej = STRONA.slice(STRONA.indexOf('window.loadFormaSection = async function() {'), STRONA.indexOf('/* blizna-548: kontekst konta do JEDNEGO zdania'));
  assert.equal(wej.split('    kontekst: _formaKontekst,\n').length, 2); assert.ok(!wej.includes('Odprawa()'), 'wejście nie woła już odprawy');
  const f0 = STRONA.indexOf('async function _formaKontekst() {'), zrodlo = STRONA.slice(f0, STRONA.indexOf('\n}\n', f0) + 3);
  assert.ok(f0 > 0 && zrodlo.length < 1700, 'kontekst jest krótki: ' + zrodlo.length);
  assert.equal(zrodlo.split('window.BM_FORMA_ZDANIE.sygnalZegarka(pomiary)').length, 2, 'sygnał z zegarka liczy moduł zdań');
  assert.doesNotMatch(zrodlo, /innerHTML|formaTRIMP|training_logs|> 5\b|0\.15|< 40\b|tsb|ctl|atl/, 'bez progów na sztywno i bez liczenia formy');
  /* uruchomienie na atrapach */
  const uruchom = async (o) => {
    const zapytania = [];
    /* zegar stały: okno 21 dni pomiarów liczy się od tej chwili, nie od dnia uruchomienia testu */
    const STALY = Date.UTC(2031, 4, 6, 10), Zegar = class extends Date { constructor(...x) { if (x.length) super(...x); else super(STALY); } static now() { return STALY; } };
    const ctx = vm.createContext({ console, _athleteId: 'A', Promise, Date: Zegar, parseFloat, Math, String,
      _getWellness: o.wellness || (async () => []),
      sb: { from: (t) => { const q = { t, w: [] }; zapytania.push(q); const l = { select: (x) => { q.select = x; return l; }, eq: (k, v) => { q.w.push([k, v]); return l; }, then: (ok, zle) => Promise.resolve().then(() => { if (o.planBlad) throw new Error('x'); return { data: o.plan || [], error: null }; }).then(ok, zle) }; return l; } } });
    ctx.window = ctx; ctx._brakTrenera = o.brakTrenera; ctx._aktywnaKontuzja = o.kontuzja || null; ctx._dzienWaw = () => '2031-05-07';   /* inny niż dzień UTC stałego zegara: plan pytamy po dniu warszawskim */
    vm.runInContext(ZDANIA, ctx); vm.runInContext(zrodlo + '\nthis.__f = _formaKontekst;', ctx);
    return { k: JSON.parse(JSON.stringify(await ctx.__f())), zapytania };
  };
  const mocno = [{ date: '2031-05-06', resting_hr: 70 }].concat(Array.from({ length: 5 }, (_, i) => ({ date: '2031-05-0' + (1 + i), resting_hr: 50 })));
  let w = await uruchom({ brakTrenera: false, plan: [{ type: 'Spokojny', distance_km: '8.00' }, { type: 'Siłownia', distance_km: null }, { type: '', distance_km: 3 }], wellness: async () => mocno });
  assert.deepEqual(w.k, { trener: true, kontuzja: false, zegarek: true, planDzis: 'Spokojny 8 km, Siłownia' });
  assert.deepEqual(w.zapytania.map((q) => [q.t, q.select, q.w]), [['trainings', 'type,distance_km', [['athlete_id', 'A'], ['date', '2031-05-07']]]], 'jedno zapytanie o plan na dziś, po dniu warszawskim');
  w = await uruchom({ brakTrenera: false, plan: [{ type: 'Tempo', distance_km: 10.46 }] }); assert.equal(w.k.planDzis, 'Tempo 10,5 km'); assert.equal(w.k.zegarek, false);
  w = await uruchom({ brakTrenera: true, plan: [{ type: 'Spokojny', distance_km: 8 }], kontuzja: { id: 1 } }); assert.deepEqual(w.k, { trener: false, kontuzja: true, zegarek: false, planDzis: null }); assert.equal(w.zapytania.length, 0, 'bez trenera nie pytamy o plan');
  w = await uruchom({ brakTrenera: null }); assert.equal(w.k.trener, false, 'nieznany stan trenera to nie „ma trenera”');
  w = await uruchom({ brakTrenera: false, planBlad: true, wellness: async () => { throw new Error('x'); } }); assert.deepEqual(w.k, { trener: true, kontuzja: false, zegarek: false, planDzis: null }, 'błędy części nie zrywają całości');
  w = await uruchom({ brakTrenera: false, wellness: async () => [{ date: '2031-05-06', resting_hr: 70 }].concat(Array.from({ length: 5 }, () => ({ date: '2031-04-14', resting_hr: 50 }))) });
  assert.equal(w.k.zegarek, false, 'pomiary starsze niż 21 dni nie są normą');
  w = await uruchom({ brakTrenera: false, wellness: async () => [{ date: '2031-05-06', resting_hr: 70 }].concat(Array.from({ length: 5 }, () => ({ date: '2031-04-15', resting_hr: 50 }))) });
  assert.equal(w.k.zegarek, true, 'pomiar sprzed równo 21 dni jeszcze się liczy');
});

test('(6) bm_gotowosc: zapis z identyfikatorem konta tylko z zakładki zawodnika; znika przy wylogowaniu i przy wejściu innego konta', async () => {
  const w = zaladujSb().window;
  const pam = (pocz) => { const d = Object.assign({}, pocz); return { d, getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: (k) => { delete d[k]; } }; };
  assert.equal(typeof w.gotowoscWyczysc, 'function');
  let p = pam({ bm_gotowosc: JSON.stringify({ g: 60, d: '2026-12-08', k: 'A' }), bm_theme: 'x' });
  assert.equal(w.gotowoscWyczysc('A', p), false); assert.ok('bm_gotowosc' in p.d, 'zapis tego konta zostaje');
  assert.equal(w.gotowoscWyczysc('B', p), true); assert.deepEqual(Object.keys(p.d), ['bm_theme'], 'zapis innego konta znika, reszta pamięci nietknięta');
  p = pam({ bm_gotowosc: JSON.stringify({ g: 60, d: '2026-12-08' }) }); assert.equal(w.gotowoscWyczysc('A', p), true, 'stary zapis bez identyfikatora też znika');
  p = pam({ bm_gotowosc: 'to nie jest json' }); assert.equal(w.gotowoscWyczysc('A', p), true);
  p = pam({ bm_gotowosc: JSON.stringify({ g: 60, d: '2026-12-08', k: 'A' }) }); assert.equal(w.gotowoscWyczysc(undefined, p), true, 'bez identyfikatora (wylogowanie) znika zawsze'); assert.deepEqual(Object.keys(p.d), []);
  assert.equal(w.gotowoscWyczysc('A', pam({})), false); for (const zla of [{}, { getItem() { throw new Error('x'); } }]) assert.equal(w.gotowoscWyczysc('A', zla), false);
  const sb = czytaj(SB), zap = sb.slice(sb.indexOf("if (px === 'forma') localStorage.setItem('bm_gotowosc'"), sb.indexOf("if (px === 'forma') localStorage.setItem('bm_gotowosc'") + 260);
  assert.equal(sb.split("localStorage.setItem('bm_gotowosc'").length, 2, 'jedno miejsce zapisu'); assert.match(zap, /k: athleteId,/); assert.ok(sb.includes("if (px === 'forma') localStorage.setItem('bm_gotowosc'"), 'podgląd trenera nie zapisuje cudzej formy');
  /* zakładka przy wejściu usuwa zapis innego konta, własny zostawia */
  const s = swiat(); s.g.gotowoscWyczysc = (id, pamiec) => w.gotowoscWyczysc(id, pamiec);
  s.dane.bm_gotowosc = JSON.stringify({ g: 60, d: '2026-12-08', k: 'INNE' }); await s.F.zaladuj(wejscie(s, forma(0, 50, 50))); assert.ok(!('bm_gotowosc' in s.dane));
  s.dane.bm_gotowosc = JSON.stringify({ g: 60, d: '2026-12-08', k: 'A' }); await s.F.zaladuj(wejscie(s, forma(0, 50, 50))); assert.ok('bm_gotowosc' in s.dane);
  const rz = swiat(); rz.g.gotowoscWyczysc = () => { throw new Error('x'); }; assert.equal(await rz.F.zaladuj(wejscie(rz, forma(0, 50, 50))), 'ok', 'błąd czyszczenia nie zrywa zakładki');
  /* wylogowanie na banerze sesji */
  assert.match(czytaj('index.html'), /try \{ window\.formaStanWyczysc\(\); \} catch \(e\) \{\}[^\n]*\n {2}try \{ window\.gotowoscWyczysc\(\); \} catch \(e\) \{\}\n/);
  assert.match(czytaj('login.html'), /\n {2}try \{ localStorage\.removeItem\('bm_gotowosc'\); \} catch \(e\) \{\}\n/);
  /* wynik rysownika niesie daty startów; kadencji już nie (blizna-556) */
  assert.match(sb, /\n {6}starty: _datyStartow,\n/); assert.doesNotMatch(sb, /\n {6}kadencja: \(logs/);
  assert.match(sb, /_datyStartow = rg\.filter\(r => r && r\.date\)\.map\(r => String\(r\.date\)\.slice\(0, 10\)\);/);
  const t = czytaj('tests/blizna-548-forma-karta.test.js');
  assert.doesNotMatch(t, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i); assert.doesNotMatch(t, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
});
