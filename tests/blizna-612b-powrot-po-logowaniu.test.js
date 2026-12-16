/* BLIZNA 612b (15.12.2026): czeslaw-demo.html odsyłała trenera na login.html, a login.html po zalogowaniu prowadził
   zawsze do trener.html albo zawodnik.html. Demo nie ma linku w menu, więc po zalogowaniu nie dało się na nie wejść.
   Do tego każda odmowa na demo (brak sesji, nie trener, błąd zapytania) kończyła się tym samym cichym przekierowaniem.
   Naprawa: powrót po KLUCZU z białej listy (js/powrot-po-logowaniu.js), druga próba odczytu sesji, krok kodu dla konta
   z TOTP, komunikat na stronie zamiast cichego przekierowania. W adresie nigdy nie jedzie adres docelowy. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8');
const MODUL = czytaj('js/powrot-po-logowaniu.js');
const DEMO = czytaj('czeslaw-demo.html');
const LOGIN = czytaj('login.html');
const CSS = czytaj('css/czeslaw-demo.css');

function modul() { const g = { URLSearchParams, Object, String }; g.globalThis = g; vm.createContext(g); vm.runInContext(MODUL, g); return g.BM_POWROT; }

test('(1) tabela powrotów: jeden wpis, zamrożona, plik w repo i tego samego originu', () => {
  const P = modul();
  assert.deepStrictEqual(Object.entries(P.STRONY), [['czeslaw-demo', 'czeslaw-demo.html']]);
  assert.ok(Object.isFrozen(P.STRONY));
  for (const [k, plik] of Object.entries(P.STRONY)) {
    assert.match(k, /^[a-z0-9-]+$/, 'klucz bez znaków adresu');
    assert.match(plik, /^[a-z0-9-]+\.html$/, 'sam plik: bez ukośnika, schematu, parametrów');
    assert.ok(fs.existsSync(path.join(KORZEN, plik)), plik + ' istnieje');
  }
});

test('(2) plik(): tylko znany klucz daje plik; adresy, schematy i sztuczki dają null', () => {
  const P = modul();
  assert.strictEqual(P.plik('?powrot=czeslaw-demo'), 'czeslaw-demo.html');
  assert.strictEqual(P.plik('?mfa=1&powrot=czeslaw-demo'), 'czeslaw-demo.html');
  assert.strictEqual(P.plik('powrot=czeslaw-demo'), 'czeslaw-demo.html');
  for (const zly of ['', '?', '?powrot=', '?powrot=trener', '?powrot=czeslaw-demo.html', '?powrot=Czeslaw-Demo', '?powrot=czeslaw-demo%20', '?powrot=https://zly.example/', '?powrot=//zly.example', '?powrot=javascript:alert(1)',
    '?powrot=data:text/html,x', '?powrot=/czeslaw-demo.html', '?powrot=../czeslaw-demo', '?powrot=__proto__', '?powrot=constructor', '?powrot=toString', '?powrot=hasOwnProperty', '?powrot[]=czeslaw-demo', '?Powrot=czeslaw-demo', '?next=czeslaw-demo']) {
    assert.strictEqual(P.plik(zly), null, zly);
  }
  assert.strictEqual(P.plik('?powrot=zly&powrot=czeslaw-demo'), null, 'liczy się pierwszy parametr');
  assert.strictEqual(P.plik(null), null); assert.strictEqual(P.plik(undefined), null); assert.strictEqual(P.plik({}), null);
  assert.strictEqual(P.plik({ toString() { throw new Error('x'); } }), null, 'wyjątek przy czytaniu adresu = brak powrotu');
});

test('(3) adresLogowania(): stały adres z kluczem, nic z wejścia poza znanym kluczem', () => {
  const P = modul();
  assert.strictEqual(P.adresLogowania('czeslaw-demo'), 'login.html?powrot=czeslaw-demo');
  assert.strictEqual(P.adresLogowania('czeslaw-demo', true), 'login.html?mfa=1&powrot=czeslaw-demo');
  assert.strictEqual(P.adresLogowania('czeslaw-demo', 'tak'), 'login.html?powrot=czeslaw-demo', 'krok kodu tylko przy dokładnym true');
  assert.strictEqual(P.adresLogowania('https://zly.example'), 'login.html');
  assert.strictEqual(P.adresLogowania('__proto__', true), 'login.html?mfa=1');
  assert.strictEqual(P.adresLogowania(), 'login.html');
  for (const k of Object.keys(P.STRONY)) { assert.strictEqual(P.plik(new URL(P.adresLogowania(k), 'https://x.example/').search), P.STRONY[k], 'adres logowania wraca na swoją stronę'); assert.strictEqual(P.plik(new URL(P.adresLogowania(k, true), 'https://x.example/').search), P.STRONY[k]); }
});

test('(4) moduł: czysty, bez location, sieci i pamięci; nic z parametru nie trafia do adresu', () => {
  const kod = MODUL.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/location|fetch\(|localStorage|document\.|innerHTML|eval\(/.test(kod));
  assert.match(kod, /Object\.prototype\.hasOwnProperty\.call\(STRONY, k\)/, 'klucz sprawdzany własnością własną (nie __proto__)');
  assert.match(kod, /return k \? STRONY\[k\] : null;/, 'plik pochodzi z tabeli, nie z parametru');
  assert.match(kod, /g\.BM_POWROT = \{ STRONY: STRONY, plik: plik, adresLogowania: adresLogowania \};/);
});

test('(5) login.html: powrót w redirectUser po kroku kodu, przed rolą; tylko plik z tabeli', () => {
  assert.match(LOGIN, /<script src="js\/powrot-po-logowaniu\.js"><\/script>/);
  const i = LOGIN.indexOf('async function redirectUser(user) {'), j = LOGIN.indexOf('\n}\n', i);
  const f = LOGIN.slice(i, j);
  const iMfa = f.indexOf('await mfaZatrzymuje(user)'), iPow = f.indexOf('window.BM_POWROT.plik(window.location.search)'), iRola = f.indexOf("user.user_metadata?.role");
  assert.ok(iMfa > 0 && iPow > iMfa && iRola > iPow, 'kolejność: krok kodu, powrót, rola');
  assert.match(f, /const powrot = window\.BM_POWROT \? window\.BM_POWROT\.plik\(window\.location\.search\) : null;\n\s*if \(powrot\) \{ window\.location\.href = powrot; return; \}/);
  assert.strictEqual((LOGIN.match(/BM_POWROT/g) || []).length, 2, 'jedno miejsce użycia');
  const kod = LOGIN.slice(LOGIN.indexOf('// ── SUPABASE INIT'));
  assert.ok(!/location\.(href|replace|assign)\s*(=|\()\s*[^'"\s;]*(searchParams|URLSearchParams|get\()/.test(kod), 'żadnego przekierowania prosto z parametru');
  assert.ok(!/\.get\('(powrot|next|redirect|return|returnTo|url)'\)/.test(kod), 'login.html sam nie czyta parametru powrotu');
  for (const s of ['continueSession', 'naSukces: () => redirectUser(user)', 'redirectUser(data.user);']) assert.ok(LOGIN.includes(s), 'ścieżka przez redirectUser: ' + s);
  assert.match(LOGIN, /if \(new URLSearchParams\(location\.search\)\.get\('mfa'\) === '1'\) \{ window\._activeSession = session; redirectUser\(session\.user\); return; \}/, 'wejście z mfa=1 też kończy w redirectUser');
});

test('(6) demo: każda odmowa ma swój powód; przekierowania tylko przez adresLogowania', () => {
  assert.match(DEMO, /<script src="sb\.js"><\/script>\n<script src="js\/mfa\.mjs"><\/script>\n<script src="js\/powrot-po-logowaniu\.js"><\/script>/);
  const i = DEMO.indexOf('tylkoTrener().then('), f = DEMO.slice(i, DEMO.indexOf('});', i));
  assert.match(f, /if \(powod === 'trener' \|\| powod === 'tester'\) uruchom\(powod\);/);
  assert.match(f, /else if \(powod === 'brak-sesji'\) window\.location\.replace\(window\.BM_POWROT\.adresLogowania\('czeslaw-demo'\)\);/);
  assert.match(f, /else if \(powod === 'kod'\) window\.location\.replace\(window\.BM_POWROT\.adresLogowania\('czeslaw-demo', true\)\);/);
  assert.match(f, /else pokazKomunikat\(powod\);/);
  assert.strictEqual((DEMO.match(/location\.(replace|href|assign)/g) || []).length, 2, 'dwa przekierowania, oba na logowanie');
  assert.ok(!/location\.replace\('login\.html'\)/.test(DEMO), 'gołe przekierowanie bez powrotu zniknęło');
  assert.match(DEMO, /<div class="cz-komunikat" id="cz-komunikat" role="alert" hidden>/);
  assert.ok(DEMO.indexOf('id="cz-komunikat"') < DEMO.indexOf('class="cz-okno"'), 'komunikat poza sceną ukrytą do potwierdzenia trenera');
  assert.match(CSS, /\.cz-komunikat\[hidden\] \{ display: none; \}/);
  assert.match(CSS, /\.cz-komunikat-przycisk \{[^}]*min-height: 48px;/, 'cel dotyku');
  assert.ok(!/#[0-9a-f]{3,8}\b/i.test(CSS.split('\n').filter((l) => /cz-komunikat/.test(l)).join('\n')), 'komunikat na tokenach');
});

function bramka(o) {
  const i = DEMO.indexOf("  var KLUCZ_TRENERA"), j = DEMO.indexOf('tylkoTrener().then(');
  const f = DEMO.slice(i, j);
  const ls = { m: Object.assign({}, o.pamiec), getItem(k) { return k in this.m ? this.m[k] : null; }, setItem(k, v) { this.m[k] = String(v); }, removeItem(k) { delete this.m[k]; } };
  const licz = { sesja: 0, coaches: 0, czekanie: [], mfa: 0 };
  const sesje = o.sesje.slice();
  const sb = {
    auth: { getSession: async () => { licz.sesja++; const s = sesje.length > 1 ? sesje.shift() : sesje[0]; if (s === 'wyjatek') throw new Error('x'); return { data: { session: s } }; } },
    from: (t) => ({ select: () => ({ eq: (kol, id) => ({ maybeSingle: async () => { licz.coaches++; licz.tabela = t; licz.kol = kol; licz.id = id; if (o.coaches === 'wyjatek') throw new Error('sieć'); return o.coaches; } }) }) }),
  };
  const el = {}; const $ = (id) => (el[id] = el[id] || { id, hidden: true, atr: {}, textContent: '', addEventListener() {}, setAttribute(k, v) { this.atr[k] = v; } });
  const g = { sb, localStorage: ls, String, Promise, $, setTimeout: (fn, ms) => { licz.czekanie.push(ms); fn(); } };
  g.window = { BM_POWROT: modul() };
  if (o.mfa !== undefined) g.window.BM_MFA = { czyWymagaKodu: async () => { licz.mfa++; if (o.mfa === 'wyjatek') throw new Error('mfa'); return o.mfa; } };
  vm.createContext(g);
  vm.runInContext(f + '\nglobalThis.wynik = tylkoTrener(); globalThis.pokaz = pokazKomunikat; globalThis.KOM = KOMUNIKATY;', g);
  return { wynik: g.wynik, licz, ls, el, g };
}
const S = { user: { id: 'u1' } };

test('(7) bramka demo: sesja pusta przy starcie dostaje drugą próbę po 800 ms; dopiero potem brak-sesji', async () => {
  const a = bramka({ sesje: [null, S], coaches: { data: { id: 'u1' }, error: null } });
  assert.strictEqual(await a.wynik, 'trener', 'sesja odczytana za drugim razem wpuszcza');
  assert.strictEqual(a.licz.sesja, 2); assert.deepStrictEqual(a.licz.czekanie, [800]);
  const b = bramka({ sesje: [null], coaches: { data: { id: 'u1' }, error: null } });
  assert.strictEqual(await b.wynik, 'brak-sesji'); assert.strictEqual(b.licz.sesja, 2); assert.strictEqual(b.licz.coaches, 0, 'bez sesji nie pyta bazy');
  const c = bramka({ sesje: [S], coaches: { data: { id: 'u1' }, error: null } });
  assert.strictEqual(await c.wynik, 'trener'); assert.strictEqual(c.licz.sesja, 1); assert.deepStrictEqual(c.licz.czekanie, [], 'sesja od razu = bez czekania');
  assert.deepStrictEqual([c.licz.tabela, c.licz.kol, c.licz.id], ['coaches', 'id', 'u1']);
  const bezKonta = bramka({ sesje: [{ user: null }], coaches: { data: { id: 'u1' } } });
  assert.strictEqual(await bezKonta.wynik, 'brak-sesji', 'sesja bez konta'); assert.deepStrictEqual(bezKonta.licz.czekanie, [800], 'sesja bez konta liczy się jak pusta: druga próba');
  assert.strictEqual(await bramka({ sesje: ['wyjatek'], coaches: { data: { id: 'u1' } }, pamiec: { bm_czeslaw_trener: 'u1' } }).wynik, 'brak-sesji', 'bez sesji potwierdzenie z pamięci nie wpuszcza');
});

test('(8) bramka demo: nie-trener, blad, kod i trener to cztery różne wyniki', async () => {
  const nie = bramka({ sesje: [S], coaches: { data: null, error: null }, pamiec: { bm_czeslaw_trener: 'u1' }, mfa: { wymaga: true } });
  assert.strictEqual(await nie.wynik, 'nie-trener'); assert.strictEqual(nie.ls.m.bm_czeslaw_trener, undefined); assert.strictEqual(nie.licz.mfa, 0, 'nie-trener nie dochodzi do kroku kodu');
  assert.strictEqual(await bramka({ sesje: [S], coaches: { data: null, error: { message: 'x' } } }).wynik, 'blad');
  assert.strictEqual(await bramka({ sesje: [S], coaches: 'wyjatek' }).wynik, 'blad');
  assert.strictEqual(await bramka({ sesje: [S], coaches: { data: null, error: { message: 'x' } }, pamiec: { bm_czeslaw_trener: 'inny' } }).wynik, 'blad');
  assert.strictEqual(await bramka({ sesje: [S], coaches: { data: null, error: { message: 'x' } }, pamiec: { bm_czeslaw_trener: 'u1' } }).wynik, 'trener', 'plan B bez internetu');
  assert.strictEqual(await bramka({ sesje: [S], coaches: 'wyjatek', pamiec: { bm_czeslaw_trener: 'u1' } }).wynik, 'trener');
  const kod = bramka({ sesje: [S], coaches: { data: { id: 'u1' }, error: null }, mfa: { wymaga: true, factorId: 'f' } });
  assert.strictEqual(await kod.wynik, 'kod'); assert.strictEqual(kod.ls.m.bm_czeslaw_trener, 'u1');
  assert.strictEqual(await bramka({ sesje: [S], coaches: { data: { id: 'u1' }, error: null }, mfa: { wymaga: false } }).wynik, 'trener');
  assert.strictEqual(await bramka({ sesje: [S], coaches: { data: { id: 'u1' }, error: null } }).wynik, 'trener', 'bez modułu MFA jak dotąd');
  assert.strictEqual(await bramka({ sesje: [S], coaches: { data: { id: 'u1' }, error: null }, mfa: 'wyjatek' }).wynik, 'trener', 'baza potwierdziła trenera; wyjątek odczytu kroku kodu nie blokuje strony, tak jak w js/mfa.mjs (zamkiem jest baza w 611b)');
});

test('(9) komunikat: tekst przez textContent, właściwe przyciski, link logowania z powrotem', async () => {
  const a = bramka({ sesje: [S], coaches: { data: null, error: null } }); await a.wynik;
  a.g.pokaz('nie-trener');
  assert.strictEqual(a.el['cz-komunikat'].hidden, false); assert.strictEqual(a.el['cz-komunikat'].atr['data-powod'], 'nie-trener');
  assert.strictEqual(a.el['cz-komunikat-tytul'].textContent, 'To konto nie ma dostępu do stanowiska');
  assert.strictEqual(a.el['cz-komunikat-inne'].hidden, false); assert.strictEqual(a.el['cz-komunikat-ponow'].hidden, true);
  assert.strictEqual(a.el['cz-komunikat-inne'].atr.href, 'login.html?powrot=czeslaw-demo');
  a.g.pokaz('blad');
  assert.strictEqual(a.el['cz-komunikat-tytul'].textContent, 'Nie udało się sprawdzić konta');
  assert.strictEqual(a.el['cz-komunikat-inne'].hidden, true); assert.strictEqual(a.el['cz-komunikat-ponow'].hidden, false);
  assert.deepStrictEqual(Object.keys(a.g.KOM).sort(), ['blad', 'nie-trener']);
  for (const k of Object.values(a.g.KOM)) assert.ok(!/[—–]|AI\b/.test(k.tytul + k.tekst));
  assert.ok(!/innerHTML|insertAdjacentHTML/.test(DEMO));
  assert.strictEqual((DEMO.match(/classList\.remove\('cz-czeka'\)/g) || []).length, 1, 'scena odsłaniana tylko w uruchom()');
});

test('(10) nowy moduł dojeżdża na produkcję i nie wchodzi do precache; demo dalej bez linku w aplikacji', () => {
  assert.ok(!czytaj('sw.js').includes('powrot-po-logowaniu'), 'login.html nie jest w precache, moduł idzie z sieci');
  const deploy = czytaj('.github/workflows/deploy.yml');
  assert.ok(!/--exclude '\/js'|--exclude 'js\//.test(deploy), 'katalog js/ jest w artefakcie');
  for (const p of ['zawodnik.html', 'trener.html', 'index.html', 'profil.html']) assert.ok(!czytaj(p).includes('czeslaw-demo'), p);
  assert.ok(!MODUL.includes('\r') && !/[A-Za-z0-9._-]+@[A-Za-z0-9-]+\.[a-z]{2,}/.test(MODUL));
});
