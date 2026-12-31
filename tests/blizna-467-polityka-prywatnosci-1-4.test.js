// Blizna #467 (2.12.2026) — polityka prywatności 1.4: trasy, mapa i dostawcy nazwani po imieniu.
//
//   Polityka 1.3 mówiła: „Ślad GPS z zegarka zapisujemy wyłącznie u uczestników wyprawy”. Od 1.12.2026 zapisujemy kształt trasy każdego
//   treningu z GPS, więc to zdanie stało się nieprawdziwe. Wersja 1.4 opisuje trasy, zgodę na pokazywanie ich innym, mapę (współrzędne
//   bez zapisu) i wymienia wszystkich odbiorców, których przeglądarka albo serwer naprawdę dotyka. Wersja angielska była dwie wersje w tyle.
//
//   Test pilnuje dwóch rzeczy: (1) obie wersje językowe mówią to samo i nie wraca stare zdanie; (2) polityka nie rozjeżdża się z KODEM:
//   gdy ktoś doda nowego dostawcę AI, zmieni promień ucięcia albo dostawcę kafli, ten test każe poprawić politykę.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const PL = czytaj('privacy.html'), EN = czytaj('privacy-en.html');
const tekst = (h) => h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const TPL = tekst(PL), TEN = tekst(EN);
const sekcja = (h, od, doT) => { const a = h.indexOf(od), b = h.indexOf(doT, a + 1); assert.ok(a >= 0 && b > a, 'sekcja: ' + od); return tekst(h.slice(a, b)); };
function pliki(kat, re, out = []) { for (const n of fs.readdirSync(path.join(KORZEN, kat), { withFileTypes: true })) { const p = kat + '/' + n.name; if (n.isDirectory()) pliki(p, re, out); else if (re.test(n.name)) out.push(p); } return out; }

test('(1) obie wersje: historia 1.4 zostaje (od 8.12 obowiązywała 1.5, blizna-525; od 17.12 obowiązywała 1.6, blizna-635; od 18.12 obowiązywała 1.7, blizna-635b; od 31.12 obowiązuje 1.8, blizna-643), ta sama data, lista zmian; wersja angielska dogoniła polską', () => {
  assert.match(TPL, /Obowiązuje od: 31 grudnia 2026/); assert.match(TEN, /Effective: 31 December 2026/);
  assert.match(TPL, /Wersja 1\.8/); assert.match(TEN, /Version 1\.8/);
  assert.doesNotMatch(TPL, /Wersja 1\.[0-7]\b/); assert.doesNotMatch(TEN, /Version 1\.[0-7]\b/);
  assert.doesNotMatch(TPL, /Obowiązuje od: (?!31 grudnia 2026)/); assert.doesNotMatch(TEN, /Effective: (?!31 December 2026)/);
  assert.match(PL, /<h4 id="zmiany-1-4">Co się zmieniło w wersji 1\.4 \(2 grudnia 2026\)<\/h4>/); assert.match(EN, /<h4 id="zmiany-1-4">What changed in version 1\.4 \(2 December 2026\)<\/h4>/);
  assert.match(PL, /href="#zmiany"/); assert.match(EN, /href="#zmiany"/);
  const numery = (h) => [...h.matchAll(/<div class="section-num">(\d\d)<\/div>/g)].map((m) => m[1]).join(',');
  assert.equal(numery(PL), '01,02,03,04,05,06,07,08,09,10,11,12,13,14'); assert.equal(numery(EN), numery(PL), 'te same sekcje w obu wersjach');
  assert.equal((PL.match(/<div class="svc">/g) || []).length, (EN.match(/<div class="svc">/g) || []).length, 'ta sama liczba odbiorców w sekcji 5');
});

