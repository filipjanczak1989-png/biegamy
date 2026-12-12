'use strict';
/* blizna-598b (12.12.2026): zakładki Społeczności na klockach wzornika: pasek #social-tabs = .st-zakladki, przyciski = .st-zakladka,
   pole „Szukaj po imieniu” = .st-pole, stany puste zakładek (Aktywność, Obserwujesz, Znajdź) = .st-pusty.
   Wygląd ma zostać taki sam (porównanie pikseli = 0), więc stare wartości (8 px, wersaliki, ramka 10 px, wypełnienie 12 %, pola 14 px) siedzą
   w arkuszu #spol-zakladki-598b, a nie w atrybutach style. Tokeny i reguły klocków w css/styl-biegamy.css zostają BEZ ZMIAN. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const R = path.join(__dirname, '..');
const ZAW = fs.readFileSync(path.join(R, 'zawodnik.html'), 'utf8').replace(/\r/g, '');
const CSS = fs.readFileSync(path.join(R, 'css/styl-biegamy.css'), 'utf8').replace(/\r/g, '');
const wytnij = (od, doo) => { const a = ZAW.indexOf(od), b = ZAW.indexOf(doo, a + od.length); assert.ok(a >= 0 && b > a, 'kotwice: ' + od.slice(0, 40)); return ZAW.slice(a, b); };
const SEKCJA = wytnij('<div id="section-social"', '<!-- PASEK BIEGU');
const ARKUSZ = wytnij('<style id="spol-zakladki-598b">', '</style>');

test('(1) pasek zakładek: .st-zakladki, pięć przycisków .st-zakladka, bez stylów w atrybutach, uchwyty i aria-pressed jak były', () => {
  assert.ok(SEKCJA.includes('<div id="social-tabs" class="st-zakladki">'));
  const przyciski = [...SEKCJA.matchAll(/<button id="stab-([a-z]+)" class="st-zakladka" onclick="switchSocialTab\('([a-z]+)'\)"([^>]*)>/g)];
  assert.deepEqual(przyciski.map((p) => p[1]), ['feed', 'challenges', 'friends', 'following', 'find']);
  assert.ok(przyciski.every((p) => p[1] === p[2]), 'przycisk wywołuje własną zakładkę');
  assert.ok(przyciski.every((p) => !/style=/.test(p[3])), 'żadnego style w przyciskach');
  assert.ok(przyciski[0][3].includes('aria-pressed="true"'), 'Aktywność aktywna od wejścia');
  assert.ok(SEKCJA.includes('aria-label="Znajdź biegaczy"><svg class="stab-ikona" width="20"'), 'lupa „Znajdź” z nazwą dla czytnika (433)');
  assert.ok(SEKCJA.includes('id="friends-badge"'), 'znaczek zaproszeń zostaje');
});

test('(2) przełącznik zakładek zmienia tylko aria-pressed (kolory z arkusza), przewija pasek do aktywnej i otwiera panele jak dotąd', () => {
  const f = wytnij('function switchSocialTab(tab) {', 'function switchCwiczeniaTab(tab) {');
  assert.ok(!/btn\.style\.(background|color)/.test(f), 'bez ustawiania kolorów z kodu');
  assert.ok(f.includes("btn.setAttribute('aria-pressed', String(t===tab));") && f.includes('btn.parentNode.scrollLeft = Math.max(0, btn.offsetLeft - 40);'));
  for (const t of ["if (tab==='feed') _spolAktywnosc();", "if (tab==='challenges') loadChallenges();", "if (tab==='friends') loadFriends();", "if (tab==='following') loadFollowing();", "if (tab==='find') loadSuggestedProfiles();"]) assert.ok(f.includes(t), t);
});

test('(3) arkusz #spol-zakladki-598b odtwarza dotychczasowy wygląd: ramka 10 px, 8 px wersaliki, aktywna 12 % akcentu, kreski między, ikona lupy schowana', () => {
  assert.match(ARKUSZ, /#social-tabs\.st-zakladki\{display:flex;gap:0;padding:0;background:none;border:1px solid var\(--st-linia\);border-radius:10px;overflow:hidden;margin-bottom:16px\}/);
  assert.match(ARKUSZ, /#social-tabs \.st-zakladka\{flex:1;position:relative;[^}]*font-size:8px;[^}]*letter-spacing:0\.1em;text-transform:uppercase;padding:9px 3px;cursor:pointer\}/);
  assert.match(ARKUSZ, /#social-tabs \.st-zakladka\+\.st-zakladka\{border-left:1px solid var\(--st-linia\)\}/);
  assert.match(ARKUSZ, /#social-tabs \.st-zakladka\[aria-pressed="true"\]\{background:rgba\(var\(--st-akcent-rgb\),0\.12\);color:var\(--st-akcent\);box-shadow:none\}/);
  assert.match(ARKUSZ, /#social-tabs \.stab-ikona\{display:none\}/);
});

test('(4) pole szukania: .st-pole bez stylu w atrybucie, stary wygląd i obsługa fokusu w arkuszu i w uchwytach', () => {
  const m = /<input id="social-search-inp" class="st-pole" type="text" placeholder="Szukaj po imieniu\.\.\." oninput="socialSearch\(this\.value\)"([^>]*)>/.exec(SEKCJA);
  assert.ok(m, 'pole z klasą');
  assert.ok(!/style=/.test(m[1]) && m[1].includes("onfocus=\"this.style.borderColor='var(--st-akcent)'\"") && m[1].includes("onblur=\"this.style.borderColor='var(--st-linia)'\""));
  assert.match(ARKUSZ, /#social-search-inp\.st-pole\{min-height:0;width:100%;background:var\(--st-karta\);border:1px solid var\(--st-linia\);color:var\(--st-tekst\);font-family:'DM Sans',sans-serif;font-size:14px;line-height:normal;padding:11px 14px 11px 40px;border-radius:10px;outline:none;box-sizing:border-box\}/);
  assert.match(ARKUSZ, /#social-search-inp\.st-pole::placeholder\{color:#757575\}/, 'podpowiedź w polu zostaje w kolorze przeglądarki (klocek dawałby --st-tekst3): różnica 31/255 na zrzucie');
});

test('(5) stany puste: .st-pusty z odstępem z własności --sp-pusty (stare 16/20/24/32/40 px), w żadnym nie został stary styl; tekst z wyszukiwania nadal przez escapeHtml', () => {
  assert.match(ARKUSZ, /#section-social \.st-pusty\{display:block;text-align:center;padding:var\(--sp-pusty,32px\) 0;color:var\(--st-tekst2\);font-size:12px;line-height:normal;font-family:DM Sans,sans-serif;font-variant-numeric:tabular-nums\}/);
  assert.match(ARKUSZ, /\.st-pusty\.sp-pusty-wiersz\{line-height:1\.8\}/);
  const stare = ZAW.match(/<div style="text-align:center;padding:\d+px 0;color:var\(--st-tekst2\);font-size:12px;font-family:DM Sans,sans-serif;font-variant-numeric:tabular-nums;(?:line-height:1\.8;)?">(Zaobserwuj innych|Nie obserwujesz jeszcze nikogo|Wpisz imię żeby szukać|Brak aktywno|Brak danych obserwowanych|Brak wyników dla)/g) || [];
  assert.deepEqual(stare, [], 'stare stany puste zakładek');
  const nowe = ZAW.match(/<div class="st-pusty[^"]*"[^>]*>(Zaobserwuj innych|Nie obserwujesz jeszcze nikogo|Wpisz imię żeby szukać|Brak aktywno\\u015bci|Brak danych obserwowanych|Brak wyników dla)/g) || [];
  assert.equal(nowe.length, 10, 'Aktywność 4 (stały + 3 z kodu), Obserwujesz 3, Znajdź 3 (stały, wpisz imię z kodu, brak wyników)');
  assert.ok(ZAW.includes('<div class="st-pusty" style="--sp-pusty:24px">Brak wyników dla "\' + escapeHtml(q) + \'"</div>'), 'zapytanie użytkownika nadal escapeHtml');
  assert.ok(ZAW.includes('<div class="st-pusty sp-pusty-wiersz" style="--sp-pusty:40px">Zaobserwuj innych biegaczy<br>żeby zobaczyć ich treningi tutaj.</div>'));
});

test('(6) klocki wzornika nietknięte: reguły .st-zakladki, .st-zakladka, .st-pole, .st-pusty w css/styl-biegamy.css bez zmian, bez nowych tokenów', () => {
  const linia = (p) => CSS.split('\n').find((l) => l.startsWith(p));
  assert.equal(linia('.st-zakladki {'), ".st-zakladki { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: var(--st-odstep-1); padding: var(--st-odstep-1); background: var(--st-karta); border: 1px solid var(--st-linia); border-radius: var(--st-r-2); }");
  assert.equal(linia('.st-zakladka {'), ".st-zakladka { min-height: 40px; border: 0; border-radius: var(--st-r-1); background: none; color: var(--st-tekst2); font: 600 13px/1 var(--st-font-tekst); letter-spacing: 0.04em; text-transform: uppercase; cursor: pointer; }");
  assert.equal(linia('.st-pole {'), ".st-pole { flex: 1; min-width: 0; width: 100%; min-height: 48px; padding: 0 var(--st-odstep-4); background: var(--st-karta2); border: 1px solid var(--st-linia2); border-radius: var(--st-r-2); color: var(--st-tekst); font: 400 15px/1 var(--st-font-tekst); }");
  assert.match(linia('.st-pusty {'), /^\.st-pusty \{ display: flex; flex-direction: column;/);
});

test('(7) styl B (nowa tablica) nietknięty: reguły sekcji w js/spolecznosc-nowa.mjs wygrywają z arkuszem klocków przez !important i dwa identyfikatory', () => {
  const m = fs.readFileSync(path.join(R, 'js/spolecznosc-nowa.mjs'), 'utf8');
  assert.ok(m.includes("#section-social.spol-b #social-tabs{gap:2px!important;margin-bottom:12px!important;padding:4px!important;border:0!important;border-radius:16px!important;background:var(--st-karta)!important;overflow:hidden!important}"));
  assert.ok(m.includes("#section-social.spol-b #social-tabs button[aria-pressed=true]{background:var(--st-karta2)!important;color:var(--st-tekst)!important;box-shadow:inset 0 0 0 1px var(--st-akcent3)}"));
});
