'use strict';
/* blizna-597b (11.12.2026): Plan (kalendarz.html), część b: ikony z zestawu zamiast emoji w interfejsie, css/plan.css z brakującymi ikonami. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const R = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(R, p), 'utf8');
const KAL = czytaj('kalendarz.html');
const PLAN = czytaj('css/plan.css');
const WSPOLNY = czytaj('css/styl-biegamy.css');
const SW = czytaj('sw.js');
const bezKomentarzy = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '').split('\n').map((l) => l.replace(/(^|[\s;])\/\/.*$/, '$1')).join('\n');
const K = bezKomentarzy(KAL);
const EMOJI = /\p{Extended_Pictographic}️?|[♥★↔↗▶☰]/gu;

test('(1) interfejs Planu bez emoji i znaków-ikon; jedyny wyjątek to klucze map typów (dane)', () => {
  const linie = K.split('\n').filter((l) => EMOJI.test(l)); EMOJI.lastIndex = 0;
  assert.equal(linie.length, 1, linie.map((l) => l.trim().slice(0, 80)).join(' | '));
  assert.match(linie[0], /const map=\{Spokojny:'spokojny-p'.*'🏁 Start':'start-p','🔄 Zastępczy':'zastepczy-p'\}/, 'klucze starych etykiet typów to dane, nie interfejs');
});

test('(2) generator planu: jedyne emoji w kodzie to marker startu zapisany w opisach (dane)', () => {
  const G = bezKomentarzy(czytaj('js/generator-planu.js'));
  const trafienia = G.split('\n').filter((l) => /\p{Extended_Pictographic}/u.test(l) && !/^\s*check\(/.test(l));
  assert.equal(trafienia.length, 1, 'wiersze check(...) to samokontrola dla developera w pliku, nie interfejs');
  assert.match(trafienia[0], /var MARKER_STARTU = '🏁 START: ';/);
});

test('(3) każda użyta ikona .ik-<nazwa> istnieje we wspólnym zestawie albo w css/plan.css', () => {
  const uzyte = new Set([...KAL.matchAll(/class="ik ik-([a-z0-9-]+)"/g)].map((m) => m[1]));
  assert.ok(uzyte.size >= 15, 'ikon użytych: ' + uzyte.size);
  for (const n of uzyte) assert.ok(new RegExp('^\\.ik-' + n + ' \\{', 'm').test(WSPOLNY + '\n' + PLAN), 'brak definicji ikony ' + n);
});

test('(4) css/plan.css: 9 ikon w tym samym wzorze co zestaw (maska SVG 24x24), podpięty w kalendarz.html i w precache', () => {
  const def = PLAN.match(/^\.ik-[a-z0-9-]+ \{ --ik: url\("data:image\/svg\+xml,%3Csvg xmlns='http:\/\/www\.w3\.org\/2000\/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1\.75' stroke-linecap='round' stroke-linejoin='round'%3E[^"]*%3C\/svg%3E"\); \}$/gm) || [];
  assert.equal(def.length, 9);
  for (const n of ['tydzien', 'tabela', 'cwiczenia', 'oddech', 'zegarek', 'szablon', 'przesun', 'bieg', 'gwiazda']) assert.match(PLAN, new RegExp('^\\.ik-' + n + ' \\{', 'm'), n);
  assert.doesNotMatch(bezKomentarzy(PLAN), /#[0-9a-fA-F]{3,6}\b|rgba?\(|DM Mono/);
  assert.ok(KAL.includes('<link rel="stylesheet" href="css/styl-biegamy.css">\n<link rel="stylesheet" href="css/plan.css">'));
  assert.ok(SW.includes("'/css/plan.css',"), 'Plan offline: arkusz w precache');
});

test('(5) miejsca z textContent zamienione na innerHTML ze stałym znacznikiem ikony, listy <option> bez emoji', () => {
  assert.match(K, /_sendBtn\.innerHTML='<span class="ik ik-zegarek" aria-hidden="true"><\/span> Wyślij na zegarek';/);
  assert.match(K, /btn\.innerHTML='<span class="ik ik-zegarek" aria-hidden="true"><\/span> Wysłano';/);
  assert.match(K, /_pb\.innerHTML = _arkusz \? 'Przesuń na inny dzień tygodnia' : '<span class="ik ik-kalendarz" aria-hidden="true"><\/span> Przenieś';/);
  assert.match(K, /kmEl\.innerHTML = '<span class="ik ik-flaga" aria-hidden="true"><\/span>';/);
  assert.match(K, /<option value="prog:rozgrzewka">Rozgrzewka biegacza<\/option>/);
  assert.match(K, /<option value="breath:wim">Oddech mocy<\/option>/);
  assert.match(K, /hint\.textContent = 'Sugestia na podstawie '/);
});

test('(6) tętno: ikona serca poza escapeHtml, wartość nadal przez escapeHtml', () => {
  assert.match(K, /displayHr\?'· '\+'<span class="ik ik-serce-pelne" aria-hidden="true"><\/span>'\+' '\+escapeHtml\(displayHr\)/);
  assert.match(K, /hr\?'· '\+'<span class="ik ik-serce-pelne" aria-hidden="true"><\/span>'\+' '\+escapeHtml\(hr\)/);
  assert.match(K, /\/km\$\{hr\}<\/span>/);
  assert.match(K, /const hr = a\.average_heartrate \? ' · ' \+ '<span class="ik ik-serce-pelne" aria-hidden="true"><\/span>' \+ ' ' \+ Math\.round\(a\.average_heartrate\) : '';/);
});

test('(8) grupy przepisów: jajecznice tylko w Śniadaniach (nie w Obiadach przez kurczaka, indyka, wołowinę), tag „obiad” przywraca Obiady', () => {
  const vm = require('node:vm'); const g = {}; vm.runInNewContext(czytaj('js/jedzenie-paliwo.mjs'), { globalThis: g });
  const grupy = (tytul, tagi, skl) => Array.from(g.BM_JEDZENIE_PALIWO.grupyPrzepisu({ title: tytul, tags: tagi, ingredients: skl.map((item) => ({ item })) }, 'biblioteka'));
  assert.deepEqual(grupy('Jajecznica z indykiem i pieczarkami', ['śniadanie', 'przed biegiem'], ['indyk mielony', 'jajka']), ['sniadania', 'przed']);
  assert.deepEqual(grupy('Jajecznica z podsmażaną wołowiną i pieczarkami', ['śniadanie'], ['wołowina', 'jajka']), ['sniadania']);
  assert.ok(!grupy('Jajecznica z kurczakiem', ['przekąska'], ['kurczak']).includes('obiady'));
  assert.ok(grupy('Jajecznica z kurczakiem', ['obiad'], ['kurczak']).includes('obiady'), 'tag obiad zostawia Obiady');
  assert.ok(grupy('Owsianka z bananem', ['śniadanie'], ['banan']).includes('sniadania'));
  assert.ok(grupy('Pierś kurczaka z ryżem', ['kolacja'], ['kurczak']).includes('obiady'), 'dania obiadowe bez zmian');
});

test('(7) funkcje bez zmian: skrypty inline się kompilują', () => {
  const re = /<script(?![^>]*\ssrc)[^>]*>([\s\S]*?)<\/script>/g; let m; let n = 0;
  while ((m = re.exec(KAL))) { assert.doesNotThrow(() => new Function(m[1].replace(/^\s*import .*$/gm, '')), 'skrypt ' + n); n++; }
  assert.ok(n >= 3);
});
