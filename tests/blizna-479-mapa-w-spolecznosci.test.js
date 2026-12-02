// Blizna #479 (2.12.2026) — mapa w Społeczności: cudzy trening z linią publiczną, linia trasy na liście, podpis źródeł mapy zwinięty.
//
//   Decyzja Filipa 2.12 16:22 (po teście kasowania linii po cofnięciu zgody):
//   a) własny trening (i trening zawodnika u trenera) otwarty z tablicy: pełna linia i „Pokaż mapę” jak w szczególe z kalendarza (ślad z intervals,
//      bez zapisu, start i meta zaznaczone). Ta droga już działała: tabela trasy oddaje kształt właścicielowi i trenerowi (RLS).
//   b) CUDZY trening: tabela trasy nie oddaje nic, więc arkusz pyta funkcję trasa_mapa (sprawdza zgodę i profil publiczny przy każdym odczycie)
//      i rysuje wersję publiczną: rysunek bez początku i końca trasy, a „Pokaż mapę” rysuje linię z bazy (już uciętą) bez znaczników startu
//      i mety i bez pytania intervals. Bez zgody nic nie przychodzi i karty trasy nie ma, bez pustej ramki.
//   c) lista: przy treningu z polem „ksztalt” (tablica, migracja 20261246, tylko przy zgodzie) mała linia trasy zamiast ilustracji rodzaju.
//   d) dociąganie po włączeniu zgody nie pyta intervals o treningi bez wersji publicznej (było: 3 zbędne zapytania na każde włączenie).
//   Podpis źródeł mapy (atrybucja) zwinięty do „ⓘ”: biblioteka przy wąskiej mapie pokazywała go rozwiniętego na dole mapy.
//   Bazę po skutku sprawdzają tools/trasy-mapa-test.sh (trasa_mapa: obcy bez zgody, ze zgodą, gość, po cofnięciu zgody, trener) i
//   tools/spolecznosc-tablica-test.sh (sekcja 12: pole ksztalt).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { pathToFileURL } = require('node:url');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const mjs = (p) => import(pathToFileURL(path.join(KORZEN, p)).href);
const WSPOLNY = czytaj('s' + 'b.js'), MODUL = czytaj('js/spolecznosc-nowa.mjs'), EF = czytaj('supabase/functions/intervals-activity-detail/index.ts');
const PROFIL = czytaj('profil.html'), KAL = czytaj('kalendarz.html');
const wytnij = (od, doT) => { const a = WSPOLNY.indexOf(od), b = WSPOLNY.indexOf(doT, a); assert.ok(a >= 0 && b > a, 'blok: ' + od); return WSPOLNY.slice(a, b); };
const WARSTWA = wytnij('window.bmWarstwa = (function () {', '// ═══ intervals.icu drill-down'), ICU = wytnij('let _icuChart = null', '// Soft confirm 2-przyciskowy');
const goly = (x) => JSON.parse(JSON.stringify(x));
const plukanie = async () => { for (let i = 0; i < 8; i++) await new Promise((ok) => setImmediate(ok)); };

class Wezel { constructor() { this.parentNode = null; } }
class Kom extends Wezel { constructor(t) { super(); this.nodeType = 8; this.data = t; } }
class El extends Wezel {
  constructor(tag) { super(); this.tagName = String(tag).toUpperCase(); this.nodeType = 1; this.childNodes = []; this.attrs = {}; this.style = {}; this.dataset = {}; this.className = ''; this.id = ''; this._ls = {}; this._html = ''; this.textContent = ''; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); this.childNodes.push(c); c.parentNode = this; return c; }
  insertBefore(c, przed) { if (c.parentNode) c.parentNode.removeChild(c); const i = this.childNodes.indexOf(przed); this.childNodes.splice(i < 0 ? this.childNodes.length : i, 0, c); c.parentNode = this; return c; }
  removeChild(c) { const i = this.childNodes.indexOf(c); if (i >= 0) this.childNodes.splice(i, 1); c.parentNode = null; return c; }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  set innerHTML(v) { this._html = String(v); this.childNodes = []; } get innerHTML() { return this._html; }
  setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  addEventListener(t, f) { (this._ls[t] = this._ls[t] || []).push(f); }
  focus() { this._fokus = (this._fokus || 0) + 1; }
}
const wszystkie = (e, w = []) => { if (e && e.nodeType === 1) { w.push(e); e.childNodes.forEach((c) => wszystkie(c, w)); } return w; };

