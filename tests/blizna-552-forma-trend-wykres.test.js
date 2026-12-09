/* BLIZNA 552 (Filip 8.12.2026, runda 2 zakładki Forma, paczka 7): wykres trendu bez skoku od zera, z podpisaną prognozą i jednym kolorem na pojęcie.
   Co było źle: (a) linia kondycji zaczynała się od zera i skakała w dniu pierwszego treningu w oknie (zasiew formaSeria wchodzi w dniu początku
   bloku, dni przed nim mają zera); (b) część wykresu po prawej od „Dziś” nie mówiła, z czego jest liczona; (c) kropka przełącznika formy była
   zielona przy żółtej linii, zmęczenia czerwona przy pomarańczowej, a linie prognozy miały jeszcze inne kolory.
   Zasady, których pilnuje ten plik:
   1) linie zaczynają się w pierwszym dniu z treningiem w oknie; liczby formy i wzór formaSeria zostają bez zmian;
   2) podpis prognozy: „według planu”, gdy plan ma choć jeden dzień po dziś, inaczej „jeśli nie będziesz trenować”; teksty są stałymi modułu zdań;
   3) jedno pojęcie = jeden kolor: linia, linia prognozy, kropka i tło przełącznika (u zawodnika i w panelu trenera). */
'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { zaladujSb, stabilnyDom } = require('./_srodowisko.js');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const STRONA = czytaj('zawodnik.html'), TRENER = czytaj('trener.html');
const T = Date.UTC(2026, 11, 8, 11, 0, 0);   /* stały zegar: wtorek 8.12.2026, południe w Warszawie */
const KOLOR = { forma: '#f4c04a', kondycja: '#63a6f4', 'zmęczenie': '#ff5a1f' };
/* tablice z kontekstu strony mają inny prototyp: porównanie po przejściu przez JSON */
const goly = (x) => JSON.parse(JSON.stringify(x));
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',');

/** Prawdziwy rysownik z sb.js, atrapa Chart.js zapisuje to, co dostała. logi: wpisy treningów, plan: wiersze planu po dziś. */
async function rysuj(logi, plan) {
  const ctx = zaladujSb(), dom = stabilnyDom(ctx), D = ctx.Date, wykresy = [];
  ctx.Date = class extends D { constructor(...a) { super(...(a.length ? a : [T])); } static now() { return T; } };
  for (const id of ['forma-chart', 'forma-trimp-bars']) dom.daj(id).getContext = () => ({});
  ctx.Chart = class { constructor(c, cfg) { wykresy.push(cfg); } destroy() {} resize() {} update() {} resetZoom() {} };
  ctx.Chart.registry = { plugins: { get: () => ({}) } };
  ctx.sb = { from(tab) { const b = { then: (r, j) => Promise.resolve({ data: tab === 'training_logs' ? logi : tab === 'trainings' ? (plan || []) : null, error: null }).then(r, j), maybeSingle: () => Promise.resolve({ data: null, error: null }) };
    for (const m of ['select', 'eq', 'not', 'gte', 'lte', 'gt', 'order', 'limit', 'in']) b[m] = () => b; return b; }, rpc: () => Promise.resolve({ data: null, error: null }) };
  const r = await vm.runInContext("window.renderFormaForAthlete('A', 'forma', { visibleMetrics: { tsb: true, ctl: true, atl: true } })", ctx);
  const linie = wykresy.find((w) => w.type === 'line'), slupki = wykresy.find((w) => w.type === 'bar');
  return { r, linie, slupki, zb: (nazwa) => linie.data.datasets.find((d) => d.label === nazwa) };
}
/** wpisy co drugi dzień, pierwszy `odDni` dni przed dziś */
const wpisy = (odDni, ile) => Array.from({ length: ile }, (_, i) => ({ id: 'w' + i, logged_at: new Date(T - (odDni - i * 2) * 864e5).toISOString().slice(0, 19), duration: '50:00', training_type: 'Spokojny', feel: 3, distance_km: 9 }));

