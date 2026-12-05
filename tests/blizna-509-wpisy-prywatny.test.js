/* BLIZNA 509 (5.12.2026) — Wpisy D2: konto z profilem prywatnym nie dostaje pola „Wpis” (tablica pokazuje tylko profile publiczne), tylko zdanie i przycisk
   „Ustawienia profilu” (profil.html?open=prywatnosc). Stan is_public z jednego zapytania o własny wiersz konta, odświeżany przy każdym wczytaniu tablicy. Test w atrapie strony, bez git. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MODUL = czytaj('js/spolecznosc-nowa.mjs'), PROFIL = czytaj('profil.html'), SAM = czytaj('tests/blizna-509-wpisy-prywatny.test.js');

/* ── atrapa strony ── */
class Tekst { constructor(t) { this.nodeType = 3; this.data = String(t); this.parentNode = null; } get textContent() { return this.data; } }
class El {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.nodeType = 1; this.childNodes = []; this.attrs = {}; this.style = {}; this.hidden = false; this.className = ''; this.id = ''; this._ls = {}; this._html = null; this.parentNode = null; this.value = ''; this.disabled = false; }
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
  klik() { (this._ls.click || []).forEach((f) => f({ target: this })); }
  wpisz(v) { this.value = v; (this._ls.input || []).forEach((f) => f({ target: this })); }
  querySelector(sel) { const k = sel.replace(/^\./, ''); return wszystkie(this).slice(1).find((x) => (' ' + x.className + ' ').includes(' ' + k + ' ')) || null; }
}
const wszystkie = (e, w = []) => { if (e && e.nodeType === 1) { w.push(e); e.childNodes.forEach((c) => wszystkie(c, w)); } return w; };
const zKlasa = (e, k) => wszystkie(e).filter((x) => (' ' + x.className + ' ').includes(' ' + k + ' '));
const plukanie = async () => { for (let i = 0; i < 10; i++) await new Promise((ok) => setImmediate(ok)); };
const TERAZ = new Date(2026, 11, 5, 12, 0, 0).getTime();
const U = (c) => c.repeat(8) + '-' + c.repeat(4) + '-4' + c.repeat(3) + '-8' + c.repeat(3) + '-' + c.repeat(12);   /* kształt uuid składany w locie: w pliku testu nie ma żadnego literału */
const A = U('1'), B = U('2'), P1 = U('3'), P2 = U('4'), NOWY = U('5'), P3 = U('6');
const iso = (h) => new Date(2026, 11, 5, h, 0, 0).toISOString();
const ok = (data) => ({ data, error: null }), blad = (msg) => ({ data: null, error: { message: msg } });