/** Strona: wspólny plik (warstwy + szczegół z zegarka) w atrapie przeglądarki. historia = lista wpisów pushState; wstecz() = systemowe „wstecz”. */
function strona(opcje = {}) {
  const body = new El('body'), historia = [], sluchacze = [], zapytania = [], tosty = [];
  const zaslepki = {};
  const doc = { body, createElement: (t) => new El(t), createComment: (t) => new Kom(t),
    getElementById(id) { const z = wszystkie(body).find((x) => x.id === id); if (z) return z; if (opcje.zaslepki && opcje.zaslepki.includes(id)) return (zaslepki[id] = zaslepki[id] || Object.assign(new El('div'), { id })); return null; } };
  const ctx = vm.createContext({ console, setTimeout, Promise });
  ctx.window = ctx; ctx.document = doc;
  ctx.addEventListener = (t, f) => { if (t === 'popstate') sluchacze.push(f); };
  ctx.history = { pushState(s) { if (opcje.bezHistorii) throw new Error('brak'); historia.push(goly(s)); }, back() { ctx._cofniec = (ctx._cofniec || 0) + 1; Promise.resolve().then(wstecz); } };
  const wstecz = () => { historia.pop(); const stan = historia.length ? historia[historia.length - 1] : null; sluchacze.forEach((f) => f({ state: stan })); };
  ctx.escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  ctx.isRunType = () => true; ctx.kadencjaSpm = (v) => v; ctx.toast = (t) => tosty.push(t);
  ctx.sb = { from(t) { const q = { t, filtry: [] }; const l = { select(k) { q.select = k; return l; }, eq(k, v) { q.filtry.push([k, v]); return l; },
    maybeSingle() { zapytania.push(q); return Promise.resolve().then(() => (opcje.baza ? opcje.baza(q) : { data: null, error: null })); } }; return l; } };
  vm.runInContext(WARSTWA.replace(/^\s*window\.bmWarstwa/, 'window.bmWarstwa') + '\n' + ICU, ctx);
  return { ctx, body, doc, historia, wstecz, zapytania, tosty, zaslepki };
}
const LOG = '11111111-2222-4333-8444-555555555555';

function zWykresem(s) {
  const karta = new El('div'); karta.id = 'ds-icu-card'; const tabs = new El('div'); tabs.id = 'ds-icu-tabs'; const wrap = new El('div'); wrap.id = 'ds-icu-chart-wrap';
  wrap.style.height = '180px'; wrap.style.marginBottom = '12px'; const po = new El('div'); po.id = 'ds-icu-splits';
  karta.appendChild(tabs); karta.appendChild(wrap); karta.appendChild(po); s.body.appendChild(karta);
  vm.runInContext('var _zmiany = 0; _icuChart = { resize() { _zmiany++; }, destroy() {} };', s.ctx);
  return { karta, tabs, wrap, po };
}

