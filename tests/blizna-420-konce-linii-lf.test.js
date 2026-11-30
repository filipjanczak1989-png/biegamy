// Blizna #420 (30.11.2026) — końce linii raz na zawsze: .gitattributes z „* text=auto eol=lf”.
//
// Na Windowsie git ma core.autocrlf=true, więc bez atrybutu eol każdy nowy worktree dostawał CRLF: testy czytające pliki
// (migracje, moduły) padały lokalnie, a CI (Linux) było zielone (blizny 415 i 417 fałszywie czerwone, 29.11). Atrybut eol na pliku
// wygrywa z core.autocrlf. Próba 30.11: świeży worktree z tym plikiem bez na-lf.cjs = 0 plików z CR na dysku, a git add --renormalize
// na origin/main = 0 plików ze zmienioną treścią (tekst w repo był już LF).
// Pilnuje: reguła LF jako pierwsza; żadnego eol=crlf; plik sam bez CR; jawne „binary” dla każdego typu binarnego, który jest w repo
// (pliki z bajtem 0), i dla typowych przyszłych; reguły „bajt w bajt” (vendor, migawka schematu, pliki testu logo) na końcu.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const KORZEN = path.join(__dirname, '..');
const ATR = fs.readFileSync(path.join(KORZEN, '.gitattributes'), 'utf8');
const REGULY = ATR.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
const BINARNE = new Set(REGULY.filter((r) => /^\*\.[a-z0-9]+ binary$/.test(r)).map((r) => r.slice(2, -7)));
const BAJT_W_BAJT = ['vendor/** -text', 'supabase/schema/funkcje/** -text', 'supabase/schema/rls/** -text', 'tests/_dane/logo/** -text'];
const POD_BAJT_W_BAJT = /^(vendor|supabase\/schema\/(funkcje|rls)|tests\/_dane\/logo)\//;
const git = (args) => { try { return execFileSync('git', args, { cwd: KORZEN, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { return null; } };

test('(1) pierwsza reguła: „* text=auto eol=lf”; nigdzie eol=crlf; plik sam bez CR', () => {
  assert.equal(REGULY[0], '* text=auto eol=lf');
  assert.doesNotMatch(ATR, /eol=crlf|text eol=crlf|-crlf/);
  assert.equal(REGULY.filter((r) => /^\* /.test(r)).length, 1, 'jedna reguła dla wszystkich plików');
  assert.ok(!ATR.includes('\r'), '.gitattributes zapisany z LF');
});

test('(2) binaria jawnie: typowe typy oraz KAŻDE rozszerzenie pliku z bajtem 0, który leży w repo', () => {
  for (const r of ['webp', 'png', 'jpg', 'jpeg', 'gif', 'avif', 'heic', 'ico', 'ttf', 'otf', 'woff', 'woff2', 'mp3', 'm4a', 'ogg', 'wav', 'mp4', 'webm', 'pdf', 'glb', 'zip', 'gz', 'wasm'])
    assert.ok(BINARNE.has(r), 'brak „*.' + r + ' binary”');
  assert.ok(!BINARNE.has('svg') && !BINARNE.has('json') && !BINARNE.has('sql'), 'tekst (svg, json, sql) nie jest binarny');
  const brak = new Map();
  const przejdz = (kat) => {
    for (const w of fs.readdirSync(path.join(KORZEN, kat), { withFileTypes: true })) {
      const rel = kat ? kat + '/' + w.name : w.name;
      if (w.isDirectory()) { if (!['.git', 'node_modules'].includes(w.name)) przejdz(rel); continue; }
      if (!w.isFile() || POD_BAJT_W_BAJT.test(rel)) continue;
      const fd = fs.openSync(path.join(KORZEN, rel), 'r'), b = Buffer.alloc(8000), n = fs.readSync(fd, b, 0, 8000, 0); fs.closeSync(fd);
      if (b.subarray(0, n).includes(0)) { const roz = path.extname(rel).slice(1).toLowerCase(); if (!BINARNE.has(roz)) brak.set(roz || '(bez rozszerzenia)', rel); }
    }
  };
  przejdz('');
  assert.deepEqual([...brak.entries()], [], 'pliki binarne bez reguły „binary” (rozszerzenie → przykład)');
});

test('(3) „bajt w bajt” (vendor, migawka schematu, pliki testu logo) zostaje i stoi PO regule LF i binariach (późniejsza reguła wygrywa)', () => {
  const lf = REGULY.indexOf('* text=auto eol=lf'), ostatniaBinarna = Math.max(...REGULY.map((r, i) => (/ binary$/.test(r) ? i : -1)));
  for (const r of BAJT_W_BAJT) {
    const i = REGULY.indexOf(r);
    assert.ok(i >= 0, 'brak „' + r + '”');
    assert.ok(i > lf && i > ostatniaBinarna, '„' + r + '” musi stać po regule LF i binariach');
  }
});

test('(4) git widzi to samo (check-attr z drzewa roboczego): tekst = auto + lf, binaria i vendor bez zamiany', { skip: git(['--version']) === null && 'brak gita' }, () => {
  const out = git(['check-attr', 'text', 'eol', '--', 'js/dzis-nowy.mjs', 'supabase/migrations/20261228_spolecznosc_dzis.sql', 'favicon.ico', 'assets/fonty/BebasNeue-Regular.ttf', 'vendor/x.js', 'tests/_dane/logo/zly.pdf']);
  const a = {}; for (const l of out.trim().split('\n')) { const [p, k, v] = l.split(': '); (a[p] = a[p] || {})[k] = v; }
  for (const p of ['js/dzis-nowy.mjs', 'supabase/migrations/20261228_spolecznosc_dzis.sql']) assert.deepEqual(a[p], { text: 'auto', eol: 'lf' }, p);
  for (const p of ['favicon.ico', 'assets/fonty/BebasNeue-Regular.ttf', 'vendor/x.js', 'tests/_dane/logo/zly.pdf']) assert.equal(a[p].text, 'unset', p + ': bez zamiany końców linii');
});

test('(5) w repo żaden plik tekstowy nie ma CRLF ani mieszanych końców (git ls-files --eol)', { skip: git(['--version']) === null && 'brak gita' }, () => {
  const out = git(['ls-files', '--eol']);
  if (out === null) return;   // poza repo (np. paczka bez .git)
  const zle = out.split('\n').filter((l) => /^i\/(crlf|mixed)\b/.test(l)).map((l) => l.split('\t').pop());
  assert.deepEqual(zle, []);
});
