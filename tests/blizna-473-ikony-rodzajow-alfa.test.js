// Blizna #473 (2.12.2026) — ikony rodzajów treningu z przezroczystością (paczka 1 wariantu „zwarty” Dziś, decyzja Filipa 2.12 11:49).
//
// Zgłoszenie Filipa 2.12 (zrzut z telefonu): ilustracja w karcie treningu siedzi w widocznym ciemnym KWADRACIE wokół koła. Pomiar 2.12: wszystkie
// 68 plików assets/ui/rodzaje (34 × 96 px, 34 × 144 px) były WebP RGB bez kanału alfa, z tłem #141318–#151419 wokół koła; karta ma #0f0f13,
// więc róg kwadratu (20, 17, 25) odcinał się od karty (15, 15, 19), a przy 64 px w wariancie „zwarty” jeszcze wyraźniej. Ten sam mechanizm
// 452 usunęła z ilustracji stanów; rodzajów wtedy nie ruszaliśmy.
// Poprawka bez generowania: dane koloru (fragment VP8) zostają BAJT W BAJT z poprzednich plików, dochodzi kanał alfa (fragment ALPH, VP8L)
// i nagłówek VP8X: pełne koło (r = 40/96 boku) + elementy wystające poza koło (światła stadionu, piorun, liść, bąbelek, koronka stopera,
// ogon drogi), rogi przezroczyste. Kanał alfa czyta tests/_webp-alfa.js (bez bibliotek; zgodny z libwebp co do piksela na 364 plikach z alfą).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { alfaWebp, kawalki } = require('./_webp-alfa.js');

const KAT = path.join(__dirname, '..', 'assets', 'ui', 'rodzaje');
const PLIKI = fs.readdirSync(KAT).filter((f) => f.endsWith('.webp')).sort();
/* sha256 (pierwsze 20 znaków) danych koloru VP8 z plików sprzed 473 (main 7195a85a) — kolor ma zostać nietknięty co do bajtu */
const KOLOR = {
  "bieg-1-144": '7a054fc91ab8578b9252', "bieg-1-96": '0a40c438d03c74756880', "bieg-2-144": '28aaa26b861b3710c4d9',
  "bieg-2-96": 'c85b69274d8ed3be43db', "bieg-3-144": 'e34cadabb2636e181158', "bieg-3-96": '6481cbc081612c5635ed',
  "bieg-4-144": '215fb4f4debf1be69c09', "bieg-4-96": '78160782e54b104e15c1', "inne-1-144": '052c064bd011319d11ad',
  "inne-1-96": '212f591514948525ca6b', "inne-2-144": '33175b8520876e7bc4f9', "inne-2-96": '1f06a3bfefaaca4c811e',
  "inne-3-144": 'd39d3c10dd126a187cd8', "inne-3-96": '4bc0c8c3194786a445dc', "interwaly-1-144": 'ecac7571f5ebb766fe4b',
  "interwaly-1-96": '9de54e7718342ee39977', "interwaly-2-144": '4d01c57328a0880134be', "interwaly-2-96": '6b14979012f98ccd3f15',
  "interwaly-3-144": '4c6f0c7c34313bbb0d57', "interwaly-3-96": '81788dcd099909d2a7a3', "plywanie-1-144": '093d6dd793a3ad22ebec',
  "plywanie-1-96": 'dcad786450425cf9a33b', "plywanie-2-144": '3750a0655977610747bb', "plywanie-2-96": '79e7f06794f81f58b16f',
  "plywanie-3-144": '24b67a3a098d171aff0b', "plywanie-3-96": 'a37b15699c37f0a99725', "regeneracja-1-144": '1a6ce1a18b27f15069ec',
  "regeneracja-1-96": 'fa29c5a715e303a44f0c', "regeneracja-2-144": '252c0e83da61bdc377ff', "regeneracja-2-96": 'a314175bfe020eb079d6',
  "regeneracja-3-144": '13617625672e51f70ef5', "regeneracja-3-96": '513f14e392552f326060', "rower-1-144": '98fe57ac625195911d80',
  "rower-1-96": 'e70cc2e300693adbabac', "rower-2-144": 'b7d73050f66dcd8ae398', "rower-2-96": '0e158b5d6260c7ec3f39',
  "rower-3-144": 'c51fc59b6d22e9ea9e0f', "rower-3-96": '2a67d2c4768dbbcb09e6', "silownia-1-144": '7028f1b538f86778dc2f',
  "silownia-1-96": '2fdaba16b77215a74c90', "silownia-2-144": '41968730b5429ba5bf6a', "silownia-2-96": 'c29128bbc26b8d200c43',
  "silownia-3-144": 'b6076b58431a2a805114', "silownia-3-96": '218619f763e7021f1992', "spacer-1-144": 'c6d40c02a13e7459353d',
  "spacer-1-96": '1dfff7ab02a8c2f43568', "spacer-2-144": '418f9814d996d0293610', "spacer-2-96": '60579ebed16498b414a4',
  "spacer-3-144": '763a9932a543a5c3644a', "spacer-3-96": '69e0f834a24301921f2a', "start-1-144": '12553d9d785762417fd1',
  "start-1-96": '6fc6fcb0f4591c21776b', "start-2-144": 'eaf6983084d2529795f7', "start-2-96": '46ed261dbc0fee45ac7e',
  "start-3-144": 'dfcf8ca258cd8bf13ef7', "start-3-96": 'ac23c9a5b4994961be03', "tempo-1-144": '8620c327b86e64eabf2a',
  "tempo-1-96": '648dc8c9a5a865859488', "tempo-2-144": 'e166628025a5640076d9', "tempo-2-96": '9d5e96adba197cd9fe6d',
  "tempo-3-144": '8026e150dce1e214cb07', "tempo-3-96": '9dcdf876d7feb8f64df3', "wybieganie-1-144": '29f248b8e765755b91c0',
  "wybieganie-1-96": '59b1c2b94f793f7bb781', "wybieganie-2-144": 'ff0ff68ac37336e1dab0', "wybieganie-2-96": '4ae42650caaf8c83f943',
  "wybieganie-3-144": '5366534d36a7ace79b11', "wybieganie-3-96": '168b98f6591d718f4143',
};
const czytaj = (f) => { const b = fs.readFileSync(path.join(KAT, f)); return { b, a: alfaWebp(b), bok: Number(/-(\d+)\.webp$/.exec(f)[1]) }; };
const odl = (x, y, bok) => Math.hypot(x + 0.5 - bok / 2, y + 0.5 - bok / 2);

