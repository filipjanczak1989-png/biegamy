/* BLIZNA 591 (11.12.2026): limit pliku zdjęcia przepisu w kolejce 60 -> 75 KB (kubełek przepisy-zdjecia-pub ma 100 KB); migracja 20261270 zeruje próby przepisów bez zdjęcia,
   które wyczerpały 3 próby przez ten limit (Pizza: 65331 B i 61689 B). Test kształtu; baza: tools/zdjecia-reset-test.sh. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const czytaj = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');

test('LIMIT_BAJTOW = 75 KB, poniżej limitu kubełka (100 KB = 102400 B z migracji 20261266)', async () => {
  const P = await import(pathToFileURL(path.join(__dirname, '..', 'supabase/functions/_shared/zdjecie-przepisu-prompt.mjs')).href);
  assert.equal(P.LIMIT_BAJTOW, 75 * 1024);
  const m266 = czytaj('supabase/migrations/20261266_przepisy_zdjecia_biblioteka.sql');
  assert.ok(m266.includes('102400'));
  assert.ok(P.LIMIT_BAJTOW < 102400);
});

test('kolejka bierze limit ze wspólnego modułu (jedno źródło prawdy), bez własnej stałej bajtów', () => {
  const dod = czytaj('supabase/functions/_shared/zdjecie-przepisu.mjs');
  assert.ok(dod.includes('LIMIT_BAJTOW') && dod.includes('from "./zdjecie-przepisu-prompt.mjs"'));
  assert.ok(!/\b(61440|76800|\d+ \* 1024)\b/.test(czytaj('supabase/functions/zdjecia-przepisow-kolejka/index.ts') + czytaj('supabase/functions/zdjecia-przepisow-kolejka/kolejka.mjs')));
});

test('migracja 20261270: zeruje próby tylko przepisom BEZ zdjęcia z 3 próbami, guard na kolumnę, bez db push; WYCOFANIE bez zmian w bazie', () => {
  const m = czytaj('supabase/migrations/20261270_przepisy_zdjecia_proby_reset.sql');
  const w = czytaj('supabase/migrations/20261270_WYCOFANIE_przepisy_zdjecia_proby_reset.sql');
  assert.ok(m.includes('set zdjecie_proby = 0, zdjecie_proba_at = null, zdjecie_blad = null'));
  assert.ok(m.includes('where zdjecie_sciezka is null and zdjecie_proby >= 3;'));
  assert.equal((m.match(/\bupdate public\.recipes\b/g) || []).length, 1);
  assert.ok(!/\b(delete|drop|truncate|alter)\b/i.test(m.replace(/--.*$/gm, '')));
  assert.ok(m.includes("column_name = 'zdjecie_proby'"));
  assert.ok(!/\b(update|delete|drop|alter|insert)\b/i.test(w.replace(/--.*$/gm, '')));
});

test('test po wdrożeniu (bez zmiennych) sprawdza STAN bazy bez wstawiania danych; efekt migracji na świeżym wierszu tylko w trybie z migracją (591b)', () => {
  const po = czytaj('tools/zdjecia-reset-po-wdrozeniu.sql');
  const sh = czytaj('tools/zdjecia-reset-test.sh');
  assert.ok(!/\binsert\b|\bupdate\b|\bdelete\b/i.test(po.replace(/--.*$/gm, '')), 'bez zapisu w teście po wdrożeniu');
  assert.ok(po.includes('Z5') && po.includes('zdjecie_sciezka is null and x.zdjecie_proby >= 3'));
  assert.ok(po.includes('TESTY ZDJECIA RESET ZIELONE'));
  for (const f of ['ZDR_Z_MIGRACJA', 'ZDR_BEZ_MIGRACJI', 'ZDR_PODSUN_WYCZERPANY', 'zdjecia-reset-po-wdrozeniu.sql']) assert.ok(sh.includes(f), f);
  const przed = czytaj('tools/zdjecia-reset-po.sql');
  assert.ok(przed.includes('Z1'), 'Z1 (efekt migracji) zostaje w trybie z migracją');
});
