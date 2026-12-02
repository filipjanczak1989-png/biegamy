// Blizna #469 (2.12.2026) — linia trasy do mapy dla innych osób: zapis tylko przy zgodzie, kasowanie przy jej cofnięciu.
//
//   Mapę własnego treningu widzi właściciel i trener ze śladu pobieranego na żywo, bez zapisu (blizna-465). Żeby pokazać mapę innym, trzeba
//   linię mieć zapisaną. Decyzja Filipa 2.12: zapisujemy ją JUŻ UCIĘTĄ (400–500 m wokół startu i mety) i tylko przy zgodzie autora oraz
//   profilu publicznym; cofnięcie zgody, profil prywatny albo usunięcie treningu kasują ją od razu wyzwalaczem w bazie; klient nie czyta
//   tabeli, tylko funkcję, która za każdym razem sprawdza zgodę. Po udzieleniu zgody dociągamy linie z ostatnich 30 dni.
//   Bazę po skutku sprawdza tools/trasy-mapa-test.sh (wycofana transakcja); tu: liczenie linii, zapis i kształt plików.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const K = () => import(pathToFileURL(path.join(KORZEN, 'supabase/functions/_shared/trasa-ksztalt.mjs')).href);
const D = () => import(pathToFileURL(path.join(KORZEN, 'supabase/functions/_shared/trasy-mapa-dociagnij.mjs')).href);
const MIGR = czytaj('supabase/migrations/20261244_trasy_mapa.sql'), WYC = czytaj('supabase/migrations/20261244_WYCOFANIE_trasy_mapa.sql');
const kod = (t) => t.split('\n').filter((l) => !/^\s*--/.test(l)).join('\n');
const goly = (x) => JSON.parse(JSON.stringify(x));
const M_NA_STOPIEN = 111195, DOM = [52.2, 21.0];
const odDomuM = (q) => Math.hypot((q[0] - DOM[0]) * M_NA_STOPIEN, (q[1] - DOM[1]) * M_NA_STOPIEN * Math.cos(DOM[0] * Math.PI / 180));
/** „Tam i z powrotem” na północ od domu: dl metrów w jedną stronę, próbka co 10 m, powrót drugą stroną ulicy. Start = meta = dom. */
function tamIZPowrotem(dl) { const lat = [], lon = [], n = Math.round(dl / 10); for (let i = 0; i <= n; i++) { lat.push(DOM[0] + (i * 10) / M_NA_STOPIEN); lon.push(DOM[1]); } for (let i = n - 1; i >= 0; i--) { lat.push(DOM[0] + (i * 10) / M_NA_STOPIEN); lon.push(DOM[1] + 0.0005); } return { type: 'latlng', data: lat, data2: lon }; }
const id = (n) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const KONTO = '11111111-2222-4333-8444-555555555555';

