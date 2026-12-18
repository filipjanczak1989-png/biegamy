/* BLIZNA 601a (11.12.2026): panel trenera (trener.html) na klockach wzornika, część a: pismo (DM Sans zamiast DM Mono i Intera, tabular-nums),
   kolory z tokenów --st-* (stare aliasy, rgba statusów, hexy statusów), teksty bez „AI”. Część b (emoji na ikony) osobno; okienka są z 593.
   WYJĄTKI (opisane, dane): kolory typów treningu (mapy typeColors, typeColors2, tc), paleta awatarów czatu (avColors), fiolet #8b5cf6 (raporty),
   serie wykresów (Chart.js datasets), biel #fff, szare i czarne rgba (nakładki), var(--muted2), var(--purple), var(--r-sm).
   627a: zakładka Stravy (#fc4c02) usunięta razem z martwym kodem Stravy. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const TRENER = fs.readFileSync(path.join(__dirname, '..', 'trener.html'), 'utf8');
const bezKom = (s) => s.replace(/<!--[\s\S]*?-->/g, '').split('\n').filter((l) => !/^\s*(\/\/|\/\*)/.test(l)).join('\n');
const K = bezKom(TRENER);

test('601a (1) pismo: ani jednego DM Mono i Intera, tabular-nums na body', () => {
  assert.equal((K.match(/DM Mono/g) || []).length, 0);
  assert.equal((K.match(/\bInter\b/g) || []).length, 0);
  assert.match(K, /body\{background:var\(--st-tlo\);color:var\(--st-tekst\);font-family:'DM Sans',sans-serif;font-variant-numeric:tabular-nums;/);
});

test('601a (2) kolory: stare aliasy var(--muted|border|accent|fg|card|bg|green|red|yellow|blue) znikły, zostają tylko opisane wyjątki', () => {
  const stare = K.match(/var\(--(?:muted|border2?|accent[23]?|accent-rgb|fg[23]?|card[23]?|bg|green|red|yellow|blue)(?![\w-])/g) || [];
  assert.deepEqual(stare, []);
  const inne = (K.match(/var\(--[a-z0-9-]+/g) || []).filter((x) => !x.startsWith('var(--st-'));
  assert.deepEqual([...new Set(inne)].sort(), ['var(--muted2', 'var(--purple', 'var(--r-sm']);
  assert.ok((K.match(/var\(--st-/g) || []).length >= 1050, 'tokeny użyte');
});

test('601a (3) statusy: rgba zieleni, czerwieni, żółci i akcentu z tokenów -rgb, hexy statusów poza mapami danych znikły', () => {
  assert.doesNotMatch(K, /rgba\((?:61,\s?184,\s?112|34,\s?197,\s?94|224,\s?80,\s?80|232,\s?184,\s?64|232,\s?86,\s?30),/);
  assert.match(K, /rgba\(var\(--st-ok-rgb\),/);
  assert.match(K, /rgba\(var\(--st-blad-rgb\),/);
  assert.match(K, /rgba\(var\(--st-uwaga-rgb\),/);
  assert.match(K, /rgba\(var\(--st-akcent-rgb\),/);
  assert.equal((K.match(/#22c55e\b/g) || []).length, 0);
  const wiersze = K.split('\n').filter((l) => /#(?:3db870|e05050|e8b840|f0ede8|e8561e)\b/i.test(l));
  for (const l of wiersze) assert.match(l, /typeColors|tc = \{|avColors|Chart|datasets|tooltip/, 'hex statusu poza danymi: ' + l.trim().slice(0, 90));
});

test('601a (4) wyjątki danych zostają: kolory typów treningu i paleta awatarów', () => {
  assert.match(K, /const avColors=\['#d4501a','#5090e0','#3db870','#e8b840','#9a6fe8','#e05050'\];/);
  assert.ok((K.match(/#5090e0/g) || []).length >= 10, 'kolory typów w mapach');
  assert.match(K, /backgroundColor:'rgba\(212,80,26,0\.7\)'/, 'serie wykresów');
});

test('601a (5) teksty bez „AI”: widoczne napisy opisują, co się dzieje; w kodzie zostają tylko komunikaty konsoli', () => {
  const wiersze = K.split('\n').filter((l) => /\bAI\b/.test(l));
  for (const l of wiersze) assert.match(l, /console\.(error|warn)\(/, 'AI poza konsolą: ' + l.trim().slice(0, 90));
  assert.ok(TRENER.includes('ik-mozg" aria-hidden="true"></span> Raporty</button>'));
  assert.ok(K.includes('Układamy plan... (10-30 sek)'));
  assert.ok(K.includes('zostaną użyte przy układaniu planu'));
  assert.ok(K.includes('Zapisano. Kolejne plany będą bliższe Twojemu stylowi'));
  assert.ok(K.includes("'Plan ' + athleteName"));
  assert.ok(K.includes("'Auto-zapisany z planu ('"));
  assert.ok(K.includes('Doklej screeny do planu '));
  assert.match(TRENER, /<\/span> Generuj nowy raport\s*\n/);
});

test('601a (6) funkcje bez zmian: skrypty inline się kompilują, escapeHtml i dialogi z 593 na miejscu', () => {
  const re = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g; let m, n = 0;
  while ((m = re.exec(TRENER))) { n++; assert.doesNotThrow(() => new Function(m[1]), 'skrypt ' + n); }
  assert.ok(n >= 10);
  assert.ok(TRENER.includes('<script src="js/dialogi.js">'));
  assert.equal((K.match(/(^|[^A-Za-z0-9_.$])(alert|confirm|prompt)\(/gm) || []).length, 0);
  assert.ok((K.match(/escapeHtml\(/g) || []).length >= 100);
});
