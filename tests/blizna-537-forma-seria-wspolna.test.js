/* blizna-537 (plan CTL/ATL, krok 2; Filip 8.12.2026): window.formaSeria w sb.js przepisana 1:1 z wzorca
   (formaSeria w supabase/functions/_shared/reguly-treningow.mjs) plus porównanie wyników w bramce reguł (część F).
   ⚠️ W tej paczce NIKT nowej funkcji nie woła: stare pętle zostają, więc żadna liczba na ekranie się nie zmienia.
      Test (4) tego pilnuje. Krok, który przepina pierwszą pętlę, zmienia test (4) świadomie, w tej samej paczce. */
'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { zaladujSb } = require('./_srodowisko.js');

const KORZEN = path.join(__dirname, '..');
const SB = 'sb' + '.js';
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8');
const wzorzec = () => import('file://' + path.join(KORZEN, 'supabase/functions/_shared/reguly-treningow.mjs').replace(/\\/g, '/'));
const goly = (x) => JSON.parse(JSON.stringify(x));
const DOBA = 864e5, T0 = Date.UTC(2026, 11, 8, 11, 0, 0);

/* losowe historie ze stałego ziarna: te same przy każdym biegu, żadnych danych osób */
function losowe(ile) {
  let s = 537; const los = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  const z = (t) => t[Math.floor(los() * t.length)];
  const TYPY = ['Spokojny', 'Długi', 'Interwały', 'Tempo', 'Start', 'Rower', 'Odpoczynek', 'Spacer', ' wybieganie ', 'Coś nowego', '', null];
  const CZASY = ['45:00', '1:45:00', '30', '2:10:30', '0:00', '', 'abc', '59:59', '6:10:00', null];
  const SAMOP = ['good', 'mid', 'bad', 'great', null, 'inne'];
  const wynik = [];
  for (let i = 0; i < ile; i++) {
    const logi = [], zasieg = z([10, 40, 100, 200]), gestosc = z([0.15, 0.4, 0.8]), dziura = los() < 0.4 ? [Math.floor(los() * zasieg), 25 + Math.floor(los() * 30)] : null;
    const odpoczynekOd = los() < 0.25 ? 20 + Math.floor(los() * 25) : -1;
    for (let d = zasieg; d >= 0; d--) {
      if (dziura && d <= dziura[0] && d > dziura[0] - dziura[1]) continue;
      if (d < odpoczynekOd) continue;
      if (los() > gestosc) continue;
      const kiedy = new Date(T0 - d * DOBA + Math.floor(los() * 24) * 36e5 - 11 * 36e5);
      const wpis = { duration: z(CZASY), training_type: z(TYPY), feel: z(SAMOP) };
      if (los() < 0.1) wpis.date = kiedy; else if (los() < 0.1) wpis.date = kiedy.toISOString().slice(0, 10); else wpis.logged_at = kiedy.toISOString().replace('.000Z', '+00:00');
      logi.push(wpis); if (los() < 0.15) logi.push(Object.assign({}, wpis, { duration: '20:00' }));
    }
    const opcje = { koniec: new Date(T0 + Math.floor((los() - 0.5) * 48) * 36e5) };
    const dni = z([undefined, 7, 30, 90, 180]); if (dni !== undefined) opcje.dni = dni;
    const strefa = z([undefined, undefined, 'Europe/Warsaw', 'UTC', 'America/New_York']); if (strefa !== undefined) opcje.strefa = strefa;
    wynik.push([logi, opcje]);
  }
  return wynik;
}

