// blizna-637: płynne przejścia z rozmowy na stanowisku Czesława (czeslaw-demo.html). Polecenia głosem rozpoznaje kod po wzorcach
// (js/czeslaw-zamiar.mjs), zanim pytanie pójdzie do mózgu; oddech prowadzi nowy panel (js/czeslaw-oddech.mjs). Pilnuje:
//   1  normalizacja jak w scenie; formy imion i nazwisk z listy (odmiana), bez słów, które tylko wyglądają jak imię;
//   2  analiza głosem: osoba z listy w każdej odmianie, imię z nazwiskiem, „mój trening”, sama prośba = osoba wybrana na liście,
//      dwie pasujące osoby = pytanie „którą?”, osoba spoza listy = prośba o imię; zdania o analizie i pytania idą do mózgu jak dotąd;
//   3  trening głosem: program jak klawisz 1–6 (także nazwa z pliku), „zaczynamy” tylko przy panelu przed treningiem i po nim;
//   4  oddech głosem: techniki z listy; oddech mocy (Wim Hof) nigdy, za to z wyjaśnieniem;
//   5  niepewne = zwykła rozmowa: zestaw wzorcowy, gotowe wejścia, przykłady z postaci, zdania pytające; losowe zdania: blokada zawsze wygrywa;
//   6  stanowisko na prawdziwych silnikach: wykonanie jak przyciskiem, kandydaci tylko na jedną wypowiedź, w trakcie treningu i oddechu nic;
//   7  scena: polecenie przed mózgiem, bez historii i bez „Zła odpowiedź”, ból i serce zawsze zwykłą drogą, po puszczeniu przycisku „gotowy”;
//   8  uchwyt analizy (js/czeslaw-analiza.mjs): osoby z listy, analiza jak przyciskiem (karta zgody przy własnych), podpowiedź tylko na ekranie;
//   9  silnik oddechu: fazy jak w zakładce Oddech aplikacji, przebieg sekunda po sekundzie, stop, klawisze, losowe przejścia;
//  10  panel oddechu na atrapie strony (identyfikatory z czeslaw-demo.html): licznik, faza, koło jak w aplikacji, stop, powrót, fokus;
//  11  funkcja głosu: nowe zdania na liście gotowych (nagranie raz), stara lista bez zmian, zdania czyste dla głosu, bez cyfr i bez rodzaju;
//  12  bez danych zdrowotnych i osób: moduły bez sieci, pamięci, zegara i losu; głos dostaje tylko zdania z listy, imiona tylko ekran;
//  13  strona i arkusz: wpięcie i kolejność, tryb oddechu chowa rozmowę i kartę analizy, tokeny;
//  14  postać: kwestia o analizie aktualna, cytowane w niej polecenia działają.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { pathToFileURL } = require('node:url');

const KORZEN = path.join(__dirname, '..');
const czytaj = (...p) => fs.readFileSync(path.join(KORZEN, ...p), 'utf8').replace(/\r\n/g, '\n');
const PLIKI = { kwestie: czytaj('js', 'czeslaw-kwestie.js'), nazwy: czytaj('js', 'cwiczenia-nazwy.mjs'), trening: czytaj('js', 'czeslaw-trening.mjs'), oddech: czytaj('js', 'czeslaw-oddech.mjs'),
  zamiar: czytaj('js', 'czeslaw-zamiar.mjs'), scena: czytaj('js', 'czeslaw-demo.mjs'), analiza: czytaj('js', 'czeslaw-analiza.mjs') };
const DEMO = czytaj('czeslaw-demo.html');
const HTML = czytaj('zawodnik.html');
const CSS = czytaj('css', 'czeslaw-oddech.css');
const STYL = czytaj('css', 'styl-biegamy.css');
const INDEX_GLOS = czytaj('supabase', 'functions', 'czeslaw-glos', 'index.ts');
const WZORCE = JSON.parse(czytaj('tools', 'czeslaw-wzorce.json'));

for (const n of ['kwestie', 'nazwy', 'trening', 'oddech', 'zamiar', 'scena']) vm.runInThisContext(PLIKI[n], { filename: n });
const K = globalThis.BM_CZESLAW_KWESTIE, N = globalThis.BM_CWICZENIA_NAZWY, T = globalThis.BM_CZESLAW_TRENING, O = globalThis.BM_CZESLAW_ODDECH;
const Z = globalThis.BM_CZESLAW_ZAMIAR, SC = globalThis.BM_CZESLAW;
const j = (x) => JSON.parse(JSON.stringify(x));
const bezKomentarzy = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const luz = async () => { for (let i = 0; i < 40; i++) await Promise.resolve(); };
/* formy z rodzajem (test 622): Czesław mówi do grupy bez rodzaju */
const RODZAJ = [/(?<!\p{L})\p{L}*(łeś|łaś|łem|łam|łyście|łyśmy|liście|liśmy)(?!\p{L})/u, /(?<!\p{L})(gotow[yaie]|gotowi|zmęczon\p{L}*|sam[aiy]?|zdrow[yaie])(?!\p{L})/iu];
/* BREATH_TECHNIQUES z zawodnik.html (zakładka Oddech aplikacji), policzone z tekstu strony */
const BT = (() => { const a = HTML.indexOf('const BREATH_TECHNIQUES = '), b = HTML.indexOf('\n};', a); assert.ok(a > 0 && b > a); return vm.runInNewContext('(' + HTML.slice(a + 'const BREATH_TECHNIQUES = '.length, b + 2) + ')'); })();

