/* BLIZNA 588 (11.12.2026): zdjęcia Jedzenia w stylu „ciemna fotografia jedzenia” zastąpiły grafiki z kółkami (emblematami) pod TYMI SAMYMI nazwami:
   assets/ui/jedzenie/baner-<typ>.webp (7, 1200x525, max 70 KB) i grupa-<nazwa>.webp (9, 720x480, max 45 KB). Test: pliki istnieją, mają wymiary i mieszczą się w limitach,
   nie ma nowych ani brakujących nazw, sw.js ich nie prekacheuje (bez zmian w sw.js i nutrition.html). */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const KAT = path.join(__dirname, '..', 'assets/ui/jedzenie');
const BANERY = ['brak-planu', 'dlugi', 'jakosci', 'lekki', 'przed-startem', 'start', 'wolny'];
const GRUPY = ['biblioteka', 'kolacje', 'obiady', 'od-trenerow', 'po-treningu', 'przed-treningiem', 'przekaski', 'slodkie', 'sniadania'];

function wymiaryWebp(b) {
  assert.equal(b.toString('latin1', 0, 4), 'RIFF');
  assert.equal(b.toString('latin1', 8, 12), 'WEBP');
  const t = b.toString('latin1', 12, 16);
  if (t === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (t === 'VP8L') { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; }
  if (t === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  throw new Error('nieznany kontener webp: ' + t);
}

test('banery dnia: 7 plików baner-<typ>.webp, 1200x525, najwyżej 70 KB', () => {
  for (const k of BANERY) {
    const p = path.join(KAT, `baner-${k}.webp`);
    assert.ok(fs.existsSync(p), `brak ${k}`);
    const b = fs.readFileSync(p);
    assert.deepEqual(wymiaryWebp(b), [1200, 525], `wymiary baner-${k}`);
    assert.ok(b.length <= 70 * 1024, `baner-${k}: ${b.length} B ponad 70 KB`);
    assert.ok(b.length > 10 * 1024, `baner-${k} podejrzanie mały`);
  }
});

test('kafle grup: 9 plików grupa-<nazwa>.webp, 720x480, najwyżej 45 KB', () => {
  for (const k of GRUPY) {
    const p = path.join(KAT, `grupa-${k}.webp`);
    assert.ok(fs.existsSync(p), `brak ${k}`);
    const b = fs.readFileSync(p);
    assert.deepEqual(wymiaryWebp(b), [720, 480], `wymiary grupa-${k}`);
    assert.ok(b.length <= 45 * 1024, `grupa-${k}: ${b.length} B ponad 45 KB`);
    assert.ok(b.length > 10 * 1024, `grupa-${k} podejrzanie mały`);
  }
});

test('zbiór nazw bez zmian: baner-* i grupa-* dokładnie 7 i 9 (nic nowego, nic nie brakuje)', () => {
  const lista = fs.readdirSync(KAT);
  assert.deepEqual(lista.filter((f) => f.startsWith('baner-')).sort(), BANERY.map((k) => `baner-${k}.webp`).sort());
  assert.deepEqual(lista.filter((f) => f.startsWith('grupa-')).sort(), GRUPY.map((k) => `grupa-${k}.webp`).sort());
});

test('sw.js nie prekacheuje zdjęć Jedzenia (bez precache, bez zmian w sw.js)', () => {
  const sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
  assert.ok(!/assets\/ui\/jedzenie\/(baner|grupa)-/.test(sw));
});

/* SHA-256 starych plików z kółkami (przeniesione do jedzeniegrafikistare-emblematy poza repo): żaden nie może wrócić pod tą nazwą */
const STARE = {
  'baner-brak-planu.webp': '38932f41880dd5281096cdfc2d876c8c442202f8e066885e96eb51e370099b76',
  'baner-dlugi.webp': '224de055eeec1a3707f2d262276c63cfae8edd71df411b3154c4dbd31de3bcf1',
  'baner-jakosci.webp': '6622b7f002f4ce58d7925504ea43c461f59bcd16018dba64541684fd1ac0d483',
  'baner-lekki.webp': 'e50ac8a8b2fd625645ca39830ed5e8df2d2be44f16c3e9259db64f8a0621e353',
  'baner-przed-startem.webp': '6b26f8fe614094dc594243d551b000b770a62139e0c4edb1557e69e8fd532b02',
  'baner-start.webp': 'e54cea285d3ae62bbcb4953cdce1bc9bb2bf262c3208e6776315a0bb2e78d95c',
  'baner-wolny.webp': '31251e1987226feb9d75c50201d8e7dd38d2c355d44003d804fe5abe08bbe85a',
  'grupa-biblioteka.webp': '4a193345f27f82648e908ab51ab2db78fdfa7dbba35066e4429bff794c730f43',
  'grupa-kolacje.webp': '2fc26b68d26cece67c28dfc998d1486c3accf17d84eee38db327e472532ebc7f',
  'grupa-obiady.webp': '6170e3fe955c7413b35389edf53ee1cf84f80b19875d33d1a1cc99219821ca20',
  'grupa-od-trenerow.webp': 'dcf592c4180bf5fd330950102c4e09de3ab0d8308fa8b04d25f83bb633a2e1d3',
  'grupa-po-treningu.webp': '699d71b1a4c9f1dcc84584c903b1f09878727217e25a880a8d2c235aa2b3509e',
  'grupa-przed-treningiem.webp': '030328d25f30c452ddb10572d49b3c82ceca4fe79d02bc84c9dce229faff0bf5',
  'grupa-przekaski.webp': '81d69b5cbbce41927cc5ecbcef50b526db80ec35ec05b840fb0d9ae8b5cfb04a',
  'grupa-slodkie.webp': '36b761ae8f8db0d80c5a1179b2bca276e3daf3f0b1a294aad5b47ab41d2f0126',
  'grupa-sniadania.webp': '7f9a780595171635408e9fd0d245ae7671e7b3980c57c41f2fe73ecec1a4ecc5',
};
test('żaden plik nie jest już starą grafiką z kółkiem (SHA-256)', () => {
  const crypto = require('node:crypto');
  for (const [n, h] of Object.entries(STARE)) {
    const d = crypto.createHash('sha256').update(fs.readFileSync(path.join(KAT, n))).digest('hex');
    assert.notEqual(d, h, n + ' to nadal stara grafika');
  }
});
