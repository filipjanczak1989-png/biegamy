// ─────────────────────────────────────────────────────────────────────────────
// 606d-2d (blizna 606h): „Przelicz tempa” po biegu kontrolnym i przypomnienie o nim.
//
// Decyzje Filipa 15–16.12.2026:
//  • „Przelicz tempa” jest PROPOZYCJĄ z nowym wynikiem przy pytaniu („Wyszło 5 km w 23:05. Przeliczyć tempa planu?”), nigdy automatem;
//  • bieg kontrolny jest zrobiony, gdy w dzienniku jest bieg o co najmniej 90 % jego dystansu w 1. tygodniu planu;
//  • po 2. tygodniu bez biegu kontrolnego jedno przypomnienie: „Zrób bieg kontrolny, wtedy dołożymy mocniejsze treningi.”;
//  • zdanie „trochę mniej niż biegasz teraz” dopiero od 2 km różnicy (1 km to szum);
//  • przy wyniku wpisanym ręcznie „Liczymy z podanego wyniku”, nie „z Twojego biegu”.
// Sam dystans nie wystarcza do rozpoznania biegu kontrolnego (spokojne biegi 1. tygodnia bywają dłuższe), więc liczy się też dzień albo typ biegu.
// Zegar w testach jest stały (poniedziałek 14.12.2026).
// ─────────────────────────────────────────────────────────────────────────────
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const G = require('../js/generator-planu.js');

const KORZEN = path.join(__dirname, '..');
const HTML = fs.readFileSync(path.join(KORZEN, 'zawodnik.html'), 'utf8').replace(/\r\n/g, '\n');
const DLUGI = '—';
const idx = G._dzienIdx, iso = G._isoZIdx;
const dzien = (start, n) => iso(idx(start) + n);