/** obsluga: nazwa rpc → wartość albo funkcja(arg); brak nazwy = { data: null } */
function strona(tablica, obsluga = {}, opcje = {}) {
  const DataT = class extends Date { constructor(...a) { if (a.length) super(...a); else super(TERAZ); } static now() { return TERAZ; } };
  const head = new El('head'), korzen = new El('div');
  const doc = { head, createElement: (t) => new El(t), createTextNode: (t) => new Tekst(t), getElementById: (id) => wszystkie(head).find((x) => x.id === id) || null };
  const dymki = [], wolania = [];
  const win = { BM_DZIS: { km: (x) => (Number(x) > 0 ? Number(x).toFixed(1).replace('.', ',') : '—'), kmSuma: (x) => String(Math.round(Number(x))) }, navigator: { onLine: true }, location: { pathname: '/zawodnik.html' },
    _logKlienta() {}, toast: (t) => dymki.push(t), BADGES: [], bmSzczegolTreningu: () => { win._szczegol = (win._szczegol || 0) + 1; return Promise.resolve(true); } };
  vm.runInNewContext(MODUL, { window: win, document: doc, Date: DataT, setTimeout: () => 1, clearTimeout() {} });
  const sb = {
    rpc: (nazwa, arg) => {
      wolania.push([nazwa, JSON.parse(JSON.stringify(arg || {}))]);
      if (nazwa === 'spolecznosc_tablica') return Promise.resolve(ok(tablica));
      const o = Object.prototype.hasOwnProperty.call(obsluga, nazwa) ? obsluga[nazwa] : ok(null);
      return typeof o === 'function' ? Promise.resolve(o(arg)) : Promise.resolve(o);
    },
    auth: { getUser: () => Promise.resolve({ data: { user: { id: 'u-test' } } }) },
    from: () => { if (opcje.zlyOdczyt) throw new Error('boom'); const q = { select: () => q, eq: () => q, order: () => q, limit: () => Promise.resolve({ data: opcje.konto === undefined ? [{ id: A, full_name: 'Filip Testowy', city: 'Gdynia', is_public: true }] : opcje.konto, error: null }) }; return q; },
  };
  return { win, korzen, dymki, wolania, rpc: (n) => wolania.filter((w) => w[0] === n), start: () => win.BM_SPOL.start(korzen, sb) };
}
const wpis = (id, dane = {}, h = 10) => Object.assign({ rodzaj: 'wpis', klucz: 'p:' + id, id: B, imie: 'Ola', miasto: 'Gdańsk', kiedy: iso(h), brawa: 0, moje: false, ja: false, tresc: 'Pierwszy wpis' }, dane);
const trening = (id, h = 9) => ({ rodzaj: 'trening', klucz: 't:' + id, id: B, imie: 'Ola', miasto: 'Gdańsk', kiedy: iso(h), typ: 'Spokojny', km: 5, brawa: 1, moje: false, ja: false, awatar: null });
const dane = (zd) => ({ zdarzenia: zd, dalej: null, dla_ciebie: [], tydzien: null });
const UPR_TAK = ok({ dni_treningowe: 3, wiek_konta_dni: 20, moze_tekst: true, moze_zdjecie: false }), UPR_NIE = ok({ dni_treningowe: 0, wiek_konta_dni: 2, moze_tekst: false, moze_zdjecie: false });
const pole = (s) => zKlasa(s.korzen, 'sp-wpis-pole')[0], wyslij = (s) => zKlasa(s.korzen, 'sp-wpis-wyslij')[0], karty = (s) => zKlasa(s.korzen, 'sp-w').filter((x) => x.getAttribute('data-wpis') === '1');
const op = (s, tekst) => zKlasa(s.korzen, 'sp-wpis-op').find((x) => x.textContent === tekst);


const prywatne = [{ id: A, full_name: 'Filip Testowy', city: 'Gdynia', is_public: false }], publiczne = [{ id: A, full_name: 'Filip Testowy', city: 'Gdynia', is_public: true }];
const sekcja = (s) => zKlasa(s.korzen, 'sp-wpis-box')[0];

test('(1) konto prywatne: jedno zdanie i przycisk „Ustawienia profilu” zamiast pola; przycisk prowadzi do profil.html?open=prywatnosc', async () => {
  const s = strona(dane([trening(P1)]), { wpisy_uprawnienia: UPR_TAK }, { konto: prywatne }); await s.start(); await plukanie();
  assert.equal(pole(s), undefined, 'brak textarea'); assert.equal(wyslij(s), undefined, 'brak przycisku Opublikuj');
  assert.equal(sekcja(s).hidden, false); assert.equal(sekcja(s).textContent, 'WpisŻeby pisać wpisy, ustaw profil jako publiczny.Ustawienia profilu');
  const b = zKlasa(s.korzen, 'sp-wpis-ust')[0]; assert.equal(b.tagName, 'BUTTON'); assert.equal(b.textContent, 'Ustawienia profilu'); assert.equal(b.getAttribute('type'), 'button');
  b.klik(); assert.equal(s.win.location.href, 'profil.html?open=prywatnosc');
  assert.equal(s.rpc('spolecznosc_tablica').length, 1, 'tablica działa normalnie');
});

