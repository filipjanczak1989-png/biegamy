// Blizna #465 (2.12.2026) — mapa trasy w szczególe treningu, dla właściciela i jego trenera.
//
//   Decyzje Filipa 1.12: zamiast samego kształtu prawdziwa mapa (OpenFreeMap + MapLibre, styl A „noc”), ładowana dopiero po dotknięciu
//   „Pokaż mapę”; przy braku kafli albo biblioteki zostaje dotychczasowa linia. Współrzędne idą z intervals przez funkcję Edge prosto do
//   odpowiedzi i NIGDZIE nie są zapisywane (baza, logi, pamięć przeglądarki). Obcy nie dostaje ich nigdy: karty trasy nie ma (RLS), a funkcja
//   odmawia mu przed jakimkolwiek zapytaniem do intervals, także przy profilu publicznym.
//   Styl mapy ma jedno źródło: assets/mapa/mapa-noc.json (korzysta z niego szczegół i podgląd na karcie zgody w Dziś).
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


const { pathToFileURL: adresPliku } = require('node:url');
const SZ = () => import(adresPliku(path.join(KORZEN, 'supabase/functions/_shared/szczegol-treningu.mjs')).href);
const STYL = JSON.parse(czytaj('assets/mapa/mapa-noc.json'));
const MAPA_KOD = ICU.slice(ICU.indexOf('blizna-465: mapa trasy w szczególe'), ICU.indexOf('window._icuRenderChart = function'));
const KONTO = '99999999-2222-4333-8444-555555555555';
const licz = (v) => { let n = v < 0 ? ~(v << 1) : v << 1, o = ''; while (n >= 32) { o += String.fromCharCode((32 | (n & 31)) + 63); n >>= 5; } return o + String.fromCharCode(n + 63); };
const KSZTALT = (() => { let x = 0, y = 0, o = ''; for (const p of [[0, 0], [300, 120], [1000, 640], [512, 1000]]) { o += licz(p[0] - x) + licz(p[1] - y); x = p[0]; y = p[1]; } return o; })();
const SLAD = [[[50.06, 19.91], [50.061, 19.912], [50.063, 19.915]], [[50.07, 19.92], [50.071, 19.921]]];
const petla = (n, r) => { const lat = [], lon = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; lat.push(50.06 + r * Math.sin(a) + (i % 7) * 1e-6); lon.push(19.91 + 1.5 * r * Math.cos(a) + (i % 5) * 1e-6); } return { type: 'latlng', data: lat, data2: lon }; };

/** Strona z kartą trasy właściciela, atrapą funkcji Edge i atrapą biblioteki mapy. */
async function zMapa({ odp = { status: 200, json: { ok: true, slad: SLAD } }, log = { id: LOG, athlete_id: KONTO, external_id: 'i123' }, biblioteka = true } = {}) {
  const s = strona({ baza: (q) => (q.t === 'trasy' ? { data: { ksztalt: KSZTALT }, error: null } : { data: null, error: null }) });
  const zadania = [], mapy = [], markery = [], zegary = [];
  s.ctx.sb.auth = { getSession: () => Promise.resolve({ data: { session: { access_token: 'tok' } } }) };
  s.ctx.fetch = (adres, op) => { zadania.push([adres, op]); const o = typeof odp === 'function' ? odp() : odp; if (o === 'siec') return Promise.reject(new Error('sieć')); return Promise.resolve({ ok: o.status >= 200 && o.status < 300, status: o.status, json: () => Promise.resolve(o.json) }); };
  s.ctx.setTimeout = (f, ms) => { zegary.push([f, ms]); return zegary.length; };
  if (biblioteka) s.ctx.maplibregl = {
    Map: class { constructor(o) { this.o = o; this.h = {}; this.zrodla = {}; this.warstwy = []; this.usunieta = false; mapy.push(this); } on(t, f) { this.h[t] = f; } addSource(id, d) { this.zrodla[id] = d; } addLayer(l) { this.warstwy.push(l); } remove() { this.usunieta = true; } },
    Marker: class { constructor(o) { this.o = o; } setLngLat(p) { this.p = p; return this; } addTo(m) { markery.push(this); this.m = m; return this; } } };
  const karta = new El('div'); karta.id = 'ds-icu-card'; s.body.appendChild(karta);
  await s.ctx._icuTrasa(log, karta);
  const el = (id) => wszystkie(s.body).find((x) => x.id === id) || null;
  return { s, karta, zadania, mapy, markery, zegary, el, btn: el('ds-icu-mapa-btn'), inf: el('ds-icu-mapa-info'), sek: el('ds-icu-trasa') };
}
const klik = async (m) => { m.btn.onclick(); await plukanie(); await plukanie(); };

