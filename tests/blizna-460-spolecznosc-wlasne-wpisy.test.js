// Blizna #460 (1.12.2026) — własne wpisy na tablicy Społeczności, podpisane „Ty”.
//
//   Tablica celowo pomijała wpisy pytającego, więc osoba z profilem publicznym nie widziała siebie: nie wiedziała, co widzą inni ani ile
//   dostała braw (zgłoszenie Filipa 1.12). Od migracji 20261242 baza oddaje też własne zdarzenia (tylko przy profilu publicznym) z polem
//   ja = true. Front podpisuje taki wpis „Ty” i zamiast przycisku braw pokazuje samą liczbę braw od innych: sobie braw się nie daje
//   (baza i tak odmawia: blad „wlasne”). Bez pola ja (baza sprzed migracji) tablica działa jak dotąd.
//   Baza po skutku: tools/spolecznosc-tablica-test.sh (własne wpisy, pole ja, prywatny nie widzi siebie, zakres „obserwowani” bez siebie).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const MODUL = fs.readFileSync(path.join(KORZEN, 'js', 'spolecznosc-nowa.mjs'), 'utf8').replace(/\r\n/g, '\n');
const regula = (sel) => { const i = MODUL.indexOf('"' + sel + '{'); assert.ok(i >= 0, 'brak reguły ' + sel); return MODUL.slice(i + sel.length + 2, MODUL.indexOf('}', i)); };

class Tekst { constructor(t) { this.nodeType = 3; this.data = String(t); this.parentNode = null; } get textContent() { return this.data; } }
class El {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.nodeType = 1; this.childNodes = []; this.attrs = {}; this.style = {}; this.hidden = false; this.className = ''; this.id = ''; this._ls = {}; this.parentNode = null; }
  get firstChild() { return this.childNodes[0] || null; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); this.childNodes.push(c); c.parentNode = this; return c; }
  removeChild(c) { const i = this.childNodes.indexOf(c); if (i >= 0) this.childNodes.splice(i, 1); c.parentNode = null; return c; }
  get textContent() { return this.childNodes.map((c) => c.textContent).join(''); }
  set textContent(v) { this.childNodes.forEach((c) => { c.parentNode = null; }); this.childNodes = []; if (v != null && v !== '') this.appendChild(new Tekst(v)); }
  set innerHTML(v) { this.childNodes = []; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'id') this.id = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this._ls[t] = this._ls[t] || []).push(f); }
  zdarzenie(t) { (this._ls[t] || []).forEach((f) => f({ target: this })); }
}
const wszystkie = (e, w = []) => { if (e && e.nodeType === 1) { w.push(e); e.childNodes.forEach((c) => wszystkie(c, w)); } return w; };
const zKlasa = (e, k) => wszystkie(e).filter((x) => (' ' + x.className + ' ').includes(' ' + k + ' '));
const plukanie = async () => { for (let i = 0; i < 8; i++) await new Promise((ok) => setImmediate(ok)); };
const TERAZ = new Date(2026, 11, 2, 20, 0, 0).getTime();
const os = (n) => '0000000' + n + '-0000-4000-8000-00000000000' + n;

function strona(zdarzenia, brawa = []) {
  const DataT = class extends Date { constructor(...a) { if (a.length) super(...a); else super(TERAZ); } static now() { return TERAZ; } };
  const head = new El('head'), korzen = new El('div');
  const doc = { head, createElement: (t) => new El(t), createTextNode: (t) => new Tekst(t), getElementById: (id) => wszystkie(head).find((x) => x.id === id) || null };
  const win = { isRunType: () => true, BM_DZIS: { km: (x) => (Number(x) > 0 ? Number(x).toFixed(1).replace(".", ",") : "—"), kmSuma: (x) => String(Math.round(Number(x))) }, navigator: { onLine: true }, location: { pathname: '/zawodnik.html' }, BADGES: [], toast() {} };
  vm.runInNewContext(MODUL, { window: win, document: doc, Date: DataT, setTimeout: () => 1, clearTimeout() {} });
  const kb = brawa.slice();
  const sb = { rpc: (nazwa) => Promise.resolve(nazwa === 'spolecznosc_brawo' ? kb.shift() : { data: { zdarzenia, dalej: null, dla_ciebie: [], tydzien: null }, error: null }) };
  return { korzen, start: () => win.BM_SPOL.start(korzen, sb) };
}
const MIGR = fs.readFileSync(path.join(KORZEN, 'supabase', 'migrations', '20261242_spolecznosc_tablica_wlasne.sql'), 'utf8').replace(/\r\n/g, '\n');
const WYC = fs.readFileSync(path.join(KORZEN, 'supabase', 'migrations', '20261242_WYCOFANIE_spolecznosc_tablica_wlasne.sql'), 'utf8').replace(/\r\n/g, '\n');
const TEST_SQL = fs.readFileSync(path.join(KORZEN, 'tools', 'spolecznosc-tablica-test.sql'), 'utf8');
const TEST_SH = fs.readFileSync(path.join(KORZEN, 'tools', 'spolecznosc-tablica-test.sh'), 'utf8');
const kiedy = (g) => new Date(2026, 11, 2, g).toISOString();
const ZD = [
  { rodzaj: 'trening', klucz: 't:1', id: os(1), imie: 'Filip', miasto: 'Gdańsk', kiedy: kiedy(18), typ: 'Wybieganie', km: 12.4, awatar: null, brawa: 2, moje: false, ja: true },
  { rodzaj: 'trening', klucz: 't:2', id: os(2), imie: 'Tomek', miasto: 'Gdańsk', kiedy: kiedy(17), typ: 'Spokojny', km: 6, awatar: null, brawa: 0, moje: false, ja: false },
  { rodzaj: 'trening', klucz: 't:3', id: os(1), imie: 'Filip', miasto: 'Gdańsk', kiedy: kiedy(16), typ: 'Spokojny', km: 5, awatar: null, brawa: 0, moje: false, ja: true },
];
const wiersze = (s) => zKlasa(s.korzen, 'sp-w');

