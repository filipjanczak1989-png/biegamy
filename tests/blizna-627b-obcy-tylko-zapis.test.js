/* BLIZNA 627b (1) (decyzja Filipa 18.12.2026): szczegół treningu z zegarka dla OBCEGO widza (ani właściciel, ani jego trener; profil publiczny).
   Do 627b obcy bez zapisu w bazie albo z zapisem starszej wersji uruchamiał zapytanie do intervals.icu tokenem właściciela, a wynik szedł do bazy.
   Teraz obcy dostaje wyłącznie zapis z bazy (okrojony jak dotąd, blizna-447), a bez zapisu w bieżącej wersji odpowiedź { ok:false, error:'brak_zapisu' }:
   funkcja nie czyta poświadczeń właściciela, nie składa nagłówka i nie woła intervals. Właściciel i jego trener jak dotąd.
   Test uruchamia PRAWDZIWY kod funkcji Edge (typy zdjęte przez node:module stripTypeScriptTypes, importy podmienione) z atrapą bazy i intervals.
   Samokontrola: ten sam kod BEZ linii 627b ma wywrócić niezmiennik (inaczej test niczego by nie pilnował). */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { stripTypeScriptTypes } = require('node:module');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const mjs = (p) => import(pathToFileURL(path.join(KORZEN, p)).href);
const PLIK = 'supabase/functions/intervals-activity-detail/index.ts';
const LINIA_627B = "if(!swoj) return J(200,{ok:false,error:'brak_zapisu'});";

const WLASCICIEL = 'u-wlasciciel', TRENER = 'u-trener', OBCY = 'u-obcy', ATH = 'ath-1', AKT = 'i123456';
const TOKENY = { 'jwt-wlasciciel': WLASCICIEL, 'jwt-trener': TRENER, 'jwt-obcy': OBCY };
const ROLE = { wlasciciel: 'jwt-wlasciciel', trener: 'jwt-trener', obcy: 'jwt-obcy' };

const ZAPIS_V3 = () => ({
  ok: true, v: 3, activity_id: AKT, cached: false, distance_km: 10.02, moving_time_s: 3000, has_hr: true,
  series: { dist_km: [0.5, 1], pace_s: [300, 298], hr: [140, 150], alt_m: [100, 101], cad: [170, 172], resp: [30, 31], temp: [12, 12] },
  splits: [{ km: 1, pace_s: 300, hr_avg: 145, elev_gain_m: 3, elev_loss_m: 1 }],
  hr_zones: { bounds: [120, 140], time_s: [600, 2400], labels: ['Z1', 'Z2'] },
  stats: { avg_cadence: 171, avg_stride_m: 1.1, avg_temp_c: 12, max_temp_c: 13, max_hr: 160, load: 50, intensity: 80, elev_gain_m: 20 },
});
const ZAPISY = {
  brak: () => null,
  v3: ZAPIS_V3,
  v2: () => ({ ...ZAPIS_V3(), v: 2 }),
  bezZejsc: () => { const z = ZAPIS_V3(); z.splits = [{ km: 1, pace_s: 300, hr_avg: 145, elev_gain_m: 3 }]; return z; },
};

let licznik = 0;
/** kod funkcji gotowy do uruchomienia: importy zamienione na obiekty z globalThis.__BM_627B__, typy zdjęte; zwraca funkcję obsługi z Deno.serve */
async function zaladuj(src) {
  const IMPORTY = [
    ["import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';", 'const { createClient } = globalThis.__BM_627B__.supabase;'],
    ["import { splityKm, bezZejsc, dlaObcego, sladMapy } from '../_shared/szczegol-treningu.mjs';", 'const { splityKm, bezZejsc, dlaObcego, sladMapy } = globalThis.__BM_627B__.szczegol;'],
    ["import { ICU_API, naglowekIntervals, zapytajIntervals, oznaczMartwyToken, bladPrzerwy } from '../_shared/intervals-zapytanie.mjs';", 'const { ICU_API, naglowekIntervals, zapytajIntervals, oznaczMartwyToken, bladPrzerwy } = globalThis.__BM_627B__.icu;'],
  ];
  for (const [z, na] of IMPORTY) { assert.equal(src.split(z).length - 1, 1, 'import w funkcji: ' + z); src = src.replace(z, na); }
  assert.doesNotMatch(src, /^\s*import\s/m, 'każdy import podmieniony');
  const js = stripTypeScriptTypes(src) + '\n/* przebieg ' + (++licznik) + ' */\n';
  globalThis.__BM_627B__.handler = null;
  await import('data:text/javascript;base64,' + Buffer.from(js, 'utf8').toString('base64'));
  const h = globalThis.__BM_627B__.handler;
  assert.equal(typeof h, 'function', 'Deno.serve dostał funkcję obsługi');
  return h;
}

