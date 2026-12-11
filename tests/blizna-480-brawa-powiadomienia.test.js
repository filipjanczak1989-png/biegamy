// Blizna #480 (2.12.2026) — brawa: powiadomienie w dzwonku (jedno na zdarzenie) i lista osób, które dały brawa.
//
//   Pytania Filipa 17:41: czy zawodnik dostaje powiadomienie o brawach (nie dostawał żadnego) i dlaczego nie widać, kto dał brawa (imiona widział
//   tylko autor, w „Dla Ciebie”, do trzech). Decyzje 17:46:
//   1) push tylko przy pierwszym brawie za daną rzecz, potem aktualizacja wpisu w dzwonku; 2) cisza nocna 22:00–7:00, nocny push przepada, wpis
//   zostaje; 3) BEZ zmiany prywatności z 1.12: imię osoby z profilem PRYWATNYM widzi tylko autor, inni widzą „i N osób”; osoby z profilem
//   publicznym widzi każdy, kto widzi trening; 4) za treningi, odznaki i biegi; 5) imię w pushu tak. Polityka: jedno zdanie (test 467).
//   Baza (20261247): jeden wpis „brawa” w dzwonku na zdarzenie (INSERT = push z istniejącego wyzwalacza tylko przy pierwszym brawie, potem
//   UPDATE), cofnięcie przelicza albo usuwa wpis, lista spolecznosc_brawa_osoby. Po skutku: tools/spolecznosc-brawa-test.sh (autor, obcy,
//   trener, niezalogowany, osoba z profilem prywatnym, profil prywatny autora, cofnięcia, liczba pushy z kolejki).
//   Strona: dłonie dają brawo, liczba to osobny przycisk z listą; przy własnym wpisie znaczek z liczbą otwiera listę; komórka „Brawa” w szczególe
//   treningu też. Arkusz listy w sb.js (window.bmBrawaOsoby). Dzwonek: typ brawa z ikoną braw, prowadzi do Społeczności.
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
  querySelectorAll() { return []; }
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
  const win = { bmBrawaOsoby: (k, o) => { LISTY.push([k, o && o.wroc && o.wroc.className]); return Promise.resolve(true); }, isRunType: () => true, BM_DZIS: { km: (x) => (Number(x) > 0 ? Number(x).toFixed(1).replace('.', ',') : '—'), kmSuma: (x) => String(Math.round(Number(x))) }, navigator: { onLine: true }, location: { pathname: '/zawodnik.html' }, BADGES: [], toast() {} };
  if (zArkuszem) win.bmSzczegolTreningu = (id, info) => { otwarte.push([id, info.imie, info.brawa, info.wroc && info.wroc.className]); return Promise.resolve(true); };
  vm.runInNewContext(MODUL, { window: win, document: doc, Date: DataT, setTimeout: () => 1, clearTimeout() {} });
  await win.BM_SPOL.start(korzen, { rpc: () => Promise.resolve({ data: { zdarzenia, dalej: null, dla_ciebie: [], tydzien: null }, error: null }) }); await plukanie();
  return { korzen, otwarte };
}


const { pathToFileURL: adresPliku } = require('node:url');
const CN = () => import(adresPliku(path.join(KORZEN, 'supabase/functions/_shared/cisza-nocna.mjs')).href);
const LISTY = [];
const UA = 'aaaaaaaa-1111-4222-8333-444444444444', UB = 'bbbbbbbb-1111-4222-8333-444444444444', KL = 't:' + LOG;

