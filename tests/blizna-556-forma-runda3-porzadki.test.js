/* BLIZNA 556 (Filip 9.12.2026, runda 3 zakładki Forma, paczka A): teksty i format po próbie na telefonie. Bez zmian w liczeniu.
   Co było źle: liczby z kropką („10.0 km”) i procent ze spacją; ikonka „i” leżała na tytule kafla; kafel „Forma” miał własną skalę (−30 / 0 / +15)
   inną niż pasek na górze; wykres trendu pokazywał daty MM-DD i drugą legendę pod spodem; wiersz trendu porównywał z miesiącem temu, a nie
   z początkiem okna; pod słupkami obciążenia stała linia „Monotonia / Strain”, a wyróżniony był rekord zamiast tygodnia, o którym mówi zdanie;
   „Gotowość dnia” i „Baza tlenowa” stały pod obciążeniem jako puste pudła ze skrótami (EF, HR); dymek kilometrów zasłaniał słupki.
   Zasady, których pilnuje ten plik:
   1) kilometry z przecinkiem, procent bez spacji;
   2) kafel „Forma” ma ten sam pasek trzech stref co karta; trend w kaflach „w miesiąc”;
   3) wykres: daty DD.MM na osi i w dymku, bez dolnej legendy przy przełącznikach; wynik niesie kondycję z początku okna;
   4) wyróżniony jest ostatni pełny tydzień; jednostajność jest w objaśnieniu pod „i”, po polsku, nie pod słupkami zawodnika;
   5) sygnały z zegarka i baza tlenowa: bez danych jedna linia; „wróć jutro” tylko gdy pomiary już kiedyś przyszły;
   6) „Przewidywane czasy”: jedno wyjaśnienie, rok przy rekordzie, w wierszu rekord z rokiem;
   7) dział „Dokąd to zmierza” kończy się przed „Więcej”;
   8) dymek kilometrów stoi nad wykresem; 9) jeden rodzaj treningu bez koła; kalendarz w jednej barwie. */
'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { zaladujSb, stabilnyDom } = require('./_srodowisko.js');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const ZDANIE = czytaj('js/forma-zdanie.mjs'), ZAKLADKA = czytaj('js/forma-zakladka.mjs'), KARTA = czytaj('js/karta-km.mjs'), STRONA = czytaj('zawodnik.html'), RYSOWNIK = czytaj('sb' + '.js');
const SEKCJA = STRONA.slice(STRONA.indexOf('<div id="section-forma"'), STRONA.indexOf('(function resolveDataIc(){'));
const T = Date.UTC(2026, 11, 8, 11, 0, 0);   /* stały zegar: wtorek 8.12.2026, południe w Warszawie */
const goly = (x) => JSON.parse(JSON.stringify(x));

function okno() {
  const ctx = zaladujSb(), dom = stabilnyDom(ctx), D = ctx.Date;
  ctx.Date = class extends D { constructor(...a) { super(...(a.length ? a : [T])); } static now() { return T; } };
  return { ctx, dom };
}
/** element atrapy z prawdziwymi atrybutami (atrapa domyślnie ich nie pamięta) */
function zAtrybutami(e) { const a = {}; e.setAttribute = (k, v) => { a[k] = String(v); }; e.removeAttribute = (k) => { delete a[k]; }; e.getAttribute = (k) => (k in a ? a[k] : null); return e; }
/** atrapa bazy: odpowiedzi per tabela; zapytanie o pomiary bez dolnej daty („czy kiedykolwiek”) dostaje osobną odpowiedź */
function baza(ctx, odp) {
  ctx.sb = { from(tab) { let zDolna = false; const b = { then: (r, j) => Promise.resolve({ data: tab === 'wellness' ? (zDolna ? odp.pomiary : odp.kiedys) : (odp[tab] || null), error: null }).then(r, j), maybeSingle: () => Promise.resolve({ data: odp[tab] || null, error: null }) };
    for (const m of ['select', 'eq', 'not', 'lte', 'gt', 'order', 'limit', 'in']) b[m] = () => b; b.gte = () => { zDolna = true; return b; }; return b; }, rpc: () => Promise.resolve({ data: null, error: null }) };
}
/** mały dokument dla modułu zakładki: elementy z dziećmi, bez przeglądarki */
function dok(ids) {
  const E = (tag) => ({ tagName: tag, className: '', style: {}, hidden: false, children: [], _t: '', attrs: {},
    get textContent() { return this._t + this.children.map((c) => c.textContent).join(''); }, set textContent(v) { this._t = String(v); this.children = []; },
    appendChild(c) { this.children.push(c); return c; }, insertBefore(c, ref) { const i = this.children.indexOf(ref); if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); return c; },
    removeChild(c) { this.children = this.children.filter((x) => x !== c); return c; }, get firstChild() { return this.children[0] || null; },
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; } });
  const els = {}; ids.forEach((id) => { els[id] = E('div'); els[id].id = id; });
  return { els, $: (id) => els[id], getElementById: (id) => els[id] || null, createElement: E, createTextNode: (t) => { const e = E('#text'); e._t = String(t); return e; } };
}
const modul = () => { const g = vm.createContext({ document: null, navigator: { onLine: true }, console }); vm.runInContext(ZDANIE, g); vm.runInContext(ZAKLADKA, g); return { F: g.BM_FORMA_ZAKLADKA, Z: g.BM_FORMA_ZDANIE }; };
const wpis = (dniTemu, zm) => Object.assign({ id: 'w' + dniTemu, logged_at: new Date(T - dniTemu * 864e5).toISOString().slice(0, 19), duration: '50:00', training_type: 'Spokojny', feel: 3, distance_km: 10 }, zm);

