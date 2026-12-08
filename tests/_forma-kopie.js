/* blizna-536 (plan CTL/ATL, krok 1): uprząż POMIARU. Liczy formę (CTL, ATL, TSB) na „dziś” każdą kopią pętli, jaka żyje w repo,
   na tej samej historii treningów i przy tym samym zegarze. Niczego nie zmienia w aplikacji.
   ⚠️ Uruchamia PRAWDZIWY kod: funkcje wprost, a pętle zaszyte w dużych funkcjach stron jako wycinki źródła między stałymi znacznikami.
      Gdy znacznik zniknie albo się zdubluje, uprząż rzuca błąd (pomiar nie może po cichu mierzyć czegoś innego).
   Kopie:
     wzorzec          supabase/functions/_shared/reguly-treningow.mjs  formaSeria (funkcje Edge)
     sb-stats         sb.js  computeFormaStats (compare.html: kafle)
     sb-zakladka      sb.js  renderFormaForAthlete (zakładka Forma, podgląd u trenera)
     zawodnik-odprawa zawodnik.html  forma w odprawie na Dziś
     trener-projekcja trener.html  _tpProjekcjaTSB (prognoza TSB z planu)
     trener-alerty    trener.html  alerty poranne zawodników
     sb-seria         sb.js  computeFormaSeries (compare.html: wykres), jedyna bez zasiewu */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { zaladujSb } = require('./_srodowisko.js');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const d1 = (x) => Math.round(x * 10) / 10;

/** Wycinek źródła: od pierwszego wystąpienia `od` po `po` (znacznik miejsca) do końca `doo`. Każdy znacznik dokładnie raz. */
function wycinek(tekst, po, od, doo, nazwa) {
  const raz = (s) => { const n = tekst.split(s).length - 1; if (n !== 1) throw new Error(`${nazwa}: znacznik „${s.slice(0, 50)}” występuje ${n} razy`); return tekst.indexOf(s); };
  const p = raz(po), a = tekst.indexOf(od, p), b = tekst.indexOf(doo, a);
  if (a < 0 || b < 0) throw new Error(`${nazwa}: nie ma początku albo końca wycinka`);
  return tekst.slice(a, b + doo.length);
}

const ZRODLA = () => {
  const sb = czytaj('sb' + '.js'), zaw = czytaj('zawodnik.html'), tre = czytaj('trener.html');
  return {
    zakladka: wycinek(sb, 'window.renderFormaForAthlete = async function(athleteId, idPrefix, options) {', "    // FORMA-DATA-FIX: lokalna data YYYY-MM-DD (nie UTC) — zgodna z logged_at.split('T')[0]", "      if (isFuture) {\n        trimpData.push(null);\n      }\n    }\n", 'sb-zakladka'),
    odprawa: wycinek(zaw, '/* forma dzis: TSB z 90 dni logow — CACHE-LOGS: reuzyj z renderFormaForAthlete jesli swieze */', '    const dni = {};\n', '    const tsb = Math.round(ctl - atl);\n', 'zawodnik-odprawa'),
    projekcja: wycinek(tre, 'async function _tpProjekcjaTSB(athleteId, workouts) {', '    const dni = {};\n', '    const tsbStart = Math.round(ctl - atl);\n', 'trener-projekcja'),
    alerty: wycinek(tre, '/* FORMA-SEED v2: per zawodnik — seed od ostatniego ciaglego bloku, jak sb.js */', '      let _seedP = 0, _blkP = null;\n', '      const tsb = Math.round(ctl - atl);\n', 'trener-alerty'),
  };
};

let _wzorzec = null;
async function wzorzec() {
  if (!_wzorzec) _wzorzec = await import('file://' + path.join(KORZEN, 'supabase/functions/_shared/reguly-treningow.mjs').replace(/\\/g, '/'));
  return _wzorzec;
}

