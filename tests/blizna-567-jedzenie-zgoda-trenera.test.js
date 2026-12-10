/* BLIZNA 567 (9.12.2026): Jedzenie, zgoda zawodnika na wgląd trenera, front (wchodzi PRZED migracją 20261260, działa w obu stanach bazy).
   (a) nutrition.html: wiersz „Co widzi trener” z dwoma przełącznikami (posiłki, waga), domyślnie wyłączone, tylko dla kont z trenerem.
       Przed migracją wiersz jest ukryty, a brak funkcji jedzenie_zgody_trenera nie daje błędu na ekranie; po migracji pojawia się sam.
   (b) Panel Dieta w trener.html, kalendarz trenera i Forma w panelu trenera: stan „Zawodnik nie udostępnia …” (osobno posiłki i waga),
       odróżniony od „brak danych”; bez komunikatów o błędach.
   (c) Dwa stany bazy: przed migracją jak dotąd, po migracji bez zgody stan „nie udostępnia”, po włączeniu dane wracają.
   Zegar w teście jest stały. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { zaladujSb } = require('./_srodowisko.js');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const SB = czytaj('sb' + '.js'), KAL = czytaj('kalendarz.html'), TRE = czytaj('trener.html'), NUT = czytaj('nutrition.html');
const wytnij = (tekst, od, doPrzed) => { const i = tekst.indexOf(od), j = tekst.indexOf(doPrzed, i + od.length); assert.ok(i >= 0 && j > i, 'wycinek: ' + od); return tekst.slice(i, j); };
const plain = (x) => JSON.parse(JSON.stringify(x));
const TERAZ = new Date(2026, 11, 9, 12, 0, 0).getTime();
class Zegar extends Date { constructor(...a) { if (a.length) super(...a); else super(TERAZ); } static now() { return TERAZ; } }

/* atrapa klienta: tabele z danymi, rpc ze stanem bazy ('przed' = brak funkcji, błąd; albo obiekt zgód); zapisuje pytania */
function klient({ rpc, tabele = {}, athletes = { id: 'zaw-1', user_id: 'konto-1', coach_id: 'tren-1' }, zapis = {} }) {
  const pytania = [];
  return {
    pytania,
    rpc(nazwa, arg) { pytania.push({ rpc: nazwa, arg }); if (rpc === 'przed') return Promise.resolve({ data: null, error: { code: 'PGRST202' } }); return Promise.resolve({ data: rpc, error: null }); },
    from(tab) {
      const p = { tab, eq: [], op: 'select' }; pytania.push(p);
      const wynik = () => (tab === 'athletes' ? { data: athletes, error: null } : tab in tabele ? { data: tabele[tab], error: null } : { data: [], error: null });
      const q = { select(k) { p.select = k; return q; }, eq(k, v) { p.eq.push([k, v]); return q; }, gte() { return q; }, lte() { return q; }, order() { return q; }, limit() { return q; },
        maybeSingle() { return Promise.resolve(wynik()); },
        update(z) { p.op = 'update'; p.zmiana = z; return q; }, insert(z) { p.op = 'insert'; p.zmiana = z; return Promise.resolve(zapis.insert || { error: null }); },
        then(res, rej) { if (p.op === 'update') return Promise.resolve(zapis.update || { data: [{ athlete_id: 'konto-1' }], error: null }).then(res, rej); return Promise.resolve(wynik()).then(res, rej); } };
      return q;
    },
  };
}