test('(1) kilometry z przecinkiem, procent bez spacji: treningi z zegarka, rodzaje treningów, zdanie na górze, przewidywane czasy', () => {
  const { ctx, dom } = okno();
  ctx.__logi = [wpis(1, { source: 'intervals', external_id: 'a1', distance_km: 10 }), wpis(2, { source: 'intervals', external_id: 'a2', distance_km: '20' }), wpis(3, { source: 'intervals', external_id: 'a3', distance_km: 7.25 })];
  vm.runInContext("window._renderFormaWatchActs(__logi, 'forma')", ctx);
  const zeg = String(dom.daj('forma-watch-acts').innerHTML);
  for (const t of ['10,0 km', '20,0 km', '7,3 km']) assert.ok(zeg.includes(t), 'treningi z zegarka: ' + t);
  assert.doesNotMatch(zeg, /\d\.\d km/);
  ctx.__logi = [wpis(1, { distance_km: 10 }), wpis(2, { distance_km: 20, training_type: 'Tempo' })];
  vm.runInContext("window._renderFormaTypes(__logi, 'forma')", ctx);
  const rodz = String(dom.daj('forma-types-content').innerHTML);
  assert.ok(rodz.includes('>20,0 km</div>') && rodz.includes('>10,0 km</div>')); assert.ok(rodz.includes('Tempo · 20,0 km · 67%')); assert.doesNotMatch(rodz, /\d\.\d km|\d %/);
  /* zdania: nigdzie liczba albo znacznik ze spacją przed procentem */
  const { Z } = modul();
  const napisy = []; (function zbierz(x) { if (typeof x === 'string') napisy.push(x); else if (x && typeof x === 'object') Object.values(x).forEach(zbierz); })([Z.ZDANIA, Z.WYJATKI, Z.OBC_ZDANIA, Z.PREDYKCJE, Z.WYKRES, Z.START, Z.DOPISEK]);
  assert.ok(napisy.length > 25); for (const n of napisy) assert.doesNotMatch(n, /[\d}] %/, n);
  assert.match(Z.zdanie({ treningow: 30, forma: 10, kondycja: 42.5, kondycja30: 50 }).zdanie, /kondycja spadła o 15% przez miesiąc\./);
  assert.match(Z.PREDYKCJE.kondycja, /o \{P\}% niższa/);
  assert.equal(Z.KADENCJA, undefined, 'zdanie o kadencji zdjęte z zakładki'); assert.doesNotMatch(ZAKLADKA, /kadencj/i);
});