/** Kontekst z sb.js i zegarem zatrzymanym na `teraz` (ms). Strefę czasu ustawia wołający przez process.env.TZ PRZED wywołaniem. */
function kontekst(teraz) {
  const ctx = zaladujSb();
  const D = ctx.Date;
  ctx.Date = class extends D { constructor(...a) { super(...(a.length ? a : [teraz])); } static now() { return teraz; } };
  return ctx;
}

/** Wszystkie kopie na jednej historii. Zwraca { kopia: { ctl, atl, tsb, dokl } }; dokl = 'cale' (kopia oddaje tylko liczby całkowite) albo 'dzies'. */
async function policzKopie(logi, teraz) {
  const W = await wzorzec(), Z = ZRODLA(), ctx = kontekst(teraz), wynik = {};
  const f = W.formaSeria(logi, { koniec: new Date(teraz), dni: 90 }), ost = f.seria[f.seria.length - 1];
  wynik.wzorzec = { ctl: ost.ctl, atl: ost.atl, tsb: f.tsb, cale: { ctl: f.ctl, atl: f.atl, tsb: f.tsb } };

  ctx.__logi = logi;
  const st = vm.runInContext('window.computeFormaStats(__logi, 0)', ctx);
  wynik['sb-stats'] = { ctl: st.ctl, atl: st.atl, tsb: st.tsb, dokl: 'cale' };

  ctx.__sbAtrapa = { from() { const b = { then: (r, j) => Promise.resolve({ data: [], error: null }).then(r, j) }; for (const m of ['select', 'eq', 'gt', 'lte']) b[m] = () => b; return b; } };
  const zak = await vm.runInContext(`(async function (logs, athleteId, sb) {
    const today = new Date(); const start = new Date(today); start.setDate(start.getDate() - 90); const raceMarkers = [];
    ${Z.zakladka}
    const i = labels.indexOf(todayDateStr.slice(5));
    return { ctl: ctlData[i], atl: atlData[i], tsbSerii: tsbData[i], ileDni: labels.length, i: i };
  })(__logi, 'A', __sbAtrapa)`, ctx);
  wynik['sb-zakladka'] = { ctl: zak.ctl, atl: zak.atl, tsb: Math.round(zak.tsbSerii), dokl: 'dzies' };

  const odp = vm.runInContext(`(function (logs) {\n${Z.odprawa}\n    return { ctl: ctl, atl: atl, tsb: tsb }; })(__logi)`, ctx);
  wynik['zawodnik-odprawa'] = { ctl: d1(odp.ctl), atl: d1(odp.atl), tsb: odp.tsb, dokl: 'dzies' };

  const pro = vm.runInContext(`(function (logs) {\n${Z.projekcja}\n    return { ctl: ctl, atl: atl, tsb: tsbStart }; })(__logi)`, ctx);
  wynik['trener-projekcja'] = { ctl: d1(pro.ctl), atl: d1(pro.atl), tsb: pro.tsb, dokl: 'dzies' };

  const ale = vm.runInContext(`(function (logs) {
    const p = { dni: {} }; (logs || []).forEach(l => { const d = String(l.logged_at).slice(0, 10); p.dni[d] = (p.dni[d] || 0) + window.formaTRIMP(l); });
${Z.alerty}
    return { ctl: ctl, atl: atl, tsb: tsb }; })(__logi)`, ctx);
  wynik['trener-alerty'] = { ctl: d1(ale.ctl), atl: d1(ale.atl), tsb: ale.tsb, dokl: 'dzies' };

  const ser = vm.runInContext('window.computeFormaSeries(__logi, 90)', ctx), n = ser.ctlData.length - 1;
  wynik['sb-seria'] = { ctl: ser.ctlData[n], atl: ser.atlData[n], tsb: Math.round(ser.tsbData[n]), dokl: 'dzies' };
  return wynik;
}

/** Różnica kopii względem wzorca na tej samej dokładności, jaką kopia oddaje. null = zgodna. */
function roznica(kopia, wz) {
  const w = kopia.dokl === 'cale' ? wz.cale : wz;
  return (kopia.ctl === w.ctl && kopia.atl === w.atl && kopia.tsb === w.tsb) ? null : `${kopia.ctl}/${kopia.atl}/${kopia.tsb} zamiast ${w.ctl}/${w.atl}/${w.tsb}`;
}

