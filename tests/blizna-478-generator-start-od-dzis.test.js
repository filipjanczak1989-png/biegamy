// Blizna #478 (2.12.2026) — generator planu: plan od dziś („tydzień 0”), przycisk zawsze widoczny, krótkie podsumowanie, tempo celu
// w dystansie użytkownika.
//
//   Zrzuty Filipa z telefonu 2.12:
//   1) Plan ułożony w środę zaczynał się w następny poniedziałek, więc po zapisie „Dziś” dalej mówiło „Dziś bez planu / Ułóż plan”.
//      Teraz dni od dziś do niedzieli wypełnia „tydzień 0”: same spokojne biegi, w te same dni tygodnia co w 1. tygodniu planu, o długości
//      najkrótszego spokojnego biegu z 1. tygodnia; gdy dziś jest już wpis, od jutra. Pełne tygodnie i wszystkie reguły silnika bez zmian:
//      tydzień 0 wraca w osobnym polu wyniku i idzie tylko do kalendarza (baza nie przyjmuje jednostki planu z numerem tygodnia 0).
//   2) „Ułóż plan” i „Zapisz do kalendarza” leżały pod zgięciem ekranu (zmierzone przy 360 × 640: 723 px i 985 px). Teraz są w pasku
//      przyklejonym do dołu okna; wynik zaczyna się od trzech liczb, a cały plan dzień po dniu jest zwinięty pod „Zobacz cały plan”.
//   3) Przy celu 22:00 na 5 km podsumowanie mówiło „4:34/km na dziesiątce”: równoważnik, którego nikt nie biegł. Teraz „4:24/km na 5 km”.
//   4) Tempa w kalendarzu muszą być tymi z podglądu: pilnuje tego test (przykład: cel 20:00 na 5 km daje tempo progowe 4:14 w podglądzie i w kalendarzu).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const G = require('../js/generator-planu.js');
const STRONA = fs.readFileSync(path.join(KORZEN, 'zawodnik.html'), 'utf8').replace(/\r\n/g, '\n');
const wytnij = (od, doT) => { const a = STRONA.indexOf(od), b = STRONA.indexOf(doT, a + 1); assert.ok(a >= 0 && b > a, 'blok: ' + od); return STRONA.slice(a, b); };
const goly = (x) => JSON.parse(JSON.stringify(x));
const we = (today, dod) => Object.assign({ dystans: '5k', dataStartu: '2027-03-27', dniWTygodniu: 4, today, poziom: { p10sec: null, wyniki: [{ dystans_km: 10, czas_s: 2640 }], objetoscTygodniowa: 35 }, celCzasowy: 1200, bol: null }, dod || {});
const dzien = (iso) => new Date(iso + 'T00:00:00Z').getUTCDay();
const plus = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);

