// Blizna #477 (2.12.2026) — formularz generatora planu: każde pole z podpisem, jedno pytanie o termin.
//
//   Zrzut Filipa z telefonu: w kroku „Podaj ostatni wynik” stało pole z samą liczbą „35”, bez żadnego podpisu. To tygodniowy kilometraż:
//   jedynym opisem pola była podpowiedź w środku, która znika po wpisaniu albo podstawieniu liczby. Do tego: cel czasowy bez nazwy dystansu,
//   dwa sposoby podania terminu naraz („wpisz nazwę biegu” i „…albo sama data startu”) i podpisy drobnymi wersalikami 10 px.
//   Paczka zmienia tylko to, co widać: podpisy, szybki wybór kilometrażu, kolejność pytania o termin, rozmiary. Silnik planu dostaje
//   te same pola co dotąd i tego też pilnuje ten test.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const STRONA = fs.readFileSync(path.join(KORZEN, 'zawodnik.html'), 'utf8').replace(/\r\n/g, '\n');
const wytnij = (od, doT, zKoncem) => { const a = STRONA.indexOf(od), b = STRONA.indexOf(doT, a + 1); assert.ok(a >= 0 && b > a, 'blok: ' + od); return STRONA.slice(a, b + (zKoncem ? doT.length : 0)); };
const FORMULARZ = wytnij('<div id="gen-modal"', '<div id="gen-wynik"');
const STYL = wytnij('<!-- blizna-477 (2.12.2026): formularz generatora czytelny na telefonie.', '</style>');
const FUNKCJE = wytnij('/* ── blizna-477: formularz generatora po ludzku.', 'window.genZmienBieg = genZmienBieg; window.genDataRecznie = genDataRecznie; window.genDataZaTyg = genDataZaTyg;');
/* 606g: drugie pole kilometrażu (gen-fb-km) zniknęło; szybki wybór żyje przy jedynym polu objętości (gen-ob-km) */
const FUNKCJE_KM = wytnij('function genObKmZaznacz() {', '/* A1: pigułki „ile minut biegniesz bez zatrzymania”');
const tekst = (h) => h.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

/** Prawdziwe funkcje formularza ze strony na atrapie dokumentu; DYSTANSE z prawdziwego silnika. */
function formularz() {
  const win = { GeneratorPlanu: require('../js/generator-planu.js') };
  const el = (id, dod) => Object.assign({ id, style: { display: '' }, textContent: '', value: '', fokus: 0, focus() { this.fokus++; } }, dod || {});
  const chipy = [0, 6, 15, 28, 42, 55].map((km) => { const kl = new Set(); return { km, classList: { toggle(k, on) { if (on) kl.add(k); else kl.delete(k); }, has: (k) => kl.has(k) }, getAttribute: (a) => (a === 'data-km' ? String(km) : null) }; });
  const e = { 'gen-cel-etykieta': el('gen-cel-etykieta'), 'gen-date-input': el('gen-date-input'), 'gen-ob-km': el('gen-ob-km') };
  const ctx = { window: win, document: { getElementById: (id) => e[id] || null, querySelectorAll: (s) => (s === '#gen-ob-km-szybkie .type-pill' ? chipy : []) }, _genDystans: null, parseFloat, String, Infinity, NaN,
    _genScianyWczesne: () => {}, _genPoziomRysuj: () => { ctx.rysowan = (ctx.rysowan || 0) + 1; } };
  vm.runInNewContext(FUNKCJE + '\n' + FUNKCJE_KM + '\n;globalThis.F = { _genCelTekst, _genCelEtykieta, genObKmZaznacz, genObKmWybierz };', ctx);
  return { F: ctx.F, e, chipy, ctx, zaznaczone: () => chipy.map((c) => (c.classList.has('on') ? 1 : 0)).join('') };
}

