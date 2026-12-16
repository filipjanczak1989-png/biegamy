// ─────────────────────────────────────────────────────────────────────────────
// 606d-2b (blizna 606g): formularz Generała: blok „Twój poziom” i trzy uwagi z produkcji.
//
// Decyzje Filipa 15.12.2026:
//  • jeden blok „Twój poziom” zamiast pytań dokładanych po kliknięciu: to, co wiemy z biegów, stoi z plakietką „z Twoich biegów”,
//    pytamy tylko o to, czego brakuje (wynik: dystans, czas, „Kiedy go zrobiłeś?”; objętość); „Nie mam wyniku” to wybór, który daje plan;
//  • świeży wynik (do roku) ZAWSZE wygrywa ze starszym niż rok, niezależnie od dystansu; wśród świeżych najbliższy dystansowi celu;
//  • kafelek „km w tygodniu” i zdanie w podsumowaniu pokazują TO SAMO (pierwszy tydzień planu i szczyt, z jednego źródła liczb);
//    gdy pierwszy tydzień jest niższy niż baza, zdanie mówi to wprost;
//  • formularz mówi prawdę o źródle temp (z treningów / z wyniku / z celu / po biegu kontrolnym);
//  • bez długich myślników w tekstach Generała widocznych dla zawodnika;
//  • ściany niezależne od człowieka (dni, data) pokazują się przy polu, od razu po jego zmianie.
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
const SILNIK = fs.readFileSync(path.join(KORZEN, 'js', 'generator-planu.js'), 'utf8').replace(/\r\n/g, '\n');
const TODAY = '2026-12-14';
const idx = G._dzienIdx;
const za = (n) => G._isoZIdx(idx(TODAY) + n * 7);
const DLUGI = '—';

