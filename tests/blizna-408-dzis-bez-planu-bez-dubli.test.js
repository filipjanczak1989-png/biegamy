// Blizna #408 (27.11.2026, P1a) — nowe Dziś, kafel „Trening na dziś” w stanie „Dziś bez planu”: dwa razy to samo.
//
// Zrzut Filipa z komputera (27.11), konto z trenerem, dziś bez planu:
//   1. „Napisz do trenera” dwa razy: duży przycisk kafla (blizna-388) i cichy link w dolnym rzędzie, odbity ze starej karty bólu
//      (#today-bol-czat, blizna-365). Teraz dolny rząd zostawia samo „Coś boli”, gdy kafel ma już duży przycisk.
//   2. Pod etykietą TRENING NA DZIŚ szara linia „bez planu”, a pod nią nagłówek DZIŚ BEZ PLANU. Linia znika w każdym stanie
//      z tym nagłówkiem (z trenerem, bez trenera z „Ułóż plan”, reguła jeszcze nie wiadoma). Pogoda zostaje. „Dziś wolne” (plan z generatora
//      bez treningu na dziś) zostawia swoje „Twój plan” (do 1.12 „z generatora”, blizna-439), bo tam nagłówek mówi co innego.
// Wariant bez trenera: dubla „Napisz do trenera” nie było (stara karta bez trenera nie ma #today-bol-czat), był tylko dubel „bez planu”.
// Zasada sprawdzana wprost: w kaflu (z dolnym rzędem) „Napisz do trenera” jest najwyżej raz, w każdym stanie.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { strona, PROFIL, MODUL } = require('./_dzis-nowy-strona.js');

const BEZ_TRENERA = Object.assign({}, PROFIL, { coach_id: null });
/** Stara karta bólu: pudełko i przyciski o stałych id; „Napisz do trenera” tylko u konta z trenerem (jak _odswiezBol w starym kodzie). */
function zKartaBolu(o, czat) {
  const s = strona(o), klik = [];
  s.el['today-bol'] = { innerHTML: '<button id="today-bol-btn">Coś boli</button>' };
  s.el['today-bol-btn'] = { click() { klik.push('today-bol-btn'); } };
  if (czat) s.el['today-bol-czat'] = { click() { klik.push('today-bol-czat'); } };
  s.w._aktywnaKontuzja = null;
  s.klik = klik;
  return s;
}
const caly = (s) => s.kafel('trening').innerHTML + s.cz('dzialania').innerHTML;
const ile = (h, t) => h.split(t).length - 1;
const ciche = (s) => [...s.cz('dzialania').innerHTML.matchAll(/data-stary="([a-z-]+)">([^<]+)</g)].map((m) => m[1] + ' ' + m[2]);

// Od 1.12 (blizna-429) „Coś boli” konta z trenerem siedzi w wyborze pod „Napisz do trenera”, a konta bez trenera w nagłówku kafla.
test('(1) z trenerem, dziś bez planu: duży „Napisz do trenera” raz (z wyborem), dolny rząd pusty, bez linii „bez planu”', async () => {
  const s = zKartaBolu({ trening: [], wiadomosc: [] }, true); s.B.start(); await s.doKonca();
  const h = s.kafel('trening').innerHTML;
  assert.match(h, /<h2 class="dn-etykieta">Trening na dziś<\/h2><\/div><div class="dn-gora-p"><span class="dn-bol-slot" data-dn="bol-gora"><\/span><a class="dn-link"[^>]*>Plan ›<\/a><\/div><\/div>.*<h3 class="dn-tytul">Dziś bez planu<\/h3><p class="dn-tekst">Trener jeszcze nie wysłał planu na dziś\.<\/p><\/div><\/div><button type="button" class="dn-glowny dn-tr-wybor" data-dn="trener-wybor" aria-controls="dn-tr-wybor">Napisz do trenera<svg /);
  assert.doesNotMatch(h, /dn-kto/, 'pod etykietą nie ma już linii „bez planu”');
  assert.deepEqual(ciche(s), [], 'dolny rząd pusty: „Coś boli” jest w wyborze');
  assert.equal(s.cz('bol-gora').innerHTML, '', 'i nie w nagłówku');
  assert.equal(ile(caly(s), 'Napisz do trenera'), 1);
  s.dotknij('napisz'); assert.deepEqual(s.stare, ['showSection msgs'], '„Wiadomość do trenera” dalej prowadzi do wątku trenera');
});

test('(2) z trenerem i z planem na dziś: dolny rząd ma tylko cichy „Napisz do trenera” z wyborem (jedyny w kaflu)', async () => {
  const s = zKartaBolu({}, true); s.B.start(); await s.doKonca();
  assert.deepEqual(ciche(s), ['today-bol-btn Coś boli — zgłoś dolegliwość'], '„Coś boli” tylko jako pozycja wyboru');
  assert.match(s.cz('dzialania').innerHTML, /^<div class="dn-ciche"><button type="button" class="dn-cichy dn-tr-wybor" data-dn="trener-wybor"/);
  assert.equal(ile(caly(s), 'Napisz do trenera'), 1);
  assert.match(s.kafel('trening').innerHTML, /<span class="dn-kto-obok"> · od trenera<\/span>/, 'źródło planu przy planie zostaje');
});

