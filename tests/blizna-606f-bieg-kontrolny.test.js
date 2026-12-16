// ─────────────────────────────────────────────────────────────────────────────
// 606d-2c (blizna 606f): silnik Generała: wariant BIEG_KONTROLNY.
//
// Decyzje Filipa 15.12.2026:
//  • wynik starszy niż rok nie jest podstawą temp: bieg kontrolny w tygodniu 1, tempa z zapasem 5 %,
//    ściana „cel za ambitny” nie działa, cel zostaje, jedno zdanie „Cel ocenimy po biegu kontrolnym.”;
//  • „Nie mam wyniku” przy objętości od 10 km/tydz: tydzień 1 spokojne biegi + bieg kontrolny, dalej tylko spokojne,
//    bez akcentów i bez temp z zegarka, dopóki plan nie zostanie ułożony ponownie z wynikiem. Silnik nie zgaduje temp;
//  • pozostałe ściany (czas do startu, objętość, maraton) działają normalnie;
//  • niewykonany bieg kontrolny nie obniża oceny wykonania planu (oceniAdaptacje).
// !! Formularz jeszcze niczego nie przekazuje: bez `poziom.bezWyniku` i bez wieku „ponad” silnik liczy jak dotąd.
// ─────────────────────────────────────────────────────────────────────────────
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const G = require('../js/generator-planu.js');
const K = require('../js/koperta-planu.js');

const TODAY = '2026-12-15';
const idx = G._dzienIdx;
const za = n => G._isoZIdx(idx(TODAY) + n * 7);
const BK = G.BIEG_KONTROLNY;
const ZDANIE_PONAD = 'Twój wynik jest sprzed ponad roku, pierwsze tempa są ostrożne, poprawimy je po biegu kontrolnym.';
const ZDANIE_CEL = 'Cel ocenimy po biegu kontrolnym.';

function we(o) {
  return Object.assign({ dystans: '10k', dniWTygodniu: 4, dataStartu: za(13), today: TODAY, celCzasowy: null }, o);
}
const brak = (o, baza) => we(Object.assign({ poziom: { objetoscTygodniowa: baza == null ? 30 : baza, bezWyniku: true } }, o || {}));
const ponad = (o, baza, wynik) => we(Object.assign({ poziom: { objetoscTygodniowa: baza == null ? 40 : baza,
  wyniki: [wynik || { dystans_km: 10, czas_s: 3000, wiek: 'ponad' }] } }, o || {}));
const kontrolne = r => r.treningi.filter(t => t.title === BK.TYTUL);
const akcenty = r => r.treningi.filter(t => (t.workout_type === 'Tempo' || t.workout_type === 'Interwały') && t.title !== BK.TYTUL);
const biegi = (r, tydz) => r.treningi.filter(t => t.week_number === tydz && t.workout_type !== 'Odpoczynek');

test('stałe: tytuł, istniejący typ treningu, 5 albo 10 km, zdanie o celu', () => {
  assert.strictEqual(BK.TYTUL, 'Bieg kontrolny');
  assert.strictEqual(BK.TYP, 'Tempo');
  assert.deepStrictEqual(BK.KM, [5, 10]);
  assert.strictEqual(BK.MAX_UDZIAL, 0.25);
  assert.strictEqual(BK.ZDANIE_CEL, ZDANIE_CEL);
  const sb = fs.readFileSync(path.join(__dirname, '..', 'sb.js'), 'utf8');
  const typy = /window\.RUN_TYPES = new Set\(\[([\s\S]*?)\]\)/.exec(sb)[1];
  assert.ok(typy.includes("'" + BK.TYP.toLowerCase() + "'"), 'typ biegu kontrolnego jest na liście RUN_TYPES, nowego typu nie dodajemy');
});

