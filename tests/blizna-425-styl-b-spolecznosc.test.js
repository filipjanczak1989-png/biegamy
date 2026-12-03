// Blizna #425 (30.11.2026) — S-B1: tablica Społeczności w stylu B (ilustracyjny, jeden styl; decyzje Filipa 30.11) i wspólne klocki stylu.
//
//   * KLOCKI (window.BM_STYL_B w js/spolecznosc-nowa.mjs): kolory i karty pod klasą .bmb, duże liczby krojem wąskim (Bebas Neue, bez nowego kroju),
//     rodzaj aktywności → ikona i nazwa z wielkiej litery. Z tej sekcji weźmie potem nowe Dziś.
//   * WIERSZ: km jako duża liczba po prawej (bez km nie ma nic: żadnej kropki ani pustki), ilustracja rodzaju, odznaki jako rząd miniatur 80 px
//     z repo (assets/odznaki/male), kółko z literą jako zapas do czasu miniatur zdjęć (S-B2).
//   * BEZ ZMYŚLANIA: liczb tygodnia („… km razem”) nie ma, dopóki rpc ich nie zwraca (S-B2).
//   * GRAFIKI: assets/ui/spolecznosc/*.webp z limitami wagi, bez sierot; baner sekcji dostaje ilustrację razem z nową tablicą.
//   * ODZNAKI: każda odznaka z katalogu ma miniaturę (wyjątki jawne), żadna miniatura nie jest sierotą.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const ZAW = czytaj('zawodnik.html');
const MODUL = czytaj('js/spolecznosc-nowa.mjs');
const GRAFIKI = 'assets/ui/spolecznosc', MALE = 'assets/odznaki/male';
const webp = (p) => { const b = fs.readFileSync(path.join(KORZEN, p)); return b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP' ? b.length : -1; };

class Tekst { constructor(t) { this.nodeType = 3; this.data = String(t); this.parentNode = null; } get textContent() { return this.data; } }
class El {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.nodeType = 1; this.childNodes = []; this.attrs = {}; this.style = {}; this.hidden = false; this.className = ''; this.id = ''; this._ls = {}; this._html = null; this.parentNode = null; }
  get firstChild() { return this.childNodes[0] || null; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); this.childNodes.push(c); c.parentNode = this; return c; }
  removeChild(c) { const i = this.childNodes.indexOf(c); if (i >= 0) this.childNodes.splice(i, 1); c.parentNode = null; return c; }
  get textContent() { return this._html != null ? '' : this.childNodes.map((c) => c.textContent).join(''); }
  set textContent(v) { this.childNodes = []; this._html = null; if (v != null && v !== '') this.appendChild(new Tekst(v)); }
  set innerHTML(v) { this.childNodes = []; this._html = String(v); }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'id') this.id = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this._ls[t] = this._ls[t] || []).push(f); }
  zdarzenie(t) { (this._ls[t] || []).forEach((f) => f({ target: this })); }
}
const wszystkie = (e, w = []) => { if (e && e.nodeType === 1) { w.push(e); e.childNodes.forEach((c) => wszystkie(c, w)); } return w; };
const zKlasa = (e, k) => wszystkie(e).filter((x) => (' ' + x.className + ' ').includes(' ' + k + ' '));
const obrazy = (e) => wszystkie(e).filter((x) => x.tagName === 'IMG');
const widoczne = (e) => { for (let x = e; x; x = x.parentNode) if (x.hidden) return false; return true; };
const plukanie = async () => { for (let i = 0; i < 8; i++) await new Promise((ok) => setImmediate(ok)); };
const TERAZ = new Date(2026, 10, 30, 12, 0, 0).getTime();
const A = '11111111-2222-4333-8444-555555555555';
const iso = (h) => new Date(2026, 10, 30, h, 0, 0).toISOString();