test('(2) trasy: kształt każdego treningu z GPS, wersja publiczna tylko po zgodzie i przy profilu publicznym, mapa bez zapisu współrzędnych', () => {
  for (const [t, zdania] of [[TPL, [/od 1 grudnia 2026 z każdego treningu ze śladem GPS zapisujemy kształt trasy/, /bez współrzędnych/, /400–500 m wokół startu i mety/,
    /wyłącznie wtedy, gdy masz profil publiczny i wyrazisz na to osobną zgodę/, /Zgodę cofasz tym samym przełącznikiem w profilu/, /tylko dla Ciebie i Twojego trenera/, /inne osoby mogą zobaczyć na mapie wyłącznie linię bez początku i końca trasy, bez zaznaczonego startu i mety/, /Uzupełnienie z 2 grudnia 2026 \(mapa w Społeczności\) \(sekcje 2, 6\): przy włączonej zgodzie inne osoby mogą zobaczyć na mapie linię Twojej trasy bez początku i końca; pełna mapa zostaje tylko dla Ciebie i trenera\./, /nigdzie ich nie zapisujemy/,
    /Po cofnięciu zgody albo przejściu na profil prywatny linie tras zapisane do pokazania innym na mapie są od razu usuwane/, /zapisane linie od razu usuwamy/, /Uzupełnienie z 2 grudnia 2026/, /linię trasy do pokazania na mapie innym : współrzędne już bez początku i końca trasy|linię trasy do pokazania na mapie innym: współrzędne już bez początku i końca trasy/, /pokazywanie Twoich tras innym osobom/, /razem z kształtami ich tras/]],
  [TEN, [/since 1 December 2026 we store the route shape of every workout that has a GPS track/, /no coordinates/, /400–500 m around the start and the finish/,
    /only if your profile is public and you give separate consent/, /You withdraw the consent with the same switch in your profile/, /only for you and your coach/, /other people can see on a map only the line without the beginning and the end of the route, with no start or finish marked/, /Addition of 2 December 2026 \(map in the Community\) \(sections 2, 6\): with the consent on, other people can see the line of your route on a map without the beginning and the end; the full map stays only for you and your coach\./, /not stored anywhere/,
    /the route lines stored for showing to others on the map are deleted immediately/, /the stored lines are deleted immediately/, /Addition of 2 December 2026/, /route line to be shown to others on the map ?: coordinates already without the beginning and the end of the route/, /showing your routes to other people/, /together with their route shapes/]]]) for (const z of zdania) assert.match(t, z);
  /* stare, nieprawdziwe zdanie z sekcji 2 nie wraca (lista zmian może je opisywać, ale nie w tym brzmieniu) */
  assert.doesNotMatch(TPL, /Ślad GPS z zegarka zapisujemy wyłącznie u uczestników wyprawy, tylko do policzenia/);
  assert.doesNotMatch(TEN, /A GPS track from a watch is stored only for expedition participants, only to count/);
  assert.doesNotMatch(sekcja(PL, 'id="dane"', '<!-- 3 -->'), /wyłącznie u uczestników wyprawy/); assert.doesNotMatch(sekcja(EN, 'What we collect and why', '<!-- 3 -->'), /only for expedition participants/);
  /* blizna-469: polityka mówi „usuwamy”, więc baza MUSI kasować: wyzwalacz na cofnięcie zgody i na profil prywatny */
  assert.doesNotMatch(TPL, /od razu przestaje być pokazywana innym/); assert.doesNotMatch(TEN, /immediately stops being shown to others/);
  const m = czytaj('supabase/migrations/20261244_trasy_mapa.sql');
  assert.match(m, /create trigger athletes_trasy_mapa_kasuj after update of trasy_publiczne, is_public on public\.athletes/);
  assert.match(m, /if new\.trasy_publiczne is not true or new\.is_public is not true then\n\s*delete from public\.trasy_mapa where athlete_id = new\.id;/);
  assert.match(czytaj('supabase/functions/_shared/trasy-mapa-dociagnij.mjs'), /export const DNI = 30,/, 'polityka mówi o ostatnich 30 dniach');
  /* blizna-480: zdanie o liście braw (decyzja Filipa 2.12: bez zmiany prywatności z 1.12) i ta sama reguła w bazie */
  assert.ok(PL.includes('<p id="brawa"><strong>Brawa.</strong> Gdy dajesz brawo, Twoje imię (i zdjęcie, jeśli masz profil publiczny) zobaczą na liście braw osoby, które widzą ten wpis; przy profilu prywatnym Twoje imię widzi tylko autor wpisu, a inni widzą jedynie, ile osób dało brawa.</p>'));
  assert.ok(EN.includes('<p id="brawa"><strong>Claps.</strong> When you give a clap, your first name (and photo, if your profile is public) appears on the list of claps to people who can see that entry; with a private profile only the author of the entry sees your name, and others see only how many people clapped.</p>'));
  assert.ok(PL.includes('<li><strong>Uzupełnienie z 2 grudnia 2026 (brawa)</strong> (sekcja 6): kto widzi Twoje imię na liście braw.</li>'));
  assert.ok(EN.includes('<li><strong>Addition of 2 December 2026 (claps)</strong> (section 6): who sees your name on the list of claps.</li>'));
  { const mig = czytaj('supabase/migrations/20261247_spolecznosc_brawa_powiadomienia.sql');
    assert.ok(mig.includes('(a.is_public is true or v_autor or coalesce(b.kto = v_ja, false)) as widac'), 'baza: prywatnego widzi tylko autor (i on sam), jak pisze polityka');
    assert.ok(mig.includes("case when a.is_public is true then a.id end as id") && mig.includes("case when a.is_public is true then (select extract(epoch"), 'baza: zdjęcie i link tylko przy profilu publicznym'); }
  /* blizna-479: polityka mówi, że inni widzą na mapie tylko linię bez początku i końca i bez startu i mety: tak musi robić arkusz cudzego treningu */
  assert.doesNotMatch(TPL, /Mapy ze współrzędnymi Twojego treningu nie widzi nikt poza Tobą/); assert.doesNotMatch(TEN, /The map with the coordinates of your workout is visible to no one but you/);
  const wsp = czytaj('s' + 'b.js');
  assert.match(wsp, /window\._icuMapaPokaz\(log, sek, b, inf, \{ odcinki: odcinki, bezZnacznikow: true \}\)/, 'cudzy trening: mapa z linii publicznej, bez znaczników');
  assert.match(wsp, /const p = await sb\.rpc\('trasa_mapa', \{ p_log: log\.id \}\);/, 'linia obcego wyłącznie przez funkcję sprawdzającą zgodę');
  /* przełącznik w profilu nazywa się tak, jak pisze polityka */
  const profil = czytaj('profil.html');
  assert.ok(profil.includes('Pokazuj moje trasy na mapie innym.')); assert.ok(TPL.includes('„Pokazuj moje trasy na mapie innym”')); assert.ok(TEN.includes('“Pokazuj moje trasy na mapie innym”'));
});