test('tryb kontrolny: kiedy wchodzi, a kiedy nie', async (t) => {
  const T = G._trybKontrolny;
  await t.test('nie mam wyniku + brak wyników = brak', () => assert.strictEqual(T(brak()), 'brak'));
  await t.test('brak wyników bez flagi = nic', () => assert.strictEqual(T(we({ poziom: { objetoscTygodniowa: 30 } })), null));
  await t.test('flaga musi być dokładnie true', () => assert.strictEqual(T(we({ poziom: { objetoscTygodniowa: 30, bezWyniku: 'tak' } })), null));
  await t.test('wynik z wiekiem ponad = ponad', () => assert.strictEqual(T(ponad()), 'ponad'));
  await t.test('wynik z datą sprzed ponad roku = ponad', () =>
    assert.strictEqual(T(ponad(null, 40, { dystans_km: 10, czas_s: 3000, data: G._isoZIdx(idx(TODAY) - 366) })), 'ponad'));
  await t.test('wynik sprzed równo roku = nie', () =>
    assert.strictEqual(T(ponad(null, 40, { dystans_km: 10, czas_s: 3000, data: G._isoZIdx(idx(TODAY) - 365) })), null));
  await t.test('wynik do roku = nie', () => assert.strictEqual(T(ponad(null, 40, { dystans_km: 10, czas_s: 3000, wiek: 'rok' })), null));
  await t.test('wynik bez wieku = nie', () => assert.strictEqual(T(ponad(null, 40, { dystans_km: 10, czas_s: 3000 })), null));
  await t.test('świeży wynik wygrywa z flagą „nie mam wyniku”', () =>
    assert.strictEqual(T(we({ poziom: { objetoscTygodniowa: 30, bezWyniku: true, wyniki: [{ dystans_km: 10, czas_s: 3000 }] } })), null));
  await t.test('p10 podane wprost = nie', () =>
    assert.strictEqual(T(we({ poziom: { objetoscTygodniowa: 30, bezWyniku: true, p10sec: 300 } })), null));
  await t.test('606g: świeży wynik wygrywa ze starszym niż rok, także gdy stary jest bliżej dystansu celu', () => {
    const w = we({ poziom: { objetoscTygodniowa: 40, wyniki: [{ dystans_km: 10, czas_s: 3000, wiek: 'miesiac' }, { dystans_km: 42.195, czas_s: 14400, wiek: 'ponad' }] } });
    assert.strictEqual(T(w), null);
    w.dystans = 'marathon';
    assert.strictEqual(T(w), null);
  });
  await t.test('606g: same wyniki starsze niż rok = tryb kontrolny, o trybie decyduje najbliższy dystansowi celu', () => {
    const w = we({ dystans: 'marathon', poziom: { objetoscTygodniowa: 40, wyniki: [{ dystans_km: 10, czas_s: 3000, wiek: 'ponad' }, { dystans_km: 42.195, czas_s: 14400, wiek: 'ponad' }] } });
    assert.strictEqual(T(w), 'ponad');
  });
  await t.test('nieznany dystans = nic (ścianę zgłosi uloz)', () => assert.strictEqual(T(brak({ dystans: 'x' })), null));
});

test('bez flagi brak wyniku dalej daje BRAK_POZIOMU (formularz ma najpierw zapytać o wynik)', () => {
  const r = G.ulozZWariantem(we({ poziom: { objetoscTygodniowa: 30 } }));
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.sciana.kod, 'BRAK_POZIOMU');
});

test('uloz() nie zmienia kontraktu: brak wyniku odmawia, a pole _kontrolny z zewnątrz nie przechodzi przez ulozZWariantem', () => {
  assert.strictEqual(G.uloz(brak()).sciana.kod, 'BRAK_POZIOMU');
  const w = we({ _kontrolny: 'brak', poziom: { objetoscTygodniowa: 30 } });
  assert.strictEqual(G.ulozZWariantem(w).sciana.kod, 'BRAK_POZIOMU');
  /* 'ponad' wpisane z zewnątrz przy świeżym wyniku nie wyłącza ściany celu */
  const s = we({ _kontrolny: 'ponad', celCzasowy: 1900, poziom: { objetoscTygodniowa: 40, wyniki: [{ dystans_km: 10, czas_s: 3000 }] } });
  assert.strictEqual(G.uloz(s).sciana.kod, 'CEL_ZA_AMBITNY');
  const rz = G.ulozZWariantem(s);
  assert.strictEqual(rz.ok, true);
  assert.strictEqual(rz.wariant.kod, 'CEL_REALNY');
  assert.strictEqual(rz.meta.kontrolny, null);
});

test('nie mam wyniku: tydzień 1 = spokojne + jeden bieg kontrolny, dalej tylko spokojne, bez temp w całym planie', () => {
  const r = G.ulozZWariantem(brak());
  assert.strictEqual(r.ok, true);
  assert.deepStrictEqual(r.wariant.kody, ['BIEG_KONTROLNY']);
  assert.strictEqual(r.wariant.kod, 'BIEG_KONTROLNY');
  assert.deepStrictEqual(r.wariant.zamiast, ['BRAK_POZIOMU']);
  const bk = kontrolne(r);
  assert.strictEqual(bk.length, 1);
  assert.strictEqual(bk[0].week_number, 1);
  assert.strictEqual(bk[0].workout_type, BK.TYP);
  assert.strictEqual(bk[0].target_pace, null);
  assert.strictEqual(bk[0].target_distance_km, 5);
  assert.match(bk[0].description, /^5 km na czas, równym, mocnym tempem/);
  assert.match(bk[0].description, /z niego policzymy Twoje tempa\.$/);
  assert.deepStrictEqual(r.meta.biegKontrolny, { data: bk[0].date, km: 5 });
  assert.strictEqual(r.meta.kontrolny, 'brak');
  assert.strictEqual(r.meta.bezTemp, true);
  assert.strictEqual(akcenty(r).length, 0, 'żadnego akcentu w całym planie');
  assert.ok(r.treningi.every(t => t.target_pace === null), 'żadnego tempa z zegarka');
  assert.ok(r.tydzienZero.every(t => t.target_pace === null));
  assert.strictEqual(r.meta.tempa, null);
  assert.strictEqual(r.meta.p10sec, null);
  assert.strictEqual(r.meta.p10sec_forma, null);
  assert.strictEqual(r.meta.prognoza_s, null);
  assert.strictEqual(r.meta.kotwica, null);
  assert.strictEqual(r.meta.tempaZCelu, false);
  assert.deepStrictEqual(biegi(r, 2).map(t => t.workout_type).sort(), ['Bieg spokojny', 'Bieg spokojny', 'Bieg spokojny', 'Wybieganie']);
  assert.ok(biegi(r, 1).filter(t => t.title !== BK.TYTUL).every(t => t.workout_type === 'Bieg spokojny' || t.workout_type === 'Wybieganie'));
  /* opis po ludzku */
  const sp = r.treningi.find(t => t.workout_type === 'Bieg spokojny' && t.week_number === 2);
  assert.match(sp.description, /^Tempo, w którym swobodnie rozmawiasz\./);
  const wyb = r.treningi.find(t => t.workout_type === 'Wybieganie' && t.week_number === 2);
  assert.match(wyb.description, /Tempo, w którym swobodnie rozmawiasz/);
  assert.ok(!/\d:\d\d/.test(JSON.stringify(r.treningi.map(t => t.description)) + r.plan.ai_summary), 'żadnej liczby tempa w opisach i w zdaniu planu');
  assert.ok(!/NaN|null|undefined/.test(r.plan.ai_summary + JSON.stringify(r.meta.zalozenia)));
});