// ── karta w Społeczności ──
class Tekst { constructor(t) { this.nodeType = 3; this.data = String(t); this.parentNode = null; } get textContent() { return this.data; } }
class ElS {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.nodeType = 1; this.childNodes = []; this.attrs = {}; this.style = {}; this.hidden = false; this.className = ''; this.id = ''; this._ls = {}; this.parentNode = null; }
  get firstChild() { return this.childNodes[0] || null; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); this.childNodes.push(c); c.parentNode = this; return c; }
  removeChild(c) { const i = this.childNodes.indexOf(c); if (i >= 0) this.childNodes.splice(i, 1); c.parentNode = null; return c; }
  get textContent() { return this.childNodes.map((c) => c.textContent).join(''); }
  set textContent(v) { this.childNodes = []; if (v != null && v !== '') this.appendChild(new Tekst(v)); }
  set innerHTML(v) { this.childNodes = []; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'id') this.id = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this._ls[t] = this._ls[t] || []).push(f); }
  klik(cel) { let stop = false; (this._ls.click || []).forEach((f) => f({ target: cel || this, stopPropagation() { stop = true; } })); return stop; }
}
const wsz = (e, w = []) => { if (e && e.nodeType === 1) { w.push(e); e.childNodes.forEach((c) => wsz(c, w)); } return w; };
const zKlasa = (e, k) => wsz(e).filter((x) => (' ' + x.className + ' ').includes(' ' + k + ' '));
const TERAZ = new Date(2026, 11, 2, 20, 0, 0).getTime(), os = (n) => '0000000' + n + '-0000-4000-8000-00000000000' + n;
async function tablica(zdarzenia, zArkuszem = true) {
  const DataT = class extends Date { constructor(...a) { if (a.length) super(...a); else super(TERAZ); } static now() { return TERAZ; } };
  const head = new ElS('head'), korzen = new ElS('div'), otwarte = [];
  const doc = { head, createElement: (t) => new ElS(t), createTextNode: (t) => new Tekst(t), createElementNS: (ns, t) => Object.assign(new ElS(t), { ns }), getElementById: (id) => wsz(head).find((x) => x.id === id) || null };
  const win = { _icuDekodujKsztalt: strona().ctx._icuDekodujKsztalt, isRunType: () => true, BM_DZIS: { km: (x) => (Number(x) > 0 ? Number(x).toFixed(1).replace('.', ',') : '—'), kmSuma: (x) => String(Math.round(Number(x))) }, navigator: { onLine: true }, location: { pathname: '/zawodnik.html' }, BADGES: [], toast() {} };
  if (zArkuszem) win.bmSzczegolTreningu = (id, info) => { otwarte.push([id, info.imie, info.brawa, info.wroc && info.wroc.className]); return Promise.resolve(true); };
  vm.runInNewContext(MODUL, { window: win, document: doc, Date: DataT, setTimeout: () => 1, clearTimeout() {} });
  await win.BM_SPOL.start(korzen, { rpc: () => Promise.resolve({ data: { zdarzenia, dalej: null, dla_ciebie: [], tydzien: null }, error: null }) }); await plukanie();
  return { korzen, otwarte };
}


const { pathToFileURL: adresPliku } = require('node:url');
const KS = () => import(adresPliku(path.join(KORZEN, 'supabase/functions/_shared/trasa-ksztalt.mjs')).href);
const DC = () => import(adresPliku(path.join(KORZEN, 'supabase/functions/_shared/trasy-mapa-dociagnij.mjs')).href);
const KONTO = '99999999-2222-4333-8444-555555555555';
const licz = (v) => { let n = v < 0 ? ~(v << 1) : v << 1, o = ''; while (n >= 32) { o += String.fromCharCode((32 | (n & 31)) + 63); n >>= 5; } return o + String.fromCharCode(n + 63); };
const koduj = (odc) => odc.map((s) => { let x = 0, y = 0, o = ''; for (const p of s) { o += licz(p[0] - x) + licz(p[1] - y); x = p[0]; y = p[1]; } return o; }).join(' ');
const KSZTALT_PUB = koduj([[[0, 0], [300, 120], [1000, 640], [512, 1000]]]);
const KSZTALT_PELNY = koduj([[[0, 0], [200, 50], [1000, 1000], [0, 900]]]);
const LINIA = koduj([[[5206000, 2101000], [5206300, 2101400], [5207100, 2102200]], [[5208000, 2103000], [5208100, 2103300]]]);
const M_NA_STOPIEN = 111195, DOM = [52.2, 21.0];
function tamIZPowrotem(dl) { const lat = [], lon = [], n = Math.round(dl / 10); for (let i = 0; i <= n; i++) { lat.push(DOM[0] + (i * 10) / M_NA_STOPIEN); lon.push(DOM[1]); } for (let i = n - 1; i >= 0; i--) { lat.push(DOM[0] + (i * 10) / M_NA_STOPIEN); lon.push(DOM[1] + 0.0005); } return { type: 'latlng', data: lat, data2: lon }; }

