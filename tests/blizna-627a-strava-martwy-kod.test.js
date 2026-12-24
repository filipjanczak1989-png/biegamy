/* BLIZNA 627a (17.12.2026): martwy kod Stravy usunięty z panelu trenera i z danych dla AI (zasady Stravy: dane tylko dla właściciela, bez AI). Kolumny i tabela Stravy w bazie zostają do osobnej migracji. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r/g, '');

function plikiFunkcji(kat, wynik = []) {
  for (const e of fs.readdirSync(path.join(KORZEN, kat), { withFileTypes: true })) {
    const p = kat + '/' + e.name;
    if (e.isDirectory()) plikiFunkcji(p, wynik);
    else if (/\.(ts|mjs|js)$/.test(e.name)) wynik.push(p);
  }
  return wynik.sort();
}
const FUNKCJE = ['generate-coach-brief', 'generate-training-plan'];
const kodFunkcji = (nazwa) => plikiFunkcji('supabase/functions/' + nazwa).map(czytaj).join('\n');
const TRENER = czytaj('trener.html');

const ZAPIS_ZERA = /input_strava_activities_count:\s*0\s*,/g;
/* wyjątek: zrzuty ekranu „Garmin/Strava” wgrywa człowiek, to nie dane z API Stravy */
const ZRZUTY = /garmin\s*\/\s*strava/gi;

function stravaWFunkcji(kod) {
  const bez = kod.replace(ZAPIS_ZERA, '').replace(ZRZUTY, '');
  const zle = [];
  if (/strava_activities/i.test(bez)) zle.push('tabela strava_activities');
  if (/strava_/i.test(bez)) zle.push('kolumna albo pole strava_*');
  if (/strava/i.test(bez)) zle.push('inne odwołanie do Stravy');
  return zle;
}

