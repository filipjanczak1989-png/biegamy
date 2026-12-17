'use strict';
/* blizna-631 (Ciało, paczka B): dawka a obwód. Decyzje Filipa 16.12, poprawki 17.12:
   1) Karta ćwiczenia i obwód pokazują partie mięśni; serie i czas podaje tylko obwód (jedno źródło prawdy).
      Dane mają partie i, dla ćwiczeń na jedną stronę, strony: 'noga' | 'strona'. Pola dose nie ma.
      Dopisek „KAŻDA NOGA” / „KAŻDA STRONA” (17.12: „obie nogi” brzmi jak naraz).
   2) Pod licznikiem w trakcie pracy: partie i czas obwodu („CORE · 40 S”, jak na przycisku), nie dawka „3×30 SEK”.
   3) Przerwa wygląda inaczej niż praca: napis PRZERWA, szary licznik i pierścień, „Następne: <nazwa>”.
   4) Ćwiczenie na nogę albo stronę: w połowie pracy napis „ZMIEŃ NOGĘ” / „ZMIEŃ STRONĘ”, duży jak napis fazy
      (17.12: czytelny z maty), podwójny sygnał dźwiękowy przez Anim._playBreathCue (który milczy, gdy dźwięk
      wyłączony) i wibracja. Wysokość linii jest zarezerwowana, więc przyciski pod spodem nie skaczą.
   5) Przycisk „Uruchom obwód” mówi to, co obwód zrobi: czasy i rundy z zapisanych ustawień, odświeżane po zmianie suwaków. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const HTML = fs.readFileSync(path.join(KORZEN, 'zawodnik.html'), 'utf8').replace(/\r\n/g, '\n');
const NAZWY_PLIK = fs.readFileSync(path.join(KORZEN, 'js', 'cwiczenia-nazwy.mjs'), 'utf8');
const wytnij = (od, doT) => { const a = HTML.indexOf(od), b = HTML.indexOf(doT, a + 1); assert.ok(a > -1 && b > a, od); return HTML.slice(a, b); };
const KOD = wytnij('const EX_BASE = ', 'const BREATH = {');
const MODAL = wytnij('<div id="circuit-modal"', '<div id="section-forma"');

/* od blizny 633 wygląd linii pod licznikiem idzie z klas arkusza okien <style id="cialo-c2"> (pismo, kolor i pole pilnuje tests/blizna-633); tu liczy się, kiedy która klasa */
const ZWYKLY = 'cw-pod';
const DUZY = 'cw-pod cw-pod--zmiana';

