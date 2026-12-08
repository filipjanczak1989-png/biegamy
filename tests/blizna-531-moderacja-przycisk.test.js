'use strict';
/* blizna-531 (Filip 8.12, kontrakt okna 2 z blizny 529, migracja 20261257): przycisk „Usuń (moderacja)” przy cudzych wpisach i komentarzach,
   tylko gdy wpisy_uprawnienia().moderator === true; potwierdzenie z opcjonalnym powodem do 200 znaków; błędy po ludzku. Atrapa strony z testu 515. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MODUL = czytaj('js/spolecznosc-nowa.mjs'), PROFIL = czytaj('profil.html'), ZAW = czytaj('zawodnik.html'), SW = czytaj('sw.js'), SAM = czytaj('tests/blizna-531-moderacja-przycisk.test.js');
const MIGRACJA = czytaj('supabase/migrations/20261257_moderacja_spolecznosci.sql');

/* ── atrapa strony ── */
class Tekst { constructor(t) { this.nodeType = 3; this.data = String(t); this.parentNode = null; } get textContent() { return this.data; } }
class El {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.nodeType = 1; this.childNodes = []; this.attrs = {}; this.style = {}; this.hidden = false; this.className = ''; this.id = ''; this._ls = {}; this._html = null; this.parentNode = null; this.value = ''; this.disabled = false; }
  get firstChild() { return this.childNodes[0] || null; }
  get lastChild() { return this.childNodes[this.childNodes.length - 1] || null; }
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
  focus() { this._fokus = (this._fokus || 0) + 1; }
  contains(x) { for (let n = x; n; n = n.parentNode) if (n === this) return true; return false; }
  wpisz(v) { this.value = v; (this._ls.input || []).forEach((f) => f({ target: this })); }
  scrollIntoView() { PRZEWINIETE.push(this); }
  querySelector(sel) { const k = sel.replace(/^\./, ''); return wszystkie(this).slice(1).find((x) => (' ' + x.className + ' ').includes(' ' + k + ' ')) || null; }
}
const PRZEWINIETE = [];
const wszystkie = (e, w = []) => { if (e && e.nodeType === 1) { w.push(e); e.childNodes.forEach((c) => wszystkie(c, w)); } return w; };
const zKlasa = (e, k) => wszystkie(e).filter((x) => (' ' + x.className + ' ').includes(' ' + k + ' '));
const plukanie = async () => { for (let i = 0; i < 12; i++) await new Promise((ok) => setImmediate(ok)); };
const TERAZ = new Date(2026, 11, 5, 12, 0, 0).getTime();
const U = (c) => c.repeat(8) + '-' + c.repeat(4) + '-4' + c.repeat(3) + '-8' + c.repeat(3) + '-' + c.repeat(12);   /* kształt uuid składany w locie: w pliku testu nie ma żadnego literału */
const A = U('1'), B = U('2'), P1 = U('3'), P2 = U('4'), NOWY = U('5'), K1 = U('6'), K2 = U('7'), K3 = U('8'), K4 = U('9'), STARY = U('a');
const iso = (h, m = 0) => new Date(2026, 11, 5, h, m, 0).toISOString();
const ok = (data) => ({ data, error: null }), blad = (msg) => ({ data: null, error: { message: msg } });

