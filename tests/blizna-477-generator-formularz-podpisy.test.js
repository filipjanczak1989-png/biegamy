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
const FUNKCJE = wytnij('/* ── blizna-477: formularz generatora po ludzku.', 'window.genZmienBieg = genZmienBieg; window.genDataRecznie = genDataRecznie; window.genDataZaTyg = genDataZaTyg; window.genFbKmWybierz = genFbKmWybierz; window.genFbKmZaznacz = genFbKmZaznacz;', true);
const tekst = (h) => h.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

/** Prawdziwe funkcje formularza ze strony na atrapie dokumentu; DYSTANSE z prawdziwego silnika. */
function formularz() {
  const win = { GeneratorPlanu: require('../js/generator-planu.js') };
  const el = (id, dod) => Object.assign({ id, style: { display: '' }, textContent: '', value: '', fokus: 0, focus() { this.fokus++; } }, dod || {});
  const chipy = [15, 28, 42, 55].map((km) => { const kl = new Set(); return { km, classList: { toggle(k, on) { if (on) kl.add(k); else kl.delete(k); }, has: (k) => kl.has(k) }, getAttribute: (a) => (a === 'data-km' ? String(km) : null) }; });
  const e = { 'gen-cel-etykieta': el('gen-cel-etykieta'), 'gen-date-input': el('gen-date-input'), 'gen-fb-km': el('gen-fb-km') };
  const ctx = { window: win, document: { getElementById: (id) => e[id] || null, querySelectorAll: (s) => (s === '#gen-fb-km-szybkie .type-pill' ? chipy : []) }, _genDystans: null, parseFloat, String, Infinity };
  vm.runInNewContext(FUNKCJE + '\n;globalThis.F = { _genCelTekst, _genCelEtykieta, _genKmPrzedzial, genFbKmZaznacz, genFbKmWybierz, P: _GEN_KM_PRZEDZIALY };', ctx);
  return { F: ctx.F, e, chipy, ctx, zaznaczone: () => chipy.map((c) => (c.classList.has('on') ? 1 : 0)).join('') };
}

