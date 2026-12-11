/* BLIZNA 560 (9.12.2026): porządki po rozpoznaniu zakładki „Jedzenie”.
   (1) Profil żywieniowy (nutrition_profiles) jest kluczowany identyfikatorem KONTA (athletes.user_id), a pięć miejsc
       pytało go identyfikatorem wiersza zawodnika (athletes.id): Forma, podpowiedź kalorii w logu, sesja ćwiczeń,
       widżet na Dziś i porównanie. Pytanie wracało puste, więc waga była zawsze zerem. Teraz pyta jedna funkcja
       bmWagaZawodnika(identyfikator konta), a brak wagi to null: nic go nie zastępuje. Karta „Kalorie”: z wagą zapisane
       kalorie mają pierwszeństwo, brakujące liczone z wagi; bez wagi (także przy nieudanym pytaniu) liczą się tylko kalorie
       zapisane przy treningach, pod wykresem jedno zdanie drobnym drukiem; bez żadnych zapisanych kalorii z 8 tygodni karta
       jest schowana, bez prośby o wagę.
   (2) Blok obrazków jedzenia był w dwóch kopiach (nutrition.html, kalendarz.html), które się rozjechały. Jedna kopia
       we wspólnym skrypcie, adres sprawdzany przy zapisie do pamięci strony i w miejscu wstawienia.
   (3) Trener w kalendarzu nie ma przycisków zapisu przy posiłkach zawodnika (baza daje mu tylko odczyt).
   (4) Widżet „Odżywianie dziś” usunięty razem z zapytaniami.
   (5) Słowo „nawodnienie” zniknęło z nagłówka strony Jedzenia (takiej funkcji nie ma).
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
const SB = czytaj('sb' + '.js'), ZAW = czytaj('zawodnik.html'), KAL = czytaj('kalendarz.html'), NUT = czytaj('nutrition.html'), CMP = czytaj('compare.html');
const ile = (tekst, co) => tekst.split(co).length - 1;
const wytnij = (tekst, od, doPrzed) => { const i = tekst.indexOf(od), j = tekst.indexOf(doPrzed, i + od.length); assert.ok(i >= 0 && j > i, 'wycinek: ' + od); return tekst.slice(i, j); };

const TERAZ = new Date(2026, 11, 9, 12, 0, 0).getTime();   /* środa */
class Zegar extends Date { constructor(...a) { if (a.length) super(...a); else super(TERAZ); } static now() { return TERAZ; } }

/* atrapa klienta bazy: zapisuje, o co i czym pytano */
function baza(odp) {
  const pytania = [];
  const klient = {
    from(tab) { const p = { tab, eq: [] }; pytania.push(p);
      const q = { select(k) { p.select = k; return q; }, eq(k, v) { p.eq.push([k, v]); return q; }, maybeSingle() { const o = typeof odp === 'function' ? odp(p) : odp; if (o instanceof Error) return Promise.reject(o); return Promise.resolve(o); } };
      return q; },
    auth: { getSession: () => Promise.resolve({ data: { session: { user: { id: 'konto-1' }, access_token: 'zeton' } } }) }
  };
  return { klient, pytania };
}

