// Blizna #438 (1.12.2026) — D-B paczka 2: kadry zimy w stylu B i karta stylu ilustracji.
//
// Paczka 2 dała nagłówkowi Dziś sześć ilustracji B zamiast zdjęć (Nano Banana Pro, 21:9, wybór z planszy 12 wariantów, 15:14). O 15:45 Filip
// wrócił do zdjęć (blizna-443): stare kadry podobają mu się bardziej. Kadry B nie zostały skasowane: leżą w assets/ui/kadry-b/ jako zapas na
// inne miejsca, poza listą nagłówka, i nic ich nie pobiera. Ten plik pilnuje tego zapasu i karty stylu docs/styl-b-ilustracje.md
// (każda nowa grafika idzie z karty; trzy świadome wyjątki: Ulica, odznaki, kadr nagłówka Dziś = zdjęcia).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { czytaj, MODUL } = require('./_dzis-nowy-strona.js');

const KORZEN = path.join(__dirname, '..');
const ZAPAS = path.join(KORZEN, 'assets', 'ui', 'kadry-b');
const B_KADRY = ['zima-bieznia', 'zima-las', 'zima-zmierzch', 'zima-noc', 'zima-plucha', 'zima-snieg'];
function wymiaryWebp(b) {
  if (b.length < 30 || b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WEBP') return null;
  const r = b.toString('ascii', 12, 16);
  if (r === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (r === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (r === 'VP8L') { const n = b.readUInt32LE(21); return [1 + (n & 0x3fff), 1 + ((n >> 14) & 0x3fff)]; }
  return null;
}

test('(1) zapas kadrów B: sześć kadrów w dwóch rozmiarach 21:9, w limitach i lżej niż zdjęcia; nic więcej w katalogu', () => {
  assert.deepEqual(fs.readdirSync(ZAPAS).sort(), B_KADRY.flatMap((k) => [k + '-1280.webp', k + '-960.webp']).sort());
  for (const k of B_KADRY) for (const [w, h, cel] of [[960, 411, 36000], [1280, 549, 56000]]) {
    const b = fs.readFileSync(path.join(ZAPAS, k + '-' + w + '.webp'));
    assert.deepEqual(wymiaryWebp(b), [w, h], k + '-' + w); assert.ok(b.length > 5000 && b.length <= cel, k + '-' + w + ': ' + b.length + ' B');
  }
});

test('(2) zapas nie jest pobierany: ani lista nagłówka, ani kod modułu, ani strona, ani Service Worker; katalogu zdjęć „kadry-zdjecia” już nie ma', () => {
  const lista = JSON.parse(czytaj('assets/ui/dzis/kadry/kadry.json'));
  for (const k of B_KADRY) assert.ok(!lista.kadry.some((x) => x.id === k), k + ' na liście nagłówka');
  const kod = MODUL.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '') + czytaj('zawodnik.html') + czytaj('sw.js');
  assert.ok(!kod.includes('kadry-b'), 'katalog zapasu wskazany w kodzie');
  for (const k of B_KADRY) assert.ok(!kod.includes('"' + k + '"') && !kod.includes(k + '-960'), k + ' w kodzie');
  assert.ok(!fs.existsSync(path.join(KORZEN, 'assets', 'ui', 'dzis', 'kadry-zdjecia')), 'zdjęcia wróciły do katalogu kadrów, pusty katalog nie zostaje');
});

test('(3) karta stylu B: model, wzorzec, prompt, paleta (tabela = prompt), zakazy, proporcje i wagi, kontrola ramek, kontrast; bez sekretów', () => {
  const k = czytaj('docs/styl-b-ilustracje.md');
  for (const s of ['gemini-nano-banana-2.1', 'gemini-3-pro-image', 'GEMINI_API_KEY', 'rejestru kosztów']) assert.ok(k.includes(s), 'karta: ' + s);
  const PALETA = ['#0f0f13', '#e8561e', '#ff9060', '#f5f3ef', '#1e7f8a'];
  assert.deepEqual([...k.matchAll(/^\| [a-ząćęłńóśźż ]+ \| `(#[0-9a-f]{6})` \|/gm)].map((m) => m[1]), PALETA, 'tabela palety: dokładnie pięć kolorów stylu B');
  const prompty = [...k.matchAll(/^> .*$/gm)].map((m) => m[0]).join(' ');
  assert.deepEqual([...new Set(prompty.match(/#[0-9a-f]{6}/g))].sort(), PALETA.slice().sort(), 'prompt stylu używa tej samej palety co tabela');
  for (const s of ['No text, no letters, no numbers', 'no frame', 'never a child', 'COLOR OF THE ROUND PATCH']) assert.ok(k.includes(s), 'prompt: ' + s);
  for (const s of ['**kadr 21:9**', '**rodzaj treningu**', '**ilustracja stanu**', '**skrót**', '**pejzaż pasa**', '960×411 i 1280×549', '96 i 144', '50 kB / 80 kB'])
    assert.ok(k.includes(s), 'tabela rodzajów: ' + s);
  assert.match(k, /Ramka narysowana przez model:[\s\S]*20 px[\s\S]*zapasem 10 px/); assert.match(k, /Czarny pas:/); assert.match(k, /Kontrast[\s\S]*4,5:1[\s\S]*3:1/);
  /* wiersz „pejzaż pasa” = pasy okna 2 (S-B5): wymiary z karty muszą zgadzać się z plikiem, który karta podaje jako przykład */
  const pas = /^\| \*\*pejzaż pasa\*\*[^\n]*\| (\d+):(\d+) \| (\d+)×(\d+) i (\d+)×(\d+) \|[^\n]*`(assets\/[^`]+\.webp)`/m.exec(k);
  assert.ok(pas, 'wiersz pejzażu pasa: proporcje, dwa rozmiary, przykładowy plik');
  const [, pw, ph, w1, h1, w2, h2, plik] = pas.map((x, i) => (i && i < 7 ? Number(x) : x));
  assert.ok(Math.abs(w1 / h1 - pw / ph) < 0.02 && Math.abs(w2 / h2 - pw / ph) < 0.02, 'rozmiary zgodne z proporcjami ' + pw + ':' + ph);
  assert.deepEqual(wymiaryWebp(fs.readFileSync(path.join(KORZEN, plik))), plik.endsWith('-' + w2 + '.webp') ? [w2, h2] : [w1, h1], 'przykładowy plik ma wymiary z karty: ' + plik);
  assert.doesNotMatch(k, /AIza[0-9A-Za-z_-]{20,}|sk-[A-Za-z0-9]{20,}|@[a-z0-9-]+\.[a-z]{2,}/i, 'żadnego klucza ani adresu e-mail');
  const sciezki = [...k.matchAll(/`((?:js|assets|docs|tests|LICENSES)\/[^`<>…*]+?)\/?`/g)].map((m) => m[1]);
  assert.ok(sciezki.includes('assets/ui/kadry-b') && sciezki.includes('assets/ui/dzis/kadry'), 'karta wskazuje zapas i katalog nagłówka');
  for (const p of sciezki) assert.ok(fs.existsSync(path.join(KORZEN, p)), 'karta wskazuje nieistniejącą ścieżkę: ' + p);
});

test('(4) trzy świadome wyjątki od stylu B: Ulica, odznaki i kadr nagłówka Dziś (zdjęcia, decyzja 1.12 15:45); kadry B jako zapas', () => {
  const k = czytaj('docs/styl-b-ilustracje.md'), w = k.slice(k.indexOf('## 9.'));
  assert.ok(k.indexOf('## 9.') > 0, 'rozdział wyjątków');
  assert.match(w, /\*\*Ulica\*\*[\s\S]*Nie przerabiamy jej\s+na styl B/);
  assert.match(w, /\*\*Odznaki\*\*[\s\S]*Nie przerabiamy na styl B/);
  assert.match(w, /\*\*Kadr nagłówka Dziś\*\*[\s\S]*zdjęcia, nie styl B[\s\S]*15:45[\s\S]*`assets\/ui\/kadry-b\/` jako zapas/);
  assert.match(k, /\*\*zapasem\*\*\s+w `assets\/ui\/kadry-b\/`/, 'wstęp karty mówi, gdzie są kadry B');
});

test('(5) rozdział „kadr nagłówka = zdjęcie” (dopisek Filipa 1.12 15:53): model, wzorzec ze zdjęć, prompt z zakazami i kompozycją, zasady nazw, wag i kontrastu', () => {
  const k = czytaj('docs/styl-b-ilustracje.md'), i = k.indexOf('## 10. Kadr nagłówka = zdjęcie');
  assert.ok(i > k.indexOf('## 9.'), 'rozdział 10 po wyjątkach'); const r = k.slice(i);
  assert.ok(r.includes('`gemini-3-pro-image`') && r.includes('21:9') && r.includes('arkusz 2×2 z czterech obecnych zdjęć'), 'model, proporcje, wzorzec ze zdjęć');
  const p = [...r.matchAll(/^> .*$/gm)].map((m) => m[0].slice(2)).join(' ');
  for (const s of ['Documentary winter photograph', 'face not recognizable', 'Never a child', 'No text, no letters, no numbers', 'no logos', 'no frame', 'slightly right of center', 'bottom 30 percent is calm and fairly dark'])
    assert.ok(p.includes(s), 'prompt zdjęcia: ' + s);
  assert.doesNotMatch(p, /#[0-9a-f]{6}|risograph|round patch/i, 'prompt zdjęcia nie miesza się ze stylem B');
  for (const s of ['960×411 i 1280×549', '50 / 80 kB', 'każdy kanał ≤ 96', 'data ≥ 4,5:1', 'w polu `kontrast`', 'nie mogą powtarzać starych adresów', 'wybiera Filip'])
    assert.ok(r.includes(s), 'zasada: ' + s);
});
