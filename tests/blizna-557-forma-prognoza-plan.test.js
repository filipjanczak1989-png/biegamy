/* BLIZNA 557 (Filip 9.12.2026, runda 3 zakładki Forma, paczka B): prognoza w Trendzie.
   Co było źle: dni po dziś liczą się z planu, a dzień bez wpisu w planie to zero obciążenia. Linia CIĄGŁA („według planu”) szła aż do końca
   horyzontu (start za miesiąc albo 30 dni), choć plan sięgał kilku dni: resztę rysowała z zer i kondycja „według planu” spadała tygodniami
   (zgłoszenie: ok. 30 na 7 stycznia). Dopiero za horyzontem zaczynała się przerywana, do tego z datami z zegara urządzenia.
   Zasady, których pilnuje ten plik:
   1) linia ciągła sięga tylko do ostatniego dnia, który ma wpis w planie; dalej jest przerywana („jeśli potem nie będziesz trenować”);
   2) bez planu po dziś (albo gdy plan kończy się dziś) ciągłej części w przyszłości nie ma wcale;
   3) liczby się nie zmieniają: to te same wartości, tylko inaczej narysowane; ciągła i przerywana mają wspólny punkt;
   4) opis nad wykresem mówi to jednym zdaniem, z datą końca planu;
   5) ogon za horyzontem ma daty warszawskie, kolejne po horyzoncie. */
'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { zaladujSb, stabilnyDom } = require('./_srodowisko.js');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const ZDANIE = czytaj('js/forma-zdanie.mjs'), ZAKLADKA = czytaj('js/forma-zakladka.mjs'), RYSOWNIK = czytaj('sb' + '.js');
const T = Date.UTC(2026, 11, 8, 11, 0, 0);   /* stały zegar: wtorek 8.12.2026, południe w Warszawie */
const HIST = 91, HORYZONT = 30, OGON = 14;   /* 90 dni + dziś; bez startu w celach horyzont to 30 dni; ogon za horyzontem */
const DZIS = HIST - 1;
const goly = (x) => JSON.parse(JSON.stringify(x));
const dzien = (n) => new Date(Date.UTC(2026, 11, 8 + n, 12)).toISOString().slice(0, 10);
const wpisy = Array.from({ length: 25 }, (_, i) => ({ id: 'w' + i, logged_at: new Date(T - (60 - i * 2) * 864e5).toISOString().slice(0, 19), duration: '50:00', training_type: 'Spokojny', feel: 3, distance_km: 9 }));

async function rysuj(plan, cele) {
  const ctx = zaladujSb(), dom = stabilnyDom(ctx), D = ctx.Date, wykresy = [];
  ctx.Date = class extends D { constructor(...a) { super(...(a.length ? a : [T])); } static now() { return T; } };
  for (const id of ['forma-chart', 'forma-trimp-bars']) dom.daj(id).getContext = () => ({});
  ctx.Chart = class { constructor(c, cfg) { wykresy.push(cfg); } destroy() {} resize() {} update() {} resetZoom() {} };
  ctx.Chart.registry = { plugins: { get: () => ({}) } };
  ctx.sb = { from(tab) { const b = { then: (r, j) => Promise.resolve({ data: tab === 'training_logs' ? wpisy : tab === 'trainings' ? (plan || []) : null, error: null }).then(r, j), maybeSingle: () => Promise.resolve({ data: tab === 'athletes' && cele ? { race_goals: cele } : null, error: null }) };
    for (const m of ['select', 'eq', 'not', 'gte', 'lte', 'gt', 'order', 'limit', 'in']) b[m] = () => b; return b; }, rpc: () => Promise.resolve({ data: null, error: null }) };
  const r = await vm.runInContext("window.renderFormaForAthlete('A', 'forma', { visibleMetrics: { tsb: true, ctl: true, atl: true } })", ctx);
  const linie = wykresy.find((w) => w.type === 'line'), slupki = wykresy.find((w) => w.type === 'bar');
  const zb = (nazwa) => goly(linie.data.datasets.find((d) => d.label === nazwa).data);
  return { r, etykiety: goly(linie.data.labels), slupki, zb, linie };
}
const trening = (n, min) => ({ date: dzien(n), type: 'Spokojny', duration_min: min === undefined ? 60 : min });
const NAZWY = ['kondycja', 'forma', 'zmęczenie'];
/** wspólne sprawdzenie: ciągła do kolumny `koniec` włącznie, przerywana od niej do końca, suma obu = komplet wartości */
function sprawdz(w, koniec, opis) {
  const ile = w.etykiety.length;
  for (const n of NAZWY) {
    const c = w.zb(n), p = w.zb(n + ' (prognoza)');
    assert.equal(c.length, ile, opis + ': długość ciągłej ' + n); assert.equal(p.length, ile, opis + ': długość przerywanej ' + n);
    assert.ok(c.slice(31, koniec + 1).every((v) => typeof v === 'number'), opis + ': ciągła ' + n + ' do końca planu');
    assert.ok(c.slice(koniec + 1).every((v) => v === null), opis + ': ciągła ' + n + ' kończy się w ostatnim dniu planu');
    assert.ok(p.slice(0, koniec).every((v) => v === null), opis + ': przerywana ' + n + ' nie zaczyna się wcześniej');
    assert.ok(p.slice(koniec).every((v) => typeof v === 'number'), opis + ': przerywana ' + n + ' od końca planu do końca wykresu');
    assert.equal(p[koniec], c[koniec], opis + ': wspólny punkt ' + n);
  }
}