/** Arkusz listy braw na atrapie strony: rpc oddaje „dane”, pamięć zdjęć daje adres publiczny. */
async function lista(dane, { klucz = KL, blad = null } = {}) {
  const s = strona({ zaslepki: ['bm-brawa-zamknij'] }), rpcy = [];
  s.ctx.sb.rpc = (n, a) => { rpcy.push([n, goly(a)]); return Promise.resolve({ data: blad ? null : dane, error: blad }); };
  s.ctx.sb.storage = { from: (k) => ({ getPublicUrl: (p) => ({ data: { publicUrl: 'https://x.supabase.co/storage/v1/object/public/' + k + '/' + p } }) }) };
  s.ctx.safeUrlAttr = (u) => (/^https:\/\/x\.supabase\.co\//.test(u) ? u : '');
  const wynik = await s.ctx.bmBrawaOsoby(klucz, { wroc: { focus() { this.f = 1; } } });
  const ov = wszystkie(s.body).find((x) => x.id === 'bm-brawa') || null;
  return { s, wynik, rpcy, ov, html: ov ? ov.innerHTML : '' };
}

test('(1) lista: publiczni z linkiem i zdjęciem, osoba prywatna tylko z imieniem (u autora), siebie jako „Ty”, reszta jako „i N osób”; imiona escapowane', async () => {
  const m = await lista({ ile: 5, ukrytych: 2, osoby: [{ imie: 'Dorota', id: UA, awatar: 1796000000, ja: false }, { imie: '<img src=x onerror=1>', id: null, awatar: null, ja: false }, { imie: 'Bartek', id: UB, awatar: null, ja: true }] });
  assert.equal(m.wynik, true); assert.deepEqual(m.rpcy, [['spolecznosc_brawa_osoby', { p_klucz: KL }]]);
  assert.ok(m.ov && m.ov.parentNode === m.s.body); assert.equal(m.ov.getAttribute('role'), 'dialog'); assert.equal(m.ov.getAttribute('aria-label'), 'Kto dał brawa');
  assert.match(m.ov.style.cssText, /z-index:9100/, 'nad szczegółem treningu (9000)');
  assert.ok(m.html.includes('>Brawa · 5</h2>'));
  assert.ok(m.html.includes('<a class="bm-br-w" href="profil.html?id=' + UA + '">'), 'publiczny: link do profilu');
  assert.ok(m.html.includes('<img src="https://x.supabase.co/storage/v1/object/public/biegamy-assets/avatars/' + UA + '.jpg.mini?v=1796000000"'), 'publiczny: zdjęcie');
  assert.ok(m.html.includes('<span class="bm-br-im">&lt;img src=x onerror=1&gt;</span>'), 'imię escapowane'); assert.doesNotMatch(m.html, /<img src=x/);
  assert.ok(m.html.includes('<span class="bm-br-w"><span class="bm-br-av" aria-hidden="true">&lt;</span><span class="bm-br-im">&lt;img'), 'bez id: bez linku i bez zdjęcia');
  assert.ok(m.html.includes('<span class="bm-br-w"><span class="bm-br-av" aria-hidden="true">T</span><span class="bm-br-im">Ty</span></span>'), 'siebie: „Ty”, bez linku do cudzego widoku');
  assert.doesNotMatch(m.html, new RegExp('profil\\.html\\?id=' + UB), 'własne id nie robi linku');
  assert.ok(m.html.includes('<span class="bm-br-w bm-br-ukr">i 2 osoby</span>'));
  assert.equal((m.html.match(/<li>/g) || []).length, 4);
  assert.match(m.html, /min-width:44px;min-height:44px/, 'Zamknij 44 px'); assert.doesNotMatch(m.html, /DM Mono/, 'tekst bez pisma maszynowego');
  assert.equal(m.s.historia.length, 1, 'warstwa: przycisk wstecz zamyka');
  m.s.zaslepki['bm-brawa-zamknij'].onclick(); await plukanie(); assert.equal(wszystkie(m.s.body).some((x) => x.id === 'bm-brawa'), false, 'Zamknij zdejmuje arkusz');
});

test('(2) lista: zły klucz bez zapytania; błąd bazy = zdanie, bez arkusza; pusta lista ma zdanie; odmiana „i N osób”; drugi arkusz się nie otwiera', async () => {
  for (const k of ['', 'x:' + LOG, 't:nie-uuid', 't:' + LOG + '"><script>', null]) { const m = await lista({ ile: 1, ukrytych: 0, osoby: [] }, { klucz: k }); assert.equal(m.wynik, false); assert.deepEqual(m.rpcy, []); }
  assert.equal((await lista(null, { klucz: 'o:' + LOG + ':2026-12-02' })).rpcy.length, 1, 'klucz odznak z datą przechodzi');
  const b = await lista(null, { blad: { code: '42501' } }); assert.equal(b.wynik, false); assert.equal(b.ov, null); assert.deepEqual(b.s.tosty, ['Nie udało się pokazać, kto dał brawa.']);
  const zla = await lista({ ile: 2 }); assert.equal(zla.wynik, false, 'odpowiedź bez listy osób');
  const p = await lista({ ile: 0, ukrytych: 0, osoby: [] }); assert.ok(p.html.includes('Nikt jeszcze nie dał brawa.')); assert.ok(p.html.includes('>Brawa</h2>'), 'bez „· 0”');
  for (const [n, t] of [[1, 'i 1 osoba'], [2, 'i 2 osoby'], [4, 'i 4 osoby'], [5, 'i 5 osób'], [12, 'i 12 osób'], [22, 'i 22 osoby'], [25, 'i 25 osób']]) assert.ok((await lista({ ile: n, ukrytych: n, osoby: [] })).html.includes('>' + t + '</span>'), t);
  const dwa = await lista({ ile: 1, ukrytych: 0, osoby: [] }); assert.equal(await dwa.s.ctx.bmBrawaOsoby(KL, {}), false, 'drugi arkusz na pierwszym');
});

test('(3) szczegół treningu: „Brawa N” to przycisk z listą, gdy jest klucz; bez klucza, bez listy na stronie albo przy zerze jak dotąd', async () => {
  const LOGW = { id: LOG, athlete_id: UA, training_type: 'Wybieganie', distance_km: 8.2, duration: '45:00', pace: '5:29', logged_at: '2026-12-02T17:00:00Z', elevation_gain: null, external_id: null, source: 'manual' };
  const otworz = async (info, bezListy) => { const s = strona({ baza: () => ({ data: LOGW, error: null }), zaslepki: ['bm-szczegol-zamknij', 'bm-szczegol-brawa'] }); if (bezListy) s.ctx.bmBrawaOsoby = undefined; const wolane = []; if (!bezListy) s.ctx.bmBrawaOsoby = (k, o) => { wolane.push([k, o.wroc && o.wroc.id]); return Promise.resolve(true); };
    await s.ctx.bmSzczegolTreningu(LOG, info); const ov = wszystkie(s.body).find((x) => x.id === 'bm-szczegol'); return { s, html: ov ? ov.innerHTML : '', wolane }; };
  const z = await otworz({ imie: 'Zuzanna', brawa: 3, klucz: KL });
  assert.ok(z.html.includes('<button type="button" id="bm-szczegol-brawa" class="ds-stat-cell" data-klucz="' + KL + '" aria-label="Kto dał brawa: 3"'), 'przycisk z kluczem w dataset');
  assert.ok(z.html.includes('<span class="ds-stat-val">3</span>')); assert.match(z.html, /id="bm-szczegol-brawa"[^>]*min-height:44px/);
  z.s.zaslepki['bm-szczegol-brawa'].dataset.klucz = KL; (z.s.zaslepki['bm-szczegol-brawa']._ls.click || []).forEach((f) => f()); assert.deepEqual(z.wolane, [[KL, 'bm-szczegol-brawa']]);
  for (const [opis, info, bez] of [['bez klucza', { imie: 'Z', brawa: 3 }], ['zły klucz', { imie: 'Z', brawa: 3, klucz: 't:1" onclick="x' }], ['strona bez listy', { imie: 'Z', brawa: 3, klucz: KL }, true]]) {
    const o = await otworz(info, bez); assert.doesNotMatch(o.html, /bm-szczegol-brawa/, opis); assert.ok(o.html.includes('<div class="ds-stat-label">Brawa</div>'), opis + ': zwykła komórka');
  }
  assert.doesNotMatch((await otworz({ imie: 'Z', brawa: 0, klucz: KL })).html, /Brawa/, 'zero braw: bez komórki (blizna-462)');
});

test('(4) wiersz Społeczności: dłonie = brawo, liczba = osobny przycisk z listą (44 px); własny wpis: znaczek otwiera listę; zero = bez liczby', async () => {
  LISTY.length = 0;
  const zd = [{ rodzaj: 'trening', klucz: KL, id: os(1), imie: 'Zuzanna', miasto: 'G', kiedy: new Date(2026, 11, 2, 18).toISOString(), typ: 'Wybieganie', km: 8, awatar: null, brawa: 3, moje: false, ja: false },
    { rodzaj: 'odznaki', klucz: 'o:' + os(2) + ':2026-12-02', id: os(2), imie: 'Ola', miasto: 'G', kiedy: new Date(2026, 11, 2, 17).toISOString(), odznaki: [], ile: 1, awatar: null, brawa: 0, moje: false, ja: false },
    { rodzaj: 'trening', klucz: 't:' + LOG.replace(/^1/, '3'), id: os(3), imie: 'Ja', miasto: 'G', kiedy: new Date(2026, 11, 2, 16).toISOString(), typ: 'Spokojny', km: 6, awatar: null, brawa: 2, moje: false, ja: true }];
  const s = await tablica(zd), w = zKlasa(s.korzen, 'sp-w');
  const para = zKlasa(w[0], 'sp-brawa')[0], [dl, ile] = para.childNodes;
  assert.equal(dl.className, 'sp-brawo'); assert.equal(ile.className, 'sp-brawo-ile'); assert.equal(ile.tagName, 'BUTTON'); assert.equal(ile.getAttribute('type'), 'button');
  assert.equal(ile.textContent, '3'); assert.equal(ile.getAttribute('aria-label'), 'Kto dał brawa: 3'); assert.equal(ile.hidden, false);
  (ile._ls.click || []).forEach((f) => f({ target: ile })); assert.deepEqual(LISTY, [[KL, 'sp-brawo-ile']], 'liczba otwiera listę tego zdarzenia');
  assert.equal((dl._ls.click || []).length, 1, 'dłonie: tylko brawo');
  const p2 = zKlasa(w[1], 'sp-brawa')[0]; assert.equal(p2.childNodes[1].hidden, true, 'zero braw: liczba schowana'); assert.equal(p2.childNodes[1].textContent, '');
  const sam = zKlasa(w[2], 'sp-brawo')[0]; assert.equal(sam.tagName, 'BUTTON'); assert.equal(sam.getAttribute('aria-pressed'), null);
  (sam._ls.click || []).forEach((f) => f({ target: sam })); assert.deepEqual(LISTY[1], ['t:' + LOG.replace(/^1/, '3'), 'sp-brawo sp-brawo-sam'], 'własny wpis: lista osób');
  const reg = (sel) => { const i = MODUL.indexOf('"' + sel + '{'); assert.ok(i >= 0, sel); return MODUL.slice(i + sel.length + 2, MODUL.indexOf('}', i)); };
  assert.match(reg('#spol-nowa .sp-brawo-ile'), /min-width:44px;min-height:44px/); assert.match(reg('#spol-nowa .sp-brawo-ile'), /font:700 14px\/1 'DM Sans'/);
  assert.match(reg('#spol-nowa .sp-brawa'), /display:inline-flex/, 'dłonie i liczba w jednym rzędzie');
  assert.match(MODUL, /w\.bmSzczegolTreningu\(id, \{ imie: [^}]*klucz: e\.klucz \}\)/, 'szczegół dostaje klucz zdarzenia');
});