test('nie mam wyniku: zdanie planu i komunikat wariantu mówią to samo, z jednego źródła', () => {
  const r = G.ulozZWariantem(brak());
  const zd = 'Tempa policzymy po biegu kontrolnym w 1. tygodniu. Do tego czasu biegasz spokojnie, bez mocniejszych treningów.';
  assert.strictEqual(G._zdanieKontrolne('brak', true, null), zd);
  assert.strictEqual(r.wariant.komunikat, zd);
  assert.ok(r.plan.ai_summary.endsWith(zd));
  assert.ok(!/Prognoza|z obecnej formy|Tempa liczone/.test(r.plan.ai_summary));
  const c = G.ulozZWariantem(brak({ celCzasowy: 2400 }));
  assert.strictEqual(c.ok, true);
  assert.strictEqual(c.plan.target_time, '40:00', 'cel zostaje');
  assert.ok(c.plan.ai_summary.endsWith(zd + ' ' + ZDANIE_CEL));
  assert.strictEqual(c.wariant.komunikat, zd + ' ' + ZDANIE_CEL);
  assert.strictEqual(c.meta.tempaZCelu, false);
  assert.ok(c.treningi.every(t => t.target_pace === null), 'cel nie daje temp, dopóki nikt go nie ocenił');
});

test('nowe teksty dla zawodnika nie mają długich myślników', () => {
  const teksty = [];
  [brak(), brak({ celCzasowy: 2400 }), ponad(), ponad({ celCzasowy: 2400 }), brak({ bol: { poziom: 2 } }), ponad({ bol: { poziom: 1 } })].forEach(w => {
    const r = G.ulozZWariantem(w);
    teksty.push(r.wariant.komunikat);
    kontrolne(r).forEach(t => teksty.push(t.title, t.description));
    if (r.meta.bezTemp) r.treningi.filter(t => t.week_number === 2 && t.workout_type !== 'Odpoczynek').forEach(t => teksty.push(t.description));
  });
  ['brak', 'ponad'].forEach(tr => [true, false].forEach(b => [null, 'bol', 'trening'].forEach(p => teksty.push(G._zdanieKontrolne(tr, b, p)))));
  teksty.forEach(x => assert.ok(!/[—–]/.test(x), 'długi myślnik w: ' + x));
});

test('wynik sprzed ponad roku: bieg kontrolny zamiast akcentu w tygodniu 1, tempa z zapasem 5 %, akcenty od tygodnia 2', () => {
  const r = G.ulozZWariantem(ponad());
  assert.strictEqual(r.ok, true);
  assert.deepStrictEqual(r.wariant.kody, ['BIEG_KONTROLNY']);
  assert.deepStrictEqual(r.wariant.zamiast, ['WYNIK_PONAD_ROK']);
  assert.strictEqual(r.wariant.komunikat, ZDANIE_PONAD);
  assert.strictEqual(r.meta.kontrolny, 'ponad');
  assert.strictEqual(r.meta.bezTemp, false);
  assert.strictEqual(r.meta.zapas_proc, 5);
  assert.strictEqual(r.meta.kotwica_wiek, 'ponad');
  assert.strictEqual(r.meta.p10sec, Math.round(G._p10ZWyniku(10, 3000) * 1.05));
  const bk = kontrolne(r);
  assert.strictEqual(bk.length, 1);
  assert.strictEqual(bk[0].week_number, 1);
  assert.strictEqual(bk[0].target_pace, null);
  assert.strictEqual(bk[0].target_distance_km, 10);
  assert.match(bk[0].description, /z niego poprawimy Twoje tempa\.$/);
  assert.strictEqual(akcenty(r).filter(t => t.week_number === 1).length, 0);
  assert.ok(akcenty(r).filter(t => t.week_number === 2).length >= 1, 'od tygodnia 2 akcenty z ostrożnymi tempami');
  assert.ok(biegi(r, 1).filter(t => t.title !== BK.TYTUL).every(t => /^\d:\d\d\/km$/.test(t.target_pace)), 'spokojne biegi mają tempo');
  assert.ok(r.plan.ai_summary.includes('Tempa liczone z Twojego biegu na 10 km (5:00/km). ' + ZDANIE_PONAD));
  assert.ok(!/tempa mają zapas/.test(r.plan.ai_summary), 'jedno zdanie o ostrożnych tempach, nie dwa');
  assert.ok(!/Prognoza na dziś/.test(r.plan.ai_summary), 'prognozy ze starego wyniku nie podajemy');
});

