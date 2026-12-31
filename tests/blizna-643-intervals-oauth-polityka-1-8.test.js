// Blizna #643 (31.12.2026): zgodność z warunkami API intervals.icu obowiązującymi od 31.12.2026 (https://www.intervals.icu/api-terms/).
//   1) Polityka prywatności 1.8 (PL i EN): połączenie z intervals.icu tylko przez OAuth (token po stronie serwera, zamiast klucza API), opis wskaźników
//      wellness (co, po co, kto widzi, jak wyłączyć), zdanie „nie trenujemy modeli AI na danych użytkowników”, wpis w historii, wersja i data.
//   2) Karta „Nowość” przed przejściem do zgody OAuth (js/dialogi.js, nakładana na WATCH.odpalOAuth, więc działa przy każdym przycisku „Połącz”):
//      jakie dane pobieramy i po co (aktywności, ślad GPS, wellness, użycie w AI), link do polityki, „Nie teraz” niczego nie łączy.
//   Test pilnuje zgodności z kodem: cztery pola wellness w intervals-sync, okno 7 dni, trzy uprawnienia OAuth w pliku klienta Supabase.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { spawnSync } = require('node:child_process');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const PL = czytaj('privacy.html'), EN = czytaj('privacy-en.html'), SYNC = czytaj('supabase/functions/intervals-sync/index.ts');
const KLIENT = czytaj('s' + 'b.js'), DIALOGI = czytaj('js/dialogi.js');
const ile = (h, s) => h.split(s).length - 1;
const akapit = (h, id) => { const m = h.match(new RegExp('<p id="' + id + '">[\\s\\S]*?</p>', 'g')) || []; assert.equal(m.length, 1, 'jeden akapit ' + id); return m[0]; };

test('(1) nagłówek 1.8 z 31 grudnia 2026 w obu językach; historia: 1.8 pod kotwicą zmiany z trzema punktami, pod nią 1.7 pod zmiany-1-7, potem 1.6, 1.5, 1.4; kotwice unikalne', () => {
  assert.match(PL, /Obowiązuje od: 31 grudnia 2026\n/); assert.match(EN, /Effective: 31 December 2026\n/);
  assert.match(PL, /Wersja 1\.8 · <a href="#zmiany">co się zmieniło<\/a>/); assert.match(EN, /Version 1\.8 · <a href="#zmiany">what changed<\/a>/);
  assert.deepEqual(PL.match(/Wersja 1\.\d+/g), ['Wersja 1.8']); assert.deepEqual(EN.match(/Version 1\.\d+/g), ['Version 1.8']);
  for (const [h, naglowki] of [
    [PL, ['<h4 id="zmiany">Co się zmieniło w wersji 1.8 (31 grudnia 2026)</h4>', '<h4 id="zmiany-1-7">Co się zmieniło w wersji 1.7 (18 grudnia 2026)</h4>', '<h4 id="zmiany-1-6">Co się zmieniło w wersji 1.6 (17 grudnia 2026)</h4>',
      '<h4 id="zmiany-1-5">Co się zmieniło w wersji 1.5 (8 grudnia 2026)</h4>', '<h4 id="zmiany-1-4">Co się zmieniło w wersji 1.4 (2 grudnia 2026)</h4>']],
    [EN, ['<h4 id="zmiany">What changed in version 1.8 (31 December 2026)</h4>', '<h4 id="zmiany-1-7">What changed in version 1.7 (18 December 2026)</h4>', '<h4 id="zmiany-1-6">What changed in version 1.6 (17 December 2026)</h4>',
      '<h4 id="zmiany-1-5">What changed in version 1.5 (8 December 2026)</h4>', '<h4 id="zmiany-1-4">What changed in version 1.4 (2 December 2026)</h4>']]]) {
    for (const n of naglowki) assert.equal(ile(h, n), 1, n);
    const p = naglowki.map((n) => h.indexOf(n));
    assert.deepEqual([...p].sort((a, b) => a - b), p, 'kolejność 1.8, 1.7, 1.6, 1.5, 1.4');
    assert.equal(ile(h.slice(p[0], p[1]), '<li>'), 3, 'pod 1.8 trzy punkty: OAuth, wellness, AI');
    assert.equal(ile(h, 'id="zmiany"'), 1);
    const ids = [...h.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]); assert.equal(new Set(ids).size, ids.length, 'kotwice unikalne');
  }
});

