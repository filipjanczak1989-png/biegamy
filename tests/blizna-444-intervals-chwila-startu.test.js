// Blizna #444 (1.12.2026) — import z intervals zapisywał CZAS LOKALNY jako UTC.
//
//   `logged_at` dostawał pole `start_date_local` (napis bez strefy). Kolumna ma typ ze strefą, baza brała napis jako UTC, więc każdy
//   trening z zegarka był o 1 h (zimą) albo 2 h (latem) za późno: 5131 wpisów u 39 kont, 104 w złym dniu. Dowód z 1.12: z 556 szybko
//   zaimportowanych treningów 490 „kończyło się po zapisie w bazie”; po cofnięciu o 1 h tylko 1.
//   Teraz oba importy i wydmuszka zapisują prawdziwą chwilę startu (_shared/chwila-startu.mjs), a dzień do kolizji z wpisem ręcznym
//   liczy się w dobie warszawskiej. Klucz dnia do planu dalej bierze się z napisu lokalnego.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const mjs = (p) => import(pathToFileURL(path.join(KORZEN, p)).href);
const SYNC = czytaj('supabase/functions/intervals-sync/index.ts'), WEBHOOK = czytaj('supabase/functions/intervals-webhook/index.ts'), WYDM = czytaj('supabase/functions/_shared/wydmuszka.mjs');

test('(1) zima i lato: czas lokalny bez strefy staje się prawdziwą chwilą (−1 h zimą, −2 h latem)', async () => {
  const { chwilaStartu, przesuniecieMin } = await mjs('supabase/functions/_shared/chwila-startu.mjs');
  assert.equal(chwilaStartu({ start_date_local: '2026-11-30T15:10:00' }), '2026-11-30T14:10:00.000Z', 'zima: 15:10 w Polsce = 14:10 UTC (przed poprawką w bazie lądowało 15:10 UTC)');
  assert.equal(chwilaStartu({ start_date_local: '2026-07-10T21:30:00' }), '2026-07-10T19:30:00.000Z', 'lato: −2 h');
  assert.equal(chwilaStartu({ start_date_local: '2026-01-15T06:05:09' }), '2026-01-15T05:05:09.000Z');
  assert.equal(chwilaStartu({ start_date_local: '2026-11-30 15:10' }), '2026-11-30T14:10:00.000Z', 'spacja zamiast T i brak sekund');
  assert.equal(przesuniecieMin('Europe/Warsaw', Date.UTC(2026, 0, 15)), 60); assert.equal(przesuniecieMin('Europe/Warsaw', Date.UTC(2026, 6, 15)), 120);
});

test('(2) trening po 23:00 zostaje w swoim dniu: chwila w UTC, dzień po polsku', async () => {
  const { chwilaStartu } = await mjs('supabase/functions/_shared/chwila-startu.mjs');
  const { kluczDnia } = await mjs('supabase/functions/_shared/domknij-plan.mjs');
  const zima = chwilaStartu({ start_date_local: '2026-11-30T23:30:00' }), lato = chwilaStartu({ start_date_local: '2026-07-10T22:15:00' });
  assert.equal(zima, '2026-11-30T22:30:00.000Z'); assert.equal(kluczDnia(zima), '2026-11-30', 'przed poprawką: 23:30 UTC = 1.12 00:30 w Polsce, czyli zły dzień');
  assert.equal(lato, '2026-07-10T20:15:00.000Z'); assert.equal(kluczDnia(lato), '2026-07-10');
  assert.equal(kluczDnia(chwilaStartu({ start_date_local: '2026-12-01T00:20:00' })), '2026-12-01', 'trening po północy: już następny dzień');
  assert.equal(kluczDnia('2026-11-30T23:30:00+00:00'), '2026-12-01', 'tak właśnie liczy się stary, przesunięty zapis');
});

test('(3) pole start_date ze strefą wygrywa; niezgodna para liczy się z lokalnego; bez strefy to UTC; inna strefa aktywności', async () => {
  const { chwilaStartu } = await mjs('supabase/functions/_shared/chwila-startu.mjs');
  assert.equal(chwilaStartu({ start_date: '2026-11-30T14:10:00Z', start_date_local: '2026-11-30T15:10:00' }), '2026-11-30T14:10:00.000Z');
  assert.equal(chwilaStartu({ start_date: '2024-01-15T23:54:12Z', start_date_local: '2024-01-15T16:54:12' }), '2024-01-15T23:54:12.000Z', 'trening w strefie −7 h: prawdziwa chwila z pola UTC, nie z założenia o Polsce');
  assert.equal(chwilaStartu({ start_date: '2026-11-30T16:10:00+02:00' }), '2026-11-30T14:10:00.000Z');
  assert.equal(chwilaStartu({ start_date: '2020-01-01T00:00:00Z', start_date_local: '2026-11-30T15:10:00' }), '2026-11-30T14:10:00.000Z', 'para różni się o lata: bierzemy lokalny');
  assert.equal(chwilaStartu({ start_date: '2026-11-30T14:10:00' }), '2026-11-30T14:10:00.000Z', 'start_date bez strefy = UTC');
  assert.equal(chwilaStartu({ start_date_local: '2026-11-30T15:10:00', timezone: 'America/New_York' }), '2026-11-30T20:10:00.000Z');
  assert.equal(chwilaStartu({ start_date_local: '2026-11-30T15:10:00', timezone: '(GMT+01:00) Europe/Warsaw' }), '2026-11-30T14:10:00.000Z', 'niepoprawna nazwa strefy: zostaje Europe/Warsaw');
  assert.equal(chwilaStartu({ start_date_local: '2026-11-30T15:10:00' }, 'Europe/London'), '2026-11-30T15:10:00.000Z', 'strefa domyślna z argumentu');
});