/* ── sztuczne historie: daty względem zegara, żadnych danych osób ── */
const DOBA = 864e5;
const log = (teraz, dniWstecz, o) => Object.assign({ logged_at: new Date(Math.floor(teraz / DOBA) * DOBA - dniWstecz * DOBA + 11 * 36e5).toISOString().replace('.000Z', '+00:00'), duration: '45:00', training_type: 'Spokojny', feel: 'good' }, o || {});
const co = (od, doo, krok) => { const t = []; for (let d = od; d >= doo; d -= krok) t.push(d); return t; };
const HISTORIE = {
  'pusta': () => [],
  'trzy treningi': (T) => [5, 3, 1].map((d) => log(T, d)),
  'regularna 12 tygodni': (T) => co(84, 1, 2).map((d, i) => log(T, d, i % 4 === 3 ? { duration: '1:45:00', training_type: 'Długi' } : {})),
  'prawie pełne okno': (T) => co(89, 1, 1).filter((d) => d % 7 !== 0).map((d) => log(T, d, { duration: d % 3 ? '40:00' : '1:10:00' })),
  'dziura ponad 21 dni': (T) => co(88, 60, 2).concat(co(28, 1, 2)).map((d) => log(T, d)),
  'wiodące odpoczynki': (T) => [30, 29].map((d) => log(T, d, { training_type: 'Odpoczynek', duration: '0:00' })).concat(co(27, 1, 2).map((d) => log(T, d))),
  'jedno ultra': (T) => [log(T, 20, { duration: '6:10:00', training_type: 'Start', feel: 'bad' })].concat(co(18, 1, 2).map((d) => log(T, d))),
  'trening dziś': (T) => co(60, 2, 2).map((d) => log(T, d)).concat([Object.assign(log(T, 0, { duration: '1:30:00', training_type: 'Długi' }), { logged_at: new Date(T - 6e5).toISOString().replace(/\.\d+Z$/, '+00:00') })]),
  'treningi po północy': (T) => co(40, 1, 2).map((d) => Object.assign(log(T, d), { logged_at: new Date(Math.floor(T / DOBA) * DOBA - d * DOBA + 23.5 * 36e5).toISOString().replace('.000Z', '+00:00') })).filter((l) => new Date(l.logged_at).getTime() < T),
};
/* zegary: południe w Warszawie i pół godziny po północy w Warszawie (w UTC to jeszcze poprzedni dzień) */
const ZEGARY = { 'południe': Date.UTC(2026, 11, 8, 11, 0, 0), 'po północy': Date.UTC(2026, 11, 7, 23, 30, 0) };
const STREFY = ['Europe/Warsaw', 'UTC'];
const KOPIE = ['sb-stats', 'sb-zakladka', 'zawodnik-odprawa', 'trener-projekcja', 'trener-alerty', 'sb-seria'];

/** Cały pomiar: { 'historia | zegar | strefa': { kopia: opis różnicy } } tylko dla różnic. */
async function pomiar() {
  const stara = process.env.TZ, wynik = {};
  try {
    for (const strefa of STREFY) for (const [zn, T] of Object.entries(ZEGARY)) for (const [hn, h] of Object.entries(HISTORIE)) {
      process.env.TZ = strefa;
      const k = await policzKopie(h(T), T), r = {};
      for (const nazwa of KOPIE) { const x = roznica(k[nazwa], k.wzorzec); if (x) r[nazwa] = x; }
      if (Object.keys(r).length) wynik[`${hn} | ${zn} | ${strefa}`] = r;
    }
  } finally { if (stara === undefined) delete process.env.TZ; else process.env.TZ = stara; }
  return wynik;
}

module.exports = { policzKopie, roznica, pomiar, wycinek, HISTORIE, ZEGARY, STREFY, KOPIE, log };

if (require.main === module) pomiar().then((w) => console.log(JSON.stringify(w, null, 1)));