test('(1) linia do mapy: nic bliżej niż promień ucięcia od startu i mety, ten sam promień co publiczny kształt, tylko bieg i co najmniej 2 km', async () => {
  const M = await K();
  for (let i = 0; i < 40; i++) {
    const logId = 'log-' + i, R = M.promienDla(logId), linia = M.liniaPubliczna({ logId, strumien: tamIZPowrotem(4000), czyBieg: true });
    assert.ok(typeof linia === 'string' && linia.length >= 4 && linia.length <= 6000, 'linia mieści się w kolumnie');
    const pkt = M.liniaNaPunkty(linia).flat();
    assert.ok(pkt.length >= 4 && pkt.length <= M.MAPA_PUB_PUNKTY, 'punktów: ' + pkt.length);
    const najblizej = Math.min(...pkt.map(odDomuM));
    assert.ok(najblizej >= R - 12, logId + ': punkt ' + Math.round(najblizej) + ' m od domu przy promieniu ' + R);
    assert.ok(najblizej >= 400 - 12, 'nigdy bliżej niż 400 m');
    assert.ok(najblizej <= R + 60, 'i nie ucina dużo więcej niż promień');
    for (const p of pkt) { assert.equal(p[0], Math.round(p[0] * 1e5) / 1e5); assert.equal(p[1], Math.round(p[1] * 1e5) / 1e5); }
    /* linia jest wtedy i tylko wtedy, gdy jest publiczny kształt (te same reguły) */
    for (const dl of [1380, 1520, 4000]) { const s = tamIZPowrotem(dl); assert.equal(M.liniaPubliczna({ logId, strumien: s, czyBieg: true }) !== null, M.zbudujKsztalty({ logId, strumien: s, czyBieg: true }).ksztalt_pub !== null, logId + ' / ' + dl); }
  }
  const s = tamIZPowrotem(4000);
  assert.equal(M.liniaPubliczna({ logId: 'x', strumien: s, czyBieg: false }), null, 'nie-bieg: bez linii');
  assert.equal(M.liniaPubliczna({ logId: 'x', strumien: tamIZPowrotem(1380), czyBieg: true }), null, 'za mało po ucięciu: bez linii');
  for (const zle of [null, {}, { data: [] }, { data: [52.2], data2: [21] }]) assert.equal(M.liniaPubliczna({ logId: 'x', strumien: zle, czyBieg: true }), null);
  assert.doesNotMatch(M.liniaPubliczna({ logId: 'x', strumien: s, czyBieg: true }), /\d{2}\.\d{3}/, 'w zapisie nie ma jawnych stopni');
});

test('(2) zapis przy imporcie: linia idzie do trasy_mapa obok kształtu; błąd tego zapisu nie psuje kształtu; bez linii nie ma zapisu', async () => {
  const M = await K();
  const swiat = (bladMapy) => { const z = []; return { z, svc: { from: (t) => ({ upsert: async (w, o) => { z.push([t, goly(w), o]); if (t === 'trasy_mapa' && bladMapy === 'rzut') throw new Error('x'); return { error: t === 'trasy_mapa' && bladMapy ? { code: '42P01' } : null }; } }) } }; };
  const fetchFn = (s) => async () => ({ ok: true, status: 200, json: async () => [s] });
  const a = swiat(); const r = await M.zapiszTrase(a.svc, { logId: id(1), athleteId: KONTO, activityId: 'i1', auth: 'Bearer t', czyBieg: true, fetchFn: fetchFn(tamIZPowrotem(4000)) });
  assert.deepEqual(r, { zapisano: true }); assert.deepEqual(a.z.map((x) => x[0]), ['trasy', 'trasy_mapa']);
  assert.deepEqual(Object.keys(a.z[1][1]).sort(), ['athlete_id', 'linia', 'log_id', 'wersja']); assert.deepEqual(a.z[1][2], { onConflict: 'log_id' });
  assert.equal(a.z[1][1].log_id, id(1)); assert.equal(a.z[1][1].athlete_id, KONTO); assert.equal(a.z[1][1].linia, M.liniaPubliczna({ logId: id(1), strumien: tamIZPowrotem(4000), czyBieg: true }));
  for (const blad of [true, 'rzut']) { const b = swiat(blad); assert.deepEqual(await M.zapiszTrase(b.svc, { logId: id(1), athleteId: KONTO, activityId: 'i1', auth: 'Bearer t', czyBieg: true, fetchFn: fetchFn(tamIZPowrotem(4000)) }), { zapisano: true }, 'kształt zapisany mimo błędu linii'); }
  for (const [s, bieg, co] of [[tamIZPowrotem(4000), false, 'nie-bieg'], [tamIZPowrotem(1380), true, 'za krótka po ucięciu']]) {
    const c = swiat(); await M.zapiszTrase(c.svc, { logId: id(1), athleteId: KONTO, activityId: 'i1', auth: 'Bearer t', czyBieg: bieg, fetchFn: fetchFn(s) });
    assert.deepEqual(c.z.map((x) => x[0]), ['trasy'], co + ': tylko kształt');
  }
  /* o tym, czy wolno zapisać, decyduje baza (wyzwalacz), nie kod importu: kod nie czyta zgody i nie może się pomylić w drugą stronę */
  assert.doesNotMatch(czytaj('supabase/functions/_shared/trasa-ksztalt.mjs'), /trasy_publiczne|is_public/);
});