test('(1) ślad do mapy: punkty [szerokość, długość] z 5 miejscami, najwyżej 400, dziura dzieli ślad, śmieci odpadają', async () => {
  const M = await SZ();
  const s = M.sladMapy(petla(6000, 0.02));
  assert.equal(s.length, 1); assert.ok(s[0].length >= 20 && s[0].length <= 400, 'punktów: ' + s[0].length);
  for (const p of s[0]) { assert.equal(p.length, 2); assert.ok(Math.abs(p[0] - 50.06) < 0.03 && Math.abs(p[1] - 19.91) < 0.04, 'kolejność szerokość, długość'); assert.equal(p[0], Math.round(p[0] * 1e5) / 1e5); assert.equal(p[1], Math.round(p[1] * 1e5) / 1e5); }
  const zab = { type: 'latlng', data: [], data2: [] }; for (let i = 0; i < 20000; i++) { zab.data.push(50 + i * 1e-5 + (i % 2 ? 4e-4 : 0)); zab.data2.push(19.9 + (i % 3) * 3e-4); }
  const t0 = Date.now(); assert.ok(M.sladMapy(zab).reduce((a, x) => a + x.length, 0) <= 400, 'poszarpany ślad też mieści się w limicie');
  assert.ok(Date.now() - t0 < 4000, 'i liczy się szybko (funkcja Edge ma limit czasu): ' + (Date.now() - t0) + ' ms');
  const d = petla(3000, 0.02); for (let i = 1000; i < 1300; i++) { d.data[i] = null; d.data2[i] = null; }
  assert.equal(M.sladMapy(d).length, 2, 'dziura ponad 300 m: dwa odcinki, bez kreski przez miejsce, którego nie było');
  const zera = petla(3000, 0.02); zera.data[5] = 0; zera.data2[5] = 0; zera.data[9] = 95; zera.data2[11] = 'x';
  assert.equal(M.sladMapy(zera).length, 1, 'punkt 0,0 i wartości spoza zakresu pominięte');
  assert.deepEqual(M.sladMapy({ data: [[50.06, 19.91], [50.061, 19.911]] }), [[[50.06, 19.91], [50.061, 19.911]]], 'strumień w parach');
  for (const zle of [null, undefined, {}, { data: 'x' }, { data: [50.06], data2: [19.91] }, { data: [0, 0], data2: [0, 0] }, { data: [50.06, 60.06], data2: [19.91, 19.91] }]) assert.equal(M.sladMapy(zle), null);
});

