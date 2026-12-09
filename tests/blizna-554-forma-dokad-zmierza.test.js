/* BLIZNA 554 (Filip 8.12.2026, runda 2 zakładki Forma, paczka 9): dział „Dokąd to zmierza”.
   Co było źle: o najbliższym starcie mówiła tylko ramka schowana pod wykresem trendu; predykcje nie mówiły, z których rekordów
   i z którego roku są policzone, więc szacunek z wyniku sprzed lat wyglądał jak dzisiejszy.
   Zasady, których pilnuje ten plik:
   1) wiersz „Do startu” jest tylko wtedy, gdy zawodnik ma start dziś albo później; pokazuje najbliższy: liczbę dni, nazwę i datę;
   2) podpis predykcji wymienia rekordy z rokiem; dawny wynik (reguła modułu zdań: ponad 6 miesięcy od końca roku rekordu)
      i spadek kondycji o ponad 10 % dostają osobne zdanie; podpis nie zależy od kolejności odpowiedzi (predykcje, forma);
   3) nagłówek działu widać tylko nad choć jednym wierszem;
   4) zdania są stałymi modułu zdań; baza zna tylko rok rekordu, więc miesiąca w podpisie nie ma. */
'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MODUL = czytaj('js/forma-zakladka.mjs'), ZDANIA = czytaj('js/forma-zdanie.mjs'), STRONA = czytaj('zawodnik.html'), RYSOWNIK = czytaj('sb' + '.js');
const WIERSZE = ['forma', 'trend', 'obciazenie', 'rekordy', 'start', 'predykcje', 'wiecej', 'porownaj'];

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
  WIERSZE.filter((k) => !(o.bez || []).includes(k)).forEach((k) => {
    if (k === 'start' && o.bezNaglowka !== true) dodaj(lista, 'div', 'fz-dzial-dokad', 'fz-dzial').hidden = true;
    const w = dodaj(lista, 'div', 'fz-w-' + k, 'fz-w'), n = dodaj(w, 'button', 'fz-n-' + k, 'fz-wn'); n.setAttribute('aria-expanded', 'false');
    if (['start', 'predykcje', 'rekordy'].includes(k)) w.hidden = true;
    dodaj(n, 'em', 'fz-l-' + k); const c = dodaj(w, 'div', 'fz-c-' + k, 'fz-wc'); c.hidden = true;
    if (k === 'forma') dodaj(c, 'div', 'fz-forma-kafle');
    if (k === 'start') dodaj(c, 'div', 'fz-start-tresc', 'fz-notka');
  });
  const doc = { createElement: (t) => new El(t), createTextNode: (t) => { const e = new El('#text'); e._t = String(t); return e; }, getElementById: (id) => szukaj(root, (e) => e.id === id, [])[0] || null };
  const dane = {}, pamiec = { get length() { return Object.keys(dane).length; }, key: (i) => Object.keys(dane)[i] || null, getItem: (k) => (k in dane ? dane[k] : null), setItem: (k, v) => { dane[k] = String(v); }, removeItem: (k) => { delete dane[k]; } };
  const g = vm.createContext({ document: doc, localStorage: pamiec, navigator: { onLine: true }, console });
  if (o.bezZdan !== true) vm.runInContext(ZDANIA, g, { filename: 'js/forma-zdanie.mjs' });
  vm.runInContext(MODUL, g, { filename: 'js/forma-zakladka.mjs' });
  const klasa = (k, od) => szukaj(od || root, (e) => (' ' + e.className + ' ').includes(' ' + k + ' '), []);
  return { g, F: g.BM_FORMA_ZAKLADKA, Z: g.BM_FORMA_ZDANIE, doc, $: doc.getElementById, root, pamiec, dane, klasa };
}
const forma = (ctl, ctl30, starty) => ({ ctl, atl: ctl, tsb: 0, ctl30, logow: 30, bezCzasu: 0, wykres: true, tygodnie: [{ trimp: 100 }], zegarek: null, starty: [], startyOpis: starty, kadencja: null });
const okres = (km, n) => ({ od: '2026-12-07', treningi: n, liczba: n, km, czas_s: null, inne_liczba: 0, inne_km: 0 });
const ODP = (dzis) => ({ dzis: dzis || '2026-12-08', tydzien: okres(18, 2), poprzedni_tydzien: okres(40, 4), miesiac: okres(60, 6), rok: okres(2000, 200), calosc: okres(3000, 300), tygodnie: [], miesiace: [], lata: [] });
const wejscie = (s, f, dzis, stat) => ({ doc: s.doc, athleteId: 'A', pamiec: s.pamiec, teraz: Date.UTC(2026, 11, 8, 6, 40),
  sb: { rpc: () => (stat === 'blad' ? Promise.reject(new Error('x')) : Promise.resolve({ data: ODP(dzis), error: null })) }, forma: () => (f === 'blad' ? Promise.reject(new Error('x')) : Promise.resolve(f)) });