test('(3) dociągnięcie po zgodzie: tylko własne biegi z GPS z 30 dni bez linii, jedno zapytanie na sekundę, stop na 429 i 401, bez zgody nic', async () => {
  const { dociagnijMapy, DNI, LIMIT, ODSTEP_MS } = await D();
  assert.deepEqual([DNI, LIMIT, ODSTEP_MS], [30, 40, 1000]);
  const TERAZ = Date.parse('2026-12-02T10:00:00Z');
  const wpis = (n, dod) => Object.assign({ id: id(n), external_id: 'i' + n, training_type: 'Spokojny', icu_trainer: false, icu_stream_types: ['time', 'latlng'], logged_at: new Date(TERAZ - n * 864e5 + 3600e3).toISOString() }, dod || {});
  /* bezPub: treningi z policzonym kształtem BEZ wersji publicznej (blizna-479: dociąganie o nie nie pyta) */
  function swiat({ wpisy, gotowe = [], bezPub = [], cred = { access_token: 'tok', api_key: null }, odp = () => ({ status: 200 }) }) {
    const pobrania = [], zapisy = [], filtry = [], czekania = [];
    const svc = { from(t) { const q = { t, f: [] }; const l = { select() { return l; }, eq(k, v) { q.f.push(['eq', k, v]); return l; }, not() { return l; }, is(k, v) { q.f.push(['is', k, v]); return l; }, gte(k, v) { q.f.push(['gte', k, v]); return l; }, order() { return l; }, limit() { return l; },
      maybeSingle() { return Promise.resolve({ data: cred, error: null }); }, upsert(w) { zapisy.push([t, w.log_id]); return Promise.resolve({ error: null }); },
      then(a, b) { filtry.push(q); const g = q.f.find((y) => y[0] === 'gte'); const dane = t === 'trasy_mapa' ? gotowe.map((x) => ({ log_id: x })) : t === 'trasy' ? bezPub.map((x) => ({ log_id: x })) : wpisy.filter((x) => !g || x.logged_at >= g[2]); return Promise.resolve({ data: dane, error: null }).then(a, b); } }; return l; } };
    const fetchFn = (adres) => { pobrania.push(adres.replace(/^.*activity\//, '').replace(/\/streams.*$/, '')); const o = odp(pobrania.length); return Promise.resolve({ ok: o.status === 200, status: o.status, json: () => Promise.resolve([tamIZPowrotem(4000)]), headers: { get: () => null } }); };
    return { svc, fetchFn, czekaj: (ms) => { czekania.push(ms); return Promise.resolve(); }, pobrania, zapisy, filtry, czekania };
  }
  const ZGODA = { id: KONTO, is_public: true, trasy_publiczne: true };
  const wpisy = [wpis(1), wpis(2, { training_type: 'Rower' }), wpis(3, { icu_stream_types: ['time'] }), wpis(4, { icu_trainer: true }), wpis(5), wpis(6), wpis(29), wpis(31)];
  const s = swiat({ wpisy, gotowe: [id(5)] });
  const w = await dociagnijMapy({ svc: s.svc, athlete: ZGODA, teraz: TERAZ, fetchFn: s.fetchFn, czekaj: s.czekaj, czyBieg: (t) => t === 'Spokojny' });
  assert.deepEqual(s.pobrania, ['i1', 'i6', 'i29'], 'bez roweru, bez GPS, bez bieżni, bez gotowych, bez starszych niż 30 dni');
  assert.deepEqual(goly(w), { ok: true, sprawdzone: 3, zostalo: 0, stop: null }); assert.deepEqual(s.czekania, [1000, 1000], 'odstęp między zapytaniami, nie po ostatnim');
  assert.deepEqual(s.zapisy.filter((x) => x[0] === 'trasy_mapa').map((x) => x[1]), [id(1), id(6), id(29)]);
  assert.ok(s.filtry.every((q) => q.f.some((y) => y[0] === 'eq' && y[1] === 'athlete_id' && y[2] === KONTO)), 'każde zapytanie zawężone do konta pytającego');
  assert.equal(s.filtry.find((q) => q.t === 'training_logs').f.find((y) => y[0] === 'gte')[2], new Date(TERAZ - 30 * 864e5).toISOString());
  for (const konto of [{ id: KONTO, is_public: true, trasy_publiczne: false }, { id: KONTO, is_public: false, trasy_publiczne: true }, { id: KONTO, is_public: 'true', trasy_publiczne: 1 }, null, {}]) {
    const b = swiat({ wpisy }); const r = await dociagnijMapy({ svc: b.svc, athlete: konto, teraz: TERAZ, fetchFn: b.fetchFn, czekaj: b.czekaj, czyBieg: () => true });
    assert.equal(r.ok, false); assert.equal(b.pobrania.length, 0, 'bez zgody albo profilu publicznego: żadnego zapytania'); assert.equal(b.filtry.length, 0);
  }
  for (const [status, stop] of [[429, '429'], [401, '401']]) { const b = swiat({ wpisy, odp: (n) => ({ status: n === 2 ? status : 200 }) }); const r = await dociagnijMapy({ svc: b.svc, athlete: ZGODA, teraz: TERAZ, fetchFn: b.fetchFn, czekaj: b.czekaj, czyBieg: () => true });
    assert.equal(r.stop, stop); assert.equal(r.sprawdzone, 1); assert.equal(b.pobrania.length, 2, 'po stopie żadnego kolejnego zapytania'); }
  const bez = swiat({ wpisy, cred: null }); assert.deepEqual(goly(await dociagnijMapy({ svc: bez.svc, athlete: ZGODA, teraz: TERAZ, fetchFn: bez.fetchFn, czekaj: bez.czekaj, czyBieg: () => true })), { ok: true, sprawdzone: 0, zostalo: 0, stop: 'brak połączenia' });
  const duzo = swiat({ wpisy: Array.from({ length: 60 }, (_, i) => wpis(1 + (i % 29), { id: id(100 + i), external_id: 'j' + i })) });
  const rd = await dociagnijMapy({ svc: duzo.svc, athlete: ZGODA, teraz: TERAZ, fetchFn: duzo.fetchFn, czekaj: duzo.czekaj, czyBieg: () => true }); assert.equal(duzo.pobrania.length, 40); assert.equal(rd.zostalo, 20);
});

test('(4) funkcja dociągania: tylko zalogowany, tylko własne konto, bez identyfikatora w żądaniu; profil woła ją po włączeniu zgody', () => {
  const ef = czytaj('supabase/functions/trasy-mapa-dociagnij/index.ts'), cfg = czytaj('supabase/config.toml'), profil = czytaj('profil.html');
  assert.match(ef, /if \(!user\) return J\(401,/); assert.match(ef, /\.eq\('user_id', user\.id\)/); assert.doesNotMatch(ef, /req\.json\(|body\.|athlete_id/, 'funkcja nie przyjmuje konta z żądania');
  assert.match(ef, /if \(!trasyWlaczone\(Deno\.env\.get\('TRASY_WLACZONE'\)\)\) return/); assert.match(ef, /dociagnijMapy\(\{ svc, athlete, czyBieg: isRunType \}\)/); assert.match(ef, /'Cache-Control':'no-store'/);
  assert.match(cfg, /\[functions\.trasy-mapa-dociagnij\]\nverify_jwt = true/);
  assert.match(profil, /updateTrasyBtn\(newVal\);\n\s*if \(newVal\) _trasyMapaDociagnij\(\);/, 'tylko po WŁĄCZENIU zgody');
  assert.match(profil, /\/trasy-mapa-dociagnij', \{ method: 'POST', headers: \{ 'Authorization': 'Bearer ' \+ sesja\.access_token/);
});

test('(5) migracja: tabela zamknięta dla klienta, zapis tylko przy zgodzie, kasowanie wyzwalaczem, odczyt tylko funkcją ze sprawdzeniem zgody', () => {
  const k = kod(MIGR);
  assert.match(k, /alter table public\.trasy_mapa enable row level security;\nrevoke all on table public\.trasy_mapa from public, anon, authenticated;/);
  assert.doesNotMatch(k, /create policy|grant (select|insert|update|delete|all)[^;]*on (table )?public\.trasy_mapa/i);
  assert.match(k, /log_id\s+uuid primary key references public\.training_logs\(id\) on delete cascade,/); assert.match(k, /athlete_id\s+uuid not null references public\.athletes\(id\) on delete cascade,/);
  assert.match(k, /create trigger trasy_mapa_tylko_ze_zgoda before insert or update on public\.trasy_mapa/);
  assert.match(k, /where a\.id = new\.athlete_id and a\.is_public is true and a\.trasy_publiczne is true\) then return null;/);
  assert.match(k, /create trigger athletes_trasy_mapa_kasuj after update of trasy_publiczne, is_public on public\.athletes/);
  assert.match(k, /if new\.trasy_publiczne is not true or new\.is_public is not true then\n\s*delete from public\.trasy_mapa where athlete_id = new\.id;/);
  const f = k.slice(k.indexOf('function public.trasa_mapa(p_log uuid)'), k.indexOf('revoke all on function public.trasa_mapa(uuid)'));
  assert.match(f, /if auth\.uid\(\) is null or p_log is null then return null; end if;/); assert.match(f, /if a\.is_public is not true or a\.trasy_publiczne is not true then return null; end if;/);
  assert.match(f, /security definer\s+set search_path = public, pg_temp/); assert.doesNotMatch(f, /t\.ksztalt\b(?!_pub)/, 'funkcja oddaje tylko publiczny kształt, nie pełny');
  assert.match(k, /revoke all on function public\.trasa_mapa\(uuid\) from public, anon;\ngrant execute on function public\.trasa_mapa\(uuid\) to authenticated;/);
  for (const fn of ['trasy_mapa_tylko_ze_zgoda', 'athletes_trasy_mapa_kasuj']) assert.match(k, new RegExp('revoke all on function public\\.' + fn + '\\(\\) from public, anon, authenticated;'));
  assert.doesNotMatch(k, /update public\.athletes|insert into public\.trasy_mapa/, 'migracja nikomu nie zmienia zgody i nie wpisuje linii');
  const w = kod(WYC); for (const co of ['drop function if exists public.trasa_mapa(uuid);', 'drop trigger if exists athletes_trasy_mapa_kasuj on public.athletes;', 'drop table if exists public.trasy_mapa;']) assert.ok(w.includes(co), co);
  assert.doesNotMatch(w, /trasy_publiczne|drop table if exists public\.trasy;/, 'wycofanie nie rusza zgody ani kształtów');
  for (const t of [MIGR, WYC]) { assert.match(t, /^begin;$/m); assert.match(t, /^commit;$/m); assert.match(t, /^select komunikat from /m); }
  const sh = czytaj('tools/trasy-mapa-test.sh'), sql = czytaj('tools/trasy-mapa-test.sql');
  assert.match(sh, /TM_Z_MIGRACJA:-0/); assert.match(sh, /TM_Z_WYCOFANIEM:-0/); assert.match(sh, /echo 'rollback;'/);
  for (const fail of ['FAIL M1c', 'FAIL M2b', 'FAIL M2c', 'FAIL M3', 'FAIL M4a', 'FAIL M4b', 'FAIL M4c', 'FAIL M5a', 'FAIL M5b', 'FAIL M6b', 'FAIL M7b', 'FAIL M8']) assert.ok(sql.includes(fail), fail);
});
