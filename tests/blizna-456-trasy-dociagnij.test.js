// Blizna #456 (1.12.2026) — T3: dociągnięcie kształtów tras do treningów sprzed włączenia T2.
//
//   T2 zapisuje kształt tylko przy imporcie nowego treningu, więc 1721 starszych treningów z GPS (33 konta) kształtu nie ma. Dociągamy je ręcznie,
//   partiami, cudzym tokenem do intervals, dlatego zasady są twarde: jedno zapytanie na sekundę, stop na 429 i 401, tylko treningi bez kształtu,
//   kursor w głąb historii, dostęp wyłącznie z sekretem. Kształt liczy ten sam kod co import (zapiszTrase), żeby T3 nie mogło dać innego niż T2.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const M = () => import(pathToFileURL(path.join(KORZEN, 'supabase/functions/_shared/trasy-dociagnij.mjs')).href);
const EF = czytaj('supabase/functions/trasy-dociagnij/index.ts'), MODUL = czytaj('supabase/functions/_shared/trasy-dociagnij.mjs'), SKRYPT = czytaj('tools/trasy-dociagnij.sh'), KONFIG = czytaj('supabase/config.toml');
const POMOCNIK = require(path.join(KORZEN, 'tools/trasy-dociagnij-json.cjs'));
const KONTO = '11111111-2222-4333-8444-555555555555';
const id = (n) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const goly = (x) => JSON.parse(JSON.stringify(x));

/** pętla ok. 6 km wokół punktu: strumień w kształcie intervals (data = szerokości, data2 = długości) */
function petla() { const lat = [], lon = []; for (let i = 0; i <= 120; i++) { const a = i / 120 * Math.PI * 2; lat.push(52.2 + 0.009 * Math.sin(a)); lon.push(21.0 + 0.013 * Math.cos(a) * (1 + 0.2 * Math.sin(2 * a))); } return [{ type: 'latlng', data: lat, data2: lon }]; }
const wpis = (n, dod) => Object.assign({ id: id(n), external_id: 'i' + n, training_type: 'Spokojny', icu_trainer: false, icu_stream_types: ['time', 'latlng'], logged_at: '2026-11-' + String(30 - n).padStart(2, '0') + 'T10:00:00+00:00' }, dod || {});

/** Atrapa bazy i sieci. odp(n, adres) → { status, json, naglowki } dla n-tego zapytania do intervals. */
function swiat({ wpisy = [], gotowe = [], cred = { access_token: 'tok', api_key: null }, odp = () => ({ status: 200, json: petla() }) } = {}) {
  const zapytania = [], zapisy = [], pobrania = [], czekania = [];
  const svc = { from(t) { const q = { t, f: [] };
    const l = { select() { return l; }, eq(k, v) { q.f.push(['eq', k, v]); return l; }, not(k, o, v) { q.f.push(['not', k, o, v]); return l; }, lt(k, v) { q.f.push(['lt', k, v]); return l; },
      order(k, o) { q.kolejnosc = [k, o]; return l; }, limit(n) { q.limit = n; return l; },
      maybeSingle() { zapytania.push(q); return Promise.resolve({ data: cred, error: null }); },
      upsert(w, o) { if (t !== 'trasy_mapa') zapisy.push([t, goly(w), o]); return Promise.resolve({ error: null }); },   /* linia do mapy: blizna-469 */
      update(w) { return { eq(k, v) { zapisy.push([t + ':zmiana', goly(w), [k, v]]); return Promise.resolve({ error: null }); } }; },
      then(a, b) { zapytania.push(q);
        let dane = t === 'trasy' ? gotowe.map((x) => (typeof x === 'string' ? { log_id: x, wersja: 2 } : x)) : wpisy.slice();
        if (t === 'training_logs') { const lt = q.f.find((x) => x[0] === 'lt'); if (lt) dane = dane.filter((x) => x.logged_at < lt[2]); dane = dane.sort((p, r) => String(r.logged_at).localeCompare(String(p.logged_at))).slice(0, q.limit || 1000); }
        return Promise.resolve({ data: dane, error: null }).then(a, b); } };
    return l; } };
  const fetchFn = (adres, op) => { pobrania.push([adres, op.headers.Authorization]); const o = odp(pobrania.length, adres);
    return Promise.resolve({ ok: o.status >= 200 && o.status < 300, status: o.status, json: () => Promise.resolve(o.json), headers: { get: (k) => (o.naglowki || {})[k] || null } }); };
  const czekaj = (ms) => { czekania.push(ms); return Promise.resolve(); };
  return { svc, fetchFn, czekaj, zapytania, zapisy, pobrania, czekania };
}

