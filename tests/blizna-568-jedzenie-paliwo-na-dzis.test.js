/* BLIZNA 568 (10.12.2026): Jedzenie, pierwszy ekran: karta „Paliwo na dziś” (js/jedzenie-paliwo.mjs), przepisy Filipa tylko gdy są opublikowane,
   zwinięty „Dziennik posiłków” z samym licznikiem (bez kalorii w nagłówku) i zwinięty „Co widzi trener”. Wnętrze dziennika bez zmian.
   Kolejność rozstrzygania: start dziś, start jutro, typ treningu z planu, dzień wolny, brak planu. Siła i sprawność to dzień lekki.
   Teksty stoją w teście dokładnie tak, jak je podał Filip (Filip 10.12.2026); zmiana brzmienia = zmiana w obu miejscach. Zegar stały. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MODUL = czytaj('js/jedzenie-paliwo.mjs'), NUT = czytaj('nutrition.html'), SW = czytaj('sw.js');
const wytnij = (tekst, od, doPrzed) => { const i = tekst.indexOf(od), j = tekst.indexOf(doPrzed, i + od.length); assert.ok(i >= 0 && j > i, 'wycinek: ' + od); return tekst.slice(i, j); };
const plain = (x) => JSON.parse(JSON.stringify(x));
const TERAZ = new Date(2026, 11, 10, 12, 0, 0).getTime();
class Zegar extends Date { constructor(...a) { if (a.length) super(...a); else super(TERAZ); } static now() { return TERAZ; } }
const DZIS = '2026-12-10', JUTRO = '2026-12-11', WCZORAJ = '2026-12-09', POZNO = '2026-12-20';
const swiat = () => { const g = vm.createContext({}); vm.runInContext(MODUL, g, { filename: 'js/jedzenie-paliwo.mjs' }); return g.BM_JEDZENIE_PALIWO; };
const M = swiat();

const TEKSTY_FILIPA = {
  'lekki': { nazwa: 'Dzień lekki', wiersze: [
    'Jedz normalnie. Jeśli biegasz rano, wystarczy banan albo kromka z miodem i kilka łyków wody.',
    'Do godziny spokojnego biegu wystarczy woda, a często i ona nie jest potrzebna.',
    'Zwykły posiłek o zwykłej porze. Nie musisz niczego nadrabiać.'] },
  'jakosci': { nazwa: 'Dzień jakości', wiersze: [
    'Ostatni większy posiłek 2 do 3 godzin przed: ryż, makaron, kasza albo pieczywo z czymś lekkim. Godzinę przed najwyżej banan lub bułka z dżemem. Tłuste i ciężkie zostaw na później.',
    'Woda małymi łykami między odcinkami. Przy sesji dłuższej niż 75 minut weź coś słodkiego na drugą połowę.',
    'W ciągu dwóch godzin zjedz normalny posiłek z węglowodanami i białkiem, na przykład ryż z kurczakiem albo makaron z twarogiem. Wypij więcej niż zwykle.'] },
  'dlugi': { nazwa: 'Dzień długi', wiersze: [
    'Śniadanie 2 do 3 godzin przed biegiem: owsianka, bułki z miodem lub dżemem, ryż na mleku. Tylko to, co już jadłeś przed długim biegiem.',
    'Pij od początku, małymi łykami. Mniej więcej od 45. minuty jedz coś słodkiego co 30 do 40 minut: żel, banan, daktyle, żelki. Długi bieg to też trening jedzenia w ruchu.',
    'Zacznij od picia i czegoś małego od razu: banan, kakao, bułka. Pełny posiłek z węglowodanami i białkiem w ciągu dwóch godzin.'] },
  'przed-startem': { nazwa: 'Dzień przed startem', tekst: 'Więcej węglowodanów na talerzu niż zwykle: makaron, ryż, ziemniaki, pieczywo. Mniej surowych warzyw, strączków, tłustego i ostrego. Kolacja o zwykłej porze, bez przejadania się. Nic nowego. Pij regularnie przez cały dzień.' },
  'start': { nazwa: 'Dzień startu', wiersze: [
    'Śniadanie 3 godziny przed startem, dokładnie takie jak przed długimi biegami. Potem tylko woda małymi łykami, ewentualnie banan godzinę przed.',
    'Do 10 km wystarczy woda na punktach. Półmaraton i dłużej: jedz i pij tak, jak ćwiczyłeś na treningach, od początku, a nie dopiero gdy zabraknie sił.',
    'Pij i zjedz od razu po mecie cokolwiek, co wejdzie. Porządny posiłek, gdy wróci apetyt.'] },
  'wolny': { nazwa: 'Dzień wolny', tekst: 'Dzień bez biegania to też część treningu. Jedz normalnie, do syta i regularnie.' },
  'brak-planu': { nazwa: 'Brak planu', tekst: 'Nie masz dziś nic w planie. Gdy dodasz trening, podpowiemy, co pasuje przed nim i po nim.' }
};
const STOPKA_FILIPA = 'To ogólne wskazówki, nie dieta. Przy alergii, chorobie albo lekach decyduje lekarz lub dietetyk.';

test('(1) teksty: dokładnie te, które podał Filip, jako stałe; siedem kategorii; stopka', () => {
  assert.deepEqual(plain(Object.keys(M.TEKSTY).sort()), Object.keys(TEKSTY_FILIPA).sort());
  for (const [k, oczek] of Object.entries(TEKSTY_FILIPA)) {
    const t = M.TEKSTY[k];
    assert.equal(t.nazwa, oczek.nazwa, k);
    if (oczek.wiersze) { assert.deepEqual(plain(t.wiersze), oczek.wiersze, k); assert.equal(t.tekst, undefined, k); }
    else { assert.equal(t.tekst, oczek.tekst, k); assert.equal(t.wiersze, undefined, k); }
  }
  assert.equal(M.STOPKA, STOPKA_FILIPA);
  assert.deepEqual(plain(M.MOMENTY), ['Przed', 'W trakcie', 'Po']);
});

test('(2) w tekstach nie ma kcal, gramów ani słów o wadze i chudnięciu; test przechodzi po wszystkich kategoriach', () => {
  const ZAKAZ = /kcal|kalori|\bkg\b|\d\s?(g|gram\w*)\b|wag[aąęiieo]\b|waż|masy ciała|chud|odchud|redukc|deficyt|dietę? odchudzaj/i;
  for (const k of Object.keys(M.KATEGORIE).map((x) => M.KATEGORIE[x])) {
    const t = M.TEKSTY[k]; assert.ok(t, k);
    const wszystkie = [t.nazwa, t.tekst || '', ...(t.wiersze || [])].join(' | ');
    assert.doesNotMatch(wszystkie, ZAKAZ, k);
  }
  assert.doesNotMatch(M.STOPKA, ZAKAZ);
  assert.equal(Object.keys(M.KATEGORIE).length, 7);
});

const w = (date, type, status) => ({ date, type, status: status || 'planned' });
const kat = (treningi, starty) => M.kategoria(DZIS, treningi, starty || []);

test('(3) kolejność: start dziś, start jutro, typ treningu, dzień wolny, brak planu', () => {
  assert.equal(kat([], [DZIS]), 'start', 'cel startowy dziś');
  assert.equal(kat([w(DZIS, 'Start')]), 'start', 'wiersz planu Start dziś');
  assert.equal(kat([w(DZIS, '🏁 Start')]), 'start');
  assert.equal(kat([w(DZIS, 'Wyścig')]), 'start');
  assert.equal(kat([], [JUTRO]), 'przed-startem', 'cel startowy jutro');
  assert.equal(kat([w(JUTRO, 'Start')]), 'przed-startem');
  assert.equal(kat([w(DZIS, 'Wybieganie'), w(JUTRO, 'Start')]), 'przed-startem', 'start jutro wygrywa z długim dziś');
  assert.equal(kat([w(DZIS, 'Start'), w(JUTRO, 'Start')]), 'start', 'start dziś wygrywa ze startem jutro');
  assert.equal(kat([w(DZIS, 'Odpoczynek')], [JUTRO]), 'przed-startem', 'start jutro wygrywa z dniem wolnym');
  assert.equal(kat([w(DZIS, 'Tempo')], [POZNO]), 'jakosci', 'start za 10 dni nie zmienia dnia');
  assert.equal(kat([w(DZIS, 'Wybieganie')]), 'dlugi'); assert.equal(kat([w(DZIS, 'Długi')]), 'dlugi');
  for (const t of ['Tempo', 'Interwały', 'Progresja']) assert.equal(kat([w(DZIS, t)]), 'jakosci', t);
  for (const t of ['Bieg spokojny', 'Spokojny', 'Regeneracja', 'Wzmacniający', 'Siła', 'Sprawność', 'Siła i sprawność', 'Zastępczy']) assert.equal(kat([w(DZIS, t)]), 'lekki', t);
  assert.equal(kat([w(DZIS, 'Odpoczynek')]), 'wolny');
  assert.equal(kat([]), 'brak-planu'); assert.equal(kat(null, null), 'brak-planu'); assert.equal(kat(undefined), 'brak-planu');
});

test('(3b) kilka wierszy dnia: najmocniejszy trening wygrywa, wolny przegrywa z treningiem; opuszczone i cudze dni się nie liczą', () => {
  assert.equal(kat([w(DZIS, 'Bieg spokojny'), w(DZIS, 'Wybieganie')]), 'dlugi');
  assert.equal(kat([w(DZIS, 'Bieg spokojny'), w(DZIS, 'Tempo')]), 'jakosci');
  assert.equal(kat([w(DZIS, 'Tempo'), w(DZIS, 'Wybieganie')]), 'dlugi', 'długi mocniejszy od jakości'); assert.equal(kat([w(DZIS, 'Wybieganie'), w(DZIS, 'Interwały')]), 'dlugi');
  assert.equal(kat([w(DZIS, 'Wolne')]), 'wolny', 'słowo „wolne” też oznacza dzień wolny');
  assert.equal(kat([w(DZIS, 'Odpoczynek'), w(DZIS, 'Wzmacniający')]), 'lekki');
  assert.equal(kat([w(DZIS, 'Wybieganie', 'missed')]), 'brak-planu', 'opuszczony trening nie daje rady');
  assert.equal(kat([w(DZIS, 'Start', 'missed')]), 'brak-planu');
  assert.equal(kat([w(WCZORAJ, 'Wybieganie')]), 'brak-planu', 'wczorajszy plan nie jest dzisiejszy');
  assert.equal(kat([w(DZIS + 'T08:00:00', 'Tempo')]), 'jakosci', 'data z czasem też działa');
  assert.equal(kat([w(DZIS, '')]), 'brak-planu', 'wiersz bez typu nic nie mówi');
  assert.equal(M.kategoria('zła data', [w(DZIS, 'Tempo')], []), 'brak-planu');
});

test('(3c) paliwo(): kształt wyniku (trzy wiersze albo jeden tekst, zawsze stopka)', () => {
  const dl = M.paliwo(DZIS, [w(DZIS, 'Wybieganie')], []);
  assert.equal(dl.kategoria, 'dlugi'); assert.equal(dl.wiersze.length, 3); assert.deepEqual(plain(dl.wiersze[0]), ['Przed', TEKSTY_FILIPA.dlugi.wiersze[0]]); assert.equal(dl.tekst, null); assert.equal(dl.stopka, STOPKA_FILIPA);
  const wol = M.paliwo(DZIS, [w(DZIS, 'Odpoczynek')], []);
  assert.equal(wol.wiersze, null); assert.equal(wol.tekst, TEKSTY_FILIPA.wolny.tekst); assert.equal(wol.stopka, STOPKA_FILIPA);
});

/* ═════ ekran ═════ */
function baza({ treningi, ath, blad, przepisy, bladPrzepisow, moderator }) {
  const pytania = [];
  return {
    pytania,
    rpc() { return Promise.resolve({ data: moderator ? true : null, error: null }); },   /* 570: przepisy_czy_moderator */
    from(tab) {
      const p = { tab, eq: [] }; pytania.push(p);
      const wynik = () => {
        if (tab === 'trainings') return blad === 'plan' ? { data: null, error: { message: 'x' } } : { data: treningi || [], error: null };
        if (tab === 'athletes') return blad === 'athletes' ? { data: null, error: { message: 'x' } } : { data: ath === undefined ? { race_goals: '[]', target_date: null } : ath, error: null };
        if (tab === 'przepisy_reczne') return bladPrzepisow ? { data: null, error: bladPrzepisow } : { data: przepisy || [], error: null };
        return { data: [], error: null };
      };
      const q = { select() { return q; }, eq(k, v) { p.eq.push([k, v]); return q; }, gte(k, v) { p.gte = [k, v]; return q; }, lte(k, v) { p.lte = [k, v]; return q; }, order() { return q; }, limit() { return q; },
        maybeSingle() { return Promise.resolve(wynik()); }, then(res, rej) { return Promise.resolve(wynik()).then(res, rej); } };
      return q;
    },
  };
}
function strona(opcje, { dzis = true } = {}) {
  const el = {}; const dom = (id) => el[id] || (el[id] = { style: { display: '' }, innerHTML: '', textContent: '', hidden: true, attrs: {}, classList: { add() {}, remove() {} }, removeAttribute() {}, setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k]; } });
  const ctx = vm.createContext({ sb: baza(opcje), Date: Zegar, console: { warn() {}, log() {} }, Promise, Array, Number, String, JSON,
    _athleteRowId: 'zaw-1', _viewDate: dzis ? DZIS : WCZORAJ, _todayMeals: [], document: { getElementById: dom },
    escapeHtml: (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])) });
  ctx.window = ctx; ctx.isViewingToday = () => ctx._viewDate === DZIS; ctx.parseRaceGoals = (raw) => (raw ? JSON.parse(raw) : []);
  vm.runInContext(MODUL, ctx);
  vm.runInContext(wytnij(NUT, 'function ustawDziennik', 'function goToToday') + '\nthis.f = { ustawDziennik, przelaczDziennik, tekstLicznikaPosilkow, odswiezPaliwo, zaladujPaliwo, zaladujPrzepisyReczne };', ctx);
  return { f: ctx.f, ctx, el: dom, pytania: ctx.sb.pytania };
}

