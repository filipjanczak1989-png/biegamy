// Blizna #424 (30.11.2026) — E2 przebudowy Społeczności: tablica w zakładce Aktywność (js/spolecznosc-nowa.mjs, rpc spolecznosc_tablica z 20261234).
//
// LOADER (zawodnik.html, _spolAktywnosc): tylko konta z nowym Dziś (html.dzis-nowy + window.BM_DZIS z km() U1), ?spol=stara = stara Aktywność;
//   moduł dociągany dopiero przy wejściu w zakładkę (pierwszy ekran bez zmian), adres z własną stałą SPOL_V = skrót modułu; moduł nie doszedł
//   (błąd, 3 s) albo start się wywrócił → stara Aktywność do końca wizyty + jeden wpis client_errors kind 'spolecznosc-tablica'.
// MODUŁ: jedno rpc na stronę 20, „Pokaż starsze” po kursorze, filtr Wszyscy/Obserwowani, „Dla Ciebie”, puste stany, bez sieci ostatnia dobra
//   lista z pamięci karty (oznaczona), błąd = zdanie + client_errors; dane z bazy tylko przez textContent, link do profilu tylko z UUID,
//   kilometry przez km()/kmSuma() nowego Dziś (U1). Zegar w atrapie STAŁY (30.11.2026 12:00, poniedziałek).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const ZAW = czytaj('zawodnik.html');
const MODUL = czytaj('js/spolecznosc-nowa.mjs');
const DZIS = czytaj('js/dzis-nowy.mjs');

/* ── km() i kmSuma() prosto z nowego Dziś (U1, blizna-416) ── */
const linia = (zrodlo, poczatek) => { const i = zrodlo.indexOf(poczatek); assert.ok(i >= 0, 'brak ' + poczatek); return zrodlo.slice(i, zrodlo.indexOf('\n', i)); };
const U1 = new Function(linia(DZIS, '  function liczba(n, m, zera) {') + '\n' + linia(DZIS, '  function km(x) {') + '\n' + linia(DZIS, '  function kmSuma(x) {') + '\nreturn { km: km, kmSuma: kmSuma };')();

/* ── atrapa DOM: tyle, ile używa moduł ── */
class Tekst { constructor(t) { this.nodeType = 3; this.data = String(t); this.parentNode = null; } get textContent() { return this.data; } }
class El {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.nodeType = 1; this.childNodes = []; this.attrs = {}; this.style = {}; this.hidden = false; this.disabled = false; this.className = ''; this.id = ''; this._ls = {}; this._html = null; this.parentNode = null; }
  get firstChild() { return this.childNodes[0] || null; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); this.childNodes.push(c); c.parentNode = this; return c; }
  removeChild(c) { const i = this.childNodes.indexOf(c); if (i >= 0) this.childNodes.splice(i, 1); c.parentNode = null; return c; }
  get textContent() { return this._html != null ? '' : this.childNodes.map((c) => c.textContent).join(''); }
  set textContent(v) { this.childNodes.forEach((c) => { c.parentNode = null; }); this.childNodes = []; this._html = null; if (v != null && v !== '') this.appendChild(new Tekst(v)); }
  set innerHTML(v) { this.childNodes = []; this._html = String(v); }
  get innerHTML() { return this._html || ''; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'id') this.id = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this._ls[t] = this._ls[t] || []).push(f); }
  click() { (this._ls.click || []).forEach((f) => f({ target: this })); }
}
const wszystkie = (e, wynik = []) => { if (e && e.nodeType === 1) { wynik.push(e); e.childNodes.forEach((c) => wszystkie(c, wynik)); } return wynik; };
const zKlasa = (e, k) => wszystkie(e).filter((x) => (' ' + x.className + ' ').includes(' ' + k + ' '));
const widoczne = (e) => { for (let x = e; x; x = x.parentNode) if (x.hidden) return false; return true; };
const plukanie = async (n = 8) => { for (let i = 0; i < n; i++) await new Promise((ok) => setImmediate(ok)); };

const A = '11111111-2222-4333-8444-555555555555', B = '22222222-3333-4444-8555-666666666666', C = '33333333-4444-4555-8666-777777777777';
const TERAZ0 = new Date(2026, 10, 30, 12, 0, 0).getTime();
const iso = (dni, h, m) => new Date(2026, 10, 30 - dni, h, m || 0, 0).toISOString();

