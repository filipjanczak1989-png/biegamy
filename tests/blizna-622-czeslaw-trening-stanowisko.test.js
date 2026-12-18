// blizna-622: trening z Czesławem na stanowisku (czeslaw-demo.html) na tej samej liście co zakładka Wzmacnianie w aplikacji.
// Pilnuje:
//   1  jedna lista: skład i opis programów, strony ćwiczeń i ustawienia obwodu są tylko w js/cwiczenia-nazwy.mjs; zawodnik.html czyta je
//      z pliku (PROGRAMS bez desc i exerciseIds, EXERCISES bez strony, CIRCUIT_CFG i zakresy suwaków z pliku), suwaki mają te same zakresy;
//   2  zdania Czesława: dokładne brzmienie, liczebniki i odmiana, formy bez rodzaju, policzalna lista bez powtórek, każde zdanie czyste dla głosu;
//   3  przebieg na atrapie zegara: core, dwie rundy, od wyboru do końca (zdania i sekundy), zmiana strony w połowie, czas pracy;
//   4  pauza, dalej i wstecz jak w obwodzie aplikacji; pominięta praca zabiera „Dobra robota”, powtórka nie; dawka tylko w zakresach;
//   5  klawisze: T otwiera, spacja tylko pauzuje, cyfry wybierają program, Enter zaczyna, Esc w trakcie nic nie kończy, F i Tab działają;
//   6  losowe przejścia: każde wypowiedziane zdanie jest na liście nagrań, stan zawsze w zakresie, najwyżej jeden zegar;
//   7  stanowisko na atrapie strony (identyfikatory z czeslaw-demo.html): przycisk, wybór, dawka, przed, w trakcie, pauza, koniec, powrót;
//   8  funkcja głosu: zdania treningu są na liście gotowych (nagranie raz, potem z pliku), stara lista bez zmian, strona wysyła je bez zmian;
//   9  bez danych zdrowotnych: moduł bez sieci, bazy, pamięci przeglądarki, modelu i własnego zegara; stanowisko podaje mu tylko mowę;
//  10  arkusz na tokenach, tryb treningu chowa mikrofon, wejścia, pisanie i pasek „Zła odpowiedź”; strona wpina moduł bez zmiany skrótów rozmowy.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { pathToFileURL } = require('node:url');

const KORZEN = path.join(__dirname, '..');
const czytaj = (...p) => fs.readFileSync(path.join(KORZEN, ...p), 'utf8').replace(/\r\n/g, '\n');
const NAZWY_PLIK = czytaj('js', 'cwiczenia-nazwy.mjs');
const TRENING_PLIK = czytaj('js', 'czeslaw-trening.mjs');
const HTML = czytaj('zawodnik.html');
const DEMO = czytaj('czeslaw-demo.html');
const CSS = czytaj('css', 'czeslaw-trening.css');
const STYL = czytaj('css', 'styl-biegamy.css');
const SCENA_PLIK = czytaj('js', 'czeslaw-demo.mjs');
const INDEX = czytaj('supabase', 'functions', 'czeslaw-glos', 'index.ts');

vm.runInThisContext(NAZWY_PLIK, { filename: 'cwiczenia-nazwy.mjs' });
vm.runInThisContext(TRENING_PLIK, { filename: 'czeslaw-trening.mjs' });
vm.runInThisContext(SCENA_PLIK, { filename: 'czeslaw-demo.mjs' });
const N = globalThis.BM_CWICZENIA_NAZWY, T = globalThis.BM_CZESLAW_TRENING, SC = globalThis.BM_CZESLAW;
const klon = (x) => JSON.parse(JSON.stringify(x));
const bezKomentarzy = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

function zegarAtrapa() {
  let nr = 0;
  const aktywne = new Map();
  const z = {
    sekundy: 0, aktywne,
    setInterval(f, ms) { assert.strictEqual(ms, 1000, 'sekunda obwodu'); nr++; aktywne.set(nr, f); return nr; },
    clearInterval(id) { aktywne.delete(id); },
    tik(n = 1) {
      for (let i = 0; i < n; i++) {
        assert.ok(aktywne.size <= 1, 'najwyżej jeden zegar naraz');
        const f = [...aktywne.values()][0];
        z.sekundy++;
        if (f) f();
      }
    }
  };
  return z;
}
function nowy(dane) {
  const zegar = zegarAtrapa(), mowa = [];
  let ciszy = 0;
  const t = T.silnik({ N: dane || N, zegar, mow: (x) => mowa.push({ t: zegar.sekundy, x }), cisza: () => { ciszy++; }, naZmiane: () => {} });
  return { t, zegar, mowa, ciszy: () => ciszy, ostatnie: () => (mowa.length ? mowa[mowa.length - 1].x : '') };
}
function kl(key, dodatki) {
  let p = 0;
  const ev = Object.assign({ key, code: key === ' ' ? 'Space' : '', repeat: false, target: { tagName: 'BODY' }, preventDefault() { p++; } }, dodatki || {});
  return { ev, zablokowany: () => p };
}

