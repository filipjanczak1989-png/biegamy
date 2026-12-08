/* BLIZNA 544 (Filip 8.12.2026, plan CTL/ATL krok 4): odprawa zawodnika oraz projekcja i alerty trenera liczą formę przez window.formaSeria.
   Co było źle: trzy miejsca miały własną pętlę i brały „dziś” z daty UTC. Między północą a 1:00 czasu warszawskiego (2:00 latem)
   UTC pokazuje jeszcze wczoraj, więc pomijały dzisiejszy dzień: forma różniła się od zakładki Forma i od raportów (pomiar blizny 536).
   Zasady, których pilnuje ten plik:
   1) odprawa, projekcja i alerty oddają na „dziś” dokładnie to, co wzorzec formaSeria, także pół godziny po północy i na urządzeniu w innej strefie;
   2) w południe wynik jest taki sam jak wzorca na każdej historii pomiaru (zmianę widać tylko w oknie po północy);
   3) projekcja liczy dni planu od warszawskiego „dziś”: plan na jutro to dzień 1, także po północy;
   4) alerty biorą dzienny TRIMP (monotonia, strain) z tej samej serii: 90 dni, ostatni to warszawskie „dziś”;
   5) żadne z trzech miejsc nie ma już własnej pętli ani własnego zasiewu. */
'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { zaladujSb } = require('./_srodowisko.js');
const { policzKopie, wycinek, HISTORIE } = require('./_forma-kopie.js');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const TRENER = czytaj('trener.html'), ZAWODNIK = czytaj('zawodnik.html');
const TRZY = ['zawodnik-odprawa', 'trener-projekcja', 'trener-alerty'];
const DOBA = 864e5;
const goly = (x) => JSON.parse(JSON.stringify(x));
/* zegary: zima 0:30 w Warszawie (UTC: 23:30 poprzedniego dnia), lato 1:30 w Warszawie (UTC: 23:30 poprzedniego dnia), południe */
const ZIMA_PO_POLNOCY = Date.UTC(2026, 11, 7, 23, 30, 0), LATO_PO_POLNOCY = Date.UTC(2026, 6, 1, 23, 30, 0), POLUDNIE = Date.UTC(2026, 11, 8, 11, 0, 0);
const wStrefie = async (strefa, f) => { const stara = process.env.TZ; process.env.TZ = strefa; try { return await f(); } finally { if (stara === undefined) delete process.env.TZ; else process.env.TZ = stara; } };
const wzor = async () => (await import('file://' + path.join(KORZEN, 'supabase/functions/_shared/reguly-treningow.mjs').replace(/\\/g, '/'))).formaSeria;
function kontekst(teraz) {
  const ctx = zaladujSb(), D = ctx.Date;
  ctx.Date = class extends D { constructor(...a) { super(...(a.length ? a : [teraz])); } static now() { return teraz; } };
  return ctx;
}
/* historia z treningiem „dziś” po warszawsku: wpis z datą dnia, który w UTC jeszcze się nie zaczął */
const historia = (T, dzis) => HISTORIE['regularna 12 tygodni'](T).concat([{ logged_at: dzis + 'T00:10:00+01:00', duration: '1:30:00', training_type: 'Długi', feel: 'good' }]);
const trzyLiczby = (k) => ({ ctl: k.ctl, atl: k.atl, tsb: k.tsb });