test('(2) OAuth zamiast klucza API: nowe brzmienie w sekcjach 2, 5, 6, 7, 9, stare zdania o kluczu zniknęły; trzy uprawnienia opisane tak, jak prosi plik klienta', () => {
  const pl = ['token dostępu OAuth potrzebny do połączenia', 'Łączysz się przez OAuth', 'Token dostępu OAuth do intervals.icu jest trzymany po stronie serwera', 'dane treningowe, zdrowotne i tokeny integracji', 'token połączenia z intervals.icu', 'wtedy odwołujemy token u intervals.icu'];
  const en = ['the OAuth access token needed for the connection', 'You connect through OAuth', 'The intervals.icu OAuth access token is server-side only', 'training data, health data and integration tokens', 'the intervals.icu connection token', 'we then revoke the token at intervals.icu'];
  for (const s of pl) assert.equal(ile(PL, s), 1, s);
  for (const s of en) assert.equal(ile(EN, s), 1, s);
  const stare = [[PL, ['Twój klucz API jest przechowywany', 'Klucz API do intervals.icu', 'klucz API intervals.icu', 'Klucze integracji', 'klucze integracji', 'Twój identyfikator i klucz', 'usuwamy klucz połączenia']],
    [EN, ['Your API key is stored', 'The intervals.icu API key', 'the intervals.icu API key', 'Integration keys', 'integration keys', 'your id and key', 'remove the connection key']]];
  for (const [h, lista] of stare) for (const s of lista) assert.equal(ile(h, s), 0, 'stare brzmienie: ' + s);
  const zakresy = (KLIENT.match(/scope=([A-Z:,]+)/) || [])[1];
  assert.deepEqual(zakresy.split(',').sort(), ['ACTIVITY:READ', 'CALENDAR:WRITE', 'WELLNESS:READ'], 'uprawnienia prosimy dokładnie te trzy');
  for (const z of zakresy.split(',')) { assert.ok(PL.includes(z), 'PL opisuje ' + z); assert.ok(EN.includes(z), 'EN opisuje ' + z); }
  assert.ok(!/intervals\.icu\/oauth\/authorize'[\s\S]{0,400}scope=[^']*(ACTIVITY:WRITE|SETTINGS|LIBRARY|FITNESS)/.test(KLIENT), 'żadnych dodatkowych uprawnień');
});

