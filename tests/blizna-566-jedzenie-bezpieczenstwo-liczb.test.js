/* BLIZNA 566 (9.12.2026): Jedzenie, bezpieczeństwo liczb (wchodzi PRZED migracją 20261259).
   (a) Opcja „Redukcja” znika (oba selecty, GOAL_KCAL_ADJUST, PROTEIN_GKG, etykieta celu w panelu trenera). Profil ze starym celem
       deficytu front traktuje jak utrzymanie i nigdy nie wysyła tej wartości do bazy. Działa przed migracją i po niej.
   (b) Bez kompletnego profilu (bez tdee) nie ma celu kalorii: karta dnia pokazuje samą sumę, bez kółka i bez „zostało”.
       Znika domyślne 2000 kcal; znika też domyślne 70 kg przy progu białka.
   (c) Znika domyślne 70 kg w estimateTrainingKcal: bez wagi nie ma wiersza „Trening: -N kcal”. Kalorie treningu najpierw
       z zapisanych przy treningu, wzór z wagi tylko gdy waga jest, jeden wspólny wzór z Formą (formaCalories).
   Zegar w teście jest stały. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { zaladujSb } = require('./_srodowisko.js');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const SB = czytaj('sb' + '.js'), NUT = czytaj('nutrition.html'), TRE = czytaj('trener.html');
const wytnij = (tekst, od, doPrzed) => { const i = tekst.indexOf(od), j = tekst.indexOf(doPrzed, i + od.length); assert.ok(i >= 0 && j > i, 'wycinek: ' + od); return tekst.slice(i, j); };

const TERAZ = new Date(2026, 11, 9, 12, 0, 0).getTime();
class Zegar extends Date { constructor(...a) { if (a.length) super(...a); else super(TERAZ); } static now() { return TERAZ; } }

/* funkcje strony jedzenia w kontekście z atrapami: _profile, window.formaCalories i computeTargetKcal z prawdziwego wspólnego skryptu */
function strona(profil, logi) {
  const sbCtx = zaladujSb(), W = sbCtx.window;
  const elementy = {};
  const el = (id) => elementy[id] || (elementy[id] = { style: {}, textContent: '', innerHTML: '' });
  const pierscien = { style: {} };
  const ctx = vm.createContext({
    window: W, Date: Zegar, Math, Number, parseFloat, parseInt, console, _viewDate: '2026-12-09', _athleteRowId: 'a1', _profile: profil,
    document: { getElementById: el, querySelector: (s) => (s === '.hero-ring-wrap' ? pierscien : null) },
    sb: { from: () => { const q = { select: () => q, eq: () => q, gte: () => q, lte: () => Promise.resolve({ data: logi || [] }) }; return q; } },
  });
  const kod = wytnij(NUT, 'async function loadTrainingContext', '// DATE BAR') + '\n' + wytnij(NUT, 'const PROTEIN_GKG', 'function renderDayGrading') +
    '\nthis.estimateTrainingKcal = estimateTrainingKcal; this.loadTrainingContext = loadTrainingContext; this.gradeDay = gradeDay;';
  vm.runInContext(kod, ctx);
  const blokHero = wytnij(NUT, "  let target = null;\n  const _ringWrap", '  // Kontekst — kalorie z treningu');
  vm.runInContext('this.hero = function(totals) {\n' + blokHero + '\n  return target; }', ctx);
  return { ctx, W, el, pierscien };
}

test('(a) wspólny skrypt: bez klucza deficit; stary deficyt liczy się jak utrzymanie; cel tylko z tdee', () => {
  const W = zaladujSb().window;
  assert.deepEqual({ ...W.GOAL_KCAL_ADJUST }, { surplus: 300, maintain: 0 });
  for (const g of ['deficit', 'maintain', null, undefined, '', 'cokolwiek']) assert.equal(W.normalizujCelZywieniowy(g), 'maintain', String(g));
  assert.equal(W.normalizujCelZywieniowy('surplus'), 'surplus');
  assert.equal(W.computeTargetKcal(2500, 'deficit'), 2500, 'stary deficyt = utrzymanie, bez -300');
  assert.equal(W.computeTargetKcal(2500, 'surplus'), 2800);
  assert.equal(W.computeTargetKcal(2500, 'maintain'), 2500);
  for (const t of [null, undefined, 0]) assert.equal(W.computeTargetKcal(t, 'maintain'), null, 'bez tdee nie ma celu, bez wartości domyślnej');
});

