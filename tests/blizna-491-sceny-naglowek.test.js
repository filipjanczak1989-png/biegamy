/* BLIZNA 491 (Filip 3.12 15:45, paczka SCENY): nagłówek ekranu dnia (kalendarz.html #ds-hero) pokazuje scenę z katalogu js/sceny-katalog.js zamiast
   zdjęcia AI pory roku (_heroUrl, biegaczka na mrozie na krótko). Pora roku z daty treningu (XII–II zima, III–V wiosna, VI–VIII lato, IX–XI jesień);
   zimą typ z własną sceną (easy, long, race, speed) bierze ją; reszta: scena z puli pory roku, stała dla dnia, inna w sąsiednie dni. srcset 480/714,
   wymiary stałe (zero CLS). Lista scen w jednym miejscu. Mały znak trasy przy km w listach bez zmian (decyzja 2.12). */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const KAT_JS = czytaj('js/sceny-katalog.js'), KAL = czytaj('kalendarz.html'), SW = czytaj('sw.js');
function katalog(okno = {}) { const w = Object.assign({}, okno); vm.runInNewContext(KAT_JS, { window: w, Date, Math }); return w.BM_SCENY; }
const S = katalog();
const DIR = path.join(KORZEN, 'assets', 'ui', 'sceny');
function wymiary(b) {
  if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WEBP') return null;
  const typ = b.toString('ascii', 12, 16);
  if (typ === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (typ === 'VP8L') { const x = b.readUInt32LE(21); return [1 + (x & 0x3fff), 1 + ((x >> 14) & 0x3fff)]; }
  if (typ === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  return null;
}
const dzien = (y, m, d) => y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
const kolejne = (od, ile) => { const t0 = Date.UTC(+od.slice(0, 4), +od.slice(5, 7) - 1, +od.slice(8, 10)); return Array.from({ length: ile }, (_, i) => new Date(t0 + i * 864e5).toISOString().slice(0, 10)); };

test('(1) katalog = jedyna lista: 106 scen (blizna-503: zima 24, wiosna 23, lato 24, jesień 35), nazwy z prefiksem pory; każda pozycja ma OBA pliki (714 i 480) jako prawdziwe WebP; na dysku nic spoza listy', () => {
  const lista = S.lista();
  assert.equal(lista.length, 106); assert.equal(new Set(lista).size, 106, 'bez powtórek');
  const ILE = { zima: 24, wiosna: 23, lato: 24, jesien: 35 };
  for (const p of ['zima', 'wiosna', 'lato', 'jesien']) { assert.equal(S.SCENY[p].length, ILE[p], p); for (const n of S.SCENY[p]) assert.ok(n.startsWith(p + '-'), n); }
  for (const k of ['easy', 'long', 'race', 'speed']) assert.ok(S.SCENY.zima.includes('zima-' + k), 'zima-' + k);
  for (const n of lista) {
    for (const [plik, szer] of [[n + '.webp', 714], [n + '-480.webp', 480]]) {
      const p = path.join(DIR, plik); assert.ok(fs.existsSync(p), 'brak pliku ' + plik);
      const w = wymiary(fs.readFileSync(p)); assert.ok(w, 'nie WebP: ' + plik);
      assert.ok(Math.abs(w[0] - szer) <= 3, plik + ' szerokość ' + w[0]);
      assert.ok(Math.abs(w[0] / w[1] - 714 / 458) < 0.012, plik + ' proporcje ' + w.join('×'));
    }
  }
  const naDysku = fs.readdirSync(DIR);
  assert.deepEqual(naDysku.filter((f) => !lista.some((n) => f === n + '.webp' || f === n + '-480.webp')), [], 'pliki spoza katalogu');
  assert.equal(naDysku.length, 212);
  /* jedno miejsce: nazwy scen nie żyją w innych plikach strony */
  for (const f of ['kalendarz.html', 'zawodnik.html', 'sb.js', 'js/dzis-nowy.mjs']) assert.doesNotMatch(czytaj(f), /(zima|wiosna|lato|jesien)-(easy|long|race|speed|jezioro|schody|szlak)/, f);
});

test('(2) pora roku z daty treningu (miesiąc z napisu, bez strefy czasowej)', () => {
  const ocz = { 1: 'zima', 2: 'zima', 3: 'wiosna', 4: 'wiosna', 5: 'wiosna', 6: 'lato', 7: 'lato', 8: 'lato', 9: 'jesien', 10: 'jesien', 11: 'jesien', 12: 'zima' };
  for (let m = 1; m <= 12; m++) assert.equal(S.pora(dzien(2026, m, 15)), ocz[m], 'miesiąc ' + m);
  assert.equal(S.pora('2026-02-28'), 'zima'); assert.equal(S.pora('2026-03-01'), 'wiosna'); assert.equal(S.pora('2026-11-30'), 'jesien'); assert.equal(S.pora('2026-12-01'), 'zima');
  for (const zle of ['', null, undefined, '2026-13-01', '2026-00-10', '3.12.2026', 'x']) { assert.equal(S.pora(zle), null, String(zle)); assert.equal(S.wybierz(zle, 'Spokojny'), null); }
  for (const d of ['2026-03-01', '2026-06-01', '2026-09-01', '2026-12-01']) assert.ok(S.wybierz(d, '').nazwa.startsWith(S.pora(d) + '-'), d);
});

test('(3) zimą typ z własną sceną bierze ją (easy, long, race, speed); poza zimą i dla innych typów: scena z puli pory roku', () => {
  const z = '2026-12-03';
  for (const [typ, sc] of [['Spokojny', 'zima-easy'], ['Bieg spokojny', 'zima-easy'], ['Regeneracja', 'zima-easy'], ['Wybieganie', 'zima-long'], ['Start', 'zima-race'],
    ['Interwały', 'zima-speed'], ['Tempo', 'zima-speed']]) assert.equal(S.wybierz(z, typ).nazwa, sc, typ);
  assert.equal(katalog({ jestStartem: (t) => t === 'Bieg z numerem' }).wybierz(z, 'Bieg z numerem').nazwa, 'zima-race', 'start po SSOT TYPY_STARTU (jestStartem), także typ spoza wzorców katalogu');
  assert.notEqual(S.wybierz(z, 'Bieg z numerem').nazwa, 'zima-race', 'bez jestStartem ten typ nie jest startem');
  const typowe = Object.values(S.ZIMA_TYP);
  for (const typ of ['Rower', 'Siłownia', 'Spacer', 'Pływanie', '', null, 'Zastępczy']) { const n = S.wybierz(z, typ).nazwa; assert.ok(n.startsWith('zima-') && !typowe.includes(n), typ + ' → ' + n); }
  assert.equal(S.pula('zima').length, 20, 'zimowa pula bez scen typów');
  for (const [d, typ] of [['2026-07-03', 'Wybieganie'], ['2026-04-10', 'Start'], ['2026-10-01', 'Interwały']]) { const n = S.wybierz(d, typ).nazwa; assert.ok(n.startsWith(S.pora(d) + '-'), d + ' ' + typ); assert.ok(!typowe.includes(n)); }
});

test('(4) wybór stały dla danej daty, sąsiednie dni różne; przez 2 lata każda scena puli się pojawia; obraz: srcset 480w/714w i wymiary 714×458', () => {
  const dni = kolejne('2025-12-01', 2 * 366);
  const raz = dni.map((d) => S.wybierz(d, 'Rower').nazwa), dwa = dni.map((d) => katalog().wybierz(d, 'Rower').nazwa);
  assert.deepEqual(raz, dwa, 'ten sam dzień = ta sama scena (świeży katalog, ta sama odpowiedź)');
  for (let i = 1; i < dni.length; i++) assert.notEqual(raz[i], raz[i - 1], 'sąsiednie dni: ' + dni[i - 1] + ' / ' + dni[i]);
  for (const p of ['zima', 'wiosna', 'lato', 'jesien']) for (const n of S.pula(p)) assert.ok(raz.includes(n), 'scena nigdy nie wybrana: ' + n);
  const o = S.wybierz('2026-08-14', '');
  assert.deepEqual(JSON.parse(JSON.stringify(o)), { nazwa: o.nazwa, src: 'assets/ui/sceny/' + o.nazwa + '.webp', srcset: 'assets/ui/sceny/' + o.nazwa + '-480.webp 480w, assets/ui/sceny/' + o.nazwa + '.webp 714w', szer: 714, wys: 458 });
  assert.doesNotMatch(KAT_JS.replace(/\/\*[\s\S]*?\*\//g, ''), /Math\.random|new Date\(\)|Date\.now/, 'bez losowania i bez „teraz” (kod bez komentarzy)');
});

test('(5) nagłówek ekranu dnia: <img> ze stałymi wymiarami (aspect-ratio 714/458, width/height), bez lazy (pierwszy ekran), scena z katalogu; kafle bez zmian', () => {
  assert.match(KAL, /<div id="ds-hero" style="position:relative;width:100%;aspect-ratio:714\/458;max-height:320px;overflow:hidden;flex-shrink:0;background:linear-gradient\(160deg,#0e0d14,#1a1828\);">\n    <img id="ds-hero-bg" alt="" width="714" height="458" sizes="100vw" decoding="async" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 40%;opacity:0;transition:opacity 0\.4s;">/);
  assert.doesNotMatch(KAL.slice(KAL.indexOf('<div id="ds-hero"'), KAL.indexOf('<!-- CONTENT -->')), /loading="lazy"/, 'nagłówek na pierwszym ekranie: bez lazy');
  const otw = KAL.slice(KAL.indexOf('function _openDayScreen('), KAL.indexOf('\nfunction _closeDayScreen('));
  assert.doesNotMatch(otw, /_heroUrl\(/, 'ekran dnia bez zdjęć AI'); assert.match(otw, /_dsScena\(heroImg, ds, raceGoal \? 'Start' : \(hasLog \? \(logs\[0\]\.training_type \|\| ''\) : \(hasPlan \? \(items\[0\]\.type \|\| ''\) : ''\)\), screens\[0\] \|\| ''\);/);
  assert.equal((KAL.match(/_heroUrl\(/g) || []).length, 2, 'zostaje definicja i tło kafli starego widoku miesiąca (poza zakresem)');
  assert.ok(KAL.includes('<script src="js/plan-zmiany.mjs"></script>\n<script src="js/sceny-katalog.js"></script>'), 'katalog przed skryptami strony, bez ?v=');
  assert.ok(SW.includes("'/js/sceny-katalog.js',"), 'katalog w cache SW (Plan offline)');
});

test('(6) _dsScena: scena z katalogu, ten sam plik bez czekania na load, błąd → zrzut z wpisu przez safeUrlAttr albo gradient', () => {
  const fn = KAL.slice(KAL.indexOf('function _dsScena('), KAL.indexOf('\nfunction _openDayScreen(')) + '\n';
  const img = () => ({ style: {}, dataset: {}, complete: false, naturalWidth: 0, removeAttribute(k) { delete this[k]; } });
  const okno = { BM_SCENY: S, safeUrlAttr: (u) => (/^https:\/\/x\.supabase\.co\//.test(u) ? u : '') };
  const run = (el, ds, typ, zapas, w = okno) => vm.runInNewContext(fn + '_dsScena(el, ds, typ, zapas);', { window: w, el, ds, typ, zapas });
  let e = img(); run(e, '2026-12-03', 'Wybieganie', '');
  assert.equal(e.src, 'assets/ui/sceny/zima-long.webp'); assert.equal(e.srcset, 'assets/ui/sceny/zima-long-480.webp 480w, assets/ui/sceny/zima-long.webp 714w');
  assert.equal(e.style.opacity, '0'); e.onload(); assert.equal(e.style.opacity, '1', 'pokazana po wczytaniu');
  e.complete = true; e.naturalWidth = 714; e.style.opacity = '0'; const stary = e.onload; run(e, '2026-12-03', 'Wybieganie', '');
  assert.equal(e.style.opacity, '1', 'ten sam plik: od razu (load by nie przyszedł)'); assert.equal(e.onload, stary);
  e = img(); run(e, '2026-07-01', '', 'https://x.supabase.co/zrzut.jpg'); e.onerror();
  assert.equal(e.src, 'https://x.supabase.co/zrzut.jpg', 'zapas: zrzut z wpisu'); assert.equal(e.srcset, undefined); e.onload(); assert.equal(e.style.opacity, '1');
  e = img(); run(e, '2026-07-01', '', 'javascript:alert(1)'); e.onerror(); assert.equal(e.src, undefined, 'niebezpieczny adres: bez obrazka (gradient kontenera)'); assert.equal(e.style.opacity, '0');
  e = img(); run(e, '2026-07-01', '', '', {}); assert.equal(e.src, undefined, 'bez katalogu: gradient, bez błędu');
});