/** Arkusz z kartą trasy na atrapie bazy: trasy = co oddaje tabela (RLS), rpc = co oddaje trasa_mapa. */
async function arkusz({ trasy = null, rpc = null, rpcBlad = null, log = { id: LOG, athlete_id: KONTO, external_id: 'i123' }, biblioteka = true } = {}) {
  const s = strona({ baza: (q) => (q.t === 'trasy' ? { data: trasy, error: null } : { data: null, error: null }) });
  const rpcy = [], zadania = [], mapy = [], markery = [], zegary = [];
  s.ctx.sb.rpc = (nazwa, arg) => { rpcy.push([nazwa, goly(arg)]); return Promise.resolve({ data: rpc, error: rpcBlad }); };
  s.ctx.sb.auth = { getSession: () => Promise.resolve({ data: { session: { access_token: 'tok' } } }) };
  s.ctx.fetch = (adres, op) => { zadania.push([adres, op]); return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ ok: true, slad: [[[52.2, 21], [52.21, 21.01]]] }) }); };
  s.ctx.setTimeout = (f, ms) => { zegary.push([f, ms]); return zegary.length; };
  const podpis = { klasy: new Set(['maplibregl-ctrl', 'maplibregl-ctrl-attrib', 'maplibregl-compact', 'maplibregl-compact-show']) };
  podpis.classList = { remove: (k) => podpis.klasy.delete(k) };
  if (biblioteka) s.ctx.maplibregl = {
    Map: class { constructor(o) { this.o = o; this.h = {}; this.zrodla = {}; this.warstwy = []; mapy.push(this); }
      on(t, f) { this.h[t] = f; } addSource(id, d) { this.zrodla[id] = d; } addLayer(l) { this.warstwy.push(l); } remove() { this.usunieta = true; }
      getContainer() { return { querySelector: (sel) => (sel === '.maplibregl-ctrl-attrib.maplibregl-compact-show' && podpis.klasy.has('maplibregl-compact-show') ? podpis : null) }; } },
    Marker: class { constructor(o) { this.o = o; } setLngLat(p) { this.p = p; return this; } addTo() { markery.push(this); return this; } } };
  const karta = new El('div'); karta.id = 'ds-icu-card'; s.body.appendChild(karta);
  await s.ctx._icuTrasa(log, karta);
  const el = (id) => wszystkie(s.body).find((x) => x.id === id) || null;
  return { s, karta, rpcy, zadania, mapy, markery, zegary, podpis, el, sek: el('ds-icu-trasa'), btn: el('ds-icu-mapa-btn'), inf: el('ds-icu-mapa-info') };
}
const klik = async (m) => { m.btn.onclick(); for (let i = 0; i < 4; i++) await plukanie(); };

test('(1) własny trening i trening zawodnika u trenera: pełna linia z tabeli trasy, bez pytania trasa_mapa; mapa ze śladu z intervals ze startem i metą', async () => {
  const m = await arkusz({ trasy: { ksztalt: KSZTALT_PELNY }, rpc: { linia: LINIA, ksztalt: KSZTALT_PUB, swoj: true } });
  assert.ok(m.sek && m.btn); assert.deepEqual(m.rpcy, [], 'właściciel i trener nie pytają funkcji publicznej'); assert.equal(m.el('ds-icu-trasa-uwaga'), null, 'bez zdania o ukrytym początku');
  await klik(m); assert.equal(m.zadania.length, 1, 'ślad z funkcji szczegółów'); assert.equal(JSON.parse(m.zadania[0][1].body).mapa, true);
  m.mapy[0].h.load(); assert.deepEqual(m.markery.map((x) => x.o.element.getAttribute('aria-label')), ['Meta', 'Start']);
});

test('(2) cudzy trening przy zgodzie: rysunek publiczny, zdanie o ukrytym początku i końcu, mapa z linii z bazy bez znaczników i bez intervals', async () => {
  const m = await arkusz({ rpc: { linia: LINIA, ksztalt: KSZTALT_PUB, swoj: false } });
  assert.deepEqual(m.rpcy, [['trasa_mapa', { p_log: LOG }]], 'jedno pytanie, o ten trening');
  assert.ok(m.sek, 'karta trasy jest'); assert.equal(m.sek.parentNode.childNodes.indexOf(m.sek), m.sek.parentNode.childNodes.indexOf(m.karta) - 1, 'nad kartą wykresów, jak u właściciela');
  assert.match(m.sek.innerHTML, /<div id="ds-icu-trasa-uwaga"[^>]*>Początek i koniec trasy są ukryte\.<\/div>/);
  assert.ok(m.sek.innerHTML.includes(m.s.ctx._icuTrasaSvg(KSZTALT_PUB)), 'rysunek z wersji publicznej'); assert.ok(!m.sek.innerHTML.includes(m.s.ctx._icuTrasaSvg(KSZTALT_PELNY)));
  assert.equal(m.btn.textContent, 'Pokaż mapę'); assert.match(m.btn.style.cssText, /min-height:44px/); assert.match(m.btn.style.cssText, /font-family:'DM Sans'/);
  await klik(m);
  assert.equal(m.zadania.length, 0, 'obcy nie woła funkcji szczegółów ani intervals');
  assert.equal(m.mapy.length, 1); const mapa = m.mapy[0]; mapa.h.load();
  assert.deepEqual(goly(mapa.zrodla['bm-trasa'].data.geometry.coordinates), [[[21.01, 52.06], [21.014, 52.063], [21.022, 52.071]], [[21.03, 52.08], [21.033, 52.081]]], 'linia z bazy, w kolejności [dł, szer]');
  assert.deepEqual(m.markery, [], 'bez znaczników startu i mety');
  assert.deepEqual(goly(mapa.o.bounds), [[21.01, 52.06], [21.033, 52.081]]);
  assert.equal(m.podpis.klasy.has('maplibregl-compact-show'), false, 'podpis źródeł zwinięty do „ⓘ”'); assert.ok(m.podpis.klasy.has('maplibregl-compact'));
  /* biblioteka rozwija podpis przy wąskiej mapie także w trakcie wstawania (zmiana rozmiaru, styl): zwijamy go jeszcze raz po wstaniu mapy */
  const m2 = await arkusz({ rpc: { linia: LINIA, ksztalt: KSZTALT_PUB, swoj: false } }); await klik(m2);
  m2.podpis.klasy.add('maplibregl-compact-show'); m2.mapy[0].h.load();
  assert.equal(m2.podpis.klasy.has('maplibregl-compact-show'), false, 'po wstaniu mapy podpis znów zwinięty');
});

