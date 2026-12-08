/* BLIZNA 526 (8.12.2026) — wejście w wpis z dzwonka (BM_SPOL.otworzWpis) albo z linku ?tab=social&wpis=<uuid> oznacza jako przeczytane własne powiadomienia
   o komentarzach pod tym wpisem (typ wpis_komentarz, klucz p:<wpis>:k:<komentarz>). Wzór przeczytajBrawa (TAK Filipa 8.12): update na notifications, bez migracji,
   ograniczony do własnego konta (athlete_id) i do nieprzeczytanych; potem odświeżenie kropki dzwonka (checkNotifications). Błąd = po cichu, wpis otwiera się dalej.
   Atrapa strony jak w 523, bez git i bez bazy. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MODUL = czytaj('js/spolecznosc-nowa.mjs'), SAM = czytaj('tests/blizna-526-wpis-przeczytane.test.js');

class Tekst { constructor(t) { this.nodeType = 3; this.data = String(t); this.parentNode = null; } get textContent() { return this.data; } }
class El {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.nodeType = 1; this.childNodes = []; this.attrs = {}; this.style = {}; this.hidden = false; this.className = ''; this.id = ''; this._ls = {}; this.parentNode = null; this.value = ''; this.disabled = false; }
  get firstChild() { return this.childNodes[0] || null; }
  get lastChild() { return this.childNodes[this.childNodes.length - 1] || null; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); this.childNodes.push(c); c.parentNode = this; return c; }
  removeChild(c) { const i = this.childNodes.indexOf(c); if (i >= 0) this.childNodes.splice(i, 1); c.parentNode = null; return c; }
  get textContent() { return this.childNodes.map((c) => c.textContent).join(''); }
  set textContent(v) { this.childNodes = []; if (v != null && v !== '') this.appendChild(new Tekst(v)); }
  set innerHTML(v) { this.childNodes = []; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'id') this.id = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this._ls[t] = this._ls[t] || []).push(f); }
  focus() {}
  click() {}
  contains(x) { for (let n = x; n; n = n.parentNode) if (n === this) return true; return false; }
  scrollIntoView() {}
  querySelector() { return null; }
}
const wszystkie = (e, w = []) => { if (e && e.nodeType === 1) { w.push(e); e.childNodes.forEach((c) => wszystkie(c, w)); } return w; };
const plukanie = async () => { for (let i = 0; i < 24; i++) await new Promise((ok) => setImmediate(ok)); };
const TERAZ = new Date(2026, 11, 8, 12, 0, 0).getTime();
const U = (c) => c.repeat(8) + '-' + c.repeat(4) + '-4' + c.repeat(3) + '-8' + c.repeat(3) + '-' + c.repeat(12);
const A = U('1'), B = U('2'), P1 = U('3'), P2 = U('4');
const iso = (d, h) => new Date(2026, 11, d, h, 0, 0).toISOString();
const ok = (data) => ({ data, error: null });

/** opcje: search, ja (false = brak własnego wiersza), zapis ('ok' | 'blad' | 'rzuc'), widoczny */
function strona(zd, opcje = {}) {
  const DataT = class extends Date { constructor(...a) { if (a.length) super(...a); else super(TERAZ); } static now() { return TERAZ; } };
  const head = new El('head'), korzen = new El('div');
  const doc = { addEventListener() {}, removeEventListener() {}, head, createElement: (t) => new El(t), createTextNode: (t) => new Tekst(t), getElementById: (id) => wszystkie(head).find((x) => x.id === id) || null };
  const wolania = [], zapisy = [], kropka = [];
  const win = { BM_DZIS: { km: (x) => String(x), kmSuma: (x) => String(x) }, navigator: { onLine: true }, location: { pathname: '/zawodnik.html', search: opcje.search || '' },
    _logKlienta() {}, toast() {}, BADGES: [], checkNotifications: () => kropka.push(1) };
  vm.runInNewContext(MODUL, { window: win, document: doc, Date: DataT, setTimeout: () => 1, clearTimeout() {} });
  win.BM_SPOL._wysylkaZdjecia(null, null);
  const zapytanie = (tabela) => {
    if (tabela === 'notifications') {
      const z = { tabela, kroki: [] }; zapisy.push(z);
      const q = {};
      for (const m of ['update', 'eq', 'like', 'ilike', 'in', 'neq', 'or', 'select']) q[m] = (...a) => { z.kroki.push([m, ...a]); return q; };
      q.then = (ok_, zle) => { const r = opcje.zapis === 'rzuc' ? Promise.reject(new Error('siec')) : Promise.resolve(opcje.zapis === 'blad' ? { data: null, error: { message: 'rls' } } : { data: null, error: null }); return r.then(ok_, zle); };
      return q;
    }
    const q = { select: () => q, eq: () => q, order: () => q, limit: () => Promise.resolve({ data: opcje.ja === false ? [] : [{ id: A, full_name: 'Filip Testowy', city: 'Gdynia', is_public: true }], error: null }) };
    return q;
  };
  const sb = {
    rpc: (nazwa, arg) => {
      wolania.push([nazwa, JSON.parse(JSON.stringify(arg || {}))]);
      if (nazwa === 'spolecznosc_tablica') return Promise.resolve(ok({ zdarzenia: zd, dalej: null, dla_ciebie: [], tydzien: null }));
      if (nazwa === 'wpisy_uprawnienia') return Promise.resolve(ok({ dni_treningowe: 5, wiek_konta_dni: 30, moze_tekst: true, moze_zdjecie: true }));
      if (nazwa === 'wpis_szczegol') return Promise.resolve(ok(Object.assign(wpis(arg.p_wpis_id), { kiedy: iso(1, 9) })));
      return Promise.resolve(ok([]));
    },
    auth: { getUser: () => Promise.resolve({ data: { user: { id: 'u-test' } } }), getSession: () => Promise.resolve({ data: { session: null } }) },
    from: zapytanie,
    storage: { from: () => ({ createSignedUrl: () => Promise.resolve(ok(null)) }) }
  };
  return { win, korzen, wolania, zapisy, kropka, rpc: (n) => wolania.filter((w) => w[0] === n), notif: () => zapisy.filter((z) => z.tabela === 'notifications'), start: () => win.BM_SPOL.start(korzen, sb) };
}
const wpis = (id, dane = {}) => Object.assign({ rodzaj: 'wpis', klucz: 'p:' + id, id: B, imie: 'Ola', miasto: 'Gdańsk', kiedy: iso(8, 10), brawa: 0, moje: false, ja: false, tresc: 'Wpis', komentarze: 1 }, dane);
async function ze(zd, opcje) { const s = strona(zd, opcje); await s.start(); await plukanie(); return s; }
const J = (x) => JSON.parse(JSON.stringify(x));
const OCZEK = (id) => [['update', { read: true }], ['eq', 'athlete_id', A], ['eq', 'type', 'wpis_komentarz'], ['eq', 'read', false], ['like', 'klucz', 'p:' + id + ':k:%']];

