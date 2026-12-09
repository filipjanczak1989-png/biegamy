/* BLIZNA 550 (Filip 8.12.2026, runda 2 zakładki Forma, paczka 5): karta Kilometry z punktem odniesienia i bez pustych słupków.
   Co było źle: słupki nie miały się do czego odnieść, a konto z dwoma tygodniami historii dostawało dziesięć pustych słupków i dwa prawdziwe.
   Podpis sumy mówił „2 lat” i „2 miesięcy”.
   Zasady, których pilnuje ten plik:
   1) średnia liczy się z PEŁNYCH okresów: bieżący (ostatni słupek) do niej nie wchodzi; z mniej niż dwóch pełnych okresów średniej nie ma;
   2) linia średniej na wykresie nie ma etykiety; wartość stoi tylko w podpisie pod spodem;
   3) linia leży na wysokości słupka o tej wartości i zostaje po dotknięciu słupka;
   4) karta bez opcji (profil) rysuje się jak dotąd: bez linii i bez średniej w podpisie;
   5) zakładka pokazuje słupki od pierwszego okresu z treningiem, nie mniej niż cztery pozycje; przerwy po pierwszym treningu zostają;
   6) liczba okresów w podpisie sumy ma poprawną odmianę. */
'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const KARTA = czytaj('js/karta-km.mjs'), ZAKLADKA = czytaj('js/forma-zakladka.mjs');
const stala = (nazwa) => Number(new RegExp('\\b' + nazwa + ' = (\\d+)').exec(KARTA)[1]);
const WYS = stala('WYS'), PODPIS = stala('PODPIS'), SREDNIA_MIN = stala('SREDNIA_MIN');

function swiat() {
  const dok = { addEventListener() {}, createElement() { const e = { style: {}, attrs: {}, textContent: '', className: '', setAttribute(k, v) { e.attrs[k] = v; }, offsetWidth: 80, offsetHeight: 34 }; return e; } };
  const win = { document: dok };
  vm.runInNewContext(KARTA, { window: win, globalThis: win });
  const pudlo = () => { const b = { style: {}, attrs: {}, dzieci: [], _html: '', set innerHTML(v) { b._html = String(v); b.dzieci = []; }, get innerHTML() { return b._html; },
    appendChild(e) { b.dzieci.push(e); }, setAttribute(k, v) { b.attrs[k] = v; }, addEventListener() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 240, height: 130 }), contains: () => true };
    return b; };
  return { K: win.BM_KARTA_KM, pudlo };
}
const okresy = (km) => km.map((k, i) => ({ lbl: 'o' + i, km: k, okres: 'okres ' + i }));
const linie = (b) => b.dzieci.filter((e) => e.className === 'kmk-srednia');
const dol = (e) => Number(/bottom:(\d+)px/.exec(e.style.cssText)[1]);

test('(1) średnia: z pełnych okresów, bez bieżącego; poniżej dwóch pełnych okresów jej nie ma', () => {
  const { K } = swiat();
  assert.equal(SREDNIA_MIN, 2);
  assert.equal(K.srednia(okresy([10, 20, 30, 999])), 20, 'ostatni słupek (bieżący, niepełny) nie wchodzi do średniej');
  assert.equal(K.srednia(okresy([10, 20, 30, 0])), 20, 'pusty bieżący tydzień w poniedziałek nie zaniża średniej');
  assert.equal(K.srednia(okresy([0, 30, 0, 50])), 10, 'pełne okresy bez biegania liczą się jako zero');
  assert.equal(K.srednia(okresy([40, 50, 7])), 45); assert.equal(K.srednia(okresy([40, 7])), null, 'jeden pełny okres to za mało'); assert.equal(K.srednia(okresy([7])), null); assert.equal(K.srednia([]), null);
  /* okresy dopełniające krótką historię (sprzed pierwszego treningu) nie zaniżają średniej */
  const zPrzed = (przed, km) => okresy(Array(przed).fill(0).concat(km)).map((o, i) => (i < przed ? { ...o, przed: true } : o));
  assert.equal(K.srednia(zPrzed(2, [5, 12])), null, 'jeden pełny tydzień od pierwszego treningu: średniej nie ma'); assert.equal(K.srednia(zPrzed(1, [10, 20, 99])), 15); assert.equal(K.srednia(zPrzed(4, [])), null);
  assert.equal(K.tekstSredniej('week', zPrzed(2, [5, 12])), ''); assert.equal(K.tekstSredniej('week', zPrzed(1, [10, 0, 99])), 'Średnio 5 km na tydzień (2 pełne tygodnie)', 'przerwa po pierwszym treningu liczy się jako zero');
  assert.equal(K.tekstSredniej('week', okresy([30, 42, 5])), 'Średnio 36 km na tydzień (2 pełne tygodnie)');
  assert.equal(K.tekstSredniej('month', okresy([120.4, 131, 5])), 'Średnio 126 km na miesiąc (2 pełne miesiące)');
  assert.equal(K.tekstSredniej('year', okresy([1500, 2105, 300])), 'Średnio ' + (1803).toLocaleString('pl-PL') + ' km na rok (2 pełne lata)');
  assert.equal(K.tekstSredniej('week', okresy([10, 20, 30, 40, 50, 7])), 'Średnio 30 km na tydzień (5 pełnych tygodni)'); assert.equal(K.tekstSredniej('month', okresy(Array(12).fill(10))), 'Średnio 10 km na miesiąc (11 pełnych miesięcy)'); assert.equal(K.tekstSredniej('year', okresy([1, 1, 1, 1, 1, 1])), 'Średnio 1 km na rok (5 pełnych lat)');
  assert.equal(K.tekstSredniej('week', okresy([5, 4.5, 5, 30])), 'Średnio 4,8 km na tydzień (3 pełne tygodnie)', 'poniżej 10 km jedno miejsce po przecinku');
  assert.equal(K.tekstSredniej('week', okresy([9, 11, 30])), 'Średnio 10 km na tydzień (2 pełne tygodnie)'); assert.equal(K.tekstSredniej('week', okresy([0, 0, 30])), 'Średnio 0 km na tydzień (2 pełne tygodnie)');
  assert.equal(K.tekstSredniej('week', okresy([40, 7])), ''); assert.equal(K.tekstSredniej('week', []), '');
});

