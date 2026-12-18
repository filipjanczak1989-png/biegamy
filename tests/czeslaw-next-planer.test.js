const test = require('node:test');
const assert = require('node:assert/strict');
let planuj, obwiednie;
test.before(async () => {
  ({ planuj, obwiednie } = await import('../czeslaw-next/planer/planer.mjs'));
  await import('../czeslaw-next/vision/js/czeslaw-kamera.mjs');
  await import('../czeslaw-next/vision/poza.js');
});
const dane = { wzrost: 1.8, poziom: 75 };
const blisko = (x, y) => assert.ok(Math.abs(x - y) < 1e-8, x + ' i ' + y);
test('wszystkie widoki Vision, dwa ustawienia dla przysiadu', () => {
  const pola = obwiednie(1.8);
  assert.deepEqual(new Set(pola.map((p) => p.id)), new Set(Object.keys(globalThis.BM_NEXT_POZA.widoki)));
  assert.equal(new Set(pola.map((p) => p.klucz)).size, 12);
  assert.deepEqual(pola.filter((p) => p.id === 'przysiad').map((p) => p.widok), ['Bokiem', 'Przodem']);
  assert.equal(planuj(dane).widoki.length, 12);
});

test('sześcian, pole 90 stopni, zapas ze wszystkich stron', () => {
  const klucz = 'deska/Bokiem';
  const wejscie = { ...dane, klucz, poziom: 90, pion: 90, pomiary: { [klucz]: [2, 2, 2] }, zapas: 0.2 };
  const p = planuj(wejscie);
  assert.equal(p.widoki.length, 1);
  blisko(p.os, 1);
  assert.ok(p.dystans >= 2.4 && p.dystans <= 2.41);
  blisko(p.szerokosc, 2.4);
  assert.ok(p.glebokosc >= p.dystans + 1.2 - 1e-8);
  assert.ok(planuj({ ...wejscie, kamera: 1.6 }).dystans >= 3);
});

test('12 brył razy 8 narożników w każdym ustawieniu i granica minimalnej odległości', () => {
  for (const wzrost of [1.32, 1.8, 2.05]) {
    for (const poziom of [46, 75, 96]) {
      for (const pion of [undefined, 43, 82]) {
        for (const kamera of [undefined, 1.45]) {
          const p = planuj({ wzrost, poziom, pion, kamera });
          const tx = Math.tan(poziom * Math.PI / 360);
          const ty = pion ? Math.tan(pion * Math.PI / 360) : tx * 0.75;
          const miesci = (x, y, z) => Math.abs(x) <= tx * z + 1e-9 && Math.abs(y - p.os) <= ty * z + 1e-9;
          let zaBlisko = false;
          for (const widok of p.widoki) {
            for (const x of [-1, 1]) for (const y of [-0.15, widok.wysokosc + 0.15]) for (const z of [-1, 1]) {
              const bok = x * (widok.szerokosc / 2 + 0.15);
              const glebia = p.dystans + z * (widok.glebokosc / 2 + 0.15);
              assert.ok(miesci(bok, y, glebia), widok.klucz);
              if (!miesci(bok, y, glebia - 0.01)) zaBlisko = true;
            }
          }
          assert.ok(zaBlisko);
        }
      }
    }
  }
});

test('wyliczenie pionu dla 4:3 i skali pikseli na dalszej krawędzi', () => {
  const p = planuj({ ...dane, poziom: 90 });
  blisko(p.ty, 0.75);
  blisko(p.pion, 73.73979529168804);
  blisko(p.tulowMin, p.glebokosc / 10);
  blisko(p.podudzieMin, p.glebokosc * 0.0375);
});

test('TV nad i pod osią, niemożliwy montaż, korekta sali', () => {
  const p = planuj({ ...dane, kamera: 1.42 });
  blisko(p.dolTV, 0.64);
  blisko(p.goraTV, 1.36);
  const pod = planuj({ ...dane, kamera: 0.6, montaz: 'pod' });
  blisko(pod.dolTV, 0.66);
  blisko(pod.goraTV, 1.38);
  assert.throws(() => planuj({ ...dane, kamera: 0.6 }));
  const szeroki = planuj({ ...dane, pomiary: { 'pompki/Bokiem': [5, 1, 1] } });
  assert.equal(szeroki.szerokosc, 5.3);
  assert.ok(szeroki.dystans > planuj(dane).dystans);
});
test('błędne pomiary i pola widzenia kończą obliczenia', () => {
  for (const zmiana of [{ poziom: 180 }, { pion: 0 }, { pion: NaN }, { wzrost: -1 }, { zapas: -1 },
    { montaz: 'obok' }, { pomiary: { inny: [1, 2, 3] } }, { pomiary: { 'deska/Bokiem': [1, 2, 0] } },
    { klucz: 'inny' }, { kamera: Infinity }]) assert.throws(() => planuj({ ...dane, ...zmiana }), RangeError);
});

test('niska kamera pod ekranem wymaga zapasu nad głową', () => {
  const klucz = 'wspiecia/Przodem';
  const p = planuj({
    ...dane, klucz, poziom: 90, pion: 90, kamera: 0.4, montaz: 'pod',
    zapas: 0.2, pomiary: { [klucz]: [1, 0.6, 2] },
  });
  assert.equal(p.widoki[0].ogranicza, 'góra');
  assert.ok(p.dystans >= 2.3 && p.dystans <= 2.31);
});