test('(1) waga: jedna funkcja, pyta identyfikatorem konta; brak wagi to null, nigdy zero ani wartość domyślna', async () => {
  const ctx = zaladujSb(), W = ctx.window;
  const b = baza({ data: { weight_kg: 72.5 }, error: null }); W.sb = b.klient;
  assert.deepEqual({ ...(await W.bmWagaZawodnika('konto-1')) }, { kg: 72.5, blad: false });
  assert.deepEqual(b.pytania, [{ tab: 'nutrition_profiles', eq: [['athlete_id', 'konto-1']], select: 'weight_kg' }]);
  for (const [odp, kg] of [[{ data: null, error: null }, null], [{ data: { weight_kg: 0 }, error: null }, null], [{ data: { weight_kg: null }, error: null }, null],
    [{ data: { weight_kg: -3 }, error: null }, null], [{ data: { weight_kg: 'abc' }, error: null }, null], [{ data: { weight_kg: '64' }, error: null }, 64]]) {
    W.sb = baza(odp).klient; assert.deepEqual({ ...(await W.bmWagaZawodnika('konto-1')) }, { kg, blad: false }, JSON.stringify(odp));
  }
  /* nieudane pytanie to nie „brak wagi” */
  W.sb = baza({ data: null, error: { message: 'x' } }).klient; assert.deepEqual({ ...(await W.bmWagaZawodnika('konto-1')) }, { kg: null, blad: true });
  W.sb = baza(new Error('sieć')).klient; assert.deepEqual({ ...(await W.bmWagaZawodnika('konto-1')) }, { kg: null, blad: true });
  /* bez identyfikatora konta nie ma pytania */
  const pusty = baza({ data: { weight_kg: 80 }, error: null }); W.sb = pusty.klient;
  for (const id of [null, undefined, '']) assert.deepEqual({ ...(await W.bmWagaZawodnika(id)) }, { kg: null, blad: false });
  assert.equal(pusty.pytania.length, 0);
});