test('(1) plan od dziś: tydzień 0 w dni biegowe 1. tygodnia, same spokojne biegi; poniedziałek, środa, sobota, niedziela, dzień z wpisem, przełom miesiąca i roku', () => {
  for (const [today, wpis, pierwszy, oczek, opis] of [
    ['2026-11-30', false, null, [], 'poniedziałek: plan zaczyna się dziś, tygodnia 0 nie ma'],
    ['2026-12-02', false, '2026-12-02', ['B', 'w', 'B', 'w', 'B'], 'środa'],
    ['2026-12-05', false, '2026-12-05', ['w', 'B'], 'sobota'],
    ['2026-12-06', false, '2026-12-06', ['B'], 'niedziela'],
    ['2026-12-02', true, '2026-12-03', ['w', 'B', 'w', 'B'], 'środa z dzisiejszym wpisem: od jutra'],
    ['2026-12-06', true, null, [], 'niedziela z wpisem: nie ma czego wypełniać'],
    ['2026-11-30', true, null, [], 'poniedziałek z wpisem: plan bez zmian'],
    ['2026-11-28', false, '2026-11-28', ['w', 'B'], 'sobota, przełom miesiąca'],
    ['2026-12-30', false, '2026-12-30', ['B', 'w', 'B', 'w', 'B'], 'środa, przełom roku (30.12 → 3.01)'],
  ]) {
    const r = G.uloz(we(today, wpis ? { dzisJestWpis: true } : {})); assert.equal(r.ok, true, opis);
    const z = r.tydzienZero, t1 = r.treningi.filter((x) => x.week_number === 1);
    assert.deepEqual(z.map((x) => (x.workout_type === 'Odpoczynek' ? 'w' : 'B')), oczek, opis);
    /* pełne tygodnie nietknięte: ta sama lista co bez tygodnia 0, od poniedziałku, numery od 1 */
    assert.equal(r.treningi[0].week_number, 1, opis); assert.equal(dzien(r.treningi[0].date), 1, opis); assert.equal(r.plan.start_date, r.treningi[0].date, opis);
    assert.ok(r.treningi.every((x) => x.week_number >= 1), opis + ': tydzień 0 nie miesza się z jednostkami planu');
    if (!z.length) { assert.equal(r.meta.tydzienZero, null, opis); continue; }
    assert.equal(z[0].date, pierwszy, opis); assert.equal(z[z.length - 1].date, plus(r.treningi[0].date, -1), opis + ': do niedzieli przed 1. tygodniem');
    z.forEach((x, i) => { assert.equal(x.date, plus(pierwszy, i), opis + ': dni po kolei, bez dziur'); assert.equal(x.day_of_week, dzien(x.date)); assert.equal(x.week_number, 0); });
    const dniBiegowe = new Set(t1.filter((x) => x.workout_type !== 'Odpoczynek').map((x) => x.day_of_week));
    const kmMin = Math.min(...t1.filter((x) => x.workout_type === 'Bieg spokojny').map((x) => x.target_distance_km));
    for (const x of z) {
      assert.ok(['Bieg spokojny', 'Odpoczynek'].includes(x.workout_type), opis + ': bez akcentów i bez wybiegania (' + x.workout_type + ')');
      assert.equal(x.workout_type === 'Bieg spokojny', dniBiegowe.has(x.day_of_week), opis + ': biegowy dzień tygodnia jak w 1. tygodniu (' + x.date + ')');
      if (x.workout_type === 'Bieg spokojny') { assert.equal(x.target_distance_km, kmMin, 'najkrótszy spokojny z 1. tygodnia'); assert.equal(x.target_pace, r.meta.tempa.E + '/km', 'tempo spokojne planu'); }
      else { assert.equal(x.target_distance_km, null); assert.equal(x.target_pace, null); }
    }
    const biegi = z.filter((x) => x.workout_type === 'Bieg spokojny');
    assert.deepEqual(goly(r.meta.tydzienZero), { od: pierwszy, biegow: biegi.length, km: Math.round(biegi.length * kmMin * 10) / 10 }, opis);
  }
  /* wynik z tygodniem 0 i bez niego ma identyczne pełne tygodnie i identyczny plan */
  const a = G.uloz(we('2026-12-02')), b = G.uloz(we('2026-12-02', { dzisJestWpis: true }));
  assert.deepEqual(goly(a.treningi), goly(b.treningi)); assert.deepEqual(goly(a.plan), goly(b.plan));
});

test('(2) tydzień 0 sam w sobie: nie wymyśla długości, nie wypełnia miesięcy przed odroczonym planem, nie zostawia tygodnia z samych dni wolnych', () => {
  const t1 = (od) => [0, 1, 2, 3, 4, 5, 6].map((i) => { const d = plus(od, i), bieg = [1, 3, 5].includes(dzien(d)); return { date: d, day_of_week: dzien(d), week_number: 1, workout_type: bieg ? (dzien(d) === 3 ? 'Tempo' : 'Bieg spokojny') : 'Odpoczynek', description: 'Wolne.', target_distance_km: bieg ? (dzien(d) === 1 ? 7 : 9) : null, target_pace: bieg ? '5:30/km' : null }; });
  const tyg = t1('2026-12-07');
  const z = G.tydzienZero({ today: '2026-12-03', treningi: tyg, tempoE: '5:40' });
  assert.deepEqual(z.treningi.map((x) => x.date.slice(8) + (x.workout_type === 'Odpoczynek' ? 'w' : 'B' + x.target_distance_km)), ['03w', '04B7', '05w', '06w'], 'czwartek: biegowy jest tylko piątek; środa (akcent) też byłaby spokojna, ale już minęła');
  assert.equal(z.treningi[1].target_pace, '5:40/km'); assert.deepEqual(goly(z.info), { od: '2026-12-03', biegow: 1, km: 7 });
  assert.deepEqual(G.tydzienZero({ today: '2026-12-01', treningi: tyg, tempoE: '5:40' }).treningi.filter((x) => x.workout_type !== 'Odpoczynek').map((x) => x.date.slice(8) + x.workout_type), ['02Bieg spokojny', '04Bieg spokojny'], 'dzień akcentu z 1. tygodnia w tygodniu 0 jest spokojnym biegiem');
  const pusto = (o, co) => assert.deepEqual(goly(G.tydzienZero(o)), { treningi: [], info: null }, co);
  pusto({ today: '2026-12-05', treningi: tyg, tempoE: '5:40' }, 'zostały same dni wolne (sobota, niedziela): bez pustego tygodnia');
  pusto({ today: '2026-11-20', treningi: tyg, tempoE: '5:40' }, 'plan rusza później niż w najbliższy poniedziałek');
  pusto({ today: '2026-12-07', treningi: tyg, tempoE: '5:40' }, 'dziś zaczyna się 1. tydzień');
  pusto({ today: '2026-12-03', treningi: tyg.map((x) => (x.workout_type === 'Bieg spokojny' ? Object.assign({}, x, { workout_type: 'Wybieganie' }) : x)), tempoE: '5:40' }, '1. tydzień bez spokojnego biegu: długości nie zgadujemy');
  pusto({ today: '2026-12-03', treningi: [], tempoE: '5:40' }, 'brak planu'); pusto(null, 'brak danych'); pusto({ treningi: tyg }, 'brak dzisiejszej daty');
  assert.equal(G.tydzienZero({ today: '2026-12-04', treningi: tyg }).treningi[0].target_pace, null, 'bez tempa spokojnego nie wpisujemy zmyślonego');
});

