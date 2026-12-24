/* BLIZNA 653 (24.12.2026, Privacy Shield II): dwa moduły przeglądarki, jeszcze niepodpięte do stron.
   js/zgoda-trenera.mjs: karta zgody nr 4 (wgląd trenera w dane o zdrowiu). Tekst karty czeka na prawnika i Dyrektora, więc dopóki nie jest
   zatwierdzony, moduł nie zapisze zgody; wycofanie działa zawsze. Skrót tekstu jest przypięty do wersji: nowy tekst = nowa wersja.
   js/eksport-danych.mjs: kopia własnych danych w JSON. Każde zapytanie filtruje po własnym koncie, sekrety nie wychodzą, brak tabeli nie przerywa. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { pathToFileURL } = require('node:url');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r/g, '');
const skrot = (t) => crypto.createHash('sha256').update(t, 'utf8').digest('hex').slice(0, 16);
const KONTO = '00000000-0000-4000-8000-0000000000a1', ZAWODNIK = '00000000-0000-4000-8000-0000000000a2';
async function modul(plik, nazwa) { await import(pathToFileURL(path.join(KORZEN, plik)).href); return globalThis[nazwa]; }

/* Wersja tekstu karty → skrót tekstu. Zmiana tekstu bez nowej wersji = czerwono (osoby zgodziły się na konkretne słowa). */
const TEKSTY = { 'trener-zdrowie-1': 'cebb9673f52575ee' };

function sbZgody(odp) {
  const wolania = [];
  return {
    wolania,
    rpc(n, a) { wolania.push([n, a]); return Promise.resolve(typeof odp.rpc === 'function' ? odp.rpc(n, a) : odp.rpc); },
    from(t) { const q = { select() { return q; }, eq() { return q; }, is() { wolania.push(['from', t]); return Promise.resolve(odp.from); } }; return q; },
  };
}

test('653: karta zgody trenera: numer 4, tekst przypięty do wersji, bez słów o akceptacji polityki', async () => {
  const z = await modul('js/zgoda-trenera.mjs', 'BM_ZGODA_TRENERA');
  assert.equal(z.NR, 4);
  assert.match(z.KARTA.wersja, /^trener-zdrowie-\d+$/, 'wersja pasuje do strażnika numeru w migracji 20261291');
  assert.ok(Object.hasOwn(TEKSTY, z.KARTA.wersja), 'wersja ' + z.KARTA.wersja + ' ma wpis w TEKSTY');
  assert.equal(skrot(z.KARTA.tekst), TEKSTY[z.KARTA.wersja], 'tekst karty zmieniony bez nowej wersji; skrót obecnego: ' + skrot(z.KARTA.tekst));
  for (const slowo of ['tętno', 'sen', 'odczucia', 'ból']) assert.ok(z.KARTA.tekst.includes(slowo), 'karta nazywa: ' + slowo);
  assert.match(z.KARTA.tekst, /Bez tej zgody widzi plan, kilometry, czas i tempo/, 'karta mówi, co trener widzi bez zgody');
  assert.doesNotMatch(z.KARTA.tekst + z.KARTA.wlacz, /akceptuj|polityk|regulamin/i);
  assert.doesNotMatch(z.KARTA.tekst, /[—–]/);
  assert.equal(z.KARTA.adres, 'privacy.html#zdrowie');
  assert.match(czytaj('supabase/migrations/20261291_zgoda_trenera_zdrowie.sql'), /z\.nr = 4 and z\.wersja not like 'trener-zdrowie-%'/);
});