function strona(tablica, obsluga = {}, opcje = {}) {
  const DataT = class extends Date { constructor(...a) { if (a.length) super(...a); else super(TERAZ); } static now() { return TERAZ; } };
  const head = new El('head'), korzen = new El('div');
  const dok = {}; const doc = { addEventListener(t, f) { (dok[t] = dok[t] || []).push(f); }, removeEventListener(t, f) { dok[t] = (dok[t] || []).filter((x) => x !== f); }, head, createElement: (t) => new El(t), createTextNode: (t) => new Tekst(t), getElementById: (id) => wszystkie(head).find((x) => x.id === id) || null };
  const dymki = [], wolania = [];
  const win = { BM_DZIS: { km: (x) => (Number(x) > 0 ? Number(x).toFixed(1).replace('.', ',') : '—'), kmSuma: (x) => String(Math.round(Number(x))) }, navigator: { onLine: true }, location: { pathname: '/zawodnik.html', search: opcje.search || '' },
    _logKlienta() {}, toast: (t) => dymki.push(t), BADGES: [], bmSzczegolTreningu: () => Promise.resolve(true) };
  vm.runInNewContext(MODUL, { window: win, document: doc, Date: DataT, setTimeout: () => 1, clearTimeout() {} });
  const sb = {
    rpc: (nazwa, arg) => {
      wolania.push([nazwa, JSON.parse(JSON.stringify(arg || {}))]);
      if (nazwa === 'spolecznosc_tablica') return Promise.resolve(ok(tablica));
      const o = Object.prototype.hasOwnProperty.call(obsluga, nazwa) ? obsluga[nazwa] : ok(null);
      return typeof o === 'function' ? Promise.resolve(o(arg)) : Promise.resolve(o);
    },
    auth: { getUser: () => Promise.resolve({ data: { user: { id: 'u-test' } } }) },
    from: () => { const q = { select: () => q, eq: () => q, order: () => q, limit: () => Promise.resolve({ data: [{ id: A, full_name: 'Filip Testowy', city: 'Gdynia', is_public: true }], error: null }) }; return q; },
  };
  return { dok, win, korzen, dymki, wolania, rpc: (n) => wolania.filter((w) => w[0] === n), start: () => win.BM_SPOL.start(korzen, sb) };
}
const wpis = (id, dane = {}, h = 10) => Object.assign({ rodzaj: 'wpis', klucz: 'p:' + id, id: B, imie: 'Ola', miasto: 'Gdańsk', kiedy: iso(h), brawa: 0, moje: false, ja: false, tresc: 'Pierwszy wpis', komentarze: 0 }, dane);
const dane = (zd) => ({ zdarzenia: zd, dalej: null, dla_ciebie: [], tydzien: null });
const kom = (id, dane = {}, m = 0) => Object.assign({ id, autor: { id: B, imie: 'Ola', awatar: null }, tresc: 'Brawo ' + id.slice(0, 1), kiedy: iso(11, m), ja: false, moje: false, moge_usunac: false, ukryty: false }, dane);
const UPR_TAK = ok({ dni_treningowe: 3, wiek_konta_dni: 20, moze_tekst: true, moze_zdjecie: false }), UPR_NIE = ok({ dni_treningowe: 0, wiek_konta_dni: 2, moze_tekst: false, moze_zdjecie: false });
const karty = (s) => zKlasa(s.korzen, 'sp-w').filter((x) => x.getAttribute('data-wpis') === '1');
const link = (k) => zKlasa(k, 'sp-kom-link')[0];
const wiersze = (k) => zKlasa(k, 'sp-kom-w');
const tresci = (k) => wiersze(k).map((x) => zKlasa(x, 'sp-kom-tresc')[0].textContent);
const opK = (k, tekst) => zKlasa(k, 'sp-wpis-op').find((x) => x.textContent === tekst);
const wyslijK = (k) => zKlasa(k, 'sp-wpis-wyslij')[0], poleK = (k) => zKlasa(k, 'sp-kom-pole')[0], zwinK = (k) => zKlasa(k, 'sp-kom-zwin')[0];
const menuK = (w) => zKlasa(w, 'sp-menu')[0];
const otworz = async (s, k) => { link(k).klik(); await plukanie(); };
async function ze(zd, obsluga = {}, opcje = {}) {
  const s = strona(dane(zd), Object.assign({ wpisy_uprawnienia: UPR_TAK }, obsluga), opcje); await s.start(); await plukanie(); return s;
}
const lista = (komentarze, dalej = null) => ok({ komentarze, dalej });

const MOD = 'Usuń (moderacja)';
const UPR_MOD = ok({ dni_treningowe: 3, wiek_konta_dni: 20, moze_tekst: true, moze_zdjecie: false, moderator: true });
const UPR_ZWYKLY = ok({ dni_treningowe: 3, wiek_konta_dni: 20, moze_tekst: true, moze_zdjecie: false, moderator: false });
const OK_MOD_W = ok({ ok: true, moderacja: true, zdjecie_w_kolejce: false }), OK_MOD_K = ok({ ok: true, moderacja: true });
const menuW = (k) => zKlasa(k, 'sp-menu')[0];
const panelW = (k) => zKlasa(k, 'sp-wpis-panel').find((p) => !zKlasa(k, 'sp-kom-w').some((w) => w.contains(p)));
const opP = (p, tekst) => p && zKlasa(p, 'sp-wpis-op').find((x) => x.textContent === tekst);
const zTekstem = (e, tekst) => wszystkie(e).filter((x) => x.childNodes.some((c) => c.nodeType === 3 && c.data === tekst));
const powodPole = (p) => zKlasa(p, 'sp-mod-powod')[0];
const BEZ_KODU = /[A-Z]{3,}_[A-Z_]+/;