function wytnij(zrodlo, od, doT) {
  const a = zrodlo.indexOf(od), b = zrodlo.indexOf(doT, a + 1);
  assert.ok(a >= 0 && b > a, 'nie znaleziono: ' + od);
  return zrodlo.slice(a, b);
}
const bezKomentarzy = (kod) => kod.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/(^|[^:'"])\/\/[^\n]*/g, '$1');
const REGION = wytnij(HTML, 'let _genDystans = null, _genDni = null', '/* ═══ koniec GENERATOR PLANU');
const BLOK = wytnij(HTML, 'const _GEN_KONTROLNY_KLUCZ', 'let _genDystans = null, _genDni = null');

/* ═══ SILNIK ═══ */
test('zdanie o objętości: „mniej niż biegasz teraz” dopiero od 2 km różnicy', () => {
  const Z = G._zdanieObjetosci;
  assert.strictEqual(Z({ baza: 30, start: 29, szczyt: 52 }, 4, false), 'Zaczynamy od 29 km w tygodniu. Szczyt 52 km, co czwarty tydzień lżejszy.', '1 km to szum');
  assert.strictEqual(Z({ baza: 30, start: 28, szczyt: 52 }, 4, false), 'Zaczynamy od 28 km w tygodniu, trochę mniej niż biegasz teraz, żeby wejść w plan spokojnie. Szczyt 52 km.', '2 km to już różnica');
  assert.strictEqual(Z({ baza: 30, start: 20, szczyt: 52 }, 4, false), 'Zaczynamy od 20 km w tygodniu, mniej niż biegasz teraz, żeby wejść w plan spokojnie. Szczyt 52 km.');
  assert.strictEqual(Z({ baza: 30, start: 29, szczyt: 29 }, 4, false), 'Plan trzyma 29 km w tygodniu, co czwarty tydzień lżejszy.', 'szczyt 1 km pod bazą to też szum');
  assert.strictEqual(Z({ baza: 30, start: 28, szczyt: 28 }, 4, false), 'Plan trzyma 28 km w tygodniu. To mniej niż biegasz teraz, bo na 4 dni biegania więcej się nie rozłoży.');
  assert.strictEqual(Z({ baza: 30, start: 30, szczyt: 31 }, 4, false), 'Zaczynamy od 30 km w tygodniu. Szczyt 31 km, co czwarty tydzień lżejszy.');
});

const START = '2026-12-07', BK_DZIEN = '2026-12-09';
const wej = (o) => Object.assign({ today: '2026-12-14', planStart: START, kontrolnyKm: 5, kontrolnyData: BK_DZIEN, bezTemp: true, logi: [] }, o);
const bieg = (id, data, km, czas, typ) => ({ id, data, dystans_km: km, czas_s: czas, typ: typ || 'Bieg spokojny' });

test('próg: bieg kontrolny zaliczony od 90 % dystansu', () => {
  assert.strictEqual(G.KONTROLNY.PROG, 0.9);
  assert.strictEqual(G.kontrolnyZaliczony(4.5, 5), true);
  assert.strictEqual(G.kontrolnyZaliczony(4.49, 5), false);
  assert.strictEqual(G.kontrolnyZaliczony(9, 10), true);
  assert.strictEqual(G.kontrolnyZaliczony(8.9, 10), false);
  assert.strictEqual(G.kontrolnyZaliczony(12, 0), false, 'bez biegu kontrolnego nie ma czego zaliczać');
  assert.strictEqual(G.kontrolnyZaliczony('5', 5), true, 'dystans z bazy bywa napisem');
});

test('ocenBiegKontrolny: propozycja tylko z biegu, który jest biegiem kontrolnym', async (t) => {
  const O = G.ocenBiegKontrolny;
  await t.test('plan bez biegu kontrolnego albo bez dat: nic', () => {
    assert.strictEqual(O(wej({ kontrolnyKm: 0, logi: [bieg(1, BK_DZIEN, 5, 1385, 'Tempo')] })).akcja, 'brak');
    assert.strictEqual(O(wej({ today: 'x' })).akcja, 'brak');
    assert.strictEqual(O(wej({ planStart: null, logi: [bieg(1, BK_DZIEN, 5, 1385, 'Tempo')] })).akcja, 'brak', 'bez daty startu planu nie wiemy, który tydzień jest pierwszy');
    assert.strictEqual(O(wej({ kontrolnyKm: 0, today: dzien(START, 20) })).akcja, 'brak', 'plan bez biegu kontrolnego nie przypomina o nim');
    assert.strictEqual(O(null).akcja, 'brak');
  });
  await t.test('bieg z dnia biegu kontrolnego: pytanie z nowym wynikiem', () => {
    const o = O(wej({ logi: [bieg(7, BK_DZIEN, 5, 1385)] }));
    assert.strictEqual(o.akcja, 'przelicz');
    assert.strictEqual(o.komunikat, 'Wyszło 5 km w 23:05. Przeliczyć tempa planu?');
    assert.deepStrictEqual(o.log, { id: 7, data: BK_DZIEN, dystans_km: 5, czas_s: 1385 });
  });
  await t.test('dłuższy czas i ułamek dystansu w zdaniu', () => {
    assert.strictEqual(O(wej({ kontrolnyKm: 10, logi: [bieg(1, BK_DZIEN, 9.6, 3725)] })).komunikat, 'Wyszło 9,6 km w 1:02:05. Przeliczyć tempa planu?');
  });
  await t.test('spokojny bieg innego dnia, choć dłuższy niż bieg kontrolny, NIE jest biegiem kontrolnym', () => {
    assert.strictEqual(O(wej({ logi: [bieg(1, START, 6.5, 2520)] })).akcja, 'brak');
    assert.strictEqual(O(wej({ logi: [bieg(1, dzien(START, 6), 10, 3900, 'Wybieganie')] })).akcja, 'brak');
  });
  await t.test('bieg zapisany jako ten sam typ co bieg kontrolny liczy się także innego dnia 1. tygodnia', () => {
    assert.strictEqual(G.KONTROLNY.TYP, 'Tempo');
    assert.strictEqual(O(wej({ logi: [bieg(1, dzien(START, 4), 5, 1400, 'Tempo')] })).akcja, 'przelicz');
  });
  await t.test('poniżej 90 % dystansu albo bez czasu: nic', () => {
    assert.strictEqual(O(wej({ logi: [bieg(1, BK_DZIEN, 4.4, 1300, 'Tempo')] })).akcja, 'brak');
    assert.strictEqual(O(wej({ logi: [bieg(1, BK_DZIEN, 4.5, 1300, 'Tempo')] })).akcja, 'przelicz');
    assert.strictEqual(O(wej({ logi: [bieg(1, BK_DZIEN, 5, 0, 'Tempo')] })).akcja, 'brak');
    assert.strictEqual(O(wej({ logi: [{ id: 1, data: BK_DZIEN, dystans_km: 5, typ: 'Tempo' }] })).akcja, 'brak');
  });
  await t.test('biegi sprzed planu i z przyszłości nie liczą się', () => {
    assert.strictEqual(O(wej({ logi: [bieg(1, dzien(START, -1), 5, 1385, 'Tempo')] })).akcja, 'brak');
    assert.strictEqual(O(wej({ today: '2026-12-08', logi: [bieg(1, BK_DZIEN, 5, 1385, 'Tempo')] })).akcja, 'brak');
  });
  await t.test('z kilku pasujących wygrywa szybszy (tempo na kilometr, nie sam czas)', () => {
    const o = O(wej({ logi: [bieg(1, BK_DZIEN, 5, 1500), bieg(2, dzien(START, 5), 5.5, 1540, 'Tempo'), bieg(3, START, 4.6, 1450, 'Tempo')] }));
    assert.strictEqual(o.log.id, 2);
  });
  await t.test('po 1. tygodniu: w planie bez temp późniejszy bieg tego typu liczy się, w planie z tempami to zwykły akcent', () => {
    const pozny = [bieg(9, dzien(START, 9), 5, 1385, 'Tempo')];
    assert.strictEqual(O(wej({ today: '2026-12-18', logi: pozny })).akcja, 'przelicz');
    assert.strictEqual(O(wej({ today: '2026-12-18', bezTemp: false, logi: pozny })).akcja, 'brak');
    assert.strictEqual(O(wej({ today: '2026-12-18', bezTemp: false, logi: [bieg(5, dzien(START, 6), 5, 1385, 'Tempo')] })).akcja, 'przelicz', 'niedziela 1. tygodnia jeszcze się liczy');
    assert.strictEqual(O(wej({ today: '2026-12-18', bezTemp: false, logi: [bieg(6, dzien(START, 7), 5, 1385, 'Tempo')] })).akcja, 'brak', 'poniedziałek 2. tygodnia już nie');
    const o = O(wej({ today: '2026-12-18', logi: pozny.concat([bieg(4, BK_DZIEN, 5, 1500)]) }));
    assert.strictEqual(o.log.id, 4, 'bieg z 1. tygodnia ma pierwszeństwo przed późniejszym, nawet wolniejszy');
  });
});

test('przypomnienie: jedno zdanie po dwóch tygodniach, tylko w planie bez temp', () => {
  const O = G.ocenBiegKontrolny;
  assert.strictEqual(G.KONTROLNY.PRZYPOMNIJ_PO_DNIACH, 14);
  assert.strictEqual(O(wej({ today: dzien(START, 13) })).akcja, 'brak');
  const o = O(wej({ today: dzien(START, 14) }));
  assert.strictEqual(o.akcja, 'przypomnij');
  assert.strictEqual(o.komunikat, 'Zrób bieg kontrolny, wtedy dołożymy mocniejsze treningi.');
  assert.strictEqual(O(wej({ today: dzien(START, 30) })).akcja, 'przypomnij');
  assert.strictEqual(O(wej({ today: dzien(START, 14), bezTemp: false })).akcja, 'brak', 'w planie z tempami „dołożymy mocniejsze treningi” byłoby nieprawdą');
  assert.strictEqual(O(wej({ today: dzien(START, 14), logi: [bieg(1, BK_DZIEN, 5, 1385)] })).akcja, 'przelicz', 'zrobiony bieg wygrywa z przypomnieniem');
  assert.strictEqual(O(wej({ today: dzien(START, 14), logi: [bieg(1, START, 6.5, 2520)] })).akcja, 'przypomnij', 'spokojny bieg nie gasi przypomnienia');
});

/* Plan z biegiem kontrolnym z prawdziwego silnika, ułożony w poniedziałek 7.12.2026. */
function planKontrolny(poziom) {
  const r = G.ulozZWariantem({ dystans: '10k', dniWTygodniu: 4, dataStartu: '2027-03-21', today: START, celCzasowy: null,
    poziom: Object.assign({ objetoscTygodniowa: 30 }, poziom || { bezWyniku: true }) });
  assert.ok(r.ok, JSON.stringify(r.sciana));
  return r;
}

test('silnik od końca do końca: plan z biegiem kontrolnym, potem ten sam plan z wynikiem biegu ma tempa i nie ma drugiego biegu kontrolnego', () => {
  const p = planKontrolny();
  assert.strictEqual(p.plan.start_date, START);
  assert.deepStrictEqual(p.meta.biegKontrolny, { data: BK_DZIEN, km: 5 });
  const bk = p.treningi.find((t) => t.title === G.KONTROLNY.TYTUL);
  assert.strictEqual(bk.workout_type, G.KONTROLNY.TYP);
  assert.strictEqual(bk.week_number, 1);
  const r = G.ulozZWariantem({ dystans: '10k', dniWTygodniu: 4, dataStartu: '2027-03-21', today: '2026-12-14', celCzasowy: null,
    poziom: { objetoscTygodniowa: 30, wyniki: [{ dystans_km: 5, czas_s: 1385, data: BK_DZIEN }] } });
  assert.ok(r.ok, JSON.stringify(r.sciana));
  assert.strictEqual(r.meta.kontrolny, null);
  assert.strictEqual(r.meta.biegKontrolny, null);
  assert.strictEqual(r.meta.bezTemp, false);
  assert.strictEqual(r.meta.kotwica.dystans_km, 5);
  assert.ok(!r.treningi.some((t) => t.title === G.KONTROLNY.TYTUL));
  assert.ok(r.treningi.some((t) => t.target_pace), 'po biegu kontrolnym plan ma tempa');
});

/* ═══ STRONA ═══ */
class Stala extends Date {
  constructor(...a) { if (a.length === 0) super(2026, 11, 14, 10, 0, 0); else super(...a); }
  static now() { return new Stala().getTime(); }
}
function swiat(tabele, o) {
  o = o || {};
  const els = {};
  const el = (id, attrs) => {
    const kl = new Set();
    return { id, style: { display: '' }, value: '', textContent: '', innerHTML: '', attrs: attrs || {}, disabled: false,
      focus() {}, scrollIntoView() {}, contains() { return false; }, querySelectorAll() { return []; },
      getAttribute(n) { return Object.prototype.hasOwnProperty.call(this.attrs, n) ? this.attrs[n] : null; },
      classList: { add: (k) => kl.add(k), remove: (k) => kl.delete(k), contains: (k) => kl.has(k), toggle(k, on) { if (on) kl.add(k); else kl.delete(k); } } };
  };
  const KLUCZE = ['5k', '10k', 'half', 'marathon'];
  const grupy = {
    '#gen-dystans .type-pill': KLUCZE.map((k) => el('d-' + k, { onclick: "genSelDystans(this,'" + k + "')" })),
    '#gen-fb-dystans .type-pill': KLUCZE.map((k) => el('fd-' + k, { onclick: "genSelFbDystans(this,'" + k + "')" })),
    '#gen-fb-wiek .type-pill': ['miesiac', '3m', '6m', 'rok', 'ponad'].map((w) => el('w-' + w, { 'data-wiek': w })),
    '#gen-dni .type-pill': [3, 4, 5, 6].map((n) => el('dni-' + n, { onclick: 'genSelDni(this,' + n + ')' }))
  };
  const zapisy = [], kasowania = [], zmiany = [];
  const lancuch = (tabela) => {
    const l = { jeden: false };
    ['select', 'eq', 'not', 'gte', 'lte', 'order', 'limit', 'in'].forEach((m) => { l[m] = () => l; });
    l.maybeSingle = l.single = () => { l.jeden = true; return l; };
    l.insert = (w) => { zapisy.push({ tabela, o: w }); return l; };
    l.delete = () => { kasowania.push(tabela); return l; };
    l.update = (w) => { zmiany.push({ tabela, o: w }); return l; };
    l.then = (ok) => {
      const d = tabele[tabela];
      return Promise.resolve({ data: l.jeden ? (Array.isArray(d) ? (d[0] || null) : (d || null)) : (d || null), error: null }).then(ok);
    };
    return l;
  };
  const pamiec = Object.assign({}, o.pamiec || {});
  const win = { GeneratorPlanu: G, isRunType: (t) => t !== 'Rower', BOL: null, PLANVIEW: null,
    escapeHtml: (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    ikonyWTekscie: (b, t) => { b.textContent = t; } };
  win.window = win;
  const ctx = {
    window: win, Date: Stala, console, setTimeout: () => 0, _athleteId: 'zawodnik-testowy',
    document: { getElementById: (id) => els[id] || (els[id] = el(id)), addEventListener() {}, querySelectorAll: (s) => s.split(',').reduce((w, c) => w.concat(grupy[c.trim()] || []), []) },
    sb: { from: lancuch }, location: { reload() {} }, potwierdz: async () => true,
    localStorage: { getItem: (k) => (Object.prototype.hasOwnProperty.call(pamiec, k) ? pamiec[k] : null), setItem: (k, v) => { pamiec[k] = String(v); } }
  };
  const kod = wytnij(HTML, 'var SEKUNDY_DOMYSLNE', '/* NAGROBEK (07.10.2026): tu stała _odswiezLicznikSpolecznosci') + '\n' + BLOK + '\n' + REGION + '\n'
    + wytnij(HTML, 'function _silnikToSec(s){', '\n}\n') + '\n}\n'
    + ';globalThis.S = { odswiez: _odswiezKontrolny, przelicz: genPrzeliczTempa, nieTeraz: genPrzeliczNieTeraz, okej: genKontrolnyOk, zbierzK: _zbierzDaneKontrolnego,'
    + ' zbierzA: _zbierzDaneAdaptacji, skad: _genSkadTempa, stanK: _genKontrolnyStan, szczPoz: _genSzczegolyPoziomu, pokaz: _genPokazWynik,'
    + ' stan: () => ({ dystans: _genDystans, dni: _genDni, fbDystans: _genFbDystans, wiek: _genFbWiek, poprawka: _genFbTrybPoprawka, zrodloDaty: _genZrodloDaty }) };';
  vm.runInNewContext(kod, ctx);
  const e = (id) => ctx.document.getElementById(id);
  return { S: ctx.S, e, zapisy, kasowania, zmiany, win, pamiec, grupy };
}
const czas = (d, g) => new Date(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)), g || 8, 0, 0).toISOString();
const wpis = (id, d, km, trwanie, typ) => ({ id, logged_at: czas(d), distance_km: km, duration: trwanie, training_type: typ || 'Bieg spokojny' });
function tabele(logi, o) {
  o = o || {};
  const p = o.plan || planKontrolny(o.poziom);
  return {
    training_plans: [{ id: 'plan-1', start_date: p.plan.start_date, end_date: p.plan.end_date, target_race_type: p.plan.target_race_type,
      target_race_date: p.plan.target_race_date, target_time: p.plan.target_time, input_current_volume_km: p.plan.input_current_volume_km,
      input_target_volume_km: p.plan.input_target_volume_km, baza_obnizona_km: null, obnizona_od: null }],
    training_plan_workouts: p.treningi.map((t) => ({ date: t.date, week_number: t.week_number, title: t.title, target_distance_km: t.target_distance_km, target_pace: t.target_pace })),
    training_logs: logi || [],
    trainings: p.treningi.map((t) => ({ date: t.date, plan_source: 'generator' }))
  };
}
const SPOKOJNY = wpis(11, START, 6.5, '42:00');
const KONTROLNY = wpis(12, BK_DZIEN, 5, '23:05', 'Tempo');
const tekst = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

test('strona: miejsce na panel i odświeżenie przy wejściu', () => {
  /* #today-card (tam stoi #plan-ocena) jest w nowym Dziś ukryta, więc panel stoi na poziomie strony, tuż przed korzeniem nowego Dziś */
  assert.match(HTML, /<div id="plan-kontrolny" style="display:none;margin:8px 16px 0;"><\/div>\n\n<div id="dzis-nowy" hidden>/);
  assert.strictEqual(HTML.split('id="plan-kontrolny"').length - 1, 1);
  const karta = HTML.slice(HTML.indexOf('id="today-card"'));
  assert.ok(HTML.indexOf('id="plan-kontrolny"') < HTML.indexOf('id="today-card"') && !karta.includes('id="plan-kontrolny"'), 'panel nie siedzi w ukrywanej karcie');
  assert.match(HTML, /_pk\.style\.display = \(name === 'home' && _pk\.innerHTML\) \? 'block' : 'none';/);
  assert.match(HTML, /try \{ _odswiezOcenePlanu\(\); \} catch\(e\) \{\}\s*try \{ _odswiezKontrolny\(\); \} catch\(e\) \{\}/);
});

test('panel: bieg kontrolny w dzienniku = pytanie z wynikiem i dwa przyciski', async () => {
  const s = swiat(tabele([SPOKOJNY, KONTROLNY]));
  await s.S.odswiez();
  const el = s.e('plan-kontrolny');
  assert.strictEqual(el.style.display, 'block');
  assert.strictEqual(tekst(el.innerHTML), 'Bieg kontrolny Wyszło 5 km w 23:05. Przeliczyć tempa planu? Przelicz Nie teraz');
  assert.match(el.innerHTML, /onclick="genPrzeliczTempa\(\)"[^>]*min-height:44px/);
  assert.match(el.innerHTML, /onclick="genPrzeliczNieTeraz\(\)"[^>]*min-height:44px/);
  assert.strictEqual(s.zapisy.length + s.kasowania.length + s.zmiany.length, 0, 'samo pokazanie pytania niczego nie zapisuje');
});

test('panel: odczyt, który wraca na innej zakładce, nie pokazuje pytania poza Dziś (treść czeka na powrót)', async () => {
  const s = swiat(tabele([KONTROLNY]));
  s.win._currentSection = 'social';
  await s.S.odswiez();
  assert.strictEqual(s.e('plan-kontrolny').style.display, 'none');
  assert.match(s.e('plan-kontrolny').innerHTML, /Przeliczyć tempa planu\?/);
  s.win._currentSection = 'home';
  await s.S.odswiez();
  assert.strictEqual(s.e('plan-kontrolny').style.display, 'block');
});

test('panel: bez biegu kontrolnego w dzienniku, bez planu albo w planie bez biegu kontrolnego milczy', async () => {
  let s = swiat(tabele([SPOKOJNY]));
  await s.S.odswiez();
  assert.strictEqual(s.e('plan-kontrolny').style.display, 'none', 'spokojny bieg, dłuższy niż kontrolny, nie wywołuje pytania');
  s = swiat({ training_plans: [], training_plan_workouts: [], training_logs: [KONTROLNY] });
  await s.S.odswiez();
  assert.strictEqual(s.e('plan-kontrolny').style.display, 'none');
  const zwykly = G.ulozZWariantem({ dystans: '10k', dniWTygodniu: 4, dataStartu: '2027-03-21', today: START, celCzasowy: null,
    poziom: { objetoscTygodniowa: 30, wyniki: [{ dystans_km: 10, czas_s: 3000, wiek: 'miesiac' }] } });
  s = swiat(tabele([KONTROLNY], { plan: zwykly }));
  await s.S.odswiez();
  assert.strictEqual(s.e('plan-kontrolny').style.display, 'none');
  assert.strictEqual(await s.S.zbierzK('zawodnik-testowy', '2026-12-14'), null);
});

test('panel: inny sport z dnia biegu kontrolnego to nie bieg; plan z ostrożnymi tempami nie przypomina i nie bierze późniejszych akcentów', async () => {
  let s = swiat(tabele([wpis(12, BK_DZIEN, 5, '23:05', 'Rower')]));
  await s.S.odswiez();
  assert.strictEqual(s.e('plan-kontrolny').style.display, 'none');
  const zTempami = G.ulozZWariantem({ dystans: '10k', dniWTygodniu: 4, dataStartu: '2027-03-21', today: '2026-11-30', celCzasowy: null,
    poziom: { objetoscTygodniowa: 30, wyniki: [{ dystans_km: 10, czas_s: 3000, wiek: 'ponad' }] } });
  assert.ok(zTempami.ok && zTempami.meta.biegKontrolny && zTempami.meta.bezTemp === false);
  s = swiat(tabele([], { plan: zTempami }));
  let d = await s.S.zbierzK('zawodnik-testowy', '2026-12-14');
  assert.strictEqual(d.wejscie.bezTemp, false);
  await s.S.odswiez();
  assert.strictEqual(s.e('plan-kontrolny').style.display, 'none', 'przypomnienie tylko w planie bez temp');
  s = swiat(tabele([wpis(20, '2026-12-09', 6, '27:00', 'Tempo')], { plan: zTempami }));
  await s.S.odswiez();
  assert.strictEqual(s.e('plan-kontrolny').style.display, 'none', 'akcent z 2. tygodnia to nie bieg kontrolny');
  d = await swiat(tabele([])).S.zbierzK('zawodnik-testowy', '2026-12-14');
  assert.strictEqual(d.wejscie.bezTemp, true);
  assert.strictEqual(d.dni, 4);
});

test('„Nie teraz”: pytanie o ten bieg nie wraca, o nowy bieg wraca', async () => {
  const s = swiat(tabele([KONTROLNY]));
  await s.S.odswiez();
  s.S.nieTeraz();
  assert.strictEqual(s.e('plan-kontrolny').style.display, 'none');
  assert.strictEqual(JSON.stringify(s.S.stanK('plan-1')), '{"odlozone":["12"],"przypomniano":false}');
  await s.S.odswiez();
  assert.strictEqual(s.e('plan-kontrolny').style.display, 'none', 'odłożone zostaje odłożone');
  assert.strictEqual(s.win._genKontrolny, null);
  assert.strictEqual(s.zapisy.length + s.kasowania.length + s.zmiany.length, 0);
  const s2 = swiat(tabele([KONTROLNY, wpis(13, dzien(START, 4), 5, '22:10', 'Tempo')]), { pamiec: s.pamiec });
  await s2.S.odswiez();
  assert.strictEqual(tekst(s2.e('plan-kontrolny').innerHTML), 'Bieg kontrolny Wyszło 5 km w 22:10. Przeliczyć tempa planu? Przelicz Nie teraz');
});

test('przypomnienie: pokazuje się raz, „OK” gasi je na dobre', async () => {
  const stary = G.ulozZWariantem({ dystans: '10k', dniWTygodniu: 4, dataStartu: '2027-03-21', today: '2026-11-30', celCzasowy: null,
    poziom: { objetoscTygodniowa: 30, bezWyniku: true } });
  assert.strictEqual(stary.plan.start_date, '2026-11-30');
  const s = swiat(tabele([wpis(1, '2026-12-01', 6.5, '42:00')], { plan: stary }));
  await s.S.odswiez();
  assert.strictEqual(tekst(s.e('plan-kontrolny').innerHTML), 'Bieg kontrolny Zrób bieg kontrolny, wtedy dołożymy mocniejsze treningi. OK');
  assert.doesNotMatch(s.e('plan-kontrolny').innerHTML, /genPrzeliczTempa/);
  await s.S.przelicz();
  assert.strictEqual(s.zapisy.length, 0, '„Przelicz” nie działa, gdy na ekranie jest przypomnienie');
  assert.strictEqual(s.e('plan-kontrolny-blad').textContent, '', 'i nie kończy się błędem na ekranie');
  assert.strictEqual(s.e('gen-wynik').innerHTML, '');
  s.S.okej();
  assert.strictEqual(s.e('plan-kontrolny').style.display, 'none');
  assert.strictEqual(s.S.stanK('plan-1').przypomniano, true);
  await s.S.odswiez();
  assert.strictEqual(s.e('plan-kontrolny').style.display, 'none');
});

test('„Przelicz”: plan liczony z wyniku biegu kontrolnego, na ekran wyniku, bez zapisu do kalendarza', async () => {
  const s = swiat(tabele([SPOKOJNY, KONTROLNY]), { pamiec: { bm_gen_kontrolny: JSON.stringify({ 'plan-1': { odlozone: ['99'] } }) } });
  await s.S.odswiez();
  await s.S.przelicz();
  const w = s.win._genWynik;
  assert.ok(w && w.ok, JSON.stringify(w && w.sciana));
  assert.strictEqual(w.meta.rezim === 'pierwszy_plan', false, 'baza z planu (30 km), nie ze średniej z jednego tygodnia dziennika');
  assert.strictEqual(w.plan.input_current_volume_km, 30);
  assert.strictEqual(s.zapisy[0].o.baza_km, 30);
  assert.deepStrictEqual([s.zapisy[0].o.dystans, s.zapisy[0].o.dni_w_tygodniu], ['10k', 4]);
  assert.strictEqual(w.plan.target_race_type, '10k');
  assert.strictEqual(w.plan.target_race_date, '2027-03-21');
  assert.strictEqual(w.meta.kotwica.dystans_km, 5);
  assert.strictEqual(w.meta.kontrolny, null, 'świeży wynik biegu: bez drugiego biegu kontrolnego');
  assert.ok(w.treningi.some((t) => t.target_pace), 'nowy plan ma tempa');
  const dni = new Set(w.treningi.filter((t) => t.week_number === 2 && t.target_distance_km > 0).map((t) => t.date)).size;
  assert.strictEqual(dni, 4, 'liczba dni biegania jak w dotychczasowym planie');
  assert.strictEqual(s.e('gen-wynik').style.display, 'block');
  assert.strictEqual(s.e('gen-form').style.display, 'none');
  assert.deepStrictEqual(s.zapisy.map((z) => z.tabela), ['generator_proby'], 'jedyny zapis to telemetria próby');
  assert.strictEqual(s.kasowania.length + s.zmiany.length, 0, 'kalendarz zmienia dopiero „Zapisz do kalendarza”');
  const sz = s.zapisy[0].o.szczegoly;
  assert.strictEqual(s.zapisy[0].o.wynik, 'plan');
  assert.strictEqual(sz.przelicz, 'przyjeta');
  assert.strictEqual(sz.przelicz_odlozono, 1);
  assert.strictEqual(sz.kotwica_zrodlo, 'kontrolny');
  assert.match(s.e('gen-wynik').innerHTML, /Liczymy z Twojego biegu na 5 km po 4:37\/km/);
});

test('„Przelicz”: cel czasowy planu idzie do silnika i jest oceniany z wyniku biegu; dalej nic nie trafia do kalendarza', async () => {
  const zCelem = planKontrolny();
  zCelem.plan.target_time = '0:35:00';
  const s = swiat(tabele([wpis(12, BK_DZIEN, 5, '30:00', 'Tempo')], { plan: zCelem }));
  await s.S.odswiez();
  await s.S.przelicz();
  const w = s.win._genWynik;
  assert.ok(w, 'wynik jest na ekranie');
  assert.strictEqual(s.e('gen-wynik').style.display, 'block');
  assert.strictEqual(s.kasowania.length + s.zmiany.length, 0);
  assert.deepStrictEqual(s.zapisy.map((z) => z.tabela), ['generator_proby']);
  assert.strictEqual(s.zapisy[0].o.cel_czasowy_s, 2100);
  assert.deepStrictEqual(Array.from(w.wariant.zamiast), ['CEL_ZA_AMBITNY'], 'cel 35:00 doszedł do silnika i został oceniony z wyniku biegu kontrolnego');
});

test('po „Przelicz” formularz niesie dane planu i wynik biegu kontrolnego („← Zmień” i „Mam lepszy wynik” nie prowadzą do pustych pól)', async () => {
  const zCelem = planKontrolny();
  zCelem.plan.target_time = '1:02:30';
  let s = swiat(tabele([SPOKOJNY, KONTROLNY], { plan: zCelem }));
  await s.S.odswiez();
  await s.S.przelicz();
  assert.strictEqual(JSON.stringify(s.S.stan()), JSON.stringify({ dystans: '10k', dni: 4, fbDystans: '5k', wiek: 'miesiac', poprawka: true, zrodloDaty: 'recznie' }));
  assert.strictEqual(s.e('gen-date-input').value, '2027-03-21');
  assert.deepStrictEqual(['h', 'm', 's'].map((x) => s.e('gen-cel-' + x).value), ['1', '2', '30']);
  assert.deepStrictEqual(['h', 'm', 's'].map((x) => s.e('gen-fb-czas-' + x).value), ['', '23', '05']);
  assert.ok(s.grupy['#gen-dystans .type-pill'][1].classList.contains('on') && s.grupy['#gen-dni .type-pill'][1].classList.contains('on'));
  assert.ok(s.grupy['#gen-fb-dystans .type-pill'][0].classList.contains('on') && s.grupy['#gen-fb-wiek .type-pill'][0].classList.contains('on'));
  assert.strictEqual(s.zapisy[0].o.szczegoly.zrodlo_daty, undefined, 'próba „Przelicz” zapisana przed wypełnieniem pól: bez źródła daty z formularza');
  assert.strictEqual(s.e('gen-wynik').style.display, 'block', 'na wierzchu zostaje ekran wyniku');
  /* bieg krótszy niż bieg kontrolny (92 %): w pigułki „5 km” go nie wpisujemy, bo byłby szybszym wynikiem, niż człowiek pobiegł */
  s = swiat(tabele([wpis(12, BK_DZIEN, 4.6, '21:30', 'Tempo')]));
  await s.S.odswiez();
  await s.S.przelicz();
  const st = s.S.stan();
  assert.deepStrictEqual([st.dystans, st.dni, st.fbDystans, st.wiek, st.poprawka], ['10k', 4, null, null, false]);
  assert.strictEqual(s.e('gen-fb-czas-m').value, '');
  assert.strictEqual(s.e('gen-cel-m').value, '', 'plan bez celu: pola celu puste');
  assert.strictEqual(s.win._genWynik.meta.kotwica.dystans_km, 4.6, 'plan i tak liczy się z prawdziwego dystansu biegu');
});

test('„Przelicz”: metodyka testera (V2 z localStorage) jak w formularzu, domyślnie V1', async () => {
  let s = swiat(tabele([KONTROLNY]), { pamiec: { bm_generator_metodyka: 'v2' } });
  await s.S.odswiez();
  await s.S.przelicz();
  assert.ok(s.win._genWynik.ok && s.win._genWynik.meta.v2, 'V2 na życzenie');
  s = swiat(tabele([KONTROLNY]));
  await s.S.odswiez();
  await s.S.przelicz();
  assert.ok(s.win._genWynik.ok && !s.win._genWynik.meta.v2, 'domyślnie V1');
});

test('telemetria: bez „Przelicz” kluczy przelicz nie ma', () => {
  const s = swiat(tabele([]));
  assert.strictEqual(s.S.szczPoz(null, { ok: true, meta: {} }, { _kotwicaZrodlo: 'logi' }).przelicz, undefined);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(s.S.szczPoz(null, { ok: true, meta: {} }, { _kotwicaZrodlo: 'kontrolny', _przelicz: { odlozono: 0 } }))),
    { kotwica_zrodlo: 'kontrolny', przelicz: 'przyjeta' });
});