test('653: niezatwierdzony tekst nie zbierze zgody, a wycofać da się zawsze', async () => {
  const z = await modul('js/zgoda-trenera.mjs', 'BM_ZGODA_TRENERA');
  assert.equal(z.zatwierdzona(), false, 'tekst czeka na prawnika i Dyrektora; zmiana na true tylko z wpisem w docs/prywatnosc/status-wdrozen.md');
  assert.match(czytaj('docs/prywatnosc/status-wdrozen.md'), /tekst karty zgody nr 4[^\n]*\| brak \|/i, 'rejestr mówi, że tekst nie ma zgody Dyrektora');
  const sb = sbZgody({ rpc: { data: 'zapisane', error: null } });
  const r = await z.wlacz(sb);
  assert.deepEqual(r, { ok: false, blad: 'Ta zgoda nie jest jeszcze dostępna.' });
  assert.deepEqual(sb.wolania, [], 'baza nie dostała żadnego wywołania');
  assert.equal(z.czyPokazacKarte({ wlaczona: false }, true), false, 'karta się nie pokazuje');
  const sb2 = sbZgody({ rpc: { data: 'wycofane', error: null } });
  assert.deepEqual(await z.wylacz(sb2), { ok: true });
  assert.deepEqual(sb2.wolania, [['zgody_wycofaj', { p_numery: [4] }]]);
  assert.deepEqual(await z.wylacz(sbZgody({ rpc: { data: 'odmowa', error: null } })), { ok: false, blad: 'Nie udało się zapisać. Spróbuj ponownie.' });
});

test('653: zatwierdzona kopia modułu zapisuje dokładnie zgodę nr 4 z wersją karty', async () => {
  const kod = czytaj('js/zgoda-trenera.mjs');
  assert.equal(kod.split('var ZATWIERDZONA = false;').length - 1, 1, 'jeden przełącznik zatwierdzenia');
  const g = {};
  new Function('globalThis', kod.replace('var ZATWIERDZONA = false;', 'var ZATWIERDZONA = true;'))(g);
  const z = g.BM_ZGODA_TRENERA, sb = sbZgody({ rpc: { data: 'zapisane', error: null } });
  assert.deepEqual(await z.wlacz(sb), { ok: true });
  assert.deepEqual(sb.wolania, [['zgody_wyraz', { p_numery: [4], p_wersja: 'trener-zdrowie-1' }]]);
  assert.equal(z.czyPokazacKarte({ wlaczona: false }, true), true);
  assert.equal(z.czyPokazacKarte({ wlaczona: false }, false), false, 'bez trenera karty nie ma');
  assert.equal(z.czyPokazacKarte({ wlaczona: null }, true), false, 'gdy nie wiadomo, karta się nie pokazuje');
  assert.equal(z.czyPokazacKarte({ wlaczona: true }, true), false);
});

test('653: stan zgody: własny z tabeli, dla trenera z funkcji; „nie wiadomo” nigdy nie znaczy „brak danych”', async () => {
  const z = await modul('js/zgoda-trenera.mjs', 'BM_ZGODA_TRENERA');
  assert.deepEqual(await z.stan(sbZgody({ from: { data: [{ nr: 4, wersja: 'trener-zdrowie-1' }], error: null } })), { wlaczona: true });
  assert.deepEqual(await z.stan(sbZgody({ from: { data: [], error: null } })), { wlaczona: false });
  assert.deepEqual(await z.stan(sbZgody({ from: { data: null, error: { code: '42P01' } } })), { wlaczona: null });
  const t = (odp) => z.stanDlaTrenera(sbZgody({ rpc: odp }), ZAWODNIK);
  assert.deepEqual(await t({ data: true, error: null }), { udostepnia: true, komunikat: '' });
  assert.deepEqual(await t({ data: false, error: null }), { udostepnia: false, komunikat: 'Zawodnik nie udostępnia danych o zdrowiu.' });
  for (const odp of [{ data: null, error: null }, { data: null, error: { code: 'PGRST202' } }, undefined]) assert.equal((await t(odp)).udostepnia, null);
  const sb = sbZgody({ rpc: { data: true, error: null } });
  await z.stanDlaTrenera(sb, ZAWODNIK);
  assert.deepEqual(sb.wolania, [['zgoda_trenera_zdrowie_stan', { p_athlete_id: ZAWODNIK }]]);
});

