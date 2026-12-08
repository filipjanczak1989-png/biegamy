'use strict';
/* blizna-528 (Filip 8.12, wariant A): regulamin 1.2 obowiązuje od dnia wdrożenia jako doprecyzowanie zakazu naruszania praw innych.
   W § 4 punkt o trasach i zdjęciach ujawniających miejsce zamieszkania (przeniesiony z ekranu Wpisu, blizna-527).
   Bez wersji angielskiej, bez historii zmian, mechanizm akceptacji (terms_accepted_at) bez zmian. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const KORZEN = path.join(__dirname, '..');
const t = fs.readFileSync(path.join(KORZEN, 'terms.html'), 'utf8');
const PUNKT = 'Niepublikowania w Społeczności tras ani zdjęć, które ujawniają miejsce zamieszkania: Twoje lub innych osób (np. trasy zaczynającej się pod domem)';

function sekcja(id) {
  const od = t.indexOf('<div class="section" id="' + id + '">');
  assert.ok(od >= 0, 'brak sekcji ' + id);
  const nast = t.indexOf('<div class="section"', od + 10);
  return t.slice(od, nast < 0 ? t.length : nast);
}

test('(1) wersja 1.2 i data obowiązywania 8 grudnia 2026, każda raz; starej wersji i daty nie ma', () => {
  assert.deepEqual(t.match(/Wersja \d+\.\d+/g), ['Wersja 1.2']);
  assert.deepEqual(t.match(/Obowiązuje od: [^<\n]+/g).map((s) => s.trim()), ['Obowiązuje od: 8 grudnia 2026']);
  assert.ok(!t.includes('Wersja 1.1') && !t.includes('4 listopada 2026'));
});

test('(2) punkt o miejscu zamieszkania w § 4 Obowiązki użytkownika, zaraz po zakazie naruszania praw innych', () => {
  const s = sekcja('obowiazki');
  assert.match(s, /§ 4/);
  const punkty = [...s.matchAll(/<li>([^<]*)<\/li>/g)].map((m) => m[1]);
  const i = punkty.indexOf('Nienaruszania praw innych użytkowników');
  assert.ok(i >= 0);
  assert.equal(punkty[i + 1], PUNKT);
  assert.equal(punkty.length, 6);
  assert.equal(t.split(PUNKT).length - 1, 1, 'punkt tylko raz, tylko w § 4');
});

test('(3) punkt bez długiego myślnika i bez kropki na końcu, jak pozostałe punkty listy', () => {
  assert.ok(!/[—–]/.test(PUNKT));
  const s = sekcja('obowiazki');
  for (const m of s.matchAll(/<li>([^<]*)<\/li>/g)) assert.ok(!m[1].endsWith('.'), m[1]);
});

test('(4) bez wersji angielskiej i bez historii zmian; § 10 o zmianach regulaminu bez zmian', () => {
  for (const p of ['terms-en.html', 'terms_en.html']) assert.ok(!fs.existsSync(path.join(KORZEN, p)), p);
  assert.doesNotMatch(t, /historia zmian|poprzednie wersje|changelog/i);
  assert.ok(t.includes('O istotnych zmianach poinformujemy użytkowników z co najmniej 14-dniowym wyprzedzeniem'));
});

test('(5) regulamin nie mówi o ponownej akceptacji ani o wersji zgody (mechanizm akceptacji bez zmian)', () => {
  assert.doesNotMatch(t, /ponown\w* (akceptac|zgod)|zaakceptuj ponownie|terms_version|wersj\w* zgody/i);
});
