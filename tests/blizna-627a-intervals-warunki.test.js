/* BLIZNA 627a (17.12.2026): intervals.icu pod warunki API od 31.12.2026 (zwiad 17.12, punkty L1–L6, L8–L10). Jedno miejsce na zapytania
   (_shared/intervals-zapytanie.mjs): nagłówek, limit czasu, 429 z Retry-After bez kolejnych prób, odwołanie tokena (disconnect-app),
   martwy token po 401 znika z bazy. Odłączenie przez serwer (intervals-odlacz) z pytaniem o dane, usunięcie konta odwołuje token i zeruje
   pola intervals_*, webhook importuje tylko przy żywym połączeniu, bez nowych kluczy API, wellness 4 pola, Strava pominięta, wydmuszka
   tylko z Garmina, cron wyprawy tylko dla trwających, konto ze starym kluczem dostaje jedno powiadomienie. Pas bezpieczeństwa w bazie
   (delete_my_account) i kasowanie kluczy: 627b. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const KORZEN = path.join(__dirname, '..');
const F = 'supabase/functions/';
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r/g, '');
const zaladuj = (p) => import(pathToFileURL(path.join(KORZEN, p)).href);
const MOD = F + '_shared/intervals-zapytanie.mjs';

function odpowiedz(status, naglowki = {}, cialo = null) {
  const h = Object.fromEntries(Object.entries(naglowki).map(([k, v]) => [k.toLowerCase(), v]));
  return { status, ok: status >= 200 && status < 300, headers: { get: (n) => (h[String(n).toLowerCase()] ?? null) }, json: async () => cialo, text: async () => JSON.stringify(cialo) };
}

/* atrapa klienta bazy: łańcuch from().select/update/delete/insert/eq/is/maybeSingle; await zapisuje operację */
function atrapaBazy(o = {}) {
  const ops = [];
  const from = (tabela) => {
    const op = { tabela, akcja: null, dane: null, filtry: [], select: null };
    const wynik = () => {
      if (op.akcja === 'update' && op.tabela === 'athletes' && op.select) return { data: o.hit || [], error: null };
      if (op.akcja === 'select' && op.tabela === 'athletes') return { data: o.trener || null, error: null };
      if (op.akcja === 'select' && op.tabela === 'notifications') return o.bladOdczytu ? { data: null, error: { code: 'x' } } : { data: o.powiadomienia || [], error: null };
      return { data: null, error: (o.bledy && o.bledy[op.tabela + ':' + op.akcja]) || null };
    };
    const b = {
      select(k) { if (!op.akcja) op.akcja = 'select'; op.select = k; return b; },
      update(d) { op.akcja = 'update'; op.dane = d; return b; },
      delete() { op.akcja = 'delete'; return b; },
      insert(d) { op.akcja = 'insert'; op.dane = d; ops.push(op); return Promise.resolve({ data: null, error: null }); },
      eq(k, v) { op.filtry.push(['eq', k, v]); return b; },
      is(k, v) { op.filtry.push(['is', k, v]); return b; },
      limit(n) { op.filtry.push(['limit', n]); return b; },
      maybeSingle() { ops.push(op); return Promise.resolve(wynik()); },
      then(res, rej) { ops.push(op); return Promise.resolve(wynik()).then(res, rej); },
    };
    return b;
  };
  return { from, ops };
}

test('(1) nagłówek i ścieżka: OAuth = Bearer i zero, stary klucz = Basic i numer, brak poświadczeń = null', async () => {
  const M = await zaladuj(MOD);
  /* 627b: klucz API tylko do 30.12.2026 23:59:59 czasu warszawskiego; zegar w teście stały (bez bomby dat), granica w blizna-627b-klucze-api */
  const PRZED = Date.parse('2026-12-30T22:59:59Z'), PO = Date.parse('2026-12-30T23:00:00Z');
  assert.equal(M.naglowekIntervals({ access_token: 'tok', api_key: 'k' }, PRZED), 'Bearer tok', 'OAuth wygrywa');
  assert.equal(M.naglowekIntervals({ access_token: null, api_key: 'k' }, PRZED), 'Basic ' + Buffer.from('API_KEY:k').toString('base64'));
  assert.equal(M.naglowekIntervals({ access_token: null, api_key: 'k' }, PO), null, 'od 31.12 klucz API bez nagłówka');
  assert.equal(M.naglowekIntervals({ access_token: 'tok', api_key: 'k' }, PO), 'Bearer tok');
  assert.equal(M.naglowekIntervals(null), null); assert.equal(M.naglowekIntervals({}), null);
  assert.equal(M.icuWSciezce({ access_token: 'tok' }, 'i123'), '0'); assert.equal(M.icuWSciezce({ api_key: 'k' }, 'i123'), 'i123'); assert.equal(M.icuWSciezce({ api_key: 'k' }, null), null);
  assert.equal(M.przezKluczApi({ api_key: 'k' }), true); assert.equal(M.przezKluczApi({ api_key: 'k', access_token: 'tok' }), false); assert.equal(M.przezKluczApi(null), false);
  assert.deepEqual({ ...M.POLA_ROZLACZENIA }, { intervals_athlete_id: null, intervals_connected_at: null, intervals_can_write: false, intervals_can_wellness: false, intervals_token_dead_at: null });
});

