// Blizna #497 (4.12.2026) — generator planu, METODYKA V2 paczka 3a: fazy 30/35/25 + odpuszczenie; plan krótszy niż 8 tygodni bez bazy (za we.metodyka === 'v2'; V1 bez zmian).
//
// Budowa (tygodnie przed odpuszczeniem) dzieli się na bazę, budowanie i fazę specyficzną w proporcji 30/35/25 (suma 90); plan < 8 tygodni: bez bazy,
// budowanie i specyficzna 35/25 (suma 60). Zaokrąglone: baza i budowanie, specyficzna = reszta. Z fazy wynika rodzaj pierwszego akcentu tygodnia
// (baza: tempo ciągłe; budowanie: parzyste interwały, nieparzyste tempo; specyficzna: tempo co 3. tydzień, reszta interwały) i „nie od razu” przy drugim akcencie.
// Oczekiwania liczone NIEZALEŻNIE (arytmetyka proporcji w teście, nie wzory silnika). Paczka 3a nie zmienia odmów ani długości planu.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../js/generator-planu.js');

const DZIS = '2026-11-30';
const PROFILE = {
  A: { dystans: '5k', start: '2027-03-07', dni: 4, km: 25, wynik: { dystans_km: 5, czas_s: 1590 }, cel: 1500 },
  B: { dystans: '10k', start: '2027-03-07', dni: 6, km: 70, wynik: { dystans_km: 10, czas_s: 2010 }, cel: 1920 },
  C: { dystans: 'half', start: '2027-03-21', dni: 4, km: 35, wynik: { dystans_km: 10, czas_s: 3000 }, cel: 6300 },
  D: { dystans: 'marathon', start: '2027-04-18', dni: 4, km: 40, wynik: { dystans_km: 10, czas_s: 3600 }, cel: null },
  E: { dystans: '10k', start: '2027-02-21', dni: 6, km: 80, wynik: { dystans_km: 10, czas_s: 1920 }, cel: 1920 },
  F: { dystans: '10k', start: '2027-02-21', dni: 4, km: 20, wynik: { dystans_km: 10, czas_s: 4200 }, cel: null }
};
const we = (p, metodyka) => Object.assign({ dystans: p.dystans, dataStartu: p.start, dniWTygodniu: p.dni, today: DZIS, poziom: { p10sec: null, wyniki: [p.wynik], objetoscTygodniowa: p.km }, celCzasowy: p.cel, bol: null }, metodyka === undefined ? {} : { metodyka });
const ulozOk = (p, m) => { const r = G.uloz(we(p, m)); assert.equal(r.ok, true, JSON.stringify(r.sciana || null)); return r; };
const akcenty = (r, w) => r.treningi.filter((t) => t.week_number === w && (t.workout_type === 'Tempo' || t.workout_type === 'Interwały')).map((t) => t.workout_type);
/* niezależna arytmetyka proporcji */
const oczekFazy = (budowa, tygodnie) => { const zBazy = tygodnie >= 8, s = zBazy ? 90 : 60; const baza = zBazy ? Math.round(budowa * 30 / s) : 0; const bud = Math.min(Math.round(budowa * 35 / s), budowa - baza); return [baza, bud, budowa - baza - bud]; };
const dod = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);

test('(1) V1 bez zmian: fazy z ułamka numeru tygodnia (B: T T T T TI IT TI I TI IT IT T IT −); brak pola, „v1”, „V2”, null dają ten sam plan', () => {
  const lista = (r) => Array.from({ length: r.meta.tygodnie }, (_, i) => akcenty(r, i + 1).map((x) => x[0]).join('') || '-').join(' ');
  assert.equal(lista(ulozOk(PROFILE.B)), 'T T T T TI IT TI I TI IT IT T IT -');
  assert.equal(ulozOk(PROFILE.B).meta.v2, null);
  for (const m of ['v1', 'V2', null, 2]) assert.equal(JSON.stringify(ulozOk(PROFILE.B, m)), JSON.stringify(ulozOk(PROFILE.B)), 'metodyka=' + JSON.stringify(m));
});

