// Blizna #540 (8.12.2026) — zrzut funkcji bazy (tools/funkcje-bazy.js --zrzut) zamienia identyfikatory kont w ciałach funkcji na
// placeholder (wzór blizny 204). Repo jest publiczne; notify_filip_new_athlete ma na produkcji wpisane na sztywno konta trenera
// i zawodnika, więc bez maski każdy zrzut zapisywałby je od nowa. Test nie powtarza żadnej prawdziwej wartości (sam byłby wyciekiem).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { maskujKonta, PLACEHOLDER_KONTA, ZAPYTANIE_KONTA, suma } = require('../tools/funkcje-bazy.js');

const KORZEN = path.join(__dirname, '..');
const KATALOG = path.join(KORZEN, 'supabase', 'schema', 'funkcje');
const UUID = /[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/g;
const A = '11111111-2222-4333-8444-555555555555', B = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee', PLIK = '99999999-8888-4777-8666-555555555555';

test('(1) maska: konto (także wielkimi literami) → placeholder, inny UUID zostaje, tekst bez UUID bez zmian', () => {
  const konta = new Set([A, B]);
  const cialo = `x uuid := '${A}';\ny uuid := '${B.toUpperCase()}';\nlogo := 'https://h/o/${PLIK}.png';`;
  const m = maskujKonta(cialo, konta);
  assert.equal(m, `x uuid := '${PLACEHOLDER_KONTA}';\ny uuid := '${PLACEHOLDER_KONTA}';\nlogo := 'https://h/o/${PLIK}.png';`);
  assert.equal(maskujKonta('select 1;', konta), 'select 1;');
  assert.equal(maskujKonta(null, konta), '');
  assert.equal(maskujKonta(m, konta), m, 'maska jest idempotentna, więc suma bazy i migawki zgadza się po każdym zrzucie');
  assert.equal(suma(maskujKonta(cialo, konta)), suma(m));
});

test('(2) zrzut i porównanie biorą bazę przez maskę; pusta lista kont przerywa zrzut zamiast zapisać ciała bez maski', () => {
  const t = fs.readFileSync(path.join(KORZEN, 'tools/funkcje-bazy.js'), 'utf8').replace(/\r/g, '');
  const zBazy = t.slice(t.indexOf('function zBazy()'), t.indexOf('\n}\n', t.indexOf('function zBazy()')));
  assert.match(zBazy, /const konta = new Set\(zapytaj\(ZAPYTANIE_KONTA, 'konta'\)\.keys\(\)\);/);
  assert.match(zBazy, /if \(!konta\.size\) \{[^}]*process\.exit\(2\); \}/);
  assert.match(zBazy, /for \(const \[k, v\] of f\) f\.set\(k, maskujKonta\(v, konta\)\);/);
  assert.match(t, /function zrzut\(\) \{\n  const baza = zBazy\(\);/);
  for (const z of ['auth.users', 'public.athletes', 'select user_id from public.athletes', 'public.coaches']) assert.ok(ZAPYTANIE_KONTA.includes(z), z);
  assert.doesNotMatch(t, /console\.(log|error)\([^)]*konta\b(?!\.size)/, 'identyfikatory kont nie idą do wyjścia');
});

test('(3) migawka: notify_filip_new_athlete z placeholderami; jedyny UUID w migawce to plik logo próby, który jest też w start-akcji.html', () => {
  const n = fs.readFileSync(path.join(KATALOG, 'notify_filip_new_athlete.sql'), 'utf8');
  assert.equal((n.match(UUID) || []).length, 0);
  assert.equal(n.split(PLACEHOLDER_KONTA).length - 1, 2);
  const zUuid = fs.readdirSync(KATALOG).filter((f) => f.endsWith('.sql') && new RegExp(UUID.source).test(fs.readFileSync(path.join(KATALOG, f), 'utf8')));
  assert.deepEqual(zUuid, ['akcja_proba_firmy.sql']);
  const logo = fs.readFileSync(path.join(KATALOG, 'akcja_proba_firmy.sql'), 'utf8').match(UUID);
  const start = fs.readFileSync(path.join(KORZEN, 'start-akcji.html'), 'utf8');
  for (const u of logo) assert.ok(start.includes("var LOGO_PROBY = '" + u + ".png';"), 'UUID w akcja_proba_firmy to stała nazwa pliku logo próby');
});
