#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────────
// BRAMKA: sb.js vs supabase/functions/_shared/reguly-treningow.mjs
//
// Reguły treningowe żyją w DWÓCH kopiach, bo `sb.js` to skrypt przeglądarkowy
// (`window.*`), a EF to moduły Deno, i projekt nie ma kroku budowania.
// Ta bramka nie usuwa duplikatu — WYKRYWA jego rozjazd.
//
// ⚠️ TWARDE PROGI LICZBY POZYCJI (jak MIN_ZRODEL w bramce RUN_TYPES). Bez nich
//    ktoś usunie pozycję po OBU stronach i bramka przejdzie na krótszej liście,
//    zgłaszając „zgodne" o dwóch pustych zbiorach. Zgodność bez pokrycia to
//    nie zgodność.
//
// Uruchomienie:  node tools/bramka-reguly.js  [--samokontrola]
// Kod wyjścia:   0 = zgodne, 1 = ROZJAZD
// ─────────────────────────────────────────────────────────────────────────────
'use strict';

const path = require('path');

const KORZEN = path.join(__dirname, '..');

/* ── PROGI — podnosić razem z dokładaniem reguł, NIGDY nie obniżać „żeby przeszło" ── */
const MIN_RUN_TYPES = 10;
const MIN_WAG = 21;
const MIN_FEEL = 4;   /* 3 -> 4 razem z dolozeniem `great` 16.08.2026 — prog podnosi sie W TYM SAMYM commicie co wartosc, inaczej chronilby starej listy */
const MIN_PROGOW = 4;
/* Część B — funkcje, które MUSZĄ brać reguły z modułu, i wzory, które NIE MOGĄ
   w nich wrócić. Progi są twarde z tego samego powodu co wyżej: bez nich
   skasowanie pozycji z listy daje „zgodne" na pustym zbiorze. */
