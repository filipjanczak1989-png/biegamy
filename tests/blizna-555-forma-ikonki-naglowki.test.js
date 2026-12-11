/* BLIZNA 555 (Filip 8.12.2026, runda 2 zakładki Forma, paczka 10): jeden styl ikonek „i” i nagłówków kart.
   Co było źle: dziewięć ikonek „i” miało sześć kolorów wpisanych w styl każdego przycisku, a litera (10 px) była ledwo widoczna;
   wiersz „Więcej” mówił „kalendarz, kalorie, rodzaje”, a karty pod nim „Aktywność” i „Typy treningów”; nagłówek Predykcji
   był szary i mówił „życiówki”, choć reszta zakładki mówi „rekordy”.
   Zasady, których pilnuje ten plik:
   1) każda ikonka „i” zakładki Forma ma klasę fz-i i żadnego własnego stylu; kolor jest jeden, litera ma co najmniej 12 px;
   2) nagłówki kart zakładki mają jeden styl; karta nazywa się tak, jak zapowiada ją wiersz „Więcej”. */
'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const STRONA = fs.readFileSync(path.join(__dirname, '..', 'zawodnik.html'), 'utf8').replace(/\r\n/g, '\n');
const OD = STRONA.indexOf('<!-- FORMA-B (blizna-543): pasek stanu'), DO = STRONA.indexOf('<div id="forma-types-content"></div>');
const SEKCJA = STRONA.slice(OD, DO);
const przyciski = () => SEKCJA.match(/<button[^>]*showMetricTooltip\([^>]*>[^<]*<\/button>/g) || [];
const regula = (nazwa) => { const m = new RegExp('\\n    \\.' + nazwa + '\\{([^}]*)\\}').exec(STRONA); return m ? m[1] : null; };

test('(1) ikonki „i”: jedna klasa, jeden kolor, widoczna litera; żadna nie ma własnego stylu', () => {
  assert.ok(OD > 0 && DO > OD, 'sekcja Formy znaleziona');
  const p = przyciski();
  assert.deepEqual(p.map((b) => /showMetricTooltip\('([a-z_]+)'\)/.exec(b)[1]), ['tsb', 'ctl', 'atl', 'tsb', 'trimp', 'weekly_km', 'heatmap', 'kalorie', 'types_pie'], 'dziewięć objaśnień, w kolejności ekranu');
  for (const b of p) {
    assert.match(b, /^<button onclick="event\.stopPropagation\(\);window\.showMetricTooltip\('[a-z_]+'\)" title="[^"]+" class="fz-i( fz-i-rog| fz-i-obok)?">i<\/button>$/, b);
    assert.ok(!b.includes('style='), 'bez własnego stylu: ' + b);
  }
  assert.deepEqual(p.map((b) => (/class="([^"]*)"/.exec(b)[1])), ['fz-i fz-i-rog', 'fz-i fz-i-rog', 'fz-i fz-i-rog', 'fz-i', 'fz-i fz-i-obok', 'fz-i', 'fz-i', 'fz-i', 'fz-i'], 'w rogu tylko trzy kafle formy');
  assert.equal((SEKCJA.match(/>i<\/button>/g) || []).length, 9, 'innych ikonek „i” w zakładce nie ma');
  assert.equal((SEKCJA.match(/class="fz-i[ "]/g) || []).length, 9);
  /* jedna reguła, jeden kolor */
  const r = regula('fz-i'); assert.ok(r, 'reguła .fz-i'); assert.equal(STRONA.split('\n    .fz-i{').length, 2, 'reguła raz');
  assert.match(r, /(^|;)color:#fff(;|$)/); assert.match(r, /(^|;)background:rgba\(255,255,255,0\.1\)(;|$)/); assert.match(r, /(^|;)border:1px solid rgba\(255,255,255,0\.5\)(;|$)/);
  assert.match(r, /(^|;)width:20px;height:20px(;|$)/); assert.match(r, /(^|;)border-radius:50%(;|$)/); assert.match(r, /(^|;)flex:none(;|$)/, 'kółko nie spłaszcza się w wąskim nagłówku');
  const lit = /(^|;)font:700 (\d+)px\/1 DM Sans,sans-serif(;|$)/.exec(r); assert.ok(lit, 'krój litery'); assert.ok(Number(lit[2]) >= 12, 'litera co najmniej 12 px');
  assert.ok(!/var\(--accent|#[0-9a-f]{6}/i.test(r), 'kolor nie zależy od kafla ani od motywu');
  for (const w of ['fz-i-rog', 'fz-i-obok']) assert.ok(!/color|background|border|font/.test(regula(w)), w + ' ustawia tylko położenie');
  assert.match(regula('fz-i-rog'), /^position:absolute;top:36px;right:6px;z-index:2;$/, 'blizna-556: ikonka obok liczby, nie na tytule kafla'); assert.match(regula('fz-i-obok'), /^vertical-align:middle;margin-left:6px;$/);
  /* każda ikonka ma podpowiedź pytaniem, słowami ze słownika */
  assert.deepEqual(p.map((b) => /title="([^"]*)"/.exec(b)[1]), ['Co to forma?', 'Co to kondycja?', 'Co to zmęczenie?', 'Co to forma?', 'Co to obciążenie?', 'Co to obciążenie tygodnia?', 'Co to kalendarz aktywności?', 'Skąd kalorie?', 'Po co różne rodzaje treningów?']);
});

test('(2) nagłówki kart: jeden styl; karta nazywa się tak, jak zapowiada ją wiersz „Więcej”', () => {
  const STYL = "font-size:10px;letter-spacing:0.2em;text-transform:uppercase;color:#fff;font-family:DM Sans,sans-serif;font-variant-numeric:tabular-nums;font-weight:700;";
  const naglowki = ['Trend · 90 dni', 'Obciążenie tygodnia (8 ostatnich)', 'Przewidywane czasy</div>', 'Porównaj formę', 'Kalendarz (13 tygodni)', 'Kalorie (8 ostatnich)', 'Rodzaje treningów (7 dni)'];
  for (const n of naglowki) {
    const i = SEKCJA.indexOf(n); assert.ok(i > 0, 'nagłówek: ' + n); assert.equal(SEKCJA.split(n).length, 2, n + ' raz');
    const div = SEKCJA.lastIndexOf('<div style="', i), styl = SEKCJA.slice(div, SEKCJA.indexOf('">', div));
    assert.ok(styl.includes(STYL), 'styl nagłówka „' + n + '”: ' + styl);
  }
  assert.equal(SEKCJA.split(STYL).length - 1, naglowki.length, 'nagłówków w tym stylu tyle, ile kart');
  /* nazwy z wiersza „Więcej” (data-fz-nazwa) są w nagłówkach swoich kart */
  for (const [nazwa, naglowek] of [['kalendarz', 'Kalendarz (13 tygodni)'], ['kalorie', 'Kalorie (8 ostatnich)'], ['rodzaje', 'Rodzaje treningów (7 dni)']]) {
    const k = SEKCJA.indexOf('data-fz-nazwa="' + nazwa + '"'); assert.ok(k > 0, nazwa); const dalej = SEKCJA.slice(k, k + 1400);
    assert.ok(dalej.includes(naglowek), 'karta „' + nazwa + '” ma nagłówek „' + naglowek + '”'); assert.ok(naglowek.toLowerCase().includes(nazwa));
  }
  for (const stare of ['Aktywność (13 tygodni)', 'Typy treningów (7 dni)', 'miks typów', 'z Twoich życiówek']) assert.ok(!SEKCJA.includes(stare), 'stary napis: ' + stare);
  assert.ok(!SEKCJA.includes('Szacunek z Twoich rekordów, nie z bieżącej formy'), 'blizna-556: jedno wyjaśnienie (podpis na górze rozwinięcia), drobny druk pod tabelą zdjęty');
});
