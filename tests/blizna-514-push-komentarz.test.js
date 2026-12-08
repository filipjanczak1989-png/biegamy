// Blizna #514 (5.12.2026) — H1: push za komentarze pod wpisami w send-push. Typ wpis_komentarz: tytuł „Nowy komentarz”, treść = message powiadomienia bez UUID,
// adres zawodnik.html?tab=social&wpis=<id> z klucza p:<wpis>:k:<komentarz> (zły klucz: sama Społeczność), cisza nocna 22:00–7:00 (Europe/Warsaw) jak przy brawach.
// Test czyta tylko pliki z katalogu roboczego (bez git i refów); zegar zawsze z argumentu, na stałych datach.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const EF = czytaj('supabase/functions/send-push/index.ts'), MOD_TEKST = czytaj('supabase/functions/_shared/push-komentarz.mjs');
const W = '3f2b8c1e-5a4d-4e6f-9a7b-1c2d3e4f5a6b', K = '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';
const MOD = () => import(pathToFileURL(path.join(KORZEN, 'supabase/functions/_shared/push-komentarz.mjs')).href);
const CN = () => import(pathToFileURL(path.join(KORZEN, 'supabase/functions/_shared/cisza-nocna.mjs')).href);

test('(1) wpisZKlucza i adresKomentarza: poprawny klucz daje adres wpisu, zły albo cudzy klucz sam adres Społeczności', async () => {
  const { wpisZKlucza, adresKomentarza } = await MOD();
  assert.equal(wpisZKlucza('p:' + W + ':k:' + K), W);
  assert.equal(adresKomentarza('p:' + W + ':k:' + K), '/zawodnik.html?tab=social&wpis=' + W);
  assert.equal(adresKomentarza('p:' + W.toUpperCase() + ':k:' + K), '/zawodnik.html?tab=social&wpis=' + W, 'wielkie litery sprowadzone do małych');
  for (const zly of [null, undefined, '', 'p:' + W, 'p:' + W + ':k:', 'p:' + W + ':k:xyz', 't:' + W + ':k:' + K, 'p:xyz:k:' + K, 'p:' + W + ':k:' + K + 'x', 'x p:' + W + ':k:' + K,
    'p:' + W + ':k:' + K + '&evil=1', 'p:' + W + '&a=b:k:' + K, 'p:' + W + ':k:' + K + '\n', 42, {}, ['p:' + W + ':k:' + K]]) {
    assert.equal(adresKomentarza(zly), '/zawodnik.html?tab=social', 'zły klucz: ' + JSON.stringify(zly));
    assert.equal(wpisZKlucza(zly), null);
  }
  assert.doesNotMatch(adresKomentarza('p:' + W + ':k:' + K), new RegExp(K), 'id komentarza nie trafia do adresu');
});

test('(2) trescKomentarza: treść z message, bez UUID i zbędnych spacji, pusty message ma neutralny tekst', async () => {
  const { trescKomentarza } = await MOD();
  assert.equal(trescKomentarza('Anna: Świetny bieg!'), 'Anna: Świetny bieg!');
  assert.equal(trescKomentarza('2 nowe komentarze'), '2 nowe komentarze');
  assert.equal(trescKomentarza('Jan: zobacz ' + W + ' ok'), 'Jan: zobacz ok');
  assert.doesNotMatch(trescKomentarza('p:' + W + ':k:' + K), /[0-9a-f]{8}-[0-9a-f]{4}-/);
  assert.equal(trescKomentarza(''), 'Masz nowy komentarz'); assert.equal(trescKomentarza(null), 'Masz nowy komentarz'); assert.equal(trescKomentarza('  \n '), 'Masz nowy komentarz');
});