/* ═════ kalendarz trenera ═════ */
function kalendarz(rola, stan, posilki) {
  const k = klient({ rpc: stan, tabele: { nutrition_meals: posilki || [] } });
  const el = {}; const dom = (id) => el[id] || (el[id] = { style: {}, textContent: '', innerHTML: '' });
  const ctx = vm.createContext({ window: {}, sb: { ...k, auth: { getSession: () => Promise.resolve({ data: { session: { user: { id: 'konto-1' } } } }) } }, document: { getElementById: dom, querySelectorAll: () => [] }, Date: Zegar, console, Math, parseFloat,
    escapeHtml: (s) => String(s), prefetchFoodImages: () => Promise.resolve(), cssUrlJedzenia: (s) => s, getFoodImageSync: () => '', _urlRole: rola, currentWeekStart: '2026-12-07' });
  ctx.window = ctx; ctx.window.icHtml = () => '';
  ctx.window._calSelectedAthleteId = rola === 'coach' ? 'zaw-1' : null;
  vm.runInContext(wytnij(KAL, 'async function getCurrentNutritionUserId', 'function getDayKcal') + '\n' + wytnij(KAL, 'function renderDayMealsList', 'function updateDayMealsTotals') + '\n' + wytnij(KAL, 'function updateDayMealsTotals', '// Edycja posiłku') +
    '\nthis.f = { loadMealsForWeek, renderDayMealsList, updateDayMealsTotals };', ctx);
  return { f: ctx.f, ctx, el: dom, pytania: k.pytania, tabela: () => k.pytania.filter((p) => p.tab === 'nutrition_meals').length };
}
const POSILEK = [{ id: 'm1', eaten_at: '2026-12-09T08:00:00', name: 'Owsianka', meal_type: 'breakfast', kcal: 400, protein_g: 12, carbs_g: 60, fat_g: 8 }];

test('(b)(c) kalendarz trenera: przed migracją jak dotąd; bez zgody „nie udostępnia”; po włączeniu dane wracają', async () => {
  const przed = kalendarz('coach', 'przed', POSILEK); await przed.f.loadMealsForWeek();
  assert.equal(przed.tabela(), 1, 'przed migracją: posiłki pytane jak dotąd'); assert.equal(przed.ctx.window._calPosilkiNieudostepnione, false);
  assert.equal(Object.values(przed.ctx.window._calMeals).flat().length, 1);
  przed.f.renderDayMealsList(Object.values(przed.ctx.window._calMeals)[0]); assert.doesNotMatch(przed.el('meals-list-wrap').innerHTML, /nie udostępnia/);

  const bez = kalendarz('coach', { posilki: false, waga: true }, POSILEK); await bez.f.loadMealsForWeek();
  assert.equal(bez.tabela(), 0, 'bez zgody nie pytamy o posiłki'); assert.equal(bez.ctx.window._calPosilkiNieudostepnione, true);
  bez.f.renderDayMealsList([]); assert.match(bez.el('meals-list-wrap').innerHTML, /data-stan="nie-udostepnia"/); assert.match(bez.el('meals-list-wrap').innerHTML, /Zawodnik nie udostępnia posiłków/);
  assert.doesNotMatch(bez.el('meals-list-wrap').innerHTML, /Brak posiłków w tym dniu/);
  bez.f.updateDayMealsTotals([]); for (const id of ['kcal', 'p', 'c', 'f']) assert.equal(bez.el('meals-total-' + id).textContent, '—');
  assert.deepEqual(plain(bez.pytania.find((p) => p.rpc)), { rpc: 'jedzenie_zgody_trenera', arg: { p_athlete_id: 'zaw-1' } }, 'pytanie identyfikatorem zawodnika (athletes.id)');

  const z = kalendarz('coach', { posilki: true, waga: false }, POSILEK); await z.f.loadMealsForWeek();
  assert.equal(z.tabela(), 1); assert.equal(z.ctx.window._calPosilkiNieudostepnione, false); assert.equal(Object.values(z.ctx.window._calMeals).flat().length, 1);
  z.f.renderDayMealsList(Object.values(z.ctx.window._calMeals)[0]); assert.match(z.el('meals-list-wrap').innerHTML, /Owsianka/);
  z.f.updateDayMealsTotals(Object.values(z.ctx.window._calMeals)[0]); assert.equal(z.el('meals-total-kcal').textContent, 400);

  /* zawodnik we własnym kalendarzu: bez pytania o zgody, stan „nie udostępnia” nigdy */
  const wlasny = kalendarz('athlete', { posilki: false, waga: false }, POSILEK); await wlasny.f.loadMealsForWeek();
  assert.equal(wlasny.pytania.filter((p) => p.rpc).length, 0); assert.equal(wlasny.tabela(), 1);
  wlasny.f.renderDayMealsList([]); assert.doesNotMatch(wlasny.el('meals-list-wrap').innerHTML, /nie udostępnia/);
});

