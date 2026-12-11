/* BLIZNA 589 (11.12.2026): Jedzenie, ostatnie kółka i kafle grup (po zdjęciach jedzenia z 588).
   1) karta Paliwa i karta Tydzień startowy bez emblematu paliwo-*.webp, tekst na pełną szerokość;
   2) Tydzień: okrągłe zdjęcie 40 px z baner-<typ>.webp, object-fit cover, object-position na prawą stronę kadru;
   3) biblioteka: kafle grup 3:2 w siatce 2 kolumn, nazwa z liczbą na gradiencie u dołu;
   4) miniatura w listach 52 px: zdjęcie przepisu na wierzchu, grafika grupy tylko jako zapas, wszystko wyśrodkowane;
   5) paliwo-*.webp wyszły z repo, nic się do nich nie odwołuje (grafikaPaliwa usunięta z modułu). */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const R = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8').replace(/\r\n/g, '\n');
const NUT = R('nutrition.html'), MOD = R('js', 'jedzenie-paliwo.mjs');
const wytnij = (t, od, doPrzed) => { const i = t.indexOf(od), j = t.indexOf(doPrzed, i + od.length); assert.ok(i >= 0 && j > i, 'wycinek: ' + od); return t.slice(i, j); };

test('(1) karta Paliwa i Tydzień startowy: bez emblematu, tekst na pełną szerokość', () => {
  const start = wytnij(NUT, 'function odswiezStart() {', 'function odswiezPaliwo() {'), paliwo = wytnij(NUT, 'function odswiezPaliwo() {', "el.classList.remove('paliwo-szkielet')");
  for (const k of [start, paliwo]) assert.doesNotMatch(k, /<img|grafika|paliwo-grafika|\.webp/);
  assert.match(start, /el\.innerHTML = '<div class="paliwo-nazwa" data-kategoria="przed-startem">/);
  assert.match(paliwo, /el\.innerHTML = '<div class="paliwo-nazwa" data-kategoria="' \+ escapeHtml\(p\.kategoria\)/);
  assert.doesNotMatch(NUT, /paliwo-grafika/);
  assert.match(NUT, /\.paliwo-tekst \{ flex: 1; min-width: 0;/);
});

test('(2) Tydzień: okrągłe zdjęcie 40 px z baner-<typ>.webp, kadr na danie (prawa strona)', () => {
  const t = wytnij(NUT, 'function tydzienRysuj() {', 'function tydzienPrzelacz');
  assert.match(t, /graf = M\.banerPaliwa\(d\.emblemat \|\| d\.kategoria\)/); assert.doesNotMatch(t, /grafikaPaliwa|paliwo-[a-z-]+\.webp/);
  assert.match(t, /<img class="tyd-emblemat" src="' \+ escapeHtml\(graf\) \+ '" alt="" width="40" height="40" loading="lazy" decoding="async">/);
  const reg = NUT.match(/\.tyd-emblemat \{[^}]*\}/)[0];
  assert.match(reg, /width: 40px; height: 40px; border-radius: 50%; object-fit: cover; object-position: right center;/);
  for (const k of ['brak-planu', 'dlugi', 'jakosci', 'lekki', 'przed-startem', 'start', 'wolny']) assert.ok(fs.existsSync(path.join(ROOT, 'assets/ui/jedzenie/baner-' + k + '.webp')), 'baner: ' + k);
});

test('(3) biblioteka: kafle grup 3:2 w dwóch kolumnach, nazwa z liczbą na gradiencie u dołu', () => {
  assert.match(NUT, /\.bib-grupy \{ display:grid; grid-template-columns:1fr 1fr;/);
  const g = NUT.match(/^\.bib-grupa \{[^}]*\}/m)[0];
  assert.match(g, /aspect-ratio:3\/2/); assert.doesNotMatch(g, /height:92px/); assert.match(g, /justify-content:flex-end/);
  assert.match(NUT, /\.bib-grupa::before \{ background:linear-gradient\(0deg, rgba\(0,0,0,0\.78\), rgba\(0,0,0,0\) 62%\); \}/);
  assert.match(NUT, /\.bib-kafel::before, \.bib-grupa::before \{ content:''; position:absolute; inset:0; z-index:-1;/);
  assert.match(NUT, /<span class="bib-grupa-nazwa">' \+ escapeHtml\(M\.nazwaGrupy\(k\)\) \+ '<\/span><span class="bib-grupa-licz">' \+ n \+ '<\/span>/);
  assert.doesNotMatch(NUT.match(/\.bib-grupa-licz \{[^}]*\}/)[0], /Mono/);
});

test('(4) miniatura 52 px: zdjęcie przepisu na wierzchu, zapas to ciemna karta (od 602 bez grafiki grupy), wyśrodkowane', () => {
  assert.match(NUT, /\.przepis-miniatura \{ flex:0 0 52px; height:52px;/);
  assert.match(NUT, /\.zdj-img \{ position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position:center; \}/);
  const w = wytnij(NUT, 'function _przepisyWiersz(x) {', 'function _przepisyKarta');
  assert.match(w, /<span class="przepis-miniatura zdj-ramka zdj-zapas"' \+ _przepisyZdjData\(x\) \+ '>' \+ _przepisyZdjPub\(x\) \+ '<\/span>/);
  assert.match(NUT, /\.zdj-ramka \{ position:relative; overflow:hidden; \}/);
  assert.match(NUT, /\.gr-sniadania, [^{]*\{ background-color:var\(--st-karta2\); background-size:cover; background-position:center;/);
});

test('(5) paliwo-*.webp wyszły z repo i nic się do nich nie odwołuje', () => {
  const lista = fs.readdirSync(path.join(ROOT, 'assets/ui/jedzenie'));
  assert.deepEqual(lista.filter((f) => /^paliwo-/.test(f)), []);
  assert.doesNotMatch(MOD, /grafikaPaliwa|paliwo-"|paliwo-</);
  const pliki = []; const idz = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (['node_modules', '.git', 'tests'].includes(e.name)) continue; const p = path.join(d, e.name); if (e.isDirectory()) idz(p); else if (/\.(html|js|mjs|css|json|ts|toml|yml)$/.test(e.name) && fs.statSync(p).size < 6e6) pliki.push(p); } };
  idz(ROOT);
  const trafienia = pliki.filter((p) => /assets\/ui\/jedzenie\/paliwo-|["']paliwo-(brak-planu|dlugi|jakosci|lekki|przed-startem|start|wolny)\.webp/.test(fs.readFileSync(p, 'utf8')));
  assert.deepEqual(trafienia.map((p) => path.relative(ROOT, p)), []);
});