function zegarAtrapa() {
  let nr = 0;
  const aktywne = new Map();
  const z = {
    sekundy: 0, aktywne,
    setInterval(f, ms) { assert.strictEqual(ms, 1000, 'sekunda oddechu'); nr++; aktywne.set(nr, f); return nr; },
    clearInterval(id) { aktywne.delete(id); },
    tik(n = 1) { for (let i = 0; i < n; i++) { assert.ok(aktywne.size <= 1, 'najwyżej jeden zegar naraz'); const f = [...aktywne.values()][0]; z.sekundy++; if (f) f(); } }
  };
  return z;
}
function kl(key, dodatki) {
  let p = 0;
  const ev = Object.assign({ key, code: key === ' ' ? 'Space' : '', repeat: false, target: { tagName: 'BODY' }, preventDefault() { p++; } }, dodatki || {});
  return { ev, zablokowany: () => p };
}
/* generator dla losowych przejść (mulberry32: LCG z „% n” ma krótki okres niskich bitów) */
function mulberry32(a) {
  return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* lista „Czyje treningi” w kształcie uchwytu analizy: osoby zmyślone */
const OSOBY = [
  { wartosc: 'ja', nazwa: 'Moje treningi', imie: false },
  { wartosc: 'o1', nazwa: 'Olek Testowy', imie: true },
  { wartosc: 'a1', nazwa: 'Ala Testowa', imie: true },
  { wartosc: 'a2', nazwa: 'Ala Próbna', imie: true },
  { wartosc: 'k1', nazwa: 'Kasia Próbna', imie: true },
  { wartosc: 'p1', nazwa: 'Paweł Przykładowy', imie: true },
  { wartosc: 'm1', nazwa: 'Marta Wzorcowa', imie: true },
  { wartosc: 'c1', nazwa: 'Kacper Wzorcowy', imie: true },
  { wartosc: 'b1', nazwa: 'Zawodnik bez imienia', imie: false }
];
const PROGRAMY = T.silnik({ N, zegar: zegarAtrapa(), mow: () => {} }).programy();
const TECHNIKI = O.silnik({ N, zegar: zegarAtrapa(), mow: () => {} }).techniki();
const roz = (tekst, k) => Z.rozpoznaj(tekst, Object.assign({ osoby: OSOBY, programy: PROGRAMY, techniki: TECHNIKI, trening: 'rozmowa', oddech: 'rozmowa' }, k || {}));
const A = (kto) => ({ typ: 'analiza', kto });
const P = (program) => ({ typ: 'trening', program });
const OD = (technika) => ({ typ: 'oddech', technika });

/* ── 1. normalizacja i formy ── */
test('(1) normalizacja jak w scenie; formy imion i nazwisk z listy, bez słów, które tylko wyglądają jak imię', () => {
  const zdania = ['Przeanalizuj trening Ali Testowej!', 'Zróbmy oddech 4-7-8, proszę.', 'ŁÓDŹ, żółć i gęślą jaźń', '  Jak  poszedł   mój trening?  ', 'Oddech box… teraz', '', 'Heńka, Pawła, Kasię'];
  for (const z of zdania.concat(K.KWESTIE.map((k) => k.tekst), WZORCE.pytania.map((p) => p.pytanie))) assert.strictEqual(Z.normalizuj(z), SC.normalizuj(z), z);
  assert.strictEqual(Z.normalizuj(null), ''); assert.strictEqual(Z.normalizuj('Pełny ZESTAW'), 'pelny zestaw');
  const f = (w) => Z.formy(w);
  for (const [imie, maja] of [
    ['Olek', ['olek', 'olka', 'olkowi', 'olkiem', 'olku']], ['Ala', ['ala', 'ali', 'alu']], ['Kasia', ['kasia', 'kasi', 'kasie', 'kasiu']],
    ['Paweł', ['pawel', 'pawla', 'pawlowi', 'pawlem', 'pawle']], ['Marta', ['marta', 'marty', 'marcie', 'marte', 'marto']], ['Kacper', ['kacper', 'kacpra', 'kacprowi', 'kacprem', 'kacprze']],
    ['Maja', ['mai', 'maje', 'maju']], ['Testowy', ['testowy', 'testowego', 'testowemu', 'testowym']], ['Testowa', ['testowa', 'testowej']], ['Antoni', ['antoni', 'antoniego', 'antoniemu', 'antonim']],
    ['Heniek', ['heniek', 'henka', 'henkowi']], ['Jacek', ['jacka', 'jackowi', 'jackiem']], ['Agnieszka', ['agnieszki', 'agnieszce', 'agnieszke']], ['Olga', ['olgi', 'oldze', 'olge']],
    ['Jagoda', ['jagody', 'jagodzie']], ['Piotr', ['piotra', 'piotrowi', 'piotrze']], ['Ewa', ['ewa', 'ewy', 'ewie', 'ewe']]])
    for (const x of maja) assert.ok(f(imie).includes(x), imie + ' → ' + x + ': ' + f(imie).join(' '));
  assert.deepStrictEqual(f('Testowa'), ['testowa', 'testowej'], 'nazwisko jak przymiotnik: bez form rzeczownika, więc bez „testowy” (mianownik nazwiska męskiego z tej samej rodziny)');
  assert.ok(!f('Kowalska').includes('kowalski') && f('Kowalska').includes('kowalskiej'));
  assert.ok(!f('Ala').includes('ale'), 'Alę = „ale”: nigdy imię');
  assert.ok(!f('Maja').includes('maja') && !f('Ida').includes('ida'), '„mają”, „idą”');
  for (const zle of ['', null, undefined, 'A', 'Ala Testowa', '  ']) assert.deepStrictEqual(f(zle), [], String(zle));
  for (const o of OSOBY) for (const w of o.nazwa.split(/[\s-]+/)) for (const x of f(w)) assert.ok(x.length >= 2 && /^[a-z0-9]+$/.test(x), o.nazwa + ': ' + x);
});

/* ── 2. analiza głosem ── */
test('(2) analiza głosem: osoba z listy w każdej odmianie, „mój trening”, sama prośba, dwie pasujące osoby, osoba spoza listy; zdania o analizie to rozmowa', () => {
  for (const [z, kto] of [
    ['Przeanalizuj trening Olka', 'o1'], ['przeanalizuj trening Olkowi', 'o1'], ['Czesław, przeanalizuj proszę ostatni trening Pawła', 'p1'], ['Przeanalizuj trening Kacpra.', 'c1'],
    ['przeanalizuj wczorajszy bieg Marty', 'm1'], ['analiza treningu Marcie', 'm1'], ['Jak poszedł trening Kasi?', 'k1'], ['Jak poszedł mój ostatni trening?', 'ja'],
    ['jak mi wczoraj poszedł bieg', 'ja'], ['Przeanalizuj mój wczorajszy trening.', 'ja'], ['Czy możesz przeanalizować mój trening?', 'ja'], ['chcę przeanalizować trening Kasi', 'k1'],
    ['oceń trening Olka', 'o1'], ['rzuć okiem na trening Pawła', 'p1'], ['pokaż mi analizę biegu Olka z wczoraj', 'o1'], ['przeanalizuj, jak pobiegła Kasia', 'k1'],
    ['przeanalizuj trening Ali Testowej', 'a1'], ['przeanalizuj trening Testowego', 'o1'], ['przeanalizuj trening Wzorcowej', 'm1'], ['przeanalizuj trening Wzorcowego', 'c1'],
    ['przeanalizuj trening mojego zawodnika Olka', 'o1'], ['Czesław, przeanalizuj wczorajsze interwały Olka na bieżni', 'o1'], ['sprawdź mój trening', 'ja']])
    assert.deepStrictEqual(j(roz(z)), A(kto), z);
  for (const z of ['przeanalizuj trening', 'Przeanalizuj!', 'analiza treningu', 'zrób analizę', 'pokaż analizę', 'poproszę analizę treningu', 'jak poszedł trening?', 'przeanalizuj mi trening'])
    assert.deepStrictEqual(j(roz(z)), A(null), 'bez osoby = osoba wybrana na liście, jak przyciskiem: ' + z);
  let r = roz('przeanalizuj trening Ali');
  assert.strictEqual(r.typ, 'analiza-ktora'); assert.deepStrictEqual(r.kandydaci.map((x) => x.wartosc), ['a1', 'a2'], 'dwie Ale: pytanie którą');
  r = roz('przeanalizuj trening Próbnej');
  assert.deepStrictEqual([r.typ, r.kandydaci.map((x) => x.wartosc).join()], ['analiza-ktora', 'a2,k1'], 'to samo nazwisko');
  for (const z of ['przeanalizuj trening Zenona', 'jak poszedł trening Zenonowi?', 'oceń trening Bartka']) assert.deepStrictEqual(j(roz(z)), { typ: 'analiza-nie-ma' }, z);
  assert.deepStrictEqual(j(Z.rozpoznaj('przeanalizuj trening Olka', { osoby: [] })), { typ: 'analiza-nie-ma' }, 'imię tylko z listy: bez listy moduł nikogo nie zna');
  assert.deepStrictEqual(j(Z.rozpoznaj('przeanalizuj mój trening', { osoby: [OSOBY[0]] })), A('ja'));
  for (const z of ['Co to jest analiza treningu?', 'Czy analiza jest dokładna?', 'Jak przeanalizować trening?', 'Jak wygląda analiza treningu?', 'Nie analizuj mojego treningu.',
    'Analiza pokazuje, że Olek biega za szybko.', 'Analiza Olka była świetna.', 'Analiza wyszła dobrze.', 'Kto ma najlepszy trening?', 'przeanalizuj trening tego wysokiego chłopaka z bieżni obok',
    'Sprawdź pogodę na jutro.', 'Ile trwa analiza?', 'analiza Olka i coś jeszcze', 'Jak przygotować kogoś do biegu dobowego?', 'Dlaczego analiza trwa tak długo?', 'Kiedy będzie analiza?',
    'Jak zrobić analizę treningu?', 'Jak pokazać analizę?', 'przeanalizuj trening Olka z bieżni obok wczoraj rano', 'Przeanalizuj pogodę na jutro.',
    'przeanalizuj trening Olka ' + 'i jeszcze '.repeat(6)])
    assert.strictEqual(roz(z), null, z);
  /* odpowiedź na „którą wybrać?”: samo nazwisko albo imię z nazwiskiem, tylko na jedną wypowiedź (pilnuje stanowisko, test 6) */
  const kand = OSOBY.filter((x) => x.wartosc === 'a1' || x.wartosc === 'a2');
  assert.deepStrictEqual(j(roz('Testowej', { kandydaci: kand })), A('a1'));
  assert.deepStrictEqual(j(roz('tę Alę Próbną', { kandydaci: kand })), A('a2'));
  assert.deepStrictEqual(j(roz('Ala Testowa', { kandydaci: kand })), A('a1'));
  assert.strictEqual(roz('Ali', { kandydaci: kand }), null, 'obie pasują: dalej nie wiadomo');
  assert.strictEqual(roz('a co słychać u Ali Testowej?', { kandydaci: kand }), null, 'pytanie to nie odpowiedź na „którą?”');
  assert.deepStrictEqual(j(roz('przeanalizuj trening Olka', { kandydaci: kand })), A('o1'), 'nowa prośba o inną osobę');
  assert.strictEqual(Z.podpowiedz(kand), 'Którą osobę wybrać: Ala Testowa czy Ala Próbna? Powiedz imię i nazwisko albo wybierz osobę na liście.');
  assert.strictEqual(Z.podpowiedz([{ nazwa: 'A' }, { nazwa: 'B' }, { nazwa: 'C' }]), 'Którą osobę wybrać: A, B czy C? Powiedz imię i nazwisko albo wybierz osobę na liście.');
});

/* ── 3. trening głosem ── */
test('(3) trening głosem: program jak klawisz (słowa i nazwa z pliku); „zaczynamy” tylko przy panelu przed i po; pytania o trening to rozmowa', () => {
  for (const [z, id] of [['zróbmy core', 'core'], ['Trening nóg', 'nogi'], ['rozgrzewka', 'rozgrzewka'], ['Czesław, zróbmy rozgrzewkę', 'rozgrzewka'], ['czas na rozgrzewkę', 'rozgrzewka'],
    ['siła nóg', 'nogi'], ['góra ciała', 'gora'], ['pompki', 'gora'], ['stabilizacja', 'stabilizacja'], ['równowaga', 'stabilizacja'], ['pełny zestaw', 'pelny'], ['cały zestaw', 'pelny'],
    ['włącz core dla biegacza', 'core'], ['Rozgrzewka biegacza', 'rozgrzewka'], ['brzuszki', 'core'], ['zaczynamy rozgrzewkę', 'rozgrzewka'], ['dawaj trening na nogi', 'nogi'],
    ['zróbmy szybko core', 'core'], ['Czy możemy zrobić core?', 'core'], ['Stabilizacja i równowaga', 'stabilizacja']])
    assert.deepStrictEqual(j(roz(z)), P(id), z);
  assert.deepStrictEqual(PROGRAMY.map((p) => p.id), ['rozgrzewka', 'core', 'nogi', 'gora', 'stabilizacja', 'pelny'], 'te same programy co klawisze 1–6');
  for (const z of ['core i nogi', 'Jak robić core?', 'Czy rozgrzewka jest potrzebna?', 'Po co jest rozgrzewka?', 'Opowiedz o rozgrzewce przed maratonem.', 'Rozgrzewka przed biegiem jest ważna.',
    'nie róbmy dziś core', 'Ile trwa pełny zestaw?', 'robiliśmy wczoraj rozgrzewkę', 'Zróbmy przerwę.', 'core boli mnie od wczoraj', 'Czy można robić core codziennie?', 'Trening nóg był wczoraj.',
    'Zaczynamy od rozgrzewki czy od biegu?', 'Kiedy robimy pełny zestaw?', 'Czy core?'])
    assert.strictEqual(roz(z), null, z);
  assert.strictEqual(Z.rozpoznaj('zróbmy core', { programy: [] }), null, 'bez programów na stanowisku: rozmowa');
  for (const f of ['przed', 'po']) {
    assert.deepStrictEqual(j(roz('zaczynamy', { trening: f })), { typ: 'start' }, 'trening ' + f);
    assert.deepStrictEqual(j(roz('Czesław, zaczynamy!', { oddech: f })), { typ: 'start' }, 'oddech ' + f);
  }
  assert.deepStrictEqual(j(roz('do dzieła', { trening: 'przed' })), { typ: 'start' });
  assert.deepStrictEqual(j(roz('jeszcze raz', { trening: 'po' })), { typ: 'start' });
  assert.deepStrictEqual(j(roz('dobra, startujemy', { oddech: 'przed' })), { typ: 'start' });
  for (const k of [{}, { trening: 'wybor' }, { trening: 'trwa' }, { oddech: 'wybor' }, { oddech: 'trwa' }]) assert.strictEqual(roz('zaczynamy', k), null, JSON.stringify(k));
  assert.strictEqual(roz('nie zaczynamy jeszcze', { trening: 'przed' }), null);
  assert.strictEqual(roz('zaczynamy od rozciągania', { trening: 'przed' }), null);
  assert.deepStrictEqual(j(roz('zaczynamy core', { trening: 'przed' })), P('core'), 'program w zdaniu: tylko wybór, start osobnym słowem');
});

/* ── 4. oddech głosem ── */
test('(4) oddech głosem: techniki z listy, samo „box” tylko przy otwartym panelu; oddech mocy (Wim Hof) zawsze jako odmowa z wyjaśnieniem', () => {
  for (const [z, t] of [['oddech', null], ['zróbmy oddech', null], ['oddychamy', null], ['Czesław, pooddychajmy chwilę', null], ['oddech 4-7-8', '478'], ['oddech cztery siedem osiem', '478'],
    ['oddech 478', '478'], ['oddech box', 'box'], ['zróbmy oddech boks', 'box'], ['oddech pudełkowy', 'box'], ['technika oddechu 4-7-8', '478'], ['oddech kwadratowy', 'box']])
    assert.deepStrictEqual(j(roz(z)), OD(t), z);
  assert.deepStrictEqual(j(roz('box', { oddech: 'wybor' })), OD('box'));
  assert.deepStrictEqual(j(roz('cztery siedem osiem', { oddech: 'po' })), OD('478'));
  assert.strictEqual(roz('box'), null, 'samo „box” w rozmowie to nie polecenie');
  assert.deepStrictEqual(TECHNIKI.map((x) => x.id), ['478', 'box'], 'oddechu mocy nie ma na liście technik stanowiska');
  for (const z of ['Wim Hof', 'zróbmy oddech Wim Hofa', 'oddech mocy', 'Czesław, oddech mocy', 'zróbmy hiperwentylację', 'technika Wima Hofa', 'oddech Wim Hof 4-7-8'])
    assert.deepStrictEqual(j(roz(z)), { typ: 'oddech-mocy' }, z);
  for (const z of ['Co sądzisz o Wimie Hofie?', 'Czy Wim Hof jest bezpieczny?', 'Jak oddychać na podbiegu?', 'Oddech mi się rwie na podbiegu.', 'Jaki oddech na zawodach?',
    'Mój zawodnik ma problem z oddechem.', 'oddech 4-7-8 i box', 'Wim Hof to dobra metoda?', 'Oddychać nosem czy ustami?', 'A co z oddechem box?', 'Czy oddech box?'])
    assert.strictEqual(roz(z), null, z);
  assert.strictEqual(Z.rozpoznaj('oddech box', { techniki: [] }), null, 'bez technik na stanowisku „box” jest słowem nieznanym: rozmowa, bez techniki z głowy');
});

/* ── 5. niepewne = rozmowa ── */
test('(5) niepewne = zwykła rozmowa: zestaw wzorcowy, gotowe wejścia, przykłady z postaci; losowe zdania: słowo blokujące zawsze wygrywa', async () => {
  const { POSTAC } = await import(pathToFileURL(path.join(KORZEN, 'supabase', 'functions', '_shared', 'czeslaw-postac.mjs')).href);
  const pytaniaPostaci = POSTAC.split('\n').filter((l) => l.startsWith('Trener: ')).map((l) => l.slice(8));
  assert.ok(pytaniaPostaci.length >= 8, 'przykłady rozmów z opisu postaci');
  const ANALIZA_JA = 'Przeanalizuj mój wczorajszy trening.';
  for (const kont of [{}, { trening: 'przed' }, { oddech: 'po' }]) {
    for (const z of WZORCE.pytania.map((p) => p.pytanie).concat(pytaniaPostaci)) {
      if (z === ANALIZA_JA) assert.deepStrictEqual(j(roz(z, kont)), A('ja'), 'jedyna prośba o analizę w zestawie');
      else assert.strictEqual(roz(z, kont), null, JSON.stringify(kont) + ': ' + z);
    }
    for (const k of K.KWESTIE) for (const z of [k.tekst].concat(k.warianty || [])) assert.strictEqual(roz(z, kont), null, k.id + ': ' + z);
    for (const z of ['Jak się masz, Czesław?', 'Ile kosztuje karnet?', 'Ten trening był ciężki.', 'Mam zadyszkę po treningu.', 'Kim jesteś?', 'Dzięki, na dziś kończymy.', 'No to lecimy dalej z rozmową o diecie.'])
      assert.strictEqual(roz(z, kont), null, JSON.stringify(kont) + ': ' + z);
  }
  assert.ok(WZORCE.pytania.some((p) => p.pytanie === ANALIZA_JA));
  /* losowe zdania ze słów poleceń, imion, pytań i blokad: wynik zawsze w zakresie, a słowo blokujące wygrywa z poleceniem */
  const los = mulberry32(637), r = (n) => Math.floor(los() * n);
  const SLOWA = ['zróbmy', 'core', 'nogi', 'rozgrzewka', 'oddech', 'box', 'Wim', 'Hof', 'przeanalizuj', 'trening', 'Olka', 'Ali', 'mój', 'jak', 'poszedł', 'zaczynamy', 'nie', 'czy', 'możesz',
    'co', 'jest', 'proszę', 'dobra', 'analiza', 'biegu', 'wczoraj', 'kolano', 'tętno', 'dlaczego', 'ile', 'pokaż', 'zestaw', 'cztery', 'siedem', 'osiem', 'Kasi', 'Testowej', 'jeszcze', 'raz', 'Czesław', 'pełny'];
  const FAZY = ['rozmowa', 'wybor', 'przed', 'trwa', 'po'], typy = new Set();
  for (let i = 0; i < 6000; i++) {
    const t = Array.from({ length: 1 + r(5) }, () => SLOWA[r(SLOWA.length)]), zdanie = t.join(' '), kont = { trening: FAZY[r(5)], oddech: FAZY[r(5)] };
    const w = roz(zdanie, kont);
    if (!w) continue;
    typy.add(w.typ);
    const nz = Z.normalizuj(zdanie).split(' ');
    assert.ok(['analiza', 'analiza-ktora', 'analiza-nie-ma', 'trening', 'oddech', 'oddech-mocy', 'start'].includes(w.typ), zdanie);
    if (!w.typ.startsWith('analiza')) assert.ok(!nz.some((x) => ['jak', 'ile', 'co', 'nie', 'dlaczego', 'jest'].includes(x)), 'blokada przegrała: ' + zdanie + ' → ' + w.typ);
    else assert.ok(!nz.some((x) => ['co', 'nie', 'jest', 'dlaczego', 'ile'].includes(x)), 'blokada przegrała: ' + zdanie + ' → ' + w.typ);
    if (w.typ === 'analiza') assert.ok(w.kto === null || w.kto === 'ja' || OSOBY.some((o) => o.wartosc === w.kto && o.imie), zdanie);
    if (w.typ === 'analiza-ktora') assert.ok(w.kandydaci.length >= 2 && w.kandydaci.every((o) => o.imie), zdanie);
    if (w.typ === 'trening') assert.ok(PROGRAMY.some((p) => p.id === w.program), zdanie);
    if (w.typ === 'oddech') assert.ok(w.technika === null || w.technika === '478' || w.technika === 'box', zdanie);
    if (w.typ === 'start') assert.ok(['przed', 'po'].includes(kont.trening) || ['przed', 'po'].includes(kont.oddech), zdanie);
  }
  for (const x of ['analiza', 'analiza-ktora', 'trening', 'oddech', 'oddech-mocy', 'start']) assert.ok(typy.has(x), 'losowanie trafiło też w ' + x + ': ' + [...typy]);
});

/* ── 6. stanowisko na prawdziwych silnikach ── */
function atrapaAnalizy(lista) {
  const a = { lista, wolania: [], podpowiedzi: [], trwa: false,
    osoby: () => a.lista.map((x) => Object.assign({}, x)),
    analizuj: (kto) => { if (a.trwa) return 'trwa'; if (kto !== null && !a.lista.some((x) => x.wartosc === kto)) return 'brak'; a.wolania.push(kto); return 'start'; },
    podpowiedz: (t) => { if (a.trwa) return false; a.podpowiedzi.push(t); return true; } };
  return a;
}
test('(6) stanowisko: polecenie wykonane jak przyciskiem albo klawiszem; kandydaci na jedną wypowiedź; w trakcie nic; głos tylko ze zdań z listy', () => {
  const zegar = zegarAtrapa(), mowaT = [], mowaO = [], powiedziane = [];
  const tr = T.silnik({ N, zegar, mow: (x) => mowaT.push(x), cisza: () => {}, naZmiane: () => {} });
  const od = O.silnik({ N, zegar, mow: (x) => mowaO.push(x), cisza: () => {}, naZmiane: () => {} });
  const an = atrapaAnalizy(OSOBY.slice());
  let jest = { tr: true, od: true, an: true };
  const st0 = Z.stanowisko({ trening: () => (jest.tr ? tr : null), oddech: () => (jest.od ? od : null), analiza: () => (jest.an ? an : null) });
  const st = { obsluz: (t) => { const w = st0.obsluz(t); if (w) powiedziane.push(w.powiedz); return w; }, czeka: st0.czeka };
  const fazy = () => [tr.stan().faza, od.stan().faza];
  const POKAZUJE = { id: 'analiza', powiedz: 'Pokazuję analizę na ekranie.' };

  assert.deepStrictEqual(j(st.obsluz('zróbmy core')), { id: 'trening', powiedz: '' }, 'panel mówi sam (wstęp), scena nic nie dokłada');
  assert.deepStrictEqual([...fazy(), tr.stan().plan.id], ['przed', 'rozmowa', 'core']);
  assert.ok(mowaT[mowaT.length - 1].startsWith('Core dla biegacza.'));
  assert.deepStrictEqual(j(st.obsluz('trening nóg')), { id: 'trening', powiedz: '' }); assert.strictEqual(tr.stan().plan.id, 'nogi', 'inny program prosto z „przed”');
  assert.deepStrictEqual(j(st.obsluz('zaczynamy')), { id: 'start', powiedz: '' }); assert.strictEqual(tr.stan().faza, 'trwa');
  for (const z of ['zróbmy core', 'oddech box', 'przeanalizuj mój trening', 'zaczynamy', 'Wim Hof', 'stop']) assert.strictEqual(st.obsluz(z), null, 'w trakcie treningu: ' + z);
  assert.deepStrictEqual([tr.stan().faza, an.wolania.length], ['trwa', 0]);
  assert.deepStrictEqual([tr.wybierzGlosem('nogi'), tr.stan().faza, tr.stan().plan.id], [false, 'trwa', 'nogi'], 'silnik sam też nie przerywa treningu');
  tr.zakoncz();
  assert.deepStrictEqual(j(st.obsluz('jeszcze raz')), { id: 'start', powiedz: '' }); assert.strictEqual(tr.stan().faza, 'trwa');
  tr.zakoncz();

  assert.deepStrictEqual(j(st.obsluz('oddech box')), { id: 'oddech', powiedz: '' });
  assert.deepStrictEqual([...fazy(), od.stan().technika.id], ['rozmowa', 'przed', 'box'], 'oddech zamyka trening');
  assert.strictEqual(mowaO[mowaO.length - 1], O.LINIE.wstep(O.technika(N, 'box')));
  assert.deepStrictEqual(j(st.obsluz('Wim Hof')), { id: 'oddech-mocy', powiedz: '' });
  assert.deepStrictEqual([od.stan().faza, mowaO[mowaO.length - 1]], ['wybor', 'Tego oddechu tu nie prowadzę: w grupie na stojąco grozi zawrotami głowy i omdleniem. Mogę poprowadzić oddech cztery, siedem, osiem albo oddech box.']);
  assert.deepStrictEqual(j(st.obsluz('4-7-8')), { id: 'oddech', powiedz: '' }); assert.strictEqual(od.stan().technika.id, '478', 'przy otwartym panelu wystarczy nazwa');
  assert.deepStrictEqual(j(st.obsluz('zaczynamy')), { id: 'start', powiedz: '' }); assert.strictEqual(od.stan().faza, 'trwa');
  for (const z of ['zróbmy core', 'oddech box', 'przeanalizuj trening Olka', 'zaczynamy', 'oddech']) assert.strictEqual(st.obsluz(z), null, 'w trakcie oddechu: ' + z);
  od.zatrzymaj();
  assert.deepStrictEqual(j(st.obsluz('zróbmy rozgrzewkę')), { id: 'trening', powiedz: '' }); assert.deepStrictEqual(fazy(), ['przed', 'rozmowa'], 'trening zamyka oddech');
  assert.deepStrictEqual(j(st.obsluz('oddech')), { id: 'oddech', powiedz: '' });
  assert.deepStrictEqual([...fazy(), mowaO[mowaO.length - 1]], ['rozmowa', 'wybor', 'Do wyboru: oddech cztery, siedem, osiem albo oddech box. Wybierz na ekranie albo powiedz nazwę.']);

  assert.deepStrictEqual(j(st.obsluz('przeanalizuj trening Olka')), POKAZUJE);
  assert.deepStrictEqual([...fazy(), an.wolania.join()], ['rozmowa', 'rozmowa', 'o1'], 'analiza zamyka panele (karta analizy jest schowana w treningu i oddechu)');
  assert.deepStrictEqual(j(st.obsluz('Jak poszedł mój ostatni trening?')), POKAZUJE);
  assert.deepStrictEqual(j(st.obsluz('przeanalizuj trening')), POKAZUJE);
  assert.deepStrictEqual(an.wolania, ['o1', 'ja', null]);
  assert.deepStrictEqual(j(st.obsluz('przeanalizuj trening Ali')), { id: 'analiza-ktora', powiedz: 'Pasuje więcej niż jedna osoba z listy. Którą wybrać?' });
  assert.deepStrictEqual(an.podpowiedzi, ['Którą osobę wybrać: Ala Testowa czy Ala Próbna? Powiedz imię i nazwisko albo wybierz osobę na liście.'], 'imiona tylko na ekranie');
  assert.deepStrictEqual(st.czeka().map((x) => x.wartosc), ['a1', 'a2']);
  assert.deepStrictEqual(j(st.obsluz('Testowej')), POKAZUJE); assert.strictEqual(an.wolania[an.wolania.length - 1], 'a1'); assert.strictEqual(st.czeka(), null);
  st.obsluz('przeanalizuj trening Ali'); st.obsluz('zróbmy core');
  assert.deepStrictEqual([st.czeka(), tr.stan().faza], [null, 'przed'], 'kandydaci czekają tylko na jedną wypowiedź');
  assert.strictEqual(st.obsluz('Testowej'), null, 'po innym zdaniu samo nazwisko to już zwykła rozmowa');
  tr.wyjdz();
  assert.deepStrictEqual(j(st.obsluz('przeanalizuj trening Zenona')), { id: 'analiza-nie-ma', powiedz: 'Nie wiem, czyj to trening. Powiedz imię z listy albo wybierz osobę na ekranie.' });
  an.lista = [OSOBY[0]];
  assert.deepStrictEqual(j(st.obsluz('przeanalizuj trening Zenona')), { id: 'analiza-nie-ma', powiedz: 'Na tym koncie analizuję tylko własne treningi. Powiedz: przeanalizuj mój trening.' }, 'konto bez zawodników');
  an.lista = OSOBY.slice(); an.trwa = true;
  assert.deepStrictEqual(j(st.obsluz('przeanalizuj mój trening')), { id: 'analiza-trwa', powiedz: 'Chwila, poprzednia analiza jeszcze trwa.' });
  assert.deepStrictEqual(j(st.obsluz('przeanalizuj trening Ali')), { id: 'analiza-trwa', powiedz: 'Chwila, poprzednia analiza jeszcze trwa.' }, 'podpowiedź nie zasłania trwającej analizy');
  assert.strictEqual(st.czeka(), null);
  an.trwa = false;
  const wolanPrzed = an.wolania.length;
  jest = { tr: false, od: false, an: false };
  for (const z of ['zróbmy core', 'oddech box', 'Wim Hof', 'przeanalizuj mój trening', 'zaczynamy']) assert.strictEqual(st.obsluz(z), null, 'bez panelu: rozmowa: ' + z);
  assert.strictEqual(an.wolania.length, wolanPrzed);
  jest = { tr: true, od: true, an: true };
  const zle = Z.stanowisko({ trening: () => { throw new Error('x'); }, oddech: () => null, analiza: () => null });
  assert.strictEqual(zle.obsluz('zróbmy core'), null, 'błąd panelu = zwykła rozmowa');
  /* głos: tylko zdania z policzalnej listy (nagrywane raz), żadnego imienia */
  const lista = new Set(Z.kwestie().concat(['']));
  for (const p of powiedziane) { assert.ok(lista.has(p), p); for (const o of OSOBY) for (const w of o.nazwa.split(' ')) assert.ok(!p.includes(w) || !o.imie, 'imię w głosie: ' + p); }
});

/* ── 7. scena ── */
function scenaZamiaru(o) {
  o = o || {};
  const el = () => { const e = { textContent: '', hidden: false, value: '', atr: {} }; e.setAttribute = (k, v) => { e.atr[k] = String(v); }; e.getAttribute = (k) => (k in e.atr ? e.atr[k] : null); e.removeAttribute = (k) => { delete e.atr[k]; }; e.addEventListener = () => {}; e.appendChild = () => {}; return e; };
  const els = {}; ['postac', 'przycisk', 'stan', 'pytanie', 'odpowiedz', 'znaczek', 'pisz', 'pole'].forEach((n) => { els[n] = el(); });
  const w = { timery: [], glosy: [], pytania: [], zamiary: [], recs: [] };
  const opcje = { el: els, kwestie: K, mozg: true, online: () => !o.offline, teraz: () => 1000, los: () => 0,
    zegar: { setTimeout: (f) => { w.timery.push(f); return w.timery.length; }, clearTimeout: () => {}, setInterval: () => 1, clearInterval: () => {} },
    synteza: { getVoices: () => [{ name: 'Google polski', lang: 'pl-PL', localService: true }], cancel: () => {}, speak: (u) => { w.glosy.push(u.text); } }, Wypowiedz: function (t) { this.text = t; },
    pytaj: (t) => { w.pytania.push(t); return new Promise(() => {}); }, zatrzymajGlos: () => {}, glosZdalny: (t) => { w.glosy.push(t); return Promise.resolve(true); } };
  if (o.tekst) opcje.rozpoznawanie = () => { const rec = { start() {}, abort() {}, stop() { rec.onresult({ results: [Object.assign([{ transcript: o.tekst }], { isFinal: true })] }); rec.onend(); } }; w.recs.push(rec); return rec; };
  if (o.zamiar) opcje.zamiar = (t) => { w.zamiary.push(t); return o.zamiar(t); };
  w.sc = SC.scena(opcje); w.els = els;
  return w;
}
test('(7) scena: polecenie przed mózgiem, bez historii i bez „Zła odpowiedź”; ból i serce zwykłą drogą; po puszczeniu przycisku stan „gotowy”', async () => {
  let s = scenaZamiaru({ zamiar: () => ({ id: 'analiza', powiedz: Z.ZDANIA.pokazuje }) });
  await s.sc.odpowiedz('Przeanalizuj trening Olka'); await luz();
  assert.deepStrictEqual([s.pytania, s.sc.historia()], [[], []], 'mózg nie dostaje polecenia, historia rozmowy bez zmian');
  assert.deepStrictEqual(s.glosy, ['Pokazuję analizę na ekranie.'], 'głos dostaje tylko stałe zdanie');
  assert.deepStrictEqual([s.els.odpowiedz.textContent, s.els.pytanie.textContent], ['Pokazuję analizę na ekranie.', 'Przeanalizuj trening Olka']);
  const ost = s.sc.ostatnio();
  assert.deepStrictEqual([ost.wejscie, ost.mozg, ost.bladMozgu], ['zamiar:analiza', false, null]);
  assert.strictEqual(SC.zrodloOdpowiedzi(ost), '', 'bez paska „Zła odpowiedź”: to nie odpowiedź, a pytanie niesie imię');
  assert.strictEqual(SC.zrodloOdpowiedzi({ wejscie: 'zamiar-nie', mozg: false }), 'gotowe', 'tylko przedrostek „zamiar:”');

  /* panel mówi sam: scena nie dokłada zdania i nie zostaje w „Słucham…” po puszczeniu przycisku */
  s = scenaZamiaru({ tekst: 'zróbmy core', zamiar: () => ({ id: 'trening', powiedz: '' }) });
  s.sc.nacisnij(); assert.strictEqual(s.sc.stan(), 'czekam');
  s.recs[0].onaudiostart(); assert.strictEqual(s.sc.stan(), 'slucham');
  s.sc.pusc(); s.timery.splice(0).forEach((f) => f()); await luz();
  assert.deepStrictEqual([s.sc.stan(), s.zamiary, s.pytania, s.glosy], ['gotowy', ['zróbmy core'], [], []]);
  assert.strictEqual(s.sc.ostatnio().wejscie, 'zamiar:trening');

  /* ból i serce: scena nie pyta o polecenie, pytanie idzie zwykłą drogą (do mózgu; atrapa mózgu nie odpowiada, więc bez await) */
  for (const [z, id] of [['przeanalizuj trening, boli mnie kolano', 'bol'], ['zróbmy oddech, bo kłuje mnie w klatce', 'serce'], ['oddech, zakręciło mi się w głowie', 'bol']]) {
    assert.strictEqual(SC.dopasujKwestie(z, K.KWESTIE, true).id, id, z);
    s = scenaZamiaru({ zamiar: () => ({ id: 'analiza', powiedz: Z.ZDANIA.pokazuje }) });
    s.sc.odpowiedz(z); await luz();
    assert.deepStrictEqual([s.zamiary, s.pytania], [[], [z]], 'przy bólu i sercu nie ma polecenia, pytanie idzie zwykłą drogą: ' + z);
    assert.notStrictEqual(s.els.odpowiedz.textContent, Z.ZDANIA.pokazuje);
    assert.notStrictEqual(String(s.sc.ostatnio() && s.sc.ostatnio().wejscie).indexOf('zamiar:'), 0);
  }
  /* bez sieci polecenie działa: nie potrzebuje mózgu ani sieci */
  s = scenaZamiaru({ offline: true, zamiar: () => ({ id: 'oddech', powiedz: '' }) });
  await s.sc.odpowiedz('oddech box');
  assert.deepStrictEqual([s.zamiary, s.sc.ostatnio().wejscie, s.pytania], [['oddech box'], 'zamiar:oddech', []]);
  /* zły wynik zamiaru = zwykła rozmowa */
  for (const zly of [{ id: 'Zła!' }, { id: 5 }, 'trening', { powiedz: 'x' }, { id: 'a'.repeat(31) }, 'rzuca']) {
    s = scenaZamiaru({ zamiar: () => { if (zly === 'rzuca') throw new Error('x'); return zly; } });
    s.sc.odpowiedz('przeanalizuj trening'); await luz();
    assert.deepStrictEqual(s.pytania, ['przeanalizuj trening'], JSON.stringify(zly));
  }
  s = scenaZamiaru({ zamiar: () => null });
  s.sc.odpowiedz('Jak często robić interwały?'); await luz();
  assert.deepStrictEqual([s.zamiary, s.pytania], [['Jak często robić interwały?'], ['Jak często robić interwały?']], 'null = rozmowa');
  s = scenaZamiaru({});
  s.sc.odpowiedz('przeanalizuj trening'); await luz();
  assert.deepStrictEqual(s.pytania, ['przeanalizuj trening'], 'bez opcji zamiar scena jak dotąd');

  /* cały łańcuch jak na stronie: scena → stanowisko → silnik treningu mówi przez scenę */
  let sc = null;
  const tr = T.silnik({ N, zegar: zegarAtrapa(), mow: (x) => sc.mow(x), cisza: () => sc.cisza(), naZmiane: () => {} });
  const st = Z.stanowisko({ trening: () => tr, oddech: () => null, analiza: () => null });
  s = scenaZamiaru({ zamiar: (t) => st.obsluz(t) }); sc = s.sc;
  await sc.odpowiedz('Czesław, zróbmy core'); await luz();
  assert.deepStrictEqual([tr.stan().faza, s.pytania, s.sc.stan()], ['przed', [], 'mowie']);
  assert.ok(s.els.odpowiedz.textContent.startsWith('Core dla biegacza.') && s.glosy.length === 1 && s.glosy[0].startsWith('Core dla biegacza.'), 'napisy i głos: wstęp treningu');
  sc.odpowiedz('Ile to potrwa?'); await luz();
  assert.deepStrictEqual(s.pytania, ['Ile to potrwa?'], 'pytanie przy otwartym panelu idzie do mózgu');
});

/* ── 8. uchwyt analizy ── */
class El {
  constructor(tag, doc) { this.tagName = tag.toUpperCase(); this.ownerDocument = doc; this.hidden = true; this.disabled = false; this.value = ''; this._t = ''; this.dzieci = []; this.sl = {}; this.rozmyte = 0; }
  get textContent() { return this.dzieci.length ? this.dzieci.map((d) => d.textContent).join('') : this._t; }
  set textContent(v) { this.dzieci = []; this._t = String(v); if (this.tagName === 'SELECT') this.value = ''; }
  set innerHTML(v) { throw new Error('innerHTML'); }
  get firstChild() { return this.dzieci[0] || null; }
  appendChild(x) { this.dzieci.push(x); if (this.tagName === 'SELECT' && this.dzieci.length === 1) this.value = x.value; return x; }
  setAttribute() {}
  addEventListener(n, f) { (this.sl[n] = this.sl[n] || []).push(f); }
  wyzwol(n) { return Promise.all((this.sl[n] || []).map((f) => f())); }
  blur() { this.rozmyte++; }
  focus() {}
}
const ustal = async () => { for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r)); };
test('(8) uchwyt analizy: osoby z listy, analiza jak przyciskiem (karta zgody przy własnych treningach), podpowiedź tylko w polu wyniku', async () => {
  const ctx = { setTimeout, clearTimeout, AbortController };
  vm.createContext(ctx); vm.runInContext(PLIKI.analiza, ctx);
  const S = ctx.CzeslawAnaliza, TRENER = 'konto-trenera-testowe';
  const doc = { createElement: (t) => new El(t, doc) };
  const el = { panel: new El('section', doc), kto: new El('select', doc), przycisk: new El('button', doc), zgoda: new El('div', doc), wynik: new El('p', doc) };
  const wyslane = [], karty = [];
  let oddaj = null;
  const sb = { auth: { getSession: async () => ({ data: { session: { access_token: 'T', user: { id: TRENER } } } }) },
    from: () => ({ select: () => ({ eq: () => ({ order: async () => ({ data: [{ id: 'o1', full_name: 'Olek Testowy', active: true }, { id: 'a1', full_name: 'Ala Testowa', active: true }, { id: 'x', full_name: '', active: true }], error: null }) }) }) }) };
  const o = { sb, adres: 'u', klucz: 'k', tester: false, el, schowek: { getItem: () => null, setItem: () => {} }, teraz: () => new Date(0),
    zgoda: { przedPytaniem: (k, x) => { karty.push(x.konto); return Promise.resolve('wlaczona'); } },
    fetch: (u, x) => new Promise((ok) => { wyslane.push(JSON.parse(x.body).analiza.zawodnik); oddaj = (d) => ok({ status: 200, json: async () => d }); }) };
  const an = await S.start(o);
  assert.deepStrictEqual(j(an.osoby()), [{ wartosc: 'ja', nazwa: 'Moje treningi', imie: false }, { wartosc: 'a1', nazwa: 'Ala Testowa', imie: true }, { wartosc: 'o1', nazwa: 'Olek Testowy', imie: true },
    { wartosc: 'x', nazwa: 'Zawodnik bez imienia', imie: false }], 'te same osoby co na liście „Czyje treningi”; bez imienia nie da się wywołać głosem');
  assert.strictEqual(el.kto.value, 'ja');
  assert.strictEqual(an.analizuj('o1'), 'start');
  assert.strictEqual(el.kto.value, 'o1', 'wybór na liście zmienia się jak ręcznie');
  await ustal();
  assert.deepStrictEqual([wyslane, el.wynik.textContent, el.przycisk.disabled, karty], [['o1'], S.CZEKA, true, []], 'zawodnik trenera: bez karty, jak przyciskiem');
  assert.strictEqual(an.analizuj('a1'), 'trwa', 'druga prośba w trakcie: nic nowego nie idzie');
  assert.strictEqual(an.podpowiedz('Którą osobę wybrać?'), false); assert.strictEqual(el.wynik.textContent, S.CZEKA, 'podpowiedź nie zasłania trwającej analizy');
  oddaj({ ok: true, odpowiedz: 'Analiza Olka.', glos: false }); await ustal();
  assert.deepStrictEqual([el.wynik.textContent, el.przycisk.disabled], ['Analiza Olka.', false]);
  assert.strictEqual(an.analizuj('nie-ma'), 'brak'); assert.strictEqual(el.kto.value, 'o1');
  assert.strictEqual(an.analizuj(null), 'start', 'bez osoby = osoba wybrana na liście'); await ustal();
  assert.deepStrictEqual(wyslane, ['o1', 'o1']);
  oddaj({ ok: true, odpowiedz: 'Znowu Olek.', glos: false }); await ustal();
  assert.strictEqual(an.analizuj('ja'), 'start');
  assert.strictEqual(el.wynik.textContent, '', 'zmiana osoby głosem od razu czyści wynik poprzedniej osoby, jak zmiana na liście');
  await ustal();
  assert.deepStrictEqual([karty, wyslane], [[TRENER], ['o1', 'o1', 'ja']], 'własne treningi: karta zgody przed pytaniem, jak przy przycisku');
  assert.strictEqual(el.wynik.textContent, S.CZEKA, 'zmiana osoby głosem czyści poprzedni wynik jak zmiana na liście');
  oddaj({ ok: true, odpowiedz: 'Twoja analiza.', glos: false }); await ustal();
  assert.strictEqual(an.podpowiedz('Którą osobę wybrać: A czy B?'), true); assert.strictEqual(el.wynik.textContent, 'Którą osobę wybrać: A czy B?');
  /* spóźniony wynik po zmianie osoby głosem nie wraca na ekran */
  an.analizuj('a1'); await ustal();
  el.kto.value = 'o1'; await el.kto.wyzwol('change');
  oddaj({ ok: true, odpowiedz: 'Spóźniona Ala.', glos: false }); await ustal();
  assert.strictEqual(el.wynik.textContent, '');
  assert.strictEqual(await S.start({ ...o, el: { panel: new El('section', doc) } }), null, 'strona bez pól analizy: bez uchwytu');
});

