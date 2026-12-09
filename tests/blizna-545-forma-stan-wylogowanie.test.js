/* BLIZNA 545 (Filip 8.12.2026): zapisany stan zakładki Forma (klucze `bm_forma_stan_<id konta>` w pamięci telefonu) to dane treningowe konta
   i znika razem z nim: przy wylogowaniu i przy usunięciu konta.
   Co zastałem: wylogowanie w aplikacji (zawodnik, profil, trener) i usunięcie konta czyszczą całą pamięć (`localStorage.clear()`), więc tam stan znikał.
   Zostawał po „Wyloguj” na banerze sesji (index.html, login.html), które pamięci nie czyszczą, oraz po zmianie konta bez wylogowania.
   Zasady, których pilnuje ten plik:
   1) `window.formaStanWyczysc()` usuwa wszystkie klucze stanu Formy i nic poza nimi; z identyfikatorem konta zostawia tylko zapis tego konta;
   2) zakładka przy każdym wejściu usuwa zapisy innych kont z tego telefonu, własny zostawia;
   3) KAŻDE miejsce z `sb.auth.signOut()` w stronach czyści stan Formy: całą pamięcią albo tą funkcją; nowe miejsce bez czyszczenia zatrzyma test;
   4) przedrostek klucza jest ten sam w module zakładki, w sb.js i w login.html. */
'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { zaladujSb } = require('./_srodowisko.js');

const KORZEN = path.join(__dirname, '..');
const SB = 'sb' + '.js';
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const PREFIKS = 'bm_forma_stan_';
/* pamięć telefonu z pełnym interfejsem (length, key, getItem, setItem, removeItem) */
const pamiec = (pocz, opcje) => { const d = Object.assign({}, pocz), o = opcje || {};
  return { d, get length() { return Object.keys(d).length; }, key: (i) => (Object.keys(d)[i] === undefined ? null : Object.keys(d)[i]), getItem: (k) => (k in d ? d[k] : null),
    setItem: (k, v) => { d[k] = String(v); }, removeItem: (k) => { if (o.psuje === k) throw new Error('blokada'); delete d[k]; } }; };
const INNE = { bm_dzis_migawka_A: '{}', bm_theme: 'ciemny', forma_v4_toggles_A: '{}', bm_forma_stanowisko: 'x', 'x_bm_forma_stan_A': 'x' };

test('(1) formaStanWyczysc: usuwa wszystkie klucze stanu Formy i nic poza nimi; z identyfikatorem zostawia zapis tego konta; zepsuta pamięć nie rzuca', () => {
  const w = zaladujSb().window;
  assert.equal(typeof w.formaStanWyczysc, 'function');
  let p = pamiec(Object.assign({ bm_forma_stan_A: '1', bm_forma_stan_B: '2', bm_forma_stan_: '3' }, INNE));
  assert.equal(w.formaStanWyczysc(undefined, p), 3); assert.deepEqual(Object.keys(p.d).sort(), Object.keys(INNE).sort(), 'inne klucze nietknięte');
  assert.equal(w.formaStanWyczysc(undefined, p), 0);
  p = pamiec(Object.assign({ bm_forma_stan_A: '1', bm_forma_stan_B: '2', bm_forma_stan_AB: '3' }, INNE));
  assert.equal(w.formaStanWyczysc('A', p), 2); assert.equal(p.d.bm_forma_stan_A, '1', 'zapis tego konta zostaje'); assert.equal('bm_forma_stan_B' in p.d, false); assert.equal('bm_forma_stan_AB' in p.d, false, 'podobny identyfikator to inne konto');
  for (const pusty of [null, '', 0]) { const q = pamiec({ bm_forma_stan_A: '1' }); assert.equal(w.formaStanWyczysc(pusty, q), 1, 'bez identyfikatora czyści wszystko: ' + String(pusty)); }
  p = pamiec({ bm_forma_stan_A: '1', bm_forma_stan_B: '2', bm_forma_stan_C: '3' }, { psuje: 'bm_forma_stan_B' });
  assert.equal(w.formaStanWyczysc(undefined, p), 2, 'blokada jednego klucza nie zatrzymuje reszty'); assert.deepEqual(Object.keys(p.d), ['bm_forma_stan_B']);
  for (const zla of [{}, { length: 2 }, { get length() { throw new Error('x'); } }]) assert.equal(w.formaStanWyczysc(undefined, zla), 0);
  /* bez podanej pamięci bierze pamięć strony */
  const strona = pamiec({ bm_forma_stan_A: '1', bm_theme: 'x' }), stara = w.localStorage;
  try { w.localStorage = strona; assert.equal(w.formaStanWyczysc(), 1); assert.deepEqual(Object.keys(strona.d), ['bm_theme']); } finally { w.localStorage = stara; }
});