test('(3) bez zgody, gość, po cofnięciu zgody, błąd, zła linia, odpowiedź „swój” bez tabeli: karty trasy nie ma i nie ma pustej ramki', async () => {
  for (const [opis, o] of [['bez zgody autora (funkcja oddaje null)', { rpc: null }], ['gość', { rpc: null }], ['po cofnięciu zgody', { rpc: null }], ['błąd funkcji', { rpc: null, rpcBlad: { code: '42501' } }],
    ['bez rysunku', { rpc: { linia: LINIA, ksztalt: null, swoj: false } }], ['bez linii', { rpc: { linia: null, ksztalt: KSZTALT_PUB, swoj: false } }], ['„swój” bez wiersza w tabeli', { rpc: { linia: LINIA, ksztalt: KSZTALT_PUB, swoj: true } }],
    ['zły rysunek', { rpc: { linia: LINIA, ksztalt: '??~~', swoj: false } }]]) {
    const m = await arkusz(o);
    assert.equal(m.sek, null, opis); assert.equal(m.karta.childNodes.length, 0, opis); assert.equal(m.s.body.childNodes.length, 1, opis + ': nic obok karty');
  }
  const zla = await arkusz({ rpc: { linia: 'x', ksztalt: KSZTALT_PUB, swoj: false } });
  assert.ok(zla.sek, 'rysunek jest'); assert.equal(zla.btn, null, 'linii nie da się odczytać: bez przycisku mapy (rysunek zostaje)');
});

test('(4) linia publiczna: przeglądarka odczytuje ją tak samo, jak zapisał serwer; nic spoza zakresu współrzędnych', async () => {
  const S = await KS(), s = strona();
  for (let i = 0; i < 10; i++) {
    const napis = S.liniaPubliczna({ logId: 'log-' + i, strumien: tamIZPowrotem(4000), czyBieg: true });
    const serwer = S.liniaNaPunkty(napis).map((o) => o.map((p) => [p[1], p[0]])), przegladarka = goly(s.ctx._icuMapaLinia(napis));
    assert.equal(przegladarka.length, serwer.length);
    przegladarka.forEach((o, j) => o.forEach((p, k) => { assert.ok(Math.abs(p[0] - serwer[j][k][0]) < 1e-9 && Math.abs(p[1] - serwer[j][k][1]) < 1e-9, 'punkt ' + j + '/' + k); }));
  }
  for (const zle of ['', null, 42, 'x'.repeat(6001)]) assert.deepEqual(goly(s.ctx._icuMapaLinia(zle)), []);
  /* limit długości: poprawna, ale za długa linia (ponad 6000 znaków) nie jest czytana; tuż poniżej limitu jest */
  const odcinek = koduj([Array.from({ length: 30 }, (_, i) => [5206000 + i * 37, 2101000 + i * 53])]), ile = Math.floor(6000 / (odcinek.length + 1));
  const wLimicie = Array(ile).fill(odcinek).join(' '), zaDluga = Array(ile + 2).fill(odcinek).join(' ');
  assert.ok(wLimicie.length <= 6000 && zaDluga.length > 6000);
  assert.equal(s.ctx._icuMapaLinia(wLimicie).length, ile); assert.deepEqual(goly(s.ctx._icuMapaLinia(zaDluga)), [], 'za długa linia: pusta, nie ucięta');
  assert.deepEqual(goly(s.ctx._icuMapaLinia(koduj([[[99999999, 0], [99999998, 1]]]))), [], 'szerokość spoza zakresu: odpada');
  assert.equal(s.ctx._icuMapaZwinPodpis(null), false); assert.equal(s.ctx._icuMapaZwinPodpis({ getContainer: () => { throw new Error('x'); } }), false);
});

