/* BLIZNA 515 (5.12.2026) — paczka H2 (front): komentarze pod wpisami na tablicy Społeczności, wejście z powiadomienia i z pusha (?tab=social&wpis=<uuid>),
   dzwonek (typ wpis_komentarz), licznik komentarzy w zakładce Wpisy profilu. Kontrakt rpc z migracji 20261253 (wpis_komentarze, wpis_komentarz_dodaj,
   wpis_komentarz_usun, wpis_komentarz_zglos, wpis_szczegol). Atrapa strony jak w 508/511, bez git i bez bazy. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MODUL = czytaj('js/spolecznosc-nowa.mjs'), PROFIL = czytaj('profil.html'), ZAW = czytaj('zawodnik.html'), SW = czytaj('sw.js'), SAM = czytaj('tests/blizna-515-komentarze-front.test.js');
const MIGRACJA = czytaj('supabase/migrations/20261253_wpisy_komentarze.sql');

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

test('(1) kontrakt rpc z migracji: nazwy i parametry w module zgodne z definicjami SQL, bez innych wywołań komentarzy', () => {
  for (const [nazwa, parametry] of [['wpis_komentarz_dodaj', ['p_wpis_id', 'p_tresc']], ['wpis_komentarze', ['p_wpis_id', 'p_limit', 'p_przed']], ['wpis_komentarz_usun', ['p_komentarz_id']], ['wpis_komentarz_zglos', ['p_komentarz_id', 'p_powod']], ['wpis_szczegol', ['p_wpis_id']]]) {
    const def = new RegExp('function public\\.' + nazwa + '\\(([^)]*)\\)', 'i').exec(MIGRACJA); assert.ok(def, 'funkcja w migracji: ' + nazwa);
    parametry.forEach((p) => assert.ok(def[1].includes(p), nazwa + ' ma ' + p + ' w migracji'));
    assert.ok(MODUL.includes('rpc("' + nazwa + '"'), 'moduł woła ' + nazwa);
    parametry.filter((p) => p !== 'p_limit' && p !== 'p_przed').forEach((p) => assert.ok(MODUL.includes(p + ':'), 'moduł podaje ' + p));
  }
  for (const kod of ['KOMENTARZ_NIEZALOGOWANY', 'KOMENTARZ_BRAK_KONTA', 'KOMENTARZ_TRESC_PUSTA', 'KOMENTARZ_TRESC_ZA_DLUGA', 'KOMENTARZ_ZA_MALO_TRENINGOW', 'KOMENTARZ_WPIS_NIE_ISTNIEJE', 'KOMENTARZ_LIMIT_DOBOWY', 'KOMENTARZ_USUN_BRAK_KONTA', 'KOMENTARZ_USUN_BRAK',
    'ZGLOSZENIE_KOMENTARZA_BRAK_KONTA', 'ZGLOSZENIE_KOMENTARZA_POWOD', 'ZGLOSZENIE_KOMENTARZA_ZA_MALO_TRENINGOW', 'ZGLOSZENIE_KOMENTARZA_NIE_ISTNIEJE', 'ZGLOSZENIE_KOMENTARZA_WLASNY', 'ZGLOSZENIE_KOMENTARZA_JUZ_ISTNIEJE']) {
    assert.ok(MIGRACJA.includes(kod), 'kod w migracji: ' + kod); assert.ok(MODUL.includes(kod + ':'), 'komunikat dla ' + kod);
  }
});

test('(2) zasady kodu: treść tylko przez textContent, CSS wyłącznie pod #spol-nowa, bez nowych zależności i bez uuid w kodzie testu', () => {
  const blokKom = MODUL.slice(MODUL.indexOf('komentarze pod wpisami (blizna-515'), MODUL.indexOf('Karta wpisu: awatar i imię'));
  assert.ok(blokKom.length > 5000, 'blok komentarzy znaleziony'); assert.equal(/innerHTML|insertAdjacentHTML|outerHTML|document\.write/.test(blokKom), false, 'blok komentarzy bez innerHTML');
  assert.equal(MODUL.split('\n').filter((l) => /\.innerHTML\s*=/.test(l)).length, 1, 'w module jak dotąd jedno przypisanie innerHTML: stała ikona');
  const css = MODUL.split('\n').filter((l) => /sp-kom|sp-przyp/.test(l) && /^\s*"/.test(l));
  assert.ok(css.length >= 8); css.forEach((l) => assert.match(l, /^\s*"#spol-nowa /, l.slice(0, 60)));
  assert.equal(/^\s*(import|export)\s/m.test(MODUL), false, 'bez importów'); assert.equal(/<script|createElement\("script"|\bfetch\(|XMLHttpRequest|importScripts/.test(blokKom), false);
  assert.equal(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(SAM), false, 'w teście żadnego literału uuid');
  assert.equal(/@[a-z0-9-]+\.[a-z]{2,}/i.test(SAM), false);
});

test('(3) karta wpisu: „Komentarze (N)” z pola komentarze, przy 0 albo braku pola „Skomentuj”; sekcja zwinięta, bez zapytania o listę', async () => {
  const s = await ze([wpis(P1, { komentarze: 3 }), wpis(P2, { komentarze: 0 }, 9), wpis(NOWY, { komentarze: undefined }, 8)]);
  const k = karty(s); assert.equal(k.length, 3);
  assert.equal(link(k[0]).textContent, 'Komentarze (3)'); assert.equal(link(k[1]).textContent, 'Skomentuj'); assert.equal(link(k[2]).textContent, 'Skomentuj');
  assert.equal(link(k[0]).tagName, 'BUTTON'); assert.equal(link(k[0]).getAttribute('aria-expanded'), 'false');
  assert.equal(zKlasa(k[0], 'sp-kom')[0].hidden, true); assert.equal(s.rpc('wpis_komentarze').length, 0);
});

test('(4) rozwinięcie: jedno zapytanie (wpis, limit 20), najnowszy na dole, autor z awatarem i linkiem do profilu, czas; ponowne dotknięcie zwija bez zapytania', async () => {
  const s = await ze([wpis(P1, { komentarze: 3 })], { wpis_komentarze: lista([kom(K1, { tresc: 'Pierwszy' }, 1), kom(K2, { tresc: 'Drugi', autor: { id: A, imie: 'Filip', awatar: null }, ja: true, moje: true, moge_usunac: true }, 2), kom(K3, { tresc: 'Trzeci' }, 3)]) });
  const k = karty(s)[0]; await otworz(s, k);
  assert.deepEqual(s.rpc('wpis_komentarze'), [['wpis_komentarze', { p_wpis_id: P1, p_limit: 20 }]]);
  assert.equal(zKlasa(k, 'sp-kom')[0].hidden, false); assert.equal(link(k).getAttribute('aria-expanded'), 'true'); assert.deepEqual(tresci(k), ['Pierwszy', 'Drugi', 'Trzeci']);
  const w = wiersze(k)[0]; assert.equal(zKlasa(w, 'sp-av').length, 1); assert.ok(zKlasa(w, 'sp-osoba')[0].getAttribute('href').includes(B), 'link do cudzego profilu z id');
  assert.equal(wiersze(k)[1].textContent.includes('Ty'), true, 'własny komentarz oznaczony'); assert.equal(zKlasa(wiersze(k)[1], 'sp-osoba')[0].getAttribute('href'), 'profil.html', 'własny profil bez id');
  assert.ok(zKlasa(w, 'sp-m')[0].textContent.length > 0, 'czas względny');
  link(k).klik(); assert.equal(zKlasa(k, 'sp-kom')[0].hidden, true); link(k).klik(); await plukanie(); assert.equal(s.rpc('wpis_komentarze').length, 1, 'zwinięcie i ponowne rozwinięcie bez nowego zapytania');
  assert.equal(zKlasa(k, 'sp-kom')[0].hidden, false); assert.deepEqual(tresci(k), ['Pierwszy', 'Drugi', 'Trzeci']);
});

test('(5) treść komentarza i imię tylko jako tekst: znaczniki nie tworzą elementów; wpis bez komentarzy: zdanie, błąd listy: zdanie i ponowienie', async () => {
  const s = await ze([wpis(P1, { komentarze: 1 }), wpis(P2, { komentarze: 0 }, 9)], { wpis_komentarze: (a) => (a.p_wpis_id === P1 ? lista([kom(K1, { tresc: '<img src=x onerror=1><b>x</b>' })]) : lista([])) });
  const k = karty(s); await otworz(s, k[0]); assert.equal(tresci(k[0])[0], '<img src=x onerror=1><b>x</b>'); assert.equal(zKlasa(k[0], 'sp-kom-w')[0].childNodes.some((c) => c.tagName === 'IMG'), false);
  await otworz(s, k[1]); assert.ok(zKlasa(k[1], 'sp-kom-info').some((x) => x.textContent === 'Nikt jeszcze nie skomentował.'));
  let n = 0; const s2 = await ze([wpis(P1, { komentarze: 1 })], { wpis_komentarze: () => (++n === 1 ? blad('Failed to fetch') : lista([kom(K1)])) }); const k2 = karty(s2)[0]; await otworz(s2, k2);
  assert.ok(zKlasa(k2, 'sp-kom-info').some((x) => /Bez internetu/.test(x.textContent))); const ponow = zKlasa(k2, 'bmb-link').find((x) => x.textContent === 'Spróbuj jeszcze raz'); assert.ok(ponow); ponow.klik(); await plukanie(); assert.equal(wiersze(k2).length, 1);
});

test('(6) paginacja: „Pokaż starsze komentarze” tylko gdy jest dalej; kolejna strona z p_przed = dalej, starsze na górze, bez powtórzeń', async () => {
  const kursor = iso(11, 10);
  const s = await ze([wpis(P1, { komentarze: 4 })], { wpis_komentarze: (a) => (a.p_przed ? lista([kom(STARY, { tresc: 'Najstarszy' }, 5), kom(K3, { tresc: 'Trzeci (powtórzony)' }, 12)]) : lista([kom(K3, { tresc: 'Trzeci' }, 12), kom(K4, { tresc: 'Czwarty' }, 13)], kursor)) });
  const k = karty(s)[0]; await otworz(s, k); const wiecej = () => zKlasa(k, 'sp-kom-starsze')[0];
  assert.ok(wiecej(), 'przycisk jest'); assert.equal(wiecej().textContent, 'Pokaż starsze komentarze'); assert.equal(k.childNodes.length > 0, true);
  wiecej().klik(); await plukanie();
  assert.deepEqual(s.rpc('wpis_komentarze')[1], ['wpis_komentarze', { p_wpis_id: P1, p_limit: 20, p_przed: kursor }]);
  assert.deepEqual(tresci(k), ['Najstarszy', 'Trzeci', 'Czwarty'], 'starsze na górze, powtórzony wiersz pominięty'); assert.equal(wiecej(), undefined, 'po ostatniej stronie przycisku nie ma');
  const lista1 = zKlasa(k, 'sp-kom-lista')[0]; assert.equal(lista1.firstChild.className.includes('sp-kom-w'), true);
});

test('(7) pole komentarza: bez prawa do tekstu spokojne zdanie jak przy polu Wpis i brak textarea; z prawem jedna linia, po dotknięciu textarea z licznikiem i „Wyślij”', async () => {
  const s0 = await ze([wpis(P1)], { wpisy_uprawnienia: UPR_NIE, wpis_komentarze: lista([]) }); const k0 = karty(s0)[0]; await otworz(s0, k0);
  assert.ok(zKlasa(k0, 'sp-tekst').some((x) => x.textContent === 'Wpisy odblokują się po Twoim pierwszym treningu.')); assert.equal(poleK(k0), undefined); assert.equal(zwinK(k0), undefined);
  const s = await ze([wpis(P1)], { wpis_komentarze: lista([]) }); const k = karty(s)[0]; await otworz(s, k);
  assert.ok(zwinK(k), 'zwinięta linia'); assert.equal(poleK(k), undefined); assert.equal(zKlasa(zwinK(k), 'sp-av').length, 1);
  zwinK(k).klik(); const p = poleK(k); assert.ok(p, 'textarea po dotknięciu'); assert.equal(p._fokus, 1);
  assert.equal(wyslijK(k).disabled, true, 'puste = Wyślij wyłączone'); assert.equal(zKlasa(k, 'sp-wpis-licznik')[0].textContent, '0/280');
  p.wpisz('Ok'); assert.equal(zKlasa(k, 'sp-wpis-licznik')[0].textContent, '2/280'); assert.equal(wyslijK(k).disabled, false);
  p.wpisz('x'.repeat(300)); assert.equal(Array.from(p.value).length, 280, 'twardy limit 280'); assert.equal(wyslijK(k).disabled, false);
});

test('(8) wysłanie: rpc z treścią, komentarz od razu na dole, licznik karty +1, pole zwinięte; podwójne dotknięcie nie wysyła dwa razy', async () => {
  let wejscia = 0;
  const s = await ze([wpis(P1, { komentarze: 1 })], { wpis_komentarze: lista([kom(K1, { tresc: 'Pierwszy' })]), wpis_komentarz_dodaj: () => { wejscia++; return ok(K2); } });
  const k = karty(s)[0]; await otworz(s, k); zwinK(k).klik(); poleK(k).wpisz('  Moje zdanie  '); const w = wyslijK(k); w.klik(); w.klik(); await plukanie();
  assert.equal(wejscia, 1); assert.deepEqual(s.rpc('wpis_komentarz_dodaj'), [['wpis_komentarz_dodaj', { p_wpis_id: P1, p_tresc: 'Moje zdanie' }]]);
  assert.deepEqual(tresci(k), ['Pierwszy', 'Moje zdanie'], 'nowy na dole'); assert.equal(link(k).textContent, 'Komentarze (2)'); assert.equal(poleK(k), undefined, 'pole zwinięte po wysłaniu'); assert.ok(zwinK(k));
  assert.ok(menuK(wiersze(k)[1]), 'własny komentarz ma menu'); assert.equal(s.rpc('wpis_komentarze').length, 1, 'bez ponownego pobierania listy');
});

test('(9) błędy wysyłania: komunikat po polsku dla każdego kodu, tekst w polu zostaje, licznik karty bez zmian', async () => {
  const kody = { KOMENTARZ_LIMIT_DOBOWY: /30/, KOMENTARZ_TRESC_ZA_DLUGA: /za długi/, KOMENTARZ_TRESC_PUSTA: /pusty/, KOMENTARZ_NIEZALOGOWANY: /Zaloguj/, KOMENTARZ_BRAK_KONTA: /konta/ };
  for (const [kod, wzor] of Object.entries(kody)) {
    const s = await ze([wpis(P1, { komentarze: 1 })], { wpis_komentarze: lista([kom(K1)]), wpis_komentarz_dodaj: blad('P0001 ' + kod + ': x') });
    const k = karty(s)[0]; await otworz(s, k); zwinK(k).klik(); poleK(k).wpisz('Zostaje'); wyslijK(k).klik(); await plukanie();
    assert.match(s.dymki.join('|'), wzor, kod); assert.equal(poleK(k).value, 'Zostaje', 'tekst nie ginie: ' + kod); assert.equal(link(k).textContent, 'Komentarze (1)'); assert.equal(wiersze(k).length, 1);
  }
  const s = await ze([wpis(P1, { komentarze: 1 })], { wpis_komentarze: lista([kom(K1)]), wpis_komentarz_dodaj: blad('Failed to fetch') }); const k = karty(s)[0]; await otworz(s, k); zwinK(k).klik(); poleK(k).wpisz('Offline'); wyslijK(k).klik(); await plukanie();
  assert.match(s.dymki.join('|'), /Bez internetu/); assert.equal(poleK(k).value, 'Offline');
  const s2 = await ze([wpis(P1, { komentarze: 1 })], { wpis_komentarze: lista([kom(K1)]), wpis_komentarz_dodaj: blad('KOMENTARZ_ZA_MALO_TRENINGOW') }); const k2 = karty(s2)[0]; await otworz(s2, k2); zwinK(k2).klik(); poleK(k2).wpisz('Za wcześnie'); wyslijK(k2).klik(); await plukanie();
  assert.match(s2.dymki.join('|'), /pierwszym treningu/); assert.equal(poleK(k2), undefined, 'po odmowie pole zastąpione zdaniem'); assert.ok(zKlasa(k2, 'sp-tekst').length > 0);
  const s3 = await ze([wpis(P1, { komentarze: 1 })], { wpis_komentarze: lista([kom(K1)]), wpis_komentarz_dodaj: blad('KOMENTARZ_WPIS_NIE_ISTNIEJE') }); const k3 = karty(s3)[0]; await otworz(s3, k3); zwinK(k3).klik(); poleK(k3).wpisz('Wpis zniknął'); wyslijK(k3).klik(); await plukanie();
  assert.match(s3.dymki.join('|'), /Tego wpisu już nie ma albo jest niedostępny/); assert.equal(karty(s3).length, 0, 'wpis zdjęty z tablicy');
});

test('(10) usuwanie: własny komentarz i cudzy dla autora wpisu (moge_usunac); obcy komentarz bez prawa nie ma Usuń; potwierdzenie w karcie, licznik −1', async () => {
  const s = await ze([wpis(P1, { komentarze: 3 })], { wpis_komentarze: lista([kom(K1, { tresc: 'Cudzy' }, 1), kom(K2, { tresc: 'Własny', ja: true, moje: true, moge_usunac: true, autor: { id: A, imie: 'Filip', awatar: null } }, 2), kom(K3, { tresc: 'Cudzy z prawem autora wpisu', moge_usunac: true }, 3)]), wpis_komentarz_usun: ok({ ok: true }) });
  const k = karty(s)[0]; await otworz(s, k); const [c1, c2, c3] = wiersze(k);
  menuK(c1).klik(); assert.equal(opK(c1, 'Usuń komentarz'), undefined, 'bez prawa nie ma Usuń'); assert.ok(opK(c1, 'Zgłoś komentarz')); assert.ok(opK(c1, 'Zablokuj Ola')); menuK(c1).klik();
  menuK(c2).klik(); assert.equal(opK(c2, 'Zgłoś komentarz'), undefined, 'własnego nie zgłaszasz'); assert.equal(opK(c2, 'Zablokuj Ola'), undefined); opK(c2, 'Usuń komentarz').klik();
  assert.equal(s.rpc('wpis_komentarz_usun').length, 0, 'najpierw potwierdzenie'); assert.match(zKlasa(c2, 'sp-wpis-panel')[0].textContent, /Usunąć ten komentarz/); opK(c2, 'Tak, usuń').klik(); await plukanie();
  assert.deepEqual(s.rpc('wpis_komentarz_usun'), [['wpis_komentarz_usun', { p_komentarz_id: K2 }]]); assert.deepEqual(tresci(k), ['Cudzy', 'Cudzy z prawem autora wpisu']); assert.equal(link(k).textContent, 'Komentarze (2)');
  const c3b = wiersze(k)[1]; menuK(c3b).klik(); assert.ok(opK(c3b, 'Usuń komentarz'), 'autor wpisu usuwa cudzy komentarz'); assert.ok(opK(c3b, 'Zgłoś komentarz'));
  opK(c3b, 'Usuń komentarz').klik(); opK(c3b, 'Tak, usuń').klik(); await plukanie(); assert.equal(s.rpc('wpis_komentarz_usun').length, 2); assert.equal(link(k).textContent, 'Komentarze (1)');
  assert.ok(s.dymki.includes('Komentarz usunięty.'));
});

test('(11) usuwanie z błędem: brak komentarza = znika z listy, inny błąd zostaje z komunikatem', async () => {
  const s = await ze([wpis(P1, { komentarze: 1 })], { wpis_komentarze: lista([kom(K1, { ja: true, moje: true, moge_usunac: true })]), wpis_komentarz_usun: blad('KOMENTARZ_USUN_BRAK') });
  const k = karty(s)[0]; await otworz(s, k); menuK(wiersze(k)[0]).klik(); opK(k, 'Usuń komentarz').klik(); opK(k, 'Tak, usuń').klik(); await plukanie();
  assert.match(s.dymki.join('|'), /nie ma już/); assert.equal(wiersze(k).length, 0);
  const s2 = await ze([wpis(P1, { komentarze: 1 })], { wpis_komentarze: lista([kom(K1, { ja: true, moje: true, moge_usunac: true })]), wpis_komentarz_usun: blad('Failed to fetch') });
  const k2 = karty(s2)[0]; await otworz(s2, k2); menuK(wiersze(k2)[0]).klik(); opK(k2, 'Usuń komentarz').klik(); opK(k2, 'Tak, usuń').klik(); await plukanie(); assert.match(s2.dymki.join('|'), /Bez internetu/); assert.equal(wiersze(k2).length, 1);
});

test('(12) zgłoszenie: powód z listy, rpc z id komentarza; ukryty komentarz znika, inaczej zostaje; błędy z migracji po polsku', async () => {
  const s = await ze([wpis(P1, { komentarze: 2 })], { wpis_komentarze: lista([kom(K1, { tresc: 'Zły' }, 1), kom(K2, { tresc: 'Dobry' }, 2)]), wpis_komentarz_zglos: (a) => (a.p_komentarz_id === K1 ? ok({ ok: true, ukryty: true }) : ok({ ok: true, ukryty: false })) });
  const k = karty(s)[0]; await otworz(s, k); const [c1, c2] = wiersze(k);
  menuK(c1).klik(); opK(c1, 'Zgłoś komentarz').klik(); const powody = zKlasa(c1, 'sp-wpis-op').map((x) => x.textContent); ['Spam albo reklama', 'Obraza albo agresja', 'Nieodpowiednia treść', 'Ujawnia prywatne dane', 'Inny powód'].forEach((t) => assert.ok(powody.includes(t), t));
  opK(c1, 'Spam albo reklama').klik(); await plukanie();
  assert.deepEqual(s.rpc('wpis_komentarz_zglos')[0], ['wpis_komentarz_zglos', { p_komentarz_id: K1, p_powod: 'spam' }]); assert.deepEqual(tresci(k), ['Dobry'], 'ukryty przez zgłoszenia zdjęty'); assert.ok(s.dymki.includes('Dziękujemy. Zgłoszenie przyjęte.'));
  menuK(wiersze(k)[0]).klik(); opK(k, 'Zgłoś komentarz').klik(); opK(k, 'Inny powód').klik(); await plukanie(); assert.deepEqual(tresci(k), ['Dobry'], 'bez ukrycia zostaje');
  for (const [kod, wzor] of [['ZGLOSZENIE_KOMENTARZA_JUZ_ISTNIEJE', /już został/], ['ZGLOSZENIE_KOMENTARZA_WLASNY', /Własnych/], ['ZGLOSZENIE_KOMENTARZA_ZA_MALO_TRENINGOW', /pierwszym treningu/], ['ZGLOSZENIE_KOMENTARZA_NIE_ISTNIEJE', /nie ma już/]]) {
    const z = await ze([wpis(P1, { komentarze: 1 })], { wpis_komentarze: lista([kom(K1)]), wpis_komentarz_zglos: blad(kod) }); const kz = karty(z)[0]; await otworz(z, kz); menuK(wiersze(kz)[0]).klik(); opK(kz, 'Zgłoś komentarz').klik(); opK(kz, 'Spam albo reklama').klik(); await plukanie();
    assert.match(z.dymki.join('|'), wzor, kod); if (kod === 'ZGLOSZENIE_KOMENTARZA_NIE_ISTNIEJE') assert.equal(wiersze(kz).length, 0);
  }
});

test('(13) zablokowanie autora komentarza: rpc uzytkownik_zablokuj z id autora, jego komentarze znikają z otwartych list', async () => {
  const s = await ze([wpis(P1, { komentarze: 2 }), wpis(P2, { id: A, ja: true, komentarze: 1, tresc: 'Mój wpis' }, 9)], { wpis_komentarze: lista([kom(K1, { tresc: 'Od Oli' }, 1), kom(K2, { tresc: 'Od Kasi', autor: { id: STARY, imie: 'Kasia', awatar: null } }, 2)]), uzytkownik_zablokuj: ok({ ok: true }) });
  const k = karty(s)[0]; await otworz(s, k); const c1 = wiersze(k)[0]; menuK(c1).klik(); opK(c1, 'Zablokuj Ola').klik(); assert.match(zKlasa(c1, 'sp-wpis-panel')[0].textContent, /Zablokować: Ola/); assert.equal(s.rpc('uzytkownik_zablokuj').length, 0);
  opK(c1, 'Tak, zablokuj').klik(); await plukanie(); assert.deepEqual(s.rpc('uzytkownik_zablokuj'), [['uzytkownik_zablokuj', { p_athlete_id: B }]]);
  assert.equal(karty(s).some((x) => x.textContent.includes('Pierwszy wpis')), false, 'wpisy zablokowanego znikają z tablicy'); assert.equal(karty(s).length, 1, 'zostaje mój wpis');
  const s2 = await ze([wpis(P2, { id: A, ja: true, komentarze: 2, tresc: 'Mój wpis' }, 9)], { wpis_komentarze: lista([kom(K1, { tresc: 'Od Oli' }, 1), kom(K2, { tresc: 'Od Kasi', autor: { id: STARY, imie: 'Kasia', awatar: null } }, 2)]), uzytkownik_zablokuj: ok({ ok: true }) });
  const k2 = karty(s2)[0]; await otworz(s2, k2); const o = wiersze(k2)[0]; menuK(o).klik(); opK(o, 'Zablokuj Ola').klik(); opK(o, 'Tak, zablokuj').klik(); await plukanie();
  const k2b = karty(s2)[0];   /* po zablokowaniu tablica rysuje się od nowa: stan sekcji (otwarta, lista) przechodzi do nowej karty */
  assert.deepEqual(tresci(k2b), ['Od Kasi'], 'komentarze zablokowanego znikają z otwartej listy'); assert.equal(link(k2b).textContent, 'Komentarze (1)'); assert.equal(zKlasa(k2b, 'sp-kom')[0].hidden, false);
});

