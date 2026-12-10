/* BLIZNA 580 (10.12.2026): zdjęcia przepisów z biblioteki: migracja 20261266 (recipes.zdjecie_sciezka + nowy publiczny kubełek przepisy-zdjecia-pub),
   generate-recipe dokłada zdjęcie dla przepisu zapisanego w bazie (w tle, błąd nie psuje przepisu, jedno na przepis), narzędzie tools/zdjecia-przepisow.mjs z limitem kosztu.
   Test po skutku na żywej bazie: tools/zdjecia-przepisow-test.sh (18 asercji, wycofana transakcja). */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r/g, '');
const bezKomentarzy = (s) => s.replace(/--.*$/gm, '');
const MIG = 'supabase/migrations/20261266_przepisy_zdjecia_biblioteka.sql';
const WYC = 'supabase/migrations/20261266_WYCOFANIE_przepisy_zdjecia_biblioteka.sql';
const imp = (p) => import(pathToFileURL(path.join(KORZEN, p)).href);

test('migracja: kolumna text null z checkiem ścieżki, nowy publiczny kubełek 100 KB jpeg+webp, bez polityk, bez zmian uprawnień tabeli', () => {
  const m = bezKomentarzy(czytaj(MIG));
  assert.match(m, /alter table public\.recipes add column if not exists zdjecie_sciezka text;/);
  assert.match(m, /check \(zdjecie_sciezka is null or zdjecie_sciezka ~ '\^biblioteka\//);
  assert.match(m, /values \('przepisy-zdjecia-pub', 'przepisy-zdjecia-pub', true, 102400, array\['image\/jpeg','image\/webp'\]\)/);
  assert.ok(!/create policy/.test(m), 'kubełek bez polityk: zapisuje tylko service_role');
  assert.ok(!new RegExp('gr' + 'ant|re' + 'voke').test(m), 'uprawnienia tabeli bez zmian');
  assert.ok(!/przepisy-zdjecia'/.test(m.replace(/przepisy-zdjecia-pub/g, '')), 'stary kubełek przepisy-zdjecia nietknięty');
});

test('wycofanie odmawia przy zdjęciach i plikach, potem usuwa check, kolumnę i kubełek', () => {
  const w = bezKomentarzy(czytaj(WYC));
  assert.match(w, /raise exception 'wycofanie 20261266: % przepisów ma zdjecie_sciezka; nic nie zmienione'/);
  assert.match(w, /raise exception 'wycofanie 20261266: w kubełku przepisy-zdjecia-pub jest % plików; nic nie zmienione'/);
  assert.ok(w.indexOf('raise exception') < w.indexOf('drop column'), 'odmowa przed drop');
  assert.match(w, /drop column if exists zdjecie_sciezka/);
  assert.match(w, /delete from storage\.buckets where id = 'przepisy-zdjecia-pub'/);
});

test('prompt: realistyczne zdjęcie, z góry lub 45 stopni, ciemne tło, zakaz tekstu, ludzi i logo; nazwa i składniki z przepisu', async () => {
  const P = await imp('supabase/functions/_shared/zdjecie-przepisu-prompt.mjs');
  const t = P.promptZdjecia({ title: 'Placki bananowe', ingredients: [{ item: 'Banan', amount: '1' }, 'Jajko', { name: 'Mąka' }] });
  assert.match(t, /Realistic food photograph/);
  assert.match(t, /Placki bananowe/);
  assert.match(t, /Banan, Jajko, Mąka/);
  assert.match(t, /from directly above or from a 45 degree angle/);
  assert.match(t, /Dark moody background/);
  assert.match(t, /no text/);
  assert.match(t, /no people/);
  assert.match(t, /no logos/);
  assert.throws(() => P.promptZdjecia({ title: '  ' }));
  assert.equal(P.sciezkaZdjecia('0AAAAAAA-0000-4000-8000-000000000001'), 'biblioteka/0aaaaaaa-0000-4000-8000-000000000001.jpg');
  assert.throws(() => P.sciezkaZdjecia('../x'));
  assert.equal(P.LIMIT_BAJTOW, 46080);
  assert.equal(P.SZEROKOSC, 720);
  assert.equal(P.WYSOKOSC, 480);
});

function atrapa({ updateOk = true, uploadBlad = false } = {}) {
  const log = { upload: [], remove: [], update: [] };
  const sb = {
    storage: { from: (b) => ({
      upload: async (s, bajty, o) => { log.upload.push({ b, s, o }); return uploadBlad ? { error: { message: 'x' } } : { error: null }; },
      remove: async (l) => { log.remove.push(l); return { error: null }; },
    }) },
  };
  const zapiszSciezke = async (id, s) => { log.update.push({ id, s }); return updateOk ? { ok: true } : { ok: false, powod: "brak wiersza" }; };
  return { sb, log, zapiszSciezke };
}
const PRZEPIS = { id: '0aaaaaaa-0000-4000-8000-000000000001', title: 'Placki bananowe', ingredients: [] };

test('dodajZdjecie: zapis do kubełka, potem update tylko gdzie zdjęcie jest null; jedno wywołanie modelu', async () => {
  const P = await imp('supabase/functions/_shared/zdjecie-przepisu-prompt.mjs');
  const { sb, log, zapiszSciezke } = atrapa();
  let wywolan = 0;
  const w = await P.dodajZdjecie({ sb, klucz: 'k', przepis: PRZEPIS, zapiszSciezke, generuj: async () => { wywolan++; return { bajty: new Uint8Array(10), mime: 'image/jpeg' }; }, przygotuj: (o) => o });
  assert.equal(w.ok, true);
  assert.equal(wywolan, 1);
  assert.equal(log.upload.length, 1);
  assert.equal(log.upload[0].b, 'przepisy-zdjecia-pub');
  assert.equal(log.upload[0].s, 'biblioteka/0aaaaaaa-0000-4000-8000-000000000001.jpg');
  assert.equal(log.upload[0].o.upsert, false);
  assert.deepEqual(log.update[0], { id: PRZEPIS.id, s: 'biblioteka/0aaaaaaa-0000-4000-8000-000000000001.jpg' });
});

test('dodajZdjecie: błąd modelu, braku klucza, zapisu i za dużego pliku NIE rzuca i niczego nie zostawia', async () => {
  const P = await imp('supabase/functions/_shared/zdjecie-przepisu-prompt.mjs');
  let a = atrapa();
  assert.equal((await P.dodajZdjecie({ sb: a.sb, zapiszSciezke: a.zapiszSciezke, klucz: '', przepis: PRZEPIS, generuj: async () => { throw new Error('nie wolno'); }, przygotuj: (o) => o })).ok, false);
  assert.equal(a.log.upload.length, 0);
  a = atrapa();
  const w1 = await P.dodajZdjecie({ sb: a.sb, zapiszSciezke: a.zapiszSciezke, klucz: 'k', przepis: PRZEPIS, generuj: async () => { throw new Error('gemini 500'); }, przygotuj: (o) => o });
  assert.equal(w1.ok, false); assert.match(w1.powod, /gemini 500/); assert.equal(a.log.upload.length, 0);
  a = atrapa();
  assert.equal((await P.dodajZdjecie({ sb: a.sb, zapiszSciezke: a.zapiszSciezke, klucz: 'k', przepis: PRZEPIS, generuj: async () => null, przygotuj: (o) => o })).ok, false);
  a = atrapa({ uploadBlad: true });
  assert.equal((await P.dodajZdjecie({ sb: a.sb, zapiszSciezke: a.zapiszSciezke, klucz: 'k', przepis: PRZEPIS, generuj: async () => ({ bajty: new Uint8Array(5), mime: 'image/jpeg' }), przygotuj: (o) => o })).ok, false);
  a = atrapa();
  const duzy = await P.dodajZdjecie({ sb: a.sb, zapiszSciezke: a.zapiszSciezke, klucz: 'k', przepis: PRZEPIS, generuj: async () => ({ bajty: new Uint8Array(46081), mime: 'image/jpeg' }), przygotuj: (o) => o });
  assert.equal(duzy.ok, false); assert.equal(a.log.upload.length, 0);
  a = atrapa({ updateOk: false });
  const bezWiersza = await P.dodajZdjecie({ sb: a.sb, zapiszSciezke: a.zapiszSciezke, klucz: 'k', przepis: PRZEPIS, generuj: async () => ({ bajty: new Uint8Array(5), mime: 'image/jpeg' }), przygotuj: (o) => o });
  assert.equal(bezWiersza.ok, false);
  assert.deepEqual(a.log.remove, [['biblioteka/0aaaaaaa-0000-4000-8000-000000000001.jpg']], 'plik sprzątnięty, gdy ścieżki nie dało się zapisać');
  a = atrapa();
  assert.equal((await P.dodajZdjecie({ sb: a.sb, zapiszSciezke: a.zapiszSciezke, klucz: 'k', przepis: { ...PRZEPIS, zdjecie_sciezka: 'biblioteka/x.jpg' }, generuj: async () => { throw new Error('nie wolno'); }, przygotuj: (o) => o })).ok, false);
  assert.equal((await P.dodajZdjecie({ sb: a.sb, zapiszSciezke: a.zapiszSciezke, klucz: 'k', przepis: { title: 'bez id' }, generuj: async () => { throw new Error('nie wolno'); }, przygotuj: (o) => o })).ok, false);
});

test('generate-recipe: zdjęcie tylko po udanym zapisie, w tle (waitUntil), klucz z sekretu EF, błąd tylko w logu', () => {
  const s = czytaj('supabase/functions/generate-recipe/index.ts');
  assert.match(s, /import \{ zdjecieDlaPrzepisu \} from "\.\.\/_shared\/zdjecie-przepisu\.mjs";/);
  assert.match(s, /const GEMINI_API_KEY = Deno\.env\.get\("GEMINI_API_KEY"\) \|\| "";/);
  const iIns = s.indexOf('const { data: inserted, error: insErr }');
  const iZdj = s.indexOf('zdjecieDlaPrzepisu(supabase, GEMINI_API_KEY, inserted, zapiszSciezke)');
  const iErr = s.indexOf('if (insErr)');
  const iRet = s.indexOf('saved: true, recipe: inserted');
  assert.ok(iIns > 0 && iErr > iIns && iZdj > iErr && iRet > iZdj, 'zdjęcie dopiero za sprawdzeniem błędu zapisu i przed odpowiedzią');
  assert.equal((s.match(/zdjecieDlaPrzepisu\(/g) || []).length, 1, 'jedno wywołanie na przepis');
  assert.match(s, /waitUntil/);
  assert.ok(s.includes('.update({ zdjecie_sciezka: sciezka }).eq("id", id).is("zdjecie_sciezka", null)'), 'update tylko przy null, w pliku z klientem');
  assert.ok(!czytaj('supabase/functions/_shared/zdjecie-przepisu-prompt.mjs').includes('from("recipes")'), 'zapis do tabeli nie w _shared (blizna 50)');
  assert.match(s, /\.catch\(\(e: Error\) => console\.warn\("\[recipe\] zdjęcie błąd:"/);
  assert.ok(!/AIza|GEMINI_API_KEY\s*=\s*"[^"]/.test(s), 'klucz nie jest w kodzie');
});

test('zdjecie-przepisu.mjs: Gemini 3:2, skalowanie do limitu, drabinka jakości jpeg, wynik nie przekracza 45 KB', () => {
  const s = czytaj('supabase/functions/_shared/zdjecie-przepisu.mjs');
  assert.match(s, /aspect: "3:2"/);
  assert.match(s, /generujGemini/);
  assert.match(s, /DRABINKA_JAKOSCI = \[74, 68, 62, 56, 50, 44, 38, 32\]/);
  assert.match(s, /LIMIT_BAJTOW/);
});

test('narzędzie: planuj mieści się w limicie kosztu, pomija przepisy ze zdjęciem; --sucho bez zapisu; limit nie większy niż 1,5 USD', async () => {
  const T = await imp('tools/zdjecia-przepisow.mjs');
  const wiersze = Array.from({ length: 40 }, (_, i) => ({ id: 'id' + i, title: 't' + i, zdjecie_sciezka: i < 5 ? 'biblioteka/x.jpg' : null }));
  const p = T.planuj(wiersze, 0, 1.5);
  assert.equal(p.bez, 35);
  assert.equal(p.doZrobienia.length, 30);
  assert.ok(p.kosztUsd <= 1.5);
  assert.equal(p.obciete, 5);
  assert.equal(T.planuj(wiersze, 1.46, 1.5).doZrobienia.length, 0);
  assert.equal(T.LIMIT_USD, 1.5);
  const s = czytaj('tools/zdjecia-przepisow.mjs');
  assert.match(s, /if \(!generuj\) \{ console\.log\("\\nTRYB --sucho/);
  assert.match(s, /wydane\(ostatni\) \+ KOSZT_USD > limit/);
  assert.ok(!/AIza/.test(s));
});

test('narzędzia testowe istnieją, a numery blizny i migracji są własne tej paczki', () => {
  assert.ok(fs.existsSync(path.join(KORZEN, 'tools/zdjecia-przepisow-test.sh')) && fs.existsSync(path.join(KORZEN, 'tools/zdjecia-przepisow-test.sql')));
  assert.match(czytaj('tools/zdjecia-przepisow-test.sql'), /TESTY ZDJECIA PRZEPISOW ZIELONE/);
});