const start = (s) => ({ ukryty: s.$('fz-w-start').hidden, wiersz: s.$('fz-l-start').textContent, tresc: s.$('fz-start-tresc').textContent, dzial: s.$('fz-dzial-dokad').hidden });
const podpis = (s) => s.klasa('fz-n-pred', s.$('fz-c-predykcje')).map((e) => e.textContent);
const R10 = { n: '10 km', czas: '44:12', rok: 2026 }, RPOL = { n: 'Półmaraton', czas: '1:38:00', rok: 2023 }, R5 = { n: '5 km', czas: '21:12', rok: null };

test('(1) „Do startu”: tylko z celem dziś albo później; najbliższy start z liczbą dni, nazwą i datą', async () => {
  const mik = { data: '2026-12-13', nazwa: 'Bieg Mikołajkowy' }, wio = { data: '2027-04-11', nazwa: 'Półmaraton Wiosenny' };
  let s = swiat(); assert.equal(await s.F.zaladuj(wejscie(s, forma(50, 50, [wio, mik, { data: '2026-11-11', nazwa: 'Bieg Niepodległości' }]))), 'ok');
  assert.deepEqual(start(s), { ukryty: false, wiersz: 'za 5 dni · Bieg Mikołajkowy', tresc: 'Bieg Mikołajkowy, 13 grudnia 2026. Do startu 5 dni.', dzial: false });
  assert.equal(s.$('fz-n-start').getAttribute('aria-expanded'), 'false', 'wiersz zwinięty');
  const po = async (starty, dzis) => { const x = swiat(); await x.F.zaladuj(wejscie(x, forma(50, 50, starty), dzis)); return start(x); };
  assert.deepEqual(await po([mik], '2026-12-13'), { ukryty: false, wiersz: 'dziś · Bieg Mikołajkowy', tresc: 'Bieg Mikołajkowy, 13 grudnia 2026. Start dziś.', dzial: false });
  assert.deepEqual(await po([mik], '2026-12-12'), { ukryty: false, wiersz: 'jutro · Bieg Mikołajkowy', tresc: 'Bieg Mikołajkowy, 13 grudnia 2026. Start jutro.', dzial: false });
  assert.deepEqual(await po([mik], '2026-12-11'), { ukryty: false, wiersz: 'za 2 dni · Bieg Mikołajkowy', tresc: 'Bieg Mikołajkowy, 13 grudnia 2026. Do startu 2 dni.', dzial: false });
  assert.deepEqual(await po([mik], '2026-12-14'), { ukryty: true, wiersz: '', tresc: '', dzial: true }, 'dzień po starcie wiersza nie ma');
  assert.deepEqual(await po([wio, mik], '2026-12-14'), { ukryty: false, wiersz: 'za 118 dni · Półmaraton Wiosenny', tresc: 'Półmaraton Wiosenny, 11 kwietnia 2027. Do startu 118 dni.', dzial: false });
  /* start bez nazwy; nazwa z samych odstępów; ta sama data: pierwszy z listy */
  assert.deepEqual(await po([{ data: '2026-12-13', nazwa: '' }]), { ukryty: false, wiersz: 'za 5 dni', tresc: 'Start 13 grudnia 2026. Do startu 5 dni.', dzial: false });
  assert.equal((await po([{ data: '2026-12-13', nazwa: '   ' }])).wiersz, 'za 5 dni'); assert.equal((await po([{ data: '2026-12-13' }])).tresc, 'Start 13 grudnia 2026. Do startu 5 dni.');
  assert.equal((await po([{ data: '2026-12-13', nazwa: 'Pierwszy' }, { data: '2026-12-13', nazwa: 'Drugi' }])).wiersz, 'za 5 dni · Pierwszy');
  assert.equal((await po([{ data: '2026-12-13T09:00:00+01:00', nazwa: 'Z godziną' }])).wiersz, 'za 5 dni · Z godziną');
  /* brak celu i śmieci */
  for (const zle of [undefined, null, [], 'x', [null, 7, {}, { data: 'kiedyś', nazwa: 'x' }, { data: 'nie-data' }]]) assert.deepEqual(await po(zle), { ukryty: true, wiersz: '', tresc: '', dzial: true }, JSON.stringify(zle));
  /* funkcja sama: bez „dziś” nie zgaduje */
  assert.equal(s.F.najblizszyStart([mik], null), null); assert.equal(s.F.najblizszyStart([mik], 'dziś'), null);
  assert.equal(JSON.stringify(s.F.najblizszyStart([wio, mik], '2026-12-08')), JSON.stringify({ dni: 5, data: '2026-12-13T00:00:00.000Z', nazwa: 'Bieg Mikołajkowy' }));
  assert.equal(s.F.najblizszyStart([mik], '2026-12-13').dni, 0);
});

