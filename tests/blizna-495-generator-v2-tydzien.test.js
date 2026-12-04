// Blizna #495 (4.12.2026) — generator planu, METODYKA V2 paczka 2: tydzień lżejszy i odpuszczenie (za we.metodyka === 'v2'; V1 bez zmian).
//
// Decyzje Filipa 2.12 23:25: tydzień lżejszy co 4., -25% (V1: -30%), NIE w ciągu 2 tygodni przed odpuszczeniem; odpuszczenie wg dystansu, względem szczytu:
// 5 km 1 tydzień -20%, 10 km 1 tydzień -30%, półmaraton 2 tygodnie -20%/-40%, maraton 2 tygodnie -25%/-50% (V1: 1/1/2/3 tygodnie, inne schodki).
// Start poza niedzielą dokłada niepełny tydzień startowy (jak w V1) z współczynnikiem ostatniego schodka. Ostatnie dni przed startem bez zmian.
// Oczekiwania liczone NIEZALEŻNIE: krzywa V2 z krzywej V1 (ta sama podstawa, V1 obniża co 4. tydzień o 0,70, V2 o 0,75 i nie w 2 ostatnich tygodniach budowy).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../js/generator-planu.js');

const DZIS = '2026-11-30';
const PROFILE = {
  A: { dystans: '5k', start: '2027-03-07', dni: 4, km: 25, wynik: { dystans_km: 5, czas_s: 1590 }, cel: 1500, n: 1, f: [0.80] },
  B: { dystans: '10k', start: '2027-03-07', dni: 6, km: 70, wynik: { dystans_km: 10, czas_s: 2010 }, cel: 1920, n: 1, f: [0.70] },
  C: { dystans: 'half', start: '2027-03-21', dni: 4, km: 35, wynik: { dystans_km: 10, czas_s: 3000 }, cel: 6300, n: 2, f: [0.80, 0.60] },
  D: { dystans: 'marathon', start: '2027-04-18', dni: 4, km: 40, wynik: { dystans_km: 10, czas_s: 3600 }, cel: null, n: 2, f: [0.75, 0.50] },
  E: { dystans: '10k', start: '2027-02-21', dni: 6, km: 80, wynik: { dystans_km: 10, czas_s: 1920 }, cel: 1920, n: 1, f: [0.70] },
  F: { dystans: '10k', start: '2027-02-21', dni: 4, km: 20, wynik: { dystans_km: 10, czas_s: 4200 }, cel: null, n: 1, f: [0.70] }
};
const V1_TAPER = { A: 1, B: 1, C: 2, D: 3, E: 1, F: 1 };
const we = (p, metodyka, dod) => Object.assign({ dystans: p.dystans, dataStartu: p.start, dniWTygodniu: p.dni, today: DZIS, poziom: { p10sec: null, wyniki: [p.wynik], objetoscTygodniowa: p.km }, celCzasowy: p.cel, bol: null }, metodyka === undefined ? {} : { metodyka }, dod || {});
const ulozOk = (p, m, dod) => { const r = G.uloz(we(p, m, dod)); assert.equal(r.ok, true, JSON.stringify(r.sciana || null)); return r; };
const blisko = (a, b, opis) => assert.ok(Math.abs(a - b) <= 0.21, opis + ': ' + a + ' vs ' + b);

test('(1) V1 bez zmian: lżejszy 0,70 co 4. tydzień, odpuszczenie 1/1/2/3 tygodnie; B: 63 68 73.5 53.9 77 77 77 53.9 77 77 77 53.9 77 46.2', () => {
  const r = ulozOk(PROFILE.B);
  assert.equal(r.meta.objetosciTygodni.join(' '), '63 68 73.5 53.9 77 77 77 53.9 77 77 77 53.9 77 46.2');
  for (const [id, p] of Object.entries(PROFILE)) assert.equal(ulozOk(p).meta.taperTygodni, V1_TAPER[id], id);
  assert.equal(G.LIMITY.ZRZUT, 0.70); assert.equal(G.LIMITY.ZRZUT_CO, 4);
  for (const m of ['v1', 'V2', 2, null]) assert.equal(JSON.stringify(ulozOk(PROFILE.B, m)), JSON.stringify(r), 'metodyka=' + JSON.stringify(m));
});

test('(2) V2: długość odpuszczenia wg dystansu (5 km 1, 10 km 1, półmaraton 2, maraton 2 tygodnie przy starcie w niedzielę), minimum długości planu bez zmian', () => {
  for (const [id, p] of Object.entries(PROFILE)) assert.equal(ulozOk(p, 'v2').meta.taperTygodni, p.n, id);
  const dod = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  const najkrotszy = (d, dk, km, dni, m) => { for (let w = 1; w <= 40; w++) { if (G.uloz({ dystans: d, dataStartu: dod('2026-11-29', 7 * w), dniWTygodniu: dni, today: DZIS, metodyka: m, poziom: { p10sec: null, wyniki: [{ dystans_km: dk, czas_s: dk * 330 }], objetoscTygodniowa: km }, celCzasowy: null, bol: null }).ok) return w; } return null; };
  for (const [d, dk, km, dni, oczek] of [['5k', 5, 25, 4, 4], ['10k', 10, 40, 5, 6], ['half', 10, 40, 5, 10], ['marathon', 10, 45, 5, 16]]) {
    assert.equal(najkrotszy(d, dk, km, dni, 'v1'), oczek, d + ' V1'); assert.equal(najkrotszy(d, dk, km, dni, 'v2'), oczek, d + ' V2: te same odmowy co V1');
  }
});