test('(2) V2: liczby tygodni faz = proporcja 30/35/25 (suma 90) z reszty do specyficznej; plan < 8 tygodni bez bazy (35/25, suma 60); odpuszczenie = taperTygodni', () => {
  for (const [b, tyg, oczek] of [[13, 14, [4, 5, 4]], [14, 16, [5, 5, 4]], [18, 20, [6, 7, 5]], [11, 12, [4, 4, 3]], [5, 6, [0, 3, 2]], [4, 5, [0, 2, 2]], [3, 4, [0, 2, 1]], [20, 22, [7, 8, 5]]]) {
    assert.equal(JSON.stringify(G.V2.fazy(b, tyg).baza === undefined ? null : [G.V2.fazy(b, tyg).baza, G.V2.fazy(b, tyg).budowanie, G.V2.fazy(b, tyg).specyficzna]), JSON.stringify(oczek), 'budowa ' + b + ', plan ' + tyg);
    assert.equal(JSON.stringify(oczekFazy(b, tyg)), JSON.stringify(oczek), 'niezależna arytmetyka zgadza się z tabelą w teście');
  }
  for (const [id, p] of Object.entries(PROFILE)) {
    const r = ulozOk(p, 'v2'), f = r.meta.v2.fazy, b = r.meta.tygodnie - r.meta.taperTygodni;
    assert.equal(JSON.stringify([f.baza, f.budowanie, f.specyficzna]), JSON.stringify(oczekFazy(b, r.meta.tygodnie)), id);
    assert.equal(f.baza + f.budowanie + f.specyficzna, b, id + ': fazy pokrywają całą budowę'); assert.equal(f.odpuszczenie, r.meta.taperTygodni, id); assert.equal(f.bezBazy, false, id);
  }
  assert.equal(JSON.stringify(G.V2.FAZY_UDZIALY), JSON.stringify({ baza: 30, budowanie: 35, specyficzna: 25 })); assert.equal(G.V2.MIN_TYG_Z_BAZA, 8);
});

test('(3) V2, plan krótszy niż 8 tygodni (5 km, 6 tygodni; 10 km, 7 tygodni): bez bazy, meta.v2.fazy.bezBazy, pierwszy tydzień już w fazie budowania (interwały lub tempo wg parzystości, nie samo „tempo bazowe”)', () => {
  for (const [dystans, dk, km, dni, tyg] of [['5k', 5, 25, 4, 6], ['5k', 5, 25, 4, 7], ['10k', 10, 40, 5, 7]]) {
    const p = { dystans, start: dod('2026-11-29', 7 * tyg), dni, km, wynik: { dystans_km: dk, czas_s: dk * 330 }, cel: null };
    const r = ulozOk(p, 'v2'), f = r.meta.v2.fazy, b = r.meta.tygodnie - r.meta.taperTygodni;
    assert.equal(r.meta.tygodnie, tyg); assert.equal(f.bezBazy, true); assert.equal(f.baza, 0);
    assert.equal(JSON.stringify([f.baza, f.budowanie, f.specyficzna]), JSON.stringify(oczekFazy(b, tyg)));
    assert.equal(ulozOk(p, 'v1').meta.v2, null);
    assert.equal(akcenty(r, 1)[0], 'Tempo', 'tydzień 1 nieparzysty w fazie budowania = tempo'); assert.equal(akcenty(r, 2)[0], 'Interwały', 'tydzień 2 parzysty = interwały');
  }
});