test('(1) każde pole formularza ma podpis po ludzku; pole kilometrażu nie jest już opisane samą podpowiedzią w środku', () => {
  const t = tekst(FORMULARZ);
  for (const podpis of ['Na jaki dystans?', 'Cel czasowy (opcjonalnie)', 'Na jaki bieg się szykujesz?', 'Data startu', 'Ile dni w tygodniu chcesz biegać?', 'Na jakim dystansie?', 'Twój czas na tym dystansie', 'Kiedy go zrobiłeś?', 'Ile km tygodniowo biegasz?', 'Ile minut biegniesz bez zatrzymania?', 'Twój poziom'])
    assert.ok(t.includes(podpis), 'brak podpisu: ' + podpis);
  for (const stare of ['Kiedy — wpisz nazwę biegu', '…albo sama data startu', 'Masz cel czasowy?', 'Dni biegania w tygodniu', 'podaj datę niżej']) assert.ok(!t.includes(stare), 'został stary napis: ' + stare);
  for (const id of ['gen-race-input', 'gen-date-input', 'gen-ob-km']) assert.match(FORMULARZ, new RegExp('<label [^>]*for="' + id + '"[^>]*>[^<]{6,}</label>'), 'pole ' + id + ' ma podpis związany z polem');
  /* 606g: jedno pole objętości (gen-ob-km) w bloku „Twój poziom”; drugie (gen-fb-km) usunięte */
  assert.match(FORMULARZ, /<label for="gen-ob-km"[^>]*>Ile km tygodniowo biegasz\?<\/label>/);
  const km = /<input id="gen-ob-km"[^>]*>/.exec(FORMULARZ)[0];
  assert.match(km, /placeholder="0, jeśli dopiero zaczynasz"/); assert.match(km, /type="number"/); assert.match(km, /oninput="genObKmZaznacz\(\)"/);
  /* liczba podpisów = liczba pytań: 5 w głównej części, a w bloku „Twój poziom”: 3 o wynik (dystans, czas, kiedy), 1 o objętość, 1 o minuty (606g) */
  assert.equal((FORMULARZ.match(/<label /g) || []).length, 10);
});

