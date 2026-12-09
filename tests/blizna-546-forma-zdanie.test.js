/* BLIZNA 546 (Filip 8.12.2026, runda 2 zakładki Forma): jedno zdanie o formie, które da się obronić liczbami.
   Skąd blizna: konto po miesiącu luzu (tygodnie z 88 km na 10, kondycja 67 → 57, forma +25) dostawało
   „Wypoczęty. Możesz dziś docisnąć. Wykorzystaj tę formę!”, a to roztrenowanie, nie szczyt.
   Zasady, których pilnuje ten plik:
   1) stan formy i kierunek kondycji wynikają z progów w PROGI, razem z granicami;
   2) KAŻDA kombinacja stanu i kierunku ma swoje zdanie; konto z trenerem i konto z kontuzją dostają sam opis, bez rady;
   3) wyjątki w kolejności ważności: sygnał z zegarka, próg danych, zmęczenie bardzo wysokie, kontuzja, start;
   4) słownik: forma, kondycja, zmęczenie; „wypoczęty” tylko przy formie; żadnych skrótów ani słowa „świeżość”;
   5) obciążenie tygodnia i „dawny wynik” w predykcjach liczone z tych samych stałych.
   Test czyta progi i zdania z modułu: zmiana progu albo brzmienia to jedna linia w js/forma-zdanie.mjs. */
'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const PLIK = path.join(__dirname, '..', 'js', 'forma-zdanie.mjs');
const zrodlo = fs.readFileSync(PLIK, 'utf8').replace(/\r\n/g, '\n');
const swiat = () => { const g = vm.createContext({}); vm.runInContext(zrodlo, g, { filename: 'js/forma-zdanie.mjs' }); return g.BM_FORMA_ZDANIE; };
const Z = swiat(), P = Z.PROGI;
const goly = (x) => JSON.parse(JSON.stringify(x));
const STANY = ['zmeczony', 'rytm', 'swiezy'], KIER = ['rosnie', 'stoi', 'spada'];
/* forma i kondycja dobrane do stanu i kierunku z samych progów, żeby test nie znał liczb na pamięć */
const formaDla = { zmeczony: P.zmeczony - 3, rytm: (P.zmeczony + P.swiezy) / 2, swiezy: P.swiezy + 7 };
const kondDla = { rosnie: [100, 100 + P.kierunekProc + 4], stoi: [100, 100 + P.kierunekProc - 1], spada: [100, 100 - P.kierunekProc - 4] };
const wej = (stan, kier, reszta) => Object.assign({ treningow: P.progDanych + 20, forma: formaDla[stan], kondycja30: kondDla[kier][0], kondycja: kondDla[kier][1] }, reszta);
const RADA = /zaplanuj|sygnał na|Dokładaj|Dobry moment|Najbliższe dni|lepiej spokojnie|docisn|Wykorzystaj/i;

test('(1) stan formy i kierunek kondycji: progi razem z granicami', () => {
  assert.equal(Z.stanFormy(P.zmeczony), 'rytm'); assert.equal(Z.stanFormy(P.zmeczony - 0.1), 'zmeczony'); assert.equal(Z.stanFormy(P.swiezy), 'rytm'); assert.equal(Z.stanFormy(P.swiezy + 0.1), 'swiezy');
  assert.equal(Z.stanFormy(-100), 'zmeczony'); assert.equal(Z.stanFormy(100), 'swiezy'); assert.equal(Z.stanFormy(0), 'rytm');
  assert.equal(Z.zmianaProc(57, 67).toFixed(1), '-14.9'); assert.equal(Z.zmianaProc(84, 78).toFixed(1), '7.7'); assert.equal(Z.zmianaProc(60, 60), 0);
  for (const zle of [[22, 0], [22, -3], [22, null], [undefined, 60], [NaN, 60], ['60', 60]]) assert.equal(Z.zmianaProc(zle[0], zle[1]), null);
  assert.equal(Z.kierunek(P.kierunekProc), 'stoi'); assert.equal(Z.kierunek(P.kierunekProc + 0.1), 'rosnie'); assert.equal(Z.kierunek(-P.kierunekProc), 'stoi'); assert.equal(Z.kierunek(-P.kierunekProc - 0.1), 'spada'); assert.equal(Z.kierunek(0), 'stoi');
  assert.equal(Z.kierunek(null), 'rosnie', 'konto młodsze niż miesiąc: kondycja dopiero powstaje');
  assert.ok(P.bardzoZmeczony < P.zmeczony && P.zmeczony < P.swiezy, 'progi w porządku rosnącym'); assert.ok(P.lekkiProc < 100 && P.ciezkiProc > 100); assert.ok(P.progDanych >= 1 && P.startDni >= 1);
});

