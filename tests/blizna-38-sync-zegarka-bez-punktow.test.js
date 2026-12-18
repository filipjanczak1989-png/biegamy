// Blizna #38 (06.10.2026) — synchronizacja zegarka NIE jest źródłem punktów Biegusia.
//
// Zgłoszenie Filipa: po synchronizacji UI pokazuje przyznane punkty; ryzyko „kilkanaście kliknięć
// synchronizuj = nabite pióra". Zwiad 6.10: sama ścieżka sync (sb.js WATCH.sync / _badgeSync /
// profil.html) nigdy punktów nie przyznawała ani o nich nie mówiła. Komunikat „+75 🪶" siedział
// w intervals-callback.html (strona po OAuth, także po „Połącz ponownie") i stawiał flagę
// localStorage, z której gra dawała 75 piór za KLIKNIĘCIE podłączenia — dedup tylko na
// urządzeniu. Zdjęte w całości. Pióra za treningi szły wyłącznie przez MOST w biegus.html:
// 5 🪶/km z training_logs o logged_at > ostatni_odbior, z przesunięciem znacznika PRZED wypłatą.
//
// 07.10.2026: GRA BIEGUŚ SKASOWANA (decyzja Filipa: nikt nie gra). biegus.html to przekierowanie
// na zawodnik.html. Testy 2b i 4 pilnowały kształtu gry — zastąpione testem, że gra nie wraca
// (tests/blizna-41-kasacja-biegusia.test.js). Własność „sync nie daje punktów" ZOSTAJE: ścieżka
// sync/OAuth nadal nie ma prawa mówić o punktach, niezależnie od tego, czy jakakolwiek gra istnieje.
//
// Co ten test pilnuje (tekstem, bo callback nie wchodzi do node):
//  1. na ścieżce sync/OAuth nie ma słowa o piórach/punktach/Biegusiu;
//  2. komunikat o bonusie i flaga biegus_bonus_zegarek nie wracają na stronę OAuth;
//  3. intervals-sync liczy `synced` z faktycznie WSTAWIONYCH wierszy po dedupie external_id —
//     czyli dwa syncy bez nowych aktywności dają synced=0 i zero nowych training_logs.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { zaladujSb } = require('./_srodowisko.js');

const KORZEN = path.join(__dirname, '..');
const czytaj = (f) => fs.readFileSync(path.join(KORZEN, f), 'utf8');
const PUNKTY = /🪶|punkt|Biegusi|biegus_bonus|KOD_GRA|przyznajKod/i;

test('1) ścieżka sync w sb.js (WATCH.sync, _komunikatSync, _badgeSync) nie mówi o punktach i bierze liczbę z EF', () => {
  const sb = czytaj('sb.js');
  const i = sb.indexOf('_komunikatSync: function');
  const j = sb.indexOf('_badgeSync: function');
  assert.ok(i > 0 && j > i, 'brak _komunikatSync/_badgeSync');
  const fragment = sb.slice(i, j + 1500);
  assert.doesNotMatch(fragment, PUNKTY, 'ścieżka sync wspomina o punktach/Biegusiu');
  assert.match(fragment, /var n = \(data && data\.synced\) \|\| 0;/, 'komunikat sync ma liczyć z data.synced (EF), nie lokalnie');
  /* 627a: łączenie kluczem API usunięte z profilu (warunki API intervals.icu od 31.12.2026: tylko OAuth), a z nim jedyne bezpośrednie
     wołanie '/intervals-sync' w profil.html. Sync z profilu idzie przyciskiem przez window.WATCH.sync (fragment wyżej), więc sprawdzamy
     otoczenie każdego wywołania syncu w profilu: bezpośredniego, gdyby wróciło, i przez WATCH. */
  const prof = czytaj('profil.html');
  const miejsca = [...prof.matchAll(/'\/intervals-sync'|window\.WATCH\.sync\(/g)].map((m) => m.index);
  assert.ok(miejsca.length > 0, 'profil.html bez wywołania syncu: test nic by nie sprawdził');
  for (const k of miejsca) assert.doesNotMatch(prof.slice(Math.max(0, k - 800), k + 1500), PUNKTY, 'profil.html przy syncu wspomina o punktach');
});

test('2) intervals-callback.html: zero komunikatu o piórach i zero flagi biegus_bonus_zegarek', () => {
  const cb = czytaj('intervals-callback.html').replace(/\/\*[\s\S]*?\*\//g, '');   // bez nagrobka
  assert.doesNotMatch(cb, /KOD_GRA|biegus_bonus_zegarek|🪶|Bonus w/, 'komunikat +75 🪶 / flaga wróciły na stronę OAuth');
});

/* 2b) [biegus.html: bonus ZEGAREK nie wraca] — USUNIĘTY 07.10.2026 razem z grą; patrz blizna-41. */

test('3) intervals-sync: synced = wstawione PO dedupie external_id → drugi sync bez nowości daje 0 wierszy', () => {
  const ef = czytaj('supabase/functions/intervals-sync/index.ts');
  assert.match(ef, /const seen = new Set\(\(have \|\| \[\]\)\.map\(\(r: \{ external_id: string \}\) => r\.external_id\)\);/, 'dedup po external_id zniknął');
  assert.match(ef, /synced = w\.wstawione;/, 'synced ma być liczbą faktycznie wstawionych wierszy');
  assert.doesNotMatch(ef, /synced\s*=\s*(acts|rows|activities)\.length/, 'synced liczone z listy z API zamiast z wstawionych');
  assert.doesNotMatch(ef, PUNKTY, 'EF sync wie coś o punktach — nie ma prawa');
  const wh = czytaj('supabase/functions/intervals-webhook/index.ts');
  assert.match(wh, /error\.code === '23505'/, 'webhook bez dedupu 23505 — redelivery dałoby drugi wiersz');
  assert.doesNotMatch(wh, PUNKTY);
});

test('3b) wstawZOdzyskiem: pusta paczka = 0 wstawionych bez żadnego zapytania (symulacja drugiego syncu)', async () => {
  const W = await import('../supabase/functions/_shared/wstaw-z-odzyskiem.mjs');
  let zapytan = 0;
  const klient = { from() { zapytan++; return { insert: async () => ({ error: null }) }; } };
  const w = await W.wstawZOdzyskiem(klient, 'training_logs', []);
  assert.equal(w.wstawione, 0);
  assert.equal(zapytan, 0, 'pusta paczka nie może dotykać bazy');
});

/* 4) [MOST: wypłata tylko po przesunięciu znacznika — RPC + klient biegus.html] — USUNIĘTY 07.10.2026.
   Klient nie istnieje; RPC biegus_most_odbierz do skasowania w fazie 2 (migracja kasacji). Do tego czasu
   migracja 20261007_biegus_most_odbior_przez_rpc.sql zostaje w repo jako historia. */

test('sb.js ładuje się w piaskownicy i WATCH istnieje (test nie jest martwy)', () => {
  const sb = zaladujSb();
  assert.equal(typeof sb.WATCH, 'object');
  assert.equal(typeof sb.WATCH._komunikatSync, 'function');
  assert.equal(sb.WATCH._komunikatSync({ synced: 0 }).includes('🪶'), false);
});