test('wynik sprzed ponad roku + cel: ściana „cel za ambitny” nie działa, cel zostaje, tempa nie idą z celu', () => {
  const cel = 1900;
  const swiezy = G.ulozZWariantem(we({ celCzasowy: cel, poziom: { objetoscTygodniowa: 40, wyniki: [{ dystans_km: 10, czas_s: 3000, wiek: 'rok' }] } }));
  assert.strictEqual(swiezy.wariant.kod, 'CEL_REALNY', 'przy wyniku do roku ściana celu działa jak dotąd');
  const r = G.ulozZWariantem(ponad({ celCzasowy: cel }));
  assert.strictEqual(r.ok, true);
  assert.deepStrictEqual(r.wariant.kody, ['BIEG_KONTROLNY']);
  assert.strictEqual(r.plan.target_time, '31:40');
  assert.strictEqual(r.wariant.komunikat, ZDANIE_PONAD + ' ' + ZDANIE_CEL);
  assert.ok(r.plan.ai_summary.endsWith(ZDANIE_PONAD + ' ' + ZDANIE_CEL));
  assert.ok(!/z obecnej formy|Tempa liczone z Twojego celu/.test(r.plan.ai_summary));
  assert.strictEqual(r.meta.tempaZCelu, false);
  const bezCelu = G.ulozZWariantem(ponad());
  assert.deepStrictEqual(r.meta.tempa, bezCelu.meta.tempa, 'tempa takie same jak bez celu');
  assert.strictEqual(r.meta.p10sec, r.meta.p10sec_forma);
  /* cel, który nie jest czasem biegu, dalej odmawia: sanity pyta o samą liczbę */
  const zly = G.ulozZWariantem(ponad({ celCzasowy: 600 }));
  assert.strictEqual(zly.ok, false);
  assert.strictEqual(zly.sciana.kod, 'CZAS_POZA_SKALA');
  assert.strictEqual(G.ulozZWariantem(brak({ celCzasowy: 600 })).sciana.kod, 'CZAS_POZA_SKALA');
  assert.strictEqual(G.ulozZWariantem(brak({ celCzasowy: -5 })).sciana.kod, 'ZLY_CEL');
});

test('pozostałe twarde ściany działają normalnie w obu trybach', async (t) => {
  for (const [nazwa, f] of [['brak', brak], ['ponad', ponad]]) {
    await t.test(nazwa + ': maraton przy 3 dniach', () =>
      assert.strictEqual(G.ulozZWariantem(f({ dystans: 'marathon', dniWTygodniu: 3, dataStartu: za(24) }, 50)).sciana.kod, 'MARATON_PRZY_3_DNIACH'));
    await t.test(nazwa + ': start w przeszłości', () =>
      assert.strictEqual(G.ulozZWariantem(f({ dataStartu: za(-1) })).sciana.kod, 'START_W_PRZESZLOSCI'));
    await t.test(nazwa + ': za mała baza na maraton', () =>
      assert.strictEqual(G.ulozZWariantem(f({ dystans: 'marathon', dataStartu: za(24) }, 15)).sciana.kod, 'ZA_MALA_BAZA'));
    await t.test(nazwa + ': za mało tygodni na maraton', () =>
      assert.strictEqual(G.ulozZWariantem(f({ dystans: 'marathon', dataStartu: za(5) }, 60)).sciana.kod, 'ZA_MALO_TYGODNI'));
    await t.test(nazwa + ': skok objętości', () => {
      const r = G.ulozZWariantem(f({ dystans: 'half', dataStartu: za(10) }, 25));
      const wzor = G.ulozZWariantem(we({ dystans: 'half', dataStartu: za(10), poziom: { objetoscTygodniowa: 25, wyniki: [{ dystans_km: 10, czas_s: 3000 }] } }));
      assert.strictEqual(wzor.ok, false);
      assert.strictEqual(r.ok, false);
      assert.strictEqual(r.sciana.kod, wzor.sciana.kod);
      assert.ok(r.sciana.nastepnyKrok);
    });
  }
});

