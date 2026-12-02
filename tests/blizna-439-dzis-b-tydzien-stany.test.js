// Blizna #439 (1.12.2026) — D-B paczka 3 „Dziś w stylu B”: „Ten tydzień”, ilustracje stanów, tło karty treningu, pas „Ostatniego treningu”,
// ramka A i zwijanie Ulicy, Społeczność bez łamania imienia, wiersze listy jako link do ekranu dnia.
//
// Decyzje Filipa 1.12 (plansza P3 i plansza konta z generatorem):
//   - tydzień: DUŻA liczba = biegowe km tygodnia („25 z 38 km”, bez planu „25 km”, ponad planem „26 km · plan 20”); porównanie z zeszłym tygodniem
//     (ten sam odcinek pn–dziś, w niedzielę cały tydzień); szare słupki zeszłego tygodnia; „X z Y treningów” liczy wyłącznie DNI z planem, a dzień
//     z planem jest zrobiony, gdy tego dnia jest wpis (klucz _dzienWaw, ten sam co dotąd) albo plan ma status „done” (stawia go tylko domknięcie przy
//     zapisie wpisu na ten dzień); wpis w dzień bez planu nie podbija „X” (dawniej „1 z 1” po spacerze w dzień wolny). Bez nowych zapytań.
//   - „z generatora” → „Twój plan”.
//   - grafiki (wybór z planszy): stany tydzień pusty 1, w trakcie 2, cel 1, bez planu 2, plan zrobiony 1, dzień wolny 1, pierwszy trening 1, seria 2
//     (w repo bez numeru wariantu; niewybrane zostają w przeglądach); „nowa odznaka” (1) bez miejsca: nowe Dziś nie wie o nowej odznace bez zapytania;
//     tło „Trening na dziś” 2 (jedno dla wszystkich rodzajów), pas „Ostatni trening” 2 nad kartą, ramka Ulicy A, zwinięty pasek jak na planszy.
//   - zwijanie Ulicy: ta sama kopia w telefonie co stary Dziś (bm_akcja_ukryta_<slug>_<konto>), zapytanie akcja_kafel_ukryj tylko po dotknięciu,
//     aria-expanded, cel ≥ 44 px, imię tylko z bazy (akcja_licznik.imie przez BM_AKCJA.dopelniacz).
//   - dopisek 16:40: wiersz „Twoje ostatnie treningi” otwiera szczegół treningu, powrót w to samo miejsce, zero nowych zapytań. Sprawdzone w kodzie:
//     „Karta dnia ›” otwiera podgląd karty do udostępnienia (SHARECARD.otworz), a szczegół z wykresem, przewyższeniem i mapką to ekran dnia
//     w kalendarzu (kalendarz.html?role=athlete&openDay=…), ten sam, który otwiera stary Dziś; wiersz linkuje tam.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { strona, wpis, TERAZ, UID, PROFIL, MODUL, czytaj } = require('./_dzis-nowy-strona.js');

const KORZEN = path.join(__dirname, '..');
const KOD = MODUL.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const AKCJA = czytaj('js/akcja.mjs');
const plan = (id, date, type, km, status) => ({ id, date, type, distance_km: km, duration_min: null, pace: null, description: 'opis ' + id, status: status || 'planned', plan_source: 'coach', coach_id: 'c-9' });
const log = (iso, typ, km, czas) => ({ logged_at: iso, training_type: typ, distance_km: km, duration: czas });
const BEZ_TRENERA = Object.assign({}, PROFIL, { coach_id: null });
const J = (x) => JSON.parse(JSON.stringify(x));   // obiekty z kontekstu vm mają inny prototyp: porównujemy wartości