test('(2) „Do startu” znika razem z celem i z formą; rozwinięty wiersz zwija się przy znikaniu', async () => {
  const mik = { data: '2026-12-13', nazwa: 'Bieg Mikołajkowy' };
  const s = swiat(); await s.F.zaladuj(wejscie(s, forma(50, 50, [mik]))); assert.equal(start(s).ukryty, false);
  s.F.przelacz(s.doc, 'start'); assert.equal(s.$('fz-c-start').hidden, false); assert.equal(s.$('fz-n-start').getAttribute('aria-expanded'), 'true');
  await s.F.zaladuj(wejscie(s, forma(50, 50, [mik]))); assert.equal(s.$('fz-c-start').hidden, false, 'odświeżenie nie zwija otwartego wiersza');
  await s.F.zaladuj(wejscie(s, forma(50, 50, [])));
  assert.deepEqual(start(s), { ukryty: true, wiersz: '', tresc: '', dzial: true }); assert.equal(s.$('fz-c-start').hidden, true); assert.equal(s.$('fz-n-start').getAttribute('aria-expanded'), 'false');
  /* padła forma (bez zapisanego stanu): startu nie znamy, wiersza nie ma */
  const b = swiat(); await b.F.zaladuj(wejscie(b, forma(50, 50, [mik]))); b.pamiec.removeItem(b.F.KLUCZ + 'A');
  assert.equal(await b.F.zaladuj(wejscie(b, 'blad')), 'blad-formy'); assert.deepEqual(start(b), { ukryty: true, wiersz: '', tresc: '', dzial: true });
  /* z zapisanego stanu (bez sieci) wiersza nie ma: nazw startów nie trzymamy w pamięci urządzenia */
  const z = swiat(); await z.F.zaladuj(wejscie(z, forma(50, 50, [mik]))); assert.equal(await z.F.zaladuj(wejscie(z, 'blad', null, 'blad')), 'stan'); assert.equal(start(z).ukryty, true);
  assert.ok(!JSON.stringify(z.dane).includes('Mikołajkowy'));
  /* strona bez wiersza albo bez nagłówka, moduł bez zdań: nic się nie wywraca */
  const bezW = swiat({ bez: ['start'], bezNaglowka: true }); assert.equal(await bezW.F.zaladuj(wejscie(bezW, forma(50, 50, [mik]))), 'ok'); bezW.F.predykcje(bezW.doc, [R10]);
  const bezN = swiat({ bezNaglowka: true }); assert.equal(await bezN.F.zaladuj(wejscie(bezN, forma(50, 50, [mik]))), 'ok'); assert.equal(bezN.$('fz-w-start').hidden, false);
  const bezZ = swiat({ bezZdan: true }); assert.equal(await bezZ.F.zaladuj(wejscie(bezZ, forma(50, 50, [mik]))), 'ok'); assert.equal(bezZ.$('fz-w-start').hidden, true);
  bezZ.F.predykcje(bezZ.doc, [R10]); assert.equal(bezZ.$('fz-w-predykcje').hidden, false); assert.equal(bezZ.klasa('fz-n-pred').length, 0); assert.equal(bezZ.$('fz-dzial-dokad').hidden, false);
});

