/* BLIZNA 601b (12.12.2026): panel trenera (trener.html), część b: emoji interfejsu na ikony liniowe .ik (css/styl-biegamy.css + nowy css/trener.css).
   Teksty ustawiane przez textContent, showToast, okno, title i placeholder dostały sam tekst bez emoji (znacznik nie działa w tych miejscach).
   WYJĄTKI (opisane, treść): paleta emoji do czatu (insertEmojiCoach), gotowe życzenia dla zawodnika (gratulacje, „km! 💪”), opis „Dodatkowe” zapisywany w treningu,
   regex czyszczący nagłówki raportu, komentarze kodu. Znaki typograficzne ✓ ✕ → ↑ ↓ ↩ ↻ • nie są emoji i zostają. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const R = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(R, p), 'utf8');
const TRENER = czytaj('trener.html');
const TCSS = czytaj('css/trener.css');
const SHARED = czytaj('css/styl-biegamy.css');
const SW = czytaj('sw.js');
const EMO = /\p{Extended_Pictographic}️?|[♥✅❌]/gu;
const WYJATEK = /insertEmojiCoach|emoji-btn|[!.] (?:🔥|💪|👊|🌍|🏆|📈)'|Dodatkowe|#\{1,4\}\\s\*🚨/;

function liniaKodu() {
  const w = []; let blok = false;
  TRENER.split('\n').forEach((l, i) => {
    const tr = l.trim();
    if (blok) { if (tr.includes('*/')) blok = false; return; }
    if (tr.startsWith('/*') && !tr.includes('*/')) { blok = true; return; }
    if (/^(\/\/|\/\*|\*|<!--)/.test(tr)) return;
    const k = Math.min(...[l.indexOf(' // '), l.indexOf('<!--')].filter((x) => x >= 0).concat([1e9]));
    w.push({ n: i + 1, l: l, kod: l.slice(0, k) });
  });
  return w;
}
const WIERSZE = liniaKodu();

test('601b (1) ani jednego emoji w interfejsie: zostają tylko opisane wyjątki treści', () => {
  const zle = WIERSZE.filter((w) => !WYJATEK.test(w.l) && EMO.test(w.kod) && (EMO.lastIndex = 0, true)).map((w) => w.n + ': ' + w.kod.trim().slice(0, 70));
  assert.deepEqual(zle, []);
  const wyj = WIERSZE.filter((w) => WYJATEK.test(w.l) && (w.l.match(EMO) || []).length);
  assert.ok(wyj.length >= 8 && wyj.length <= 20, 'wyjątki treści: ' + wyj.length);
});

test('601b (2) każda użyta ikona .ik-x jest w css/styl-biegamy.css albo css/trener.css; trener.css ma 32 ikony bez kolorów na sztywno (blizna-632: .ik-hantla przeszła do wspólnego arkusza)', () => {
  const uzyte = [...new Set((TRENER.match(/class="ik ik-([a-z-]+)"/g) || []).map((x) => x.replace(/class="ik ik-|"/g, '')))];
  assert.ok(uzyte.length >= 40, 'użytych ikon: ' + uzyte.length);
  const def = (s) => new Set([...s.matchAll(/^\.ik-([a-z-]+) \{ --ik/gm)].map((m) => m[1]));
  const ok = new Set([...def(SHARED), ...def(TCSS)]);
  assert.deepEqual(uzyte.filter((u) => !ok.has(u)), []);
  assert.equal(def(TCSS).size, 32);
  assert.doesNotMatch(TCSS, /#[0-9a-fA-F]{3,6}\b|DM Mono/);
  assert.ok((TCSS.match(/stroke-width='1\.75'/g) || []).length === 32, 'ten sam styl linii co w zestawie');
  for (const n of def(TCSS)) assert.ok(!def(SHARED).has(n), n + ': jedna ikona w jednym arkuszu');
});

test('601b (3) arkusz podpięty w trener.html i w precache sw.js', () => {
  assert.match(TRENER, /<link rel="stylesheet" href="css\/trener\.css">/);
  assert.match(SW, /'\/css\/trener\.css',/);
});

test('601b (4) znacznik ikony nie trafia tam, gdzie nie zadziała: textContent, showToast, okno, title, placeholder', () => {
  const ik = /<span class="ik ik-/;
  const zle = WIERSZE.filter((w) => ik.test(w.l) && /textContent\s*=|showToast\(|okno\(|potwierdz\(|zapytaj\(| title="[^"]*<span|placeholder="[^"]*<span/.test(w.l)).map((w) => w.n);
  assert.deepEqual(zle, []);
  assert.doesNotMatch(TRENER, /showToast\('[^']*<span class="ik/);
});

test('601b (5) przyciski głosowe: ikona przez innerHTML, nie goły tekst; pauza, stop i odtwarzanie', () => {
  assert.match(TRENER, /btn\.innerHTML = '<span class="ik ik-mikrofon" aria-hidden="true"><\/span>';/);
  assert.match(TRENER, /btn\.innerHTML = '<span class="ik ik-stop" aria-hidden="true"><\/span>';/);
  assert.match(TRENER, /btn\.innerHTML = '<span class="ik ik-pauza" aria-hidden="true"><\/span>';/);
  assert.match(TRENER, /btn\.onended = |audio\.onended = \(\) => btn\.innerHTML = '<span class="ik ik-odtworz"/);
});

test('601b (6) bez „AI” w tekstach dla użytkownika (zostają komunikaty konsoli i komentarze)', () => {
  const zle = WIERSZE.filter((w) => /\bAI\b/.test(w.kod) && !/console\.(error|warn|log)\(/.test(w.kod)).map((w) => w.n + ': ' + w.kod.trim().slice(0, 60));
  assert.deepEqual(zle, []);
});

test('601b (7) funkcje bez zmian: skrypty inline się kompilują, escapeHtml na miejscu, brak natywnych okien', () => {
  const re = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g; let m, n = 0;
  while ((m = re.exec(TRENER))) { n++; assert.doesNotThrow(() => new Function(m[1]), 'skrypt ' + n); }
  assert.ok(n >= 10);
  assert.ok((TRENER.match(/escapeHtml\(/g) || []).length >= 100);
  assert.equal((TRENER.match(/(^|[^A-Za-z0-9_.$])(alert|confirm|prompt)\(/gm) || []).length, 0);
});
