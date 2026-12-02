// Blizna #463 (1.12.2026) — ucięcie startu i mety w publicznym kształcie trasy: nie mniej niż 400 m.
//
//   Wersja publiczna kształtu (do Społeczności) ucinała 300–500 m wokół startu i mety. Decyzja Filipa: dolna granica 400 m (400–500 m).
//   Zmiana dwóch liczb to za mało: trasy już zapisane mają stare, płytsze ucięcie, a zapisany kształt nie ma metrów, więc nie da się go
//   przyciąć od nowa bez śladu z intervals. Dlatego: wersja kształtu 2, a dociąganie (T3) traktuje trasę w starszej wersji jak brak kształtu
//   i pyta intervals jeszcze raz. Gdy śladu już nie ma, wersja publiczna takiej trasy znika (stare ucięcie nie zostaje widoczne).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const K = () => import(pathToFileURL(path.join(KORZEN, 'supabase/functions/_shared/trasa-ksztalt.mjs')).href);
const D = () => import(pathToFileURL(path.join(KORZEN, 'supabase/functions/_shared/trasy-dociagnij.mjs')).href);
const goly = (x) => JSON.parse(JSON.stringify(x));
const KONTO = '11111111-2222-4333-8444-555555555555';
const id = (n) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const M_NA_STOPIEN = 111195;

