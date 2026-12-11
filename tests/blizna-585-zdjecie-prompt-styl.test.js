/* BLIZNA 585 (10.12.2026): prompt zdjęcia przepisu w stylu „ciemna fotografia jedzenia” zaakceptowanym przez Filipa (czarne tło, boczne światło z lewej,
   pomarańczowy refleks na brzegu naczynia, ok. 45 stopni, danie lekko poza środkiem): tytuł + cecha z opisu + istotne składniki (bez soli, wody, oleju, oliwy, mąki),
   bez tekstu, ludzi, rąk, logo i opakowań z napisami. Sama zmiana promptu; wdrożenie EF osobno (po ustaleniu, czemu pierogi nie dostały zdjęcia). */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const imp = () => import(pathToFileURL(path.join(__dirname, '..', 'supabase/functions/_shared/zdjecie-przepisu-prompt.mjs')).href);

test('prompt: styl zaakceptowany (czarne tło, światło z lewej, pomarańczowy refleks, 45 stopni, poza środkiem, naczynie w kadrze)', async () => {
  const P = await imp();
  const t = P.promptZdjecia({ title: 'Pierogi ruskie', ingredients: [] });
  for (const f of ['almost pure black background', 'soft single side light from the left', 'warm orange highlight and reflection on the rim', '45 degree angle', 'slightly off-centre', 'not cut off by the frame', 'Landscape 3:2']) assert.ok(t.includes(f), f);
  assert.ok(!t.includes('violet'), 'bez fioletowego odcienia tła');
  assert.ok(!t.includes('matte dark ceramic plate'), 'naczynie dobiera model');
  for (const z of ['no text', 'no people', 'no hands', 'no faces', 'no logos', 'no packaging with any writing', 'no watermark']) assert.ok(t.includes(z), z);
});

test('składniki: bez soli, wody, oleju, oliwy, mąki, pieprzu, cukru, najwyżej 5; nazwy z item, name albo tekstu', async () => {
  const P = await imp();
  const sk = P.nazwySkladnikow([{ item: 'mąka pszenna' }, { item: 'jajko' }, { item: 'woda' }, { item: 'sól' }, { item: 'ziemniaki' }, 'ser twarogowy', { name: 'cebula' }, { item: 'olej' }, { item: 'pieprz czarny' }, { item: 'koperek' }, { item: 'masło' }]);
  assert.deepEqual(sk, ['jajko', 'ziemniaki', 'ser twarogowy', 'cebula', 'koperek']);
  assert.deepEqual(P.nazwySkladnikow(null), []);
  const t = P.promptZdjecia({ title: 'Pierogi ruskie', ingredients: [{ item: 'mąka pszenna' }, { item: 'sól' }, { item: 'ziemniaki' }, { item: 'cebula' }] });
  assert.ok(t.includes('visibly containing: ziemniaki, cebula'));
  assert.ok(!t.includes('mąka') && !t.includes('sól'));
});

test('cecha z opisu: pierwsze zdanie do 140 znaków, puste gdy brak opisu', async () => {
  const P = await imp();
  assert.equal(P.cechaZOpisu('Pierogi z farszem ziemniaczano-serowym i złocistą cebulką. Idealne po treningu.'), 'Pierogi z farszem ziemniaczano-serowym i złocistą cebulką.');
  assert.equal(P.cechaZOpisu(''), '');
  assert.equal(P.cechaZOpisu(null), '');
  assert.ok(P.cechaZOpisu('a '.repeat(200)).length <= 140);
  const t = P.promptZdjecia({ title: 'X', description: 'Z chrupiącą cebulką.' });
  assert.ok(t.includes('Look of the dish (from its description): Z chrupiącą cebulką.'));
  assert.ok(!P.promptZdjecia({ title: 'X' }).includes('Look of the dish'));
  assert.ok(P.promptZdjecia({ title: 'X', description: 'Z cebulą' }).includes('Z cebulą. Served'), 'kropka po opisie bez znaku końca');
});