test('(2) funkcja: ślad tylko dla właściciela i jego trenera, przed pamięcią podręczną, bez żadnego zapisu, z zakazem przechowywania', () => {
  const od = EF.indexOf('if (body.mapa === true) {'), doK = EF.indexOf("const { data: cached }");
  assert.ok(od > 0 && doK > od, 'gałąź mapy stoi przed odczytem zapisanych szczegółów');
  const g = EF.slice(od, doK);
  assert.match(g, /^if \(body\.mapa === true\) \{\n\s*if \(!swoj\) return JBezZapisu\(403,\{ok:false,error:'forbidden'\}\);/, 'profil publiczny nie wystarcza');
  assert.ok(EF.indexOf('const swoj = isOwner || isCoach;') < od);
  assert.doesNotMatch(g, /\.upsert\(|\.insert\(|\.update\(|console\.|intervals_activities|raw_data/, 'gałąź niczego nie zapisuje i nie loguje');
  assert.equal(g.split('return J(').length - 1, 0, 'każda odpowiedź gałęzi z zakazem przechowywania'); assert.ok(g.split('return JBezZapisu(').length - 1 >= 4);
  assert.match(EF, /const JBezZapisu = [^\n]*'Cache-Control':'no-store'/);
  assert.match(g, /const slad = sladMapy\(/); assert.match(g, /return JBezZapisu\(200, slad \? \{ok:true, slad\} : \{ok:false,error:'bez_sladu'\}\);\n\s*\}\s*$/);
  assert.equal(EF.split('slad').length - 1, g.split('slad').length, 'poza gałęzią mapy słowo „slad” jest tylko w imporcie: ślad nie trafia do zapisu szczegółów');
  assert.equal(EF.split('sladMapy').length - 1, 2);
  /* 627a: martwy token przez wspólny moduł (flaga, powiadomienia, skasowanie tokena); 429 = przerwa bez kolejnych prób */
  assert.match(g, /if\(mr\.status===401\) await oznaczMartwyToken\(svc, athlete_id\);/);
  assert.match(g, /if\(mr\.status===429\) return JBezZapisu\(200,bladPrzerwy\(mr\.czekajS\)\);/);
});

test('(3) przycisk „Pokaż mapę” w karcie trasy: 44 px, tylko gdy trening ma konto i identyfikator z zegarka; nic nie ładuje się samo', async () => {
  const m = await zMapa();
  assert.ok(m.btn && m.inf); assert.equal(m.btn.tagName, 'BUTTON'); assert.equal(m.btn.type, 'button'); assert.equal(m.btn.textContent, 'Pokaż mapę');
  assert.match(m.btn.style.cssText, /min-height:44px/); assert.equal(m.inf.getAttribute('role'), 'status');
  assert.equal(m.btn.parentNode, m.sek); assert.equal(m.zadania.length, 0, 'bez dotknięcia żadnego zapytania'); assert.equal(m.mapy.length, 0);
  for (const log of [{ id: LOG }, { id: LOG, athlete_id: KONTO }, { id: LOG, athlete_id: KONTO, external_id: '' }, { id: LOG, external_id: 'i1' }]) assert.equal((await zMapa({ log })).btn, null, 'bez danych do zapytania nie ma przycisku');
  const obcy = strona({ baza: () => ({ data: null, error: null }) }), k = new El('div'); obcy.body.appendChild(k);
  await obcy.ctx._icuTrasa({ id: LOG, athlete_id: KONTO, external_id: 'i123' }, k);
  assert.equal(wszystkie(obcy.body).filter((x) => x.id === 'ds-icu-mapa-btn' || x.id === 'ds-icu-trasa').length, 0, 'obcy: baza nie oddaje kształtu, więc nie ma karty ani przycisku');
});

test('(4) dotknięcie: jedno zapytanie o ślad, mapa w stylu „noc”, linia, start i meta; zamknięcie zdejmuje mapę', async () => {
  const m = await zMapa(); await klik(m);
  assert.equal(m.zadania.length, 1); assert.match(m.zadania[0][0], /\/functions\/v1\/intervals-activity-detail$/);
  assert.deepEqual(JSON.parse(m.zadania[0][1].body), { athlete_id: KONTO, activity_id: 'i123', mapa: true }); assert.equal(m.zadania[0][1].cache, 'no-store');
  assert.equal(m.zadania[0][1].headers.Authorization, 'Bearer tok');
  assert.equal(m.mapy.length, 1); const mapa = m.mapy[0], pole = m.el('ds-icu-mapa');
  assert.equal(mapa.o.style, 'assets/mapa/mapa-noc.json'); assert.equal(mapa.o.container, pole); assert.equal(pole.parentNode, m.sek);
  assert.deepEqual(goly(mapa.o.bounds), [[19.91, 50.06], [19.921, 50.071]], 'kadr = cała trasa, kolejność [długość, szerokość]');
  assert.equal(mapa.o.dragRotate, false); assert.equal(mapa.o.cooperativeGestures, true, 'przewijanie arkusza jednym palcem nie porywa mapy');
  assert.equal(m.btn.textContent, 'Ładuję mapę…'); assert.equal(m.btn.disabled, true);
  mapa.h.load();
  assert.deepEqual(goly(mapa.zrodla['bm-trasa'].data.geometry), { type: 'MultiLineString', coordinates: SLAD.map((o) => o.map((p) => [p[1], p[0]])) });
  assert.deepEqual(mapa.warstwy.map((w) => [w.id, w.paint['line-color'], w.paint['line-width']]), [['bm-trasa-obrys', '#0f0d18', 7], ['bm-trasa-linia', '#e8561e', 4]]);
  assert.deepEqual(m.markery.map((x) => [x.o.element.getAttribute('aria-label'), goly(x.p)]), [['Meta', [19.921, 50.071]], ['Start', [19.91, 50.06]]]);
  assert.equal(m.btn.style.display, 'none'); assert.equal(m.inf.style.cssText.includes('display:none'), true, 'bez komunikatu o błędzie');
  mapa.h.error(); assert.equal(mapa.usunieta, false, 'po wstaniu mapy pojedynczy błąd kafla jej nie zdejmuje');
  m.btn.onclick(); await plukanie(); assert.equal(m.zadania.length, 1, 'drugie dotknięcie nie pyta drugi raz');
  assert.equal(m.s.ctx._icuMapa, mapa); m.s.ctx._icuMapaSprzataj(); assert.equal(mapa.usunieta, true); assert.equal(m.s.ctx._icuMapa, null);
  assert.match(ICU, /window\._icuMapaSprzataj\(\);[^\n]*\n\s*\{ const st = document\.getElementById\('ds-icu-trasa'\)/, 'inny trening zdejmuje mapę poprzedniego');
  assert.match(ICU, /_icuChart = null; \}\n\s*window\._icuMapaSprzataj\(\);\n\s*if \(ov\.parentNode\)/, 'zamknięcie arkusza zdejmuje mapę');
});

test('(5) gdy coś nie dojdzie, zostaje linia: odmowa, błąd sieci, pusty ślad, błąd albo cisza mapy, brak biblioteki', async () => {
  const zostalaLinia = (m, co) => { assert.equal(m.btn.style.display, 'none', co); assert.equal(m.inf.textContent, 'Mapa jest teraz niedostępna. Zostaje linia trasy.', co); assert.equal(m.inf.style.display, 'block', co);
    assert.equal(m.el('ds-icu-mapa'), null, co + ': bez pustego pola mapy'); assert.equal(m.s.ctx._icuMapa, null, co); assert.match(m.sek.innerHTML, /<polyline/, co + ': linia jest'); };
  for (const [odp, co] of [[{ status: 403, json: { ok: false, error: 'forbidden' } }, 'odmowa'], [{ status: 200, json: { ok: false, error: 'bez_sladu' } }, 'bez śladu'], [{ status: 200, json: { ok: true, slad: [] } }, 'pusty ślad'],
    [{ status: 200, json: { ok: true, slad: [[[50, 19]]] } }, 'jeden punkt'], [{ status: 200, json: { ok: true, slad: [[['a', 'b'], [200, 19]]] } }, 'śmieci'], [{ status: 200, json: null }, 'nie JSON'], ['siec', 'błąd sieci'], [{ status: 500, json: {} }, '500']]) {
    const m = await zMapa({ odp }); await klik(m); assert.equal(m.mapy.length, 0, co + ': mapa nie powstaje'); zostalaLinia(m, co);
  }
  const blad = await zMapa(); await klik(blad); blad.mapy[0].h.error(); assert.equal(blad.mapy[0].usunieta, true); zostalaLinia(blad, 'błąd stylu albo kafli przed wstaniem mapy');
  blad.mapy[0].h.load(); assert.deepEqual(blad.mapy[0].warstwy, [], 'spóźnione wstanie po porażce niczego nie rysuje');
  const cisza = await zMapa(); await klik(cisza); const zegar = cisza.zegary[cisza.zegary.length - 1]; assert.equal(zegar[1], 8000); zegar[0](); assert.equal(cisza.mapy[0].usunieta, true); zostalaLinia(cisza, 'mapa nie wstała w 8 s');
  const bezBibl = await zMapa({ biblioteka: false }); await klik(bezBibl); assert.equal(bezBibl.zadania.length, 1); zostalaLinia(bezBibl, 'biblioteka nie doszła');
});

test('(6) współrzędne nigdzie nie zostają; biblioteka przypięta z sumą kontrolną; styl z jednego pliku bez klucza', () => {
  assert.ok(MAPA_KOD.length > 2000);
  assert.doesNotMatch(MAPA_KOD, /localStorage|sessionStorage|indexedDB|caches\.|document\.cookie|\.upsert\(|\.insert\(|console\./, 'ślad żyje tylko w funkcji i w obiekcie mapy');
  assert.match(MAPA_KOD, /STYL: 'assets\/mapa\/mapa-noc\.json'/);
  assert.match(MAPA_KOD, /JS: 'https:\/\/cdn\.jsdelivr\.net\/npm\/maplibre-gl@5\.24\.0\/dist\/maplibre-gl\.js', JS_SUMA: 'sha384-[A-Za-z0-9+\/]{64}'/);
  assert.match(MAPA_KOD, /CSS: 'https:\/\/cdn\.jsdelivr\.net\/npm\/maplibre-gl@5\.24\.0\/dist\/maplibre-gl\.css', CSS_SUMA: 'sha384-[A-Za-z0-9+\/]{64}'/);
  assert.match(MAPA_KOD, /s\.integrity = M\.JS_SUMA; s\.crossOrigin = 'anonymous'/); assert.match(MAPA_KOD, /l\.integrity = M\.CSS_SUMA; l\.crossOrigin = 'anonymous'/);
  assert.equal(STYL.version, 8); assert.deepEqual(Object.keys(STYL.sources), ['mapa']);
  assert.equal(STYL.sources.mapa.url, 'https://tiles.openfreemap.org/planet'); assert.match(STYL.glyphs, /^https:\/\/tiles\.openfreemap\.org\/fonts\//);
  assert.match(STYL.sources.mapa.attribution, /OpenStreetMap/, 'podpis źródła danych jest obowiązkowy');
  assert.doesNotMatch(JSON.stringify(STYL), /key=|token=|apikey|sprite/i, 'bez klucza i bez dodatkowych pobrań');
  assert.equal(STYL.layers[0].type, 'background'); assert.equal(STYL.layers[0].paint['background-color'], '#0f0d18');
  assert.ok(STYL.layers.every((l) => l.type === 'background' || (l.source === 'mapa' && l['source-layer'])));
  assert.ok(!STYL.layers.some((l) => l['source-layer'] === 'building' || l['source-layer'] === 'transportation_name'), 'styl „noc”: bez budynków i nazw ulic');
  const k = STYL.metadata['biegamy:kolory']; assert.deepEqual([k.linia, k.obrys, k.start, k.meta], ['#e8561e', '#0f0d18', '#3ddc97', '#f0ede8']);
  for (const [a, b] of [['LINIA', k.linia], ['OBRYS', k.obrys], ['START', k.start], ['META', k.meta]]) assert.ok(MAPA_KOD.includes(a + ": '" + b + "'"), 'kolor ' + a + ' w stronie taki jak w pliku stylu');
});