test('(4) V2, 6 profili: rodzaj akcentu z fazy — baza: samo tempo (jeden akcent), budowanie: parzyste interwały / nieparzyste tempo, specyficzna: tempo co 3. tydzień, reszta interwały; tydzień startu bez akcentu', () => {
  for (const [id, p] of Object.entries(PROFILE)) {
    const r = ulozOk(p, 'v2'), f = r.meta.v2.fazy, b = r.meta.tygodnie - r.meta.taperTygodni;
    let sprawdzone = 0;
    for (let w = 1; w < r.meta.tygodnie; w++) {
      const a = akcenty(r, w), baza = w <= f.baza, bud = !baza && w <= f.baza + f.budowanie;
      const pierwszy = baza ? 'Tempo' : bud ? (w % 2 === 0 ? 'Interwały' : 'Tempo') : (w % 3 === 0 ? 'Tempo' : 'Interwały');
      assert.ok(a.includes(pierwszy), id + ' tydz. ' + w + ': ' + a.join('+') + ' ma zawierać ' + pierwszy); sprawdzone++;
      if (baza) assert.deepEqual(a, ['Tempo'], id + ' tydz. ' + w + ': w bazie jeden akcent (tempo)');
    }
    assert.equal(sprawdzone, r.meta.tygodnie - 1, id); assert.equal(akcenty(r, r.meta.tygodnie).length, 0, id + ': tydzień startu bez akcentu');
    assert.ok(b >= 4, id);
  }
});

test('(5) V2, zmiany względem V1 ograniczone do rodzaju akcentu: tej samej liczby tygodni, dni i km w pierwszych 3 tygodniach; V2 nigdy nie odmawia tam, gdzie V1 przyjmuje, i na odwrót (przemiatanie 4 dystansów × 3–6 dni × 3–40 tygodni)', () => {
  let porownane = 0;
  for (const [d, dk] of [['5k', 5], ['10k', 10], ['half', 10], ['marathon', 10]]) for (const dni of [3, 4, 5, 6]) for (let w = 2; w <= 40; w += 1) {
    const wej = (m) => ({ dystans: d, dataStartu: dod('2026-11-29', 7 * w), dniWTygodniu: dni, today: DZIS, metodyka: m, poziom: { p10sec: null, wyniki: [{ dystans_km: dk, czas_s: dk * 330 }], objetoscTygodniowa: 40 }, celCzasowy: null, bol: null });
    const a = G.uloz(wej('v1')), b = G.uloz(wej('v2'));
    assert.equal(b.ok, a.ok, d + ' ' + dni + ' dni ' + w + ' tyg: V1 ' + (a.ok ? 'ok' : a.sciana.kod) + ' V2 ' + (b.ok ? 'ok' : b.sciana.kod));
    if (!a.ok) { assert.equal(b.sciana.kod, a.sciana.kod); continue; }
    assert.equal(b.meta.tygodnie, a.meta.tygodnie, d + ' ' + dni + ' ' + w);
    porownane++;
  }
  assert.ok(porownane > 100, 'porównano ' + porownane);
});

test('(6) granica 8 tygodni: plan 8-tygodniowy MA bazę, 7-tygodniowy nie; V2 w ostatnim tygodniu bazy nie dokłada drugiego akcentu (B z 15 tygodniami: baza 5 tygodni, tydzień 5 ma jeden akcent, w V1 dwa)', () => {
  const p = (tyg) => ({ dystans: '5k', start: dod('2026-11-29', 7 * tyg), dni: 4, km: 25, wynik: { dystans_km: 5, czas_s: 1650 }, cel: null });
  const f8 = ulozOk(p(8), 'v2').meta.v2.fazy, f7 = ulozOk(p(7), 'v2').meta.v2.fazy;
  assert.equal(ulozOk(p(8), 'v2').meta.tygodnie, 8); assert.equal(f8.bezBazy, false); assert.ok(f8.baza >= 1, 'baza przy 8 tygodniach: ' + f8.baza);
  assert.equal(f7.bezBazy, true); assert.equal(f7.baza, 0);
  const B15 = Object.assign({}, PROFILE.B, { start: '2027-03-14' });
  const v1 = ulozOk(B15), v2 = ulozOk(B15, 'v2');
  assert.equal(v2.meta.tygodnie - v2.meta.taperTygodni, 14); assert.equal(v2.meta.v2.fazy.baza, 5);
  assert.equal(akcenty(v2, 5).length, 1, 'V2 tydz. 5 (ostatni tydzień bazy): jeden akcent'); assert.equal(akcenty(v1, 5).length, 2, 'V1 tydz. 5 (5/14 > 0,34): dwa akcenty');
});
