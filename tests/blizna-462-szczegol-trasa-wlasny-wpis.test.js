// Blizna #462 (1.12.2026) — szczegół treningu po zgłoszeniach Filipa z telefonu (23:16).
//
//   1) „Ślad miga”: sekcja Trasa była doklejana na KOŃCU karty wykresów. Pojawiała się od razu (obok „Ładuję szczegóły…”), a gdy doszły
//      wykres, kilometry i strefy, lądowała pod nimi, poza ekranem. Teraz jest osobną kartą NAD kartą wykresów: nic jej nie przesuwa.
//      Kto ją widzi, decyduje baza (RLS tabeli trasy: właściciel i jego trener); obcy nie dostaje kształtu, więc sekcji nie ma.
//   2) Własny wpis na tablicy („Ty”): imię i awatar prowadzą do MOJEGO profilu (profil.html bez id; z id strona pokazywała mnie widokiem
//      dla obcych), trening otwiera ten sam arkusz co u innych, z nagłówkiem „Ty”.
//   3) „Brawa 0” w arkuszu nie pokazujemy: komórka tylko przy liczbie większej od zera.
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
  const doc = { head, createElement: (t) => new ElS(t), createTextNode: (t) => new Tekst(t), getElementById: (id) => wsz(head).find((x) => x.id === id) || null };
  const win = { isRunType: () => true, BM_DZIS: { km: (x) => (Number(x) > 0 ? Number(x).toFixed(1).replace('.', ',') : '—'), kmSuma: (x) => String(Math.round(Number(x))) }, navigator: { onLine: true }, location: { pathname: '/zawodnik.html' }, BADGES: [], toast() {} };
  if (zArkuszem) win.bmSzczegolTreningu = (id, info) => { otwarte.push([id, info.imie, info.brawa, info.wroc && info.wroc.className]); return Promise.resolve(true); };
  vm.runInNewContext(MODUL, { window: win, document: doc, Date: DataT, setTimeout: () => 1, clearTimeout() {} });
  await win.BM_SPOL.start(korzen, { rpc: () => Promise.resolve({ data: { zdarzenia, dalej: null, dla_ciebie: [], tydzien: null }, error: null }) }); await plukanie();
  return { korzen, otwarte };
}


