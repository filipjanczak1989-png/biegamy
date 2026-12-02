// Blizna #481 (2.12.2026) — tools/ci-wynik.sh pisał „BRAK PRZEBIEGU”, choć „testy” były zielone.
//
//   Zgłoszenie Filipa 18:35: dwa łańcuchy z rzędu (mapki/mapa-spolecznosc b7acf918, spol/brawa-powiadomienia 31ba8c03) stanęły na
//   „BRAK PRZEBIEGU”, a na github.com „testy” i „bramki” były zielone po ~1,5 min.
//   Przyczyna (zmierzona na API 2.12): lista przebiegów Z FILTREM (branch=, head_sha=, event=) idzie przez indeks wyszukiwania GitHuba, spóźniony
//   o dziesiątki minut. Ten sam przebieg #505 był na liście bez filtra, a z filtrem gałęzi dawał 0 przebiegów jeszcze po 25 min; skrypt czekał
//   na „nowy przebieg” najwyżej 3 min. Limit zapytań nie był przyczyną (zostało 48 z 60).
//   Poprawka: najpierw lista BEZ filtra (natychmiastowa) i wybór przebiegu tej gałęzi w skrypcie; filtr gałęzi tylko jako zapas dla starszych.
//   Drugie: „brak odpowiedzi GitHuba” (odmowa, limit zapytań, brak sieci) ma osobny kod wyjścia 4 i osobny komunikat, nie udaje „braku
//   przebiegu”; przy czekaniu skrypt pyta co 45 s i przestaje, gdy zapas zapytań spada poniżej 5. Token tylko ze zmiennej, nigdy na wyjściu.
// Test uruchamia PRAWDZIWY skrypt (node tools/ci-wynik.mjs) z atrapą fetch podłożoną przez --import; sieci nie dotyka.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');

const KORZEN = path.join(__dirname, '..');
const SKRYPT = path.join(KORZEN, 'tools', 'ci-wynik.mjs');
const KOD = fs.readFileSync(SKRYPT, 'utf8').replace(/\r\n/g, '\n');
const ATRAPA = `import fs from 'node:fs';
const sc = JSON.parse(fs.readFileSync(process.env.CI_ATRAPA, 'utf8'));
let n = 0;
globalThis.fetch = async (url, op) => {
  fs.appendFileSync(process.env.CI_ATRAPA_LOG, JSON.stringify({ url, auth: (op && op.headers && op.headers.Authorization) || null, ua: (op && op.headers && op.headers['User-Agent']) || null }) + '\\n');
  const o = sc.kolejno ? sc.odpowiedzi[Math.min(n++, sc.odpowiedzi.length - 1)] : sc.odpowiedzi.find((x) => new RegExp(x.wzor).test(url));
  if (!o) return new Response(JSON.stringify({ message: 'atrapa: brak wzoru' }), { status: 404 });
  if (o.siec) throw Object.assign(new TypeError('fetch failed'), { cause: { code: o.kodBledu || 'ENOTFOUND' } });
  return new Response(o.surowe != null ? o.surowe : JSON.stringify(o.cialo), { status: o.status || 200, headers: o.naglowki || {} });
};
`;
const GAL = 'spol/brawa-powiadomienia';
const przebieg = (dod) => Object.assign({ id: 505, head_branch: GAL, head_sha: '31ba8c03aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', display_title: 'feat(spol): brawa', status: 'completed', conclusion: 'success', created_at: '2026-12-02T17:21:27Z', run_started_at: '2026-12-02T17:21:30Z', html_url: 'https://github.com/x/y/actions/runs/505' }, dod || {});
const lista = (runs, nagl) => ({ status: 200, cialo: { total_count: runs.length, workflow_runs: runs }, naglowki: Object.assign({ 'x-ratelimit-remaining': '48', 'x-ratelimit-reset': '1796238000' }, nagl || {}) });
const BEZ_FILTRA = '/actions/workflows/testy\\.yml/runs\\?per_page=50$', Z_FILTREM = '/actions/workflows/testy\\.yml/runs\\?branch=';

