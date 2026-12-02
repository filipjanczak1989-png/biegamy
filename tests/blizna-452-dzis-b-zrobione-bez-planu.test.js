// Blizna #452 (1.12.2026) — D-B poprawki po P3 (zrzuty Filipa z telefonu 1.12 20:44).
//
// 1) „Trening na dziś”, gdy dzień NIE ma planu, a jest już wpis z dziś: było „Dziś bez planu / Trener jeszcze nie wysłał planu na dziś”
//    z dużym pomarańczowym „Napisz do trenera”. Jest stan „zrobione”: ilustracja plan-zrobiony, „Dziś zrobione”, rodzaj i km wpisu
//    („Spokojny · 6,0 km. Dzień bez planu, a trening jest.”). „Napisz do trenera” zostaje, ale cicho: pas działań pod kaflem pokazuje go sam,
//    gdy kafel nie ma dużego. Konto bez trenera: bez wzmianki o trenerze. Dane już są (ostatnie wpisy), zero nowych zapytań.
// 2) Ilustracje stanów miały jaśniejszy kwadrat wokół koła: dopełnienie tłem obrazka (20,17,23) zamiast koloru karty (15,15,19).
//    Eksport od nowa z surowych obrazów: poza kołem przezroczystość (WebP z alfą, maska koła). Pomiar na zrzucie: róg obrazka vs tło karty.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { strona, wpis, PROFIL, MODUL } = require('./_dzis-nowy-strona.js');

const KORZEN = path.join(__dirname, '..');
const KOD = MODUL.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const BEZ_TRENERA = Object.assign({}, PROFIL, { coach_id: null });
const DZIS = (z) => wpis('d1', 2, Object.assign({ training_type: 'Spokojny', distance_km: 6 }, z));
const WCZORAJ = wpis('w1', 26, { training_type: 'Wybieganie', distance_km: 16.4 });
function zKarta(o) {
  const s = strona(o);
  s.el['today-bol'] = { innerHTML: '<button id="today-bol-btn">Coś boli</button>' }; s.el['today-bol-btn'] = { click() {} }; s.w._aktywnaKontuzja = null;
  if ((o.profil || PROFIL).coach_id) s.el['today-bol-czat'] = { click() {} };
  return s;
}
async function wejdz(o) { const s = zKarta(o); s.B.start(); await s.doKonca(); return s; }
const kafel = (s) => s.kafel('trening').innerHTML, pas = (s) => s.cz('dzialania').innerHTML;

test('(1) z trenerem, dziś bez planu, wpis z dziś: „Dziś zrobione” z rodzajem i km; bez dużego „Napisz do trenera”, cichy w pasie działań', async () => {
  const s = await wejdz({ trening: [], wpisy: [DZIS(), WCZORAJ] });
  assert.match(kafel(s), /<div class="dn-stan"><img class="dn-stan-i" src="assets\/ui\/dzis\/stany\/plan-zrobiony-96\.webp"[^>]*><div><h3 class="dn-tytul">Dziś zrobione<\/h3><p class="dn-tekst"><b>Spokojny · 6,0 km\.<\/b> Dzień bez planu, a trening jest\.<\/p><\/div><\/div><button type="button" class="dn-cichy dn-pod" data-dn="zaloguj">Dodaj trening<\/button>/);
  assert.doesNotMatch(kafel(s), /dn-glowny|Trener jeszcze nie wysłał|Dziś bez planu/);
  assert.match(pas(s), /<button type="button" class="dn-cichy dn-tr-wybor" data-dn="trener-wybor"[^>]*>Napisz do trenera/, '„Napisz do trenera” zostaje, cicho, z wyborem');
  assert.equal((kafel(s) + pas(s)).split('Napisz do trenera').length - 1, 1, 'jeden raz');
});

test('(2) konto bez trenera: „Dziś zrobione” bez wzmianki o trenerze i bez „Ułóż plan” jako głównego przycisku', async () => {
  const s = await wejdz({ trening: [], wpisy: [DZIS()], profil: BEZ_TRENERA });
  assert.match(kafel(s), /<h3 class="dn-tytul">Dziś zrobione<\/h3>/);
  assert.doesNotMatch(kafel(s) + pas(s), /[Tt]rener|dn-glowny|Ułóż plan/);
});

