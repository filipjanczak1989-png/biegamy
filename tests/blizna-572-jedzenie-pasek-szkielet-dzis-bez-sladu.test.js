// Blizna #572 (10.12.2026) — poprawki po telefonie Filipa (568/569/570):
//   (1) pasek Szukaj, Skanuj, Zdjęcie widać zawsze na karcie „Dzisiaj” (569 chowała go przy zwiniętym dzienniku); propozycja posiłku, biblioteka przepisów
//       i „Często jadane” stoją nad dziennikiem, nic istotnego nie czeka za rozwinięciem; dodany posiłek (każdym przyciskiem) otwiera dziennik;
//   (2) pierwsza klatka Jedzenia ma nowy układ: szkielet karty „Paliwo na dziś” o stałej wysokości i szkielet rzędu przepisów już w znacznikach,
//       zamiast ukrytych pustych pudełek, które skaczą po wczytaniu; plan albo przepisy jeszcze w drodze nie chowają szkieletu;
//   (3) „Dziś”, „Ostatni trening”: trening bez śladu trasy (bieżnia, wpis ręczny, zegarek bez GPS) dostaje szary napis zamiast pustego miejsca,
//       bez nowych zapytań do bazy;
//   (4) sw.js: nawigacja po HTML przez sieć z limitem, nutrition.html nie jest w precache (nie ma starej strony z pamięci po wdrożeniu).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { strona, czytaj, MODUL, TERAZ } = require('./_dzis-nowy-strona.js');

const KORZEN = path.join(__dirname, '..');
const NUT = fs.readFileSync(path.join(KORZEN, 'nutrition.html'), 'utf8').replace(/\r\n/g, '\n');
const SW = fs.readFileSync(path.join(KORZEN, 'sw.js'), 'utf8');
const wytnij = (od, doo) => { const a = NUT.indexOf(od), b = NUT.indexOf(doo, a); assert.ok(a >= 0 && b > a, od); return NUT.slice(a, b); };
const pozycja = (s) => { const x = NUT.indexOf(s); assert.ok(x >= 0, s); return x; };

const WSPOLNY = czytaj('s' + 'b.js');
const KOD_LINII = (() => { const a = WSPOLNY.indexOf('window._icuDekodujKsztalt = function (napis) {'), b = WSPOLNY.indexOf('\nwindow._icuTrasa = async function', a); assert.ok(a >= 0 && b > a); return WSPOLNY.slice(a, b); })();
const POPRAWNY = (() => { const zn = (v) => { let u = v < 0 ? ~(v << 1) : v << 1, x = ''; while (u >= 0x20) { x += String.fromCharCode((0x20 | (u & 0x1f)) + 63); u >>= 5; } return x + String.fromCharCode(u + 63); };
  let x = '', px = 0, py = 0; for (const [a, b] of [[0, 500], [300, 200], [600, 450], [1000, 300]]) { x += zn(a - px) + zn(b - py); px = a; py = b; } return x; })();
const UID1 = '11111111-2222-4333-8444-555555555555';
const wpisZegarka = (o) => ({ id: UID1, logged_at: new Date(TERAZ - 3 * 3600e3).toISOString(), training_type: 'Spokojny', distance_km: 8.2, duration: '44:00', pace: '5:22', heart_rate: 140,
  elevation_gain: 20, feel: null, external_source: 'intervals', external_id: 'i987654', comment: 'Morning Run', card_bg_url: null, ...o });
function zTrasa(o = {}) {
  const s = strona(Object.assign({ wpisy: [wpisZegarka(o.wpis)] }, o.strona || {})), trasy = [];
  new Function('window', KOD_LINII)(s.w);
  const stare = s.w.sb.from;
  s.w.sb.from = (t) => {
    if (t !== 'trasy') return stare(t);
    trasy.push(t);
    const odp = o.pyt || { data: null, error: null };
    const l = new Proxy({}, { get(_, k) { if (k === 'then') return (a, b) => Promise.resolve(odp).then(a, b); return () => l; } });
    return l;
  };
  s.trasy = trasy; return s;
}
const napis = (s) => { const mj = s.kafel('ostatni').querySelector('.dn-ost-miejsce'); const re = /<p class="dn-ost-brak">([^<]*)<\/p>/; const m = re.exec(mj ? mj.innerHTML : '') || re.exec(s.kafel('ostatni').innerHTML); return m ? m[1] : null; };   /* atrapa: węzeł .dn-ost-miejsce dostaje innerHTML po odpowiedzi, reszta kafla jest w innerHTML kafla */