test('(4) zmiana czasu i złe dane: wynik zawsze określony, nigdy wyjątek ani „Invalid Date”', async () => {
  const { chwilaStartu, lokalnyNaChwile } = await mjs('supabase/functions/_shared/chwila-startu.mjs');
  assert.equal(chwilaStartu({ start_date_local: '2026-03-29T01:59:00' }), '2026-03-29T00:59:00.000Z');
  assert.equal(chwilaStartu({ start_date_local: '2026-03-29T03:00:00' }), '2026-03-29T01:00:00.000Z', 'po zmianie na czas letni');
  assert.equal(chwilaStartu({ start_date_local: '2026-03-29T02:30:00' }), '2026-03-29T01:30:00.000Z', 'godzina, której nie było: jak przed zmianą');
  assert.equal(chwilaStartu({ start_date_local: '2026-10-25T02:30:00' }), '2026-10-25T00:30:00.000Z', 'godzina podwójna: pierwsze wystąpienie');
  assert.equal(chwilaStartu({ start_date_local: '2026-10-25T03:30:00' }), '2026-10-25T02:30:00.000Z', 'po zmianie na czas zimowy');
  for (const zle of [null, undefined, {}, { start_date_local: '' }, { start_date_local: 'wczoraj' }, { start_date_local: '2026-13-40T99:99:99' }, { start_date: 'x', start_date_local: null }, 'napis', 7]) assert.equal(chwilaStartu(zle), null, JSON.stringify(zle));
  assert.ok(Number.isNaN(lokalnyNaChwile('2026-02-30T25:00:00')));
});

test('(5) oba importy i wydmuszka zapisują prawdziwą chwilę; nigdzie nie zostało „czas lokalny do logged_at”', async () => {
  for (const [nazwa, kod] of [['intervals-sync', SYNC], ['intervals-webhook', WEBHOOK], ['wydmuszka', WYDM]]) {
    assert.equal(kod.split('logged_at: chwilaStartu(a) || a.start_date_local || a.start_date,').length - 1, 1, nazwa + ': zapis przez chwilaStartu');
    assert.doesNotMatch(kod, /logged_at:\s*a\.start_date_local/, nazwa + ': stary zapis');
    assert.match(kod, /import \{ chwilaStartu \} from ['"]\.{1,2}\/(_shared\/)?chwila-startu\.mjs['"];/, nazwa + ': import');
  }
  const { wierszWydmuszki } = await mjs('supabase/functions/_shared/wydmuszka.mjs');
  assert.equal(wierszWydmuszki({ id: 9, name: 'Bieg', start_date_local: '2026-11-30T15:10:00' }, 'k', 'Spokojny', 'Run').logged_at, '2026-11-30T14:10:00.000Z');
  assert.equal(wierszWydmuszki({ id: 9, start_date_local: 'zepsute' }, 'k', 'Spokojny', 'Run').logged_at, 'zepsute', 'gdy nie da się policzyć, zostaje dawna wartość (import nie gubi wpisu)');
});

test('(6) dzień w imporcie: do planu z napisu lokalnego, do kolizji z wpisem ręcznym w dobie warszawskiej', () => {
  assert.ok(SYNC.includes("const dateKey = String(a.start_date_local || a.start_date || '').slice(0, 10);   // lokalny klucz daty = trainings.date"), 'dzień planu dalej z napisu lokalnego');
  assert.ok(WEBHOOK.includes("const dateKey = String(a.start_date_local || a.start_date || '').slice(0, 10);   // lokalny klucz = trainings.date"));
  assert.ok(SYNC.includes('const k = kluczDnia(r.logged_at);') && SYNC.includes('const dateKey = kluczDnia(r.logged_at);'), 'kolizja: dzień warszawski po obu stronach');
  assert.doesNotMatch(SYNC, /String\(r\.logged_at \|\| ''\)\.slice\(0, 10\)/, 'dzień z obcięcia napisu UTC gubił treningi po 23:00');
  assert.ok(SYNC.includes("import { domknijPlanyPoImporcie, kluczDnia } from '../_shared/domknij-plan.mjs';"));
});