test('(1) plan na 3 dni: ciągła do trzeciego dnia, dalej przerywana; kondycja „według planu” nie spada tygodniami', async () => {
  const w = await rysuj([trening(1), trening(2), trening(3)]);
  assert.equal(w.etykiety.length, HIST + HORYZONT + OGON); assert.equal(w.etykiety[DZIS], '12-08'); assert.equal(w.r.planDo, '2026-12-11'); assert.equal(w.r.planDni, 3);
  sprawdz(w, DZIS + 3, 'plan 3 dni');
  const c = w.zb('kondycja'), p = w.zb('kondycja (prognoza)');
  assert.ok(c[DZIS + 3] >= c[DZIS] - 1, 'w dniach planu kondycja trzyma poziom: ' + c[DZIS] + ' → ' + c[DZIS + 3]);
  /* spadek, który wcześniej rysowała linia ciągła, jest teraz na przerywanej: te same liczby, inny rysunek */
  assert.ok(p[DZIS + HORYZONT] < p[DZIS + 3] * 0.6, 'po 27 dniach bez treningu kondycja wyraźnie niżej: ' + p[DZIS + 3] + ' → ' + p[DZIS + HORYZONT]);
  assert.ok(Math.abs(p[DZIS + HORYZONT] - p[DZIS + 3] * Math.pow(41 / 42, HORYZONT - 3)) < 0.5, 'zanik 1/42 dziennie od końca planu');
  /* dzień wolny w środku planu zostaje na linii ciągłej (zero w trakcie planu to odpoczynek, nie brak wiedzy) */
  const zPrzerwa = await rysuj([trening(1), trening(5)]); assert.equal(zPrzerwa.r.planDo, '2026-12-13'); sprawdz(zPrzerwa, DZIS + 5, 'plan z przerwą');
  /* kilka wpisów jednego dnia i kolejność z bazy nie mają znaczenia */
  const pomieszane = await rysuj([trening(3), trening(1), trening(3, 30), trening(2)]); assert.equal(pomieszane.r.planDo, '2026-12-11'); sprawdz(pomieszane, DZIS + 3, 'kolejność');
});