test('poniżej 10 km/tydz zostaje Pierwszy plan, od 10 km wchodzi bieg kontrolny', () => {
  const p = G.ulozZWariantem(brak({ dystans: '5k' }, 9.9));
  assert.strictEqual(p.wariant.kod, 'PIERWSZY_PLAN');
  assert.strictEqual(kontrolne(p).length, 0);
  const p2 = G.ulozZWariantem(ponad({ dystans: '5k' }, 9));
  assert.strictEqual(p2.wariant.kod, 'PIERWSZY_PLAN');
  assert.strictEqual(G.PIERWSZY_PLAN.PROG_KM, 10);
  /* od progu Pierwszego planu w górę: albo plan z biegiem kontrolnym, albo zwykła ściana objętości, nigdy BRAK_POZIOMU */
  for (let baza = 10; baza <= 20; baza++) {
    const r = G.ulozZWariantem(brak({ dystans: '5k' }, baza));
    if (r.ok) { assert.strictEqual(r.wariant.kod, 'BIEG_KONTROLNY'); assert.strictEqual(kontrolne(r).length, 1); }
    else assert.notStrictEqual(r.sciana.kod, 'BRAK_POZIOMU');
  }
  assert.strictEqual(G.ulozZWariantem(brak({ dystans: '5k' }, 13)).ok, true);
});

test('dystans biegu kontrolnego: 10 km tylko gdy to najwyżej ćwierć tygodnia i cel jest dłuższy niż 5 km', async (t) => {
  const km = (w) => G.ulozZWariantem(w).meta.biegKontrolny.km;
  await t.test('10 km, baza 39 → 5', () => assert.strictEqual(km(brak({}, 39)), 5));
  await t.test('10 km, baza 40 → 10', () => assert.strictEqual(km(brak({}, 40)), 10));
  await t.test('półmaraton, baza 60 → 10', () => assert.strictEqual(km(brak({ dystans: 'half', dataStartu: za(16) }, 60)), 10));
  await t.test('cel 5 km, baza 80 → 5', () => assert.strictEqual(km(brak({ dystans: '5k' }, 80)), 5));
  await t.test('ponad: te same reguły', () => {
    assert.strictEqual(km(ponad({}, 39)), 5);
    assert.strictEqual(km(ponad({}, 40)), 10);
  });
});

test('bieg kontrolny stoi w dniu, w którym stałby akcent, i nie dokłada kilometrów do tygodnia', () => {
  const zwykly = G.ulozZWariantem(we({ poziom: { objetoscTygodniowa: 40, wyniki: [{ dystans_km: 10, czas_s: 3000 }] } }));
  const dzienAkcentu = akcenty(zwykly).find(t => t.week_number === 1).date;
  assert.strictEqual(G.ulozZWariantem(ponad()).meta.biegKontrolny.data, dzienAkcentu);
  assert.strictEqual(G.ulozZWariantem(brak({}, 40)).meta.biegKontrolny.data, dzienAkcentu);
  let planow = 0;
  for (const dystans of ['5k', '10k', 'half', 'marathon']) for (const dni of [3, 4, 5, 6]) for (let baza = 10; baza <= 130; baza += 3) for (const f of [brak, ponad]) {
    const r = G.ulozZWariantem(f({ dystans, dniWTygodniu: dni, dataStartu: za(22) }, baza));
    if (!r.ok || r.wariant.kody.indexOf('START_JAKO_TRENING') > -1) continue;
    planow++;
    const opis = dystans + '/' + dni + '/' + baza + '/' + r.meta.kontrolny;
    assert.strictEqual(kontrolne(r).length, 1, opis);
    assert.strictEqual(kontrolne(r)[0].week_number, 1, opis);
    assert.ok(r.meta.objetosciFaktyczne[0] <= r.meta.objetosciTygodni[0] + 3, opis + ': tydzień 1 ma ' + r.meta.objetosciFaktyczne[0] + ' przy planowanych ' + r.meta.objetosciTygodni[0]);
    assert.ok(biegi(r, 1).every(x => x.target_distance_km >= G.MIN_JEDNOSTKI_KM), opis);
    assert.strictEqual(akcenty(r).filter(x => x.week_number === 1).length, 0, opis);
    if (r.meta.bezTemp) { assert.strictEqual(akcenty(r).length, 0, opis); assert.ok(r.treningi.every(x => x.target_pace === null), opis); }
    assert.ok(!/NaN|undefined/.test(JSON.stringify(r)), opis);
  }
  assert.ok(planow > 300, 'siatka naprawdę coś sprawdziła: ' + planow);
});