test('(2) kafle: „w miesiąc”; kafel „Forma” ma ten sam pasek trzech stref i te same progi co karta na górze', () => {
  assert.equal(RYSOWNIK.split("% w miesiąc';").length, 3); assert.ok(!RYSOWNIK.includes('% do miesiąca temu'));
  assert.ok(!SEKCJA.includes('forma-tsb-indicator')); assert.ok(!SEKCJA.includes('<span>-30</span>')); assert.equal(SEKCJA.split('<div id="fz-kafel-pasek"></div>').length, 2);
  assert.ok(SEKCJA.indexOf('id="forma-tsb-label"') < SEKCJA.indexOf('id="fz-kafel-pasek"') && SEKCJA.indexOf('id="fz-kafel-pasek"') < SEKCJA.indexOf('id="forma-ctl-tile"'), 'pasek w kaflu „Forma”, pod nazwą stanu');
  const { F, Z } = modul();
  const paski = (forma, logow) => {
    const d = dok(['fz-forma-karta', 'fz-kafel-pasek']); F.kartaFormy(d, { tsb: forma, ctl: 50, atl: 50 - forma, ctl30: 50, logow: logow === undefined ? 30 : logow }, {}, '2026-12-08');
    const znajdz = (e, k, out) => { (e.children || []).forEach((c) => { if ((' ' + c.className + ' ').includes(' ' + k + ' ')) out.push(c); znajdz(c, k, out); }); return out; };
    const opis = (korzen) => { const tor = znajdz(korzen, 'fz-pasek3-tor', [])[0]; if (!tor) return null; const seg = tor.children.filter((c) => c.tagName === 'i'), zn = tor.children.find((c) => c.tagName === 'b');
      return { szer: seg.map((s) => s.style.width), wl: seg.map((s) => / fz-s-on$/.test(s.className)), zn: zn.style.left, podpisy: znajdz(korzen, 'fz-pasek3-pod', []).length, maly: znajdz(korzen, 'fz-pasek3-maly', []).length }; };
    return { karta: opis(d.$('fz-forma-karta')), kafel: opis(d.$('fz-kafel-pasek')) };
  };
  for (const forma of [-25, -10, 0, 5, 6, 20]) {
    const p = paski(forma), wz = Z.pasek(forma);
    assert.deepEqual(p.kafel.szer, p.karta.szer, 'te same szerokości stref: ' + forma); assert.deepEqual(p.kafel.szer, goly(wz.strefy).map((s) => s + '%'));
    assert.equal(p.kafel.zn, p.karta.zn, 'znacznik w tym samym miejscu: ' + forma); assert.deepEqual(p.kafel.wl, p.karta.wl);
    assert.equal(p.kafel.wl.filter(Boolean).length, 1); assert.equal(p.kafel.wl.indexOf(true), ['zmeczony', 'rytm', 'swiezy'].indexOf(Z.stanFormy(forma)));
    assert.equal(p.karta.podpisy, 1); assert.equal(p.kafel.podpisy, 0, 'w kaflu bez podpisów stref'); assert.equal(p.kafel.maly, 1); assert.equal(p.karta.maly, 0);
  }
  /* pod progiem danych nie ma paska ani w karcie, ani w kaflu; stary pasek z poprzedniego rysowania znika */
  const d = dok(['fz-forma-karta', 'fz-kafel-pasek']);
  F.kartaFormy(d, { tsb: 3, ctl: 50, atl: 47, ctl30: 50, logow: 30 }, {}, '2026-12-08'); assert.equal(d.$('fz-kafel-pasek').children.length, 1); assert.match(d.$('fz-kafel-pasek').children[0].className, /^fz-pasek3 fz-pasek3-maly$/);
  F.kartaFormy(d, { tsb: 3, ctl: 50, atl: 47, ctl30: 50, logow: 2 }, {}, '2026-12-08'); assert.equal(d.$('fz-kafel-pasek').children.length, 0);
  F.kartaFormy(dok(['fz-forma-karta']), { tsb: 3, ctl: 50, atl: 47, ctl30: 50, logow: 30 }, {}, '2026-12-08');   /* strona bez kafla: nic się nie wywraca */
  assert.match(SEKCJA, /\.fz-i-rog\{position:absolute;top:36px;right:6px;z-index:2;\}/, 'ikonka „i” obok liczby, pod tytułem kafla');
});

