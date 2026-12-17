'use strict';
/* blizna-628: teksty stron ćwiczeń (Ciało: Oddech, Wzmacnianie, okna oddechu i obwodu).
   1) Zdania dla zawodnika nie mają długiego myślnika ani półpauzy; sam znak „—” zostaje tylko jako symbol „brak wartości”.
   2) Liczby na kartach oddechu biorą się z danych techniki, nie z osobnego napisu: napis w HTML = to, co liczy funkcja.
   3) Nazwy są po polsku i w jednym pliku js/cwiczenia-nazwy.mjs (czyta je też Okienko); karta nie ma własnej nazwy techniki. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const HTML = fs.readFileSync(path.join(KORZEN, 'zawodnik.html'), 'utf8').replace(/\r\n/g, '\n');
const NAZWY_PLIK = fs.readFileSync(path.join(KORZEN, 'js', 'cwiczenia-nazwy.mjs'), 'utf8');
const DLUGI = '—', POL = '–';
const wytnij = (od, doT) => { const a = HTML.indexOf(od), b = HTML.indexOf(doT, a + 1); assert.ok(a > -1 && b > a, od); return HTML.slice(a, b); };
const bezKomentarzy = (kod) => kod.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/(^|[^:'"])\/\/[^\n]*/g, '$1');

const JS = bezKomentarzy(wytnij('function switchCwiczeniaTab(tab) {', 'function wimShowInfo()'));
const SEKCJA = bezKomentarzy(wytnij('<div id="section-cwiczenia"', '<div id="section-forma"'));

function swiat() {
  const N = {}; vm.runInNewContext(NAZWY_PLIK, { globalThis: N });
  const mk = (attrs, tekst) => ({ attrs, textContent: tekst, getAttribute(n) { return this.attrs[n]; } });
  const karty = [];
  for (const m of SEKCJA.matchAll(/data-oddech-(dawka|nazwa)="([^"]+)">([^<]*)</g)) karty.push(mk({ ['data-oddech-' + m[1]]: m[2] }, m[3]));
  const ctx = { window: { BM_CWICZENIA_NAZWY: N.BM_CWICZENIA_NAZWY, assetUrl: (x) => x, matchMedia: null }, console,
    document: { getElementById: () => null, querySelectorAll: (s) => karty.filter((k) => k.attrs[s.match(/\[(data-oddech-[a-z]+)\]/)[1]] !== undefined) } };
  const kod = wytnij('const EX_BASE = ', 'function renderExerciseCard(ex, isLast) {')
    + wytnij('const PROGRAMS = [', 'function _progCard(p) {')
    + wytnij('const BREATH_TECHNIQUES = {', 'const BREATH = {')
    + ';globalThis.S = { EXERCISES, PROGRAMS, BREATH_TECHNIQUES, WIMHOF, dawka: _oddechDawka, nazwa: _oddechNazwa, karty: _oddechKartyZDanych, odmiana: _odmiana };';
  vm.runInNewContext(kod, ctx);
  return { S: ctx.S, karty, N: N.BM_CWICZENIA_NAZWY };
}

test('zdania dla zawodnika bez długiego myślnika i półpauzy; sam „—” zostaje tylko jako symbol braku wartości', () => {
  const napisy = [...JS.matchAll(/'((?:[^'\\\n]|\\.)*)'/g)].map((m) => m[1]).filter((t) => t.includes(DLUGI) || t.includes(POL));
  assert.deepStrictEqual(napisy.filter((t) => t !== DLUGI), [], 'napisy w kodzie sekcji');
  const teksty = SEKCJA.replace(/<[^>]+>/g, '\n').split('\n').map((t) => t.trim()).filter((t) => t.includes(DLUGI) || t.includes(POL));
  assert.deepStrictEqual(teksty.filter((t) => t !== DLUGI), [], 'teksty w HTML sekcji i trzech okien');
  assert.ok(teksty.length >= 5, 'symbol „—” jako brak wartości został (tytuł i licznik okien, podsumowanie obwodu)');
  assert.ok(!NAZWY_PLIK.replace(/^\/\/.*$/gm, '').includes(DLUGI));
  for (const stare of ['Gotowy?', 'RETENCJA', 'RECOVERY', 'Box / Kwadrat', 'siedząco/leżąco', ' = stabilny', 'wszystkie 16']) assert.ok(!JS.includes(stare) && !SEKCJA.includes(stare), stare);
  assert.strictEqual(SEKCJA.split('>Zaczynamy?<').length - 1, 2, 'okno oddechu i okno obwodu');
  assert.strictEqual(JS.split("textContent = 'Zaczynamy?'").length - 1, 3);
});