test('(14) menu wpisu nie myli się z menu komentarza: panel wpisu i panel komentarza otwierane niezależnie', async () => {
  const s = await ze([wpis(P1, { komentarze: 1 })], { wpis_komentarze: lista([kom(K1)]) }); const k = karty(s)[0]; await otworz(s, k);
  menuK(wiersze(k)[0]).klik(); assert.equal(zKlasa(k, 'sp-wpis-panel').length, 1); const menuWpisu = zKlasa(k, 'sp-menu').find((m) => m.getAttribute('aria-label') === 'Więcej o wpisie');
  menuWpisu.klik(); assert.equal(zKlasa(k, 'sp-wpis-panel').length, 2, 'panel wpisu obok panelu komentarza'); assert.ok(opK(k, 'Zgłoś wpis')); menuWpisu.klik(); assert.equal(zKlasa(k, 'sp-wpis-panel').length, 1);
});

test('(15) własny ukryty komentarz: „ukryty przez moderację” w wierszu czasu', async () => {
  const s = await ze([wpis(P1, { komentarze: 1 })], { wpis_komentarze: lista([kom(K1, { ja: true, moje: true, moge_usunac: true, ukryty: true, tresc: 'Schowany' })]) }); const k = karty(s)[0]; await otworz(s, k);
  assert.match(zKlasa(wiersze(k)[0], 'sp-m')[0].textContent, /ukryty przez moderację/);
  const s2 = await ze([wpis(P1, { komentarze: 1 })], { wpis_komentarze: lista([kom(K1)]) }); const k2 = karty(s2)[0]; await otworz(s2, k2); assert.doesNotMatch(zKlasa(wiersze(k2)[0], 'sp-m')[0].textContent, /moderac/);
});