/* ── Kolejka zdjęć (EF zdjecia-przepisow-kolejka + migracja 20261269): praca w tle w generate-recipe nie dochodziła do końca ── */
const fs = require('node:fs');
const czytaj = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const impK = () => import(pathToFileURL(path.join(__dirname, '..', 'supabase/functions/zdjecia-przepisow-kolejka/kolejka.mjs')).href);

function kolejka(przepisy, wyniki = {}) {
  const lista = [...przepisy]; const log = []; const bledy = []; let t = 0;
  return {
    log, bledy,
    zaleznosci: {
      zajmij: async () => lista.shift() || null,
      zdjecie: async (p) => { t += 10000; const w = wyniki[p.id]; if (w instanceof Error) throw w; return w || { ok: true, bajty: 50000 }; },
      zapiszBlad: async (id, powod) => { bledy.push([id, powod]); },
      teraz: () => t, log: (s) => log.push(s),
    },
  };
}

test('kolejka: bierze po jednym, do 3 na wywołanie, jedna linia logu na przepis, powód porażki zapisany', async () => {
  const K = await impK();
  const k = kolejka([{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }], { b: { ok: false, powod: 'model nie zwrócił obrazu' } });
  const w = await K.przetworz({ ...k.zaleznosci, budzetMs: 1e9 });
  assert.deepEqual(w, { zajete: 3, ok: 2, bledy: 1, stop: '' });
  assert.equal(k.log.length, 3);
  assert.ok(k.log[0].includes('a ok 50000 B') && k.log[1].includes('b pominięte: model nie zwrócił obrazu'));
  assert.deepEqual(k.bledy, [['b', 'model nie zwrócił obrazu']]);
});

test('kolejka: wyjątek zdjęcia nie przerywa reszty, pusta kolejka kończy bez błędu, błąd zajmij kończy z powodem', async () => {
  const K = await impK();
  const k = kolejka([{ id: 'a' }, { id: 'b' }], { a: new Error('wasm padł') });
  const w = await K.przetworz({ ...k.zaleznosci, budzetMs: 1e9 });
  assert.equal(w.zajete, 2); assert.equal(w.bledy, 1); assert.equal(w.ok, 1); assert.equal(w.stop, 'pusto');
  assert.deepEqual(k.bledy, [['a', 'wasm padł']]);
  const pusta = await K.przetworz({ ...kolejka([]).zaleznosci });
  assert.deepEqual(pusta, { zajete: 0, ok: 0, bledy: 0, stop: 'pusto' });
  const zly = await K.przetworz({ ...kolejka([]).zaleznosci, zajmij: async () => { throw new Error('rpc 500'); } });
  assert.ok(zly.stop.startsWith('zajmij: rpc 500'));
});

test('kolejka: budżet czasu i budżet CPU wstrzymują kolejne przepisy (pierwszy zawsze idzie)', async () => {
  const K = await impK();
  let k = kolejka([{ id: 'a' }, { id: 'b' }, { id: 'c' }]);
  let w = await K.przetworz({ ...k.zaleznosci, budzetMs: 35000, szacunekMs: 30000 });
  assert.equal(w.zajete, 1); assert.equal(w.stop, 'budżet czasu');
  k = kolejka([{ id: 'a' }, { id: 'b' }]);
  w = await K.przetworz({ ...k.zaleznosci, budzetMs: 1e9, cpuMs: () => 1500 });
  assert.equal(w.zajete, 1); assert.equal(w.stop, 'budżet CPU');
});

test('kolejka: zawieszone zdjęcie przerywa limit jednego przepisu i zapisuje powód', async () => {
  const K = await impK();
  const k = kolejka([{ id: 'a' }]);
  const w = await K.przetworz({ ...k.zaleznosci, zdjecie: () => new Promise(() => {}), limitJednegoMs: 20, budzetMs: 1e9 });
  assert.equal(w.bledy, 1);
  assert.ok(k.bledy[0][1].includes('przekroczony czas'));
});