test('tydzień biegu kontrolnego jest ułożony jak tydzień bez akcentu: reszta biegów taka sama w obu trybach', () => {
  let rozne = 0;
  for (const dni of [3, 4, 5, 6]) for (const baza of [20, 30, 45, 60, 90]) {
    const a = G.ulozZWariantem(brak({ dniWTygodniu: dni }, baza)), b = G.ulozZWariantem(ponad({ dniWTygodniu: dni }, baza));
    const reszta = r => biegi(r, 1).filter(t => t.title !== BK.TYTUL).map(t => t.workout_type + ' ' + t.target_distance_km);
    assert.deepStrictEqual(reszta(b), reszta(a), dni + ' dni, baza ' + baza);
    const zwykly = G.ulozZWariantem(we({ dniWTygodniu: dni, poziom: { objetoscTygodniowa: baza, wyniki: [{ dystans_km: 10, czas_s: 3000 }] } }));
    if (JSON.stringify(biegi(zwykly, 1).filter(t => t.workout_type !== 'Tempo').map(t => t.workout_type + ' ' + t.target_distance_km)) !== JSON.stringify(reszta(b))) rozne++;
  }
  assert.ok(rozne > 0, 'siatka zawiera przypadki, w których tydzień z akcentem rozkłada kilometry inaczej');
});

test('nota o sufitach w planie bez temp mówi tylko o wybieganiu (akcentów nie ma, tempa progowego też)', () => {
  const r = G.ulozZWariantem(brak({ dniWTygodniu: 3 }, 100));
  assert.strictEqual(r.ok, true);
  const nota = r.meta.zalozenia.find(x => /^Sufity jednostek/.test(x));
  assert.ok(nota, 'przypadek naprawdę trafia w notę o sufitach');
  assert.match(nota, /^Sufity jednostek \(wybieganie do [\d.,]+ km\) nie pozwalają/);
  assert.ok(!/akcent|progow|NaN|Infinity/.test(nota));
  const z = G.ulozZWariantem(ponad({ dniWTygodniu: 3 }, 100)).meta.zalozenia.find(x => /^Sufity jednostek/.test(x));
  assert.match(z, /akcent do \d+ km pracy/, 'plan z tempami zachowuje pełną notę');
});

test('zgłoszony ból: biegu kontrolnego nie ma, a zdanie mówi, kiedy go zrobić', async (t) => {
  for (const poziom of [1, 2, 3]) {
    await t.test('nie mam wyniku, ból ' + poziom, () => {
      const r = G.ulozZWariantem(brak({ bol: { poziom } }));
      assert.strictEqual(r.ok, true);
      assert.strictEqual(kontrolne(r).length, 0);
      assert.strictEqual(r.meta.biegKontrolny, null);
      assert.strictEqual(r.meta.kontrolny, 'brak');
      assert.strictEqual(akcenty(r).length, 0);
      const zd = 'Tempa policzymy po biegu kontrolnym. Do tego czasu biegasz spokojnie, bez mocniejszych treningów. Bieg kontrolny zrobisz, gdy ból minie.';
      assert.strictEqual(r.wariant.komunikat, zd);
      assert.ok(r.plan.ai_summary.endsWith(zd));
    });
  }
  await t.test('ponad rok, ból 1', () => {
    const r = G.ulozZWariantem(ponad({ bol: { poziom: 1 } }));
    assert.strictEqual(kontrolne(r).length, 0);
    assert.strictEqual(r.wariant.komunikat, 'Twój wynik jest sprzed ponad roku, pierwsze tempa są ostrożne. Bieg kontrolny zrobisz, gdy ból minie.');
    assert.ok(!r.plan.ai_summary.includes('poprawimy je po biegu kontrolnym'));
  });
});

test('start jako trening: bez biegu kontrolnego, kod dochodzi na koniec, zdanie mówi o wyniku startu', () => {
  const r = G.ulozZWariantem(brak({ dataStartu: za(2) }));
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.wariant.kod, 'START_JAKO_TRENING');
  assert.deepStrictEqual(r.wariant.kody, ['START_JAKO_TRENING', 'BIEG_KONTROLNY']);
  assert.deepStrictEqual(r.wariant.zamiast, ['ZA_MALO_TYGODNI', 'BRAK_POZIOMU']);
  assert.strictEqual(kontrolne(r).length, 0);
  assert.strictEqual(r.meta.biegKontrolny, null);
  const zd = 'Tempa policzymy z wyniku tego startu. Do tego czasu biegasz spokojnie, bez mocniejszych treningów.';
  assert.ok(r.wariant.komunikat.endsWith(zd));
  assert.ok(r.plan.ai_summary.endsWith(zd));
  assert.ok(!r.plan.ai_summary.includes('po biegu kontrolnym'));
  assert.ok(r.treningi.every(t => t.target_pace === null));
  const p = G.ulozZWariantem(ponad({ dataStartu: za(2), celCzasowy: 2400 }));
  assert.deepStrictEqual(p.wariant.kody, ['START_JAKO_TRENING', 'BIEG_KONTROLNY']);
  assert.ok(p.plan.ai_summary.endsWith('Twój wynik jest sprzed ponad roku, pierwsze tempa są ostrożne, poprawimy je po tym starcie.'));
  assert.ok(!p.wariant.komunikat.includes(ZDANIE_CEL), 'cel na ten start jest odpuszczony, więc nie ma czego oceniać');
  assert.strictEqual(kontrolne(p).length, 0);
});