/** Strona w pigułce: korzeń, atrapa bazy (odpowiedzi w kolejce albo funkcja), zegar stały, logger, sieć, katalogi odznak. */
function strona(odpowiedzi, opcje = {}) {
  let teraz = TERAZ0;
  const DataT = class extends Date { constructor(...a) { if (a.length) super(...a); else super(teraz); } static now() { return teraz; } };
  const head = new El('head'), korzen = new El('div'); korzen.setAttribute('id', 'spol-nowa');
  const doc = { head, createElement: (t) => new El(t), createTextNode: (t) => new Tekst(t), getElementById: (id) => wszystkie(head).concat(wszystkie(korzen)).find((x) => x.id === id) || null };
  const wpisy = [], wywolania = [], kolejka = Array.isArray(odpowiedzi) ? odpowiedzi.slice() : null, zakladki = [];
  const win = { BM_DZIS: opcje.bezKm ? {} : { km: U1.km, kmSuma: U1.kmSuma }, navigator: { onLine: true }, location: { pathname: '/zawodnik.html', search: '?x=1' },
    _logKlienta: (o) => wpisy.push(o), switchSocialTab: (t) => zakladki.push(t),
    BADGES: [{ id: 'maraton_m', name: 'Maraton w miesiącu' }, { id: '5_dni_ruchu', name: '5 dni ruchu' }],
    BM_ODZNAKI_AKCJI: { nazwa: (id) => (id === 'akcja-100' ? '100 km akcji' : ''), biegDef: () => null } };
  const sb = { rpc: (nazwa, arg) => { wywolania.push({ nazwa, arg: JSON.parse(JSON.stringify(arg)) }); const o = kolejka ? kolejka.shift() : odpowiedzi(arg, wywolania.length); return o instanceof Promise ? o : Promise.resolve(o); } };
  const timery = new Map(); let nrT = 0;
  const ctx = { window: win, document: doc, Date: DataT, setTimeout: (f, ms) => { timery.set(++nrT, { f, ms }); return nrT; }, clearTimeout: (n) => timery.delete(n) };
  vm.runInNewContext(MODUL, ctx);
  const S = win.BM_SPOL;
  return { S, korzen, head, win, sb, wpisy, wywolania, zakladki, timery, start: () => S.start(korzen, sb), przesun: (ms) => { teraz += ms; } };
}
const z = (rodzaj, id, imie, kiedy, dane) => Object.assign({ rodzaj, klucz: rodzaj[0] + ':' + id.slice(0, 4) + ':' + kiedy, id, imie, miasto: 'Gdańsk', kiedy }, dane);
const STRONA1 = {
  zdarzenia: [
    z('trening', A, 'Zuzanna', iso(0, 10), { typ: 'Wybieganie', km: 8.21 }),
    z('trening', B, 'Al', iso(0, 9, 30), { typ: 'Siłownia', km: null, miasto: null }),
    z('zapis', A, 'Zuzanna', iso(1, 17, 40), { bieg: 'Bieg Mikołajkowy', slug: 'bieg-mikolajki', km: 10 }),
    z('ukonczenie', C, 'Ola', iso(1, 8, 5), { bieg: 'Bieg Mikołajkowy', slug: 'bieg-mikolajki', km: 10 }),
    z('odznaki', A, 'Zuzanna', iso(2, 9, 15), { odznaki: ['maraton_m', 'akcja-100', 'nieznana_x'], ile: 3 }),
    z('odznaki', B, 'Al', iso(2, 8, 0), { odznaki: ['5_dni_ruchu'], ile: 1 }),
  ],
  dalej: { kiedy: iso(2, 8, 0), klucz: 'o:2222:x' },
  dla_ciebie: [{ rodzaj: 'obserwuje', id: C, imie: 'Ola', kiedy: iso(0, 11) }],
};
const wiersze = (s) => zKlasa(s.korzen, 'sp-w').filter((x) => !zKlasa(s.korzen, 'sp-dla').some((d) => wszystkie(d).includes(x)));
const czesc = (w, k) => (zKlasa(w, k)[0] || { textContent: '' }).textContent;
const teksty = (s) => wiersze(s).map((w) => [czesc(w, 'sp-imie'), czesc(w, 'bmb-rodzaj'), czesc(w, 'sp-m'), czesc(w, 'sp-p').replace(/\u00a0/g, ' ')].join(' | '));   // imię | co | miasto i kiedy | duże km po prawej (S-B1)