/* ═════ panel Dieta trenera ═════ */
async function panelDiety(stan, { profil, posilki } = {}) {
  const k = klient({ rpc: stan, tabele: { nutrition_profiles: profil === undefined ? { tdee: 2500, bmr: 1700, goal: 'maintain', weight_kg: 70, height_cm: 180, age: 30, activity_level: 1.4 } : profil, nutrition_meals: posilki || [] } });
  const kontener = { innerHTML: '' };
  const ctx = vm.createContext({ window: { _selectedAthleteId: 'zaw-1', computeTargetKcal: (t) => t || null, normalizujCelZywieniowy: (g) => (g === 'surplus' ? 'surplus' : 'maintain') }, sb: k, document: { getElementById: () => kontener }, Date: Zegar, console, Math, Number, Object, Array, Promise,
    escapeHtml: (s) => String(s), PUSTKA: { dekoruj: (a, b) => b }, _trOffline: () => false, _dbAthletes: [{ id: 'zaw-1', user_id: 'konto-1' }] });
  vm.runInContext(wytnij(TRE, 'async function loadPanelDiet', 'window.loadPanelDiet = loadPanelDiet') + '\nthis.f = loadPanelDiet;', ctx);
  await ctx.f();
  return { html: kontener.innerHTML, pytania: k.pytania, tab: (t) => k.pytania.filter((p) => p.tab === t).length };
}
const DZIS_POSILEK = [{ id: 'm1', eaten_at: new Date(TERAZ).toISOString(), name: 'Owsianka', meal_type: 'breakfast', kcal: 400, protein_g: 12, carbs_g: 60, fat_g: 8, fiber_g: 5 }];

test('(b)(c) panel Dieta: przed migracją jak dotąd; osobne stany „nie udostępnia” dla wagi i posiłków; po zgodzie dane', async () => {
  const przed = await panelDiety('przed', { posilki: DZIS_POSILEK });
  assert.equal(przed.tab('nutrition_profiles'), 1); assert.equal(przed.tab('nutrition_meals'), 1);
  assert.doesNotMatch(przed.html, /nie udostępnia/); assert.match(przed.html, /Owsianka/); assert.match(przed.html, /TDEE/);

  const nic = await panelDiety({ posilki: false, waga: false }, { posilki: DZIS_POSILEK });
  assert.equal(nic.tab('nutrition_profiles'), 0, 'bez zgody na wagę nie pytamy o profil'); assert.equal(nic.tab('nutrition_meals'), 0, 'bez zgody na posiłki nie pytamy o posiłki');
  assert.match(nic.html, /data-stan="nie-udostepnia-wagi"[^>]*>\s*Zawodnik nie udostępnia wagi i danych profilu\./);
  assert.match(nic.html, /data-stan="nie-udostepnia-posilkow"[^>]*>\s*Zawodnik nie udostępnia posiłków\./);
  assert.doesNotMatch(nic.html, /Brak wpisów dziś|nie ma jeszcze profilu|Błąd|Owsianka|TDEE/);
  assert.deepEqual(plain(nic.pytania.find((p) => p.rpc)), { rpc: 'jedzenie_zgody_trenera', arg: { p_athlete_id: 'zaw-1' } });

  const tylkoPosilki = await panelDiety({ posilki: true, waga: false }, { posilki: DZIS_POSILEK });
  assert.match(tylkoPosilki.html, /nie-udostepnia-wagi/); assert.doesNotMatch(tylkoPosilki.html, /nie-udostepnia-posilkow/); assert.match(tylkoPosilki.html, /Owsianka/); assert.equal(tylkoPosilki.tab('nutrition_profiles'), 0);
  const tylkoWaga = await panelDiety({ posilki: false, waga: true }, { posilki: DZIS_POSILEK });
  assert.match(tylkoWaga.html, /nie-udostepnia-posilkow/); assert.doesNotMatch(tylkoWaga.html, /nie-udostepnia-wagi/); assert.match(tylkoWaga.html, /TDEE/); assert.doesNotMatch(tylkoWaga.html, /Owsianka/); assert.equal(tylkoWaga.tab('nutrition_meals'), 0);

  const wszystko = await panelDiety({ posilki: true, waga: true }, { posilki: DZIS_POSILEK });
  assert.doesNotMatch(wszystko.html, /nie udostępnia/); assert.match(wszystko.html, /Owsianka/); assert.match(wszystko.html, /TDEE/);

  /* „brak danych” to nadal inny stan: zgoda jest, profilu nie ma, posiłków nie ma */
  const pusty = await panelDiety({ posilki: true, waga: true }, { profil: null, posilki: [] });
  assert.match(pusty.html, /nie ma jeszcze profilu nutrition/); assert.match(pusty.html, /Brak wpisów dziś/); assert.doesNotMatch(pusty.html, /nie udostępnia/);
});

