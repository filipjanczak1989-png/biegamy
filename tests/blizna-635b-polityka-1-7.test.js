// Blizna #635b (18.12.2026): polityka prywatności 1.7. Zdanie o tym, co porównuje analiza Czesława (sekcja 4), ma brzmienie z raportu 624b
//   słowo w słowo, po polsku i po angielsku: od blizny 624b analiza porównuje ostatni trening także ze średnią z treningów tego samego rodzaju
//   z 4 tygodni i liczy kilometry z tego i poprzedniego tygodnia. Reszta akapitu Filipa bez zmian (pilnuje blizna-635). Polityka obiecuje
//   zmianę daty „Obowiązuje od” przy aktualizacji: wersja 1.7 z 18 grudnia 2026 i wpis w historii nad 1.6, w obu językach. Test pilnuje też
//   zgodności z kodem analizy: okno średniej 28 dni (4 tygodnie) i linie kilometrów z tego i z poprzedniego tygodnia w skrócie dla modelu.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const PL = czytaj('privacy.html'), EN = czytaj('privacy-en.html'), ANALIZA = czytaj('supabase/functions/_shared/czeslaw-analiza.mjs');
const SAM = czytaj('tests/blizna-635b-polityka-1-7.test.js');

const ZDANIE_PL = 'Czesław porównuje wtedy Twój ostatni trening z planem i ze średnią z Twoich treningów tego samego rodzaju z ostatnich 4 tygodni (dystans, tempo, tętno i Twoje odczucie) i liczy kilometry z tego i poprzedniego tygodnia.';
const ZDANIE_EN = 'Czesław then compares your latest workout with the plan and with the average of your workouts of the same type from the last 4 weeks (distance, pace, heart rate and how you felt), and adds up your kilometres for this week and the previous one.';
const STARE_PL = 'Czesław porównuje wtedy Twój ostatni trening z planem: dystans, tempo, tętno i Twoje odczucie.';
const STARE_EN = 'Czesław then compares your latest workout with the plan: distance, pace, heart rate and how you felt.';
const WPIS_PL = '<li><strong>Analiza Czesława</strong> (sekcja 4): opisaliśmy, że Czesław porównuje Twój ostatni trening także ze średnią z Twoich treningów tego samego rodzaju z ostatnich 4 tygodni i liczy kilometry z tego i poprzedniego tygodnia.</li>';
const WPIS_EN = '<li><strong>Czesław\'s analysis</strong> (section 4): we described that Czesław also compares your latest workout with the average of your workouts of the same type from the last 4 weeks and adds up your kilometres for this week and the previous one.</li>';

const ile = (h, s) => h.split(s).length - 1;
const akapit = (h) => { const m = h.match(/<p id="analiza-czeslawa">[\s\S]*?<\/p>/g) || []; assert.equal(m.length, 1, 'jeden akapit analizy'); return m[0]; };

test('(1) zdanie 1.7 słowo w słowo, raz, jako drugie zdanie akapitu analizy w obu językach; brzmienia 1.6 nie ma nigdzie', () => {
  for (const [h, nowe, stare, przed, po] of [[PL, ZDANIE_PL, STARE_PL, 'sekcja Prywatność). ', ' Skrót tych danych,'], [EN, ZDANIE_EN, STARE_EN, 'Privacy section). ', ' A summary of this data,']]) {
    assert.equal(ile(h, nowe), 1, nowe);
    assert.ok(akapit(h).includes(przed + nowe + po), 'w akapicie analizy, między zdaniem o włączeniu a zdaniem o skrócie dla modelu');
    assert.equal(ile(h, stare), 0, 'stare brzmienie zniknęło: ' + stare);
  }
  assert.equal(ile(PL, 'z ostatnich 4 tygodni'), 2, 'akapit i wpis w historii');
  assert.equal(ile(EN, 'from the last 4 weeks'), 2, 'akapit i wpis w historii');
});

test('(2) nagłówek: od blizny 643 wersja 1.8 z 31 grudnia 2026 w obu językach (1.7 z 18 grudnia zostaje w historii), jedna wersja i jedna data', () => {
  assert.match(PL, /Obowiązuje od: 31 grudnia 2026\n/); assert.match(EN, /Effective: 31 December 2026\n/);
  assert.match(PL, /Wersja 1\.8 · <a href="#zmiany">co się zmieniło<\/a>/); assert.match(EN, /Version 1\.8 · <a href="#zmiany">what changed<\/a>/);
  assert.equal(ile(PL, 'Obowiązuje od:'), 1); assert.equal(ile(EN, 'Effective:'), 1);
  assert.deepEqual(PL.match(/Wersja 1\.\d+/g), ['Wersja 1.8']); assert.deepEqual(EN.match(/Version 1\.\d+/g), ['Version 1.8']);
});

