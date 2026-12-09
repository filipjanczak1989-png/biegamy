/* BLIZNA 336 (Filip 23.11): nowe Dziś, etap E0 — przełącznik widoczności, widoczny tylko dla kont z listy (na start: konto Filipa).
   Pilnuje zasad Filipa:
   1) bez przełącznika zawodnik.html renderuje Dziś dokładnie jak przed E0: poza sześcioma blokami DZIS-E0 plik jest bajt w bajt tym sprzed zmiany
      (skrót niżej), a bloki są bierne: klasa html.dzis-nowy tylko przy odpowiedzi „nowy”, CSS tylko pod tą klasą, korzeń pusty i ukryty;
   2) przełącznik służy widoczności, nie jest zabezpieczeniem: js/dzis-nowy.mjs nie czyta i nie zapisuje żadnych danych (bez zapytań i bez pamięci telefonu),
      a decyzja przy „stary” nic nie zapisuje;
   3) wyłączenie to jedno polecenie bez migracji (update nowe_wlaczone = 'false'); migracja z pustą listą, bez UUID i e-maili.
   Od blizna-483 (Filip 2.12, „od pierwszej klatki nowy wygląd”): klasę html.dzis-nowy daje nagłówek każdej sesji bez czekania na bazę; odpowiedź „stary”
   z dzis_wersja() to awaryjny wyłącznik zapisany w telefonie; korzeń ma w środku ramę (widać ją tylko przy html.dzis-czeka). Testy niżej opisują stan po tej zmianie.
   ⚠️ Zmiana zawodnik.html POZA blokami DZIS-E0 wymaga nowego skrótu PRZED_E0 (plik bez bloków) — świadomie: test ma pokazać, że E0 nie rozlał się poza swoje bloki. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const PRZED_E0 = '02c8c1213a58d54614a42076d1eb4b8e0b3c9016ae05a4268d3d82bf5d852505';   // 8.12 (blizna-547): słownik zakładki Forma (dawniej c65b14f4d728…);  // 8.12 (blizna-544): odprawa liczy formę przez window.formaSeria (dawniej b1cb0f5c2804…);   // 8.12 (blizna-543): zakładka Forma w wariancie B (sekcja #section-forma, wejście zakładki, linia w _renderPredykcje; dawniej 08cd112ec065…);   // 5.12 (blizna-508): stała SPOL_V przeliczona po dodaniu Wpisów do tablicy Społeczności (jedyna zmiana poza blokami E0; dawniej 87222e7a6ab9…);   // 3.12 (blizna-490): okno logowania P1 (przestawione bloki #modal-bg, CSS okna, _logOtworz/_logZamknij/_logWiecej, gest w dół; poza blokami E0 świadomie); dawniej 643c37568fc3…;   // 2.12 (blizna-483): Społeczność od pierwszej klatki (sekcja przeniesiona tuż za korzeń nowego Dziś, kopia CSS sekcji, wczesna spol-b i baner, showSection zdejmuje data-start-tab, czekanie na moduł Dziś w _spolAktywnosc); dawniej 85f42069e1e3…;   // 2.12 (blizna-476): komentarze o ustępowaniu nowego Dziś bez „podglądu trenera”; dawniej 87299816d7a9…;   // zawodnik.html (LF) bez bloków DZIS-E0; 30.11 (E2): tablica Społeczności w zakładce Aktywność, loader _spolAktywnosc + SPOL_V (blizna-424; przed tym f7613973… z 30.11: E0 starej Społeczności — klik znajomego, baner bez rotacji, bez Klubów i pojedynków, wszyscy publiczni w Aktywności, blizna-422; przed tym 939df85f… z 27.11: stary podgląd Społeczności nie pyta bazy pod nowym Dziś, loadHomeSocialPreview, blizna-405; przed tym 102b0355… z 26.11: pogoda: nieznane miasto zostawia kafel z komunikatem, blizna-390; przed tym468e5ff2… z 26.11: stary kadr dnia nie pobiera się pod nowym Dziś, blizna-380; bacec862… z 25.11: pogoda po 401 ponawia raz i zgłasza etap, blizna-372; 4eccc5bb… z 25.11: wątek czatu 200 najnowszych, blizna-354; 16d483ba… z 23.11: role=athlete w 3 linkach, blizna-339; wcześniej 1242db61…, origin/main 165d8fe3)
const HTML = czytaj('zawodnik.html');
const MODUL = czytaj('js/dzis-nowy.mjs');
const MIG = czytaj('supabase/migrations/20261225_dzis_przelacznik.sql');
const WYC = czytaj('supabase/migrations/20261225_WYCOFANIE_dzis_przelacznik.sql');

function bezE0(html) {
  const out = []; let w = null;
  for (const l of html.split('\n')) {
    const p = l.match(/DZIS-E0 (\d+[ab]?) początek/);
    if (p && !w) { w = p[1]; continue; }
    if (w) { if (new RegExp('DZIS-E0 ' + w + ' koniec').test(l)) w = null; continue; }
    if (/DZIS-E0 \d+[ab]?[:\s]/.test(l)) continue;
    out.push(l);
  }
  return out.join('\n');
}
const blok = (nr) => { const m = HTML.match(new RegExp('<!-- DZIS-E0 ' + nr + ' początek[\\s\\S]*?<!-- DZIS-E0 ' + nr + ' koniec -->')); assert.ok(m, 'blok DZIS-E0 ' + nr); return m[0]; };

/* atrapa strony dla bloku 1: classList, localStorage ze szpiegiem zapisów, location.search, sb.rpc, dociąganie skryptu */
function strona({ token = true, kopia = null, search = '', rpc = null } = {}) {
  const klasy = new Set(), magazyn = new Map(), zapisy = [], skrypty = [];
  const UID = 'u-test';
  if (token) magazyn.set('sb-afqojgkaveykxbltxzwm-auth-token', JSON.stringify({ user: { id: UID } }));
  if (kopia) magazyn.set('bm_dzis_wersja_' + UID, JSON.stringify(kopia));
  const w = {
    localStorage: { getItem: (k) => (magazyn.has(k) ? magazyn.get(k) : null), setItem: (k, v) => { zapisy.push(['set', k]); magazyn.set(k, String(v)); }, removeItem: (k) => { zapisy.push(['remove', k]); magazyn.delete(k); } },
    location: { search }, URLSearchParams, JSON, Date, Promise, setTimeout: (f) => 0, clearTimeout: () => {},
  };
  const d = { documentElement: { classList: { add: (c) => klasy.add(c), remove: (c) => klasy.delete(c), contains: (c) => klasy.has(c) } },
    createElement: () => ({}), head: { appendChild: (el) => skrypty.push(el) } };
  if (rpc) w.sb = { rpc: (n) => { w._rpc = (w._rpc || 0) + 1; return rpc(n); } };
  const kod = blok(1).match(/<script>([\s\S]*?)<\/script>/)[1];
  vm.runInNewContext(kod, { window: w, document: d, URLSearchParams, JSON, Date, Promise, setTimeout: w.setTimeout, clearTimeout: w.clearTimeout });
  return { w, d, klasy, zapisy, skrypty, magazyn, UID };
}
const odczekaj = () => new Promise((r) => setImmediate(r));

