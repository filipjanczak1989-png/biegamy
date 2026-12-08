// Blizna #530 (8.12.2026) — testy bazy c1 i c2 (tools/wpisy-c1-test.sh, tools/wpisy-c2-test.sh) były czerwone na żywej bazie od E1/E1b:
// c1 oczekiwał, że wpis_dodaj przyjmie zdjęcie i sam pilnuje wieku konta i formatu ścieżki, oraz liczył 2 ograniczenia CHECK; c2 wstawiał wpis
// ze ścieżką bez statusu (CHECK wpisy_zdjecie_spojne) i oczekiwał, że listy nie oddadzą ścieżki. Kontrakt od E1: zdjęcie tylko przez
// wpis_dodaj_ze_zdjeciem (EF), tam wiek konta i format ścieżki; od E1b listy oddają ścieżkę zatwierdzonego zdjęcia widzowi profilu.
// Poprawka dotyczy tylko testów. Tu: stare oczekiwania nie wróciły, nowe są na miejscu. Skutki w bazie: oba runnery (transakcje wycofane).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const kod = (t) => t.split('\n').filter((l) => !/^\s*--/.test(l)).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');

test('(1) c1: zdjęcie przez wpis_dodaj zawsze odrzucone, wiek konta i format ścieżki sprawdzane w ścieżce EF, lista CHECK po nazwach', () => {
  const c1 = kod(czytaj('tools/wpisy-c1-test.sql'));
  assert.doesNotMatch(c1, /wpis_dodaj\(''test'', %L\)::text', sc\)\);\n\s+perform pg_temp\.zakladam\(w like 'ERR P0001\|WPIS_ZDJECIE_NIEDOSTEPNE/, 'stare P10');
  assert.doesNotMatch(c1, /w !~ '\^ERR' and \(select zdjecie_sciezka from public\.wpisy where id = w::uuid\) = sc/, 'stare Z1: wpis_dodaj ze zdjęciem');
  assert.doesNotMatch(c1, /contype = 'c'\) = 2/, 'stare T8: liczba 2');
  for (const s of ["'P10: zdjęcie przez wpis_dodaj przeszło", "'P10b: zdjęcie z EF na koncie sprzed doby", "'P10c: to samo konto po 10 dniach przechodzi regułę wieku",
    "'Z1: przeglądarka dodała zdjęcie przez wpis_dodaj", "'Z1b: zdjęcie z własną ścieżką odrzucone w ścieżce EF", "'Z2: zła ścieżka przez wpis_dodaj", "'Z2b: zła ścieżka w ścieżce EF"]) {
    assert.ok(c1.includes(s), 'brak ' + s);
  }
  assert.match(c1, /w like 'ERR P0001\|WPIS_ZDJECIE_TYLKO_Z_MODERACJA%', 'P10/);
  assert.match(c1, /w like 'WPIS_ZDJECIE_NIEDOSTEPNE%', 'P10b/);
  assert.match(c1, /w like 'WPIS_ZDJECIE_BRAK_PLIKU%', 'P10c/);
  assert.match(c1, /w like 'WPIS_ZDJECIE_SCIEZKA%', 'Z2b/);
  assert.match(c1, /update public\.athletes set created_at = now\(\) - interval '10 days' where id = b;\n[\s\S]*?P10c[\s\S]*?\n\s+update public\.athletes set created_at = now\(\) - interval '1 day' where id = b;/, 'konto B wraca do „sprzed doby”');
  assert.ok(c1.includes("= array['wpisy_tresc_check', 'wpisy_zdjecie_ocenil_check', 'wpisy_zdjecie_sciezka_check', 'wpisy_zdjecie_spojne', 'wpisy_zdjecie_status_check'], 'T8:"));
  assert.ok(czytaj('tools/wpisy-c1-test.sql').includes('blizna-530'), 'komentarz z powodem zmiany');
});

test('(2) c2: wpis ze zdjęciem spójny z CHECK (zatwierdzony, plik w kubełku), tablica i lista osoby oddają jego ścieżkę widzowi', () => {
  const c2 = kod(czytaj('tools/wpisy-c2-test.sql'));
  assert.doesNotMatch(c2, /insert into public\.wpisy \(athlete_id, tresc, zdjecie_sciezka, created_at\)/, 'stary insert bez statusu');
  assert.doesNotMatch(c2, /zdjecie_sciezka' = 'null'::jsonb, 'N5b/, 'stare N5b');
  assert.match(c2, /insert into storage\.objects \(bucket_id, name\) values \('wpisy-zdjecia', t\);\n\s+insert into public\.wpisy \(athlete_id, tresc, zdjecie_sciezka, zdjecie_status, zdjecie_ocenil, zdjecie_ocena_at, created_at\)\n\s+values \(a, 'wpis ze ścieżką zdjęcia', t, 'zatwierdzone', 'model:claude-opus-5-5', now\(\)/);
  assert.match(c2, /->> 'zdjecie_sciezka' = t, 'N5b: tablica nie oddaje ścieżki zatwierdzonego zdjęcia widzowi profilu \(E1b\)'/);
  assert.match(c2, /e ->> 'tresc' = 'wpis ze ścieżką zdjęcia'\) = t, 'N5c: lista wpisów osoby nie oddaje ścieżki zatwierdzonego zdjęcia \(E1b\)'/);
  assert.ok(czytaj('tools/wpisy-c2-test.sql').includes('blizna-530'));
});