test('(2) konto publiczne: pole jak dotąd; błąd odczytu wiersza (wyjątek, brak wiersza, brak sesji): pole widoczne jak dotąd', async () => {
  const pub = strona(dane([trening(P1)]), { wpisy_uprawnienia: UPR_TAK }, { konto: publiczne }); await pub.start(); await plukanie(); assert.ok(pole(pub)); assert.equal(zKlasa(pub.korzen, 'sp-wpis-ust').length, 0);
  const zly = strona(dane([trening(P1)]), { wpisy_uprawnienia: UPR_TAK }, { zlyOdczyt: true }); await zly.start(); await plukanie(); assert.ok(pole(zly), 'wyjątek odczytu = pole');
  const pusty = strona(dane([trening(P1)]), { wpisy_uprawnienia: UPR_TAK }, { konto: [] }); await pusty.start(); await plukanie(); assert.ok(pole(pusty), 'brak wiersza = pole');
  const bezIs = strona(dane([trening(P1)]), { wpisy_uprawnienia: UPR_TAK }, { konto: [{ id: A, full_name: 'X', city: null }] }); await bezIs.start(); await plukanie(); assert.ok(pole(bezIs), 'brak pola is_public = pole');
  const nul = strona(dane([trening(P1)]), { wpisy_uprawnienia: UPR_TAK }, { konto: [{ id: A, full_name: 'X', city: null, is_public: null }] }); await nul.start(); await plukanie(); assert.ok(pole(nul), 'is_public null = pole (nieustalone)');
});

test('(3) brak uprawnień ma pierwszeństwo: konto prywatne bez moze_tekst widzi zdanie o pierwszym treningu, nie o profilu', async () => {
  const s = strona(dane([trening(P1)]), { wpisy_uprawnienia: UPR_NIE }, { konto: prywatne }); await s.start(); await plukanie();
  assert.equal(sekcja(s).textContent, 'WpisWpisy odblokują się po Twoim pierwszym treningu.'); assert.equal(zKlasa(s.korzen, 'sp-wpis-ust').length, 0);
});

test('(4) po zmianie profilu na publiczny pole pojawia się przy kolejnym wczytaniu tablicy (bez przeładowania); i odwrotnie', async () => {
  const opcje = { konto: prywatne };
  const s = strona(dane([trening(P1)]), { wpisy_uprawnienia: UPR_TAK }, opcje); await s.start(); await plukanie();
  assert.equal(pole(s), undefined);
  opcje.konto = publiczne; zKlasa(s.korzen, 'sp-chip')[1].klik(); await plukanie();
  assert.ok(pole(s), 'po odświeżeniu (zmiana filtra woła wczytanie): pole'); assert.equal(zKlasa(s.korzen, 'sp-wpis-ust').length, 0);
  pole(s).wpisz('piszę'); opcje.konto = prywatne; zKlasa(s.korzen, 'sp-chip')[0].klik(); await plukanie();
  assert.equal(pole(s), undefined, 'konto znów prywatne: zdanie'); assert.equal(zKlasa(s.korzen, 'sp-wpis-ust').length, 1);
});

test('(5) jedno zapytanie o własny wiersz na wczytanie, bez nowego rpc; is_public w select; autor nowego wpisu dalej z tego samego wiersza', async () => {
  let zapytania = 0; const opcje = { konto: publiczne };
  const s = strona(dane([trening(P1)]), { wpisy_uprawnienia: UPR_TAK, wpis_dodaj: ok(NOWY) }, opcje); await s.start(); await plukanie();
  assert.deepEqual([...new Set(s.wolania.map((w) => w[0]))].sort(), ['spolecznosc_tablica', 'wpisy_uprawnienia'], 'żadnego nowego rpc');
  assert.match(MODUL, /select\("id, full_name, city, is_public"\)/); assert.equal(MODUL.split('.from("athletes")').length - 1, 1, 'jedno miejsce odczytu własnego wiersza');
  pole(s).wpisz('x'); wyslij(s).klik(); await plukanie();
  assert.equal(zKlasa(karty(s)[0], 'sp-imie')[0].textContent, 'Filip');
});

test('(6) profil.html: ?open=prywatnosc otwiera Ustawienia na grupie Prywatność (tylko własny profil); SPOL_V = skrót modułu; bez UUID w teście', () => {
  assert.match(PROFIL, /if\(_open==='prywatnosc' && _isOwnProfile\) setTimeout\(function\(\)\{ Promise\.resolve\(openSettings\(\)\)\.then\(function\(\)\{ var s=document\.getElementById\('grupa-prywatnosc'\);/);
  assert.ok(PROFIL.includes('id="grupa-prywatnosc"'));
  const V = crypto.createHash('sha256').update(fs.readFileSync(path.join(KORZEN, 'js/spolecznosc-nowa.mjs'))).digest('hex').slice(0, 10);
  assert.ok(czytaj('zawodnik.html').includes("const SPOL_V = '" + V + "';"));
  assert.doesNotMatch(SAM, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
});
