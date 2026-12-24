// Blizna #541 (8.12.2026) — kolizja importu z wpisem człowieka, przypadki z raportu dubli (blizna-534, rozpoznanie 8.12).
// 99 ze 100 par zegarek + człowiek to import PO wpisie ręcznym/OCR. Reguła w _shared/kolizja-importu.mjs ich nie łapała:
// odrzucała każdy wpis z external_id (od warstwy D ma go każdy wpis z aplikacji: klucz formularza, external_source='app'),
// a intervals-webhook w ogóle jej nie wołał. Decyzja Filipa: dopasowanie tylko jednoznaczne (ten sam dzień w Warszawie,
// dystans co do 0,1 km, zgodny czas max(2 min, 10 %), dokładnie jeden kandydat), przy wątpliwości zapis osobny; wzbogacenie
// nie zmienia km, typu, czasu, komentarza ani samopoczucia; starych par nie ruszamy.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
let M;
test.before(async () => { M = await import('../supabase/functions/_shared/kolizja-importu.mjs'); });

const zegarek = (km, czas, bieg = true) => ({ distance_km: km, isRun: bieg, duration: czas });
const wpis = (id, km, czas, o = {}) => Object.assign({ id, distance_km: km, duration: czas, training_type: 'Spokojny', source: 'manual',
  external_source: 'app', external_id: 'klucz-' + id }, o);
const zZegarka = (id, km, czas, o = {}) => Object.assign({ id, distance_km: km, duration: czas, training_type: 'Spokojny', source: 'intervals',
  external_source: 'intervals', external_id: 'i' + id }, o);

test('(1) OCR przed importem: jednoznaczny wpis z kluczem aplikacji dostaje telemetrię, wkład człowieka zostaje', () => {
  const ocr = wpis('O', 10.02, '52:10', { source: 'ocr' });
  assert.deepEqual(M.rozstrzygnijKolizje(zegarek(9.98, '51:40'), [ocr]), { akcja: 'wzbogac', cel: 'O', powod: 'jednoznaczna' });
  assert.equal(M.rozstrzygnijKolizje(zegarek(10.0, '52:00'), [wpis('R', 10.0, '52:00')]).akcja, 'wzbogac', 'ręczny tak samo jak OCR');
  const w = M.zbudujWzbogacenie({ external_id: '777', heart_rate: 151, pace: '5:12', elevation_gain: 40, distance_km: 9.98, duration: '51:40',
    training_type: 'Tempo', comment: 'z zegarka', feel: 'good', attachment_url: 'x', logged_at: '2026-12-01T06:00:00Z' });
  for (const p of ['distance_km', 'duration', 'training_type', 'comment', 'feel', 'attachment_url', 'logged_at']) assert.ok(!(p in w), p);
  assert.equal(w.external_source, 'intervals');
  assert.equal(w.external_id, '777');
  assert.equal(w.heart_rate, 151);
});

test('(2) dwa prawdziwe treningi dnia: import zawsze osobno', () => {
  assert.equal(M.rozstrzygnijKolizje(zegarek(5, '25:00'), [wpis('A', 5, '25:10'), wpis('B', 5, '27:00')]).powod, 'wielu_kandydatow');
  const rano = wpis('A', 5, '25:00', { source: 'ocr' });
  const ranoZZegarka = zZegarka('Z', 5.03, '25:05');
  assert.deepEqual(M.rozstrzygnijKolizje(zegarek(5, '25:30'), [rano, ranoZZegarka]), { akcja: 'wstaw', powod: 'wpis_ma_juz_pare' },
    'stara para (wpis + jego zegarek) zostaje nietknięta, druga aktywność dnia idzie osobno');
  assert.equal(M.rozstrzygnijKolizje(zegarek(10, '45:00'), [wpis('A', 10, '1:00:00')]).powod, 'czas_rozny');
  const wzbogacony = wpis('A', 10, '50:00', { external_source: 'intervals', external_id: '555' });
  assert.equal(M.rozstrzygnijKolizje(zegarek(10, '50:00'), [wzbogacony]).akcja, 'wstaw', 'wpis już wzbogacony nie wchłania drugiej aktywności');
});

test('(3) odcinki interwałów z zegarka nie są kandydatami; wpis „Interwały 8 km” nie wchłania odcinka', () => {
  const odcinki = [1, 2, 3, 4].map((i) => zZegarka('I' + i, 0.4, '1:30'));
  assert.equal(M.rozstrzygnijKolizje(zegarek(0.4, '1:32'), odcinki).powod, 'brak_dopasowania');
  assert.equal(M.rozstrzygnijKolizje(zegarek(0.4, '1:32'), [...odcinki, wpis('W', 8, '45:00', { training_type: 'Interwały' })]).akcja, 'wstaw');
});