test('(2) linia średniej: bez etykiety, na wysokości słupka o tej wartości; wartość tylko w podpisie; zostaje po dotknięciu słupka', () => {
  const { K, pudlo } = swiat(), b = pudlo(), s = { textContent: '' }, km = [20, 40, 60, 80, 10], dane = { tygodnie: okresy(km), miesiace: okresy([100, 200, 50]), lata: okresy([900, 300]), zakresMiesiecy: "paź – gru '26" };
  assert.equal(K.rysuj(b, s, dane, 'week', { srednia: true }), 5);
  assert.equal(linie(b).length, 1); const l = linie(b)[0];
  assert.equal(l.textContent, '', 'linia nie ma etykiety na wykresie'); assert.equal(l.attrs['aria-hidden'], 'true');
  assert.equal(dol(l), PODPIS + Math.round(WYS * 50 / 80), 'średnia 50 km przy najwyższym słupku 80 km'); assert.match(l.style.cssText, /position:absolute;left:0;right:0;/); assert.match(l.style.cssText, /pointer-events:none;/, 'linia nie zabiera dotyku słupkom');
  assert.match(l.style.cssText, /border-top:1px dashed/);
  assert.equal(s.textContent, 'Średnio 50 km na tydzień (4 pełne tygodnie) · z bieżącym razem 210 km');
  assert.ok(!b.innerHTML.includes('średni'), 'w słupkach nie ma napisu o średniej');
  /* dotknięcie słupka przerysowuje wykres: linia zostaje, jedna */
  K.wybierz(b, 1, false); assert.equal(linie(b).length, 1); assert.equal(dol(linie(b)[0]), PODPIS + Math.round(WYS * 50 / 80)); K.wybierz(b, -1, false); assert.equal(linie(b).length, 1);
  /* średnia wyższa niż każdy słupek poza bieżącym rekordem: linia nie wychodzi nad wykres */
  K.rysuj(b, s, { tygodnie: okresy([10, 10, 100]) }, 'week', { srednia: true }); assert.equal(dol(linie(b)[0]), PODPIS + Math.round(WYS * 10 / 100));
  K.rysuj(b, s, { tygodnie: okresy([80, 100, 5]) }, 'week', { srednia: true }); assert.ok(dol(linie(b)[0]) <= PODPIS + WYS);
  /* krótka historia (zrzut konta z dwoma tygodniami, 9.12): dopełnienie sprzed pierwszego treningu nie daje ani linii, ani średniej w podpisie */
  const kr = (przed, kmy) => ({ tygodnie: okresy(Array(przed).fill(0).concat(kmy)).map((o, i) => (i < przed ? { ...o, przed: true } : o)) });
  K.rysuj(b, s, kr(2, [5, 12]), 'week', { srednia: true }); assert.equal(linie(b).length, 0); assert.equal(s.textContent, 'Suma 4 tygodnie: 17 km');
  K.rysuj(b, s, kr(1, [10, 30, 40]), 'week', { srednia: true }); assert.equal(dol(linie(b)[0]), PODPIS + Math.round(WYS * 20 / 40)); assert.equal(s.textContent, 'Średnio 20 km na tydzień (2 pełne tygodnie) · z bieżącym razem 80 km');
  K.rysuj(b, s, { tygodnie: okresy([0, 10, 30, 40]).map((o) => ({ ...o, przed: 'tak' })) }, 'week', { srednia: true }); assert.equal(s.textContent, 'Średnio 13 km na tydzień (3 pełne tygodnie) · z bieżącym razem 80 km', 'znacznikiem jest tylko prawda');
  /* miesiące i lata: własna średnia i własne słowo */
  K.rysuj(b, s, dane, 'month', { srednia: true }); assert.equal(dol(linie(b)[0]), PODPIS + Math.round(WYS * 150 / 200)); assert.equal(s.textContent, "Średnio 150 km na miesiąc (2 pełne miesiące) · z bieżącym razem 350 km (paź – gru '26)", 'zakres miesięcy z rokiem zostaje w podpisie');
  K.rysuj(b, s, dane, 'year', { srednia: true }); assert.equal(linie(b).length, 0, 'jeden pełny rok: bez linii'); assert.equal(s.textContent, 'Suma 2 lata: ' + (1200).toLocaleString('pl-PL') + ' km');
  /* pełne okresy bez biegania: linia na zerze nic nie mówi, więc jej nie ma; podpis uczciwie podaje zero */
  K.rysuj(b, s, { tygodnie: okresy([0, 0, 0, 12]) }, 'week', { srednia: true }); assert.equal(linie(b).length, 0); assert.equal(s.textContent, 'Średnio 0 km na tydzień (3 pełne tygodnie) · z bieżącym razem 12 km');
  /* bez opcji (profil): jak dotąd, także po wcześniejszym rysowaniu z opcją w tym samym miejscu */
  for (const opcje of [undefined, null, {}, { srednia: false }]) { K.rysuj(b, s, dane, 'week', opcje); assert.equal(linie(b).length, 0, JSON.stringify(opcje)); assert.equal(s.textContent, 'Suma 5 tygodni: 210 km'); K.wybierz(b, 2, false); assert.equal(linie(b).length, 0); }
  K.rysuj(b, null, dane, 'week', { srednia: true }); assert.equal(linie(b).length, 1, 'bez wiersza sumy linia i tak jest');
  assert.match(czytaj('profil.html'), /if \(rysuj\) rysuj\(box, null, \{ tygodnie: m\.tygodnie \}, 'week'\);/, 'profil rysuje bez średniej (26 tygodni w trybie gęstym, osobna decyzja)');
});