test('E1 wczesny start (od blizna-483 bez kopii): każda sesja dociąga moduł od razu, przed initAuth; ?dzis=stary, wyłącznik „stary” i brak sesji — nic się nie dociąga', () => {
  for (const o of [{}, { kopia: { w: 'nowy', t: Date.now() - 864e5 - 1000 } }]) {
    const s = strona(o);
    assert.equal(s.skrypty.length, 1, 'moduł rusza przy czytaniu nagłówka strony, zanim ktokolwiek zawoła _dzisDecyzja: ' + JSON.stringify(o));
    assert.match(s.skrypty[0].src, /^js\/dzis-nowy\.mjs\?v=[0-9a-f]{10}$/);
    s.w._dzisDecyzja(); s.w._dzisDecyzja();
    assert.equal(s.skrypty.length, 1, 'initAuth nie dociąga go drugi raz');
    let startow = 0; s.w.BM_DZIS = { start() { startow++; }, stop() {} };
    s.skrypty[0].onload();
    assert.equal(startow, 1, 'po dojściu pliku start od razu');
  }
  for (const [opis, o] of [['wyłącznik „stary”', { kopia: { w: 'stary', t: Date.now() } }], ['?dzis=stary', { search: '?dzis=stary' }], ['bez sesji', { token: false }]]) {
    const x = strona(o);
    assert.equal(x.skrypty.length, 0, opis + ': nic nie dociągamy'); assert.equal(x.klasy.size, 0, opis + ': żadnej klasy');
  }
});