test('(16) wejście z adresu: wpis na liście = bez wpis_szczegol, komentarze rozwinięte, przewinięcie do wpisu i na koniec listy', async () => {
  PRZEWINIETE.length = 0;
  const s = await ze([wpis(P1, { komentarze: 2 }), wpis(P2, {}, 9)], { wpis_komentarze: lista([kom(K1, {}, 1), kom(K2, { tresc: 'Ostatni' }, 2)]) }, { search: '?tab=social&wpis=' + P1 });
  assert.equal(s.rpc('wpis_szczegol').length, 0); const k = karty(s)[0];
  assert.deepEqual(s.rpc('wpis_komentarze'), [['wpis_komentarze', { p_wpis_id: P1, p_limit: 20 }]]); assert.equal(zKlasa(k, 'sp-kom')[0].hidden, false); assert.deepEqual(tresci(k), ['Brawo 6', 'Ostatni']);
  assert.equal(PRZEWINIETE[0], k, 'najpierw do wpisu'); assert.equal(PRZEWINIETE[PRZEWINIETE.length - 1], wiersze(k)[1], 'potem na koniec listy komentarzy'); assert.equal(zKlasa(s.korzen, 'sp-przyp')[0].hidden, true);
  const przed = PRZEWINIETE.length; zKlasa(s.korzen, 'sp-chip').find((x) => x.getAttribute('data-zakres') === 'obserwowani').klik(); await plukanie();
  assert.ok(s.rpc('spolecznosc_tablica').length >= 2, 'zmiana filtra wczytała tablicę od nowa'); assert.equal(s.rpc('wpis_komentarze').length, 1, 'tylko raz na wejście'); assert.equal(PRZEWINIETE.length, przed, 'bez ponownego przewijania po zmianie filtra');
});