test('(3) podpis predykcji: rekordy z rokiem, dawny wynik i spadek kondycji; kolejność odpowiedzi bez znaczenia', async () => {
  const ZR = 'Szacunki liczymy z Twoich rekordów: ', DAWNE = (l) => 'Dawne wyniki: ' + l + '. Szacunki z nich mogą być dziś za szybkie.';
  let s = swiat(); await s.F.zaladuj(wejscie(s, forma(50, 50)));
  s.F.predykcje(s.doc, [R5, R10, RPOL]);
  assert.deepEqual(podpis(s), [ZR + '5 km, 10 km (2026), półmaraton (2023). ' + DAWNE('półmaraton (2023)')]);
  assert.equal(s.$('fz-l-predykcje').textContent, 'z rekordu: 10 km 44:12 (2026)', 'blizna-556: wiersz pokazuje najnowszy rekord z rokiem'); assert.equal(s.$('fz-dzial-dokad').hidden, false);
  assert.equal(s.$('fz-c-predykcje').children[0].className, 'fz-notka fz-n-pred', 'podpis na górze rozwinięcia');
  s.F.predykcje(s.doc, [R10]); assert.deepEqual(podpis(s), [ZR + '10 km (2026).'], 'stary podpis znika, nie dokleja się');
  /* reguła: ponad 6 miesięcy od końca roku rekordu */
  const wDniu = async (dzis, rok) => { const x = swiat(); await x.F.zaladuj(wejscie(x, forma(50, 50), dzis)); x.F.predykcje(x.doc, [{ n: '10 km', czas: '44:12', rok }]); return podpis(x)[0]; };
  assert.equal(await wDniu('2026-06-30', 2025), ZR + '10 km (2025).', 'równo 6 miesięcy: jeszcze nie dawny');
  assert.equal(await wDniu('2026-07-01', 2025), ZR + '10 km (2025). ' + DAWNE('10 km (2025)'));
  assert.equal(await wDniu('2026-12-31', 2026), ZR + '10 km (2026).'); assert.equal(await wDniu('2026-01-05', 2025), ZR + '10 km (2025).');
  assert.equal(await wDniu('2026-12-08', '2024'), ZR + '10 km (2024). ' + DAWNE('10 km (2024)'), 'rok jako napis z bazy');
  for (const zly of [null, undefined, '', 0, -3, 'kiedyś', true]) assert.equal(await wDniu('2026-12-08', zly), ZR + '10 km.', 'rekord bez roku: bez nawiasu i bez dopisku, ' + JSON.stringify(zly));
  /* spadek kondycji o ponad 10 % względem miesiąca temu */
  const zKond = async (ctl, ctl30) => { const x = swiat(); await x.F.zaladuj(wejscie(x, forma(ctl, ctl30))); x.F.predykcje(x.doc, [R10]); return podpis(x)[0]; };
  assert.equal(await zKond(40, 50), ZR + '10 km (2026). Kondycja jest o 20% niższa niż miesiąc temu, więc dziś te czasy mogą być poza zasięgiem.');
  assert.equal(await zKond(45, 50), ZR + '10 km (2026).', 'równo 10 %: bez dopisku'); assert.equal(await zKond(44.9, 50), ZR + '10 km (2026). Kondycja jest o 10% niższa niż miesiąc temu, więc dziś te czasy mogą być poza zasięgiem.');
  assert.equal(await zKond(60, 50), ZR + '10 km (2026).'); assert.equal(await zKond(40, null), ZR + '10 km (2026).', 'miesiąc temu kondycji nie było');
  s = swiat(); await s.F.zaladuj(wejscie(s, forma(40, 50))); s.F.predykcje(s.doc, [RPOL]);
  assert.deepEqual(podpis(s), [ZR + 'półmaraton (2023). ' + DAWNE('półmaraton (2023)') + ' Kondycja jest o 20% niższa niż miesiąc temu, więc dziś te czasy mogą być poza zasięgiem.']);
  /* predykcje przyszły PRZED formą: podpis uzupełnia się po wczytaniu */
  s = swiat(); s.F.predykcje(s.doc, [RPOL]); assert.deepEqual(podpis(s), [ZR + 'półmaraton (2023).'], 'bez „dziś” nie oceniamy wieku');
  await s.F.zaladuj(wejscie(s, forma(40, 50)));
  assert.deepEqual(podpis(s), [ZR + 'półmaraton (2023). ' + DAWNE('półmaraton (2023)') + ' Kondycja jest o 20% niższa niż miesiąc temu, więc dziś te czasy mogą być poza zasięgiem.']);
  /* padła forma: zdanie o kondycji znika, wiek rekordu zostaje (dzień znamy z poprzedniego wczytania) */
  s.pamiec.removeItem(s.F.KLUCZ + 'A'); await s.F.zaladuj(wejscie(s, 'blad')); assert.deepEqual(podpis(s), [ZR + 'półmaraton (2023). ' + DAWNE('półmaraton (2023)')]);
  /* brak rekordów: wiersz, podpis i nagłówek znikają */
  for (const zle of [[], null, undefined, 'x']) { s.F.predykcje(s.doc, [R10]); assert.equal(podpis(s).length, 1); s.F.predykcje(s.doc, zle); assert.equal(s.$('fz-w-predykcje').hidden, true); assert.deepEqual(podpis(s), []); assert.equal(s.$('fz-dzial-dokad').hidden, true); }
});

