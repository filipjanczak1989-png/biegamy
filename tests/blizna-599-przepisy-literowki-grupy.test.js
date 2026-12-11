'use strict';
/* blizna-599 (11.12.2026): literówki w przepisach biblioteki (migracja 20261271), wymóg języka w generate-recipe, pizza nie w Śniadaniach, czas na liście w DM Sans. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const R = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(R, p), 'utf8');
const MIG = czytaj('supabase/migrations/20261271_przepisy_literowki.sql');
const WYC = czytaj('supabase/migrations/20261271_WYCOFANIE_przepisy_literowki.sql');
const EF = czytaj('supabase/functions/generate-recipe/index.ts');
const NUT = czytaj('nutrition.html');
const g = {}; vm.runInNewContext(czytaj('js/jedzenie-paliwo.mjs'), { globalThis: g });
const M = g.BM_JEDZENIE_PALIWO;
const grupy = (tytul, tagi, skl) => Array.from(M.grupyPrzepisu({ title: tytul, tags: tagi || [], ingredients: (skl || []).map((item) => ({ item })) }, 'biblioteka'));

test('(1) migracja: UPDATE po id ze starym tytułem i opisem w WHERE, wycofanie odwrotne, tylko title i description', () => {
  const up = MIG.match(/update public\.recipes set [^;]*;/g) || [];
  assert.equal(up.length, 13);
  for (const u of up) {
    assert.match(u, /^update public\.recipes set title = \$t\$[\s\S]+\$t\$, description = \$t\$[\s\S]+\$t\$\n where id = '[0-9a-f-]{36}' and title = \$t\$[\s\S]+\$t\$ and description = \$t\$[\s\S]+\$t\$;$/);
    assert.doesNotMatch(u, /zdjecie|tags|ingredients|steps|kcal/);
  }
  assert.equal((WYC.match(/update public\.recipes set /g) || []).length, 13);
  assert.match(MIG, /Jajecznica z podsmażaną wołowiną i pieczarkami/);
  assert.match(MIG, /Filet z dorsza z warzywami i kaszą jaglaną/);
  assert.match(WYC, /Jajecznica ze skanalizoną wołowiną i pieczarkami/);
  assert.match(MIG, /^begin;$/m); assert.match(MIG, /^commit;$/m);
  assert.doesNotMatch(MIG, /drop |delete |truncate |grant |revoke /i);
});

test('(2) generate-recipe: wymóg poprawnej polszczyzny i kuchennego słownictwa w obu promptach, tytuł do ok. 50 znaków', () => {
  assert.match(EF, /const WYMOG_JEZYKA = `- JĘZYK: poprawna polszczyzna i zwykłe kuchenne słownictwo \(podsmażana, duszona, pieczona, gotowana\)/);
  assert.match(EF, /Tytuł najwyżej ok\. 50 znaków/);
  assert.equal((EF.match(/\$\{WYMOG_JEZYKA\}/g) || []).length, 2, 'prompt z kontekstu i prompt z tekstu');
  assert.ok(EF.indexOf('const WYMOG_JEZYKA') < EF.indexOf('const SYSTEM_PROMPT'));
  assert.match(czytaj('supabase/config.toml'), /\[functions\.generate-recipe\]\nverify_jwt = true/);
});

test('(3) grupy: danie główne w tytule przesądza, pizza z tagiem „śniadanie” trafia do Obiadów', () => {
  const pizza = grupy('Pizza na cieście drożdżowym', ['obiad', 'lunch', 'wegetariańskie', 'śniadanie'], ['mąka', 'drożdże', 'mozzarella']);
  assert.deepEqual(pizza, ['obiady']);
  assert.deepEqual(grupy('Makaron z pesto', ['śniadanie'], []), ['obiady']);
  assert.deepEqual(grupy('Zapiekanka z cukinii', ['śniadanie'], []), ['obiady']);
  assert.deepEqual(grupy('Burger z indyka', ['śniadanie'], []), ['obiady']);
  assert.deepEqual(grupy('Pasta pesto', ['śniadanie'], []), ['obiady'], 'danie bez słowa z listy obiadów dostaje obiady');
  assert.deepEqual(grupy('Pizza domowa', ['kolacja'], []), ['obiady', 'kolacje'], 'tag kolacja zostaje');
});

test('(4) grupy: śniadania i „drożdżowe” bez zmian', () => {
  assert.deepEqual(grupy('Drożdżowe ciasto z owocami', ['śniadanie', 'drożdżowe', 'słodkie'], []), ['sniadania', 'slodkie']);
  assert.ok(grupy('Owsianka z bananem', ['śniadanie'], []).includes('sniadania'));
  assert.ok(grupy('Jajecznica z pieczarkami', ['śniadanie'], []).includes('sniadania'));
  assert.ok(grupy('Omlet z pizzą', ['śniadanie'], []).includes('sniadania'), 'tytuł śniadaniowy przebija danie główne');
  assert.deepEqual(grupy('Coś nieznanego', [], []), ['inne']);
});

test('(5) czas na liście przepisów: DM Sans z tokena i tabular-nums, bez DM Mono', () => {
  assert.match(NUT, /\.przepis-info \{[^}]*font-family: var\(--st-font-tekst\);[^}]*font-variant-numeric: tabular-nums;/);
  assert.doesNotMatch(NUT.match(/\.przepis-info \{[^}]*\}/)[0], /DM Mono/);
});