test('(3) wykres trendu: daty DD.MM na osi i w dymku, bez dolnej legendy; wynik niesie kondycję z początku okna, a wiersz ją pokazuje', async () => {
  const { ctx, dom } = okno(), wykresy = [];
  for (const id of ['forma-chart', 'forma-trimp-bars']) dom.daj(id).getContext = () => ({});
  ctx.Chart = class { constructor(c, cfg) { wykresy.push(cfg); } destroy() {} resize() {} update() {} resetZoom() {} };
  ctx.Chart.registry = { plugins: { get: () => ({}) } };
  baza(ctx, { training_logs: Array.from({ length: 20 }, (_, i) => wpis(60 - i * 3)), trainings: [] });
  const r = await vm.runInContext("window.renderFormaForAthlete('A', 'forma', { visibleMetrics: { tsb: true, ctl: true, atl: true } })", ctx);
  const linie = wykresy.find((w) => w.type === 'line'), slupki = wykresy.find((w) => w.type === 'bar');
  assert.equal(linie.options.plugins.legend.display, false, 'przełączniki nad wykresem zastępują legendę');
  const etykiety = goly(linie.data.labels); assert.ok(etykiety.includes('12-08'), 'klucze dni zostają MM-DD (linia „Dziś”, znaczniki startów)');
  const os = linie.options.scales.x.ticks.callback, i = etykiety.indexOf('12-08');
  assert.equal(os.call({ getLabelForValue: (v) => etykiety[v] }, i), '08.12'); assert.equal(os.call({ getLabelForValue: () => '1-07' }, 0), '07.01'); assert.equal(os.call({ getLabelForValue: () => 'x' }, 0), 'x');
  assert.equal(linie.options.plugins.tooltip.callbacks.title([{ label: '11-30' }]), '30.11'); assert.equal(linie.options.plugins.tooltip.callbacks.title([]), '');
  assert.equal(slupki.options.plugins.tooltip.callbacks.title([{ label: '12-01' }]), '01.12', 'dymek słupków dziennych też DD.MM');
  /* kondycja z początku okna = pierwsza narysowana wartość linii kondycji */
  const kond = goly(linie.data.datasets.find((d) => d.label === 'kondycja').data), pierwsza = kond.find((v) => v !== null);
  assert.ok(pierwsza > 0); assert.equal(r.ctlStart, pierwsza); assert.notEqual(r.ctlStart, r.ctl30);
  assert.equal(r.kadencja, undefined);
  const { F } = modul();
  assert.equal(F.wiersze({ ctl: 52.4, ctlStart: 38.6, ctl30: 44.2, tsb: 0, logow: 30 }).trend, 'kondycja 39 → 52', 'początek okna, nie miesiąc temu');
  assert.equal(F.wiersze({ ctl: 52.4, ctl30: 44.2, tsb: 0, logow: 30 }).trend, 'kondycja 52');
});