test('(2) każda z dziewięciu kombinacji ma swoje zdanie; trener i kontuzja dostają sam opis', () => {
  assert.deepEqual(Object.keys(Z.ZDANIA).sort(), STANY.flatMap((s) => KIER.map((k) => s + '|' + k)).sort());
  const widziane = new Set();
  for (const s of STANY) for (const k of KIER) {
    const para = Z.ZDANIA[s + '|' + k], w = wej(s, k), r = Z.zdanie(w), proc = Math.round(Math.abs(Z.zmianaProc(w.kondycja, w.kondycja30)));
    assert.equal(r.zdanie, para[0].replace('{X}', String(proc)), s + '|' + k); assert.equal(r.stan, s); assert.equal(r.kierunek, k); assert.equal(r.wyjatek, null); assert.equal(r.nazwa, Z.NAZWY[s]); assert.equal(r.plan, null);
    assert.equal(r.procent.toFixed(3), Z.zmianaProc(w.kondycja, w.kondycja30).toFixed(3));
    assert.doesNotMatch(r.zdanie, /\{|\}/, 'żadnych niewypełnionych pól'); widziane.add(para[0]);
    /* konto z trenerem: sam opis, a gdy zdanie pełne nie ma rady, zostaje bez zmian */
    const t = Z.zdanie(wej(s, k, { trener: true }));
    assert.equal(t.zdanie, (para[1] || para[0]).replace('{X}', String(proc)), 'trener ' + s + '|' + k); assert.doesNotMatch(t.zdanie, RADA, 'aplikacja nie doradza wbrew planowi trenera: ' + t.zdanie); assert.equal(t.wyjatek, null);
    const ko = Z.zdanie(wej(s, k, { kontuzja: true }));
    assert.equal(ko.zdanie, t.zdanie, 'kontuzja = sam opis'); assert.equal(ko.wyjatek, 'kontuzja'); assert.doesNotMatch(ko.zdanie, RADA);
    if (para[1] === null) assert.doesNotMatch(para[0], RADA, 'zdanie bez wariantu dla trenera nie może zawierać rady: ' + para[0]);
    else { assert.ok(para[0].indexOf(para[1].replace(/\.$/, '')) === 0, 'opis jest początkiem zdania pełnego: ' + para[1]); assert.match(para[0], RADA, 'zdanie pełne z wariantem ma radę'); }
  }
  assert.equal(widziane.size, 9, 'każda kombinacja ma własne brzmienie (świeży+rośnie i świeży+stoi też)');
  /* konto z blizny: po miesiącu luzu nie ma zachęty, jest procent spadku */
  const luz = Z.zdanie({ treningow: 96, forma: 25, kondycja: 57, kondycja30: 67 });
  assert.equal(luz.stan, 'swiezy'); assert.equal(luz.kierunek, 'spada'); assert.match(luz.zdanie, /o 15 % przez miesiąc/); assert.doesNotMatch(luz.zdanie, RADA);
  /* linia planu tylko dla konta z trenerem i tylko gdy plan jest */
  assert.equal(Z.zdanie(wej('rytm', 'rosnie', { trener: true, planDzis: 'bieg spokojny, 10 km' })).plan, Z.PLAN_DZIS.replace('{T}', 'bieg spokojny, 10 km'));
  for (const bez of [{ planDzis: 'x' }, { trener: true }, { trener: true, planDzis: '' }, { trener: false, planDzis: 'x' }]) assert.equal(Z.zdanie(wej('rytm', 'rosnie', bez)).plan, null);
  /* konto młodsze niż miesiąc */
  const mlode = Z.zdanie({ treningow: 9, forma: -6, kondycja: 22, kondycja30: 0 }); assert.equal(mlode.kierunek, 'rosnie'); assert.equal(mlode.procent, null); assert.equal(mlode.zdanie, Z.ZDANIA['rytm|rosnie'][0]);
  const mlodeSw = Z.zdanie({ treningow: 9, forma: P.swiezy + 3, kondycja: 22, kondycja30: 0 }); assert.equal(mlodeSw.zdanie, Z.ZDANIA['swiezy|rosnie'][0]);
});