test('(3) podpis sumy: liczba okresów z poprawną odmianą', () => {
  const { K } = swiat(), n = (ile) => okresy(Array.from({ length: ile }, () => 1));
  const wzor = { week: { 1: 'tydzień', 2: 'tygodnie', 4: 'tygodnie', 5: 'tygodni', 12: 'tygodni', 13: 'tygodni', 22: 'tygodnie', 26: 'tygodni' }, month: { 1: 'miesiąc', 3: 'miesiące', 5: 'miesięcy', 12: 'miesięcy' }, year: { 1: 'rok', 2: 'lata', 4: 'lata', 5: 'lat', 11: 'lat' } };
  for (const [tryb, m] of Object.entries(wzor)) for (const [ile, slowo] of Object.entries(m))
    assert.equal(K.tekstSumy(tryb, n(Number(ile)), tryb === 'month' ? 'zakres' : ''), 'Suma ' + ile + ' ' + slowo + (tryb === 'month' ? ' (zakres)' : '') + ': ' + ile + ' km', tryb + ' ' + ile);
  assert.equal(K.tekstSumy('month', n(4), ''), 'Suma 4 miesiące: 4 km', 'bez zakresu nie ma pustego nawiasu');
});

test('(4) krótka historia: słupki od pierwszego okresu z treningiem, najmniej cztery pozycje; przerwy po pierwszym treningu zostają', () => {
  const g = vm.createContext({ document: null, navigator: { onLine: true }, console }); vm.runInContext(ZAKLADKA, g); const F = g.BM_FORMA_ZAKLADKA;
  const pon = Date.UTC(2026, 11, 7), okres = (od, km, treningi) => ({ od, km, treningi, liczba: km > 0 ? 1 : 0, czas_s: null, inne_liczba: 0, inne_km: 0 });
  /* km[i] = kilometry tygodnia i-tego od końca (0 = bieżący); inne[i] = treningi niebiegowe */
  const odp = (km, inne, mies) => { const tygodnie = [], miesiace = [];
    for (let i = 25; i >= 0; i--) tygodnie.push(okres(new Date(pon - i * 7 * 864e5).toISOString().slice(0, 10), km[i] || 0, (km[i] ? 1 : 0) + ((inne || {})[i] || 0)));
    for (let i = 11; i >= 0; i--) miesiace.push(okres(new Date(Date.UTC(2026, 11 - i, 1)).toISOString().slice(0, 10), (mies || {})[i] || 0, (mies || {})[i] ? 3 : 0));
    return { dzis: '2026-12-08', tydzien: okres('2026-12-07', km[0] || 0, 1), poprzedni_tydzien: okres('2026-11-30', km[1] || 0, 1), miesiac: okres('2026-12-01', 5, 1), rok: okres('2026-01-01', 5, 1), calosc: okres('2026-11-30', 5, 1), tygodnie, miesiace, lata: [] }; };
  const tyg = (km, inne) => JSON.parse(JSON.stringify(F.model(odp(km, inne)).wykres.tygodnie));
  /* nowe konto: treningi tylko w dwóch ostatnich tygodniach → cztery pozycje, nie dwanaście */
  let t = tyg({ 0: 12, 1: 5 }); assert.deepEqual(t.map((x) => x.km), [0, 0, 5, 12]); assert.deepEqual(t.map((x) => x.lbl), ['16.11', '23.11', '30.11', '07.12']);
  assert.deepEqual(Object.keys(t[2]).sort(), ['km', 'lbl', 'okres'], 'pole robocze nie wychodzi do karty'); assert.deepEqual(Object.keys(t[0]).sort(), ['km', 'lbl', 'okres', 'przed']);
  const przed = (l) => l.map((x) => x.przed === true);
  assert.deepEqual(przed(t), [true, true, false, false], 'dopełnienie sprzed pierwszego treningu jest oznaczone: karta nie bierze go do średniej');
  /* pierwszy trening 6 tygodni temu, potem przerwa: siedem pozycji, przerwa widoczna i nieoznaczona */
  t = tyg({ 6: 8, 2: 10, 0: 4 }); assert.deepEqual(t.map((x) => x.km), [8, 0, 0, 0, 10, 0, 4]); assert.ok(przed(t).every((p) => !p));
  /* pierwszy trening dokładnie 3 tygodnie temu: cztery pozycje bez dopełniania */
  assert.deepEqual(tyg({ 3: 8 }).map((x) => x.km), [8, 0, 0, 0]); assert.ok(przed(tyg({ 3: 8 })).every((p) => !p)); assert.equal(tyg({ 4: 8 }).length, 5);
  assert.deepEqual(przed(tyg({ 2: 8 })), [true, false, false, false]); assert.deepEqual(przed(tyg({})), [true, true, true, true], 'nic w oknie: same dopełnienia');
  /* pełna historia: dwanaście, jak dotąd; trening sprzed okna karty nic nie zmienia */
  assert.equal(tyg({ 11: 3, 0: 4 }).length, 12); assert.ok(przed(tyg({ 11: 3, 0: 4 })).every((p) => !p)); assert.equal(tyg({ 20: 3, 11: 0, 0: 4 }).length, 4, 'tygodnie spoza okna 12 nie rozciągają karty'); assert.equal(tyg({ 25: 9, 12: 9, 11: 9 }).length, 12);
  /* tydzień z samą siłownią albo rowerem to też początek historii */
  assert.deepEqual(tyg({ 0: 12 }, { 8: 1 }).map((x) => x.km), [0, 0, 0, 0, 0, 0, 0, 0, 12]);
  /* nic w oknie: cztery ostatnie pozycje */
  assert.equal(tyg({}).length, 4);
  /* miesiące: ta sama reguła, a zakres w podpisie sumy opisuje to, co widać */
  let m = F.model(odp({ 0: 12 }, null, { 0: 17, 1: 40 })).wykres; assert.deepEqual(JSON.parse(JSON.stringify(m.miesiace.map((x) => x.lbl + ' ' + x.km))), ['wrz 0', 'paź 0', 'lis 40', 'gru 17']); assert.equal(m.zakresMiesiecy, "wrz – gru '26"); assert.deepEqual(JSON.parse(JSON.stringify(m.miesiace)).map((x) => x.przed === true), [true, true, false, false]);
  m = F.model(odp({ 0: 12 }, null, { 0: 17, 11: 40 })).wykres; assert.equal(m.miesiace.length, 12); assert.equal(m.zakresMiesiecy, "sty – gru '26");
  m = F.model(odp({ 0: 12 }, null, { 0: 17, 7: 40 })).wykres; assert.equal(m.miesiace.length, 8); assert.equal(m.miesiace[0].lbl, 'maj');
  assert.match(ZAKLADKA, /var MIN_SLUPKOW = 4;/); assert.equal(ZAKLADKA.split('g.BM_KARTA_KM.rysuj(box, sum, daneKm, trybKm, { srednia: true, dymekNad: true });').length, 2, 'zakładka prosi kartę o średnią i o dymek nad wykresem');
  const t0 = czytaj('tests/blizna-550-forma-km-srednia.test.js');
  assert.doesNotMatch(t0, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i); assert.doesNotMatch(t0, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
});