/* ═════ Forma w panelu trenera ═════ */
function kartaPfo() {
  const ctx = zaladujSb(); ctx.Date = Zegar;
  const rodzic = { style: { display: '' }, insertBefore(u) { this.u = u; } };
  const el = { style: {}, innerHTML: 'stare', parentNode: rodzic, nextSibling: null, querySelectorAll: () => [], querySelector: () => null, addEventListener() {}, contains: () => false };
  const utworzone = {};
  ctx.document.getElementById = (id) => (id === 'pfo-kcal-weekly' ? el : (utworzone[id] || null));
  ctx.document.createElement = () => { const u = { style: { cssText: '', display: '' }, textContent: '' }; return new Proxy(u, { set(o, k, v) { o[k] = v; if (k === 'id') utworzone[v] = o; return true; } }); };
  ctx.window.matchMedia = () => ({ matches: true });
  return { W: ctx.window, el, rodzic, uwaga: () => { const u = utworzone['pfo-kcal-uwaga']; return u && u.style.display !== 'none' ? u.textContent : ''; } };
}
const L_KCAL = [{ logged_at: '2026-12-08T07:00:00', duration: '50:00', training_type: 'Spokojny', calories: 300 }];
const L_BEZ = [{ logged_at: '2026-12-08T07:00:00', duration: '50:00', training_type: 'Spokojny', calories: null }];

test('(b) Forma w panelu trenera: „zawodnik nie udostępnia wagi” zamiast schowanego pudełka; brak danych nadal chowa', () => {
  const nie = kartaPfo(); nie.W._renderFormaKcalWeekly(L_BEZ, 'pfo', null, undefined, false, true);
  assert.equal(nie.rodzic.style.display, '', 'pudełko zostaje'); assert.match(nie.el.innerHTML, /data-stan="nie-udostepnia-wagi"[^>]*>Zawodnik nie udostępnia wagi\./); assert.equal(nie.uwaga(), '');
  const zKcal = kartaPfo(); zKcal.W._renderFormaKcalWeekly(L_KCAL, 'pfo', null, undefined, false, true);
  assert.match(zKcal.el.innerHTML, /fwb-bar/); assert.equal(zKcal.uwaga(), 'Zawodnik nie udostępnia wagi. Tylko treningi z zapisanymi kaloriami.');
  const brak = kartaPfo(); brak.W._renderFormaKcalWeekly(L_BEZ, 'pfo', null, undefined, false, false);
  assert.equal(brak.rodzic.style.display, 'none', 'brak danych bez zgody sprawy: pudełko schowane jak w 560'); assert.doesNotMatch(brak.el.innerHTML, /nie udostępnia/);
  const bezParametru = kartaPfo(); bezParametru.W._renderFormaKcalWeekly(L_BEZ, 'pfo', null, undefined, false); assert.equal(bezParametru.rodzic.style.display, 'none');
  const zWaga = kartaPfo(); zWaga.W._renderFormaKcalWeekly(L_KCAL, 'pfo', 70, undefined, false, true);
  assert.equal(zWaga.uwaga(), '', 'z wagą stan „nie udostępnia” nie ma sensu'); assert.doesNotMatch(zWaga.el.innerHTML, /nie udostępnia/);
  const wraca = kartaPfo(); wraca.W._renderFormaKcalWeekly(L_BEZ, 'pfo', null, undefined, false, true); wraca.W._renderFormaKcalWeekly(L_KCAL, 'pfo', 72, undefined, false, false);
  assert.match(wraca.el.innerHTML, /fwb-bar/); assert.equal(wraca.uwaga(), '');
});