/* ── 1. jedna lista ── */
test('(1) jedna lista: skład, opis, strony i obwód tylko w js/cwiczenia-nazwy.mjs, zawodnik.html czyta je z pliku', () => {
  assert.deepStrictEqual(Object.keys(N), ['cwiczenia', 'programy', 'oddech', 'synonimy', 'sklad', 'poCo', 'strony', 'obwod', 'obrazy', 'oddechFazy'], 'obrazy od blizna-622b (pilnuje tests/blizna-622b), fazy oddechu od blizna-637');
  assert.deepStrictEqual(Object.keys(N.sklad), Object.keys(N.programy), 'każdy program ma skład, w tej samej kolejności co nazwy');
  assert.deepStrictEqual(Object.keys(N.poCo), Object.keys(N.programy));
  for (const [id, sklad] of Object.entries(N.sklad)) {
    assert.ok(sklad.length >= 4, id);
    for (const k of sklad) assert.ok(typeof N.cwiczenia[k] === 'string', id + ': ' + k);
    assert.match(N.poCo[id], /^\p{Lu}.*\.$/u, id);
  }
  assert.deepStrictEqual([...N.sklad.pelny].sort(), Object.keys(N.cwiczenia).sort(), 'pełny zestaw = wszystkie ćwiczenia, każde raz');
  assert.deepStrictEqual(N.strony, { wykrok: 'noga', wykrokRotacja: 'strona', mostekJednonoz: 'noga', plankBok: 'strona', jaskolka: 'noga' });
  assert.deepStrictEqual(N.obwod, { praca: 40, przerwa: 20, rundy: 2, przygotowanie: 10, zakres: { praca: [20, 60, 5], przerwa: [10, 40, 5], rundy: [1, 5, 1] } });

  const wytnij = (od, doT) => { const a = HTML.indexOf(od), b = HTML.indexOf(doT, a + 1); assert.ok(a > -1 && b > a, od); return HTML.slice(a, b); };
  const programy = wytnij('const PROGRAMS = [', '];');
  const cwiczenia = wytnij('const EXERCISES = {', '};');
  assert.ok(!/\bdesc\s*:|exerciseIds\s*:/.test(programy), 'PROGRAMS bez opisu i składu');
  assert.ok(!/strony\s*:/.test(cwiczenia), 'EXERCISES bez stron');
  assert.match(HTML, /const _OBWOD = \(window\.BM_CWICZENIA_NAZWY && window\.BM_CWICZENIA_NAZWY\.obwod\) \|\| \{ zakres: \{\} \};\nconst CIRCUIT_CFG = \{ work: _OBWOD\.praca, rest: _OBWOD\.przerwa, rounds: _OBWOD\.rundy, prep: _OBWOD\.przygotowanie \};/);
  assert.ok(!/n\(c\.(work|rest|rounds), \d/.test(HTML), 'zakresy _czytajCfg nie są wpisane liczbami');
  for (const [id, klucz] of [['cc-work', 'praca'], ['cc-rest', 'przerwa'], ['cc-rounds', 'rundy']]) {
    const m = new RegExp('<input id="' + id + '" type="range" min="(\\d+)" max="(\\d+)" step="(\\d+)" value="(\\d+)"').exec(HTML);
    assert.ok(m, id);
    assert.deepStrictEqual(m.slice(1, 4).map(Number), N.obwod.zakres[klucz], 'suwak ' + id + ' ma zakres z pliku');
    assert.strictEqual(Number(m[4]), N.obwod[klucz], 'suwak ' + id + ' startuje od wartości z pliku');
  }

  /* kod Ciała z zawodnik.html uruchomiony z prawdziwym plikiem: po bloku M3c programy, strony i obwód są z pliku */
  function swiat(dane, zapisane) {
    const ctx = { window: { BM_CWICZENIA_NAZWY: dane, assetUrl: (x) => x }, console, localStorage: { getItem: () => (zapisane ? JSON.stringify(zapisane) : null) },
      document: { getElementById: () => null, querySelectorAll: () => [] } };
    vm.runInNewContext(wytnij('const EX_BASE = ', 'const BREATH_TECHNIQUES = {') + wytnij('const BREATH_TECHNIQUES = {', 'const BREATH = {')
      + ';globalThis.S = { EXERCISES, PROGRAMS, CIRCUIT_CFG, CIRCUIT };', ctx);
    return ctx.S;
  }
  const S = swiat(N);
  assert.deepStrictEqual(klon(S.PROGRAMS.map((p) => [p.id, p.name, p.desc, p.exerciseIds])), Object.keys(N.sklad).map((id) => [id, N.programy[id], N.poCo[id], N.sklad[id]]));
  assert.deepStrictEqual(klon(Object.fromEntries(Object.keys(S.EXERCISES).filter((k) => S.EXERCISES[k].strony).map((k) => [k, S.EXERCISES[k].strony]))), N.strony);
  assert.deepStrictEqual(klon(S.CIRCUIT_CFG), { work: 40, rest: 20, rounds: 2, prep: 10 });
  const S2 = swiat(N, { work: 45, rest: 15, rounds: 9 }); S2.CIRCUIT._czytajCfg();
  assert.deepStrictEqual(klon(S2.CIRCUIT_CFG), { work: 45, rest: 15, rounds: 2, prep: 10 }, 'zapisane ustawienia tylko z zakresów pliku');
  const inne = klon(N); inne.obwod.zakres.praca = [20, 70, 5]; inne.obwod.praca = 50;
  const S3 = swiat(inne, { work: 65 }); S3.CIRCUIT._czytajCfg();
  assert.deepStrictEqual([S3.CIRCUIT_CFG.work, S3.CIRCUIT_CFG.rest], [65, 20], 'zakres i wartość domyślna obwodu idą z pliku');
  const S4 = swiat(Object.assign(klon(N), { sklad: Object.assign(klon(N.sklad), { core: ['plank', 'mostek'] }) }));
  assert.deepStrictEqual(klon(S4.PROGRAMS.find((p) => p.id === 'core').exerciseIds), ['plank', 'mostek'], 'skład programu w aplikacji idzie z pliku');
});

/* ── 2. zdania ── */
const RODZAJ = [/(?<!\p{L})\p{L}*(łeś|łaś|łem|łam|łyście|łyśmy|liście|liśmy)(?!\p{L})/u, /(?<!\p{L})(gotow[yaie]|gotowi|zmęczon\p{L}*|sam[aiy]?|zdrow[yaie])(?!\p{L})/iu];
test('(2) zdania: brzmienie, liczebniki, odmiana i formy bez rodzaju; lista policzalna i czysta dla funkcji głosu', () => {
  for (const zly of ['Zrobiłeś to.', 'zrobiłaś', 'Gotowi?', 'Jesteś zmęczona', 'Sama wiesz']) assert.ok(RODZAJ.some((r) => r.test(zly)), 'wzorzec łapie: ' + zly);
  const L = T.LINIE, p = (id, rundy) => T.plan(N, id, { rundy });
  assert.strictEqual(L.wstep(p('core', 2)), 'Core dla biegacza. Mocny środek to stabilny bieg i mniej kontuzji. Sześć ćwiczeń, dwie rundy. Jak coś boli, przerywamy i mówimy trenerowi.');
  assert.strictEqual(L.wstep(p('pelny', 1)), 'Pełny zestaw. Kompletny trening, wszystkie ćwiczenia. Szesnaście ćwiczeń, jedna runda. Jak coś boli, przerywamy i mówimy trenerowi.');
  assert.strictEqual(L.wstep(p('rozgrzewka', 5)), 'Rozgrzewka biegacza. Aktywacja przed biegiem: obudź mięśnie i stawy. Cztery ćwiczenia, pięć rund. Jak coś boli, przerywamy i mówimy trenerowi.');
  assert.strictEqual(L.wstep(p('gora', 3)), 'Góra ciała. Klatka, ramiona, plecy: siła górnej połowy. Cztery ćwiczenia, trzy rundy. Jak coś boli, przerywamy i mówimy trenerowi.');
  const c = (k) => T.plan(N, 'pelny').cwiczenia.find((x) => x.id === k);
  assert.strictEqual(L.przygotowanie(c('przysiad')), 'Przygotowanie. Pierwsze ćwiczenie: przysiady.');
  assert.strictEqual(L.start(c('przysiad')), 'Przysiady. Start!');
  assert.strictEqual(L.start(c('wykrok')), 'Wykroki. Połowa czasu na każdą nogę. Start!');
  assert.strictEqual(L.start(c('plankBok')), 'Deska bokiem. Połowa czasu na każdą stronę. Start!');
  assert.strictEqual(L.zmiana(c('jaskolka')), 'Zmiana nogi!');
  assert.strictEqual(L.zmiana(c('wykrokRotacja')), 'Zmiana strony!');
  assert.strictEqual(L.przerwa(c('deadBug'), false), 'Przerwa. Następne ćwiczenie: martwy robak.');
  assert.strictEqual(L.przerwa(c('przysiad'), true), 'Koniec rundy. Przerwa. Następne ćwiczenie: przysiady.');
  assert.strictEqual(L.koniec(true), 'Koniec treningu. Dobra robota! Chwila spokojnego oddechu, a dalej prowadzi trener.');
  assert.strictEqual(L.koniec(false), 'Koniec treningu. Chwila spokojnego oddechu, a dalej prowadzi trener.');
  assert.deepStrictEqual([L.pauza(), L.wracamy()], ['Pauza.', 'Wracamy.']);

  const rundy = (n) => n + ' ' + T.odmiana(n, ['runda', 'rundy', 'rund']);
  assert.deepStrictEqual([1, 2, 4, 5, 11, 12, 14, 21, 22, 24, 25, 112].map(rundy), ['1 runda', '2 rundy', '4 rundy', '5 rund', '11 rund', '12 rund', '14 rund', '21 rund', '22 rundy', '24 rundy', '25 rund', '112 rund']);
  assert.deepStrictEqual([[1, 'z'], [2, 'z'], [1, 'n'], [2, 'n'], [16, 'n'], [20, 'z'], [21, 'n']].map(([n, r]) => T.slownie(n, r)), ['jedna', 'dwie', 'jedno', 'dwa', 'szesnaście', 'dwadzieścia', '21']);

  const lista = T.kwestie(N);
  assert.strictEqual(lista.length, 100, '6 programów × 5 rund + 16 ćwiczeń × 4 (przygotowanie, start, przerwa, koniec rundy) + 2 zmiany + 2 końce + pauza i powrót');
  assert.strictEqual(new Set(lista).size, lista.length, 'bez powtórek');
  for (const z of lista) {
    assert.strictEqual(z, z.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim(), 'czyste: ' + z);
    assert.ok(z.length <= 600, z);
    assert.ok(!/[\u00a0\u2013\u2014]/.test(z), 'bez twardej spacji i długich myślników: ' + z);
    assert.ok(!RODZAJ.some((r) => r.test(z)), 'bez rodzaju: ' + z);
    assert.strictEqual(SC.doGlosu(z), z, 'strona wysyła zdanie bez zmian (inaczej nie trafi w nagranie): ' + z);
  }
  assert.deepStrictEqual(T.kwestie({}), [], 'bez danych nic');
});

/* ── 3. pełny przebieg ── */
test('(3) core, dwie rundy: od wyboru do końca, zdania i sekundy jak w obwodzie aplikacji', () => {
  const a = nowy();
  assert.strictEqual(a.t.wybierz('core'), false, 'wybór tylko po otwarciu');
  assert.strictEqual(a.t.otworz(), true);
  assert.strictEqual(a.ciszy(), 1, 'wejście w trening ucisza bieżącą wypowiedź');
  assert.strictEqual(a.t.wybierz('nie-ma'), false);
  assert.strictEqual(a.t.wybierz('core'), true);
  assert.strictEqual(a.zegar.aktywne.size, 0, 'przed treningiem zegar stoi: zaczyna trener');
  assert.strictEqual(a.t.zacznij(), true);
  a.zegar.tik(709);
  assert.strictEqual(a.t.stan().faza, 'trwa');
  a.zegar.tik(1);
  const male = ['deska', 'deska bokiem', 'martwy robak', 'mostek', 'brzuszki', 'skręty tułowia'];
  const duze = ['Deska', 'Deska bokiem', 'Martwy robak', 'Mostek', 'Brzuszki', 'Skręty tułowia'];
  const ocz = [[0, 'Core dla biegacza. Mocny środek to stabilny bieg i mniej kontuzji. Sześć ćwiczeń, dwie rundy. Jak coś boli, przerywamy i mówimy trenerowi.'],
    [0, 'Przygotowanie. Pierwsze ćwiczenie: deska.']];
  let t = 10;
  for (let r = 1; r <= 2; r++) {
    for (let i = 0; i < 6; i++) {
      ocz.push([t, duze[i] + (i === 1 ? '. Połowa czasu na każdą stronę.' : '.') + ' Start!']);
      if (i === 1) ocz.push([t + 20, 'Zmiana strony!']);
      t += 40;
      if (r === 2 && i === 5) break;
      ocz.push([t, (i === 5 ? 'Koniec rundy. ' : '') + 'Przerwa. Następne ćwiczenie: ' + male[(i + 1) % 6] + '.']);
      t += 20;
    }
  }
  ocz.push([710, 'Koniec treningu. Dobra robota! Chwila spokojnego oddechu, a dalej prowadzi trener.']);
  assert.strictEqual(t, 710, '10 + 12 × 40 + 11 × 20');
  assert.deepStrictEqual(a.mowa.map((m) => [m.t, m.x]), ocz);
  const s = a.t.stan();
  assert.deepStrictEqual([s.faza, s.zrobione, s.razem, s.czasPracy, s.calosc], ['po', 12, 12, 480, true]);
  assert.strictEqual(a.zegar.aktywne.size, 0, 'po końcu zegar stoi');
  assert.strictEqual(T.czasTreningu(T.plan(N, 'core')), 710);
  assert.strictEqual(T.mmss(480), '8:00'); assert.strictEqual(T.mmss(65), '1:05');
  const zbior = new Set(T.kwestie(N));
  for (const m of a.mowa) assert.ok(zbior.has(m.x), 'na liście nagrań: ' + m.x);
});

test('(3b) zmiana strony w połowie przy nieparzystej pracy i tylko raz; bez stron żadnej zmiany', () => {
  const a = nowy();
  a.t.otworz();
  for (let i = 0; i < 3; i++) a.t.zmienDawke('praca', -1);   // 25 s
  a.t.wybierz('stabilizacja'); a.t.zacznij();
  a.zegar.tik(10);
  assert.strictEqual(a.ostatnie(), 'Jaskółka. Połowa czasu na każdą nogę. Start!');
  a.zegar.tik(12);
  assert.strictEqual(a.ostatnie(), 'Jaskółka. Połowa czasu na każdą nogę. Start!', 'po 12 s z 25 jeszcze bez zmiany');
  a.zegar.tik(1);
  assert.strictEqual(a.ostatnie(), 'Zmiana nogi!', 'zostało 12 s = połowa w dół');
  const ile = a.mowa.length;
  a.zegar.tik(11);
  assert.strictEqual(a.mowa.length, ile, 'zmiana pada raz');
  const b = nowy();
  b.t.otworz(); b.t.wybierz('gora'); b.t.zacznij(); b.zegar.tik(10 + 40 * 4 + 20 * 3);
  assert.ok(!b.mowa.some((m) => /^Zmiana/.test(m.x)), 'Góra ciała nie ma ćwiczeń na jedną stronę');
});

/* ── 4. pauza, dalej, wstecz, dawka ── */
test('(4) pauza, dalej i wstecz jak w obwodzie aplikacji; dawka tylko w zakresach; pominięta praca zabiera „Dobra robota”', () => {
  const a = nowy();
  a.t.otworz(); a.t.wybierz('nogi'); a.t.zacznij();
  a.zegar.tik(15);
  assert.strictEqual(a.t.pauza(), true); assert.strictEqual(a.ostatnie(), 'Pauza.'); assert.strictEqual(a.zegar.aktywne.size, 0, 'pauza zatrzymuje zegar');
  assert.strictEqual(a.t.pauza(), false);
  assert.strictEqual(a.t.dalej(), false, 'w pauzie bez skoków'); assert.strictEqual(a.t.wstecz(), false);
  a.zegar.tik(30);
  assert.strictEqual(a.t.stan().sek, 35, 'w pauzie czas stoi');
  assert.strictEqual(a.t.wznow(), true); assert.strictEqual(a.ostatnie(), 'Wracamy.'); assert.strictEqual(a.t.wznow(), false);
  a.zegar.tik(35);
  assert.deepStrictEqual([a.t.stan().etap, a.ostatnie()], ['przerwa', 'Przerwa. Następne ćwiczenie: wykroki.']);
  assert.strictEqual(a.t.dalej(), true, 'dalej w przerwie = następne ćwiczenie od razu');
  assert.deepStrictEqual([a.t.stan().etap, a.t.stan().idx, a.t.stan().sek, a.ostatnie()], ['praca', 1, 40, 'Wykroki. Połowa czasu na każdą nogę. Start!']);
  a.zegar.tik(2);
  assert.strictEqual(a.t.wstecz(), true, 'wstecz w pierwszych 3 s pracy = poprzednie ćwiczenie');
  assert.deepStrictEqual([a.t.stan().idx, a.ostatnie()], [0, 'Przysiady. Start!']);
  a.zegar.tik(5);
  a.t.wstecz();
  assert.deepStrictEqual([a.t.stan().idx, a.t.stan().sek], [0, 40], 'po 3 s wstecz = to samo od nowa');
  a.t.wstecz();
  assert.deepStrictEqual([a.t.stan().idx, a.t.stan().runda], [0, 1], 'na pierwszym ćwiczeniu pierwszej rundy wstecz zaczyna je od nowa');
  a.zegar.tik(40);
  assert.strictEqual(a.t.stan().etap, 'przerwa');
  a.t.wstecz();
  assert.deepStrictEqual([a.t.stan().etap, a.t.stan().idx, a.ostatnie()], ['praca', 0, 'Przysiady. Start!'], 'wstecz w przerwie = powtórka właśnie zrobionego');
  a.zegar.tik(40 + 20 + 40 + 20 + 40 + 20 + 40 + 20);
  assert.deepStrictEqual([a.t.stan().runda, a.t.stan().idx, a.t.stan().etap], [2, 0, 'praca']);
  a.zegar.tik(1); a.t.wstecz();
  assert.deepStrictEqual([a.t.stan().runda, a.t.stan().idx], [1, 3], 'z pierwszego ćwiczenia drugiej rundy wstecz wraca do ostatniego pierwszej');
  a.zegar.tik(40 + 20 + 40 * 4 + 20 * 3);
  assert.deepStrictEqual([a.t.stan().faza, a.t.stan().calosc, a.ostatnie()], ['po', true, 'Koniec treningu. Dobra robota! Chwila spokojnego oddechu, a dalej prowadzi trener.'], 'powtórki nie zabierają pochwały');
  assert.strictEqual(a.t.stan().zrobione, a.t.stan().razem, 'z powtórkami licznik nie przekracza całości');

  const b = nowy();
  b.t.otworz(); b.t.wybierz('nogi'); b.t.zacznij();
  const zegarId = () => [...b.zegar.aktywne.keys()][0];
  let id = zegarId();
  assert.strictEqual(b.t.dalej(), true, 'dalej w przygotowaniu = praca pierwszego');
  assert.deepStrictEqual([b.t.stan().etap, b.t.stan().idx], ['praca', 0]);
  assert.notStrictEqual(zegarId(), id, 'dalej liczy pierwszą sekundę od nowa'); id = zegarId();
  b.t.wstecz();
  assert.notStrictEqual(zegarId(), id, 'wstecz też'); assert.strictEqual(b.zegar.aktywne.size, 1);
  b.zegar.tik(39); b.zegar.tik(1);
  b.t.dalej(); b.t.dalej();
  assert.strictEqual(b.t.stan().idx, 2);
  for (let i = 0; i < 6; i++) b.t.dalej();
  assert.deepStrictEqual([b.t.stan().faza, b.t.stan().calosc, b.ostatnie()], ['po', false, 'Koniec treningu. Chwila spokojnego oddechu, a dalej prowadzi trener.'], 'pominięta praca: bez „Dobra robota”');
  assert.strictEqual(b.zegar.aktywne.size, 0);
  assert.strictEqual(b.t.zacznij(), true, 'jeszcze raz z końca');
  assert.deepStrictEqual([b.t.stan().faza, b.t.stan().etap, b.t.stan().zrobione, b.ostatnie()], ['trwa', 'przygotowanie', 0, 'Przygotowanie. Pierwsze ćwiczenie: przysiady.']);
  assert.strictEqual(b.t.zakoncz(), true);
  assert.deepStrictEqual([b.t.stan().faza, b.t.stan().calosc], ['po', false], 'zakończ w trakcie = podsumowanie');
  assert.strictEqual(b.t.zakoncz(), true);
  assert.strictEqual(b.t.stan().faza, 'rozmowa', 'zakończ po treningu = powrót do rozmowy');

  /* granica 3 s przy „wstecz” na drugim ćwiczeniu (na pierwszym oba wyniki wyglądają tak samo) i nowa sekunda po „dalej” w pracy */
  const d = nowy();
  const idD = () => [...d.zegar.aktywne.keys()][0];
  d.t.otworz(); d.t.wybierz('nogi'); d.t.zacznij(); d.t.dalej();
  let i0 = idD();
  d.t.dalej();
  assert.deepStrictEqual([d.t.stan().etap, d.t.stan().idx, d.t.stan().sek], ['praca', 1, 40]);
  assert.notStrictEqual(idD(), i0, 'dalej w pracy liczy pierwszą sekundę następnego od nowa');
  d.zegar.tik(3); d.t.wstecz();
  assert.strictEqual(d.t.stan().idx, 0, 'po 3 s pracy wstecz = jeszcze poprzednie');
  d.t.dalej(); d.zegar.tik(4); d.t.wstecz();
  assert.deepStrictEqual([d.t.stan().idx, d.t.stan().sek], [1, 40], 'po 4 s pracy wstecz = to samo od nowa');

  /* powtórka nadrabia licznik, ale pominięte ćwiczenie dalej zabiera pochwałę */
  const e = nowy();
  e.t.otworz(); e.t.wybierz('gora'); e.t.zacznij();
  e.zegar.tik(10 + 40);
  assert.strictEqual(e.t.stan().etap, 'przerwa'); e.t.wstecz();
  e.zegar.tik(40 + 20);
  assert.deepStrictEqual([e.t.stan().etap, e.t.stan().idx], ['praca', 1]);
  e.t.dalej();
  e.zegar.tik(40 + 20 + 40 + 20 + 40 + 20 + 40 + 20 + 40 + 20 + 40);
  assert.deepStrictEqual([e.t.stan().faza, e.t.stan().zrobione, e.t.stan().razem, e.t.stan().calosc, e.ostatnie()], ['po', 8, 8, false, 'Koniec treningu. Chwila spokojnego oddechu, a dalej prowadzi trener.'], 'licznik pełny dzięki powtórce, ale jedno pominięte: bez „Dobra robota”');

  const c = nowy();
  assert.strictEqual(c.t.zmienDawke('praca', 1), false, 'dawka tylko przy wyborze');
  c.t.otworz();
  for (let i = 0; i < 10; i++) c.t.zmienDawke('praca', 1);
  for (let i = 0; i < 10; i++) c.t.zmienDawke('przerwa', -1);
  for (let i = 0; i < 10; i++) c.t.zmienDawke('rundy', 1);
  assert.deepStrictEqual(c.t.stan().dawka, { praca: 60, przerwa: 10, rundy: 5 });
  assert.strictEqual(c.t.zmienDawke('praca', 1), false); assert.strictEqual(c.t.zmienDawke('przygotowanie', 1), false); assert.strictEqual(c.t.zmienDawke('praca', 2), false);
  c.t.wybierz('gora');
  assert.strictEqual(c.t.zmienDawke('praca', -1), false, 'po wyborze dawka stoi (wstęp już ją powiedział)');
  assert.deepStrictEqual([c.t.stan().plan.praca, c.t.stan().plan.przerwa, c.t.stan().plan.rundy, c.t.stan().plan.przygotowanie], [60, 10, 5, 10]);
  c.t.otworz();
  assert.deepStrictEqual(c.t.stan().dawka, { praca: 60, przerwa: 10, rundy: 5 }, 'dawka zostaje na następny wybór');
  assert.strictEqual(T.plan(N, 'gora', { praca: 33 }).praca, 40, 'poza krokiem suwaka = wartość z pliku');
  assert.strictEqual(T.plan(N, 'gora', { rundy: 9 }).rundy, 2);
  assert.strictEqual(T.plan(N, 'constructor'), null);
  assert.strictEqual(T.plan(Object.assign(klon(N), { obwod: { praca: 40 } }), 'gora'), null, 'zepsute ustawienia obwodu = brak planu');
  assert.strictEqual(T.plan(Object.assign(klon(N), { sklad: { gora: ['pompki', 'nie-ma'] } }), 'gora'), null, 'ćwiczenie bez nazwy = brak planu');
});

/* ── 5. klawisze ── */
test('(5) klawisze: T otwiera, spacja tylko pauzuje, cyfry wybierają, Enter zaczyna, Esc w trakcie nic nie kończy; F, Tab i przycisk z fokusem jak zawsze', () => {
  const a = nowy();
  for (const k of [' ', '1', 'f', 'h', 'Enter', 'Escape', 'ArrowRight']) assert.strictEqual(a.t.klawisz(kl(k).ev), false, 'w rozmowie ' + JSON.stringify(k) + ' należy do strony');
  let k = kl('t', { repeat: true });
  assert.strictEqual(a.t.klawisz(k.ev), true); assert.strictEqual(a.t.stan().faza, 'rozmowa', 'przytrzymane T nic nie robi');
  k = kl('T');
  assert.strictEqual(a.t.klawisz(k.ev), true); assert.strictEqual(k.zablokowany(), 1); assert.strictEqual(a.t.stan().faza, 'wybor');
  assert.strictEqual(a.t.klawisz(kl('9').ev), true); assert.strictEqual(a.t.stan().faza, 'wybor', 'cyfra bez programu: nic, ale nie wpada do gotowych wejść');
  assert.strictEqual(a.t.klawisz(kl('f').ev), false, 'F (pełny ekran) zostaje stronie');
  assert.strictEqual(a.t.klawisz(kl('Tab').ev), false, 'Tab przesuwa fokus');
  assert.strictEqual(a.t.klawisz(kl('2').ev), true); assert.strictEqual(a.t.stan().plan.id, 'core');
  k = kl(' ');
  assert.strictEqual(a.t.klawisz(k.ev), false); assert.strictEqual(k.zablokowany(), 0); assert.strictEqual(a.t.stan().faza, 'przed', 'spacja przed treningiem nie zaczyna; od blizny 637 należy do mikrofonu (polecenia głosem, „zaczynamy”)');
  k = kl(' ', { repeat: true });
  assert.strictEqual(a.t.klawisz(k.ev), true); assert.strictEqual(k.zablokowany(), 1); assert.strictEqual(a.t.stan().faza, 'przed', 'przytrzymana spacja nie włącza mikrofonu i nie zaczyna');
  k = kl('Enter', { target: { tagName: 'BUTTON' } });
  assert.strictEqual(a.t.klawisz(k.ev), true); assert.strictEqual(k.zablokowany(), 0); assert.strictEqual(a.t.stan().faza, 'przed', 'Enter na przycisku z fokusem robi klik przycisku, nie skrót');
  assert.strictEqual(a.t.klawisz(kl('Enter').ev), true); assert.strictEqual(a.t.stan().faza, 'trwa');
  assert.strictEqual(a.t.klawisz(kl(' ').ev), true); assert.strictEqual(a.t.stan().pauza, true);
  assert.strictEqual(a.t.klawisz(kl(' ', { repeat: true }).ev), true); assert.strictEqual(a.t.stan().pauza, true, 'przytrzymana spacja nie miga pauzą');
  assert.strictEqual(a.t.klawisz(kl('p').ev), true); assert.strictEqual(a.t.stan().pauza, false);
  assert.strictEqual(a.t.klawisz(kl('PageDown').ev), true); assert.deepStrictEqual([a.t.stan().etap, a.t.stan().idx], ['praca', 0], 'pilot: dalej');
  assert.strictEqual(a.t.klawisz(kl('ArrowRight', { target: { tagName: 'BUTTON' } }).ev), true); assert.strictEqual(a.t.stan().idx, 1, 'strzałka działa też z fokusem na przycisku');
  assert.strictEqual(a.t.klawisz(kl('ArrowLeft').ev), true); assert.strictEqual(a.t.stan().idx, 0);
  for (const x of ['Escape', 't', 'h', '5', 'Enter']) { assert.strictEqual(a.t.klawisz(kl(x).ev), true, x); assert.strictEqual(a.t.stan().faza, 'trwa', x + ' w trakcie nic nie kończy'); }
  a.t.zakoncz();
  assert.strictEqual(a.t.klawisz(kl(' ', { repeat: true }).ev), true); assert.strictEqual(a.t.stan().faza, 'po', 'spacja przytrzymana jeszcze z treningu: po treningu nic (ani mikrofon, ani nowy trening)');
  assert.strictEqual(a.t.klawisz(kl(' ').ev), false); assert.strictEqual(a.t.stan().faza, 'po', 'spacja po treningu nie zaczyna od nowa; od blizny 637 należy do mikrofonu');
  assert.strictEqual(a.t.klawisz(kl('t').ev), true); assert.strictEqual(a.t.stan().faza, 'wybor');
  assert.strictEqual(a.t.klawisz(kl('Escape').ev), true); assert.strictEqual(a.t.stan().faza, 'rozmowa');
  a.t.otworz(); a.t.wybierz('nogi'); a.t.klawisz(kl('Escape').ev);
  assert.strictEqual(a.t.stan().faza, 'wybor', 'Esc przed treningiem = inny trening');
  a.t.wybierz('nogi'); a.t.zacznij(); a.t.zakoncz();
  assert.strictEqual(a.t.klawisz(kl('Enter').ev), true); assert.strictEqual(a.t.stan().faza, 'trwa', 'Enter po treningu = jeszcze raz');
});

/* ── 6. losowe przejścia ── */
test('(6) 4000 losowych kroków: każde zdanie z listy nagrań, stan w zakresie, zegar tylko w trakcie i bez pauzy', () => {
  let ziarno = 622;
  const los = (n) => { ziarno = (ziarno * 1103515245 + 12345) % 2147483648; return ziarno % n; };
  const a = nowy(), zbior = new Set(T.kwestie(N)), ids = T.programy(N);
  const klawisze = [' ', 't', 'T', 'Enter', 'Escape', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'p', '1', '3', '6', '9', 'f', 'Tab'];
  const ruchy = [() => a.zegar.tik(1 + los(45)), () => a.t.pauza(), () => a.t.wznow(), () => a.t.dalej(), () => a.t.wstecz(), () => a.t.zakoncz(), () => a.t.otworz(),
    () => a.t.wybierz(ids[los(ids.length)]), () => a.t.zmienDawke(['praca', 'przerwa', 'rundy'][los(3)], los(2) ? 1 : -1), () => a.t.zacznij(), () => a.t.wyjdz(),
    () => a.t.klawisz(kl(klawisze[los(klawisze.length)], { repeat: los(5) === 0 }).ev), () => a.zegar.tik(200 + los(400))];
  const fazy = new Set();
  for (let i = 0; i < 4000; i++) {
    ruchy[los(ruchy.length)]();
    const s = a.t.stan();
    fazy.add(s.faza + (s.etap ? ':' + s.etap : ''));
    if (s.faza === 'trwa') {
      assert.ok(s.sek > 0 && s.sek <= s.sekRazem, 'sekundy w zakresie');
      assert.ok(s.idx >= 0 && s.idx < s.plan.cwiczenia.length && s.runda >= 1 && s.runda <= s.plan.rundy, 'miejsce w zakresie');
      assert.strictEqual(a.zegar.aktywne.size, s.pauza ? 0 : 1, 'zegar tylko bez pauzy');
    } else assert.strictEqual(a.zegar.aktywne.size, 0, 'poza treningiem zegar stoi');
    assert.ok(s.zrobione >= 0 && s.zrobione <= s.razem && s.czasPracy >= 0);
  }
  for (const m of a.mowa) assert.ok(zbior.has(m.x), 'na liście nagrań: ' + m.x);
  for (const f of ['rozmowa', 'wybor', 'przed', 'trwa:przygotowanie', 'trwa:praca', 'trwa:przerwa', 'po']) assert.ok(fazy.has(f), 'przejście odwiedziło ' + f);
  assert.ok(a.mowa.length > 150, 'Czesław mówił: ' + a.mowa.length);
});

/* ── 7. stanowisko na atrapie strony ── */
function atrapaStrony() {
  const dokument = { activeElement: null };
  class El {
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
    if (id) { assert.ok(!el[id[1]], 'identyfikator raz: ' + id[1]); el[id[1]] = new El(m[1], /\shidden(?=\s|$)/.test(m[2])); }
  }
  dokument.getElementById = (id) => el[id] || null;
  dokument.createElement = (t) => new El(t, false);
  return { el, dokument };
}
test('(7) stanowisko: przycisk, wybór z dawką, przed, w trakcie, pauza, koniec i powrót do rozmowy na identyfikatorach z czeslaw-demo.html', () => {
  const { el, dokument } = atrapaStrony(), zegar = zegarAtrapa(), mowa = [];
  let ciszy = 0, zmian = 0;
  for (const id of ['cz-trening-wejscie', 'cz-trening', 'cz-tr-wybor', 'cz-tr-przed', 'cz-tr-trwa', 'cz-tr-po', 'cz-kwestie']) assert.strictEqual(el[id].hidden, true, id + ' ukryty w HTML, bez mignięcia');
  assert.strictEqual(T.podlacz({ dokument, N: Object.assign(klon(N), { sklad: {} }), zegar, mow: () => {} }), null, 'bez programów stanowisko jak dotąd');
  assert.strictEqual(el['cz-trening-wejscie'].hidden, true);
  const t = T.podlacz({ dokument, N, zegar, mow: (x) => mowa.push(x), cisza: () => { ciszy++; }, poZmianie: () => { zmian++; } });
  assert.ok(t && el['cz-trening-wejscie'].hidden === false, 'przycisk treningu widać dopiero z listą programów');
  el['cz-kwestie'].hidden = false; el['cz-pytanie'].textContent = 'Stare pytanie'; el['cz-odpowiedz'].textContent = 'Stara odpowiedź';

  el['cz-trening-wejscie'].click();
  assert.strictEqual(el['cz-scena'].getAttribute('data-trening'), 'wybor');
  assert.deepStrictEqual(['cz-trening', 'cz-tr-wybor', 'cz-tr-przed', 'cz-tr-trwa', 'cz-tr-po'].map((id) => el[id].hidden), [false, false, true, true, true]);
  assert.deepStrictEqual([el['cz-kwestie'].hidden, el['cz-pytanie'].textContent, el['cz-odpowiedz'].textContent, ciszy, zmian], [true, '', '', 1, 1], 'trening chowa rząd wejść, czyści napisy rozmowy i ucisza');
  const progi = el['cz-tr-programy'].children;
  assert.deepStrictEqual(progi.map((b) => [b.tagName, b.type, b.getAttribute('data-program'), b.textContent]), [
    ['BUTTON', 'button', 'rozgrzewka', '1Rozgrzewka biegacza4 ćwiczenia · około 8 min'], ['BUTTON', 'button', 'core', '2Core dla biegacza6 ćwiczeń · około 12 min'],
    ['BUTTON', 'button', 'nogi', '3Siła nóg4 ćwiczenia · około 8 min'], ['BUTTON', 'button', 'gora', '4Góra ciała4 ćwiczenia · około 8 min'],
    ['BUTTON', 'button', 'stabilizacja', '5Stabilizacja i równowaga4 ćwiczenia · około 8 min'], ['BUTTON', 'button', 'pelny', '6Pełny zestaw16 ćwiczeń · około 32 min']]);
  assert.deepStrictEqual(['cz-tr-praca', 'cz-tr-przerwa', 'cz-tr-rundy'].map((id) => el[id].textContent), ['40 s', '20 s', '2']);
  assert.strictEqual(el['cz-tr-klawisze'].textContent, 'Klawisze: 1–6 wybór treningu. Spacja: mów. Esc: powrót do rozmowy.', 'spacja: mikrofon od blizny 637');
  for (let i = 0; i < 3; i++) el['cz-tr-rundy-wiecej'].click();
  assert.deepStrictEqual([el['cz-tr-rundy'].textContent, el['cz-tr-rundy-wiecej'].disabled, el['cz-tr-rundy-mniej'].disabled], ['5', true, false]);
  for (let i = 0; i < 4; i++) el['cz-tr-praca-mniej'].click();
  assert.deepStrictEqual([el['cz-tr-praca'].textContent, el['cz-tr-praca-mniej'].disabled], ['20 s', true]);
  assert.strictEqual(progi[1].textContent, '2Core dla biegacza6 ćwiczeń · około 20 min', 'czas programu liczy się z dawki');

  progi[1].click();
  assert.strictEqual(el['cz-scena'].getAttribute('data-trening'), 'przed');
  assert.deepStrictEqual([el['cz-tr-program'].textContent, el['cz-tr-poco'].textContent, el['cz-tr-plan'].textContent],
    ['Core dla biegacza', 'Mocny środek to stabilny bieg i mniej kontuzji.', '6 ćwiczeń · 5 rund · praca 20 s · przerwa 20 s · około 20 min']);
  assert.deepStrictEqual(el['cz-tr-lista'].children.map((li) => [li.tagName, li.textContent]), [['LI', 'Deska'], ['LI', 'Deska bokiem · każda strona'], ['LI', 'Martwy robak'], ['LI', 'Mostek'], ['LI', 'Brzuszki'], ['LI', 'Skręty tułowia']]);
  assert.strictEqual(mowa[mowa.length - 1], 'Core dla biegacza. Mocny środek to stabilny bieg i mniej kontuzji. Sześć ćwiczeń, pięć rund. Jak coś boli, przerywamy i mówimy trenerowi.');
  el['cz-tr-inny'].click(); progi[1].click();
  assert.strictEqual(el['cz-tr-lista'].children.length, 6, 'lista nie rośnie przy ponownym wyborze');

  el['cz-tr-zacznij'].click();
  const trwa = () => ['cz-tr-postep', 'cz-tr-licznik', 'cz-tr-etap', 'cz-tr-cwiczenie', 'cz-tr-pod'].map((id) => el[id].textContent);
  assert.deepStrictEqual(trwa(), ['Runda 1 z 5 · ćwiczenie 1 z 6', '10', 'Przygotowanie', 'Deska', 'Pierwsze ćwiczenie']);
  assert.strictEqual(el['cz-tr-trwa'].getAttribute('data-etap'), 'przygotowanie');
  assert.strictEqual(el['cz-tr-klawisze'].textContent, 'Spacja: pauza. Strzałki: wstecz i dalej.');
  zegar.tik(1);
  assert.strictEqual(el['cz-tr-licznik'].textContent, '9', 'licznik co sekundę');
  zegar.tik(9);
  assert.deepStrictEqual(trwa(), ['Runda 1 z 5 · ćwiczenie 1 z 6', '20', 'Praca', 'Deska', 'Następne: Deska bokiem']);
  zegar.tik(20);
  assert.deepStrictEqual(trwa(), ['Runda 1 z 5 · ćwiczenie 1 z 6', '20', 'Przerwa', 'Deska bokiem', 'Następne ćwiczenie']);
  assert.strictEqual(el['cz-tr-trwa'].getAttribute('data-etap'), 'przerwa');
  zegar.tik(20);
  assert.deepStrictEqual(trwa().slice(3), ['Deska bokiem', 'Połowa czasu na każdą stronę']);
  zegar.tik(10);
  assert.deepStrictEqual([el['cz-tr-pod'].textContent, el['cz-tr-pod'].getAttribute('data-zmiana')], ['Zmień stronę', '1']);
  el['cz-tr-pauza'].click();
  assert.deepStrictEqual([el['cz-tr-pauza'].textContent, el['cz-tr-etap'].textContent, el['cz-tr-wstecz'].disabled, el['cz-tr-dalej'].disabled, el['cz-tr-trwa'].getAttribute('data-pauza')], ['Wznów', 'Pauza', true, true, '1']);
  el['cz-tr-pauza'].click();
  assert.deepStrictEqual([el['cz-tr-pauza'].textContent, el['cz-tr-wstecz'].disabled, el['cz-tr-trwa'].getAttribute('data-pauza')], ['Pauza', false, '0']);
  el['cz-tr-dalej'].click();
  assert.deepStrictEqual(trwa().slice(0, 4), ['Runda 1 z 5 · ćwiczenie 3 z 6', '20', 'Praca', 'Martwy robak']);
  zegar.tik(20 + 20 + 20 + 20 + 20 + 20 + 20);
  assert.deepStrictEqual(trwa(), ['Runda 1 z 5 · ćwiczenie 6 z 6', '20', 'Przerwa', 'Deska', 'Następne ćwiczenie · runda 2 z 5']);
  el['cz-tr-zakoncz'].click();
  assert.strictEqual(el['cz-scena'].getAttribute('data-trening'), 'po');
  assert.strictEqual(el['cz-tr-wynik'].textContent, 'Zrobione 5 z 30 ćwiczeń · czas pracy 1:50', 'deska, martwy robak, mostek, brzuszki, skręty; deska bokiem pominięta po 10 s');
  assert.strictEqual(mowa[mowa.length - 1], 'Koniec treningu. Chwila spokojnego oddechu, a dalej prowadzi trener.');
  assert.strictEqual(zegar.aktywne.size, 0);
  el['cz-tr-jeszcze'].click();
  assert.deepStrictEqual([el['cz-scena'].getAttribute('data-trening'), el['cz-tr-licznik'].textContent], ['trwa', '10'], 'jeszcze raz = ten sam trening od przygotowania');
  el['cz-tr-zakoncz'].click(); el['cz-tr-inny-po'].click();
  assert.strictEqual(el['cz-scena'].getAttribute('data-trening'), 'wybor');
  const przedPowrotem = ciszy;
  el['cz-odpowiedz'].textContent = 'Ostatnie zdanie treningu';
  el['cz-tr-wroc'].click();
  assert.deepStrictEqual([el['cz-scena'].getAttribute('data-trening'), el['cz-trening'].hidden, el['cz-kwestie'].hidden, el['cz-odpowiedz'].textContent, ciszy], [null, true, false, '', przedPowrotem + 1],
    'powrót: rząd wejść jak był, napisy treningu znikają (pasek „Zła odpowiedź” nie zostaje dla zdania treningu), Czesław milknie');
  el['cz-trening-wejscie'].click(); progi[0].click(); el['cz-tr-zacznij'].click(); el['cz-tr-zakoncz'].click(); el['cz-tr-wroc-po'].click();
  assert.strictEqual(el['cz-scena'].getAttribute('data-trening'), null, 'powrót do rozmowy także z podsumowania');
  assert.ok(zmian >= 12, 'strona dopasowuje napisy po każdej zmianie układu');

  /* fokus: przycisk, który znika z fazą, oddaje fokus stronie; klik myszą (detail > 0) nie zostawia fokusu; klawiatura w tej samej fazie zostawia */
  el['cz-trening-wejscie'].focus(); el['cz-trening-wejscie'].click(0);
  assert.deepStrictEqual([el['cz-scena'].getAttribute('data-trening'), dokument.activeElement], ['wybor', null], 'Enter na przycisku treningu: przycisk znika, fokus wraca do strony');
  el['cz-tr-rundy-mniej'].focus(); el['cz-tr-rundy-mniej'].click(0);
  assert.strictEqual(dokument.activeElement, el['cz-tr-rundy-mniej'], 'Enter na „−”: faza ta sama, fokus zostaje (Tab i Enter jak zawsze)');
  el['cz-tr-rundy-wiecej'].focus(); el['cz-tr-rundy-wiecej'].click(1);
  assert.strictEqual(dokument.activeElement, null, 'klik myszą w „+”: fokus nie zostaje na przycisku');
  progi[2].focus(); progi[2].click(1);
  el['cz-tr-zacznij'].focus(); el['cz-tr-zacznij'].click(0);
  assert.deepStrictEqual([el['cz-scena'].getAttribute('data-trening'), dokument.activeElement], ['trwa', null], 'Enter na „Zaczynamy”: przycisk znika z fazą, spacja trafi do pauzy, nie do ukrytego przycisku');
  el['cz-tr-dalej'].focus(); el['cz-tr-dalej'].click(1);
  assert.deepStrictEqual([dokument.activeElement, el['cz-tr-etap'].textContent], [null, 'Praca'], 'klik myszą w „Dalej” (z przygotowania do pracy): fokus nie zostaje na „Dalej”');
  let cudzy = 0;
  dokument.activeElement = { blur() { cudzy++; } };
  el['cz-tr-zakoncz'].click(1);
  assert.deepStrictEqual([el['cz-scena'].getAttribute('data-trening'), cudzy], ['po', 0], 'fokus poza przyciskami treningu (np. pole pisania) zostaje nietknięty');
  dokument.activeElement = null;
  el['cz-tr-wroc-po'].click(1);
  const zbior = new Set(T.kwestie(N));
  for (const x of mowa) assert.ok(zbior.has(x), 'na liście nagrań: ' + x);
});

/* ── 8. funkcja głosu ── */
test('(8) funkcja głosu: zdania treningu są na liście gotowych (nagranie raz, potem z pliku); stara lista bez zmian', async () => {
  const G = await import(pathToFileURL(path.join(KORZEN, 'supabase', 'functions', '_shared', 'czeslaw-glos.mjs')).href);
  const k = {}; vm.runInNewContext(czytaj('js', 'czeslaw-kwestie.js'), { globalThis: k });
  const stare = G.listaGotowych(k.BM_CZESLAW_KWESTIE), trening = T.kwestie(N), nowe = G.listaGotowych(k.BM_CZESLAW_KWESTIE, trening);
  assert.ok(stare.length > 20);
  assert.deepStrictEqual(nowe.slice(0, stare.length), stare, 'gotowe wejścia bez zmian i w tej samej kolejności');
  assert.deepStrictEqual(nowe.slice(stare.length), trening.filter((z) => !stare.includes(z)));
  for (const z of trening) { assert.ok(nowe.includes(z), z); assert.strictEqual(G.czyscTekst(z), z, z); }
  assert.deepStrictEqual(G.listaGotowych(k.BM_CZESLAW_KWESTIE, 'nie-lista'), stare);
  assert.deepStrictEqual(G.listaGotowych(null, ['A', ' A ', 5, '']), ['A']);
  const kod = bezKomentarzy(INDEX);
  assert.match(kod, /import "\.\.\/\.\.\/\.\.\/js\/czeslaw-kwestie\.js";\nimport "\.\.\/\.\.\/\.\.\/js\/cwiczenia-nazwy\.mjs";\nimport "\.\.\/\.\.\/\.\.\/js\/czeslaw-trening\.mjs";/);
  assert.match(kod, /const GOTOWE = listaGotowych\(\(globalThis as any\)\.BM_CZESLAW_KWESTIE, \(globalThis as any\)\.BM_CZESLAW_TRENING\.kwestie\(\(globalThis as any\)\.BM_CWICZENIA_NAZWY\)\n/, 'od blizny 637 dochodzą zdania oddechu i poleceń (pilnuje tests/blizna-637)');
  const g = {}; vm.runInNewContext(czytaj('js', 'czeslaw-kwestie.js') + '\n' + NAZWY_PLIK + '\n' + TRENING_PLIK, { globalThis: g });
  assert.deepStrictEqual(klon(G.listaGotowych(g.BM_CZESLAW_KWESTIE, g.BM_CZESLAW_TRENING.kwestie(g.BM_CWICZENIA_NAZWY))), nowe, 'funkcja liczy tę samą listę co test (kolejność importów)');
});

/* ── 9. bez danych zdrowotnych ── */
test('(9) bez danych zdrowotnych: moduł nie zna sieci, bazy, pamięci przeglądarki, modelu ani osób; stanowisko podaje mu tylko mowę', () => {
  const kod = bezKomentarzy(TRENING_PLIK);
  assert.ok(!/^\s*(import|export)\s/m.test(TRENING_PLIK), 'zwykły skrypt');
  assert.ok(!/fetch\(|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|indexedDB|document\.cookie|\bsb\b|supabase|\.rpc\(|\.from\(|SB_FN_URL/.test(kod), 'bez sieci, bazy i pamięci');
  assert.ok(!/Date\.now|new Date\(|Math\.random|performance\./.test(kod), 'bez własnego zegara i losu');
  assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function\(/.test(kod), 'tekst tylko przez textContent');
  assert.ok(!/pytaj|mozg|tętn|puls|odczuc|samopocz|\brpe\b|athlete|zawodni|imi[eę]|nazwisk|wag[aię]|kcal|kalori|ból|bol[ie]\b/i.test(kod.replace(/Jak coś boli, przerywamy i mówimy trenerowi\./, '')), 'żadnych danych osoby ani zdrowia, poza zdaniem o przerwaniu przy bólu');
  const wolanie = /var trening = window\.BM_CZESLAW_TRENING \? window\.BM_CZESLAW_TRENING\.podlacz\(\{ dokument: document, N: window\.BM_CWICZENIA_NAZWY, zegar: window, mow: function \(t\) \{ scena\.mow\(t\); \}, cisza: scena\.cisza, poZmianie: dopasujOdpowiedz \}\) : null;/;
  assert.match(DEMO, wolanie, 'stanowisko daje modułowi tylko stronę, listę ćwiczeń, zegar, mowę, ciszę i dopasowanie napisów');
  assert.strictEqual((DEMO.match(/BM_CZESLAW_TRENING/g) || []).length, 2);
});

/* ── 10. arkusz i wpięcie w stronę ── */
test('(10) arkusz na tokenach; tryb treningu chowa mikrofon, pisanie, wejścia i pasek zgłoszenia; strona wpina moduł bez zmiany skrótów rozmowy', () => {
  assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(CSS) && !/rgba?\(/.test(CSS), 'bez surowych kolorów');
  for (const t of new Set((CSS.match(/var\(--st-[a-z0-9-]+/g) || []).map((x) => x.slice(4)))) if (t !== '--st-na-akcencie') assert.ok(STYL.includes(t + ':'), 'token istnieje: ' + t);
  assert.ok(CSS.includes('.cz-scena[data-trening] .cz-trening-wejscie, .cz-scena[data-trening] .cz-mow, .cz-scena[data-trening] .cz-pisz, .cz-scena[data-trening] .cz-kwestie, .cz-scena[data-trening] .cz-zla, .cz-scena[data-trening] .cz-pytanie { display: none; }'));
  assert.ok(CSS.includes('.cz-scena[data-trening] .cz-napisy { height: 150px; }'));
  assert.ok(CSS.includes('.cz-scena[data-trening="wybor"] .cz-napisy { display: none; }'));
  assert.ok(CSS.includes('.cz-trening[hidden], .cz-trening [hidden] { display: none; }'), 'display: flex nie wygrywa z hidden');
  assert.ok(CSS.includes('.cz-trening-wejscie[hidden] { display: none; }'));
  assert.ok(CSS.includes('.cz-trening-wejscie { position: absolute; top: 50px; right: 80px;'), 'przycisk w prawym górnym rogu, na wysokości znaczka planu B; lewy górny róg zostaje dla karty analizy treningu (624)');
  assert.ok(CSS.includes('.cz-scena:has(.cz-znaczek:not([hidden])) .cz-trening-wejscie { top: 114px; }'), 'przy znaczku planu B przycisk 13 px pod nim (znaczek z marginesem akapitu stoi na 50–101 px; pomiar w Chromium)');

  assert.ok(DEMO.includes('<script src="js/czeslaw-kwestie.js"></script>\n<link rel="stylesheet" href="css/czeslaw-trening.css">\n<script src="js/cwiczenia-nazwy.mjs"></script>\n<script src="js/czeslaw-trening.mjs"></script>\n<script src="js/czeslaw-strumien.mjs"></script>'));
  assert.ok(DEMO.includes('<button type="button" class="cz-trening-wejscie" id="cz-trening-wejscie" hidden>Trening</button>'), 'krótki napis: pod znaczkiem planu B przycisk kończy się na prawo od podtytułu także przy wysokiej kolumnie (pełny „Trening z Czesławem” go zasłaniał, Chromium A2c)');
  assert.ok(DEMO.includes('<span class="cz-zla-stan" id="cz-zla-stan" aria-live="polite"></span>\n    </div>\n    <section class="cz-trening" id="cz-trening"'), 'panel za paskiem zgłoszenia: pasek zostaje tuż za napisami (630), w treningu jest schowany');
  assert.ok(DEMO.includes('      <p class="cz-tr-klawisze" id="cz-tr-klawisze"></p>\n    </section>\n    <section class="cz-oddech" id="cz-oddech"'), 'panel nad mikrofonem; od blizny 637 między nimi panel oddechu (pilnuje tests/blizna-637)');
  assert.strictEqual(DEMO.split('<section class="cz-trening"').length, 2);
  const klawisze = DEMO.slice(DEMO.indexOf("document.addEventListener('keydown'"), DEMO.indexOf("document.addEventListener('keyup'"));
  assert.ok(klawisze.includes("if (ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'TEXTAREA')) return;\n      if (!otwarty(oddech) && trening && trening.klawisz(ev)) return;\n      if (!otwarty(trening) && oddech && oddech.klawisz(ev)) return;\n      if (ev.code === 'Space')"),
    'trening pyta o klawisz po polu tekstowym, przed mikrofonem; od blizny 637 obok oddech, klawisze idą do otwartego panelu');
  assert.ok(DEMO.includes('    scena.start();\n    rozgrzej();\n    /* blizna-622:'), 'trening wpięty za rozgrzewką: start sceny i rozgrzewka zostają obok siebie (625a)');
  assert.ok(DEMO.indexOf('var trening = ') < DEMO.indexOf("document.addEventListener('keydown'"));

  assert.match(SCENA_PLIK, /cisza: cisza, stan: function \(\) \{ return s\.stan; \}/);
  const zegar = { setInterval: () => 1, clearInterval: () => {}, setTimeout: () => 1, clearTimeout: () => {} };
  let uciszony = 0;
  const sc = SC.scena({ el: {}, kwestie: {}, zegar, online: () => false, zatrzymajGlos: () => { uciszony++; } });
  sc.mow('Przysiady. Start!');
  assert.strictEqual(sc.stan(), 'mowie');
  sc.cisza();
  assert.deepStrictEqual([sc.stan(), uciszony], ['gotowy', 2], 'cisza zatrzymuje nagranie i oddaje stan gotowy');
});