test('(1) partia: tylko treningi z GPS bez kształtu, od najnowszych, jedno zapytanie na sekundę, kształt z kodu importu', async () => {
  const { dociagnijTrasy, ODSTEP_MS } = await M();
  const s = swiat({ wpisy: [wpis(1), wpis(2, { icu_stream_types: ['time'] }), wpis(3), wpis(4), wpis(5, { training_type: 'Rower' }), wpis(6, { icu_stream_types: null })], gotowe: [id(3)] });
  const w = await dociagnijTrasy({ svc: s.svc, athleteId: KONTO, limit: 10, fetchFn: s.fetchFn, czekaj: s.czekaj, czyBieg: (t) => t === 'Spokojny' });
  assert.deepEqual(goly(w), { ok: true, sprawdzone: 3, zapisane: 3, bez_trasy: 0, bledy: {}, zostalo: 0, wiecej: false, nastepny_przed: '2026-11-25T10:00:00+00:00', stop: null, czekaj_s: null });
  assert.deepEqual(s.pobrania.map((p) => p[0]), ['i1', 'i4', 'i5'].map((x) => 'https://intervals.icu/api/v1/activity/' + x + '/streams?types=latlng'), 'bez GPS i z gotowym kształtem pominięte; od najnowszych');
  assert.deepEqual(s.pobrania.map((p) => p[1]), ['Bearer tok', 'Bearer tok', 'Bearer tok']);
  assert.equal(ODSTEP_MS, 1000); assert.deepEqual(s.czekania, [1000, 1000], 'odstęp między zapytaniami, nie po ostatnim');
  assert.deepEqual(s.zapisy.map((z) => [z[0], z[1].log_id, z[1].athlete_id, typeof z[1].ksztalt, z[1].ksztalt_pub === null, z[2].onConflict]),
    [['trasy', id(1), KONTO, 'string', false, 'log_id'], ['trasy', id(4), KONTO, 'string', false, 'log_id'], ['trasy', id(5), KONTO, 'string', true, 'log_id']], 'bieg ma wersję publiczną, rower nie');
  for (const z of s.zapisy) { assert.ok(z[1].ksztalt.length <= 4000 && !/\d{2}\.\d{3}/.test(z[1].ksztalt), 'kształt bez współrzędnych'); assert.deepEqual(Object.keys(z[1]).sort(), ['athlete_id', 'dystans_m', 'ksztalt', 'ksztalt_pub', 'log_id', 'wersja']); }
  const log = s.zapytania.find((q) => q.t === 'training_logs');
  assert.deepEqual(log.f, [['eq', 'athlete_id', KONTO], ['eq', 'external_source', 'intervals'], ['not', 'external_id', 'is', null]]); assert.deepEqual(log.kolejnosc, ['logged_at', { ascending: false }]);
  assert.deepEqual(s.zapytania.find((q) => q.t === 'trasy').f, [['eq', 'athlete_id', KONTO]]);
});