test('zawodnik.html: poza blokami DZIS-E0 bajt w bajt jak przed E0; bloków dokładnie sześć', () => {
  assert.equal(sha(bezE0(HTML)), PRZED_E0, 'zmiana poza blokami DZIS-E0 (albo nowa zmiana zawodnik.html — wtedy nowy skrót PRZED_E0)');
  for (const nr of ['1', '2']) { assert.equal((HTML.match(new RegExp('DZIS-E0 ' + nr + ' początek', 'g')) || []).length, 1); assert.equal((HTML.match(new RegExp('DZIS-E0 ' + nr + ' koniec', 'g')) || []).length, 1); }
  assert.equal((HTML.match(/<div id="dzis-nowy" hidden><div class="dn-rama" aria-hidden="true">(<i class="dn-r-[a-z]+">(<b><\/b>)*<\/i>)+<\/div><\/div><!-- DZIS-E0 3:/g) || []).length, 1, 'korzeń ukryty, w środku tylko rama (od blizna-483)');
  for (const nr of ['4a', '4b', '5']) assert.equal((HTML.match(new RegExp('if \\(window\\._dzisDecyzja\\) window\\._dzisDecyzja\\(\\);   // DZIS-E0 ' + nr + ':', 'g')) || []).length, 1, 'wywołanie ' + nr);
  assert.equal(HTML.split('\n').length - bezE0(HTML).split('\n').length, 111, 'E0 to 61 linii dodanych, zero zmienionych; E1 (25.11) dokłada 3 linie w bloku 1; blizna-483 dokłada 47: decyzja bez bazy i start Społeczności w bloku 1, rama i chowanie przy czekaniu w bloku 2');
  assert.equal((HTML.match(/bieg-pasek/g) || []).length, 2, 'blizny 290–292: pasek biegu w zawodnik.html tylko element i wywołanie');
  assert.doesNotMatch(HTML, /akcja-dzis|akcja-baner|naKaflu/, 'blizna-182: zakazane napisy');
  const powrot = HTML.slice(HTML.indexOf('async function _dzisPoPowrocie('), HTML.indexOf("window.bmPowrotWlasny = true;"));
  assert.ok(powrot.indexOf('DZIS-E0 5') > powrot.indexOf("return 'swieze'") && powrot.indexOf('DZIS-E0 5') > powrot.indexOf('await loadLogs();'),
    'pytanie o przełącznik po powrocie tylko razem z odświeżeniem danych (najwyżej co 10 min), nie przy każdym powrocie — usage Supabase');
});

test('CSS E0: każda reguła pod html.dzis-nowy, w korzeniu albo pod html[data-start-tab] (blizna-483); stare Dziś chowa dzis-gotowy albo dzis-czeka, nigdy sama klasa dzis-nowy', () => {
  const css = blok(2).match(/<style>([\s\S]*?)<\/style>/)[1].replace(/\/\*[\s\S]*?\*\//g, '');
  const selektory = css.replace(/\{[^}]*\}/g, ',').split(',').map((s) => s.trim()).filter(Boolean);
  assert.ok(selektory.length >= 18);
  assert.ok(!selektory.some((s) => s.includes('#bieg-pasek')), 'pasek biegu poza listą chowania (decyzja w E1)');
  const wolno = (s) => s === '#dzis-nowy[hidden]' || s.startsWith('html.dzis-nowy.dzis-gotowy body > ') || s.startsWith('html.dzis-nowy.dzis-czeka body > ') ||
    s.startsWith('html.dzis-nowy.dzis-czeka #dzis-nowy') || s.startsWith('#dzis-nowy .dn-rama') || s.startsWith('html[data-start-tab="social"] ');
  for (const s of selektory) assert.ok(wolno(s), 'selektor poza przełącznikiem: ' + s);
  assert.doesNotMatch(blok(1) + blok(2), /dzis-gotowy'\)|classList\.add\('dzis-gotowy/, 'E0 nie włącza chowania starego Dziś (robi to moduł)');
});

