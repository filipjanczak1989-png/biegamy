/* BLIZNA 508 (5.12.2026) — Wpisy, front (paczka D): pole „Wpis” na tablicy Społeczności, karta wpisu (klucz p:<id>) z brawem i menu ⋯ (zgłoś, zablokuj, usuń),
   zakładka Wpisy na profilu, „Zablokowane konta” w Ustawieniach, usunięcie martwego modułu postów (profile_posts, zapis do kubełka z przeglądarki).
   Kontrakt RPC czytany z migracji 20261250 i 20261251 (nic nie zgadujemy). Test statyczny + zachowanie w atrapie strony; bez git, bez refów i bez sieci. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MODUL = czytaj('js/spolecznosc-nowa.mjs'), PROFIL = czytaj('profil.html'), SB = czytaj('sb.js');
const M50 = czytaj('supabase/migrations/20261250_wpisy_dane_i_bezpieczenstwo.sql'), M51 = czytaj('supabase/migrations/20261251_wpisy_tablica_i_blokady.sql');
const SAM = czytaj('tests/blizna-508-wpisy-front.test.js');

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
    from: () => { const q = { select: () => q, eq: () => q, order: () => q, limit: () => Promise.resolve({ data: opcje.konto === undefined ? [{ id: A, full_name: 'Filip Testowy', city: 'Gdynia' }] : opcje.konto, error: null }) }; return q; },
  };
  return { win, korzen, dymki, wolania, rpc: (n) => wolania.filter((w) => w[0] === n), start: () => win.BM_SPOL.start(korzen, sb) };
}
const wpis = (id, dane = {}, h = 10) => Object.assign({ rodzaj: 'wpis', klucz: 'p:' + id, id: B, imie: 'Ola', miasto: 'Gdańsk', kiedy: iso(h), brawa: 0, moje: false, ja: false, tresc: 'Pierwszy wpis' }, dane);
const trening = (id, h = 9) => ({ rodzaj: 'trening', klucz: 't:' + id, id: B, imie: 'Ola', miasto: 'Gdańsk', kiedy: iso(h), typ: 'Spokojny', km: 5, brawa: 1, moje: false, ja: false, awatar: null });
const dane = (zd) => ({ zdarzenia: zd, dalej: null, dla_ciebie: [], tydzien: null });
const UPR_TAK = ok({ dni_treningowe: 3, wiek_konta_dni: 20, moze_tekst: true, moze_zdjecie: false }), UPR_NIE = ok({ dni_treningowe: 0, wiek_konta_dni: 2, moze_tekst: false, moze_zdjecie: false });
const pole = (s) => zKlasa(s.korzen, 'sp-wpis-pole')[0], wyslij = (s) => zKlasa(s.korzen, 'sp-wpis-wyslij')[0], karty = (s) => zKlasa(s.korzen, 'sp-w').filter((x) => x.getAttribute('data-wpis') === '1');
const op = (s, tekst) => zKlasa(s.korzen, 'sp-wpis-op').find((x) => x.textContent === tekst);

test('(1) kontrakt: każda funkcja rpc użyta we froncie istnieje w migracjach 20261250/20261251 z dokładnie tymi nazwami parametrów, a kody błędów mają zdania', () => {
  const SIG = [
    ['wpisy_uprawnienia()', M50, MODUL, /sb\.rpc\("wpisy_uprawnienia"\)/],
    ['wpis_dodaj(p_tresc text, p_zdjecie_sciezka text default null)', M50, MODUL, /rpc\("wpis_dodaj", \{ p_tresc: tresc \}\)/],
    ['wpis_zglos(p_wpis_id uuid, p_powod text)', M50, MODUL, /rpc\("wpis_zglos", \{ p_wpis_id: id, p_powod: powod \}\)/],
    ['uzytkownik_zablokuj(p_athlete_id uuid)', M50, MODUL, /rpc\("uzytkownik_zablokuj", \{ p_athlete_id: e\.id \}\)/],
    ['uzytkownik_odblokuj(p_athlete_id uuid)', M50, PROFIL, /rpc\('uzytkownik_odblokuj', \{ p_athlete_id: b\.id \}\)/],
    ['wpis_usun(p_wpis_id uuid)', M51, MODUL, /var arg = \{ p_wpis_id: id \}; if \(powod\) arg\.p_powod = powod;\n[^\n]*rpc\("wpis_usun", arg\)/],   /* blizna-531: p_powod tylko od moderatora (20261257) */
    ['wpis_usun(p_wpis_id uuid)', M51, PROFIL, /rpc\('wpis_usun', \{ p_wpis_id: w\.id \}\)/],
    ['wpisy_osoby(p_athlete_id uuid, p_limit integer default 20, p_przed timestamptz default null)', M51, PROFIL, /rpc\('wpisy_osoby', arg\)/],
    ['moje_blokady()', M51, PROFIL, /rpc\('moje_blokady'\)/],
  ];
  for (const [sygnatura, mig, kod, wywolanie] of SIG) {
    assert.ok(mig.includes('create or replace function public.' + sygnatura), 'migracja: ' + sygnatura);
    assert.match(kod, wywolanie, 'front woła ' + sygnatura.split('(')[0] + ' z parametrami z migracji');
  }
  assert.ok(PROFIL.includes('var arg = { p_athlete_id: _targetId, p_limit: 20 };') && PROFIL.includes('arg.p_przed = _wpisyDalej'), 'wpisy_osoby: strony po 20 po kursorze');
  for (const k of ['WPIS_NIEZALOGOWANY', 'WPIS_BRAK_KONTA', 'WPIS_TRESC_PUSTA', 'WPIS_TRESC_ZA_DLUGA', 'WPIS_ZA_MALO_TRENINGOW', 'WPIS_LIMIT_DOBOWY']) {
    assert.ok((M50 + M51).includes("'" + k + ':'), 'kod w migracji: ' + k); assert.ok(MODUL.includes(k + ':'), 'zdanie we froncie: ' + k);
  }
  for (const k of ['ZGLOSZENIE_BRAK_KONTA', 'ZGLOSZENIE_ZA_MALO_TRENINGOW', 'ZGLOSZENIE_NIE_ISTNIEJE', 'ZGLOSZENIE_WLASNY_WPIS', 'ZGLOSZENIE_JUZ_ISTNIEJE']) {
    assert.ok((M50 + M51).includes("'" + k + ':'), 'kod w migracji: ' + k); assert.ok(MODUL.includes(k + ':'), 'zdanie we froncie: ' + k);
  }
  assert.ok((M51).includes("'WPIS_USUN_BRAK:") && MODUL.includes('"WPIS_USUN_BRAK"'));
});