test('(5) cisza nocna pushy za brawa: 22:00–6:59 w Polsce (czas zimowy i letni), zła data = cisza', async () => {
  const { wCiszyNocnej, godzinaWarszawa, CISZA_OD, CISZA_DO } = await CN();
  assert.equal(CISZA_OD, 22); assert.equal(CISZA_DO, 7);
  for (const [iso, cisza] of [['2026-12-02T20:59:00Z', false], ['2026-12-02T21:00:00Z', true], ['2026-12-03T05:59:00Z', true], ['2026-12-03T06:00:00Z', false], ['2026-12-02T11:00:00Z', false],
    ['2026-07-01T19:59:00Z', false], ['2026-07-01T20:00:00Z', true], ['2026-07-02T04:59:00Z', true], ['2026-07-02T05:00:00Z', false],
    ['2026-03-29T00:30:00Z', true], ['2026-03-29T05:00:00Z', false], ['2026-10-25T05:59:00Z', true], ['2026-10-25T06:00:00Z', false]]) assert.equal(wCiszyNocnej(new Date(iso)), cisza, iso);
  assert.equal(godzinaWarszawa(new Date('2026-12-02T23:30:00Z')), 0); assert.equal(godzinaWarszawa('zła'), null); assert.equal(wCiszyNocnej('zła'), true);
  const EF = czytaj('supabase/functions/send-push/index.ts');
  assert.match(EF, /import \{ wCiszyNocnej \} from "\.\.\/_shared\/cisza-nocna\.mjs";/);
  assert.match(EF, /if \(type === "brawa" && wCiszyNocnej\(new Date\(\)\)\) \{\n\s*return new Response\(\n\s*JSON\.stringify\(\{ ok: true, sent: 0, pominiete: "cisza_nocna" \}\)/);
  assert.ok(EF.indexOf('wCiszyNocnej(new Date())') < EF.indexOf('.from("push_subscriptions")'), 'cisza sprawdzana przed wysyłką');
  assert.match(EF, /brawa: \{ title: "Brawa 👏", url: "\/zawodnik\.html\?section=social" \}/);
  assert.match(czytaj('supabase/config.toml'), /\[functions\.send-push\]\nverify_jwt = false/, 'wołana z wyzwalacza bazy, jak dotąd');
});

test('(6) migracja 20261247: jeden wpis na zdarzenie, push tylko przy pierwszym brawie, cofnięcie przelicza, lista według widoczności; wycofanie', () => {
  const M = czytaj('supabase/migrations/20261247_spolecznosc_brawa_powiadomienia.sql'), W = czytaj('supabase/migrations/20261247_WYCOFANIE_spolecznosc_brawa_powiadomienia.sql');
  const kod = (t) => t.split('\n').filter((l) => !/^\s*--/.test(l)).join('\n');
  assert.match(kod(M), /alter table public\.notifications add column if not exists klucz text;/);
  assert.match(kod(M), /create unique index if not exists notifications_brawa_klucz on public\.notifications \(athlete_id, klucz\) where type = 'brawa';/);
  assert.match(kod(M), /  if p_nowe then\n    insert into public\.notifications \(athlete_id, from_athlete_id, type, message, read, klucz\)\n[^\n]*\n    on conflict \(athlete_id, klucz\) where type = 'brawa'\n    do update set message = excluded\.message, from_athlete_id = excluded\.from_athlete_id, read = false, created_at = now\(\);\n  else\n    update public\.notifications n set message = v_tresc, from_athlete_id = v_ost/);
  assert.match(kod(M), /  if v_ile = 0 then\n    delete from public\.notifications n where n\.athlete_id = p_komu and n\.type = 'brawa' and n\.klucz = p_klucz;/);
  assert.match(kod(M), /  begin\n    perform public\.spolecznosc_brawa_powiadom\(v_komu, p_klucz, v_moje\);\n  exception when others then\n    null;\n  end;/, 'błąd dzwonka nie blokuje brawa');
  assert.match(kod(M), /\(a\.is_public is true or v_autor or coalesce\(b\.kto = v_ja, false\)\) as widac/, 'prywatnego widzi tylko autor (i on sam)');
  assert.match(kod(M), /case when a\.is_public is true then a\.id end as id/); assert.match(kod(M), /select z\.komu into v_komu from public\.spolecznosc_zdarzenie\(p_klucz\) z limit 1;\n  if v_komu is null then return null;/);
  assert.match(kod(M), /revoke all on function public\.spolecznosc_brawa_powiadom\(uuid, text, boolean\) from public, anon, authenticated;/);
  assert.match(kod(M), /revoke all on function public\.spolecznosc_brawa_osoby\(text\) from public, anon;\ngrant execute on function public\.spolecznosc_brawa_osoby\(text\) to authenticated;/);
  assert.match(kod(M), /'inne osoby' else 'innych osób'/); assert.match(kod(M), /when 'odznaki' then case when coalesce\(\(v_opis->>'ile'\)::int, 1\) > 1 then 'Twoje nowe odznaki' else 'Twoją nową odznakę' end/);
  for (const t of [M, W]) { assert.match(t, /^begin;$/m); assert.match(t, /^commit;$/m); assert.match(t, /not in \('[0-9a-f]{32}', '[0-9a-f]{32}'\)/); assert.doesNotMatch(t.replace(/'[0-9a-f]{32}'/g, ''), /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/); }
  assert.match(kod(W), /drop function if exists public\.spolecznosc_brawa_osoby\(text\);\ndrop function if exists public\.spolecznosc_brawa_powiadom\(uuid, text, boolean\);\ndrop index if exists public\.notifications_brawa_klucz;\nalter table public\.notifications drop column if exists klucz;/);
  assert.doesNotMatch(kod(W), /spolecznosc_brawa_powiadom\(v_komu/, 'wycofanie: funkcja braw bez powiadomień');
  const sh = czytaj('tools/spolecznosc-brawa-test.sh'), sql = czytaj('tools/spolecznosc-brawa-test.sql');
  assert.match(sh, /SBR_Z_MIGRACJA:-0/); assert.match(sh, /SBR_Z_WYCOFANIEM:-0/);
  for (const f of ['1b', '1d', '2a', '2f', '3a', '3b', '3d', '3e', '3f', '3g', '3h', '3j', '5b', '5e', '5f', '6a', '6b', '8a']) assert.ok(sql.includes("'FAIL " + f + ':'), 'test bazy: FAIL ' + f);
});

test('(7) dzwonek: typ brawa z ikoną braw, prowadzi do Społeczności; treść dalej escapowana', () => {
  const Z = czytaj('zawodnik.html');
  assert.match(Z, /\} else if \(n\.type==='brawa'\) \{[^\n]*\n\s*notifClick = "document\.getElementById\('notif-panel'\)\?\.remove\(\);showSection\('social'\);setTimeout\(function\(\)\{switchSocialTab\('feed'\);\},400\);";/);
  assert.ok(Z.includes("var iconUrl = n.type === 'brawa' ? 'assets/ui/spolecznosc/brawo-88.webp' : (iconName ? (ICONS_BASE + iconName + iconExt) : null);"));
  assert.ok(Z.includes("var ikFallback = { brawa: 'serce', follow: ")); assert.ok(Z.includes("var ikNazwa = ikFallback[n.type] || 'dzwonek';"), 'nieznany typ dalej z dzwonkiem (blizna-280)');
  assert.ok(Z.includes("${escapeHtml((n.message || '').replace("), 'treść z imionami escapowana');
  assert.ok(fs.existsSync(path.join(KORZEN, 'assets/ui/spolecznosc/brawo-88.webp')));
});