test('(3) treść: dwa wpisy z dziś = „2 treningi · suma km”; wpis bez km = sam rodzaj; rodzaj z bazy przez esc', () => {
  const B = strona().B;
  assert.match(B.zrobioneHtml([DZIS(), DZIS({ id: 'd2', distance_km: 10.04 })]), /<b>2 treningi · 16,0 km\.<\/b>/);
  assert.match(B.zrobioneHtml([DZIS({ distance_km: null, training_type: 'Siłownia' })]), /<b>Siłownia\.<\/b> Dzień bez planu/);
  assert.match(B.zrobioneHtml([DZIS({ training_type: '<img src=x>' })]), /<b>&lt;img src=x&gt; · 6,0 km\.<\/b>/);
  assert.match(B.zrobioneHtml([1, 2, 3, 4, 5].map((i) => DZIS({ id: 'd' + i, distance_km: 1 }))), /<b>5 treningów · 5,0 km\.<\/b>/);
});

test('(4) bez zmian: wpis tylko z wczoraj = dawne „Dziś bez planu” z dużym przyciskiem; plan na dziś = karta planu', async () => {
  const s = await wejdz({ trening: [], wpisy: [WCZORAJ] });
  assert.match(kafel(s), /Dziś bez planu<\/h3><p class="dn-tekst">Trener jeszcze nie wysłał planu na dziś\.<\/p>/); assert.match(kafel(s), /dn-glowny dn-tr-wybor/);
  const p = await wejdz({ wpisy: [DZIS(), WCZORAJ] });
  assert.doesNotMatch(kafel(p), /Dziś zrobione/, 'z planem na dziś: zwykła karta planu');
});

test('(5) zero nowych zapytań; kafel przerysowuje się, gdy dojdą wpisy (z sieci i z telefonu); „dziś” jak w „Ostatnim treningu”', async () => {
  const a = await wejdz({ trening: [], wpisy: [DZIS(), WCZORAJ] }), b = await wejdz({ trening: [], wpisy: [WCZORAJ] });
  assert.deepEqual(a.zapytania.map((z) => z.nazwa).sort(), b.zapytania.map((z) => z.nazwa).sort());
  assert.equal((KOD.match(/rysujWpisy\(sb\);[^\n]*\n\s*if \(dane\.trening && !dane\.trening\.length\) rysujTrening\(\);/g) || []).length, 2, 'obie drogi wpisów');
  assert.match(KOD, /function wpisyDzis\(teraz\) \{ return \(dane\.wpisy \|\| \[\]\)\.filter\(function \(l\) \{ return l && dniTemu\(l\.logged_at, teraz\) === 0; \}\); \}/);
  assert.match(KOD, /function duzyCzat\(\) \{ return !!dane\.trening && !dane\.trening\.length && stanBezPlanu\(\) === "trener" && !zrobioneBezPlanu\(\); \}/);
});

test('(6) ilustracje stanów: WebP z kanałem alfa (przezroczyste rogi zamiast tła obrazka), wymiary i wagi bez zmian', () => {
  const KAT = path.join(KORZEN, 'assets/ui/dzis/stany'), pliki = fs.readdirSync(KAT);
  assert.equal(pliki.length, 16);
  for (const f of pliki) {
    const b = fs.readFileSync(path.join(KAT, f));
    assert.equal(b.toString('ascii', 12, 16), 'VP8X', f + ': rozszerzony WebP'); assert.ok(b[20] & 0x10, f + ': flaga alfy');
    assert.ok(b.includes(Buffer.from('ALPH')), f + ': kanał alfa');
    const bok = Number(/-(\d+)\.webp$/.exec(f)[1]); assert.deepEqual([1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)], [bok, bok], f);
    assert.ok(b.length <= (bok === 96 ? 6 : 12) * 1024, f + ' ' + b.length + ' B');
  }
  assert.match(MODUL, /#dzis-nowy \.dn-stan-i\{display:block;flex:none;width:64px;height:64px\}/, 'bez tła w CSS: przez rogi widać kartę (64 px od blizna-474)');
});