test('(b)(c) Forma: pytanie o zgodę tylko w panelu trenera i tylko gdy wagi nie ma; błąd pytania to „zgody nieznane”, jak przed migracją', () => {
  const f = wytnij(SB, 'let wagaNieudostepniona = false;', 'Compute endDate dynamic');
  assert.ok(f.includes("if (px === 'pfo' && !(weightKg > 0)) {"));
  assert.ok(f.includes("sb.rpc('jedzenie_zgody_trenera', { p_athlete_id: athleteId })"));
  assert.ok(f.includes('_z.data.waga !== true'));
  assert.ok(f.includes('catch (e) { wagaNieudostepniona = false; }'));
  assert.ok(SB.includes('window._renderFormaKcalWeekly(logs || [], px, weightKg, undefined, !!(options && options.animate), wagaNieudostepniona);'));
});

/* ═════ nutrition.html: wiersz „Co widzi trener” ═════ */
function stronaJedzenia(opcje) {
  const k = klient(opcje);
  const el = {}; const dom = (id) => el[id] || (el[id] = { style: {}, checked: false, disabled: false });
  const toasty = [];
  const ctx = vm.createContext({ sb: k, _athleteRowId: 'zaw-1', _athleteId: 'konto-1', _profile: opcje.profil === undefined ? { athlete_id: 'konto-1' } : opcje.profil, document: { getElementById: dom }, showToast: (t) => toasty.push(t), console, Promise,
    loadProfile: async () => { ctx._profile = { athlete_id: 'konto-1' }; } });
  vm.runInContext(wytnij(NUT, 'function odswiezPodsumowanieZgod', 'function closeProfileModal') + '\nthis.f = { zaladujZgodyTrenera, zapiszZgodeTrenera, przelaczZgodyTrenera, odswiezPodsumowanieZgod };', ctx);
  return { f: ctx.f, ctx, el: dom, pytania: k.pytania, toasty };
}

test('(a)(c) „Co widzi trener”: ukryte bez trenera i przed migracją, widoczne po migracji ze stanem z bazy; bez błędów na ekranie', async () => {
  const przed = stronaJedzenia({ rpc: 'przed' }); await przed.f.zaladujZgodyTrenera();
  assert.equal(przed.el('zgoda-trenera').style.display, 'none', 'przed migracją ukryte'); assert.deepEqual(plain(przed.toasty), []);
  const bezTrenera = stronaJedzenia({ rpc: { posilki: false, waga: false }, athletes: { coach_id: null } }); await bezTrenera.f.zaladujZgodyTrenera();
  assert.equal(bezTrenera.el('zgoda-trenera').style.display, 'none'); assert.equal(bezTrenera.pytania.filter((p) => p.rpc).length, 0, 'bez trenera nie pytamy o zgody');
  const nic = stronaJedzenia({ rpc: { posilki: false, waga: false } }); await nic.f.zaladujZgodyTrenera();
  assert.equal(nic.el('zgoda-trenera').style.display, ''); assert.equal(nic.el('zt-posilki').checked, false); assert.equal(nic.el('zt-waga').checked, false, 'domyślnie wyłączone');
  assert.deepEqual(plain(nic.pytania.find((p) => p.rpc)), { rpc: 'jedzenie_zgody_trenera', arg: { p_athlete_id: 'zaw-1' } });
  const jedna = stronaJedzenia({ rpc: { posilki: true, waga: false } }); await jedna.f.zaladujZgodyTrenera();
  assert.equal(jedna.el('zt-posilki').checked, true); assert.equal(jedna.el('zt-waga').checked, false);
  const wraca = stronaJedzenia({ rpc: { posilki: false, waga: false } }); wraca.el('zgoda-trenera').style.display = ''; wraca.ctx.sb.rpc = () => Promise.reject(new Error('sieć'));
  await wraca.f.zaladujZgodyTrenera(); assert.equal(wraca.el('zgoda-trenera').style.display, 'none', 'wyjątek chowa wiersz, bez komunikatu'); assert.deepEqual(plain(wraca.toasty), []);
});