/* ══ LOADER w zawodnik.html ══ */
const OD = ZAW.indexOf("const SPOL_V = '"), DO = ZAW.indexOf('async function loadSocialFeed(compact) {');
const BLOK = ZAW.slice(OD, DO);
function loader(opcje = {}) {
  const klasy = new Set(opcje.klasy || ['dzis-nowy']), skrypty = [], stare = [], wpisy = [], startowane = [], timery = [];
  const n = { id: 'spol-nowa', hidden: true, firstChild: null, textContent: '' }, s = { id: 'social-feed-content', style: { display: '' } };
  Object.defineProperty(n, 'textContent', { get() { return this._t || ''; }, set(v) { this._t = v; this.firstChild = v ? {} : null; } });
  const win = { navigator: { onLine: opcje.offline ? false : true }, _logKlienta: (o) => wpisy.push(o), sb: { rpc() {} } };
  if (!opcje.bezDzis) win.BM_DZIS = { km: () => '1,0' };
  if (opcje.modul) win.BM_SPOL = { start: (k, sb) => { if (opcje.startRzuca) throw new Error('x'); startowane.push([k, sb]); return Promise.resolve(); } };
  const doc = { documentElement: { classList: { contains: (k) => klasy.has(k) } }, getElementById: (id) => (id === 'spol-nowa' ? n : id === 'social-feed-content' ? s : null),
    createElement: () => ({}), head: { appendChild: (el) => skrypty.push(el) } };
  const f = new Function('document', 'window', 'location', 'setTimeout', 'clearTimeout', 'loadSocialFeed', '_athleteId', 'URLSearchParams',
    BLOK + '\nreturn { aktywnosc: _spolAktywnosc, SPOL_V: SPOL_V };')(doc, win, { search: opcje.search || '', pathname: '/zawodnik.html' },
    (fn, ms) => { timery.push({ fn, ms }); return timery.length; }, () => {}, (c) => stare.push(c), opcje.bezKonta ? null : 'konto', URLSearchParams);
  return { f, win, n, s, skrypty, stare, wpisy, startowane, timery };
}

test('(1) loader: SPOL_V = skrót modułu; adres tylko w loaderze; wywołania tylko z wejścia w zakładkę (pierwszy ekran bez zmian)', () => {
  const SPOL_V = crypto.createHash('sha256').update(MODUL).digest('hex').slice(0, 10);
  assert.ok(OD > 0 && DO > OD, 'blok loadera przed loadSocialFeed');
  assert.match(BLOK, new RegExp("^const SPOL_V = '" + SPOL_V + "';"), 'stała SPOL_V = skrót js/spolecznosc-nowa.mjs (zmiana modułu = nowa stała)');
  assert.equal((ZAW.match(/spolecznosc-nowa\.mjs/g) || []).length, 3, 'moduł: tylko adres w loaderze i dwa komentarze');
  assert.ok(BLOK.includes("el.src = 'js/spolecznosc-nowa.mjs?v=' + SPOL_V;"));
  assert.doesNotMatch(ZAW, /<script[^>]*spolecznosc-nowa/, 'bez znacznika <script> (ładowanie tylko z loadera)');
  const wywolania = [...ZAW.matchAll(/_spolAktywnosc\(\)/g)].map((m) => ZAW.slice(Math.max(0, m.index - 120), m.index + 16));
  const poza = wywolania.filter((x) => !/function _spolAktywnosc\(\)|_spolCzekaDzisN\+\+; _spolAktywnosc\(\)/.test(x));   // blizna-483: ponowienie w środku funkcji (czekanie na moduł Dziś) to nie wejście
  assert.equal(poza.length, 3, 'wywołania: ' + poza.length);
  assert.ok(poza.some((x) => x.includes("getElementById('section-social').style.display = 'block';")), 'showSection(\'social\')');
  assert.ok(poza.some((x) => x.includes("if (tab==='feed') _spolAktywnosc()")), 'zakładka Aktywność');
  assert.ok(poza.some((x) => x.includes("_dl === 'social' && typeof _spolAktywnosc === 'function'")), '?tab=social po zalogowaniu');
  assert.ok(ZAW.includes('<div id="spol-nowa" hidden></div>'), 'korzeń w zakładce Aktywność, schowany');
  assert.doesNotMatch(czytaj('sw.js'), /spolecznosc-nowa/, 'bez precache (jak dzis-nowy.mjs)');
});