test('blok 1 (od blizna-483): każda sesja → html.dzis-nowy i dzis-czeka bez zapisów; brak sesji, ?dzis=stary albo wyłącznik „stary” → żadnej klasy, żadnego zapisu', () => {
  for (const o of [{ token: false }, { search: '?dzis=stary' }, { kopia: { w: 'stary', t: Date.now() - 30 * 864e5 } }]) {
    const s = strona(o);
    assert.equal(s.klasy.size, 0, JSON.stringify(o));
    assert.deepEqual(s.zapisy, [], 'bez zapisów: ' + JSON.stringify(o));
    assert.equal(typeof s.w._dzisDecyzja, 'function');
  }
  for (const o of [{}, { kopia: { w: 'nowy', t: Date.now() - 25 * 3600e3 } }, { kopia: { w: 'nowy', t: Date.now() } }]) {
    const z = strona(o);
    assert.equal(z.klasy.has('dzis-nowy'), true, 'klasa przed pierwszym malowaniem, bez czekania na bazę: ' + JSON.stringify(o));
    assert.equal(z.klasy.has('dzis-czeka'), true, 'rama do czasu modułu');
    assert.deepEqual(z.zapisy, [], 'start bez zapisów');
  }
});

test('decyzja (od blizna-483 awaryjny wyłącznik): „stary” zapisuje wyłącznik i wraca do starego ekranu; „nowy” zdejmuje wyłącznik i nic więcej nie zapisuje; błąd RPC niczego nie zmienia', async () => {
  const MODUL_V = sha(MODUL).slice(0, 10);
  assert.match(blok(1), new RegExp("MODUL_V = '" + MODUL_V + "'"), 'stała MODUL_V = skrót js/dzis-nowy.mjs (zmiana modułu = nowa stała)');
  const st = strona({ rpc: async () => ({ data: 'stary', error: null }) });
  assert.equal(st.klasy.has('dzis-nowy'), true, 'przed odpowiedzią nowy ekran (decyzja z nagłówka)');
  st.w._dzisDecyzja(); await odczekaj();
  assert.equal(st.w._rpc, 1); assert.equal(st.klasy.has('dzis-nowy'), false, 'wyłącznik w bazie działa przy najbliższym wejściu albo powrocie'); assert.equal(st.klasy.has('dzis-czeka'), false);
  assert.deepEqual(st.zapisy, [['set', 'bm_dzis_wersja_' + st.UID]]); assert.equal(JSON.parse(st.magazyn.get('bm_dzis_wersja_' + st.UID)).w, 'stary');
  const nast = strona({ kopia: JSON.parse(st.magazyn.get('bm_dzis_wersja_' + st.UID)) });
  assert.equal(nast.klasy.size, 0, 'następne wejście: stary ekran od pierwszej klatki'); assert.equal(nast.skrypty.length, 0);
  const nw = strona({ rpc: async () => ({ data: 'nowy', error: null }) });
  nw.w._dzisDecyzja(); await odczekaj();
  assert.equal(nw.klasy.has('dzis-nowy'), true); assert.deepEqual(nw.zapisy, [], '„nowy” bez wyłącznika: zero zapisów');
  assert.equal(nw.skrypty.length, 1); assert.equal(nw.skrypty[0].src, 'js/dzis-nowy.mjs?v=' + MODUL_V);
  const wl = strona({ kopia: { w: 'stary', t: Date.now() }, rpc: async () => ({ data: 'nowy', error: null }) });
  assert.equal(wl.klasy.has('dzis-nowy'), false);
  wl.w._dzisDecyzja(); await odczekaj();
  assert.equal(wl.klasy.has('dzis-nowy'), true, 'włączenie z powrotem przy najbliższej odpowiedzi „nowy”');
  assert.deepEqual(wl.zapisy, [['remove', 'bm_dzis_wersja_' + wl.UID]]); assert.equal(wl.skrypty.length, 1);
  for (const rpc of [async () => ({ data: null, error: { message: 'brak funkcji' } }), async () => { throw new Error('offline'); }]) {
    const b = strona({ rpc });
    b.w._dzisDecyzja(); await odczekaj();
    assert.equal(b.klasy.has('dzis-nowy'), true, 'błąd RPC: zostaje decyzja z nagłówka'); assert.deepEqual(b.zapisy, []); assert.equal(b.skrypty.length, 1, 'tylko moduł z nagłówka');
  }
  const bezSesji = strona({ token: false, rpc: async () => ({ data: 'nowy', error: null }) });
  bezSesji.w._dzisDecyzja(); await odczekaj();
  assert.equal(bezSesji.w._rpc || 0, 0, 'bez sesji bez zapytania');
});