function swiat(ls) {
  const N = {}; vm.runInNewContext(NAZWY_PLIK, { globalThis: N });
  const el = {};
  const E = (id) => el[id] || (el[id] = { id, textContent: '', innerHTML: '', style: {}, className: '', value: '', disabled: false, onclick: null, src: '',
    getBoundingClientRect: () => ({}), removeAttribute() {}, pause() {}, play() {} });
  const schowek = new Map(Object.entries(ls || {}).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
  const dzwieki = [], wibracje = [], odlozone = [];
  const Anim = { _playBreathCue: (k) => dzwieki.push(k), _playSuccess: () => dzwieki.push('sukces') };
  const navigator = { vibrate: (w) => { wibracje.push(w); return true; } };
  const ctx = {
    window: { BM_CWICZENIA_NAZWY: N.BM_CWICZENIA_NAZWY, assetUrl: (x) => x, matchMedia: () => ({ matches: true }), icHtml: () => '', ikonyWTekscie: (b, t) => { b.textContent = t; }, formaCalories: () => 0, Anim, navigator },
    document: { getElementById: E, querySelectorAll: () => [], createElement: () => ({ style: {} }) },
    localStorage: { getItem: (k) => (schowek.has(k) ? schowek.get(k) : null), setItem: (k, v) => schowek.set(k, String(v)) },
    navigator, Anim, console,
    setInterval: () => 1, clearInterval: () => {}, setTimeout: (f) => { odlozone.push(f); return 1; },
    getComputedStyle: () => ({ strokeDashoffset: '0' }), requestAnimationFrame: () => {},
    _wagaSwoja: async () => {}, _athleteId: null, sb: null,
  };
  vm.runInNewContext(KOD + ';globalThis.S = { EXERCISES, PROGRAMS, CIRCUIT, CIRCUIT_CFG, openProgram, renderExerciseCard, cwPartie: _cwPartie, obwodOpis: _obwodOpis };', ctx);
  const S = ctx.S;
  const tyk = (n) => { for (let i = 0; i < n; i++) S.CIRCUIT._tick(); };
  const obraz = () => ({ faza: E('circuit-phase').textContent, faza_kolor: E('circuit-phase').style.color, licznik: E('circuit-count').textContent, licznik_kolor: E('circuit-count').style.color,
    ring: E('circuit-ring').style.stroke, pod: E('circuit-next').textContent, pod_styl: E('circuit-next').className });
  return { S, E, tyk, obraz, dzwieki, wibracje, odlozone, schowek };
}

const PARTIE = {
  przysiad: ['UDA · POŚLADKI'], wykrok: ['UDA · POŚLADKI', 'noga'], wykrokRotacja: ['UDA · CORE', 'strona'], mostek: ['POŚLADKI'], mostekJednonoz: ['POŚLADKI', 'noga'],
  plank: ['CORE'], plankBok: ['CORE · SKOŚNE', 'strona'], deadBug: ['CORE'], jaskolka: ['STABILIZACJA · RÓWNOWAGA', 'noga'], wspiecia: ['ŁYDKI'],
  pompki: ['KLATKA · TRICEPS'], pompkiKolana: ['KLATKA · TRICEPS'], superman: ['PLECY · POŚLADKI'], pompkiDiament: ['TRICEPS · KLATKA'], brzuszki: ['BRZUCH'], russianTwist: ['BRZUCH · SKOŚNE'],
};

test('(1) dane: partie mięśni i strony zamiast dawki; serii, powtórzeń i sekund nie ma w danych ćwiczeń', () => {
  const { S } = swiat();
  assert.deepStrictEqual(Object.keys(S.EXERCISES).sort(), Object.keys(PARTIE).sort());
  for (const [k, [partie, strony]] of Object.entries(PARTIE)) {
    const ex = S.EXERCISES[k];
    assert.strictEqual(ex.partie, partie, k);
    assert.strictEqual(ex.strony, strony, k);
    assert.ok(!('dose' in ex), k + ': pole dose zniknęło');
    assert.ok(!/\d|×|SEK|\//.test(ex.partie), k + ': w partiach nie ma liczb ani dawki');
  }
  const slownik = wytnij('const EXERCISES = {', '\n};');
  assert.ok(!/\bdose\b/.test(slownik) && !/\d×\d/.test(slownik), 'w słowniku ćwiczeń nie ma dawek');
  assert.ok(!/\bdose\b/.test(KOD), 'kod stron ćwiczeń nie czyta dawki');
});

test('(1) karta ćwiczenia: partie, a przy ćwiczeniu na jedną stronę „KAŻDA NOGA” / „KAŻDA STRONA”', () => {
  const { S } = swiat();
  const linia = (k) => S.renderExerciseCard(S.EXERCISES[k], true).match(/<div class="cw-linia">([^<]*)<\/div>/)[1];
  assert.strictEqual(linia('plank'), 'CORE');
  assert.strictEqual(linia('plankBok'), 'CORE · SKOŚNE · KAŻDA STRONA');
  assert.strictEqual(linia('jaskolka'), 'STABILIZACJA · RÓWNOWAGA · KAŻDA NOGA');
  assert.strictEqual(linia('wykrokRotacja'), 'UDA · CORE · KAŻDA STRONA');
  for (const k of Object.keys(S.EXERCISES)) {
    const karta = S.renderExerciseCard(S.EXERCISES[k], false);
    assert.ok(!/\d+×\d+|SEK|\/ (NOGA|STRONA)|undefined/.test(karta), k + ': karta bez dawki');
    assert.strictEqual(linia(k), S.cwPartie(S.EXERCISES[k]), k + ': karta i obwód biorą partie z jednej funkcji');
  }
  assert.ok(!/OBIE/.test(KOD), '„obie nogi” brzmi jak naraz, więc nigdzie w kodzie ćwiczeń');
});

test('(5) przycisk obwodu: czasy i rundy z zapisanych ustawień, odmiana rund, złe wartości = domyślne', () => {
  /* od blizny 632 napis ma twarde spacje (pilnuje ich tests/blizna-632); tu liczy się treść */
  const zwykle = (s) => (typeof s === 'string' ? s.replace(/\u00a0/g, ' ') : s);
  const przycisk = (ls) => { const w = swiat(ls); w.S.openProgram('core'); return zwykle((w.E('wzm-detail').innerHTML.match(/<span id="wzm-obwod-opis">([^<]*)<\/span><\/button>/) || [])[1]); };
  assert.strictEqual(przycisk(), 'Uruchom obwód · 40 s / 20 s · 2 rundy');
  assert.strictEqual(przycisk({ bm_circuit_cfg: { work: 30, rest: 15, rounds: 3 } }), 'Uruchom obwód · 30 s / 15 s · 3 rundy');
  assert.strictEqual(przycisk({ bm_circuit_cfg: { work: 60, rest: 40, rounds: 1 } }), 'Uruchom obwód · 60 s / 40 s · 1 runda');
  assert.strictEqual(przycisk({ bm_circuit_cfg: { work: 20, rest: 10, rounds: 5 } }), 'Uruchom obwód · 20 s / 10 s · 5 rund');
  assert.strictEqual(przycisk({ bm_circuit_cfg: { work: 'abc', rest: 999, rounds: 0 } }), 'Uruchom obwód · 40 s / 20 s · 2 rundy');
  assert.strictEqual(przycisk({ bm_circuit_cfg: { work: '<img src=x onerror=alert(1)>', rest: 15 } }), 'Uruchom obwód · 40 s / 15 s · 2 rundy');
  assert.strictEqual(przycisk({ bm_circuit_cfg: '{zepsuty' }), 'Uruchom obwód · 40 s / 20 s · 2 rundy');
  assert.strictEqual(przycisk({ bm_circuit_cfg: { work: 19, rest: 41, rounds: 6 } }), 'Uruchom obwód · 40 s / 20 s · 2 rundy', 'tuż za zakresem suwaków');
  assert.strictEqual(przycisk({ bm_circuit_cfg: { work: 61, rest: 9, rounds: 0 } }), 'Uruchom obwód · 40 s / 20 s · 2 rundy', 'tuż za zakresem suwaków');
  for (const [id, od, doo] of [['cc-work', 20, 60], ['cc-rest', 10, 40], ['cc-rounds', 1, 5]]) {
    const m = MODAL.match(new RegExp('<input id="' + id + '" type="range" min="(\\d+)" max="(\\d+)"'));
    assert.deepStrictEqual([Number(m[1]), Number(m[2])], [od, doo], id + ': zakres w kodzie = zakres suwaka');
  }
  /* zmiana suwaków w oknie obwodu odświeża przycisk i zapisuje ustawienia */
  const w = swiat();
  w.S.openProgram('core'); w.S.CIRCUIT.open('core');
  w.E('cc-work').value = '50'; w.E('cc-rest').value = '25'; w.E('cc-rounds').value = '4';
  w.S.CIRCUIT._cfgInput();
  assert.strictEqual(zwykle(w.E('wzm-obwod-opis').textContent), 'Uruchom obwód · 50 s / 25 s · 4 rundy');
  assert.strictEqual(w.E('cc-summary-lbl').textContent, '50 s · 25 s · 4 rundy');
  assert.deepStrictEqual(JSON.parse(w.schowek.get('bm_circuit_cfg')), { work: 50, rest: 25, rounds: 4 });
  for (const [rundy, slowo] of [['1', 'runda'], ['5', 'rund']]) {
    w.E('cc-rounds').value = rundy; w.S.CIRCUIT._cfgInput();
    assert.strictEqual(zwykle(w.E('wzm-obwod-opis').textContent), 'Uruchom obwód · 50 s / 25 s · ' + rundy + ' ' + slowo);
    assert.strictEqual(w.E('cc-summary-lbl').textContent, '50 s · 25 s · ' + rundy + ' ' + slowo);
  }
  assert.ok(!/40 s \/ 20 s|40\/20/.test(KOD), 'czasów obwodu nie ma na sztywno w napisie');
});

test('(2) praca: pod licznikiem partie i czas obwodu w „S” jak na przycisku, nie dawka; licznik biały, pierścień zielony', () => {
  const w = swiat();
  w.S.CIRCUIT.open('core'); w.S.CIRCUIT.start(); w.tyk(10);
  assert.deepStrictEqual(w.obraz(), { faza: 'Deska', faza_kolor: '#4ade80', licznik: 40, licznik_kolor: '#fff', ring: '#4ade80', pod: 'CORE · 40 S', pod_styl: ZWYKLY });
  const w2 = swiat({ bm_circuit_cfg: { work: 30, rest: 15, rounds: 2 } });
  w2.S.CIRCUIT.open('core'); w2.S.CIRCUIT.start(); w2.tyk(10);
  assert.strictEqual(w2.obraz().pod, 'CORE · 30 S', 'czas z ustawień obwodu');
  w2.tyk(30 + 15);
  assert.strictEqual(w2.obraz().pod, 'CORE · SKOŚNE · KAŻDA STRONA · 30 S');
  assert.ok(!/SEK/.test(KOD), 'bez „SEK”: pod licznikiem „S”, jak „40 s” na przycisku');
  assert.match(MODAL, /<div id="circuit-count" style="[^"]*color:#fff;/);
});

test('(3) przerwa wygląda inaczej niż praca: PRZERWA, szary licznik i pierścień, „Następne: <nazwa>”, bez zdjęcia', () => {
  const w = swiat();
  w.S.CIRCUIT.open('core'); w.S.CIRCUIT.start(); w.tyk(10);
  const praca = w.obraz();
  w.tyk(40);
  const przerwa = w.obraz();
  assert.deepStrictEqual(przerwa, { faza: 'Przerwa', faza_kolor: '#fff', licznik: 20, licznik_kolor: '#9ca3af', ring: '#6b7280', pod: 'Następne: Deska bokiem', pod_styl: ZWYKLY });
  assert.strictEqual(w.E('circuit-img').style.display, 'none', 'w przerwie bez zdjęcia ćwiczenia');
  for (const k of ['faza_kolor', 'licznik_kolor', 'ring']) assert.notStrictEqual(przerwa[k], praca[k], k + ': przerwa ma inny kolor niż praca');
  w.tyk(5);
  assert.strictEqual(w.obraz().licznik_kolor, '#9ca3af', 'szary przez całą przerwę');
  w.tyk(15);
  assert.deepStrictEqual([w.obraz().faza, w.obraz().licznik_kolor, w.obraz().ring], ['Deska bokiem', '#fff', '#4ade80'], 'po przerwie znów praca');
  /* przygotowanie zostaje żółte, a „Gotowe” nie dziedziczy szarości */
  const w2 = swiat(); w2.S.CIRCUIT.open('core'); w2.S.CIRCUIT.start();
  assert.deepStrictEqual([w2.obraz().faza, w2.obraz().licznik_kolor, w2.obraz().ring], ['Przygotuj się', '#fff', '#fbbf24']);
});

test('(4) zmiana strony w połowie pracy: duży napis, podwójny sygnał, wibracja; raz na fazę, trzyma się do końca pracy', () => {
  const w = swiat();
  w.S.CIRCUIT.open('core'); w.S.CIRCUIT.start(); w.tyk(10 + 40 + 20);
  assert.strictEqual(w.obraz().faza, 'Deska bokiem');
  const dzw = () => w.dzwieki.filter((k) => k === 'zmiana').length;
  w.tyk(19);
  assert.deepStrictEqual([w.obraz().licznik, w.obraz().pod, w.obraz().pod_styl, dzw()], [21, 'CORE · SKOŚNE · KAŻDA STRONA · 40 S', ZWYKLY, 0], 'przed połową bez sygnału');
  w.tyk(1);
  assert.deepStrictEqual([w.obraz().licznik, w.obraz().pod, w.obraz().pod_styl], [20, 'ZMIEŃ STRONĘ', DUZY]);
  assert.strictEqual(dzw(), 1, 'pierwszy sygnał od razu');
  assert.strictEqual(w.odlozone.length, 1, 'drugi sygnał odłożony');
  w.odlozone.shift()();
  assert.strictEqual(dzw(), 2, 'podwójny sygnał');
  assert.deepStrictEqual([...w.wibracje[w.wibracje.length - 1]], [80, 60, 80], 'podwójna wibracja');
  w.tyk(18);
  assert.deepStrictEqual([w.obraz().licznik, w.obraz().pod, w.obraz().pod_styl, dzw(), w.odlozone.length], [2, 'ZMIEŃ STRONĘ', DUZY, 2, 0], 'raz na fazę, napis do końca pracy');
  w.tyk(2);
  assert.deepStrictEqual([w.obraz().faza, w.obraz().pod, w.obraz().pod_styl], ['Przerwa', 'Następne: Martwy robak', ZWYKLY], 'przerwa wraca do zwykłej linii');
  w.tyk(15);
  assert.deepStrictEqual([w.obraz().faza, w.obraz().licznik, w.obraz().pod, dzw()], ['Przerwa', 5, 'Następne: Martwy robak', 2], 'w przerwie po ćwiczeniu na stronę bez sygnału');
  const p = swiat();
  p.S.CIRCUIT.open('stabilizacja'); p.S.CIRCUIT.start(); p.tyk(9);
  assert.deepStrictEqual([p.obraz().faza, p.obraz().licznik, p.obraz().pod, p.dzwieki.includes('zmiana')], ['Przygotuj się', 1, 'Start: Jaskółka', false], 'w przygotowaniu do ćwiczenia na nogę bez sygnału');
});

test('(4) zmiana strony: tylko ćwiczenia na stronę albo nogę; „ZMIEŃ NOGĘ”; nieparzysty czas; powtórka ćwiczenia sygnalizuje znowu; koniec zwykłą linią', () => {
  const w = swiat();
  w.S.CIRCUIT.open('core'); w.S.CIRCUIT.start(); w.tyk(10 + 40);
  assert.ok(!w.dzwieki.includes('zmiana'), 'deska bez zmiany strony');
  const n = swiat();
  n.S.CIRCUIT.open('stabilizacja'); n.S.CIRCUIT.start(); n.tyk(10);
  assert.strictEqual(n.obraz().pod, 'STABILIZACJA · RÓWNOWAGA · KAŻDA NOGA · 40 S');
  n.tyk(20);
  assert.deepStrictEqual([n.obraz().pod, n.obraz().pod_styl], ['ZMIEŃ NOGĘ', DUZY]);
  n.S.CIRCUIT.prev();
  assert.deepStrictEqual([n.obraz().licznik, n.obraz().pod, n.obraz().pod_styl], [40, 'STABILIZACJA · RÓWNOWAGA · KAŻDA NOGA · 40 S', ZWYKLY], 'powtórka ćwiczenia zaczyna od nowa');
  n.tyk(20);
  assert.strictEqual(n.dzwieki.filter((k) => k === 'zmiana').length, 2, 'w powtórce sygnał znowu (pierwszy z dwóch od razu)');
  n.S.CIRCUIT._finish();
  assert.deepStrictEqual(n.obraz().pod_styl, ZWYKLY, 'ekran końca zwykłą linią');
  const o = swiat({ bm_circuit_cfg: { work: 25, rest: 10, rounds: 1 } });
  o.S.CIRCUIT.open('stabilizacja'); o.S.CIRCUIT.start(); o.tyk(10 + 12);
  assert.deepStrictEqual([o.obraz().licznik, o.obraz().pod], [13, 'STABILIZACJA · RÓWNOWAGA · KAŻDA NOGA · 25 S'], '25 s: pierwsza noga 13 s');
  o.tyk(1);
  assert.deepStrictEqual([o.obraz().licznik, o.obraz().pod], [12, 'ZMIEŃ NOGĘ'], '25 s: druga noga 12 s');
});

test('(4) napis zmiany ma krój, rozmiar i odstęp liter napisu fazy; zwykła linia wraca do klasy ze znacznika; przyciski nie skaczą', () => {
  const dekl = (s) => Object.fromEntries(s.split(';').filter(Boolean).map((d) => { const i = d.indexOf(':'); return [d.slice(0, i).trim(), d.slice(i + 1).trim()]; }));
  const css = (id) => { const m = MODAL.match(new RegExp('<div id="' + id + '" style="([^"]*)"')); assert.ok(m, id); return dekl(m[1]); };
  const ARKUSZ = wytnij('<style id="cialo-c2">', '</style>');
  const regula = (sel) => { const m = ARKUSZ.match(new RegExp(sel.replace(/\./g, '\\.') + '\\{([^}]*)\\}')); assert.ok(m, sel); return dekl(m[1]); };
  const faza = css('circuit-phase'), pod = regula('#circuit-modal .cw-pod'), duzy = regula('#circuit-modal .cw-pod.cw-pod--zmiana');
  assert.deepStrictEqual([duzy['font-family'], duzy['font-size'], duzy['letter-spacing']], ['var(--st-font-naglowek)', faza['font-size'], faza['letter-spacing']], 'napis zmiany = napis fazy (krój z tokenu nagłówka)');
  assert.ok(MODAL.includes('<div id="circuit-next" class="' + ZWYKLY + '"></div>'), 'zwykła linia = klasa ze znacznika, bez stylu w atrybucie');
  assert.ok(parseInt(duzy['line-height'], 10) <= parseInt(pod.height, 10), 'duży napis mieści się w polu stałej wysokości: nic pod spodem nie skacze');
  assert.strictEqual(parseInt(pod.height, 10) + parseInt(pod['margin-bottom'], 10), 18 + 24, 'przyciski w tym samym miejscu co przed blizną 631 (18 px wysokości i 24 px odstępu)');
});

test('(4) dźwięk zmiany idzie przez Anim._playBreathCue, który milczy przy wyłączonym dźwięku', () => {
  const anim = wytnij('  _playBreathCue(kind) {', '  toggleSound(enabled) {');
  assert.match(anim, /^ {2}_playBreathCue\(kind\) \{\n {4}if \(!this\._soundEnabled\) return;/);
  const zm = wytnij('  _zmianaStrony: function(){', '  _enterPhase: function(phase, sec){');
  assert.strictEqual(zm.split("Anim._playBreathCue('zmiana')").length - 1, 2, 'dwa sygnały, oba przez _playBreathCue');
  assert.ok(!/AudioContext|createOscillator/.test(zm), 'bez własnego dźwięku obok przełącznika');
});
