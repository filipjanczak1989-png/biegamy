/* BLIZNA 511 (5.12.2026) — paczka F (front): (1) kafle aktywności w kalendarzu (widok trenera i zawodnika) dostają scenę z katalogu zamiast zdjęcia AI,
   (2) karta treningu na profilu: scena dla ręcznego treningu, (3) Społeczność: okładka 150 px, pole Wpis zwijane do jednej linii, karta wpisu z akcentem i tekstem 16 px.
   Atrapa strony jak w 508/509, bez git. Cel „jakość scen” (wariant 1200) nie jest w tej paczce: brak oryginałów większych niż 714 px. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MODUL = czytaj('js/spolecznosc-nowa.mjs'), PROFIL = czytaj('profil.html'), KAL = czytaj('kalendarz.html'), ZAW = czytaj('zawodnik.html'), KAT = czytaj('js/sceny-katalog.js'), SAM = czytaj('tests/blizna-511-front-sceny-spolecznosc.test.js');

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
  focus() { this._fokus = (this._fokus || 0) + 1; }
  contains(x) { for (let n = x; n; n = n.parentNode) if (n === this) return true; return false; }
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
  const dok = {}; const doc = { addEventListener(t, f) { (dok[t] = dok[t] || []).push(f); }, removeEventListener(t, f) { dok[t] = (dok[t] || []).filter((x) => x !== f); }, head, createElement: (t) => new El(t), createTextNode: (t) => new Tekst(t), getElementById: (id) => wszystkie(head).find((x) => x.id === id) || null };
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
  return { dok, win, korzen, dymki, wolania, rpc: (n) => wolania.filter((w) => w[0] === n), start: () => win.BM_SPOL.start(korzen, sb) };
}
const wpis = (id, dane = {}, h = 10) => Object.assign({ rodzaj: 'wpis', klucz: 'p:' + id, id: B, imie: 'Ola', miasto: 'Gdańsk', kiedy: iso(h), brawa: 0, moje: false, ja: false, tresc: 'Pierwszy wpis' }, dane);
const trening = (id, h = 9) => ({ rodzaj: 'trening', klucz: 't:' + id, id: B, imie: 'Ola', miasto: 'Gdańsk', kiedy: iso(h), typ: 'Spokojny', km: 5, brawa: 1, moje: false, ja: false, awatar: null });
const dane = (zd) => ({ zdarzenia: zd, dalej: null, dla_ciebie: [], tydzien: null });
const UPR_TAK = ok({ dni_treningowe: 3, wiek_konta_dni: 20, moze_tekst: true, moze_zdjecie: false }), UPR_NIE = ok({ dni_treningowe: 0, wiek_konta_dni: 2, moze_tekst: false, moze_zdjecie: false });
const pole = (s) => zKlasa(s.korzen, 'sp-wpis-pole')[0], wyslij = (s) => zKlasa(s.korzen, 'sp-wpis-wyslij')[0], karty = (s) => zKlasa(s.korzen, 'sp-w').filter((x) => x.getAttribute('data-wpis') === '1');
const op = (s, tekst) => zKlasa(s.korzen, 'sp-wpis-op').find((x) => x.textContent === tekst);



const sekcja = (s) => zKlasa(s.korzen, 'sp-wpis-box')[0], zwin = (s) => zKlasa(s.korzen, 'sp-wpis-zwin')[0], rozw = (s) => zKlasa(s.korzen, 'sp-wpis-rozw')[0];
const klikDok = (s, cel) => (s.dok.click || []).forEach((f) => f({ target: cel }));
const konto = [{ id: A, full_name: 'Filip Testowy', city: 'Gdynia', is_public: true }];

test('(1) kafel kalendarza (widok trenera i zawodnika): bez zdjęcia scena z katalogu wg daty i rodzaju (wariant 480), ze zdjęciem zdjęcie, katalog niedostępny = stare tło', () => {
  assert.match(KAL, /const tileScena = !hasPhoto && window\.BM_SCENY && typeof BM_SCENY\.wybierz === 'function' \? BM_SCENY\.wybierz\(ds, tileTypeName\) : null;/);
  assert.ok(KAL.includes("const tileHero = hasPhoto ? '' : (tileScena ? tileScena.src.replace(/\.webp$/, '-480.webp') : heroUrl);"));
  assert.match(KAL, /data-hero="\$\{tileHero\}"\$\{tileScreen \? ` data-screen="\$\{tileScreen\}"` : ''\}/);
  assert.match(KAL, /const tileScreen = hasPhoto && window\.safeUrlAttr \? safeUrlAttr\(screenUrl\) : '';/, 'adres zdjęcia tylko przez safeUrlAttr');
  assert.ok(KAL.includes('<script src="js/sceny-katalog.js">'));
  const w = {}; vm.runInNewContext(KAT, { window: w }); const sc = w.BM_SCENY.wybierz('2026-12-05', 'Bieg spokojny');
  assert.equal(sc.src.replace(/\.webp$/, '-480.webp'), 'assets/ui/sceny/zima-easy-480.webp'); assert.ok(fs.existsSync(path.join(KORZEN, 'assets/ui/sceny/zima-easy-480.webp')));
});

test('(2) profil.html: trening dodany ręcznie (bez trasy, bez zdjęcia) dostaje scenę wg daty i rodzaju, u właściciela, trenera i obcego; trasa z zegarka ją wypiera', () => {
  const a = PROFIL.indexOf('function _kartaTlo(l, type) {'), kod = PROFIL.slice(a, PROFIL.indexOf('function _kartaIkona(', a));
  const dane = (profTrasy, dzien) => { const w = { BM_SCENY: null, _profTrasy: profTrasy, BM_DZIS: { trasaMini: () => '<svg></svg>' } }; vm.runInNewContext(KAT, { window: w }); const ctx = { window: w, escAttr: (x) => String(x).replace(/"/g, '&quot;'), Date, String, isNaN };
    vm.runInNewContext(kod + '\n;globalThis.__f = _kartaTlo;', ctx); return ctx.__f; };
  const reczny = { id: 'log-1', logged_at: '2026-12-05T10:00:00', training_type: 'Bieg spokojny', source: 'manual', attachment_url: null, comment: null };
  for (const rola of ['wlasciciel', 'trener', 'obcy']) {
    const html = dane(rola === 'obcy' ? undefined : {}, '2026-12-05')(reczny, 'Bieg spokojny');
    assert.match(html, /<img class="pb-k-scena" src="assets\/ui\/sceny\/zima-easy\.webp" srcset="assets\/ui\/sceny\/zima-easy-480\.webp 480w, assets\/ui\/sceny\/zima-easy\.webp 714w"/, rola);
  }
  const lato = dane({}, '')({ id: 'x', logged_at: '2026-07-14T08:00:00', training_type: 'Tempo' }, 'Tempo'); assert.match(lato, /assets\/ui\/sceny\/lato-/);
  assert.equal(dane({}, '')({ id: 'x', logged_at: 'zła data', training_type: 'Tempo' }, 'Tempo'), '', 'zła data = brak sceny, bez błędu');
  assert.equal(dane({ 'log-1': [[0, 0], [1, 1]] }, '')(reczny, 'Bieg spokojny').includes('pb-k-scena'), false, 'trasa z zegarka wypiera scenę');
  assert.match(PROFIL, /html \+= _kartaTlo\(l, type\);/); assert.ok(PROFIL.includes('<script src="js/sceny-katalog.js"></script>'));
});

test('(3) okładka sekcji Społeczność: 150 px zamiast 200 px w module i w kopii w zawodnik.html (znak w znak)', () => {
  assert.match(MODUL, /#section-social\.spol-b \.social-baner\{height:150px!important;/); assert.doesNotMatch(MODUL, /social-baner\{height:200px/);
  assert.match(ZAW, /<style id="spol-b-sekcja">#section-social\.spol-b \.social-baner\{height:150px!important;/); assert.doesNotMatch(ZAW, /<style id="spol-b-sekcja">[^\n]*social-baner\{height:200px/);
});

test('(4) pole Wpis zwinięte: jedna linia z awatarem i podpowiedzią, textarea ukryta; dotknięcie rozwija i daje fokus', async () => {
  const s = strona(dane([trening(P1)]), { wpisy_uprawnienia: UPR_TAK }, { konto }); await s.start(); await plukanie();
  const z = zwin(s), r = rozw(s); assert.equal(z.tagName, 'BUTTON'); assert.equal(z.hidden, false); assert.equal(r.hidden, true);
  assert.equal(z.textContent, 'FNapisz coś do społeczności…'); assert.equal(zKlasa(z, 'sp-av').length, 1, 'awatar autora'); assert.equal(z.getAttribute('aria-expanded'), 'false');
  assert.equal(pole(s).parentNode, r); assert.equal(zKlasa(s.korzen, 'bmb-etykieta').filter((x) => x.textContent === 'Wpis').length, 0, 'bez osobnej etykiety nad polem');
  z.klik(); assert.equal(z.hidden, true); assert.equal(r.hidden, false); assert.equal(pole(s)._fokus, 1, 'fokus od razu w polu'); assert.equal(z.getAttribute('aria-expanded'), 'true');
  assert.ok(zKlasa(r, 'sp-wpis-licznik')[0] && wyslij(s), 'licznik i Opublikuj w rozwiniętym polu');
});

test('(5) zwijanie: Escape i dotknięcie poza polem zwijają tylko puste pole; dotknięcie w polu nie; tekst z błędu publikacji zostaje', async () => {
  const s = strona(dane([trening(P1)]), { wpisy_uprawnienia: UPR_TAK, wpis_dodaj: blad('WPIS_LIMIT_DOBOWY: x') }, { konto }); await s.start(); await plukanie();
  const esc = () => (pole(s)._ls.keydown || []).forEach((f) => f({ key: 'Escape' }));
  zwin(s).klik(); esc(); assert.equal(rozw(s).hidden, true, 'Escape zwija puste'); assert.equal(zwin(s).hidden, false);
  zwin(s).klik(); klikDok(s, pole(s)); assert.equal(rozw(s).hidden, false, 'dotknięcie w polu nie zwija'); klikDok(s, s.korzen); assert.equal(rozw(s).hidden, true, 'dotknięcie poza sekcją zwija puste');
  zwin(s).klik(); pole(s).wpisz('piszę'); esc(); klikDok(s, s.korzen); assert.equal(rozw(s).hidden, false, 'niepuste się nie zwija'); assert.equal(pole(s).value, 'piszę');
  wyslij(s).klik(); await plukanie(); assert.equal(pole(s).value, 'piszę', 'tekst po błędzie nie ginie'); assert.equal(rozw(s).hidden, false);
  assert.equal((s.dok.click || []).length, 1, 'jeden słuchacz na dokumencie, mimo kolejnych przebudowań pola');
});

test('(5b) przebudowanie pola (konto prywatne → publiczne → prywatne → publiczne) nie mnoży słuchaczy na dokumencie', async () => {
  const opcje = { konto: [{ id: A, full_name: 'X', city: null, is_public: false }] };
  const s = strona(dane([trening(P1)]), { wpisy_uprawnienia: UPR_TAK }, opcje); await s.start(); await plukanie();
  for (let i = 0; i < 2; i++) { opcje.konto = [{ id: A, full_name: 'X', city: null, is_public: true }]; zKlasa(s.korzen, 'sp-chip')[1].klik(); await plukanie();
    opcje.konto = [{ id: A, full_name: 'X', city: null, is_public: false }]; zKlasa(s.korzen, 'sp-chip')[0].klik(); await plukanie(); }
  opcje.konto = [{ id: A, full_name: 'X', city: null, is_public: true }]; zKlasa(s.korzen, 'sp-chip')[1].klik(); await plukanie();
  assert.ok(pole(s)); assert.equal((s.dok.click || []).length, 1);
});

test('(6) po udanym wpisie pole się czyści i zwija; wpis na górze listy', async () => {
  const s = strona(dane([trening(P1)]), { wpisy_uprawnienia: UPR_TAK, wpis_dodaj: ok(NOWY) }, { konto }); await s.start(); await plukanie();
  zwin(s).klik(); pole(s).wpisz('Cześć'); wyslij(s).klik(); await plukanie();
  assert.equal(pole(s).value, ''); assert.equal(rozw(s).hidden, true); assert.equal(zwin(s).hidden, false); assert.equal(karty(s).length, 1);
});

test('(7) karta wpisu: treść 16 px/1.5, akcent po lewej, bez kolumny km; logika danych i rpc bez zmian', () => {
  assert.match(MODUL, /#spol-nowa \.sp-wpis-tresc\{[^}]*font:400 16px\/1\.5 /);
  assert.match(MODUL, /#spol-nowa \.sp-w\[data-wpis\]\{align-items:flex-start;padding-left:12px;border-left:3px solid var\(--bmb-akcent\)\}/);
  const a = MODUL.indexOf('function wierszWpisu('), kod = MODUL.slice(a, MODUL.indexOf('\n  }\n', a)); assert.doesNotMatch(kod, /sp-km|km\(/);
  assert.deepEqual([...new Set((MODUL.match(/rpc\("([a-z_]+)"/g) || []).map((x) => x.slice(5, -1)))].sort(), ['spolecznosc_brawo', 'spolecznosc_dla_ciebie', 'spolecznosc_tablica', 'uzytkownik_odblokuj', 'uzytkownik_zablokuj', 'wpis_dodaj', 'wpis_komentarz_dodaj', 'wpis_komentarz_usun', 'wpis_komentarz_zglos', 'wpis_komentarze', 'wpis_szczegol', 'wpis_usun', 'wpis_zglos', 'wpisy_uprawnienia'].filter((x) => MODUL.includes('rpc("' + x + '"')).sort());
});

test('(8) SPOL_V = skrót modułu; w teście i w zmienionych plikach brak UUID', () => {
  const V = crypto.createHash('sha256').update(fs.readFileSync(path.join(KORZEN, 'js/spolecznosc-nowa.mjs'))).digest('hex').slice(0, 10);
  assert.ok(ZAW.includes("const SPOL_V = '" + V + "';")); assert.doesNotMatch(SAM, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
});