test('(3) odbiorcy: każdy podmiot w obu wersjach, z tym, co widzi, i tym, czego nie widzi', () => {
  for (const nazwa of ['Supabase', 'intervals.icu', 'Google', 'Gemini', 'Anthropic', 'Claude', 'OpenFreeMap', 'jsDelivr', 'Google Fonts', 'Resend', 'Giphy', 'GitHub Pages']) {
    assert.ok(TPL.includes(nazwa), 'PL: ' + nazwa); assert.ok(TEN.includes(nazwa), 'EN: ' + nazwa);
  }
  /* każdy podmiot ma WŁASNY nagłówek w sekcji 5 (sama wzmianka w liście zmian nie wystarcza) */
  const naglowki = (h) => [...h.matchAll(/<div class="svc-name">([\s\S]*?)<\/div>/g)].map((m) => tekst(m[1])).join(' | ');
  for (const [h, jezyk] of [[PL, 'PL'], [EN, 'EN']]) for (const nazwa of ['Supabase', 'intervals.icu', 'Google (', 'Anthropic (', 'OpenFreeMap', 'jsDelivr', 'Google Fonts', 'Resend', 'Giphy', 'GitHub Pages', 'Garmin Connect'])
    assert.ok(naglowki(h).includes(nazwa), jezyk + ': brak nagłówka odbiorcy „' + nazwa + '”');
  const s5pl = sekcja(PL, 'id="integracje"', '<!-- 6 -->'), s5en = sekcja(EN, 'Who we share data with', '<!-- 6 -->');
  assert.match(s5pl, /OpenFreeMap[^.]*\.[^]*widzi Twój adres IP i to, jaki fragment mapy oglądasz[^]*Nie widzi samej trasy/); assert.match(s5en, /OpenFreeMap[^]*sees your IP address and which part of the map you are viewing[^]*does not see the route itself/);
  assert.match(s5pl, /jsDelivr[^]*widzi przy tym Twój adres IP[^]*Nie widzi Twojego konta, treningów ani tras/); assert.match(s5en, /jsDelivr[^]*sees your IP address[^]*does not see your account, workouts or routes/);
  assert.match(s5pl, /Google \(Gemini\) : asystent „Okienko”|Google \(Gemini\): asystent „Okienko”/); assert.match(s5en, /Google \(Gemini\) ?: the “Okienko” assistant/);
  assert.match(s5pl, /Anthropic \(Claude\) ?: raporty, plany i analizy/); assert.match(s5en, /Anthropic \(Claude\) ?: reports, plans and analyses/);
  assert.match(s5pl, /Żaden z dostawców AI nie dostaje kształtu ani współrzędnych Twoich tras/); assert.match(s5en, /Neither AI provider receives the shape or the coordinates of your routes/);
  assert.doesNotMatch(TPL, /Zewnętrzni dostawcy usług sztucznej inteligencji/); assert.doesNotMatch(TEN, /External artificial-intelligence service providers/);
});

