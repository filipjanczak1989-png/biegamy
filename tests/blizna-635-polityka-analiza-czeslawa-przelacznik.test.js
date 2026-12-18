// Blizna #635 (17.12.2026): polityka prywatności 1.6, czyli analiza Czesława w sekcji 4 (tekst Filipa słowo w słowo), oraz poprawka
//   klocka .st-przelacznik (position: relative), pierwsza pozycja z listy drobiazgów (OK Filipa 17.12).
//
//   Akapit stoi w sekcji 04 „Dane o zdrowiu” po liście danych i przed ramką. Wersja angielska (streszczenie; wiążąca jest polska) ma ten
//   sam akapit pod tą samą kotwicą. Polityka sama obiecuje zmianę daty „Obowiązuje od” przy aktualizacji, więc wersja 1.6 z 17 grudnia
//   2026 i wpis w historii zmian w obu językach. Test pilnuje też zgodności z kodem: tytuł karty i nazwa przełącznika z modułu zgody,
//   kotwica #zdrowie, do której prowadzi „Więcej” z karty, i wiersz przełącznika w grupie Prywatność w Ustawieniach.
//   Klocek: ukryte pole przełącznika ma position: absolute; bez position: relative na etykiecie liczyło się od najbliższego przodka
//   z pozycją (w przewijanym arkuszu Ustawień 400–770 px od suwaka, zmierzone w blizna-634, która łatała tylko swoje użycie).
//   Od blizny 635b (18.12.2026, polityka 1.7) zdanie o porównaniu w akapicie ma brzmienie z raportu 624b (średnia z 4 tygodni, kilometry
//   z dwóch tygodni); bieżącą wersję, datę i wpis 1.7 pilnuje blizna-635b, tu zostaje akapit i wpis 1.6 w historii.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const PL = czytaj('privacy.html'), EN = czytaj('privacy-en.html'), CSS = czytaj('css/styl-biegamy.css');
const MOD = czytaj('js/zgoda-analizy.mjs'), PROFIL = czytaj('profil.html'), SAM = czytaj('tests/blizna-635-polityka-analiza-czeslawa-przelacznik.test.js');

const AKAPIT_PL = 'Analiza Czesława działa tylko wtedy, gdy ją włączysz (karta „Nowość: Czesław analizuje Twoje treningi” albo przełącznik „Analiza Czesława” w Ustawieniach, sekcja Prywatność). Czesław porównuje wtedy Twój ostatni trening z planem i ze średnią z Twoich treningów tego samego rodzaju z ostatnich 4 tygodni (dystans, tempo, tętno i Twoje odczucie) i liczy kilometry z tego i poprzedniego tygodnia. Skrót tych danych, bez nazwiska i danych kontaktowych, trafia do modelu AI. Treści rozmowy nie zapisujemy. Twój trener widzi analizę tylko wtedy, gdy masz ją włączoną. Wyłączysz ją jednym kliknięciem w Ustawieniach; od tej chwili Czesław nie korzysta z Twoich danych o zdrowiu. Zapisujemy, kiedy i na jaki tekst karty się zgodziłeś.';
const AKAPIT_EN = 'Czesław\'s analysis works only if you turn it on (the “Nowość: Czesław analizuje Twoje treningi” card or the “Analiza Czesława” switch in Settings, Privacy section). Czesław then compares your latest workout with the plan and with the average of your workouts of the same type from the last 4 weeks (distance, pace, heart rate and how you felt), and adds up your kilometres for this week and the previous one. A summary of this data, without your surname or contact details, is sent to an AI model. We do not store the content of the conversation. Your coach sees the analysis only while you have it turned on. You can turn it off with one click in Settings; from that moment Czesław does not use your health data. We record when you gave your consent and which version of the card text you agreed to.';

