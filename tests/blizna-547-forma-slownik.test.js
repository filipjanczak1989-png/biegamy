/* BLIZNA 547 (Filip 8.12.2026, runda 2 zakładki Forma): jeden słownik w całej zakładce i polskie znaki.
   Skąd blizna: po wdrożeniu wariantu B kafle mówiły „TSB, CTL, ATL”, przełączniki wykresu „forma świeża, forma długa”,
   wiersz „kondycja”, a pod kaflami stało „do miesiaca temu” i „duzo swiezszy niz miesiac temu”.
   Zasady, których pilnuje ten plik:
   1) w zakładce są trzy słowa: forma, kondycja, zmęczenie; skróty zostają tylko w treści objaśnień (ikonka „i”);
   2) teksty kafli mają polskie znaki, a „wypoczęty” nie opisuje zmęczenia;
   3) legenda i dymek wykresu mówią tym samym słownikiem; linie prognozy mają „(prognoza)” i nie wchodzą do legendy;
   4) nazwa stanu w wierszu „Forma teraz” i na kaflu pochodzi z progów js/forma-zdanie.mjs;
   5) wiersz „Więcej” mówi „kalendarz”, nie „mapa”. */
'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const SB = czytaj('sb' + '.js'), STRONA = czytaj('zawodnik.html');
const wytnij = (t, od, doo) => { const a = t.indexOf(od); assert.ok(a >= 0, 'brak: ' + od); const b = t.indexOf(doo, a + od.length); assert.ok(b > a, 'brak końca: ' + doo); return t.slice(a, b); };
const RYSOWNIK = wytnij(SB, 'window.renderFormaForAthlete = ', '\n  window._renderFormaWeekly = ');
const SEKCJA = wytnij(STRONA, '<div id="section-forma"', '(function resolveDataIc(){');
/* teksty w cudzysłowach bez komentarzy: to, co może trafić na ekran */
const napisy = (kod) => [...kod.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"])\/\/[^\n]*/g, '$1').matchAll(/'((?:[^'\\\n]|\\.)*)'/g)].map((m) => m[1]);
const BEZ_OGONKOW = /\b(miesiac|miesiaca|swiez\w*|wypoczet\w*|zmeczen\w*|obciazeni\w*|przeciazeni\w*|wieksz\w*|nizsz\w*|rosnie|duzo|niz|rowno|ciezk\w*|dzis|cialo|wysilek|nog)\b/i;

test('(1) kafle: polskie znaki, słownik forma, kondycja, zmęczenie; „wypoczęty” nie opisuje zmęczenia', () => {
  const kafle = wytnij(RYSOWNIK, '// CTL tile', '// Strefa interpretacji');
  for (const t of napisy(kafle)) { assert.doesNotMatch(t, BEZ_OGONKOW, 'bez polskich znaków: ' + t); assert.doesNotMatch(t, /\bbaz[aęy]\b|obciążeni|świeżs|TSB|CTL|ATL/, 'poza słownikiem: ' + t); }
  for (const t of ["'kondycja mocno rośnie'", "'kondycja niższa niż miesiąc temu'", "'kondycja bez zmian'", "'dużo większe zmęczenie'", "'dużo mniejsze zmęczenie niż miesiąc temu'", "'zmęczenie bez zmian'"]) assert.equal(kafle.split(t).length, 2, t);
  assert.equal(kafle.split("'% w miesiąc'").length, 3, 'kondycja i zmęczenie');
  assert.match(kafle, /ctlLabelEl\.textContent = ctlTrend > 5 \? 'rośnie' : ctlTrend < -5 \? 'spada' : 'bez zmian';/);
  assert.match(kafle, /atlLabelEl\.textContent = lastAtl > lastCtl \* 1\.2 \? 'wysokie' : lastAtl < lastCtl \* 0\.7 \? 'niskie' : 'typowe';/, 'zmęczenie jest wysokie albo niskie, nie „wypoczęte”');
  assert.doesNotMatch(kafle, /wypoczęt/);
  /* nazwa stanu formy na kaflu: z progów modułu zdań, wstawiona przed wypisaniem */
  const a = RYSOWNIK.indexOf("if (window.BM_FORMA_ZDANIE) tsbLabelText = window.BM_FORMA_ZDANIE.NAZWY[window.BM_FORMA_ZDANIE.stanFormy(lastTsb)];"), b = RYSOWNIK.indexOf('if (tsbLabelEl) tsbLabelEl.textContent = tsbLabelText;');
  assert.ok(a > 0 && b > a && b - a < 200, 'nazwa stanu podmieniona tuż przed wypisaniem'); assert.equal(RYSOWNIK.split('tsbLabelEl.textContent = ').length, 2);
});

test('(2) wykres trendu: legenda i dymek tym samym słownikiem; prognoza z dopiskiem i poza legendą; prognoza na start po polsku', () => {
  const wykres = wytnij(RYSOWNIK, "vm.ctl && { label: '", 'filter: (item)');
  const etykiety = [...wykres.matchAll(/\{ label: '([^']+)',([^\n]*)/g)].map((m) => ({ n: m[1], przerywana: /borderDash/.test(m[2]) }));
  assert.deepEqual(etykiety.map((e) => e.n), ['kondycja', 'forma', 'zmęczenie', 'kondycja (prognoza)', 'zmęczenie (prognoza)', 'forma (prognoza)']);
  for (const e of etykiety) assert.equal(e.przerywana, /\(prognoza\)$/.test(e.n), 'linia przerywana = prognoza: ' + e.n);
  const filtr = /filter: \(item\) => !item\.text\.includes\('([^']+)'\)/.exec(RYSOWNIK); assert.ok(filtr, 'filtr legendy');
  assert.deepEqual(etykiety.filter((e) => !e.n.includes(filtr[1])).map((e) => e.n), ['kondycja', 'forma', 'zmęczenie'], 'w legendzie zostają trzy linie');
  for (const e of [...wykres.matchAll(/label: '([^']*)'/g)].map((m) => m[1]).concat([...RYSOWNIK.matchAll(/(?:label|textContent|zoneText) = '([^']*)'|label: '([^']*)'/g)].map((m) => m[1] || m[2] || ''))) assert.doesNotMatch(e, /projection|TRIMP|Reset|CTL|TSB|ATL|[Ff]orma długa|[Ff]orma świeża/, 'żargon w podpisie: ' + e);
  assert.equal(RYSOWNIK.split("label: 'obciążenie dnia',").length, 2); assert.equal(RYSOWNIK.split("btn.textContent = '⟲ Cały zakres';").length, 2);
  const start = wytnij(RYSOWNIK, 'const ocena = tsbR > 25', "+ ' <span style=");
  for (const t of napisy(start).filter((x) => /[a-ząęłńóśźż]{4}/i.test(x) && !/^#|strong|color/.test(x))) { assert.doesNotMatch(t, /over-rested|optimum|taper|neutralnie|TSB|—/i, t); assert.doesNotMatch(t, BEZ_OGONKOW, t); }
  assert.match(start, /';">forma ' \+ \(tsbR > 0 \? '\+' : ''\) \+ tsbR \+ '<\/strong>'/); assert.match(start, /\['#4ade80','wysoka: tak ma być przed startem'\]/); assert.match(start, /\['#e5e7eb','w rytmie'\]/);
});

test('(3) znaczniki zakładki: kafle, przełączniki i podpisy bez skrótów; objaśnienia zostają pod ikonką „i”', () => {
  const widoczne = SEKCJA.replace(/<!--[\s\S]*?-->/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<script[\s\S]*?<\/script>/g, '');
  const teksty = [...widoczne.matchAll(/>([^<>]+)</g)].map((m) => m[1].trim()).filter(Boolean), tytuly = [...widoczne.matchAll(/title="([^"]*)"/g)].map((m) => m[1]);
  for (const t of teksty.concat(tytuly)) assert.doesNotMatch(t, /\b(TSB|CTL|ATL|TRIMP)\b|FORMA ŚWIEŻA|FORMA DŁUGA|Stres tygodnia|heatmap|Trend formy/i, 'żargon na ekranie: ' + t);
  assert.deepEqual([...widoczne.matchAll(/<span class="forma-toggle-label">([^<]+)<\/span>/g)].map((m) => m[1]), ['FORMA', 'KONDYCJA', 'ZMĘCZENIE']);
  const naglowki = [...widoczne.matchAll(/text-transform:uppercase;color:rgba\(255,255,255,0\.6\);">([^<]+)<\/span>/g)].map((m) => m[1]);
  assert.deepEqual(naglowki.slice(0, 3), ['Forma', 'Kondycja', 'Zmęczenie'], 'nagłówki trzech kafli');
  for (const t of ['title="Co to forma?"', 'title="Co to kondycja?"', 'title="Co to zmęczenie?"', 'title="Co to obciążenie?"', 'title="Co to obciążenie tygodnia?"', 'title="Co to kalendarz aktywności?"']) assert.ok(widoczne.includes(t), t);
  assert.equal(widoczne.split('title="Co to forma?"').length, 3, 'kafel i nagłówek trendu');
  assert.ok(widoczne.includes('alt="">Trend · 90 dni\n')); assert.ok(widoczne.includes('">OBCIĄŻENIE DZIENNE<button')); assert.ok(widoczne.includes('alt="">Obciążenie tygodnia (8 ostatnich)\n'));
  /* objaśnienia pod „i” zostają ze skrótami (tam wolno): ich treść jest kopią pliku pojęć funkcji serwera i pilnuje jej osobny test, więc klucze i tytuły bez zmian */
  for (const t of ["title: 'TSB · Forma świeża',", "title: 'CTL · Forma długa',", "title: 'ATL · Zmęczenie',"]) assert.equal(SB.split(t).length, 2, t);
  for (const k of ['tsb', 'ctl', 'atl', 'trimp', 'weekly_km', 'heatmap']) assert.ok(widoczne.includes("window.showMetricTooltip('" + k + "')"), 'przycisk objaśnienia: ' + k);
});

test('(4) wiersz „Forma teraz”: nazwa stanu z progów modułu zdań; bez modułu sama liczba z podpisem; „Więcej” mówi „kalendarz”', () => {
  const swiat = (zModulem) => { const g = vm.createContext({ document: null, navigator: { onLine: true }, console });
    if (zModulem) vm.runInContext(czytaj('js/forma-zdanie.mjs'), g); vm.runInContext(czytaj('js/forma-zakladka.mjs'), g); return g; };
  const forma = (tsb) => ({ ctl: 52.4, atl: 58.1, tsb, ctl30: 44.2, logow: 40, bezCzasu: 0, bezCzasuId: null, wykres: true, tygodnie: [{ trimp: 210 }], zegarek: null });
  const g = swiat(true), F = g.BM_FORMA_ZAKLADKA, Z = g.BM_FORMA_ZDANIE, nazwa = F.nazwaStanu();
  assert.equal(typeof nazwa, 'function');
  assert.equal(F.wiersze(forma(-5.7), nazwa).forma, 'w rytmie · forma −6'); assert.equal(F.wiersze(forma(25), nazwa).forma, 'wypoczęty · forma +25'); assert.equal(F.wiersze(forma(-18), nazwa).forma, 'zmęczony · forma −18'); assert.equal(F.wiersze(forma(0.2), nazwa).forma, 'w rytmie · forma 0');
  /* granice z modułu, nie wpisane drugi raz */
  assert.equal(nazwa(Z.PROGI.swiezy), Z.NAZWY.rytm); assert.equal(nazwa(Z.PROGI.swiezy + 1), Z.NAZWY.swiezy); assert.equal(nazwa(Z.PROGI.zmeczony), Z.NAZWY.rytm); assert.equal(nazwa(Z.PROGI.zmeczony - 1), Z.NAZWY.zmeczony);
  Z.PROGI.swiezy = 40; assert.equal(F.wiersze(forma(25), nazwa).forma, 'w rytmie · forma +25', 'zmiana progu w module zdań zmienia wiersz');
  const bez = swiat(false).BM_FORMA_ZAKLADKA; assert.equal(bez.nazwaStanu(), null); assert.equal(bez.wiersze(forma(-5.7), bez.nazwaStanu()).forma, 'forma −6');
  assert.equal(F.wiersze(forma(-5.7), (x) => 'INNA').forma, 'inna · forma −6', 'podana funkcja strefy nadal działa');
  const modul = czytaj('js/forma-zakladka.mjs');
  assert.equal(modul.split('wm = wiersze(ff, o.strefa || nazwaStanu());').length, 2, 'wczytanie bierze nazwę stanu z modułu zdań'); assert.doesNotMatch(modul, /formaZoneLabel/, 'pięć dawnych stref (optimum, neutralna, ...) nie wraca do wiersza');
  /* strona: stałe zdań przed zakładką, w pamięci aplikacji bez sieci też */
  assert.equal(STRONA.split('<script src="js/forma-zdanie.mjs"></script><script src="js/forma-zakladka.mjs"></script>').length, 2); assert.equal(STRONA.split('js/forma-zdanie.mjs').length, 2);
  const sw = czytaj('sw.js'); assert.equal(sw.split("\n  '/js/forma-zdanie.mjs',").length, 2); assert.ok(sw.indexOf("'/js/forma-zdanie.mjs'") < sw.indexOf("'/js/forma-zakladka.mjs'"));
  assert.equal(SEKCJA.split('data-fz-nazwa="kalendarz"').length, 2); assert.doesNotMatch(SEKCJA, /data-fz-nazwa="mapa"/);
  assert.deepEqual([...SEKCJA.matchAll(/data-fz-nazwa="([^"]+)"/g)].map((m) => m[1]), ['kalendarz', 'zegarek', 'tętno', 'sygnały', 'baza tlenowa', 'kalorie', 'rodzaje']);
});