/* linki wpisane przez zawodnika (link_strava, strava_link, has_strava) zostają: to nie dane z API Stravy */
function stravaWPanelu(html) {
  const zle = [];
  for (const [opis, re] of [
    ['loadStravaPanel', /loadStravaPanel/],
    ["zakładka ptab('str')", /ptab\(\s*['"]str['"]/],
    ['panel #pstr', /id=["']pstr/],
    ['tabela strava_activities', /strava_activities/],
    ['kolumny połączenia ze Stravą', /strava_athlete_id|strava_connected_at/],
  ]) if (re.test(html)) zle.push(opis);
  const i = html.indexOf('function ptab(n,el){');
  if (i >= 0 && /['"]str['"]/.test(html.slice(i, html.indexOf('\n}\n', i)))) zle.push("'str' w ptab()");
  return zle;
}

/* spójność zakładek panelu zawodnika: przycisk ptab('x') → wpis 'x' w tablicy ptab() → panel <div id="px"> w panel-body, i odwrotnie (panel bez wpisu = resztka po usunięciu) */
function zakladkiPanelu(html) {
  const pasek = /<div class="panel-tabs">([\s\S]*?)<\/div>/.exec(html);
  const p = html.indexOf('<div class="panel-body">');
  const f = html.indexOf('function ptab(n,el){');
  const tablica = f >= 0 ? /^function ptab\(n,el\)\{\n\s*\[([^\]]*)\]\.forEach/.exec(html.slice(f)) : null;
  if (!pasek || p < 0 || f < p || !tablica) return null;
  return {
    przyciski: [...pasek[1].matchAll(/onclick="ptab\('(\w+)'/g)].map((m) => m[1]),
    wpisy: [...tablica[1].matchAll(/'(\w+)'/g)].map((m) => m[1]),
    panele: [...html.slice(p, f).matchAll(/^    <div id="p([a-z]{2,4})"/gm)].map((m) => m[1]),
  };
}
function niespojneZakladki(z) {
  const zle = [];
  for (const x of z.przyciski) if (!z.wpisy.includes(x)) zle.push(`przycisk ptab('${x}') bez wpisu w ptab()`);
  for (const x of z.wpisy) if (!z.panele.includes(x)) zle.push(`wpis '${x}' w ptab() bez panelu p${x}`);
  for (const x of z.panele) if (!z.wpisy.includes(x)) zle.push(`panel p${x} bez wpisu w ptab()`);
  return zle;
}

/* numerowane punkty promptu („N. **…”): kolejny punkt = poprzedni + 1 albo nowa lista od 1 */
function dziuryWNumeracji(kod) {
  const zle = [];
  let poprz = 0;
  kod.split('\n').forEach((linia, i) => {
    const m = /^(\d+)\. \*\*/.exec(linia);
    if (!m) return;
    const n = Number(m[1]);
    if (n !== 1 && n !== poprz + 1) zle.push(`linia ${i + 1}: punkt ${n} po ${poprz}`);
    poprz = n;
  });
  return zle;
}

/* moduły _shared importowane przez funkcję, także pośrednio (moduł _shared importuje inny moduł _shared) */
function modulyShared(kod, czytajModul) {
  const wynik = [];
  const kolejka = [...kod.matchAll(/from\s+["']\.\.\/_shared\/([\w.-]+\.mjs)["']/g)].map((m) => m[1]);
  while (kolejka.length) {
    const m = kolejka.shift();
    if (wynik.includes(m)) continue;
    wynik.push(m);
    for (const d of czytajModul(m).matchAll(/from\s+["']\.\/([\w.-]+\.mjs)["']/g)) kolejka.push(d[1]);
  }
  return wynik.sort();
}
const czytajShared = (m) => czytaj('supabase/functions/_shared/' + m);
/* Prompt briefu uczy kopiowania athlete_id na przykładzie. Przykład to atrapa: identyfikator konta w publicznym repo i w każdym prompcie do modelu byłby danymi osoby. */
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;
const ATRAPA_ID = '00000000-0000-4000-8000-000000000001';
const identyfikatory = (kod) => [...new Set(kod.match(UUID) || [])];

for (const nazwa of FUNKCJE) {
  test(`627a: ${nazwa} nie czyta Stravy i nie podaje jej modelowi`, () => {
    const pliki = plikiFunkcji('supabase/functions/' + nazwa);
    assert.ok(pliki.includes('supabase/functions/' + nazwa + '/index.ts'), 'brak index.ts: ' + pliki.join(', '));
    assert.deepEqual(stravaWFunkcji(kodFunkcji(nazwa)), []);
  });
}

test('627a: input_strava_activities_count zostaje w zapisie planu i jest zawsze 0', () => {
  const plan = kodFunkcji('generate-training-plan');
  assert.equal((plan.match(/input_strava_activities_count/g) || []).length, 1);
  assert.match(plan, /const planInsertPayload: any = \{[^}]*\n\s*input_strava_activities_count: 0,/);
  assert.doesNotMatch(plan, /stravaCount/);
  assert.doesNotMatch(kodFunkcji('generate-coach-brief'), /input_strava/);
});

test('627a: panel trenera bez zakładki i panelu Stravy; pasek zakładek kończy się na Planach', () => {
  assert.ok(TRENER.indexOf('function ptab(n,el){') >= 0, 'brak ptab(): kontrola listy zakładek nic by nie sprawdziła');
  assert.deepEqual(stravaWPanelu(TRENER), []);
  assert.match(TRENER, /onclick="ptab\('tp',this\)"[^\n]*Plany<\/button>\n  <\/div>\n  <div class="panel-body">/);
  assert.match(TRENER, /if \(n === 'tp'\) loadPanelTrainingPlans\(\);/);
});

test('627a: kalendarz bez aktywności Stravy (także u trenera); link wpisany przez zawodnika zostaje', () => {
  const k = czytaj('kalendarz.html');
  for (const re of [/strava_activities/, /_stravaActivities/, /strava_athlete_id/, /stravaHtml/, /stravaAthleteId/]) assert.doesNotMatch(k, re);
  assert.match(k, /<input type="url" id="f-log-strava"/, 'pole „Link Strava \/ Garmin” zostaje');
  assert.match(k, /<div id="ds-strava-card"/, 'karta linku zostaje');
  assert.match(k, /\n      \$\{orphanLogCards\}\n      \$\{logThumbsHtml\}\n/, 'dzień tygodnia bez bloku Stravy');
});

test('627a: zakładki panelu trenera spójne: każdy przycisk ma wpis w ptab(), każdy wpis panel, każdy panel wpis', () => {
  const z = zakladkiPanelu(TRENER);
  assert.ok(z, 'nie znalazłem paska zakładek, panel-body albo tablicy w ptab(): kontrola nic by nie sprawdziła');
  assert.ok(z.przyciski.length >= 10 && z.wpisy.length >= 10 && z.panele.length >= 10, 'za mało zakładek: ' + JSON.stringify(z));
  assert.deepEqual(niespojneZakladki(z), []);
});

test('627a: numerowane punkty promptu planu idą po kolei (punkt o Stravie usunięty, dalsze przenumerowane)', () => {
  const plan = kodFunkcji('generate-training-plan');
  assert.ok((plan.match(/^\d+\. \*\*/gm) || []).length >= 20, 'za mało punktów: kontrola nic by nie sprawdziła');
  assert.deepEqual(dziuryWNumeracji(plan), []);
  assert.match(plan, /\n5\. \*\*Raporty AI o zawodniku\*\*[^\n]*\n[\s\S]*?\n6\. \*\*[^\n]*KOMENTARZ TRENERA/);
});

test('627a: moduły _shared, które importują brief i plan (także pośrednio), też nie czytają Stravy', () => {
  for (const nazwa of FUNKCJE) {
    const moduly = modulyShared(kodFunkcji(nazwa), czytajShared);
    assert.ok(moduly.includes('reguly-treningow.mjs'), nazwa + ': nie widzę importów z _shared, kontrola nic by nie sprawdziła: ' + moduly.join(', '));
    // anonimizuj.mjs (blizna-645) ma słowo „strava” na liście wyrazów, które nie są nazwiskiem; niczego ze Stravy nie czyta
    for (const m of moduly) assert.deepEqual(stravaWFunkcji(czytajShared(m).replace(/^const PYTAJNE_BIEGOWE = .*$/m, '')), [], nazwa + ' → _shared/' + m);
  }
});

test('627a: przykład kopiowania athlete_id w prompcie briefu bez identyfikatora konta (od blizny 645 znacznik OS7)', () => {
  const brief = kodFunkcji('generate-coach-brief');
  assert.match(brief, /athlete_id w odpowiedzi MUSI być DOKŁADNIE skopiowany z pola "id"/, 'nie ma zdania o kopiowaniu athlete_id: kontrola nic by nie sprawdziła');
  assert.match(brief, /skopiowany z pola "id" z danych wejściowych zawodnika, np\. "OS7"/);
  assert.deepEqual(identyfikatory(brief), []);
});

test('samokontrola: detektory łapią usunięty kod Stravy, a przepuszczają to, co zostaje', () => {
  const obcy = 'ab'.repeat(4) + '-cdef-4abc-8def-' + '12'.repeat(6);
  assert.deepEqual(identyfikatory('id "' + obcy.toUpperCase() + '" i "' + ATRAPA_ID + '"'), [obcy.toUpperCase(), ATRAPA_ID], 'UUID (także wielkimi literami) jest łapany');
  for (const stary of [
    'const { data: strava } = await supabase\n    .from("strava_activities")',
    'input_strava_activities_count: context.stats.stravaCount,',
    'strava: !!l.strava_link,',
    '- Strava odłączona / brak sync >7 dni',
    '5. **Strava elevation** — jeśli zawodnik biega w terenie',
  ]) assert.notDeepEqual(stravaWFunkcji(stary), [], 'nie złapał: ' + stary);
  assert.deepEqual(stravaWFunkcji('- Logów ze screenshotami Garmin/Strava: 3\n      input_strava_activities_count: 0,'), []);
  for (const stary of [
    '<button class="ptab" onclick="ptab(\'str\',this)" style="color:#FC4C02;">',
    'async function loadStravaPanel() {',
    '<div id="pstr" style="display:none;">',
    ".select('strava_athlete_id, strava_connected_at')",
    "function ptab(n,el){\n  ['ov','pl','str','tp'].forEach(t=>{});\n}\n",
  ]) assert.notDeepEqual(stravaWPanelu(stary), [], 'nie złapał: ' + stary);
  assert.deepEqual(stravaWPanelu("function ptab(n,el){\n  ['ov','st','tp'].forEach(t=>{});\n}\n<a href=\"${safeExternalHref(l.strava_link)}\">"), []);
  /* spójność zakładek: przycisk bez wpisu, wpis bez panelu, panel bez wpisu (także trzyliterowy, jak dawne pstr) */
  const wzor = (przyciski, wpisy, panele) => '<div class="panel-tabs">\n' + przyciski.map((x) => `    <button class="ptab" onclick="ptab('${x}',this)">${x}</button>\n`).join('') +
    '  </div>\n  <div class="panel-body">\n' + panele.map((x) => `    <div id="p${x}" style="display:none;">\n      <div id="p${x}-content"></div>\n    </div>\n`).join('') +
    "  </div>\n<script>\nfunction ptab(n,el){\n  [" + wpisy.map((x) => `'${x}'`).join(',') + '].forEach(t=>{});\n}\n</script>';
  assert.deepEqual(niespojneZakladki(zakladkiPanelu(wzor(['ov', 'tp'], ['ov', 'pl', 'tp'], ['ov', 'pl', 'tp']))), []);
  assert.notDeepEqual(niespojneZakladki(zakladkiPanelu(wzor(['ov', 'str'], ['ov'], ['ov']))), [], 'przycisk bez wpisu');
  assert.notDeepEqual(niespojneZakladki(zakladkiPanelu(wzor(['ov'], ['ov', 'str'], ['ov']))), [], 'wpis bez panelu');
  assert.notDeepEqual(niespojneZakladki(zakladkiPanelu(wzor(['ov'], ['ov'], ['ov', 'str']))), [], 'panel bez wpisu');
  /* numeracja: usunięty punkt bez przenumerowania (1–4, 6, 7) jest łapany; kilka list od 1 i podpunkty przechodzą */
  assert.notDeepEqual(dziuryWNumeracji('1. **a**\n2. **b**\n3. **c**\n4. **d**\n6. **f**\n7. **g**'), []);
  assert.deepEqual(dziuryWNumeracji('1. **a**\n2. **b**\n   - x\n3. **c**\n\n1. **a**\n2. **b**'), []);
  /* importy _shared: import pośredni jest śledzony, a Strava w nim łapana */
  const pamiec = { 'a.mjs': 'import { b } from "./b.mjs";\nexport { b };', 'b.mjs': 'const T = "strava_activities";' };
  assert.deepEqual(modulyShared('import { b } from "../_shared/a.mjs";', (m) => pamiec[m]), ['a.mjs', 'b.mjs']);
  assert.notDeepEqual(stravaWFunkcji(pamiec['b.mjs']), []);
});