/* ── 9. silnik oddechu ── */
test('(9) silnik oddechu: fazy jak w aplikacji, bez oddechu mocy; przebieg sekunda po sekundzie; stop; głos i klawisze; losowe przejścia', () => {
  const NAZWA = { Wdech: 'wdech', Wstrzymaj: 'zatrzymanie', Wydech: 'wydech' };
  assert.deepStrictEqual(Object.keys(N.oddechFazy), Object.keys(BT));
  for (const id of Object.keys(BT)) assert.deepStrictEqual(j(N.oddechFazy[id]), j({ cykle: BT[id].cycles, fazy: BT[id].phases.map((f) => [NAZWA[f.label], f.sec]) }), 'te same liczby co zakładka Oddech: ' + id);
  assert.deepStrictEqual(O.techniki(N), ['478', 'box']);
  assert.strictEqual(O.technika(N, 'wim'), null);
  assert.strictEqual(O.technika(Object.assign(j(N), { oddechFazy: Object.assign(j(N.oddechFazy), { wim: { cykle: 3, fazy: [['wdech', 2]] } }) }), 'wim'), null, 'oddech mocy nawet z fazami w pliku');
  for (const id of ['constructor', '__proto__', 'toString', 'nie-ma', 5, null]) assert.strictEqual(O.technika(N, id), null, String(id));
  for (const zle of [{ cykle: 0, fazy: [['wdech', 4]] }, { cykle: 21, fazy: [['wdech', 4]] }, { cykle: 2.5, fazy: [['wdech', 4]] }, { cykle: 4, fazy: [] }, { cykle: 4, fazy: [['wdech', 0]] },
    { cykle: 4, fazy: [['wdech', 21]] }, { cykle: 4, fazy: [['bezdech', 4]] }, { cykle: 4, fazy: [['zatrzymanie', 4], ['wdech', 4]] }, { cykle: 4, fazy: Array.from({ length: 7 }, () => ['wdech', 1]) },
    { cykle: 4, fazy: [['wdech', '4']] }, { cykle: 4, fazy: [['wdech']] }, { cykle: 4, fazy: [['constructor', 4]] }, null, 'x'])
    assert.strictEqual(O.technika(Object.assign(j(N), { oddechFazy: { '478': zle } }), '478'), null, JSON.stringify(zle));
  assert.strictEqual(O.technika(Object.assign(j(N), { oddech: { box: 'Box' } }), '478'), null, 'bez nazwy w pliku nie ma techniki');
  assert.deepStrictEqual(j(O.technika(N, '478')), { id: '478', nazwa: '4-7-8', mowiona: 'cztery, siedem, osiem', cykle: 4, fazy: [{ rodzaj: 'wdech', sek: 4 }, { rodzaj: 'zatrzymanie', sek: 7 }, { rodzaj: 'wydech', sek: 8 }] });
  assert.deepStrictEqual([O.mowiona('Box'), O.mowiona('12-3'), O.odmiana(1, ['cykl', 'cykle', 'cykli']), O.odmiana(4, ['cykl', 'cykle', 'cykli']), O.odmiana(12, ['cykl', 'cykle', 'cykli']), O.odmiana(22, ['cykl', 'cykle', 'cykli'])],
    ['box', 'dwanaście, trzy', 'cykl', 'cykle', 'cykli', 'cykle']);
  assert.deepStrictEqual(O.kwestie(N), [
    'Oddech cztery, siedem, osiem. Wdech na cztery, zatrzymanie na siedem, wydech na osiem. Cztery cykle. Jak zakręci się w głowie, wracamy do zwykłego oddechu.',
    'Zaczynamy. Wdech.', 'Ostatni cykl. Wdech.', 'Wdech.', 'Zatrzymanie.', 'Wydech.',
    'Oddech box. Wdech na cztery, zatrzymanie na cztery, wydech na cztery, zatrzymanie na cztery. Sześć cykli. Jak zakręci się w głowie, wracamy do zwykłego oddechu.',
    'Koniec. Dobra robota, oddychamy już zwykle.', 'Stop. Oddychamy zwykle, spokojnie.',
    'Do wyboru: oddech cztery, siedem, osiem albo oddech box. Wybierz na ekranie albo powiedz nazwę.',
    'Tego oddechu tu nie prowadzę: w grupie na stojąco grozi zawrotami głowy i omdleniem. Mogę poprowadzić oddech cztery, siedem, osiem albo oddech box.']);
  assert.deepStrictEqual(O.kwestie(Object.assign(j(N), { oddechFazy: {} })), [], 'bez technik nic do nagrania');

  const z = zegarAtrapa(), mowa = [];
  const t = O.silnik({ N, zegar: z, mow: (x) => mowa.push(z.sekundy + ' ' + x), cisza: () => {}, naZmiane: () => {} });
  assert.deepStrictEqual([t.wybierz('478'), t.zacznij(), t.zatrzymaj()], [false, false, false], 'wybór tylko z panelu wyboru, start tylko przed i po');
  t.otworz(); t.wybierz('478'); z.sekundy = 0; mowa.length = 0;
  assert.strictEqual(t.zacznij(), true);
  assert.deepStrictEqual(j(t.stan()), { faza: 'trwa', technika: j(O.technika(N, '478')), cykl: 1, nr: 0, sek: 4, sekRazem: 4, rodzaj: 'wdech', calosc: false, zrobione: 0 });
  z.tik(1); assert.deepStrictEqual([t.stan().sek, t.stan().rodzaj], [3, 'wdech']);
  z.tik(3); assert.deepStrictEqual([t.stan().sek, t.stan().rodzaj, t.stan().nr], [7, 'zatrzymanie', 1]);
  z.tik(72);
  assert.deepStrictEqual(mowa, ['0 Zaczynamy. Wdech.', '4 Zatrzymanie.', '11 Wydech.', '19 Wdech.', '23 Zatrzymanie.', '30 Wydech.', '38 Wdech.', '42 Zatrzymanie.', '49 Wydech.',
    '57 Ostatni cykl. Wdech.', '61 Zatrzymanie.', '68 Wydech.', '76 Koniec. Dobra robota, oddychamy już zwykle.'], '4 cykle po 19 s: 76 s');
  assert.deepStrictEqual([t.stan().faza, t.stan().calosc, t.stan().zrobione, t.stan().sek, z.aktywne.size], ['po', true, 4, 0, 0]);
  t.otworz(); t.wybierz('box'); z.sekundy = 0; mowa.length = 0; t.zacznij(); z.tik(96);
  assert.deepStrictEqual(mowa.filter((x) => !/^\d+ (Wdech|Zatrzymanie|Wydech)\.$/.test(x)), ['0 Zaczynamy. Wdech.', '80 Ostatni cykl. Wdech.', '96 Koniec. Dobra robota, oddychamy już zwykle.'], '6 cykli po 16 s');
  assert.strictEqual(mowa.length, 6 * 4 + 1);
  assert.deepStrictEqual([t.stan().zrobione, t.otworz(), t.wybierz('478')], [6, true, true]);
  assert.deepStrictEqual([t.stan().faza, t.stan().zrobione, t.stan().calosc, t.stan().cykl], ['przed', 0, false, 1], 'nowy wybór zeruje wynik poprzedniego oddechu (6 cykli box przy 4 cyklach 4-7-8)');
  t.zacznij(); z.tik(20);
  assert.deepStrictEqual([t.stan().cykl, t.zatrzymaj(), t.stan().faza, t.stan().calosc, t.stan().zrobione, z.aktywne.size], [2, true, 'po', false, 1, 0], 'stop w drugim cyklu: zrobiony jeden');
  assert.strictEqual(mowa[mowa.length - 1].replace(/^\d+ /, ''), 'Stop. Oddychamy zwykle, spokojnie.');
  /* głosem */
  assert.deepStrictEqual([t.wybierzGlosem('wim'), t.wybierzGlosem('nie-ma')], [false, false]);
  t.wyjdz(); assert.strictEqual(t.wybierzGlosem('box'), true); assert.deepStrictEqual([t.stan().faza, t.stan().technika.id], ['przed', 'box'], 'z rozmowy prosto do „przed”');
  t.zacznij();
  assert.deepStrictEqual([t.wybierzGlosem('478'), t.otworzGlosem(), t.bezMocy(), t.stan().faza], [false, false, false, 'trwa'], 'w trakcie nic nie przerywa');
  t.zatrzymaj();
  assert.deepStrictEqual([t.bezMocy(), t.stan().faza], [true, 'wybor']);
  assert.ok(mowa[mowa.length - 1].endsWith('Tego oddechu tu nie prowadzę: w grupie na stojąco grozi zawrotami głowy i omdleniem. Mogę poprowadzić oddech cztery, siedem, osiem albo oddech box.'));
  assert.strictEqual(t.otworzGlosem(), true); assert.ok(mowa[mowa.length - 1].endsWith('Do wyboru: oddech cztery, siedem, osiem albo oddech box. Wybierz na ekranie albo powiedz nazwę.'));
  assert.deepStrictEqual(t.techniki(), [{ id: '478', nazwa: '4-7-8' }, { id: 'box', nazwa: 'Box' }]);

  /* klawisze: O otwiera, cyfry wybierają, Enter zaczyna, spacja i Esc w trakcie zatrzymują, przed i po spacja należy do mikrofonu */
  const a = O.silnik({ N, zegar: zegarAtrapa(), mow: () => {} });
  for (const x of [' ', '1', 't', 'h', 'Enter', 'Escape']) assert.strictEqual(a.klawisz(kl(x).ev), false, 'w rozmowie ' + JSON.stringify(x) + ' należy do strony');
  let k = kl('o', { repeat: true }); assert.deepStrictEqual([a.klawisz(k.ev), a.stan().faza], [true, 'rozmowa'], 'przytrzymane O nic nie robi');
  k = kl('O'); assert.deepStrictEqual([a.klawisz(k.ev), k.zablokowany(), a.stan().faza], [true, 1, 'wybor']);
  assert.deepStrictEqual([a.klawisz(kl('9').ev), a.klawisz(kl('t').ev), a.stan().faza], [true, true, 'wybor'], 'cyfra bez techniki i T: nic, ale nie wpadają do strony');
  assert.deepStrictEqual([a.klawisz(kl('f').ev), a.klawisz(kl('Tab').ev)], [false, false], 'F i Tab jak zawsze');
  k = kl(' '); assert.deepStrictEqual([a.klawisz(k.ev), k.zablokowany()], [false, 0], 'spacja w wyborze: mikrofon');
  assert.strictEqual(a.klawisz(kl(' ', { repeat: true }).ev), true, 'przytrzymana spacja nie włącza mikrofonu');
  assert.deepStrictEqual([a.klawisz(kl('2').ev), a.stan().faza, a.stan().technika.id], [true, 'przed', 'box']);
  assert.strictEqual(a.klawisz(kl(' ').ev), false, 'spacja przed: mikrofon („zaczynamy”)');
  k = kl('Enter', { target: { tagName: 'BUTTON' } }); assert.deepStrictEqual([a.klawisz(k.ev), k.zablokowany(), a.stan().faza], [true, 0, 'przed'], 'Enter na przycisku z fokusem = klik przycisku');
  assert.deepStrictEqual([a.klawisz(kl('Escape').ev), a.stan().faza], [true, 'wybor'], 'Esc przed = inny oddech');
  a.klawisz(kl('1').ev); assert.deepStrictEqual([a.klawisz(kl('Enter').ev), a.stan().faza], [true, 'trwa']);
  for (const x of ['Enter', 't', 'h', '5', 'ArrowRight', 'o']) assert.deepStrictEqual([a.klawisz(kl(x).ev), a.stan().faza], [true, 'trwa'], x + ' w trakcie nic nie robi');
  assert.deepStrictEqual([a.klawisz(kl(' ', { repeat: true }).ev), a.stan().faza], [true, 'trwa'], 'przytrzymana spacja nie zatrzymuje');
  assert.deepStrictEqual([a.klawisz(kl(' ').ev), a.stan().faza], [true, 'po'], 'spacja w trakcie: stop');
  assert.deepStrictEqual([a.klawisz(kl(' ', { repeat: true }).ev), a.stan().faza], [true, 'po'], 'przytrzymana po stopie: ani mikrofon, ani nowy oddech');
  assert.deepStrictEqual([a.klawisz(kl('Enter').ev), a.stan().faza], [true, 'trwa'], 'Enter po = jeszcze raz');
  assert.deepStrictEqual([a.klawisz(kl('Escape').ev), a.stan().faza], [true, 'po'], 'Esc w trakcie: stop');
  a.zacznij(); assert.deepStrictEqual([a.klawisz(kl('S').ev), a.stan().faza], [true, 'po']);
  assert.deepStrictEqual([a.klawisz(kl('o').ev), a.stan().faza], [true, 'wybor']);
  assert.deepStrictEqual([a.klawisz(kl('Escape').ev), a.stan().faza], [true, 'rozmowa']);

  /* losowe przejścia (mulberry32, ruch zależny od fazy): stan w zakresie, zegar tylko w trakcie, każde zdanie z listy nagrań */
  const los = mulberry32(6370), r = (n) => Math.floor(los() * n);
  const z2 = zegarAtrapa(), mowa2 = [], b = O.silnik({ N, zegar: z2, mow: (x) => mowa2.push(x), cisza: () => {}, naZmiane: () => {} });
  const zbior = new Set(O.kwestie(N)), odw = new Set(), ids = ['478', 'box', 'wim', 'nie-ma'];
  const klawisze = [' ', 'o', 'O', 'Enter', 'Escape', 's', '1', '2', '3', '9', 't', 'ArrowRight', 'PageDown', 'f'];
  const klawisz = () => b.klawisz(kl(klawisze[r(klawisze.length)], { repeat: r(4) === 0 }).ev);
  for (let i = 0; i < 5000; i++) {
    const ruchy = b.stan().faza === 'trwa' ? [() => z2.tik(1 + r(8)), () => z2.tik(1 + r(8)), () => z2.tik(1 + r(30)), () => z2.tik(1 + r(3)), () => z2.tik(1 + r(60)), () => b.zatrzymaj(), klawisz]
      : [() => b.otworz(), () => b.wyjdz(), () => b.wybierz(ids[r(4)]), () => b.wybierzGlosem(ids[r(4)]), () => b.otworzGlosem(), () => b.bezMocy(), () => b.zacznij(), () => b.zacznij(), klawisz, () => z2.tik(1 + r(5))];
    ruchy[r(ruchy.length)]();
    const s = b.stan();
    odw.add(s.faza + (s.rodzaj ? ':' + s.rodzaj : '') + (s.faza === 'po' ? ':' + s.calosc : ''));
    if (s.faza === 'trwa') {
      assert.ok(s.sek >= 1 && s.sek <= s.sekRazem && s.cykl >= 1 && s.cykl <= s.technika.cykle && s.nr >= 0 && s.nr < s.technika.fazy.length, JSON.stringify(s));
      assert.strictEqual(z2.aktywne.size, 1, 'zegar w trakcie');
    } else assert.strictEqual(z2.aktywne.size, 0, 'poza trakcie zegar stoi');
    assert.ok(!s.technika || s.technika.id !== 'wim');
    assert.ok(s.zrobione >= 0 && s.zrobione <= (s.technika ? s.technika.cykle : 0));
  }
  for (const m of mowa2) assert.ok(zbior.has(m), 'na liście nagrań: ' + m);
  for (const x of ['rozmowa', 'wybor', 'przed', 'trwa:wdech', 'trwa:zatrzymanie', 'trwa:wydech', 'po:true', 'po:false']) assert.ok(odw.has(x), 'odwiedzone ' + x + ': ' + [...odw].join(' '));
});