test('(2) zakładka przy wejściu usuwa zapisy innych kont, własny zostawia i odświeża; bez funkcji czyszczenia działa jak dotąd', async () => {
  const w = zaladujSb().window;
  const swiat = (zFunkcja) => { const g = vm.createContext({ document: null, navigator: { onLine: true }, console, formaStanWyczysc: zFunkcja ? (id, p) => w.formaStanWyczysc(id, p) : undefined });
    vm.runInContext(czytaj('js/forma-zakladka.mjs'), g, { filename: 'js/forma-zakladka.mjs' }); return g.BM_FORMA_ZAKLADKA; };
  const doc = { getElementById: () => null, createElement: () => ({}), createTextNode: () => ({}) };
  const okres = (km, n) => ({ od: '2026-12-07', treningi: n, liczba: n, km, czas_s: null, inne_liczba: 0, inne_km: 0 });
  const odp = { dzis: '2026-12-08', tydzien: okres(18, 2), poprzedni_tydzien: okres(40, 4), miesiac: okres(60, 6), rok: okres(2000, 200), calosc: okres(3000, 300), tygodnie: [], miesiace: [], lata: [] };
  const wejscie = (p, id) => ({ doc, athleteId: id, pamiec: p, teraz: Date.UTC(2026, 11, 8, 6, 40), strefa: () => 'Neutralna',
    sb: { rpc: () => Promise.resolve({ data: odp, error: null }) }, forma: () => Promise.resolve({ ctl: 50, atl: 55, tsb: -5, ctl30: 44, logow: 30, bezCzasu: 0, wykres: true, tygodnie: [{ trimp: 100 }], zegarek: null }) });
  const p = pamiec(Object.assign({ bm_forma_stan_INNE: '{"kiedy":"2026-12-01T10:00:00.000Z","w":{}}', bm_forma_stan_A: 'stary zapis' }, INNE));
  assert.equal(await swiat(true).zaladuj(wejscie(p, 'A')), 'ok');
  assert.equal('bm_forma_stan_INNE' in p.d, false, 'zapis innego konta znika przy wejściu'); assert.equal(JSON.parse(p.d.bm_forma_stan_A).kiedy, '2026-12-08T06:40:00.000Z', 'własny zapis odświeżony');
  for (const k of Object.keys(INNE)) assert.equal(p.d[k], INNE[k], 'nietknięty: ' + k);
  /* drugie konto na tym samym telefonie: po jego wejściu nie ma już zapisu pierwszego */
  assert.equal(await swiat(true).zaladuj(wejscie(p, 'B')), 'ok'); assert.deepEqual(Object.keys(p.d).filter((k) => k.indexOf(PREFIKS) === 0), ['bm_forma_stan_B']);
  /* bez identyfikatora konta nic nie jest kasowane; bez funkcji (strona bez sb.js) zakładka się nie wywraca */
  const q = pamiec({ bm_forma_stan_INNE: 'x' });
  assert.equal(await swiat(false).zaladuj(wejscie(q, 'A')), 'ok'); assert.equal(q.d.bm_forma_stan_INNE, 'x');
  const rzuca = vm.createContext({ document: null, navigator: { onLine: true }, console, formaStanWyczysc: () => { throw new Error('x'); } });
  vm.runInContext(czytaj('js/forma-zakladka.mjs'), rzuca); assert.equal(await rzuca.BM_FORMA_ZAKLADKA.zaladuj(wejscie(pamiec({}), 'A')), 'ok', 'błąd czyszczenia nie zrywa zakładki');
  assert.equal(czytaj('js/forma-zakladka.mjs').split('try { if (id && g.formaStanWyczysc) g.formaStanWyczysc(id, o.pamiec); } catch (e) {}').length, 2);
});

