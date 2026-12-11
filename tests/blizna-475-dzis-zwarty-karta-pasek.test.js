// Blizna #475 (2.12.2026) — nowe Dziś „zwarty” (paczka 3, decyzja Filipa 2.12 11:49): pasek tygodnia u góry i zwarta karta treningu.
//
// Cel z planszy gęstości: na 360×640 (551 px nad dolnym menu) widać nagłówek, Zapytaj, pasek Ulicy, całą kartę treningu i postęp tygodnia (km i słupki).
// Same tokeny (474) nie wystarczały: karta od trenera miała 327 px, a km i słupki „Ten tydzień” to ok. 325 px kafla za Ulicą, Skrótami i Ostatnim
// treningiem. Paczka 3: (1) linia „Ten tydzień: …” pod nagłówkiem → przycisk-pasek 52 px z km i planem oraz 7 słupkami dni; pełne zdanie zostaje dla
// czytnika ekranu; dotknięcie = kafel „Ten tydzień”; (2) karta: „· od trenera” w wierszu etykiety, ikona rodzaju 64 px obok rodzaju i celu zamiast
// ikony 44 px nad nimi i sceny w tle (obrazek nie jest pobierany), ciche przyciski obok siebie. Opisu ani wiadomości trenera NIE skracamy (decyzja
// Filipa): dłuższa treść może zepchnąć ciche przyciski pod menu, pasek tygodnia zostaje.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { strona, PROFIL, MODUL } = require('./_dzis-nowy-strona.js');

const plan = (id, date, type, km, status) => ({ id, date, type, distance_km: km, duration_min: null, pace: null, description: 'opis ' + id, status: status || 'planned', plan_source: 'coach', coach_id: 'c-9' });
const log = (iso, typ, km, czas) => ({ logged_at: iso, training_type: typ, distance_km: km, duration: czas });
const PLANY = [plan('p1', '2026-11-23', 'Spokojny', 8, 'done'), plan('p2', '2026-11-24', 'Odpoczynek', null), plan('p3', '2026-11-25', 'Interwały', 10, 'done'), plan('p4', '2026-11-26', 'Tempo', 9), plan('p6', '2026-11-28', 'Spokojny', 5), plan('p7', '2026-11-29', 'Wybieganie', 6)];
const WPISY = [log('2026-11-25T17:10:00+00:00', 'Interwały', 10.2, '52:30'), log('2026-11-24T06:00:00+00:00', 'Rower', 22, '1:05:00'), log('2026-11-23T16:00:00+00:00', 'Spokojny', 8.21, '44:36'), log('2026-11-26T06:00:00+00:00', 'Spokojny', 6.19, '34:00')];
const N = '#dzis-nowy ';

test('(1) szkielet: pasek zamiast linii, wyłączony do czasu danych; pełne zdanie w ukrytym elemencie, widoczne części ukryte przed czytnikiem', () => {
  const s = strona({ trening: PLANY, wpisyTyg: WPISY }); s.B.start();
  assert.match(s.korzen.innerHTML, /<\/header><button type="button" class="dn-tp" data-dn="tydzien-pasek" disabled><span class="dn-ukryte" data-dn="tydzien-linia"><\/span><span class="dn-tp-l" aria-hidden="true"><span class="dn-tp-e">Ten tydzień<\/span><span class="dn-tp-km" data-dn="tydzien-km"><\/span><\/span><span class="dn-tp-sl" data-dn="tydzien-slupki" aria-hidden="true"><\/span><\/button><div class="dn-rzad">/);
  assert.doesNotMatch(s.korzen.innerHTML, /class="dn-tydz"/, 'dawnej linii nie ma');
});