test('(1) pięć miejsc: nikt poza wspólną funkcją nie pyta profilu żywieniowego o wagę, a Forma podaje jej identyfikator konta', () => {
  assert.equal(ile(SB, "from('nutrition_profiles')"), 1, 'jedno pytanie we wspólnym skrypcie');
  const f = wytnij(SB, 'window.bmWagaZawodnika = async function(userId)', 'window.formaCalories = function');
  assert.ok(f.includes("from('nutrition_profiles').select('weight_kg').eq('athlete_id', userId)"));
  const forma = wytnij(SB, "select('race_goals, user_id').eq('id', athleteId)", 'Compute endDate dynamic');
  assert.ok(forma.includes('const _waga = await window.bmWagaZawodnika(ath && ath.user_id);') && forma.includes('const weightKg = _waga.kg;'));
  assert.ok(SB.includes('window._renderFormaKcalWeekly(logs || [], px, weightKg, undefined, !!(options && options.animate), wagaNieudostepniona);'), 'karta dostaje samą wagę (null, gdy brak albo pytanie się nie udało)');
  for (const [nazwa, t] of [['zawodnik.html', ZAW], ['compare.html', CMP]]) { assert.equal(ile(t, "from('nutrition_profiles')"), 0, nazwa); assert.equal(ile(t, "from('nutrition_meals')"), 0, nazwa); }
  assert.doesNotMatch(ZAW + CMP + SB, /_athleteWeight\s*=\s*0|_athleteWeight \|\| 0|weight_kg \|\| 0|weight_kg\) \|\| 0/, 'zero nie zastępuje brakującej wagi');
  assert.equal(ile(ZAW, 'await _wagaSwoja();'), 2, 'podpowiedź kalorii w logu i sesja ćwiczeń');
  assert.ok(CMP.includes('_sb.auth.getSession().then(r => window.bmWagaZawodnika(r.data.session && r.data.session.user.id)).then(w => w.kg).catch(() => null),'));
  assert.doesNotMatch(CMP, /bmWagaZawodnika\(_myAthleteId|bmWagaZawodnika\(_friendId/);
  assert.ok(CMP.includes('    Promise.resolve(null)   /* blizna-560: wagi znajomego baza nie wydaje'), 'wagi znajomego nic nie zastępuje');
});

test('(1) zawodnik.html: własna waga raz na sesję, identyfikatorem konta; nieudane pytanie nie jest zapamiętywane', async () => {
  const kod = wytnij(ZAW, 'async function _wagaSwoja() {', 'async function calcKcalAuto() {');
  const swiat = (odpWagi) => { const wolania = []; const window = { bmWagaZawodnika: (id) => { wolania.push(id); return Promise.resolve(typeof odpWagi === 'function' ? odpWagi() : odpWagi); } };
    const g = vm.createContext({ window, sb: baza(null).klient, _athleteId: 'wiersz-zawodnika' }); vm.runInContext(kod + '\nthis.f = _wagaSwoja;', g); return { f: g.f, window, wolania }; };
  let s = swiat({ kg: 70, blad: false });
  assert.equal(await s.f(), 70); assert.equal(await s.f(), 70); assert.deepEqual(s.wolania, ['konto-1'], 'jedno pytanie, identyfikatorem konta, nie wiersza zawodnika'); assert.equal(s.window._athleteWeight, 70);
  s = swiat({ kg: null, blad: false });
  assert.equal(await s.f(), null); assert.equal(await s.f(), null); assert.equal(s.wolania.length, 1, 'brak wagi też jest zapamiętany'); assert.equal(s.window._athleteWeight, null);
  let n = 0; s = swiat(() => (++n === 1 ? { kg: null, blad: true } : { kg: 68, blad: false }));
  assert.equal(await s.f(), null); assert.equal(s.window._athleteWeight, undefined, 'po błędzie pytamy jeszcze raz'); assert.equal(await s.f(), 68); assert.equal(s.wolania.length, 2);
});

function kartaKcal(px, zKarta) {
  const ctx = zaladujSb(); ctx.Date = Zegar;
  const rodzic = { style: { display: '' }, dzieci: [], insertBefore(u) { this.dzieci.push(u); } };
  const el = { style: {}, innerHTML: 'stare', parentNode: rodzic, nextSibling: null, querySelectorAll: () => [], querySelector: () => null, addEventListener() {}, contains: () => false };
  const karta = zKarta ? { style: { display: '' } } : null, utworzone = {};
  ctx.document.getElementById = (id) => (id === px + '-kcal-weekly' ? el : (id === px + '-kcal-card' ? karta : (utworzone[id] || null)));
  ctx.document.createElement = () => { const u = { style: { cssText: '', display: '' }, textContent: '' }; return new Proxy(u, { set(o, k, v) { o[k] = v; if (k === 'id') utworzone[v] = o; return true; } }); };
  ctx.window.matchMedia = () => ({ matches: true });
  const uwaga = () => { const u = utworzone[px + '-kcal-uwaga']; return u && u.style.display !== 'none' ? u.textContent : ''; };
  return { W: ctx.window, el, karta, rodzic, uwaga, ukryta: () => (karta ? karta.style.display === 'none' : px === 'pfo' ? rodzic.style.display === 'none' : false), wykres: () => [...el.innerHTML.matchAll(/data-kcal="(\d+)"/g)].map((m) => +m[1]), liczby: () => [...el.innerHTML.matchAll(/data-count="(\d+)"/g)].map((m) => +m[1]) };
}
const LOGI = [{ logged_at: '2026-12-08T07:00:00', duration: '50:00', training_type: 'Spokojny', calories: null }, { logged_at: '2026-12-07T07:00:00', duration: '30:00', training_type: 'Spokojny', calories: 400 },
  { logged_at: '2026-11-25T07:00:00', duration: '60:00', training_type: 'Tempo', calories: null }];
const LOGI_BEZ_KALORII = [{ logged_at: '2026-12-08T07:00:00', duration: '50:00', training_type: 'Spokojny', calories: null }, { logged_at: '2026-12-02T07:00:00', duration: '30:00', training_type: 'Spokojny', calories: 0 },
  { logged_at: '2026-11-25T07:00:00', duration: '60:00', training_type: 'Tempo' }, { logged_at: '2026-10-01T07:00:00', duration: '60:00', training_type: 'Tempo', calories: 500 }];   /* ostatni poza 8 tygodniami */
const UWAGA = 'Tylko treningi z zapisanymi kaloriami.';
const BRAKI_WAGI = [null, undefined, 0, NaN, -5];
const WIDOKI = [['forma', true], ['pfo', false], ['cmp-me', false], ['cmp-friend', false]];

test('(1) karta „Kalorie”, waga jest: zapisane kalorie mają pierwszeństwo, brakujące liczone z wagi, bez zdania drobnym drukiem', () => {
  for (const [px, zKarta] of WIDOKI) {
    const k = kartaKcal(px, zKarta); k.W._renderFormaKcalWeekly(LOGI, px, 72, undefined, false);
    const kcal = k.wykres(); assert.equal(kcal.length, 8, px);
    assert.equal(kcal[7], 510 + 400, px + ': ten tydzień: 8,5 × 72 kg × 50 min oraz kalorie zapisane w logu'); assert.equal(kcal[5], 11 * 72, px + ': dwa tygodnie temu: tempo 60 min'); assert.equal(kcal[6], 0);
    assert.deepEqual(k.liczby().slice(5), [1, 0, 2], px + ': liczba treningów w dymku'); assert.equal(k.uwaga(), ''); assert.equal(k.ukryta(), false);
    assert.doesNotMatch(k.el.innerHTML, /Brak|nutrition\.html/);
  }
  const inna = kartaKcal('forma', true); inna.W._renderFormaKcalWeekly(LOGI, 'forma', 60, undefined, false);
  assert.equal(inna.wykres()[7], 425 + 400, 'inna waga, inny wynik: waga naprawdę wchodzi do liczenia');
  const bez = kartaKcal('forma', true); bez.W._renderFormaKcalWeekly([], 'forma', 72, undefined, false);
  assert.equal(bez.wykres().length, 8, 'jest waga, nie ma treningów: karta z zerami jak dotąd'); assert.equal(bez.ukryta(), false);
  const zapis = kartaKcal('forma', true); zapis.W._renderFormaKcalWeekly([{ logged_at: '2026-12-08T07:00:00', duration: '50:00', training_type: 'Spokojny', calories: 123 }], 'forma', 72, undefined, false);
  assert.equal(zapis.wykres()[7], 123, 'zapisane kalorie mają pierwszeństwo przed liczeniem z wagi');
});

test('(1) karta „Kalorie”, wagi nie ma (także nieudane pytanie o wagę): tylko zapisane kalorie, nic ich nie zastępuje, jedno zdanie drobnym drukiem, bez prośby o wagę', () => {
  for (const waga of BRAKI_WAGI) for (const [px, zKarta] of WIDOKI) {
    const k = kartaKcal(px, zKarta); k.W._renderFormaKcalWeekly(LOGI, px, waga, undefined, false);
    const opis = px + ' waga ' + waga, kcal = k.wykres();
    assert.equal(kcal.length, 8, opis); assert.equal(kcal[7], 400, opis + ': trening z zapisanymi kaloriami wchodzi, trening bez nich (50 min) nie'); assert.equal(kcal[5], 0, opis + ': tempo bez zapisanych kalorii nie wchodzi');
    assert.deepEqual(k.liczby().slice(5), [0, 0, 1], opis + ': w dymku tylko treningi z kaloriami');
    assert.equal(k.uwaga(), UWAGA, opis); assert.equal(k.ukryta(), false, opis + ': karta widoczna');
    assert.doesNotMatch(k.el.innerHTML, /Brak|nutrition\.html|wag/i, opis + ': bez prośby o wagę i bez odsyłacza'); assert.doesNotMatch(k.uwaga() + k.el.innerHTML, /nie udało się|błąd/i, opis + ': bez komunikatu o błędzie');
  }
  /* jeden zapisany trening wystarczy, żeby karta została; liczy się 8 tygodni, nie starsze */
  const k = kartaKcal('forma', true); k.W._renderFormaKcalWeekly([{ logged_at: '2026-10-19T07:00:00', duration: '30:00', training_type: 'Spokojny', calories: 250 }], 'forma', null, undefined, false);
  assert.equal(k.ukryta(), false); assert.equal(k.wykres()[0], 250); assert.equal(k.uwaga(), UWAGA);
  const stara = kartaKcal('forma', true); stara.W._renderFormaKcalWeekly([{ logged_at: '2026-10-18T07:00:00', duration: '30:00', training_type: 'Spokojny', calories: 250 }], 'forma', null, undefined, false);
  assert.equal(stara.ukryta(), true, 'trening sprzed ośmiu tygodni nie liczy się');
});

test('(1) karta „Kalorie”, wagi nie ma i żaden trening z 8 tygodni nie ma zapisanych kalorii: karta schowana, bez prośby o wagę i bez odsyłacza', () => {
  for (const waga of BRAKI_WAGI) for (const logi of [LOGI_BEZ_KALORII, []]) {
    for (const [px, zKarta] of [['forma', true], ['pfo', false]]) {
      const k = kartaKcal(px, zKarta); k.W._renderFormaKcalWeekly(logi, px, waga, undefined, false);
      const opis = px + ' waga ' + waga + ' logów ' + logi.length;
      assert.equal(k.ukryta(), true, opis + ': schowana'); assert.equal(k.el.innerHTML, '', opis); assert.equal(k.uwaga(), '', opis);
    }
    for (const px of ['cmp-me', 'cmp-friend']) {
      const k = kartaKcal(px, false); k.W._renderFormaKcalWeekly(logi, px, waga, undefined, false);
      assert.match(k.el.innerHTML, /^<div class="fwb-brak"[^>]*>Brak zapisanych kalorii\.<\/div>$/, px + ': w porównaniu połowa ekranu nie znika, zostaje krótki napis'); assert.doesNotMatch(k.el.innerHTML, /wag|nutrition\.html|fwb-bar/i); assert.equal(k.uwaga(), '');
    }
  }
});

test('(1) karta „Kalorie”: zmiany po drodze (waga pojawia się i znika, karta wraca, zdanie znika i wraca)', () => {
  for (const [px, zKarta] of [['forma', true], ['pfo', false]]) {
    const k = kartaKcal(px, zKarta);
    k.W._renderFormaKcalWeekly(LOGI_BEZ_KALORII, px, null); assert.equal(k.ukryta(), true);
    k.W._renderFormaKcalWeekly(LOGI_BEZ_KALORII, px, 72); assert.equal(k.ukryta(), false, px + ': przyszła waga, karta wraca'); assert.match(k.el.innerHTML, /fwb-bar/); assert.equal(k.uwaga(), '');
    k.W._renderFormaKcalWeekly(LOGI, px, null); assert.equal(k.ukryta(), false); assert.equal(k.uwaga(), UWAGA, px + ': waga zniknęła, zdanie wraca'); assert.equal(k.wykres()[7], 400);
    k.W._renderFormaKcalWeekly(LOGI, px, 72); assert.equal(k.uwaga(), '', px + ': waga wróciła, zdanie znika'); assert.equal(k.wykres()[7], 910);
    k.W._renderFormaKcalWeekly(LOGI_BEZ_KALORII, px, null); assert.equal(k.ukryta(), true); assert.equal(k.uwaga(), '', px + ': znów schowana, bez zdania');
  }
  /* wołający nie przekazuje już błędu wczytania wagi: nieudane pytanie to to samo co brak wagi, bez komunikatu w Formie */
  assert.ok(SB.includes('window._renderFormaKcalWeekly(logs || [], px, weightKg, undefined, !!(options && options.animate), wagaNieudostepniona);'));
  assert.doesNotMatch(SB, /wagaBlad|nie udało się wczytać wagi|data-kcal-brak|potrzebna jest waga/);
  const k = kartaKcal('forma', true); assert.equal(k.W._renderFormaKcalWeekly.length, 6, 'sześć argumentów: szósty to tylko „zawodnik nie udostępnia wagi” (567), nie znacznik błędu wczytania');
  /* pojedynczy trening bez wagi: zapisane kalorie zostają, bez nich wynik to zero, które karta pomija */
  assert.equal(k.W.formaCalories({ duration: '50:00', training_type: 'Spokojny', calories: 333 }, null), 333);
  assert.equal(k.W.formaCalories({ duration: '50:00', training_type: 'Spokojny' }, 72), 510); assert.equal(k.W.formaCalories({ duration: '50:00', training_type: 'Spokojny' }, null), 0);
  /* porównanie: skala wykresu liczy też same zapisane kalorie, delta nadal wymaga wagi obu osób */
  assert.ok(CMP.includes('function _calcWeeklyMaxKcal(logs, weight, tylkoZapisane) {\n    if (!(weight > 0) && !tylkoZapisane) return 0;'));
  assert.ok(CMP.includes('Math.max(_calcWeeklyMaxKcal(myLogs, myWeight, true), _calcWeeklyMaxKcal(friendLogs, friendWeight, true), 1)'));
  assert.ok(CMP.includes('const myMaxKcal = _calcWeeklyMaxKcal(myLogs, myWeight);') && CMP.includes('const friendMaxKcal = _calcWeeklyMaxKcal(friendLogs, friendWeight);'));
});

test('(2) obrazki jedzenia: jedna kopia, adres sprawdzany przy zapisie do pamięci strony i w miejscu wstawienia', async () => {
  for (const [nazwa, t] of [['nutrition.html', NUT], ['kalendarz.html', KAL]]) {
    assert.doesNotMatch(t, /function (getFoodImageSync|getFoodImageForName|getFoodImageFromSeed|normalizeFoodName|prefetchFoodImages|cssUrlJedzenia|getRandomFoodImage)\b/, nazwa + ': bez własnej kopii');
    assert.doesNotMatch(t, /food-image-fetch/, nazwa);
    const wstawienia = t.match(/url\('\$\{[^}]*\}'\)/g) || [];
    /* poza sprawdzonymi zostają tylko adresy własnych grafik (url, dayImg) i adres sprawdzony linię wyżej (safeImg) */
    for (const w of wstawienia) assert.match(w, /^url\('\$\{(cssUrlJedzenia\((initImg|initialImg|newImg|url|food\.image_url)\)|url|safeImg|dayImg)\}'\)$/, nazwa + ': ' + w);
  }
  assert.equal(ile(KAL, "url('${cssUrlJedzenia("), 2); assert.equal(ile(NUT, "url('${cssUrlJedzenia("), 2);   /* 569: miniatury posiłków i „Często jadane” bez zdjęć, zostają dwa miejsca (zdjęcie produktu) */
  assert.equal(ile(NUT, "map(n => FOOD_IMG_BASE + 'j' + n + '.webp')"), 0, 'od 590 bez pokazu slajdów ze zdjęciami ludzi w karcie dnia');
  assert.ok(NUT.includes('const safeImg = cssUrlJedzenia(food.image_url);')); assert.equal(ile(KAL, "getFoodImageFromSeed('day_' + ds)"), 1);
  assert.equal(ile(SB, 'window.cssUrlJedzenia = function'), 1); assert.equal(ile(SB, 'window.getFoodImageForName = async function'), 1);

  const ctx = zaladujSb(), W = ctx.window; W.sb = baza(null).klient;
  assert.equal(W.cssUrlJedzenia('javascript:alert(1)'), ''); assert.equal(W.cssUrlJedzenia('data:image/png;base64,AAAA'), ''); assert.equal(W.cssUrlJedzenia(null), ''); assert.equal(W.cssUrlJedzenia({}), '');
  const wrogi = "https://images.unsplash.com/photo-1?x='),url(\"javascript:alert(1)\")<b>\\";
  assert.match(W.cssUrlJedzenia(wrogi), /^https:\/\/images\.unsplash\.com\//); assert.doesNotMatch(W.cssUrlJedzenia(wrogi), /['"()<>\\]/);
  assert.equal(W.cssUrlJedzenia("https://x.test/a'b(c).jpg"), 'https://x.test/a%27b%28c%29.jpg', 'apostrof i nawiasy w ścieżce (URL sam ich nie koduje)');
  assert.equal(W.cssUrlJedzenia(['https://x.test/a.jpg']), '', 'tylko napis'); assert.equal(W.cssUrlJedzenia(new URL('https://x.test/a.jpg')), '');
  assert.equal(W.normalizeFoodName('Produkt (Coca-Cola) 330 ml'), 'coca-cola'); assert.equal(W.normalizeFoodName('Owsianka (z bananem) 250g'), 'owsianka');
  assert.equal(W.getFoodImageSync(''), W.getFoodImageFromSeed('default')); assert.match(W.getFoodImageFromSeed('owsianka'), /^https:\/\/filipjanczak1989-png\.github\.io\/biegamy-assets\/j([1-9]|[1-4]\d|5[0-5])\.webp$/);

  const zadania = [];
  const siec = (odp) => { ctx.fetch = (u, o) => { zadania.push([u, o]); return Promise.resolve({ ok: true, json: () => Promise.resolve(odp) }); }; };
  siec({ url: 'https://images.unsplash.com/a.jpg', thumb: wrogi });
  const a = await W.getFoodImageForName('Owsianka 250g');
  assert.doesNotMatch(a, /['"()<>\\]/, 'do pamięci strony trafia adres już sprawdzony'); assert.match(a, /\/photo-1\?/, 'miniatura ma pierwszeństwo przed pełnym obrazem'); assert.equal(W.getFoodImageSync('owsianka'), a); assert.equal(W._foodImageCache.owsianka, a);
  assert.equal(zadania.length, 1); assert.match(zadania[0][0], /\/functions\/v1\/food-image-fetch$/); assert.equal(zadania[0][1].headers.Authorization, 'Bearer zeton'); assert.equal(zadania[0][1].body, JSON.stringify({ name: 'owsianka' }));
  await W.getFoodImageForName('owsianka'); assert.equal(zadania.length, 1, 'drugi raz z pamięci');
  /* adres, który nie przechodzi, nie trafia do pamięci: zostaje grafika własna */
  for (const zly of [{ url: 'javascript:alert(1)' }, { thumb: 'data:text/html,x', url: 'vbscript:x' }, { url: 12 }, {}, null]) {
    const nazwa = 'ryz ' + JSON.stringify(zly).length + Math.abs(String(JSON.stringify(zly)).charCodeAt(2) || 0); siec(zly);
    assert.equal(await W.getFoodImageForName(nazwa), W.getFoodImageFromSeed(W.normalizeFoodName(nazwa)), JSON.stringify(zly));
  }
  ctx.fetch = () => Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve({ url: 'https://images.unsplash.com/z-bledu.jpg' }) }); const cisza = console.warn; console.warn = () => {};
  try { assert.equal(await W.getFoodImageForName('kasza'), W.getFoodImageFromSeed('kasza')); } finally { console.warn = cisza; }
  /* prefetch: tylko nieznane nazwy, każda raz */
  zadania.length = 0; siec({ url: 'https://images.unsplash.com/b.jpg' });
  await W.prefetchFoodImages(['Owsianka', 'Makaron 100g', 'makaron', '', 'Chleb']);
  assert.deepEqual(zadania.map((z) => JSON.parse(z[1].body).name).sort(), ['chleb', 'makaron']);
});

function listaPosilkow(rola) {
  const kod = wytnij(KAL, 'function renderDayMealsList(meals) {', 'function updateDayMealsTotals(meals) {');
  const wrap = { innerHTML: '' };
  const g = vm.createContext({ _urlRole: rola, document: { getElementById: () => wrap, querySelectorAll: () => [] }, escapeHtml: (s) => String(s).replace(/[&<>"']/g, '_'),
    window: { icHtml: (n) => '[' + n + ']' }, getFoodImageSync: () => "https://x.test/a'b.jpg", cssUrlJedzenia: (u) => u.replace(/'/g, '%27'), prefetchFoodImages: () => new Promise(() => {}), Date, Math });
  vm.runInContext(kod + '\nthis.f = renderDayMealsList;', g);
  return (posilki) => { g.f(posilki); return wrap.innerHTML; };
}
const POSILKI = [{ id: 'p1', name: 'Owsianka', eaten_at: '2026-12-09T07:30:00', kcal: 420, protein_g: 14, carbs_g: 68, fat_g: 9, meal_type: 'breakfast' }, { id: 'p2', name: 'Zupa', eaten_at: '2026-12-09T13:00:00', kcal: 300, meal_type: 'lunch' }];

test('(3) kalendarz: trener nie ma przycisków edycji ani usuwania posiłku zawodnika, zawodnik ma je jak dotąd', async () => {
  const zaw = listaPosilkow('athlete')(POSILKI), tre = listaPosilkow('coach')(POSILKI);
  assert.equal(ile(zaw, 'onclick="openCalMealEdit('), 2); assert.equal(ile(zaw, 'onclick="deleteCalMeal('), 2);
  assert.doesNotMatch(tre, /openCalMealEdit|deleteCalMeal|nut-edit|radio-trash|<button/);
  for (const html of [zaw, tre]) { assert.equal(ile(html, 'Owsianka'), 2); assert.match(html, />420</); assert.match(html, /url\('https:\/\/x\.test\/a%27b\.jpg'\)/, 'adres obrazka przechodzi przez sprawdzenie'); }
  assert.match(listaPosilkow('athlete')([]), /Dodaj pierwszy klikając niżej/); assert.doesNotMatch(listaPosilkow('coach')([]), /Dodaj pierwszy/); assert.match(listaPosilkow('coach')([]), /Brak posiłków w tym dniu/);
  /* funkcje zapisu też nie ruszają bazy w widoku trenera */
  const kod = wytnij(KAL, 'function openCalMealEdit(mealId) {', 'function goToNutritionForDay() {');
  for (const rola of ['coach', 'athlete']) {
    const pisano = [];
    const tabela = { update: () => { pisano.push('update'); return { eq: () => Promise.resolve({ error: null }) }; }, delete: () => { pisano.push('delete'); return { eq: () => Promise.resolve({ error: null }) }; } };
    const pole = () => ({ value: '10', classList: { add() {}, remove() {} }, style: {}, textContent: '' });
    const g = vm.createContext({ _urlRole: rola, window: { _editingMealId: 'p1', _calMeals: { d: POSILKI.map((p) => ({ ...p })) }, _currentDayKey: 'd' }, sb: { from: () => tabela }, potwierdz: async () => true, okno: async () => {}, document: { getElementById: pole }, confirm: () => true, alert() {}, console: { error() {} },
      parseInt, parseFloat, Math, Date, loadMealsForWeek: () => Promise.resolve(), renderDayMealsList() {}, updateDayMealsTotals() {}, render() {}, closeCalMealEdit() {}, renderWeek() {}, renderCalendar() {} });
    vm.runInContext(kod + '\nthis.zapisz = saveCalMealEdit; this.usun = deleteCalMeal; this.otworz = openCalMealEdit;', g);
    g.window._editingMealId = null; try { g.otworz('p1'); } catch (e) { /* wypełnianie formularza nie jest przedmiotem testu */ }
    assert.equal(g.window._editingMealId, rola === 'coach' ? null : 'p1', rola + ': otwarcie edycji'); g.window._editingMealId = 'p1';
    try { await g.zapisz(); } catch (e) { /* dalsze odświeżanie widoku nie jest przedmiotem testu */ }
    try { await g.usun('p1'); } catch (e) { /* jw. */ }
    assert.deepEqual(pisano, rola === 'coach' ? [] : ['update', 'delete'], rola);
  }
  assert.ok(KAL.includes("document.getElementById('meals-actions').style.display = _urlRole === 'coach' ? 'none' : 'flex';"), 'trener nie dostaje „Dodaj posiłek”, które prowadzi do jego własnego dziennika');
  assert.ok(wytnij(KAL, 'async function openDayMealsModal(ds, e) {', 'function closeMealsModal() {').includes("getElementById('meals-actions')"));
});

test('(4) widżet „Odżywianie dziś” usunięty w całości; (5) nagłówek Jedzenia bez „nawodnienia”', () => {
  assert.doesNotMatch(ZAW, /nut-widget|loadNutritionWidget|nut-ring|nut-kcal|nut-empty|nut-macros|nut-warn-tag|nutRingGrad|Odżywianie dziś|NUTRITION WIDGET/);
  assert.equal(ile(ZAW, 'nutrition_meals'), 0);
  assert.ok(ZAW.includes("document.querySelectorAll('.week-sum,.coach-box')"));
  assert.match(ZAW, /<a class="nav-it" href="nutrition\.html" title="Odżywianie">/, 'wejście do Jedzenia z nawigacji zostaje');
  assert.doesNotMatch(NUT, /nawodnieni/i);
  assert.ok(NUT.includes('<p class="bm-hero-opis">Co zjeść przed treningiem, w trakcie i po.</p>'));
});
