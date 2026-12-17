'use strict';
/* blizna-628b: uwagi Filipa do zrzutów stron ćwiczeń (16.12).
   1) Brzuszki: „opuść powoli”, bez „(sit-up)”. 2) Kąty słowami, bez znaczków tyldy i stopnia.
   3) Podpis Box: „KAŻDA FAZA 4 S · 6 CYKLI” (równe fazy jednym zdaniem); nazwy faz zostają w trakcie ćwiczenia. 4) Przycisk obwodu: „40 s / 20 s”.
   5) Wstęp zakładki Oddech ma własne ciemne tło (leży na zdjęciu). 6) Technika nazywa się „Oddech mocy”;
   dawna nazwa (znak towarowy) nie pada w UI, zostaje tylko ukrytym synonimem dla katalogu Okienka.
   7) Zdjęcie, które się nie wczytało, zastępuje zaślepka z ikoną, nie pusty kwadrat. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { pathToFileURL } = require('node:url');
const { atrapa } = require('./_okienko-atrapy.js');

const KORZEN = path.join(__dirname, '..');
const czytaj = (...p) => fs.readFileSync(path.join(KORZEN, ...p), 'utf8').replace(/\r\n/g, '\n');
const HTML = czytaj('zawodnik.html');
const KAL = czytaj('kalendarz.html');
const NAZWY_PLIK = czytaj('js', 'cwiczenia-nazwy.mjs');
const wytnij = (od, doT) => { const a = HTML.indexOf(od), b = HTML.indexOf(doT, a + 1); assert.ok(a > -1 && b > a, od); return HTML.slice(a, b); };
const JS = wytnij('const EX_BASE = ', 'function wimShowInfo()');
const SEKCJA = wytnij('<div id="section-cwiczenia"', '<div id="section-forma"');

function swiat() {
  const N = {}; vm.runInNewContext(NAZWY_PLIK, { globalThis: N });
  const ctx = { window: { BM_CWICZENIA_NAZWY: N.BM_CWICZENIA_NAZWY, assetUrl: (x) => x }, console, document: { getElementById: () => null, querySelectorAll: () => [] } };
  const kod = wytnij('const EX_BASE = ', 'function cwBrakZdjecia(img) {') + wytnij('function cwBrakZdjecia(img) {', 'const CIRCUIT_CFG = ')
    + wytnij('const BREATH_TECHNIQUES = {', 'const BREATH = {')
    + ';globalThis.S = { EXERCISES, PROGRAMS, BREATH_TECHNIQUES, WIMHOF, dawka: _oddechDawka, nazwa: _oddechNazwa, karta: renderExerciseCard, program: _progCard, brak: cwBrakZdjecia };';
  vm.runInNewContext(kod, ctx);
  return { S: ctx.S, N: N.BM_CWICZENIA_NAZWY };
}
async function katalog(q) {
  const K = await import(pathToFileURL(path.join(KORZEN, 'supabase', 'functions', 'okienko', 'katalog.mjs')).href);
  const w = await K.szukajWKatalogu(atrapa({ radio_tracks: [], recipes: [] }), q);
  return w ? w.karty.filter((k) => k.typ === 'cwiczenie').map((k) => k.dane) : [];
}

test('(1) Brzuszki: „opuść powoli”, bez „(sit-up)”', () => {
  const { S } = swiat();
  assert.strictEqual(S.EXERCISES.brzuszki.desc, 'Na plecach, kolana ugięte, stopy płasko. Unieś tułów do pełnego siadu w stronę kolan, opuść powoli. Brzuch napięty.');
  assert.ok(!/sit-up|kontrolowanie/.test(JS));
});

test('(2) kąty słowami: żaden opis ani dawka nie ma znaczka tyldy ani stopnia', () => {
  const { S } = swiat();
  for (const k of Object.keys(S.EXERCISES)) assert.ok(!/[~°º˚]/.test(S.EXERCISES[k].desc + S.EXERCISES[k].partie), k);
  for (const p of S.PROGRAMS) assert.ok(!/[~°]/.test(p.desc), p.id);
  assert.match(S.EXERCISES.wykrok.desc, /oba kolana zegnij do kąta prostego, tylne kolano/);
  assert.match(S.EXERCISES.deadBug.desc, /kolana ugięte pod kątem prostym\. Opuszczaj/);
  assert.match(S.EXERCISES.russianTwist.desc, /^Siad z tułowiem odchylonym o około 45 stopni, kolana ugięte/);
  assert.ok(!/[~°]/.test(SEKCJA.replace(/<[^>]+>/g, ' ')), 'teksty sekcji i okien');
});

test('(3) podpis Box: równe fazy jednym zdaniem; nierówne z nazwami; nazwy faz zostają w danych ćwiczenia', () => {
  const { S } = swiat();
  assert.strictEqual(S.dawka('box'), 'KAŻDA FAZA 4 S · 6 CYKLI');
  assert.strictEqual(S.dawka('478'), 'WDECH 4 · WSTRZYMAJ 7 · WYDECH 8 · 4 CYKLE');
  assert.strictEqual(SEKCJA.split('data-oddech-dawka="box">KAŻDA FAZA 4 S · 6 CYKLI</div>').length - 1, 1);
  assert.deepStrictEqual(Array.from(S.BREATH_TECHNIQUES.box.phases, (f) => f.label + ' ' + f.sec), ['Wdech 4', 'Wstrzymaj 4', 'Wydech 4', 'Wstrzymaj 4'], 'w trakcie ćwiczenia fazy mają nazwy');
  assert.strictEqual(JS.split("this._el('breath-phase').textContent = ph.label;").length - 1, 1, 'okno oddechu pokazuje nazwę bieżącej fazy');
  S.BREATH_TECHNIQUES.box.phases[2].sec = 6;
  assert.strictEqual(S.dawka('box'), 'WDECH 4 · WSTRZYMAJ 4 · WYDECH 6 · WSTRZYMAJ 4 · 6 CYKLI', 'nierówne fazy: z nazwami');
  S.BREATH_TECHNIQUES.box.phases[2].sec = 4; S.BREATH_TECHNIQUES.box.phases.forEach((f) => { f.sec = 5; });
  assert.strictEqual(S.dawka('box'), 'KAŻDA FAZA 5 S · 6 CYKLI', 'liczba z danych');
  S.BREATH_TECHNIQUES.box.phases.forEach((f) => { f.sec = 4; });
});

test('(4) przycisk obwodu: „40 s / 20 s”, nie „40/20s”', () => {
  assert.strictEqual(JS.split("return 'Uruchom obwód\\u00a0· ' + CIRCUIT_CFG.work + '\\u00a0s\\u00a0/\\u00a0' + CIRCUIT_CFG.rest + '\\u00a0s\\u00a0· ' + CIRCUIT_CFG.rounds").length - 1, 1, 'zapis „40 s / 20 s” (od blizny 631 czasy z ustawień obwodu, od blizny 632 z twardymi spacjami)');
  /* od blizny 622 liczby obwodu są w js/cwiczenia-nazwy.mjs (obwod): ten sam plik czyta trening Czesława na stanowisku */
  assert.match(JS, /const CIRCUIT_CFG = \{ work: _OBWOD\.praca, rest: _OBWOD\.przerwa, rounds: _OBWOD\.rundy, prep: _OBWOD\.przygotowanie \};/);
  const { N } = swiat();
  assert.deepStrictEqual([N.obwod.praca, N.obwod.przerwa, N.obwod.rundy, N.obwod.przygotowanie], [40, 20, 2, 10]);
  assert.ok(!JS.includes('40/20'));
});