test('(3) tempo celu mówimy w dystansie użytkownika, bez równoważnika na 10 km', () => {
  for (const [dystans, cel, zdanie] of [['5k', 22 * 60, 'Tempa liczone z Twojego celu (4:24/km na 5 km).'], ['5k', 20 * 60, 'Tempa liczone z Twojego celu (4:00/km na 5 km).'], ['10k', 50 * 60, 'Tempa liczone z Twojego celu (5:00/km na 10 km).'],
    ['half', 105 * 60, 'Tempa liczone z Twojego celu (4:59/km w półmaratonie).'], ['marathon', 4 * 3600, 'Tempa liczone z Twojego celu (5:41/km w maratonie).']])
    assert.equal(G._tempoCeluZdanie({ dystans, celCzasowy: cel }), zdanie);
  assert.equal(G._tempoCeluZdanie({ dystans: 'nieznany', celCzasowy: 1200 }), 'Tempa liczone z Twojego celu.'); assert.equal(G._tempoCeluZdanie({ dystans: '5k', celCzasowy: 0 }), 'Tempa liczone z Twojego celu.');
  const r = G.uloz(we('2026-12-02'));
  assert.ok(r.plan.ai_summary.includes('Tempa liczone z Twojego celu (4:00/km na 5 km).'), r.plan.ai_summary);
  assert.doesNotMatch(r.plan.ai_summary, /na dziesiątce/);
  const bezCelu = G.uloz(we('2026-12-02', { celCzasowy: null })); assert.match(bezCelu.plan.ai_summary, /Tempa liczone z Twojego biegu na 10 km \(4:24\/km\)\./, 'bez celu zdanie mówi o biegu, z którego liczymy');
});

test('(4) tempa w kalendarzu są tempami z podglądu: każdy typ treningu niesie swoją strefę z „Twoich temp”', () => {
  const STREFA = { 'Bieg spokojny': 'E', 'Wybieganie': 'E', 'Tempo': 'T', 'Interwały': 'I' };
  for (const [opis, wejscie] of [['cel 20:00 na 5 km, 44:00 na 10 km, 35 km/tydz', we('2026-12-02')], ['bez celu', we('2026-12-02', { celCzasowy: null })], ['półmaraton 5 dni', we('2026-12-02', { dystans: 'half', celCzasowy: null, dniWTygodniu: 5 })], ['10 km z celem', we('2026-12-02', { dystans: '10k', celCzasowy: 43 * 60 })]]) {
    const r = G.uloz(wejscie); assert.equal(r.ok, true, opis + (r.ok ? '' : ': ' + r.sciana.kod));
    const typy = new Set();
    for (const t of r.tydzienZero.concat(r.treningi)) {
      if (t.workout_type === 'Odpoczynek' || t.target_pace == null) continue;
      const s = STREFA[t.workout_type]; typy.add(t.workout_type);
      if (s) assert.equal(t.target_pace, r.meta.tempa[s] + '/km', opis + ': ' + t.workout_type + ' ' + t.date);
      else assert.ok(Object.values(r.meta.tempa).some((x) => x + '/km' === t.target_pace), opis + ': tempo treningu „' + t.workout_type + '” spoza „Twoich temp”: ' + t.target_pace);
    }
    assert.ok(typy.has('Bieg spokojny') && typy.has('Tempo'), opis + ': plan ma spokojne i tempo');
  }
  const f = G.uloz(we('2026-12-02'));
  assert.equal(f.meta.tempa.T, '4:14'); assert.equal(f.treningi.find((x) => x.date === '2026-12-09').target_pace, '4:14/km', '„Tempo 6 km 4:14/km” w kalendarzu to tempo progowe z podglądu');
});

