/* BLIZNA 596 (11.12.2026): Profil na klockach wzornika (css/styl-biegamy.css): kolory z tokenów --st-* i 4 statusów, DM Sans/Bebas zamiast DM Mono, ikony z zestawu zamiast emoji,
   5 confirm na js/dialogi.js. Funkcje bez zmian. Test pilnuje stanu docelowego profil.html i css/profil.css (ikony spoza zestawu wspólnego); wspólnych arkuszy ani zawodnik.html/kalendarz.html nie dotyka. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const czytaj = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const P = czytaj('profil.html');
const bezKomentarzy = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/(^|[\s;])\/\/[^\n]*/g, '$1');
const PK = bezKomentarzy(P);

test('okienka: zero natywnych alert/confirm/prompt, 4 × await potwierdz (niebezpieczne) i arkusz odłączenia intervals.icu, dialogi.js po sb.js, wszystkie skrypty inline kompilują się', () => {
  assert.equal((PK.match(/(^|[^A-Za-z0-9_.$])(alert|confirm|prompt)\(/g) || []).length, 0);
  /* 627a: piąte potwierdzenie („Odłączyć intervals.icu? Zaimportowane treningi pozostaną.”) zastąpił arkusz #icuodl-overlay. Odłączenie robi
     teraz serwer (intervals-odlacz), a okno pyta też, czy usunąć pobrane dane o zdrowiu (decyzja 17.12); potwierdz z dialogi.js nie ma pola
     wyboru. Arkusz trzyma to, co dawało potwierdzenie: przycisk w profilu tylko otwiera okno, skutek daje dopiero czerwone „Odłącz” w arkuszu,
     „Anuluj” i tło zamykają bez skutku. */
  assert.equal((PK.match(/await potwierdz\(/g) || []).length, 4);
  assert.equal((PK.match(/niebezpieczne: true/g) || []).length, 4);
  /* na surowym P, nie na PK: bezKomentarzy bierze „/*” z HTML (np. accept="image/*") za początek komentarza i połyka kawałek strony z arkuszem */
  const a = P.indexOf('function disconnectIntervals() {'), b = P.indexOf('function zamknijOdlaczenieIntervals() {');
  assert.ok(a > 0 && b > a, 'brak disconnectIntervals albo zamknijOdlaczenieIntervals');
  const otwarcie = P.slice(a, b);
  assert.doesNotMatch(otwarcie, /fetch\(|\.delete\(|\.update\(|intervals-odlacz|potwierdzOdlaczenieIntervals/, 'przycisk w profilu tylko otwiera arkusz');
  assert.match(otwarcie, /document\.getElementById\('icuodl-overlay'\)\.classList\.add\('open'\);/);
  assert.equal((P.match(/potwierdzOdlaczenieIntervals\(/g) || []).length, 2, 'skutek tylko z przycisku w arkuszu (definicja i onclick)');
  assert.match(P, /<button id="icuodl-go" onclick="potwierdzOdlaczenieIntervals\(\)"\n\s*style="width:100%;background:var\(--st-blad\);/);
  assert.match(P, /<button class="sheet-cancel" onclick="zamknijOdlaczenieIntervals\(\)">Anuluj<\/button>/);
  assert.match(P, /<div class="add-overlay" id="icuodl-overlay" onclick="if \(event\.target === this\) zamknijOdlaczenieIntervals\(\)">/);
  const c = P.indexOf('async function potwierdzOdlaczenieIntervals() {'), d = P.indexOf('async function pokazProsbeOAuth(');
  assert.ok(c > 0 && d > c, 'brak potwierdzOdlaczenieIntervals albo pokazProsbeOAuth');
  assert.match(P.slice(c, d), /fetch\(window\.SB_FN_URL \+ '\/intervals-odlacz'/);
  assert.equal((P.match(/\/intervals-odlacz/g) || []).length, 1, 'serwer wołany tylko z potwierdzOdlaczenieIntervals');
  assert.doesNotMatch(P, /invoke\(\s*['"]intervals-odlacz/);
  assert.ok(P.indexOf('<script src="js/dialogi.js">') > P.indexOf('<script src="sb.js">'));
  const bloki = [...P.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).filter((s) => s.trim());
  assert.ok(bloki.length >= 3);
  bloki.forEach((kod, i) => assert.doesNotThrow(() => new vm.Script(kod), 'blok ' + i));
});

test('pismo: ani śladu DM Mono, Intera ani linku do Google Fonts; tabular-nums zastępuje równe cyfry czcionki maszynowej', () => {
  assert.ok(!/DM Mono|monospace/.test(PK), 'DM Mono / monospace');
  assert.ok(!/\bInter\b/.test(PK.replace(/Interwa/g, '')), 'Inter');
  assert.ok(!/fonts\.googleapis|fonts\.gstatic/.test(P));
  assert.ok(P.includes('html,body{font-variant-numeric:tabular-nums;'));
  const rodziny = new Set([...PK.matchAll(/font-family\s*:\s*([^;}"]+)/g)].map((m) => m[1].trim().split(',')[0].replace(/['"]/g, '')));
  assert.deepEqual([...rodziny].sort(), ['Bebas Neue', 'DM Sans']);
});

test('ikony: zero emoji w interfejsie (kod i teksty poza komentarzami); każda użyta ikona ik-* istnieje w styl-biegamy.css albo css/profil.css', () => {
  const emoji = [...PK.matchAll(/\p{Extended_Pictographic}️?/gu)].map((m) => m[0]);
  assert.deepEqual(emoji, [], 'emoji w interfejsie: ' + emoji.join(' '));
  const wspolne = czytaj('css/styl-biegamy.css'), swoje = czytaj('css/profil.css');
  const maSie = (n) => new RegExp('\\.ik-' + n.replace(/-/g, '\\-') + '\\s*\\{').test(wspolne + swoje);
  const uzyte = new Set([...P.matchAll(/\bik-([a-z-]+)/g)].map((m) => m[1]));
  for (const m of P.matchAll(/ikHtml\('([a-z-]+)'\)/g)) uzyte.add(m[1]);
  for (const m of P.matchAll(/icon: '([a-z-]+)'/g)) uzyte.add(m[1]);
  assert.ok(uzyte.size >= 15, 'użytych ikon: ' + uzyte.size);
  for (const n of uzyte) assert.ok(maSie(n), 'brak ikony ik-' + n);
  assert.match(P, /function ikHtml\(n\) \{ return '<span class="ik ik-' \+ n \+ '" aria-hidden="true"><\/span>'; \}/);
});

test('css/profil.css: tylko definicje ikon .ik-*, bez nadpisywania klas wspólnych; arkusze podpięte po theme.css', () => {
  const css = bezKomentarzy(czytaj('css/profil.css'));
  const reguly = css.split('}').map((s) => s.trim()).filter(Boolean);
  assert.ok(reguly.length >= 14);
  for (const r of reguly) assert.match(r, /^\.ik-[a-z-]+ \{ --ik: url\("data:image\/svg\+xml,[^"]+"\); ?$/, r.slice(0, 40));
  const ik = P.indexOf('<link rel="stylesheet" href="theme.css">');
  assert.ok(ik > 0 && P.indexOf('<link rel="stylesheet" href="css/styl-biegamy.css">') > ik && P.indexOf('<link rel="stylesheet" href="css/profil.css">') > P.indexOf('css/styl-biegamy.css'));
});

test('kolory: aliasy theme.css (--accent, --muted, --border, --fg…) zastąpione tokenami --st-*; twarde hex i rgba tylko z krótkiej, uzasadnionej listy', () => {
  assert.equal((PK.match(/var\(--(muted|border|accent-rgb|accent2|accent|fg2|fg3|fg|card2|card|bg|green)(?![\w-])/g) || []).length, 0);
  assert.ok((PK.match(/var\(--st-/g) || []).length > 450);
  /* wyjątek 1: paleta rodzajów treningu (TRAIN_TYPE_COLORS, TC): kategorie, te same kolory w Planie i na Dziś, nie statusy */
  const bezPalety = PK.replace(/const TRAIN_TYPE_COLORS = \{[\s\S]*?\};/, '').replace(/var TC=\{[^}]*\};/, '').replace(/\|\|'#66636e'/, '');
  /* wyjątek 2: <meta name="theme-color"> (pasek przeglądarki, nie ma tokenów) i biały tekst na akcencie */
  const hex = [...bezPalety.matchAll(/(?<![\w&-])#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g)].map((m) => m[0].toLowerCase()).filter((h) => h !== '#07070a');
  assert.deepEqual([...new Set(hex)], ['#fff'], 'hex poza #fff i paletą rodzajów');
  /* wyjątek 3: biało-czarne nakładki i przyciemnienie zdjęć okładki (rgba 255/0/7,5,12/7,7,10) */
  const rgba = new Set([...PK.matchAll(/rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/g)].map((m) => m.slice(1, 4).join(',')));
  assert.deepEqual([...rgba].sort(), ['0,0,0', '255,255,255', '7,5,12', '7,7,10']);
  for (const [stary, nowy] of [['#e05050', '--st-blad'], ['#ff6060', '--st-blad'], ['#3db870', '--st-ok'], ['#5b8cff', '--st-info'], ['#ff7a45', '--st-akcent2']]) assert.ok(!bezPalety.includes(stary), stary + ' → ' + nowy);
});

test('ikony i okienka nie zmieniły zachowania: ikHtml w opisach przełączników prywatności, trener i odznaki idą przez nazwy ze stałych', () => {
  assert.match(P, /ikHtml\('swiat'\) \+ ' Profil publiczny — kliknij aby ukryć'/);
  assert.match(P, /ikHtml\('klodka'\) \+ ' Profil prywatny — kliknij aby upublicznić'/);
  /* blizna-609: trener to zdjęcie z bazy (coaches.avatar_url), nie nazwa ikony ze stałej */
  assert.match(P, /iconEl\.innerHTML = zdjecieTrenera\(c, 40\);/);
  assert.match(P, /<span class="badge-icon">\$\{ikHtml\(b\.icon\)\}<\/span>/);
  assert.match(P, /_mi\.innerHTML = _c \? ikHtml\('pinezka'\) \+ ' ' \+ escHtml\(_c\) : ''/, 'miasto z bazy przez escHtml');
  assert.match(P, /showToast\('Jesteście znajomymi!'\)/);
});