test('(2) pole „Wpis”: uprawnienia z bazy — bez moze_tekst jedno zdanie zamiast pola; z moze_tekst textarea, licznik i przycisk; limit 280 znaków', async () => {
  const nie = strona(dane([trening(P1)]), { wpisy_uprawnienia: UPR_NIE }); await nie.start(); await plukanie();
  assert.equal(pole(nie), undefined, 'bez uprawnień nie ma pola');
  const sekcja = zKlasa(nie.korzen, 'sp-wpis-box')[0];
  assert.equal(sekcja.hidden, false); assert.equal(sekcja.textContent, 'WpisWpisy odblokują się po Twoim pierwszym treningu.');
  assert.doesNotMatch(sekcja.textContent, /nie możesz|zabroniono|brak dostępu|odmow/i, 'bez oskarżenia');
  const brak = strona(dane([trening(P1)]), { wpisy_uprawnienia: blad('boom') }); await brak.start(); await plukanie();
  assert.equal(zKlasa(brak.korzen, 'sp-wpis-box')[0].hidden, true, 'błąd uprawnień: ani pola, ani zdania');
  assert.equal(zKlasa(brak.korzen, 'sp-w').length, 1, 'tablica działa mimo błędu uprawnień');

  const s = strona(dane([trening(P1)]), { wpisy_uprawnienia: UPR_TAK }); await s.start(); await plukanie();
  const p = pole(s), w = wyslij(s), licznik = zKlasa(s.korzen, 'sp-wpis-licznik')[0];
  assert.ok(p && w && licznik); assert.equal(w.disabled, true, 'pusty wpis: przycisk wyłączony'); assert.equal(licznik.textContent, '0/280');
  p.wpisz('   '); assert.equal(w.disabled, true, 'same spacje to wpis pusty');
  p.wpisz('Hej'); assert.equal(w.disabled, false); assert.equal(licznik.textContent, '3/280');
  p.wpisz('a'.repeat(300)); assert.equal(p.value.length, 280, 'pole przycina do 280'); assert.equal(licznik.textContent, '280/280');
  p.wpisz('😀'.repeat(281)); assert.equal(Array.from(p.value).length, 280, 'znaki spoza BMP liczone jak w bazie (znak, nie jednostka)');
  p.wpisz('😀'.repeat(150)); assert.equal(licznik.textContent, '150/280', 'licznik liczy znaki, nie jednostki'); assert.equal(w.disabled, false);
  assert.equal(w.textContent, 'Opublikuj');
  assert.equal(s.rpc('spolecznosc_tablica').length, 1); assert.equal(s.wolania[0][0], 'spolecznosc_tablica', 'kolejność rpc: najpierw tablica, potem uprawnienia');
  p.wpisz('zostaje'); zKlasa(s.korzen, 'sp-chip')[1].klik(); await plukanie();
  assert.equal(pole(s), p, 'odświeżenie listy nie przebudowuje pola'); assert.equal(pole(s).value, 'zostaje', 'pisany tekst nie ginie przy odświeżeniu');
});