function strona(odpowiedz, online = true) {
  const DataT = class extends Date { constructor(...a) { if (a.length) super(...a); else super(TERAZ); } static now() { return TERAZ; } };
  const head = new El('head'), korzen = new El('div');
  const doc = { head, createElement: (t) => new El(t), createTextNode: (t) => new Tekst(t), getElementById: (id) => wszystkie(head).find((x) => x.id === id) || null };
  const win = { isRunType: (t) => ['spokojny', 'bieg spokojny', 'wybieganie', 'długi', 'tempo', 'progresja', 'interwały', 'start', 'wyścig', 'regeneracja'].includes(String(t || '').toLowerCase().trim()), BM_DZIS: { km: (x) => (Number(x) > 0 ? Number(x).toFixed(1).replace('.', ',') : '—'), kmSuma: (x) => String(Math.round(Number(x))) }, navigator: { onLine: online }, location: { pathname: '/zawodnik.html' },
    _logKlienta() {}, BADGES: [{ id: 'maraton_m', name: 'Maraton miesiąca' }, { id: '5_dni_ruchu', name: '5 dni ruchu' }] };
  vm.runInNewContext(MODUL, { window: win, document: doc, Date: DataT, setTimeout: () => 1, clearTimeout() {} });
  const sb = { rpc: () => Promise.resolve(typeof odpowiedz === 'function' ? odpowiedz() : { data: odpowiedz, error: null }) };
  return { win, korzen, head, S: win.BM_SPOL, B: win.BM_STYL_B, start: () => win.BM_SPOL.start(korzen, sb) };
}
const z = (rodzaj, dane, h = 10) => Object.assign({ rodzaj, klucz: rodzaj + h + JSON.stringify(dane).length, id: A, imie: 'Zuzanna', miasto: 'Gdańsk', kiedy: iso(h) }, dane);

test('(1) klocki BM_STYL_B: rodzaj aktywności → ikona i nazwa z wielkiej litery; każdy rodzaj ma plik ikony', () => {
  const { B } = strona({ zdarzenia: [], dalej: null, dla_ciebie: [] });
  // od blizna-441 ilustracje rodzajów to wspólny zestaw assets/ui/rodzaje/ (reguły i komplet plików: blizna-441); tu zostaje nazwa z wielkiej litery
  assert.equal(B.rodzaj, undefined); assert.equal(B.RODZAJE, undefined, 'stara mapa sześciu rodzajów z własną listą biegów usunięta');
  assert.equal(B.nazwaRodzaju('spokojny'), 'Spokojny'); assert.equal(B.nazwaRodzaju(' interwały '), 'Interwały'); assert.equal(B.nazwaRodzaju(''), 'Trening'); assert.equal(B.nazwaRodzaju(null), 'Trening');
  assert.equal(B.ikonaRodzaju('Rower', 0), 'assets/ui/rodzaje/rower-1');
});