test('(1) window.formaSeria oddaje to samo co wzorzec: 150 losowych historii, każde pole i cała seria', async () => {
  const W = await wzorzec(), sb = zaladujSb();
  assert.equal(typeof sb.formaSeria, 'function'); assert.equal(typeof sb.formaKluczDaty, 'function');
  const strefy = new Set(); let niezerowe = 0, zZasiewem = 0, zResetemWOknie = 0;
  for (const [logi, opcje] of losowe(150)) {
    const a = goly(sb.formaSeria(logi, opcje)), b = goly(W.formaSeria(logi, opcje));
    assert.deepEqual(a, b, 'rozjazd z wzorcem przy opcjach ' + JSON.stringify(opcje) + ' i ' + logi.length + ' wpisach');
    strefy.add(b.forma); if (b.ctl > 0) niezerowe++; if (b.seed > 0) zZasiewem++;
    if (b.blok_start && b.seria.length && b.blok_start > b.seria[0].dzien) zResetemWOknie++;
  }
  assert.deepEqual([...strefy].sort(), ['neutralna', 'obciążenie', 'optimum', 'przeciążenie', 'świeżość'], 'próbki przechodzą przez wszystkie pięć stref formy');
  assert.ok(niezerowe >= 90, 'niezerowych ' + niezerowe); assert.ok(zZasiewem >= 75, 'z zasiewem ' + zZasiewem); assert.ok(zResetemWOknie >= 20, 'z początkiem bloku w oknie ' + zResetemWOknie);
});

test('(2) wywołania skrajne jak we wzorcu: bez opcji, bez listy, koniec jako tekst, klucz daty', async () => {
  const W = await wzorzec(), sb = zaladujSb();
  const logi = [3, 2, 1].map((d) => ({ logged_at: new Date(T0 - d * DOBA).toISOString(), duration: '50:00', training_type: 'Tempo', feel: 'mid' }));
  for (const [l, o] of [[null, { koniec: new Date(T0) }], [undefined, { koniec: new Date(T0) }], [[], { koniec: new Date(T0), dni: 0 }], [logi, { koniec: '2026-12-08T11:00:00Z' }], [logi, { koniec: T0, dni: 14 }], [logi, { koniec: new Date(T0), dni: undefined, strefa: undefined }]]) {
    assert.deepEqual(goly(sb.formaSeria(l, o)), goly(W.formaSeria(l, o)), JSON.stringify(o));
  }
  const bez = sb.formaSeria(logi), bezW = W.formaSeria(logi);
  assert.equal(bez.seria.length, 91); assert.equal(bez.seria.length, bezW.seria.length); assert.equal(bez.seed, bezW.seed); assert.equal(bez.blok_start, bezW.blok_start);
  for (const [d, s] of [[new Date(Date.UTC(2026, 11, 7, 23, 30)), undefined], [new Date(Date.UTC(2026, 11, 7, 23, 30)), 'UTC'], ['2026-07-01T22:30:00Z', 'Europe/Warsaw'], [T0, 'America/New_York']]) {
    assert.equal(sb.formaKluczDaty(d, s), W.kluczDaty(d, s));
  }
  assert.equal(sb.formaKluczDaty(new Date(Date.UTC(2026, 11, 7, 23, 30))), '2026-12-08', 'pół godziny po północy w Warszawie to już 8 grudnia');
});

test('(3) wynik nie zależy od strefy urządzenia (stare pętle zależały: pomiar z blizny 536)', async () => {
  const W = await wzorzec(), stara = process.env.TZ, probki = losowe(12), wyniki = [];
  try {
    for (const tz of ['Europe/Warsaw', 'UTC', 'America/New_York', 'Pacific/Auckland']) {
      process.env.TZ = tz; const sb = zaladujSb();
      wyniki.push(JSON.stringify(probki.map(([l, o]) => sb.formaSeria(l, o))));
    }
  } finally { if (stara === undefined) delete process.env.TZ; else process.env.TZ = stara; }
  assert.equal(new Set(wyniki).size, 1, 'ta sama historia daje inny wynik w innej strefie urządzenia');
  assert.equal(wyniki[0], JSON.stringify(probki.map(([l, o]) => W.formaSeria(l, o))));
});