test('(4) brak czasu po którejkolwiek stronie albo nieczytelny czas: osobno', () => {
  assert.equal(M.rozstrzygnijKolizje(zegarek(10, null), [wpis('A', 10, '50:00')]).powod, 'brak_czasu');
  assert.equal(M.rozstrzygnijKolizje(zegarek(10, '50:00'), [wpis('A', 10, null)]).powod, 'brak_czasu_wpisu');
  assert.equal(M.rozstrzygnijKolizje(zegarek(10, '50:00'), [wpis('A', 10, '50 min')]).powod, 'brak_czasu_wpisu');
  assert.equal(M.rozstrzygnijKolizje(zegarek(10, '0:00'), [wpis('A', 10, '0:00')]).akcja, 'wstaw');
});

test('(5) granice: dystans co do 0,1 km, czas max(2 min, 10 %), klasa bieg / nie-bieg', () => {
  assert.equal(M.rozstrzygnijKolizje(zegarek(10.04, '50:00'), [wpis('A', 9.96, '50:00')]).akcja, 'wzbogac');
  assert.equal(M.rozstrzygnijKolizje(zegarek(10.06, '50:00'), [wpis('A', 10.0, '50:00')]).akcja, 'wstaw');
  assert.equal(M.czasZgodny('10:00', '12:00'), true);
  assert.equal(M.czasZgodny('10:00', '12:01'), false);
  assert.equal(M.czasZgodny('1:00:00', '1:06:00'), true);
  assert.equal(M.czasZgodny('1:00:00', '1:07:00'), false);
  assert.equal(M.czasS('1:02:03'), 3723);
  assert.equal(M.czasS('62:03'), 3723);
  assert.equal(M.czasS('1:2:3'), null);
  assert.equal(M.rozstrzygnijKolizje(zegarek(20, '50:00', false), [wpis('A', 20, '50:00', { training_type: 'Regeneracja' })]).akcja, 'wstaw',
    'rower z zegarka nie wchłania biegu człowieka');
});

test('(6) sync i webhook wołają tę samą regułę z czasem; webhook bierze dobę warszawską, update tylko własnego wpisu, przy 0 wierszy insert', () => {
  const s = czytaj('supabase/functions/intervals-sync/index.ts');
  assert.match(s, /\.select\('id, logged_at, created_at, distance_km, training_type, duration, external_id, external_source, source'\)/);
  assert.match(s, /\{ distance_km: r\.distance_km, isRun: r\.pace != null, duration: r\.duration, start: r\.logged_at \}/);
  assert.match(s, /\.update\(w\.dane\)\.eq\('id', w\.cel\)\.or\(WPIS_NADAL_WOLNY\)\.select\('id'\)/);
  const w = czytaj('supabase/functions/intervals-webhook/index.ts');
  assert.match(w, /import \{ rozstrzygnijKolizje, WPIS_NADAL_WOLNY, zbudujWzbogacenie \} from '\.\.\/_shared\/kolizja-importu\.mjs';/);
  assert.match(w, /import \{ domknijPlanyPoImporcie, kluczDnia \} from '\.\.\/_shared\/domknij-plan\.mjs';/);
  const b = w.slice(w.indexOf('// ── 4b) KOLIZJA'), w.indexOf('// ── 5) IDEMPOTENCJA'));
  assert.ok(b.length > 0 && w.indexOf('// ── 4b) KOLIZJA') < w.indexOf("const { data: wstawiony, error } = await svc.from('training_logs').insert(row as any)"));
  assert.match(b, /\.select\('id, logged_at, created_at, distance_km, training_type, duration, external_id, external_source, source'\)\n\s+\.eq\('athlete_id', ath\.id\)/);
  assert.match(b, /\.filter\(\(k: any\) => kluczDnia\(k\.logged_at\) === dzien\)/);
  assert.match(b, /rozstrzygnijKolizje\(\{ distance_km: \(row as any\)\.distance_km, isRun: \(row as any\)\.pace != null, duration: \(row as any\)\.duration, start: \(row as any\)\.logged_at \}, kandydaci\)/);
  assert.match(b, /\.update\(wzb\)\.eq\('id', d\.cel\)\.eq\('athlete_id', ath\.id\)\.or\(WPIS_NADAL_WOLNY\)\.select\('id'\)/);   // warunek: blizna-638 (9), dostawy naraz
  assert.match(b, /if \(!eW && zm && zm\.length === 1\) \{ wzbogacone\+\+; continue; \}/);
  assert.match(b, /if \(eW && eW\.code === '23505'\) \{ dup\+\+; continue; \}/);
  /* 627a: odpowiedź liczy też zdarzenia bez żywego połączenia (rozlaczone) i pominięte zaślepki Stravy */
  assert.match(w, /return J\(200, \{ ok: true, imported, dup, skipped, unmatched, domkniete, wzbogacone, rozlaczone, strava \}\);/);
});
