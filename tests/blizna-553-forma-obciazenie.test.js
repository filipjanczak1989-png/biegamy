/* BLIZNA 553 (Filip 8.12.2026, runda 2 zakładki Forma, paczka 8): Obciążenie mówi słowem, co znaczy liczba.
   Co było źle: wiersz pokazywał „tydzień 200 · średnio 559”, czyli tydzień W TOKU na tle średniej liczonej razem z nim; liczba nie miała
   jednostki ani oceny; tygodnie były cięte zegarem urządzenia, a kilometry obok czasem warszawskim; dymek mówił „TRIMP”.
   Zasady, których pilnuje ten plik:
   1) słowo (lekki, typowy, ciężki tydzień) dostaje OSTATNI PEŁNY tydzień na tle własnej średniej z wcześniejszych tygodni;
   2) bieżący tydzień jest podpisany „w toku” i słowa nie dostaje;
   3) tygodnie sprzed pierwszego treningu nie wchodzą do średniej; poniżej progu tygodni słowa nie ma;
   4) tydzień jest warszawski, od poniedziałku: północ w Warszawie i zmiana czasu nie przesuwają treningu do innego tygodnia;
   5) jednostka to „pkt”, z jednym zdaniem objaśnienia; progi i zdania są stałymi modułu zdań. */
'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { zaladujSb, stabilnyDom } = require('./_srodowisko.js');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const ZDANIE = czytaj('js/forma-zdanie.mjs'), ZAKLADKA = czytaj('js/forma-zakladka.mjs');
const goly = (x) => JSON.parse(JSON.stringify(x));

const modul = (zeZdaniami) => { const g = vm.createContext({ document: null, navigator: { onLine: true }, console }); if (zeZdaniami !== false) vm.runInContext(ZDANIE, g); vm.runInContext(ZAKLADKA, g); return { F: g.BM_FORMA_ZAKLADKA, Z: g.BM_FORMA_ZDANIE }; };
const forma = (tygodnie) => ({ ctl: 52.4, atl: 58.1, tsb: -5.7, ctl30: 44.2, logow: 40, bezCzasu: 0, wykres: true, tygodnie: tygodnie.map((trimp) => ({ trimp })) });
const PUNKTY = 'Punkty obciążenia liczymy z czasu, rodzaju treningu i samopoczucia.';

test('(1) słowo dla ostatniego pełnego tygodnia na tle wcześniejszych; bieżący tydzień „w toku” bez słowa', () => {
  const { F, Z } = modul(), W = (t) => F.wiersze(forma(t));
  assert.equal(Z.PROGI.lekkiProc, 70); assert.equal(Z.PROGI.ciezkiProc, 130); assert.equal(Z.PROGI.tygodniDoSredniej, 4);
  let w = W([410, 455, 300, 520, 560, 380, 540, 210]);
  assert.equal(w.obciazenie, 'typowy tydzień · 540 pkt', 'ocenia się tydzień przedostatni (pełny), nie 210 w toku');
  assert.equal(w.obcZdanie, 'Ostatni pełny tydzień: 540 pkt, typowy tydzień. Twoja średnia z 6 wcześniejszych tygodni: 438 pkt. Bieżący tydzień jest w toku: 210 pkt. ' + PUNKTY);
  /* tydzień w toku nie zmienia ani słowa, ani średniej */
  for (const b of [0, 5, 2000]) { const x = W([410, 455, 300, 520, 560, 380, 540, b]); assert.equal(x.obciazenie, 'typowy tydzień · 540 pkt'); assert.match(x.obcZdanie, new RegExp('średnia z 6 wcześniejszych tygodni: 438 pkt\\. Bieżący tydzień jest w toku: ' + b + ' pkt\\.')); }
  /* oceniany tydzień nie wchodzi do własnej średniej */
  assert.match(W([100, 100, 100, 100, 100, 100, 900, 0]).obcZdanie, /średnia z 6 wcześniejszych tygodni: 100 pkt/);
  /* progi: poniżej 70 % lekki, powyżej 130 % ciężki, na granicach typowy */
  const na400 = (ost) => W([400, 400, 400, 400, 400, 400, ost, 10]).obciazenie;
  assert.equal(na400(279), 'lekki tydzień · 279 pkt'); assert.equal(na400(280), 'typowy tydzień · 280 pkt'); assert.equal(na400(520), 'typowy tydzień · 520 pkt'); assert.equal(na400(521), 'ciężki tydzień · 521 pkt');
  assert.equal(na400(0), 'lekki tydzień · 0 pkt', 'tydzień bez treningu po regularnych tygodniach to lekki tydzień, nie brak danych');
  for (const s of ['lekki tydzień', 'typowy tydzień', 'ciężki tydzień']) assert.ok(Object.values(Z.OBCIAZENIE).includes(s));
});

