// Blizna #421 (30.11.2026) — pełna suita w GitHub Actions zamiast na laptopie (3,8 GB RAM), wynik z laptopa bez przeglądarki.
//
// .github/workflows/testy.yml już puszcza pełną suitę na KAŻDY push (main i gałęzie robocze) i ręcznie; osobny workflow „na gałęzie”
// by go dublował. Doszło: lista czerwonych (tools/ci-czerwone.mjs) jako PUBLICZNA adnotacja „Czerwone testy (N)” (logi wymagają tokenu
// nawet w repo publicznym), tools/ci-wynik.sh <gałąź> czytający ją z API, kolejka przerywająca stare przebiegi gałęzi roboczych, limit czasu.
// Pilnuje: wszystkie gałęzie i ręczne uruchomienie; tylko odczyt, bez sekretów, nic nie wdraża i nie pisze do repo; Node jak lokalnie;
// pełna suita z reporterem; ten sam tytuł adnotacji w workflow i w komendzie wyniku; brak dubla w innych workflow.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const WF = czytaj('.github/workflows/testy.yml');
const BEZ_KOMENTARZY = WF.split('\n').filter((l) => !/^\s*#/.test(l)).join('\n');
const WYNIK = czytaj('tools/ci-wynik.mjs'), REPORTER = czytaj('tools/ci-czerwone.mjs');
const WYNIK_KOD = WYNIK.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
/** node --test uruchomiony z wnętrza testu dziedziczy NODE_TEST_CONTEXT i działa jak podproces rodzica (kod 0): czyste środowisko */
const ENV = (() => { const e = { ...process.env }; delete e.NODE_TEST_CONTEXT; return e; })();
/** reporter jako adres file:// (ścieżka z literą dysku „C:\…” nie jest poprawnym specyfikatorem modułu) */
const REP_URL = require('node:url').pathToFileURL(path.join(KORZEN, 'tools/ci-czerwone.mjs')).href;

test('(1) wyzwalacze: każdy push (main i gałęzie robocze, bez filtra gałęzi) i ręcznie; bez pull_request_target', () => {
  assert.match(BEZ_KOMENTARZY, /\non:\n {2}push:\n {2}workflow_dispatch:\n/, 'push bez filtra gałęzi + workflow_dispatch');
  assert.doesNotMatch(BEZ_KOMENTARZY, /branches(-ignore)?:|tags:|paths(-ignore)?:/, 'żadnego filtra: gałąź robocza nie może wypaść');
  assert.doesNotMatch(BEZ_KOMENTARZY, /pull_request_target|workflow_run|schedule:/);
});

test('(2) tylko odczyt, bez sekretów, nic nie wdraża i nie pisze do repo', () => {
  assert.match(BEZ_KOMENTARZY, /\npermissions:\n {2}contents: read\n/);
  assert.doesNotMatch(BEZ_KOMENTARZY, /: write\b|write-all/, 'żadnego uprawnienia zapisu');
  assert.doesNotMatch(BEZ_KOMENTARZY, /secrets\.|\$\{\{\s*github\.token/, 'bez sekretów i tokenu');
  assert.doesNotMatch(BEZ_KOMENTARZY, /git push|git commit|deploy-pages|upload-pages-artifact|gh-pages|peaceiris|rsync|supabase |gh (pr|release|api|workflow)|curl /, 'nic nie wdraża i nie pisze');
  assert.deepEqual([...BEZ_KOMENTARZY.matchAll(/uses: ([^\s]+)/g)].map((m) => m[1].split('@')[0]).sort(), ['actions/checkout', 'actions/setup-node'], 'tylko checkout i setup-node');
});

test('(3) ubuntu, Node tej samej wersji głównej co lokalnie, pełna suita z reporterem czerwonych, limit czasu, kolejka tylko poza main', () => {
  assert.match(BEZ_KOMENTARZY, /runs-on: ubuntu-latest/);
  const v = /node-version: '(\d+)'/.exec(BEZ_KOMENTARZY);
  assert.ok(v, 'node-version'); assert.equal(v[1], process.versions.node.split('.')[0], 'Node w CI = Node, na którym idą te testy');
  assert.ok(BEZ_KOMENTARZY.includes('run: node --test --test-reporter=spec --test-reporter-destination=stdout --test-reporter=./tools/ci-czerwone.mjs --test-reporter-destination=czerwone.txt tests/*.test.js'));
  assert.match(BEZ_KOMENTARZY, /timeout-minutes: \d+/);
  assert.match(BEZ_KOMENTARZY, /concurrency:\n {2}group: testy-\$\{\{ github\.ref \}\}\n {2}cancel-in-progress: \$\{\{ github\.ref != 'refs\/heads\/main' \}\}/, 'stary przebieg gałęzi roboczej przerywany, main nigdy');
  assert.match(BEZ_KOMENTARZY, /- name: Uruchom self-test silnika generatora\n {8}id: silnik\n {8}if: always\(\)/, 'drugi zestaw zostaje');
});

test('(4) adnotacja: workflow wystawia „Czerwone testy (N)”, a komenda wyniku szuka dokładnie tego tytułu', () => {
  assert.ok(BEZ_KOMENTARZY.includes('echo "::error title=Czerwone testy ($N)::${L}"'));
  assert.ok(BEZ_KOMENTARZY.includes("sed 's/%/%25/g'") && BEZ_KOMENTARZY.includes('ORS="%0A"'), 'znaki specjalne adnotacji kodowane');
  assert.ok(WYNIK.includes("/^(Czerwone testy|Silnik generatora)/"), 'ci-wynik czyta te same tytuły');
  assert.ok(BEZ_KOMENTARZY.includes('::error title=Silnik generatora::'));
});

test('(5) inne workflow nie dublują pełnej suity na push', () => {
  for (const f of fs.readdirSync(path.join(KORZEN, '.github/workflows')).filter((x) => /\.ya?ml$/.test(x) && x !== 'testy.yml'))
    assert.doesNotMatch(czytaj('.github/workflows/' + f), /node --test[^\n]*tests\/\*\.test\.js/, f + ' puszcza pełną suitę drugi raz');
});

test('(6) reporter: wypisuje tylko czerwone (plik:linia — nazwa — błąd), test w describe raz, cały plik gdy padł przed testami', () => {
  const kat = fs.mkdtempSync(path.join(os.tmpdir(), 'ci-czerwone-'));
  try {
    fs.mkdirSync(path.join(kat, 'tests'));
    fs.writeFileSync(path.join(kat, 'tests', 'a.test.js'), "const test = require('node:test'); const assert = require('node:assert/strict');\ntest('zielony', () => {});\ntest('czerwony', () => assert.equal(1, 2, 'jeden to nie dwa'));\ntest.describe('grupa', () => { test.it('w grupie', () => { throw new Error('wybuch'); }); test.it('ok', () => {}); });\n");
    fs.writeFileSync(path.join(kat, 'tests', 'b.test.js'), "throw new Error('padł przed testami');\n");
    fs.writeFileSync(path.join(kat, 'tests', 'c.test.js'), "require('node:test')('ok', () => {});\n");
    const r = spawnSync(process.execPath, ['--test', '--test-reporter=' + REP_URL, '--test-reporter-destination=czerwone.txt', 'tests/a.test.js', 'tests/b.test.js', 'tests/c.test.js'], { cwd: kat, encoding: 'utf8', env: ENV });
    assert.equal(r.status, 1, 'zestaw czerwony');
    assert.deepEqual(fs.readFileSync(path.join(kat, 'czerwone.txt'), 'utf8').trim().split('\n'),
      ['tests/a.test.js:3 — czerwony — jeden to nie dwa', 'tests/a.test.js:4 — w grupie — wybuch', 'tests/b.test.js — cały plik — test failed']);
    const z = spawnSync(process.execPath, ['--test', '--test-reporter=' + REP_URL, '--test-reporter-destination=zielone.txt', 'tests/c.test.js'], { cwd: kat, encoding: 'utf8', env: ENV });
    assert.equal(z.status, 0); assert.equal(fs.existsSync(path.join(kat, 'zielone.txt')) ? fs.readFileSync(path.join(kat, 'zielone.txt'), 'utf8') : '', '', 'zielony zestaw = pusta lista');
  } finally { fs.rmSync(kat, { recursive: true, force: true }); }
  assert.match(REPORTER, /if \(szczegoly\.type === 'suite'\) continue;/);
});

test('(7) komenda wyniku: workflow testy.yml, token tylko ze zmiennej, kody 0/1/2/3, exitCode zamiast exit (Windows), nakładka .sh', () => {
  assert.match(WYNIK, /const WORKFLOW = 'testy\.yml';/);
  assert.match(WYNIK, /process\.env\.GITHUB_TOKEN \|\| process\.env\.GH_TOKEN/);
  assert.doesNotMatch(WYNIK, /gh[pousr]_[A-Za-z0-9]{20,}|github_pat_/, 'żadnego tokenu w kodzie');
  assert.doesNotMatch(WYNIK_KOD, /process\.exit\(/,'process.exit tuż po fetch wywraca libuv na Windowsie');
  for (const k of ['kod: 0', 'kod: 1', 'kod: 2', 'kod: 3']) assert.ok(WYNIK.includes(k), k);
  assert.ok(WYNIK_KOD.includes('const czekaNaNowy = (w.brak || w.starszy) && Date.now() - start < CZEKAJ_NA_NOWY_MS;'), '--czekaj czeka na przebieg świeżego pushu (API ma opóźnienie), ale nie w nieskończoność');
  assert.ok(WYNIK_KOD.includes('if (!(czekaj && (w.wToku || czekaNaNowy) && Date.now() < koniec))'));
  assert.match(czytaj('tools/ci-wynik.sh'), /exec node "\$\(dirname "\$0"\)\/ci-wynik\.mjs" "\$@"/);
});