test('(3) cisza nocna komentarzy to ta sama funkcja co dla braw: granice 22:00 i 7:00 w Warszawie, czas letni i zimowy, na stałych datach', async () => {
  const { wCiszyNocnej } = await CN();
  const przyp = [['2026-12-05T20:59:00Z', false], ['2026-12-05T21:00:00Z', true], ['2026-12-06T05:59:00Z', true], ['2026-12-06T06:00:00Z', false],
    ['2026-07-05T19:59:00Z', false], ['2026-07-05T20:00:00Z', true], ['2026-07-06T04:59:00Z', true], ['2026-07-06T05:00:00Z', false], ['2026-12-05T11:00:00Z', false]];
  for (const [d, oczek] of przyp) assert.equal(wCiszyNocnej(new Date(d)), oczek, d);
  assert.equal(wCiszyNocnej(new Date('zła data')), true);
});

test('(4) send-push: typ wpis_komentarz w mapie z tytułem „Nowy komentarz”, adres z klucza, treść z message, klucz w select; reszta typów bez zmian', () => {
  assert.match(EF, /import \{ adresKomentarza, trescKomentarza \} from "\.\.\/_shared\/push-komentarz\.mjs";/);
  assert.match(EF, /\.select\("athlete_id, type, message, from_athlete_id, klucz"\)/);
  assert.match(EF, /wpis_komentarz: \{ title: "Nowy komentarz", url: adresKomentarza\(notif\.klucz\) \},/);
  assert.match(EF, /bodyText = type === "wpis_komentarz" \? trescKomentarza\(notif\.message\) : \(notif\.message \|\| "Masz nową aktywność"\);/);
  for (const [typ, tytul, url] of [['like', 'Reakcja na trening', '/zawodnik.html?section=social'], ['log_comment', 'Nowy komentarz', '/zawodnik.html?section=social'], ['chat', 'Nowa wiadomość', '/zawodnik.html?section=msgs'],
    ['brawa', 'Brawa 👏', '/zawodnik.html?section=social'], ['duel', 'Nowy pojedynek', '/wyzwania.html'], ['ai_report', 'Nowy raport od trenera', '/raporty.html']])
    assert.ok(EF.includes(typ + ': { title: "' + tytul + '", url: "' + url + '" }'), 'typ ' + typ + ' bez zmian');
  assert.match(EF, /let meta = map\[type\] \|\| \{ title: "BiegaMy", url: "\/zawodnik\.html" \};/);
});

test('(5) cisza nocna w send-push: blok dla wpis_komentarz stoi przed pobraniem subskrypcji, brawa nietknięte, inne typy nie mają ciszy', () => {
  const blok = /if \(type === "wpis_komentarz" && wCiszyNocnej\(new Date\(\)\)\) \{\n\s*return new Response\(\n\s*JSON\.stringify\(\{ ok: true, sent: 0, pominiete: "cisza_nocna" \}\),\n\s*\{ status: 200, headers/;
  assert.match(EF, blok);
  assert.match(EF, /if \(type === "brawa" && wCiszyNocnej\(new Date\(\)\)\) \{/);
  assert.equal((EF.match(/wCiszyNocnej\(new Date\(\)\)/g) || []).length, 2, 'dokładnie dwa typy z ciszą nocną: brawa i wpis_komentarz');
  const i = EF.indexOf('type === "wpis_komentarz" && wCiszyNocnej');
  assert.ok(i > 0 && i < EF.indexOf('.from("push_subscriptions")'), 'cisza przed wysyłką i przed odczytem subskrypcji');
  assert.ok(i > EF.indexOf('type = notif.type;'), 'typ znany przed sprawdzeniem ciszy');
});

test('(6) okno godziny: send-push reaguje tylko na notification_id z wyzwalacza (INSERT), nie ma własnej ścieżki dla aktualizacji; moduł jest czysty i bez sekretów', () => {
  assert.equal((EF.match(/if \(body\.notification_id\)/g) || []).length, 1, 'jedna ścieżka odtwarzania powiadomienia po id');
  assert.doesNotMatch(EF, /\.update\(|\.upsert\(/, 'EF nie zapisuje powiadomień');
  assert.doesNotMatch(MOD_TEKST, /import |Deno\.|fetch\(|process\.env|createClient/, 'moduł bez zależności i sekretów');
  assert.doesNotMatch(MOD_TEKST + EF, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, 'brak UUID w kodzie');
  assert.doesNotMatch(MOD_TEKST, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
});