test('(1) komplet: te same 68 plików co przed 473 (11 rodzajów × 3 warianty, bieg × 4; 96 i 144 px)', () => {
  assert.equal(PLIKI.length, 68);
  assert.deepEqual(PLIKI.map((f) => f.replace('.webp', '')), Object.keys(KOLOR).sort());
});

test('(2) każdy plik ma kanał alfa: VP8X z flagą alfy, fragment ALPH przed danymi koloru VP8, wymiary bez zmian', () => {
  for (const f of PLIKI) {
    const { b, a, bok } = czytaj(f);
    assert.deepEqual(kawalki(b).map((c) => c.tag), ['VP8X', 'ALPH', 'VP8 '], f);
    assert.ok(a, f + ': brak kanału alfa'); assert.deepEqual([a.w, a.h], [bok, bok], f);
  }
});

test('(3) rogi przezroczyste: kwadraty 4 × 4 px w każdym rogu mają alfę 0', () => {
  for (const f of PLIKI) {
    const { a, bok } = czytaj(f); const zle = [];
    for (const y of [0, 1, 2, 3, bok - 4, bok - 3, bok - 2, bok - 1]) for (const x of [0, 1, 2, 3, bok - 4, bok - 3, bok - 2, bok - 1]) if (a.alfa[y * bok + x] !== 0) zle.push(x + ',' + y + '=' + a.alfa[y * bok + x]);
    assert.deepEqual(zle, [], f);
  }
});

test('(4) koło nietknięte: każdy piksel koła (do r − 1,5 px, r = 40/96 boku) w pełni kryjący, a dane koloru VP8 te same co do bajtu', () => {
  for (const f of PLIKI) {
    const { a, bok } = czytaj(f), r = (40 / 96) * bok; let zle = 0;
    for (let y = 0; y < bok; y++) for (let x = 0; x < bok; x++) if (odl(x, y, bok) <= r - 1.5 && a.alfa[y * bok + x] !== 255) zle++;
    assert.equal(zle, 0, f + ': ' + zle + ' pikseli koła nie kryje w pełni');
    assert.equal(crypto.createHash('sha256').update(a.vp8).digest('hex').slice(0, 20), KOLOR[f.replace('.webp', '')], f + ': zmienione dane koloru');
  }
});

test('(5) poza kołem tło znika: ≥ 90 % pikseli dalej niż r + 1,5 px ma alfę 0 (zostają tylko elementy wystające z koła)', () => {
  for (const f of PLIKI) {
    const { a, bok } = czytaj(f), r = (40 / 96) * bok; let n = 0, zero = 0;
    for (let y = 0; y < bok; y++) for (let x = 0; x < bok; x++) if (odl(x, y, bok) > r + 1.5) { n++; if (a.alfa[y * bok + x] === 0) zero++; }
    assert.ok(zero / n >= 0.9, f + ': przezroczyste ' + (100 * zero / n).toFixed(1) + ' %');
  }
});

test('(6) wagi: 96 px ≤ 3,5 KB, 144 px ≤ 5,5 KB (przed 473 najwięcej 2,4 i 4,2 KB; alfa dodaje najwyżej ok. 0,7 KB)', () => {
  for (const f of PLIKI) { const { b, bok } = czytaj(f); assert.ok(b.length <= (bok === 96 ? 3584 : 5632), f + ': ' + b.length + ' B'); }
});

test('(7) pomocnik czyta alfę naprawdę: plik bez alfy daje null, a ALPH bez kompresji wraca co do bajtu (z filtrem poziomym)', () => {
  const riff = (...k) => { const t = Buffer.concat([Buffer.from('WEBP'), ...k]); const h = Buffer.alloc(8); h.write('RIFF'); h.writeUInt32LE(t.length, 4); return Buffer.concat([h, t]); };
  const ch = (tag, d) => { const h = Buffer.alloc(8); h.write(tag); h.writeUInt32LE(d.length, 4); return Buffer.concat([h, d, Buffer.alloc(d.length & 1)]); };
  const vp8 = fs.readFileSync(path.join(KAT, 'bieg-1-96.webp')); const kolor = kawalki(vp8).find((c) => c.tag === 'VP8 ').dane;
  assert.equal(alfaWebp(riff(ch('VP8 ', kolor))), null, 'sam VP8 bez alfy');
  const x = Buffer.alloc(10); x[0] = 0x10; x.writeUIntLE(1, 4, 3); x.writeUIntLE(1, 7, 3);   // 2 × 2 px
  const wynik = alfaWebp(riff(ch('VP8X', x), ch('ALPH', Buffer.from([0x04, 10, 5, 250, 20])), ch('VP8 ', kolor)));   // filtr poziomy (1), bez kompresji
  assert.deepEqual([...wynik.alfa], [10, 15, 4, 24], 'odfiltrowanie: lewy / górny brzeg / reszta');
});