test('(1) wejście z linku ?wpis=: jeden update na notifications, własne konto, typ wpis_komentarz, nieprzeczytane, klucz p:<wpis>:k:%; kropka dzwonka odświeżona', async () => {
  const s = await ze([wpis(P1)], { search: '?tab=social&wpis=' + P1.toUpperCase() });
  assert.equal(s.notif().length, 1); assert.deepEqual(J(s.notif()[0].kroki), OCZEK(P1));
  assert.equal(s.kropka.length, 1); assert.equal(s.rpc('wpis_komentarze').length, 1, 'wpis otwarty z komentarzami jak dotąd');
  s.win.BM_SPOL._stan().wczytano = 0; await s.start(); await plukanie();
  assert.equal(s.notif().length, 1, 'adres raz na stronę: ponowne wczytanie nie zapisuje drugi raz');
});

test('(2) wpis spoza listy (wpis_szczegol) też oznacza; z dzwonka (otworzWpis) oznacza wpis z dzwonka', async () => {
  const s = await ze([wpis(P1)], { search: '?tab=social&wpis=' + P2 });
  assert.equal(s.rpc('wpis_szczegol').length, 1); assert.deepEqual(J(s.notif()[0].kroki), OCZEK(P2));
  assert.equal(s.win.BM_SPOL.otworzWpis(P1), true); await plukanie();
  assert.equal(s.notif().length, 2); assert.deepEqual(J(s.notif()[1].kroki), OCZEK(P1)); assert.equal(s.kropka.length, 2);
});

test('(3) bez wejścia w wpis, zły id, niewidoczna zakładka albo brak własnego konta = żadnego zapisu', async () => {
  const s = await ze([wpis(P1)]); assert.equal(s.notif().length, 0, 'zwykłe wejście w Społeczność nic nie oznacza');
  for (const zly of ['', 'nie-uuid', P1 + "%", P1.slice(0, 35)]) assert.equal(s.win.BM_SPOL.otworzWpis(zly), false);
  const zly = await ze([wpis(P1)], { search: '?tab=social&wpis=' + P1 + '%25' }); assert.equal(zly.notif().length, 0);
  await plukanie(); assert.equal(s.notif().length, 0);
  const bezKonta = await ze([wpis(P1)], { search: '?tab=social&wpis=' + P1, ja: false });
  assert.equal(bezKonta.notif().length, 0, 'bez własnego athlete_id nie ma zapisu bez filtra konta'); assert.equal(bezKonta.rpc('wpis_komentarze').length, 1);
});

test('(4) własny athlete_id z własnego wpisu na liście (bez dodatkowego zapytania), inaczej z wiersza konta', async () => {
  const s = await ze([wpis(P1, { ja: true, id: A })], { search: '?tab=social&wpis=' + P1 });
  assert.deepEqual(s.notif()[0].kroki[1], ['eq', 'athlete_id', A]);
});

test('(5) błąd zapisu (RLS, sieć) = po cichu: wpis otwarty, kropka nieodświeżana, bez wyjątku', async () => {
  for (const zapis of ['blad', 'rzuc']) {
    const s = await ze([wpis(P1)], { search: '?tab=social&wpis=' + P1, zapis });
    assert.equal(s.notif().length, 1); assert.equal(s.kropka.length, 0, zapis); assert.equal(s.rpc('wpis_komentarze').length, 1);
  }
});

test('(6) źródło: zapis tylko w przeczytajKomentarze, wołanej z wejścia w wpis; brawa bez zmian; test bez literałów uuid i e-maili', () => {
  const kod = MODUL.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.equal((kod.match(/przeczytajKomentarze\(/g) || []).length, 2, 'definicja + jedno wywołanie');
  assert.match(kod, /stan\.wejscie = id; przeczytajKomentarze\(id\);/);
  assert.match(kod, /from\("notifications"\)\.update\(\{ read: true \}\)\.eq\("type", "brawa"\)\.eq\("klucz", klucz\)/);
  assert.equal(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(SAM), false); assert.equal(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(SAM), false);
});