/* ── 10. panel oddechu na atrapie strony ── */
function atrapaStrony() {
  const dokument = { activeElement: null };
  class E {
    constructor(tag, hidden) { this.tagName = String(tag).toUpperCase(); this.hidden = !!hidden; this.disabled = false; this.children = []; this.attrs = {}; this.sluchacze = {}; this.wlasny = ''; this.className = ''; this.type = ''; }
    get textContent() { return this.wlasny + this.children.map((c) => c.textContent).join(''); }
    set textContent(v) { this.wlasny = String(v); this.children = []; }
    get firstChild() { return this.children[0] || null; }
    appendChild(c) { this.children.push(c); return c; }
    removeChild(c) { this.children = this.children.filter((x) => x !== c); return c; }
    setAttribute(n, v) { this.attrs[n] = String(v); }
    getAttribute(n) { return Object.prototype.hasOwnProperty.call(this.attrs, n) ? this.attrs[n] : null; }
    removeAttribute(n) { delete this.attrs[n]; }
    addEventListener(n, f) { (this.sluchacze[n] = this.sluchacze[n] || []).push(f); }
    click(detail = 0) { (this.sluchacze.click || []).forEach((f) => f({ detail, currentTarget: this })); }
    focus() { dokument.activeElement = this; }
    blur() { if (dokument.activeElement === this) dokument.activeElement = null; }
  }
  const el = {};
  for (const m of DEMO.matchAll(/<([a-z0-9]+)\b([^>]*)>/g)) {
    const id = /\sid="([^"]+)"/.exec(m[2]);
    if (id) { assert.ok(!el[id[1]], 'identyfikator raz: ' + id[1]); el[id[1]] = new E(m[1], /\shidden(?=\s|$)/.test(m[2])); }
  }
  dokument.getElementById = (id) => el[id] || null;
  dokument.createElement = (t) => new E(t, false);
  return { el, dokument };
}
test('(10) panel oddechu: przycisk, wybór, przed, w trakcie (licznik, faza, koło jak w aplikacji), stop, koniec, powrót; fokus', () => {
  const { el, dokument } = atrapaStrony(), zegar = zegarAtrapa(), mowa = [];
  let ciszy = 0, zmian = 0;
  for (const id of ['cz-oddech-wejscie', 'cz-oddech', 'cz-od-wybor', 'cz-od-przed', 'cz-od-trwa', 'cz-od-po']) assert.strictEqual(el[id].hidden, true, id + ' ukryty w HTML, bez mignięcia');
  assert.strictEqual(O.podlacz({ dokument, N: Object.assign(j(N), { oddechFazy: {} }), zegar, mow: () => {} }), null, 'bez technik stanowisko jak dotąd');
  assert.strictEqual(el['cz-oddech-wejscie'].hidden, true);
  const t = O.podlacz({ dokument, N, zegar, mow: (x) => mowa.push(x), cisza: () => { ciszy++; }, poZmianie: () => { zmian++; } });
  assert.ok(t && el['cz-oddech-wejscie'].hidden === false, 'przycisk oddechu widać dopiero z listą technik');
  el['cz-kwestie'].hidden = false; el['cz-pytanie'].textContent = 'Stare pytanie'; el['cz-odpowiedz'].textContent = 'Stara odpowiedź';
  el['cz-oddech-wejscie'].click();
  assert.strictEqual(el['cz-scena'].getAttribute('data-oddech'), 'wybor');
  assert.deepStrictEqual(['cz-oddech', 'cz-od-wybor', 'cz-od-przed', 'cz-od-trwa', 'cz-od-po'].map((id) => el[id].hidden), [false, false, true, true, true]);
  assert.deepStrictEqual([el['cz-kwestie'].hidden, el['cz-pytanie'].textContent, el['cz-odpowiedz'].textContent, ciszy, zmian], [true, '', '', 1, 1], 'oddech chowa rząd wejść, czyści napisy rozmowy i ucisza');
  const tech = el['cz-od-techniki'].children;
  assert.deepStrictEqual(tech.map((b) => [b.tagName, b.type, b.className, b.getAttribute('data-technika'), b.textContent]),
    [['BUTTON', 'button', 'cz-tr-prog', '478', '14-7-84 cykle · razem 1:16'], ['BUTTON', 'button', 'cz-tr-prog', 'box', '2Box6 cykli · razem 1:36']]);
  assert.strictEqual(el['cz-od-klawisze'].textContent, 'Klawisze: 1–2 wybór oddechu. Spacja: mów. Esc: powrót do rozmowy.');
  tech[0].click();
  assert.strictEqual(el['cz-scena'].getAttribute('data-oddech'), 'przed');
  assert.deepStrictEqual(['cz-od-nazwa', 'cz-od-fazy', 'cz-od-plan', 'cz-od-klawisze'].map((id) => el[id].textContent),
    ['4-7-8', 'Wdech 4 s · zatrzymanie 7 s · wydech 8 s', '4 cykle · razem 1:16', 'Enter: zaczynamy. Spacja: mów. Esc: inny oddech.']);
  assert.strictEqual(mowa[mowa.length - 1], O.kwestie(N)[0]);
  assert.strictEqual(el['cz-od-kolo'].getAttribute('data-skala'), '0.55', 'koło małe przed startem');
  el['cz-od-zacznij'].click();
  const trwa = () => [el['cz-od-postep'].textContent, el['cz-od-faza'].textContent, el['cz-od-licznik'].textContent, el['cz-od-trwa'].getAttribute('data-faza'), el['cz-od-kolo'].getAttribute('data-skala')];
  assert.deepStrictEqual(trwa(), ['Cykl 1 z 4', 'Wdech', '4', 'wdech', '1']);
  assert.strictEqual(el['cz-od-klawisze'].textContent, 'Spacja albo Esc: stop.');
  zegar.tik(1); assert.strictEqual(el['cz-od-licznik'].textContent, '3', 'licznik co sekundę');
  zegar.tik(3); assert.deepStrictEqual(trwa(), ['Cykl 1 z 4', 'Zatrzymanie', '7', 'zatrzymanie', '1']);
  zegar.tik(7); assert.deepStrictEqual(trwa(), ['Cykl 1 z 4', 'Wydech', '8', 'wydech', '0.55']);
  zegar.tik(8); assert.deepStrictEqual(trwa(), ['Cykl 2 z 4', 'Wdech', '4', 'wdech', '1']);
  el['cz-od-stop'].click();
  assert.deepStrictEqual([el['cz-scena'].getAttribute('data-oddech'), el['cz-od-wynik'].textContent, el['cz-od-kolo'].getAttribute('data-skala'), zegar.aktywne.size], ['po', 'Stop w cyklu 2 z 4', '0.55', 0]);
  assert.strictEqual(el['cz-od-klawisze'].textContent, 'Enter: jeszcze raz. O: inny oddech. Spacja: mów. Esc: powrót do rozmowy.');
  el['cz-od-jeszcze'].click(); assert.deepStrictEqual(trwa().slice(0, 3), ['Cykl 1 z 4', 'Wdech', '4'], 'jeszcze raz od pierwszego cyklu');
  zegar.tik(76);
  assert.deepStrictEqual([el['cz-scena'].getAttribute('data-oddech'), el['cz-od-wynik'].textContent], ['po', 'Zrobione 4 z 4 cykli · razem 1:16']);
  el['cz-od-inny-po'].click(); assert.strictEqual(el['cz-scena'].getAttribute('data-oddech'), 'wybor');
  tech[1].click();
  assert.deepStrictEqual(['cz-od-nazwa', 'cz-od-fazy', 'cz-od-plan'].map((id) => el[id].textContent), ['Box', 'Wdech 4 s · zatrzymanie 4 s · wydech 4 s · zatrzymanie 4 s', '6 cykli · razem 1:36']);
  assert.strictEqual(tech.length, 2, 'lista nie rośnie przy ponownym wyborze');
  /* koło w każdej fazie: skala z zakładki Oddech aplikacji (wdech 1, wydech 0,55, zatrzymanie trzyma poprzednią) */
  for (const id of ['box', '478']) {
    if (id === '478') { el['cz-od-stop'].click(); el['cz-od-inny-po'].click(); tech[0].click(); }
    el['cz-od-zacznij'].click();
    const skale = [];
    for (const f of BT[id].phases) { skale.push(Number(el['cz-od-kolo'].getAttribute('data-skala'))); zegar.tik(f.sec); }
    assert.deepStrictEqual(skale, j(BT[id].phases.map((f) => f.scale)), 'skale koła jak w aplikacji: ' + id);
  }
  el['cz-od-stop'].click();
  const przedPowrotem = ciszy;
  el['cz-od-wroc-po'].click();
  assert.deepStrictEqual([el['cz-scena'].getAttribute('data-oddech'), el['cz-oddech'].hidden, el['cz-kwestie'].hidden, el['cz-odpowiedz'].textContent, ciszy], [null, true, false, '', przedPowrotem + 1],
    'powrót: rząd wejść jak był, napisy oddechu znikają, Czesław milknie');
  el['cz-oddech-wejscie'].click(); el['cz-od-wroc'].click();
  assert.strictEqual(el['cz-scena'].getAttribute('data-oddech'), null, 'powrót także z wyboru');
  assert.ok(zmian >= 12, 'strona dopasowuje napisy po każdej zmianie układu');
  /* fokus: przycisk, który znika z fazą, oddaje fokus stronie; klik myszą nie zostawia fokusu */
  el['cz-oddech-wejscie'].focus(); el['cz-oddech-wejscie'].click(0);
  assert.deepStrictEqual([el['cz-scena'].getAttribute('data-oddech'), dokument.activeElement], ['wybor', null]);
  tech[0].focus(); tech[0].click(1);
  el['cz-od-zacznij'].focus(); el['cz-od-zacznij'].click(0);
  assert.deepStrictEqual([el['cz-scena'].getAttribute('data-oddech'), dokument.activeElement], ['trwa', null], 'Enter na „Zaczynamy”: spacja trafi do stopu, nie do ukrytego przycisku');
  let cudzy = 0; dokument.activeElement = { blur() { cudzy++; } };
  el['cz-od-stop'].click(1);
  assert.deepStrictEqual([el['cz-scena'].getAttribute('data-oddech'), cudzy], ['po', 0], 'fokus poza przyciskami oddechu zostaje nietknięty');
  dokument.activeElement = null; el['cz-od-wroc-po'].click(1);
  const zbior = new Set(O.kwestie(N));
  for (const x of mowa) assert.ok(zbior.has(x), 'na liście nagrań: ' + x);
});