function uruchom(scenariusz, argi = [GAL], env = {}) {
  const kat = fs.mkdtempSync(path.join(os.tmpdir(), 'ci-wynik-'));
  try {
    fs.writeFileSync(path.join(kat, 'atrapa.mjs'), ATRAPA);
    fs.writeFileSync(path.join(kat, 'sc.json'), JSON.stringify(scenariusz));
    const czysty = Object.assign({}, process.env); delete czysty.GITHUB_TOKEN; delete czysty.GH_TOKEN;
    const r = spawnSync(process.execPath, ['--import', pathToFileURL(path.join(kat, 'atrapa.mjs')).href, SKRYPT].concat(argi), {
      cwd: kat, encoding: 'utf8', timeout: 30000,
      env: Object.assign(czysty, { CI_REPO: 'test/repo', CI_ATRAPA: path.join(kat, 'sc.json'), CI_ATRAPA_LOG: path.join(kat, 'log.txt'), CI_WYNIK_ODSTEP_MS: '20' }, env) });
    const log = fs.existsSync(path.join(kat, 'log.txt')) ? fs.readFileSync(path.join(kat, 'log.txt'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
    return { kod: r.status, out: String(r.stdout) + String(r.stderr), log };
  } finally { fs.rmSync(kat, { recursive: true, force: true }); }
}

test('(1) spóźniony indeks GitHuba: przebieg jest na liście bez filtra, z filtrem gałęzi go nie ma → ZIELONE, nie „BRAK PRZEBIEGU”', () => {
  const r = uruchom({ odpowiedzi: [Object.assign({ wzor: BEZ_FILTRA }, lista([przebieg({ head_branch: 'main', id: 506 }), przebieg(), przebieg({ head_branch: 'inna', id: 504 })])), Object.assign({ wzor: Z_FILTREM }, lista([]))] });
  assert.equal(r.kod, 0, r.out); assert.match(r.out, /^ZIELONE\ngałąź spol\/brawa-powiadomienia · commit 31ba8c03 · „feat\(spol\): brawa”/);
  assert.equal(r.log.length, 1, 'jedno zapytanie'); assert.equal(r.log[0].url, 'https://api.github.com/repos/test/repo/actions/workflows/testy.yml/runs?per_page=50', 'pierwsze zapytanie bez filtra gałęzi');
  assert.equal(r.log[0].ua, 'ci-wynik', 'ogólna nazwa klienta');
});

test('(2) wybór przebiegu: najnowszy tej gałęzi (nie innej o podobnej nazwie); starszy spoza listy z filtra; nic = BRAK PRZEBIEGU (kod 3)', () => {
  const dwa = uruchom({ odpowiedzi: [Object.assign({ wzor: BEZ_FILTRA }, lista([przebieg({ head_branch: GAL + '-2', conclusion: 'failure' }), przebieg({ id: 600, status: 'in_progress', conclusion: null }), przebieg({ id: 500, conclusion: 'failure' })]))] });
  assert.equal(dwa.kod, 2, dwa.out); assert.match(dwa.out, /^W TOKU \(in_progress/, 'najnowszy przebieg TEJ gałęzi, nie gałęzi o dłuższej nazwie');
  const stary = uruchom({ odpowiedzi: [Object.assign({ wzor: BEZ_FILTRA }, lista([przebieg({ head_branch: 'main' })])), Object.assign({ wzor: Z_FILTREM }, lista([przebieg({ head_branch: 'obca' }), przebieg({ conclusion: 'cancelled' })]))] });
  assert.equal(stary.kod, 3, stary.out); assert.match(stary.out, /^PRZERWANE/); assert.equal(stary.log.length, 2);
  assert.equal(stary.log[1].url, 'https://api.github.com/repos/test/repo/actions/workflows/testy.yml/runs?branch=spol%2Fbrawa-powiadomienia&per_page=1', 'zapas: filtr gałęzi, zakodowany');
  const brak = uruchom({ odpowiedzi: [Object.assign({ wzor: BEZ_FILTRA }, lista([przebieg({ head_branch: 'main' })])), Object.assign({ wzor: Z_FILTREM }, lista([]))] });
  assert.equal(brak.kod, 3); assert.match(brak.out, /^BRAK PRZEBIEGU „testy” dla gałęzi spol\/brawa-powiadomienia/);
});

test('(3) GitHub nie odpowiada: limit zapytań, odmowa, sieć, zła odpowiedź → kod 4 i komunikat inny niż „brak przebiegu”', () => {
  const lim = uruchom({ odpowiedzi: [{ wzor: BEZ_FILTRA, status: 403, cialo: { message: 'API rate limit exceeded' }, naglowki: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1796238000' } }] });
  assert.equal(lim.kod, 4, lim.out); assert.match(lim.out, /^GITHUB NIE DAŁ ODPOWIEDZI \(to nie znaczy „brak przebiegu”\): LIMIT ZAPYTAŃ API GitHuba wyczerpany \(odnowi się o \d\d:\d\d\); z tokenem w zmiennej GITHUB_TOKEN albo GH_TOKEN/);
  assert.match(lim.out, /Wynik sprawdź ręcznie: https:\/\/github\.com\/test\/repo\/actions\/workflows\/testy\.yml/); assert.doesNotMatch(lim.out, /BRAK PRZEBIEGU/);
  const r429 = uruchom({ odpowiedzi: [{ wzor: BEZ_FILTRA, status: 429, cialo: {}, naglowki: { 'retry-after': '60' } }] });
  assert.equal(r429.kod, 4); assert.match(r429.out, /LIMIT ZAPYTAŃ/);
  const odm = uruchom({ odpowiedzi: [{ wzor: BEZ_FILTRA, status: 500, cialo: {} }] });
  assert.equal(odm.kod, 4); assert.match(odm.out, /GitHub odmówił odpowiedzi: HTTP 500/); assert.doesNotMatch(odm.out, /LIMIT/);
  const z403 = uruchom({ odpowiedzi: [{ wzor: BEZ_FILTRA, status: 403, cialo: {}, naglowki: { 'x-ratelimit-remaining': '30' } }] });
  assert.equal(z403.kod, 4); assert.match(z403.out, /GitHub odmówił odpowiedzi: HTTP 403/, '403 przy zapasie zapytań to odmowa, nie limit');
  const siec = uruchom({ odpowiedzi: [{ wzor: BEZ_FILTRA, siec: true }] });
  assert.equal(siec.kod, 4); assert.match(siec.out, /nie da się połączyć z API GitHuba \(ENOTFOUND\)/);
  const zla = uruchom({ odpowiedzi: [{ wzor: BEZ_FILTRA, surowe: '<html>' }] });
  assert.equal(zla.kod, 4); assert.match(zla.out, /odpowiedź, której nie da się odczytać/);
  const drugie = uruchom({ odpowiedzi: [Object.assign({ wzor: BEZ_FILTRA }, lista([])), { wzor: Z_FILTREM, status: 502, cialo: {} }] });
  assert.equal(drugie.kod, 4, 'błąd zapytania zapasowego też jest „bez odpowiedzi”, nie „brak przebiegu”');
});

test('(4) token tylko ze zmiennej: idzie w nagłówku, nigdy na wyjście (także w komunikacie błędu)', () => {
  const T = 'ghp_TESTOWYtoken1234567890abcdefXYZ';
  const r = uruchom({ odpowiedzi: [Object.assign({ wzor: BEZ_FILTRA }, lista([przebieg()]))] }, [GAL], { GITHUB_TOKEN: T });
  assert.equal(r.kod, 0); assert.equal(r.log[0].auth, 'Bearer ' + T); assert.ok(!r.out.includes(T));
  const g = uruchom({ odpowiedzi: [Object.assign({ wzor: BEZ_FILTRA }, lista([przebieg()]))] }, [GAL], { GH_TOKEN: T });
  assert.equal(g.log[0].auth, 'Bearer ' + T, 'GH_TOKEN też');
  const bez = uruchom({ odpowiedzi: [Object.assign({ wzor: BEZ_FILTRA }, lista([przebieg()]))] });
  assert.equal(bez.log[0].auth, null, 'bez tokenu bez nagłówka');
  const blad = uruchom({ odpowiedzi: [{ wzor: BEZ_FILTRA, status: 403, cialo: {}, naglowki: { 'x-ratelimit-remaining': '0' } }] }, [GAL], { GITHUB_TOKEN: T });
  assert.equal(blad.kod, 4); assert.ok(!blad.out.includes(T)); assert.doesNotMatch(blad.out, /z tokenem w zmiennej/, 'z tokenem nie radzimy ustawić tokenu');
  const siec = uruchom({ odpowiedzi: [{ wzor: BEZ_FILTRA, siec: true, kodBledu: 'zly adres ' + T }] }, [GAL], { GITHUB_TOKEN: T });
  assert.equal(siec.kod, 4); assert.ok(!siec.out.includes(T), 'token w treści błędu sieci zamaskowany'); assert.ok(siec.out.includes('nie da się połączyć z API GitHuba (zly adres ***)'), siec.out);
  assert.doesNotMatch(KOD, /gh[pousr]_[A-Za-z0-9]{20,}|github_pat_/, 'żadnego tokenu w kodzie');
});

test('(5) --czekaj: czeka na koniec przebiegu; przestaje z kodem 4, gdy zapas zapytań spada poniżej 5; odstęp z kodu 45 s', () => {
  const ok = uruchom({ kolejno: true, odpowiedzi: [lista([przebieg({ status: 'in_progress', conclusion: null })]), lista([przebieg({ status: 'in_progress', conclusion: null })]), lista([przebieg()])] }, [GAL, '--czekaj']);
  assert.equal(ok.kod, 0, ok.out); assert.equal(ok.log.length, 3); assert.match(ok.out, /W TOKU \(in_progress, od \d+ min\) … sprawdzę za 0 s\n/); assert.match(ok.out, /\nZIELONE\n/);
  const malo = uruchom({ kolejno: true, odpowiedzi: [lista([przebieg({ status: 'queued', conclusion: null })], { 'x-ratelimit-remaining': '4' })] }, [GAL, '--czekaj']);
  assert.equal(malo.kod, 4, malo.out); assert.equal(malo.log.length, 1, 'nie zużywa reszty limitu');
  assert.match(malo.out, /GITHUB NIE DAŁ ODPOWIEDZI \(to nie znaczy „brak przebiegu”\): zostało 4 zapytań do API \(limit odnowi się o \d\d:\d\d\), przestaję czekać\./);
  const bezCzekania = uruchom({ odpowiedzi: [Object.assign({ wzor: BEZ_FILTRA }, lista([przebieg({ status: 'queued', conclusion: null })]))] });
  assert.equal(bezCzekania.kod, 2, 'bez --czekaj: w toku = kod 2, jedno zapytanie'); assert.equal(bezCzekania.log.length, 1);
  assert.ok(KOD.includes("const ODSTEP_MS = Number(process.env.CI_WYNIK_ODSTEP_MS) > 0 ? Number(process.env.CI_WYNIK_ODSTEP_MS) : 45000;"));
  assert.ok(KOD.includes('const MIN_ZAPAS = 5;'));
});

test('(6) czerwone: lista czerwonych testów z adnotacji jak dotąd (kod 1); nakładka .sh i opis kodów', () => {
  const r = uruchom({ odpowiedzi: [Object.assign({ wzor: BEZ_FILTRA }, lista([przebieg({ conclusion: 'failure' })])),
    { wzor: '/actions/runs/505/jobs$', cialo: { jobs: [{ id: 77, steps: [{ name: 'node --test', conclusion: 'failure' }] }] } },
    { wzor: '/check-runs/77/annotations$', cialo: [{ annotation_level: 'failure', title: 'Czerwone testy (1)', message: 'tests/x.test.js:3 — a — b' }] }] });
  assert.equal(r.kod, 1, r.out); assert.match(r.out, /^CZERWONE\n[^\n]*\npadło: node --test\nCzerwone testy \(1\):\n  tests\/x\.test\.js:3 — a — b\nhttps:\/\/github\.com\/x\/y\/actions\/runs\/505$/m);
  assert.match(KOD, /Kody wyjścia: 0 zielone, 1 czerwone, 2 w toku, 3 brak przebiegu \/ przerwany, 4 GitHub nie dał odpowiedzi \(odmowa, limit zapytań, brak sieci\)\./);
  assert.match(fs.readFileSync(path.join(KORZEN, 'tools', 'ci-wynik.sh'), 'utf8'), /Kody: 0 zielone, 1 czerwone, 2 w toku, 3 brak przebiegu \/ przerwany, 4 GitHub nie dał odpowiedzi/);
});