test('(2) Retry-After: sekundy, data HTTP, brak albo śmieci = 900 s, zawsze od 1 s do doby', async () => {
  const M = await zaladuj(MOD);
  assert.equal(M.czekajSekund('120'), 120); assert.equal(M.czekajSekund(' 5 '), 5);
  assert.equal(M.czekajSekund(null), 900); assert.equal(M.czekajSekund(''), 900); assert.equal(M.czekajSekund('za chwilę'), 900);
  const teraz = Date.parse('2026-12-17T12:00:00Z');
  assert.equal(M.czekajSekund('Thu, 17 Dec 2026 12:05:00 GMT', teraz), 300);
  assert.equal(M.czekajSekund('Thu, 17 Dec 2026 11:00:00 GMT', teraz), 1, 'data z przeszłości = 1 s, nie zero ani minus');
  assert.equal(M.czekajSekund('999999'), 86400); assert.equal(M.czekajSekund('0'), 1);
});

test('(3) zapytajIntervals: nie rzuca; 429 oddaje czekajS; błąd sieci = status 0; nagłówek tylko z auth', async () => {
  const M = await zaladuj(MOD);
  let wolanie = null;
  const w429 = await M.zapytajIntervals('https://intervals.icu/api/v1/athlete/0/activities', { auth: 'Bearer t', fetchFn: async (u, i) => { wolanie = { u, i }; return odpowiedz(429, { 'Retry-After': '60' }); } });
  assert.equal(w429.status, 429); assert.equal(w429.ok, false); assert.equal(w429.czekajS, 60);
  assert.equal(wolanie.i.headers.Authorization, 'Bearer t'); assert.equal(wolanie.i.method, 'GET'); assert.ok(wolanie.i.signal, 'limit czasu');
  const bez = await M.zapytajIntervals('x', { auth: 'Bearer t', fetchFn: async () => odpowiedz(429) });
  assert.equal(bez.czekajS, 900, '429 bez Retry-After = 15 min');
  const siec = await M.zapytajIntervals('x', { fetchFn: async () => { throw new Error('ECONNRESET'); } });
  assert.equal(siec.status, 0); assert.equal(siec.ok, false); assert.equal(siec.odpowiedz, null);
  const ok = await M.zapytajIntervals('x', { auth: 'Bearer t', fetchFn: async () => odpowiedz(200, {}, [1, 2]) });
  assert.equal(ok.ok, true); assert.deepEqual(await ok.odpowiedz.json(), [1, 2]); assert.equal(ok.czekajS, undefined);
  assert.deepEqual(M.bladPrzerwy(120), { ok: false, error: 'intervals_429', czekaj_s: 120 }); assert.equal(M.bladPrzerwy(undefined).czekaj_s, 900);
});

