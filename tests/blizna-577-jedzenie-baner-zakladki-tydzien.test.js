/* BLIZNA 577 (10.12.2026): Jedzenie, baner dnia, zakładki Dzisiaj / Tydzień / Ulubione, Tydzień na talerzu.
   1) moduł: tydzien() = 7 dni od dziś, dzień tygodnia bez dat, zdanie „W ten dzień” z tekstu Przed, „Wieczór przed” tylko przed długim i jakościowym,
      podsumowanie i zakupy, bez kcal, bez długich myślników; baner baner-<typ>.webp;
   2) strona: zakładki, historia w Dzienniku posiłków, Ulubione pusty stan, baner w nagłówku z tłem zastępczym;
   3) widok Tygodnia: wiersze, klik rozwija pełne Paliwo (jeden dzień naraz), błąd sieci nie udaje pustego planu. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const K = path.join(__dirname, '..');
const NUT = fs.readFileSync(path.join(K, 'nutrition.html'), 'utf8').replace(/\r\n/g, '\n');
const MODUL = fs.readFileSync(path.join(K, 'js', 'jedzenie-paliwo.mjs'), 'utf8');
const wytnij = (od, doPrzed) => { const i = NUT.indexOf(od), j = NUT.indexOf(doPrzed, i + od.length); assert.ok(i >= 0 && j > i, 'wycinek: ' + od); return NUT.slice(i, j); };
const plain = (x) => JSON.parse(JSON.stringify(x));
const mc = vm.createContext({}); vm.runInContext(MODUL, mc); const M = mc.BM_JEDZENIE_PALIWO;
const W = (date, type) => ({ date, type, status: 'planned' });

test('(1) stałe: zdanie „W ten dzień” jest skrótem tekstu Przed, „Wieczór przed” i zakupy dokładnie wg zlecenia, bez długich myślników i liczb kalorii', () => {
  for (const k of Object.values(M.KATEGORIE)) {
    const z = M.TYDZIEN_ZDANIE[k]; assert.ok(z && z.length < 120 || k === 'jakosci' || k === 'dlugi', k);
    const tekst = M.TEKSTY[k].wiersze ? M.TEKSTY[k].wiersze[0] : M.TEKSTY[k].tekst;
    if (k !== 'brak-planu') assert.ok(tekst.includes(z), 'zdanie to skrót tekstu kategorii: ' + k);
  }
  assert.equal(M.WIECZOR_PRZED.dlugi, 'Jutro długie. Na kolację porcja makaronu, ryżu albo ziemniaków, bez nowych potraw.');
  assert.equal(M.WIECZOR_PRZED.jakosci, 'Jutro mocniej. Zwykła kolacja z porcją węglowodanów, rano zjedz 2-3 godziny przed treningiem.');
  assert.equal(M.ZAKUPY, 'Warto mieć w domu: makaron albo ryż, banany, jogurt, miód.'); assert.doesNotMatch(M.BRAK_PLANU_INNY_DZIEN, /dziś|[—–]/);
  assert.deepEqual(Object.keys(M.WIECZOR_PRZED), ['dlugi', 'jakosci']);
  const wszystko = JSON.stringify([M.TYDZIEN_ZDANIE, M.WIECZOR_PRZED, M.ZAKUPY, M.DNI_TYGODNIA]);
  assert.doesNotMatch(wszystko, /[—–]/, 'bez długich myślników'); assert.doesNotMatch(wszystko, /kcal|kalori|\d+\s?g\b/i, 'bez kcal i gramów');
  assert.deepEqual(plain(M.DNI_TYGODNIA), ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota']);
  assert.equal(M.banerPaliwa('dlugi'), 'assets/ui/jedzenie/baner-dlugi.webp'); assert.equal(M.banerPaliwa('brak-planu'), 'assets/ui/jedzenie/baner-brak-planu.webp'); assert.equal(M.banerPaliwa('x'), null);
});

test('(2) tydzien(): 7 dni od dziś z dniami tygodnia, kategorie z planu, „Wieczór przed” tylko gdy następny dzień jest długi lub jakościowy (także dla 7. dnia), podsumowanie i zakupy', () => {
  const plan = [W('2026-12-11', 'Tempo'), W('2026-12-13', 'Wybieganie'), W('2026-12-14', 'Odpoczynek'), W('2026-12-16', 'Easy run'), W('2026-12-17', 'Wybieganie')];   // czwartek 10.12 = dziś
  const w = M.tydzien('2026-12-10', plan, []);
  assert.deepEqual(plain(w.dni.map((d) => d.dzien)), ['czwartek', 'piątek', 'sobota', 'niedziela', 'poniedziałek', 'wtorek', 'środa']);
  assert.deepEqual(plain(w.dni.map((d) => d.kategoria)), ['brak-planu', 'jakosci', 'brak-planu', 'dlugi', 'wolny', 'brak-planu', 'lekki'], 'dzień bez planu: brak-planu');
  const kz = w.dni.map((d) => d.wieczor);
  assert.equal(kz[0], M.WIECZOR_PRZED.jakosci, 'czwartek: jutro mocniej'); assert.equal(kz[1], null); assert.equal(kz[2], M.WIECZOR_PRZED.dlugi, 'sobota: jutro długie');
  assert.equal(kz[3], null); assert.equal(kz[4], null); assert.equal(kz[5], null);
  assert.equal(kz[6], M.WIECZOR_PRZED.dlugi, 'siódmy dzień: dzień po nim (17.12) jest długi, więc potrzebny jest plan na 8 dni');
  assert.equal(w.podsumowanie, 'W tym tygodniu: 1 długie, 1 mocne.'); assert.equal(w.zakupy, M.ZAKUPY);
  w.dni.forEach((d) => assert.equal(d.zdanie, M.TYDZIEN_ZDANIE[d.kategoria]));
  const pusty = M.tydzien('2026-12-10', [], []); assert.equal(pusty.podsumowanie, 'W tym tygodniu: 0 długie, 0 mocne.'); assert.equal(pusty.zakupy, ''); assert.ok(pusty.dni.every((d) => d.kategoria === 'brak-planu' && d.wieczor === null));
  const start = M.tydzien('2026-12-10', [], ['2026-12-12']); assert.deepEqual(plain(start.dni.slice(1, 4).map((d) => d.kategoria)), ['przed-startem', 'start', 'brak-planu'], 'cele startowe liczone jak w karcie Paliwa');
  assert.equal(M.tydzien('zły', [], []), null, 'zła data: bez wyjątku');
  const miss = M.tydzien('2026-12-10', [{ date: '2026-12-11', type: 'Wybieganie', status: 'missed' }], []); assert.equal(miss.dni[1].kategoria, 'brak-planu', 'opuszczony trening się nie liczy');
});

test('(3) strona: zakładki Dzisiaj / Tydzień / Ulubione, Historia wewnątrz zwiniętego Dziennika posiłków, Ulubione pusty stan, stare identyfikatory widoków zniknęły', () => {
  assert.match(NUT, /id="tab-today"[^>]*>Dzisiaj<\/button>\s*<button type="button" class="tab st-zakladka"[^>]*id="tab-week"[^>]*>Tydzień<\/button>\s*<button type="button" class="tab st-zakladka"[^>]*id="tab-ulubione"[^>]*>Ulubione<\/button>/);
  assert.doesNotMatch(NUT, /id="tab-history"|id="view-history"|switchTab\('history'\)|>Historia<\/button>/);
  const dz = wytnij('id="dz-zwij-tresc"', '<!-- blizna-572: Często jadane');
  for (const id of ['dz-zakres-dzien', 'dz-zakres-wykresy', 'dz-zakres-historia', 'dz-sw-dzien', 'dz-sw-wykresy', 'dz-sw-historia', 'hist-avg-kcal', 'macro-cards', 'meal-slots']) assert.ok(dz.includes('id="' + id + '"'), 'w dzienniku: ' + id);
  assert.ok(dz.includes('onclick="exportCSV()"'), 'eksport CSV z historią w dzienniku');
  assert.match(dz, /id="dz-sw-wykresy" hidden/); assert.match(dz, /id="dz-sw-historia" hidden/);
  const ul = wytnij('<div id="view-ulubione"', '</div><!-- /view-ulubione -->'); assert.ok(ul.includes('id="ulub-lista"') && ul.includes('style="display:none;"'), 'Ulubione: lista wypełniana od 579');
  const kod = wytnij('function switchTab', 'function dziennikZakres'); assert.match(kod, /tab === 'week'\) zaladujTydzien\(\)/); assert.doesNotMatch(kod, /loadHistoryView|loadWeekView/, 'zakładki nie ładują już historii');
  const zakres = wytnij('function dziennikZakres', '// ═══════'); assert.match(zakres, /z === 'wykresy'\) loadWeekView\(\)/); assert.match(zakres, /z === 'historia'\) loadHistoryView\(\)/);
  assert.match(NUT, /_nutWidokOffline\('dz-sw-historia'/); assert.match(NUT, /_nutWidokOffline\('dz-sw-wykresy'/);
});

function elem(id) { return { id, innerHTML: '', textContent: '', hidden: false, style: {}, attrs: {}, classList: { s: new Set(), add(x) { this.s.add(x); }, remove(x) { this.s.delete(x); }, toggle(x, v) { v ? this.s.add(x) : this.s.delete(x); }, contains(x) { return this.s.has(x); } }, setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k] === undefined ? null : this.attrs[k]; } }; }
function ekran(opcje = {}) {
  const dom = {}, get = (id) => dom[id] || (dom[id] = elem(id)); const pytania = []; const offline = [];
  const q = (tab) => { const o = { tab, eq: [] }; pytania.push(o); const p = { select: () => p, eq: (k, v) => { o.eq.push([k, v]); return p; }, gte: (k, v) => { o.gte = [k, v]; return p; }, lte: (k, v) => { o.lte = [k, v]; return p; }, maybeSingle: () => p,
    then: (ok, ko) => Promise.resolve(tab === 'trainings' ? { data: opcje.treningi || [], error: opcje.blad || null } : { data: opcje.ath || { race_goals: '[]', target_date: null }, error: null }).then(ok, ko) }; return p; };
  const ctx = vm.createContext({ console: { warn() {}, log() {}, error() {} }, Promise, Array, Object, Number, String, JSON, Set, Math, Date, sb: { from: q }, _athleteRowId: 'a-1',
    escapeHtml: (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), _nutWidokOffline: (id, co, o) => offline.push([id, co, o]) });
  ctx.window = ctx; ctx.document = { getElementById: get }; ctx.parseRaceGoals = (j) => JSON.parse(j || '[]'); if (opcje.bladSieci) ctx.bmBladSieci = () => true;
  vm.runInContext(MODUL, ctx);
  vm.runInContext(wytnij('function paliwoTrescHtml', 'function odswiezPaliwo') + wytnij('let _tydzienDane', '/* blizna-570: przepisy pisane ręcznie.') + '\nthis.f = { zaladujTydzien, tydzienRysuj, tydzienPrzelacz, ustawBaner, stan: () => ({ dane: _tydzienDane, otwarty: _tydzienOtwarty }) };', ctx);
  return { f: ctx.f, el: get, pytania, offline, ctx };
}
const dzis = new Date().toLocaleDateString('en-CA'); const plus = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('en-CA'); };

test('(4) widok Tygodnia: jedno zapytanie o plan na 8 dni, 7 wierszy z dniem tygodnia, emblematem i zdaniami; klik rozwija pełne Paliwo, jeden dzień naraz, bez dat i kcal', async () => {
  const s = ekran({ treningi: [W(plus(1), 'Tempo'), W(plus(3), 'Wybieganie')] });
  await s.f.zaladujTydzien();
  const zt = s.pytania.find((p) => p.tab === 'trainings'); assert.deepEqual(plain(zt.eq), [['athlete_id', 'a-1']]); assert.deepEqual(plain(zt.gte), ['date', dzis]); assert.deepEqual(plain(zt.lte), ['date', plus(7)], 'dziś + 7 dni = 8 dni planu');
  const h = s.el('tyd-lista').innerHTML;
  assert.equal((h.match(/class="tyd-rz"/g) || []).length, 7); assert.equal((h.match(/class="tyd-emblemat"/g) || []).length, 7);
  assert.match(h, /tyd-dzis">dziś</); assert.equal((h.match(/W ten dzień/g) || []).length, 7); assert.equal((h.match(/Wieczór przed/g) || []).length, 2, 'tylko dni, po których jest mocny lub długi');
  assert.doesNotMatch(h, /\d{4}-\d{2}-\d{2}|\d{1,2}\.\d{2}\.|kcal/, 'bez dat i kalorii'); assert.doesNotMatch(h, /paliwo-moment/, 'zwinięte: bez pełnego Paliwa');
  assert.match(s.el('tyd-podsum').innerHTML, /W tym tygodniu: 1 długie, 1 mocne\./); assert.match(s.el('tyd-podsum').innerHTML, /Warto mieć w domu: makaron albo ryż, banany, jogurt, miód\./);
  s.f.tydzienPrzelacz(3); let o = s.el('tyd-lista').innerHTML;
  assert.equal((o.match(/aria-expanded="true"/g) || []).length, 1); assert.match(o, /tyd-szczegol/); assert.ok((o.match(/paliwo-moment/g) || []).length === 3, 'Przed, W trakcie, Po dla długiego dnia'); assert.match(o, />Przed</); assert.match(o, />W trakcie</); assert.match(o, />Po</); assert.match(o, /To ogólne wskazówki, nie dieta/);
  assert.doesNotMatch(o, /dziś nic w planie/);
  s.f.tydzienPrzelacz(2); const bp = s.el('tyd-lista').innerHTML; assert.match(bp, /Nie masz tego dnia nic w planie/); assert.doesNotMatch(bp, /Nie masz dziś/, 'inny dzień niż dziś: bez słowa „dziś”');
  s.f.tydzienPrzelacz(0); assert.match(s.el('tyd-lista').innerHTML, /Nie masz dziś nic w planie/, 'dziś: tekst jak w karcie');
  s.f.tydzienPrzelacz(1); o = s.el('tyd-lista').innerHTML; assert.equal((o.match(/tyd-szczegol/g) || []).length, 1, 'jeden dzień naraz'); assert.equal(s.f.stan().otwarty, 1);
  s.f.tydzienPrzelacz(1); assert.doesNotMatch(s.el('tyd-lista').innerHTML, /tyd-szczegol/, 'ponowny klik zwija');
  const brak = ekran({ treningi: [] }); await brak.f.zaladujTydzien(); assert.match(brak.el('tyd-podsum').innerHTML, /0 długie, 0 mocne/); assert.doesNotMatch(brak.el('tyd-podsum').innerHTML, /Warto mieć/); assert.equal((brak.el('tyd-lista').innerHTML.match(/data-kategoria="brak-planu"/g) || []).length, 7);
});

test('(5) błędy: sieć = stan offline widoku (bez udawania pustego planu), inny błąd = zdanie, brak identyfikatora zawodnika = nic', async () => {
  const sieć = ekran({ blad: { message: 'x' }, bladSieci: true }); await sieć.f.zaladujTydzien();
  assert.deepEqual(plain(sieć.offline.at(-1)), ['view-week', 'planu tygodnia', true]); assert.equal(sieć.el('tyd-lista').innerHTML, '');
  const inny = ekran({ blad: { message: 'x' } }); await inny.f.zaladujTydzien(); assert.equal(inny.el('tyd-lista').textContent, 'Nie udało się wczytać planu tygodnia. Spróbuj za chwilę.'); assert.deepEqual(plain(inny.offline.at(-1)), ['view-week', 'planu tygodnia', false]);
  const bez = ekran({}); bez.ctx._athleteRowId = null; await bez.f.zaladujTydzien(); assert.equal(bez.pytania.length, 0);
});

test('(6) baner dnia: nagłówek ma własny obraz (wyłącza zdjęcie parku), adres wg typu dnia, brak pliku zostawia tło w kolorach marki; plan nieznany = bez banera', () => {
  assert.match(NUT, /<section class="bm-hero z-obrazem" data-bm-hero="nutrition" data-baner="brak-planu" data-baner-stan="ladowanie" id="jedz-hero">/); assert.match(NUT, /<img class="bm-hero-img" id="jedz-baner" alt="" decoding="async">/);
  const s = ekran({}); const hero = s.el('jedz-hero'), img = s.el('jedz-baner');
  s.f.ustawBaner('dlugi'); assert.equal(img.src, 'assets/ui/jedzenie/baner-dlugi.webp'); assert.equal(hero.attrs['data-baner'], 'dlugi');
  img.onload(); assert.ok(img.classList.contains('on') && hero.classList.contains('z-baner'), 'plik wczytany: baner widoczny');
  s.f.ustawBaner('jakosci'); assert.ok(!img.classList.contains('on'), 'zmiana typu: stary baner schodzi do czasu wczytania nowego'); img.onerror(); assert.ok(!img.classList.contains('on') && !hero.classList.contains('z-baner'), 'brak pliku: tło zastępcze');
  s.f.ustawBaner(null); assert.equal(hero.attrs['data-baner'], 'brak-planu'); assert.ok(!hero.classList.contains('z-baner'));
  for (const k of ['dlugi', 'jakosci', 'start', 'przed-startem', 'wolny']) assert.ok(NUT.includes('[data-baner="' + k + '"]'), 'tło zastępcze: ' + k);
  assert.match(NUT, /\.bm-hero\.z-obrazem::after|z-obrazem/); assert.match(NUT, /ustawBaner\(p\.kategoria\)/); assert.match(NUT, /ustawBaner\(null\)/);
  const sw = fs.readFileSync(path.join(K, 'sw.js'), 'utf8'); assert.doesNotMatch(sw, /assets\/ui\/jedzenie\/baner-/, 'banery bez precache');
});