test('(3) bez trenera, dziś bez planu: „Ułóż plan”, bez linii „bez planu”, dolny rząd pusty, „Coś boli” w nagłówku', async () => {
  const s = zKartaBolu({ profil: BEZ_TRENERA, trening: [] }, false); s.B.start(); await s.doKonca();
  const h = s.kafel('trening').innerHTML;
  assert.match(h, /<h3 class="dn-tytul">Dziś bez planu<\/h3><p class="dn-tekst">Nie masz planu\? Ułóż go w minutę\.<\/p><\/div><\/div><button type="button" class="dn-glowny" data-dn="generator">Ułóż plan<\/button>/);
  assert.doesNotMatch(h, /dn-kto/);
  assert.deepEqual(ciche(s), []);
  assert.match(s.cz('bol-gora').innerHTML, /data-stary="today-bol-btn">Coś boli</);
  assert.equal(ile(caly(s), 'Napisz do trenera'), 0);
});

test('(4) reguła planu niewczytana (stan nieznany): neutralne „Dziś bez planu” bez dużego przycisku, więc cichy „Napisz do trenera” zostaje (jedyny)', async () => {
  const s = zKartaBolu({ trening: [], wiadomosc: [], bezReguly: true }, true); s.B.start(); await s.doKonca();
  const h = s.kafel('trening').innerHTML;
  assert.match(h, /<h3 class="dn-tytul">Dziś bez planu<\/h3><p class="dn-tekst">Każdy kilometr i tak się liczy\.<\/p>/);
  assert.doesNotMatch(h, /dn-kto|data-dn="napisz"|data-dn="trener-wybor"/);
  assert.deepEqual(ciche(s), ['today-bol-btn Coś boli — zgłoś dolegliwość'], 'bez dużego przycisku jedyna droga do trenera zostaje, z wyborem');
  assert.equal(ile(caly(s), 'Napisz do trenera'), 1);
});

test('(5) „Dziś wolne” (plan z generatora, dziś bez treningu) zostawia „Twój plan”; pogoda w każdym stanie bez planu zostaje', async () => {
  const B = strona().B;
  assert.match(B.treningHtml([], 'dziś 3–8 °C, deszcz', 'wolne'), /<span class="dn-kto-obok"> · Twój plan<\/span>.*<h3 class="dn-tytul">Dziś wolne<\/h3>/);
  for (const stan of ['trener', 'generator', null]) {
    const h = B.treningHtml([], 'dziś 3–8 °C, deszcz', stan);
    assert.match(h, /<p class="dn-pog"><span>dziś 3–8 °C,<\/span> <span>deszcz<\/span><\/p><div class="dn-stan"><img class="dn-stan-i" src="assets\/ui\/dzis\/stany\/bez-planu-96\.webp"[^>]*><div><h3 class="dn-tytul">Dziś bez planu<\/h3>/, 'pogoda zostaje: ' + stan);
    assert.doesNotMatch(h, /dn-kto|>bez planu</, 'bez linii „bez planu”: ' + stan);
  }
});

test('(6) aktywne zgłoszenie bólu: ramka jak dotąd, bez cichych linków, niezależnie od stanu bez planu', async () => {
  const s = zKartaBolu({ trening: [], wiadomosc: [] }, true);
  s.el['today-bol-koniec'] = { click() {} };
  s.w._aktywnaKontuzja = { id: 'i-1', poziom: 2, miejsce: 'kolano', created_at: new Date(Date.now() - 864e5).toISOString() };
  s.B.start(); await s.doKonca();
  assert.match(s.cz('dzialania').innerHTML, /data-stary="today-bol-koniec">Już nie boli</);
  assert.deepEqual(ciche(s).filter((x) => !/koniec/.test(x)), []);
});

test('(7) źródło: decyzja o cichym „Napisz do trenera” bierze ten sam stan co duży przycisk (stanBezPlanu() === "trener"), nie osobną kopię', () => {
  assert.match(MODUL, /function bolHtml\(teraz, bezCzatu\) \{/);
  assert.match(MODUL, /ciche: bezCzatu \|\| !zTrenerem\(\) \? "" : wyborTreneraHtml\(false\)/);
  assert.match(MODUL, /function duzyCzat\(\) \{ return !!dane\.trening && !dane\.trening\.length && stanBezPlanu\(\) === "trener" && !zrobioneBezPlanu\(\); \}/);   // od blizna-452: dziś zrobione bez planu = cichy w pasie
  assert.match(MODUL, /function zTrenerem\(\) \{ return dane\.trener === true \|\| jestStary\("today-bol-czat"\); \}/, 'konto z trenerem: profil modułu albo stara karta (blizna-429 (10))');
  assert.match(MODUL, /var b = bolHtml\(undefined, duzyCzat\(\)\)/);
  assert.match(MODUL, /return !zTrenerem\(\) && jestStary\("today-bol-btn"\)/, '„Coś boli” w nagłówku z tego samego stanu (duży przycisk = konto z trenerem, więc osobny warunek zbędny)');
  assert.match(MODUL, /if \(stan === "trener"\) return stanHtml\("bez-planu", "Dziś bez planu", "Trener jeszcze nie wysłał planu na dziś\."\) \+ wyborTreneraHtml\(true\)/);   // od blizna-439 stan z ilustracją
  assert.doesNotMatch(MODUL, /"Trening na dziś", stan === "wolne" \? "z generatora" : "bez planu"/);
});