test('(2) loader: bez nowego Dziś, ?spol=stara albo bez konta = stara Aktywność, bez modułu; bez BM_DZIS przy nowym Dziś (od blizna-483) najpierw czeka 5 s w stylu B', () => {
  for (const [opis, o] of [['bez klasy', { klasy: [] }], ['bez klasy i bez BM_DZIS', { klasy: [], bezDzis: true }], ['?spol=stara', { search: '?spol=stara' }]]) {
    const l = loader(o); l.f.aktywnosc();
    assert.deepEqual(l.stare, [false], opis + ': stara Aktywność'); assert.equal(l.skrypty.length, 0, opis + ': bez modułu');
    assert.equal(l.n.hidden, true); assert.equal(l.s.style.display, '');
  }
  const cz = loader({ bezDzis: true }); cz.f.aktywnosc(); cz.f.aktywnosc();
  assert.equal(cz.stare.length + cz.skrypty.length, 0, 'bez BM_DZIS przy html.dzis-nowy: ani stara Aktywność, ani moduł tablicy, tylko czekanie');
  assert.equal(cz.timery.length, 1, 'jedno ponowienie naraz'); assert.equal(cz.timery[0].ms, 100);
  assert.equal(cz.n.hidden, false, 'czekanie w stylu B'); assert.equal(cz.s.style.display, 'none', 'stara Aktywność schowana');
  cz.win.BM_DZIS = { km: () => '1,0' }; cz.timery[0].fn();
  assert.equal(cz.skrypty.length, 1, 'moduł Dziś doszedł → tablica jak zwykle'); assert.equal(cz.stare.length, 0);
  const nie = loader({ bezDzis: true }); nie.f.aktywnosc();
  for (let i = 0; i < 60 && nie.stare.length === 0; i++) nie.timery[nie.timery.length - 1].fn();
  assert.equal(nie.timery.length, 50, '50 ponowień co 100 ms = 5 s'); assert.deepEqual(nie.stare, [false], 'po 5 s bez modułu Dziś: stara Aktywność'); assert.equal(nie.skrypty.length, 0);
  const l = loader({ bezKonta: true }); l.f.aktywnosc();
  assert.equal(l.stare.length + l.skrypty.length, 0, 'bez konta: nic (deep link zawoła jeszcze raz po zalogowaniu)');
});

test('(3) loader: nowe Dziś → jeden skrypt z ?v=SPOL_V, „Wczytuję…” zamiast starej Aktywności; po załadowaniu start z korzeniem i klientem', () => {
  const l = loader();
  l.f.aktywnosc(); l.f.aktywnosc();
  assert.equal(l.skrypty.length, 1, 'drugie wejście w trakcie ładowania nie dokłada skryptu');
  assert.equal(l.skrypty[0].src, 'js/spolecznosc-nowa.mjs?v=' + l.f.SPOL_V);
  assert.equal(l.stare.length, 0, 'stara Aktywność (6 zapytań) nie rusza w tle');
  assert.equal(l.n.hidden, false); assert.equal(l.s.style.display, 'none'); assert.equal(l.n.textContent, 'Wczytuję…');
  l.win.BM_SPOL = { start: (k, sb) => { l.startowane.push([k, sb]); } };
  l.skrypty[0].onload();
  assert.equal(l.startowane.length, 1); assert.equal(l.startowane[0][0], l.n); assert.equal(l.startowane[0][1], l.win.sb);
  l.f.aktywnosc();
  assert.equal(l.startowane.length, 2, 'kolejne wejście = start (świeżość decyduje moduł)'); assert.equal(l.skrypty.length, 1);
  assert.equal(l.wpisy.length, 0);
});

test('(4) loader: błąd modułu, 3 s albo wyjątek startu → stara Aktywność do końca wizyty + jeden wpis spolecznosc-tablica', () => {
  let l = loader(); l.f.aktywnosc(); l.skrypty[0].onerror();
  assert.deepEqual(l.stare, [false]); assert.deepEqual(l.wpisy, [{ kind: 'spolecznosc-tablica', message: 'modul', url: '/zawodnik.html' }]);
  l.f.aktywnosc(); assert.equal(l.skrypty.length, 1, 'po porażce bez kolejnych prób'); assert.equal(l.stare.length, 2); assert.equal(l.wpisy.length, 1);
  l = loader(); l.f.aktywnosc();
  assert.equal(l.timery[0].ms, 3000); l.timery[0].fn();
  assert.deepEqual(l.stare, [false]); assert.equal(l.wpisy[0].message, 'modul');
  l.win.BM_SPOL = { start: () => l.startowane.push(1) }; l.skrypty[0].onload();
  assert.equal(l.startowane.length, 0, 'spóźniony moduł nie przejmuje ekranu po przejściu na starą Aktywność');
  l = loader({ modul: true, startRzuca: true }); l.f.aktywnosc();
  assert.deepEqual(l.stare, [false]); assert.equal(l.wpisy[0].message, 'start'); assert.equal(l.n.hidden, true);
  l = loader({ offline: true }); l.f.aktywnosc(); l.skrypty[0].onerror();
  assert.equal(l.wpisy.length, 0, 'bez sieci nie zgłaszamy'); assert.deepEqual(l.stare, [false]);
});