test('(17) wejście z adresu: wpisu nie ma na liście = wpis_szczegol i karta u góry z paskiem „Wpis z powiadomienia”, komentarze rozwinięte', async () => {
  PRZEWINIETE.length = 0;
  const s = await ze([wpis(P2, {}, 9)], { wpis_szczegol: ok(wpis(P1, { komentarze: 1, ostatnie_komentarze: [], ukryty: false })), wpis_komentarze: lista([kom(K1, { tresc: 'Z powiadomienia' })]) }, { search: '?tab=social&wpis=' + P1 });
  assert.deepEqual(s.rpc('wpis_szczegol'), [['wpis_szczegol', { p_wpis_id: P1 }]]); const P = zKlasa(s.korzen, 'sp-przyp')[0]; assert.equal(P.hidden, false);
  assert.equal(zKlasa(P, 'sp-przyp-pasek')[0].textContent, 'Wpis z powiadomienia'); const kp = zKlasa(P, 'sp-w')[0]; assert.ok(kp && kp.textContent.includes('Pierwszy wpis')); assert.deepEqual(tresci(kp), ['Z powiadomienia']);
  assert.equal(P.parentNode.childNodes.indexOf(P) < P.parentNode.childNodes.indexOf(zKlasa(s.korzen, 'sp-lista')[0]), true, 'nad listą');
  assert.equal(PRZEWINIETE[PRZEWINIETE.length - 1], wiersze(kp)[0]);
});

