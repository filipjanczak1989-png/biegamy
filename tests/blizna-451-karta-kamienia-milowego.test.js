// Blizna #451 (1.12.2026) — D-B paczka 4: karta kamienia milowego Ulicy w stylu B zamiast dawnej grafiki progu.
//
// Wybór Filipa z planszy P4 (1.12): wariant A „Okno”. Ciemna karta, liczba progu krojem liczb, „KM RAZEM” (próg ≥ cel: „KM · CEL OSIĄGNIĘTY”),
// scena Ulicy z warstw (assets/ulica przez motyw sezonu) w oknie z ramką A jak kafel w Dziś, konfetti tylko w oknie, pasek całej ulicy, stopka.
// Post 1080×1350 i relacja 1080×1920 (treść między 270 a 1700 px, poza paskami aplikacji), JPEG 0,9 (PNG ze sceną ważył 1,2–1,45 MB, JPEG 246–267 kB,
// pomiar 1.12 na prawdziwym module w Chromium). Dane wyłącznie z licznika akcji: nazwa ulicy z imienia w bazie (BM_AKCJA.dopelniacz), suma, cel,
// procent; bez kwot i bez osób. Plik dociąga js/akcja.mjs dopiero po dotknięciu „Udostępnij ›” (zero zapytań przy wejściu na Dziś).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { czytaj } = require('./_dzis-nowy-strona.js');

const KORZEN = path.join(__dirname, '..');
const KOD = czytaj('js/akcja-wklad-karta.mjs');
const BLOK = KOD.slice(KOD.indexOf('KARTA KAMIENIA MILOWEGO W STYLU B'), KOD.indexOf('/** Imię z migawki Dziś'));
const AKCJA = czytaj('js/akcja.mjs');
const DOPELNIACZ = new Function('return ' + /  function dopelniacz\(imie\) \{[\s\S]*?\n  \}/.exec(AKCJA)[0].trim())();
const zw = (t) => String(t).replace(/\s/g, ' ');
const LICZNIK = { wystartowala: true, nazwa: 'Ulica próbna', imie: 'Jan', suma_km: 3607.4, cel_km: 12500, pct: 28.86 };

/** Karta na atrapie płótna: zapisuje każde wywołanie (napisy z pozycją, obrazy z nazwą warstwy). Data stała (1.12.2026, 12:00). */
function rysuj(d, prog, format, obrazy) {
  const wyw = [], napisy = [], wymiar = {};
  const pola = { font: '', fillStyle: '', textAlign: '', textBaseline: '', letterSpacing: '0px', globalAlpha: 1 };
  const ctx = new Proxy(pola, { get(o, k) {
    if (k in o) return o[k];
    if (k === 'createLinearGradient') return () => ({ addColorStop() {} });
    if (k === 'measureText') return (t) => ({ width: String(t).length * (Number((/(\d+(?:\.\d+)?)px/.exec(o.font) || [])[1]) || 16) * 0.55 });
    if (k === 'fillText') return (t, x, y) => { napisy.push({ t: String(t), x, y, font: o.font, kolor: o.fillStyle }); wyw.push(['fillText', String(t), Math.round(x), Math.round(y)]); };
    if (k === 'drawImage') return (im, ...a) => wyw.push(['drawImage', im && im.nazwa].concat(a.map((v) => Math.round(v))));
    return (...a) => wyw.push([k].concat(a.map((v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v))));
  }, set(o, k, v) { o[k] = v; return true; } });
  const canvas = { getContext: () => ctx, toDataURL: () => 'data:,' };
  Object.defineProperty(canvas, 'width', { set(v) { wymiar.w = v; }, get() { return wymiar.w; } });
  Object.defineProperty(canvas, 'height', { set(v) { wymiar.h = v; }, get() { return wymiar.h; } });
  const DataStala = class extends Date { constructor(...a) { if (a.length) super(...a); else super(2026, 11, 1, 12); } };
  const g = { document: { createElement: (t) => (t === 'canvas' ? canvas : { style: {}, setAttribute() {}, appendChild() {}, addEventListener() {} }), getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {} } },
    Image: function () {}, setTimeout, Promise, URL: {}, navigator: {}, BM_AKCJA: { dopelniacz: DOPELNIACZ }, Date: DataStala };
  g.globalThis = g; g.window = g; vm.createContext(g); vm.runInContext(KOD, g);
  g.BM_WKLAD_KARTA.obrazProgu(d, prog, 'biegamy.run/dla-fabianka.html', obrazy || {}, format);
  return { wyw, napisy, wymiar, K: g.BM_WKLAD_KARTA };
}
const OBRAZY = Object.fromEntries(['wzgorza', 'droga', 'pierwszy-plan', 'domek-1', 'domek-3', 'drzewo', 'latarnia', 'koparka', 'walec', 'dzwig', 'budowniczy'].map((n) => [n, { nazwa: n, naturalWidth: 200, naturalHeight: 100 }]));