test('(a) zapis zgody: zmienia tylko swoją kolumnę własnego profilu; brak wiersza to wstawienie; błąd cofa przełącznik z krótkim komunikatem', async () => {
  const s = stronaJedzenia({ rpc: { posilki: false, waga: false } });
  const pole = { checked: true, disabled: false };
  await s.f.zapiszZgodeTrenera('udostepnia_trenerowi_wage', pole);
  const up = s.pytania.find((p) => p.op === 'update');
  assert.deepEqual(plain(up.zmiana), { udostepnia_trenerowi_wage: true }); assert.deepEqual(plain(up.eq), [['athlete_id', 'konto-1']]); assert.equal(pole.disabled, false); assert.equal(pole.checked, true);
  assert.equal(s.ctx._profile.udostepnia_trenerowi_wage, true);
  const brakWiersza = stronaJedzenia({ rpc: { posilki: false, waga: false }, zapis: { update: { data: [], error: null } }, profil: null });
  await brakWiersza.f.zapiszZgodeTrenera('udostepnia_trenerowi_posilki', { checked: true, disabled: false });
  assert.deepEqual(plain(brakWiersza.pytania.find((p) => p.op === 'insert').zmiana), { athlete_id: 'konto-1', udostepnia_trenerowi_posilki: true }, 'wiersz tylko ze zgodą, bez wagi i bez celu');
  const blad = stronaJedzenia({ rpc: { posilki: false, waga: false }, zapis: { update: { data: null, error: { message: 'x' } } } });
  const p2 = { checked: true, disabled: false }; await blad.f.zapiszZgodeTrenera('udostepnia_trenerowi_wage', p2);
  assert.equal(p2.checked, false, 'błąd cofa przełącznik'); assert.deepEqual(plain(blad.toasty), ['Nie udało się zapisać']); assert.equal(p2.disabled, false);
  const wylacz = stronaJedzenia({ rpc: { posilki: true, waga: true } }); const p3 = { checked: false, disabled: false };
  await wylacz.f.zapiszZgodeTrenera('udostepnia_trenerowi_posilki', p3); assert.deepEqual(plain(wylacz.pytania.find((p) => p.op === 'update').zmiana), { udostepnia_trenerowi_posilki: false });
});

test('(a) kształt strony: wiersz na pierwszym ekranie (zwinięty), dwa przełączniki bez zaznaczenia, onboarding nie bierze samego wiersza ze zgodami za profil', () => {
  assert.match(NUT, /<div class="zw-blok" id="zgoda-trenera" style="display:none;">/);   /* od 568 wiersz stoi na pierwszym ekranie, zwinięty */
  assert.match(NUT, /id="zt-posilki" onchange="zapiszZgodeTrenera\('udostepnia_trenerowi_posilki', this\)"/);
  assert.match(NUT, /id="zt-waga" onchange="zapiszZgodeTrenera\('udostepnia_trenerowi_wage', this\)"/);
  for (const m of NUT.match(/<input[^>]*id="zt-(posilki|waga)"[^>]*>/g)) assert.doesNotMatch(m, /checked/); assert.equal(NUT.match(/<input[^>]*id="zt-(posilki|waga)"[^>]*>/g).length, 2);
  assert.ok(NUT.includes('zaladujPaliwo(); zaladujPrzepisyReczne(); zaladujZgodyTrenera();'), 'wiersz ładowany przy starcie strony (od 568 nie z okna profilu)');
  assert.ok(NUT.includes('if (!onboarded && (!_profile || !_profile.tdee) && !hasDateParam'));
});

test('(c) odpowiedź w złym kształcie (pusta lista zamiast obiektu zgód) = zgody nieznane, jak przed migracją, nigdy „nie udostępnia”', async () => {
  const p = await panelDiety([], { posilki: DZIS_POSILEK });
  assert.doesNotMatch(p.html, /nie udostępnia/); assert.match(p.html, /Owsianka/); assert.equal(p.tab('nutrition_profiles'), 1);
  const k = kalendarz('coach', [], POSILEK); await k.f.loadMealsForWeek();
  assert.equal(k.ctx.window._calPosilkiNieudostepnione, false); assert.equal(k.tabela(), 1);
  const s = stronaJedzenia({ rpc: [] }); await s.f.zaladujZgodyTrenera();
  assert.equal(s.el('zgoda-trenera').style.display, 'none');
  assert.ok(SB.includes('_z.data && !Array.isArray(_z.data) && _z.data.waga !== true'));
});