test('(2) krótka historia: tygodnie sprzed pierwszego treningu poza średnią; poniżej progu tygodni bez słowa', () => {
  const { F } = modul(), W = (t) => F.wiersze(forma(t));
  /* nowe konto: jeden wcześniejszy tydzień z treningiem to za mało na ocenę (a średnia z pustymi tygodniami dałaby „ciężki”) */
  let w = W([0, 0, 0, 0, 0, 200, 300, 50]);
  assert.equal(w.obciazenie, 'ostatni tydzień 300 pkt'); assert.equal(w.obcZdanie, 'Ostatni pełny tydzień: 300 pkt. Ocenę tygodnia pokażemy po 4 wcześniejszych tygodniach treningów. Bieżący tydzień jest w toku: 50 pkt. ' + PUNKTY);
  assert.equal(W([0, 0, 0, 100, 110, 90, 100, 40]).obciazenie, 'ostatni tydzień 100 pkt', 'trzy wcześniejsze tygodnie: jeszcze bez słowa');
  /* cztery tygodnie od pierwszego treningu wystarczą; przerwa w środku liczy się jako zero */
  w = W([0, 0, 100, 0, 120, 90, 300, 50]); assert.equal(w.obciazenie, 'ciężki tydzień · 300 pkt'); assert.match(w.obcZdanie, /Twoja średnia z 4 wcześniejszych tygodni: 78 pkt\./);
  assert.equal(W([0, 0, 100, 100, 100, 100, 100, 50]).obciazenie, 'typowy tydzień · 100 pkt');
  /* pierwszy tydzień w ogóle: tylko „w toku” */
  w = W([0, 0, 0, 0, 0, 0, 0, 80]); assert.equal(w.obciazenie, 'w toku: 80 pkt', 'przed pierwszym tygodniem nie było pełnego tygodnia'); assert.equal(w.obcZdanie, 'Bieżący tydzień jest w toku: 80 pkt. ' + PUNKTY);
  assert.equal(W([0, 0, 0, 0, 0, 90, 0, 80]).obciazenie, 'ostatni tydzień 0 pkt', 'pusty tydzień po pierwszym treningu to już informacja');
  w = W([80]); assert.equal(w.obciazenie, 'w toku: 80 pkt'); assert.equal(w.obcZdanie, 'Bieżący tydzień jest w toku: 80 pkt. ' + PUNKTY);
  w = W([]); assert.equal(w.obciazenie, ''); assert.equal(w.obcZdanie, '');
  assert.equal(F.wiersze({ logow: 3 }).obcZdanie, ''); assert.equal(F.wiersze(null).obciazenie, '');
  /* śmieci w kubełkach liczą się jako zero, nie psują wiersza */
  assert.equal(F.wiersze({ logow: 9, tygodnie: [{ trimp: 100 }, null, { trimp: 'x' }, { trimp: 100 }, {}, { trimp: 100 }, { trimp: 60 }, { trimp: 1 }] }).obciazenie, 'typowy tydzień · 60 pkt');
  /* bez modułu zdań (strona z pamięci podręcznej bez nowego pliku): liczba bez słowa i bez zdań */
  const bez = modul(false).F.wiersze(forma([410, 455, 300, 520, 560, 380, 540, 210])); assert.equal(bez.obciazenie, 'ostatni tydzień 540 pkt'); assert.equal(bez.obcZdanie, '');
});