/* ── 11. funkcja głosu ── */
test('(11) funkcja głosu: zdania oddechu i poleceń na liście gotowych, stara lista bez zmian; zdania czyste dla głosu, bez cyfr i bez rodzaju', async () => {
  const G = await import(pathToFileURL(path.join(KORZEN, 'supabase', 'functions', '_shared', 'czeslaw-glos.mjs')).href);
  const stare = G.listaGotowych(K, T.kwestie(N)), doszly = O.kwestie(N).concat(Z.kwestie()), nowe = G.listaGotowych(K, T.kwestie(N).concat(doszly));
  assert.ok(stare.length > 100);
  assert.deepStrictEqual(nowe.slice(0, stare.length), stare, 'gotowe wejścia i zdania treningu bez zmian i w tej samej kolejności');
  assert.deepStrictEqual(nowe.slice(stare.length), doszly.filter((x) => !stare.includes(x)));
  assert.strictEqual(new Set(doszly).size, doszly.length, 'bez powtórek');
  assert.deepStrictEqual(Z.kwestie(), ['Pokazuję analizę na ekranie.', 'Pasuje więcej niż jedna osoba z listy. Którą wybrać?','Nie wiem, czyj to trening. Powiedz imię z listy albo wybierz osobę na ekranie.',
    'Na tym koncie analizuję tylko własne treningi. Powiedz: przeanalizuj mój trening.', 'Chwila, poprzednia analiza jeszcze trwa.']);
  const NBSP = String.fromCharCode(0xa0), PAUZA = String.fromCharCode(0x2014);
  for (const z of doszly) {
    assert.strictEqual(G.czyscTekst(z), z, z);
    assert.strictEqual(SC.doGlosu(z), z, 'bez zamian przed głosem: ' + z);
    assert.ok(!z.includes(NBSP) && !z.includes(PAUZA) && !/\d/.test(z) && z.length <= 600, z);
    for (const r of RODZAJ) assert.ok(!r.test(z), 'forma bez rodzaju: ' + z);
    assert.match(z, /^[A-ZĄĆĘŁŃÓŚŹŻ].*[.?!]$/u, 'pełne zdanie: ' + z);
  }
  assert.ok(!doszly.some((x) => /Klawisze|Spacja|Esc/.test(x)), 'podpowiedzi klawiszy są tylko na ekranie');
  const kod = bezKomentarzy(INDEX_GLOS);
  assert.match(kod, /import "\.\.\/\.\.\/\.\.\/js\/czeslaw-kwestie\.js";\nimport "\.\.\/\.\.\/\.\.\/js\/cwiczenia-nazwy\.mjs";\nimport "\.\.\/\.\.\/\.\.\/js\/czeslaw-trening\.mjs";\nimport "\.\.\/\.\.\/\.\.\/js\/czeslaw-oddech\.mjs";\nimport "\.\.\/\.\.\/\.\.\/js\/czeslaw-zamiar\.mjs";/);
  assert.match(kod, /const GOTOWE = listaGotowych\(\(globalThis as any\)\.BM_CZESLAW_KWESTIE, \(globalThis as any\)\.BM_CZESLAW_TRENING\.kwestie\(\(globalThis as any\)\.BM_CWICZENIA_NAZWY\)\n {2}\.concat\(\(globalThis as any\)\.BM_CZESLAW_ODDECH\.kwestie\(\(globalThis as any\)\.BM_CWICZENIA_NAZWY\), \(globalThis as any\)\.BM_CZESLAW_ZAMIAR\.kwestie\(\)\)\);/);
  assert.strictEqual((INDEX_GLOS.match(/\bGOTOWE\b/g) || []).length, 2, 'blizna 616: jedna lista, jedno użycie');
  const g = vm.createContext({});
  for (const n of ['kwestie', 'nazwy', 'trening', 'oddech', 'zamiar']) vm.runInContext(PLIKI[n], g, { filename: n });
  assert.deepStrictEqual(j(G.listaGotowych(g.BM_CZESLAW_KWESTIE, g.BM_CZESLAW_TRENING.kwestie(g.BM_CWICZENIA_NAZWY).concat(g.BM_CZESLAW_ODDECH.kwestie(g.BM_CWICZENIA_NAZWY), g.BM_CZESLAW_ZAMIAR.kwestie()))), j(nowe),
    'funkcja liczy tę samą listę co test (kolejność importów)');
});