test('(1) pół godziny po północy (zima i lato, urządzenie w Warszawie, w UTC i za oceanem): odprawa, projekcja i alerty równe wzorcowi, z dzisiejszym dniem', async () => {
  const formaSeria = await wzor();
  for (const [T, dzis, wczoraj] of [[ZIMA_PO_POLNOCY, '2026-12-08', '2026-12-07'], [LATO_PO_POLNOCY, '2026-07-02', '2026-07-01']]) {
    const logi = historia(T, dzis);
    const w = formaSeria(logi, { koniec: new Date(T), dni: 90 }), ost = w.seria[w.seria.length - 1];
    assert.equal(ost.dzien, dzis, 'wzorzec kończy na warszawskim dziś'); assert.ok(ost.trimp > 0, 'dzisiejszy trening w serii');
    const stare = formaSeria(logi, { koniec: new Date(T), dni: 90, strefa: 'UTC' }), ostStare = stare.seria[stare.seria.length - 1];
    assert.equal(ostStare.dzien, wczoraj); assert.notEqual(stare.tsb, w.tsb, 'próbka rozróżnia „wczoraj” od „dziś”: ' + stare.tsb + ' / ' + w.tsb);
    for (const strefa of ['Europe/Warsaw', 'UTC', 'America/New_York']) {
      const k = await wStrefie(strefa, () => policzKopie(logi, T));
      for (const kopia of TRZY) assert.deepEqual(trzyLiczby(k[kopia]), { ctl: ost.ctl, atl: ost.atl, tsb: w.tsb }, kopia + ' ' + strefa + ' ' + dzis);
    }
  }
});

test('(2) w południe i po północy, na każdej historii pomiaru: trzy miejsca równe wzorcowi (CTL i ATL do dziesiątych, TSB w całości)', async () => {
  const formaSeria = await wzor();
  for (const [nazwa, h] of Object.entries(HISTORIE)) for (const T of [POLUDNIE, ZIMA_PO_POLNOCY]) {
    const logi = h(T), w = formaSeria(logi, { koniec: new Date(T), dni: 90 }), ost = w.seria[w.seria.length - 1];
    const k = await wStrefie('Europe/Warsaw', () => policzKopie(logi, T));
    for (const kopia of TRZY) assert.deepEqual(trzyLiczby(k[kopia]), { ctl: ost.ctl, atl: ost.atl, tsb: w.tsb }, kopia + ' / ' + nazwa);
  }
});

/* prawdziwa funkcja projekcji z trener.html, z podstawionym klientem bazy */
async function projekcja(T, logi, plan) {
  const a = TRENER.indexOf('async function _tpProjekcjaTSB(athleteId, workouts) {'), b = TRENER.indexOf('\n}\n', a);
  assert.ok(a > 0 && b > a);
  const ctx = kontekst(T);
  ctx.__logi = logi; ctx.__plan = plan;
  const kod = '(function () { const sb = { from() { const q = { then: (r, j) => Promise.resolve({ data: __logi, error: null }).then(r, j) }; for (const m of ["select", "eq", "gte", "not"]) q[m] = function () { return q; }; return q; } };\n'
    + TRENER.slice(a, b + 2) + '\nreturn _tpProjekcjaTSB("A", __plan); })()';
  return { wynik: await vm.runInContext(kod, ctx), ctx };
}
const czynnik = (ctx, typ) => { const E = ctx.window.FORMA_EFFORT_FACTORS || {}; return E[typ] !== undefined ? E[typ] : 1.5; };