test('(5) lista Społeczności: przy kształcie mała linia zamiast ilustracji rodzaju; bez kształtu, z błędnym albo za długim ilustracja jak dotąd', async () => {
  const zd = (n, dod) => Object.assign({ rodzaj: 'trening', klucz: 't:' + LOG.replace(/^1/, String(n)), id: os(n), imie: 'Osoba' + n, miasto: 'G', kiedy: new Date(2026, 11, 2, 18 - n).toISOString(), typ: 'Spokojny', km: 8, awatar: null, brawa: 0, moje: false, ja: false }, dod || {});
  const s = await tablica([zd(1, { ksztalt: KSZTALT_PUB }), zd(2), zd(3, { ksztalt: '??~~' }), zd(4, { ksztalt: 'x'.repeat(4001) }), zd(5, { ksztalt: 42 })]);
  const w = zKlasa(s.korzen, 'sp-w'); assert.equal(w.length, 5);
  const t1 = zKlasa(w[0], 'sp-trasa'); assert.equal(t1.length, 1); assert.equal(zKlasa(w[0], 'sp-ilu').length, 0, 'linia zamiast ilustracji');
  assert.equal(t1[0].getAttribute('aria-hidden'), 'true'); const svg = t1[0].childNodes[0]; assert.equal(svg.tagName, 'SVG'); assert.equal(svg.ns, 'http://www.w3.org/2000/svg');
  assert.equal(svg.childNodes.length, 1); assert.equal(svg.childNodes[0].tagName, 'POLYLINE'); assert.equal(svg.childNodes[0].getAttribute('points'), '0,0 300,120 1000,640 512,1000');
  assert.equal(t1[0].parentNode.className, 'sp-otw', 'linia w tym samym przycisku 44 px co ilustracja: dotknięcie otwiera arkusz');
  for (const i of [1, 2, 3, 4]) { assert.equal(zKlasa(w[i], 'sp-trasa').length, 0, 'wiersz ' + i); assert.equal(zKlasa(w[i], 'sp-ilu').length, 1, 'wiersz ' + i + ': ilustracja'); }
  const reg = (sel) => { const i = MODUL.indexOf('"' + sel + '{'); assert.ok(i >= 0, sel); return MODUL.slice(i + sel.length + 2, MODUL.indexOf('}', i)); };
  assert.match(reg('#spol-nowa .sp-trasa'), /width:44px;height:44px/); assert.match(reg('#spol-nowa .sp-trasa'), /background:var\(--bmb-tlo\)/);
  assert.match(MODUL, /"#spol-nowa \.sp-trasa polyline\{fill:none;stroke:var\(--bmb-akcent\);stroke-width:2\.25px;[^"]*vector-effect:non-scaling-stroke\}"/);
  const KOD = MODUL.replace(/\/\*[\s\S]*?\*\//g, ''); const f = KOD.slice(KOD.indexOf('function trasaMini('), KOD.indexOf('function treningZKlucza('));
  assert.doesNotMatch(f, /innerHTML/, 'linia budowana elementami'); assert.match(f, /w\._icuDekodujKsztalt/, 'jeden dekoder, z sb.js');
});