test('(4) odwołanie tokena: DELETE disconnect-app z Bearer; 200 i 401 = odwołany; klucz API i brak tokena bez zapytania', async () => {
  const M = await zaladuj(MOD);
  const wolania = [];
  const f = (status) => async (u, i) => { wolania.push({ u, i }); return odpowiedz(status); };
  assert.deepEqual(await M.odwolajToken({ access_token: 'tok' }, { fetchFn: f(200) }), { odwolany: true, status: 200 });
  assert.equal(wolania[0].u, 'https://intervals.icu/api/v1/disconnect-app'); assert.equal(wolania[0].i.method, 'DELETE'); assert.equal(wolania[0].i.headers.Authorization, 'Bearer tok');
  assert.equal((await M.odwolajToken({ access_token: 'tok' }, { fetchFn: f(401) })).odwolany, true, 'token już nieważny = skutek ten sam');
  assert.deepEqual(await M.odwolajToken({ access_token: 'tok' }, { fetchFn: f(500) }), { odwolany: false, powod: 'intervals_500', status: 500 });
  assert.equal((await M.odwolajToken({ access_token: 'tok' }, { fetchFn: f(429) })).powod, 'intervals_429');
  assert.equal((await M.odwolajToken({ access_token: 'tok' }, { fetchFn: async () => { throw new Error('x'); } })).powod, 'siec');
  const przed = wolania.length;
  assert.deepEqual(await M.odwolajToken({ api_key: 'k' }, { fetchFn: f(200) }), { odwolany: false, powod: 'klucz_api' });
  assert.deepEqual(await M.odwolajToken(null, { fetchFn: f(200) }), { odwolany: false, powod: 'brak_tokena' });
  assert.equal(wolania.length, przed, 'bez tokena OAuth nie pytamy intervals');
});

test('(5) rozlacz: odwołanie, poświadczenia, zerowanie pól, status; usunDane dokłada wellness i kopię szczegółów; treningi nietknięte', async () => {
  const M = await zaladuj(MOD);
  const db = atrapaBazy();
  const w = await M.rozlacz(db, 'ath-1', { access_token: 'tok' }, { fetchFn: async () => odpowiedz(200) });
  assert.equal(w.odwolanie.odwolany, true); assert.deepEqual(w.bledy, []);
  const kroki = db.ops.map((o) => o.tabela + ':' + o.akcja);
  assert.deepEqual(kroki, ['intervals_credentials:delete', 'athletes:update', 'intervals_status:delete']);
  assert.deepEqual(db.ops[1].dane, { ...M.POLA_ROZLACZENIA }); assert.deepEqual(db.ops[1].filtry, [['eq', 'id', 'ath-1']]);
  const db2 = atrapaBazy();
  await M.rozlacz(db2, 'ath-1', { api_key: 'k' }, { usunDane: true, fetchFn: async () => { throw new Error('nie wolno pytać'); } });
  assert.deepEqual(db2.ops.map((o) => o.tabela + ':' + o.akcja), ['intervals_credentials:delete', 'athletes:update', 'intervals_status:delete', 'wellness:delete', 'intervals_activities:delete']);
  assert.ok(db2.ops.every((o) => o.tabela !== 'training_logs'), 'zaimportowane treningi zostają');
  const db3 = atrapaBazy({ bledy: { 'athletes:update': { code: 'x' } } });
  assert.deepEqual((await M.rozlacz(db3, 'ath-1', null)).bledy, ['athletes'], 'błąd kroku widać w wyniku');
});

test('(6) oznaczMartwyToken: pierwsze wykrycie = flaga i dwa powiadomienia; zawsze kasuje poświadczenia; athlete_id zostaje', async () => {
  const M = await zaladuj(MOD);
  const db = atrapaBazy({ hit: [{ full_name: 'Zawodnik Testowy', coach_id: 'coach-uid' }], trener: { id: 'coach-ath' } });
  await M.oznaczMartwyToken(db, 'ath-1');
  const kroki = db.ops.map((o) => o.tabela + ':' + o.akcja);
  assert.deepEqual(kroki, ['athletes:update', 'notifications:insert', 'athletes:select', 'notifications:insert', 'intervals_credentials:delete']);
  assert.deepEqual(Object.keys(db.ops[0].dane), ['intervals_token_dead_at'], 'tylko flaga, intervals_athlete_id zostaje dla „Połącz ponownie”');
  assert.deepEqual(db.ops[0].filtry, [['eq', 'id', 'ath-1'], ['is', 'intervals_token_dead_at', null]]);
  assert.equal(db.ops[3].dane.athlete_id, 'coach-ath');
  const drugi = atrapaBazy({ hit: [] });
  await M.oznaczMartwyToken(drugi, 'ath-1');
  assert.deepEqual(drugi.ops.map((o) => o.tabela + ':' + o.akcja), ['athletes:update', 'intervals_credentials:delete'], 'flaga już była: bez powiadomień, token i tak znika');
});