test('(2) z danymi: km z planem jak w kaflu, 7 słupków (plan kreską, zrobione akcentem, dziś wyróżnione), pasek włączony; zdanie dla czytnika jak dawna linia', async () => {
  const s = strona({ trening: PLANY, wpisyTyg: WPISY }); s.B.start(); await s.doKonca();
  assert.equal(s.cz('tydzien-km').innerHTML, '<b>25</b>z 38 km');
  assert.equal(s.cz('tydzien-linia').innerHTML, 'Ten tydzień: <b>25</b> z 38 km · <b>3</b> z 5 treningów', 'pełne zdanie zostaje (czytnik ekranu)');
  const sl = s.cz('tydzien-slupki').innerHTML;
  assert.equal((sl.match(/<span class="dn-tp-d( dzis)?">/g) || []).length, 7, '7 dni');
  assert.equal((sl.match(/ dzis"/g) || []).length, 1, 'dziś jeden');
  assert.deepEqual((sl.match(/<span class="dn-tp-dz">([^<]*)<\/span>/g) || []).map((x) => x.replace(/<[^>]+>/g, '')), ['pn', 'wt', 'śr', 'cz', 'pt', 'sb', 'nd']);
  assert.match(sl, /<i class="plan" style="height:\d+%"><\/i><i class="zrob" style="height:\d+%"><\/i>/, 'dzień z planem i zrobionym: plan pod zrobionym');
  assert.ok(!/class="poprz"/.test(sl), 'bez tygodnia temu (za drobne przy 24 px)');
  for (const m of sl.matchAll(/height:(\d+)%/g)) assert.ok(+m[1] >= 8 && +m[1] <= 100, 'wysokość ' + m[1]);
  assert.equal(s.cz('tydzien-pasek').disabled, false);
});

test('(3) formaty km jak w kaflu „Ten tydzień”: ponad planem „km · plan”, bez planu same km, pusty tydzień bez planu „jeszcze bez treningu”', () => {
  const s = strona(); s.B.start(); const k = s.B.tydzienKmHtml;
  assert.equal(k({ km: 16, planKm: 8, zaplanowane: 1, zrobione: 1, wpisow: 2 }), '<b>16</b>km · plan 8');
  assert.equal(k({ km: 12.4, planKm: 0, zaplanowane: 0, zrobione: 0, wpisow: 2 }), '<b>12</b>km');
  assert.equal(k({ km: 0, planKm: 0, zaplanowane: 0, zrobione: 0, wpisow: 0 }), 'jeszcze bez treningu');
  assert.equal(k({ km: 0, planKm: 30, zaplanowane: 4, zrobione: 0, wpisow: 0 }), '<b>0</b>z 30 km', 'plan bez treningów: 0 z 30');
  assert.equal(k(null), '');
});

test('(4) dotknięcie paska: przewinięcie i fokus na kaflu „Ten tydzień” (jak pasek Ulicy), bez zapytań; schowany kafel = nic', async () => {
  const s = strona({ trening: PLANY, wpisyTyg: WPISY }); s.B.start(); await s.doKonca();
  const k = s.kafel('tydzien'), przew = [], fokus = []; k.scrollIntoView = (o) => przew.push(o); k.focus = (o) => fokus.push(o);
  const przed = s.zapytania.length; s.dotknij('tydzien-pasek'); await s.tik();
  assert.equal(JSON.stringify(przew), JSON.stringify([{ behavior: 'smooth', block: 'start' }])); assert.equal(JSON.stringify(fokus), JSON.stringify([{ preventScroll: true }]));   // obiekty z kontekstu modułu (inny prototyp)
  assert.equal(s.zapytania.length, przed, 'bez zapytań');
  const p = []; k.scrollIntoView = (o) => p.push(o); k.hidden = true; s.dotknij('tydzien-pasek'); assert.deepEqual(p, []);
});

test('(5) pasek w CSS: 52 px, etykieta 12 px, słupki 24 px, cel dotyku cały pasek, fokus widoczny', () => {
  assert.ok(MODUL.includes(N + '.dn-tp{position:relative;display:flex;align-items:center;gap:12px;box-sizing:border-box;width:100%;min-height:52px;margin:0 0 8px;'));
  assert.ok(MODUL.includes(N + ".dn-tp-e{display:block;font:500 12px/1.3 'DM Sans',sans-serif;font-variant-numeric:tabular-nums;"));
  assert.ok(MODUL.includes(N + '.dn-tp-p{position:relative;display:block;width:100%;max-width:16px;height:24px}'));
  assert.ok(MODUL.includes(N + ".dn-tp-dz{font:500 12px/1.1 'DM Sans',sans-serif;font-variant-numeric:tabular-nums;"));
  assert.ok(MODUL.includes(N + '.dn-tp:focus-visible{outline:2px solid var(--st-akcent2);outline-offset:2px}'));
  assert.doesNotMatch(MODUL, /#dzis-nowy \.dn-tydz\{/, 'reguły dawnej linii nie ma');
});

test('(6) karta: „· od trenera” w wierszu etykiety, ikona rodzaju 64 px na siatce obok rodzaju i celu, bez sceny w tle (obrazek nie jest pobierany)', async () => {
  const s = strona({ trening: [plan('t1', '2026-11-26', 'Interwały', 8)], wpisyTyg: [] }); s.B.start(); await s.doKonca();
  const h = s.kafel('trening').innerHTML;
  assert.match(h, /^(?:<div class="dn-baner"[^>]*><\/div>|<div class="dn-pas-karty"[^>]*><img [^>]*><\/div>)?<div class="dn-gora"><div><h2 class="dn-etykieta">Trening na dziś<span class="dn-kto-obok"> · od trenera<\/span><\/h2><\/div><div class="dn-gora-p">/);
  assert.doesNotMatch(h, /class="dn-kto"/, 'bez drugiej linii pod etykietą');
  assert.match(h, /<div class="dn-plan"><div class="dn-plan-g"><img class="dn-ilu" src="assets\/ui\/rodzaje\/interwaly-\d-96\.webp"[^>]* width="64" height="64"/);
  assert.doesNotMatch(h, /dn-karta-tlo|karty\/trening/, 'bez sceny w tle');
  assert.doesNotMatch(MODUL, /dn-karta-tlo|tloTreninguHtml|karty\/trening|"trening-720/, 'kodu sceny nie ma');
  assert.ok(MODUL.includes(N + '[data-kafel=trening] .dn-plan{display:grid;grid-template-columns:64px auto 1fr;'));
  assert.ok(MODUL.includes(N + '[data-kafel=trening] .dn-plan img.dn-ilu{grid-column:1;grid-row:1/span 2;width:64px;height:64px}'));
  assert.ok(MODUL.includes(N + ".dn-kto-obok{font:500 13px/1.3 'DM Sans',sans-serif;letter-spacing:0;text-transform:none;"));
});

test('(7) ciche przyciski obok siebie (2 × ≥ 44 px), pojedynczy na całą szerokość, rozwijany wybór trenera pod nimi na całą szerokość', () => {
  assert.ok(MODUL.includes(N + '.dn-ciche{display:grid;grid-template-columns:1fr 1fr;gap:0 8px;margin:4px 0 -6px}'));
  assert.ok(MODUL.includes(N + '.dn-ciche>button:only-of-type{grid-column:1/-1}'));
  assert.ok(MODUL.includes(N + '.dn-ciche .dn-wybor{grid-column:1/-1;'));
  assert.ok(MODUL.includes(N + '.dn-ciche .dn-cichy{width:100%;padding:0 6px;justify-content:center}'), 'pojedynczy na całą szerokość: tekst i strzałka „Napisz do trenera” na środku (przycisk z wyborem jest inline-flex)');
  assert.match(MODUL, /#dzis-nowy \.dn-cichy\{min-height:44px/);
});

test('(8) treści NIE skracamy: długi opis planu i wiadomość trenera wchodzą w całości (jak przed 475)', async () => {
  const dlugi = 'Rozgrzewka 2 km truchtem, potem 6 × 800 m w tempie na 10 km z przerwą 2 min truchtem, na koniec 2 km schłodzenia i rozciąganie łydek.';
  const p = Object.assign(plan('t2', '2026-11-26', 'Interwały', 10), { description: dlugi });
  const s = strona({ trening: [p], wpisyTyg: [] }); s.B.start(); await s.doKonca();
  assert.ok(s.kafel('trening').innerHTML.includes('<p class="dn-tekst">' + dlugi + '</p>'), 'opis w całości (do 160 znaków jak dotąd)');
});