test('(3) historia: 1.7 pod kotwicą zmiany-1-7 (od blizny 643 „co się zmieniło” prowadzi do 1.8) z jednym wpisem, pod nią 1.6 pod zmiany-1-6, potem 1.5 i 1.4; kotwice unikalne', () => {
  for (const [h, n17, wpis, n16, n15, n14] of [
    [PL, '<h4 id="zmiany-1-7">Co się zmieniło w wersji 1.7 (18 grudnia 2026)</h4>', WPIS_PL, '<h4 id="zmiany-1-6">Co się zmieniło w wersji 1.6 (17 grudnia 2026)</h4>',
      '<h4 id="zmiany-1-5">Co się zmieniło w wersji 1.5 (8 grudnia 2026)</h4>', '<h4 id="zmiany-1-4">Co się zmieniło w wersji 1.4 (2 grudnia 2026)</h4>'],
    [EN, '<h4 id="zmiany-1-7">What changed in version 1.7 (18 December 2026)</h4>', WPIS_EN, '<h4 id="zmiany-1-6">What changed in version 1.6 (17 December 2026)</h4>',
      '<h4 id="zmiany-1-5">What changed in version 1.5 (8 December 2026)</h4>', '<h4 id="zmiany-1-4">What changed in version 1.4 (2 December 2026)</h4>']]) {
    const kolejne = [n17, wpis, n16, n15, n14];
    for (const s of kolejne) assert.equal(ile(h, s), 1, s);
    const p = kolejne.map((s) => h.indexOf(s));
    assert.deepEqual([...p].sort((a, b) => a - b), p, 'kolejność: 1.7, jej wpis, 1.6, 1.5, 1.4');
    assert.equal(ile(h.slice(p[0], p[2]), '<li>'), 1, 'pod 1.7 dokładnie jeden punkt');
    assert.equal(ile(h, 'id="zmiany"'), 1, 'kotwica zmiany stoi przy bieżącej wersji (1.8, pilnuje blizna-643)');
    const ids = [...h.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]); assert.equal(new Set(ids).size, ids.length, 'kotwice unikalne');
  }
});

test('(4) polityka zgadza się z kodem analizy (blizna-624b): średnia z 28 dni, czyli 4 tygodni, i kilometry z tego i z poprzedniego tygodnia w skrócie', () => {
  assert.match(ANALIZA, /^const DNI_SREDNIEJ = 28;$/m, '4 tygodnie z polityki = 28 dni w kodzie');
  assert.ok(ANALIZA.includes('const opis = "tego samego rodzaju (" + klucz + ") z 4 tygodni przed nim";'), 'średnia z treningów tego samego rodzaju');
  assert.ok(ANALIZA.includes('"Kilometry biegowe w tym tygodniu (od poniedziałku do dziś): "'), 'kilometry z tego tygodnia');
  assert.ok(ANALIZA.includes('"Kilometry biegowe w poprzednim tygodniu: "'), 'kilometry z poprzedniego tygodnia');
});

test('(5) bez danych osobowych: zmiana względem main nie dodaje e-maili, UUID, numerów telefonu ani kwot; test bez takich literałów', () => {
  const zle = [/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, /\+?\d{2,3}[ -]?\d{3}[ -]?\d{3}[ -]?\d{3}/, /\d+(,\d+)?\s?(zł|PLN|USD|\$)/i];
  const nowe = [ZDANIE_PL, ZDANIE_EN, WPIS_PL, WPIS_EN];
  if (spawnSync('git', ['rev-parse', '--verify', '-q', 'origin/main'], { cwd: KORZEN }).status === 0) {
    const d = spawnSync('git', ['diff', '-U0', 'origin/main', '--', 'privacy.html', 'privacy-en.html'], { cwd: KORZEN, encoding: 'utf8' }).stdout;
    nowe.push(d.split('\n').filter((l) => /^\+/.test(l) && !/^\+\+\+/.test(l)).join('\n'));
  }
  for (const t of nowe) for (const r of zle) assert.doesNotMatch(t, r);
  for (const r of zle.slice(0, 2)) assert.doesNotMatch(SAM.replace(/\/\[[^\n]*?\/i?,?/g, ''), r);
});