test('(6) dociąganie po zgodzie nie pyta intervals o treningi, które już wiadomo, że wersji publicznej nie mają', async () => {
  const { dociagnijMapy } = await DC();
  const TERAZ = Date.parse('2026-12-02T10:00:00Z'), id = (n) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
  const wpis = (n) => ({ id: id(n), external_id: 'i' + n, training_type: 'Spokojny', icu_trainer: false, icu_stream_types: ['latlng'], logged_at: new Date(TERAZ - n * 864e5).toISOString() });
  const pobrania = [], zapytania = [];
  const svc = { from(t) { const q = { t, f: [] }; const l = { select() { return l; }, eq(k, v) { q.f.push(['eq', k, v]); return l; }, not() { return l; }, is(k, v) { q.f.push(['is', k, v]); return l; }, gte() { return l; }, order() { return l; }, limit() { return l; },
    maybeSingle() { return Promise.resolve({ data: { access_token: 't' }, error: null }); }, upsert() { return Promise.resolve({ error: null }); },
    then(a, b) { zapytania.push(q); const dane = t === 'trasy_mapa' ? [{ log_id: id(1) }] : t === 'trasy' ? [{ log_id: id(2) }, { log_id: id(3) }] : [1, 2, 3, 4, 5].map(wpis); return Promise.resolve({ data: dane, error: null }).then(a, b); } }; return l; } };
  const w = await dociagnijMapy({ svc, athlete: { id: KONTO, is_public: true, trasy_publiczne: true }, teraz: TERAZ, czekaj: () => Promise.resolve(), czyBieg: () => true,
    fetchFn: (adres) => { pobrania.push(adres.replace(/^.*activity\//, '').replace(/\/streams.*$/, '')); return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve([tamIZPowrotem(4000)]), headers: { get: () => null } }); } });
  assert.deepEqual(pobrania, ['i4', 'i5'], 'bez gotowej linii (1) i bez treningów, których kształt nie ma wersji publicznej (2, 3)');
  assert.equal(w.ok, true);
  const q = zapytania.find((x) => x.t === 'trasy'); assert.deepEqual(goly(q.f), [['eq', 'athlete_id', KONTO], ['is', 'ksztalt_pub', null]], 'zapytanie zawężone do konta i do treningów bez wersji publicznej');
  const zly = { from(t) { const l = { select() { return l; }, eq() { return l; }, not() { return l; }, is() { return l; }, gte() { return l; }, order() { return l; }, limit() { return l; }, maybeSingle() { return Promise.resolve({ data: { access_token: 't' }, error: null }); },
    then(a, b) { return Promise.resolve(t === 'trasy' ? { data: null, error: { code: 'x' } } : { data: [], error: null }).then(a, b); } }; return l; } };
  assert.equal((await dociagnijMapy({ svc: zly, athlete: { id: KONTO, is_public: true, trasy_publiczne: true }, teraz: TERAZ, czyBieg: () => true })).error, 'odczyt', 'błąd odczytu tras: nic nie pobieramy');
});

test('(7) migracja 20261246: kształt tylko publiczny, tylko przy zgodzie i profilu publicznym, strażnik wersji, wycofanie co do znaku', () => {
  const M = czytaj('supabase/migrations/20261246_spolecznosc_tablica_ksztalt.sql'), W = czytaj('supabase/migrations/20261246_WYCOFANIE_spolecznosc_tablica_ksztalt.sql');
  const kod = (t) => t.split('\n').filter((l) => !/^\s*--/.test(l)).join('\n');
  assert.match(kod(M), /\|\| coalesce\(\(select jsonb_build_object\('ksztalt', t\.ksztalt_pub\) from public\.trasy t join public\.athletes az on az\.id = t\.athlete_id\n\s*where t\.log_id = l\.id and t\.athlete_id = l\.athlete_id and az\.is_public is true and az\.trasy_publiczne is true and t\.ksztalt_pub is not null\), '\{\}'::jsonb\) as dane/);
  assert.doesNotMatch(kod(M).replace(/ksztalt_pub/g, ''), /t\.ksztalt\b/, 'pełny kształt nigdy');
  assert.doesNotMatch(kod(W), /'ksztalt'/);
  for (const t of [M, W]) { assert.match(t, /^begin;$/m); assert.match(t, /^commit;$/m); assert.match(t, /not in \('[0-9a-f]{32}', '[0-9a-f]{32}'\)/); assert.match(t, /has_function_privilege\('anon'/); }
  const sh = czytaj('tools/spolecznosc-tablica-test.sh'), sql = czytaj('tools/spolecznosc-tablica-test.sql');
  assert.match(sh, /SPT_Z_KSZTALTEM:-0/); assert.match(sh, /SPT_Z_KSZTALTEM_WYCOFANIE:-0/);
  for (const f of ['FAIL 12a', 'FAIL 12c', 'FAIL 12d', 'FAIL 12f', 'FAIL 12h', 'FAIL 12i', 'FAIL 12j']) assert.ok(sql.includes(f), f);
});