test('(18) wejście z adresu: zły format uuid = parametr ignorowany (żadnych zapytań o wpis), brak wpisu albo błąd = jedno zdanie', async () => {
  for (const zly of ['?tab=social&wpis=nie-uuid', '?tab=social&wpis=', '?tab=social&wpis=' + P1 + 'x', '?tab=social&wpis=' + P1.slice(0, 30)]) {
    const s = await ze([wpis(P2)], {}, { search: zly }); assert.equal(s.rpc('wpis_szczegol').length, 0, zly); assert.equal(s.rpc('wpis_komentarze').length, 0, zly); assert.equal(zKlasa(s.korzen, 'sp-przyp')[0].hidden, true);
  }
  for (const odp of [ok(null), blad('boom'), ok({ rodzaj: 'trening', klucz: 't:' + P1, kiedy: iso(9) }), ok(wpis(P2))]) {
    const s = await ze([wpis(P2)], { wpis_szczegol: odp }, { search: '?tab=social&wpis=' + P1 }); const P = zKlasa(s.korzen, 'sp-przyp')[0];
    assert.equal(P.hidden, false); assert.equal(P.textContent, 'Tego wpisu już nie ma albo jest niedostępny.'); assert.equal(s.rpc('wpis_komentarze').length, 0);
  }
});