test('(2) klocki: reguły tylko pod .bmb, liczby Bebas Neue, żadnego nowego kroju; tablica tylko pod #spol-nowa i na zmiennych klocków', () => {
  const { B } = strona({ zdarzenia: [], dalej: null, dla_ciebie: [] });
  for (const regula of B.CSS.split('}').map((x) => x.trim()).filter(Boolean)) for (const sel of regula.split('{')[0].split(',')) assert.match(sel.trim(), /^\.bmb(\s|$|\{)/, 'selektor klocka poza .bmb: ' + sel);
  assert.match(B.CSS, /\.bmb \.bmb-liczba\{[^}]*'Bebas Neue'/);
  for (const m of (MODUL.match(/font:[^;}"]+/g) || [])) assert.match(m, /'DM Sans'|'Bebas Neue'|'DM Mono'/, 'krój spoza strony: ' + m);
  assert.doesNotMatch(MODUL, /Nunito|Fraunces|Barlow|fonts\.googleapis/, 'bez nowych krojów (żadnego nowego pobrania)');
  for (const k of ['bmb-karta', 'bmb-etykieta', 'bmb-liczba', 'bmb-jedn', 'bmb-rodzaj', 'bmb-ilu', 'bmb-link', 'bmb-przycisk']) assert.ok(B.CSS.includes('.bmb .' + k), 'klocek ' + k);
  const tablica = /var CSS =\n([\s\S]*?);\n/.exec(MODUL)[1];
  assert.doesNotMatch(tablica.replace(/color:#fff|color:#1e9aa8/g, ''), /#[0-9a-f]{6}\b/i, 'kolory tablicy ze zmiennych klocków (--bmb-*), nie na sztywno');
  assert.ok(ZAW.includes("'Bebas Neue'"), 'Bebas Neue jest już na stronie');
});

test('(3) wiersz: duże km po prawej, ilustracja rodzaju, nazwa z wielkiej litery; bez km nic po prawej; korzeń z klasą bmb', async () => {
  const s = strona({ zdarzenia: [z('trening', { typ: 'spokojny', km: 8.21 }, 11), z('trening', { typ: 'Siłownia', km: null }, 10), z('zapis', { bieg: 'Bieg Próbny', km: 10 }, 9)], dalej: null, dla_ciebie: [] });
  await s.start(); await plukanie();
  assert.ok((' ' + s.korzen.className + ' ').includes(' bmb '));
  const [bieg, sil, zapis] = zKlasa(s.korzen, 'sp-w');
  assert.equal(zKlasa(bieg, 'bmb-rodzaj')[0].textContent, 'Spokojny');
  assert.equal(zKlasa(bieg, 'bmb-liczba')[0].textContent, '8,2'); assert.equal(zKlasa(bieg, 'bmb-jedn')[0].textContent, '\u00a0km');
  assert.equal(obrazy(zKlasa(bieg, 'bmb-rodzaj')[0]).length, 0, 'od blizna-441 rodzaj jest słowem, ilustracja stoi osobno przy km');
  const ik = zKlasa(bieg, 'sp-ilu')[0];
  assert.match(ik.getAttribute('src'), /^assets\/ui\/rodzaje\/bieg-[1-4]-96\.webp$/); assert.equal(ik.getAttribute('loading'), 'lazy'); assert.equal(ik.getAttribute('width'), '44'); assert.equal(ik.getAttribute('alt'), '');
  assert.equal(zKlasa(sil, 'sp-p').length, 0, 'bez km: nic po prawej'); assert.equal(zKlasa(sil, 'sp-g')[0].textContent, 'Zuzanna Siłownia', 'bez kropki i bez pustki');
  assert.match(zKlasa(sil, 'sp-ilu')[0].getAttribute('src'), /^assets\/ui\/rodzaje\/silownia-[1-3]-96\.webp$/);
  assert.equal(zKlasa(zapis, 'bmb-liczba')[0].textContent, '10'); assert.equal(obrazy(zapis).length, 0, 'zapis na bieg: ikona liniowa flagi, bez obrazka');
  assert.equal(zKlasa(bieg, 'sp-av')[0].textContent, 'Z', 'kółko z literą zostaje jako zapas do miniatur zdjęć (S-B2)');
  ik.zdarzenie('error'); assert.equal(obrazy(zKlasa(bieg, 'bmb-rodzaj')[0]).length, 0, 'obrazek, który się nie wczytał, znika (tekst zostaje)');
  assert.doesNotMatch(s.korzen.textContent, /razem|osób|w tym tygodniu/, 'bez pola tydzien z bazy nie ma liczb tygodnia (nigdy z bieżącej strony; blizna-426)');
});

test('(4) odznaki: rząd miniatur z repo (najwyżej 4, potem „+N”), nazwa w alt; identyfikator spoza wzoru nie trafia do adresu', async () => {
  const s = strona({ zdarzenia: [z('odznaki', { odznaki: ['maraton_m', '5_dni_ruchu', 'nieznana_x', '../../x', 'a b', 'akcja-100', 'bez_skipa'], ile: 7 }, 11), z('odznaki', { odznaki: ['maraton_m'], ile: 1 }, 10)], dalej: null, dla_ciebie: [] });
  await s.start(); await plukanie();
  const [wiele, jedna] = zKlasa(s.korzen, 'sp-w');
  const mini = obrazy(zKlasa(wiele, 'sp-odz')[0]);
  assert.deepEqual(mini.map((m) => m.getAttribute('src')), ['maraton_m', '5_dni_ruchu', 'nieznana_x', 'akcja-100'].map((x) => 'assets/odznaki/male/' + x + '.webp'));
  assert.deepEqual(mini.map((m) => m.getAttribute('alt')), ['Maraton miesiąca', '5 dni ruchu', '', '']);
  for (const m of mini) { assert.equal(m.getAttribute('loading'), 'lazy'); assert.equal(m.getAttribute('width'), '36'); }
  assert.equal(zKlasa(wiele, 'sp-odz')[0].textContent, '+3', '7 odznak, 4 miniatury');
  assert.equal(zKlasa(wiele, 'bmb-rodzaj')[0].textContent, '7 odznak');
  assert.equal(zKlasa(jedna, 'bmb-rodzaj')[0].textContent, 'odznaka „Maraton miesiąca”'); assert.equal(obrazy(jedna).length, 1);
  for (const o of obrazy(s.korzen)) assert.doesNotMatch(o.getAttribute('src'), /\.\.|\s|%/);
});

test('(5) puste stany i koniec listy mają swoją ilustrację; błąd bez ilustracji; tło tylko na szerokim ekranie i nie przy ograniczonej przezroczystości', async () => {
  const pusty = strona({ zdarzenia: [], dalej: null, dla_ciebie: [] }); await pusty.start(); await plukanie();
  assert.equal(obrazy(zKlasa(pusty.korzen, 'sp-pusty')[0])[0].getAttribute('src'), 'assets/ui/spolecznosc/pusty-treningi.webp');
  zKlasa(pusty.korzen, 'sp-chip')[1].zdarzenie('click'); await plukanie();
  assert.equal(obrazy(zKlasa(pusty.korzen, 'sp-pusty')[0])[0].getAttribute('src'), 'assets/ui/spolecznosc/pusty-obserwowani.webp');
  const off = strona({ zdarzenia: [] }, false); await off.start(); await plukanie();
  assert.equal(obrazy(zKlasa(off.korzen, 'sp-pusty')[0])[0].getAttribute('src'), 'assets/ui/spolecznosc/brak-sieci.webp');
  const blad = strona(() => ({ data: null, error: { message: 'boom' } })); await blad.start(); await plukanie();
  assert.equal(obrazy(zKlasa(blad.korzen, 'sp-pusty')[0]).length, 0); assert.equal(zKlasa(blad.korzen, 'sp-tekst')[0].textContent, 'Nie udało się wczytać Społeczności.');
  const lista = strona({ zdarzenia: [z('trening', { typ: 'Spacer', km: 3 })], dalej: null, dla_ciebie: [] }); await lista.start(); await plukanie();
  const koniec = zKlasa(lista.korzen, 'sp-koniec').find((x) => /To wszystko/.test(x.textContent));
  assert.ok(widoczne(koniec)); assert.equal(obrazy(koniec)[0].getAttribute('src'), 'assets/ui/spolecznosc/koniec.webp');
  assert.ok(MODUL.includes('"#spol-nowa .sp-tlo{display:none}"'), 'tło domyślnie wyłączone (telefon nie pobiera pliku)');
  // szczegóły tła (przyciemnienie, cień pod kolumną) pilnuje blizna-428; tu: tylko od 900 px, za treścią, z pliku stylu B
  assert.ok(MODUL.includes('@media (min-width:900px){#spol-nowa .sp-tlo{display:block;position:fixed;inset:0;z-index:-1;pointer-events:none;'), 'tło tylko od 900 px, za treścią');
  assert.ok(MODUL.includes('url(assets/ui/spolecznosc/tlo-komputer.webp)'));
  assert.ok(MODUL.includes('@media (prefers-reduced-transparency:reduce){#spol-nowa .sp-tlo{display:none!important}}'));
  assert.equal(zKlasa(lista.korzen, 'sp-tlo')[0].getAttribute('aria-hidden'), 'true');
});

test('(6) grafiki stylu B: komplet w assets/ui/spolecznosc, WebP w limitach wagi, każdy plik użyty, każdy użyty istnieje', () => {
  const LIMITY = { 'naglowek.webp': 70000, 'tlo-komputer.webp': 150000, 'pusty-treningi.webp': 12000, 'pusty-obserwowani.webp': 12000, 'koniec.webp': 12000, 'brak-sieci.webp': 12000,
    'rodzaj-bieg.webp': 3000, 'rodzaj-spacer.webp': 3000, 'rodzaj-rower.webp': 3000, 'rodzaj-silownia.webp': 3000, 'rodzaj-plywanie.webp': 3000, 'rodzaj-inne.webp': 3000,
    // pasy pejzażu w nagłówkach dni (S-B5, blizna-442): 390×78 i 780×156
    'pas-dzien-390.webp': 8000, 'pas-zmierzch-390.webp': 8000, 'pas-noc-390.webp': 8000, 'pas-snieg-390.webp': 8000, 'pas-dzien-780.webp': 20000, 'pas-zmierzch-780.webp': 20000, 'pas-noc-780.webp': 20000, 'pas-snieg-780.webp': 20000,
    /* ikona przycisku braw (blizna-446): koło z przezroczystym tłem, 44 i 88 px */
    'brawo-44.webp': 2048, 'brawo-88.webp': 4096 };
  const pliki = fs.readdirSync(path.join(KORZEN, GRAFIKI)).sort();
  assert.deepEqual(pliki, Object.keys(LIMITY).sort(), 'komplet bez sierot');
  let razem = 0;
  for (const [f, limit] of Object.entries(LIMITY)) { const n = webp(GRAFIKI + '/' + f); assert.ok(n > 0, f + ': WebP'); assert.ok(n <= limit, f + ': ' + n + ' B > ' + limit); razem += n; }
  assert.ok(razem <= 280000, 'cały zestaw ' + razem + ' B');   // 200 kB + 8 pasów pejzażu (S-B5); naraz ładuje się najwyżej kilka
  const kod = MODUL + ZAW;
  // sześć starych ikon rodzaj-*.webp zostaje w repo nieużywane (decyzja 1.12: nie kasujemy); od blizna-441 tablica bierze assets/ui/rodzaje/
  for (const f of pliki) assert.ok(/^pas-/.test(f) ? MODUL.includes('adres = STYL_B.GRAFIKI + "pas-" + pas') : /^rodzaj-/.test(f) ? !kod.includes(f) : kod.includes(f) || kod.includes('"' + f.replace('.webp', '') + '"'), /^rodzaj-/.test(f) ? 'stara ikona znów w użyciu: ' + f : 'plik bez użycia: ' + f);
  for (const m of kod.matchAll(/assets\/ui\/spolecznosc\/([a-z0-9-]+\.webp)/g)) assert.ok(pliki.includes(m[1]), 'użyty plik nie istnieje: ' + m[1]);
});

test('(7) odznaki: każda odznaka z katalogu ma miniaturę 80 px w repo (do 6 kB, WebP); wyjątki jawne; żadnej sieroty', () => {
  /* blizna-484: jedna lista w js/odznaki-katalog.js. Miniatura potrzebna odznakom, które da się zdobyć (bez bez_reguly); miniatura odznaki bez reguły nie jest sierotą, póki odznaka jest w katalogu. */
  const KAT = fs.readFileSync(path.join(KORZEN, 'js/odznaki-katalog.js'), 'utf8'), ik = KAT.indexOf('const BADGES = [');
  const wszystkie = new Function('return [' + KAT.slice(ik + 16, KAT.indexOf('\n];', ik)) + ']')(), osobiste = wszystkie.filter((b) => !b.bez_reguly).map((b) => b.id), wKatalogu = wszystkie.map((b) => b.id);
  const akcji = [...czytaj('js/odznaki-akcji.mjs').matchAll(/\{ id: "(akcja-[a-z0-9-]+)"/g)].map((m) => m[1]);
  assert.ok(osobiste.length >= 110 && akcji.length >= 6,   /* blizna-484: widoczne (bez bez_reguly) = 113 */ 'katalogi: ' + osobiste.length + ' + ' + akcji.length);
  const BEZ_MINIATURY = ['pionier_biegamy'];   // nadawana przez bazę, bez grafiki w biegamy-assets (plan-s2 §5); tablica jej nie pokazuje (20261234)
  const male = fs.readdirSync(path.join(KORZEN, MALE)).map((f) => f.replace(/\.webp$/, ''));
  for (const id of osobiste.concat(akcji)) {
    if (BEZ_MINIATURY.includes(id)) { assert.ok(!male.includes(id), id + ': ma już miniaturę, zdejmij z wyjątków'); continue; }
    assert.ok(male.includes(id), 'odznaka bez miniatury: ' + id + ' (python odznaki-male.py, raport S-B1)');
    const n = webp(MALE + '/' + id + '.webp'); assert.ok(n > 0 && n <= 6000, id + ': ' + n + ' B');
  }
  for (const id of male) assert.ok(wKatalogu.includes(id) || akcji.includes(id), 'miniatura bez odznaki w katalogu: ' + id);
  assert.ok(MODUL.includes('ODZNAKI_MALE = "assets/odznaki/male/"'));
});

test('(8) baner sekcji: ilustracja stylu B razem z nową tablicą, zdjęcie wraca ze starą Aktywnością', () => {
  const OD = ZAW.indexOf("const SPOL_V = '"), DO = ZAW.indexOf('async function loadSocialFeed(compact) {');
  const baner = { dataset: {}, style: {}, attrs: { src: 'https://stare.example/zdjecie.jpg' }, getAttribute(k) { return this.attrs[k]; }, setAttribute(k, v) { this.attrs[k] = v; } };
  const n = { hidden: true, firstChild: {} }, s = { style: {} };
  const widok = new Function('document', 'window', 'location', 'setTimeout', 'clearTimeout', 'loadSocialFeed', '_athleteId', 'URLSearchParams', ZAW.slice(OD, DO) + '\nreturn _spolWidok;')(
    { getElementById: (id) => ({ 'spol-nowa': n, 'social-feed-content': s, 'social-banner-img': baner })[id] || null }, {}, { search: '' }, () => 1, () => {}, () => {}, 'k', URLSearchParams);
  widok(true); assert.equal(baner.attrs.src, 'assets/ui/spolecznosc/naglowek.webp'); assert.equal(baner.dataset.stare, 'https://stare.example/zdjecie.jpg');
  widok(true); assert.equal(baner.dataset.stare, 'https://stare.example/zdjecie.jpg', 'drugie wejście nie gubi adresu zdjęcia');
  widok(false); assert.equal(baner.attrs.src, 'https://stare.example/zdjecie.jpg'); assert.equal(baner.style.objectPosition, '');
});
