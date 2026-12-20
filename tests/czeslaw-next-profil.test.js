const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const katalog = path.resolve(__dirname, '../czeslaw-next/profil');
test('rozkład czasów, granica 250 ms, odrzucanie powtórek i brak danych', async () => {
  const { statystyki } = await import('../czeslaw-next/profil/profil.mjs');
  const s = statystyki();
  assert.equal(s.odczyt().p50, null);
  for (let i=1;i<=20;i++) s.dodaj(21-i, i===1 ? 251 : 250, i*200);
  assert.equal(s.dodaj(0,0,4000),false);
  assert.equal(s.dodaj(NaN,0,4200),false);
  assert.deepEqual(s.odczyt(), { n:20,p50:10,p95:19,wiek:250,odrzucone:1,blad:'',fps:5 });
  for (let i=21;i<=2000;i++) s.dodaj(i,300,i*200);
  assert.equal(s.odczyt().n,120);
  assert.equal(s.odczyt().p50,1940);
});
test('tryb jednoosobowy jest zamknięty w próbie syntetycznej', () => {
  const kod = f => fs.readFileSync(path.join(katalog,f),'utf8');
  assert.match(kod('szybki.js'), /opcje.test && opcje.single/);
  assert.doesNotMatch(kod('profil.mjs'), /single|test: true|fetch\(|localStorage/);
  assert.doesNotMatch(kod('proba.mjs'), /getUserMedia|navigator|video/);
  assert.match(kod('szybki.js'), /tensor\?\.dispose/);
  assert.match(kod('szybki.js'), /obraz\?\.close/);
});