/** świat jednego żądania: kto pyta, jaki profil, jaki zapis w bazie; zapisuje każde zapytanie do bazy i do intervals */
function swiat({ rola = 'obcy', zapis = 'brak', isPublic = true, hrPublic = false } = {}) {
  const s = { zapytania: [], intervals: [], zapisy: [], martwy: 0,
    ath: { id: ATH, user_id: WLASCICIEL, coach_id: TRENER, is_public: isPublic, hr_public: hrPublic }, zapis: ZAPISY[zapis](), token: ROLE[rola] };
  s.odpowiedz = (q) => {
    if (q.tabela === 'athletes') return { data: s.ath, error: null };
    if (q.tabela === 'intervals_activities') return { data: s.zapis ? { id: 'c1', raw_data: s.zapis } : null, error: null };
    if (q.tabela === 'intervals_credentials') return { data: { access_token: 'tok-wlasciciela', api_key: null }, error: null };
    if (q.tabela === 'training_logs') return { data: { id: 'log-1' }, error: null };
    return { data: null, error: null };
  };
  return s;
}

function atrapaSupabase() {
  return {
    createClient(_url, _klucz, opcje) {
      const naglowek = (opcje && opcje.global && opcje.global.headers && opcje.global.headers.Authorization) || '';
      const s = globalThis.__BM_627B__.stan;
      return {
        auth: { async getUser() { const id = TOKENY[naglowek.replace('Bearer ', '')]; return { data: { user: id ? { id } : null } }; } },
        from(tabela) {
          const q = { tabela, filtry: [] }; s.zapytania.push(q);
          const b = {
            select(k) { q.select = k; return b; },
            eq(k, v) { q.filtry.push([k, v]); return b; },
            update(w) { q.zapis = 'update'; s.zapisy.push(tabela); return b; },
            insert(w) { q.zapis = 'insert'; s.zapisy.push(tabela); return Promise.resolve({ data: null, error: null }); },
            maybeSingle() { return Promise.resolve(s.odpowiedz(q)); },
            then(ok, zle) { return Promise.resolve({ data: null, error: null }).then(ok, zle); },
          };
          return b;
        },
      };
    },
  };
}

let OBSLUGA = null, OBSLUGA_BEZ_627B = null, SZCZEGOL = null;
test.before(async () => {
  SZCZEGOL = await mjs('supabase/functions/_shared/szczegol-treningu.mjs');
  const ICU = await mjs('supabase/functions/_shared/intervals-zapytanie.mjs');
  globalThis.Deno = { env: { get: (k) => ({ SUPABASE_URL: 'https://atrapa.invalid', SB_SECRET_KEY: 'klucz-serwera-atrapa' }[k]) }, serve: (h) => { globalThis.__BM_627B__.handler = h; } };
  globalThis.__BM_627B__ = {
    supabase: atrapaSupabase(), szczegol: SZCZEGOL, stan: null, handler: null,
    icu: { ...ICU,
      zapytajIntervals: async (url, o) => { globalThis.__BM_627B__.stan.intervals.push({ url, auth: o && o.auth }); return { status: 404, ok: false, odpowiedz: null }; },
      oznaczMartwyToken: async () => { globalThis.__BM_627B__.stan.martwy++; },
      naglowekIntervals: (cred) => { globalThis.__BM_627B__.stan.zapytania.push({ tabela: '(naglowek)' }); return ICU.naglowekIntervals(cred); },
    },
  };
  const src = czytaj(PLIK);
  assert.equal(src.split(LINIA_627B).length - 1, 1, 'linia 627b w funkcji');
  OBSLUGA = await zaladuj(src);
  OBSLUGA_BEZ_627B = await zaladuj(src.replace(LINIA_627B, ''));
});