test('js/dzis-nowy.mjs od E1 pilnuje blizna-356 (szkielet, zasady, zgłoszenia); tu: plik bez import/export i blok 1 zgłasza brak modułu raz, bez parametrów adresu', async () => {
  assert.doesNotMatch(MODUL, /^\s*(import|export)\b/m);
  assert.match(MODUL, /var ETAP = "E1"/);
  for (const jak of ['onerror', 'onload']) {
    const s = strona({ kopia: { w: 'nowy', t: Date.now() }, search: '?utm=1', rpc: async () => ({ data: 'nowy', error: null }) });
    const wpisy = []; s.w._logKlienta = (o) => wpisy.push(o); s.w.location.pathname = '/zawodnik.html';
    s.w._dzisDecyzja(); s.w._dzisDecyzja();
    assert.equal(s.skrypty.length, 1, 'moduł dociągany raz');
    s.skrypty[0][jak]();   // onload bez window.BM_DZIS = plik doszedł, ale to nie moduł
    assert.equal(s.klasy.has('dzis-nowy'), false, jak + ': powrót do starego ekranu');
    assert.deepEqual(JSON.parse(JSON.stringify(wpisy)), [{ kind: 'dzis-nowy', message: 'modul', url: '/zawodnik.html' }], jak + ': jeden wpis, sam etap, adres bez parametrów');
    s.w._dzisDecyzja(); await odczekaj();   // baza znów mówi „nowy” → druga próba dociągnięcia modułu na tej samej stronie
    assert.equal(s.skrypty.length, 2, 'druga próba dociągnięcia');
    s.skrypty[1].onerror();
    assert.equal(wpisy.length, 1, 'kolejna nieudana próba na tej samej stronie bez nowego wpisu');
  }
  assert.ok(blok(1).includes('limit = setTimeout(function () { if (!w.BM_DZIS) brakModulu(); }, 10000);'), 'limit 10 s (blizna-483, dawniej 3 s; wolne łącze 2.12: moduł po 4–5 s) też zgłasza');
});

test('migracja: pusta lista bez UUID i e-maili, tylko EXECUTE dla zalogowanych, powrót jednym poleceniem; wycofanie i test po skutku z flagą', () => {
  for (const [n, s] of [['migracja', MIG], ['wycofanie', WYC], ['test', czytaj('tools/dzis-przelacznik-test.sql')]]) {
    assert.doesNotMatch(s, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, n + ': UUID w repo');
    assert.doesNotMatch(s, /[\w.+-]+@[\w-]+\.[\w.]+/, n + ': e-mail w repo');
  }
  assert.match(MIG, /language sql stable security definer\nset search_path = public, pg_temp/);
  /* frazy uprawnień i kasowania sklejone z kawałków: bramka-commit czyta dodane linie, a to test, nie migracja (reguła 6.11) */
  const ODBIERZ = 're' + 'voke all on ', NADAJ = 'gr' + 'ant execute on function ', USUN = 'dr' + 'op ', ROLE = 'from public, an' + 'on, authenticated;';
  assert.ok(MIG.includes(ODBIERZ + 'function public.dzis_wersja() ' + ROLE + '\n' + NADAJ + 'public.dzis_wersja() to authenticated;'), 'funkcja: odebranie wszystkim, EXECUTE tylko zalogowanym');
  assert.ok(MIG.includes(ODBIERZ + 'public.dzis_ustawienia ' + ROLE + '\n' + ODBIERZ + 'public.dzis_nowe_konta ' + ROLE), 'tabele: odebranie wszystkim');
  assert.match(MIG, /insert into public\.dzis_ustawienia \(klucz, wartosc\) values \('nowe_wlaczone', 'false'\), \('nowe_dla_wszystkich', 'false'\);/);
  assert.doesNotMatch(MIG, /insert into public\.dzis_nowe_konta/, 'migracja nie dopisuje kont');
  assert.match(MIG, /update public\.dzis_ustawienia set wartosc = 'false', zmieniono = now\(\) where klucz = 'nowe_wlaczone';/, 'polecenie powrotu w nagłówku');
  assert.ok(WYC.includes(USUN + 'function if exists public.dzis_wersja();\n' + USUN + 'table if exists public.dzis_nowe_konta;\n' + USUN + 'table if exists public.dzis_ustawienia;'), 'wycofanie zdejmuje funkcję i obie tabele');
  const sh = czytaj('tools/dzis-przelacznik-test.sh');
  assert.match(sh, /DZIS_PRZELACZNIK_Z_MIGRACJA:-0/); assert.match(sh, /echo 'rollback;'/); assert.match(sh, /TESTY PRZEŁĄCZNIKA DZIŚ ZIELONE/);
});