test('(5) wstęp zakładki Oddech: własne ciemne tło i jasny tekst', () => {
  const m = SEKCJA.match(/<div id="cw-oddech-wstep" style="([^"]*)">Krótkie sesje oddechowe\./);
  assert.ok(m, 'wstęp z identyfikatorem');
  const tlo = m[1].match(/background:rgba\(7,5,12,(0?\.\d+)\)/), kolor = m[1].match(/(?:^|;)color:rgba\(255,255,255,(0?\.\d+)\)/);
  assert.ok(tlo && Number(tlo[1]) >= 0.7, 'tło pod tekstem co najmniej 0,7');
  assert.ok(kolor && Number(kolor[1]) >= 0.85, 'tekst co najmniej 0,85');
  assert.match(m[1], /padding:10px 12px/);
});

test('(6) „Oddech mocy”: dawnej nazwy nie ma w UI zawodnika ani kalendarza, ostrzeżenie bez nazwiska', () => {
  const { S, N } = swiat();
  assert.strictEqual(N.oddech.wim, 'Oddech mocy');
  assert.strictEqual(S.nazwa('wim'), 'Oddech mocy');
  assert.ok(!/wim\s+hof/i.test(HTML), 'zawodnik.html');
  assert.ok(!/wim\s+hof/i.test(KAL), 'kalendarz.html');
  assert.match(KAL, /<option value="breath:wim">Oddech mocy<\/option>/);
  assert.match(KAL, /<option value="breath:box">Box<\/option>/);
  assert.strictEqual(SEKCJA.split('data-oddech-nazwa="wim">Oddech mocy</div>').length - 1, 1);
  assert.strictEqual(SEKCJA.split('Ta technika to intensywna hiperwentylacja i wstrzymanie oddechu. Może wywołać zawroty głowy lub omdlenie.').length - 1, 1);
  for (const t of ['wyłącznie na siedząco lub leżąco', 'NIGDY', 'Przerwij natychmiast przy zawrotach głowy', 'ciąży, padaczce, chorobach serca, nadciśnieniu', 'skonsultuj się z lekarzem']) assert.ok(SEKCJA.includes(t), 'treść ostrzeżenia zostaje: ' + t);
  const bezSynonimow = NAZWY_PLIK.slice(0, NAZWY_PLIK.indexOf('"synonimy"')).replace(/^\s*\/\/.*$/gm, '');
  assert.ok(!/wim\s+hof/i.test(bezSynonimow), 'w pliku nazw dawna nazwa tylko na liście synonimów');
});

