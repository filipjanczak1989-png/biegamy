// Blizna #538 (8.12.2026) — migawka funkcji bazy odświeżona po 20261258 (Forma): node tools/funkcje-bazy.js --zrzut. Migawka stała od
// dawna (111 obiektów przy 262 w bazie), więc zrzut dołożył 151 plików, a 8 zmienił (notify_filip_new_athlete celowo zostaje z main, UUID kont); prawdziwa zmiana tej paczki to suma_biegowa na
// wspólnym parserze czasu i dwie nowe funkcje Formy. Test pilnuje, żeby migawka znów nie rozjechała się z migracją 20261258 i ze sobą.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const KATALOG = path.join(__dirname, '..', 'supabase', 'schema', 'funkcje');
const czytaj = (n) => fs.readFileSync(path.join(KATALOG, n), 'utf8');
const sumy = () => czytaj('SUMY.txt').split('\n').filter((l) => /^[0-9a-f]{16,}  \S+$/.test(l)).map((l) => l.split('  ')[1]);

test('(1) suma_biegowa w migawce liczy czas przez forma_czas_s, bez własnego parsera', () => {
  const s = czytaj('suma_biegowa.sql');
  assert.match(s, /public\.forma_czas_s\(t\.duration\)/);
  assert.doesNotMatch(s, /split_part\(t\.duration/);
});

test('(2) funkcje Formy są w migawce: forma_czas_s i forma_statystyki (security definer, pusty search_path)', () => {
  assert.match(czytaj('forma_czas_s.sql'), /FUNCTION public\.forma_czas_s\(p_czas text\)/);
  const f = czytaj('forma_statystyki.sql');
  assert.match(f, /FUNCTION public\.forma_statystyki\(p_athlete_id uuid\)/);
  assert.match(f, /SECURITY DEFINER/);
  assert.match(f, /SET search_path TO ''/);
});

test('(3) SUMY.txt i pliki to ten sam zbiór, liczba w nagłówku się zgadza, końce linii LF', () => {
  const lista = sumy();
  const pliki = fs.readdirSync(KATALOG).filter((f) => f.endsWith('.sql')).map((f) => f.replace(/\.sql$/, ''));
  assert.deepEqual([...lista].sort(), [...pliki].sort());
  assert.match(czytaj('SUMY.txt'), new RegExp('Obiektow \\(funkcje \\+ triggery\\): ' + lista.length + '\\n'));
  for (const p of ['forma_czas_s', 'forma_statystyki', 'suma_biegowa']) assert.ok(lista.includes(p), p);
  for (const f of pliki) assert.ok(!czytaj(f + '.sql').includes('\r'), f);
});