test('(1) własny wpis ma znaczek „Ty” i znacznik data-ja; cudzy nie', async () => {
  const s = strona(ZD); await s.start(); await plukanie();
  const w = wiersze(s); assert.equal(w.length, 3);
  for (const i of [0, 2]) {
    const ty = zKlasa(w[i], 'sp-ty'); assert.equal(ty.length, 1, 'wiersz ' + i); assert.equal(ty[0].textContent, 'Ty'); assert.equal(ty[0].getAttribute('aria-label'), 'to Ty');
    assert.equal(w[i].getAttribute('data-ja'), '1');
    assert.equal(zKlasa(w[i], 'sp-imie')[0].textContent, 'Filip', 'imię zostaje, znaczek jest obok');
  }
  assert.equal(zKlasa(w[1], 'sp-ty').length, 0); assert.equal(w[1].getAttribute('data-ja'), null);
  assert.match(regula('#spol-nowa .sp-ty'), /background:var\(--bmb-akcent\)/);
});

test('(2) sobie braw się nie daje: przy własnym wpisie liczba nie jest przełącznikiem (od blizny 480 otwiera listę osób), przy zerze nic; cudzy ma zwykły przycisk', async () => {
  const s = strona(ZD); await s.start(); await plukanie();
  const w = wiersze(s);
  const sam = zKlasa(w[0], 'sp-brawo'); assert.equal(sam.length, 1);
  /* blizna-480 (decyzja Filipa 2.12): dotknięcie liczby przy własnym wpisie pokazuje, kto dał brawa; brawa sobie dalej nie da (bez aria-pressed) */
  assert.equal(sam[0].tagName, 'BUTTON'); assert.equal(sam[0].getAttribute('aria-label'), 'Brawa od innych: 2. Pokaż, kto dał brawa');
  assert.equal(sam[0].getAttribute('aria-pressed'), null, 'nie przełącznik'); assert.equal((sam[0]._ls.click || []).length, 1, 'jedno działanie: lista osób');
  assert.equal(zKlasa(w[0], 'sp-brawo-ile').length, 0, 'przy własnym wpisie bez drugiego przycisku');
  assert.equal(zKlasa(sam[0], 'sp-brawo-n')[0].textContent, '2');
  assert.equal(zKlasa(w[2], 'sp-brawo').length, 0, 'własny wpis bez braw: nic');
  const cudzy = zKlasa(w[1], 'sp-brawo'); assert.equal(cudzy.length, 1); assert.equal(cudzy[0].tagName, 'BUTTON'); assert.equal(cudzy[0].getAttribute('aria-pressed'), 'false');
  assert.equal((cudzy[0]._ls.click || []).length, 1);
});

test('(3) baza sprzed migracji (bez pola ja) albo ja innego niż true: wszystko jak dotąd', async () => {
  const bez = ZD.map((e) => { const k = Object.assign({}, e); delete k.ja; return k; });
  for (const zd of [bez, ZD.map((e) => Object.assign({}, e, { ja: 'true' })), ZD.map((e) => Object.assign({}, e, { ja: 1 }))]) {
    const s = strona(zd); await s.start(); await plukanie();
    assert.equal(zKlasa(s.korzen, 'sp-ty').length, 0);
    const g = zKlasa(s.korzen, 'sp-brawo'); assert.equal(g.length, 3); assert.ok(g.every((b) => b.tagName === 'BUTTON'));
  }
});

test('(4) migracja: własne wpisy wchodzą, pole ja liczone w bazie; wycofanie wraca do wykluczenia; test bazy zna obie wersje', () => {
  const kod = (t) => t.split('\n').filter((l) => !/^\s*--/.test(l)).join('\n');
  assert.ok(!kod(MIGR).includes('a.user_id is distinct from auth.uid()'), 'migracja nadal wyklucza własne wpisy');
  assert.ok(kod(MIGR).includes("'ja', coalesce(s.id = v_ja, false)"));
  assert.ok(kod(WYC).includes('a.user_id is distinct from auth.uid()')); assert.ok(!kod(WYC).includes("'ja',"));
  for (const t of [MIGR, WYC]) { assert.match(t, /^begin;/m); assert.match(t, /^commit;/m); assert.match(t, /not in \('[0-9a-f]{32}', '[0-9a-f]{32}'\)/, 'strażnik wersji'); assert.match(t, /has_function_privilege\('anon'/); }
  for (const f of ['FAIL 1e2', 'FAIL 1e3', 'FAIL 1e4', 'FAIL 1e5', 'FAIL 1e6']) assert.ok(TEST_SQL.includes(f), f);
  assert.match(TEST_SQL, /delete from public\.achievements where athlete_id = any \(ids\) and earned_at > now\(\) - interval '8 days'/, 'test niezależny od żywych odznak');
  assert.match(TEST_SH, /SPT_Z_WLASNE:-0/); assert.match(TEST_SH, /SPT_Z_WLASNE_WYCOFANIE:-0/);
});