test('(7) wydmuszka tylko z Garmina, Strava pominięta (także z urządzeniem Garmina)', async () => {
  const W = await zaladuj(F + '_shared/wydmuszka.mjs');
  const pusta = { id: 'i1', distance: null, moving_time: null, elapsed_time: null, icu_training_load: null };
  assert.equal(W.wydmuszkaGarmina({ ...pusta, source: 'GARMIN_CONNECT' }), true);
  assert.equal(W.wydmuszkaGarmina({ ...pusta, source: 'COROS' }), false, 'zaślepka innej marki to nie „Garmin ograniczył dostęp”');
  assert.equal(W.wydmuszkaGarmina({ ...pusta, source: 'STRAVA', device_name: 'Garmin Forerunner 255' }), false, 'Strava wygrywa z device_name');
  assert.equal(W.zeStravy({ source: 'strava' }), true); assert.equal(W.zeStravy({ source: 'GARMIN_CONNECT' }), false); assert.equal(W.zeStravy(null), false);
});

test('(8) ogniwo: zaślepki Stravy nie są źródłem ani „nowe w intervals”; liczone w szczegółach', async () => {
  const O = await zaladuj(F + 'intervals-status/ogniwo.mjs');
  const d = '2026-12-17';
  const strava = { id: 's1', start_date_local: '2026-12-16T08:00:00', source: 'STRAVA' };
  const tylkoStrava = O.ustalOgniwo({ polaczony: true, http: 200, aktywnosci: [strava], ostBiegamy: null, dzis: d });
  assert.equal(tylkoStrava.ogniwo, 'zegarek', 'zegarek nie wysyła do intervals bezpośrednio'); assert.equal(tylkoStrava.szczegoly.strava, 1); assert.equal(tylkoStrava.zrodlo, null);
  const mieszane = O.ustalOgniwo({ polaczony: true, http: 200, aktywnosci: [strava, { id: 'g1', start_date_local: '2026-12-15T08:00:00', source: 'GARMIN_CONNECT', distance: 5000, moving_time: 1500 }], ostBiegamy: '2026-12-15', dzis: d });
  assert.equal(mieszane.ogniwo, 'ok', 'nowsza Strava nie robi z importu problemu'); assert.equal(mieszane.zrodlo, 'Garmin Connect');
});