test('(2) plan na 4 tygodnie: ciągła do ostatniego wpisu, przerywana dopiero po nim; wartości jak przed zmianą', async () => {
  const plan = []; for (let n = 1; n <= 28; n++) if (n % 7 !== 0) plan.push(trening(n));   /* sześć treningów w tygodniu, ostatni wpis w dniu 27 */
  const w = await rysuj(plan);
  assert.equal(w.r.planDo, dzien(27)); sprawdz(w, DZIS + 27, 'plan 4 tygodnie');
  const c = w.zb('kondycja'), p = w.zb('kondycja (prognoza)');
  assert.ok(c[DZIS + 27] > c[DZIS], 'regularny plan podnosi kondycję: ' + c[DZIS] + ' → ' + c[DZIS + 27]);
  assert.ok(p[p.length - 1] < p[DZIS + 27], 'dopiero po planie zanik');
  /* plan sięgający dokładnie horyzontu: ciągła do końca horyzontu, przerywana to sam ogon */
  const pelny = await rysuj(Array.from({ length: HORYZONT }, (_, i) => trening(i + 1))); assert.equal(pelny.r.planDo, dzien(HORYZONT)); sprawdz(pelny, DZIS + HORYZONT, 'plan do horyzontu');
  /* ogon po pełnym planie: zmęczenie jest wysokie, więc widać, że opada krokiem 1/7 (a nie 1/42), a forma to różnica obu */
  { const k = DZIS + HORYZONT, pk = pelny.zb('kondycja (prognoza)'), pz = pelny.zb('zmęczenie (prognoza)'), pf = pelny.zb('forma (prognoza)');
    assert.ok(pz[k] > 20, 'zmęczenie na końcu pełnego planu: ' + pz[k]);
    assert.ok(Math.abs(pz[k + 3] - pz[k] * Math.pow(6 / 7, 3)) < 0.3, 'zmęczenie w ogonie: ' + pz[k] + ' → ' + pz[k + 3]);
    assert.ok(Math.abs(pk[k + 3] - pk[k] * Math.pow(41 / 42, 3)) < 0.3, 'kondycja w ogonie');
    assert.ok(Math.abs(pf[k + 3] - (pk[k + 3] - pz[k + 3])) < 0.11, 'forma w ogonie to kondycja minus zmęczenie'); }
  /* LICZBY BEZ ZMIAN: wartości dni do horyzontu nie zależą od miejsca podziału. Ten sam plan przycięty do 3 dni daje w dniach 1–3 te same liczby,
     a obie linie złożone razem dają dla każdego planu ciągłą serię bez dziur. */
  const zlozona = (x, n) => { const cc = x.zb(n), pp = x.zb(n + ' (prognoza)'); return cc.map((v, i) => (v === null ? pp[i] : v)); };
  const krotki = await rysuj(plan.slice(0, 3));
  for (const n of NAZWY) {
    const a = zlozona(w, n), b = zlozona(krotki, n);
    assert.ok(a.slice(31).every((v) => typeof v === 'number'), n + ': seria bez dziur'); assert.deepEqual(a.slice(0, DZIS + 4), b.slice(0, DZIS + 4), n + ': dni 1–3 takie same przy planie krótkim i długim');
  }
  /* kształt: w dniu wolnym (siódmym) kondycja spada, dzień później znów rośnie */
  assert.ok(c[DZIS + 7] < c[DZIS + 6]); assert.ok(c[DZIS + 8] > c[DZIS + 7]);
});

test('(3) brak planu albo plan, który nie sięga po dziś: ciągłej części w przyszłości nie ma wcale', async () => {
  for (const [opis, plan] of [['brak planu', []], ['brak odpowiedzi', null], ['wpis bez obciążenia', [{ date: dzien(2), type: 'Odpoczynek', duration_min: 0 }]], ['wpis bez czasu i dystansu', [{ date: dzien(4), type: 'Spokojny' }]]]) {
    const w = await rysuj(plan);
    assert.equal(w.r.planDo, null, opis); sprawdz(w, DZIS, opis);
    for (const n of NAZWY) assert.equal(w.zb(n)[DZIS + 1], null, opis + ': dzień po dziś bez ciągłej linii ' + n);
    const p = w.zb('kondycja (prognoza)'); assert.ok(p[DZIS + 1] < p[DZIS] && p[DZIS + HORYZONT] < p[DZIS + 1], opis + ': przerywana opada od dziś');
  }
  /* wpis planu bez daty, z datą nie do odczytania, z dziś albo spoza horyzontu nie jest końcem planu (wpis bez daty psuł podział: ciągła szła do końca) */
  for (const [opis, zly] of [['bez daty', { type: 'Spokojny', distance_km: 8 }], ['data null', { date: null, type: 'Spokojny', duration_min: 60 }], ['śmieć', { date: 'zzzz', type: 'Spokojny', duration_min: 60 }], ['data niemożliwa', { date: '2026-12-99', type: 'Spokojny', duration_min: 60 }], ['dziś', trening(0)], ['wczoraj', trening(-1)], ['za horyzontem', trening(HORYZONT + 3)]]) {
    const sam = await rysuj([zly]); assert.equal(sam.r.planDo, null, opis); sprawdz(sam, DZIS, opis);
    const zDobrym = await rysuj([trening(2), zly]); assert.equal(zDobrym.r.planDo, dzien(2), opis + ' obok dobrego wpisu'); sprawdz(zDobrym, DZIS + 2, opis + ' obok dobrego wpisu');
  }
  /* dystans zamiast czasu też jest wpisem planu */
  assert.equal((await rysuj([{ date: dzien(2), type: 'Spokojny', distance_km: 8 }])).r.planDo, dzien(2));
});