test('(2) czytelność na telefonie: podpisy co najmniej 12 px zwykłym pismem, pola i przyciski co najmniej 44 px', () => {
  const regula = (sel) => { const i = STYL.indexOf(sel + '{'); assert.ok(i >= 0, 'brak reguły ' + sel); return STYL.slice(i + sel.length + 1, STYL.indexOf('}', i)); };
  const px = (r, co) => { const m = new RegExp(co + ':(\\d+)px').exec(r); assert.ok(m, co + ' w: ' + r); return Number(m[1]); };
  const lab = regula('#gen-modal label');
  assert.ok(px(lab, 'font-size') >= 12); assert.match(lab, /text-transform:none!important/); assert.match(lab, /letter-spacing:0!important/); assert.match(lab, /font-family:'DM Sans',sans-serif!important/);
  assert.match(lab, /font-size:\d+px!important/, 'podpisy mają styl wpisany w znaczniku, więc reguła musi go przebić');
  assert.ok(px(regula('#gen-modal .gen-pod'), 'font-size') >= 12); assert.ok(px(regula('#gen-modal .czas-et'), 'font-size') >= 12);
  assert.ok(px(regula('#gen-modal .type-pill'), 'min-height') >= 44); assert.ok(px(regula('#gen-modal .type-pill'), 'font-size') >= 12);
  assert.ok(px(regula('#gen-modal button'), 'min-height') >= 44);
  const pola = regula('#gen-modal input[type=text],#gen-modal input[type=number],#gen-modal input[type=date]');
  assert.ok(px(pola, 'min-height') >= 44); assert.ok(px(pola, 'font-size') >= 16, '16 px: telefon nie przybliża strony przy wejściu w pole');
  assert.ok(STRONA.includes("'<div class=\"czas-et\" style=\"text-align:center;"), 'podpisy „godz / min / sek” pod polami czasu mają klasę do powiększenia');
  assert.ok(STRONA.indexOf(STYL) < STRONA.indexOf('<div id="gen-modal"'));
  for (const sel of STYL.match(/^[^{\n]+\{/gm) || []) assert.ok(sel.split(',').every((s) => s.trim().startsWith('#gen-modal')), 'reguła poza formularzem generatora: ' + sel);
});

test('(3) cel czasowy nosi nazwę wybranego dystansu', () => {
  const f = formularz();
  assert.equal(f.F._genCelTekst(null), 'Cel czasowy (opcjonalnie)'); assert.equal(f.F._genCelTekst('nieznany'), 'Cel czasowy (opcjonalnie)');
  assert.deepEqual(['5k', '10k', 'half', 'marathon'].map((k) => f.F._genCelTekst(k)), ['Cel na 5 km (opcjonalnie)', 'Cel na 10 km (opcjonalnie)', 'Cel na półmaraton (opcjonalnie)', 'Cel na maraton (opcjonalnie)']);
  f.ctx._genDystans = '10k'; f.F._genCelEtykieta(); assert.equal(f.e['gen-cel-etykieta'].textContent, 'Cel na 10 km (opcjonalnie)');
  assert.match(STRONA, /btn\.classList\.add\('on'\);\n  _genCelEtykieta\(\);\n  _genScianyWczesne\(\); _genPoziomRysuj\(\);\n\}/, 'podpis zmienia się przy wyborze dystansu');
  assert.match(FORMULARZ, /id="gen-cel-etykieta">Cel czasowy \(opcjonalnie\)<\/label>/);
});

/* 606c (14.12): decyzja Filipa — pole „Data startu” jest ZAWSZE widoczne pod wyszukiwarką, link „Nie ma go na liście? Podaj datę startu” z 477 usunięty.
   Zachowanie bloku „Twój start” sprawdza tests/blizna-606c-twoj-start.test.js. */
test('(4) termin: pole daty zawsze widoczne pod wyszukiwarką, bez linku „Podaj datę startu” z 477', () => {
  assert.doesNotMatch(FORMULARZ, /gen-data-pokaz|gen-data-blok|Nie ma go na liście\? Podaj datę startu/, 'link i schowany blok z 477 zostały usunięte');
  const i = (id) => FORMULARZ.indexOf('id="' + id + '"');
  assert.ok(i('gen-race-input') > 0 && i('gen-race-input') < i('gen-date-input') && i('gen-date-input') < i('gen-tyg-pigulki'), 'wyszukiwarka, potem data, potem pigułki terminu');
  const poleDaty = /<input id="gen-date-input" type="date"[^>]*>/.exec(FORMULARZ);
  assert.ok(poleDaty && !/display:none/.test(poleDaty[0]), 'pole daty bez display:none');
  const przed = FORMULARZ.slice(FORMULARZ.lastIndexOf('<div', FORMULARZ.indexOf('<label', FORMULARZ.indexOf('for="gen-date-input"') - 220)), i('gen-date-input'));
  assert.doesNotMatch(przed, /display:none/, 'nic nad polem daty go nie chowa');
  assert.match(STRONA, /if \(!data\)\s+\{ _genBlad\('Podaj datę startu, wybierz bieg z kalendarza albo termin za kilka tygodni\.'\);/);
  assert.doesNotMatch(STRONA, /genPokazDate|_genSchowajDate|gen-race-linked/, 'po usunięciu linku nic nie odwołuje się do schowanej daty');
});

test('(5) szybki wybór kilometrażu (606g: jedno pole objętości): sześć przycisków, każdy wpisuje widoczną liczbę ze swojego zakresu; wpis ręczny podświetla tylko dokładne trafienie', () => {
  const guziki = [...FORMULARZ.matchAll(/<button type="button" class="type-pill" data-km="(\d+)" onclick="genObKmWybierz\(this\)">([^<]+)<\/button>/g)].map((m) => [m[2], Number(m[1])]);
  assert.deepEqual(guziki, [['0, dopiero zaczynam', 0], ['do 10', 6], ['10–20', 15], ['20–35', 28], ['35–50', 42], ['50+', 55]]);
  const zakresy = [[0, 0], [0, 10], [10, 20], [20, 35], [35, 50], [50, Infinity]];
  guziki.forEach((g, i) => assert.ok(g[1] >= zakresy[i][0] && g[1] <= zakresy[i][1], 'liczba wpisywana przez przycisk „' + g[0] + '” leży w jego przedziale'));
  assert.doesNotMatch(FORMULARZ, /gen-fb-km/, 'drugiego pola kilometrażu już nie ma');
  const f = formularz();
  f.F.genObKmWybierz(f.chipy[3]); assert.equal(f.e['gen-ob-km'].value, '28', 'liczba trafia do pola, które czyta generator'); assert.equal(f.zaznaczone(), '000100');
  f.F.genObKmWybierz(f.chipy[0]); assert.equal(f.e['gen-ob-km'].value, '0', 'zero jest odpowiedzią'); assert.equal(f.zaznaczone(), '100000');
  f.e['gen-ob-km'].value = '42'; f.F.genObKmZaznacz(); assert.equal(f.zaznaczone(), '000010');
  f.e['gen-ob-km'].value = ''; f.F.genObKmZaznacz(); assert.equal(f.zaznaczone(), '000000'); f.e['gen-ob-km'].value = '23.5'; f.F.genObKmZaznacz(); assert.equal(f.zaznaczone(), '000000');
  assert.ok(f.ctx.rysowan >= 4, 'każda zmiana objętości odświeża blok „Twój poziom” (pytanie o minuty, zdanie o źródle temp)');
  assert.ok(tekst(FORMULARZ).includes('Przedział wpisuje środek zakresu; liczbę możesz poprawić.'));
});

test('(6) logika planu bez zmian: generator czyta te same pola i podaje silnikowi te same dane', () => {
  const uloz = wytnij('async function genUlozPlan() {', '_genZalogujProbe(wynik, poziom, data);');
  assert.match(uloz, /const data = \(document\.getElementById\('gen-date-input'\)\.value \|\| ''\)\.trim\(\);/);   /* 606c: jedno źródło daty = pole daty (bieg, pigułka i wpis ręczny wpisują do niego) */
  /* 606g: objętość z biegów albo z jedynego pola gen-ob-km; brak odpowiedzi to pytanie, nigdy zgadywanie */
  assert.match(uloz, /const n = _genBazaKm\(null, obPole \? obPole\.value : ''\);\n\s*if \(n == null\) \{/); assert.match(uloz, /poziom\.objetoscTygodniowa = n;/);
  const arg = uloz.slice(uloz.indexOf('window.GeneratorPlanu.ulozZWariantem({'))   /* A1 (blizna-606): wariant zamiast odmowy, to samo wejście */;
  assert.deepEqual([...arg.matchAll(/^      ([A-Za-z]+):/gm)].map((m) => m[1]), ['dystans', 'dataStartu', 'dniWTygodniu', 'today', 'poziom', 'celCzasowy', 'dzisJestWpis', 'minutCiaglego', 'metodyka', 'bol']);   /* dzisJestWpis: blizna-478 (plan od dziś); metodyka: blizna-493 (V2 tylko przez localStorage, domyślnie v1) */
  assert.match(arg, /dystans: _genDystans,\n\s*dataStartu: data,\n\s*dniWTygodniu: _genDni,/); assert.match(arg, /celCzasowy: _czasZPol\('gen-cel'\),/);
  assert.doesNotMatch(FUNKCJE, /GeneratorPlanu\.uloz|objetoscTygodniowa|_genDni\s*=|_genDystans\s*=/, 'nowe funkcje formularza niczego nie liczą i nie ustawiają danych planu');
  for (const id of ['gen-dystans', 'gen-cel-pola', 'gen-race-input', 'gen-suggest', 'gen-race-plakietka', 'gen-date-input', 'gen-dni', 'gen-fallback', 'gen-fb-tytul', 'gen-fb-dystans', 'gen-fb-czas-pola', 'gen-fb-wiek', 'gen-poziom', 'gen-objetosc', 'gen-ob-km', 'gen-fb-blad', 'gen-blad', 'gen-submit'])
    assert.equal(FORMULARZ.split('id="' + id + '"').length - 1, 1, 'element formularza ' + id);
});
