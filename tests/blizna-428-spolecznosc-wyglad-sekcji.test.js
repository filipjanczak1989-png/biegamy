// Blizna #428 (1.12.2026) — dopracowanie wyglądu sekcji Społeczność (dodatek do S-B3, ze zrzutu Filipa 1.12 na komputerze).
//
//   * ZAKŁADKI sekcji (Aktywność, Wyzwania, Znajomi, Obserwujesz, Znajdź) w stylu B: DM Sans 13 px, cel dotyku 44 px, wyraźny stan aktywny,
//     przewijane w poziomie zamiast ściskania; TYLKO gdy działa nowa tablica (klasa spol-b na sekcji), reszta kont bez zmian.
//   * HIERARCHIA: zakładki = duże segmenty, filtr Wszyscy/Obserwowani = mniejsze znaczki pod spodem (cel dotyku powiększony niewidoczną ramką).
//   * BANER: zamiast starego napisu „BIEGACZE / SPOŁECZNOŚĆ” jeden tytuł w kroju tekstu; stare konta mają napis jak dotąd.
//   * TŁO na komputerze przyciemnione, tylko u dołu, z cieniem pod kolumną; lista ma zapas pod dolnym menu.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const ZAW = czytaj('zawodnik.html'), MODUL = czytaj('js/spolecznosc-nowa.mjs');
const css = (nazwa) => { const m = new RegExp('var ' + nazwa + ' =\\n([\\s\\S]*?);\\n').exec(MODUL); assert.ok(m, nazwa); return m[1].split('\n').map((l) => l.trim().replace(/^"|" \+$|"$/g, '')).join('').replace(/\\"/g, '"'); };
const SEKCJA = css('CSS_SEKCJA'), TABLICA = css('CSS');
const regula = (arkusz, selektor) => { const i = arkusz.indexOf(selektor + '{'); assert.ok(i >= 0, 'brak reguły ' + selektor); return arkusz.slice(i + selektor.length + 1, arkusz.indexOf('}', i)); };

test('(1) styl sekcji tylko pod #section-social.spol-b (konta bez nowej tablicy bez zmian) i wstrzykiwany razem ze stylem tablicy', () => {
  for (const r of SEKCJA.split('}').map((x) => x.trim()).filter(Boolean)) for (const sel of r.replace(/^@media \([^)]*\)\{/, '').split('{')[0].split(',')) assert.match(sel.trim(), /^#section-social\.spol-b /, 'selektor poza sekcją z klasą spol-b: ' + sel);
  assert.ok(MODUL.includes('s.textContent = STYL_B.CSS + CSS + CSS_SEKCJA;'));
  assert.doesNotMatch(ZAW, /class="[^"]*spol-b/, 'klasy nie ma w znacznikach: stawia ją dopiero działająca nowa tablica');
});

test('(2) klasa spol-b: razem z nową tablicą, zdejmowana przy starej Aktywności', () => {
  const OD = ZAW.indexOf("const SPOL_V = '"), DO = ZAW.indexOf('async function loadSocialFeed(compact) {');
  const klasy = new Set(), sek = { classList: { toggle: (k, tak) => { if (tak) klasy.add(k); else klasy.delete(k); } } };
  const widok = new Function('document', 'window', 'location', 'setTimeout', 'clearTimeout', 'loadSocialFeed', '_athleteId', 'URLSearchParams', ZAW.slice(OD, DO) + '\nreturn _spolWidok;')(
    { getElementById: (id) => (id === 'section-social' ? sek : null) }, {}, { search: '' }, () => 1, () => {}, () => {}, 'k', URLSearchParams);
  widok(true); assert.deepEqual([...klasy], ['spol-b']);
  widok(false); assert.deepEqual([...klasy], [], 'stara Aktywność (zapas, ?spol=stara, awaria modułu): stary wygląd sekcji');
});

test('(3) zakładki: znaczniki mają uchwyty, przełącznik ustawia aria-pressed; styl B: 13 px DM Sans, 44 px, przewijanie w poziomie, stan aktywny', () => {
  assert.equal((ZAW.match(/<div id="social-tabs" class="st-zakladki">/g) || []).length, 1);   /* 598b: wygląd starej sekcji w arkuszu #spol-zakladki-598b */
  assert.ok(ZAW.includes('<button id="stab-feed" class="st-zakladka" onclick="switchSocialTab(\'feed\')" aria-pressed="true">'), 'Aktywność aktywna od wejścia');
  assert.ok(ZAW.includes("btn.setAttribute('aria-pressed', String(t===tab)); if (t===tab && btn.parentNode && btn.parentNode.scrollWidth > btn.parentNode.clientWidth) btn.parentNode.scrollLeft = Math.max(0, btn.offsetLeft - 40); }"), 'przełącznik ustawia aria-pressed i przewija pasek do aktywnej zakładki');
  const pasek = regula(SEKCJA, '#section-social.spol-b #social-tabs'), guzik = regula(SEKCJA, '#section-social.spol-b #social-tabs button'), aktywna = regula(SEKCJA, '#section-social.spol-b #social-tabs button[aria-pressed=true]');
  assert.match(pasek, /overflow:hidden!important/, 'od S-B4 bez przewijania: pięć zakładek mieści się naraz (blizna-433)'); assert.match(pasek, /background:var\(--st-karta\)!important/);
  assert.match(guzik, /flex:1 1 auto!important;min-width:44px!important/, 'zakładki dzielą szerokość paska, żadna węższa niż 44 px');
  assert.match(guzik, /min-height:44px!important/); assert.match(guzik, /font:600 13px\/1 'DM Sans',sans-serif!important/);
  assert.match(guzik, /text-transform:none!important/); assert.match(guzik, /letter-spacing:0!important/); assert.match(guzik, /white-space:nowrap/);
  assert.match(aktywna, /background:var\(--st-karta2\)!important;color:var\(--st-tekst\)!important;box-shadow:inset 0 0 0 1px var\(--st-akcent3\)/);
  for (const r of [pasek, guzik, aktywna]) for (const d of r.split(';').filter((x) => /^(background|color|font|padding|border|min-height|flex|letter-spacing|text-transform|gap|margin-bottom|border-radius|overflow)/.test(x))) {
    assert.match(d, /!important$/, 'deklaracja musi wygrać ze stylem w atrybucie i z kodu: ' + d);
  }
});

test('(4) hierarchia: filtr mniejszy od zakładek, ale z celem dotyku co najmniej 44 px', () => {
  const chip = regula(TABLICA, '#spol-nowa .sp-chip'), ramka = regula(TABLICA, '#spol-nowa .sp-chip::after');
  assert.match(chip, /min-height:32px/); assert.match(chip, /font:600 12px\/1 'DM Sans'/); assert.match(chip, /position:relative/);
  assert.match(ramka, /position:absolute;left:0;right:0;top:-6px;bottom:-6px/, '32 + 6 + 6 = 44 px');
  assert.match(regula(TABLICA, '#spol-nowa .sp-chip[aria-pressed=true]'), /border-color:var\(--bmb-akcent\)/);
});

test('(5) baner: jeden tytuł zamiast starego napisu, tylko z klasą spol-b; stary napis zostaje w znacznikach dla reszty kont', () => {
  assert.ok(ZAW.includes('<div class="social-baner-kicker" style="') && ZAW.includes('>Biegacze</div>'));
  assert.ok(ZAW.includes('<div class="social-baner-tytul" style="font-family:\'Bebas Neue\',sans-serif;'));
  assert.match(regula(SEKCJA, '#section-social.spol-b .social-baner-kicker'), /display:none!important/);
  assert.match(regula(SEKCJA, '#section-social.spol-b .social-baner-tytul span'), /display:none!important/);
  assert.equal(regula(SEKCJA, '#section-social.spol-b .social-baner-tytul::after'), 'content:"Społeczność"');
  assert.match(regula(SEKCJA, '#section-social.spol-b .social-baner-tytul'), /font:800 26px\/1\.1 'DM Sans',sans-serif!important/);
});

test('(6) tło na komputerze przyciemnione, tylko u dołu, z cieniem pod kolumną; lista z zapasem pod dolnym menu', () => {
  assert.match(regula(TABLICA, '#spol-nowa'), /padding:0 0 32px/);
  const i = TABLICA.indexOf('@media (min-width:900px){'), blok = TABLICA.slice(i, TABLICA.indexOf('}}', i) + 2);
  assert.ok(blok.includes('#spol-nowa .sp-tlo{display:block;position:fixed;inset:0;z-index:-1;pointer-events:none;background:var(--bmb-tlo)}'));
  assert.ok(blok.includes('#spol-nowa .sp-tlo::before{content:"";position:absolute;left:0;right:0;bottom:0;height:46vh;background:url(assets/ui/spolecznosc/tlo-komputer.webp) center bottom/cover no-repeat;filter:brightness(.32) saturate(.45);'), 'obraz tylko u dołu, przyciemniony i przygaszony');
  assert.match(blok, /mask-image:linear-gradient\(transparent,var\(--st-tlo\) 70%\)/, 'górna krawędź obrazu wygaszona');
  assert.match(blok, /#spol-nowa \.sp-tlo::after\{[^}]*left:50%;width:680px;transform:translateX\(-50%\);background:linear-gradient\(90deg,rgba\(15,15,19,0\),rgba\(15,15,19,\.96\) 18%/, 'cień pod kolumną treści');
  assert.ok(TABLICA.includes('#spol-nowa .sp-tlo{display:none}') && TABLICA.includes('@media (prefers-reduced-transparency:reduce){#spol-nowa .sp-tlo{display:none!important}}'));
});

/* blizna-482: od 2.12 w wierszu braw jest jedno imię i liczba („Ola i 2 inne osoby”), jako jeden tekst w jednym elemencie (bez przecinków między imionami) */
test('(7) „kto dał brawa” to jeden ciąg tekstu w jednym elemencie: bez odstępów układu wiersza', () => {
  assert.ok(MODUL.includes('var kto = imieTekst(osoby[0].imie) + (ile > 1 ? " i " + (ile - 1) + " " + odmiana(ile - 1, "inna osoba", "inne osoby", "innych osób") : "");'));
  assert.ok(MODUL.includes('g.appendChild(el("span", "sp-kto", kto + ":")); g.appendChild(d.createTextNode(" ")); g.appendChild(el("span", "bmb-rodzaj", za));'), 'imię, liczba i dwukropek w jednym elemencie; dwukropek nie zaczyna drugiej linii');
  assert.doesNotMatch(MODUL, /g\.appendChild\(d\.createTextNode\(", "\)\)/, 'przecinek nie jest osobnym elementem wiersza');
  assert.doesNotMatch(regula(TABLICA, '#spol-nowa .sp-kto'), /display:(flex|grid|inline-flex)/);
});