const MIN_EF = 3;
const MIN_WZORCOW = 5;
const EF_OBJETE = [
  'generate-athlete-report', 'generate-coach-brief', 'generate-training-plan',
];
const ZAKAZANE_WZORY = [
  [/ctl\s*\+=\s*\(\s*t\s*-\s*ctl/i, 'własna EMA CTL (ctl += (t-ctl)...)'],
  [/Math\.min\(\s*sr[0-9a-z]*\s*\/\s*sd[0-9a-z]*\s*,\s*4\s*\)/i, 'własna monotonia (Math.min(sr/sd,4))'],
  [/\{\s*['"]?odpoczynek['"]?\s*:\s*0\s*,/i, 'własna tabela wag wysiłku'],
  /* ⚠️ Kotwiczymy na PARZE mid/bad, nie na otwierającej klamrze. Wzorzec
     `\{ good: 1.0` przestał łapać, gdy tabela dostała `great` na początku —
     bramka przechodziłaby na kopii NOWEJ tabeli. */
  [/mid\s*:\s*1\.1\s*,\s*bad\s*:\s*1\.3/i, 'własna tabela mnożników samopoczucia'],
  [/reduce\([^)]*parseFloat\(l\.distance_km\)|reduce\([^)]*Number\(l\.distance_km\)/i,
   'suma km bez isRunType'],
];

/* ── Część D — MAPA TYPÓW AKTYWNOŚCI intervals → BiegaMy (06.10.2026) ──────
   Jedna kopia w _shared/typ-aktywnosci.mjs; intervals-sync i intervals-webhook
   MUSZĄ ją importować i NIE MOGĄ mieć własnej. Historia: „świadomy duplikat"
   rozjechał się 27.07 (sync dostał ACT_MAP, webhook nie) i przez 10 tygodni
   każdy nie-bieg z webhooka wpadał jako 'Zastępczy'. sb.js NIE ma kopii tej mapy,
   więc nie ma czego porównywać z klientem — bramka pilnuje IMPORTU i braku
   odtworzonej mapy w EF, plus twardego progu liczności (LEKCJE #2). */
const MIN_EF_INTERVALS = 2;
const MIN_ACT_MAP = 22;      // ZMIERZONE 06.10 przez tę bramkę: 22 klucze (raport mówił 23 — LEKCJE #13); mniej = ktoś wyciął pozycje
const MIN_RUN_ACT = 4;
const EF_OBJETE_INTERVALS = ['intervals-sync', 'intervals-webhook'];
const ZAKAZANE_WZORY_INTERVALS = [
  [/const\s+ACT_MAP\s*[:=]/, 'własna ACT_MAP'],
  [/const\s+RUN_ACT\s*=/, 'własny RUN_ACT'],
  [/const\s+RUN_PLAN\s*=/, 'własny RUN_PLAN (mirror RUN_TYPES)'],
  [/function\s+typeForActivity\s*\(/, 'własna typeForActivity'],
  [/function\s+typeFromPlan\s*\(/, 'własna typeFromPlan'],
  [/\?\s*typeFromPlan\([^)]*\)\s*:\s*['"]Zastępczy['"]/, 'nie-bieg → Zastępczy bez mapy (stary webhook)'],
];

/* ── Część E — DOMYKANIE PLANU logiem (06.10.2026) ─────────────────────────
   Oryginał: sb.js `window.wybierzPlanDoDomkniecia` (saveLog w zawodnik.html).
   Druga kopia: _shared/domknij-plan.mjs (intervals-sync, intervals-webhook).
   Porównujemy ZACHOWANIE na tych samych próbkach (jak progi TSB), nie tekst —
   plus import w obu EF i brak lokalnej kopii. */
const EF_OBJETE_DOMKNIECIE = ['intervals-sync', 'intervals-webhook'];
const MIN_PROBEK_DOMKNIECIA = 6;
const PROBKI_DOMKNIECIA = [
  ['jeden kandydat → on',                 [{ id: 'a', type: 'Spokojny', status: 'planned' }], 'Interwały', 'a'],
  ['missed nie jest kandydatem',          [{ id: 'a', type: 'Spokojny', status: 'missed' }], 'Spokojny', null],
  ['dwa plany, log pasuje do jednego',    [{ id: 'a', type: 'Spokojny', status: 'planned' }, { id: 'b', type: 'Interwały', status: 'planned' }], 'Interwały', 'b'],
  ['dwa plany, log do żadnego → nic',     [{ id: 'a', type: 'Spokojny', status: 'planned' }, { id: 'b', type: 'Interwały', status: 'planned' }], 'Rower', null],
  ['dwa plany tego samego typu → nic',    [{ id: 'a', type: 'Spokojny', status: 'planned' }, { id: 'b', type: 'Spokojny', status: 'planned' }], 'Spokojny', null],
  ['missed + planned → ten planned',      [{ id: 'a', type: 'Spokojny', status: 'missed' }, { id: 'b', type: 'Spokojny', status: 'planned' }], 'Rower', 'b'],
  ['excused nie jest kandydatem',         [{ id: 'a', type: 'Spokojny', status: 'excused' }], 'Spokojny', null],
  ['excused + planned → ten planned',     [{ id: 'a', type: 'Spokojny', status: 'excused' }, { id: 'b', type: 'Spokojny', status: 'planned' }], 'Rower', 'b'],
  ['pusto → nic',                         [], 'Spokojny', null],
  ['typ ze spacją → trim',                [{ id: 'a', type: 'Tempo', status: 'planned' }, { id: 'b', type: 'Długi', status: 'planned' }], ' Tempo ', 'a'],
];

/* ── Część C — PROGI KONTUZJI ─────────────────────────────────────────────
   Te same reguły istnieją w DWÓCH postaciach i nie da się ich scalić:
     · `supabase/functions/generate-training-plan/index.ts` — jako ZDANIA
       W PROMPCIE („OBJĘTOŚĆ −40%"), czyli prośba do modelu;
     · `js/generator-planu.js` — jako ARYTMETYKA (mnożnik na objętość),
       czyli gwarancja.
   Zmiana procentu w prompcie bez zmiany mnożnika (albo odwrotnie) daje dwóch
   zawodników z tą samą kontuzją i różnymi planami, w zależności od tego, czy
   mają trenera. Dokładnie ta klasa, którą zamykaliśmy cały tydzień.
   ⚠️ Czytamy przez ZACHOWANIE silnika, nie przez parsowanie jego źródła —
   tak samo jak progi TSB niżej. Z EF wyciągamy liczbę z tekstu, bo tam
   reguła NIE MA innej postaci niż tekst. */
const BOL_TOLERANCJA = 0.01;
const BOL_EF_PLIK = 'supabase/functions/generate-training-plan/index.ts';

/* ── Część F — FORMA (CTL/ATL/TSB): window.formaSeria w sb.js vs formaSeria w _shared (blizna-537) ──
   Funkcja formy żyje w dwóch kopiach z tego samego powodu co tabele wyżej. Tu nie porównujemy stałych, tylko WYNIK:
   obie kopie liczą te same sztuczne historie i muszą oddać to samo co do pola (liczby na dziś, zasiew, początek bloku
   i cała seria dzień po dniu). Daty stałe, żadnego „teraz”: bramka ma dawać ten sam wynik każdego dnia.
   ⚠️ Próg liczby próbek i próg próbek z niezerową formą są twarde: dwie funkcje oddające same zera też byłyby „zgodne”. */
const MIN_PROBEK_FORMY = 17;
const MIN_PROBEK_FORMY_NIEZEROWYCH = 15;
const FORMA_KONIEC = '2026-12-08T11:00:00Z';
function probkiFormy() {
  const DOBA = 864e5, T = Date.parse(FORMA_KONIEC), dzien0 = Math.floor(T / DOBA) * DOBA;
  const log = (wstecz, o) => Object.assign({ logged_at: new Date(dzien0 - wstecz * DOBA + 11 * 36e5).toISOString().replace('.000Z', '+00:00'), duration: '45:00', training_type: 'Spokojny', feel: 'good' }, o || {});
  const co = (od, doo, krok) => { const t = []; for (let d = od; d >= doo; d -= krok) t.push(d); return t; };
  const regularna = co(84, 1, 2).map((d, i) => log(d, i % 4 === 3 ? { duration: '1:45:00', training_type: 'Długi' } : {}));
  const K = new Date(T);
  return [
    ['pusta historia', [], { koniec: K, dni: 90 }],
    ['brak listy', null, { koniec: K, dni: 90 }],
    ['trzy treningi', [5, 3, 1].map((d) => log(d)), { koniec: K, dni: 90 }],
    ['regularna 12 tygodni', regularna, { koniec: K, dni: 90 }],
    ['prawie pełne okno', co(89, 1, 1).filter((d) => d % 7 !== 0).map((d) => log(d, { duration: d % 3 ? '40:00' : '1:10:00' })), { koniec: K, dni: 90 }],
    ['dziura ponad 21 dni', co(88, 60, 2).concat(co(28, 1, 2)).map((d) => log(d)), { koniec: K, dni: 90 }],
    ['wiodące odpoczynki', [30, 29].map((d) => log(d, { training_type: 'Odpoczynek', duration: '0:00' })).concat(co(27, 1, 2).map((d) => log(d))), { koniec: K, dni: 90 }],
    ['jedno ultra', [log(20, { duration: '6:10:00', training_type: 'Start', feel: 'bad' })].concat(co(18, 1, 2).map((d) => log(d))), { koniec: K, dni: 90 }],
    ['trening dziś', co(60, 2, 2).map((d) => log(d)).concat([log(0, { duration: '1:30:00', training_type: 'Długi' })]), { koniec: K, dni: 90 }],
    ['blok starszy niż okno', co(140, 1, 2).map((d) => log(d)), { koniec: K, dni: 90 }],
    ['okno 30 dni', regularna, { koniec: K, dni: 30 }],
    ['koniec po północy w Warszawie', regularna, { koniec: new Date(Date.parse('2026-12-07T23:30:00Z')), dni: 90 }],
    ['strefa UTC', regularna, { koniec: new Date(Date.parse('2026-12-07T23:30:00Z')), dni: 90, strefa: 'UTC' }],
    ['koniec jako tekst', regularna, { koniec: FORMA_KONIEC, dni: 90 }],
    ['data jako obiekt i pole date', [{ date: new Date(dzien0 - 3 * DOBA + 23.5 * 36e5), duration: '50:00', training_type: 'Tempo', feel: 'mid' }, log(2), log(1, { duration: '1:02:30', feel: 'great' })], { koniec: K, dni: 90 }],
    ['nieznany typ i zły czas', [log(4, { training_type: 'Coś nowego', duration: '55' }), log(3, { duration: 'abc' }), log(2, { duration: '', feel: null }), log(1, { training_type: ' WYBIEGANIE ', duration: '1:00:00' })], { koniec: K, dni: 90 }],
    ['domyślne dni i strefa', regularna, { koniec: K }],
  ];
}
/** Pierwsza różnica między dwoma wynikami formy albo null. Porównanie całości, łącznie z serią. */
function roznicaFormy(a, b) {
  if (!a || !b) return 'brak wyniku';
  for (const pole of ['ctl', 'atl', 'tsb', 'forma', 'seed', 'blok_start']) if (a[pole] !== b[pole]) return `${pole}: sb.js=${a[pole]} vs _shared=${b[pole]}`;
  const sa = a.seria || [], sb2 = b.seria || [];
  if (sa.length !== sb2.length) return `długość serii: sb.js=${sa.length} vs _shared=${sb2.length}`;
  for (let i = 0; i < sa.length; i++) for (const pole of ['dzien', 'trimp', 'ctl', 'atl', 'tsb']) {
    if (sa[i][pole] !== sb2[i][pole]) return `seria[${i}].${pole}: sb.js=${sa[i][pole]} vs _shared=${sb2[i][pole]}`;
  }
  if (JSON.stringify(a) !== JSON.stringify(b)) return 'inny kształt wyniku (pola spoza listy)';
  return null;
}
/** Liczy próbki obiema funkcjami. Zwraca { zgodne, niezerowe, rozne: [opis] }. */
function porownajForme(fSb, fShared) {
  const w = { zgodne: 0, niezerowe: 0, rozne: [] };
  for (const [nazwa, logi, opcje] of probkiFormy()) {
    let a, b;
    try { a = JSON.parse(JSON.stringify(fSb(logi, opcje))); b = JSON.parse(JSON.stringify(fShared(logi, opcje))); }
    catch (e) { w.rozne.push(`„${nazwa}”: wyjątek ${String(e.message || e).split('\n')[0]}`); continue; }
    const r = roznicaFormy(a, b);
    if (r) w.rozne.push(`„${nazwa}”: ${r}`); else { w.zgodne++; if (b.ctl > 0 && b.seria.length > 1) w.niezerowe++; }
  }
  return w;
}

const bledy = [];
const uwagi = [];

/** Procent obniżki objętości zapisany w prompcie EF dla poziomu 2. */
function procentZEf() {
  const fs = require('fs');
  let src;
  try { src = fs.readFileSync(path.join(KORZEN, BOL_EF_PLIK), 'utf8'); }
  catch (e) { bledy.push('nie da się odczytać ' + BOL_EF_PLIK + ': ' + e.message); return null; }
  const m = /OBJĘTOŚĆ\s*−(\d+)%/.exec(src);
  if (!m) {
    bledy.push('w prompcie EF nie znaleziono progu „OBJĘTOŚĆ −NN%" dla poziomu 2 — '
             + 'reguła zniknęła albo zmieniła brzmienie; bramka nie ma czego porównać');
    return null;
  }
  return Number(m[1]);
}

/** Faktyczny mnożnik objętości silnika klienckiego dla danego poziomu bólu. */
function mnoznikSilnika(poziom) {
  const G = require(path.join(KORZEN, 'js/generator-planu.js'));
  const TODAY = '2026-08-28';
  const d = new Date(TODAY + 'T00:00:00'); d.setDate(d.getDate() + 14 * 7);
  const we = {
    dystans: 'half', dniWTygodniu: 5, dataStartu: d.toISOString().slice(0, 10),
    today: TODAY, poziom: { p10sec: 300, wynik: null, objetoscTygodniowa: 40 },
    celCzasowy: null,
  };
  const bez = G.uloz(we);
  const zBolem = G.uloz(Object.assign({}, we, { bol: { poziom: poziom } }));
  if (!bez.ok || !zBolem.ok) {
    bledy.push('silnik odmówił na wejściu kontrolnym bramki (' + (bez.sciana || zBolem.sciana || {}).kod + ')');
    return null;
  }
  const a = bez.meta.objetosciTygodni, b = zBolem.meta.objetosciTygodni;
  /* Ostatni tydzień to taper — porównujemy pierwszy, gdzie krzywa jest pełna. */
  if (!(a[0] > 0)) { bledy.push('wejście kontrolne dało zerowy pierwszy tydzień'); return null; }
  const AKC = ['Interwały', 'Tempo'];
  const akcBez = bez.treningi.filter((x) => AKC.includes(x.workout_type)).length;
  const akcZ = zBolem.treningi.filter((x) => AKC.includes(x.workout_type)).length;
  if (akcBez === 0) { bledy.push('plan kontrolny bramki nie ma akcentów — nie ma czego mierzyć'); return null; }
  return { mnoznik: b[0] / a[0], pierwszyTydzien: b[0], akcenty: akcZ };
}

function zbierzZSb() {
  /* Ta sama piaskownica co testy (`tests/_srodowisko.js`), nie własna kopia —
     ręczna atrapa przeglądarki wywracała się na `navigator.serviceWorker`,
     a bramka mierzyłaby wtedy własną awarię zamiast rozjazdu reguł. */
  const { zaladujSb } = require(path.join(KORZEN, 'tests/_srodowisko.js'));
  try {
    return zaladujSb();
  } catch (e) {
    bledy.push('sb.js nie wykonał się w piaskownicy: ' + e.message);
    return {};
  }
}

function porownajZbior(nazwa, a, b, minPozycji) {
  const A = [...a].sort(), B = [...b].sort();
  if (A.length < minPozycji) {
    bledy.push(`${nazwa}: sb.js ma ${A.length} pozycji, próg to ${minPozycji}. ` +
      'Albo reguła się skurczyła, albo próg jest nieaktualny — rozstrzygnij, nie obniżaj progu.');
  }
  if (B.length < minPozycji) {
    bledy.push(`${nazwa}: _shared ma ${B.length} pozycji, próg to ${minPozycji}.`);
  }
  const brakWShared = A.filter(x => !b.has ? !B.includes(x) : !b.has(x));
  const brakWSb = B.filter(x => !a.has ? !A.includes(x) : !a.has(x));
  if (brakWShared.length) bledy.push(`${nazwa}: jest w sb.js, BRAK w _shared → ${brakWShared.join(', ')}`);
  if (brakWSb.length) bledy.push(`${nazwa}: jest w _shared, BRAK w sb.js → ${brakWSb.join(', ')}`);
  if (!brakWShared.length && !brakWSb.length) uwagi.push(`${nazwa}: ${A.length} pozycji, zgodne`);
}

function porownajMape(nazwa, a, b, minPozycji) {
  const kA = Object.keys(a || {}), kB = Object.keys(b || {});
  porownajZbior(nazwa + ' (klucze)', new Set(kA), new Set(kB), minPozycji);
  const rozne = kA.filter(k => kB.includes(k) && a[k] !== b[k])
                  .map(k => `${k}: sb.js=${a[k]} vs _shared=${b[k]}`);
  if (rozne.length) bledy.push(`${nazwa}: RÓŻNE WARTOŚCI → ${rozne.join(' | ')}`);
}

async function main() {
  const samokontrola = process.argv.includes('--samokontrola');
  const shared = await import('file://' + path.join(KORZEN, 'supabase/functions/_shared/reguly-treningow.mjs').replace(/\\/g, '/'));
  const sb = zbierzZSb();

  if (!sb.RUN_TYPES || !sb.FORMA_EFFORT_FACTORS) {
    bledy.push('sb.js nie wystawił RUN_TYPES / FORMA_EFFORT_FACTORS — bramka nie ma czego porównać.');
  } else {
    porownajZbior('RUN_TYPES', sb.RUN_TYPES, shared.RUN_TYPES, MIN_RUN_TYPES);
    porownajMape('FORMA_EFFORT_FACTORS', sb.FORMA_EFFORT_FACTORS, shared.FORMA_EFFORT_FACTORS, MIN_WAG);
    porownajMape('FORMA_FEEL_MODIFIERS', sb.FORMA_FEEL_MODIFIERS, shared.FORMA_FEEL_MODIFIERS, MIN_FEEL);
  }

  /* Progi TSB: w sb.js siedzą w ciele funkcji etykietującej, nie w stałej —
     więc czytamy je przez ZACHOWANIE tej funkcji, nie przez parsowanie źródła. */
  const etykieta = sb.formaZoneLabel;
  if (typeof etykieta === 'function') {
    const paryProgow = [
      [shared.TSB_PROGI.przeciazenie, 'przeciążenie'],
      [shared.TSB_PROGI.obciazenie, 'obciążenie'],
      [shared.TSB_PROGI.neutralna, 'neutralna'],
      [shared.TSB_PROGI.optimum, 'optimum'],
    ];
    if (paryProgow.length < MIN_PROGOW) bledy.push(`progi TSB: ${paryProgow.length} < ${MIN_PROGOW}`);
    for (const [prog] of paryProgow) {
      const tuz = String(etykieta(prog - 0.5) || '').toLowerCase();
      const nasz = shared.opisFormy(prog - 0.5);
      if (!tuz.includes(nasz.slice(0, 6))) {
        bledy.push(`próg TSB ${prog}: sb.js mówi "${tuz}", _shared mówi "${nasz}"`);
      }
    }
    if (!bledy.some(b => b.startsWith('próg TSB'))) uwagi.push(`progi TSB: ${paryProgow.length} sprawdzone, zgodne`);
  } else {
    bledy.push('progi TSB: sb.js nie wystawia `formaZoneLabel` — bramka nie ma czego porównać.');
  }

  /* ── CZĘŚĆ B: EF biorą reguły z modułu i nie mają własnych kopii ── */
  const fsB = require('fs');
  if (EF_OBJETE.length < MIN_EF) {
    bledy.push(`część B: objęto ${EF_OBJETE.length} EF, próg to ${MIN_EF}. Lista się skurczyła — rozstrzygnij, nie obniżaj progu.`);
  }
  if (ZAKAZANE_WZORY.length < MIN_WZORCOW) {
    bledy.push(`część B: ${ZAKAZANE_WZORY.length} wzorców, próg to ${MIN_WZORCOW}.`);
  }
  for (const ef of EF_OBJETE) {
    const sciezka = path.join(KORZEN, 'supabase/functions', ef, 'index.ts');
    let kod;
    try { kod = fsB.readFileSync(sciezka, 'utf8'); }
    catch (_) { bledy.push(`część B: nie ma pliku ${ef}/index.ts — lista EF_OBJETE jest nieaktualna.`); continue; }
    if (!/from\s+["']\.\.\/_shared\/reguly-treningow\.mjs["']/.test(kod)) {
      bledy.push(`${ef}: NIE importuje ../_shared/reguly-treningow.mjs — liczy po swojemu.`);
    }
    const trafienia = ZAKAZANE_WZORY.filter(([rx]) => rx.test(kod)).map(([, opis]) => opis);
    if (trafienia.length) {
      bledy.push(`${ef}: wrócił własny wzór → ${trafienia.join('; ')}`);
    } else {
      uwagi.push(`${ef}: importuje moduł, ${ZAKAZANE_WZORY.length} wzorców sprawdzonych, brak własnych kopii`);
    }
  }

  /* ── CZĘŚĆ D: mapa typów aktywności — jedna kopia, oba EF intervals importują ── */
  let mapa = null;
  try {
    mapa = await import('file://' + path.join(KORZEN, 'supabase/functions/_shared/typ-aktywnosci.mjs').replace(/\\/g, '/'));
  } catch (e) {
    bledy.push('część D: nie da się załadować _shared/typ-aktywnosci.mjs — ' + (e.message || e).split('\n')[0]);
  }
  if (mapa) {
    const n = Object.keys(mapa.ACT_MAP || {}).length;
    if (n < MIN_ACT_MAP) bledy.push(`część D: ACT_MAP ma ${n} pozycji, próg to ${MIN_ACT_MAP}. Lista się skurczyła — rozstrzygnij, nie obniżaj progu.`);
    else uwagi.push(`część D: ACT_MAP ${n} pozycji (próg ${MIN_ACT_MAP})`);
    const r = (mapa.RUN_ACT && mapa.RUN_ACT.size) || 0;
    if (r < MIN_RUN_ACT) bledy.push(`część D: RUN_ACT ma ${r} pozycji, próg to ${MIN_RUN_ACT}.`);
    /* zachowanie, nie tekst: Walk → Spacer to dokładnie przypadek Maćka z 14.08 */
    const probki = [[{ type: 'Walk' }, 'Spacer'], [{ type: 'OpenWaterSwim' }, 'Pływanie'], [{ type: 'WeightTraining' }, 'Siłownia'],
                    [{ type: 'CosNieznanego' }, 'Zastępczy'], [{ type: 'Run' }, 'Spokojny']];
    for (const [a, oczekiwany] of probki) {
      const w = mapa.typeForActivity(a, null);
      if (w !== oczekiwany) bledy.push(`część D: typeForActivity(${a.type}) = ${w}, oczekiwane ${oczekiwany}`);
    }
    if (mapa.typeForActivity({ type: 'Run' }, 'Interwały') !== 'Interwały') bledy.push('część D: bieg nie dostaje typu z planu');
  }
  if (EF_OBJETE_INTERVALS.length < MIN_EF_INTERVALS) bledy.push(`część D: objęto ${EF_OBJETE_INTERVALS.length} EF, próg to ${MIN_EF_INTERVALS}.`);
  for (const ef of EF_OBJETE_INTERVALS) {
    const sciezka = path.join(KORZEN, 'supabase/functions', ef, 'index.ts');
    let kod;
    try { kod = fsB.readFileSync(sciezka, 'utf8'); }
    catch (_) { bledy.push(`część D: nie ma pliku ${ef}/index.ts — lista EF_OBJETE_INTERVALS jest nieaktualna.`); continue; }
    if (!/from\s+["']\.\.\/_shared\/typ-aktywnosci\.mjs["']/.test(kod)) bledy.push(`${ef}: NIE importuje ../_shared/typ-aktywnosci.mjs — mapuje po swojemu.`);
    if (!/external_type\s*:/.test(kod)) bledy.push(`${ef}: nie zapisuje external_type — surowy typ znów nie do odtworzenia z bazy.`);
    const trafienia = ZAKAZANE_WZORY_INTERVALS.filter(([rx]) => rx.test(kod)).map(([, opis]) => opis);
    if (trafienia.length) bledy.push(`${ef}: wróciła własna kopia → ${trafienia.join('; ')}`);
    else uwagi.push(`${ef}: importuje mapę typów, ${ZAKAZANE_WZORY_INTERVALS.length} wzorców sprawdzonych, zapisuje external_type`);
  }

  /* ── CZĘŚĆ E: domykanie planu — sb.js vs _shared/domknij-plan.mjs, to samo zachowanie ── */
  let dp = null;
  try {
    dp = await import('file://' + path.join(KORZEN, 'supabase/functions/_shared/domknij-plan.mjs').replace(/\\/g, '/'));
  } catch (e) {
    bledy.push('część E: nie da się załadować _shared/domknij-plan.mjs — ' + (e.message || e).split('\n')[0]);
  }
  if (PROBKI_DOMKNIECIA.length < MIN_PROBEK_DOMKNIECIA) bledy.push(`część E: ${PROBKI_DOMKNIECIA.length} próbek, próg to ${MIN_PROBEK_DOMKNIECIA}.`);
  if (typeof sb.wybierzPlanDoDomkniecia !== 'function') {
    bledy.push('część E: sb.js nie wystawia `wybierzPlanDoDomkniecia` — bramka nie ma czego porównać.');
  } else if (dp) {
    let zgodne = 0;
    for (const [nazwa, kandydaci, typ, oczekiwane] of PROBKI_DOMKNIECIA) {
      const a = sb.wybierzPlanDoDomkniecia(kandydaci.map((k) => ({ ...k })), typ);
      const b = dp.wybierzPlanDoDomkniecia(kandydaci.map((k) => ({ ...k })), typ);
      const ia = a ? a.id : null, ib = b ? b.id : null;
      if (ia !== ib) bledy.push(`część E: „${nazwa}": sb.js → ${ia}, _shared → ${ib} — kopie się rozjechały`);
      else if (ia !== oczekiwane) bledy.push(`część E: „${nazwa}": obie kopie dają ${ia}, oczekiwane ${oczekiwane} — reguła zmieniła się W OBU naraz`);
      else zgodne++;
    }
    if (zgodne === PROBKI_DOMKNIECIA.length) uwagi.push(`część E: domykanie planu — ${zgodne} próbek, obie kopie zgodne`);
  }
  for (const ef of EF_OBJETE_DOMKNIECIE) {
    const sciezka = path.join(KORZEN, 'supabase/functions', ef, 'index.ts');
    let kod;
    try { kod = fsB.readFileSync(sciezka, 'utf8'); }
    catch (_) { bledy.push(`część E: nie ma pliku ${ef}/index.ts.`); continue; }
    if (!/from\s+["']\.\.\/_shared\/domknij-plan\.mjs["']/.test(kod)) bledy.push(`${ef}: NIE importuje ../_shared/domknij-plan.mjs — import nie domyka planu.`);
    if (!/domknijPlanyPoImporcie\(/.test(kod)) bledy.push(`${ef}: importuje, ale nie woła domknijPlanyPoImporcie.`);
    if (/function\s+wybierzPlanDoDomkniecia\s*\(|status\s*!==\s*['"]missed['"]/.test(kod)) bledy.push(`${ef}: własna kopia reguły domykania.`);
  }

  /* ── CZĘŚĆ F: forma — window.formaSeria (sb.js) vs formaSeria (_shared), ten sam wynik na sztucznych historiach ── */
  const ileProbekFormy = probkiFormy().length;
  if (ileProbekFormy < MIN_PROBEK_FORMY) bledy.push(`część F: ${ileProbekFormy} próbek formy, próg to ${MIN_PROBEK_FORMY}.`);
  if (typeof sb.formaSeria !== 'function') {
    bledy.push('część F: sb.js nie wystawia `formaSeria` — bramka nie ma czego porównać.');
  } else if (typeof shared.formaSeria !== 'function') {
    bledy.push('część F: _shared/reguly-treningow.mjs nie wystawia `formaSeria`.');
  } else {
    const wf = porownajForme(sb.formaSeria, shared.formaSeria);
    wf.rozne.forEach((r) => bledy.push('część F: forma ' + r + ' — kopie się rozjechały'));
    if (wf.niezerowe < MIN_PROBEK_FORMY_NIEZEROWYCH) bledy.push(`część F: tylko ${wf.niezerowe} próbek z niezerową formą, próg to ${MIN_PROBEK_FORMY_NIEZEROWYCH} — zgodność na zerach to nie zgodność.`);
    if (!wf.rozne.length) uwagi.push(`część F: forma (CTL/ATL/TSB) — ${wf.zgodne} próbek, obie kopie zgodne co do pola, ${wf.niezerowe} z niezerową formą`);
  }

  if (samokontrola) {
    /* Część E: podmieniona kopia MUSI być złapana (odwrotność: sb.js zostaje, moduł „zepsuty"). */
    if (dp && typeof sb.wybierzPlanDoDomkniecia === 'function') {
      const zepsuty = (k, t) => { const r = dp.wybierzPlanDoDomkniecia(k, t); return r || (k && k[0]) || null; };   // „zawsze coś wybierz"
      let roznic = 0;
      for (const [, kandydaci, typ] of PROBKI_DOMKNIECIA) {
        const a = sb.wybierzPlanDoDomkniecia(kandydaci.map((k) => ({ ...k })), typ);
        const b = zepsuty(kandydaci.map((k) => ({ ...k })), typ);
        if ((a ? a.id : null) !== (b ? b.id : null)) roznic++;
      }
      console.log(roznic > 0 ? '  ✓ samokontrola: zepsuta kopia reguły domykania ZŁAPANA (' + roznic + ' próbek różni się)'
                             : '  ✗ SAMOKONTROLA PADŁA: zepsuta kopia reguły domykania NIE została wykryta');
      if (!roznic) bledy.push('SAMOKONTROLA części E padła');
    }

    /* Część D: stary webhook (nie-bieg → Zastępczy bez mapy) i lokalna ACT_MAP MUSZĄ być złapane. */
    const staryWebhook = "function typeForActivity(a: any, planType: string | null): string {\n  return RUN_ACT.has(a.type) ? typeFromPlan(planType) : 'Zastępczy';\n}";
    const lokalnaMapa = "const ACT_MAP: Record<string, string> = { 'Walk': 'Spacer' };";
    const zlD1 = ZAKAZANE_WZORY_INTERVALS.some(([rx]) => rx.test(staryWebhook));
    const zlD2 = ZAKAZANE_WZORY_INTERVALS.some(([rx]) => rx.test(lokalnaMapa));
    const czysty = "import { RUN_ACT, typeForActivity, rawActivityType } from '../_shared/typ-aktywnosci.mjs';\nconst x = typeForActivity(a, p);";
    const przepuszczaD = !ZAKAZANE_WZORY_INTERVALS.some(([rx]) => rx.test(czysty));
    console.log(zlD1 ? '  ✓ samokontrola: stary webhook (nie-bieg → Zastępczy) ZŁAPANY' : '  ✗ SAMOKONTROLA PADŁA: stary webhook NIE został wykryty');
    console.log(zlD2 ? '  ✓ samokontrola: lokalna ACT_MAP w EF ZŁAPANA' : '  ✗ SAMOKONTROLA PADŁA: lokalna ACT_MAP NIE została wykryta');
    console.log(przepuszczaD ? '  ✓ samokontrola: EF z importem mapy PRZEPUSZCZONY' : '  ✗ SAMOKONTROLA PADŁA: czysty import zgłoszony jako kopia');
    if (!zlD1 || !zlD2 || !przepuszczaD) bledy.push('SAMOKONTROLA części D padła');

    /* ⚠️ TEST NEGATYWNY: bramka, która nigdy nie świeci na czerwono, jest ozdobą.
       Psujemy kopię i sprawdzamy, że ROZJAZD zostaje zgłoszony. */
    const przed = bledy.length, przedU = uwagi.length;
    const podmieniona = { ...shared.FORMA_EFFORT_FACTORS, 'spacer': 9.9 };
    porownajMape('SAMOKONTROLA', sb.FORMA_EFFORT_FACTORS, podmieniona, MIN_WAG);
    const zlapane = bledy.length > przed;
    const krotka = new Set(['spokojny']);
    const przed2 = bledy.length;
    porownajZbior('SAMOKONTROLA-próg', krotka, krotka, MIN_RUN_TYPES);
    const zlapanyProg = bledy.length > przed2;
    bledy.length = przed; uwagi.length = przedU;   // usuwamy sztuczne naruszenia I ich echo w uwagach
    console.log(zlapane ? '  ✓ samokontrola: zmieniona waga ZŁAPANA'
                        : '  ✗ SAMOKONTROLA PADŁA: zmieniona waga NIE została zgłoszona');
    console.log(zlapanyProg ? '  ✓ samokontrola: za krótka lista ZŁAPANA (próg działa)'
                            : '  ✗ SAMOKONTROLA PADŁA: próg minimalnej liczby pozycji NIE zadziałał');
    /* Część B: podsuwamy kod z odtworzonym wzorem — musi zostać zgłoszony. */
    const udawany = 'let ctl=0; for (const t of x) { ctl += (t-ctl)*(1/42); }';
    const zlapanyWzor = ZAKAZANE_WZORY.some(([rx]) => rx.test(udawany));
    console.log(zlapanyWzor ? '  ✓ samokontrola: odtworzona własna EMA w EF ZŁAPANA'
                            : '  ✗ SAMOKONTROLA PADŁA: własna EMA w EF NIE została wykryta');

    /* Część C: udajemy, że prompt EF zmienił próg na −25%, a silnik został
       na ×0.60. To jest DOKŁADNIE ten rozjazd, przed którym część C ma bronić:
       jedna kopia reguły ruszona, druga nie. */
    const przed3 = bledy.length;
    const p2s = mnoznikSilnika(2);
    if (p2s) {
      const udawanyProc = 25;                      // EF mówiłby −25%
      const oczekiwanyS = 1 - udawanyProc / 100;   // czyli ×0.75
      if (Math.abs(p2s.mnoznik - oczekiwanyS) > BOL_TOLERANCJA) {
        bledy.push('SAMOKONTROLA-kontuzja');
      }
    }
    const zlapanyBol = bledy.length > przed3;
    bledy.length = przed3;
    console.log(zlapanyBol ? '  ✓ samokontrola: rozjazd progu kontuzji EF↔silnik ZŁAPANY'
                           : '  ✗ SAMOKONTROLA PADŁA: rozjazd progu kontuzji NIE został wykryty');

    /* ⚠️ Druga strona tej samej monety: bramka musi też PRZEPUSZCZAĆ, gdy
       kopie są zgodne. Sama umiejętność świecenia na czerwono nie odróżnia
       działającej bramki od takiej, która pada zawsze. */
    const przed4 = bledy.length;
    if (p2s && Math.abs(p2s.mnoznik - 0.60) > BOL_TOLERANCJA) bledy.push('SAMOKONTROLA-zgodne');
    const przepuszcza = bledy.length === przed4;
    bledy.length = przed4;
    console.log(przepuszcza ? '  ✓ samokontrola: zgodne progi PRZEPUSZCZONE'
                            : '  ✗ SAMOKONTROLA PADŁA: bramka zgłasza rozjazd przy zgodnych progach');
    /* ⚠️ SAMOKONTROLA KONCZY SIE TUTAJ, nie leci dalej do raportu.
       Do 16.08.2026 tryb --samokontrola wykonywal TEZ porownanie wlasciwe,
       wiec self-test padal, gdy w repo byl prawdziwy rozjazd — a w CI jego
       awaria PRZESLANIALA pozostale bramki (wszystkie kroki `skipped`).
       Wyszlo dopiero w tescie negatywnym: run byl czerwony z wlasciwego
       powodu, ale raport wskazywal na zly krok.
       Self-test ma odpowiadac na pytanie „czy bramka umie zlapac", a nie
       „czy dzis jest co lapac" — to dwa rozne pytania. */
    /* Część F: zepsuta kopia funkcji formy MUSI być złapana, a zgodna para przepuszczona. */
    let formaOk = false;
    if (typeof shared.formaSeria === 'function') {
      const wz = shared.formaSeria;
      const zepsute = [
        ['wynik na dziś o 1 większy', (l, o) => { const r = wz(l, o); return { ...r, ctl: r.ctl + 1 }; }],
        ['jeden dzień serii inny o 0,1', (l, o) => { const r = wz(l, o); const s = r.seria.map((x) => ({ ...x })); if (s.length > 5) s[5].atl = Math.round((s[5].atl + 0.1) * 10) / 10; return { ...r, seria: s }; }],
        ['seria krótsza o dzień', (l, o) => { const r = wz(l, o); return { ...r, seria: r.seria.slice(1) }; }],
        ['bez zasiewu', (l, o) => { const r = wz(l, o); return { ...r, seed: 0 }; }],
        ['same zera', () => ({ ctl: 0, atl: 0, tsb: 0, forma: 'neutralna', seed: 0, blok_start: null, seria: [] })],
      ];
      const niezlapane = zepsute.filter(([, f]) => porownajForme(f, wz).rozne.length === 0).map(([n]) => n);
      const para = porownajForme(wz, wz);
      const zeraObustronne = porownajForme(zepsute[4][1], zepsute[4][1]);
      const progZer = zeraObustronne.niezerowe < MIN_PROBEK_FORMY_NIEZEROWYCH;
      formaOk = niezlapane.length === 0 && para.rozne.length === 0 && para.niezerowe >= MIN_PROBEK_FORMY_NIEZEROWYCH && progZer;
      console.log(niezlapane.length === 0 ? '  ✓ samokontrola: zepsuta kopia funkcji formy ZŁAPANA (' + zepsute.length + ' odmian)'
                                          : '  ✗ SAMOKONTROLA PADŁA: zepsuta funkcja formy NIE została wykryta → ' + niezlapane.join('; '));
      console.log(para.rozne.length === 0 && para.niezerowe >= MIN_PROBEK_FORMY_NIEZEROWYCH ? '  ✓ samokontrola: zgodna para funkcji formy PRZEPUSZCZONA'
                                          : '  ✗ SAMOKONTROLA PADŁA: zgodna para funkcji formy zgłoszona jako rozjazd');
      console.log(progZer ? '  ✓ samokontrola: dwie kopie oddające same zera ZŁAPANE (próg niezerowych działa)'
                          : '  ✗ SAMOKONTROLA PADŁA: zgodność na samych zerach przeszłaby');
    } else {
      console.log('  ✗ SAMOKONTROLA PADŁA: _shared nie wystawia formaSeria');
    }
    process.exit((zlapane && zlapanyProg && zlapanyWzor && zlapanyBol && przepuszcza && formaOk) ? 0 : 1);
  }

  /* ── Część C: progi kontuzji EF (prompt) vs silnik kliencki (arytmetyka) ── */
  const procEf = procentZEf();
  const p2 = mnoznikSilnika(2);
  if (procEf != null && p2) {
    const oczekiwany = 1 - procEf / 100;
    if (Math.abs(p2.mnoznik - oczekiwany) > BOL_TOLERANCJA) {
      bledy.push('próg kontuzji poziom 2: prompt EF mówi −' + procEf + '% (mnożnik ' +
        oczekiwany.toFixed(2) + '), silnik kliencki daje ' + p2.mnoznik.toFixed(3) +
        ' — zawodnik z trenerem i bez dostaliby różne plany na tę samą kontuzję');
    } else {
      uwagi.push('kontuzja poziom 2: EF −' + procEf + '% = silnik ×' + p2.mnoznik.toFixed(2) + ' (zgodne)');
    }
  }
  /* ── AKCENTY: ŚWIADOMA ASYMETRIA, PILNOWANA W JEDNĄ STRONĘ ──────────────
     EF gasi „ZERO NOWYCH akcentów", silnik kliencki gasi WSZYSTKIE. To NIE jest
     rozjazd do naprawienia, tylko różnica wynikająca z danych: prompt EF niesie
     logi treningowe, dane z zegarka i analizę wykonania, więc model naprawdę
     może ocenić, czy interwały „już były i przebiegały bezboleśnie". Silnik
     kliencki dostaje wyłącznie objętość i PB — nie ma z czego tego ocenić,
     więc bierze wersję ostrzejszą.
     ⚠️ PILNUJEMY KIERUNKU, NIE RÓWNOŚCI. Groźny jest wyłącznie przypadek
     odwrotny: gdyby klient stał się ŁAGODNIEJSZY od EF, zawodnik bez trenera
     dostałby przy tej samej kontuzji plan z akcentami, których koleżanka
     z trenerem by nie dostała. Bramka reagująca na samą RÓŻNICĘ zapalałaby się
     na stanie zaakceptowanym — a bramka, którą się ignoruje, przestaje bronić
     także tego, co powinna złapać. */
  for (const poz of [1, 2, 3]) {
    const p = mnoznikSilnika(poz);
    if (p && p.akcenty !== 0) {
      bledy.push('kontuzja poziom ' + poz + ': silnik kliencki zostawił ' + p.akcenty +
        ' akcentów. Klient nie dostaje historii treningów, więc nie ma jak ocenić, ' +
        'które akcenty są „nie nowe" — musi gasić wszystkie. Inaczej zawodnik BEZ ' +
        'trenera dostaje plan łagodniejszy niż ten z trenerem.');
    }
  }
  if (!bledy.length) uwagi.push('kontuzja: silnik gasi wszystkie akcenty na poziomach 1-3 (EF: „zero NOWYCH" — asymetria świadoma, patrz komentarz)');

  /* Poziom 3 nie ma procentu — ma zdanie „PIERWSZY TYDZIEŃ BEZ BIEGANIA".
     Sprawdzamy więc SKUTEK, jedyną postać, w jakiej obie kopie się spotykają. */
  const p3 = mnoznikSilnika(3);
  if (p3 && p3.pierwszyTydzien !== 0) {
    bledy.push('kontuzja poziom 3: pierwszy tydzień ma ' + p3.pierwszyTydzien +
      ' km zamiast zera — prompt EF obiecuje „PIERWSZY TYDZIEŃ BEZ BIEGANIA"');
  } else if (p3) {
    uwagi.push('kontuzja poziom 3: pierwszy tydzień 0 km (zgodne z EF)');
  }

  console.log('\n  BRAMKA REGUŁ — sb.js vs _shared/reguly-treningow.mjs\n');
  uwagi.forEach(u => console.log('  · ' + u));
  if (bledy.length) {
    console.log('\n  ROZJAZD (' + bledy.length + '):');
    bledy.forEach(b => console.log('  ⚠ ' + b));
    console.log('\n  Reguły są w dwóch kopiach świadomie. Zmieniasz jedną → zmień drugą w TYM SAMYM commicie.\n');
    process.exit(1);
  }
  console.log('\n  Zgodne.\n');
}

main().catch(e => { console.error('bramka padła: ' + e.stack); process.exit(1); });