test('(6) katalog Okienka: „wim hof” i „wim hofa” trafiają w technikę, karta nosi nazwę „Oddech mocy”', async () => {
  for (const pytanie of ['wim hof', 'wim hofa', 'Wim Hof', 'oddech mocy']) {
    const karty = await katalog(pytanie);
    const k = karty.find((x) => x.klucz === 'wim');
    assert.ok(k, pytanie + ' → ' + JSON.stringify(karty));
    assert.strictEqual(k.rodzaj, 'breath'); assert.strictEqual(k.nazwa, 'Oddech mocy');
    for (const x of karty) assert.ok(!/hof/i.test(JSON.stringify(x)), 'żadna karta nie niesie dawnej nazwy');
  }
  assert.strictEqual((await katalog('4-7-8 oddech'))[0].klucz, '478', 'pytanie o 4-7-8 nadal trafia najpierw w 4-7-8');
  assert.deepStrictEqual(await katalog('abc'), [], 'krótkie słowo spoza listy synonimów dalej nie otwiera katalogu');
  const box = await katalog('box');
  assert.ok(box.length && box[0].klucz === 'box' && box[0].rodzaj === 'breath' && box[0].nazwa === 'Box', '„box” otwiera katalog: ' + JSON.stringify(box));
  assert.strictEqual((await katalog('box oddech'))[0].klucz, 'box');
  assert.deepStrictEqual(await katalog('nog'), [], 'bramka czterech liter bez zmian dla pozostałych słów (nazwy programów i ćwiczeń)');
  assert.deepStrictEqual(await katalog('bok'), []);
});

test('(7) zdjęcie, które się nie wczytało: zaślepka z ikoną w tym samym rozmiarze', () => {
  const { S } = swiat();
  const karta = S.karta(S.EXERCISES.superman, true), program = S.program(S.PROGRAMS.find((p) => p.cover) || S.PROGRAMS[0]);
  assert.match(karta, /<img [^>]*onerror="cwBrakZdjecia\(this\)">/);
  if (/<img /.test(program)) assert.match(program, /<img [^>]*onerror="cwBrakZdjecia\(this\)">/);
  assert.ok(!/visibility=\\'hidden\\'/.test(wytnij('function renderExerciseCard(ex, isLast) {', 'const CIRCUIT_CFG = ')), 'karty nie chowają już zdjęcia po cichu');
  let nowy = null;
  const rodzic = { replaceChild(n, s) { nowy = { n, s }; } };
  const img = { parentNode: rodzic };
  const ctxDoc = { createElement: (t) => ({ tag: t, style: {}, className: '', innerHTML: '' }) };
  const kod = wytnij('function cwBrakZdjecia(img) {', 'function renderExerciseCard(ex, isLast) {') + ';globalThis.F = cwBrakZdjecia;';
  const c = { document: ctxDoc }; vm.runInNewContext(kod, c);
  c.F(img);
  assert.ok(nowy && nowy.s === img, 'zaślepka wchodzi w miejsce zdjęcia');
  assert.strictEqual(nowy.n.tag, 'div'); assert.strictEqual(nowy.n.className, 'cw-brak-zdjecia');
  /* blizna-632: rozmiar i kolory zaślepki z arkusza sekcji (<style id="cialo-c">), ikona hantli zamiast aparatu */
  assert.deepStrictEqual(Object.keys(nowy.n.style), []);
  assert.match(HTML, /#section-cwiczenia \.cw-brak-zdjecia\{[^}]*width:64px;height:64px;/);
  assert.strictEqual(nowy.n.innerHTML, '<span class="ik ik-hantla" aria-hidden="true"></span>');
  c.F({ parentNode: null }); c.F(null);
  assert.match(czytaj('css', 'styl-biegamy.css'), /^\.ik-hantla \{/m);
});