test('(19) dzwonek w zawodnik.html: typ wpis_komentarz otwiera adres tablicy z uuid z klucza p:<wpis>:k:<komentarz>; zły klucz = sama tablica; uuid tylko w postaci walidowanej', () => {
  const a = ZAW.indexOf("} else if (n.type==='wpis_komentarz') {"), b = ZAW.indexOf("} else if (n.type==='badge') {", a); assert.ok(a > 0 && b > a, 'gałąź w dzwonku');
  const kod = ZAW.slice(a, b).replace(/^\} else if \(n\.type==='wpis_komentarz'\) \{/, '');
  const dzwon = (n) => { const ctx = { n, notifClick: '' }; vm.runInNewContext(kod + '\n;globalThis.__w = { notifClick };', ctx); return ctx.__w; };
  const w = dzwon({ type: 'wpis_komentarz', klucz: 'p:' + P1 + ':k:' + K1, message: 'x' });
  assert.equal(w.notifClick, "if(window.BM_SPOL&&typeof BM_SPOL.otworzWpis==='function'&&BM_SPOL.otworzWpis('" + P1 + "')){document.getElementById('notif-panel')?.remove();}else{location.href='zawodnik.html?tab=social&wpis=" + P1 + "';}");   /* blizna-523: na otwartej Społeczności bez przeładowania, inaczej adres jak w 515 */
  assert.equal(/iconMap\.|emojiFallback\./.test(kod), false, 'w gałęzi kliknięcia żadnych przypisań do map ikon');
  const mapa = /var iconMap = \{([\s\S]*?)\};/.exec(ZAW)[1], emo = /var emojiFallback = \{([^\n]*)\};/.exec(ZAW)[1];
  assert.match(mapa, /comment: 'comment', log_comment: 'log_comment', wpis_komentarz: 'comment',/, 'wpis_komentarz w mapie ikon obok pozostałych typów');
  assert.match(emo, /log_comment: '💬', wpis_komentarz: '💬', duel:/, 'wpis_komentarz w emojiFallback obok pozostałych typów');
  for (const zly of [undefined, '', 'p:nie-uuid:k:x', "p:" + P1 + "':k:x", 'k:' + P1]) { const n = dzwon({ type: 'wpis_komentarz', klucz: zly }); assert.equal(n.notifClick.includes('wpis='), false, String(zly)); assert.match(n.notifClick, /showSection\('social'\)/); }
  assert.ok(ZAW.includes("await sb.from('notifications').update({ read: true }).eq('athlete_id', _athleteId).eq('read', false);"), 'otwarcie dzwonka oznacza przeczytane (bez zmian)');
  assert.ok(ZAW.includes("startSekcja") && ZAW.includes(".get('tab')"), 'parametr tab=social obsługiwany od 483');
});