test('(4) obciążenie: wyróżniony ostatni pełny tydzień; jednostajność po polsku w objaśnieniu pod „i”, nie pod słupkami zawodnika', () => {
  const { ctx, dom } = okno();
  /* tydzień 30.11–6.12 (ostatni pełny): pięć treningów; bieżący: jeden; rekord okna: tydzień 16–22.11 */
  ctx.__logi = [wpis(0), wpis(2), wpis(3), wpis(4), wpis(5), wpis(6), wpis(17, { duration: '2:30:00' }), wpis(18, { duration: '2:30:00' }), wpis(19, { duration: '2:30:00' }), wpis(20, { duration: '2:30:00' })];
  const b = goly(vm.runInContext("window._renderFormaWeekly(__logi, 'forma')", ctx));
  assert.equal(b[7].wToku, true); assert.equal(b[6].range, '30 lis–6 gru'); assert.ok(b[4].trimp > b[6].trimp && b[6].trimp > b[7].trimp, 'rekord nie jest ostatnim pełnym tygodniem');
  const kol = String(dom.daj('forma-weekly-bars').innerHTML).split('class="fwb-bar-wrap"').slice(1);
  assert.deepEqual(kol.map((k) => k.includes(' data-pelny="1"')), [false, false, false, false, false, false, true, false]);
  assert.ok(kol[6].includes('linear-gradient(180deg,#ff7a3d,#ffb27a)') && kol[6].includes('box-shadow:0 0 10px'), 'pełny tydzień jasny');
  assert.ok(!kol[4].includes('#ffb27a') && !kol[4].includes('box-shadow'), 'rekord bez wyróżnienia'); assert.ok(!kol[7].includes('#ffb27a'));
  /* linia pod słupkami: u zawodnika schowana, w panelu trenera zostaje */
  assert.equal(dom.daj('forma-mono-line').style.display, 'none');
  const dod = goly(ctx.window.FORMA_OBJASNIENIA_DODATKI.weekly_km);
  assert.equal(dod.length, 1); assert.equal(dod[0].heading, 'Jednostajność tygodnia');
  const j = String(Math.round(b[6].mono * 10) / 10).replace('.', ',');
  assert.ok(dod[0].body.includes('Ostatni pełny tydzień (30 lis–6 gru): jednostajność <b>' + j + '</b>'), dod[0].body); assert.ok(dod[0].body.includes('<b>' + b[6].strain + ' pkt</b>'));
  assert.doesNotMatch(dod[0].body, /Monotonia|Strain|strain|—|\d\.\d/);
  vm.runInContext("window._renderFormaWeekly(__logi, 'pfo')", ctx); assert.equal(dom.daj('pfo-mono-line').style.display, 'block');
  ctx.__inne = [wpis(0)]; vm.runInContext("window._renderFormaWeekly(__inne, 'pfo')", ctx); assert.deepEqual(goly(ctx.window.FORMA_OBJASNIENIA_DODATKI.weekly_km), dod, 'panel trenera (inne konto, bez pełnego tygodnia) nie rusza objaśnienia zawodnika');
  /* bez pełnego tygodnia z treningiem dopisku nie ma */
  ctx.__logi = [wpis(0)]; vm.runInContext("window._renderFormaWeekly(__logi, 'forma')", ctx); assert.deepEqual(goly(ctx.window.FORMA_OBJASNIENIA_DODATKI.weekly_km), []);
  /* objaśnienie dokleja dopisek do sekcji ze słownika; słownik (z kopią po stronie serwera) zostaje bez zmian */
  assert.match(RYSOWNIK, /const dodatki = \(window\.FORMA_OBJASNIENIA_DODATKI && window\.FORMA_OBJASNIENIA_DODATKI\[key\]\) \|\| \[\];\n {4}const sectionsHtml = data\.sections\.concat\(dodatki\)\.map\(s =>/);
});

test('(5) sygnały z zegarka i baza tlenowa: w „Więcej”, bez danych jedna linia; „wróć jutro” tylko gdy pomiary już kiedyś przyszły', async () => {
  const stan = async (odp) => { const { ctx, dom } = okno(); baza(ctx, odp); const e = zAtrybutami(dom.daj('forma-gotowosc')); await vm.runInContext("window._renderFormaWellness('A', 'forma')", ctx);
    return { html: String(e.innerHTML), pusty: e.getAttribute('data-fz-pusty') !== null, styl: String(e.style.cssText) }; };
  const LINIA = (t) => new RegExp('^<span [^>]*>Sygnały z zegarka\\.</span> ' + t.replace(/[.()]/g, '\\$&'));
  let s = await stan({ athletes: { intervals_connected_at: null } });
  assert.match(s.html, LINIA('Połącz zegarek, żeby to zobaczyć.')); assert.equal(s.pusty, true); assert.doesNotMatch(s.styl, /border:|background:/, 'linia, nie pudło');
  s = await stan({ athletes: null }); assert.match(s.html, LINIA('Połącz zegarek, żeby to zobaczyć.'));
  s = await stan({ athletes: { intervals_connected_at: '2026-11-01', intervals_can_wellness: false } });
  assert.match(s.html, LINIA('Połącz zegarek ponownie, żeby to zobaczyć.')); assert.ok(s.html.includes('WATCH.odpalOAuth()')); assert.equal(s.pusty, true);
  const POL = { intervals_connected_at: '2026-11-01', intervals_can_wellness: true };
  s = await stan({ athletes: POL, pomiary: [], kiedys: [] });
  assert.match(s.html, LINIA('Zegarek jest połączony, czekamy na pierwsze pomiary.')); assert.doesNotMatch(s.html, /Wróć jutro/); assert.equal(s.pusty, true);
  s = await stan({ athletes: POL, pomiary: [], kiedys: [{ date: '2026-09-01' }] });
  assert.match(s.html, LINIA('Zegarek nie przysłał jeszcze nowych pomiarów. Wróć jutro.')); assert.equal(s.pusty, true);
  s = await stan({ athletes: POL, pomiary: [{ date: '2026-12-08' }], kiedys: [] });
  assert.match(s.html, /Wróć jutro\.$/, 'wiersz z dzisiejszą datą bez pomiarów: dane już kiedyś przyszły');
  const dni = Array.from({ length: 9 }, (_, i) => ({ date: '2026-12-0' + (9 - i), resting_hr: 50 + (i === 0 ? 8 : 0), hrv: 60, sleep_secs: 7 * 3600 + 1800, readiness: 62 }));
  s = await stan({ athletes: POL, pomiary: dni, kiedys: [] });
  assert.equal(s.pusty, false); assert.match(s.styl, /border:1px solid/);
  assert.ok(s.html.includes('>Sygnały z zegarka (tętno spoczynkowe, HRV, sen)</div>'));
  for (const t of ['Tętno spoczynkowe', '58 ud./min', '(zwykle 50)', 'Sen', '7:30 h', 'Ocena z zegarka', '62/100', 'Trenuj, ale słuchaj organizmu']) assert.ok(s.html.includes(t), t);
  assert.doesNotMatch(s.html, /[Gg]otowo|RHR|bpm|baza |—|🛌/);
  /* baza tlenowa */
  const baz = (ile) => { const { ctx, dom } = okno(); ctx.__logi = Array.from({ length: ile }, (_, i) => wpis(40 - i * 4, { heart_rate: 140, pace: '5:3' + (i % 5) })).concat([wpis(1, { training_type: 'Interwały', heart_rate: 170, pace: '4:00' }), wpis(2)]);
    const e = zAtrybutami(dom.daj('forma-ef-trend')); vm.runInContext("window._renderFormaEfTrend(__logi, 'forma')", ctx); return { html: String(e.innerHTML), pusty: e.getAttribute('data-fz-pusty') !== null }; };
  let e = baz(2); assert.match(e.html, /^<span [^>]*>Baza tlenowa\.<\/span> Potrzeba 5 spokojnych biegów z zapisem tętna \(masz 2\)\.$/); assert.equal(e.pusty, true);
  assert.match(baz(0).html, /\(masz 0\)\.$/); assert.equal(baz(4).pusty, true);
  e = baz(6); assert.equal(e.pusty, false); assert.ok(e.html.includes('>Baza tlenowa · 90 dni</div>')); assert.match(e.html, /% w 90 dni<\/strong>/); assert.ok(e.html.includes('spokojnych biegów z tętnem: 6'));
  assert.doesNotMatch(e.html, /EF|HR|—|🫁|\d\.\d%/);
  /* miejsce w „Więcej”, nie pod obciążeniem; blok z samą linią nie dokłada nazwy do wiersza */
  const wzor = SEKCJA.slice(SEKCJA.indexOf('<template id="fz-wiecej-wzor">'), SEKCJA.indexOf('</template>'));
  assert.equal(wzor.split('<div id="forma-gotowosc" data-fz-nazwa="sygnały"></div>').length, 2); assert.equal(wzor.split('<div id="forma-ef-trend" data-fz-nazwa="baza tlenowa"></div>').length, 2);
  assert.equal(SEKCJA.split('id="forma-gotowosc"').length, 2); assert.equal(SEKCJA.split('id="forma-ef-trend"').length, 2);
  assert.match(ZAKLADKA, /return b\.getAttribute\("data-fz-pusty"\) === null \? b\.getAttribute\("data-fz-nazwa"\) : null; \}\)\.filter\(Boolean\);/);
  assert.match(RYSOWNIK, /let el = document\.getElementById\(px \+ id\);\n {4}if \(el\) return el;\n {4}const kotw = document\.getElementById\(px \+ '-mono-line'\) \|\| document\.getElementById\(px \+ '-weekly-bars'\);/, 'gotowe miejsce ma pierwszeństwo; bez niego (panel trenera) pod słupkami');
  const T2 = goly(okno().ctx.window.FORMA_ZEGAREK_TEKSTY); for (const t of Object.values(T2)) assert.doesNotMatch(t, /—|[Gg]otowo|EF|HR\b/, t);
});