test('(4) polityka zgadza się z kodem: dostawcy AI, kafle, biblioteki, promień ucięcia, mapa tylko dla właściciela i trenera', () => {
  /* dostawcy AI: dokładnie te dwa adresy w funkcjach; nowy dostawca = dopisz go do polityki i tutaj */
  const ZNANE = { 'api.anthropic.com': 'Anthropic', 'generativelanguage.googleapis.com': 'Google' };
  const adresyAI = new Set();
  for (const p of pliki('supabase/functions', /\.(ts|mjs)$/)) for (const m of czytaj(p).matchAll(/https:\/\/((?:api\.anthropic\.com|generativelanguage\.googleapis\.com|api\.openai\.com|api\.x\.ai|api\.mistral\.ai|api\.groq\.com|api\.cohere\.[a-z]+|openrouter\.ai|api\.deepseek\.com|api\.perplexity\.ai))/g)) adresyAI.add(m[1]);
  assert.deepEqual([...adresyAI].sort(), Object.keys(ZNANE).sort(), 'dostawcy AI w funkcjach: ' + [...adresyAI].join(', '));
  /* kafle mapy: tylko OpenFreeMap */
  const styl = JSON.parse(czytaj('assets/mapa/mapa-noc.json'));
  for (const z of Object.values(styl.sources)) assert.match(z.url, /^https:\/\/tiles\.openfreemap\.org\//); assert.match(styl.glyphs, /^https:\/\/tiles\.openfreemap\.org\//);
  /* biblioteki z obcych sieci na stronach: tylko jsDelivr (i czcionki Google); nic z unpkg ani cdnjs */
  const strony = fs.readdirSync(KORZEN).filter((n) => /\.html$/.test(n)).concat(pliki('js', /\.m?js$/), ['s' + 'b.js']);
  const hosty = new Set();
  for (const p of strony) for (const m of czytaj(p).matchAll(/(?:src|href)=["'](https:\/\/[^"'\/]+)\/[^"']*\.(?:js|mjs|css)["'?]|["'](https:\/\/(?:cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com)[^"']*)["']/g)) hosty.add(new URL(m[1] || m[2]).host);
  for (const h of hosty) assert.ok(['cdn.jsdelivr.net', 'fonts.googleapis.com'].includes(h) || h.endsWith('.supabase.co') || h.endsWith('github.io'), 'skrypt albo arkusz z hosta, którego nie ma w polityce: ' + h);
  assert.ok(hosty.has('cdn.jsdelivr.net'));
  /* promień ucięcia z polityki = stałe w kodzie */
  const ksz = czytaj('supabase/functions/_shared/trasa-ksztalt.mjs');
  assert.match(ksz, /R_BAZA_M = 400, R_ROZRZUT_M = 100,/, 'polityka mówi 400–500 m');
  /* mapa: funkcja oddaje ślad tylko właścicielowi i trenerowi i niczego nie zapisuje */
  const ef = czytaj('supabase/functions/intervals-activity-detail/index.ts'), g = ef.slice(ef.indexOf('if (body.mapa === true) {'), ef.indexOf('const { data: cached }'));
  assert.match(g, /^if \(body\.mapa === true\) \{\n\s*if \(!swoj\) return JBezZapisu\(403,/); assert.doesNotMatch(g, /\.upsert\(|\.insert\(|\.update\(|console\./);
  /* główne ekrany bez czcionek Google (tak mówi polityka) */
  for (const p of ['zawodnik.html', 'profil.html', 'kalendarz.html', 'trener.html']) assert.ok(!czytaj(p).includes('fonts.googleapis.com'), p);
});

test('(5) linki do polityki: przy przełączniku zgody w profilu i w menu Dziś; żadnych nowych adresów ani identyfikatorów', () => {
  const profil = czytaj('profil.html'), wiersz = profil.slice(profil.indexOf('id="trasy-privacy-row"'), profil.indexOf('</div>\n', profil.indexOf('id="trasy-privacy-link"')));
  assert.match(wiersz, /id="trasy-privacy-btn"/); assert.match(wiersz, /<a id="trasy-privacy-link" href="privacy\.html"[^>]*>Polityka prywatności<\/a>/);
  assert.match(czytaj('js/dzis-nowy.mjs'), /href="privacy\.html"/, 'Dziś prowadzi do polityki');
  assert.match(EN, /href="privacy\.html">Polish version<\/a>/);
  /* adresy e-mail: tylko ten, który był w wersji 1.3 (porównanie po skrócie, żeby nie powtarzać adresu w teście) */
  const skrot = (x) => crypto.createHash('sha256').update(x.toLowerCase()).digest('hex').slice(0, 16);
  for (const [n, h] of [['privacy.html', PL], ['privacy-en.html', EN]]) {
    const adresy = h.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || [];
    assert.equal(adresy.length, 4, n + ': liczba wystąpień adresu jak w 1.3'); for (const a of adresy) assert.equal(skrot(a), '1690f0f934bd369e', n + ': nowy adres e-mail');
    assert.doesNotMatch(h, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, n + ': identyfikator');
    assert.doesNotMatch(tekst(h), /\b(?:tel\.?|telefon:|NIP:|PESEL|ul\. )\s*\d/i, n + ': nowe dane kontaktowe');
  }
});