test('(1) każde pole formularza ma podpis po ludzku; pole kilometrażu nie jest już opisane samą podpowiedzią w środku', () => {
  const t = tekst(FORMULARZ);
  for (const podpis of ['Na jaki dystans?', 'Cel czasowy (opcjonalnie)', 'Na jaki bieg się szykujesz?', 'Data startu', 'Ile dni w tygodniu chcesz biegać?', 'Na jakim dystansie?', 'Twój czas na tym dystansie', 'Ile km biegasz tygodniowo?'])
    assert.ok(t.includes(podpis), 'brak podpisu: ' + podpis);
  for (const stare of ['Kiedy — wpisz nazwę biegu', '…albo sama data startu', 'Masz cel czasowy?', 'Dni biegania w tygodniu', 'podaj datę niżej']) assert.ok(!t.includes(stare), 'został stary napis: ' + stare);
  for (const id of ['gen-race-input', 'gen-date-input', 'gen-fb-km']) assert.match(FORMULARZ, new RegExp('<label [^>]*for="' + id + '"[^>]*>[^<]{6,}</label>'), 'pole ' + id + ' ma podpis związany z polem');
  assert.match(FORMULARZ, /for="gen-fb-km">Ile km biegasz tygodniowo\?<\/label>/);
  const km = /<input id="gen-fb-km"[^>]*>/.exec(FORMULARZ)[0];
  assert.match(km, /placeholder="albo wpisz liczbę, np\. 25"/); assert.match(km, /type="number"/); assert.match(km, /oninput="genFbKmZaznacz\(\)"/);
  /* liczba podpisów = liczba pytań: 5 w głównej części, 1 w pytaniu o objętość (A1, blizna-606), 3 w kroku „ostatni wynik” */
  assert.equal((FORMULARZ.match(/<label /g) || []).length, 9);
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
  assert.match(STRONA, /btn\.classList\.add\('on'\);\n  _genCelEtykieta\(\);\n\}/, 'podpis zmienia się przy wyborze dystansu');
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

test('(5) szybki wybór kilometrażu: cztery przedziały, każdy wpisuje widoczną liczbę ze swojego zakresu; wpis ręczny podświetla swój przedział', () => {
  const guziki = [...FORMULARZ.matchAll(/<button type="button" class="type-pill" data-km="(\d+)" onclick="genFbKmWybierz\(this\)">([^<]+)<\/button>/g)].map((m) => [m[2], Number(m[1])]);
  assert.deepEqual(guziki, [['do 20', 15], ['20–35', 28], ['35–50', 42], ['50+', 55]]);
  const f = formularz();
  assert.deepEqual(JSON.parse(JSON.stringify(f.F.P.map((p) => [p.od, p.do_ === Infinity ? null : p.do_, p.km]))), [[0, 20, 15], [20, 35, 28], [35, 50, 42], [50, null, 55]], 'granice jak na przyciskach');
  f.F.P.forEach((p, i) => { assert.equal(f.F._genKmPrzedzial(p.km), i, 'liczba wpisywana przez przycisk leży w jego przedziale'); assert.equal(guziki[i][1], p.km); });
  for (const [v, i] of [[1, 0], [19.9, 0], [20, 1], [34.9, 1], [35, 2], [49.5, 2], [50, 3], [120, 3], ['28', 1], [0, -1], [-5, -1], ['', -1], ['abc', -1], [null, -1]]) assert.equal(f.F._genKmPrzedzial(v), i, 'kilometraż ' + v);
  f.F.genFbKmWybierz(f.chipy[1]); assert.equal(f.e['gen-fb-km'].value, '28', 'liczba trafia do pola, które czyta generator'); assert.equal(f.zaznaczone(), '0100');
  f.F.genFbKmWybierz(f.chipy[3]); assert.equal(f.e['gen-fb-km'].value, '55'); assert.equal(f.zaznaczone(), '0001');
  f.e['gen-fb-km'].value = '35'; f.F.genFbKmZaznacz(); assert.equal(f.zaznaczone(), '0010', '„35” ze zrzutu Filipa należy do 35–50');
  f.e['gen-fb-km'].value = ''; f.F.genFbKmZaznacz(); assert.equal(f.zaznaczone(), '0000'); f.e['gen-fb-km'].value = '23.5'; f.F.genFbKmZaznacz(); assert.equal(f.zaznaczone(), '0100');
  assert.match(STRONA, /if \(km && obj > 0\) km\.value = String\(Math\.round\(obj\)\);\n  genFbKmZaznacz\(\);/, 'liczba podstawiona z treningów też podświetla swój przedział');
  assert.ok(tekst(FORMULARZ).includes('Przedział wpisuje środek zakresu; liczbę możesz poprawić.'));
});

test('(6) logika planu bez zmian: generator czyta te same pola i podaje silnikowi te same dane', () => {
  const uloz = wytnij('async function genUlozPlan() {', '_genZalogujProbe(wynik, poziom, data);');
  assert.match(uloz, /const data = \(document\.getElementById\('gen-date-input'\)\.value \|\| ''\)\.trim\(\);/);   /* 606c: jedno źródło daty = pole daty (bieg, pigułka i wpis ręczny wpisują do niego) */
  assert.match(uloz, /const km\s+= parseFloat\(document\.getElementById\('gen-fb-km'\)\.value\);/); assert.match(uloz, /poziom\.objetoscTygodniowa = km;/);
  assert.match(uloz, /if \(!\(km > 0\)\) \{[\s\S]{0,160}_genFbBlad\('Podaj też, ile km tygodniowo biegasz teraz/);
  const arg = uloz.slice(uloz.indexOf('window.GeneratorPlanu.ulozZWariantem({'))   /* A1 (blizna-606): wariant zamiast odmowy, to samo wejście */;
  assert.deepEqual([...arg.matchAll(/^      ([A-Za-z]+):/gm)].map((m) => m[1]), ['dystans', 'dataStartu', 'dniWTygodniu', 'today', 'poziom', 'celCzasowy', 'dzisJestWpis', 'minutCiaglego', 'metodyka', 'bol']);   /* dzisJestWpis: blizna-478 (plan od dziś); metodyka: blizna-493 (V2 tylko przez localStorage, domyślnie v1) */
  assert.match(arg, /dystans: _genDystans,\n\s*dataStartu: data,\n\s*dniWTygodniu: _genDni,/); assert.match(arg, /celCzasowy: _czasZPol\('gen-cel'\),/);
  assert.doesNotMatch(FUNKCJE, /GeneratorPlanu\.uloz|objetoscTygodniowa|_genDni\s*=|_genDystans\s*=/, 'nowe funkcje formularza niczego nie liczą i nie ustawiają danych planu');
  for (const id of ['gen-dystans', 'gen-cel-pola', 'gen-race-input', 'gen-suggest', 'gen-race-plakietka', 'gen-date-input', 'gen-dni', 'gen-fallback', 'gen-fb-tytul', 'gen-fb-dystans', 'gen-fb-czas-pola', 'gen-fb-km', 'gen-fb-blad', 'gen-blad', 'gen-submit'])
    assert.equal(FORMULARZ.split('id="' + id + '"').length - 1, 1, 'element formularza ' + id);
});