/** Wymiary WEBP z nagłówka (VP8, VP8L, VP8X), bez bibliotek. */
function wymiaryWebp(b) {
  if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WEBP') return null;
  const t = b.toString('ascii', 12, 16);
  if (t === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (t === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (t === 'VP8L') { const x = b.readUInt32LE(21); return [1 + (x & 0x3fff), 1 + ((x >>> 14) & 0x3fff)]; }
  return null;
}

test('(1) ilustracje stanów: dokładnie wybrane stany, bez numeru wariantu, 96 i 192 px, lekkie; moduł nie woła stanu, którego nie ma', () => {
  const KAT = path.join(KORZEN, 'assets/ui/dzis/stany');
  const STANY = ['bez-planu', 'dzien-wolny', 'pierwszy-trening', 'plan-zrobiony', 'seria', 'tydzien-cel', 'tydzien-pusty', 'tydzien-trakcie'];
  assert.deepEqual(fs.readdirSync(KAT).sort(), STANY.flatMap((s) => [s + '-192.webp', s + '-96.webp']).sort(), 'tylko wybrane warianty, bez „nowej odznaki” (nie ma dla niej miejsca bez nowego zapytania)');
  for (const s of STANY) for (const [bok, kb] of [[96, 6], [192, 12]]) {
    const b = fs.readFileSync(path.join(KAT, s + '-' + bok + '.webp'));
    assert.deepEqual(wymiaryWebp(b), [bok, bok], s + ' ' + bok); assert.ok(b.length <= kb * 1024, s + '-' + bok + ': ' + b.length + ' B > ' + kb + ' kB (karta stylu: stan 192 px ≤ 12 kB)');
  }
  const wolane = new Set([...KOD.matchAll(/stanHtml\("([a-z-]+)"/g)].map((m) => m[1]).concat([...(/function stanTygodnia\(t\) \{[\s\S]*?\n  \}/.exec(KOD) || [''])[0].matchAll(/"([a-z-]+)"/g)].map((m) => m[1])));
  assert.deepEqual([...wolane].sort(), STANY, 'każdy stan ma plik i każdy plik ma miejsce');
  assert.match(KOD, /var STANY_KAT = "assets\/ui\/dzis\/stany\/", KARTY_KAT = "assets\/ui\/dzis\/karty\/";/, 'po wyborze grafik zmieniają się tylko pliki, nie kod');
  const B = strona().B;
  assert.equal(B.stanHtml('seria', 'Tytuł', 'tekst'), '<div class="dn-stan"><img class="dn-stan-i" src="assets/ui/dzis/stany/seria-96.webp" srcset="assets/ui/dzis/stany/seria-96.webp 1x, assets/ui/dzis/stany/seria-192.webp 2x" width="96" height="96" alt="" loading="lazy" decoding="async"><div><h3 class="dn-tytul">Tytuł</h3><p class="dn-tekst">tekst</p></div></div>', 'obrazek ozdobny (alt=""), leniwie, 2× dla gęstych ekranów');
});

test('(2) tło „Trening na dziś” i pas „Ostatni trening”: wymiary, waga; tło tylko pod treningiem z planu, na końcu kafla, pod treścią', async () => {
  const KAT = path.join(KORZEN, 'assets/ui/dzis/karty');
  assert.deepEqual(fs.readdirSync(KAT).sort(), ['ostatni-390.webp', 'ostatni-780.webp', 'trening-1080.webp', 'trening-720.webp']);
  for (const [n, wym, kb] of [['trening-720', [720, 262], 25], ['trening-1080', [1080, 393], 45], ['ostatni-390', [390, 78], 6], ['ostatni-780', [780, 156], 16]]) {
    const b = fs.readFileSync(path.join(KAT, n + '.webp')); assert.deepEqual(wymiaryWebp(b), wym, n); assert.ok(b.length <= kb * 1024, n + ': ' + b.length + ' B');
  }
  const s = strona(); s.B.start(); await s.doKonca();
  const t = s.kafel('trening').innerHTML;
  assert.match(t, /<div class="dn-dzialania" data-dn="dzialania"><\/div><span class="dn-karta-tlo" aria-hidden="true"><img src="assets\/ui\/dzis\/karty\/trening-720\.webp" srcset="assets\/ui\/dzis\/karty\/trening-720\.webp 720w, assets\/ui\/dzis\/karty\/trening-1080\.webp 1080w" sizes="[^"]+" alt="" decoding="async"><\/span>$/, 'tło na końcu: treść kafla i jej testy zaczynają się nagłówkiem');
  for (const [opis, o] of [['bez planu', { trening: [] }], ['dzień wolny', { trening: [plan('w', '2026-11-26', 'Odpoczynek', null)] }], ['plan zrobiony', { trening: [plan('z', '2026-11-26', 'Interwały', 8, 'done')] }]]) {
    const x = strona(o); x.B.start(); await x.doKonca(); assert.doesNotMatch(x.kafel('trening').innerHTML, /dn-karta-tlo/, opis + ': własna ilustracja stanu, bez drugiego obrazka');
  }
  assert.match(KOD, /"#dzis-nowy \.dn-kafel\[data-kafel=trening\]\{position:relative;isolation:isolate\}"/, 'kafel jest własnym kontekstem warstw');
  assert.match(KOD, /#dzis-nowy \.dn-karta-tlo\{position:absolute;left:0;right:0;top:0;height:104px;z-index:-1;/, 'tło pod treścią bez ruszania pozycji dzieci (132 → 104 px od blizna-474)');
  assert.doesNotMatch(KOD, /data-kafel=trening\]>/, 'żadnej reguły na dzieci kafla: .dn-ukryte zostaje position:absolute');
  assert.match(KOD, /linear-gradient\(90deg,#0f0f13 32%,rgba\(15,15,19,0\) 78%\),linear-gradient\(180deg,#0f0f13 22%/, 'lewa strona i górne 22% czyste pod tekst (kontrast mierzony na planszy)');
  const o = s.kafel('ostatni').innerHTML;
  assert.match(o, /^<div class="dn-pas-karty" aria-hidden="true"><img src="assets\/ui\/dzis\/karty\/ostatni-390\.webp" srcset="assets\/ui\/dzis\/karty\/ostatni-390\.webp 390w, assets\/ui\/dzis\/karty\/ostatni-780\.webp 780w" sizes="[^"]+" width="390" height="78" alt="" loading="lazy" decoding="async"><\/div><div class="dn-gora">/, 'pas NAD treścią: liczby nie leżą na grafice');
  assert.doesNotMatch(s.B.ostatniHtml(null), /dn-pas-karty/, 'pusto: zamiast pasa ilustracja „pierwszy trening”');
  assert.match(s.B.ostatniHtml(null), /stany\/pierwszy-trening-96\.webp/);
});

test('(3) „Trening na dziś”: „Twój plan”, chip rodzaju bez ikony (ilustracja stoi obok), stany z ilustracją: bez planu, dzień wolny, plan zrobiony', async () => {
  const s = strona(); let pigulki = 0; s.w.renderTypePill = () => { pigulki++; return '<span class="tp">x</span>'; };
  s.B.start(); await s.doKonca();
  const t = s.kafel('trening').innerHTML;
  assert.match(t, /<img class="dn-ilu" src="assets\/ui\/rodzaje\/interwaly-[123]-96\.webp"[^>]*><span class="dn-typ dn-typ-b">Interwały<\/span>/);
  assert.equal(pigulki, 0, 'pigułka z ikoną (błyskawica) nie stoi obok ilustracji interwałów'); assert.doesNotMatch(KOD, /renderTypePill/);
  assert.match(KOD, /#dzis-nowy \.dn-typ-b\{[^}]*text-transform:uppercase/);
  const B = s.B, gen = (o) => Object.assign({ id: 'g', type: 'Tempo', distance_km: 6, plan_source: 'generator', coach_id: null, status: 'planned' }, o);
  assert.match(B.treningHtml([gen({})], ''), /<div class="dn-kto">Twój plan<\/div>/);
  assert.match(B.treningHtml([], '', 'wolne'), /<div class="dn-kto">Twój plan<\/div>/);
  assert.doesNotMatch(KOD, /"z generatora"/, 'napis „z generatora” zniknął z modułu');
  assert.match(B.treningHtml([], '', 'brak'), /stany\/bez-planu-96\.webp[^>]*><div><h3 class="dn-tytul">Dziś bez planu<\/h3>/);
  assert.match(B.treningHtml([], '', 'wolne'), /stany\/dzien-wolny-96\.webp[^>]*><div><h3 class="dn-tytul">Dziś wolne<\/h3>/);
  assert.match(B.treningHtml([gen({ type: 'Odpoczynek', description: '' })], ''), /stany\/dzien-wolny-96\.webp[^>]*><div><h3 class="dn-tytul">Dzień wolny<\/h3>/);
  const zrobiony = B.treningHtml([gen({ status: 'done' }), gen({ id: 'w', type: 'Odpoczynek' })], '');
  assert.match(zrobiony, /stany\/plan-zrobiony-96\.webp[^>]*><div><p class="dn-tekst"><b>Plan na dziś zrobiony\.<\/b> Dobra robota\.<\/p>/);
  assert.doesNotMatch(B.treningHtml([gen({ status: 'done' }), gen({ id: 'h', status: 'planned' })], ''), /plan-zrobiony/, 'jeden z dwóch zrobiony: jeszcze nie');
  assert.equal(B.planZrobiony([gen({ type: 'Odpoczynek', status: 'done' })]), false, 'sam dzień wolny to nie „plan zrobiony”');
});

test('(4) „X z Y treningów” = dni z planem; zrobiony = wpis tego dnia albo plan „done”; wpis w dzień bez planu nie podbija X', () => {
  const s = strona(), z = s.B.zakresTygodnia(TERAZ), P = s.B.policzTydzien;
  // czwartek 26.11.2026: plan pn (spokojny), śr (dwa plany jednego dnia), pt (siła); wtorek wolny
  const plany = [plan('a', '2026-11-23', 'Spokojny', 8), plan('b', '2026-11-24', 'Odpoczynek', null), plan('c', '2026-11-25', 'Interwały', 10), plan('d', '2026-11-25', 'Spokojny', 3), plan('e', '2026-11-27', 'Siła', null)];
  const t = P(plany, [log('2026-11-24T08:00:00+00:00', 'Spacer', 4, '50:00'), log('2026-11-26T08:00:00+00:00', 'Spokojny', 6, '35:00')], z);
  assert.deepEqual([t.zaplanowane, t.zrobione, t.wpisow], [3, 0, 2], 'spacer we wtorek (wolne) i bieg w czwartek (bez planu) nie robią żadnego dnia z planem; dwa plany środy = jeden dzień');
  assert.deepEqual([P(plany, [log('2026-11-25T17:00:00+00:00', 'Interwały', 10, '50:00')], z).zrobione], [1], 'środa: jeden wpis domyka dzień z dwoma planami');
  assert.deepEqual([P(plany.map((p) => (p.id === 'a' ? Object.assign({}, p, { status: 'done' }) : p)), [], z).zrobione], [1], 'plan „done” bez wpisu w tej odpowiedzi: dzień zrobiony');
  assert.equal(s.B.tydzienLinia(P([plan('w', '2026-11-26', 'Odpoczynek', null), plan('x', '2026-11-27', 'Spokojny', 5)], [log('2026-11-26T08:00:00+00:00', 'Spacer', 3, '30:00')], z)), 'Ten tydzień: <b>0</b> z 5 km · <b>0</b> z 1 treningu', 'zgłoszenie z planszy generatora: spacer w dzień wolny to nie „1 z 1”');
  // granica doby warszawskiej (zimą UTC+1): środa 22:59 UTC = środa 23:59, 23:01 UTC = czwartek 00:01
  assert.equal(P([plan('s', '2026-11-25', 'Spokojny', 5)], [log('2026-11-25T22:59:00+00:00', 'Spokojny', 5, '30:00')], z).zrobione, 1);
  assert.equal(P([plan('s', '2026-11-25', 'Spokojny', 5)], [log('2026-11-25T23:01:00+00:00', 'Spokojny', 5, '30:00')], z).zrobione, 0, 'ten sam klucz dnia co reszta tygodnia (_dzienWaw); przesunięte godziny zegarka sprzed 1.12 16:19: znane ograniczenie');
  // własność: X nigdy nie przekracza Y, Y = liczba różnych dni z planem nie-odpoczynkiem (losowo, stałe ziarno)
  let ziarno = 439; const los = () => ((ziarno = (ziarno * 1103515245 + 12345) % 2147483648) / 2147483648);
  const DNI = z.dni, RODZAJE = ['Spokojny', 'Odpoczynek', 'Interwały', 'Siła', 'Rower'];
  for (let i = 0; i < 300; i++) {
    const pl = Array.from({ length: Math.floor(los() * 9) }, (_, k) => plan('p' + k, DNI[Math.floor(los() * 7)], RODZAJE[Math.floor(los() * 5)], Math.floor(los() * 12), los() < 0.2 ? 'done' : 'planned'));
    const wp = Array.from({ length: Math.floor(los() * 9) }, () => log(new Date(Date.UTC(2026, 10, 22, 23) + Math.floor(los() * 7 * 24 * 3600e3)).toISOString(), RODZAJE[Math.floor(los() * 5)], 5, '30:00'));
    const r = P(pl, wp, z), dniPlanu = new Set(pl.filter((p) => p.type !== 'Odpoczynek').map((p) => p.date));
    assert.equal(r.zaplanowane, dniPlanu.size); assert.ok(r.zrobione <= r.zaplanowane, JSON.stringify([pl, wp]));
  }
});

test('(5) porównanie z zeszłym tygodniem (ten sam odcinek pn–dziś), szare słupki tego samego dnia tygodnia, seria dni z ruchem', () => {
  const s = strona(), z = s.B.zakresTygodnia(TERAZ), P = s.B.policzTydzien, por = s.B.porownanieHtml;
  const POPRZ = [log('2026-11-17T08:00:00+00:00', 'Spokojny', 10, '55:00'), log('2026-11-21T08:00:00+00:00', 'Wybieganie', 20, '2:00:00'), log('2026-11-19T08:00:00+00:00', 'Spacer', 5, '1:00:00')];
  const t = P([], POPRZ.concat([log('2026-11-24T08:00:00+00:00', 'Spokojny', 6, '33:00')]), z);
  assert.deepEqual(Array.from(t.dni, (d) => d.kmPoprz), [0, 10, 0, 0, 0, 20, 0], 'wtorek i sobota tydzień temu (spacer się nie liczy, jak km tygodnia)');
  assert.equal(t.kmPoprz, 30);
  assert.equal(por(t, z), '<p class="dn-ty-por w-dol"><span aria-hidden="true">▼</span> 4 km mniej niż w zeszłym tygodniu do czwartku</p>', 'pn–cz: 6 wobec 10; sobotnie 20 km jeszcze się nie liczy');
  const nd = s.B.zakresTygodnia(Date.UTC(2026, 10, 29, 12));
  assert.equal(por(P([], POPRZ.concat([log('2026-11-28T08:00:00+00:00', 'Spokojny', 36, '3:00:00')]), nd), nd), '<p class="dn-ty-por w-gore"><span aria-hidden="true">▲</span> 6 km więcej niż w zeszłym tygodniu</p>', 'w niedzielę cały tydzień, bez „do niedzieli”');
  assert.equal(por(P([], [log('2026-11-17T08:00:00+00:00', 'Spokojny', 10, '55:00'), log('2026-11-24T08:00:00+00:00', 'Spokojny', 10.3, '55:00')], z), z), '<p class="dn-ty-por">Tyle samo co w zeszłym tygodniu do czwartku</p>');
  assert.equal(por(P([], [], z), z), '', 'oba puste: bez zdania');
  assert.doesNotMatch(por(t, z), /[−-]\d/, 'różnica bez minusa: słowo „mniej” mówi kierunek, strzałka tylko dla oka');
  const h = s.B.tydzienHtml(t, z);
  assert.match(h, /<div class="dn-sl"><div class="dn-sl-p"><i class="poprz" style="height:50%"><\/i><i class="zrob" style="height:30%"><\/i><\/div><b>6,0<\/b><span>wt<\/span><\/div>/, 'szary słupek pod pomarańczowym, ta sama skala (20 km = 100%)');
  assert.match(h, /sb bez biegu, tydzień temu 20,0 km/, 'czytnik słyszy też zeszły tydzień');
  assert.match(MODUL, /#dzis-nowy \.dn-sl-p i\.poprz\{background:#2e2d35\}/);
  // seria: dni z rzędu z dowolnym wpisem, kończące się dziś albo wczoraj
  const seria = (iso) => P([], iso.map((d) => log(d + 'T08:00:00+00:00', 'Spacer', 2, '20:00')), z);
  assert.equal(seria(['2026-11-24', '2026-11-25', '2026-11-26']).seria, 3);
  assert.equal(seria(['2026-11-23', '2026-11-24', '2026-11-25']).seria, 3, 'dziś jeszcze bez wpisu: seria do wczoraj trwa');
  assert.equal(seria(['2026-11-22', '2026-11-24', '2026-11-25']).seria, 2);
  const dluga = seria(['2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20', '2026-11-21', '2026-11-22', '2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26']);
  assert.deepEqual([dluga.seria, dluga.seriaPelna], [11, false], 'seria sięga początku danych (dwa tygodnie): prawdziwa może być dłuższa');
  assert.match(s.B.tydzienHtml(dluga, z), /Seria: co najmniej <b>11<\/b> dni z rzędu z ruchem\./);
  assert.match(s.B.tydzienHtml(seria(['2026-11-24', '2026-11-25', '2026-11-26']), z), /Seria: <b>3<\/b> dni z rzędu/);
  assert.doesNotMatch(s.B.tydzienHtml(seria(['2026-11-25', '2026-11-26']), z), /Seria:/, 'dwa dni to jeszcze nie seria');
});

test('(6) ilustracja stanu tygodnia: pusty, w trakcie, cel (wszystkie dni z planem zrobione), seria; duża liczba ponad planem; „X z Y” w kafelku', () => {
  const s = strona(), z = s.B.zakresTygodnia(TERAZ), P = s.B.policzTydzien, st = (pl, wp) => s.B.stanTygodnia(P(pl, wp, z));
  assert.equal(st([], []), 'tydzien-pusty');
  assert.equal(st([], [log('2026-11-23T08:00:00+00:00', 'Spokojny', 30, '2:45:00')]), 'tydzien-trakcie', 'bez planu nie ma celu do zrobienia, choćby km było dużo');
  assert.equal(st([plan('a', '2026-11-23', 'Spokojny', 20), plan('b', '2026-11-28', 'Spokojny', 10)], [log('2026-11-23T08:00:00+00:00', 'Spokojny', 8, '45:00')]), 'tydzien-trakcie', '1 z 2 dni, 8 z 30 km');
  assert.equal(st([plan('a', '2026-11-23', 'Spokojny', 20)], [log('2026-11-23T08:00:00+00:00', 'Spokojny', 8, '45:00')]), 'tydzien-cel', 'jedyny dzień z planem zrobiony to cel, choć km mniej');
  assert.equal(st([plan('a', '2026-11-23', 'Spokojny', 8)], [log('2026-11-24T08:00:00+00:00', 'Spokojny', 8, '45:00')]), 'tydzien-trakcie', 'km planu zrobione w dzień bez planu: to jeszcze nie cel, bo obok stoi „0 z 1” (zrzut 1.12)');
  assert.equal(st([plan('a', '2026-11-23', 'Siła', null)], [log('2026-11-23T08:00:00+00:00', 'Siłownia', 0, '45:00')]), 'tydzien-cel', 'wszystkie dni z planem zrobione');
  assert.equal(st([plan('a', '2026-11-29', 'Spokojny', 30)], ['24', '25', '26'].map((d) => log('2026-11-' + d + 'T08:00:00+00:00', 'Spokojny', 5, '30:00'))), 'seria');
  const h = s.B.tydzienHtml(P([plan('a', '2026-11-23', 'Spokojny', 20)], [log('2026-11-23T08:00:00+00:00', 'Spokojny', 26, '2:20:00')], z), z);
  assert.match(h, /<div class="dn-ty-km"><b>26<\/b><span>km · plan 20<\/span><\/div>/);
  assert.match(h, /<div class="dn-l"><b>1<small>z 1<\/small><\/b><span>plan<\/span><\/div>/, '„X z Y”: krojem liczb tylko X, „z Y” małym pismem (Bebas pisał „1 Z 1” wersalikami), podpis w jednej linii');
  assert.match(MODUL, /#dzis-nowy \.dn-ty-km b\{font:400 52px\/\.9 'Bebas Neue'/, 'duża liczba krojem liczb');
});

test('(7) zwijanie Ulicy: ta sama kopia w telefonie co stary Dziś (klucz, reguła slugu, wartości), porównane ze źródłem js/akcja.mjs', () => {
  const prefiks = /var KLUCZ_UKRYCIA = "([^"]+)"/.exec(AKCJA)[1];
  assert.equal(prefiks, 'bm_akcja_ukryta_');
  const g = {}; vm.createContext(g);
  vm.runInContext(/  function czyProba\(d\) \{[^\n]*\}/.exec(AKCJA)[0] + '\n' + /  function slugKafla\(d\) \{[^\n]*\}/.exec(AKCJA)[0] + '\n' +
    /  function zwiniety\(slug\) \{[^\n]*\}/.exec(AKCJA)[0].replace('function zwiniety(slug) { var v = czytajUkrycie(slug);', 'function zwiniety(v) {') + '\nthis.slugKafla = slugKafla; this.zwiniety = zwiniety;', g);
  const s = strona(); s.B.start();
  return s.doKonca().then(() => {
    for (const d of [{ testowa: true }, { testowa: false }, {}, { testowa: 'true' }, { testowa: 1 }, null])
      assert.equal(s.B.kluczZwiniecia(d), prefiks + g.slugKafla(d) + '_' + UID, JSON.stringify(d));
    for (const v of ['1', 'czeka', 'pokaz-czeka', '', 'x']) {
      s.tel.mapa.set(prefiks + 'dla-fabianka_' + UID, v); assert.equal(s.B.ulicaZwinieta({}), g.zwiniety(v), 'wartość ' + v);
    }
    s.tel.mapa.delete(prefiks + 'dla-fabianka_' + UID); assert.equal(s.B.ulicaZwinieta({}), g.zwiniety(null));
  });
});

test('(8) zwinięta Ulica przy wejściu: pasek z bazy, zero zapytań o zwinięcie; „Rozwiń”/„Zwiń” zapisują profil dopiero po dotknięciu, jak stary Dziś', async () => {
  const KLUCZ = 'bm_akcja_ukryta_dla-fabianka_' + UID;
  const imie = { wystartowala: true, suma_km: 607, cel_km: 2500, pct: 28.856, nazwa: 'Ulica próbna', imie: 'Jan' };
  const s = strona({ licznik: imie, pamiec: new Map([[KLUCZ, '1']]) });
  s.w.BM_AKCJA = { dopelniacz: new Function('return ' + /  function dopelniacz\(imie\) \{[\s\S]*?\n  \}/.exec(AKCJA)[0].trim())() };
  const wolania = [], rpc = s.w.sb.rpc; s.w.sb.rpc = (n, a) => { wolania.push([n, a]); return rpc(n, a); };
  s.B.start(); await s.doKonca();
  const u = s.kafel('ulica').innerHTML;
  assert.match(u, /^<button type="button" class="dn-ul-zw" data-dn="ul-rozwin" aria-expanded="false"><span class="dn-ul-zw-o" aria-hidden="true"><img src="assets\/ulica\/koparka\.webp" alt="" width="62" height="43" loading="lazy" decoding="async"><\/span><span class="dn-ul-zw-t"><b>Kilometry dla Jana<\/b><small>607 km · 29%<\/small><\/span><span class="dn-ul-zw-r">Rozwiń<svg[^>]*>[\s\S]*?<\/svg><\/span><\/button>$/,
    'jeden przycisk: okienko sceny (koparka), „Kilometry dla <imię z bazy w dopełniaczu>”, km · %, „Rozwiń”');
  assert.ok(fs.existsSync(path.join(KORZEN, 'assets/ulica/koparka.webp')), 'okienko z istniejącej grafiki sceny');
  assert.ok(!/dn-ul-scena|dn-pasek/.test(u), 'zwinięta: bez sceny i bez paska postępu');
  assert.deepEqual(wolania.map((x) => x[0]).filter((n) => /akcja_kafel/.test(n)), [], 'wejście: zero zapytań o zwinięcie (stary Dziś pytał akcja_kafel_ukryty przy każdym wejściu)');
  assert.deepEqual(s.zapytania.map((x) => x.nazwa).filter((n) => /akcja_kafel/.test(n)), []);
  // Rozwiń: od razu „pokaz-czeka”, kafel rozwinięty, profil po dotknięciu; po odpowiedzi klucz znika
  s.dotknij('ul-rozwin');
  assert.equal(s.tel.mapa.get(KLUCZ), 'pokaz-czeka'); assert.match(s.kafel('ulica').innerHTML, /data-dn="ul-zwin" aria-expanded="true">Zwiń<\/button>/);
  assert.deepEqual(J(wolania.filter((x) => x[0] === 'akcja_kafel_ukryj').map((x) => x[1])), [{ p_slug: 'dla-fabianka', p_ukryj: false }]);
  await s.doKonca(); assert.equal(s.tel.mapa.has(KLUCZ), false, 'profil zapisany: kopia w telefonie jak w starym Dziś (bez klucza = rozwinięta)');
  // Zwiń bez sieci: zostaje „czeka” (zwinięta), stary kod dopisze profil przy najbliższej okazji
  s.st.awaria = { 'rpc akcja_kafel_ukryj': 'siec' }; s.dotknij('ul-zwin');
  assert.equal(s.tel.mapa.get(KLUCZ), 'czeka'); assert.match(s.kafel('ulica').innerHTML, /^<button type="button" class="dn-ul-zw" data-dn="ul-rozwin" aria-expanded="false">/);
  await s.doKonca(); assert.equal(s.tel.mapa.get(KLUCZ), 'czeka');
  s.st.awaria = {}; s.dotknij('ul-rozwin'); await s.doKonca(); s.dotknij('ul-zwin'); await s.doKonca();
  assert.equal(s.tel.mapa.get(KLUCZ), '1', 'z siecią: „1” po odpowiedzi profilu');
  assert.deepEqual(wolania.filter((x) => x[0] === 'akcja_kafel_ukryj').map((x) => x[1].p_ukryj), [false, true, false, true]);
  // ponowne wejście: pasek od razu z telefonu, znowu bez zapytań o zwinięcie
  const w2 = strona({ licznik: imie, pamiec: new Map(s.tel.mapa) }); w2.B.start(); await w2.doKonca();
  assert.match(w2.kafel('ulica').innerHTML, /^<button type="button" class="dn-ul-zw"/); assert.deepEqual(w2.zapytania.map((x) => x.nazwa).filter((n) => /akcja_kafel/.test(n)), []);
  // akcja testowa: slug „proba”
  const p = strona({ licznik: Object.assign({}, imie, { testowa: true }) }); const wp = [], rp = p.w.sb.rpc; p.w.sb.rpc = (n, a) => { wp.push([n, a]); return rp(n, a); };
  p.B.start(); await p.doKonca(); p.dotknij('ul-zwin'); await p.doKonca();
  assert.equal(p.tel.mapa.get('bm_akcja_ukryta_proba_' + UID), '1'); assert.deepEqual(wp.filter((x) => x[0] === 'akcja_kafel_ukryj').map((x) => x[1].p_slug), ['proba']);
});

test('(9) zwinięty pasek: imię tylko z bazy i bezpieczne; bez imienia nazwa ulicy; koniec akcji; cel ≥ 44 px, aria-expanded; bez konta bez „Zwiń”', async () => {
  const s = strona(); s.w.BM_AKCJA = { dopelniacz: (x) => x + 'a' };
  const pasek = (d, koniec) => s.B.ulicaZwinietaHtml(Object.assign({ suma_km: 120.4, cel_km: 1000, nazwa: 'Ulica próbna' }, d), koniec);
  assert.match(pasek({ imie: '<b>Jan' }), /<b>Kilometry dla &lt;b&gt;Jana<\/b>/, 'imię z bazy przez esc');
  assert.match(pasek({}), /<b>Ulica · Ulica próbna<\/b><small>120 km · 12%<\/small>/, 'bez imienia w danych: nazwa ulicy, nigdy imię z kodu');
  assert.match(pasek({ imie: '   ' }), /<b>Ulica · Ulica próbna<\/b>/);
  assert.match(pasek({ pct: 4.44 }), /120 km · 4,4%/, 'procent jak w kafelku (poniżej 10 z miejscem po przecinku): wspólny licznikUlicy');
  assert.match(pasek({}, true), /<small>120 km razem · akcja zakończona<\/small>/);
  assert.equal(s.B.licznikUlicy({ suma_km: 120.4, cel_km: 1000 }).pTekst, '12%');
  assert.doesNotMatch(KOD, /Kilometry dla [A-ZŁŚŻ]/, 'w kodzie nie ma żadnego imienia');
  assert.match(MODUL, /#dzis-nowy \.dn-ul-zw\{display:flex;align-items:center;gap:12px;box-sizing:border-box;width:calc\(100% \+ 24px\);min-height:56px;/, 'cały pasek to jeden cel dotyku ≥ 44 px');
  assert.match(MODUL, /#dzis-nowy \.dn-link\{flex:none;display:inline-flex;align-items:center;min-height:44px;/, '„Zwiń” w nagłówku: ten sam cel co „Zobacz ulicę ›”');
  assert.match(MODUL, /#dzis-nowy \.dn-ul-zw:focus-visible\{outline:2px solid #ff7a45;/);
  assert.doesNotMatch(s.B.ulicaHtml({ suma_km: 1, cel_km: 10, nazwa: 'U' }, null, 'dla-fabianka.html#ulica-po', false, false, null), /ul-zwin/, 'przed poznaniem konta nie ma czego zapisać: bez „Zwiń”');
  s.B.start(); await s.doKonca();
  assert.match(s.kafel('ulica').innerHTML, /<div class="dn-gora-p"><button type="button" class="dn-link" data-dn="ul-zwin" aria-expanded="true">Zwiń<\/button><a class="dn-link" href="[^"]+">Zobacz ulicę ›<\/a><\/div>/);
  const rz = /  function ulicaZwin\(zwin\) \{[\s\S]*?\n  \}/.exec(KOD)[0];
  assert.equal((KOD.match(/\.rpc\("akcja_kafel_ukryj"/g) || []).length, 1); assert.ok(rz.includes('.rpc("akcja_kafel_ukryj"'), 'zapytanie tylko w ulicaZwin');
  assert.deepEqual([...KOD.matchAll(/ulicaZwin\((true|false)\)/g)].map((m) => m[1]), ['true', 'false'], 'ulicaZwin woła tylko dotknięcie „Zwiń”/„Rozwiń”');
  assert.doesNotMatch(KOD, /akcja_kafel_ukryty/, 'bez sprawdzania profilu przy wejściu');
});

test('(10) ramka A wokół sceny Ulicy i Społeczność bez łamania imienia', () => {
  assert.match(MODUL, /"#dzis-nowy \.dn-ul-scena\{position:relative;height:200px;margin:-8px -8px 14px;overflow:hidden;border-radius:12px;background:#1b2130;box-shadow:0 0 0 3px #0f0f13,0 0 0 4\.5px #f5f3ef\}"/, 'kremowa linia 1,5 px w 3 px od sceny');
  assert.match(MODUL, /#dzis-nowy \.dn-ul-zw-o\{[^}]*box-shadow:0 0 0 2px #0f0f13,0 0 0 3\.5px #f5f3ef\}/, 'okienko zwiniętego paska w tej samej ramce');
  assert.match(MODUL, /#dzis-nowy \.dn-sp-g\{display:flex;flex-wrap:nowrap;align-items:center;gap:8px;min-width:0\}/, 'imię i rodzaj w jednej linii');
  assert.match(MODUL, /#dzis-nowy \.dn-sp-g>b\{flex:0 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis\}#dzis-nowy \.dn-sp-g>b:not\(:last-child\)\{max-width:60%\}/, 'imię ucina się wielokropkiem zamiast łamać; 60% tylko obok rodzaju (wiersz „4 osoby biegały” ma pełną szerokość)');
  assert.match(MODUL, /#dzis-nowy \.dn-sp-rodzaj\{display:block;flex:0 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;/);
  assert.doesNotMatch(MODUL, /\.dn-sp-g\{[^}]*flex-wrap:wrap/);
});

test('(11) lista „Twoje ostatnie treningi”: cały wiersz to link do ekranu dnia w kalendarzu; opis dla czytnika; zero nowych zapytań', async () => {
  const wpisy = [wpis('l1', 2, { feel: 'good' }), wpis('l2', 30, { training_type: 'Interwały', distance_km: 8.214 }), wpis('l3', 50, { distance_km: null })];
  const s = strona({ wpisy }); s.B.start(); await s.doKonca();
  const l = s.kafel('lista').innerHTML, dz = (id) => s.w._dzienWaw(wpisy.find((x) => x.id === id).logged_at);
  assert.equal(dz('l2'), '2026-11-25');
  assert.match(l, new RegExp('<li class="dn-wiersz dn-wiersz-link"><a class="dn-w-a" href="kalendarz\\.html\\?role=athlete&amp;openDay=2026-11-25" data-dn="wiersz" data-log="l2" aria-label="Interwały, 25 listopada, 8,2 km — szczegóły treningu"><img class="dn-ilu"'));
  assert.match(l, /data-log="l3" aria-label="Spokojny, 24 listopada — szczegóły treningu">/, 'bez km: rodzaj i data');
  assert.equal(s.B.adresDnia('2026-11-25'), 'kalendarz.html?role=athlete&openDay=2026-11-25', 'ten sam adres, którym stary Dziś otwiera ekran dnia (_openTodayInCal, po zapisie wpisu)');
  assert.match(czytaj('zawodnik.html'), /location\.href = 'kalendarz\.html\?role=athlete&openDay=' \+ key;/, 'stary Dziś dalej linkuje tak samo');
  assert.match(czytaj('kalendarz.html'), /const _urlOpenDay = new URLSearchParams\(window\.location\.search\)\.get\('openDay'\)/, 'kalendarz przyjmuje openDay');
  assert.equal(s.B.listaHtml([{ id: 'z', training_type: 'Spokojny', logged_at: 'zła data', distance_km: 5 }]).includes('<a '), false, 'bez daty zwykły wiersz, bez martwego linku');
  assert.doesNotMatch(s.B.listaHtml([{ id: 'x"><b', training_type: '<img src=x>', logged_at: wpisy[1].logged_at, distance_km: 5 }]), /<img src=x>|data-log="x"><b/);
  assert.match(MODUL, /#dzis-nowy \.dn-w-a\{display:flex;align-items:center;gap:12px;min-height:64px;/); assert.match(MODUL, /#dzis-nowy \.dn-wiersz-link:first-child \.dn-w-a\{padding-top:0;min-height:54px\}/, 'najniższy wiersz ≥ 44 px');
  assert.match(MODUL, /#dzis-nowy \.dn-w-a:focus-visible\{outline:2px solid #ff7a45;/);
  const bez = strona({ wpisy }); bez.B.start(); await bez.doKonca();
  assert.deepEqual(s.zapytania.map((x) => x.nazwa).sort(), bez.zapytania.map((x) => x.nazwa).sort());
  assert.ok(s.zapytania.every((x) => ['athletes', 'rpc akcja_licznik', 'rpc akcja_moj_wklad', 'rpc spolecznosc_dzis', 'trainings', 'training_logs', 'training_logs tydzien', 'messages'].includes(x.nazwa)), 'żadnego nowego zapytania: ' + s.zapytania.map((x) => x.nazwa));
});

test('(12) powrót wstecz z ekranu dnia: wiersz wraca w to samo miejsce ekranu; odświeżenie nie przewija; ruch osoby kończy pilnowanie', async () => {
  const historia = (stan) => ({ state: stan, replaceState(s) { this.state = s; this.zmiany = (this.zmiany || 0) + 1; } });
  const a = strona(); a.w.history = historia({ inne: 1 }); a.w.scrollY = 900; a.B.start(); await a.doKonca();
  let zatrzymane = 0;
  a.korzen._zd.click({ preventDefault: () => zatrzymane++, target: { closest: () => ({ getAttribute: (k) => ({ 'data-dn': 'wiersz', 'data-log': 'l2' })[k] || null, getBoundingClientRect: () => ({ top: 340 }) }) } });
  assert.deepEqual(J(a.w.history.state), { inne: 1, dnPowrot: { log: 'l2', gora: 340, y: 900 } }, 'cudzy stan historii zostaje');
  assert.equal(zatrzymane, 0, 'link idzie dalej sam');
  const wroc = (typ, stan, zegar) => { const s = strona(); const przew = []; s.w.history = historia(stan); s.w.performance = { getEntriesByType: () => [{ type: typ }] }; s.w.scrollTo = (x, y) => przew.push(y); if (zegar) s.st.zegar = zegar; return [s, przew]; };
  const [b, pb] = wroc('back_forward', { dnPowrot: { log: 'l2', gora: 40, y: 900 } }); b.B.start(); await b.doKonca();
  assert.ok(pb.length >= 2, 'przewija po każdym rysunku kafla, bo kafle nad listą dochodzą po kolei'); assert.equal(pb[pb.length - 1], 60, 'wiersz l2 (w atrapie 100 px od góry) wraca na 40 px: przewinięcie 0 + 100 − 40');
  assert.deepEqual(J(b.w.history.state), {}, 'jednorazowo: ślad sprzątnięty');
  const n = pb.length; (b.sluchacze.wheel || []).forEach((f) => f()); b.B.wczytaj(true); await b.doKonca();
  assert.equal(pb.length, n, 'osoba ruszyła ekranem: koniec pilnowania');
  const [c, pc] = wroc('reload', { dnPowrot: { log: 'l2', gora: 40, y: 900 } }); c.B.start(); await c.doKonca();
  assert.deepEqual(pc, [], 'odświeżenie: bez przewijania'); assert.deepEqual(J(c.w.history.state), {});
  const [d2, pd] = wroc('back_forward', { dnPowrot: { log: 'l2', gora: 40, y: 900 } }); d2.B.start(); await d2.doKonca();
  const m = pd.length; d2.st.zegar += 6000; d2.B.wczytaj(true); await d2.doKonca(); assert.equal(pd.length, m, 'po 5 s bez pilnowania');
  const [e] = wroc('navigate', null); e.B.start(); await e.doKonca(); assert.equal(e.w.history.state, null, 'zwykłe wejście: historia nietknięta');
  for (const f of ['zapamietajPowrot', 'przygotujPowrot', 'kotwica']) assert.doesNotMatch(new RegExp('  function ' + f + '\\([^)]*\\) \\{[\\s\\S]*?\\n  \\}').exec(KOD)[0], /Storage|\.from\(|\.rpc\(/, f + ': bez pamięci telefonu i bez zapytań');
});