/* ══ MODUŁ ══ */
test('(5) wejście = JEDNO rpc spolecznosc_tablica (strona 20, wszyscy); dni jako karty; teksty bez rodzaju, km przez U1', async () => {
  const s = strona([{ data: STRONA1, error: null }]);
  await s.start(); await plukanie();
  assert.deepEqual(s.wywolania, [{ nazwa: 'spolecznosc_tablica', arg: { p_ile: 20, p_zakres: 'wszyscy' } }]);
  assert.deepEqual(zKlasa(s.korzen, 'bmb-etykieta').map((x) => x.textContent), ['Dla Ciebie', 'Dziś', 'Wczoraj', 'sobota, 28.11']);
  assert.deepEqual(teksty(s), [
    'Zuzanna | Wybieganie | Gdańsk · 2 h temu | 8,2 km',
    'Al | Siłownia | 2 h temu | ',
    'Zuzanna | zapis na Bieg Mikołajkowy | Gdańsk · 17:40 | 10 km',
    'Ola | Bieg Mikołajkowy ukończony | Gdańsk · 08:05 | 10 km',
    'Zuzanna | 3 odznaki | Gdańsk · 09:15 | ',
    'Al | odznaka „5 dni ruchu” | Gdańsk · 08:00 | ',
  ]);
  assert.equal(U1.km(8.21), '8,2', 'km() z U1');
  const g = wiersze(s).map((w) => czesc(w, 'sp-p'));
  assert.deepEqual(g.slice(0, 4), ['8,2\u00a0km', '', '10\u00a0km', '10\u00a0km'], 'twarda spacja między liczbą a „km”; bez km nie ma nic po prawej');
  const dla = zKlasa(s.korzen, 'sp-dla')[0];
  assert.ok(widoczne(dla)); assert.equal(zKlasa(dla, 'sp-g')[0].textContent, 'Ola obserwuje Cię'); assert.equal(zKlasa(dla, 'sp-m')[0].textContent, '1 h temu');
  const [wsz, obs] = zKlasa(s.korzen, 'sp-chip');
  assert.equal(wsz.getAttribute('aria-pressed'), 'true'); assert.equal(obs.getAttribute('aria-pressed'), 'false');
  assert.ok(widoczne(zKlasa(s.korzen, 'sp-starsze')[0]), '„Pokaż starsze”, bo jest kursor');
  assert.equal(s.head.childNodes.length, 1, 'jeden styl'); await s.start(); assert.equal(s.head.childNodes.length, 1);
});

