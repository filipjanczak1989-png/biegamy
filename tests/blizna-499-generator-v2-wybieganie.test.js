// Blizna #499 (4.12.2026) — generator planu, METODYKA V2 paczka 3b: wybieganie 45% (półmaraton, maraton) / 35% (5 i 10 km) tygodnia + limit min(czas, km)
// (maraton min(3 h, 32 km), półmaraton min(2 h, 22 km), 5 i 10 km min(1 h 45 min, 24 km)); za we.metodyka === 'v2', V1 bez zmian.
//
// Limit tylko UCINA od góry: w tygodniu o małej objętości wybieganie zostaje przy udziale; kilometry ucięte przez limit dostaje reszta tygodnia (tydzień nie
// kurczy się). Bramka „za krótkie wybieganie” w V2 wymaga min(55% dystansu, limit): limit czasu sam nie robi odmowy (decyzja do potwierdzenia przez Filipa).
// Oczekiwania liczone NIEZALEŻNIE (udział × objętość tygodnia, limit z tempa spokojnego z meta, siatka 0,5 km).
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
const UDZIAL = { '5k': 0.35, '10k': 0.35, half: 0.45, marathon: 0.45 }, LIMIT = { '5k': [105, 24], '10k': [105, 24], half: [120, 22], marathon: [180, 32] };
const we = (p, metodyka) => Object.assign({ dystans: p.dystans, dataStartu: p.start, dniWTygodniu: p.dni, today: DZIS, poziom: { p10sec: null, wyniki: [p.wynik], objetoscTygodniowa: p.km }, celCzasowy: p.cel, bol: null }, metodyka === undefined ? {} : { metodyka });
const ulozOk = (p, m) => { const r = G.uloz(we(p, m)); assert.equal(r.ok, true, JSON.stringify(r.sciana || null)); return r; };
const sek = (t) => { const [m, s] = t.split(':').map(Number); return m * 60 + s; };
const dod = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const wybieganie = (r, w) => { const l = r.treningi.filter((t) => t.week_number === w && t.workout_type === 'Wybieganie'); return l.length ? l[0].target_distance_km : null; };
const suma = (r, w) => r.treningi.filter((t) => t.week_number === w).reduce((a, t) => a + (t.target_distance_km || 0), 0);
/* limit liczony niezależnie: tempo spokojne z meta (±1 s), czas i km, w dół do siatki 0,5 km */
const sufit = (p, r) => { const l = LIMIT[p.dystans], e = sek(r.meta.tempa.E); return Math.floor(Math.min(l[1], l[0] * 60 / e) / 0.5) * 0.5; };

test('(1) V1 bez zmian: wybieganie 30/33/36/40% i sufit z bazy (B: 21 21 21 18 …; D: 16 17 17.5 13 …); brak pola, „V2”, null dają ten sam plan', () => {
  const w = (r) => Array.from({ length: r.meta.tygodnie }, (_, i) => wybieganie(r, i + 1) == null ? '-' : wybieganie(r, i + 1)).join(' ');
  assert.equal(w(ulozOk(PROFILE.B)), '21 21 21 18 21 21 21 18 21 21 21 18 21 -');
  assert.equal(w(ulozOk(PROFILE.D)), '16 17 17.5 13 19.5 20.5 21.5 16 24 25 26.5 19.5 28 28 28 19.5 28 22.5 17 -');
  for (const m of ['v1', 'V2', null, 2]) assert.equal(JSON.stringify(ulozOk(PROFILE.D, m)), JSON.stringify(ulozOk(PROFILE.D)), 'metodyka=' + JSON.stringify(m));
});

test('(2) V2, 6 profili: wybieganie = min(udział × objętość tygodnia, limit) co do siatki 0,5 km (udział 45% półmaraton i maraton, 35% 5 i 10 km); nigdy ponad limit czasu i km', () => {
  for (const [id, p] of Object.entries(PROFILE)) {
    const r = ulozOk(p, 'v2'), s = sufit(p, r), e = sek(r.meta.tempa.E); let ucietych = 0, przy = 0;
    for (let w = 1; w < r.meta.tygodnie; w++) {
      const l = wybieganie(r, w), kt = r.meta.objetosciTygodni[w - 1]; if (l == null) continue;
      const oczek = Math.min(Math.max(UDZIAL[p.dystans] * kt, 6), s);
      assert.ok(Math.abs(l - oczek) <= 1.01, id + ' tydz. ' + w + ': ' + l + ' vs ' + oczek.toFixed(1));
      assert.ok(l <= s + 1e-9, id + ' tydz. ' + w + ': ' + l + ' przekracza limit ' + s);
      assert.ok(l * e / 60 <= LIMIT[p.dystans][0] + 1, id + ' tydz. ' + w + ': czas wybiegania w limicie');
      if (UDZIAL[p.dystans] * kt > s) ucietych++; else przy++;
    }
    assert.ok(ucietych + przy >= 8, id);
  }
});