/** Trasa „tam i z powrotem” na północ od domu: dl metrów w jedną stronę, próbka co 10 m. Start = meta = dom. */
function tamIZPowrotem(dl) { const lat = [], lon = []; const n = Math.round(dl / 10); for (let i = 0; i <= n; i++) { lat.push(52.2 + (i * 10) / M_NA_STOPIEN); lon.push(21.0); } for (let i = n - 1; i >= 0; i--) { lat.push(52.2 + (i * 10) / M_NA_STOPIEN); lon.push(21.0005); } return { type: 'latlng', data: lat, data2: lon }; }
const wpis = (n, dod) => Object.assign({ id: id(n), external_id: 'i' + n, training_type: 'Spokojny', icu_trainer: false, icu_stream_types: ['time', 'latlng'], logged_at: '2026-11-' + String(30 - n).padStart(2, '0') + 'T10:00:00+00:00' }, dod || {});
function swiat({ wpisy = [], trasy = [], odp = () => ({ status: 200, json: [tamIZPowrotem(4000)] }), bladZmiany = null } = {}) {
  const zapisy = [], pobrania = [], wybory = [];
  const svc = { from(t) { const q = { t, f: [] };
    const l = { select(k) { wybory.push([t, k]); return l; }, eq(k, v) { q.f.push(['eq', k, v]); return l; }, not() { return l; }, lt(k, v) { q.f.push(['lt', k, v]); return l; }, order() { return l; }, limit(n) { q.limit = n; return l; },
      maybeSingle() { return Promise.resolve({ data: { access_token: 'tok', api_key: null }, error: null }); },
      upsert(w, o) { if (t === 'trasy_mapa') return Promise.resolve({ error: null }); zapisy.push(['zapis', w.log_id, w.wersja, w.ksztalt_pub == null ? null : 'pub']); return Promise.resolve({ error: null }); },
      update(w) { return { eq(k, v) { zapisy.push(['zmiana', v, goly(w)]); return Promise.resolve({ error: bladZmiany }); } }; },
      then(a, b) { let dane = t === 'trasy' ? trasy.slice() : wpisy.slice().sort((p, r) => String(r.logged_at).localeCompare(String(p.logged_at)));
        if (t === 'training_logs') { const lt = q.f.find((x) => x[0] === 'lt'); if (lt) dane = dane.filter((x) => x.logged_at < lt[2]); }
        return Promise.resolve({ data: dane, error: null }).then(a, b); } };
    return l; } };
  const fetchFn = (adres) => { pobrania.push(adres.replace(/^.*activity\//, '').replace(/\/streams.*$/, '')); const o = odp(pobrania.length, adres); return Promise.resolve({ ok: o.status >= 200 && o.status < 300, status: o.status, json: () => Promise.resolve(o.json), headers: { get: () => null } }); };
  return { svc, fetchFn, czekaj: () => Promise.resolve(), zapisy, pobrania, wybory };
}
const uruchom = async (s, dod) => (await D()).dociagnijTrasy(Object.assign({ svc: s.svc, athleteId: KONTO, limit: 10, fetchFn: s.fetchFn, czekaj: s.czekaj, czyBieg: () => true }, dod || {}));

test('(1) promień ucięcia 400–500 m dla każdego treningu, wersja kształtu 2', async () => {
  const M = await K();
  assert.deepEqual([M.R_BAZA_M, M.R_ROZRZUT_M, M.WERSJA], [400, 100, 2]);
  const r = Array.from({ length: 3000 }, (_, i) => M.promienDla('log-' + i));
  assert.equal(Math.min(...r), 400); assert.equal(Math.max(...r), 500);
  for (const zle of ['', null, undefined, 0]) assert.ok(M.promienDla(zle) >= 400 && M.promienDla(zle) <= 500, 'także bez identyfikatora');
  assert.equal(M.zbudujKsztalty({ logId: 'x', strumien: tamIZPowrotem(4000), czyBieg: true }).wersja, 2);
});

test('(2) po skutku: ucięcie co najmniej 400 m z każdego końca, najwyżej 500 m', async () => {
  const M = await K();
  /* „Tam i z powrotem” L metrów w jedną stronę, start = meta: po ucięciu promieniem R zostaje ok. 2 × (L − R). Wersja publiczna wymaga 2 km,
     czyli L ≥ 1000 + R. Przy R co najmniej 400 m trasa 1380 m NIGDY nie ma wersji publicznej (przy dawnych 300 m część treningów by ją miała);
     przy R najwyżej 500 m trasa 1520 m ma ją ZAWSZE. */
  for (let i = 0; i < 200; i++) {
    assert.equal(M.zbudujKsztalty({ logId: 'log-' + i, strumien: tamIZPowrotem(1380), czyBieg: true }).ksztalt_pub, null, 'R poniżej 400 m dla log-' + i);
    assert.ok(M.zbudujKsztalty({ logId: 'log-' + i, strumien: tamIZPowrotem(1520), czyBieg: true }).ksztalt_pub, 'R powyżej 500 m dla log-' + i);
  }
  const k = M.zbudujKsztalty({ logId: 'x', strumien: tamIZPowrotem(4000), czyBieg: true });
  assert.ok(k.ksztalt && k.ksztalt_pub && k.ksztalt !== k.ksztalt_pub, 'kształt właściciela bez ucięcia, publiczny inny');
  assert.equal(M.zbudujKsztalty({ logId: 'x', strumien: tamIZPowrotem(4000), czyBieg: false }).ksztalt_pub, null, 'nie-bieg: bez wersji publicznej');
});

test('(3) dociąganie: trasa w starszej wersji liczy się jak brak kształtu; aktualna jest pomijana', async () => {
  const s = swiat({ wpisy: [wpis(1), wpis(2), wpis(3), wpis(4)], trasy: [{ log_id: id(1), wersja: 1 }, { log_id: id(2), wersja: 2 }, { log_id: id(3), wersja: null }] });
  const w = await uruchom(s);
  assert.deepEqual(s.pobrania, ['i1', 'i3', 'i4'], 'wersja 1 i nieznana pytane od nowa, wersja 2 nie, brak kształtu jak dotąd');
  assert.deepEqual(s.zapisy, [['zapis', id(1), 2, 'pub'], ['zapis', id(3), 2, 'pub'], ['zapis', id(4), 2, 'pub']]);
  assert.deepEqual([w.ok, w.sprawdzone, w.zapisane, w.zostalo], [true, 3, 3, 0]);
  assert.ok(s.wybory.some((x) => x[0] === 'trasy' && x[1] === 'log_id,wersja'), 'odczyt tras z wersją');
});

test('(4) tylkoStare: sam przelicznik starych tras, reszta historii nietknięta', async () => {
  const wpisy = [wpis(1), wpis(2), wpis(3), wpis(4, { icu_stream_types: ['time'] })], trasy = [{ log_id: id(2), wersja: 1 }, { log_id: id(4), wersja: 1 }];
  const s = swiat({ wpisy, trasy });
  const w = await uruchom(s, { tylkoStare: true });
  assert.deepEqual(s.pobrania, ['i2', 'i4'], 'tylko trasy w starej wersji (także gdy wpis nie ma już znacznika GPS)');
  assert.deepEqual([w.sprawdzone, w.zapisane, w.zostalo], [2, 2, 0]);
  for (const nie of [false, undefined, 'tak', 1]) { const z = swiat({ wpisy, trasy }); await uruchom(z, { tylkoStare: nie }); assert.deepEqual(z.pobrania, ['i1', 'i2', 'i3', 'i4'], 'tylko dokładnie true zawęża: ' + nie); }
  const pusta = swiat({ wpisy, trasy: [{ log_id: id(2), wersja: 2 }] }); const wp = await uruchom(pusta, { tylkoStare: true });
  assert.deepEqual([pusta.pobrania.length, wp.ok, wp.zostalo], [0, true, 0], 'nic starego: żadnego zapytania');
});

test('(5) stara trasa bez śladu w intervals: wersja publiczna znika, kształt właściciela zostaje; nowy trening bez śladu jak dotąd', async () => {
  for (const [odp, nazwa] of [[{ status: 200, json: [] }, 'pusty ślad'], [{ status: 404, json: {} }, '404']]) {
    const s = swiat({ wpisy: [wpis(1), wpis(2)], trasy: [{ log_id: id(1), wersja: 1 }], odp: () => odp });
    const w = await uruchom(s);
    assert.deepEqual(s.zapisy, [['zmiana', id(1), { ksztalt_pub: null, wersja: 2 }]], nazwa + ': tylko stara trasa wygaszona, bez dotykania ksztalt');
    assert.equal(w.sprawdzone, 2, nazwa);
  }
  const blad = swiat({ wpisy: [wpis(1)], trasy: [{ log_id: id(1), wersja: 1 }], odp: () => ({ status: 200, json: [] }), bladZmiany: { code: '42501' } });
  const wb = await uruchom(blad); assert.deepEqual(goly(wb.bledy), { 'wygaszenie 42501': 1 }, 'nieudane wygaszenie jest błędem, nie „bez trasy”'); assert.equal(wb.bez_trasy, 0);
  const siec = swiat({ wpisy: [wpis(1)], trasy: [{ log_id: id(1), wersja: 1 }], odp: () => ({ status: 503, json: {} }) });
  await uruchom(siec); assert.deepEqual(siec.zapisy, [], 'chwilowy błąd intervals niczego nie kasuje');
});

test('(6) funkcja i skrypt: pole tylko_stare tylko jako true; import i synchronizacja liczą tym samym kodem', () => {
  const EF = czytaj('supabase/functions/trasy-dociagnij/index.ts'), JS = require(path.join(KORZEN, 'tools/trasy-dociagnij-json.cjs')), SH = czytaj('tools/trasy-dociagnij.sh');
  assert.match(EF, /tylkoStare: body\.tylko_stare === true/);
  const przed = process.env.TRASY_TYLKO_STARE;
  try {
    delete process.env.TRASY_TYLKO_STARE; assert.deepEqual(JSON.parse(JS.cialo(KONTO, 40, '')), { athlete_id: KONTO, limit: 40 });
    process.env.TRASY_TYLKO_STARE = '1'; assert.deepEqual(JSON.parse(JS.cialo(KONTO, 40, '')), { athlete_id: KONTO, limit: 40, tylko_stare: true });
    process.env.TRASY_TYLKO_STARE = 'tak'; assert.deepEqual(JSON.parse(JS.cialo(KONTO, 40, '')), { athlete_id: KONTO, limit: 40 });
  } finally { if (przed === undefined) delete process.env.TRASY_TYLKO_STARE; else process.env.TRASY_TYLKO_STARE = przed; }
  assert.match(SH, /TRASY_TYLKO_STARE=1/);
  for (const f of ['intervals-webhook', 'intervals-sync']) assert.match(czytaj('supabase/functions/' + f + '/index.ts'), /from ['"]\.\.\/_shared\/trasa-ksztalt\.mjs['"]/, f + ' liczy kształt wspólnym kodem');
  assert.doesNotMatch(czytaj('supabase/functions/_shared/trasa-ksztalt.mjs').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n'), /R_BAZA_M = 300|R_ROZRZUT_M = 200|WERSJA = 1\b/);
});