test('plan bez temp idzie metodyką V1 także przy żądaniu V2 (V2 liczy limit wybiegania z tempa)', () => {
  const r = G.ulozZWariantem(brak({ metodyka: 'v2' }));
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.meta.metodyka, 'v1');
  assert.strictEqual(r.meta.v2, null);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(r.treningi)), JSON.parse(JSON.stringify(G.ulozZWariantem(brak()).treningi)));
  const p = G.ulozZWariantem(ponad({ metodyka: 'v2' }));
  assert.strictEqual(p.meta.metodyka, 'v2', 'plan z tempami zostaje przy V2');
  assert.strictEqual(kontrolne(p).length, 1);
});

test('plan odsunięty w czasie i tydzień 0 nie psują trybu kontrolnego', () => {
  const r = G.ulozZWariantem(brak({ dataStartu: za(70) }, 40));
  assert.strictEqual(r.ok, true);
  assert.ok(r.startOdroczony);
  assert.strictEqual(kontrolne(r).length, 1);
  assert.strictEqual(kontrolne(r)[0].week_number, 1);
  const z = G.ulozZWariantem(brak());
  assert.ok(z.tydzienZero.length > 0);
  assert.ok(z.tydzienZero.every(t => t.target_pace === null && t.title !== BK.TYTUL));
});

test('koperta (serwer) przyjmuje plan bez temp: nie wywraca się, akcent tylko w tygodniu biegu kontrolnego', () => {
  const k = K.koperta(brak());
  assert.strictEqual(k.ok, true);
  assert.strictEqual(k.tygodnie.find(t => t.nr === 1).akcentyMax, 1);
  assert.ok(k.tygodnie.filter(t => t.nr > 1).every(t => t.akcentyMax === 0));
  assert.ok(!/NaN/.test(JSON.stringify(k)));
  assert.strictEqual(K.koperta(ponad()).ok, true);
});

test('wejście nie jest zmieniane, wynik jest powtarzalny', () => {
  const w = brak({ celCzasowy: 2400 }), kopia = JSON.stringify(w);
  const a = JSON.stringify(G.ulozZWariantem(w)), b = JSON.stringify(G.ulozZWariantem(w));
  assert.strictEqual(JSON.stringify(w), kopia);
  assert.strictEqual(a, b);
});