test('ocena adaptacji dostaje bieg kontrolny tygodnia i to, czy jest w dzienniku', async () => {
  const stary = G.ulozZWariantem({ dystans: '10k', dniWTygodniu: 4, dataStartu: '2027-03-21', today: '2026-11-30', celCzasowy: null,
    poziom: { objetoscTygodniowa: 30, bezWyniku: true } });
  const bkD = stary.meta.biegKontrolny.data;
  let s = swiat(tabele([wpis(1, '2026-11-30', 6.5, '42:00')], { plan: stary }));
  let d = await s.S.zbierzA('zawodnik-testowy', '2026-12-14');
  assert.strictEqual(d.tygodnie.length, 2);
  assert.deepStrictEqual([d.tygodnie[0].kontrolnyKm, d.tygodnie[0].kontrolnyZrobiony], [5, false], 'spokojny bieg to nie bieg kontrolny');
  assert.deepStrictEqual([d.tygodnie[1].kontrolnyKm, d.tygodnie[1].kontrolnyZrobiony], [0, false]);
  s = swiat(tabele([wpis(2, bkD, 4.6, '21:30')], { plan: stary }));
  d = await s.S.zbierzA('zawodnik-testowy', '2026-12-14');
  assert.strictEqual(d.tygodnie[0].kontrolnyZrobiony, true, 'bieg z dnia biegu kontrolnego, 92 % dystansu');
  s = swiat(tabele([wpis(3, '2026-12-05', 5, '23:00', 'Tempo')], { plan: stary }));
  d = await s.S.zbierzA('zawodnik-testowy', '2026-12-14');
  assert.strictEqual(d.tygodnie[0].kontrolnyZrobiony, true, 'bieg tego samego typu innego dnia tygodnia');
  s = swiat(tabele([wpis(4, bkD, 4.4, '21:00', 'Tempo')], { plan: stary }));
  d = await s.S.zbierzA('zawodnik-testowy', '2026-12-14');
  assert.strictEqual(d.tygodnie[0].kontrolnyZrobiony, false, 'poniżej 90 %');
});