test('(1) linie zaczynają się w pierwszym dniu z treningiem; liczby formy i słupki obciążenia bez zmian', async () => {
  const logi = wpisy(40, 20), w = await rysuj(logi);
  const { formaSeria } = await import('file://' + path.join(KORZEN, 'supabase/functions/_shared/reguly-treningow.mjs').replace(/\\/g, '/'));
  const wz = formaSeria(logi, { koniec: new Date(T), dni: 90 }), n = wz.seria.length, pierwszy = wz.seria.findIndex((p) => p.trimp > 0);
  assert.equal(n, 91); assert.equal(pierwszy, 50, 'pierwszy trening 40 dni przed dziś'); assert.equal(wz.seria[pierwszy - 1].ctl, 0, 'wzorzec przed pierwszym treningiem ma zera: stąd skok');
  for (const [nazwa, pole] of [['kondycja', 'ctl'], ['forma', 'tsb'], ['zmęczenie', 'atl']]) {
    const d = w.zb(nazwa).data;
    assert.ok(d.slice(0, pierwszy).every((v) => v === null), nazwa + ': przed pierwszym treningiem linii nie ma');
    assert.deepEqual(goly(d.slice(pierwszy, n)), wz.seria.slice(pierwszy).map((p) => p[pole]), nazwa + ': od pierwszego treningu wartości wzorca, bez zmian');
    assert.ok(d[pierwszy] !== null && d[pierwszy] !== 0);
    /* blizna-557: bez planu linia ciągła kończy się dziś, prognozę po dziś niesie linia przerywana (od dziś, wspólny punkt) */
    assert.ok(d.slice(n, n + 30).every((v) => v === null), nazwa + ': bez planu ciągła kończy się dziś');
    const pr = w.zb(nazwa + ' (prognoza)').data; assert.ok(pr.slice(0, n - 1).every((v) => v === null)); assert.equal(pr[n - 1], d[n - 1], nazwa + ': przerywana zaczyna się w punkcie „dziś”'); assert.ok(pr.slice(n, n + 30).every((v) => typeof v === 'number'), nazwa + ': prognoza po dziś zostaje');
  }
  assert.ok(w.zb('kondycja').data[pierwszy] > 20, 'linia kondycji zaczyna się na poziomie zasiewu, nie od zera');
  /* liczby w wyniku (kafle, karta formy) te same co we wzorcu */
  const ost = wz.seria[n - 1]; assert.equal(w.r.ctl, ost.ctl); assert.equal(w.r.atl, ost.atl); assert.equal(w.r.tsb, ost.tsb); assert.equal(w.r.ctl30, wz.seria[n - 31].ctl);
  /* słupki obciążenia dziennego nie są przycinane: dzień bez treningu to zero */
  assert.deepEqual(goly(w.slupki.data.datasets[0].data.slice(0, n)), wz.seria.map((p) => p.trimp));
  /* trening w pierwszym dniu okna: nic do przycięcia */
  const pelne = await rysuj(wpisy(90, 46)); assert.ok(pelne.zb('kondycja').data.slice(0, 91).every((v) => typeof v === 'number')); assert.ok(pelne.zb('kondycja').data[0] > 0);
  /* trening w drugim dniu okna: znika dokładnie jeden punkt */
  const drugi = await rysuj(wpisy(89, 45)); assert.equal(drugi.zb('forma').data[0], null); assert.equal(typeof drugi.zb('forma').data[1], 'number'); assert.equal(typeof drugi.zb('zmęczenie').data[1], 'number');
  /* bez treningów linie zostają (same zera), funkcja dochodzi do końca */
  const pusto = await rysuj([]); assert.ok(pusto.zb('kondycja').data.slice(0, 91).every((v) => v === 0)); assert.equal(pusto.r.logow, 0);
});