test('(3) projekcja: start równy wzorcowi, dni planu liczone od warszawskiego „dziś”, prognoza krokiem 1/42 i 1/7 od wartości z dziś', async () => {
  const formaSeria = await wzor();
  for (const [T, dzis, plan, ileDni] of [
    [ZIMA_PO_POLNOCY, '2026-12-08', [{ date: '2026-12-08', workout_type: 'Spokojny', target_duration_min: 200 }, { date: '2026-12-09', workout_type: 'Spokojny', target_duration_min: 60 }, { date: '2026-12-11', workout_type: 'Tempo', target_distance_km: 12 }], 3],
    [POLUDNIE, '2026-12-08', [{ date: '2026-12-09', workout_type: 'Spokojny', target_duration_min: 60 }, { date: '2026-12-11', workout_type: 'Tempo', duration_min: 50 }], 3],
    [LATO_PO_POLNOCY, '2026-07-02', [{ date: '2026-07-04', workout_type: 'Interwały', target_duration_min: 45 }], 2],
    [POLUDNIE, '2026-12-08', [{ date: '2026-12-20', workout_type: 'Spokojny', target_duration_min: 60 }, { date: '2026-12-28', workout_type: 'Długi', target_duration_min: 120 }], 20],   /* długi plan: każdy dzień prognozy trafia w swoją datę */
  ]) for (const strefa of ['Europe/Warsaw', 'UTC']) {
    const logi = historia(T, dzis);
    const { wynik, ctx } = await wStrefie(strefa, () => projekcja(T, logi, plan));
    const w = formaSeria(logi, { koniec: new Date(T), dni: 90 }), ost = w.seria[w.seria.length - 1];
    assert.ok(wynik, 'projekcja policzona ' + dzis + ' ' + strefa); assert.equal(wynik.tsbStart, w.tsb, 'start jak wzorzec ' + dzis + ' ' + strefa);
    assert.equal(wynik.dni, ileDni, 'dni od warszawskiego dziś do końca planu ' + dzis + ' ' + strefa); assert.equal(wynik.seria.length, ileDni + 1);
    let ctl = ost.ctl, atl = ost.atl; const oczek = [{ dzien: 0, tsb: w.tsb }];
    for (let k = 1; k <= ileDni; k++) {
      const ds = new Date(Date.parse(dzis + 'T12:00:00Z') + k * DOBA).toISOString().slice(0, 10);
      const t = plan.filter((p) => String(p.date).slice(0, 10) === ds).reduce((s, p) => s + (p.target_duration_min || p.duration_min || (p.target_distance_km ? p.target_distance_km * 6 : 0)) * czynnik(ctx, String(p.workout_type).toLowerCase()), 0);
      ctl += (t - ctl) / 42; atl += (t - atl) / 7; oczek.push({ dzien: k, tsb: Math.round(ctl - atl) });
    }
    assert.deepEqual(goly(wynik.seria), oczek, 'prognoza ' + dzis + ' ' + strefa);
    assert.equal(wynik.tsbKoniec, oczek[oczek.length - 1].tsb);
    assert.ok(oczek.some((p, i) => i > 0 && p.tsb !== oczek[0].tsb), 'plan rusza prognozę (próbka niepusta)');
  }
  /* plan kończy się dziś: nie ma czego prognozować; pusty plan jak dotąd; sam plan bez historii daje zmęczenie */
  assert.equal((await projekcja(ZIMA_PO_POLNOCY, historia(ZIMA_PO_POLNOCY, '2026-12-08'), [{ date: '2026-12-08', workout_type: 'Spokojny', target_duration_min: 60 }])).wynik, null, 'plan tylko na warszawskie dziś');
  assert.equal((await projekcja(POLUDNIE, [], [])).wynik, null);
  const bez = await projekcja(POLUDNIE, [], [{ date: '2026-12-10', workout_type: 'Spokojny', target_duration_min: 60 }]);
  assert.equal(bez.wynik.tsbStart, 0); assert.equal(bez.wynik.dni, 2); assert.ok(bez.wynik.tsbKoniec < 0, 'sam plan bez historii daje zmęczenie');
});