test('(9) strażnik: nagłówek Basic składa tylko intervals-zapytanie.mjs; markIntervalsDead zniknął z funkcji', () => {
  const pliki = [];
  const zbierz = (dir, wzor) => { for (const e of fs.readdirSync(path.join(KORZEN, dir), { withFileTypes: true })) { const p = dir + '/' + e.name; if (e.isDirectory()) zbierz(p, wzor); else if (wzor.test(e.name)) pliki.push(p); } };
  zbierz('supabase/functions', /\.(ts|mjs|js)$/); zbierz('js', /\.(js|mjs)$/);
  for (const e of fs.readdirSync(KORZEN)) if (/\.html$/.test(e)) pliki.push(e);
  const zBasic = pliki.filter((p) => /btoa\(\s*["'`]API_KEY:/.test(czytaj(p)));
  assert.deepEqual(zBasic, [MOD], 'Basic tylko w jednym miejscu (do 31.12.2026)');
  assert.deepEqual(pliki.filter((p) => p.startsWith('supabase/') && /markIntervalsDead/.test(czytaj(p))), []);
  for (const ef of ['intervals-sync', 'intervals-status', 'intervals-activity-detail', 'intervals-hr-aggregate', 'intervals-push', 'akcja-wyprawa-slad']) {
    const s = czytaj(F + ef + '/index.ts');
    assert.doesNotMatch(s, /intervals\.icu\/api/, ef + ': adres API tylko przez ICU_API');
    assert.doesNotMatch(s, /await fetch\(/, ef + ': zapytania do intervals tylko przez zapytajIntervals');
    assert.match(s, /oznaczMartwyToken\(/, ef + ': 401 kasuje martwy token');
    assert.match(s, /status === 429|czekaj_s|bladPrzerwy/, ef + ': 429 bez kolejnych prób');
  }
});

test('(10) intervals-odlacz: tylko właściciel, rozlacz po stronie serwera, bez tokena w odpowiedzi; config verify_jwt', () => {
  const s = czytaj(F + 'intervals-odlacz/index.ts');
  assert.match(s, /import \{ wymagajUsera \} from "\.\.\/_shared\/wymagaj-usera\.mjs";/);
  assert.match(s, /const user = await wymagajUsera\(req\);\n\s+if \(!user\) return J\(401/);
  assert.match(s, /from\("athletes"\)\.select\("id"\)\.eq\("user_id", user\.id\)/, 'konto z sesji, nie z treści');
  assert.match(s, /const usunDane = body\.usun_dane === true;/); assert.match(s, /rozlacz\(svc, ath\.id, cred, \{ usunDane \}\)/);
  assert.doesNotMatch(s, /access_token[^\n]*J\(|api_key[^\n]*J\(/, 'poświadczenia nigdy w odpowiedzi');
  assert.doesNotMatch(s, /sb_publishable_/, 'klucz publiczny tylko w wymagaj-usera');
  assert.match(czytaj('supabase/config.toml'), /\[functions\.intervals-odlacz\]\nverify_jwt = true /);
});

test('(11) delete-account: token czytany przed rpc, odwołanie i zerowanie pól po udanym rpc, przed kolejką zdjęć', () => {
  const s = czytaj(F + 'delete-account/index.ts');
  const odczyt = s.indexOf("admin.from('intervals_credentials').select('access_token,api_key')"), rpc = s.indexOf("userClient.rpc('delete_my_account')");
  const rozl = s.indexOf('rozlacz(admin, athleteId, credIntervals)'), kol = s.indexOf("admin.storage.from('wpisy-zdjecia').list(uid");
  assert.ok(odczyt > 0 && rpc > odczyt && rozl > rpc && kol > rozl, 'kolejność: odczyt → rpc → rozłączenie → kolejka zdjęć');
  assert.ok(s.indexOf('if (rpcErr) {') < rozl, 'rozłączenie dopiero po sprawdzeniu błędu rpc');
  assert.doesNotMatch(s.slice(rozl, kol), /return json/, 'błąd rozłączenia nie przerywa (konto już usunięte)');
});

test('(12) webhook: import tylko z wierszem poświadczeń, Strava pominięta, wydmuszka tylko Garmina, 401 przy trasie kasuje token', () => {
  const w = czytaj(F + 'intervals-webhook/index.ts');
  const pol = w.indexOf("svc.from('intervals_credentials').select('athlete_id').eq('athlete_id', ath.id).maybeSingle()"), map = w.indexOf('let a = ev.activity;');
  assert.ok(pol > 0 && map > pol, 'sprawdzenie połączenia przed mapowaniem');
  assert.match(w, /if \(!polaczenie\) \{ rozlaczone\+\+; continue; \}/);
  assert.match(w, /if \(zeStravy\(a\)\) \{ strava\+\+; continue; \}/); assert.match(w, /const wydmuszka = wydmuszkaGarmina\(a\);/);
  assert.match(w, /if \(t\.status === 401\) await oznaczMartwyToken\(svc, ath\.id\);/);
  assert.match(w, /return J\(200, \{ ok: true, imported, dup, skipped, unmatched, domkniete, wzbogacone, rozlaczone, strava \}\);/);
});

test('(13) sync: bez nowych kluczy API, wellness 4 pola, Strava pominięta i policzona, 429 i 401 przez wspólny moduł', () => {
  const s = czytaj(F + 'intervals-sync/index.ts');
  assert.match(s, /if \(api_key\) return J\(200, \{ ok: false, error: 'klucz_api_wylaczony' \}\);/);
  assert.doesNotMatch(s, /intervals_credentials'\)\.upsert/, 'sync niczego już nie zapisuje do poświadczeń');
  const well = s.slice(s.indexOf('const wrows ='), s.indexOf("svc.from('wellness')"));
  for (const p of ['resting_hr', 'hrv', 'sleep_secs', 'readiness']) assert.ok(well.includes(p + ':'), p);
  for (const p of ['weight', 'sleep_score', 'vo2max', 'spo2', 'spO2', 'sleepScore']) assert.ok(!well.includes(p), 'bez ' + p);
  assert.match(s, /if \(ar\.status === 429\) return J\(200, bladPrzerwy\(ar\.czekajS\)\);/);
  assert.match(s, /if \(ar\.status === 401\) \{ await oznaczMartwyToken\(svc, athlete_id\);/);
  assert.match(s, /strava: stravaPominiete,/); assert.match(s, /if \(t\.status === 429\) break;/);
});

test('(14) status: bez tokena ogniwo token bez zapytania; 401 kasuje token; wszyscy z przerwą i stopem na 429; klucz_api w szczegółach', () => {
  const s = czytaj(F + 'intervals-status/index.ts');
  assert.match(s, /const bezTokena = !!\(ath && ath\.intervals_athlete_id && !auth\);/);
  assert.match(s, /let http: number \| null = bezTokena \? 401 : null/); assert.match(s, /if \(polaczony && !bezTokena\) \{/);
  assert.match(s, /if \(http === 401 && !bezTokena\) await oznaczMartwyToken\(svc, athleteId\);/);
  assert.match(s, /klucz_api: przezKluczApi\(cred\)/);
  assert.match(s, /if \(wyniki\.length\) await new Promise\(\(r\) => setTimeout\(r, PRZERWA_MS\)\);/); assert.match(s, /if \(s\.czekaj_s\) \{ przerwa = s\.czekaj_s; break; \}/);
  assert.doesNotMatch(s, /access_token[^\n]*J\(|api_key[^\n]*J\(/);
  assert.match(czytaj(F + 'intervals-oauth/index.ts'), /szczegoly: \{ \.\.\.st\.szczegoly, klucz_api: false \}/, 'OAuth kończy prośbę');
});

test('(15) wyprawa: cron tylko trwające wyprawy, webhook także zakończone, próba testowa jak dotąd; 429 kończy przebieg', () => {
  const s = czytaj(F + 'akcja-wyprawa-slad/index.ts');
  const i = s.indexOf('function doOdswiezenia('), j = s.indexOf('\n}\n', i) + 2;
  const kod = s.slice(i, j).replace('(a: Akcja, tylkoAthlete: string | null, od: string | null)', '(a, tylkoAthlete, od)');
  const doOdswiezenia = new Function(kod + '\nreturn doOdswiezenia;')();
  const trwa = { wystartowala_at: '2026-12-01T08:00:00Z', wyprawa_dotarla_at: null, testowa: false };
  const koniec = { ...trwa, wyprawa_dotarla_at: '2026-12-05T18:00:00Z' };
  assert.equal(doOdswiezenia(trwa, null, null), true); assert.equal(doOdswiezenia(koniec, null, null), false, 'cron po „Dotarliśmy” już nie pyta');
  assert.equal(doOdswiezenia(koniec, 'ath-1', null), true, 'webhook: spóźniony trening dochodzi');
  assert.equal(doOdswiezenia({ ...koniec, testowa: true }, null, '2026-11-01'), true); assert.equal(doOdswiezenia({ ...trwa, wystartowala_at: null }, 'ath-1', null), false);
  assert.match(s, /if \(!doOdswiezenia\(a, tylko, od\)\) continue;/); assert.match(s, /if \(r\.czekaj_s\) break;/);
  assert.match(s, /&& !zeStravy\(x\)\)/);
});

test('(16) profil: bez formularza klucza API, odłączenie przez serwer z pytaniem o dane (domyślnie usuń), prośba o ponowne połączenie', () => {
  const p = czytaj('profil.html');
  assert.doesNotMatch(p, /(^|[^A-Za-z])connectIntervals\(/, 'bez connectIntervals (disconnectIntervals zostaje)');
  for (const x of ['icu-api-key', 'icu-athlete-id', 'Połącz kluczem API']) assert.ok(!p.includes(x), 'bez ' + x);
  assert.doesNotMatch(p, /from\('intervals_credentials'\)/, 'przeglądarka nie dotyka poświadczeń');
  assert.match(p, /<div id="icu-connect-form"><\/div>/, 'kontener zostaje (blizna-496)');
  assert.match(p, /<input id="icuodl-dane" type="checkbox" checked /, 'domyślnie usuń');
  assert.match(p, /document\.getElementById\('icuodl-dane'\)\.checked = true;/, 'każde otwarcie zaczyna od „usuń”');
  assert.match(p, /window\.SB_FN_URL \+ '\/intervals-odlacz'/); assert.match(p, /body: JSON\.stringify\(\{ usun_dane: usunDane \}\)/);
  assert.match(p, /if \(!res\.ok \|\| !d\.ok\) throw new Error/, 'błąd serwera widać w oknie');
  assert.match(p, /from\('intervals_status'\)\.select\('szczegoly'\)\.eq\('athlete_id', _myId\)/); assert.match(p, /await pokazProsbeOAuth\(polaczony\);/);
  assert.match(p, /<div id="icu-klucz-prosba" style="display:none;/); assert.match(p, /onclick="authorizeIntervals\(\)"/);
  /* zawodnik.html jest zamrożony (testy zakresu porównują go z main), prośba na Dziś idzie powiadomieniem z serwera: test (19) */
  assert.doesNotMatch(czytaj('zawodnik.html'), /klucz_api|prosbaOAuth/);
});

test('(19) prośba o ponowne połączenie: jedno powiadomienie na konto ze starym kluczem, bez duplikatów, błąd odczytu = bez wpisu', async () => {
  const M = await zaladuj(MOD);
  const db = atrapaBazy();
  assert.equal(await M.powiadomOKluczuApi(db, 'ath-1'), true);
  assert.deepEqual(db.ops.map((o) => o.tabela + ':' + o.akcja), ['notifications:select', 'notifications:insert']);
  assert.deepEqual(db.ops[0].filtry, [['eq', 'athlete_id', 'ath-1'], ['eq', 'type', 'intervals_klucz_api'], ['limit', 1]]);
  const w = db.ops[1].dane;
  assert.equal(w.athlete_id, 'ath-1'); assert.equal(w.type, M.TYP_KLUCZ_API); assert.equal(w.read, false); assert.equal(w.from_athlete_id, null);
  assert.match(w.message, /31\.12\.2026/); assert.match(w.message, /w sekcji Połączenia/);
  assert.doesNotMatch(w.message, /OAuth|token/i, 'bez żargonu');
  const juz = atrapaBazy({ powiadomienia: [{ id: 'n1' }] });
  assert.equal(await M.powiadomOKluczuApi(juz, 'ath-1'), false); assert.deepEqual(juz.ops.map((o) => o.akcja), ['select'], 'drugi raz bez wpisu');
  const blad = atrapaBazy({ bladOdczytu: true });
  assert.equal(await M.powiadomOKluczuApi(blad, 'ath-1'), false); assert.deepEqual(blad.ops.map((o) => o.akcja), ['select'], 'błąd odczytu nie dubluje');
  const s = czytaj(F + 'intervals-status/index.ts');
  assert.match(s, /if \(przezKluczApi\(cred\)\) await powiadomOKluczuApi\(svc, athleteId\);/);
  assert.ok(s.indexOf('if (przezKluczApi(cred)) await powiadomOKluczuApi') > s.indexOf('await svc.from("intervals_status").upsert('), 'po zapisie statusu');
});

test('(17) trasy: nagłówek ze wspólnego modułu, zapiszTrase oddaje kod, 401 w dociąganiu kasuje token', async () => {
  const T = await zaladuj(F + '_shared/trasa-ksztalt.mjs');
  assert.equal(T.naglowekIntervals({ access_token: 'tok' }), 'Bearer tok'); assert.equal(T.naglowekIntervals(null), null);
  const r = await T.zapiszTrase({}, { logId: 'l', athleteId: 'a', activityId: 'i1', auth: 'Bearer t', czyBieg: true, fetchFn: async () => odpowiedz(429) });
  assert.equal(r.status, 429); assert.equal(r.powod, 'intervals 429');
  assert.match(czytaj(F + '_shared/trasy-dociagnij.mjs'), /if \(wynik\.stop === '401'\) await oznaczMartwyToken\(svc, athleteId\);/);
  assert.match(czytaj(F + '_shared/trasy-dociagnij.mjs'), /ostatniCzekaj = czekajSekund\(r\.headers\.get\('Retry-After'\)\)/);
  assert.match(czytaj(F + '_shared/trasy-mapa-dociagnij.mjs'), /if \(wynik\.stop === '401'\) await oznaczMartwyToken\(svc, athlete\.id\);/);
});

test('(18) wspólny moduł: linie import/export bez napisów (wdrożenie --use-api bierze napis ze ścieżką za plik)', () => {
  const t = czytaj(MOD);
  for (const linia of t.split('\n')) {
    if (!/import|export/i.test(linia)) continue;   /* także w środku słowa: parser wdrożenia nie zna granic słów */
    assert.doesNotMatch(linia, /["'`]/, 'linia: ' + linia);
  }
});