test('nowe zdania stoją tam, gdzie stały stare', () => {
  for (const t of ['Krótkie sesje oddechowe. Wycisz głowę przed snem albo skup się przed startem.', 'Wycisz się przed snem. Głęboki relaks układu nerwowego.',
    'Skup się przed startem. Równy, kontrolowany rytm.', 'Energia i odporność. Serie szybkich oddechów i wstrzymanie. Tylko na siedząco albo leżąco.',
    'wstrzymanie oddechu. Może wywołać zawroty głowy lub omdlenie.']) assert.strictEqual(SEKCJA.split(t).length - 1, 1, t);
  for (const t of ['Gotowe zestawy. Wybierz program i zrób ćwiczenia po kolei, 2 do 3 razy w tygodniu.', "'Wstrzymaj, puste płuca'", "'Wdech i trzymaj'",
    "'Za krótki trening, nie zapisano do dziennika'", "'Błąd zapisu. Spróbuj ponownie.'", "'Błąd połączenia. Spróbuj ponownie.'", 'do linii kolana-barki,']) assert.strictEqual(JS.split(t).length - 1, 1, t);
  const { S } = swiat();
  const opis = Object.fromEntries(S.PROGRAMS.map((p) => [p.id, p.desc]));
  assert.strictEqual(JSON.stringify(opis), JSON.stringify({ rozgrzewka: 'Aktywacja przed biegiem: obudź mięśnie i stawy.', core: 'Mocny środek to stabilny bieg i mniej kontuzji.',
    nogi: 'Moc i wytrzymałość nóg, lepsza ekonomia biegu.', gora: 'Klatka, ramiona, plecy: siła górnej połowy.', stabilizacja: 'Równowaga i kontrola, ochrona przed urazami.',
    pelny: 'Kompletny trening, wszystkie ćwiczenia.' }));
  assert.match(S.EXERCISES.pompkiKolana.desc, /^Łatwiejszy wariant: kolana oparte o podłoże\./);
  assert.match(S.EXERCISES.pompkiDiament.desc, /wypchnij\. Mocno angażuje triceps\.$/);
  for (const k of Object.keys(S.EXERCISES)) assert.ok(!/[—–]/.test(S.EXERCISES[k].desc + S.EXERCISES[k].partie), k);
});

test('nazwy po polsku w jednym pliku; pełna lista kluczy bez zmian', () => {
  const { S, N } = swiat();
  assert.strictEqual(JSON.stringify(N.cwiczenia), JSON.stringify({ przysiad: 'Przysiady', wykrok: 'Wykroki', wykrokRotacja: 'Wykrok z rotacją', mostek: 'Mostek', mostekJednonoz: 'Mostek jednonóż',
    plank: 'Deska', plankBok: 'Deska bokiem', deadBug: 'Martwy robak', jaskolka: 'Jaskółka', wspiecia: 'Wspięcia na palce', pompki: 'Pompki', pompkiKolana: 'Pompki na kolanach',
    superman: 'Superman', pompkiDiament: 'Pompki diamentowe', brzuszki: 'Brzuszki', russianTwist: 'Skręty tułowia' }));
  assert.strictEqual(JSON.stringify(N.oddech), JSON.stringify({ 478: '4-7-8', box: 'Box', wim: 'Oddech mocy' }));
  assert.deepStrictEqual(Object.keys(S.EXERCISES).sort(), Object.keys(N.cwiczenia).sort());
  assert.strictEqual(S.EXERCISES.plank.name, 'Deska');
  assert.strictEqual(new Set(Object.values(N.cwiczenia)).size, Object.keys(N.cwiczenia).length, 'nazwy się nie powtarzają');
});

test('odmiana liczebnika: 1 cykl, 2–4 cykle, 5+ i 12–14 cykli', () => {
  const { S } = swiat();
  const o = (n) => S.odmiana(n, 'CYKL', 'CYKLE', 'CYKLI');
  assert.deepStrictEqual([1, 2, 3, 4, 5, 6, 11, 12, 13, 14, 15, 21, 22, 24, 25, 30, 102, 112].map(o),
    ['CYKL', 'CYKLE', 'CYKLE', 'CYKLE', 'CYKLI', 'CYKLI', 'CYKLI', 'CYKLI', 'CYKLI', 'CYKLI', 'CYKLI', 'CYKLI', 'CYKLE', 'CYKLE', 'CYKLI', 'CYKLI', 'CYKLE', 'CYKLI']);
});