test('(3) publikacja: jedno rpc wpis_dodaj z przyciętą treścią, karta od razu na górze tablicy (bez ponownego wczytania), pole czyszczone; drugi klik w trakcie pominięty', async () => {
  let pusc; const wolna = new Promise((r) => { pusc = r; });
  const s = strona(dane([trening(P1)]), { wpisy_uprawnienia: UPR_TAK, wpis_dodaj: () => wolna }); await s.start(); await plukanie();
  pole(s).wpisz('  Dzień dobry\nz nowej linii  '); const w = wyslij(s);
  w.klik(); w.klik(); await plukanie();
  assert.deepEqual(s.rpc('wpis_dodaj'), [['wpis_dodaj', { p_tresc: 'Dzień dobry\nz nowej linii' }]], 'jedno zapytanie, treść po trim, bez zdjęcia');
  assert.equal(w.textContent, 'Publikuję…'); assert.equal(w.disabled, true);
  pusc(ok(NOWY)); await plukanie();
  assert.equal(s.rpc('spolecznosc_tablica').length, 1, 'bez ponownego wczytania tablicy');
  const k = karty(s); assert.equal(k.length, 1);
  assert.equal(k[0].getAttribute('data-ja'), '1'); assert.equal(zKlasa(k[0], 'sp-wpis-tresc')[0].textContent, 'Dzień dobry\nz nowej linii');
  assert.equal(zKlasa(s.korzen, 'sp-w')[0], k[0], 'wpis jest pierwszą kartą na tablicy');
  assert.equal(pole(s).value, ''); assert.equal(w.textContent, 'Opublikuj'); assert.equal(w.disabled, true);
  assert.deepEqual(s.dymki, ['Wpis opublikowany.']);
  assert.equal(zKlasa(k[0], 'sp-menu').length, 1, 'własny wpis ma menu ⋯');
});

test('(4) błędy wpis_dodaj: komunikat po polsku dla każdego kodu z C1, tekst zostaje w polu; brak uprawnień zamienia pole na zdanie; sieć i nieznany błąd', async () => {
  const przypadki = [
    ['WPIS_LIMIT_DOBOWY: limit', 'Na dziś to już 10 wpisów. Wróć jutro.'], ['WPIS_TRESC_ZA_DLUGA: za długa', 'Wpis jest za długi. Mieści się 280 znaków.'],
    ['WPIS_TRESC_PUSTA: pusta', 'Wpis jest pusty. Napisz kilka słów.'], ['WPIS_NIEZALOGOWANY: brak sesji', 'Zaloguj się ponownie, żeby dodać wpis.'],
    ['WPIS_BRAK_KONTA: brak', 'Nie znaleźliśmy Twojego konta zawodnika.'], ['TypeError: Failed to fetch', 'Bez internetu. Wpis nie został opublikowany.'], ['cos innego', 'Nie udało się opublikować wpisu.'],
  ];
  for (const [kod, zdanie] of przypadki) {
    const s = strona(dane([]), { wpisy_uprawnienia: UPR_TAK, wpis_dodaj: blad(kod) }); await s.start(); await plukanie();
    pole(s).wpisz('Treść'); wyslij(s).klik(); await plukanie();
    assert.deepEqual(s.dymki, [zdanie], kod); assert.equal(pole(s).value, 'Treść', 'tekst nie ginie po błędzie'); assert.equal(wyslij(s).disabled, false); assert.equal(karty(s).length, 0);
  }
  const m = strona(dane([]), { wpisy_uprawnienia: UPR_TAK, wpis_dodaj: blad('WPIS_ZA_MALO_TRENINGOW: najpierw trening') }); await m.start(); await plukanie();
  pole(m).wpisz('x'); wyslij(m).klik(); await plukanie();
  assert.deepEqual(m.dymki, ['Wpisy odblokują się po Twoim pierwszym treningu.']); assert.equal(pole(m), undefined, 'pole zastąpione zdaniem'); assert.match(zKlasa(m.korzen, 'sp-wpis-box')[0].textContent, /po Twoim pierwszym treningu/);
  const bez = strona(dane([]), { wpisy_uprawnienia: UPR_TAK, wpis_dodaj: ok('to-nie-uuid') }); await bez.start(); await plukanie();
  pole(bez).wpisz('x'); wyslij(bez).klik(); await plukanie(); assert.deepEqual(bez.dymki, ['Nie udało się opublikować wpisu.']); assert.equal(karty(bez).length, 0);
  const wolne = strona(dane([]), { wpisy_uprawnienia: UPR_TAK, wpis_dodaj: () => Promise.reject(new Error('x')) }); await wolne.start(); await plukanie();
  pole(wolne).wpisz('x'); wyslij(wolne).klik(); await plukanie(); assert.deepEqual(wolne.dymki, ['Bez internetu. Wpis nie został opublikowany.']);
});