test('(a) strona Jedzenia i panel trenera: żadnej opcji, etykiety ani progu dla deficytu; zapis zawsze znormalizowany', () => {
  assert.doesNotMatch(NUT, /<option value="deficit"/);
  assert.doesNotMatch(NUT, /Redukcja|Lekka redukcja/);
  assert.match(NUT, /const PROTEIN_GKG = \{ maintain: 1\.6, surplus: 1\.4 \};/);
  assert.doesNotMatch(TRE, /deficit|Redukcja/);
  assert.doesNotMatch(SB, /deficit:\s*-300/);
  assert.ok(NUT.includes("const goal = window.normalizujCelZywieniowy(document.getElementById('ob-goal').value);"));
  assert.ok(NUT.includes("const goal = window.normalizujCelZywieniowy(document.getElementById('pf-goal').value);"));
  assert.ok(NUT.includes('_profile.goal = window.normalizujCelZywieniowy(_profile.goal);'), 'profil wczytany z bazy dostaje znormalizowany cel');
  assert.ok(NUT.includes("document.getElementById('pf-goal').value = window.normalizujCelZywieniowy(_profile.goal);"));
  assert.ok(TRE.includes('window.normalizujCelZywieniowy(nProfile.goal)'));
});

test('(b) karta dnia: bez tdee sama suma, bez kółka i bez celu; z tdee kółko i cel; domyślne 2000 nie istnieje', () => {
  for (const profil of [null, {}, { tdee: null, goal: 'maintain' }, { weight_kg: 70, goal: 'maintain' }]) {
    const s = strona(profil);
    const cel = s.ctx.hero({ kcal: 1800 });
    assert.equal(cel, null, JSON.stringify(profil));
    assert.equal(s.pierscien.style.display, 'none', 'kółko schowane');
    assert.equal(s.el('hero-target').textContent, '', 'bez „cel: …” i bez „skonfiguruj profil”');
    assert.equal(s.el('hero-ring-pct').textContent, '—');
  }
  const z = strona({ tdee: 2400, goal: 'deficit' });
  assert.equal(z.ctx.hero({ kcal: 1200 }), 2400, 'stary deficyt: cel jak utrzymanie');
  assert.equal(z.pierscien.style.display, '');
  assert.equal(z.el('hero-target').textContent, 'cel: 2400 kcal');
  assert.equal(z.el('hero-ring-pct').textContent, '50%');
  assert.doesNotMatch(NUT, /tdee \|\| 2000|dailyTarget/);
  assert.ok(NUT.includes("document.getElementById('profile-prompt').style.display = (_profile && _profile.tdee) ? 'none' : 'block';"), 'sam wiersz ze zgodami to jeszcze nie profil');
});

test('(b) kontekst dnia: bez celu nie ma „Do pułapu” ani „Netto”; z celem są', async () => {
  const bieg = [{ training_type: 'Rozbieganie', distance_km: 10, calories: 600 }];
  const bez = strona({ tdee: null, weight_kg: 70 }, bieg);
  await bez.ctx.loadTrainingContext(1500, null);
  const t1 = bez.el('hero-context').innerHTML;
  assert.match(t1, /Trening: <span class="ctx-pos">-600 kcal<\/span>/);
  assert.doesNotMatch(t1, /Netto|pułap/);
  const pusty = strona({ tdee: null }, []);
  await pusty.ctx.loadTrainingContext(1500, null);
  assert.equal(pusty.el('hero-context').innerHTML, '', 'bez celu i bez treningu nic');
  const z = strona({ tdee: 2400, weight_kg: 70 }, bieg);
  await z.ctx.loadTrainingContext(1500, 2400);
  assert.match(z.el('hero-context').innerHTML, /Netto: 900 kcal · Do pułapu: 1500/);
});