async function zapytaj(obsluga, stan, cialo = {}, adres = 'https://atrapa.invalid/functions/v1/intervals-activity-detail') {
  globalThis.__BM_627B__.stan = stan;
  const naglowki = { 'Content-Type': 'application/json' };
  if (stan.token) naglowki.Authorization = 'Bearer ' + stan.token;
  const r = await obsluga(new Request(adres, { method: 'POST', headers: naglowki, body: JSON.stringify({ athlete_id: ATH, activity_id: AKT, ...cialo }) }));
  return { status: r.status, cialo: await r.json(), cache: r.headers.get('Cache-Control'), tabele: stan.zapytania.map((q) => q.tabela), intervals: stan.intervals.length, zapisy: stan.zapisy.slice() };
}
const okrojony = (z, hrPublic) => JSON.parse(JSON.stringify(SZCZEGOL.dlaObcego({ ...z, cached: true }, hrPublic)));

test('(1) obcy bez zapisu: brak_zapisu, bez poświadczeń właściciela, bez nagłówka i bez intervals', async () => {
  const w = await zapytaj(OBSLUGA, swiat({ rola: 'obcy', zapis: 'brak' }));
  assert.equal(w.status, 200); assert.deepEqual(w.cialo, { ok: false, error: 'brak_zapisu' });
  assert.deepEqual(w.tabele, ['athletes', 'intervals_activities'], 'tylko profil i zapis');
  assert.equal(w.intervals, 0); assert.deepEqual(w.zapisy, [], 'nic nie zapisane');
});

test('(2) obcy z zapisem starszej wersji: też brak_zapisu (zapis odświeża tylko właściciel albo trener)', async () => {
  const w = await zapytaj(OBSLUGA, swiat({ rola: 'obcy', zapis: 'v2' }));
  assert.deepEqual(w.cialo, { ok: false, error: 'brak_zapisu' }); assert.deepEqual(w.tabele, ['athletes', 'intervals_activities']); assert.equal(w.intervals, 0); assert.deepEqual(w.zapisy, []);
});

test('(3) obcy z zapisem bieżącej wersji: zapis okrojony jak dotąd, także przy refresh i przy zapisie bez zejść', async () => {
  for (const [zapis, cialo, adres] of [['v3', {}, undefined], ['v3', { refresh: true }, undefined], ['v3', {}, 'https://atrapa.invalid/functions/v1/intervals-activity-detail?refresh=1'], ['bezZejsc', {}, undefined]]) {
    for (const hrPublic of [false, true]) {
      const st = swiat({ rola: 'obcy', zapis, hrPublic });
      const w = await zapytaj(OBSLUGA, st, cialo, adres);
      assert.equal(w.status, 200); assert.deepEqual(w.cialo, okrojony(st.zapis, hrPublic), zapis + ' ' + JSON.stringify(cialo) + ' hr_public=' + hrPublic);
      assert.equal(w.cialo.publiczny, true); assert.equal(w.cialo.series.cad, null); assert.equal(w.cialo.stats.avg_cadence, null);
      assert.equal(w.cialo.has_hr, hrPublic); assert.deepEqual(w.tabele, ['athletes', 'intervals_activities']); assert.equal(w.intervals, 0); assert.deepEqual(w.zapisy, []);
    }
  }
});