function sbEksport(tabele, bledy = {}) {
  const zapytania = [];
  return {
    zapytania,
    from(t) {
      const z = { tabela: t };
      const q = {
        select(k) { z.kolumny = k; return q; },
        eq(k, w) { z.filtr = [k, w]; return q; },
        range(od, doo) {
          zapytania.push({ ...z, od, doo });
          if (bledy[t]) return Promise.resolve({ data: null, error: bledy[t] });
          const moje = (tabele[t] || []).filter((w) => w[z.filtr[0]] === z.filtr[1]);
          return Promise.resolve({ data: moje.slice(od, doo + 1), error: null });
        },
      };
      return q;
    },
  };
}

test('653: eksport pyta tylko o własne wiersze i nigdy bez filtra', async () => {
  const e = await modul('js/eksport-danych.mjs', 'BM_EKSPORT_DANYCH');
  const obce = '00000000-0000-4000-8000-0000000000b2';
  const sb = sbEksport({
    athletes: [{ id: ZAWODNIK, user_id: KONTO, full_name: 'Atrapa A' }, { id: obce, user_id: '00000000-0000-4000-8000-0000000000b1', full_name: 'Atrapa B' }],
    wpisy: [{ id: 1, athlete_id: ZAWODNIK, tresc: 'mój' }, { id: 2, athlete_id: obce, tresc: 'cudzy' }],
    zgody: [{ konto: KONTO, nr: 1 }],
    nutrition_meals: [{ athlete_id: KONTO, nazwa: 'owsianka' }, { athlete_id: ZAWODNIK, nazwa: 'pod złym kluczem' }],
  });
  const r = await e.zbierz({ sb, konto: KONTO, zawodnik: ZAWODNIK, teraz: () => new Date('2026-12-24T03:00:00Z') });
  assert.equal(r.ok, true);
  assert.equal(sb.zapytania.length, e.ZRODLA.length, 'jedno zapytanie na źródło przy małych tabelach');
  for (const z of sb.zapytania) {
    const zrodlo = e.ZRODLA.find((x) => x.tabela === z.tabela);
    assert.deepEqual(z.filtr, [zrodlo.kolumna, zrodlo.klucz === 'konto' ? KONTO : ZAWODNIK], z.tabela + ': filtr po własnym koncie');
  }
  assert.deepEqual(r.dane.tabele.wpisy.wiersze, [{ id: 1, athlete_id: ZAWODNIK, tresc: 'mój' }], 'cudzy wpis nie wchodzi, choć baza by go oddała');
  assert.equal(r.dane.tabele.nutrition_meals.wierszy, 1, 'żywienie idzie po koncie, nie po wierszu zawodnika');
  assert.equal(r.dane.wygenerowano, '2026-12-24T03:00:00.000Z');
  assert.equal(r.dane.format, 'biegamy-eksport');
  assert.equal(e.nazwaPliku(new Date('2026-12-24T03:00:00Z')), 'biegamy-moje-dane-2026-12-24.json');
});

test('653: eksport bez konta nie pyta bazy; brak tabeli nie przerywa, tylko trafia na listę pominiętych', async () => {
  const e = await modul('js/eksport-danych.mjs', 'BM_EKSPORT_DANYCH');
  for (const o of [{}, { konto: KONTO }, { konto: 'x', zawodnik: ZAWODNIK }, { konto: KONTO, zawodnik: "' or 1=1" }]) {
    const sb = sbEksport({});
    assert.equal((await e.zbierz({ sb, ...o })).ok, false);
    assert.equal(sb.zapytania.length, 0);
  }
  const sb = sbEksport({ athletes: [{ id: ZAWODNIK, user_id: KONTO }] }, { trasy: { code: '42P01', message: 'relation does not exist' }, wellness: { code: '42501' } });
  const r = await e.zbierz({ sb, konto: KONTO, zawodnik: ZAWODNIK });
  assert.equal(r.ok, true);
  assert.deepEqual(r.dane.pominiete.map((p) => p.tabela + ':' + p.powod), ['wellness:42501', 'trasy:42P01']);
  assert.ok(!('trasy' in r.dane.tabele));
  const bezProfilu = await e.zbierz({ sb: sbEksport({}), konto: KONTO, zawodnik: ZAWODNIK });
  assert.equal(bezProfilu.ok, false, 'bez własnego profilu nie ma pliku');
});