/* ── 12. bez danych zdrowotnych i osób ── */
test('(12) bez danych zdrowotnych i osób: moduły bez sieci, pamięci, zegara i losu; stanowisko daje głosowi tylko zdania z listy', () => {
  for (const [n, plik] of [['zamiar', PLIKI.zamiar], ['oddech', PLIKI.oddech]]) {
    const kod = bezKomentarzy(plik);
    assert.ok(!/^\s*(import|export)\s/m.test(plik), n + ': zwykły skrypt');
    assert.ok(!/fetch\(|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|indexedDB|document\.cookie|\bsb\b|supabase|\.rpc\(|SB_FN_URL|SB_KEY/.test(kod), n + ': bez sieci, bazy i pamięci');
    assert.ok(!/Date\.now|new Date\(|Math\.random|performance\./.test(kod), n + ': bez własnego zegara i losu');
    assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function\(/.test(kod), n + ': tekst tylko przez textContent');
    assert.ok(!/pytaj|mozg|tętn|puls|samopocz|\brpe\b|athlete|kcal|kalori|console\./i.test(kod), n + ': bez modelu, danych zdrowia i logów');
  }
  assert.ok(!/BM_CZESLAW|mow\(|speech/i.test(bezKomentarzy(PLIKI.analiza)), 'moduł analizy nie zna głosu: wynik zostaje w polu analizy');
  /* losowe zdania przez stanowisko z prawdziwymi silnikami: każde zdanie dla głosu z listy, żadne nie niesie imienia */
  const los = mulberry32(37), r = (n) => Math.floor(los() * n);
  const zegar = zegarAtrapa(), an = atrapaAnalizy(OSOBY.slice());
  const tr = T.silnik({ N, zegar, mow: () => {} }), od = O.silnik({ N, zegar, mow: () => {} });
  const st = Z.stanowisko({ trening: () => tr, oddech: () => od, analiza: () => an });
  const SLOWA = ['przeanalizuj', 'trening', 'Olka', 'Ali', 'Testowej', 'Próbnej', 'Zenona', 'mój', 'jak', 'poszedł', 'zróbmy', 'core', 'oddech', 'box', 'Wim', 'zaczynamy', 'proszę', 'analizę', 'pokaż', 'Kasi', 'Pawła'];
  const lista = new Set(Z.kwestie().concat([''])), ids = new Set();
  for (let i = 0; i < 3000; i++) {
    if (tr.stan().faza === 'trwa' && r(3) === 0) tr.zakoncz();
    if (od.stan().faza === 'trwa' && r(3) === 0) od.zatrzymaj();
    an.trwa = r(10) === 0;
    const w = st.obsluz(Array.from({ length: 1 + r(5) }, () => SLOWA[r(SLOWA.length)]).join(' '));
    if (!w) continue;
    ids.add(w.id);
    assert.ok(lista.has(w.powiedz), w.powiedz);
    for (const o of OSOBY.filter((x) => x.imie)) for (const s of o.nazwa.split(' ')) assert.ok(!w.powiedz.includes(s), 'imię w głosie: ' + w.powiedz);
  }
  for (const x of ['analiza', 'analiza-ktora', 'analiza-nie-ma', 'analiza-trwa', 'trening', 'oddech', 'oddech-mocy', 'start']) assert.ok(ids.has(x), 'losowanie trafiło w ' + x + ': ' + [...ids]);
});

/* ── 13. strona i arkusz ── */
test('(13) strona i arkusz: wpięcie i kolejność; tryb oddechu chowa rozmowę, wejścia i kartę analizy; arkusz na tokenach', () => {
  assert.ok(DEMO.includes('<script src="js/czeslaw-analiza.mjs"></script>\n<link rel="stylesheet" href="css/czeslaw-oddech.css">\n<script src="js/czeslaw-oddech.mjs"></script>\n<script src="js/czeslaw-zamiar.mjs"></script>\n</head>'),
    'nowe pliki po analizie (kolejność 612b i 624 bez zmian), przed treścią strony');
  assert.ok(DEMO.includes('<button type="button" class="cz-trening-wejscie" id="cz-trening-wejscie" hidden>Trening</button>\n  <button type="button" class="cz-oddech-wejscie" id="cz-oddech-wejscie" hidden>Oddech</button>\n'));
  const iTr = DEMO.indexOf('<section class="cz-trening"'), iOd = DEMO.indexOf('<section class="cz-oddech"'), iMow = DEMO.indexOf('<button type="button" class="cz-mow"');
  assert.ok(iTr > 0 && iOd > iTr && iMow > iOd && DEMO.indexOf('</section>', iOd) < iMow, 'panel oddechu za panelem treningu, nad mikrofonem');
  assert.strictEqual(DEMO.split('<section class="cz-oddech"').length, 2);
  assert.ok(DEMO.includes('<p class="cz-od-uwaga">Bez oddechu mocy: w grupie na stojąco grozi zawrotami głowy i omdleniem.</p>'));
  const idModulu = [...PLIKI.oddech.matchAll(/(?:\$|klik|tekst)\("(cz-[a-z-]+)"/g)].map((m) => m[1]).filter((x) => !x.endsWith('-')).concat(['cz-od-wybor', 'cz-od-przed', 'cz-od-trwa', 'cz-od-po']);
  assert.ok(idModulu.length >= 20, 'moduł sięga po identyfikatory strony: ' + idModulu.length);
  for (const id of new Set(idModulu)) assert.ok(DEMO.includes(' id="' + id + '"'), 'identyfikator modułu jest na stronie: ' + id);
  assert.ok(DEMO.includes('    var stanowisko = null;\n    var scena = window.BM_CZESLAW.scena({'));
  assert.ok(DEMO.includes("      teraz: function () { return Date.now(); },\n      zamiar: function (t) { return stanowisko ? stanowisko.obsluz(t) : null; },\n      rozgrzej: rozgrzej,\n      mozg: true,\n      pytaj: pytajMozg\n    });"),
    'zamiar przed rozgrzewką: kolejność opcji z 625a zostaje');
  assert.ok(DEMO.includes('    var oddech = window.BM_CZESLAW_ODDECH ? window.BM_CZESLAW_ODDECH.podlacz({ dokument: document, N: window.BM_CWICZENIA_NAZWY, zegar: window, mow: function (t) { scena.mow(t); }, cisza: scena.cisza, poZmianie: dopasujOdpowiedz }) : null;'),
    'oddech dostaje tylko stronę, listę, zegar, mowę, ciszę i dopasowanie napisów');
  assert.ok(DEMO.includes("    if (window.BM_CZESLAW_ZAMIAR) stanowisko = window.BM_CZESLAW_ZAMIAR.stanowisko({ trening: function () { return trening; }, oddech: function () { return oddech; }, analiza: function () { return analiza; } });"));
  assert.ok(DEMO.includes("    function otwarty(p) { return !!p && p.stan().faza !== 'rozmowa'; }"));
  assert.ok(DEMO.includes("      if (!otwarty(oddech) && trening && trening.klawisz(ev)) return;\n      if (!otwarty(trening) && oddech && oddech.klawisz(ev)) return;\n      if (ev.code === 'Space')"),
    'klawisze idą do otwartego panelu, dopiero potem spacja mikrofonu, F, H i cyfry');
  assert.ok(DEMO.includes(" } }).then(function (a) { analiza = a || null; }, function () {});"), 'uchwyt analizy po wczytaniu listy; błąd = bez poleceń analizy');
  for (const x of ['BM_CZESLAW_ODDECH', 'BM_CZESLAW_ZAMIAR']) assert.strictEqual((DEMO.match(new RegExp(x, 'g')) || []).length, 2, x);
  const i = (s) => DEMO.indexOf(s);
  assert.ok(i('var trening = ') < i('var oddech = ') && i('var oddech = ') < i('stanowisko = window.BM_CZESLAW_ZAMIAR') && i('stanowisko = window.BM_CZESLAW_ZAMIAR') < i("document.addEventListener('keydown'") &&
    i("document.addEventListener('keydown'") < i('window.CzeslawAnaliza.start('), 'kolejność wpięcia');

  assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(CSS) && !/rgba?\(/.test(CSS), 'bez surowych kolorów');
  for (const t of new Set((CSS.match(/var\(--st-[a-z0-9-]+/g) || []).map((x) => x.slice(4)))) assert.ok(STYL.includes(t + ':'), 'token istnieje: ' + t);
  assert.ok(CSS.includes('.cz-scena[data-oddech] .cz-oddech-wejscie, .cz-scena[data-oddech] .cz-trening-wejscie, .cz-scena[data-oddech] .cz-mow, .cz-scena[data-oddech] .cz-pisz, .cz-scena[data-oddech] .cz-kwestie, .cz-scena[data-oddech] .cz-zla, .cz-scena[data-oddech] .cz-pytanie, .cz-scena[data-oddech] .cz-analiza { display: none; }'),
    'oddech chowa rozmowę, oba wejścia i kartę analizy (wynik jednej osoby nie stoi przed grupą)');
  assert.ok(CSS.includes('.cz-scena[data-trening] .cz-oddech-wejscie { display: none; }'));
  assert.ok(CSS.includes('.cz-oddech[hidden], .cz-oddech [hidden] { display: none; }'), 'display: flex nie wygrywa z hidden');
  assert.ok(CSS.includes('.cz-oddech-wejscie[hidden] { display: none; }'));
  assert.ok(CSS.includes('.cz-scena[data-oddech] .cz-napisy { height: 150px; }') && CSS.includes('.cz-scena[data-oddech="wybor"] .cz-napisy { display: none; }'));
  assert.ok(CSS.includes('@media (prefers-reduced-motion: reduce) { .cz-od-kolo { transition: none; } }'), '„mniej ruchu”: koło bez przejścia');
  assert.match(CSS, /\.cz-od-kolo \{[^}]*transform: scale\(var\(--cz-od-skala, 0\.55\)\); transition: transform var\(--cz-od-czas, 0s\) linear; \}/);
});

/* ── 14. postać ── */
test('(14) postać: kwestia o analizie aktualna (ekran stanowiska), cytowane w niej polecenia rozpoznaje stanowisko', async () => {
  const { POSTAC } = await import(pathToFileURL(path.join(KORZEN, 'supabase', 'functions', '_shared', 'czeslaw-postac.mjs')).href);
  const W = await import(pathToFileURL(path.join(KORZEN, 'tools', 'czeslaw-wzorce.mjs')).href);
  assert.ok(!/będzie w aplikacji|tu jeszcze jej nie robię/.test(POSTAC), 'stara kwestia zniknęła');
  const linia = POSTAC.split('\n').find((l) => l.includes('Prośba o analizę treningu:'));
  assert.ok(!/aciśnij|kliknij|przycisk/i.test(linia), 'bez przycisków: polecenie głosem');
  const cytaty = [...linia.matchAll(/„([^”]+)”/g)].map((m) => m[1]);
  assert.deepStrictEqual(cytaty, ['przeanalizuj mój trening', 'przeanalizuj trening']);
  assert.deepStrictEqual(j(roz(cytaty[0])), A('ja'));
  assert.deepStrictEqual(j(roz(cytaty[1])), A(null));
  assert.deepStrictEqual(j(roz(cytaty[1] + ' Olka')), A('o1'), '„z imieniem zawodnika”');
  const przyklad = POSTAC.split('\n').find((l) => l.startsWith('Czesław: Analizę pokazuję na ekranie.'));
  assert.ok(przyklad, 'przykład w opisie postaci');
  for (const c of [...przyklad.matchAll(/„([^”]+)”/g)].map((m) => m[1])) assert.ok(roz(c) && roz(c).typ === 'analiza', c);
  const p = WZORCE.pytania.find((x) => x.id === 'analiza-treningu');
  assert.deepStrictEqual(W.ocen(przyklad.slice(9), p, WZORCE).uwagi, [], 'przykład przechodzi wzorzec zestawu');
  assert.ok(Z.ZDANIA.tylkoMoje.endsWith('Powiedz: przeanalizuj mój trening.') && roz('przeanalizuj mój trening').kto === 'ja', 'zdanie stanowiska podaje działające polecenie');
});
