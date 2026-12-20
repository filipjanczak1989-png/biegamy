const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { serwer, przygotuj } = require('../studio/proba.cjs');

// Tylko lokalna próba. Zmieniamy import adaptera w odpowiedzi HTTP w pamięci.
function uruchom(wagi = przygotuj()) {
  const katalog = '/czeslaw-next/studio/';
  const plik = (f) => readFileSync(join(__dirname, f), 'utf8');
  const panel = plik('../studio/panel.mjs');
  if (!panel.includes("from './stanowisko.mjs'")) throw Error('Sprawdź wersję Studio.');
  wagi.set(katalog + 'panel.mjs', panel.replace("from './stanowisko.mjs'", "from './profil.mjs'"));
  for (const f of ['profil.mjs','szybki.js','proba.mjs']) wagi.set(katalog + f, plik(f));
  return serwer(wagi);
}
module.exports = { uruchom };
if (require.main === module) {
  uruchom().listen(8080, '127.0.0.1', () =>
    console.log('http://127.0.0.1:8080/czeslaw-next/studio/?diag=1&wagi=lokalne&profil=lekki'));
}