test('(4) oś i ogon: daty kolejne, warszawskie; słupki dzienne i znaczniki trafiają w te same kolumny; start w celach wydłuża horyzont', async () => {
  const w = await rysuj([trening(1), trening(2), trening(3)]);
  const klucz = (n) => dzien(n).slice(5);
  assert.deepEqual(w.etykiety.slice(DZIS, DZIS + 4), [klucz(0), klucz(1), klucz(2), klucz(3)]);
  assert.deepEqual(w.etykiety.slice(DZIS + HORYZONT, DZIS + HORYZONT + 3), [klucz(HORYZONT), klucz(HORYZONT + 1), klucz(HORYZONT + 2)], 'ogon zaczyna się dzień po horyzoncie (dawniej: od jutra według zegara urządzenia)');
  assert.equal(w.etykiety[w.etykiety.length - 1], klucz(HORYZONT + OGON)); assert.equal(new Set(w.etykiety).size, w.etykiety.length, 'żadna data się nie powtarza');
  assert.equal(goly(w.slupki.data.labels).length, w.etykiety.length); assert.equal(goly(w.slupki.data.datasets[0].data).length, w.etykiety.length);
  /* zanik w ogonie: te same kroki 1/42 i 1/7 co dotąd */
  const p = w.zb('kondycja (prognoza)'), z = w.zb('zmęczenie (prognoza)'), f = w.zb('forma (prognoza)'), k = DZIS + HORYZONT;
  assert.ok(Math.abs(p[k + 1] - Math.round(p[k] * 41 / 42 * 10) / 10) < 0.11); assert.ok(Math.abs(z[k + 1] - Math.round(z[k] * 6 / 7 * 10) / 10) < 0.11); assert.ok(Math.abs(f[k + 5] - (p[k + 5] - z[k + 5])) < 0.11);
  /* start za 40 dni: horyzont 45 dni, plan na 3 dni dalej kończy ciągłą po 3 dniach */
  const zeStartem = await rysuj([trening(1), trening(2), trening(3)], [{ name: 'Bieg', date: dzien(40) }]);
  assert.equal(zeStartem.etykiety.length, HIST + 45 + OGON); sprawdz(zeStartem, DZIS + 3, 'start za 40 dni');
  /* źródło: rysownik nie woła już osobnej funkcji z datami z zegara urządzenia */
  const f0 = RYSOWNIK.slice(RYSOWNIK.indexOf('  window.renderFormaForAthlete = async function('), RYSOWNIK.indexOf('  window._renderFormaWatchActs = function('));
  assert.ok(!f0.includes('computeFormaProjection(')); assert.ok(!f0.includes('padNullsFromHist'));
  assert.ok(f0.includes('const _planDo = Object.keys(planTRIMP).filter('));
});

test('(5) opis nad wykresem: jedno zdanie, z datą końca planu; bez planu mówi o samej przerywanej', () => {
  const g = vm.createContext({ document: null, navigator: { onLine: true }, console }); vm.runInContext(ZDANIE, g); const Z = g.BM_FORMA_ZDANIE;
  assert.equal(Z.WYKRES.plan, 'Po prawej od „Dziś”: linia ciągła według planu do {D}, dalej przerywana: jeśli potem nie będziesz trenować.');
  assert.equal(Z.WYKRES.bezPlanu, 'Po prawej od „Dziś” linia przerywana: prognoza, jeśli nie będziesz trenować.');
  for (const t of [Z.WYKRES.plan, Z.WYKRES.bezPlanu]) { assert.equal(t.split('. ').length, 1, 'jedno zdanie: ' + t); assert.doesNotMatch(t, /—/); }
  assert.deepEqual(Object.keys(goly(Z.WYKRES)), ['plan', 'bezPlanu']);
  assert.ok(ZAKLADKA.includes('n.textContent = pd ? Z.WYKRES.plan.replace("{D}", pd[2] + "." + pd[1]) : Z.WYKRES.bezPlanu;'), 'data jako DD.MM z pola planDo');
  assert.ok(ZAKLADKA.includes(' wykres: ff.wykres, planDo: ff.planDo, uzupelnij:')); assert.ok(!ZAKLADKA.includes('o.planDni'));
  const t0 = czytaj('tests/blizna-557-forma-prognoza-plan.test.js');
  assert.doesNotMatch(t0, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i); assert.doesNotMatch(t0, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
});