test('(4) karta na ekranie: dzień długi z planu, cel startowy jutro, plan nieznany = brak karty (nie „brak planu”), inny dzień = brak karty', async () => {
  const s = strona({ treningi: [w(DZIS, 'Wybieganie')] }); await s.f.zaladujPaliwo();
  const k = s.el('paliwo-karta'); assert.equal(k.style.display, '');
  assert.match(k.innerHTML, /data-kategoria="dlugi">Paliwo na dziś · Dzień długi/);
  assert.equal((k.innerHTML.match(/paliwo-moment/g) || []).length, 3);
  assert.match(k.innerHTML, /Przed<\/div><div class="paliwo-tekst">Śniadanie 2 do 3 godzin/); assert.match(k.innerHTML, /paliwo-stopka">To ogólne wskazówki, nie dieta\./);
  assert.deepEqual(plain(s.pytania.find((p) => p.tab === 'trainings').eq), [['athlete_id', 'zaw-1']], 'plan pytany identyfikatorem zawodnika (athletes.id)');
  const zp = s.pytania.find((p) => p.tab === 'trainings'); assert.deepEqual(plain(zp.gte), ['date', DZIS], 'plan od dziś'); assert.deepEqual(plain(zp.lte), ['date', JUTRO], 'plan do jutra (dzień przed startem)');

  const start = strona({ treningi: [], ath: { race_goals: JSON.stringify([{ name: 'Bieg', date: JUTRO }]), target_date: null } }); await start.f.zaladujPaliwo();
  assert.match(start.el('paliwo-karta').innerHTML, /przed-startem/); assert.doesNotMatch(start.el('paliwo-karta').innerHTML, /paliwo-moment/);
  const cel = strona({ treningi: [], ath: { race_goals: '[]', target_date: DZIS } }); await cel.f.zaladujPaliwo(); assert.match(cel.el('paliwo-karta').innerHTML, /data-kategoria="start"/);

  const brak = strona({ treningi: [] }); await brak.f.zaladujPaliwo(); assert.match(brak.el('paliwo-karta').innerHTML, /brak-planu/); assert.match(brak.el('paliwo-karta').innerHTML, /Nie masz dziś nic w planie/);
  for (const blad of ['plan', 'athletes']) { const b = strona({ blad }); await b.f.zaladujPaliwo(); assert.equal(b.el('paliwo-karta').innerHTML, '', 'błąd zapytania (' + blad + '): karta się nie pokazuje'); }
  const brakWiersza = strona({ treningi: [w(DZIS, 'Tempo')], ath: null }); await brakWiersza.f.zaladujPaliwo(); assert.match(brakWiersza.el('paliwo-karta').innerHTML, /jakosci/, 'brak wiersza zawodnika nie psuje planu');

  const inny = strona({ treningi: [w(DZIS, 'Tempo')] }, { dzis: false }); await inny.f.zaladujPaliwo();
  assert.equal(inny.el('paliwo-karta').style.display, 'none'); assert.equal(inny.el('paliwo-karta').innerHTML, '');
  inny.ctx._viewDate = DZIS; inny.f.odswiezPaliwo(); assert.match(inny.el('paliwo-karta').innerHTML, /jakosci/, 'po powrocie na dziś karta wraca');
});

test('(5) przepisy Filipa: ukryte bez tabeli, bez błędu i gdy nic nie opublikowano; pokazane, gdy są opublikowane', async () => {
  const brakTabeli = strona({ bladPrzepisow: { code: 'PGRST205', message: 'relation does not exist' } }); await brakTabeli.f.zaladujPrzepisyReczne();
  assert.equal(brakTabeli.el('paliwo-przepisy').style.display, 'none'); assert.equal(brakTabeli.el('paliwo-przepisy').innerHTML, '');
  const pusta = strona({ przepisy: [] }); await pusta.f.zaladujPrzepisyReczne(); assert.equal(pusta.el('paliwo-przepisy').style.display, 'none');
  const wyjatek = strona({}); wyjatek.ctx.sb.from = () => { throw new Error('sieć'); }; await wyjatek.f.zaladujPrzepisyReczne(); assert.equal(wyjatek.el('paliwo-przepisy').style.display, 'none');
  const jest = strona({ przepisy: [{ id: 'r1', tytul: 'Makaron <b>z pesto</b>', czas_min: 25, opublikowany: true }, { id: 'r2', tytul: 'Owsianka', czas_min: null, opublikowany: true }] }); await jest.f.zaladujPrzepisyReczne();
  assert.equal(jest.el('paliwo-przepisy').style.display, ''); const h = jest.el('paliwo-przepisy').innerHTML;
  assert.match(h, />Przepisy</); assert.doesNotMatch(h, /Filipa/); assert.match(h, /Makaron &lt;b&gt;z pesto&lt;\/b&gt;/); assert.doesNotMatch(h, /<b>/); assert.match(h, /25 min/); assert.equal((h.match(/paliwo-przepis-m/g) || []).length, 1);
  assert.deepEqual(plain(jest.pytania.find((p) => p.tab === 'przepisy_reczne').eq), [], 'filtr opublikowanych robi baza (RLS), front nie ufa sobie');   /* 570 */
});

test('(6) licznik dziennika: polska odmiana, bez kalorii; dziennik zwinięty i przełączany', () => {
  const s = strona({});
  const T = s.f.tekstLicznikaPosilkow;
  assert.equal(T(0), 'brak wpisów'); assert.equal(T(1), '1 posiłek'); assert.equal(T(2), '2 posiłki'); assert.equal(T(4), '4 posiłki'); assert.equal(T(5), '5 posiłków'); assert.equal(T(12), '12 posiłków'); assert.equal(T(22), '22 posiłki'); assert.equal(T(112), '112 posiłków');
  assert.equal(s.el('dz-zwij-tresc').hidden, true); s.f.przelaczDziennik();
  assert.equal(s.el('dz-zwij-tresc').hidden, false); assert.equal(s.el('dz-zwij-gl').attrs['aria-expanded'], 'true');
  s.f.przelaczDziennik(); assert.equal(s.el('dz-zwij-tresc').hidden, true); assert.equal(s.el('dz-zwij-gl').attrs['aria-expanded'], 'false');
  const hook = wytnij(NUT, 'function updateViewDateUI', 'function goToToday');
  assert.ok(hook.includes("textContent = window._nutPosilkiOffline ? '' : tekstLicznikaPosilkow(_todayMeals.length)"), 'licznik z dnia, bez sumy kalorii');
  assert.ok(hook.includes('ustawDziennik(true)'), 'inny dzień: dziennik otwarty');
});

test('(7) kształt strony: karta, przepisy, zwinięty dziennik, Co widzi trener; dziennik niezmieniony w środku; modal bez wiersza zgód', () => {
  const i = (s) => { const x = NUT.indexOf(s); assert.ok(x >= 0, s); return x; };
  const kart = i('id="paliwo-karta"'), prz = i('id="paliwo-przepisy"'), dz = i('id="dz-zwij"'), zgo = i('id="zgoda-trenera"'), fridge = i('class="fridge-row '), bib = i('onclick="openRecipeLibrary()"');
  assert.ok(kart < prz && prz < fridge && fridge < bib && bib < dz && dz < zgo, 'kolejność (od 572): karta, przepisy, szukanie i biblioteka przepisów (zawsze widoczne), zwinięty dziennik, trener');
  const dzTresc = NUT.slice(i('id="dz-zwij-tresc"'), i('<!-- blizna-572: Często jadane'));
  for (const id of ['date-bar', 'hero-kcal', 'hero-ring-arc', 'meal-slots', 'meals-list', 'meals-section-title']) assert.ok(dzTresc.includes('id="' + id + '"'), 'wewnątrz dziennika: ' + id);
  assert.ok(!dzTresc.includes('fridge-row') && !dzTresc.includes('id="recipe-card"') && !dzTresc.includes('openRecipeLibrary()') && !dzTresc.includes('id="quick-add-list"'), 'od 572 propozycja, biblioteka i „Często jadane” stoją poza dziennikiem'); assert.ok(!NUT.includes('id="quote-card"'), 'cytat dnia usunięty w 570');
  assert.match(NUT, /id="dz-zwij-tresc" hidden>/); assert.match(NUT, /id="zt-tresc" hidden>/);
  const naglowek = NUT.slice(i('id="dz-zwij-gl"'), i('id="dz-zwij-tresc"'));
  assert.doesNotMatch(naglowek, /kcal/i); assert.match(naglowek, /id="dz-licznik"/); assert.match(naglowek, /aria-expanded="false"/);
  assert.match(NUT, /<div class="zw-blok" id="zgoda-trenera" style="display:none;">/);
  const m0 = NUT.indexOf('id="profile-modal"'); assert.ok(m0 > 0); assert.ok(!NUT.slice(m0, NUT.indexOf('<div class="btn-row">', m0)).includes('zt-posilki'), 'wiersz zgód nie siedzi w oknie profilu');
  assert.ok(NUT.includes('zaladujPaliwo(); zaladujPrzepisyReczne(); zaladujZgodyTrenera();'));
  assert.ok(NUT.includes('<script src="js/jedzenie-paliwo.mjs"></script>'));
  assert.ok(SW.includes("'/js/jedzenie-paliwo.mjs'"), 'moduł w pamięci podręcznej offline');
});

test('(8) panel trenera: neutralne zdanie o danych udostępnionych przez zawodnika', () => {
  const TRE = czytaj('trener.html');
  assert.ok(TRE.includes('w ostatnich 30 dniach. Dane udostępnione przez zawodnika.'));
  assert.doesNotMatch(TRE, /używaj do oceny czy zawodnik je adekwatnie/);
});
