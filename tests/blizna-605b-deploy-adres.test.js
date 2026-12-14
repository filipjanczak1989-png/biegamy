/* BLIZNA 605b (14.12.2026): supabase functions deploy --use-api czyta w kodzie każdą linię z "export" lub "import" i napisem w cudzysłowie
   jak ścieżkę importu. Stała `export const X = '/zawodnik.html?tab=social'` była więc brana za plik do wgrania i deploy send-push stawał
   ("failed to read file: open \zawodnik.html?tab=social"). Test pilnuje, żeby w kodzie funkcji żaden napis zaczynający się od / (adres strony)
   nie stał w linii z export lub import, oraz żeby adres pusha działał dokładnie jak przedtem. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const KORZEN = path.join(__dirname, '..');
const FUNKCJE = path.join(KORZEN, 'supabase', 'functions');
const RX = /(?:import|export)\s+(?:{[^{}]+}|.*?)\s*(?:from)?\s*['"](.*?)['"]|import\(\s*['"](.*?)['"]\)/g;

function pliki(dir) {
  const wynik = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) wynik.push(...pliki(p));
    else if (/\.(ts|mjs|js)$/.test(e.name)) wynik.push(p);
  }
  return wynik;
}

test('(1) żaden napis-adres (zaczyna się od /) nie stoi w linii z export lub import w kodzie funkcji', () => {
  const zle = [];
  for (const f of pliki(FUNKCJE)) {
    const s = fs.readFileSync(f, 'utf8').replace(/\r/g, '');
    for (const m of s.matchAll(RX)) {
      const p = m[1] || m[2];
      if (p && p.startsWith('/')) zle.push(path.relative(KORZEN, f).replace(/\\/g, '/') + ':' + (s.slice(0, m.index).split('\n').length) + ' → ' + p);
    }
  }
  assert.deepEqual(zle, [], 'CLI wziąłby to za plik do wgrania');
});

test('(2) względne importy w kodzie funkcji wskazują istniejące pliki', () => {
  const brak = [];
  for (const f of pliki(FUNKCJE)) {
    const s = fs.readFileSync(f, 'utf8').replace(/\r/g, '');
    for (const m of s.matchAll(/^\s*(?:import|export)\b[^'"\n]*\bfrom\s*['"](\.{1,2}\/[^'"]+)['"]/gm)) {
      if (!fs.existsSync(path.resolve(path.dirname(f), m[1]))) brak.push(path.relative(KORZEN, f) + ' → ' + m[1]);
    }
  }
  assert.deepEqual(brak, []);
});

test('(3) adres pusha komentarza działa jak przedtem', async () => {
  const m = await import(pathToFileURL(path.join(FUNKCJE, '_shared', 'push-komentarz.mjs')).href);
  assert.equal(m.ADRES_SPOLECZNOSC, '/zawodnik.html?tab=social');
  assert.equal(m.adresKomentarza(null), '/zawodnik.html?tab=social');
  const w = '11111111-1111-1111-1111-111111111111', k = '22222222-2222-2222-2222-222222222222';
  assert.equal(m.adresKomentarza('p:' + w + ':k:' + k), '/zawodnik.html?tab=social&wpis=' + w);
});

test('(4) stała w push-komentarz.mjs jest eksportowana listą, nie napisem w linii export', () => {
  const s = fs.readFileSync(path.join(FUNKCJE, '_shared', 'push-komentarz.mjs'), 'utf8');
  assert.match(s, /^export \{ ADRES as ADRES_SPOLECZNOSC \};$/m);
  assert.ok(!/^export const ADRES_SPOLECZNOSC/m.test(s));
});