test('(5) strona: „dziś jest wpis” idzie do silnika; do kalendarza trafia tydzień 0 i pełne tygodnie, jednostkami planu są tylko pełne tygodnie', () => {
  const poziom = wytnij('async function _genZbierzPoziom() {', 'async function genUlozPlan() {');
  assert.match(poziom, /const _dzisK = _genKluczDaty\(new Date\(\)\);\n\s*const dzisJestWpis = rows\.some\(function \(l\) \{ return l\.logged_at && _genKluczDaty\(new Date\(l\.logged_at\)\) === _dzisK; \}\);/, 'data lokalna, nie UTC');
  assert.match(poziom, /objetoscTygodniowa: km4 > 0 \? km4 \/ 4 : null, dzisJestWpis: dzisJestWpis \};/);
  assert.match(STRONA, /celCzasowy: _czasZPol\('gen-cel'\),\n\s*dzisJestWpis: poziom\.dzisJestWpis === true,/);
  const zapis = wytnij('async function genZapiszPlan() {', 'window.genZapiszPlan = genZapiszPlan;');
  assert.match(zapis, /const wszystkie = _genWszystkieTreningi\(w\);\n\s*const odDaty = wszystkie\.length && wszystkie\[0\]\.date < w\.plan\.start_date \? wszystkie\[0\]\.date : w\.plan\.start_date;/);
  assert.equal(zapis.split(".gte('date', odDaty)").length - 1, 2, 'odczyt i zastępowanie planowanych od pierwszego dnia tygodnia 0'); assert.equal(zapis.split(".gte('date', w.plan.start_date)").length - 1, 0);
  assert.match(zapis, /const doKalendarza = wszystkie\.map\(t => \(\{/); assert.match(zapis, /const jednostki = w\.treningi\.map\(t => \(\{/, 'jednostki planu bez tygodnia 0 (baza: numer tygodnia większy od zera)');
  /* funkcje podsumowania z prawdziwej strony */
  const kod = wytnij('function _genWszystkieTreningi(w) {', 'async function genZapiszPlan() {');
  const ctx = { window: { escapeHtml: (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])) }, _genKluczDaty: () => '2026-12-02', Math, Object, Number, String, Date };
  vm.runInNewContext(kod + '\n;globalThis.F = { _genWszystkieTreningi, _genPodsumowanieDane, _genPodsumowanieHtml, _genIleBiegow, _genTydzienZeroHtml };', ctx);
  const r = G.uloz(we('2026-12-02')), F = ctx.F;
  assert.equal(F._genWszystkieTreningi(r).length, r.tydzienZero.length + r.treningi.length); assert.equal(F._genWszystkieTreningi(r)[0].date, '2026-12-02'); assert.equal(F._genWszystkieTreningi(null).length, 0);
  const d = goly(F._genPodsumowanieDane(r));
  assert.deepEqual(d, { tygodnie: r.meta.tygodnie, dni: 4, kmStart: Math.round(r.meta.objetosciTygodni[0]), kmSzczyt: Math.round(Math.max(...r.meta.objetosciTygodni)), zero: { od: '2026-12-02', biegow: 3, km: 24 } });
  const html = F._genPodsumowanieHtml(r);
  assert.match(html, /<div class="gen-liczby"><div><b>16<\/b><span>tygodni<\/span><\/div><div><b>4<\/b><span>dni w tygodniu<\/span><\/div><div><b>\d+ <span class="ik ik-strzalka" aria-hidden="true"><\/span> \d+<\/b><span>km w tygodniu<\/span><\/div><\/div>/);
  assert.ok(html.includes('<p class="gen-zero">Zaczynasz dziś: do niedzieli 3 spokojne biegi (24 km). Pełne tygodnie od poniedziałku.</p>'), html);
  assert.ok(F._genPodsumowanieHtml(G.uloz(we('2026-12-02', { dzisJestWpis: true }))).includes('Zaczynasz jutro: do niedzieli 2 spokojne biegi (16 km).'));
  assert.ok(!F._genPodsumowanieHtml(G.uloz(we('2026-11-30'))).includes('gen-zero'), 'poniedziałek: bez zdania o tygodniu 0');
  assert.deepEqual([1, 2, 4, 5, 7].map((n) => F._genIleBiegow(n)), ['1 spokojny bieg', '2 spokojne biegi', '4 spokojne biegi', '5 spokojnych biegów', '7 spokojnych biegów']);
  const z = F._genTydzienZeroHtml(r); assert.equal((z.match(/class="gen-zero-dzien"/g) || []).length, 5); assert.ok(z.includes('<span>środa, 02.12</span><span>spokojny bieg 8 km · 5:08/km</span>')); assert.ok(z.includes('<span>czwartek, 03.12</span><span>wolne</span>'));
  assert.equal(F._genTydzienZeroHtml(G.uloz(we('2026-11-30'))), '');
});

test('(6) przycisk zawsze widoczny: pasek przyklejony do dołu okna w formularzu i na wyniku; wynik zaczyna się od liczb, cały plan jest zwinięty', () => {
  const styl = wytnij('<!-- blizna-477 (2.12.2026): formularz generatora czytelny na telefonie.', '</style>');
  const regula = (sel) => { const i = styl.indexOf('\n' + sel + '{'); assert.ok(i >= 0, 'brak reguły ' + sel); return styl.slice(i + sel.length + 2, styl.indexOf('}', i)); };
  const pasek = regula('#gen-modal .gen-pasek');
  assert.match(pasek, /position:sticky;bottom:-24px;/, 'do samej krawędzi okna (okno ma 24 px wewnętrznego marginesu; przy bottom:0 pod paskiem prześwitywała treść)');
  assert.match(pasek, /margin:16px -24px -24px;/); assert.match(pasek, /background:var\(--card\)/, 'pasek nieprzezroczysty: treść przewija się pod nim');
  const guzik = regula('#gen-modal .gen-pasek button'); assert.ok(Number(/min-height:(\d+)px/.exec(guzik)[1]) >= 44); assert.match(guzik, /white-space:nowrap/, '„Zapisz do kalendarza” w jednej linii');
  const formularz = wytnij('<div id="gen-form">', '<div id="gen-wynik"');
  assert.match(formularz, /<div class="gen-pasek">\n\s*<button onclick="closeGenModal\(\)"[^>]*>Anuluj<\/button>\n\s*<button id="gen-submit" onclick="genUlozPlan\(\)"/);
  const wynik = wytnij("window._genWynik = w;          // trzymamy do zapisu", "form.style.display = 'none'; box.style.display = 'block';");
  assert.match(wynik, /\+ '<div class="gen-pasek">'\n\s*\+\s+'<button onclick="_genWrocDoFormularza\(\)"[^\n]*\n\s*\+\s+'<button id="gen-zapisz" onclick="genZapiszPlan\(\)"/);
  assert.ok(wynik.indexOf('_genPodsumowanieHtml(w)') > 0 && wynik.indexOf('_genPodsumowanieHtml(w)') < wynik.indexOf('esc(p.ai_summary)') && wynik.indexOf('esc(p.ai_summary)') < wynik.indexOf('<details class="gen-caly">'), 'kolejność: liczby, zdanie, tempa, zwinięty plan');
  assert.match(wynik, /<details class="gen-caly"><summary>Zobacz cały plan <span class="ik ik-prawo" aria-hidden="true"><\/span><\/summary><div class="gen-caly-srodek">'\n\s*\+\s+_genTydzienZeroHtml\(w\)\n\s*\+\s+\(window\.PLANVIEW \? window\.PLANVIEW\.render\(p, w\.treningi,/);
  assert.doesNotMatch(wynik, /<details class="gen-caly" open/, 'plan dzień po dniu domyślnie zwinięty');
  assert.doesNotMatch(wynik, />JEDNOSTEK<|>KM ŁĄCZNIE<|>TYGODNI</, 'stare trzy liczby wersalikami zastąpione');
  assert.ok(Number(/min-height:(\d+)px/.exec(regula('#gen-modal details.gen-caly > summary'))[1]) >= 44);
  assert.match(styl, /#gen-modal #gen-wynik \[style\*="font-size:9px"\],#gen-modal #gen-wynik \[style\*="font-size:10px"\],#gen-modal #gen-wynik \[style\*="font-size:11px"\]\{font-size:12px!important\}/, 'stare etykiety wyniku co najmniej 12 px');
  assert.match(styl, /#gen-modal #gen-wynik \[style\*="tabular-nums"\]\{font-family:'DM Sans',sans-serif!important;/);
  for (const sel of styl.match(/^[^{\n/]+\{/gm) || []) assert.ok(sel.split(',').every((s) => s.trim().startsWith('#gen-modal')), 'reguła poza generatorem: ' + sel);
});