test('(5) karta cudzego wpisu: awatar i imię z linkiem do profilu, treść tylko jako tekst (pre-wrap), brawo jak przy treningu; kliknięcie karty nie otwiera szczegółu treningu', async () => {
  const zly = '<img src=x onerror=alert(1)>\nlinia 2 https://example.org';
  const s = strona(dane([wpis(P1, { tresc: zly, brawa: 2, moje: true }), trening(P2)]), { wpisy_uprawnienia: UPR_TAK, spolecznosc_brawo: ok({ moje: false, ile: 1 }) }); await s.start(); await plukanie();
  const k = karty(s)[0]; assert.ok(k);
  const t = zKlasa(k, 'sp-wpis-tresc')[0];
  assert.equal(t.textContent, zly, 'treść dosłownie jako tekst'); assert.equal(t.childNodes.length, 1); assert.equal(t.childNodes[0].nodeType, 3, 'jeden węzeł tekstowy, żadnych znaczników');
  assert.equal(wszystkie(k).filter((x) => x.tagName === 'IMG' && !/^assets\/ui\//.test(x.getAttribute('src') || '')).length, 0, 'z treści nie powstaje obraz (są tylko własne ikony)');
  assert.equal(wszystkie(k).filter((x) => x._html != null && x._html !== '').length, 0, 'żadnego innerHTML w karcie wpisu');
  assert.equal(wszystkie(k).filter((x) => x.tagName === 'A' && /^https?:/.test(x.getAttribute('href') || '')).length, 0, 'linki w treści nie są klikalne');
  const imie = zKlasa(k, 'sp-imie')[0]; assert.equal(imie.tagName, 'A'); assert.equal(imie.getAttribute('href'), 'profil.html?id=' + encodeURIComponent(B));
  assert.match(MODUL, /\.sp-wpis-tresc\{[^}]*white-space:pre-wrap/, 'nowe wiersze przez CSS');
  const b = zKlasa(k, 'sp-brawo')[0]; assert.equal(b.getAttribute('aria-pressed'), 'true'); b.klik(); await plukanie();
  assert.deepEqual(s.rpc('spolecznosc_brawo'), [['spolecznosc_brawo', { p_klucz: 'p:' + P1 }]], 'to samo rpc co przy treningu, klucz p:<id>');
  (k._ls.click || []).forEach((f) => f({ target: k })); assert.equal(s.win._szczegol || 0, 0, 'karta wpisu nie otwiera szczegółu');
  const kt = zKlasa(s.korzen, 'sp-w').find((x) => x.getAttribute('data-wpis') !== '1'); (kt._ls.click || []).forEach((f) => f({ target: kt })); assert.equal(s.win._szczegol, 1, 'trening dalej otwiera szczegół');
  assert.match(MODUL, /k\.slice\(0, 2\) === "t:"/, 'szczegół treningu tylko dla t:');
});

test('(6) menu cudzego wpisu: Zgłoś (powód → wpis_zglos), Zablokuj (potwierdzenie → uzytkownik_zablokuj, znikają wszystkie zdarzenia tej osoby); własny: tylko Usuń', async () => {
  const tablica = dane([wpis(P1, { id: B }, 11), trening(P2, 10), wpis(P3, { id: A, ja: true, imie: 'Ja' }, 9)]);
  const s = strona(tablica, { wpisy_uprawnienia: UPR_TAK, wpis_zglos: ok({ ok: true, ukryty: false }), uzytkownik_zablokuj: ok(true), wpis_usun: ok({ ok: true, zdjecie_sciezka: null }) });
  await s.start(); await plukanie();
  assert.equal(karty(s).length, 2); const cudza = karty(s)[0];
  zKlasa(cudza, 'sp-menu')[0].klik();
  assert.deepEqual(zKlasa(cudza, 'sp-wpis-op').map((x) => x.textContent), ['Zgłoś wpis', 'Zablokuj Ola', 'Anuluj'], 'cudzy wpis: zgłoś i zablokuj, nigdy usuń');
  op(s, 'Zgłoś wpis').klik(); assert.deepEqual(s.rpc('wpis_zglos'), [], 'najpierw wybór powodu');
  assert.deepEqual(zKlasa(cudza, 'sp-wpis-op').map((x) => x.textContent), ['Spam albo reklama', 'Obraza albo agresja', 'Nieodpowiednia treść', 'Ujawnia prywatne dane', 'Inny powód', 'Anuluj']);
  op(s, 'Obraza albo agresja').klik(); await plukanie();
  assert.deepEqual(s.rpc('wpis_zglos'), [['wpis_zglos', { p_wpis_id: P1, p_powod: 'obraza' }]]); assert.deepEqual(s.dymki, ['Dziękujemy. Zgłoszenie przyjęte.']); assert.equal(karty(s).length, 2, 'jedno zgłoszenie nie ukrywa wpisu');
  zKlasa(karty(s)[0], 'sp-menu')[0].klik(); op(s, 'Zablokuj Ola').klik();
  assert.deepEqual(s.rpc('uzytkownik_zablokuj'), [], 'najpierw potwierdzenie'); assert.match(zKlasa(s.korzen, 'sp-wpis-panel')[0].textContent, /Odblokujesz ją w Ustawieniach profilu/);
  op(s, 'Tak, zablokuj').klik(); await plukanie();
  assert.deepEqual(s.rpc('uzytkownik_zablokuj'), [['uzytkownik_zablokuj', { p_athlete_id: B }]]);
  assert.equal(zKlasa(s.korzen, 'sp-w').filter((x) => /Ola/.test(x.textContent)).length, 0, 'wpis i trening zablokowanej osoby znikają z widoku');
  assert.equal(karty(s).length, 1); assert.match(s.dymki[s.dymki.length - 1], /^Zablokowano\./);
  zKlasa(karty(s)[0], 'sp-menu')[0].klik();
  assert.deepEqual(zKlasa(karty(s)[0], 'sp-wpis-op').map((x) => x.textContent), ['Usuń wpis', 'Anuluj'], 'własny wpis: tylko usuń');
  op(s, 'Usuń wpis').klik(); assert.deepEqual(s.rpc('wpis_usun'), [], 'najpierw potwierdzenie'); op(s, 'Tak, usuń').klik(); await plukanie();
  assert.deepEqual(s.rpc('wpis_usun'), [['wpis_usun', { p_wpis_id: P3 }]]); assert.equal(karty(s).length, 0); assert.equal(s.dymki[s.dymki.length - 1], 'Wpis usunięty.');
});

test('(7) zgłoszenie, usunięcie i blokada: trzecie zgłoszenie (ukryty) zdejmuje kartę; kody błędów z migracji mają zdania; wpis już usunięty znika z widoku', async () => {
  const s = strona(dane([wpis(P1)]), { wpisy_uprawnienia: UPR_TAK, wpis_zglos: ok({ ok: true, ukryty: true }) }); await s.start(); await plukanie();
  zKlasa(karty(s)[0], 'sp-menu')[0].klik(); op(s, 'Zgłoś wpis').klik(); op(s, 'Spam albo reklama').klik(); await plukanie();
  assert.equal(karty(s).length, 0, 'ukryty przez moderację = znika z tablicy'); assert.deepEqual(s.dymki, ['Dziękujemy. Zgłoszenie przyjęte.']);
  const kody = [['ZGLOSZENIE_ZA_MALO_TRENINGOW: x', 'Zgłaszanie wpisów odblokuje się po Twoim pierwszym treningu.', 1], ['ZGLOSZENIE_JUZ_ISTNIEJE: x', 'Ten wpis już został przez Ciebie zgłoszony.', 1],
    ['ZGLOSZENIE_WLASNY_WPIS: x', 'Własnych wpisów nie zgłaszasz. Możesz je usunąć.', 1], ['ZGLOSZENIE_NIE_ISTNIEJE: x', 'Tego wpisu nie ma już na tablicy.', 0], ['ZGLOSZENIE_BRAK_KONTA: x', 'Nie znaleźliśmy Twojego konta zawodnika.', 1],
    ['TypeError: Failed to fetch', 'Bez internetu. Zgłoszenie nie zostało wysłane.', 1], ['dziwne', 'Nie udało się wysłać zgłoszenia.', 1]];
  for (const [msg, zdanie, zostaje] of kody) {
    const t = strona(dane([wpis(P1)]), { wpisy_uprawnienia: UPR_TAK, wpis_zglos: blad(msg) }); await t.start(); await plukanie();
    zKlasa(karty(t)[0], 'sp-menu')[0].klik(); op(t, 'Zgłoś wpis').klik(); op(t, 'Inny powód').klik(); await plukanie();
    assert.deepEqual(t.dymki, [zdanie], msg); assert.equal(karty(t).length, zostaje, msg);
  }
  const u = strona(dane([wpis(P1, { ja: true, id: A })]), { wpisy_uprawnienia: UPR_TAK, wpis_usun: blad('WPIS_USUN_BRAK: nie ma') }); await u.start(); await plukanie();
  zKlasa(karty(u)[0], 'sp-menu')[0].klik(); op(u, 'Usuń wpis').klik(); op(u, 'Tak, usuń').klik(); await plukanie();
  assert.equal(karty(u).length, 0); assert.deepEqual(u.dymki, ['Tego wpisu nie ma już na tablicy.']);
  const bl = strona(dane([wpis(P1)]), { wpisy_uprawnienia: UPR_TAK, uzytkownik_zablokuj: blad('BLOKADA_BRAK_KONTA: x') }); await bl.start(); await plukanie();
  zKlasa(karty(bl)[0], 'sp-menu')[0].klik(); op(bl, 'Zablokuj Ola').klik(); op(bl, 'Tak, zablokuj').klik(); await plukanie();
  assert.equal(karty(bl).length, 1, 'błąd blokady nie zdejmuje kart'); assert.deepEqual(bl.dymki, ['Nie udało się zablokować konta.']);
});

test('(8) klucz p: rozpoznawany wszędzie, gdzie rozpoznaje się t:, z:, u:, o: (lista braw w sb.js ×2), a szczegół treningu tylko dla t:', () => {
  const RE = SB.match(/\/\^\[[tzuop]+\]:\[0-9a-f\]\{8\}[^\n]*?\$\/i\.test\((?:info\.)?klucz\)/g) || [];
  assert.equal(RE.length, 2, 'dwa miejsca w sb.js: arkusz szczegółu (kluczBraw) i bmBrawaOsoby');
  for (const r of RE) assert.ok(r.startsWith('/^[tzuop]:'), 'klucz p: dopuszczony: ' + r.slice(0, 14));
  assert.doesNotMatch(SB, /\/\^\[tzuo\]:/, 'nigdzie stary kształt bez p');
  const wzor = new RegExp(RE[1].slice(1, RE[1].indexOf('/i.test')), 'i');
  assert.ok(wzor.test('p:' + P1) && wzor.test('t:' + P1) && wzor.test('o:' + A + ':2026-12-05') && !wzor.test('x:' + P1) && !wzor.test('p:nie-uuid'));
  assert.ok(MODUL.includes('var RODZAJE = ["trening", "zapis", "ukonczenie", "odznaki", "wpis"];'));
  assert.ok(/function idWpisu\(e\)/.test(MODUL) && /k\.slice\(0, 2\) === "p:" && RE_UUID\.test\(k\.slice\(2\)\)/.test(MODUL));
  assert.ok(MODUL.includes('if (co.rodzaj === "wpis") return "wpis";'), '„Dla Ciebie”: brawa za wpis mają opis');
});

test('(9) brawa za wpis w „Dla Ciebie”: dotknięcie otwiera listę osób (nie szczegół treningu)', async () => {
  const t = dane([]); t.dla_ciebie = [{ rodzaj: 'brawa', klucz: 'p:' + P1, kiedy: iso(11), ile: 2, osoby: [{ id: B, imie: 'Ola' }], co: { rodzaj: 'wpis', tresc: 'x' } }];
  const s = strona(t, { wpisy_uprawnienia: UPR_TAK }); let lista = null; s.win.bmBrawaOsoby = (k) => { lista = k; return Promise.resolve(true); };
  await s.start(); await plukanie();
  const b = zKlasa(s.korzen, 'sp-dla-b')[0]; assert.ok(b, 'wiersz braw za wpis'); assert.match(b.getAttribute('aria-label'), /brawa za wpis\./);
  b.klik(); await plukanie(); assert.equal(lista, 'p:' + P1); assert.equal(s.win._szczegol || 0, 0);
});

test('(10) zakres „Obserwowani”: wpis nie wchodzi na tablicę; bez id autora z tablicy autor z własnego wiersza konta; bez niego jedno ponowne wczytanie', async () => {
  const s = strona(dane([trening(P1)]), { wpisy_uprawnienia: UPR_TAK, wpis_dodaj: ok(NOWY) }); await s.start(); await plukanie();
  zKlasa(s.korzen, 'sp-chip')[1].klik(); await plukanie();
  pole(s).wpisz('x'); wyslij(s).klik(); await plukanie();
  assert.equal(karty(s).length, 0); assert.deepEqual(s.dymki, ['Wpis opublikowany. Zobaczysz go w widoku Wszyscy.']);
  const bez = strona(dane([trening(P1)]), { wpisy_uprawnienia: UPR_TAK, wpis_dodaj: ok(NOWY) }, { konto: [] }); await bez.start(); await plukanie();
  pole(bez).wpisz('x'); wyslij(bez).klik(); await plukanie(); assert.equal(bez.rpc('spolecznosc_tablica').length, 2, 'bez danych autora: ponowne wczytanie tablicy'); assert.deepEqual(bez.dymki, ['Wpis opublikowany.']);
  const dobre = strona(dane([trening(P1)]), { wpisy_uprawnienia: UPR_TAK, wpis_dodaj: ok(NOWY) }); await dobre.start(); await plukanie();
  pole(dobre).wpisz('x'); wyslij(dobre).klik(); await plukanie();
  const k = karty(dobre)[0]; assert.equal(zKlasa(k, 'sp-imie')[0].textContent, 'Filip', 'imię z własnego konta (pierwsze)'); assert.equal(zKlasa(k, 'sp-imie')[0].getAttribute('href'), 'profil.html');
});

test('(11) profil.html: zakładka Wpisy (wpisy_osoby po 20, „Pokaż starsze”, ukryte tylko u właściciela, Usuń), Zablokowane konta w Ustawieniach, treść tylko przez textContent', () => {
  const OD = PROFIL.indexOf('/* ── blizna-508: zakładka Wpisy'), DO = PROFIL.indexOf('/* blizna-500 (Profil B paczka 4)', OD);
  assert.ok(OD > 0 && DO > OD); const BLOK = PROFIL.slice(OD, DO);
  assert.doesNotMatch(BLOK, /innerHTML|insertAdjacentHTML|document\.write/, 'blok Wpisy bez innerHTML');
  assert.match(BLOK, /tresc\.textContent = String\(w\.tresc == null \? '' : w\.tresc\)/);
  assert.ok(BLOK.includes("' · ukryty przez moderację'") && BLOK.includes('w.ukryty === true'), 'oznaczenie ukrytych');
  assert.ok(BLOK.includes('if (_isOwnProfile && w.ja === true)'), 'Usuń tylko na własnym profilu i tylko przy wpisie oznaczonym przez bazę jako własny');
  assert.ok(BLOK.includes("wiecej.textContent = 'Pokaż starsze'") && BLOK.includes('typeof r.data.dalej'), 'strony po kursorze');
  assert.match(PROFIL, /\.pb-wpis-tresc\{[^}]*white-space:pre-wrap/);
  assert.ok(PROFIL.includes('id="ftab-wpisy"') && PROFIL.includes("setFeedFilter('wpisy')") && PROFIL.includes("if (f === 'wpisy') loadWpisy(false); else loadPosts();"));
  assert.ok(!PROFIL.includes('id="ftab-posts"') && !PROFIL.includes('id="ftab-all"'), 'stare zakładki Posty / Wszystko usunięte');
  const OB = PROFIL.indexOf('function _blokadyRysuj'), DB = PROFIL.indexOf('async function odblokujKonto'); assert.ok(OB > 0 && DB > OB);
  const BL = PROFIL.slice(OB, PROFIL.indexOf('\n}\n', DB));
  assert.doesNotMatch(BL, /innerHTML/); assert.match(BL, /n\.textContent = String\(b\.imie \|\| 'Zawodnik'\)/); assert.ok(BL.includes("'Nie masz zablokowanych kont.'") && BL.includes("o.textContent = 'Odblokuj'"));
  assert.ok(PROFIL.includes('<div class="st-label">Zablokowane konta</div>') && PROFIL.includes('id="grupa-blokady"') && PROFIL.includes('  wczytajBlokady();\n'), 'wiersz w Ustawieniach, ładowany przy ich otwarciu');
  assert.ok(PROFIL.includes("if (!_isOwnProfile) { g.style.display = 'none'; return; }"), 'tylko własny profil');
});

test('(11b) zakładka Wpisy na profilu w atrapie: strony po 20 po kursorze, ukryte widzi tylko właściciel, Usuń z potwierdzeniem, treść jako tekst', async () => {
  const OD = PROFIL.indexOf('var _wpisyLista = []'), DO = PROFIL.indexOf('/* blizna-500 (Profil B paczka 4)', OD);
  const kod = PROFIL.slice(OD, DO);
  function profil(wlasny, odpowiedzi, potwierdz = true) {
    const kontener = new El('div'); kontener.id = 'posts-container'; const wolania = [], dymki = [];
    const ctx = { document: { getElementById: (id) => (id === 'posts-container' ? kontener : null), createElement: (t) => new El(t), createTextNode: (t) => new Tekst(t) }, location: { href: '' }, Promise, Array, Math, Number, String, isNaN, Date,
      _targetId: A, _myId: wlasny ? A : null, _isOwnProfile: wlasny, _feedFilter: 'wpisy', showToast: (t) => dymki.push(t), potwierdz: async () => potwierdz, window: {},
      sb: { rpc: async (n, a) => { wolania.push([n, JSON.parse(JSON.stringify(a || {}))]); const o = odpowiedzi[n]; return typeof o === 'function' ? o(a) : o; } } };
    vm.runInNewContext(kod, ctx);
    return { kontener, wolania, dymki, ctx };
  }
  const w = (id, d = {}) => Object.assign({ id, klucz: 'p:' + id, tresc: 'Tekst ' + id.slice(0, 2), zdjecie_sciezka: null, kiedy: '2026-12-05T10:00:00Z', brawa: 0, moje: false, ja: true, ukryty: false, brawo_mozliwe: false }, d);
  const s = profil(true, { wpisy_osoby: async (a) => (a.p_przed ? ok({ wpisy: [w(P3)], dalej: null }) : ok({ wpisy: [w(P1, { tresc: '<b>x</b>\nlinia' }), w(P2, { ukryty: true })], dalej: '2026-12-05T09:00:00Z' })), wpis_usun: ok({ ok: true, zdjecie_sciezka: null }) });
  await ((s.ctx.loadWpisy)(false)); await plukanie();
  assert.deepEqual(s.wolania[0], ['wpisy_osoby', { p_athlete_id: A, p_limit: 20 }]);
  const karty0 = zKlasa(s.kontener, 'pb-wpis'); assert.equal(karty0.length, 2);
  assert.equal(zKlasa(karty0[0], 'pb-wpis-tresc')[0].textContent, '<b>x</b>\nlinia', 'treść jako tekst'); assert.equal(zKlasa(karty0[0], 'pb-wpis-tresc')[0].childNodes[0].nodeType, 3);
  assert.match(karty0[1].textContent, /ukryty przez moderację/); assert.doesNotMatch(karty0[0].textContent, /ukryty/);
  assert.equal(zKlasa(s.kontener, 'pb-wpis-usun').length, 2, 'własny profil: Usuń przy wpisach');
  const wiecej = zKlasa(s.kontener, 'pb-wpisy-wiecej')[0]; assert.equal(wiecej.textContent, 'Pokaż starsze'); wiecej.klik(); await plukanie();
  assert.deepEqual(s.wolania[1], ['wpisy_osoby', { p_athlete_id: A, p_limit: 20, p_przed: '2026-12-05T09:00:00Z' }]); assert.equal(zKlasa(s.kontener, 'pb-wpis').length, 3); assert.equal(zKlasa(s.kontener, 'pb-wpisy-wiecej').length, 0, 'koniec listy: bez przycisku');
  zKlasa(s.kontener, 'pb-wpis-usun')[0].klik(); await plukanie();
  assert.deepEqual(s.wolania[2], ['wpis_usun', { p_wpis_id: P1 }]); assert.equal(zKlasa(s.kontener, 'pb-wpis').length, 2); assert.deepEqual(s.dymki, ['Wpis usunięty']);
  const nie = profil(true, { wpis_usun: ok({}) }, false); nie.ctx.usunWpis({ id: P1 }); await plukanie(); assert.equal(nie.wolania.length, 0, 'bez potwierdzenia nic nie leci');
  const obcy = profil(false, { wpisy_osoby: ok({ wpisy: [w(P1, { ja: false })], dalej: null }) }); await obcy.ctx.loadWpisy(false); await plukanie();
  assert.equal(zKlasa(obcy.kontener, 'pb-wpis').length, 1); assert.equal(zKlasa(obcy.kontener, 'pb-wpis-usun').length, 0, 'cudzy profil: bez Usuń');
  const pusty = profil(false, { wpisy_osoby: ok({ wpisy: [], dalej: null }) }); await pusty.ctx.loadWpisy(false); await plukanie(); assert.equal(pusty.kontener.textContent, 'Brak wpisów.');
  const pustyMoj = profil(true, { wpisy_osoby: ok({ wpisy: [], dalej: null }) }); await pustyMoj.ctx.loadWpisy(false); await plukanie(); assert.match(pustyMoj.kontener.textContent, /Nie masz jeszcze wpisów\. Napisz pierwszy w Społeczności\./);
});

test('(12) martwy moduł postów usunięty: nic nie sięga do kubełka profile-posts ani tabeli profile_posts, brak submitPost/openAddPost/editPost/deletePost, brak wyboru zdjęcia we froncie Wpisów', () => {
  for (const p of ['profil.html', 'js/spolecznosc-nowa.mjs', 'sb.js', 'zawodnik.html', 'trener.html']) {
    const t = czytaj(p);
    assert.doesNotMatch(t, /from\(\s*['"`]profile-posts['"`]\s*\)/, p + ': żadnego dostępu do kubełka profile-posts');
    assert.doesNotMatch(t, /from\(\s*['"`]profile_posts['"`]\s*\)/, p + ': żadnego dostępu do tabeli profile_posts');
  }
  assert.doesNotMatch(PROFIL + MODUL, /submitPost|openAddPost|closeAddPost|previewPostImg|switchPostType|handleAddClick|editPost\(|deletePost\(|_postyWidoczne|add-post-btn|id="add-overlay"|post-img-input|_renderPostItem/, 'martwy kod postów');
  const wpisy = MODUL.slice(MODUL.indexOf('/* ── wpisy (blizna-508'), MODUL.indexOf('/* ── dane ──')) + PROFIL.slice(PROFIL.indexOf('/* ── blizna-508: zakładka Wpisy'), PROFIL.indexOf('/* blizna-500 (Profil B paczka 4)'));
  assert.ok(wpisy.length > 3000);
  assert.doesNotMatch(wpisy, /type="file"|accept=|\.files\b|getPublicUrl|\.upload\(|prepUpload|p_zdjecie_sciezka/, 'żadnego wyboru ani wysyłania zdjęć (paczka E)');
  const pola = [...wpisy.matchAll(/createElement\(["']input["']\)/g)];
  assert.ok(pola.length >= 1, 'pole powodu moderacji na profilu (blizna-532)');
  for (const m of pola) assert.match(wpisy.slice(m.index, m.index + 200), /setAttribute\(["']type["'], ["']text["']\)/, 'każde pole w Wpisach jest tekstowe (powód moderacji), żadnego pola pliku');
});

test('(13) SPOL_V = skrót js/spolecznosc-nowa.mjs; w pliku testu nie ma literałów uuid ani adresów e-mail', () => {
  const V = crypto.createHash('sha256').update(fs.readFileSync(path.join(KORZEN, 'js/spolecznosc-nowa.mjs'))).digest('hex').slice(0, 10);
  assert.ok(czytaj('zawodnik.html').includes("const SPOL_V = '" + V + "';"), 'zawodnik.html niesie skrót nowego modułu (test 424)');
  assert.doesNotMatch(SAM, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
  assert.doesNotMatch(SAM.replace(/[a-z0-9._-]+@[a-z0-9.-]+\.[a-z]{2,}/gi, 'X').length === SAM.length ? '' : 'jest', /jest/, 'żadnych adresów e-mail');
});