test('(2) limit partii i kursor: reszta zostaje na następną partię; kursor „przed” sięga w starszą historię', async () => {
  const { dociagnijTrasy, limitPartii, LIMIT_DOMYSLNY, LIMIT_MAKS } = await M();
  const wpisy = [1, 2, 3, 4, 5].map((n) => wpis(n));
  const s = swiat({ wpisy });
  const w = await dociagnijTrasy({ svc: s.svc, athleteId: KONTO, limit: 2, fetchFn: s.fetchFn, czekaj: s.czekaj });
  assert.deepEqual([w.sprawdzone, w.zapisane, w.zostalo, w.nastepny_przed], [2, 2, 3, '2026-11-28T10:00:00+00:00']);
  const d = swiat({ wpisy });
  const w2 = await dociagnijTrasy({ svc: d.svc, athleteId: KONTO, limit: 2, przed: w.nastepny_przed, fetchFn: d.fetchFn, czekaj: d.czekaj });
  assert.deepEqual(d.pobrania.map((p) => p[0].match(/activity\/(i\d+)\//)[1]), ['i3', 'i4'], 'druga partia zaczyna za kursorem');
  assert.deepEqual(d.zapytania.find((q) => q.t === 'training_logs').f.find((x) => x[0] === 'lt'), ['lt', 'logged_at', '2026-11-28T10:00:00+00:00']); assert.equal(w2.zostalo, 1);
  assert.deepEqual([limitPartii(undefined), limitPartii('abc'), limitPartii(0), limitPartii(-3), limitPartii(7.9), limitPartii(1000)], [LIMIT_DOMYSLNY, LIMIT_DOMYSLNY, LIMIT_DOMYSLNY, LIMIT_DOMYSLNY, 7, LIMIT_MAKS]);
  assert.ok(LIMIT_MAKS <= 60 && LIMIT_DOMYSLNY <= LIMIT_MAKS);
});

test('(3) stop na 429 i 401: partia kończy się od razu, trening nie liczy się jako sprawdzony, wynik mówi ile odczekać', async () => {
  const { dociagnijTrasy } = await M();
  const wpisy = [1, 2, 3, 4].map((n) => wpis(n));
  const s = swiat({ wpisy, odp: (n) => (n === 2 ? { status: 429, json: {}, naglowki: { 'Retry-After': '120' } } : { status: 200, json: petla() }) });
  const w = await dociagnijTrasy({ svc: s.svc, athleteId: KONTO, limit: 10, fetchFn: s.fetchFn, czekaj: s.czekaj });
  assert.deepEqual([w.ok, w.stop, w.czekaj_s, w.sprawdzone, w.zapisane, w.zostalo, w.nastepny_przed], [true, '429', 120, 1, 1, 3, '2026-11-29T10:00:00+00:00']);
  assert.equal(s.pobrania.length, 2, 'po 429 ani jednego zapytania więcej'); assert.equal(s.zapisy.length, 1);
  const bezNaglowka = swiat({ wpisy, odp: () => ({ status: 429, json: {} }) });
  assert.equal((await dociagnijTrasy({ svc: bezNaglowka.svc, athleteId: KONTO, fetchFn: bezNaglowka.fetchFn, czekaj: bezNaglowka.czekaj })).czekaj_s, 900, 'bez nagłówka: kwadrans');
  const u = swiat({ wpisy, odp: () => ({ status: 401, json: {} }) });
  const wu = await dociagnijTrasy({ svc: u.svc, athleteId: KONTO, fetchFn: u.fetchFn, czekaj: u.czekaj });
  assert.deepEqual([wu.stop, wu.czekaj_s, wu.sprawdzone, u.pobrania.length], ['401', null, 0, 1]);
});

test('(4) trening bez trasy i błąd pojedynczego treningu nie zatrzymują partii; brak połączenia konta nie pyta intervals', async () => {
  const { dociagnijTrasy } = await M();
  const wpisy = [1, 2, 3, 4].map((n) => wpis(n));
  const s = swiat({ wpisy, odp: (n) => (n === 1 ? { status: 200, json: [{ type: 'latlng', data: [null, null], data2: [null, null] }] } : n === 2 ? { status: 500, json: {} } : n === 3 ? { status: 404, json: {} } : { status: 200, json: petla() }) });
  const w = await dociagnijTrasy({ svc: s.svc, athleteId: KONTO, fetchFn: s.fetchFn, czekaj: s.czekaj });
  assert.deepEqual(goly([w.sprawdzone, w.zapisane, w.bez_trasy, w.bledy, w.stop, w.zostalo]), [4, 1, 1, { 'intervals 500': 1, 'intervals 404': 1 }, null, 0]);
  const b = swiat({ wpisy, cred: null });
  const wb = await dociagnijTrasy({ svc: b.svc, athleteId: KONTO, fetchFn: b.fetchFn, czekaj: b.czekaj });
  assert.deepEqual([wb.ok, wb.stop, wb.sprawdzone, b.pobrania.length, b.zapisy.length], [true, 'brak połączenia', 0, 0, 0]);
  for (const zle of ['abc', null, KONTO + "' or 1=1"]) { const z = swiat({ wpisy }); const wz = await dociagnijTrasy({ svc: z.svc, athleteId: zle, fetchFn: z.fetchFn, czekaj: z.czekaj }); assert.equal(wz.ok, false); assert.equal(z.zapytania.length, 0, 'złe konto: bez zapytań'); }
});

test('(5) długa historia: strona bez niczego do zrobienia przesuwa kursor na swój koniec, żeby następna partia sięgnęła głębiej', async () => {
  const { dociagnijTrasy, STRONA } = await M();
  const wpisy = []; for (let n = 0; n < STRONA; n++) wpisy.push({ id: id(1000 + n), external_id: 'i' + n, training_type: 'Spokojny', icu_stream_types: ['latlng'], logged_at: new Date(Date.UTC(2026, 10, 30) - n * 3600e3).toISOString() });
  const s = swiat({ wpisy, gotowe: wpisy.map((x) => x.id) });
  const w = await dociagnijTrasy({ svc: s.svc, athleteId: KONTO, fetchFn: s.fetchFn, czekaj: s.czekaj });
  assert.deepEqual([w.sprawdzone, w.zostalo, w.wiecej, w.nastepny_przed, s.pobrania.length], [0, 0, true, wpisy[STRONA - 1].logged_at, 0]);
});

test('(6) funkcja Edge: tylko z sekretem (bez sekretu w środowisku odmawia każdemu), tylko przy włączonych trasach, logika ze wspólnego modułu', () => {
  assert.match(EF, /const chce = Deno\.env\.get\('TRASY_SEKRET'\);\n\s*const ma = req\.headers\.get\('x-trasy-sekret'\) \|\| '';\n\s*if \(!chce \|\| chce\.length < 24 \|\| ma !== chce\) return J\(401, \{ ok: false, error: 'unauthorized' \}\);/);
  assert.ok(EF.indexOf("return J(401") < EF.indexOf('createClient(SB_URL, SVCKEY)'), 'sekret sprawdzany przed sięgnięciem do bazy');
  assert.match(EF, /if \(!trasyWlaczone\(Deno\.env\.get\('TRASY_WLACZONE'\)\)\) return J\(200, \{ ok: false, error: 'trasy_wylaczone' \}\);/);
  assert.match(EF, /dociagnijTrasy\(\{ svc, athleteId: body\.athlete_id, limit: body\.limit, przed: body\.przed, tylkoStare: body\.tylko_stare === true, czyBieg: isRunType \}\)/);
  assert.doesNotMatch(EF, /Access-Control-Allow-Origin/, 'funkcja nie jest dla przeglądarki');
  assert.doesNotMatch(EF + MODUL, /console\.log\([^)]*(sekret|token|api_key|auth)/i, 'sekret i token nie trafiają do logu');
  assert.match(MODUL, /import \{ zapiszTrase, naglowekIntervals, WERSJA \} from '\.\/trasa-ksztalt\.mjs';/); assert.doesNotMatch(MODUL, /zbudujKsztalty|koduj\(/, 'kształt liczy wyłącznie kod importu');
  assert.match(KONFIG, /\[functions\.trasy-dociagnij\]\nverify_jwt = false[^\n]*sekret x-trasy-sekret obowiązkowy/);
});

test('(7) skrypt partii: sekret tylko ze środowiska, stop i błąd kończą pętlę, puste pola odpowiedzi nie przesuwają kolumn', () => {
  assert.match(SKRYPT, /if \[ -z "\$\{TRASY_SEKRET:-\}" \]; then echo "Brak TRASY_SEKRET w środowisku\."; exit 2; fi/);
  assert.doesNotMatch(SKRYPT, /TRASY_SEKRET=[A-Za-z0-9]/, 'żadnego sekretu w pliku'); assert.match(SKRYPT, /-H "x-trasy-sekret: \$TRASY_SEKRET"/);
  assert.match(SKRYPT, /IFS='\|' read -r STAN SPR ZAP BEZ ZOST NAST STOP WIECEJ RESZTA <<< "\$WIERSZ"/);
  assert.match(SKRYPT, /if \[ "\$STAN" != "OK" \]; then[^\n]*exit 1; fi\n\s*if \[ "\$STOP" != "-" \]; then[^\n]*exit 3; fi\n\s*if \[ "\$ZOST" = "0" \] && \[ "\$WIECEJ" != "tak" \]; then[^\n]*exit 0; fi/);
  assert.match(SKRYPT, /sleep 2\ndone/);
  assert.equal(POMOCNIK.cialo(KONTO, '40', ''), '{"athlete_id":"' + KONTO + '","limit":40}'); assert.equal(POMOCNIK.cialo(KONTO, '10', '2026-11-01T10:00:00+00:00'), '{"athlete_id":"' + KONTO + '","limit":10,"przed":"2026-11-01T10:00:00+00:00"}');
  assert.equal(POMOCNIK.wynik('{"ok":true,"sprawdzone":3,"zapisane":2,"bez_trasy":1,"bledy":{},"zostalo":0,"wiecej":false,"nastepny_przed":null,"stop":null}'), 'OK|3|2|1|0|-|-|nie|-');
  assert.equal(POMOCNIK.wynik('{"ok":true,"sprawdzone":1,"zapisane":1,"bez_trasy":0,"bledy":{"intervals 500":2},"zostalo":7,"wiecej":true,"nastepny_przed":"2026-11-01T10:00:00+00:00","stop":"429","czekaj_s":120}'),
    'OK|1|1|0|7|2026-11-01T10:00:00+00:00|429|tak|błędy {"intervals 500":2}; odczekaj 120 s');
  assert.equal(POMOCNIK.wynik('{"ok":false,"error":"unauthorized"}'), 'ZLE|0|0|0|0|-|-|nie|unauthorized');
  assert.match(POMOCNIK.wynik('<html>502 | Bad\nGateway</html>'), /^ZLE\|0\|0\|0\|0\|-\|-\|nie\|odpowiedź nie jest JSON-em: [^|\n]*$/, 'znak „|” i nowa linia z obcej odpowiedzi nie psują kolumn');
});
