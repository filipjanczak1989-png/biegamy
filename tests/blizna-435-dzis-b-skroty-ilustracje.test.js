// Blizna #435 (1.12.2026) — nowe Dziś, D-B paczka 1: skróty jako ilustracje stylu B.
//
// Od 27.11 (blizna-412) skróty były ikonami Lucide w kółku 48 px. Filip i szef 1.12: „średnio się podobają”, skróty w tym samym stylu
// ilustracji co reszta Dziś B (Radio = głośnik z nutkami), większe kafelki: ilustracja ok. 64–72 px + podpis, 4 w rzędzie przy 390 px
// (sprawdzone też 360), cel dotyku ≥ 48 px, :active jak dotąd (obwódka akcentu), po jednej ilustracji na skrót. Dolne menu ZOSTAJE na Lucide.
// Ilustracje: assets/ui/dzis/skroty/<nazwa>-96.webp (1×) i -144.webp (2×), wyświetlane 68 px, leniwie, z wymiarami (bez skoku układu).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { strona, czytaj, MODUL } = require('./_dzis-nowy-strona.js');

const KORZEN = path.join(__dirname, '..');
const PLIKI = ['cialo', 'odzywianie', 'starty', 'wyzwania', 'odznaki', 'radio', 'czat', 'gra'];
const css = (sel) => (new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\{([^}]*)\\}').exec(MODUL) || [])[1] || '';

test('(1) osiem skrótów, każdy z jedną ilustracją B 68 px (1× i 2×), leniwie, z wymiarami; podpisy i adresy bez zmian', () => {
  const s = strona(); s.B.start();
  const nav = /<nav class="dn-skroty" data-kafel="skroty" aria-label="Skróty">([\s\S]*?)<\/nav>/.exec(s.korzen.innerHTML)[1];
  const skroty = [...nav.matchAll(/<(a|button)[^>]* class="dn-skrot"[^>]*data-skrot="([a-z]+)"><span class="dn-krazek"><img src="([^"]+)" srcset="([^"]+)" width="68" height="68" alt="" loading="lazy" decoding="async"><\/span><span>([^<]+)<\/span><\/\1>/g)];
  assert.equal(skroty.length, 8, 'każdy skrót w tym samym kształcie');
  assert.deepEqual(skroty.map((m) => m[5]), ['Ciało', 'Odżywianie', 'Starty', 'Wyzwania', 'Odznaki', 'Radio', 'Czat', 'Gra']);
  skroty.forEach((m, i) => {
    assert.equal(m[3], 'assets/ui/dzis/skroty/' + PLIKI[i] + '-96.webp');
    assert.equal(m[4], 'assets/ui/dzis/skroty/' + PLIKI[i] + '-96.webp 1x, assets/ui/dzis/skroty/' + PLIKI[i] + '-144.webp 2x');
  });
  assert.doesNotMatch(nav, /<svg/, 'bez ikon Lucide');
  assert.equal(s.B.SKROTY_KAT, 'assets/ui/dzis/skroty/');
  assert.match(nav, /alt=""[\s\S]*<span>Radio<\/span>/, 'obrazek ozdobny (alt pusty): nazwę czyta podpis, nie dwa razy');
});

test('(2) pliki: WebP 96 i 144 px, lekkie; Radio to osobna ilustracja (głośnik z nutkami), nie kopia innej', () => {
  const sumy = new Set();
  for (const n of PLIKI) for (const bok of [96, 144]) {
    const b = fs.readFileSync(path.join(KORZEN, 'assets/ui/dzis/skroty', n + '-' + bok + '.webp'));
    assert.equal(b.toString('ascii', 0, 4) + b.toString('ascii', 8, 12), 'RIFFWEBP', n);
    assert.equal(b.toString('ascii', 12, 16), 'VP8 ', n + ': stratny WebP');
    assert.deepEqual([b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff], [bok, bok], n + '-' + bok);
    assert.ok(b.length > 1000 && b.length < (bok === 96 ? 6000 : 11000), n + '-' + bok + ': ' + b.length + ' B');
    sumy.add(require('node:crypto').createHash('sha256').update(b).digest('hex'));
  }
  assert.equal(sumy.size, 16, 'szesnaście różnych plików');
  assert.deepEqual(fs.readdirSync(path.join(KORZEN, 'assets/ui/dzis/skroty')).sort(), PLIKI.flatMap((n) => [n + '-144.webp', n + '-96.webp']).sort());
});

test('(3) siatka 4 w rzędzie, komórka może się zwężać (360 px), cel dotyku cały kafelek ≥ 48 px, :active i fokus = obwódka akcentu', () => {
  assert.match(css('#dzis-nowy .dn-skroty'), /display:grid;grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
  const k = css('#dzis-nowy .dn-skrot');
  assert.match(k, /min-width:0;min-height:96px;display:flex;flex-direction:column;align-items:center/, 'ilustracja 68 + odstęp 6 + podpis: cel ≥ 48 px wysokości i na całą szerokość kolumny');
  const r = css('#dzis-nowy .dn-skrot .dn-krazek');
  assert.match(r, /width:68px;height:68px;box-sizing:border-box;border-radius:20px;background:var\(--st-karta\);border:1px solid var\(--st-linia\)/, '68 px (64–72), tło jak tło ilustracji');
  assert.match(css('#dzis-nowy .dn-skrot .dn-krazek img'), /display:block;width:100%;height:100%;object-fit:cover/);
  assert.match(MODUL, /#dzis-nowy \.dn-skrot:active \.dn-krazek,#dzis-nowy \.dn-skrot:focus-visible \.dn-krazek\{border-color:var\(--st-akcent2\)\}/, ':active jak dotąd');
  assert.ok((390 - 2 * 16 - 3 * 6) / 4 >= 68 && (360 - 2 * 16 - 3 * 6) / 4 >= 68, 'kolumna mieści 68 px przy 390 i 360 px (odstęp 6 px, margines strony 16 px)');
  const s = strona(); s.B.start(); assert.equal(typeof s.korzen._zd.touchstart, 'function', 'iOS pokazuje :active tylko przy nasłuchu dotyku');
});

test('(4) dolne menu zostaje na Lucide/Feather: moduł go nie rusza, a ikon skrótów w tabeli SVG już nie ma', () => {
  const KLIENT = czytaj('s' + 'b.js');
  assert.match(KLIENT, /_svg: function\(k\)\{ return '<svg width="22" height="22" viewBox="0 0 24 24"/, 'menu rysuje dalej kreską');
  assert.doesNotMatch(MODUL.replace(/\/\*[\s\S]*?\*\//g, ''), /nav-mount/, 'moduł nie dotyka menu');
  const mapa = /  var IKONY_SVG = \{\n([\s\S]*?)\n  \};/.exec(MODUL)[1];
  assert.doesNotMatch(mapa, /biceps|sztucce|flaga|puchar|nutki|dymek|pad:/);
});
