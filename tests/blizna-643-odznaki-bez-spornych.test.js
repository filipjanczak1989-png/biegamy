/* blizna-643 — odznaka za kilometry, których nie było (audyt Astry do K2, 24.12.2026).
   Zegarek dosłał bieg, przy którym stoi pytanie „To ten sam trening?”. Dopóki zawodnik nie odpowie, w dzienniku są dwa treningi, a odznaka raz przyznana już nie znika.
   Odznaki z historii (Dziś) i odznaki akcji (Dziś i kalendarz) liczą więc bez takiego biegu, a po odpowiedzi od razu z nim. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const K = path.join(__dirname, '..');
const HTML = fs.readFileSync(path.join(K, 'zawodnik.html'), 'utf8');
const wytnij = (od, doo) => { const i = HTML.indexOf(od), j = HTML.indexOf(doo, i); assert.ok(i > 0 && j > i, od); return HTML.slice(i, j + doo.length); };
const KOD = wytnij('window._bezSpornychPowtorek = async function', '\n};\n') + wytnij('async function checkBadges() {', '\n}\n') + wytnij('async function _checkBadgeRules(logs, ctx) {', '\n}\n');
const BRAK_MIGRACJI = { data: null, error: { code: 'PGRST202', message: 'Could not find the function' } }, AWARIA = { data: null, error: { code: '57014', message: 'canceling statement' } };
const dni = (n) => new Date(Date.now() - n * 864e5).toISOString();

/* Prawdziwe checkBadges i prawdziwe reguły; baza to atrapa, która oddaje podany dziennik i podaną odpowiedź powtorki_sporne. */
async function odznaki(logi, sporne) {
  const { isRunType, RUN_TYPES } = await import('../supabase/functions/_shared/reguly-treningow.mjs');
  const zdobyte = [], rpc = [], blad = console.error, log = console.log;
  const z = { then: (ok, nie) => Promise.resolve({ data: null, count: 0, error: null }).then(ok, nie), maybeSingle: async () => ({ data: null, error: null }), single: async () => ({ data: null, error: null }) };
  for (const n of ['select', 'eq', 'neq', 'in', 'or', 'not', 'gte', 'lte', 'lt', 'gt', 'is', 'limit']) z[n] = () => z;
  z.order = () => z;
  const dziennik = Object.assign(Object.create(z), { then: (ok, nie) => Promise.resolve({ data: logi, error: null }).then(ok, nie) });
  for (const n of ['select', 'eq', 'not', 'order']) dziennik[n] = () => dziennik;
  const srodowisko = {
    window: { isRunType, RUN_TYPES, _earnedBadges: new Set() }, sb: { from: (t) => (t === 'training_logs' ? dziennik : z), rpc: async (n) => { rpc.push(n); return sporne; } },
    _athleteId: 'ja', loadAchievements: async () => {}, awardBadge: async (id) => { zdobyte.push(id); }, _wyslijOdznaki: async () => 0, BADGE_BACKFILL_KEY: 'k_',
    localStorage: { getItem: () => '1', setItem: () => {} }, document: { getElementById: () => null, querySelector: () => null }, _badgeKolejka: null,
  };
  console.error = console.log = () => {};
  try { await new Function(...Object.keys(srodowisko), KOD + '\nreturn checkBadges();')(...Object.values(srodowisko)); } finally { console.error = blad; console.log = log; }
  return { zdobyte, rpc };
}
const bieg = (id, km, ile, zrodlo = 'manual') => ({ id, source: zrodlo, logged_at: dni(ile), distance_km: km, training_type: 'Spokojny', pace: null, feel: null });
const DZIENNIK = [bieg('a', 45, 40), bieg('b', 5, 1), bieg('z', 5, 1, 'intervals')];   // naprawdę 50 km dopiero wtedy, gdy „z” to osobny trening

test('(1) odznaka z historii czeka na odpowiedź: 50 km z wpisu i 5 km z zegarka, o które pytamy', async () => {
  const PROG = 'dystans_100', logi = [bieg('a', 90, 40), bieg('b', 5, 1), bieg('z', 5, 1, 'intervals')];
  const wszystko = await odznaki(logi, { data: [], error: null });
  assert.ok(wszystko.zdobyte.includes(PROG), 'próba ma dojść do progu: ' + wszystko.zdobyte);
  const pytanie = await odznaki(logi, { data: [{ id: 'z', km: 5 }], error: null });
  assert.ok(!pytanie.zdobyte.includes(PROG), 'odznaka przed odpowiedzią');
  assert.ok(pytanie.zdobyte.includes('dystans_50'), 'pewne kilometry liczą się od razu');
  assert.ok((await odznaki(logi, BRAK_MIGRACJI)).zdobyte.includes(PROG), 'bez migracji jak dotąd');
  assert.deepEqual((await odznaki(logi, AWARIA)).zdobyte, [], 'błąd bazy: czekamy, nie zgadujemy');
});