test('653: eksport czyta stronami i wycina sekrety', async () => {
  const e = await modul('js/eksport-danych.mjs', 'BM_EKSPORT_DANYCH');
  const logi = Array.from({ length: 2300 }, (_, i) => ({ id: i, athlete_id: ZAWODNIK }));
  const sb = sbEksport({ athletes: [{ id: ZAWODNIK, user_id: KONTO, f6_runner_key: 'tajne', strava_access_token: 'tajne', full_name: 'Atrapa A' }], training_logs: logi });
  const r = await e.zbierz({ sb, konto: KONTO, zawodnik: ZAWODNIK });
  assert.equal(r.dane.tabele.training_logs.wierszy, 2300);
  assert.deepEqual(sb.zapytania.filter((z) => z.tabela === 'training_logs').map((z) => z.od), [0, 1000, 2000]);
  assert.deepEqual(r.dane.tabele.athletes.wiersze, [{ id: ZAWODNIK, user_id: KONTO, full_name: 'Atrapa A' }], 'klucze i tokeny nie wychodzą, nawet gdy baza je odda');
  assert.doesNotMatch(JSON.stringify(r.dane), /tajne/);
});

test('653: lista źródeł eksportu: bez tabel z sekretami, kolumny profilu tylko z tych, które zalogowany może czytać', async () => {
  const e = await modul('js/eksport-danych.mjs', 'BM_EKSPORT_DANYCH');
  const nazwy = e.ZRODLA.map((z) => z.tabela);
  assert.equal(new Set(nazwy).size, nazwy.length, 'bez powtórzeń');
  for (const zla of ['intervals_credentials', 'intervals_connections', 'push_subscriptions', 'coach_athlete_notes', 'ai_alerts']) assert.ok(!nazwy.includes(zla), zla + ' nie jest na liście');
  for (const trzeba of ['athletes', 'zgody', 'training_logs', 'wellness', 'injuries', 'nutrition_meals', 'wpisy']) assert.ok(nazwy.includes(trzeba), trzeba);
  const granty = /authenticated \/ SELECT na kolumnach:\n\s+([^\n]+)/.exec(czytaj('supabase/schema/rls/athletes.txt'))[1].split(',').map((k) => k.trim());
  const profil = e.ZRODLA.find((z) => z.tabela === 'athletes');
  for (const k of profil.kolumny.split(',').map((x) => x.trim())) assert.ok(granty.includes(k), 'athletes.' + k + ' jest w grancie kolumnowym z migawki (inaczej odczyt profilu kończy się odmową)');
  assert.doesNotMatch(profil.kolumny, /key|token|secret/i);
  assert.equal(e.ZRODLA.find((z) => z.tabela === 'wellness').kolumny, 'date, resting_hr, hrv, sleep_secs, readiness', 'wellness bez kolumny weight, do której przeglądarka nie ma odczytu od 20261260');
  const kod = czytaj('js/eksport-danych.mjs');
  assert.doesNotMatch(kod, /\.insert\(|\.update\(|\.delete\(|\.upsert\(|\.rpc\(|service_role|innerHTML/, 'eksport tylko czyta');
});

test('653: moduły nie są jeszcze podpięte do żadnej strony ani do pamięci podręcznej aplikacji', () => {
  for (const strona of fs.readdirSync(KORZEN).filter((n) => n.endsWith('.html')).concat(['sw.js'])) {
    assert.doesNotMatch(czytaj(strona), /zgoda-trenera\.mjs|eksport-danych\.mjs/, strona + ': podpięcie to osobna paczka po decyzji Dyrektora');
  }
});