test('karty oddechu: liczby i nazwa z danych techniki; napis w HTML jest równy temu, co liczy funkcja', () => {
  const { S, karty } = swiat();
  assert.strictEqual(S.dawka('478'), 'WDECH 4 · WSTRZYMAJ 7 · WYDECH 8 · 4 CYKLE');
  assert.strictEqual(S.dawka('box'), 'KAŻDA FAZA 4 S · 6 CYKLI');
  assert.strictEqual(S.dawka('wim'), '3 RUNDY · 30 ODDECHÓW · WSTRZYMANIE I ODPOCZYNEK');
  assert.strictEqual(S.dawka('nie-ma'), '');
  assert.strictEqual(karty.length, 6, 'trzy nazwy i trzy dawki');
  const przed = karty.map((k) => k.textContent);
  S.karty();
  assert.deepStrictEqual(karty.map((k) => k.textContent), przed, 'HTML i dane mówią to samo');
  assert.deepStrictEqual(karty.filter((k) => k.attrs['data-oddech-nazwa']).map((k) => k.textContent), ['4-7-8', 'Box', 'Oddech mocy']);
  /* zmiana danych zmienia kartę: nie ma drugiego miejsca z liczbą */
  S.BREATH_TECHNIQUES['478'].cycles = 5; S.BREATH_TECHNIQUES.box.phases[0].sec = 5; S.WIMHOF.rounds = 5; S.WIMHOF.breaths = 22; S.BREATH_TECHNIQUES.box.name = 'Kwadrat';
  S.karty();
  const po = Object.fromEntries(karty.map((k) => [Object.keys(k.attrs)[0].replace('data-oddech-', '') + ':' + Object.values(k.attrs)[0], k.textContent]));
  assert.strictEqual(po['dawka:478'], 'WDECH 4 · WSTRZYMAJ 7 · WYDECH 8 · 5 CYKLI');
  assert.strictEqual(po['dawka:box'], 'WDECH 5 · WSTRZYMAJ 4 · WYDECH 4 · WSTRZYMAJ 4 · 6 CYKLI');
  assert.strictEqual(po['dawka:wim'], '5 RUND · 22 ODDECHY · WSTRZYMANIE I ODPOCZYNEK');
  assert.strictEqual(po['nazwa:box'], 'Kwadrat');
  assert.match(JS, /if \(tab === 'oddech'\) _oddechKartyZDanych\(\);/);
});

test('program „Pełny zestaw” nie nosi liczby w opisie; licznik karty bierze się z listy ćwiczeń', () => {
  const { S } = swiat();
  const pelny = S.PROGRAMS.find((p) => p.id === 'pelny');
  assert.ok(!/\d/.test(pelny.desc));
  assert.strictEqual(pelny.exerciseIds.length, Object.keys(S.EXERCISES).length);
  assert.match(JS, /p\.exerciseIds\.length \+ ' ĆWICZEŃ<\/div>'/);
});

/* ── katalog Okienka: po zmianie nazw na polskie dawne słowa dalej trafiają w ćwiczenie ── */
const { pathToFileURL } = require('node:url');
const { atrapa } = require('./_okienko-atrapy.js');
async function katalog(q) {
  const K = await import(pathToFileURL(path.join(KORZEN, 'supabase', 'functions', 'okienko', 'katalog.mjs')).href);
  const w = await K.szukajWKatalogu(atrapa({ radio_tracks: [], recipes: [] }), q);
  return w ? w.karty.filter((k) => k.typ === 'cwiczenie').map((k) => k.dane) : [];
}

test('synonimy: klucze z listy ćwiczeń, dawna nazwa nie jest nazwą obecną, strona ich nie pokazuje', () => {
  const { N } = swiat();
  assert.strictEqual(JSON.stringify(N.synonimy), JSON.stringify({ mostek: ['Glute bridge'], plank: ['Plank'], plankBok: ['Side plank'], deadBug: ['Dead bug'], russianTwist: ['Russian twist'], wim: ['Wim Hof', 'Wim Hofa'] }));
  for (const k of Object.keys(N.synonimy)) assert.ok(N.cwiczenia[k] || N.oddech[k], k);
  const obecne = new Set([...Object.values(N.cwiczenia), ...Object.values(N.oddech)].map((n) => n.toLowerCase()));
  for (const s of Object.values(N.synonimy).flat()) assert.ok(!obecne.has(s.toLowerCase()), s);
  assert.ok(!/synonimy/.test(JS) && !/synonimy/.test(SEKCJA), 'zawodnik.html nie czyta synonimów');
});

test('katalog Okienka: dawne słowa trafiają w ćwiczenie i karta niesie nazwę polską; nowe nazwy trafiają wprost', async () => {
  for (const [pytanie, klucz, nazwa] of [['glute bridge', 'mostek', 'Mostek'], ['side plank', 'plankBok', 'Deska bokiem'], ['dead bug', 'deadBug', 'Martwy robak'],
    ['russian twist', 'russianTwist', 'Skręty tułowia'], ['plank', 'plank', 'Deska'],
    ['martwy robak', 'deadBug', 'Martwy robak'], ['deska bokiem', 'plankBok', 'Deska bokiem'], ['skręty tułowia', 'russianTwist', 'Skręty tułowia'], ['mostek', 'mostek', 'Mostek']]) {
    const karty = await katalog(pytanie);
    const k = karty.find((x) => x.klucz === klucz);
    assert.ok(k, pytanie + ' → ' + JSON.stringify(karty));
    assert.strictEqual(k.rodzaj, 'cw'); assert.strictEqual(k.nazwa, nazwa, pytanie);
  }
  for (const karty of [await katalog('plank'), await katalog('dead bug'), await katalog('deska')]) for (const k of karty) assert.ok(!/plank|bridge|bug|twist/i.test(k.nazwa), 'żadna karta nie pokazuje dawnej nazwy: ' + k.nazwa);
  assert.deepStrictEqual(await katalog('xyzq qwerty'), [], 'słowo spoza katalogu nic nie trafia');
  assert.ok((await katalog('core')).some((k) => k.rodzaj === 'prog' && k.klucz === 'core'), 'programy jak dotąd');
});