test('(4) nową funkcję wołają: renderFormaForAthlete w sb.js (543) oraz odprawa, projekcja i alerty trenera (544); pętle compare.html zostają', () => {
  const pliki = fs.readdirSync(KORZEN).filter((f) => /\.(html|js)$/.test(f))
    .concat(fs.readdirSync(path.join(KORZEN, 'js')).filter((f) => /\.(js|mjs)$/.test(f)).map((f) => 'js/' + f));
  assert.ok(pliki.includes(SB) && pliki.includes('zawodnik.html') && pliki.includes('trener.html') && pliki.includes('compare.html') && pliki.length >= 30, 'przeszukano ' + pliki.length);
  const trafienia = [];
  for (const p of pliki) {
    const t = czytaj(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/[^\n]*/g, '$1');
    for (const m of t.matchAll(/formaSeria|formaKluczDaty/g)) trafienia.push(p + ': ' + t.slice(Math.max(0, m.index - 22), m.index + 26).replace(/\s+/g, ' '));
  }
  assert.deepEqual(trafienia.map((x) => x.split(':')[0]).filter((p) => p !== SB), ['trener.html', 'trener.html', 'trener.html'], 'nowa funkcja użyta w nieznanym miejscu: ' + trafienia.join(' | '));
  /* blizna-553: dwa nowe użycia formaKluczDaty w rysowniku słupków obciążenia (tydzień warszawski zamiast zegara urządzenia) */
  assert.equal(trafienia.length, 10, trafienia.join(' | '));
  {
    const z = czytaj('zawodnik.html'), tr = czytaj('trener.html');
    assert.ok(!z.includes('formaSeria('), 'blizna-548: zawodnik.html nie liczy formy sam (blok gotowości zdjęty, karta bierze liczby z zakładki)');
    assert.equal(tr.split('const _fsT = window.formaSeria(logs || [], { koniec: new Date(), dni: 90 });').length, 2, 'projekcja');
    assert.equal(tr.split('const _fsP = window.formaSeria(p.logi, { koniec: new Date(), dni: 90 });').length, 2, 'alerty');
    for (const stare of ['_seedO', '_blkO', '_seedT', '_blkT', '_seedP', '_blkP', '(1 / 42)', '(1/7)']) assert.ok(!(z + tr).replace(/ctl \+= \(t - ctl\) \* \(1\/42\); atl \+= \(t - atl\) \* \(1\/7\); seria\.push/, '').includes(stare), 'została część własnej pętli: ' + stare);
  }
  {
    const s = czytaj(SB), a = s.indexOf('\n  window.renderFormaForAthlete = async function('), cialo = s.slice(a, s.indexOf('\n  };\n', a));
    assert.equal(cialo.split('window.formaSeria(logs || [], { koniec: today, dni: 90 })').length, 2, 'zakładka bierze historię formy z formaSeria');
    assert.equal(cialo.split('const todayDateStr = window.formaKluczDaty(today);').length, 2, 'dziś w czasie warszawskim, z tej samej funkcji');
    for (const stare of ['_seedVal', '_seedBlockStart', 'dailyTRIMP', 'CTL_DAYS', '_localYMD']) assert.ok(!cialo.includes(stare), 'w renderFormaForAthlete została część własnej pętli: ' + stare);
  }
  const sb = czytaj(SB);
  assert.match(sb, /\n  window\.formaKluczDaty = function\(d, strefa\) \{/); assert.match(sb, /\n  window\.formaSeria = function\(logi, opcje\) \{/); assert.match(sb, /\n    const kluczDaty = window\.formaKluczDaty;/);
  for (const stare of ['window.computeFormaStats = function', 'window.computeFormaSeries = function', 'window.computeFormaProjection = function', 'window.renderFormaForAthlete = async function']) assert.equal(sb.split(stare).length, 2, stare);
});

test('(5) bramka reguł: część F zielona, samokontrola łapie zepsutą kopię i zgodność na zerach', () => {
  const bieg = (...a) => spawnSync(process.execPath, [path.join(KORZEN, 'tools/bramka-reguly.js'), ...a], { encoding: 'utf8', timeout: 100000 });
  const r = bieg();
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const m = /część F: forma \(CTL\/ATL\/TSB\) — (\d+) próbek, obie kopie zgodne co do pola, (\d+) z niezerową formą/.exec(r.stdout);
  assert.ok(m, r.stdout); assert.ok(Number(m[1]) >= 17 && Number(m[2]) >= 15, m[0]);
  const s = bieg('--samokontrola');
  assert.equal(s.status, 0, s.stdout + s.stderr);
  for (const linia of ['✓ samokontrola: zepsuta kopia funkcji formy ZŁAPANA (5 odmian)', '✓ samokontrola: zgodna para funkcji formy PRZEPUSZCZONA', '✓ samokontrola: dwie kopie oddające same zera ZŁAPANE (próg niezerowych działa)']) assert.ok(s.stdout.includes(linia), linia + '\n' + s.stdout);
  assert.doesNotMatch(s.stdout, /✗/);
  const b = czytaj('tools/bramka-reguly.js');
  assert.match(b, /const MIN_PROBEK_FORMY = 17;/); assert.match(b, /const MIN_PROBEK_FORMY_NIEZEROWYCH = 15;/);
  assert.match(b, /zlapanyBol && przepuszcza && formaOk\) \? 0 : 1\)/, 'wynik samokontroli części F wchodzi do kodu wyjścia');
});