test('(c) kalorie treningu: zapisane najpierw, wzór z wagi tylko gdy waga jest, bez wagi zero; wspólny wzór z Formą', () => {
  const ctxBezWagi = strona({ tdee: 2400 });
  const bieg = { training_type: 'Rozbieganie', distance_km: 10, duration: '1:00:00' };
  assert.equal(ctxBezWagi.ctx.estimateTrainingKcal(bieg), 0, 'bez wagi i bez zapisanych kalorii zero, nie 70 kg');
  assert.equal(ctxBezWagi.ctx.estimateTrainingKcal({ ...bieg, calories: 640 }), 640, 'zapisane kalorie działają bez wagi');
  assert.equal(ctxBezWagi.ctx.estimateTrainingKcal({ training_type: '__badge__x', calories: 500 }), 0, 'odznaki nie są treningiem');
  for (const w of [0, -5, null, 'abc']) assert.equal(strona({ tdee: 2400, weight_kg: w }).ctx.estimateTrainingKcal(bieg), 0, 'waga ' + w);
  const zWaga = strona({ tdee: 2400, weight_kg: 70 });
  assert.equal(zWaga.ctx.estimateTrainingKcal(bieg), zWaga.W.formaCalories(bieg, 70), 'ten sam wzór co Forma');
  assert.ok(zWaga.ctx.estimateTrainingKcal(bieg) > 0);
  assert.equal(zWaga.ctx.estimateTrainingKcal({ ...bieg, calories: 640 }), 640, 'zapisane mają pierwszeństwo także z wagą');
  assert.equal(zWaga.ctx.estimateTrainingKcal({ training_type: 'Rozbieganie', calories: 99999 }), 5000, 'górny limit zostaje');
  assert.doesNotMatch(NUT, /weight_kg\) \|\| 70|\|\| 70\b/, 'żadnego domyślnego 70 kg');
});

test('(c) bez wagi nie ma wiersza „Trening: -N kcal”', async () => {
  const s = strona({ tdee: 2400 }, [{ training_type: 'Rozbieganie', distance_km: 10, duration: '1:00:00' }]);
  await s.ctx.loadTrainingContext(1500, 2400);
  assert.doesNotMatch(s.el('hero-context').innerHTML, /Trening/);
  assert.match(s.el('hero-context').innerHTML, /Do pułapu: 900 kcal/);
});

test('(b) próg białka bez wagi: kryterium neutralne i brak celu na karcie, nie 70 kg', () => {
  const s = strona({ tdee: 2400 });
  const dzien = { kcal: 2400, protein: 10, fiber: 30, salt: 1, sugar: 10 };
  const bezWagi = s.ctx.gradeDay(dzien, 2400, null, 'maintain');
  const zWaga = s.ctx.gradeDay(dzien, 2400, 70, 'maintain');
  assert.equal(bezWagi.score - zWaga.score, 15 - 5, 'bez wagi neutralne 15 zamiast 5 za niskie białko');
  assert.equal(s.ctx.gradeDay({ ...dzien, protein: 200 }, 2400, 70, 'deficit').score, s.ctx.gradeDay({ ...dzien, protein: 200 }, 2400, 70, 'maintain').score);
  assert.ok(NUT.includes('target: weight ? Math.round(weight * (PROTEIN_GKG[goal] || 1.6)) : null,'));
  assert.ok(NUT.includes('const weight = _profile?.weight_kg > 0 ? _profile.weight_kg : null;'));
});

test('(b) onboarding startuje bez kompletnego profilu (brak tdee), nie tylko bez wiersza', () => {
  const N = fs.readFileSync(path.join(__dirname, '..', 'nutrition.html'), 'utf8');
  assert.ok(N.includes('(!_profile || !_profile.tdee) && !hasDateParam'));
});