test('(4) alerty: dzienny TRIMP z tej samej serii, 90 dni, ostatni to warszawskie „dziś”; wpisy zbierane w całości, bez własnego sumowania dni', async () => {
  const formaSeria = await wzor();
  const Z = wycinek(TRENER, '/* FORMA-SERIA (blizna-544, plan CTL/ATL krok 4): forma każdego zawodnika z JEDNEJ funkcji window.formaSeria', '      const _fsP = window.formaSeria(', '      const tsb = _fsP.tsb;\n', 'alerty');
  for (const [T, dzis] of [[ZIMA_PO_POLNOCY, '2026-12-08'], [POLUDNIE, '2026-12-08']]) for (const strefa of ['Europe/Warsaw', 'UTC']) {
    const logi = historia(T, dzis), ctx = kontekst(T); ctx.__logi = logi;
    const r = await wStrefie(strefa, () => vm.runInContext('(function (logs) { const p = { logi: logs };\n' + Z + '\n return { dTR: dTR, ctl: ctl, atl: atl, tsb: tsb }; })(__logi)', ctx));
    const w = formaSeria(logi, { koniec: new Date(T), dni: 90 });
    assert.equal(r.dTR.length, 90); assert.deepEqual(goly(r.dTR), w.seria.slice(-90).map((x) => x.trimp), 'dni jak w serii ' + strefa);
    assert.ok(r.dTR[89] > 0, 'ostatni dzień to dzisiejszy trening'); assert.equal(r.dTR[89], w.seria[w.seria.length - 1].trimp);
    assert.equal(r.tsb, w.tsb);
  }
  assert.equal(TRENER.split('const perA = {}; ids.forEach(i => perA[i] = { logi: [], last: null, brakFeel: null });').length, 2);
  assert.equal(TRENER.split('      p.logi.push(l);\n      if (!p.last || l.logged_at > p.last) p.last = l.logged_at;').length, 2);
  assert.doesNotMatch(TRENER, /(^|[^A-Za-z_])p\.dni\b/, 'własne sumowanie dni zdjęte');
  const a = TRENER.indexOf('const _fsP = window.formaSeria('), dalej = TRENER.slice(a, a + 3200);
  assert.match(dalej, /const w7 = dTR\.slice\(-7\), sum7 = /); assert.match(dalej, /if \(tsb <= -25\) sig\.push\(/); assert.match(dalej, /else if \(tsb >= 25 && ctl > 10\) sig\.push\(/);
});

test('(5) żadne z trzech miejsc nie ma własnej pętli ani zasiewu; wywołania dokładnie po jednym; reszta kodu czyta te same zmienne', () => {
  assert.equal(ZAWODNIK.split('const _fsO = window.formaSeria(logs || [], { koniec: new Date(), dni: 90 });').length, 2);
  assert.equal(TRENER.split('const _fsT = window.formaSeria(logs || [], { koniec: new Date(), dni: 90 });').length, 2);
  assert.equal(TRENER.split('const _fsP = window.formaSeria(p.logi, { koniec: new Date(), dni: 90 });').length, 2);
  assert.equal((ZAWODNIK.match(/window\.formaSeria\(/g) || []).length, 1); assert.equal((TRENER.match(/window\.formaSeria\(/g) || []).length, 2);
  for (const stare of ['_seedO', '_blkO', '_seedT', '_blkT', '_seedP', '_blkP', '_mxO', '_mxT', '_mxP', '_s89', "T12:00:00'); _f.setDate"]) assert.ok(!(ZAWODNIK + TRENER).includes(stare), 'została część własnej pętli: ' + stare);
  assert.equal((TRENER.match(/\(1 ?\/ ?42\)/g) || []).length, 1, 'krok 1/42 w trener.html tylko w prognozie z planu'); assert.equal((ZAWODNIK.match(/\* \(1 ?\/ ?42\)/g) || []).length, 0);
  const o = ZAWODNIK.indexOf('const _fsO = window.formaSeria('), odprawa = ZAWODNIK.slice(o, o + 600);
  assert.match(odprawa, /const _ostO = _fsO\.seria\[_fsO\.seria\.length - 1\];\n {4}const ctl = _ostO \? _ostO\.ctl : 0, atl = _ostO \? _ostO\.atl : 0;\n {4}const tsb = _fsO\.tsb;\n/);
  assert.match(ZAWODNIK, /if \(ctl >= 30\) sk\.push\(\['plus', 'Solidna baza treningowa \(CTL ' \+ Math\.round\(ctl\) \+ '\)'\]\);/, 'składniki odprawy dalej czytają ctl');
  const p = TRENER.indexOf('const _fsT = window.formaSeria('), proj = TRENER.slice(p, TRENER.indexOf('\n}\n', p));
  assert.match(proj, /const tsbStart = _fsT\.tsb;\n {4}const _dzisT = new Date\(window\.formaKluczDaty\(new Date\(\)\) \+ 'T12:00:00Z'\)\.getTime\(\);/);
  assert.match(proj, /const dPlan = Math\.round\(\(new Date\(daty\[daty\.length - 1\] \+ 'T12:00:00Z'\)\.getTime\(\) - _dzisT\) \/ 864e5\);/);
  assert.match(proj, /for \(let k = 1; k <= dPlan; k\+\+\) \{ const ds = _poT\(k\);/); assert.ok(!proj.includes('Date.now()'), 'prognoza nie liczy dni z zegara UTC');
  const t = czytaj('tests/blizna-544-forma-odprawa-trener.test.js');
  assert.doesNotMatch(t, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i); assert.doesNotMatch(t, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
});