function wytnij(zrodlo, od, doT) {
  const a = zrodlo.indexOf(od), b = zrodlo.indexOf(doT, a + 1);
  assert.ok(a >= 0 && b > a, 'nie znaleziono: ' + od);
  return zrodlo.slice(a, b);
}
const bezKomentarzy = (kod) => kod.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/(^|[^:'"])\/\/[^\n]*/g, '$1');
const OKNO = wytnij(HTML, '<div id="gen-modal"', '<div class="modal-bg" id="modal-bg"');
const REGION = wytnij(HTML, 'let _genDystans = null, _genDni = null', '/* ═══ koniec GENERATOR PLANU');
const tekst = (h) => h.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

/** Stały zegar: poniedziałek 14.12.2026, 10:00 czasu lokalnego. */
class Stala extends Date {
  constructor(...a) { if (a.length === 0) super(2026, 11, 14, 10, 0, 0); else super(...a); }
  static now() { return new Stala().getTime(); }
}

/** Prawdziwy kod formularza ze strony na atrapie dokumentu i bazy. `wiersze` = training_logs zawodnika. */
function swiat(wiersze) {
  const els = {};
  const el = (id, dod) => {
    const kl = new Set();
    return Object.assign({
      id, style: { display: '' }, value: '', textContent: '', innerHTML: '', attrs: {}, disabled: false,
      focus() {}, scrollIntoView() {}, contains() { return false; },
      getAttribute(n) { return Object.prototype.hasOwnProperty.call(this.attrs, n) ? this.attrs[n] : null; },
      querySelectorAll(s) { return id === 'gen-minuty' && s === '.type-pill' ? grupy['#gen-minuty-pigulki .type-pill'] : []; },
      classList: { add: (k) => kl.add(k), remove: (k) => kl.delete(k), has: (k) => kl.has(k), contains: (k) => kl.has(k),
        toggle(k, on) { if (on === undefined) on = !kl.has(k); if (on) kl.add(k); else kl.delete(k); } }
    }, dod || {});
  };
  const pigulki = (prefiks, wartosci, attr, wzor) => wartosci.map((v) => el(prefiks + v, { attrs: { [attr]: wzor ? wzor.replace('X', v) : String(v) } }));
  const KLUCZE = ['5k', '10k', 'half', 'marathon'];
  const grupy = {
    '#gen-dystans .type-pill': pigulki('d-', KLUCZE, 'onclick', "genSelDystans(this,'X')"),
    '#gen-fb-dystans .type-pill': pigulki('fd-', KLUCZE, 'onclick', "genSelFbDystans(this,'X')"),
    '#gen-fb-wiek .type-pill': pigulki('w-', ['miesiac', '3m', '6m', 'rok', 'ponad'], 'data-wiek'),
    '#gen-dni .type-pill': pigulki('dni-', [3, 4, 5, 6], 'data-dni'),
    '#gen-ob-km-szybkie .type-pill': pigulki('km-', [0, 6, 15, 28, 42, 55], 'data-km'),
    '#gen-minuty-pigulki .type-pill': pigulki('min-', [0, 2, 5, 10, 20], 'data-min'),
    '#gen-tyg-pigulki .type-pill': pigulki('tyg-', [8, 12, 16], 'data-tyg')
  };
  const zapisy = [], odczyty = [];
  const lancuch = (tabela) => {
    const l = {};
    ['select', 'eq', 'not', 'gte', 'lte', 'order', 'limit', 'in', 'maybeSingle', 'single'].forEach((m) => { l[m] = () => l; });
    l.insert = (o) => { zapisy.push({ tabela, o }); return l; };
    l.then = (ok) => { odczyty.push(tabela); return Promise.resolve({ data: tabela === 'training_logs' ? (wiersze || []) : null, error: null }).then(ok); };
    return l;
  };
  const win = { GeneratorPlanu: G, isRunType: () => true, BOL: null, PLANVIEW: null,
    escapeHtml: (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    ikonyWTekscie: (b, t) => { b.textContent = t; } };
  win.window = win;
  const ctx = {
    window: win, Date: Stala, console, setTimeout: () => 0, _athleteId: 'zawodnik-testowy',
    document: { getElementById: (id) => els[id] || (els[id] = el(id)), addEventListener() {},
      querySelectorAll: (s) => s.split(',').reduce((w, c) => w.concat(grupy[c.trim()] || []), []) },
    sb: { from: lancuch }, localStorage: { getItem: () => null }, location: { reload() {} },
    potwierdz: async () => true
  };
  const kod = wytnij(HTML, 'var SEKUNDY_DOMYSLNE', '/* NAGROBEK (07.10.2026): tu stała _odswiezLicznikSpolecznosci') + '\n' + REGION + '\n'
    + wytnij(HTML, 'function _silnikToSec(s){', '\n}\n') + '\n}\n'
    + ';globalThis.S = { open: openGenModal, uloz: genUlozPlan, rysuj: _genPoziomRysuj, widok: _genPoziomWidok, zrodlo: _genZrodloTemp, TEKST: _GEN_ZRODLO_TEKST,'
    + ' kotTekst: _genKotwicaZLogowTekst, baza: _genBazaKm, sciany: _genScianyWczesne, selDystans: genSelDystans, selDni: genSelDni, selFbDystans: genSelFbDystans,'
    + ' selWiek: genSelFbWiek, bez: genBezWyniku, popraw: genPoprawKotwice, anuluj: genPoprawKotwiceAnuluj, szczPoz: _genSzczegolyPoziomu, bezPowt: _genBezPowtorki,'
    + ' dane: _genPodsumowanieDane, pokaz: _genPokazWynik, zbierz: _genZbierzPoziom, pobierz: _genPoziomPobierz, obWybierz: genObKmWybierz, minuty: genMinutyWybierz,'
    + ' stan: () => ({ dystans: _genDystans, dni: _genDni, fbDystans: _genFbDystans, wiek: _genFbWiek, bez: _genBezWyniku, poprawka: _genFbTrybPoprawka, logi: _genPoziomLogi, sciana: _genScianaWczesnaKod }),'
    + ' ustawSciane: (k) => { _genScianaWczesnaKod = k; } };';
  vm.runInNewContext(kod, ctx);
  const e = (id) => ctx.document.getElementById(id);
  const widac = (id) => e(id).style.display !== 'none';
  return { S: ctx.S, e, widac, grupy, zapisy, odczyty, win };
}
const log = (dniTemu, km, czas) => ({ logged_at: new Date(2026, 11, 14 - dniTemu, 8, 0, 0).toISOString(), distance_km: km, duration: czas, training_type: 'Bieg spokojny' });
/** Otwiera formularz i czeka, aż biegi się wczytają. */
async function otwarty(wiersze) {
  const s = swiat(wiersze);
  s.S.open();
  await s.S.pobierz();
  s.S.rysuj();
  return s;
}
function wypelnij(s, o) {
  const d = o.dystans || '10k';
  s.S.selDystans(s.grupy['#gen-dystans .type-pill'][['5k', '10k', 'half', 'marathon'].indexOf(d)], d);
  s.S.selDni(s.grupy['#gen-dni .type-pill'][(o.dni || 4) - 3], o.dni || 4);
  s.e('gen-date-input').value = o.data || za(13);
}

/* ═══ SILNIK: świeży wynik przed starszym niż rok ═══ */
test('kotwica: świeży wynik (do roku) wygrywa ze starszym niż rok, niezależnie od dystansu', async (t) => {
  const K = G._kotwicaZPoziomu;
  const stary = { dystans_km: 42.195, czas_s: 14400, wiek: 'ponad' };
  await t.test('stary maraton przegrywa ze świeżą piątką także przy celu maraton', () => {
    for (const wiek of ['miesiac', '3m', '6m', 'rok']) {
      const swiezy = { dystans_km: 5, czas_s: 1500, wiek };
      assert.strictEqual(K({ wyniki: [stary, swiezy] }, 42.195, TODAY), swiezy, wiek);
      assert.strictEqual(K({ wyniki: [swiezy, stary] }, 42.195, TODAY), swiezy, 'kolejność na liście nie ma znaczenia');
    }
  });
  await t.test('wśród świeżych: najbliższy dystansowi celu, jak dotąd', () => {
    const a = { dystans_km: 5, czas_s: 1500, wiek: 'miesiac' }, b = { dystans_km: 21.0975, czas_s: 6600, wiek: 'rok' };
    assert.strictEqual(K({ wyniki: [a, b, stary] }, 42.195, TODAY), b);
    assert.strictEqual(K({ wyniki: [a, b, stary] }, 5, TODAY), a);
  });
  await t.test('stary decyduje tylko wtedy, gdy świeżego nie ma (i wtedy też najbliższy celowi)', () => {
    const stary10 = { dystans_km: 10, czas_s: 3000, wiek: 'ponad' };
    assert.strictEqual(K({ wyniki: [stary, stary10] }, 42.195, TODAY), stary);
    assert.strictEqual(K({ wyniki: [stary, stary10] }, 10, TODAY), stary10);
  });
  await t.test('wiek z daty biegu: 365 dni to jeszcze „do roku”, 366 już nie', () => {
    const dzien = (n) => G._isoZIdx(idx(TODAY) - n);
    const s365 = { dystans_km: 5, czas_s: 1500, data: dzien(365) }, s366 = { dystans_km: 5, czas_s: 1500, data: dzien(366) }, m = { dystans_km: 42.195, czas_s: 14400, data: dzien(400) };
    assert.strictEqual(K({ wyniki: [m, s365] }, 42.195, TODAY), s365);
    assert.strictEqual(K({ wyniki: [m, s366] }, 42.195, TODAY), m, 'oba starsze niż rok: wraca reguła najbliższego dystansu');
  });
  await t.test('wynik bez wieku i bez daty liczy się jak świeży (stare wywołania bez zmian)', () => {
    const bez = { dystans_km: 5, czas_s: 1500 };
    assert.strictEqual(K({ wyniki: [stary, bez] }, 42.195, TODAY), bez);
    assert.strictEqual(K({ wynik: bez }, 10, TODAY), bez);
    assert.strictEqual(K({ wyniki: [] }, 10, TODAY), null);
    assert.strictEqual(K(null, 10, TODAY), null);
  });
  await t.test('plan: przy świeżej piątce i starym maratonie tempa idą z piątki, bez trybu kontrolnego', () => {
    const r = G.ulozZWariantem({ dystans: 'marathon', dniWTygodniu: 5, dataStartu: za(20), today: TODAY, celCzasowy: null,
      poziom: { objetoscTygodniowa: 55, wyniki: [{ dystans_km: 42.195, czas_s: 14400, wiek: 'ponad' }, { dystans_km: 5, czas_s: 1500, wiek: '3m' }] } });
    assert.ok(r.ok, JSON.stringify(r.sciana));
    assert.strictEqual(r.meta.kotwica.dystans_km, 5);
    assert.strictEqual(r.meta.kotwica_wiek, '3m');
    assert.strictEqual(r.meta.kontrolny, null);
    assert.strictEqual(r.meta.biegKontrolny, null);
  });
  await t.test('plan i tryb: wiek liczony z DATY biegu (dziennik) działa tak samo jak pigułka', () => {
    const dzien = (n) => G._isoZIdx(idx(TODAY) - n);
    const w = { dystans: 'marathon', dniWTygodniu: 5, dataStartu: za(20), today: TODAY, celCzasowy: null,
      poziom: { objetoscTygodniowa: 55, wyniki: [{ dystans_km: 42.195, czas_s: 14400, data: dzien(400) }, { dystans_km: 5, czas_s: 1500, data: dzien(100) }] } };
    assert.strictEqual(G._trybKontrolny(w), null, 'świeża piątka z dziennika: bez trybu kontrolnego');
    const r = G.ulozZWariantem(w);
    assert.ok(r.ok, JSON.stringify(r.sciana));
    assert.strictEqual(r.meta.kotwica.dystans_km, 5);
    assert.strictEqual(r.meta.kotwica_wiek, '6m');
    assert.strictEqual(r.meta.kontrolny, null);
  });
  await t.test('plan: sam stary wynik dalej daje bieg kontrolny (606f bez zmian)', () => {
    const r = G.ulozZWariantem({ dystans: 'marathon', dniWTygodniu: 5, dataStartu: za(20), today: TODAY, celCzasowy: null,
      poziom: { objetoscTygodniowa: 55, wyniki: [{ dystans_km: 42.195, czas_s: 14400, wiek: 'ponad' }] } });
    assert.ok(r.ok, JSON.stringify(r.sciana));
    assert.strictEqual(r.meta.kontrolny, 'ponad');
    assert.ok(r.meta.biegKontrolny);
  });
});

/* ═══ SILNIK: kafelek i zdanie z jednego źródła ═══ */
const SIATKA = [];
for (const dystans of ['5k', '10k', 'half', 'marathon']) for (const dni of [3, 4, 5, 6]) for (const baza of [12, 25, 40, 50, 70, 100]) for (const tyg of [10, 16, 24]) {
  SIATKA.push({ dystans, dniWTygodniu: dni, dataStartu: za(tyg), today: TODAY, celCzasowy: null, poziom: { objetoscTygodniowa: baza, wyniki: [{ dystans_km: 10, czas_s: 3000, wiek: 'miesiac' }] } });
}
const PLANY = SIATKA.map((w) => ({ w, r: G.ulozZWariantem(w) })).filter((x) => x.r.ok && x.r.meta.objetosc);

test('zdanie o objętości: cztery kształty, wprost o pierwszym tygodniu niższym niż baza', () => {
  const Z = G._zdanieObjetosci;
  assert.strictEqual(Z({ baza: 55, start: 50, szczyt: 61 }, 5, false), 'Zaczynamy od 50 km w tygodniu, trochę mniej niż biegasz teraz, żeby wejść w plan spokojnie. Szczyt 61 km.');
  assert.strictEqual(Z({ baza: 30, start: 30, szczyt: 42 }, 4, false), 'Zaczynamy od 30 km w tygodniu. Szczyt 42 km, co czwarty tydzień lżejszy.');
  assert.strictEqual(Z({ baza: 30, start: 30, szczyt: 30 }, 4, false), 'Plan trzyma 30 km w tygodniu, co czwarty tydzień lżejszy.');
  assert.strictEqual(Z({ baza: 100, start: 60, szczyt: 72 }, 3, false), 'Zaczynamy od 60 km w tygodniu, szczyt 72 km. To mniej niż biegasz teraz, bo na 3 dni biegania więcej się nie rozłoży.');
  assert.strictEqual(Z({ baza: 100, start: 70, szczyt: 70 }, 3, false), 'Plan trzyma 70 km w tygodniu. To mniej niż biegasz teraz, bo na 3 dni biegania więcej się nie rozłoży.');
  assert.strictEqual(Z({ baza: 50, start: 30, szczyt: 55 }, 4, false), 'Zaczynamy od 30 km w tygodniu, mniej niż biegasz teraz, żeby wejść w plan spokojnie. Szczyt 55 km.', 'duża różnica to już nie „trochę”');
  assert.strictEqual(Z({ baza: 50, start: 40, szczyt: 55 }, 4, false).includes('trochę mniej'), true, 'granica „trochę”: 80 % bazy');
  assert.strictEqual(Z({ baza: 50, start: 30, szczyt: 55 }, 4, true), 'Zaczynamy od 30 km w tygodniu, mniej niż biegasz teraz. Szczyt 55 km.', 'przy bólu powód podaje ostrzeżenie o bólu, nie to zdanie');
  assert.strictEqual(Z({ baza: 50, start: 45, szczyt: 50 }, 4, false), 'Zaczynamy od 45 km w tygodniu, trochę mniej niż biegasz teraz, żeby wejść w plan spokojnie. Szczyt 50 km.', 'szczyt równy bazie to nie sufit');
  assert.strictEqual(Z({ baza: 30, start: 30, szczyt: 31 }, 4, false), 'Zaczynamy od 30 km w tygodniu. Szczyt 31 km, co czwarty tydzień lżejszy.', 'wzrost o 1 km to też wzrost');
  assert.strictEqual(Z(null, 4, false), '');
});

test('liczby objętości: pierwszy tydzień z kilometrami i szczyt z tego, co plan naprawdę zadaje', () => {
  const L = G._liczbyObjetosci;
  assert.deepStrictEqual(L({ obecna: 40.4 }, [36.2, 44.6, 51.5, 40]), { baza: 40, start: 36, szczyt: 52 });
  assert.deepStrictEqual(L({ obecna: 40 }, [0, 22, 30]), { baza: 40, start: 22, szczyt: 30 }, 'tydzień bez biegania nie jest początkiem');
  assert.strictEqual(L({ obecna: 40 }, [0, 0]), null);
  assert.strictEqual(L({ obecna: 40 }, []), null);
});

test('ZGODNOŚĆ: kafelek i zdanie pokazują te same liczby na całej siatce planów (także 6 dni)', () => {
  assert.ok(PLANY.length >= 150, 'siatka ma z czego liczyć: ' + PLANY.length);
  const s = swiat();
  let ponizej = 0, szesc = 0;
  for (const { w, r } of PLANY) {
    const o = r.meta.objetosc, opis = JSON.stringify([w.dystans, w.dniWTygodniu, w.poziom.objetoscTygodniowa, w.dataStartu]);
    const fakt = r.meta.objetosciFaktyczne.filter((x) => x > 0);
    assert.strictEqual(o.start, Math.round(fakt[0]), 'start = pierwszy tydzień planu ' + opis);
    assert.strictEqual(o.szczyt, Math.round(Math.max(...fakt)), 'szczyt = najwyższy tydzień planu ' + opis);
    assert.strictEqual(o.baza, Math.round(w.poziom.objetoscTygodniowa));
    assert.strictEqual(r.plan.input_target_volume_km, o.szczyt, 'ten sam szczyt idzie do bazy');
    const zdanie = G._zdanieObjetosci(o, w.dniWTygodniu, false);
    assert.ok(r.plan.ai_summary.includes(zdanie), 'podsumowanie niesie zdanie z tych samych liczb ' + opis + ': ' + r.plan.ai_summary);
    const d = s.S.dane(r);
    assert.strictEqual(d.kmStart, o.start, 'kafelek: start ' + opis);
    assert.strictEqual(d.kmSzczyt, o.szczyt, 'kafelek: szczyt ' + opis);
    const liczbyZdania = (zdanie.match(/\d+(?= km)/g) || []).map(Number);
    assert.ok(liczbyZdania.includes(d.kmStart), 'liczba z kafelka (start) stoi w zdaniu ' + opis);
    if (d.kmSzczyt !== d.kmStart) assert.ok(liczbyZdania.includes(d.kmSzczyt), 'liczba z kafelka (szczyt) stoi w zdaniu ' + opis);
    if (o.start < o.baza) { ponizej++; assert.match(zdanie, /mniej niż biegasz teraz/, 'pierwszy tydzień niższy niż baza: zdanie mówi to wprost ' + opis); }
    else assert.doesNotMatch(zdanie, /mniej niż biegasz teraz/);
    if (w.dniWTygodniu === 6) szesc++;
    assert.doesNotMatch(r.plan.ai_summary, /Objętość (rośnie|schodzi|trzyma)/, 'stare zdanie liczone z bazy zniknęło');
  }
  assert.ok(ponizej > 0, 'siatka zawiera plany z pierwszym tygodniem poniżej bazy');
  assert.ok(szesc > 0, 'siatka zawiera plany na 6 dni');
});

test('kafelek bez meta.objetosc (stary wynik w pamięci) liczy jak dotąd; Pierwszy plan nie ma kilometrów', () => {
  const s = swiat();
  assert.deepStrictEqual([s.S.dane({ meta: { objetosciTygodni: [30.4, 41.6, 38] }, treningi: [] }).kmStart, s.S.dane({ meta: { objetosciTygodni: [30.4, 41.6, 38] }, treningi: [] }).kmSzczyt], [30, 42]);
  const pp = G.ulozZWariantem({ dystans: '5k', dniWTygodniu: 3, dataStartu: za(12), today: TODAY, celCzasowy: null, poziom: { objetoscTygodniowa: 0 }, minutCiaglego: 0 });
  assert.ok(pp.ok);
  assert.strictEqual(pp.meta.objetosc == null, true);
  assert.strictEqual(s.S.dane(pp).kmStart, null);
});

/* ═══ BEZ DŁUGICH MYŚLNIKÓW ═══ */
test('teksty Generała dla zawodnika nie mają długich myślników: silnik (kod bez komentarzy)', () => {
  const kod = bezKomentarzy(SILNIK.slice(0, SILNIK.indexOf('function runSelfTest()')));
  const trafienia = kod.split('\n').filter((l) => l.includes(DLUGI));
  assert.deepStrictEqual(trafienia, [], 'długi myślnik w tekście silnika');
});

test('teksty Generała dla zawodnika nie mają długich myślników: plany, odmowy, warianty i ocena planu z prawdziwego silnika', () => {
  const teksty = [];
  const zbierz = (r) => {
    if (!r) return;
    if (!r.ok) { teksty.push(r.sciana.komunikat, r.sciana.nastepnyKrok); return; }
    teksty.push(r.plan.ai_summary, r.plan.ai_warnings, (r.meta.zalozenia || []).join(' '), r.wariant && r.wariant.komunikat, r.wariant && r.wariant.dalej, r.startOdroczony && r.startOdroczony.komunikat);
    r.treningi.concat(r.tydzienZero || []).forEach((t) => teksty.push(t.title, t.description));
  };
  PLANY.forEach((x) => zbierz(x.r));
  for (const dystans of ['5k', '10k', 'half', 'marathon']) for (const dni of [3, 4, 6]) for (const baza of [0, 5, 8, 12, 20, 45]) for (const tyg of [1, 3, 6, 12, 60, 120]) {
    for (const poziom of [{ objetoscTygodniowa: baza, bezWyniku: true }, { objetoscTygodniowa: baza, wyniki: [{ dystans_km: 10, czas_s: 3000, wiek: 'ponad' }] }, { objetoscTygodniowa: baza, wyniki: [{ dystans_km: 5, czas_s: 1500, wiek: '6m' }] }, { objetoscTygodniowa: baza }]) {
      for (const cel of [null, 1200, 30000]) for (const bol of [null, { poziom: 2, opis: 'ból kolana' }]) {
        zbierz(G.ulozZWariantem({ dystans, dniWTygodniu: dni, dataStartu: G._isoZIdx(idx(TODAY) + tyg * 7 - 2), today: TODAY, celCzasowy: cel, poziom, minutCiaglego: 0, bol }));
      }
    }
  }
  zbierz(G.ulozZWariantem({ dystans: 'x', dniWTygodniu: 4, dataStartu: za(10), today: TODAY, poziom: { objetoscTygodniowa: 30 } }));
  zbierz(G.ulozZWariantem({ dystans: '10k', dniWTygodniu: 9, dataStartu: za(10), today: TODAY, poziom: { objetoscTygodniowa: 30 } }));
  zbierz(G.ulozZWariantem({ dystans: '10k', dniWTygodniu: 4, dataStartu: za(10), today: TODAY, poziom: {} }));
  zbierz(G.ulozZWariantem({ dystans: '10k', dniWTygodniu: 4, dataStartu: za(10), today: TODAY, celCzasowy: 100, poziom: { objetoscTygodniowa: 30, wyniki: [{ dystans_km: 10, czas_s: 3000 }] } }));
  for (const [dyst, sek] of [['5k', 100], ['5k', 20000], ['marathon', 3000], ['marathon', 90000]]) { const x = G.sanityCzasu(dyst, sek, 'wynik'); if (x) teksty.push(x.komunikat); }
  const tyg = (plan, zrobione, jp, jz) => ({ planKm: plan, wykonaneKm: zrobione, jednostekPlan: jp, jednostekZrobionych: jz });
  for (const dane of [
    { today: TODAY, ostatniLog: G._isoZIdx(idx(TODAY) - 40), bazaPlanu: 40, bazaPierwotna: 40, tygodnie: [tyg(40, 0, 4, 0), tyg(40, 0, 4, 0)] },
    { today: TODAY, ostatniLog: G._isoZIdx(idx(TODAY) - 16), bazaPlanu: 40, bazaPierwotna: 40, tygodnie: [tyg(40, 0, 4, 0), tyg(40, 0, 4, 0)] },
    { today: TODAY, ostatniLog: TODAY, bazaPlanu: 40, bazaPierwotna: 40, tygodnie: [tyg(40, 26, 4, 4), tyg(40, 27, 4, 4)] },
    { today: TODAY, ostatniLog: TODAY, bazaPlanu: 40, bazaPierwotna: 40, tygodnie: [tyg(40, 15, 4, 2), tyg(40, 14, 4, 1)] },
    { today: TODAY, ostatniLog: TODAY, bazaPlanu: 32, bazaPierwotna: 40, wObnizce: true, tygodnie: [tyg(32, 33, 4, 4), tyg(32, 34, 4, 4)] },
    { today: TODAY, ostatniLog: TODAY, bazaPlanu: 40, bazaPierwotna: 40, tygodnie: [tyg(40, 55, 4, 5), tyg(40, 56, 4, 5)] }
  ]) { const o = G.oceniAdaptacje(dane); teksty.push(o && o.komunikat); }
  const pelne = teksty.filter((x) => typeof x === 'string' && x);
  assert.ok(pelne.length > 20000, 'jest co sprawdzać: ' + pelne.length);
  const zle = [...new Set(pelne.filter((x) => x.includes(DLUGI)))];
  assert.deepStrictEqual(zle.slice(0, 5), [], 'długi myślnik w tekście dla zawodnika');
});

test('teksty Generała dla zawodnika nie mają długich myślników: okno formularza i kod ekranu (bez komentarzy)', () => {
  assert.strictEqual(tekst(OKNO).includes(DLUGI), false, 'długi myślnik w tekście okna „Ułóż plan”');
  assert.strictEqual(OKNO.replace(/<!--[\s\S]*?-->/g, '').includes(DLUGI), false, 'także w atrybutach (placeholder, title)');
  const trafienia = bezKomentarzy(REGION).split('\n').filter((l) => l.includes(DLUGI));
  assert.deepStrictEqual(trafienia, [], 'długi myślnik w tekście ekranu Generała');
  assert.ok(bezKomentarzy(REGION).length > 20000 && /_genBlad\('Wybierz dystans\.'\)/.test(bezKomentarzy(REGION)), 'odcinanie komentarzy nie zjadło kodu');
});

/* ═══ FORMULARZ: znaczniki ═══ */
test('znaczniki: jeden blok „Twój poziom”, pięć pigułek wieku o kluczach silnika, jedno pole objętości, miejsca na ściany przy polach', () => {
  const blok = wytnij(OKNO, '<div id="gen-poziom"', '<div id="gen-blad"');
  assert.match(tekst(blok), /Twój poziom/);
  for (const id of ['gen-poziom', 'gen-poz-stan', 'gen-poz-zlogow', 'gen-poz-zlogow-tekst', 'gen-fallback', 'gen-fb-wiek', 'gen-fb-brak', 'gen-fb-zostaw', 'gen-poz-bez', 'gen-fb-blad',
    'gen-poz-km-zlogow', 'gen-poz-km-tekst', 'gen-objetosc', 'gen-ob-km', 'gen-minuty', 'gen-zrodlo-temp', 'gen-sciana-start', 'gen-sciana-dni']) {
    assert.strictEqual(OKNO.split('id="' + id + '"').length - 1, 1, 'element ' + id);
  }
  for (const id of ['gen-fallback', 'gen-objetosc', 'gen-minuty', 'gen-fb-blad', 'gen-zrodlo-temp']) assert.ok(blok.includes('id="' + id + '"'), id + ' leży w bloku „Twój poziom”');
  const wiek = [...blok.matchAll(/data-wiek="([^"]+)" onclick="genSelFbWiek\(this\)">([^<]+)</g)].map((m) => [m[1], m[2]]);
  assert.deepStrictEqual(wiek, [['miesiac', 'do miesiąca'], ['3m', 'do 3 mies.'], ['6m', 'do pół roku'], ['rok', 'do roku'], ['ponad', 'ponad rok']]);
  assert.deepStrictEqual(wiek.map((w) => w[0]).sort(), Object.keys(G.ZAPAS_WIEK).sort(), 'klucze pigułek = klucze zapasu w silniku');
  assert.match(tekst(blok), /Kiedy go zrobiłeś\?/);
  assert.strictEqual((blok.match(/z Twoich biegów<\/span>/g) || []).length, 2, 'plakietka przy wyniku i przy objętości');
  assert.ok(OKNO.indexOf('id="gen-sciana-start"') > OKNO.indexOf('id="gen-date-input"') && OKNO.indexOf('id="gen-sciana-start"') < OKNO.indexOf('id="gen-dystans"'), 'ściana daty stoi w bloku „Twój start”');
  assert.ok(OKNO.indexOf('id="gen-sciana-dni"') > OKNO.indexOf('id="gen-dni"') && OKNO.indexOf('id="gen-sciana-dni"') < OKNO.indexOf('id="gen-poziom"'), 'ściana dni stoi pod wyborem dni');
  assert.strictEqual(/id="gen-fb-km"/.test(OKNO), false);
});

test('uwaga 2: okno nie obiecuje już z góry „tempa z Twoich treningów”; źródło podaje jedno zdanie liczone z formularza', () => {
  const t = tekst(OKNO);
  assert.doesNotMatch(t, /nie musisz nic podawać/);
  assert.strictEqual((t.match(/z Twoich treningów/g) || []).length, 0, 'stały tekst okna nie wskazuje źródła temp');
  assert.match(t, /Zostaw puste, jeśli nie masz celu na czas\./);
  const s = swiat();
  assert.deepStrictEqual(Object.keys(s.S.TEKST).sort(), ['cel', 'kontrolny', 'pierwszy', 'treningi', 'wynik']);
  assert.strictEqual(s.S.TEKST.treningi, 'Tempa policzymy z Twoich treningów.');
  assert.strictEqual(s.S.TEKST.wynik, 'Tempa policzymy z Twojego wyniku.');
  assert.strictEqual(s.S.TEKST.cel, 'Tempa policzymy z Twojego celu.');
  assert.strictEqual(s.S.TEKST.kontrolny, 'Tempa policzymy po biegu kontrolnym w 1. tygodniu.');
});

/* ═══ FORMULARZ: logika widoku (bez dokumentu) ═══ */
const ZLOGAMI = { wyniki: [{ dystans_km: 10, czas_s: 3000, data: '2026-11-20' }], objetoscTygodniowa: 32 };
const PUSTE = { wyniki: [], objetoscTygodniowa: null };
const st = (o) => Object.assign({ logi: PUSTE, poprawka: false, bezWyniku: false, wiek: null, bazaKm: null, progKm: 10, maCel: false, maCzas: false }, o);

test('widok bloku: pytamy tylko o to, czego brakuje', async (t) => {
  const s = swiat(), W = s.S.widok;
  await t.test('biegi jeszcze się czytają: nic poza komunikatem', () => {
    assert.deepStrictEqual(JSON.parse(JSON.stringify(W(st({ logi: null })))), { czeka: true, zLogow: false, pola: false, bez: false, brakLink: false, zostawLink: false, kmZLogow: false, kmPytanie: false, minuty: false });
  });
  await t.test('wynik i objętość z biegów: zero pytań, dwie plakietki', () => {
    const w = W(st({ logi: ZLOGAMI, bazaKm: 32 }));
    assert.deepStrictEqual([w.zLogow, w.pola, w.bez, w.kmZLogow, w.kmPytanie, w.minuty], [true, false, false, true, false, false]);
  });
  await t.test('konto bez biegów: pytania o wynik i objętość od razu, z wyborem „Nie mam wyniku”', () => {
    const w = W(st({}));
    assert.deepStrictEqual([w.zLogow, w.pola, w.brakLink, w.zostawLink, w.kmZLogow, w.kmPytanie], [false, true, true, false, false, true]);
  });
  await t.test('„Nie mam wyniku”: pola wyniku znikają, zostaje jedno zdanie i objętość', () => {
    const w = W(st({ bezWyniku: true }));
    assert.deepStrictEqual([w.pola, w.bez, w.kmPytanie], [false, true, true]);
    assert.strictEqual(W(st({ logi: ZLOGAMI, bezWyniku: true })).bez, false, 'wynik jest w biegach: zdanie „Nie masz wyniku” byłoby nieprawdą');
    const obie = W(st({ poprawka: true, bezWyniku: true }));
    assert.deepStrictEqual([obie.pola, obie.bez], [true, false], 'pola wyniku i „Nie masz wyniku” nigdy naraz');
  });
  await t.test('wynik w biegach, objętości brak (biegi starsze niż 4 tygodnie): pytamy tylko o objętość', () => {
    const w = W(st({ logi: { wyniki: ZLOGAMI.wyniki, objetoscTygodniowa: null } }));
    assert.deepStrictEqual([w.zLogow, w.pola, w.kmZLogow, w.kmPytanie], [true, false, false, true]);
  });
  await t.test('poprawka wyniku z biegów: pola wyniku z wyjściem „Zostaw wynik z moich biegów”, bez „Nie mam wyniku”', () => {
    const w = W(st({ logi: ZLOGAMI, poprawka: true, bazaKm: 32 }));
    assert.deepStrictEqual([w.zLogow, w.pola, w.brakLink, w.zostawLink, w.bez], [false, true, false, true, false]);
  });
  await t.test('pytanie o minuty tylko przy znanej bazie poniżej progu Pierwszego planu', () => {
    assert.strictEqual(W(st({ bazaKm: null })).minuty, false);
    assert.strictEqual(W(st({ bazaKm: 0 })).minuty, true);
    assert.strictEqual(W(st({ bazaKm: 9.9 })).minuty, true);
    assert.strictEqual(W(st({ bazaKm: 10 })).minuty, false);
    assert.strictEqual(G.PIERWSZY_PLAN.PROG_KM, 10);
  });
});

test('źródło temp: zdanie mówi to, co naprawdę zrobi silnik', async (t) => {
  const s = swiat(), Z = s.S.zrodlo;
  await t.test('biegi w dzienniku, bez celu: z treningów', () => assert.strictEqual(Z(st({ logi: ZLOGAMI, bazaKm: 32 })), 'treningi'));
  await t.test('biegi w dzienniku i cel: z celu', () => assert.strictEqual(Z(st({ logi: ZLOGAMI, bazaKm: 32, maCel: true })), 'cel'));
  await t.test('konto bez biegów i bez odpowiedzi: żadnej obietnicy', () => assert.strictEqual(Z(st({})), null));
  await t.test('konto bez biegów, podany wynik: z wyniku', () => assert.strictEqual(Z(st({ bazaKm: 30, maCzas: true, wiek: '3m' })), 'wynik'));
  await t.test('podany wynik i cel: z celu', () => assert.strictEqual(Z(st({ bazaKm: 30, maCzas: true, wiek: '3m', maCel: true })), 'cel'));
  await t.test('wynik sprzed ponad roku i cel: tempa z wyniku (cel czeka na bieg kontrolny)', () => assert.strictEqual(Z(st({ bazaKm: 30, maCzas: true, wiek: 'ponad', maCel: true })), 'wynik'));
  await t.test('„Nie mam wyniku”: po biegu kontrolnym, także z celem', () => {
    assert.strictEqual(Z(st({ bazaKm: 30, bezWyniku: true })), 'kontrolny');
    assert.strictEqual(Z(st({ bazaKm: 30, bezWyniku: true, maCel: true })), 'kontrolny');
    assert.strictEqual(Z(st({ bezWyniku: true })), 'kontrolny', 'objętość jeszcze nieznana');
  });
  await t.test('baza poniżej progu: Pierwszy plan, bez temp, niezależnie od reszty', () => {
    assert.strictEqual(Z(st({ bazaKm: 5, bezWyniku: true })), 'pierwszy');
    assert.strictEqual(Z(st({ logi: { wyniki: ZLOGAMI.wyniki, objetoscTygodniowa: 6 }, bazaKm: 6, maCel: true })), 'pierwszy');
  });
  await t.test('poprawka wyniku z biegów: dopóki nie ma czasu, żadnej obietnicy; z czasem z wyniku', () => {
    assert.strictEqual(Z(st({ logi: ZLOGAMI, bazaKm: 32, poprawka: true })), null);
    assert.strictEqual(Z(st({ logi: ZLOGAMI, bazaKm: 32, poprawka: true, maCzas: true })), 'wynik');
  });
  await t.test('zdanie zgadza się z silnikiem na prawdziwych planach', () => {
    const baza = { dystans: '10k', dniWTygodniu: 4, dataStartu: za(13), today: TODAY };
    const zTreningow = G.ulozZWariantem(Object.assign({}, baza, { celCzasowy: null, poziom: { objetoscTygodniowa: 32, wyniki: ZLOGAMI.wyniki } }));
    assert.match(zTreningow.plan.ai_summary, /Tempa liczone z Twojego biegu na 10 km/);
    const zCelu = G.ulozZWariantem(Object.assign({}, baza, { celCzasowy: 2950, poziom: { objetoscTygodniowa: 32, wyniki: ZLOGAMI.wyniki } }));
    assert.strictEqual(zCelu.meta.tempaZCelu, true);
    const kontrolny = G.ulozZWariantem(Object.assign({}, baza, { celCzasowy: 2950, poziom: { objetoscTygodniowa: 30, bezWyniku: true } }));
    assert.strictEqual(kontrolny.meta.bezTemp, true); assert.strictEqual(kontrolny.meta.tempaZCelu, false);
    const stary = G.ulozZWariantem(Object.assign({}, baza, { celCzasowy: 2950, poziom: { objetoscTygodniowa: 30, wyniki: [{ dystans_km: 10, czas_s: 3000, wiek: 'ponad' }] } }));
    assert.strictEqual(stary.meta.tempaZCelu, false); assert.ok(stary.meta.kotwica);
    const pierwszy = G.ulozZWariantem(Object.assign({}, baza, { celCzasowy: null, minutCiaglego: 0, poziom: { objetoscTygodniowa: 5, bezWyniku: true } }));
    assert.strictEqual(pierwszy.wariant.kod, 'PIERWSZY_PLAN'); assert.strictEqual(pierwszy.meta.tempa == null, true);
  });
});

test('baza z biegów ma pierwszeństwo przed polem; pole przyjmuje przecinek i zero, a puste to brak odpowiedzi', () => {
  const s = swiat(), B = s.S.baza;
  assert.strictEqual(B({ objetoscTygodniowa: 32.5 }, '10'), 32.5);
  assert.strictEqual(B(PUSTE, '25'), 25);
  assert.strictEqual(B(PUSTE, '12,5'), 12.5);
  assert.strictEqual(B(null, '0'), 0);
  for (const brak of ['', '  ', 'abc', '-3', null, undefined]) assert.strictEqual(B(PUSTE, brak), null, JSON.stringify(brak));
});

test('wynik z biegów pokazuje ten bieg, który wybierze silnik dla dystansu celu', () => {
  const s = swiat(), T = s.S.kotTekst;
  const logi = { wyniki: [{ dystans_km: 5, czas_s: 1500, data: '2026-12-01' }, { dystans_km: 21.1, czas_s: 6600, data: '2026-10-01' }] };
  assert.strictEqual(T(logi, '5k', TODAY), 'Wynik: 5 km po 5:00/km');
  assert.strictEqual(T(logi, 'marathon', TODAY), 'Wynik: 21,1 km po 5:13/km');
  assert.strictEqual(T(logi, null, TODAY), 'Wynik: mamy Twoje biegi z ostatniego roku', 'bez dystansu celu nie zgadujemy, który bieg');
  assert.strictEqual(T(PUSTE, '5k', TODAY), '');
  assert.strictEqual(T(null, '5k', TODAY), '');
});

/* ═══ FORMULARZ: zachowanie na atrapie dokumentu ═══ */
test('otwarcie okna czyta biegi raz i od razu pokazuje, co wiemy (konto z biegami)', async () => {
  const s = swiat([log(3, 10, '50:00'), log(10, 12, '1:06:00'), log(17, 10, '52:00'), log(24, 12, '1:08:00'), log(200, 21.1, '1:50:00')]);
  s.S.open();
  assert.strictEqual(s.widac('gen-poz-stan'), true, 'do czasu odczytu: „Sprawdzam Twoje biegi…”');
  assert.strictEqual(s.e('gen-poz-stan').textContent, 'Sprawdzam Twoje biegi…');
  assert.strictEqual(s.widac('gen-fallback'), false);
  await s.S.pobierz(); await Promise.resolve();
  assert.strictEqual(s.odczyty.filter((x) => x === 'training_logs').length, 1, 'jeden odczyt dziennika');
  assert.deepStrictEqual(['gen-poz-stan', 'gen-poz-zlogow', 'gen-fallback', 'gen-poz-bez', 'gen-poz-km-zlogow', 'gen-objetosc', 'gen-minuty'].map(s.widac), [false, true, false, false, true, false, false]);
  assert.strictEqual(s.e('gen-poz-km-tekst').textContent, 'Biegasz ok. 11 km w tygodniu');
  assert.strictEqual(s.e('gen-poz-zlogow-tekst').textContent, 'Wynik: mamy Twoje biegi z ostatniego roku');
  s.S.selDystans(s.grupy['#gen-dystans .type-pill'][1], '10k');
  assert.strictEqual(s.e('gen-poz-zlogow-tekst').textContent, 'Wynik: 10 km po 5:00/km');
});

test('kandydaci z dziennika niosą datę biegu (z niej silnik liczy wiek i zapas)', async () => {
  const s = swiat([log(3, 10, '50:00'), log(200, 21.1, '1:50:00')]);
  const p = await s.S.zbierz();
  const wyniki = JSON.parse(JSON.stringify(p.wyniki)).sort((a, b) => a.dystans_km - b.dystans_km);
  assert.deepStrictEqual(wyniki, [{ dystans_km: 10, czas_s: 3000, data: '2026-12-11' }, { dystans_km: 21.1, czas_s: 6600, data: '2026-05-28' }]);
  assert.strictEqual(G._wiekWyniku(wyniki[0], TODAY), 'miesiac');
  assert.strictEqual(G._wiekWyniku(wyniki[1], TODAY), 'rok');
});

test('konto bez biegów: pytania o wynik i objętość widać od razu; dystans wyniku = dystans celu', async () => {
  const s = await otwarty([]);
  assert.deepStrictEqual(['gen-poz-stan', 'gen-poz-zlogow', 'gen-fallback', 'gen-fb-brak', 'gen-fb-zostaw', 'gen-poz-bez', 'gen-poz-km-zlogow', 'gen-objetosc'].map(s.widac), [false, false, true, true, false, false, false, true]);
  assert.strictEqual(s.widac('gen-zrodlo-temp'), false, 'bez odpowiedzi nie obiecujemy źródła temp');
  assert.strictEqual(s.S.stan().fbDystans, null);
  s.S.selDystans(s.grupy['#gen-dystans .type-pill'][2], 'half');
  assert.strictEqual(s.S.stan().fbDystans, 'half');
  assert.deepStrictEqual(s.grupy['#gen-fb-dystans .type-pill'].map((b) => b.classList.has('on')), [false, false, true, false]);
  s.S.selDystans(s.grupy['#gen-dystans .type-pill'][0], '5k');
  assert.strictEqual(s.S.stan().fbDystans, 'half', 'raz ustawiony (albo kliknięty) dystans wyniku nie skacze za dystansem celu');
});

test('„Nie mam wyniku” i powrót; pigułka wieku przyjmuje tylko klucze silnika; zdanie o źródle temp idzie za odpowiedziami', async () => {
  const s = await otwarty([]);
  s.S.bez(true);
  assert.deepStrictEqual(['gen-fallback', 'gen-poz-bez', 'gen-objetosc'].map(s.widac), [false, true, true]);
  assert.strictEqual(s.e('gen-zrodlo-temp').textContent, 'Tempa policzymy po biegu kontrolnym w 1. tygodniu.');
  s.S.obWybierz(s.grupy['#gen-ob-km-szybkie .type-pill'][1]);
  assert.strictEqual(s.e('gen-ob-km').value, '6');
  assert.strictEqual(s.e('gen-zrodlo-temp').textContent, 'Zaczniemy od Pierwszego planu: marsz i bieg, bez temp.');
  assert.strictEqual(s.widac('gen-minuty'), true, 'mała baza: pytanie o minuty pojawia się od razu');
  s.S.obWybierz(s.grupy['#gen-ob-km-szybkie .type-pill'][3]);
  assert.strictEqual(s.widac('gen-minuty'), false);
  assert.strictEqual(s.e('gen-zrodlo-temp').textContent, 'Tempa policzymy po biegu kontrolnym w 1. tygodniu.');
  s.S.bez(false);
  assert.deepStrictEqual(['gen-fallback', 'gen-poz-bez'].map(s.widac), [true, false]);
  assert.strictEqual(s.widac('gen-zrodlo-temp'), false);
  s.e('gen-fb-czas-m').value = '50'; s.S.rysuj();
  assert.strictEqual(s.e('gen-zrodlo-temp').textContent, 'Tempa policzymy z Twojego wyniku.');
  s.e('gen-cel-m').value = '48'; s.S.rysuj();
  assert.strictEqual(s.e('gen-zrodlo-temp').textContent, 'Tempa policzymy z Twojego celu.');
  s.S.selWiek(s.grupy['#gen-fb-wiek .type-pill'][4]);
  assert.strictEqual(s.S.stan().wiek, 'ponad');
  assert.deepStrictEqual(s.grupy['#gen-fb-wiek .type-pill'].map((b) => b.classList.has('on')), [false, false, false, false, true]);
  assert.strictEqual(s.e('gen-zrodlo-temp').textContent, 'Tempa policzymy z Twojego wyniku.', 'stary wynik: cel czeka na bieg kontrolny');
  s.S.selWiek({ getAttribute: () => 'wczoraj' });
  assert.strictEqual(s.S.stan().wiek, 'ponad', 'nieznany klucz niczego nie zmienia');
});

test('„Mam lepszy wynik”: pola wyniku z wyjściem z powrotem do biegów; objętości z biegów nikt nie każe wpisywać', async () => {
  const s = await otwarty([log(3, 10, '50:00'), log(10, 8, '44:00')]);
  s.S.selDystans(s.grupy['#gen-dystans .type-pill'][1], '10k');
  s.S.popraw();
  assert.strictEqual(s.S.stan().poprawka, true);
  assert.deepStrictEqual(['gen-poz-zlogow', 'gen-fallback', 'gen-fb-brak', 'gen-fb-zostaw', 'gen-poz-km-zlogow', 'gen-objetosc'].map(s.widac), [false, true, false, true, true, false]);
  assert.strictEqual(s.e('gen-fb-tytul').textContent, 'Jeśli masz lepszy wynik niż ten z Twoich biegów, podaj go.');
  assert.strictEqual(s.S.stan().fbDystans, '10k');
  s.e('gen-fb-czas-m').value = '45';
  s.S.anuluj();
  assert.strictEqual(s.S.stan().poprawka, false);
  assert.strictEqual(s.e('gen-fb-czas-m').value, '', 'wpisany czas znika razem z poprawką');
  assert.deepStrictEqual(['gen-poz-zlogow', 'gen-fallback'].map(s.widac), [true, false]);
  s.win._genWynik = { meta: { kotwica: { dystans_km: 10, tempo: '5:00' } } };
  s.S.popraw();
  assert.strictEqual(s.e('gen-fb-tytul').textContent, 'Liczymy z Twojego biegu na 10 km po 5:00/km. Jeśli masz lepszy wynik, podaj go.');
});

/* ═══ ŚCIANY WCZESNE ═══ */
test('ściany wczesne: komunikat silnika staje przy polu, którego dotyczy, od razu po zmianie; znika, gdy powód znika', async () => {
  const s = await otwarty([]);
  assert.strictEqual(s.S.sciany(), null);
  assert.deepStrictEqual(['gen-sciana-start', 'gen-sciana-dni'].map(s.widac), [false, false]);
  s.S.selDystans(s.grupy['#gen-dystans .type-pill'][3], 'marathon');
  assert.strictEqual(s.S.stan().sciana, null, 'sam dystans to jeszcze nie ściana');
  s.S.selDni(s.grupy['#gen-dni .type-pill'][0], 3);
  assert.strictEqual(s.S.stan().sciana, 'MARATON_PRZY_3_DNIACH');
  assert.deepStrictEqual(['gen-sciana-start', 'gen-sciana-dni'].map(s.widac), [false, true]);
  assert.strictEqual(s.e('gen-sciana-dni').textContent, G._scianyWczesne({ dystans: 'marathon', dniWTygodniu: 3 }).sciana.komunikat, 'tekst liczy silnik');
  s.S.selDni(s.grupy['#gen-dni .type-pill'][1], 4);
  assert.strictEqual(s.S.stan().sciana, null);
  assert.strictEqual(s.widac('gen-sciana-dni'), false);
  assert.strictEqual(s.e('gen-sciana-dni').textContent, '');
  s.e('gen-date-input').value = za(3);
  assert.strictEqual(s.S.sciany(), 'ZA_MALO_TYGODNI');
  assert.deepStrictEqual(['gen-sciana-start', 'gen-sciana-dni'].map(s.widac), [true, false]);
  assert.match(s.e('gen-sciana-start').textContent, /^Do startu zostało \d tyg\., a na maraton potrzeba minimum \d+\./);
  s.e('gen-date-input').value = '2026-12-01';
  assert.strictEqual(s.S.sciany(), 'START_W_PRZESZLOSCI');
  assert.strictEqual(s.e('gen-sciana-start').textContent, 'Data startu już minęła.');
  s.e('gen-date-input').value = za(30);
  assert.strictEqual(s.S.sciany(), null);
  assert.deepStrictEqual(['gen-sciana-start', 'gen-sciana-dni'].map(s.widac), [false, false]);
});

test('ściany wczesne są wpięte w każdą zmianę dystansu, dni i daty, a otwarcie okna je czyści', () => {
  const k = bezKomentarzy(REGION);
  for (const [nazwa, koniec] of [['function genSelDystans(btn, key) {', '\n}\n'], ['function genSelDni(btn, n) {', '\n}\n'], ['function genDataRecznie() {', '\n}\n'], ['function genDataZaTyg(btn) {', '\n}\n'],
    ['window.genPickRace = function', '\n};\n'], ['function _genZaznaczDystans(dystans) {', '\n}\n'], ['function openGenModal() {', '\n}\n']]) {
    assert.match(wytnij(k, nazwa, koniec), /_genScianyWczesne\(\);/, nazwa);
  }
  assert.match(wytnij(k, 'function openGenModal() {', '\n}\n'), /_genPoziomZaladuj\(\);/);
  assert.match(k, /const r = window\.GeneratorPlanu\._scianyWczesne\(\{ dystans: _genDystans \|\| null, dataStartu: data \|\| null, dniWTygodniu: _genDni \|\| null, today: _genKluczDaty\(new Date\(\)\) \}\);/, 'jedno źródło ścian: silnik');
});

/* ═══ UKŁADANIE PLANU Z BLOKU ═══ */
test('ułóż plan, konto bez biegów: brak odpowiedzi to komunikat przy polu, a silnik nie jest wołany', async () => {
  const s = await otwarty([]);
  wypelnij(s, {});
  await s.S.uloz();
  assert.strictEqual(s.e('gen-fb-blad').textContent, 'Podaj czas z tego dystansu albo wybierz „Nie mam wyniku”.');
  assert.strictEqual(s.zapisy.length, 0, 'żadnej próby w telemetrii');
  assert.strictEqual(s.win._genWynik, undefined);
  s.e('gen-fb-czas-m').value = '50';
  await s.S.uloz();
  assert.strictEqual(s.e('gen-fb-blad').textContent, 'Wybierz, kiedy zrobiłeś ten wynik.');
  s.S.selWiek(s.grupy['#gen-fb-wiek .type-pill'][1]);
  await s.S.uloz();
  assert.strictEqual(s.e('gen-blad').textContent, 'Wpisz, ile km tygodniowo biegasz. Wpisz 0, jeśli dopiero zaczynasz.');
  assert.strictEqual(s.zapisy.length, 0);
});

test('ułóż plan, konto bez biegów, podany wynik z wiekiem: tempa z wyniku z zapasem z wieku', async () => {
  const s = await otwarty([]);
  wypelnij(s, {});
  s.e('gen-fb-czas-m').value = '50';
  s.S.selWiek(s.grupy['#gen-fb-wiek .type-pill'][2]);
  s.e('gen-ob-km').value = '30';
  await s.S.uloz();
  const w = s.win._genWynik;
  assert.ok(w && w.ok, s.e('gen-blad').textContent + s.e('gen-fb-blad').textContent);
  assert.strictEqual(w.meta.kotwica.dystans_km, 10);
  assert.strictEqual(w.meta.kotwica_wiek, '6m');
  assert.strictEqual(w.meta.zapas_proc, 3);
  assert.strictEqual(w.plan.input_current_volume_km, 30);
  assert.strictEqual(s.zapisy.length, 1);
  assert.strictEqual(s.zapisy[0].tabela, 'generator_proby');
  assert.strictEqual(s.zapisy[0].o.wynik, 'plan');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(s.zapisy[0].o.szczegoly)), { kotwica_zrodlo: 'podany', kotwica_wiek: '6m', zapas_proc: 3 });
});

test('ułóż plan, „Nie mam wyniku” przy 30 km: plan z biegiem kontrolnym, bez temp, z jednym zdaniem i bez śmieci na ekranie', async () => {
  const s = await otwarty([]);
  wypelnij(s, { dystans: 'half' });
  s.S.bez(true);
  s.e('gen-ob-km').value = '30';
  await s.S.uloz();
  const w = s.win._genWynik;
  assert.ok(w && w.ok, s.e('gen-blad').textContent + s.e('gen-fb-blad').textContent);
  assert.strictEqual(w.wariant.kod, 'BIEG_KONTROLNY');
  assert.strictEqual(w.meta.bezTemp, true);
  assert.ok(w.meta.biegKontrolny);
  const html = s.e('gen-wynik').innerHTML;
  assert.match(html, /data-wariant="BIEG_KONTROLNY"/);
  assert.match(html, />Plan z biegiem kontrolnym</);
  assert.strictEqual(html.split('Tempa policzymy po biegu kontrolnym w 1. tygodniu.').length - 1, 1, 'zdanie o biegu kontrolnym stoi raz (w banerze), nie drugi raz w podsumowaniu');
  assert.doesNotMatch(html, /Twoje tempa|Skąd te tempa/);
  assert.doesNotMatch(html, /\bNaN\b|undefined|\bnull\b/);
  assert.ok(html.includes(G._zdanieObjetosci(w.meta.objetosc, 4, false)), 'zdanie o objętości zostaje w podsumowaniu');
  assert.match(html, new RegExp('<b>' + w.meta.objetosc.start + ' <span class="ik ik-strzalka" aria-hidden="true"></span> ' + w.meta.objetosc.szczyt + '</b><span>km w tygodniu</span>'));
  assert.deepStrictEqual(JSON.parse(JSON.stringify(s.zapisy[0].o.szczegoly)), { wariant: 'BIEG_KONTROLNY', wariant_kody: ['BIEG_KONTROLNY'], zamiast: ['BRAK_POZIOMU'], kotwica_zrodlo: 'brak' });
  assert.strictEqual(s.zapisy[0].o.wynik, 'plan'); assert.strictEqual(s.zapisy[0].o.kod_odmowy, null);
});

test('ułóż plan, „Nie mam wyniku” przy małej bazie: pytanie o minuty, potem Pierwszy plan', async () => {
  const s = await otwarty([]);
  wypelnij(s, { dystans: '5k', dni: 3 });
  s.S.bez(true);
  s.e('gen-ob-km').value = '0';
  await s.S.uloz();
  assert.strictEqual(s.e('gen-blad').textContent, 'Wybierz, ile minut biegniesz bez zatrzymania. Wybierz 0, jeśli jeszcze wcale.');
  assert.strictEqual(s.widac('gen-minuty'), true);
  s.S.minuty(s.grupy['#gen-minuty-pigulki .type-pill'][0]);
  assert.strictEqual(s.e('gen-blad').textContent, '', 'odpowiedź zdejmuje komunikat');
  await s.S.uloz();
  assert.strictEqual(s.win._genWynik.wariant.kod, 'PIERWSZY_PLAN');
});

test('ułóż plan, konto z biegami: żadnych pytań, kandydaci z datą, wynik sprzed ponad roku podany ręcznie daje bieg kontrolny', async () => {
  const s = await otwarty([log(3, 10, '50:00')].concat([5, 8, 10, 13, 15, 18, 20, 23, 25].map((d) => log(d, 12, '1:06:00'))));
  wypelnij(s, {});
  assert.strictEqual(s.e('gen-poz-km-tekst').textContent, 'Biegasz ok. 30 km w tygodniu', '29,5 km pokazujemy bez ułamka');
  await s.S.uloz();
  let w = s.win._genWynik;
  assert.ok(w && w.ok, 'plan: ' + s.e('gen-blad').textContent + s.e('gen-fb-blad').textContent + s.e('gen-wynik').innerHTML.slice(0, 600));
  assert.strictEqual(w.meta.kotwica.dystans_km, 10);
  assert.strictEqual(w.meta.kotwica_wiek, 'miesiac');
  assert.strictEqual(w.plan.input_current_volume_km, Math.round(118 / 4));
  assert.deepStrictEqual(JSON.parse(JSON.stringify(s.zapisy[0].o.szczegoly)), { kotwica_zrodlo: 'logi', kotwica_wiek: 'miesiac' });
  assert.strictEqual(s.odczyty.filter((x) => x === 'training_logs').length, 1, 'kliknięcie nie czyta dziennika drugi raz');
  s.S.popraw();
  await s.S.uloz();
  assert.strictEqual(s.e('gen-fb-blad').textContent, 'Podaj czas z tego dystansu albo zostaw wynik z Twoich biegów.');
  s.e('gen-fb-czas-m').value = '44';
  s.S.selWiek(s.grupy['#gen-fb-wiek .type-pill'][4]);
  await s.S.uloz();
  w = s.win._genWynik;
  assert.strictEqual(w.meta.kontrolny, 'ponad', 'podany wynik ma pierwszeństwo nad biegami, a jest sprzed ponad roku');
  assert.strictEqual(w.wariant.kod, 'BIEG_KONTROLNY');
  assert.strictEqual(s.zapisy[1].o.szczegoly.kotwica_zrodlo, 'podany');
  assert.strictEqual(s.zapisy[1].o.szczegoly.kotwica_wiek, 'ponad');
  assert.strictEqual(s.S.stan().logi.wyniki.length, 2, 'to, co wiemy z biegów, zostaje nietknięte po podaniu własnego wyniku');
  assert.strictEqual(s.S.stan().logi._kotwicaZrodlo, undefined);
  assert.strictEqual(s.S.stan().logi.wynik, null);
  const html = s.e('gen-wynik').innerHTML;
  assert.strictEqual(html.split('Twój wynik jest sprzed ponad roku, pierwsze tempa są ostrożne, poprawimy je po biegu kontrolnym.').length - 1, 1);
  assert.match(html, /Twoje tempa/);
});

test('telemetria: moment ściany (widziana przy polu albo dopiero po kliknięciu) i niczego nie nadpisuje', () => {
  const s = swiat(), P = s.S.szczPoz;
  const j = (x) => JSON.parse(JSON.stringify(x));
  const odmowa = { ok: false, sciana: { kod: 'MARATON_PRZY_3_DNIACH', szczegoly: { dniPodane: 3 } } };
  s.S.ustawSciane('MARATON_PRZY_3_DNIACH');
  assert.deepStrictEqual(j(P(odmowa.sciana.szczegoly, odmowa, { _kotwicaZrodlo: 'logi' })), { dniPodane: 3, kotwica_zrodlo: 'logi', sciana_moment: 'wczesna' });
  assert.deepStrictEqual(odmowa.sciana.szczegoly, { dniPodane: 3 }, 'szczegóły ściany z silnika nie są mutowane');
  s.S.ustawSciane(null);
  assert.deepStrictEqual(j(P(null, { ok: false, sciana: { kod: 'ZA_MALA_BAZA' } }, { _kotwicaZrodlo: 'podany' })), { kotwica_zrodlo: 'podany', sciana_moment: 'klik' });
  s.S.ustawSciane('ZA_MALO_TYGODNI');
  assert.strictEqual(P(null, { ok: false, sciana: { kod: 'ZA_MALA_BAZA' } }, {}).sciana_moment, 'klik', 'przy polu stała INNA ściana niż ta po kliknięciu');
  assert.deepStrictEqual(j(P({ wariant: 'START_JAKO_TRENING' }, { ok: true, meta: { kotwica_wiek: 'rok', zapas_proc: 5 } }, { _kotwicaZrodlo: 'logi' })),
    { wariant: 'START_JAKO_TRENING', kotwica_zrodlo: 'logi', kotwica_wiek: 'rok', zapas_proc: 5, sciana_wczesna: 'ZA_MALO_TYGODNI' }, 'plan mimo ściany widzianej przy polu');
  s.S.ustawSciane(null);
  assert.strictEqual(P(null, { ok: true, meta: { zapas_proc: 0 } }, {}), null, 'nic do dodania = szczegóły bez zmian');
});

test('baner i podsumowanie nie powtarzają tego samego zdania', () => {
  const s = swiat(), B = s.S.bezPowt;
  assert.strictEqual(B('A. B. C.', 'B.'), 'A. C.');
  assert.strictEqual(B('A. B. C.', 'X.'), 'A. B. C.');
  assert.strictEqual(B('A. B.', null), 'A. B.');
  assert.strictEqual(B(null, 'A.'), '');
  for (const poziom of [{ objetoscTygodniowa: 30, bezWyniku: true }, { objetoscTygodniowa: 40, wyniki: [{ dystans_km: 10, czas_s: 3000, wiek: 'ponad' }] }]) {
    for (const cel of [null, 2950]) {
      const r = G.ulozZWariantem({ dystans: '10k', dniWTygodniu: 4, dataStartu: za(13), today: TODAY, celCzasowy: cel, poziom });
      assert.ok(r.ok && r.wariant.kod === 'BIEG_KONTROLNY');
      assert.ok(r.plan.ai_summary.includes(r.wariant.komunikat), 'zapisywane podsumowanie niesie całe zdanie');
      assert.strictEqual(B(r.plan.ai_summary, r.wariant.komunikat).includes(r.wariant.komunikat), false, 'na ekranie stoi ono raz, w banerze');
    }
  }
});