test('(3) wyjątki i ich ważność: zegarek, próg danych, zmęczenie bardzo wysokie, kontuzja, start', () => {
  /* zegarek wygrywa ze wszystkim, także z progiem danych i startem */
  for (const reszta of [{}, { treningow: 0 }, { forma: P.bardzoZmeczony - 5 }, { kontuzja: true }, { startZaDni: 3, forma: P.swiezy + 9 }]) {
    const r = Z.zdanie(wej('swiezy', 'stoi', Object.assign({ zegarek: true }, reszta)));
    assert.equal(r.wyjatek, 'zegarek'); assert.equal(r.zdanie, Z.WYJATKI.zegarek[reszta.kontuzja ? 1 : 0]);
  }
  assert.equal(Z.zdanie(wej('rytm', 'stoi', { zegarek: true, trener: true, planDzis: 'wolne' })).zdanie, Z.WYJATKI.zegarek[1]); assert.equal(Z.zdanie(wej('rytm', 'stoi', { zegarek: true, trener: true, planDzis: 'wolne' })).plan, Z.PLAN_DZIS.replace('{T}', 'wolne'));
  assert.equal(Z.zdanie(wej('rytm', 'stoi', { zegarek: true })).stan, 'rytm'); assert.equal(Z.zdanie({ zegarek: true, treningow: 1 }).stan, null);
  assert.doesNotMatch(Z.WYJATKI.zegarek[1], RADA); assert.match(Z.WYJATKI.zegarek[0], RADA);
  /* próg danych: poniżej progu nie ma stanu, jest liczba brakujących treningów w poprawnej odmianie */
  for (let n = 0; n < P.progDanych; n++) {
    const r = Z.zdanie({ treningow: n, forma: 30, kondycja: 50, kondycja30: 10, kontuzja: true, startZaDni: 2 }), brak = P.progDanych - n;
    assert.equal(r.wyjatek, 'prog'); assert.equal(r.stan, null); assert.equal(r.nazwa, Z.NAZWY.brak); assert.equal(r.kierunek, null); assert.equal(r.procent, null);
    assert.ok(r.zdanie.includes('brakuje ' + brak + (brak === 1 ? ' treningu.' : ' treningów.')), r.zdanie);
    if (n) assert.ok(r.zdanie.indexOf('Masz ' + Z.treningi(n) + ',') === 0, r.zdanie); else assert.equal(r.zdanie, Z.WYJATKI.brakujeZero.replace('{BRAK}', brak + ' treningów'));
  }
  assert.equal(Z.zdanie({ treningow: P.progDanych, forma: 0, kondycja: 30, kondycja30: 30 }).wyjatek, null, 'równo na progu forma już jest');
  for (const zle of [undefined, null, {}, { treningow: 'dużo' }, { treningow: -4 }, { treningow: -40, forma: 0, kondycja: 30, kondycja30: 30 }, { treningow: 40 }, { treningow: 40, forma: NaN }, { treningow: 40, forma: '12' }]) { const r = Z.zdanie(zle); assert.equal(r.wyjatek, 'prog', JSON.stringify(zle)); assert.equal(r.stan, null); assert.doesNotMatch(r.zdanie, /NaN|undefined|null|\{/); }
  assert.deepEqual([1, 2, 4, 5, 12, 22, 25].map(Z.treningi), ['1 trening', '2 treningi', '4 treningi', '5 treningów', '12 treningów', '22 treningi', '25 treningów']);
  /* zmęczenie bardzo wysokie: poniżej progu, nie na progu; wygrywa z kontuzją i ze startem */
  const bw = Z.zdanie(wej('zmeczony', 'rosnie', { forma: P.bardzoZmeczony - 0.1 }));
  assert.equal(bw.wyjatek, 'bardzo'); assert.equal(bw.zdanie, Z.WYJATKI.bardzo[0]); assert.equal(bw.stan, 'zmeczony'); assert.equal(bw.kierunek, 'rosnie');
  assert.equal(Z.zdanie(wej('zmeczony', 'rosnie', { forma: P.bardzoZmeczony })).wyjatek, null, 'równo na progu to jeszcze zwykłe zdanie');
  for (const kto of [{ trener: true }, { kontuzja: true }]) { const r = Z.zdanie(wej('zmeczony', 'stoi', Object.assign({ forma: P.bardzoZmeczony - 4 }, kto))); assert.equal(r.zdanie, Z.WYJATKI.bardzo[1]); assert.equal(r.wyjatek, 'bardzo'); assert.doesNotMatch(r.zdanie, RADA); }
  /* start: tylko przy formie „wypoczęty”, w ciągu startDni dni, razem z granicą; kontuzja wygrywa ze startem */
  for (const k of KIER) for (const d of [1, 2, 5, P.startDni]) { const r = Z.zdanie(wej('swiezy', k, { startZaDni: d })); assert.equal(r.wyjatek, 'start'); assert.equal(r.zdanie, Z.WYJATKI.start.replace('{N}', Z.dni(d))); }
  assert.equal(Z.zdanie(wej('swiezy', 'stoi', { startZaDni: 0 })).zdanie, Z.WYJATKI.startDzis); assert.equal(Z.dni(1), '1 dzień'); assert.equal(Z.dni(9), '9 dni');
  for (const bez of [{ startZaDni: P.startDni + 1 }, { startZaDni: -1 }, { startZaDni: null }, { startZaDni: '3' }, {}]) assert.equal(Z.zdanie(wej('swiezy', 'stoi', bez)).wyjatek, null, JSON.stringify(bez));
  for (const s of ['zmeczony', 'rytm']) assert.equal(Z.zdanie(wej(s, 'stoi', { startZaDni: 3 })).wyjatek, null, 'start nie zmienia zdania, gdy forma nie jest wysoka');
  const ks = Z.zdanie(wej('swiezy', 'stoi', { startZaDni: 3, kontuzja: true })); assert.equal(ks.wyjatek, 'kontuzja'); assert.equal(ks.zdanie, Z.ZDANIA['swiezy|stoi'][1]);
  assert.equal(Z.zdanie(wej('swiezy', 'stoi', { startZaDni: 3, trener: true })).wyjatek, 'start', 'zdanie o starcie niczego nie doradza, więc konto z trenerem też je dostaje'); assert.doesNotMatch(Z.WYJATKI.start, RADA);
});

test('(4) słownik: forma, kondycja, zmęczenie; „wypoczęty” tylko przy formie; bez skrótów, żargonu i wykrzykników', () => {
  const wszystkie = [];
  for (const [k, p] of Object.entries(Z.ZDANIA)) { wszystkie.push([k, p[0]]); if (p[1]) wszystkie.push([k, p[1]]); }
  for (const [k, v] of Object.entries(Z.WYJATKI)) (Array.isArray(v) ? v : [v]).forEach((t) => wszystkie.push([k, t]));
  Object.values(Z.NAZWY).concat(Object.values(Z.OBCIAZENIE), Object.values(Z.PROGNOZA), [Z.PLAN_DZIS]).forEach((t) => wszystkie.push(['nazwa', t]));
  for (const [k, t] of wszystkie) {
    assert.equal(typeof t, 'string'); assert.ok(t.length > 3);
    assert.doesNotMatch(t, /TSB|CTL|ATL|TRIMP|świeżoś|swiez|baz[aęy]\b|optimum|taper|peak|!/i, k + ': ' + t);
    assert.doesNotMatch(t, /\b(zmeczen|kondycj[^aeiąęo]|rosnie|miesiac|wypoczety|tydzien)\b/i, 'polskie znaki: ' + t);
    assert.doesNotMatch(t, /—|–/, 'bez pauz: ' + t);
    if (/wypoczęt/.test(t)) assert.ok(/^swiezy\|/.test(k) || k === 'nazwa', '„wypoczęty” tylko przy formie wysokiej: ' + k);
  }
  for (const [k, p] of Object.entries(Z.ZDANIA)) for (const t of p.filter(Boolean)) { assert.match(t, /^[A-ZŁŚŻŹĆ].*\.$/, 'zdanie z wielkiej litery i z kropką: ' + t); assert.equal(/\{X\}/.test(t), k === 'swiezy|spada', 'procent tylko w zdaniu o spadku przy wysokiej formie'); }
  assert.match(Z.WYJATKI.start, /\{N\}/); assert.match(Z.WYJATKI.brakuje, /\{MA\}.*\{BRAK\}/); assert.match(Z.WYJATKI.brakujeZero, /\{BRAK\}/); assert.match(Z.PLAN_DZIS, /\{T\}/);
  assert.deepEqual(goly(Z.NAZWY), { zmeczony: 'zmęczony', rytm: 'w rytmie', swiezy: 'wypoczęty', brak: 'za mało danych' });
});

test('(5) obciążenie tygodnia na tle własnej średniej; dawny wynik w predykcjach; podpis prognozy', () => {
  const osiem = [520, 580, 600, 540, 560, 590, 530, 610], sr = osiem.reduce((a, b) => a + b, 0) / 8;
  assert.deepEqual(goly(Z.obciazenie(610, osiem)), { procent: Math.round(610 / sr * 100), srednia: Math.round(sr), slowo: Z.OBCIAZENIE.typowy });
  const sto = [100, 100, 100, 100];
  assert.equal(Z.obciazenie(P.lekkiProc, sto).slowo, Z.OBCIAZENIE.typowy, 'równo na progu: typowy'); assert.equal(Z.obciazenie(P.lekkiProc - 1, sto).slowo, Z.OBCIAZENIE.lekki);
  assert.equal(Z.obciazenie(P.ciezkiProc, sto).slowo, Z.OBCIAZENIE.typowy); assert.equal(Z.obciazenie(P.ciezkiProc + 1, sto).slowo, Z.OBCIAZENIE.ciezki); assert.equal(Z.obciazenie(0, sto).slowo, Z.OBCIAZENIE.lekki);
  assert.equal(Z.obciazenie(120, [930, 860, 720, 510, 300, 210, 140]).slowo, Z.OBCIAZENIE.lekki);
  assert.equal(Z.obciazenie(100, sto.slice(0, P.tygodniDoSredniej - 1)), null, 'za krótka historia: bez słowa'); assert.equal(Z.obciazenie(100, sto.slice(0, P.tygodniDoSredniej)).slowo, Z.OBCIAZENIE.typowy);
  assert.equal(Z.obciazenie(100, [0, 0, 0, 0]), null); assert.equal(Z.obciazenie(null, sto), null); assert.equal(Z.obciazenie(100, null), null); assert.equal(Z.obciazenie(100, [100, null, 'x', 100, 100, NaN]), null, 'liczą się tylko liczby');
  assert.equal(Z.obciazenie(100, [100, null, 100, 100, 100]).srednia, 100);
  /* dawny wynik: baza zna tylko rok rekordu, wiek liczony od końca tego roku */
  const m = P.rekordStaryMies, mies = (n) => '2026-' + String(n).padStart(2, '0') + '-15';
  assert.deepEqual(goly(Z.dawnyWynik(2026, '2026-12-08', 0)), { rekord: false, kondycja: false, dawny: false });
  assert.equal(Z.dawnyWynik(2025, mies(m), 0).rekord, false, 'równo ' + m + ' miesięcy po końcu roku: jeszcze nie dawny'); assert.equal(Z.dawnyWynik(2025, mies(m + 1), 0).rekord, true);
  assert.equal(Z.dawnyWynik(2024, '2026-01-02', 0).rekord, true); assert.equal(Z.dawnyWynik(2027, '2026-12-08', 0).rekord, false);
  for (const zle of [[null, '2026-12-08'], [2020, ''], [2020, 'wczoraj'], ['2020', '2026-12-08'], [2020, undefined]]) assert.equal(Z.dawnyWynik(zle[0], zle[1], 0).rekord, false);
  assert.equal(Z.dawnyWynik(2026, '2026-12-08', -P.spadekPredProc).kondycja, false, 'równo na progu: nie'); assert.deepEqual(goly(Z.dawnyWynik(2026, '2026-12-08', -P.spadekPredProc - 0.1)), { rekord: false, kondycja: true, dawny: true });
  assert.equal(Z.dawnyWynik(2026, '2026-12-08', null).dawny, false); assert.equal(Z.dawnyWynik(2026, '2026-12-08', 40).dawny, false); assert.deepEqual(goly(Z.dawnyWynik(2024, '2026-12-08', -15)), { rekord: true, kondycja: true, dawny: true });
  assert.equal(Z.prognoza(true), Z.PROGNOZA.plan); assert.equal(Z.prognoza(false), Z.PROGNOZA.bez); assert.equal(Z.prognoza(undefined), Z.PROGNOZA.bez); assert.notEqual(Z.PROGNOZA.plan, Z.PROGNOZA.bez);
});

test('(6) zmiana to jedna linia: funkcje czytają progi i zdania ze stałych; moduł bez strony, bazy i danych osób', () => {
  /* inny próg i inne zdanie wstawione do stałych działają od razu, bez zmiany funkcji */
  const A = swiat();
  A.PROGI.swiezy = 20; assert.equal(A.stanFormy(12), 'rytm'); A.PROGI.zmeczony = -2; assert.equal(A.stanFormy(-5), 'zmeczony'); A.PROGI.kierunekProc = 50; assert.equal(A.kierunek(30), 'stoi');
  A.PROGI.progDanych = 2; assert.equal(A.zdanie({ treningow: 2, forma: 0, kondycja: 5, kondycja30: 5 }).wyjatek, null); A.PROGI.bardzoZmeczony = -3; assert.equal(A.zdanie({ treningow: 9, forma: -4, kondycja: 5, kondycja30: 5 }).wyjatek, 'bardzo');
  A.PROGI.startDni = 30; assert.equal(A.zdanie({ treningow: 9, forma: 25, kondycja: 5, kondycja30: 5, startZaDni: 29 }).wyjatek, 'start');
  A.ZDANIA['rytm|stoi'][0] = 'Nowe brzmienie.'; assert.equal(A.zdanie({ treningow: 9, forma: 0, kondycja: 5, kondycja30: 5 }).zdanie, 'Nowe brzmienie.');
  A.PROGI.lekkiProc = 95; assert.equal(A.obciazenie(90, [100, 100, 100, 100]).slowo, A.OBCIAZENIE.lekki); A.PROGI.rekordStaryMies = 1; assert.equal(A.dawnyWynik(2025, '2026-02-01', 0).rekord, true); A.PROGI.spadekPredProc = 1; assert.equal(A.dawnyWynik(2026, '2026-02-01', -2).kondycja, true);
  assert.equal(Z.PROGI.swiezy, P.swiezy, 'osobne światy nie mieszają stałych');
  /* w kodzie funkcji nie ma liczb progów na sztywno: liczby stoją tylko w bloku PROGI */
  const poProgach = zrodlo.slice(zrodlo.indexOf('var ZDANIA = {'));
  assert.doesNotMatch(poProgach.replace(/function odmiana[^\n]*/, '').replace(/\/\/[^\n]*/g, '').replace(/"[^"\n]*"/g, '""'), /[<>]=?\s*-?\d{2,}|\b(?:30|14|70|130)\b/, 'próg wpisany w kod zamiast do PROGI');
  assert.doesNotMatch(zrodlo, /^\s*(import|export)\b|document\.|localStorage|innerHTML|fetch\(|\.rpc\(|\.from\(/m);
  assert.doesNotMatch(zrodlo, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i); assert.doesNotMatch(zrodlo, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
  assert.deepEqual(Object.keys(swiat()).sort(), ['DOPISEK', 'KADENCJA', 'NAZWY', 'OBCIAZENIE', 'OBC_ZDANIA', 'PLAN_DZIS', 'PREDYKCJE', 'PROGI', 'PROGNOZA', 'START', 'WYJATKI', 'WYKRES', 'ZDANIA', 'dawnyWynik', 'dni', 'kierunek', 'obciazenie', 'pasek', 'prognoza', 'stanFormy', 'sygnalZegarka', 'treningi', 'zdanie', 'zmianaProc']);
});