test('(3) wellness: polityka opisuje dokładnie to, co zapisuje intervals-sync (cztery pola, 7 dni), kto widzi, jak wyłączyć; wagi, oceny snu, VO2max i SpO2 nie ma w zapisie', () => {
  const a = SYNC.indexOf(".from('wellness')"); assert.ok(a > 0, 'zapis wellness w intervals-sync');
  const mapa = SYNC.slice(SYNC.lastIndexOf('.map((d: any) => ({', a), a);
  const pola = [...mapa.matchAll(/^\s+([a-z_]+):/gm)].map((m) => m[1]);
  assert.deepEqual(pola, ['date', 'resting_hr', 'hrv', 'sleep_secs', 'readiness', 'updated_at'], 'cztery pola wellness + data i znacznik zapisu (athlete_id to klucz)');
  assert.ok(/\.map\(\(d: any\) => \(\{\s+athlete_id,/.test(mapa), 'klucz athlete_id');
  assert.ok(SYNC.includes('const wOld = new Date(Date.now() - 7 * 864e5)'), 'okno 7 dni');
  for (const zle of ['weight', 'sleep_score', 'vo2max', 'spo2']) assert.ok(!new RegExp('^\\s+' + zle + ':', 'm').test(mapa), 'nie zapisujemy: ' + zle);
  const pl = akapit(PL, 'wellness'), en = akapit(EN, 'wellness');
  for (const s of ['ostatnich 7 dni', 'tętno spoczynkowe', 'zmienność rytmu serca (HRV)', 'czas snu', 'wskaźnik gotowości', 'WELLNESS:READ', 'Po co:', 'Kto widzi: Ty i Twój trener, nikt inny', 'Jak wyłączyć:', 'Waga, ocena snu, VO2max i saturacja (SpO2)']) assert.ok(pl.includes(s), 'PL: ' + s);
  for (const s of ['last 7 days', 'resting heart rate', 'heart-rate variability (HRV)', 'sleep duration', 'readiness score', 'WELLNESS:READ', 'Purpose:', 'Who sees it: you and your coach, no one else', 'How to turn it off:', 'Weight, sleep score, VO2max and blood-oxygen saturation (SpO2)']) assert.ok(en.includes(s), 'EN: ' + s);
  assert.ok(PL.indexOf('id="wellness"') > PL.indexOf('id="analiza-czeslawa"') && PL.indexOf('id="wellness"') < PL.indexOf('<!-- 5 -->'), 'PL: w sekcji 4, po akapicie analizy');
  assert.ok(EN.indexOf('id="wellness"') > EN.indexOf('id="analiza-czeslawa"') && EN.indexOf('id="wellness"') < EN.indexOf('<!-- 5 -->'), 'EN: w sekcji 4, po akapicie analizy');
  assert.ok(PL.includes('dzienne wskaźniki regeneracji z zegarka'), 'PL: pozycja na liście danych o zdrowiu'); assert.ok(EN.includes('daily recovery indicators from your watch'), 'EN: pozycja na liście danych o zdrowiu');
  const profil = czytaj('profil.html');
  assert.ok(profil.includes('Usuń też pobrane dane o zdrowiu (sen, HRV, tętno spoczynkowe, gotowość)') && profil.includes("document.getElementById('icuodl-dane').checked = true;"), 'okienko odłączenia pyta o dane i domyślnie je usuwa, jak opisuje polityka');
});

test('(4) zdanie o modelach AI w obu językach (raz, w opisie dostawców AI), polityka obiecuje tylko to, co faktycznie opisano', () => {
  assert.equal(ile(PL, 'Nie trenujemy modeli AI na danych użytkowników.'), 1); assert.equal(ile(EN, 'We do not train AI models on users\' data.'), 1);
  assert.ok(PL.slice(PL.indexOf('Dostawcy usług sztucznej inteligencji'), PL.indexOf('Dostawcy usług sztucznej inteligencji') + 4000).includes('Nie trenujemy modeli AI na danych użytkowników.'));
  assert.ok(EN.slice(EN.indexOf('Artificial-intelligence service providers'), EN.indexOf('Artificial-intelligence service providers') + 4000).includes('We do not train AI models on users\' data.'));
});

/* ── karta przed zgodą OAuth ── */
function atrapa(przed) {
  class El {
    constructor(tag) { this.tagName = tag; this.children = []; this.attrs = {}; this.listeners = {}; this.parentNode = null; this.className = ''; this.textContent = ''; this.value = ''; this.id = ''; this.type = ''; }
    setAttribute(k, v) { this.attrs[k] = v; }
    appendChild(c) { c.parentNode = this; this.children.push(c); return c; }
    removeChild(c) { this.children = this.children.filter((x) => x !== c); c.parentNode = null; }
    addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); }
    removeEventListener(t, f) { this.listeners[t] = (this.listeners[t] || []).filter((x) => x !== f); }
    focus() { doc.activeElement = this; }
    select() {}
    wywolaj(t, ev) { for (const f of (this.listeners[t] || []).slice()) f(ev); }
    szukaj(pred, out = []) { if (pred(this)) out.push(this); this.children.forEach((c) => c.szukaj(pred, out)); return out; }
  }
  const zdarzenia = {};
  const doc = { activeElement: null, head: new El('head'), body: new El('body'), createElement: (t) => new El(t), getElementById() { return null; },
    addEventListener(t, f) { (zdarzenia[t] = zdarzenia[t] || []).push(f); } };
  const g = { document: doc };
  const wywolania = [];
  const oryginal = function (powrot) { wywolania.push(powrot); return 'oryginal'; };
  if (przed) g.WATCH = { odpalOAuth: oryginal };
  vm.runInNewContext(DIALOGI, g);
  const tlo = () => doc.body.children[0];
  const przyciski = () => tlo().szukaj((e) => e.tagName === 'button');
  return { g, doc, tlo, przyciski, wywolania, oryginal, zdarzenia, El };
}
const tick = () => new Promise((r) => setImmediate(r));

test('(5) karta: „Dalej” woła oryginalne odpalOAuth z tym samym argumentem; „Nie teraz”, Escape i tło niczego nie łączą; karta ma link do polityki', async () => {
  const A = atrapa(true);
  assert.notEqual(A.g.WATCH.odpalOAuth, A.oryginal, 'WATCH.odpalOAuth owinięte kartą');
  assert.equal(A.g.WATCH.odpalOAuth.bmKarta, true);
  let p = A.g.WATCH.odpalOAuth('onboarding'); await tick();
  assert.equal(A.doc.body.children.length, 1, 'karta stoi'); assert.deepEqual(A.wywolania, [], 'przed kliknięciem nic nie idzie do intervals.icu');
  const ark = A.tlo().children[0];
  assert.equal(ark.attrs.role, 'dialog');
  assert.deepEqual(A.przyciski().map((b) => b.textContent), ['Dalej do intervals.icu', 'Nie teraz']);
  const link = ark.szukaj((e) => e.tagName === 'a')[0];
  assert.deepEqual([link.attrs.href, link.attrs.target, link.attrs.rel, link.textContent], ['privacy.html#wellness', '_blank', 'noopener', 'Polityka prywatności']);
  assert.ok(PL.includes('id="wellness"'), 'cel linku istnieje w polityce');
  A.przyciski()[0].wywolaj('click', {}); assert.equal(await p, 'oryginal'); assert.deepEqual(A.wywolania, ['onboarding']);
  p = A.g.WATCH.odpalOAuth(); await tick(); A.przyciski()[1].wywolaj('click', {}); assert.equal(await p, undefined); assert.deepEqual(A.wywolania, ['onboarding'], '„Nie teraz” nie łączy');
  p = A.g.WATCH.odpalOAuth(); await tick(); A.tlo().wywolaj('keydown', { key: 'Escape', target: A.doc.activeElement, preventDefault() {}, stopPropagation() {} }); await p; assert.equal(A.wywolania.length, 1, 'Escape nie łączy');
  p = A.g.WATCH.odpalOAuth(); await tick(); A.tlo().wywolaj('click', { target: A.tlo() }); await p; assert.equal(A.wywolania.length, 1, 'tło nie łączy');
  p = A.g.WATCH.odpalOAuth(); await tick();
  const tab = (shift) => A.tlo().wywolaj('keydown', { key: 'Tab', shiftKey: shift, target: A.doc.activeElement, preventDefault() {}, stopPropagation() {} });
  const link2 = A.tlo().szukaj((e) => e.tagName === 'a')[0];
  assert.equal(A.doc.activeElement, A.przyciski()[0], 'fokus na „Dalej”'); tab(false); assert.equal(A.doc.activeElement, A.przyciski()[1]); tab(false); assert.equal(A.doc.activeElement, link2, 'Tab krąży też po linku'); tab(true);
  A.przyciski()[1].wywolaj('click', {}); await p;
});

test('(6) nakładka zakłada się raz, także gdy WATCH powstaje po dialogi.js (zdarzenie DOMContentLoaded); bez WATCH moduł działa jak dotąd', async () => {
  const A = atrapa(false);
  assert.equal(A.g.WATCH, undefined); assert.equal(typeof A.g.okno, 'function', 'okna działają bez WATCH');
  assert.equal((A.zdarzenia.DOMContentLoaded || []).length, 1, 'ponowna próba po załadowaniu strony');
  A.g.WATCH = { odpalOAuth: A.oryginal };
  A.zdarzenia.DOMContentLoaded[0](); A.zdarzenia.DOMContentLoaded[0]();
  const owiniete = A.g.WATCH.odpalOAuth; assert.equal(owiniete.bmKarta, true);
  A.zdarzenia.DOMContentLoaded[0](); assert.equal(A.g.WATCH.odpalOAuth, owiniete, 'bez podwójnego owijania');
  const p = A.g.WATCH.odpalOAuth('x'); await tick(); A.przyciski()[0].wywolaj('click', {}); await p; assert.deepEqual(A.wywolania, ['x'], 'dokładnie jedno wywołanie oryginału');
});

test('(7) tekst karty: dane (aktywności, ślad GPS, cztery wskaźniki wellness, kalendarz), cel, AI i brak trenowania, odłączenie; strony z przyciskiem „Połącz” ładują dialogi.js po pliku klienta', () => {
  const m = DIALOGI.match(/var KARTA_ICU = \{\s*tekst: '([^']+)'/); assert.ok(m, 'tekst karty');
  const t = m[1];
  for (const s of ['Nowość', 'intervals.icu', 'treningi z zegarka', 'śladem GPS', 'tętno spoczynkowe', 'HRV', 'czas snu', 'gotowość', 'zapis w kalendarzu', 'Tobie i Twojemu trenerowi', 'modeli AI', 'Nie trenujemy modeli AI na Twoich danych', 'Odłączysz się w każdej chwili w Profilu']) assert.ok(t.includes(s), s);
  assert.ok(t.length < 700, 'karta krótka: ' + t.length + ' znaków');
  assert.ok(!/<|&lt;/.test(t) && !/\.innerHTML\s*[+]?=/.test(DIALOGI) && !/insertAdjacentHTML/.test(DIALOGI), 'tekst bez znaczników; moduł dalej bez wstawiania HTML');
  for (const strona of ['profil.html', 'zawodnik.html']) {
    const h = czytaj(strona), k = h.indexOf('<script src="s' + 'b.js"'), d = h.indexOf('<script src="js/dialogi.js"');
    assert.ok(k > 0 && d > k, strona + ': dialogi.js po pliku klienta, więc WATCH już istnieje');
  }
  const fns = czytaj('supabase/functions/intervals-oauth/index.ts'); assert.ok(fns.includes('intervals.icu/api/oauth/token'), 'wymiana kodu na token dalej po stronie serwera');
});

test('(8) bez danych osobowych: nowe teksty i diff polityki bez e-maili, UUID, numerów telefonu i kwot; zmiana nie rusza plików z listy zakazanych', () => {
  const zle = [/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, /\+?\d{2,3}[ -]?\d{3}[ -]?\d{3}[ -]?\d{3}/, /\d+(,\d+)?\s?(zł|PLN|USD|\$)/i];
  const nowe = [akapit(PL, 'wellness'), akapit(EN, 'wellness'), DIALOGI.match(/var KARTA_ICU = \{[\s\S]*?\n  \};/)[0]];
  if (spawnSync('git', ['rev-parse', '--verify', '-q', 'origin/main'], { cwd: KORZEN }).status === 0) {
    const d = spawnSync('git', ['diff', '-U0', 'origin/main', '--', 'privacy.html', 'privacy-en.html', 'js/dialogi.js'], { cwd: KORZEN, encoding: 'utf8' }).stdout;
    nowe.push(d.split('\n').filter((l) => /^\+/.test(l) && !/^\+\+\+/.test(l)).join('\n'));
    const zmienione = spawnSync('git', ['diff', '--name-only', 'origin/main'], { cwd: KORZEN, encoding: 'utf8' }).stdout.split('\n').filter(Boolean);
    const zakazane = ['s' + 'w.js', 's' + 'b.js', 'theme.css', 'css/styl-biegamy.css', 'index.html', 'trener.html', 'kalendarz.html', 'dla-fabianka.html', 'js/akcja.mjs', 'js/dzis-nowy.mjs', 'supabase/config.toml', 'zawodnik.html'];
    assert.deepEqual(zmienione.filter((f) => zakazane.includes(f)), [], 'ta paczka nie dotyka plików z listy zakazanych');
  }
  for (const t of nowe) for (const r of zle) assert.doesNotMatch(t, r);
});
