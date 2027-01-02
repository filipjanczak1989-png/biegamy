// Opcjonalny start demonstratora z wagami zweryfikowanymi przed włączeniem kamery.
const { createServer } = require('node:http');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');

// Odciski publicznego wydania MultiPose Lightning 1. Zmiana wydania wymaga przeglądu.
const sumy = {
  'model.json': '7D1875FC5508A0E094DE7F4C6A9AB8037680FDE8F1C8780DA9B09D966983AE7A',
  'group1-shard1of3.bin': '67B47C89FDEC3307E0523E7E9854EA762E7E8F332C71E7A255D94EFF96B37F7C',
  'group1-shard2of3.bin': '44E8BCD60443BE39F69C53242324BDF1EF7E19A934816097E00F05792C71BAA5',
  'group1-shard3of3.bin': 'BEBBEADC125F787F07948865C88D1A998D9F3FC1F67E1ECAA7E76F8E5FDF8BF0',
};
function pobierz(plik) {
  const adres = 'https://tfhub.dev/google/tfjs-model/movenet/multipose/lightning/1/';
  return execFileSync(process.platform === 'win32' ? 'curl.exe' : 'curl', ['-q', '-fsSL', '--proto', '=https', '--max-time', '90',
    '--retry', '2', adres + plik + '?tfjs-format=file'], { maxBuffer: 5000000 });
}
function przygotuj(czytaj = pobierz) {
  const wagi = new Map();
  for (const [plik, suma] of Object.entries(sumy)) {
    const dane = czytaj(plik);
    if (createHash('sha256').update(dane).digest('hex').toUpperCase() !== suma) {
      throw Error('Nieznana wersja wag.');
    }
    wagi.set('/czeslaw-next/studio/wagi/' + plik, dane);
  }
  return wagi;
}

const pliki = new Set(['/css/czeslaw-demo.css']);
for (const [katalog, lista] of Object.entries({
  studio: 'adapter.mjs bramka.mjs detektor.js index.html kamera.mjs panel.mjs seria.mjs stanowisko.mjs studio.css zasoby.mjs',
  alive: 'alive.css alive.js',
  core: 'rdzen.mjs reguly.mjs odtwarzacz.mjs',
  vision: 'poza.js js/czeslaw-kamera.mjs',
  run: 'bieg.mjs symulator.mjs',
  voice: 'glos.mjs',
})) {
  for (const plik of lista.split(' ')) pliki.add('/czeslaw-next/' + katalog + '/' + plik);
}
function serwer(wagi) {
  return createServer((req, res) => {
    let plik = req.url.split('?')[0];
    if (plik === '/czeslaw-next/studio/') plik += 'index.html';
    if (req.method !== 'GET' || req.headers.host !== '127.0.0.1:' + req.socket.localPort ||
        !(pliki.has(plik) || wagi.has(plik))) {
      res.writeHead(404);
      res.end();
      return;
    }
    const typy = { json: 'application/json', bin: 'application/octet-stream',
      html: 'text/html', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript' };
    const typ = typy[plik.split('.').at(-1)];
    const dane = wagi.get(plik) ?? readFileSync(resolve(__dirname, '../..', plik.slice(1)));
    res.writeHead(200, { 'Content-Type': typ, 'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' });
    res.end(dane);
  });
}
module.exports = { przygotuj, serwer };
if (require.main === module) {
  console.log('Pobieram i sprawdzam wagi przed startem. Może to potrwać kilka minut.');
  try {
    serwer(przygotuj()).listen(8080, '127.0.0.1', () => {
      console.log('http://127.0.0.1:8080/czeslaw-next/studio/?diag=1&wagi=lokalne');
    });
  } catch {
    console.error('Nie można potwierdzić wag. Sprawdź curl i dostęp do TF Hub.');
    process.exitCode = 1;
  }
}