test('oceniAdaptacje: niewykonany bieg kontrolny nie jest niedowykonaniem planu', async (t) => {
  const baza = { today: '2027-01-04', ostatniLog: '2027-01-03', bazaPlanu: 30, wObnizce: false };
  /* tydzień 1: zrobione wszystko poza biegiem kontrolnym (5 z 28 km); tydzień 2: zrobione 24 z 31,5 km (76 %) */
  const t1 = { planKm: 28, wykonaneKm: 20.5, jednostekPlan: 4, jednostekZrobionych: 3 };
  const t2 = { planKm: 31.5, wykonaneKm: 24, jednostekPlan: 4, jednostekZrobionych: 3 };
  await t.test('sam opuszczony bieg kontrolny, reszta w normie: brak reakcji', () => {
    const o = G.oceniAdaptacje(Object.assign({}, baza, { tygodnie: [Object.assign({ kontrolnyKm: 5, kontrolnyZrobiony: false }, t1), t2] }));
    assert.deepStrictEqual(o, { akcja: 'brak', powod: 'plan_wykonywany' });
  });
  await t.test('ryzyko bez pól: ten sam tydzień 1 + słabszy tydzień 2 dawały obniżkę', () => {
    const slaby2 = { planKm: 31.5, wykonaneKm: 23, jednostekPlan: 4, jednostekZrobionych: 3 };
    assert.strictEqual(G.oceniAdaptacje(Object.assign({}, baza, { tygodnie: [t1, slaby2] })).akcja, 'obniz');
    const o = G.oceniAdaptacje(Object.assign({}, baza, { tygodnie: [Object.assign({ kontrolnyKm: 5 }, t1), slaby2] }));
    assert.deepStrictEqual(o, { akcja: 'brak', powod: 'plan_wykonywany' }, 'z polem kontrolnyKm tydzień 1 liczy się bez biegu kontrolnego (20,5 z 23 km)');
  });
  await t.test('opuszczony bieg kontrolny nie liczy się do opuszczonych jednostek', () => {
    const a = { planKm: 28, wykonaneKm: 10, jednostekPlan: 4, jednostekZrobionych: 2 };
    const b = { planKm: 31.5, wykonaneKm: 12, jednostekPlan: 4, jednostekZrobionych: 2 };
    assert.strictEqual(G.oceniAdaptacje(Object.assign({}, baza, { tygodnie: [a, b] })).akcja, 'mniej_dni');
    const o = G.oceniAdaptacje(Object.assign({}, baza, { tygodnie: [Object.assign({ kontrolnyKm: 5, kontrolnyZrobiony: false }, a), b] }));
    assert.strictEqual(o.akcja, 'obniz', 'średnio 1,5 opuszczonej jednostki zamiast 2: nie „mniej dni”');
  });
  await t.test('wykonany bieg kontrolny liczy się normalnie', () => {
    const zrobiony = Object.assign({ kontrolnyKm: 5, kontrolnyZrobiony: true }, t1);
    const slaby2 = { planKm: 31.5, wykonaneKm: 23, jednostekPlan: 4, jednostekZrobionych: 3 };
    assert.deepStrictEqual(G.oceniAdaptacje(Object.assign({}, baza, { tygodnie: [zrobiony, slaby2] })),
      G.oceniAdaptacje(Object.assign({}, baza, { tygodnie: [t1, slaby2] })));
  });
  await t.test('prawdziwe niedowykonanie dalej jest widziane mimo opuszczonego biegu kontrolnego', () => {
    const a = Object.assign({ kontrolnyKm: 5, kontrolnyZrobiony: false }, { planKm: 28, wykonaneKm: 12, jednostekPlan: 4, jednostekZrobionych: 2 });
    const b = { planKm: 31.5, wykonaneKm: 20, jednostekPlan: 4, jednostekZrobionych: 3 };
    assert.strictEqual(G.oceniAdaptacje(Object.assign({}, baza, { tygodnie: [a, b] })).akcja, 'obniz');
  });
  await t.test('wejście adaptacji nie jest zmieniane', () => {
    const tyg = [Object.assign({ kontrolnyKm: 5, kontrolnyZrobiony: false }, t1), t2], kopia = JSON.stringify(tyg);
    G.oceniAdaptacje(Object.assign({}, baza, { tygodnie: tyg }));
    assert.strictEqual(JSON.stringify(tyg), kopia);
  });
  await t.test('plan z biegiem kontrolnym: liczby tygodnia 1 z prawdziwego planu', () => {
    const r = G.ulozZWariantem(brak());
    const km = n => r.treningi.filter(x => x.week_number === n).reduce((s, x) => s + (x.target_distance_km || 0), 0);
    const bk = r.meta.biegKontrolny.km;
    const tyg = [{ planKm: km(1), wykonaneKm: km(1) - bk, jednostekPlan: biegi(r, 1).length, jednostekZrobionych: biegi(r, 1).length - 1, kontrolnyKm: bk, kontrolnyZrobiony: false },
                 { planKm: km(2), wykonaneKm: km(2) * 0.74, jednostekPlan: biegi(r, 2).length, jednostekZrobionych: biegi(r, 2).length - 1 }];
    const o = G.oceniAdaptacje({ today: r.treningi.find(x => x.week_number === 3).date, ostatniLog: r.treningi.filter(x => x.week_number === 2).pop().date,
      bazaPlanu: r.plan.input_current_volume_km, tygodnie: tyg });
    assert.strictEqual(o.akcja, 'brak');
  });
});

test('kod: jedno źródło wyboru kotwicy i jedno źródło zdań', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'generator-planu.js'), 'utf8');
  assert.strictEqual(src.split('najblizszyWynik(kandydaci, celKm)').length - 1, 1, 'kandydatów wybiera tylko kotwicaZPoziomu');
  assert.strictEqual(src.split('kotwicaZPoziomu(').length - 1, 3, 'definicja + ściana + tryb kontrolny');
  assert.strictEqual(src.split('poprawimy je po biegu kontrolnym').length - 1, 1);
  assert.strictEqual(src.split("'Cel ocenimy po biegu kontrolnym.'").length - 1, 1);
  assert.ok(/if \(tryb\) w\._kontrolny = tryb; else delete w\._kontrolny;/.test(src), 'pole z zewnątrz jest nadpisywane');
});

test('stary błąd naprawiony przy okazji: dzień oddany przez układ tygodnia jest zwykłym dniem wolnym (bez 0 km i bez tempa „NaN:NaN/km”)', () => {
  let oddanych = 0;
  for (const dystans of ['5k', '10k']) for (const dni of [4, 5, 6]) for (let baza = 10; baza <= 30; baza++) {
    const r = G.ulozZWariantem(we({ dystans, dniWTygodniu: dni, dataStartu: za(22), poziom: { objetoscTygodniowa: baza, wyniki: [{ dystans_km: 10, czas_s: 3000 }] } }));
    if (!r.ok || !r.meta.tempa) continue;
    assert.ok(!/NaN/.test(JSON.stringify(r)), dystans + '/' + dni + '/' + baza);
    r.treningi.filter(t => t.workout_type === 'Odpoczynek').forEach(t => {
      assert.strictEqual(t.target_distance_km, null);
      assert.strictEqual(t.target_pace, null);
    });
    const naTydzien = {};
    r.treningi.forEach(t => { if (t.workout_type !== 'Odpoczynek') naTydzien[t.week_number] = (naTydzien[t.week_number] || 0) + 1; });
    if (Object.keys(naTydzien).some(n => naTydzien[n] < dni && +n < r.meta.tygodnie)) oddanych++;
  }
  assert.ok(oddanych > 0, 'siatka trafia w plany z oddanym dniem');
});