test('(1) pasek dodawania: w znacznikach bez ukrycia, funkcja zależy tylko od karty „Dzisiaj”; propozycja, biblioteka i „Często jadane” pod paskiem dziennika (poza jego wnętrzem)', () => {
  assert.match(NUT, /<div class="fab-row" id="fab-row">/);
  const fn = wytnij('function odswiezPasekDodawania', '\nfunction przelaczDziennik');
  assert.doesNotMatch(fn, /aria-expanded|dz-zwij/, 'pasek nie zależy od dziennika');
  const dziennik = pozycja('id="dz-zwij"'), tresc = pozycja('id="dz-zwij-tresc"'), koniec = pozycja('<!-- blizna-572: Często jadane');
  for (const w of ['class="fridge-row ', 'id="przepisy-szukaj"', 'przepisySzukajWyslij', 'id="przepisy-wyniki"']) assert.ok(pozycja(w) > pozycja('id="paliwo-karta"') && pozycja(w) < dziennik, 'nad dziennikiem, pod kartą Paliwa: ' + w);
  for (const w of ['id="quick-add-wrap"', 'id="quick-add-list"']) assert.ok(pozycja(w) > tresc && pozycja(w) < pozycja('id="zgoda-trenera"'), 'Często jadane pod dziennikiem: ' + w);
  const wnetrze = NUT.slice(tresc, koniec);
  for (const id of ['date-bar', 'hero-kcal', 'meal-slots']) assert.ok(wnetrze.includes('id="' + id + '"'), 'dziennik zachowuje: ' + id);
  assert.ok(pozycja('id="zt-gl"') > pozycja('id="przepisy-wyniki"'), 'wiersz trenera stoi pod sekcją Przepisy');
  assert.ok(pozycja('onclick="exportCSV()"') > pozycja('id="dz-sw-historia"'), 'eksport CSV jest w Historii dziennika (od 577 w zwiniętym Dzienniku posiłków)');
  assert.ok(pozycja('id="tab-week"') < dziennik && pozycja('id="tab-ulubione"') < dziennik, 'zakładki Tydzień i Ulubione nad dziennikiem');
});

test('(2) dodany posiłek otwiera dziennik: wzrost liczby posiłków po pierwszym odczycie; pierwszy odczyt i usunięcie go nie otwierają', async () => {
  const kod = wytnij('async function loadTodayMeals', 'function updateViewDateUI');
  assert.match(NUT, /let _posilkiPierwszyOdczyt = false;/);
  const otwarcia = []; let dane = [];
  const q = () => { const o = { select: () => o, eq: () => o, gte: () => o, lte: () => o, order: () => Promise.resolve({ data: dane, error: null }) }; return o; };
  const ctx = vm.createContext({ sb: { from: q }, _athleteId: 'a', _viewDate: '2026-12-10', _mealsHasDataByDate: null, window: {}, console, renderDateBar() {}, updateViewDateUI() {}, ustawDziennik: (x) => otwarcia.push(x) });
  vm.runInContext('let _todayMeals = []; let _posilkiPierwszyOdczyt = false;\n' + kod + '\nthis.wczytaj = loadTodayMeals;', ctx);
  dane = [{ id: 1 }, { id: 2 }]; await ctx.wczytaj(); assert.deepEqual(otwarcia, [], 'pierwszy odczyt strony: dziennik zwinięty');
  dane = [{ id: 1 }, { id: 2 }, { id: 3 }]; await ctx.wczytaj(); assert.deepEqual(otwarcia, [true], 'dodany posiłek: dziennik się otwiera');
  dane = [{ id: 1 }]; await ctx.wczytaj(); assert.deepEqual(otwarcia, [true], 'usunięcie posiłku nie otwiera');
  dane = [{ id: 1 }]; await ctx.wczytaj(); assert.deepEqual(otwarcia, [true], 'odświeżenie bez zmiany nie otwiera');
});