test('kolejka: wpuszcza tylko z sekretem x-push-secret (pusty sekret nie wpuszcza nikogo)', async () => {
  const K = await impK();
  const req = (h) => ({ headers: { get: (n) => h[n] || null } });
  assert.equal(K.wpuscic(req({ 'x-push-secret': 's' }), 's'), true);
  assert.equal(K.wpuscic(req({ 'x-push-secret': 'x' }), 's'), false);
  assert.equal(K.wpuscic(req({}), 's'), false);
  assert.equal(K.wpuscic(req({}), ''), false);
  assert.equal(K.wpuscic(req({ 'x-push-secret': '' }), ''), false);
});

test('EF kolejki: verify_jwt off w config, sekret z env, zapis do recipes tylko w pliku z klientem, klucz Gemini z env, nadpisz przy powtórce', () => {
  const s = czytaj('supabase/functions/zdjecia-przepisow-kolejka/index.ts');
  const cfg = czytaj('supabase/config.toml');
  assert.match(cfg, /\[functions\.zdjecia-przepisow-kolejka\]\s*\nverify_jwt = false/);
  assert.ok(s.includes('createClient('));
  assert.ok(s.includes('Deno.env.get("PUSH_HOOK_SECRET")') && s.includes('Deno.env.get("GEMINI_API_KEY")'));
  assert.ok(s.includes('supabase.rpc("zdjecia_kolejka_zajmij")'));
  assert.ok(s.includes('.update({ zdjecie_sciezka: sciezka, zdjecie_blad: null }).eq("id", id).is("zdjecie_sciezka", null)'));
  assert.ok(s.includes('nadpisz: true'));
  assert.ok(!/waitUntil/.test(s), 'bez pracy w tle');
  assert.ok(!/AIza/.test(s));
  for (const p of ['supabase/functions/zdjecia-przepisow-kolejka/kolejka.mjs', 'supabase/functions/_shared/zdjecie-przepisu-prompt.mjs']) assert.ok(!czytaj(p).includes('createClient') && !czytaj(p).includes('.from("recipes")'), p + ' bez bazy');
});

test('migracja 20261269: kolumny prób, licznik bez uprawnień, funkcje z pustym search_path, cron co 2 min tylko gdy jest praca, limit 40 i 3 próby', () => {
  const m = czytaj('supabase/migrations/20261269_przepisy_zdjecia_kolejka.sql');
  const w = czytaj('supabase/migrations/20261269_WYCOFANIE_przepisy_zdjecia_kolejka.sql');
  for (const f of ['zdjecie_proby smallint not null default 0', 'zdjecie_proba_at timestamptz', 'zdjecie_blad text', 'enable row level security',
    "revoke all on table public.przepisy_zdjecia_licznik from public, anon, authenticated, service_role", 'for update skip locked', "interval '10 minutes'", 'zdjecie_proby < 3', 'v_n >= 40',
    "'*/2 * * * *'", 'where public.zdjecia_kolejka_jest_praca()', "'push_hook_secret'", 'grant execute on function public.zdjecia_kolejka_zajmij() to service_role']) assert.ok(m.includes(f), f);
  assert.equal((m.match(/security definer set search_path = ''/g) || []).length, 2);
  assert.ok(!/db push/.test(m));
  for (const f of ['cron.unschedule', 'drop function if exists public.zdjecia_kolejka_zajmij()', 'drop table if exists public.przepisy_zdjecia_licznik', 'drop column if exists zdjecie_proby']) assert.ok(w.includes(f), f);
});

test('generate-recipe nie woła zdjęcia (waitUntil usunięty), limit pliku 60 KB', async () => {
  assert.ok(!/zdjecieDlaPrzepisu|waitUntil|GEMINI_API_KEY/.test(czytaj('supabase/functions/generate-recipe/index.ts')));
  const P = await imp();
  assert.equal(P.LIMIT_BAJTOW, 60 * 1024);
});