test('(6) bramka naprawdę pada: kopia repo z ruszoną jedną stroną daje kod 1 i wskazuje część F', () => {
  const os = require('node:os');
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'b537-'));
  const WZ = 'supabase/functions/_shared/reguly-treningow.mjs';
  try {
    const kop = (rel) => { const b = path.join(T, rel); fs.mkdirSync(path.dirname(b), { recursive: true }); fs.copyFileSync(path.join(KORZEN, rel), b); };
    for (const rel of [SB, 'zawodnik.html', 'tools/bramka-reguly.js', 'tests/_srodowisko.js', WZ, 'supabase/functions/_shared/domknij-plan.mjs', 'supabase/functions/_shared/typ-aktywnosci.mjs']) kop(rel);
    for (const f of fs.readdirSync(path.join(KORZEN, 'js'))) if (fs.statSync(path.join(KORZEN, 'js', f)).isFile()) kop('js/' + f);
    for (const ef of ['generate-athlete-report', 'generate-coach-brief', 'generate-training-plan', 'intervals-sync', 'intervals-webhook']) kop('supabase/functions/' + ef + '/index.ts');
    const bieg = () => spawnSync(process.execPath, [path.join(T, 'tools/bramka-reguly.js')], { encoding: 'utf8', timeout: 100000 });
    const podmien = (rel, a, c) => { const t = fs.readFileSync(path.join(T, rel), 'utf8'); assert.equal(t.split(a).length, 2, 'kotwica: ' + a); fs.writeFileSync(path.join(T, rel), t.replace(a, () => c)); return t; };
    const czysta = bieg();
    assert.equal(czysta.status, 0, 'kopia bez zmian ma przejść:\n' + czysta.stdout + czysta.stderr);

    const sbPrzed = podmien(SB, '      ctl += (t - ctl) / 42;\n      atl += (t - atl) / 7;\n      seria.push(', '      ctl += (t - ctl) / 42;\n      atl += (t - atl) / 8;\n      seria.push(');
    const a = bieg();
    assert.equal(a.status, 1, 'ruszona funkcja w sb.js ma zatrzymać bramkę:\n' + a.stdout);
    assert.match(a.stdout, /⚠ część F: forma „[^”]+”: (atl|tsb|seria\[\d+\]\.atl): sb\.js=\S+ vs _shared=\S+ — kopie się rozjechały/);
    fs.writeFileSync(path.join(T, SB), sbPrzed);

    podmien(WZ, '    ctl += (t - ctl) / 42;', '    ctl += (t - ctl) / 45;');
    const b = bieg();
    assert.equal(b.status, 1, 'ruszony wzorzec ma zatrzymać bramkę:\n' + b.stdout);
    assert.match(b.stdout, /⚠ część F: forma „/);
    assert.doesNotMatch(b.stdout, /część F: forma \(CTL\/ATL\/TSB\) — \d+ próbek, obie kopie zgodne/);
  } finally { fs.rmSync(T, { recursive: true, force: true }); }
});