test('(3) V2: limit tylko ucina od góry — w tygodniach o małej objętości wybieganie zostaje przy udziale (bez dziury), a przy objętości ponad limit/udział przewyższa je tylko limit', () => {
  const r = ulozOk(PROFILE.F, 'v2');   // F: 20 → 34 km/tydz, sufit 11 km
  assert.equal(wybieganie(r, 1), 7, 'F tydz. 1: 35% z 20 km, limit nie dotyka');
  assert.ok(wybieganie(r, 2) > wybieganie(r, 1), 'rośnie z objętością');
  assert.equal(Math.max(...Array.from({ length: 11 }, (_, i) => wybieganie(r, i + 1))), 11, 'F: limit 1 h 45 min przy 9:06/km ucina na 11 km');
  const d = ulozOk(PROFILE.D, 'v2'); assert.equal(wybieganie(d, 1), 18, 'D tydz. 1: 45% z 40 km'); assert.equal(wybieganie(d, 13), 22, 'D tydz. 13: limit 3 h przy 8:01/km = 22 km (siatka), a udział dałby 31,5');
});

test('(4) V2: kilometry ucięte przez limit dostaje reszta tygodnia — dostarczona objętość ≈ zadana (97–103%) w każdym tygodniu poza tygodniem startu; reszta nie znika', () => {
  for (const [id, p] of Object.entries(PROFILE)) {
    const r = ulozOk(p, 'v2');
    for (let w = 1; w < r.meta.tygodnie; w++) { const kt = r.meta.objetosciTygodni[w - 1], d = suma(r, w); assert.ok(d >= 0.97 * kt && d <= 1.03 * kt, id + ' tydz. ' + w + ': dostarczone ' + d + ' z ' + kt); }
  }
});

test('(5) bramka „za krótkie wybieganie” w V2 — (a) limit czasu nie robi odmowy: maraton D (spokojne 8:01/km, limit 22 km < 23,2 km) przyjęty, bo udział × szczyt = 31,5 km sięgnąłby 55% dystansu bez limitu; (b) mała objętość dalej odmawia jak V1: maraton, 4 dni, 25 km/tydz, 10 km w 70:00 (45% × szczyt < 23,2 km) → ten sam kod i ta sama wymagana długość 23,2 km', () => {
  const D = ulozOk(PROFILE.D, 'v2'), dl = Math.max(...D.treningi.filter((t) => t.workout_type === 'Wybieganie').map((t) => t.target_distance_km));
  assert.equal(dl, 22); assert.ok(dl < 0.55 * 42.195, '(a) wybieganie krótsze niż 55% dystansu, a plan przyjęty: ' + dl);
  assert.ok(0.45 * Math.max(...D.meta.objetosciTygodni) >= 0.55 * 42.195, '(a) bez limitu czasu objętość by wystarczyła');
  const p = { dystans: 'marathon', start: dod('2026-11-29', 7 * 20), dni: 4, km: 25, wynik: { dystans_km: 10, czas_s: 4200 }, cel: null };
  const a = G.uloz(we(p, 'v1')), b = G.uloz(we(p, 'v2'));
  assert.equal(a.sciana.kod, 'ZA_KROTKIE_WYBIEGANIE'); assert.equal(b.sciana.kod, 'ZA_KROTKIE_WYBIEGANIE', '(b) V2 odmawia z tym samym kodem');
  assert.equal(b.sciana.szczegoly.wymagane_km, a.sciana.szczegoly.wymagane_km, '(b) wymóg 55% dystansu, nie limit'); assert.equal(b.sciana.szczegoly.wymagane_km, 23.2);
  assert.ok(b.sciana.szczegoly.najdluzsze_km < 23.2);
});

test('(5b) trzeci rodzaj z przemiatania: V1 odrzuca, V2 przyjmuje, ale NIE z powodu limitu czasu — wyższy udział 45% sięga 55% dystansu (półmaraton, 4 dni, 15 km/tydz, 40 tygodni, spokojne 7:21/km: limit 16,5 km ≥ 11,6 km)', () => {
  const p = { dystans: 'half', start: dod('2026-11-29', 7 * 40), dni: 4, km: 15, wynik: { dystans_km: 10, czas_s: 3300 }, cel: null };
  const a = G.uloz(we(p, 'v1')), b = G.uloz(we(p, 'v2'));
  assert.equal(a.ok, false); assert.equal(a.sciana.kod, 'ZA_KROTKIE_WYBIEGANIE'); assert.equal(b.ok, true);
  const dl = Math.max(...b.treningi.filter((t) => t.workout_type === 'Wybieganie').map((t) => t.target_distance_km));
  assert.ok(dl >= 0.55 * 21.0975, 'najdłuższe ' + dl + ' ≥ 11,6'); assert.ok(sufit(p, b) >= 0.55 * 21.0975, 'limit czasu tu nie jest powodem');
});