test('(3) pierwsza klatka: szkielet karty paliwa i rzędu przepisów w znacznikach; plan lub przepisy w drodze nie chowają szkieletu; błąd i inny dzień go zdejmują', async () => {
  assert.match(NUT, /<div id="paliwo-karta" class="paliwo-karta paliwo-szkielet" aria-hidden="true"><\/div>/);
  assert.match(NUT, /<div id="przepisy-szukaj" class="przepisy-szukaj przepisy-szkielet" aria-hidden="true">/);
  assert.doesNotMatch(NUT, /id="paliwo-karta"[^>]*display:none/); assert.doesNotMatch(NUT, /id="przepisy-szukaj"[^>]*display:none/);
  assert.match(NUT, /\.paliwo-szkielet \{ min-height: 200px; \}/); assert.match(NUT, /\.przepisy-szkielet \{ min-height: 360px;/);
  const klasy = () => { const k = new Set(); return { add: (c) => k.add(c), remove: (c) => k.delete(c), contains: (c) => k.has(c) }; };
  const wez = (cl) => ({ style: { display: '' }, innerHTML: '', attrs: { 'aria-hidden': 'true' }, classList: Object.assign(klasy(), {}), removeAttribute(k) { delete this.attrs[k]; } });
  const karta = wez(), przep = wez(); karta.classList.add('paliwo-szkielet'); przep.classList.add('przepisy-szkielet');
  let dzis = true; const rysowania = [];
  const ctx = vm.createContext({ document: { getElementById: (id) => (id === 'paliwo-karta' ? karta : id === 'przepisy-szukaj' ? przep : null) }, isViewingToday: () => dzis, console, escapeHtml: (x) => x,
    przepisyRysuj: () => rysowania.push(1), BM_JEDZENIE_PALIWO: { grafikaPaliwa: () => null, paliwo: () => ({ kategoria: 'lekki', nazwa: 'Dzień lekki', tekst: 'x', wiersze: null, stopka: 's' }) } });
  ctx.window = ctx;
  vm.runInContext(wytnij('let _paliwoPlanProba', 'async function zaladujPaliwo') + '\nthis.odswiez = odswiezPaliwo; this.ustaw = (p, proba) => { _paliwoPlan = p; _paliwoPlanProba = proba; };', ctx);
  ctx.odswiez(); assert.equal(karta.style.display, '', 'plan w drodze: szkielet zostaje'); assert.equal(karta.innerHTML, ''); assert.equal(karta.classList.contains('paliwo-szkielet'), true); assert.equal(rysowania.length, 0);
  ctx.ustaw(null, true); ctx.odswiez(); assert.equal(karta.style.display, 'none', 'plan nieznany po próbie: karta zdjęta'); assert.equal(rysowania.length, 1);
  ctx.ustaw({ treningi: [], starty: [] }, true); ctx.odswiez(); assert.equal(karta.style.display, ''); assert.equal(karta.classList.contains('paliwo-szkielet'), false, 'po wczytaniu szkielet zdjęty'); assert.equal('aria-hidden' in karta.attrs, false);
  dzis = false; ctx.odswiez(); assert.equal(karta.style.display, 'none');
  dzis = true; ctx.ustaw(null, false); karta.style.display = ''; ctx.odswiez(); assert.equal(karta.style.display, '', 'dzień dziś i próba jeszcze trwa: bez ukrywania');
  const ladowanie = wytnij('async function zaladujPaliwo', '/* blizna-570');
  assert.match(ladowanie, /finally \{ _paliwoPlanProba = true; odswiezPaliwo\(\); \}/, 'próba kończy się zawsze, także po błędzie i braku wiersza zawodnika');
  const rp = wytnij('function przepisyRysuj()', 'function przepisyBiblioteka()');
  assert.match(rp, /!_przepisyGotowe \|\| !_libGotowe\) return/, 'do końca wczytywania obu źródeł stoi szkielet'); assert.match(rp, /sek\.classList\.remove\('przepisy-szkielet'\)/);
  assert.match(wytnij('async function zaladujPrzepisyReczne', 'function przepisPoId'), /finally \{ _przepisyGotowe = true; if \(typeof przepisyRysuj === 'function'\)/);
  assert.doesNotMatch(wytnij('async function zaladujPrzepisyReczne', 'function przepisPoId'), /style\.display = 'none';\n  try/, 'ładowanie nie chowa sekcji na starcie (to był skok)');
});

test('(4) „Ostatni trening” bez śladu trasy: napis „Bieżnia” przy bieżni, „Bez śladu trasy” przy reszcie; bez dystansu i przed odpowiedzią o kształt nic; bez nowych zapytań', async () => {
  const bieznia = zTrasa({ wpis: { external_source: null, external_id: null, external_type: 'VirtualRun' } }); bieznia.B.start(); await bieznia.doKonca();
  assert.equal(napis(bieznia), 'Bieżnia'); assert.equal(bieznia.trasy.length, 0, 'wpis bez zegarka: zero pytań o trasę');
  const reczny = zTrasa({ wpis: { external_source: null, external_id: null } }); reczny.B.start(); await reczny.doKonca(); assert.equal(napis(reczny), 'Bez śladu trasy');
  const zegarek = zTrasa({ pyt: { data: null, error: null } }); zegarek.B.start();
  assert.equal(napis(zegarek), null, 'zegarek: przed odpowiedzią o kształt nie udajemy braku śladu'); await zegarek.doKonca();
  assert.equal(napis(zegarek), 'Bez śladu trasy'); assert.equal(zegarek.trasy.length, 1, 'to samo jedno zapytanie co dotąd');
  const bieznZegarek = zTrasa({ wpis: { external_type: 'VirtualRun' }, pyt: { data: null, error: null } }); bieznZegarek.B.start(); await bieznZegarek.doKonca(); assert.equal(napis(bieznZegarek), 'Bieżnia');
  const blad = zTrasa({ pyt: { data: null, error: { message: 'TypeError: Failed to fetch' }, status: 0 } }); blad.B.start(); await blad.doKonca(); assert.equal(napis(blad), null, 'błąd sieci: nie wiemy, więc bez napisu');
  const zeSladem = zTrasa({ pyt: { data: { ksztalt: POPRAWNY }, error: null } }); zeSladem.B.start(); await zeSladem.doKonca(); assert.equal(napis(zeSladem), null, 'ślad jest: bez napisu');
  for (const km of [0, null]) { const s = zTrasa({ wpis: { external_source: null, external_id: null, distance_km: km, training_type: 'Wzmacniający' } }); s.B.start(); await s.doKonca(); assert.equal(napis(s), null, 'bez dystansu (siłowy): bez napisu, km=' + km); }
  assert.match(MODUL, /dn-ost-brak\{margin:10px 0 0;color:var\(--st-tekst2\);font:400 12px\/1\.35 'DM Sans',sans-serif\}/, 'szary, mały napis');
  assert.match(MODUL, /select\("id,logged_at,training_type,distance_km,duration,pace,heart_rate,elevation_gain,feel,external_source,external_id,comment,card_bg_url,external_type"\)/, 'to samo zapytanie o wpisy, jedna kolumna więcej (external_type); żadnego nowego zapytania');
  const zTypem = zTrasa({ wpis: { external_source: null, external_id: null, external_type: 'Run' } }); zTypem.B.start(); await zTypem.doKonca(); assert.equal(napis(zTypem), 'Bez śladu trasy', 'zwykły bieg bez GPS to nie bieżnia');
});

test('(5) sw.js: nawigacja po HTML przez sieć z limitem, nutrition.html poza precache; nowe pliki Jedzenia w precache', () => {
  assert.match(SW, /request\.mode === 'navigate'\) \{\s*event\.respondWith\(navigationHandler\(request\)\);/);
  assert.match(SW, /const LIMIT_NAWIGACJI_MS = 3000;/);
  const precache = SW.slice(SW.indexOf('const PRECACHE_URLS'), SW.indexOf('];', SW.indexOf('const PRECACHE_URLS')));
  assert.ok(!precache.includes("'/nutrition.html'"), 'HTML Jedzenia nie jest wypiekany w precache (zawsze z sieci, kopia tylko awaryjnie)');
  assert.ok(precache.includes('/js/jedzenie-paliwo.mjs'));
});