test('(1) kontrakt z migracji 20261257: pole moderator z wpisy_uprawnienia (bez nowego zapytania), parametry p_powod w obu rpc, kod MODERACJA_POWOD_ZA_DLUGI', () => {
  assert.match(MIGRACJA, /function public\.wpis_usun\(p_wpis_id uuid, p_powod text default null\)/);
  assert.match(MIGRACJA, /function public\.wpis_komentarz_usun\(p_komentarz_id uuid, p_powod text default null\)/);
  assert.match(MIGRACJA, /'moderator', public\.wpisy_moderator_dla\(p_uid\)/);
  assert.match(MIGRACJA, /'moderacja', true, 'zdjecie_w_kolejce'/);
  assert.match(MIGRACJA, /MODERACJA_POWOD_ZA_DLUGI: powód najwyżej 200 znaków/);
  assert.equal((MODUL.match(/rpc\("wpisy_uprawnienia"\)/g) || []).length, 1, 'jedno wywołanie uprawnień, jak przed moderacją');
  assert.doesNotMatch(MODUL, /rpc\("[a-z_]*moderat/, 'bez nowego rpc do sprawdzania moderatora');
  assert.match(MODUL, /stan\.upr\.moderator === true/);
  assert.match(MODUL, /MODERACJA_POWOD_ZA_DLUGI: POWOD_ZA_DLUGI/);
});

test('(2) zwykłe konto (moderator false albo brak pola): przycisku moderacji nie ma w DOM ani przy cudzym wpisie, ani przy cudzym komentarzu', async () => {
  for (const upr of [UPR_ZWYKLY, UPR_TAK]) {
    const s = await ze([wpis(P1, { komentarze: 1 })], { wpisy_uprawnienia: upr, wpis_komentarze: lista([kom(K1)]) });
    const k = karty(s)[0]; menuW(k).klik();
    assert.ok(opP(panelW(k), 'Zgłoś wpis')); assert.equal(opP(panelW(k), MOD), undefined);
    await otworz(s, k); const c = wiersze(k)[0]; menuK(c).klik();
    assert.ok(opK(c, 'Zgłoś komentarz')); assert.equal(opK(c, MOD), undefined);
    assert.equal(zTekstem(s.korzen, MOD).length, 0, 'w całym drzewie strony nie ma napisu moderacji');
  }
});

test('(3) moderator: „Usuń (moderacja)” tylko przy cudzych; własny wpis i własny komentarz mają zwykłe „Usuń”, komentarz pod własnym wpisem też, bez dublowania', async () => {
  const s = await ze([wpis(P1, { komentarze: 2 }), wpis(P2, { id: A, imie: 'Filip', ja: true, moje: true, komentarze: 0 }, 9)], {
    wpisy_uprawnienia: UPR_MOD,
    wpis_komentarze: lista([kom(K1, { tresc: 'Cudzy' }, 1), kom(K2, { tresc: 'Własny', ja: true, moje: true, moge_usunac: true, autor: { id: A, imie: 'Filip', awatar: null } }, 2)]),
  });
  const [obcy, moj] = karty(s);
  menuW(obcy).klik(); const pO = panelW(obcy);
  assert.deepEqual(zKlasa(pO, 'sp-wpis-op').map((x) => x.textContent), ['Zgłoś wpis', 'Zablokuj Ola', MOD, 'Anuluj']);
  menuW(moj).klik(); const pM = panelW(moj);
  assert.deepEqual(zKlasa(pM, 'sp-wpis-op').map((x) => x.textContent), ['Usuń wpis', 'Anuluj']);
  await otworz(s, obcy); const [c1, c2] = wiersze(obcy);
  menuK(c1).klik(); assert.deepEqual(zKlasa(c1, 'sp-wpis-op').map((x) => x.textContent), ['Zgłoś komentarz', 'Zablokuj Ola', MOD, 'Anuluj']);
  menuK(c2).klik(); assert.deepEqual(zKlasa(c2, 'sp-wpis-op').map((x) => x.textContent), ['Usuń komentarz', 'Anuluj']);
  const s2 = await ze([wpis(P2, { id: A, imie: 'Filip', ja: true, moje: true, komentarze: 1 })], { wpisy_uprawnienia: UPR_MOD, wpis_komentarze: lista([kom(K3, { moge_usunac: true })]) });
  const k2 = karty(s2)[0]; await otworz(s2, k2); const c3 = wiersze(k2)[0]; menuK(c3).klik();
  assert.deepEqual(zKlasa(c3, 'sp-wpis-op').map((x) => x.textContent), ['Zgłoś komentarz', 'Zablokuj Ola', 'Usuń komentarz', 'Anuluj'], 'pod własnym wpisem zwykłe Usuń, bez moderacji');
});

test('(4) wpis: potwierdzenie z jednym polem powodu (opcjonalne, maxlength 200); bez powodu rpc tylko z id; wpis znika, „Usunięto (moderacja).”', async () => {
  const s = await ze([wpis(P1), wpis(P2, {}, 9)], { wpisy_uprawnienia: UPR_MOD, wpis_usun: OK_MOD_W });
  const k = karty(s)[0]; menuW(k).klik(); opP(panelW(k), MOD).klik();
  const p = panelW(k);
  assert.match(p.textContent, /Usunąć ten wpis jako moderator\?/);
  const pola = zKlasa(p, 'sp-mod-powod'); assert.equal(pola.length, 1);
  assert.equal(pola[0].tagName, 'INPUT'); assert.equal(pola[0].getAttribute('maxlength'), '200'); assert.equal(pola[0].getAttribute('required'), null);
  assert.match(zKlasa(p, 'sp-mod-l')[0].textContent, /nieobowiązkowy/);
  assert.equal(s.rpc('wpis_usun').length, 0, 'najpierw potwierdzenie');
  opP(p, 'Tak, usuń').klik(); await plukanie();
  assert.deepEqual(s.rpc('wpis_usun'), [['wpis_usun', { p_wpis_id: P1 }]]);
  assert.equal(karty(s).length, 1); assert.ok(s.dymki.includes('Usunięto (moderacja).'));
});

test('(5) z powodem: rpc wpis_usun i wpis_komentarz_usun z p_powod (bez spacji na brzegach); komentarz znika, licznik −1', async () => {
  const s = await ze([wpis(P1, { komentarze: 2 })], { wpisy_uprawnienia: UPR_MOD, wpis_usun: OK_MOD_W, wpis_komentarz_usun: OK_MOD_K, wpis_komentarze: lista([kom(K1, { tresc: 'Spam' }, 1), kom(K2, { tresc: 'Zostaje' }, 2)]) });
  const k = karty(s)[0]; await otworz(s, k); const c1 = wiersze(k)[0];
  menuK(c1).klik(); opK(c1, MOD).klik();
  const pk = zKlasa(c1, 'sp-wpis-panel')[0]; assert.match(pk.textContent, /Usunąć ten komentarz jako moderator\?/);
  powodPole(pk).value = '  reklama  '; opP(pk, 'Tak, usuń').klik(); await plukanie();
  assert.deepEqual(s.rpc('wpis_komentarz_usun'), [['wpis_komentarz_usun', { p_komentarz_id: K1, p_powod: 'reklama' }]]);
  assert.deepEqual(tresci(k), ['Zostaje']); assert.equal(link(k).textContent, 'Komentarze (1)'); assert.ok(s.dymki.includes('Usunięto (moderacja).'));
  menuW(k).klik(); opP(panelW(k), MOD).klik(); powodPole(panelW(k)).value = 'obraźliwe zdjęcie'; opP(panelW(k), 'Tak, usuń').klik(); await plukanie();
  assert.deepEqual(s.rpc('wpis_usun'), [['wpis_usun', { p_wpis_id: P1, p_powod: 'obraźliwe zdjęcie' }]]); assert.equal(karty(s).length, 0);
});

test('(6) błędy po ludzku, bez kodów: powód za długi i sieć zostawiają wpis i komentarz; brak wpisu/komentarza znika jak dotąd', async () => {
  const przypadki = [
    ['MODERACJA_POWOD_ZA_DLUGI: powód najwyżej 200 znaków', /najwyżej 200 znaków\. Nic nie zostało usunięte/, true],
    ['Failed to fetch', /Bez internetu/, true],
    ['coś innego', /Nie udało się usunąć/, true],
  ];
  for (const [msg, re, zostaje] of przypadki) {
    const s = await ze([wpis(P1, { komentarze: 1 })], { wpisy_uprawnienia: UPR_MOD, wpis_usun: blad(msg), wpis_komentarz_usun: blad(msg), wpis_komentarze: lista([kom(K1)]) });
    const k = karty(s)[0]; menuW(k).klik(); opP(panelW(k), MOD).klik(); opP(panelW(k), 'Tak, usuń').klik(); await plukanie();
    assert.match(s.dymki.at(-1), re, msg); assert.equal(karty(s).length, zostaje ? 1 : 0);
    await otworz(s, k); const c = wiersze(k)[0]; menuK(c).klik(); opK(c, MOD).klik(); opK(c, 'Tak, usuń').klik(); await plukanie();
    assert.match(s.dymki.at(-1), re, msg); assert.equal(wiersze(k).length, 1);
    for (const d of s.dymki) assert.doesNotMatch(d, BEZ_KODU, d);
  }
  const s = await ze([wpis(P1, { komentarze: 1 })], { wpisy_uprawnienia: UPR_MOD, wpis_usun: blad('WPIS_USUN_BRAK: x'), wpis_komentarz_usun: blad('KOMENTARZ_USUN_BRAK: x'), wpis_komentarze: lista([kom(K1)]) });
  const k = karty(s)[0]; await otworz(s, k); const c = wiersze(k)[0]; menuK(c).klik(); opK(c, MOD).klik(); opK(c, 'Tak, usuń').klik(); await plukanie();
  assert.equal(wiersze(k).length, 0); assert.match(s.dymki.at(-1), /nie ma już/);
  menuW(k).klik(); opP(panelW(k), MOD).klik(); opP(panelW(k), 'Tak, usuń').klik(); await plukanie();
  assert.equal(karty(s).length, 0); assert.match(s.dymki.at(-1), /nie ma już/);
  for (const d of s.dymki) assert.doesNotMatch(d, BEZ_KODU, d);
});

test('(7) powód ponad 200 znaków: bez wywołania rpc, komunikat, wpis zostaje; „Anuluj” w karcie zamyka panel bez rpc', async () => {
  const s = await ze([wpis(P1)], { wpisy_uprawnienia: UPR_MOD, wpis_usun: OK_MOD_W });
  const k = karty(s)[0]; menuW(k).klik(); opP(panelW(k), MOD).klik();
  powodPole(panelW(k)).value = 'ą'.repeat(201); opP(panelW(k), 'Tak, usuń').klik(); await plukanie();
  assert.equal(s.rpc('wpis_usun').length, 0); assert.match(s.dymki.at(-1), /najwyżej 200 znaków/); assert.equal(karty(s).length, 1);
  powodPole(panelW(k)).value = 'ą'.repeat(200); opP(panelW(k), 'Tak, usuń').klik(); await plukanie();
  assert.deepEqual(s.rpc('wpis_usun'), [['wpis_usun', { p_wpis_id: P1, p_powod: 'ą'.repeat(200) }]]);
  const s2 = await ze([wpis(P1)], { wpisy_uprawnienia: UPR_MOD, wpis_usun: OK_MOD_W });
  const k2 = karty(s2)[0]; menuW(k2).klik(); opP(panelW(k2), MOD).klik(); opP(panelW(k2), 'Anuluj').klik(); await plukanie();
  assert.equal(panelW(k2), undefined); assert.equal(s2.rpc('wpis_usun').length, 0); assert.equal(menuW(k2).getAttribute('aria-expanded'), 'false');
});

test('(8) usunięcie przez autora bez zmian: wpis_usun i wpis_komentarz_usun tylko z id, dymki „Wpis usunięty.” i „Komentarz usunięty.”', async () => {
  const s = await ze([wpis(P2, { id: A, imie: 'Filip', ja: true, moje: true, komentarze: 1 })], { wpisy_uprawnienia: UPR_MOD, wpis_usun: ok({ ok: true, zdjecie_sciezka: null }), wpis_komentarz_usun: ok({ ok: true }), wpis_komentarze: lista([kom(K1, { ja: true, moje: true, moge_usunac: true, autor: { id: A, imie: 'Filip', awatar: null } })]) });
  const k = karty(s)[0]; await otworz(s, k); const c = wiersze(k)[0]; menuK(c).klik(); opK(c, 'Usuń komentarz').klik();
  assert.equal(zKlasa(c, 'sp-mod-powod').length, 0, 'zwykłe usuwanie bez pola powodu'); opK(c, 'Tak, usuń').klik(); await plukanie();
  assert.deepEqual(s.rpc('wpis_komentarz_usun'), [['wpis_komentarz_usun', { p_komentarz_id: K1 }]]); assert.ok(s.dymki.includes('Komentarz usunięty.'));
  menuW(k).klik(); opP(panelW(k), 'Usuń wpis').klik(); opP(panelW(k), 'Tak, usuń').klik(); await plukanie();
  assert.deepEqual(s.rpc('wpis_usun'), [['wpis_usun', { p_wpis_id: P2 }]]); assert.ok(s.dymki.includes('Wpis usunięty.'));
});

test('(9) bez id i e-maili: moduł i ten test nie zawierają literału uuid ani adresu e-mail', () => {
  const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, MAIL = /[a-z0-9._-]+@[a-z0-9-]+\.[a-z]{2,}/i;
  for (const [n, t] of [['moduł', MODUL], ['test', SAM]]) { assert.doesNotMatch(t, UUID, n); assert.doesNotMatch(t, MAIL, n); }
});