test('(3) V2, 6 profili: krzywa objętości = krzywa V1 z lżejszym -25% (nie w 2 ostatnich tygodniach budowy) i odpuszczeniem wg tabeli względem szczytu', () => {
  for (const [id, p] of Object.entries(PROFILE)) {
    const v1 = ulozOk(p), v2 = ulozOk(p, 'v2'), o1 = v1.meta.objetosciTygodni, o2 = v2.meta.objetosciTygodni;
    const b1 = v1.meta.tygodnie - v1.meta.taperTygodni, b2 = v2.meta.tygodnie - v2.meta.taperTygodni;
    assert.equal(v2.meta.tygodnie, v1.meta.tygodnie, id + ': liczba tygodni planu ta sama');
    for (let i = 1; i <= Math.min(b1, b2); i++) {
      const baza = o1[i - 1] / (i % 4 === 0 ? 0.70 : 1);
      const lzejszy = i % 4 === 0 && i <= b2 - 2;
      blisko(o2[i - 2 + 1], baza * (lzejszy ? 0.75 : 1), id + ' tydz. ' + i + (lzejszy ? ' (lżejszy)' : ''));
    }
    const szczyt = Math.max(...o2.slice(0, b2));
    p.f.forEach((f, j) => blisko(o2[b2 + j], szczyt * f, id + ' odpuszczenie ' + (j + 1)));
    assert.equal(o2.length, v2.meta.tygodnie, id);
  }
});

test('(4) V2: tygodnie lżejsze dokładnie 4, 8, … nie później niż budowa − 2; tydzień 12 przy budowie 13 (B) i 16 przy budowie 18 → lżejsze tylko wcześniejsze', () => {
  const B = ulozOk(PROFILE.B, 'v2'), bB = B.meta.tygodnie - B.meta.taperTygodni;   // 13
  assert.equal(bB, 13); assert.equal(JSON.stringify(G.V2.lzejszeTygodnie(bB)), '[4,8]');
  assert.equal(JSON.stringify(G.V2.lzejszeTygodnie(18)), '[4,8,12,16]'); assert.equal(JSON.stringify(G.V2.lzejszeTygodnie(17)), '[4,8,12]'); assert.equal(JSON.stringify(G.V2.lzejszeTygodnie(5)), '[]');
  const o = B.meta.objetosciTygodni; assert.ok(o[11] >= o[10], 'B tydz. 12 pełny, nie lżejszy: ' + o[11] + ' vs ' + o[10]);
  assert.ok(o[3] < o[2] && o[7] < o[6], 'tygodnie 4 i 8 lżejsze');
});

test('(5) V2, start poza niedzielą: niepełny tydzień startowy dokłada jeden tydzień z współczynnikiem ostatniego schodka (B w sobotę: 2 tygodnie po 0,70; C w sobotę: 0,80, 0,60, 0,60)', () => {
  for (const [p, start, f] of [[PROFILE.B, '2027-03-06', [0.70, 0.70]], [PROFILE.C, '2027-03-20', [0.80, 0.60, 0.60]], [PROFILE.D, '2027-04-17', [0.75, 0.50, 0.50]]]) {
    const r = ulozOk(Object.assign({}, p, { start }), 'v2'), o = r.meta.objetosciTygodni, b = r.meta.tygodnie - r.meta.taperTygodni, szczyt = Math.max(...o.slice(0, b));
    assert.equal(r.meta.taperTygodni, f.length, p.dystans);
    f.forEach((x, j) => blisko(o[b + j], szczyt * x, p.dystans + ' odpuszczenie ' + (j + 1)));
  }
});

test('(6) V2: tygodnie lżejsze nie dostają drugiego akcentu; reszta planu (dni, rodzaje) w tygodniach przed pierwszym lżejszym jak w V1', () => {
  for (const [id, p] of Object.entries(PROFILE)) {
    const v1 = ulozOk(p), v2 = ulozOk(p, 'v2');
    const pierwsze = (r) => r.treningi.filter((t) => t.workout_type && t.week_number <= 3).map((t) => [t.date, t.workout_type]);   /* paczka 3b zmienia km wybiegania, więc dni i rodzaje */
    assert.equal(JSON.stringify(pierwsze(v2)), JSON.stringify(pierwsze(v1)), id);
    const b2 = v2.meta.tygodnie - v2.meta.taperTygodni;
    for (const i of G.V2.lzejszeTygodnie(b2)) {
      const akc = v2.treningi.filter((t) => t.week_number === i && (t.workout_type === 'Tempo' || t.workout_type === 'Interwały'));
      assert.ok(akc.length <= 1, id + ' tydz. ' + i + ': najwyżej jeden akcent w tygodniu lżejszym');
    }
  }
});

test('(6b) V2, B (6 dni, 70 km): tydzień 12 przy budowie 13 NIE jest już lżejszy, więc wraca drugi akcent; w V1 ten tydzień jest lżejszy i drugiego akcentu nie ma', () => {
  const akc = (r, w) => r.treningi.filter((t) => t.week_number === w && (t.workout_type === 'Tempo' || t.workout_type === 'Interwały')).length;
  const v1 = ulozOk(PROFILE.B), v2 = ulozOk(PROFILE.B, 'v2');
  assert.equal(akc(v1, 12), 1, 'V1 tydz. 12 lżejszy: jeden akcent'); assert.equal(akc(v2, 12), 2, 'V2 tydz. 12 pełny: dwa akcenty');
  assert.equal(akc(v2, 4), 1, 'tydzień 4 lżejszy w obu'); assert.equal(akc(v2, 8), 1);
});

test('(7) stałe V2 wystawione i zgodne z decyzją', () => {
  assert.equal(G.V2.ZRZUT, 0.75);
  assert.equal(JSON.stringify(G.V2.ODPUSZCZENIE), JSON.stringify({ '5k': [0.80], '10k': [0.70], half: [0.80, 0.60], marathon: [0.75, 0.50] }));
});