test('(2) baza jest pytana tylko wtedy, gdy zegarek przysłał coś w ostatnich 15 dniach', async () => {
  assert.deepEqual((await odznaki([bieg('a', 45, 1), bieg('z', 5, 15.5, 'intervals')], AWARIA)).rpc, []);
  assert.deepEqual((await odznaki([bieg('a', 45, 1), bieg('z', 5, 14.5, 'intervals')], { data: [], error: null })).rpc, ['powtorki_sporne']);
  assert.deepEqual((await odznaki(DZIENNIK, { data: [], error: null })).rpc, ['powtorki_sporne']);
  assert.match(HTML, /\.select\('id,source,logged_at,distance_km,training_type,pace,feel'\)/);
});

test('(3) odznaki akcji: kilometry, o które pytamy, nie przyznają odznaki ani na Dziś, ani w kalendarzu', async () => {
  await import('../js/odznaki-akcji.mjs');
  const O = globalThis.BM_ODZNAKI_AKCJI, km = O.LISTA.filter((b) => b.km).map((b) => b.km).sort((a, b) => a - b), id = (n) => O.LISTA.find((b) => b.km === n).id;
  const d = { wystartowala: true, start: '2026-12-01', koniec: null }, teraz = new Date('2026-12-24T12:00:00Z'), wolania = [];
  const sb = (odp) => ({ rpc: async (n) => { wolania.push(n); if (odp instanceof Error) throw odp; return odp; } });
  const pewne = (wklad, odp, mam) => O.doPrzyznaniaPewne(sb(odp), d, wklad, new Set(), mam, teraz);
  const W = { km: km[0] + 2, stawka_gr: 5 }, SPORNE = { data: [{ id: 'z', km: 3 }], error: null };
  assert.deepEqual(await pewne(W, { data: [], error: null }), [id(km[0]), 'akcja-sponsor']);
  assert.deepEqual(await pewne(W, SPORNE), ['akcja-sponsor'], 'próg przekroczony tylko z biegiem, o który pytamy');
  assert.deepEqual(await pewne({ ...W, km: km[0] + 3 }, SPORNE), [id(km[0]), 'akcja-sponsor'], 'próg przekroczony i bez niego');
  assert.deepEqual(await pewne(W, BRAK_MIGRACJI), [id(km[0]), 'akcja-sponsor']);
  assert.deepEqual(await pewne(W, AWARIA), ['akcja-sponsor']);
  assert.deepEqual(await pewne(W, new Error('sieć')), ['akcja-sponsor']);
  wolania.length = 0;
  await pewne({ km: km[0] - 1, stawka_gr: null }, SPORNE); await pewne(W, SPORNE, new Set([id(km[0])]));
  assert.deepEqual(wolania, [], 'bez nowej odznaki za kilometry nie pytamy bazy');

  // Kalendarz: prawdziwe przyznajPoLogu.
  const zapisane = [], przed = globalThis.BM_AKCJA_CYTATY;
  const baza = (sporne) => ({ rpc: async (n) => (n === 'akcja_moj_wklad' ? { data: W, error: null } : n === 'akcja_moje_dni' ? { data: [], error: null } : sporne),
    from: () => ({ select: () => ({ eq: () => ({ in: async () => ({ data: [], error: null }) }) }), insert: async (w) => { if (w.badge_id) zapisane.push(w.badge_id); return { error: null }; } }) });
  globalThis.BM_AKCJA_CYTATY = { slugDla: () => 's', odswiezStan: async () => d };
  try {
    assert.deepEqual(await O.przyznajPoLogu(baza(SPORNE), 'ja', teraz), ['akcja-sponsor']);
    assert.deepEqual(await O.przyznajPoLogu(baza({ data: [], error: null }), 'ja', teraz), [id(km[0]), 'akcja-sponsor']);
    assert.deepEqual(zapisane, ['akcja-sponsor', id(km[0]), 'akcja-sponsor']);
  } finally { globalThis.BM_AKCJA_CYTATY = przed; }
});