test('(6) dane z bazy tylko jako tekst; link do profilu tylko z poprawnym UUID; kółko z inicjałem, bez obrazków', async () => {
  const ZLE = '<img src=x onerror="alert(1)">';
  const s = strona([{ data: { zdarzenia: [
    z('trening', A, ZLE, iso(0, 11), { typ: '<b>Wybieganie</b>', km: 5, miasto: '<script>x</script>' }),
    z('zapis', 'nie-uuid', 'Kasia', iso(0, 10), { bieg: '"><svg onload=1>', km: 7.5 }),
    z('trening', 'javascript:alert(1)', 'Ewa', iso(0, 9), { typ: 'Spokojny', km: 3 }),
  ], dalej: null, dla_ciebie: [] }, error: null }]);
  await s.start(); await plukanie();
  const tagi = new Set(wszystkie(s.korzen).map((x) => x.tagName));
  for (const t of tagi) assert.ok(['DIV', 'SECTION', 'H2', 'UL', 'LI', 'P', 'SPAN', 'A', 'BUTTON', 'IMG'].includes(t), 'element ' + t);
  for (const o of wszystkie(s.korzen).filter((x) => x.tagName === 'IMG')) assert.match(o.getAttribute('src'), /^assets\/(ui\/spolecznosc|ui\/rodzaje|odznaki\/male)\/[a-z0-9_-]+\.webp$/, 'obrazek tylko z własnych zasobów: ' + o.getAttribute('src'));
  assert.equal(teksty(s)[0], ZLE.slice(0, 30) + ' | <b>Wybieganie</b> | <script>x</script> · 1 h temu | 5,0 km');
  assert.equal(teksty(s)[1], 'Kasia | zapis na "><svg onload=1> | Gdańsk · 2 h temu | 7,5 km', 'dystans z przecinkiem przez km(), nie zaokrąglony');
  const linki = zKlasa(s.korzen, 'sp-imie');
  assert.equal(linki[0].tagName, 'A'); assert.equal(linki[0].getAttribute('href'), 'profil.html?id=' + A);
  assert.equal(linki[1].tagName, 'SPAN'); assert.equal(linki[1].getAttribute('href'), null, 'id spoza UUID: bez linku');
  assert.equal(linki[2].tagName, 'SPAN', 'javascript: w id: bez linku');
  const av = zKlasa(s.korzen, 'sp-av');
  assert.equal(av[0].textContent, '<'); assert.ok(/^#[0-9a-f]{6}$/.test(av[0].style.background));
  for (const x of wszystkie(s.korzen)) if (x._html != null) assert.ok(x.className === 'sp-ik' && /^<svg [^>]*>(<path d="[^"]*"\/>|<circle [^>]*\/>)+<\/svg>$/.test(x._html), 'innerHTML tylko w ikonie: ' + x._html.slice(0, 60));
});

test('(7) „Pokaż starsze”: kursor z „dalej”, ten sam filtr, dopisuje bez powtórek; koniec listy = zdanie zamiast przycisku', async () => {
  const s = strona([{ data: STRONA1, error: null }, { data: { zdarzenia: [
    STRONA1.zdarzenia[5],
    z('trening', C, 'Ola', iso(3, 7), { typ: 'Spokojny', km: 4 }),
  ], dalej: null, dla_ciebie: null }, error: null }]);
  await s.start(); await plukanie();
  zKlasa(s.korzen, 'sp-starsze')[0].click(); await plukanie();
  assert.equal(s.wywolania.length, 2);
  assert.deepEqual(s.wywolania[1].arg, { p_ile: 20, p_zakres: 'wszyscy', p_przed: STRONA1.dalej.kiedy, p_przed_klucz: STRONA1.dalej.klucz });
  assert.equal(wiersze(s).length, 7, '6 + 1 nowy (powtórka po kluczu pominięta)');
  assert.equal(zKlasa(s.korzen, 'sp-starsze')[0].hidden, true);
  const koniec = zKlasa(s.korzen, 'sp-koniec').find((x) => x.textContent === 'To wszystko z ostatniego tygodnia.');
  assert.ok(koniec && widoczne(koniec));
  assert.ok(widoczne(zKlasa(s.korzen, 'sp-dla')[0]), '„Dla Ciebie” z pierwszej strony zostaje');
});

test('(8) filtr Obserwowani: rpc z p_zakres, aria-pressed, pusty stan z „Znajdź ludzi ›”; Wszyscy wraca', async () => {
  const s = strona((arg) => ({ data: arg.p_zakres === 'obserwowani' ? { zdarzenia: [], dalej: null, dla_ciebie: [] } : STRONA1, error: null }));
  await s.start(); await plukanie();
  const [wsz, obs] = zKlasa(s.korzen, 'sp-chip');
  obs.click(); await plukanie();
  assert.deepEqual(s.wywolania[1].arg, { p_ile: 20, p_zakres: 'obserwowani' });
  assert.equal(obs.getAttribute('aria-pressed'), 'true'); assert.equal(wsz.getAttribute('aria-pressed'), 'false');
  assert.equal(zKlasa(s.korzen, 'sp-tekst')[0].textContent, 'Osoby, które obserwujesz, nie mają nic nowego z ostatniego tygodnia.');
  assert.equal(widoczne(zKlasa(s.korzen, 'sp-dla')[0]), false, 'pusty „Dla Ciebie” schowany');
  zKlasa(s.korzen, 'bmb-link').find((x) => x.textContent === 'Znajdź ludzi ›').click();
  assert.deepEqual(s.zakladki, ['find']);
  obs.click(); await plukanie(); assert.equal(s.wywolania.length, 2, 'ten sam filtr drugi raz: bez zapytania');
  wsz.click(); await plukanie();
  assert.equal(s.wywolania.length, 3); assert.equal(wiersze(s).length, 6);
});

test('(9) ponowne wejście do 60 s bez zapytania, potem jedno; wyścig: odpowiedź po zmianie filtra nie nadpisuje nowej', async () => {
  const s = strona([{ data: STRONA1, error: null }, { data: STRONA1, error: null }]);
  await s.start(); await plukanie();
  s.przesun(59000); await s.start(); await plukanie(); assert.equal(s.wywolania.length, 1);
  s.przesun(2000); await s.start(); await plukanie(); assert.equal(s.wywolania.length, 2);
  let pusc; const wolna = new Promise((ok) => { pusc = ok; });
  const r = strona((arg, nr) => (nr === 1 ? wolna : { data: { zdarzenia: [], dalej: null, dla_ciebie: [] }, error: null }));
  r.start(); await plukanie();
  zKlasa(r.korzen, 'sp-chip')[1].click(); await plukanie();
  pusc({ data: STRONA1, error: null }); await plukanie();
  assert.equal(wiersze(r).length, 0, 'stara odpowiedź („wszyscy”) zignorowana');
  assert.match(zKlasa(r.korzen, 'sp-tekst')[0].textContent, /obserwujesz/);
});

test('(10) bez sieci: ostatnia dobra lista z pamięci karty z banerem, bez zapytania i bez client_errors; bez listy zdanie', async () => {
  const s = strona([{ data: STRONA1, error: null }]);
  await s.start(); await plukanie();
  s.win.navigator.onLine = false; s.przesun(120000); await s.start(); await plukanie();
  assert.equal(s.wywolania.length, 1, 'bez sieci nie pytamy');
  assert.equal(wiersze(s).length, 6);
  const b = zKlasa(s.korzen, 'sp-baner')[0];
  assert.ok(widoczne(b)); assert.equal(b.childNodes[0].textContent, 'Bez internetu. Lista z 12:00.');
  assert.equal(zKlasa(s.korzen, 'sp-starsze')[0].hidden, true, 'bez sieci bez „Pokaż starsze”');
  assert.equal(s.wpisy.length, 0);
  const p = strona([]); p.win.navigator.onLine = false; await p.start(); await plukanie();
  assert.equal(p.wywolania.length, 0); assert.equal(zKlasa(p.korzen, 'sp-tekst')[0].textContent, 'Społeczność potrzebuje internetu.');
  assert.ok(zKlasa(p.korzen, 'bmb-link').some((x) => x.textContent === 'Spróbuj jeszcze raz'));
  const f = strona([{ data: null, error: { message: 'TypeError: Failed to fetch' } }]); await f.start(); await plukanie();
  assert.equal(zKlasa(f.korzen, 'sp-tekst')[0].textContent, 'Społeczność potrzebuje internetu.'); assert.equal(f.wpisy.length, 0, 'zerwane połączenie = bez sieci, nie błąd');
});

test('(11) błąd: zdanie po polsku + jeden wpis client_errors (blad / ksztalt / starsze); z dobrą listą — lista z banerem', async () => {
  const s = strona([{ data: null, error: { message: 'boom', code: 'P0001' } }, { data: null, error: { message: 'boom' } }, { data: STRONA1, error: null }, { data: null, error: { message: 'x' } }]);
  await s.start(); await plukanie();
  assert.equal(zKlasa(s.korzen, 'sp-tekst')[0].textContent, 'Nie udało się wczytać Społeczności.');
  assert.deepEqual(JSON.parse(JSON.stringify(s.wpisy)), [{ kind: 'spolecznosc-tablica', message: 'blad', url: '/zawodnik.html' }]);
  zKlasa(s.korzen, 'bmb-link').find((x) => x.textContent === 'Spróbuj jeszcze raz').click(); await plukanie();
  assert.equal(s.wpisy.length, 1, 'ten sam etap raz na załadowanie strony');
  zKlasa(s.korzen, 'bmb-link').find((x) => x.textContent === 'Spróbuj jeszcze raz').click(); await plukanie();
  assert.equal(wiersze(s).length, 6);
  zKlasa(s.korzen, 'sp-starsze')[0].click(); await plukanie();
  const bl = zKlasa(s.korzen, 'sp-koniec').find((x) => !x.hidden && /starszych/.test(x.textContent));
  assert.ok(bl, 'błąd „Pokaż starsze” pod listą'); assert.equal(s.wpisy[1].message, 'starsze'); assert.equal(wiersze(s).length, 6, 'lista zostaje');
  const k = strona([{ data: { zdarzenia: 'zle' }, error: null }]); await k.start(); await plukanie();
  assert.equal(k.wpisy[0].message, 'ksztalt'); assert.equal(zKlasa(k.korzen, 'sp-tekst')[0].textContent, 'Nie udało się wczytać Społeczności.');
  const d = strona([{ data: STRONA1, error: null }, { data: null, error: { message: 'boom' } }]); await d.start(); await plukanie();
  d.przesun(61000); await d.start(); await plukanie();
  assert.equal(wiersze(d).length, 6); assert.match(zKlasa(d.korzen, 'sp-baner')[0].childNodes[0].textContent, /^Nie udało się odświeżyć\. Lista z 12:00\.$/);
});

test('(12) odporność: nieznany rodzaj i zła data pominięte; brak km() nowego Dziś = wyjątek startu (loader wraca do starej Aktywności)', async () => {
  const s = strona([{ data: { zdarzenia: [
    z('pojedynek', A, 'X', iso(0, 11), {}), Object.assign(z('trening', A, 'Y', iso(0, 10), { typ: 'Spokojny', km: 2 }), { kiedy: 'wczoraj' }),
    z('trening', B, 'Al', iso(0, 9), { typ: 'Spokojny', km: 2 }),
  ], dalej: null, dla_ciebie: [] }, error: null }]);
  await s.start(); await plukanie();
  assert.deepEqual(teksty(s), ['Al | Spokojny | Gdańsk · 3 h temu | 2,0 km']);
  const b = strona([]); b.win.BM_DZIS = {};
  assert.throws(() => b.start(), /km\(\)/);
  assert.equal(b.wywolania.length, 0);
});

test('(13) źródło modułu: styl tylko pod #spol-nowa, jedno innerHTML (stałe ikony = te same co w nowym Dziś), kolor kółka jak w kaflu, bez localStorage', () => {
  const css = /var CSS =\n([\s\S]*?);\n/.exec(MODUL)[1].split('\n').map((l) => l.trim().replace(/^"|" \+$|"$/g, '')).join('');
  for (const regula of css.replace(/@media[^{]+\{/g, '').split('}').map((x) => x.trim()).filter(Boolean)) {
    for (const sel of regula.split('{')[0].split(',')) assert.match(sel.trim(), /^#spol-nowa(\b|$)/, 'selektor poza #spol-nowa: ' + sel);
  }
  // baner i „Pokaż starsze” mają display:flex — bez tej reguły atrybut hidden nic nie chowa (zrzut 390, 30.11: pusty pasek pod filtrem)
  assert.ok(css.includes('#spol-nowa[hidden],#spol-nowa [hidden]{display:none!important}'), 'hidden wygrywa z display w stylu modułu');
  const KOD = MODUL.replace(/\/\*[\s\S]*?\*\//g, '');   // bez komentarzy
  assert.equal((KOD.match(/innerHTML/g) || []).length, 1); assert.match(KOD, /s\.innerHTML = '<svg [^']*' \+ IKONY\[nazwa\] \+ "<\/svg>";/);
  assert.doesNotMatch(KOD.replace(/^.*localStorage.*ZDJ_AI_KLUCZ.*$/gm, ''), /insertAdjacentHTML|outerHTML|document\.write|localStorage|sessionStorage|indexedDB/);   /* blizna-523: wyjątek tylko potwierdzenie AI przed pierwszym zdjęciem (decyzja Filipa 8.12) */
  const wzor = (nazwa) => new RegExp('\\n\\s+' + nazwa + ": '([^']+)'");
  assert.equal(wzor('medal').exec(MODUL)[1], wzor('medal').exec(DZIS)[1], 'ikona medal jak w nowym Dziś');
  /* flaga: od 1.12 (blizna-435) skróty nowego Dziś to ilustracje B, więc wzorcem jest ścieżka z lucide-static@1.72.0 icons/flag.svg (ta sama, co była w Dziś) */
  assert.equal(wzor('flaga').exec(MODUL)[1], '<path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528"/>', 'ikona flaga: Lucide 1.72.0 bez zmian');
  assert.equal(/AWATARY = (\[[^\]]+\])/.exec(MODUL)[1], /AWATARY = (\[[^\]]+\])/.exec(DZIS)[1]);
});

test('(13b) kolor kółka tej samej osoby = kolor w kaflu Społeczność nowego Dziś (spolAwatar)', async () => {
  const i = DZIS.indexOf('  function spolAwatar(id, imie) {');
  const kafel = new Function('esc', 'var AWATARY = ' + /AWATARY = (\[[^\]]+\])/.exec(DZIS)[1] + ';\n' + DZIS.slice(i, DZIS.indexOf('\n  }\n', i) + 4) + '\nreturn spolAwatar;')((x) => String(x));
  const ID = [A, B, C, '44444444-5555-4666-8777-888888888888', '55555555-6666-4777-8888-999999999999', '66666666-7777-4888-8999-aaaaaaaaaaaa'];
  const s = strona([{ data: { zdarzenia: ID.map((id, n) => z('trening', id, 'Ala', iso(0, 11, 50 - n), { typ: 'Spokojny', km: 1 })), dalej: null, dla_ciebie: [] }, error: null }]);
  await s.start(); await plukanie();
  const kolory = zKlasa(s.korzen, 'sp-av').map((x) => x.style.background);
  assert.deepEqual(kolory, ID.map((id) => /background:(#[0-9a-f]{6})/.exec(kafel(id, 'Ala'))[1]));
  assert.ok(new Set(kolory).size >= 3, 'różne osoby, różne kolory: ' + kolory.join(' '));
});

test('(14) blizna-405 i 353 znają nowe wejście: showSection woła _spolAktywnosc, stara Aktywność zostaje zapasem; adres na liście składanych', () => {
  assert.ok(BLOK.includes("function _spolStara() { _spolWidok(false); loadSocialFeed(false); }"));
  assert.match(czytaj('tests/blizna-353-wersjonowanie-mjs.test.js'), /'zawodnik\.html → js\/spolecznosc-nowa\.mjs'/);
});