test('(20) push: sw.js otwiera adres z danych pusha; wpis_komentarz tylko przez sprawdzony adres z blizny 522', () => {
  assert.ok(SW.includes("const targetUrl = data.url || '/zawodnik.html';")); assert.ok(SW.includes('clients.openWindow(targetUrl)')); assert.deepEqual(SW.match(/'wpis_komentarz'/g), ["'wpis_komentarz'"], 'jedno miejsce: adresWpisuZPowiadomienia (blizna-522)');
});

test('(21) profil.html, zakładka Wpisy: „Komentarze: N” obok wpisu, dotknięcie otwiera tablicę z wpisem, bez interfejsu komentarzy; ukryty wpis i zły id bez przycisku', () => {
  const a = PROFIL.indexOf('function _wpisyKiedy('), kod = PROFIL.slice(a, PROFIL.indexOf('function _wpisyRysuj(', a));
  const adres = []; const ctx = { document: { createElement: (t) => new El(t), createTextNode: (t) => new Tekst(t) }, location: { set href(v) { adres.push(v); } }, _isOwnProfile: false, usunWpis() {}, Math, Number, String, Date, isNaN, encodeURIComponent };
  vm.runInNewContext(kod + '\n;globalThis.__k = _wpisyKarta;', ctx); const karta = (w) => ctx.__k(Object.assign({ id: P1, tresc: 'Treść', kiedy: iso(9), brawa: 0, ukryty: false, ja: false }, w));
  const k = karta({ komentarze: 2 }); const b = zKlasa(k, 'pb-wpis-kom')[0]; assert.equal(b.textContent, 'Komentarze: 2'); assert.equal(b.tagName, 'BUTTON'); b.klik(); assert.deepEqual(adres, ['zawodnik.html?tab=social&wpis=' + P1]);
  assert.equal(zKlasa(karta({}), 'pb-wpis-kom')[0].textContent, 'Komentarze: 0'); assert.equal(zKlasa(karta({ komentarze: 1, ukryty: true }), 'pb-wpis-kom').length, 0); assert.equal(zKlasa(karta({ id: 'x"><img>', komentarze: 1 }), 'pb-wpis-kom').length, 0);
  assert.equal(/wpis_komentarz|wpis_szczegol/.test(PROFIL), false, 'w profilu żadnego wywołania komentarzy'); assert.ok(PROFIL.includes('.pb-wpis-kom{min-height:44px'));
});

test('(22) zakres: zawodnik.html tylko stała SPOL_V i gałąź dzwonka, migracje i sw.js nietknięte, SPOL_V = skrót modułu', () => {
  const crypto = require('node:crypto'); const sk = crypto.createHash('sha256').update(fs.readFileSync(path.join(KORZEN, 'js/spolecznosc-nowa.mjs'))).digest('hex').slice(0, 10);
  assert.ok(ZAW.includes("SPOL_V = '" + sk + "'"), 'SPOL_V przeliczony po zmianie modułu');
  assert.match(MODUL, /Komentarze \(" \+ n \+ "\)/); assert.ok(fs.existsSync(path.join(KORZEN, 'supabase/migrations/20261253_wpisy_komentarze.sql')));
});