test('(6) „Przewidywane czasy”: nazwa, jedno wyjaśnienie, rok przy rekordzie; (7) dział „Dokąd to zmierza” kończy się przed „Więcej”', () => {
  assert.ok(SEKCJA.includes('aria-controls="fz-c-predykcje"><b>Przewidywane czasy</b>')); assert.ok(SEKCJA.includes('margin-bottom:10px;">Przewidywane czasy</div>'));
  assert.doesNotMatch(SEKCJA, />[^<]*Predykcj[^<]*</, 'słowo „Predykcje” nie zostaje w widocznym tekście'); assert.ok(!SEKCJA.includes('🔮')); assert.ok(!SEKCJA.includes('nie z bieżącej formy'));
  assert.match(STRONA, /const etykieta = maRekord \? 'Twój rekord' \+ \(Number\.isFinite\(rokRek\) && rokRek > 1900 \? ' \(' \+ Math\.round\(rokRek\) \+ '\)' : ''\) : \(sprzecznosc \? 'rekordy się nie zgadzają' : 'szacunek'\);/);
  assert.match(STRONA, /const podwiersz = maRekord \? \(wiek\.ostrzega \? 'dawny rekord, dziś może być poza zasięgiem' : ''\)\n/);
  for (const stare of ['PB się nie zgadzają', 'sprawdź życiówki na krótszych']) assert.ok(!STRONA.includes(stare), stare);
  const { F, Z } = modul(), IDS = ['fz-w-start', 'fz-w-predykcje', 'fz-l-predykcje', 'fz-l-start', 'fz-c-predykcje', 'fz-c-start', 'fz-n-start', 'fz-start-tresc', 'fz-dzial-dokad', 'fz-dzial-koniec'];
  const d = dok(IDS); d.$('fz-dzial-dokad').hidden = true; d.$('fz-dzial-koniec').hidden = true; d.$('fz-w-start').hidden = true; d.$('fz-w-predykcje').hidden = true;
  F.predykcje(d, [{ n: 'Maraton', czas: '2:27:00', rok: 2023 }]);
  assert.equal(d.$('fz-l-predykcje').textContent, 'z rekordu: maraton 2:27:00 (2023)'); assert.equal(d.$('fz-dzial-dokad').hidden, false); assert.equal(d.$('fz-dzial-koniec').hidden, false);
  F.predykcje(d, [{ n: '5 km', czas: '21:12' }, { n: '10 km', czas: '44:12', rok: '2026' }, { n: 'Półmaraton', czas: '1:37:31', rok: 2023 }]);
  assert.equal(d.$('fz-l-predykcje').textContent, 'z rekordu: 10 km 44:12 (2026)', 'jeden rekord, najnowszy');
  F.predykcje(d, [{ n: '5 km', czas: '21:12', rok: 2024 }, { n: '10 km', czas: '44:12', rok: 2024 }, { n: 'Maraton', czas: '3:40:00', rok: 2019 }]); assert.equal(d.$('fz-l-predykcje').textContent, 'z rekordu: 10 km 44:12 (2024)', 'ten sam rok: dłuższy dystans');
  F.predykcje(d, [{ n: '5 km', czas: '21:12' }, { n: 'Półmaraton', czas: '1:37:31' }]); assert.equal(d.$('fz-l-predykcje').textContent, 'z rekordu: półmaraton 1:37:31', 'bez lat: ostatni z listy, bez nawiasu');
  assert.equal(Z.PREDYKCJE.wWierszu, 'z rekordu: ');
  F.predykcje(d, []); assert.equal(d.$('fz-l-predykcje').textContent, ''); assert.equal(d.$('fz-dzial-dokad').hidden, true); assert.equal(d.$('fz-dzial-koniec').hidden, true, 'kreska znika razem z nagłówkiem');
  F.start(d, [{ data: '2026-12-13', nazwa: 'Bieg' }], '2026-12-08'); assert.equal(d.$('fz-dzial-dokad').hidden, false); assert.equal(d.$('fz-dzial-koniec').hidden, false);
  F.start(d, [], '2026-12-08'); assert.equal(d.$('fz-dzial-koniec').hidden, true);
  F.predykcje(dok(IDS.filter((x) => x !== 'fz-dzial-koniec')), [{ n: '10 km', czas: '44:12' }]);   /* strona bez kreski: nic się nie wywraca */
  const kolejnosc = ['id="fz-dzial-dokad"', 'id="fz-w-start"', 'id="fz-w-predykcje"', 'id="fz-dzial-koniec" hidden', 'id="fz-w-wiecej"', 'id="fz-w-porownaj"'].map((x) => SEKCJA.indexOf(x));
  assert.ok(kolejnosc.every((x) => x > 0)); assert.deepEqual(kolejnosc.slice().sort((a, b) => a - b), kolejnosc, 'kreska zamyka dział po przewidywanych czasach, przed „Więcej”');
  assert.match(SEKCJA, /\.fz-dzial-koniec\{height:0;border-top:1px solid rgba\(255,255,255,0\.16\);/);
});

test('(8) kilometry: dymek w pasie nad wykresem (nie zasłania słupków); bez opcji jak dotąd', () => {
  const g = vm.createContext({ document: { createElement: () => ({ style: {}, setAttribute() {}, offsetWidth: 80, offsetHeight: 34, textContent: '' }), addEventListener() {} }, console });
  vm.runInContext(KARTA, g); const K = g.BM_KARTA_KM;
  const pudlo = () => ({ style: {}, children: [], innerHTML: '', appendChild(c) { this.dzieci = (this.dzieci || []).concat([c]); return c; }, setAttribute() {}, addEventListener() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 300, height: 130 }) });
  const dane = { tygodnie: [30, 40, 50, 110, 12].map((km, i) => ({ lbl: 't' + i, km, okres: 'o' + i })) };
  let b = pudlo(); K.rysuj(b, null, dane, 'week', { srednia: true, dymekNad: true }); assert.equal(b.style.marginTop, '30px', 'miejsce na dymek nad słupkami');
  K.wybierz(b, 3, false); let dymek = b.dzieci[b.dzieci.length - 1];
  assert.equal(dymek.style.display, 'block'); assert.equal(dymek.style.bottom, '132px', 'nad całym wykresem (wysokość 130 px), także przy najwyższym słupku');
  assert.ok(parseInt(dymek.style.bottom, 10) - 130 + 34 <= 30 + 12, 'mieści się w pasie i odstępie pod nagłówkiem, nie wchodzi na przełącznik');
  K.wybierz(b, 0, false); assert.equal(b.dzieci[b.dzieci.length - 1].style.bottom, '132px', 'przy niskim słupku w tym samym miejscu');
  b = pudlo(); K.rysuj(b, null, dane, 'week', { srednia: true }); assert.equal(b.style.marginTop, undefined); K.wybierz(b, 3, false); dymek = b.dzieci[b.dzieci.length - 1];
  assert.ok(parseInt(dymek.style.bottom, 10) <= 130 - 34, 'bez opcji dymek zostaje w obrębie wykresu (profil)');
  assert.equal(ZAKLADKA.split('{ srednia: true, dymekNad: true }').length, 2);
});