test('(3) każde miejsce z sb.auth.signOut() czyści stan Formy: całą pamięcią albo funkcją; miejsc jest dokładnie sześć', () => {
  const strony = fs.readdirSync(KORZEN).filter((f) => /\.html$/.test(f)).concat(fs.readdirSync(path.join(KORZEN, 'js')).filter((f) => /\.(js|mjs)$/.test(f)).map((f) => 'js/' + f)).concat([SB]);
  const miejsca = [];
  for (const p of strony) { const t = czytaj(p); for (const m of t.matchAll(/sb\.auth\.signOut\(\)/g)) miejsca.push({ p, dalej: t.slice(m.index, m.index + 420) }); }
  assert.deepEqual(miejsca.map((x) => x.p).sort(), ['index.html', 'login.html', 'profil.html', 'profil.html', 'trener.html', 'zawodnik.html'], 'nowe miejsce wylogowania: dopisz czyszczenie stanu Formy i tę listę');
  const CALA = /^sb\.auth\.signOut\(\); \} catch\(e\) \{\}\n?(\s*try \{ DzisOffline\.wyczysc\(\); \} catch\(e\) \{\}[^\n]*\n)?\s*localStorage\.clear\(\);/;
  for (const x of miejsca) {
    if (x.p === 'index.html') assert.match(x.dalej, /^sb\.auth\.signOut\(\);\n {2}try \{ window\.formaStanWyczysc\(\); \} catch \(e\) \{\}/, 'index.html: baner sesji');
    else if (x.p === 'login.html') assert.match(x.dalej, /^sb\.auth\.signOut\(\);\n {2}\/\*[^\n]*\*\/\n {2}try \{ Object\.keys\(localStorage\)\.filter\(\(k\) => k\.indexOf\('bm_forma_stan_'\) === 0\)\.forEach\(\(k\) => localStorage\.removeItem\(k\)\); \} catch \(e\) \{\}/, 'login.html: baner sesji');
    else assert.match(x.dalej, CALA, x.p + ': wylogowanie czyści całą pamięć zaraz po signOut');
  }
  /* usunięcie konta: po udanym usunięciu wylogowanie i cała pamięć, przed przekierowaniem */
  const profil = czytaj('profil.html'), a = profil.indexOf('async function confirmDeleteAccount() {'), usun = profil.slice(a, profil.indexOf('\n}\n', a));
  assert.match(usun, /try \{ await sb\.auth\.signOut\(\); \} catch\(e\) \{\}\n\s*localStorage\.clear\(\); sessionStorage\.clear\(\);\n\s*window\.location\.href = 'index\.html\?deleted=1';/);
  assert.ok(czytaj('index.html').includes('<script src="sb.js"></script>'), 'index.html ma funkcję z sb.js'); assert.ok(!/<script[^>]*src="sb\.js/.test(czytaj('login.html')), 'login.html nie ładuje sb.js, więc czyści sama');
});

test('(4) login.html: linia czyszczenia usuwa klucze stanu Formy i tylko je; przedrostek ten sam w trzech miejscach', () => {
  const login = czytaj('login.html'), m = /\n {2}(try \{ Object\.keys\(localStorage\)[^\n]*\} catch \(e\) \{\})\n/.exec(login);
  assert.ok(m, 'linia czyszczenia w login.html');
  const d = Object.assign({ bm_forma_stan_A: '1', bm_forma_stan_B: '2' }, INNE), ls = Object.create({ removeItem(k) { delete this[k]; } }); Object.assign(ls, d);
  vm.runInNewContext(m[1], { localStorage: ls });
  assert.deepEqual(Object.keys(ls).sort(), Object.keys(INNE).sort());
  vm.runInNewContext(m[1], { localStorage: null });   /* brak pamięci (tryb prywatny) nie rzuca */
  const modul = vm.createContext({ document: null, console }); vm.runInContext(czytaj('js/forma-zakladka.mjs'), modul);
  assert.equal(modul.BM_FORMA_ZAKLADKA.KLUCZ, PREFIKS);
  assert.equal(czytaj(SB).split("const PREFIKS = 'bm_forma_stan_';").length, 2); assert.equal(login.split("'bm_forma_stan_'").length, 2);
  const t = czytaj('tests/blizna-545-forma-stan-wylogowanie.test.js');
  assert.doesNotMatch(t, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i); assert.doesNotMatch(t, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
});