test('(1) post 1080×1350: nazwa ulicy z imienia w bazie, data, liczba, „KM RAZEM”, podziękowanie, cała ulica, stopka; bez kwot', () => {
  const { napisy, wymiar } = rysuj(LICZNIK, 3500, 'pion', OBRAZY), t = napisy.map((x) => zw(x.t));
  assert.deepEqual(wymiar, { w: 1080, h: 1350 });
  assert.deepEqual(t, ['BIEGAMY · ULICA JANA', '1 grudnia 2026', '3 500', 'KM RAZEM', 'Razem, krok po kroku. Dziękujemy.', 'cała ulica: 3 607 z 12 500 km · 29%', 'BiegaMy', 'biegamy.run/dla-fabianka.html']);
  assert.ok(!t.some((x) => /zł|PLN|@|Twój|wpłat/i.test(x)), 'bez kwot i bez osób');
  const liczba = napisy.find((x) => zw(x.t) === '3 500'); assert.match(liczba.font, /^400 320px 'Bebas Neue'/); assert.equal(liczba.kolor, '#f5f3ef');
  assert.equal(napisy.find((x) => x.t === 'KM RAZEM').kolor, '#ff9060');
  assert.equal(napisy.find((x) => /^BIEGAMY/.test(x.t)).font, "500 26px 'DM Mono', ui-monospace, monospace");
  assert.equal(rysuj(Object.assign({}, LICZNIK, { imie: null }), 3500, 'pion').napisy[0].t, 'BIEGAMY · ULICA PRÓBNA', 'bez imienia w bazie: nazwa ulicy z bazy');
  assert.equal(rysuj(LICZNIK, 3500, undefined).wymiar.h, 1350, 'bez formatu: post (wywołanie sprzed blizna-451 działa dalej)');
});

test('(2) relacja 1080×1920: cała treść w pasie 270–1700 px (poza paskami aplikacji), te same napisy', () => {
  const { napisy, wymiar } = rysuj(LICZNIK, 3500, 'story', OBRAZY);
  assert.deepEqual(wymiar, { w: 1080, h: 1920 });
  assert.equal(napisy.length, 8);
  for (const x of napisy) assert.ok(x.y >= 270 && x.y <= 1700, x.t + ' na ' + x.y + ' px');
  const px = (n) => Number(/(\d+)px/.exec(n.find((x) => zw(x.t) === '3 500').font)[1]);
  assert.ok(px(napisy) > px(rysuj(LICZNIK, 3500, 'pion', OBRAZY).napisy), 'w relacji liczba większa niż w poście (po dopasowaniu do szerokości)');
});

test('(3) cel osiągnięty (próg ≥ cel): „KM · CEL OSIĄGNIĘTY”, maszyny zjeżdżają, budowniczy zostaje; w trakcie: plac budowy', () => {
  const cel = rysuj({ wystartowala: true, imie: 'Jan', suma_km: 12531.2, cel_km: 12500, pct: 100 }, 12500, 'pion', OBRAZY);
  assert.ok(cel.napisy.some((x) => x.t === 'KM · CEL OSIĄGNIĘTY')); assert.ok(cel.napisy.map((x) => zw(x.t)).includes('cała ulica: 12 531 z 12 500 km · 100%'));
  const warstwy = (r) => [...new Set(r.wyw.filter((x) => x[0] === 'drawImage').map((x) => x[1]))].sort();
  assert.deepEqual(warstwy(cel), ['budowniczy', 'domek-1', 'domek-3', 'droga', 'drzewo', 'latarnia', 'pierwszy-plan', 'wzgorza']);
  assert.deepEqual(warstwy(rysuj(LICZNIK, 3500, 'pion', OBRAZY)), ['budowniczy', 'domek-1', 'domek-3', 'droga', 'drzewo', 'dzwig', 'koparka', 'latarnia', 'pierwszy-plan', 'walec', 'wzgorza']);
  assert.ok(rysuj({ cel_km: 12500, suma_km: 13000, pct: 100 }, 13000, 'pion').napisy.some((x) => x.t === 'KM · CEL OSIĄGNIĘTY'), 'próg ponad celem też');
  assert.ok(rysuj({ cel_km: 0, suma_km: 100 }, 100, 'pion').napisy.some((x) => x.t === 'KM RAZEM'), 'bez celu w danych: zwykły próg');
});