test('(9) jeden rodzaj treningu: sam wiersz, bez koła; kalendarz w jednej barwie marki od ciemnej do jasnej; kalorie z datą DD.MM', () => {
  const { ctx, dom } = okno();
  ctx.__logi = [wpis(1, { distance_km: 10 }), wpis(3, { distance_km: 8 })];
  vm.runInContext("window._renderFormaTypes(__logi, 'forma')", ctx);
  let h = String(dom.daj('forma-types-content').innerHTML); assert.ok(!h.includes('<svg'), 'jeden rodzaj: bez koła'); assert.ok(h.includes('>Spokojny</div>') && h.includes('>18,0 km</div>')); assert.equal(h.split('class="fpie-legrow"').length, 2);
  ctx.__logi.push(wpis(2, { distance_km: 6, training_type: 'Tempo' })); vm.runInContext("window._renderFormaTypes(__logi, 'forma')", ctx);
  h = String(dom.daj('forma-types-content').innerHTML); assert.ok(h.includes('<svg width="120"')); assert.equal(h.split('class="fpie-slice"').length, 3);
  /* kalendarz */
  const kolory = [1, 2, 3, 4].map((l) => ctx.window.formaIntensityColor(l));
  for (const k of kolory) assert.match(k, /^#[0-9a-f]{6}$/, k);
  const rgb = (k) => [1, 3, 5].map((i) => parseInt(k.slice(i, i + 2), 16)), jasnosc = (k) => { const [r, gg, bb] = rgb(k); return 0.2126 * r + 0.7152 * gg + 0.0722 * bb; };
  for (let i = 1; i < 4; i++) assert.ok(jasnosc(kolory[i]) > jasnosc(kolory[i - 1]) + 30, 'od ciemnego do jasnego: ' + kolory[i - 1] + ' → ' + kolory[i]);
  for (const k of kolory) { const [r, gg, bb] = rgb(k); assert.ok(r > gg && gg > bb, 'barwa marki (pomarańcz), nie zieleń ani czerwień: ' + k); }
  assert.equal(kolory[2], '#e8561e', 'poziom wysoki to kolor marki'); assert.equal(ctx.window.formaIntensityColor(0), 'rgba(255,255,255,0.04)');
  const kal = RYSOWNIK.slice(RYSOWNIK.indexOf('  window._renderFormaHeatmap = function('), RYSOWNIK.indexOf('  // Kalorie weekly bars'));
  assert.ok(kal.includes("dayDateLabel + ' · ' + trimp + ' pkt'")); assert.doesNotMatch(kal, /' · TRIMP '|' — przyszłość'|#4ade80/);
  const kcal = RYSOWNIK.slice(RYSOWNIK.indexOf('  window._renderFormaKcalWeekly = function('), RYSOWNIK.indexOf('  window._renderFormaKcalWeekly = function(') + 5200);
  assert.ok(kcal.includes("const lbl = String(weekStart.getDate()).padStart(2, '0') + '.' + String(weekStart.getMonth() + 1).padStart(2, '0');")); assert.doesNotMatch(kcal, /background:#4ade80/);
  const t0 = czytaj('tests/blizna-556-forma-runda3-porzadki.test.js');
  assert.doesNotMatch(t0, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i); assert.doesNotMatch(t0, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
});