test('(4) nagłówek działu tylko nad choć jednym wierszem; strona, rysownik i stałe', async () => {
  const mik = { data: '2026-12-13', nazwa: 'Bieg Mikołajkowy' };
  const s = swiat(); assert.equal(s.$('fz-dzial-dokad').hidden, true);
  await s.F.zaladuj(wejscie(s, forma(50, 50))); assert.equal(s.$('fz-dzial-dokad').hidden, true, 'bez startu i bez rekordów');
  s.F.predykcje(s.doc, [R10]); assert.equal(s.$('fz-dzial-dokad').hidden, false, 'same predykcje');
  await s.F.zaladuj(wejscie(s, forma(50, 50, [mik]))); assert.equal(s.$('fz-dzial-dokad').hidden, false);
  s.F.predykcje(s.doc, []); assert.equal(s.$('fz-dzial-dokad').hidden, false, 'sam start');
  await s.F.zaladuj(wejscie(s, forma(50, 50))); assert.equal(s.$('fz-dzial-dokad').hidden, true);
  /* stałe w jednym miejscu */
  assert.equal(JSON.stringify(s.Z.START), JSON.stringify({ dzis: 'Start dziś.', jutro: 'Start jutro.', za: 'Do startu {D}.', wWierszu: { dzis: 'dziś', jutro: 'jutro', za: 'za {D}' } }));
  assert.equal(JSON.stringify(s.Z.PREDYKCJE), JSON.stringify({ zrodlo: 'Szacunki liczymy z Twoich rekordów: {L}.', wWierszu: 'z rekordu: ', dawne: 'Dawne wyniki: {L}. Szacunki z nich mogą być dziś za szybkie.', kondycja: 'Kondycja jest o {P}% niższa niż miesiąc temu, więc dziś te czasy mogą być poza zasięgiem.' }));
  assert.equal(s.Z.PROGI.rekordStaryMies, 6); assert.equal(s.Z.PROGI.spadekPredProc, 10);
  for (const t of ['Do startu {D}', 'Start dziś', 'Dawne wyniki', 'Szacunki liczymy', 'poza zasięgiem', 'rekordStaryMies', 'spadekPredProc']) assert.ok(!MODUL.includes(t), 'zdania i progi tylko w module zdań: ' + t);
  assert.doesNotMatch(MODUL.slice(MODUL.indexOf('function najblizszyStart'), MODUL.indexOf('function startZaDni')), /Date\.now|new Date\(\)/, 'dzień bierze się z odpowiedzi bazy');
  assert.match(MODUL, /var WIERSZE = \["forma", "trend", "obciazenie", "rekordy", "start", "predykcje", "wiecej", "porownaj"\];/);
  /* strona: nagłówek, potem „Do startu”, potem Predykcje; prognoza na start przeniesiona do wiersza */
  const iR = STRONA.indexOf('id="fz-w-rekordy"'), iD = STRONA.indexOf('<div class="fz-dzial" id="fz-dzial-dokad" hidden>Dokąd to zmierza</div>'), iS = STRONA.indexOf('<div class="fz-w" id="fz-w-start" hidden><button type="button" class="fz-wn" id="fz-n-start" aria-expanded="false" aria-controls="fz-c-start"><b>Do startu</b><em id="fz-l-start"></em>');
  const iC = STRONA.indexOf('<div class="fz-wc" id="fz-c-start" hidden><div class="fz-notka" id="fz-start-tresc"></div>'), iT = STRONA.indexOf('<div id="forma-tsb-start"'), iP = STRONA.indexOf('<div class="fz-w" id="fz-w-predykcje" hidden>');
  assert.ok(iR > 0 && iR < iD && iD < iS && iS < iC && iC < iT && iT < iP, 'kolejność: rekordy, nagłówek, start (z prognozą w środku), predykcje');
  for (const id of ['fz-dzial-dokad', 'fz-w-start', 'fz-n-start', 'fz-c-start', 'fz-l-start', 'fz-start-tresc', 'forma-tsb-start']) assert.equal(STRONA.split('id="' + id + '"').length, 2, id + ' raz');
  assert.match(STRONA, /\.fz-dzial\{[^}]*text-transform:uppercase;[^}]*\}/);
  assert.equal(STRONA.split('majace.map(p => ({ n: p.n, czas: window._secsToTime(p.s), rok: p.kiedy })));').length, 2, 'strona podaje rok rekordu');
  assert.match(STRONA, /return \{ n, d, s: \(w\.ok && w\.sekundy > 0\) \? w\.sekundy : null, kiedy: kiedy \|\| null \};/);
  /* rysownik oddaje nazwę i datę startu obok samych dat (blizna-548) */
  assert.equal(RYSOWNIK.split("_startyOpis = rg.filter(r => r && r.date).map(r => ({ data: String(r.date).slice(0, 10), nazwa: r.name ? String(r.name) : '' }));").length, 2);
  assert.equal(RYSOWNIK.split('      startyOpis: _startyOpis,\n').length, 2); assert.equal(RYSOWNIK.split('let raceMarkers = [], _datyStartow = [], _startyOpis = [];').length, 2);
});