const kawalek = (h, od, doT) => { const a = h.indexOf(od), b = h.indexOf(doT, a + 1); assert.ok(a >= 0 && b > a, 'brak fragmentu: ' + od); return h.slice(a, b); };
const sekcja4PL = () => kawalek(PL, '<div class="section" id="zdrowie">', '<!-- 5 -->');
const sekcja4EN = () => kawalek(EN, '<div class="section-num">04</div>', '<!-- 5 -->');
const ile = (h, s) => h.split(s).length - 1;

test('(1) polska polityka: akapit Filipa słowo w słowo (od 635b ze zdaniem 1.7), raz, w sekcji 04 po liście danych i przed ramką', () => {
  const p = '<p id="analiza-czeslawa">' + AKAPIT_PL + '</p>';
  assert.equal(ile(PL, p), 1, 'akapit dokładnie raz i dokładnie w tym brzmieniu');
  assert.equal(ile(PL, 'Analiza Czesława działa tylko wtedy'), 1);
  const s4 = sekcja4PL(), a = s4.indexOf(p);
  assert.ok(a > 0, 'w sekcji 04 „Dane o zdrowiu”');
  assert.ok(s4.lastIndexOf('</ul>', a) > 0 && a < s4.indexOf('<div class="highlight">'), 'po liście danych o zdrowiu, przed ramką');
  assert.match(s4, /<div class="section-title">Dane o zdrowiu \(wrażliwe\)<\/div>/);
});

test('(2) wersja angielska: ten sam akapit pod tą samą kotwicą, w sekcji 4 przed ramką; nazwy z aplikacji po polsku w cudzysłowie', () => {
  const p = '<p id="analiza-czeslawa">' + AKAPIT_EN + '</p>';
  assert.equal(ile(EN, p), 1);
  const s4 = sekcja4EN(), a = s4.indexOf(p);
  assert.ok(a > 0 && a < s4.indexOf('<div class="highlight">'), 'sekcja 4, przed ramką');
  assert.match(s4, /<div class="section-title">Health data \(special category\)<\/div>/);
  for (const nazwa of ['Nowość: Czesław analizuje Twoje treningi', 'Analiza Czesława']) { assert.ok(AKAPIT_PL.includes('„' + nazwa + '”'), nazwa); assert.ok(AKAPIT_EN.includes('“' + nazwa + '”'), nazwa); }
});

test('(3) historia: wpis 1.6 z 17 grudnia 2026 pod kotwicą zmiany-1-6 (od blizna-635b bieżąca jest 1.7) nad 1.5 nad 1.4, kotwice unikalne', () => {
  for (const [h, n16, wpis, n15, n14] of [
    [PL, '<h4 id="zmiany-1-6">Co się zmieniło w wersji 1.6 (17 grudnia 2026)</h4>', '<li><strong>Analiza Czesława</strong> (sekcja 4): opisaliśmy, kiedy Czesław analizuje Twoje treningi, co trafia do modelu AI, kto widzi analizę i jak ją wyłączyć.</li>',
      '<h4 id="zmiany-1-5">Co się zmieniło w wersji 1.5 (8 grudnia 2026)</h4>', '<h4 id="zmiany-1-4">Co się zmieniło w wersji 1.4 (2 grudnia 2026)</h4>'],
    [EN, '<h4 id="zmiany-1-6">What changed in version 1.6 (17 December 2026)</h4>', '<li><strong>Czesław\'s analysis</strong> (section 4): we described when Czesław analyses your workouts, what is sent to the AI model, who sees the analysis and how to turn it off.</li>',
      '<h4 id="zmiany-1-5">What changed in version 1.5 (8 December 2026)</h4>', '<h4 id="zmiany-1-4">What changed in version 1.4 (2 December 2026)</h4>']]) {
    for (const s of [n16, wpis, n15, n14]) assert.equal(ile(h, s), 1, s);
    const a = h.indexOf(n16), w = h.indexOf(wpis), b = h.indexOf(n15), c = h.indexOf(n14);
    assert.ok(a < w && w < b && b < c, 'kolejność: 1.6, jej wpis, 1.5, 1.4');
    const ids = [...h.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]); assert.equal(new Set(ids).size, ids.length, 'kotwice unikalne');
  }
});