test('(2) jedno pojęcie = jeden kolor: linia, prognoza, kropka i tło przełącznika; u zawodnika i u trenera', async () => {
  const w = await rysuj(wpisy(40, 20));
  for (const [nazwa, kolor] of Object.entries(KOLOR)) {
    assert.equal(w.zb(nazwa).borderColor, kolor, nazwa); assert.equal(w.zb(nazwa + ' (prognoza)').borderColor, 'rgba(' + rgb(kolor) + ',0.5)', 'prognoza: ' + nazwa);
  }
  const tla = "const accentByMetric = { tsb: 'rgba(" + rgb(KOLOR.forma) + ",0.4)', ctl: 'rgba(" + rgb(KOLOR.kondycja) + ",0.4)', atl: 'rgba(" + rgb(KOLOR['zmęczenie']) + ",0.4)' };";
  for (const [strona, html, id, plotno, kl] of [['zawodnik', STRONA, 'forma-toggles', 'forma-chart', 'forma'], ['trener', TRENER, 'pfo-toggles', 'pfo-chart', 'pfo']]) {
    assert.equal(html.split(tla).length - 1, 1, strona + ': tła przełączników po kliknięciu');
    const blok = html.slice(html.indexOf('<div id="' + id + '"'), html.indexOf('<canvas id="' + plotno + '"'));
    const etykiety = [...blok.matchAll(/<label data-metric="(\w+)"[\s\S]*?<\/label>/g)].map((m) => ({ m: m[1], kropka: (/toggle-dot" style="[^"]*background:(#[0-9a-f]{6});/.exec(m[0]) || [])[1], nazwa: (new RegExp(kl + '-toggle-label">([^<]+)<').exec(m[0]) || [])[1], tlo: (/toggle-switch" style="[^"]*?background:([^;]+);/.exec(m[0]) || [])[1] }));
    assert.deepEqual(etykiety.map((e) => e.m + ':' + e.nazwa + ':' + e.kropka), ['tsb:FORMA:' + KOLOR.forma, 'ctl:KONDYCJA:' + KOLOR.kondycja, 'atl:ZMĘCZENIE:' + KOLOR['zmęczenie']], strona);
    for (const e of etykiety) assert.ok(e.tlo === 'rgba(255,255,255,0.1)' || e.tlo === 'rgba(' + rgb(e.kropka) + ',0.4)', strona + ': tło przełącznika ' + e.m + ' = ' + e.tlo);
    assert.doesNotMatch(blok, /#4ade80|#60a5fa|#f87171|74,222,128|96,165,250|248,113,113/, strona + ': stare kolory');
  }
});

test('(3) wynik rysownika mówi, ile dni planu jest po dziś', async () => {
  assert.equal((await rysuj(wpisy(40, 20))).r.planDni, 0);
  assert.equal((await rysuj(wpisy(40, 20), [{ date: '2026-12-10', type: 'Spokojny', duration_min: 50 }])).r.planDni, 1);
  assert.equal((await rysuj(wpisy(40, 20), [{ date: '2026-12-10', type: 'Spokojny', duration_min: 50 }, { date: '2026-12-10', type: 'Siłownia', duration_min: 30 }, { date: '2026-12-12', type: 'Długi', distance_km: 20 }])).r.planDni, 2, 'dwa treningi jednego dnia to jeden dzień planu');
  assert.equal((await rysuj(wpisy(40, 20), [{ date: '2026-12-10', type: 'Odpoczynek', duration_min: 0 }, { date: '2026-12-11', type: 'Spokojny' }])).r.planDni, 0, 'dzień bez obciążenia nie jest planem treningu');
});

test('(4) podpis prognozy w wierszu „Trend”: według planu albo bez treningów; bez wykresu podpisu nie ma; teksty w module zdań', async () => {
  class El {
    constructor(tag) { this.tagName = String(tag).toUpperCase(); this.children = []; this.parentNode = null; this.style = {}; this.attrs = {}; this.className = ''; this.hidden = false; this._t = ''; this.id = ''; }
    appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.push(c); return c; }
    insertBefore(c, przed) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; const i = przed ? this.children.indexOf(przed) : -1; if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); return c; }
    removeChild(c) { const i = this.children.indexOf(c); if (i < 0) throw new Error('removeChild'); this.children.splice(i, 1); c.parentNode = null; return c; }
    get firstChild() { return this.children[0] || null; }
    set textContent(v) { this.children.forEach((c) => { c.parentNode = null; }); this.children = []; this._t = String(v); }
    get textContent() { return this._t + this.children.map((c) => c.textContent).join(''); }
    setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
    addEventListener() {} querySelectorAll() { return []; }
  }
  const szukaj = (e, f, out) => { if (f(e)) out.push(e); e.children.forEach((c) => szukaj(c, f, out)); return out; };
  const swiat = () => {
    const root = new El('body'), dodaj = (rodzic, tag, id) => { const e = new El(tag); e.id = id; rodzic.appendChild(e); return e; };
    ['fz-pasek', 'fz-forma-karta', 'fz-gora', 'fz-reszta'].forEach((id) => dodaj(root, 'div', id));
    const lista = dodaj(root.children[3], 'div', 'fz-lista'); dodaj(lista, 'div', 'fz-lista-blad');
    for (const k of ['forma', 'trend', 'obciazenie']) { const wi = dodaj(lista, 'div', 'fz-w-' + k), n = dodaj(wi, 'button', 'fz-n-' + k), c = dodaj(wi, 'div', 'fz-c-' + k); n.setAttribute('aria-expanded', 'false'); dodaj(n, 'em', 'fz-l-' + k); c.hidden = true; }
    dodaj(root, 'div', 'fz-trend-wykres');
    const doc = { createElement: (t) => new El(t), createTextNode: (t) => { const e = new El('#text'); e._t = String(t); return e; }, getElementById: (id) => szukaj(root, (e) => e.id === id, [])[0] || null };
    const dane = {}, pamiec = { get length() { return Object.keys(dane).length; }, key: (i) => Object.keys(dane)[i] || null, getItem: (k) => (k in dane ? dane[k] : null), setItem: (k, v) => { dane[k] = String(v); }, removeItem: (k) => { delete dane[k]; } };
    const g = vm.createContext({ document: doc, localStorage: pamiec, navigator: { onLine: true }, console });
    vm.runInContext(czytaj('js/forma-zdanie.mjs'), g); vm.runInContext(czytaj('js/forma-zakladka.mjs'), g);
    return { F: g.BM_FORMA_ZAKLADKA, Z: g.BM_FORMA_ZDANIE, doc, $: doc.getElementById, pamiec };
  };
  const okres = (od, km, n) => ({ od, treningi: n, liczba: n, km, czas_s: n * 3000, inne_liczba: 0, inne_km: 0 });
  const stat = { dzis: '2026-12-08', tydzien: okres('2026-12-07', 18.2, 2), poprzedni_tydzien: okres('2026-11-30', 46.4, 4), miesiac: okres('2026-12-01', 64.3, 6), rok: okres('2026-01-01', 2105.4, 212), calosc: okres('2023-03-04', 3945.2, 480), tygodnie: [], miesiace: [], lata: [] };
  const forma = (zm) => Object.assign({ ctl: 50, atl: 55, tsb: -5, ctl30: 44, logow: 30, bezCzasu: 0, wykres: true, tygodnie: [{ trimp: 100 }], zegarek: null }, zm);
  const podpisy = async (s, f) => { await s.F.zaladuj({ doc: s.doc, athleteId: 'A', pamiec: s.pamiec, teraz: T, sb: { rpc: () => Promise.resolve({ data: stat, error: null }) }, forma: () => Promise.resolve(f) });
    return s.$('fz-c-trend').children.filter((e) => (' ' + e.className + ' ').includes(' fz-n-prognoza ')).map((e) => e.textContent); };
  const s = swiat();
  assert.equal(s.Z.WYKRES.plan, 'Po prawej od „Dziś”: linia ciągła według planu do {D}, dalej przerywana: jeśli potem nie będziesz trenować.');
  const PLAN = s.Z.WYKRES.plan.replace('{D}', '11.12');
  assert.equal(s.Z.WYKRES.bezPlanu, 'Po prawej od „Dziś” linia przerywana: prognoza, jeśli nie będziesz trenować.');
  assert.deepEqual(await podpisy(s, forma({ planDo: '2026-12-11' })), [PLAN]); assert.deepEqual(await podpisy(s, forma({ planDo: '2026-12-11', planDni: 1 })), [PLAN], 'jeden podpis także po drugim wczytaniu');
  for (const brak of [0, undefined, null, 'x', -1, '11.12', '2026-12']) assert.deepEqual(await podpisy(s, forma({ planDo: brak, planDni: 3 })), [s.Z.WYKRES.bezPlanu], String(brak));
  assert.match(s.$('fz-c-trend').children[0].className, /^fz-notka fz-n-prognoza$/);
  /* Chart.js nie doszedł: wykresu nie ma, więc nie ma czego podpisywać */
  assert.deepEqual(await podpisy(s, forma({ planDo: '2026-12-11', wykres: false })), []); assert.equal(s.$('fz-trend-wykres').hidden, true);
  assert.deepEqual(await podpisy(s, forma({ planDo: '2026-12-11' })), [PLAN], 'wraca razem z wykresem');
  const t0 = czytaj('tests/blizna-552-forma-trend-wykres.test.js');
  assert.doesNotMatch(t0, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i); assert.doesNotMatch(t0, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
});