const kiedy = (g) => new Date(2026, 11, 2, g).toISOString();
const WIERSZ = { id: LOG, athlete_id: 'a', training_type: 'Wybieganie', distance_km: 12.4, duration: '1:02:10', pace: '5:01', logged_at: '2026-11-30T10:00:00Z', elevation_gain: 54, external_id: null, source: 'manual' };
const etykiety = (h) => [...h.matchAll(/ds-stat-label">([^<]*)</g)].map((m) => m[1]);

test('(1) trasa jest osobną kartą nad kartą wykresów i zostaje, gdy karta wykresów się zapełnia', async () => {
  const licz = (v) => { let n = v < 0 ? ~(v << 1) : v << 1, o = ""; while (n >= 32) { o += String.fromCharCode((32 | (n & 31)) + 63); n >>= 5; } return o + String.fromCharCode(n + 63); };
  const koduj = (pkt) => { let x = 0, y = 0, o = ""; for (const p of pkt) { o += licz(p[0] - x) + licz(p[1] - y); x = p[0]; y = p[1]; } return o; };
  const ksztalt = koduj([[0, 0], [300, 120], [1000, 640], [512, 1000]]);
  assert.ok(strona().ctx._icuTrasaSvg(ksztalt), "atrapa kształtu");
  const s = strona({ baza: (q) => (q.t === 'trasy' ? { data: { ksztalt }, error: null } : { data: null, error: null }) });
  const przed = new El('div'), karta = new El('div'), po = new El('div'); karta.id = 'ds-icu-card'; s.body.appendChild(przed); s.body.appendChild(karta); s.body.appendChild(po);
  await s.ctx._icuTrasa({ id: LOG }, karta);
  const ids = () => s.body.childNodes.map((c) => c.id || '-');
  assert.deepEqual(ids(), ['-', 'ds-icu-trasa', 'ds-icu-card', '-'], 'tuż nad kartą wykresów');
  const sek = s.body.childNodes[1]; assert.equal(sek.className, 'ds-card'); assert.match(sek.innerHTML, /<div class="ds-label">Trasa<\/div>/); assert.match(sek.innerHTML, /<polyline/);
  /* dochodzą wykres, kilometry, statystyki, strefy: karta rośnie, trasa stoi tam, gdzie stała */
  for (let i = 0; i < 6; i++) karta.appendChild(new El('div'));
  assert.deepEqual(ids(), ['-', 'ds-icu-trasa', 'ds-icu-card', '-']); assert.equal(karta.childNodes.filter((c) => c.id === 'ds-icu-trasa').length, 0);
  assert.match(ICU, /card\.parentNode\.insertBefore\(sek, card\);/); assert.doesNotMatch(ICU, /card\.appendChild\(sek\)/);
  /* sekcję usuwa tylko otwarcie innego treningu (początek _renderIcuDetail); żadne przerysowanie wykresów jej nie dotyka */
  assert.equal(ICU.split("getElementById('ds-icu-trasa')").length - 1, 3, 'trzy odwołania: sprzątanie przy nowym treningu, ochrona przed drugą sekcją i (blizna-465) sprawdzenie, że mapa trafia do tej samej karty');
  assert.equal(ICU.split("st.parentNode.removeChild(st)").length - 1, 1, 'usuwa tylko otwarcie innego treningu');
});

test('(2) obcy nigdy nie ma trasy: baza nie oddaje kształtu (RLS), więc nie ma sekcji ani pustej ramki', async () => {
  for (const baza of [() => ({ data: null, error: null }), () => ({ data: null, error: { code: '42501' } }), () => ({ data: [], error: null })]) {
    const s = strona({ baza }), karta = new El('div'); s.body.appendChild(karta);
    await s.ctx._icuTrasa({ id: LOG }, karta);
    assert.equal(s.body.childNodes.length, 1); assert.equal(karta.childNodes.length, 0);
    assert.deepEqual(goly(s.zapytania[0]), { t: 'trasy', filtry: [['log_id', LOG]], select: 'ksztalt' }, 'tylko kształt z tabeli chronionej RLS, żadnych współrzędnych');
  }
  assert.doesNotMatch(ICU, /latlng|ksztalt_pub/, 'arkusz nie czyta współrzędnych ani wersji publicznej');
  /* blizna-465: funkcja pobiera współrzędne w JEDNYM miejscu: w gałęzi mapy, za sprawdzeniem „właściciel albo jego trener” */
  assert.equal(EF.split('types=latlng').length - 1, 1); assert.equal(EF.split('latlng').length - 1, 2);
  const galaz = EF.slice(EF.indexOf('if (body.mapa === true) {'), EF.indexOf('types=latlng'));
  assert.match(galaz, /^if \(body\.mapa === true\) \{\n\s*if \(!swoj\) return JBezZapisu\(403,/, 'obcy odpada przed jakimkolwiek zapytaniem o współrzędne');
});

test('(3) arkusz: „Brawa” tylko przy liczbie większej od zera', async () => {
  for (const [brawa, jest] of [[0, false], [null, false], [undefined, false], [-1, false], [1, true], [7, true]]) {
    const s = strona({ zaslepki: ['bm-szczegol-zamknij'], baza: (q) => ({ data: q.t === 'public_training_logs' ? WIERSZ : null, error: null }) });
    assert.equal(await s.ctx.bmSzczegolTreningu(LOG, { imie: 'Ty', brawa }), true);
    const h = s.body.childNodes.find((c) => c.id === 'bm-szczegol').innerHTML;
    assert.equal(etykiety(h).includes('Brawa'), jest, 'brawa = ' + brawa);
    assert.deepEqual(etykiety(h).filter((x) => x !== 'Brawa'), ['Dystans', 'Czas', 'Tempo', 'Przewyższenie']);
  }
});

test('(4) własny wpis na tablicy: osoba → mój profil (bez id), trening → ten sam arkusz z nagłówkiem „Ty”; cudzy bez zmian', async () => {
  const ZD = [
    { rodzaj: 'trening', klucz: 't:' + LOG, id: os(1), imie: 'Filip', miasto: 'Gdańsk', kiedy: kiedy(18), typ: 'Wybieganie', km: 12.4, awatar: null, brawa: 2, moje: false, ja: true },
    { rodzaj: 'trening', klucz: 't:' + LOG.replace(/^1/, '2'), id: os(2), imie: 'Tomek', miasto: 'Gdańsk', kiedy: kiedy(17), typ: 'Spokojny', km: 6, awatar: null, brawa: 0, moje: false, ja: false },
    { rodzaj: 'odznaki', klucz: 'o:' + os(1) + ':2026-12-02', id: os(1), imie: 'Filip', miasto: 'Gdańsk', kiedy: kiedy(16), odznaki: [], ile: 1, awatar: null, brawa: 0, moje: false, ja: true },
  ];
  const s = await tablica(ZD), w = zKlasa(s.korzen, 'sp-w'); assert.equal(w.length, 3);
  const linki = (k) => [zKlasa(k, 'sp-osoba')[0], zKlasa(k, 'sp-imie')[0]].map((a) => a.tagName + ' ' + a.getAttribute('href'));
  assert.deepEqual(linki(w[0]), ['A profil.html', 'A profil.html'], 'własny wpis: mój profil');
  assert.deepEqual(linki(w[2]), ['A profil.html', 'A profil.html'], 'własne odznaki: mój profil');
  assert.deepEqual(linki(w[1]), ['A profil.html?id=' + os(2), 'A profil.html?id=' + os(2)], 'cudzy wpis: profil tej osoby');
  const otw = zKlasa(w[0], 'sp-otw')[0]; assert.equal(otw.tagName, 'BUTTON'); assert.equal(otw.getAttribute('aria-label'), 'Szczegół treningu: Wybieganie 12,4 km, Twój trening');
  assert.equal(w[0].getAttribute('data-otw'), '1');
  w[0].klik(zKlasa(w[0], 'sp-m')[0]); otw.klik(); w[0].klik(zKlasa(w[0], 'sp-ty')[0]);
  assert.deepEqual(s.otwarte, [[LOG, 'Ty', 2, 'sp-otw'], [LOG, 'Ty', 2, 'sp-otw'], [LOG, 'Ty', 2, 'sp-otw']], 'karta, przycisk i znaczek „Ty” otwierają arkusz');
  /* blizna-480: liczba braw przy własnym wpisie to od 2.12 osobny cel (lista osób, decyzja Filipa), więc arkusza treningu NIE otwiera */
  w[0].klik(zKlasa(w[0], 'sp-brawo')[0]); assert.equal(s.otwarte.length, 3, 'liczba braw przy własnym wpisie otwiera listę osób, nie arkusz');
  w[1].klik(zKlasa(w[1], 'sp-m')[0]); assert.deepEqual(s.otwarte[3].slice(0, 2), [LOG.replace(/^1/, '2'), 'Tomek']);
  assert.equal(zKlasa(w[2], 'sp-otw').length, 0, 'wiersz odznak nie ma arkusza (jak u innych)');
});