test('(4) obcy: mapa zamknięta (403 bez zapisu w przeglądarce), profil prywatny 403, bez logowania 401', async () => {
  let w = await zapytaj(OBSLUGA, swiat({ rola: 'obcy', zapis: 'v3' }), { mapa: true });
  assert.equal(w.status, 403); assert.equal(w.cache, 'no-store'); assert.deepEqual(w.tabele, ['athletes']); assert.equal(w.intervals, 0);
  w = await zapytaj(OBSLUGA, swiat({ rola: 'obcy', zapis: 'v3', isPublic: false }));
  assert.equal(w.status, 403); assert.deepEqual(w.cialo, { ok: false, error: 'forbidden' }); assert.deepEqual(w.tabele, ['athletes']);
  const bez = swiat({ rola: 'obcy' }); bez.token = null;
  w = await zapytaj(OBSLUGA, bez); assert.equal(w.status, 401); assert.deepEqual(w.tabele, []);
});

test('(5) właściciel i trener bez zapisu: jak dotąd poświadczenia i dwa zapytania do intervals tokenem właściciela', async () => {
  for (const rola of ['wlasciciel', 'trener']) {
    const st = swiat({ rola, zapis: 'brak' });
    const w = await zapytaj(OBSLUGA, st);
    assert.deepEqual(w.cialo, { ok: false, error: 'intervals_streams_404' }, rola);
    assert.deepEqual(w.tabele, ['athletes', 'intervals_activities', 'intervals_credentials', '(naglowek)'], rola);
    assert.equal(w.intervals, 2, rola); assert.ok(st.intervals.every((x) => x.auth === 'Bearer tok-wlasciciela'), rola);
  }
});

/** niezmiennik na pełnej siatce: rola × zapis × odświeżenie × hr_public; zwraca listę złamań */
async function siatka(obsluga) {
  const zlamania = [];
  for (const rola of ['wlasciciel', 'trener', 'obcy']) for (const zapis of Object.keys(ZAPISY)) for (const refresh of [false, true]) for (const hrPublic of [false, true]) {
    const st = swiat({ rola, zapis, hrPublic });
    const w = await zapytaj(obsluga, st, refresh ? { refresh: true } : {});
    const opis = [rola, zapis, refresh ? 'refresh' : '-', hrPublic ? 'hr_public' : '-'].join(' ');
    const swiezy = zapis !== 'v3' || refresh;   /* swój: brak zapisu, starsza wersja, zapis bez zejść albo prośba o odświeżenie = intervals */
    if (rola === 'obcy') {
      if (w.intervals !== 0) zlamania.push(opis + ': obcy wywołał intervals');
      if (w.tabele.includes('intervals_credentials') || w.tabele.includes('(naglowek)')) zlamania.push(opis + ': obcy sięgnął po poświadczenia');
      if (w.zapisy.length) zlamania.push(opis + ': obcy zapisał do bazy');
      const oczekiwane = (zapis === 'v3' || zapis === 'bezZejsc') ? okrojony(st.zapis, hrPublic) : { ok: false, error: 'brak_zapisu' };
      if (JSON.stringify(w.cialo) !== JSON.stringify(oczekiwane)) zlamania.push(opis + ': obcy dostał ' + JSON.stringify(w.cialo).slice(0, 60));
    } else if (swiezy !== (w.intervals === 2)) zlamania.push(opis + ': ' + (swiezy ? 'swój bez odświeżenia' : 'swój odświeżył bez potrzeby'));
  }
  return zlamania;
}

test('(6) pełna siatka 3 × 4 × 2 × 2: obcy nigdy nie sięga po token i intervals; swój odświeża dokładnie wtedy co przed 627b', async () => {
  assert.deepEqual(await siatka(OBSLUGA), []);
});

test('(7) samokontrola: kod bez linii 627b łamie niezmiennik obcego (stan sprzed decyzji 18.12), więc siatka coś sprawdza', async () => {
  const z = await siatka(OBSLUGA_BEZ_627B);
  assert.ok(z.some((x) => /^obcy brak .*: obcy wywołał intervals$/.test(x)), 'stary kod: obcy bez zapisu woła intervals tokenem właściciela');
  assert.ok(z.some((x) => /^obcy v2 .*: obcy sięgnął po poświadczenia$/.test(x)));
  assert.ok(z.every((x) => x.startsWith('obcy ')), 'poza obcym nic się nie zmienia: ' + z.filter((x) => !x.startsWith('obcy ')).join('; '));
});