test('(3) słupki: tydzień warszawski od poniedziałku; północ w Warszawie i zmiana czasu nie przesuwają treningu; „w toku” zamiast kropki, „pkt” w dymku', () => {
  const ctx = zaladujSb(), dom = stabilnyDom(ctx), D = ctx.Date;
  /* stały zegar: poniedziałek 7.12.2026, 00:30 w Warszawie (w UTC to jeszcze niedziela 23:30) */
  const T = Date.UTC(2026, 11, 6, 23, 30, 0);
  ctx.Date = class extends D { constructor(...a) { super(...(a.length ? a : [T])); } static now() { return T; } };
  const wpis = (kiedy) => ({ logged_at: kiedy, duration: '50:00', training_type: 'Spokojny', feel: 3, distance_km: 9 });
  const logi = [
    wpis('2026-12-06T23:10:00Z'),        /* poniedziałek 7.12, 00:10 w Warszawie: tydzień w toku */
    wpis('2026-12-06T22:30:00Z'),        /* niedziela 6.12, 23:30 w Warszawie: ostatni pełny tydzień */
    wpis('2026-11-29T23:30:00+00:00'),   /* poniedziałek 30.11, 00:30 w Warszawie: ostatni pełny tydzień */
    wpis('2026-11-29T22:59:00Z'),        /* niedziela 29.11, 23:59 w Warszawie: tydzień wcześniej */
    wpis('2026-10-18T22:30:00Z'),        /* czas letni: poniedziałek 19.10, 00:30 w Warszawie: pierwszy z ośmiu tygodni */
    wpis('2026-10-18T21:30:00Z'),        /* czas letni: niedziela 18.10, 23:30 w Warszawie: poza oknem */
  ];
  ctx.__logi = logi;
  const b = goly(vm.runInContext("window._renderFormaWeekly(__logi, 'forma')", ctx)), X = Math.round(ctx.window.formaTRIMP(logi[0]));
  assert.ok(X > 10, 'próbka z niezerowym obciążeniem: ' + X);
  assert.deepEqual(b.map((k) => k.od), ['2026-10-19', '2026-10-26', '2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07']);
  assert.deepEqual(b.map((k) => k.count), [1, 0, 0, 0, 0, 1, 2, 1]); assert.deepEqual(b.map((k) => k.trimp), [X, 0, 0, 0, 0, X, 2 * X, X]);
  assert.deepEqual(b.map((k) => k.wToku), [false, false, false, false, false, false, false, true]);
  assert.deepEqual(b.map((k) => k.lbl), ['19.10', '26.10', '02.11', '09.11', '16.11', '23.11', '30.11', '07.12']);
  assert.equal(b[6].range, '30 lis–6 gru'); assert.equal(b[7].range, '7–13 gru'); assert.equal(b[1].range, '26 paź–1 lis');
  /* dni w tygodniu: poniedziałek i niedziela to dwa różne dni (monotonia liczona z rozkładu, nie z jednego dnia) */
  const sr = 2 * X / 7, sd = Math.sqrt((2 * (X - sr) ** 2 + 5 * sr ** 2) / 7); assert.ok(Math.abs(b[6].mono - sr / sd) < 1e-9, 'monotonia tygodnia z dwoma dniami treningu: ' + b[6].mono);
  const jeden = X / 7, sdJ = Math.sqrt(((X - jeden) ** 2 + 6 * jeden ** 2) / 7); assert.ok(Math.abs(b[7].mono - jeden / sdJ) < 1e-9);
  /* rysunek */
  const html = String(dom.daj('forma-weekly-bars').innerHTML), kol = html.split('class="fwb-bar-wrap"').slice(1);
  assert.equal(kol.length, 8); assert.match(kol[7], /^ data-week="7–13 gru" data-trimp="\d+" data-count="1" data-toku="1" /); assert.ok(kol.slice(0, 7).every((k) => !k.includes('data-toku')));
  const podpisy = kol.map((k) => /class="fwb-lbl"[^>]*>([^<]*)</.exec(k)[1]);
  assert.deepEqual(podpisy, ['19.10', '26.10', '02.11', '09.11', '16.11', '23.11', '30.11', 'w toku']);
  assert.doesNotMatch(html, /border-radius:50%;background:#4ade80/, 'kropka przy bieżącym tygodniu zdjęta: mówi to podpis');
  const zrodlo = czytaj('sb' + '.js'), f = zrodlo.slice(zrodlo.indexOf('  window._renderFormaWeekly = function('), zrodlo.indexOf('  // Types pie renderer'));
  assert.match(f, / pkt<\/b> · ' \+ cn \+ ' ' \+ word \+ \(wrap\.dataset\.toku === '1' \? ' · w toku' : ''\);/); assert.doesNotMatch(f, /TRIMP<\/b>/, 'dymek mówi „pkt”');
  assert.doesNotMatch(f, /getDay\(\)|setHours\(|getDate\(\)|getMonth\(\)/, 'bez zegara urządzenia');
  /* w zwykły dzień tygodnia (środa 9.12, południe) poniedziałek ten sam */
  const T2 = Date.UTC(2026, 11, 9, 11, 0, 0); ctx.Date = class extends D { constructor(...a) { super(...(a.length ? a : [T2])); } static now() { return T2; } };
  assert.equal(goly(vm.runInContext("window._renderFormaWeekly(__logi, 'forma')", ctx))[7].od, '2026-12-07');
  /* niedziela 13.12, 23:30 w Warszawie: dalej ten sam tydzień */
  const T3 = Date.UTC(2026, 11, 13, 22, 30, 0); ctx.Date = class extends D { constructor(...a) { super(...(a.length ? a : [T3])); } static now() { return T3; } };
  assert.equal(goly(vm.runInContext("window._renderFormaWeekly(__logi, 'forma')", ctx))[7].od, '2026-12-07');
  /* wpis bez daty albo z datą nie do odczytania nie zatrzymuje rysowania */
  ctx.__logi = logi.concat([{ logged_at: null, duration: '50:00', training_type: 'Spokojny' }, { logged_at: 'kiedyś', duration: '50:00', training_type: 'Spokojny' }, { duration: '10:00' }]);
  assert.deepEqual(goly(vm.runInContext("window._renderFormaWeekly(__logi, 'forma')", ctx)).map((k) => k.count), [1, 0, 0, 0, 0, 1, 2, 1]);
});

test('(4) wiersz: zdania w rozwinięciu „Obciążenia”; stałe w module zdań', async () => {
  class El {
    constructor(tag) { this.tagName = String(tag).toUpperCase(); this.children = []; this.parentNode = null; this.style = {}; this.attrs = {}; this.className = ''; this.hidden = false; this._t = ''; this.id = ''; }
    appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.push(c); return c; }
    insertBefore(c, przed) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; const i = przed ? this.children.indexOf(przed) : -1; if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); return c; }
    removeChild(c) { const i = this.children.indexOf(c); if (i < 0) throw new Error('removeChild'); this.children.splice(i, 1); c.parentNode = null; return c; }
    get firstChild() { return this.children[0] || null; }
    set textContent(v) { this.children.forEach((c) => { c.parentNode = null; }); this.children = []; this._t = String(v); }
    get textContent() { return this._t + this.children.map((c) => c.textContent).join(''); }
    setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
    addEventListener() {} querySelectorAll() { return []; }
  }
  const szukaj = (e, f, out) => { if (f(e)) out.push(e); e.children.forEach((c) => szukaj(c, f, out)); return out; };
  const root = new El('body'), dodaj = (rodzic, tag, id) => { const e = new El(tag); e.id = id; rodzic.appendChild(e); return e; };
  ['fz-pasek', 'fz-forma-karta', 'fz-gora', 'fz-reszta'].forEach((id) => dodaj(root, 'div', id));
  const lista = dodaj(root.children[3], 'div', 'fz-lista'); dodaj(lista, 'div', 'fz-lista-blad');
  for (const k of ['forma', 'trend', 'obciazenie']) { const wi = dodaj(lista, 'div', 'fz-w-' + k), n = dodaj(wi, 'button', 'fz-n-' + k), c = dodaj(wi, 'div', 'fz-c-' + k); n.setAttribute('aria-expanded', 'false'); dodaj(n, 'em', 'fz-l-' + k); c.hidden = true; }
  dodaj(root.children[3], 'div', 'fz-obc-slupki');
  const doc = { createElement: (t) => new El(t), createTextNode: (t) => { const e = new El('#text'); e._t = String(t); return e; }, getElementById: (id) => szukaj(root, (e) => e.id === id, [])[0] || null };
  const dane = {}, pamiec = { get length() { return Object.keys(dane).length; }, key: (i) => Object.keys(dane)[i] || null, getItem: (k) => (k in dane ? dane[k] : null), setItem: (k, v) => { dane[k] = String(v); }, removeItem: (k) => { delete dane[k]; } };
  const g = vm.createContext({ document: doc, localStorage: pamiec, navigator: { onLine: true }, console });
  vm.runInContext(ZDANIE, g); vm.runInContext(ZAKLADKA, g);
  const F = g.BM_FORMA_ZAKLADKA, Z = g.BM_FORMA_ZDANIE, $ = doc.getElementById;
  const okres = (od, km, n) => ({ od, treningi: n, liczba: n, km, czas_s: n * 3000, inne_liczba: 0, inne_km: 0 });
  const stat = { dzis: '2026-12-08', tydzien: okres('2026-12-07', 18.2, 2), poprzedni_tydzien: okres('2026-11-30', 46.4, 4), miesiac: okres('2026-12-01', 64.3, 6), rok: okres('2026-01-01', 2105.4, 212), calosc: okres('2023-03-04', 3945.2, 480), tygodnie: [], miesiace: [], lata: [] };
  const wczytaj = (t) => F.zaladuj({ doc, athleteId: 'A', pamiec, teraz: Date.UTC(2026, 11, 8, 6, 40), sb: { rpc: () => Promise.resolve({ data: stat, error: null }) }, forma: () => Promise.resolve(forma(t)) });
  const notki = () => $('fz-c-obciazenie').children.filter((e) => (' ' + e.className + ' ').includes(' fz-n-obc ')).map((e) => e.textContent);
  assert.equal(await wczytaj([410, 455, 300, 520, 560, 380, 540, 210]), 'ok');
  assert.equal($('fz-l-obciazenie').textContent, 'typowy tydzień · 540 pkt');
  assert.deepEqual(notki(), ['Ostatni pełny tydzień: 540 pkt, typowy tydzień. Twoja średnia z 6 wcześniejszych tygodni: 438 pkt. Bieżący tydzień jest w toku: 210 pkt. ' + PUNKTY]);
  await wczytaj([400, 400, 400, 400, 400, 400, 700, 0]); assert.equal($('fz-l-obciazenie').textContent, 'ciężki tydzień · 700 pkt'); assert.equal(notki().length, 1, 'jedna notka także po drugim wczytaniu'); assert.match(notki()[0], /700 pkt, ciężki tydzień\./);
  await wczytaj([]); assert.deepEqual(notki(), []); assert.equal($('fz-l-obciazenie').textContent, '');
  assert.deepEqual(goly(Z.OBC_ZDANIA), { pelny: 'Ostatni pełny tydzień: {P} pkt, {S}. Twoja średnia z {K} wcześniejszych tygodni: {M} pkt.', bezSlowa: 'Ostatni pełny tydzień: {P} pkt. Ocenę tygodnia pokażemy po {N} wcześniejszych tygodniach treningów.',
    wToku: 'Bieżący tydzień jest w toku: {B} pkt.', punkty: PUNKTY });
  assert.doesNotMatch(ZAKLADKA, /"tydzień " \+ tyg\[tyg\.length - 1\] \+ " · średnio "/, 'stary wiersz (tydzień w toku na tle średniej razem z nim) zdjęty');
  const t0 = czytaj('tests/blizna-553-forma-obciazenie.test.js');
  assert.doesNotMatch(t0, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i); assert.doesNotMatch(t0, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
});