test('podsumowanie planu: przy wyniku wpisanym ręcznie „z podanego wyniku”, przy biegu z dziennika jak dotąd', () => {
  const we = (zr) => ({ dystans: '10k', dniWTygodniu: 4, dataStartu: '2027-03-21', today: START, celCzasowy: null,
    poziom: Object.assign({ objetoscTygodniowa: 30, wyniki: [{ dystans_km: 10, czas_s: 3000, wiek: 'miesiac' }] }, zr ? { _kotwicaZrodlo: zr } : {}) });
  assert.match(G.ulozZWariantem(we('podany')).plan.ai_summary, /Tempa liczone z podanego wyniku na 10 km \(5:00\/km\)\./);
  for (const zr of ['logi', 'kontrolny', null]) assert.match(G.ulozZWariantem(we(zr)).plan.ai_summary, /Tempa liczone z Twojego biegu na 10 km \(5:00\/km\)\./, String(zr));
});

test('ekran wyniku: wynik wpisany ręcznie to „podany wynik”, nie „Twój bieg”', () => {
  const s = swiat(tabele([]));
  const kot = { dystans_km: 10, tempo: '5:00' };
  s.win._genOstatniPoziom = { _kotwicaZrodlo: 'podany' };
  assert.strictEqual(s.S.skad(kot), 'Liczymy z podanego wyniku na 10 km po 5:00/km');
  for (const zr of ['logi', 'kontrolny']) {
    s.win._genOstatniPoziom = { _kotwicaZrodlo: zr };
    assert.strictEqual(s.S.skad(kot), 'Liczymy z Twojego biegu na 10 km po 5:00/km', zr);
  }
  s.win._genOstatniPoziom = null;
  assert.strictEqual(s.S.skad(kot), 'Liczymy z Twojego biegu na 10 km po 5:00/km');
  const kod = bezKomentarzy(REGION);
  assert.strictEqual(kod.split('Liczymy z Twojego biegu na ').length - 1, 1, 'zdanie o źródle temp ma jedno miejsce w kodzie');
  assert.strictEqual(kod.split('_genSkadTempa(').length - 1, 3, 'definicja i dwa użycia (ekran wyniku, „Mam lepszy wynik”)');
});

test('zakres: „Przelicz” nie ma własnej drogi zapisu ani kasowania, teksty bez długich myślników', () => {
  const kod = bezKomentarzy(BLOK);
  assert.doesNotMatch(kod, /\.delete\(|\.update\(|\.insert\(|genZapiszPlan/);
  assert.match(kod, /_genPokazWynik\(wynik\)/);
  assert.ok(!kod.includes(DLUGI), 'długi myślnik w kodzie panelu');
  const o = [G.ocenBiegKontrolny(wej({ logi: [bieg(1, BK_DZIEN, 5, 1385)] })), G.ocenBiegKontrolny(wej({ today: dzien(START, 14) }))];
  for (const x of o) assert.ok(!x.komunikat.includes(DLUGI));
  assert.doesNotMatch(fs.readFileSync(__filename, 'utf8').replace(/zawodnik-testowy/g, ''), /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
});