test('(6) przemiatanie (ograniczone, ~150 konfiguracji): V2 nigdy nie odrzuca tam, gdzie V1 przyjmuje; gdzie oba odrzucają, ten sam kod; różnica tylko w kierunku V1 odmowa → V2 plan, wyłącznie ZA_KROTKIE_WYBIEGANIE', () => {
  let n = 0, luzniej = 0;
  for (const d of ['5k', '10k', 'half', 'marathon']) for (const dni of [4, 5]) for (const km of [15, 40, 90]) for (const cz of [2400, 4200]) for (const w of [12, 20, 40]) {
    const wej = (m) => ({ dystans: d, dataStartu: dod('2026-11-29', 7 * w), dniWTygodniu: dni, today: DZIS, metodyka: m, poziom: { p10sec: null, wyniki: [{ dystans_km: 10, czas_s: cz }], objetoscTygodniowa: km }, celCzasowy: null, bol: null });
    const a = G.uloz(wej('v1')), b = G.uloz(wej('v2')); n++;
    if (a.ok) assert.equal(b.ok, true, d + ' ' + dni + ' ' + km + ' ' + cz + ' ' + w + ': V2 odmawia, V1 przyjmuje: ' + (b.ok ? '' : b.sciana.kod));
    else if (!b.ok) assert.equal(b.sciana.kod, a.sciana.kod);
    else { assert.equal(a.sciana.kod, 'ZA_KROTKIE_WYBIEGANIE'); luzniej++; }
    if (a.ok && b.ok) assert.equal(b.meta.tygodnie, a.meta.tygodnie);
  }
  assert.equal(n, 144); assert.ok(luzniej >= 1, 'w próbie jest przypadek, w którym V2 przyjmuje plan, który V1 odrzuca (liczba: ' + luzniej + ')');
});

test('(7) stałe V2 wystawione i zgodne z decyzją', () => {
  assert.equal(JSON.stringify(G.V2.UDZIAL_WYBIEGANIA), JSON.stringify(UDZIAL));
  assert.equal(JSON.stringify(G.V2.LIMIT_WYBIEGANIA), JSON.stringify(LIMIT));
});

test('(8) V2 nadal odmawia, gdy wybieganie jest za krótkie z braku objętości (maraton, 4 dni, 25 km/tydz, 10 km w 40:00): najdłuższe 20,5 km zamiast 18 km w V1, a wymagana baza liczona z udziału 45% (29 km) mniejsza niż w V1 (33 km)', () => {
  const p = { dystans: 'marathon', start: dod('2026-11-29', 7 * 20), dni: 4, km: 25, wynik: { dystans_km: 10, czas_s: 2400 }, cel: null };
  const a = G.uloz(we(p, 'v1')), b = G.uloz(we(p, 'v2'));
  assert.equal(a.sciana.kod, 'ZA_KROTKIE_WYBIEGANIE'); assert.equal(b.sciana.kod, 'ZA_KROTKIE_WYBIEGANIE');
  assert.equal(a.sciana.szczegoly.najdluzsze_km, 18); assert.equal(b.sciana.szczegoly.najdluzsze_km, 20.5);
  assert.equal(a.sciana.szczegoly.wymaganaBaza_km, 33); assert.equal(b.sciana.szczegoly.wymaganaBaza_km, 29);
});

test('(5c) rodzaj (a) przy małym zapasie objętości: maraton, 4 dni, 30 km/tydz, 10 km w 60:00, 16 tygodni — V1 odrzuca (40% × szczyt < 23,2 km), V2 przyjmuje z wybieganiem 22 km, bo 45% × szczyt (23,8 km) sięgnęłoby 55% dystansu bez limitu czasu; ten sam plan z mniejszą objętością (27 km/tydz) odmawia', () => {
  const p = (km) => ({ dystans: 'marathon', start: dod('2026-11-29', 7 * 16), dni: 4, km, wynik: { dystans_km: 10, czas_s: 3600 }, cel: null });
  const a = G.uloz(we(p(30), 'v1')), b = G.uloz(we(p(30), 'v2'));
  assert.equal(a.sciana.kod, 'ZA_KROTKIE_WYBIEGANIE'); assert.equal(b.ok, true);
  const szczyt = Math.max(...b.meta.objetosciTygodni); assert.ok(0.45 * szczyt >= 23.2 && 0.45 * szczyt < 24, '45% × szczyt = ' + (0.45 * szczyt).toFixed(1));
  assert.equal(Math.max(...b.treningi.filter((t) => t.workout_type === 'Wybieganie').map((t) => t.target_distance_km)), 22);
  const c = G.uloz(we(p(27), 'v2')); assert.equal(c.ok, false); assert.equal(c.sciana.kod, 'ZA_KROTKIE_WYBIEGANIE'); assert.equal(c.sciana.szczegoly.wymagane_km, 23.2);
});