test('(4) polityka zgadza się z kodem: tytuł karty, nazwa przełącznika, kotwica „Więcej” i wiersz w grupie Prywatność', () => {
  assert.ok(MOD.includes('tekst: "Nowość: Czesław analizuje Twoje treningi. '), 'karta zaczyna się tytułem cytowanym w polityce');
  assert.ok(MOD.includes('nazwa: "Analiza Czesława"'), 'przełącznik nazywa się tak, jak pisze polityka');
  assert.ok(MOD.includes('adres: "privacy.html#zdrowie"'), '„Więcej” z karty prowadzi do sekcji 04');
  assert.equal(ile(PL, 'id="zdrowie"'), 1);
  const grupa = kawalek(PROFIL, '<div class="st-group" id="grupa-prywatnosc">', 'id="icu-section"');
  assert.ok(grupa.includes('<div class="st-label">Prywatność</div>') && grupa.includes('<div id="zg-analiza"'), 'przełącznik w Ustawieniach, sekcja Prywatność');
});

test('(5) klocek .st-przelacznik: etykieta ma position: relative, ukryte pole zostaje absolute; nigdzie nie ma nadpisania pozycji etykiety', () => {
  const baza = CSS.match(/^\.st-przelacznik \{[^}]*\}/gm) || [];
  assert.equal(baza.length, 1, 'jedna reguła klocka');
  assert.match(baza[0], /^\.st-przelacznik \{ position: relative; display: inline-flex;/);
  assert.match(CSS, /^\.st-przelacznik input \{ position: absolute; opacity: 0; width: 1px; height: 1px; \}$/m);
  const arkusze = fs.readdirSync(path.join(KORZEN, 'css')).filter((n) => n.endsWith('.css')).map((n) => ['css/' + n, czytaj('css/' + n)])
    .concat(fs.readdirSync(KORZEN).filter((n) => n.endsWith('.html')).map((n) => [n, (czytaj(n).match(/<style[^>]*>[\s\S]*?<\/style>/g) || []).join('\n')]));
  let etykiet = 0;
  for (const [n, t] of arkusze) for (const m of t.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const etykieta = m[1].split(',').map((s) => s.trim()).some((s) => /\.st-przelacznik(?![-\w])[^\s>+~]*$/.test(s));
    if (!etykieta) continue;
    etykiet++;
    if (/(^|;)\s*position\s*:/.test(m[2])) assert.match(m[2], /(^|;)\s*position\s*:\s*relative\s*(;|$)/, n + ': nadpisana pozycja etykiety przełącznika: ' + m[1].trim());
  }
  assert.ok(etykiet >= 1, 'skan znalazł regułę etykiety (inaczej sprawdzałby pustkę)');
});

test('(6) bez danych osobowych: zmiana względem main nie dodaje e-maili, UUID, numerów telefonu ani kwot; test bez literałów', () => {
  const zle = [/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, /\+?\d{2,3}[ -]?\d{3}[ -]?\d{3}[ -]?\d{3}/, /\d+(,\d+)?\s?(zł|PLN|USD|\$)/i];
  const nowe = [AKAPIT_PL, AKAPIT_EN, sekcja4PL(), sekcja4EN()];
  if (spawnSync('git', ['rev-parse', '--verify', '-q', 'origin/main'], { cwd: KORZEN }).status === 0) {
    const d = spawnSync('git', ['diff', '-U0', 'origin/main', '--', 'privacy.html', 'privacy-en.html', 'css/styl-biegamy.css'], { cwd: KORZEN, encoding: 'utf8' }).stdout;
    nowe.push(d.split('\n').filter((l) => /^\+/.test(l) && !/^\+\+\+/.test(l)).join('\n'));
  }
  for (const t of nowe) for (const r of zle) assert.doesNotMatch(t, r);
  for (const r of zle.slice(0, 2)) assert.doesNotMatch(SAM.replace(/\/\[[^\n]*?\/i?,?/g, ''), r);
});