test('(4) ten sam rysunek przy każdym wywołaniu (płatki i konfetti z ziarna): przełączenie formatu i ponowne narysowanie nie zmieniają obrazu', () => {
  const a = rysuj(LICZNIK, 3500, 'pion', OBRAZY).wyw, b = rysuj(LICZNIK, 3500, 'pion', OBRAZY).wyw;
  assert.deepEqual(a, b); assert.ok(a.length > 300, 'scena, płatki i konfetti: ' + a.length + ' wywołań');
  assert.doesNotMatch(BLOK, /Math\.random/);
  /* konfetti tylko w oknie sceny (górna połowa okna 60..1020 × 618..858), nigdy na liczbie ani napisach; translate rysuje wyłącznie konfetti */
  for (const [format, y0] of [['pion', 618], ['story', 940]]) {
    const kawalki = rysuj(LICZNIK, 3500, format, OBRAZY).wyw.filter((x) => x[0] === 'translate');
    assert.equal(kawalki.length, 46, format);
    for (const [, x, y] of kawalki) assert.ok(x >= 60 && x <= 1020 && y >= y0 && y <= y0 + 260, format + ': kawałek konfetti poza oknem: ' + x + ',' + y);
  }
  assert.equal(rysuj(LICZNIK, 3500, 'pion', {}).wyw.filter((x) => x[0] === 'drawImage').length, 0, 'warstwa się nie wczytała: karta i tak powstaje');
});

test('(5) nakładka: przełącznik post/relacja, JPEG 0,9 do podglądu, pobrania i udostępniania; Web Share z plikiem, zapas pobranie; warstwy istnieją', () => {
  assert.match(BLOK, /data-format="pion" aria-pressed="true">Post 1080×1350<\/button><button type="button" data-format="story" aria-pressed="false">Relacja 1080×1920<\/button>/);
  assert.match(BLOK, /im\.src = kanwa\.toDataURL\("image\/jpeg", 0\.9\)/);
  assert.match(BLOK, /function doJpeg\(k\) \{ return new Promise\(function \(ok\) \{ k\.toBlob\(function \(b\) \{ ok\(b\); \}, "image\/jpeg", 0\.9\); \}\); \}/);
  assert.match(BLOK, /udostepnij\(kanwa, nazwa\(\), \{ typ: "image\/jpeg",/); assert.match(BLOK, /"ulica-" \+ prog \+ "-km" \+ \(format === "story" \? "-relacja" : ""\) \+ "\.jpg"/);
  assert.match(KOD, /var op = opcje \|\| \{\}, typ = op\.typ \|\| "image\/png";/, 'karta „Mój wkład” bez opcji: PNG jak dotąd');
  assert.match(KOD, /if \(b\.hasAttribute\("data-udostepnij"\)\) udostepnij\(kanwa, "moj-wklad\.png"\);/);
  const { K } = rysuj(LICZNIK, 3500, 'pion');
  assert.equal(K.WARSTWY_PROGU.length, 11);
  for (const p of K.WARSTWY_PROGU) assert.ok(fs.existsSync(path.join(KORZEN, p)), p);
  assert.match(BLOK, /fontyB\(\)/); assert.match(BLOK, /'DM Sans'/); assert.match(BLOK, /'DM Mono'/);
  assert.match(KOD, /\.wk-formaty button\{min-height:44px;/, 'przełącznik formatu: cel dotyku 44 px (na stronie było 40, pomiar 1.12)');
});

test('(6) zero zapytań i nic na serwer: blok karty nie pyta bazy ani sieci; plik dociągany dopiero po dotknięciu „Udostępnij ›”; imię tylko z danych', () => {
  assert.ok(BLOK.length > 4000);
  assert.doesNotMatch(BLOK, /\.rpc\(|fetch\(|\.from\(|sendBeacon|XMLHttpRequest|localStorage/);
  assert.match(AKCJA, /el\.src = "js\/akcja-wklad-karta\.mjs"; el\.async = true; el\.onload = pokaz;/);
  assert.doesNotMatch(BLOK.replace(/dla-fabianka\.html/g, ''), /Fabian|Jan\b/, 'w karcie nie ma żadnego imienia z kodu (adres strony akcji jak dotąd)');
  assert.match(BLOK, /var u = daneUlicy\(d\)/, 'nazwa ulicy tylko przez daneUlicy (imię z licznika w dopełniaczu)');
});
