/* BLIZNA 558 (Filip 9.12.2026, runda 3 zakładki Forma, paczka C): emblematy stanów.
   Karta formy na górze dostaje JEDEN emblemat, zależny od zdania, które pokazuje. Zasady, których pilnuje ten plik:
   1) wybór emblematu wynika z tej samej tabeli co zdanie (stała EMBLEMATY obok PROGI i ZDANIA w js/forma-zdanie.mjs), nie z osobnych warunków:
      stan zwykły → zmeczony, w-rytmie, wypoczety; wyjątek z własną grafiką (kontuzja, próg danych, start) ZASTĘPUJE emblemat stanu;
      wyjątek bez grafiki (sygnał z zegarka, zmęczenie bardzo wysokie) zostaje przy emblemacie stanu;
   2) emblemat to ozdoba: pusty alt, aria-hidden, stałe wymiary; na karcie górnej bez leniwego ładowania, w sekcji rekordów leniwie;
   3) układ (a) z poprawką: emblemat pływa po prawej od pierwszej linii zdania, tekst go opływa, blok zamyka pływanie (karta ma wysokość
      większego z dwojga: zdania albo emblematu);
   4) pliki: siedem kwadratów 192 px w assets/ui/forma/ o sumach z listy okna 2, bez wersji poziomych; w pamięci podręcznej SW,
      a SW naprawdę je stamtąd oddaje (sam wpis precache bez gałęzi w fetch byłby martwy). */
'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MODUL = czytaj('js/forma-zakladka.mjs'), ZDANIA = czytaj('js/forma-zdanie.mjs'), STRONA = czytaj('zawodnik.html'), SW = czytaj('sw.js');
const goly = (x) => JSON.parse(JSON.stringify(x));
/* sumy z listy okna 2 (forma/grafiki/final/LISTA.md, 9.12.2026) */
const SUMY = {
  'forma-zmeczony.webp': '3b8ea1a39db819a414628402cd843a8bef63f9d63f12d5c80cf4873212970508',
  'forma-w-rytmie.webp': '57264206b901f47dea17aa32196914233c3fd7ef94e014bf9981da17f2f76831',
  'forma-wypoczety.webp': '02664c2a3ab0a975c0889529284e5f75bae3d78049ab2634a534559a78cbb484',
  'forma-kontuzja.webp': '7359f141137da280f75481d1d2258542f69a868a29a9fbe6391c9e1d76aae2fd',
  'forma-malo-danych.webp': '28ddcc758a1add42b4c94fc87dff748287dc5c7100fdb17f4c014e42b493f0ed',
  'forma-start.webp': 'cd22cd460332299d2c164f483fe9bdad4037d6f43cd988dea4e9be5eb4c6ef78',
  'forma-rekordy.webp': 'a0265fb662d6461afc907ab7e23f7884249e38ca7c478f38ae0394bda6f364f1'
};
/* wzorzec niezależny od modułu: emblemat stanu i emblemat wyjątku */
const STAN = { zmeczony: 'zmeczony', rytm: 'w-rytmie', swiezy: 'wypoczety' }, WYJ = { kontuzja: 'kontuzja', prog: 'malo-danych', start: 'start' };
const FORMA = { zmeczony: -18, rytm: 0, swiezy: 12 }, KOND = { rosnie: [60, 50], stoi: [60, 60], spada: [48, 61] };

class El {
  constructor(tag) { this.tagName = String(tag).toUpperCase(); this.children = []; this.parentNode = null; this.style = {}; this.attrs = {}; this.className = ''; this.hidden = false; this._t = ''; this.id = ''; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.push(c); return c; }
  removeChild(c) { const i = this.children.indexOf(c); if (i < 0) throw new Error('removeChild: nie dziecko'); this.children.splice(i, 1); c.parentNode = null; return c; }
  get firstChild() { return this.children[0] || null; }
  set textContent(v) { this.children.forEach((c) => { c.parentNode = null; }); this.children = []; this._t = String(v); }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join(''); }
  set innerHTML(v) { throw new Error('innerHTML w zakładce Forma: ' + String(v).slice(0, 40)); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener() {}
  querySelectorAll() { return []; }
}
function szukaj(e, f, out) { if (f(e)) out.push(e); e.children.forEach((c) => szukaj(c, f, out)); return out; }
function swiat(zdania) {
  const root = new El('body');
  const dodaj = (rodzic, tag, id, klasa) => { const e = new El(tag); e.id = id || ''; e.className = klasa || ''; rodzic.appendChild(e); return e; };
  dodaj(root, 'div', 'fz-forma-karta').hidden = true;
  const w = dodaj(root, 'div', 'fz-w-rekordy', 'fz-w'), n = dodaj(w, 'button', 'fz-n-rekordy', 'fz-wn'); n.setAttribute('aria-expanded', 'false'); dodaj(n, 'em', 'fz-l-rekordy');
  const c = dodaj(w, 'div', 'fz-c-rekordy', 'fz-wc'); c.hidden = true; dodaj(c, 'div', 'fz-rekordy-gl', 'fz-rek-gl').hidden = true; dodaj(c, 'div', 'fz-rekordy-kafle', 'fz-rekordy');
  const doc = { createElement: (t) => new El(t), createTextNode: (t) => { const e = new El('#text'); e._t = String(t); return e; }, getElementById: (id) => szukaj(root, (e) => e.id === id, [])[0] || null };
  const g = vm.createContext({ document: doc, localStorage: { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 }, navigator: { onLine: true }, console });
  vm.runInContext(zdania === undefined ? ZDANIA : zdania, g, { filename: 'js/forma-zdanie.mjs' });
  vm.runInContext(MODUL, g, { filename: 'js/forma-zakladka.mjs' });
  return { F: g.BM_FORMA_ZAKLADKA, Z: g.BM_FORMA_ZDANIE, doc, $: doc.getElementById, klasa: (k, od) => szukaj(od || root, (e) => (' ' + e.className + ' ').includes(' ' + k + ' '), []) };
}
const forma = (tsb, ctl, ctl30, logow, inne) => Object.assign({ ctl, atl: ctl - tsb, tsb, ctl30, logow: logow === undefined ? 30 : logow, bezCzasu: 0, wykres: true, tygodnie: [{ trimp: 100 }], zegarek: null, starty: [] }, inne || {});

test('(1) zdanie → emblemat dla wszystkich wierszy tabeli: stan zwykły, wyjątek z grafiką zastępuje stan, wyjątek bez grafiki zostaje przy stanie', () => {
  const { Z } = swiat();
  assert.deepEqual(goly(Z.EMBLEMATY), { katalog: 'assets/ui/forma/', bok: 76, bokSekcji: 64, stan: STAN, wyjatek: WYJ, sekcja: { rekordy: 'rekordy' } });
  assert.deepEqual(Object.keys(goly(Z.EMBLEMATY.stan)).sort(), Object.keys(goly(Z.NAZWY)).filter((k) => k !== 'brak').sort(), 'każdy stan z tabeli ma emblemat');
  const widziane = new Set(), wiersze = new Set();
  /* każdy wiersz ZDANIA (stan × kierunek) w każdym wariancie konta */
  for (const klucz of Object.keys(goly(Z.ZDANIA))) {
    const [stan, kier] = klucz.split('|'), [k, k30] = KOND[kier], baza = { treningow: 40, forma: FORMA[stan], kondycja: k, kondycja30: k30 };
    for (const [opis, zm, wyj] of [['zwykłe', {}, null], ['z trenerem', { trener: true, planDzis: 'Spokojny 8 km' }, null], ['kontuzja', { kontuzja: true }, 'kontuzja'], ['kontuzja z trenerem', { kontuzja: true, trener: true }, 'kontuzja'],
      ['start za 5 dni', { startZaDni: 5 }, stan === 'swiezy' ? 'start' : null], ['start dziś', { startZaDni: 0 }, stan === 'swiezy' ? 'start' : null], ['start za 15 dni', { startZaDni: 15 }, null],
      ['kontuzja i start', { kontuzja: true, startZaDni: 3 }, 'kontuzja'], ['sygnał z zegarka', { zegarek: true }, 'zegarek'], ['zegarek i kontuzja', { zegarek: true, kontuzja: true }, 'zegarek']]) {
      const z = Z.zdanie(Object.assign({}, baza, zm)), et = klucz + ' / ' + opis;
      assert.equal(z.stan, stan, et); assert.equal(z.wyjatek, wyj, et);
      assert.equal(z.emblemat, WYJ[wyj] || STAN[stan], et + ': emblemat');
      if (!wyj || wyj === 'kontuzja') { assert.equal(z.kierunek, kier, et); assert.ok(Z.ZDANIA[klucz].some((t) => t && z.zdanie === t.replace('{X}', String(Math.round(Math.abs(z.procent))))), et + ': zdanie z tego samego wiersza tabeli'); wiersze.add(klucz); }
      widziane.add(z.emblemat);
    }
  }
  assert.equal(wiersze.size, 9, 'wszystkie wiersze tabeli zdań');
  /* wiersze WYJATKI */
  const zm = Z.zdanie({ treningow: 40, forma: Z.PROGI.bardzoZmeczony - 1, kondycja: 60, kondycja30: 50 }); assert.equal(zm.wyjatek, 'bardzo'); assert.equal(zm.zdanie, Z.WYJATKI.bardzo[0]); assert.equal(zm.emblemat, 'zmeczony', 'zmęczenie bardzo wysokie: emblemat stanu');
  assert.equal(Z.zdanie({ treningow: 40, forma: -40, kondycja: 60, kondycja30: 50, trener: true }).emblemat, 'zmeczony'); assert.equal(Z.zdanie({ treningow: 40, forma: -40, kondycja: 60, kondycja30: 50, kontuzja: true }).emblemat, 'zmeczony', 'bardzo wysokie ma pierwszeństwo przed kontuzją, jak w zdaniu');
  for (const n of [0, 1, Z.PROGI.progDanych - 1]) { const z = Z.zdanie({ treningow: n, forma: 5, kondycja: 10, kondycja30: 10, kontuzja: true, startZaDni: 2 }); assert.equal(z.wyjatek, 'prog'); assert.equal(z.emblemat, 'malo-danych', 'próg danych przed kontuzją i startem: ' + n); widziane.add(z.emblemat); }
  assert.equal(Z.zdanie({ treningow: Z.PROGI.progDanych, forma: 0, kondycja: 10, kondycja30: 10 }).emblemat, 'w-rytmie', 'od progu danych emblemat stanu');
  assert.equal(Z.zdanie({ treningow: 40, forma: null }).emblemat, 'malo-danych', 'brak liczby formy to też próg danych');
  assert.equal(Z.zdanie({ treningow: 12, forma: 12, kondycja: 60, kondycja30: 60, startZaDni: Z.PROGI.startDni }).emblemat, 'start'); assert.equal(Z.zdanie({ treningow: 12, forma: 12, kondycja: 60, kondycja30: 60, startZaDni: Z.PROGI.startDni + 1 }).emblemat, 'wypoczety');
  assert.equal(Z.zdanie({ treningow: 12, forma: 12, kondycja: 60, kondycja30: 60, startZaDni: 0 }).zdanie, Z.WYJATKI.startDzis);
  /* sygnał z zegarka pod progiem danych: nie ma stanu, więc emblemat progu danych (blizna-559; karta bez emblematu wyglądałaby jak błąd) */
  const zg = Z.zdanie({ treningow: 2, forma: null, zegarek: true }); assert.equal(zg.wyjatek, 'zegarek'); assert.equal(zg.stan, null); assert.equal(zg.emblemat, 'malo-danych');
  assert.equal(Z.zdanie().emblemat, 'malo-danych'); assert.equal(Z.zdanie(null).emblemat, 'malo-danych');
  assert.deepEqual([...widziane].sort(), ['kontuzja', 'malo-danych', 'start', 'w-rytmie', 'wypoczety', 'zmeczony'], 'sześć emblematów karty, każdy osiągalny');
  /* jedno miejsce wyboru: w funkcji zdania, z tej samej gałęzi co tekst; zakładka nie zna nazw emblematów */
  assert.equal(ZDANIA.split('emblemat: ').length - 1, 1); assert.ok(ZDANIA.includes('emblemat: EMBLEMATY.wyjatek[wyj] || EMBLEMATY.stan[stan] || EMBLEMATY.wyjatek.prog,'));
  for (const n of ['malo-danych', 'w-rytmie', 'wypoczety', 'forma-rekordy']) assert.ok(!MODUL.includes(n), 'zakładka nie wybiera emblematu sama: ' + n);
  assert.doesNotMatch(STRONA, /forma-(zmeczony|w-rytmie|wypoczety|kontuzja|malo-danych|start|rekordy)\.webp/);
});

test('(2) karta formy: emblemat przed zdaniem w jednym bloku (pływa, tekst go opływa); ozdoba ze stałymi wymiarami, bez leniwego ładowania', () => {
  const s = swiat(), blok = () => s.klasa('fz-zd-blok', s.$('fz-forma-karta'));
  const rysuj = (ff, k) => { const z = s.F.kartaFormy(s.doc, ff, k || {}, '2026-12-08'); const b = blok(); assert.equal(b.length, 1); return { z, b: b[0], kl: b[0].children.map((e) => e.className), img: b[0].children.filter((e) => e.tagName === 'IMG') }; };
  for (const [tsb, k, nazwa] of [[-18, {}, 'zmeczony'], [0, {}, 'w-rytmie'], [12, {}, 'wypoczety'], [12, { kontuzja: true }, 'kontuzja'], [0, { trener: true, planDzis: 'Spokojny 8 km' }, 'w-rytmie']]) {
    const r = rysuj(forma(tsb, 60, 60), k);
    assert.equal(r.z.emblemat, nazwa); assert.deepEqual(r.kl, ['fz-emblemat', 'fz-zdanie'], nazwa + ': emblemat PRZED zdaniem, w tym samym bloku');
    assert.deepEqual(goly(r.img[0].attrs), { src: 'assets/ui/forma/forma-' + nazwa + '.webp', alt: '', 'aria-hidden': 'true', width: '76', height: '76', decoding: 'async' }, nazwa);
    assert.equal(r.b.parentNode.className, 'fz-karta fz-forma'); assert.equal(r.b.parentNode.children[0].className, 'fz-forma-gl', 'pigułka stanu nad blokiem');
    assert.equal(s.klasa('fz-emblemat', s.$('fz-forma-karta')).length, 1, 'jeden emblemat na kartę');
    assert.deepEqual(s.klasa('fz-pasek3', s.$('fz-forma-karta')).map((e) => e.parentNode.className), ['fz-karta fz-forma'], 'pasek stref poza blokiem, pod nim');
    assert.deepEqual(s.klasa('fz-plan', s.$('fz-forma-karta')).map((e) => e.parentNode.className), k.planDzis ? ['fz-karta fz-forma'] : []);
  }
  const start = rysuj(forma(12, 60, 60, 30, { starty: ['2026-12-13'] })); assert.equal(start.z.emblemat, 'start'); assert.equal(start.img[0].attrs.src, 'assets/ui/forma/forma-start.webp');
  /* pod progiem danych: emblemat, licznik, zdanie */
  const malo = rysuj(forma(null, 0, 0, 3)); assert.deepEqual(malo.kl, ['fz-emblemat', 'fz-licznik', 'fz-zdanie']); assert.equal(malo.img[0].attrs.src, 'assets/ui/forma/forma-malo-danych.webp'); assert.equal(malo.img[0].attrs.loading, undefined);
  /* blizna-559: sygnał z zegarka pod progiem danych też ma emblemat (mało danych) */
  const zeg = rysuj(forma(null, 0, 0, 2), { zegarek: true }); assert.equal(zeg.z.wyjatek, 'zegarek'); assert.equal(zeg.z.emblemat, 'malo-danych'); assert.deepEqual(zeg.kl, ['fz-emblemat', 'fz-licznik', 'fz-zdanie']);
  /* kolejne rysowanie nie dokłada drugiego emblematu */
  rysuj(forma(12, 60, 60)); rysuj(forma(-18, 60, 60)); assert.deepEqual(s.klasa('fz-emblemat', s.$('fz-forma-karta')).map((e) => e.attrs.src), ['assets/ui/forma/forma-zmeczony.webp']);
  /* starszy moduł zdań bez stałej (stara kopia w pamięci podręcznej): karta bez emblematu, zdanie zostaje */
  const stary = swiat(ZDANIA.replace('NAZWY: NAZWY, EMBLEMATY: EMBLEMATY,', 'NAZWY: NAZWY,'));
  assert.equal(stary.Z.EMBLEMATY, undefined); stary.F.kartaFormy(stary.doc, forma(12, 60, 60), {}, '2026-12-08');
  assert.deepEqual(stary.klasa('fz-zd-blok', stary.$('fz-forma-karta'))[0].children.map((e) => e.className), ['fz-zdanie']);
  /* style: pływanie po prawej, stały wymiar, blok zamyka pływanie; odstęp od tekstu 12 px; nad blokiem 10 px (pigułka), pod nim min. 8 px (plan) i 14 px (pasek) */
  assert.ok(STRONA.includes('    .fz-zd-blok{display:flow-root;}\n'));
  assert.ok(STRONA.includes('    .fz-zd-blok .fz-emblemat{float:right;width:76px;height:76px;margin:0 0 0 12px;}\n'));
  assert.ok(STRONA.includes('    .fz-emblemat{display:block;pointer-events:none;user-select:none;}\n'));
  assert.match(STRONA, /\.fz-forma-gl\{[^}]*margin-bottom:10px;/); assert.match(STRONA, /\.fz-plan\{[^}]*margin-top:8px;/); assert.match(STRONA, /\n {4}\.fz-pasek3\{margin-top:14px;\}/);
  assert.doesNotMatch(STRONA, /\.fz-zdanie\{[^}]*(overflow:|display:)/, 'zdanie nie może tworzyć własnego kontekstu, bo przestałoby opływać emblemat');
});

test('(3) „Twoje rekordy”: emblemat w nagłówku rozwiniętej sekcji, leniwie, raz', () => {
  const s = swiat(), gl = s.$('fz-rekordy-gl'), R = { skrot: '32,1 km', kafle: [{ n: '32,1', j: 'km', et: 'najdłuższy bieg', pod: '' }] };
  s.F.rekordy(s.doc, R); s.F.rekordy(s.doc, R);
  assert.equal(gl.hidden, false); assert.equal(gl.children.length, 1, 'jeden emblemat także po drugim rysowaniu');
  assert.deepEqual(goly(gl.children[0].attrs), { src: 'assets/ui/forma/forma-rekordy.webp', alt: '', 'aria-hidden': 'true', width: '64', height: '64', decoding: 'async', loading: 'lazy' });
  assert.equal(gl.children[0].className, 'fz-emblemat'); assert.equal(s.$('fz-rekordy-kafle').children.length, 1);
  s.F.rekordy(s.doc, { skrot: 'x', kafle: [] }); assert.equal(s.$('fz-w-rekordy').hidden, true);
  const stary = swiat(ZDANIA.replace('NAZWY: NAZWY, EMBLEMATY: EMBLEMATY,', 'NAZWY: NAZWY,')); stary.F.rekordy(stary.doc, R);
  assert.equal(stary.$('fz-rekordy-gl').hidden, true); assert.equal(stary.$('fz-rekordy-gl').children.length, 0); assert.equal(stary.$('fz-rekordy-kafle').children.length, 1);
  assert.ok(STRONA.includes('<div class="fz-wc" id="fz-c-rekordy" hidden><div class="fz-rek-gl" id="fz-rekordy-gl" hidden></div><div class="fz-rekordy" id="fz-rekordy-kafle"></div>'));
  assert.ok(STRONA.includes('    .fz-rek-gl{display:flex;justify-content:center;padding:0 6px 8px;}\n    .fz-rek-gl .fz-emblemat{width:64px;height:64px;}\n'));
});

test('(4) pliki: siedem kwadratów 192 px o sumach z listy, bez wersji poziomych; każdy emblemat ze stałej ma plik', () => {
  const kat = path.join(KORZEN, 'assets/ui/forma'), pliki = fs.readdirSync(kat).sort();
  assert.deepEqual(pliki, Object.keys(SUMY).sort());
  for (const f of pliki) {
    const b = fs.readFileSync(path.join(kat, f));
    assert.equal(crypto.createHash('sha256').update(b).digest('hex'), SUMY[f], f);
    assert.equal(b.toString('latin1', 0, 4) + b.toString('latin1', 8, 12), 'RIFFWEBP', f); assert.ok(b.length < 20000, f + ': ' + b.length + ' B');
    /* VP8X: szerokość i wysokość minus 1 w bajtach 24–29, flaga alfa w bajcie 20 */
    assert.equal(b.toString('latin1', 12, 16), 'VP8X', f); assert.equal(b.readUIntLE(24, 3) + 1, 192, f); assert.equal(b.readUIntLE(27, 3) + 1, 192, f); assert.ok(b[20] & 0x10, f + ': kanał alfa');
  }
  const { Z } = swiat(), E = goly(Z.EMBLEMATY), nazwy = Object.values(E.stan).concat(Object.values(E.wyjatek), Object.values(E.sekcja));
  assert.deepEqual(nazwy.map((n) => 'forma-' + n + '.webp').sort(), pliki, 'stała i katalog mówią o tych samych plikach');
  assert.equal(E.katalog, 'assets/ui/forma/');
});

test('(5) SW: emblematy w pamięci podręcznej (opcjonalne, nie wstrzymują instalacji) i oddawane z niej; zakres zmian w sw.js to same dodane linie', () => {
  const opc = /const OPTIONAL_PRECACHE_URLS = \[\n([\s\S]*?)\n\];/.exec(SW)[1], wym = /const PRECACHE_URLS = \[\n([\s\S]*?)\n\];/.exec(SW)[1];
  const wpisy = [...opc.matchAll(/'(\/assets\/ui\/forma\/[^']+)'/g)].map((m) => m[1]).sort();
  assert.deepEqual(wpisy, Object.keys(SUMY).map((f) => '/assets/ui/forma/' + f).sort());
  assert.ok(!wym.includes('/assets/ui/forma/'), 'ozdoba nie może być wymagana do instalacji SW');
  assert.match(opc, /'\/icon-192\.png',\n {2}'\/icon-512\.png'$/, 'dotychczasowe wpisy bez zmian');
  const f = /function isStaticAsset\(request, url\) \{[\s\S]*?\n\}\n/.exec(SW)[0];
  const jest = vm.runInNewContext('(' + f.replace('function isStaticAsset', 'function') + ')', { self: { location: { origin: 'https://x.test' } } });
  const pyt = (p, o) => jest({}, new URL((o || 'https://x.test') + p));
  for (const n of Object.keys(SUMY)) assert.equal(pyt('/assets/ui/forma/' + n), true, n);
  assert.equal(pyt('/assets/ui/banery/baner-index-01.webp'), false, 'inne webp jak dotąd poza tą gałęzią'); assert.equal(pyt('/assets/ui/forma/pod/forma-start.webp'), false);
  assert.equal(pyt('/assets/ui/forma/forma-start.webp', 'https://inny.test'), false); assert.equal(pyt('/x/assets/ui/forma/forma-start.webp'), false); assert.equal(pyt('/assets/ui/forma/forma-start.webp.bak'), false);
  assert.equal(pyt('/sb' + '.js'), true); assert.equal(pyt('/'), true); assert.equal(pyt('/zawodnik.html'), true);
  /* pomocnik zakresu zdejmuje dokładnie linie tej paczki */
  const { swBezKartyKm } = require('./_zakres-karta-km.js'), bez = swBezKartyKm(SW);
  assert.ok(!bez.includes('assets/ui/forma') && !bez.includes('blizna-558')); assert.equal(SW.split('\n').length - bez.split('\n').length, 21, '(21: plus wpis js/plan-prosby.mjs, blizna 608, i dwie linie komentarza drugiej prośby o wpuszczenie, blizna 638) siedem wpisów i jedna linia w isStaticAsset z tej paczki oraz cztery starsze linie modułów i dwie linie css/styl-biegamy.css (blizna 594) i dwie linie js/dialogi.js (blizna 594b) i jedna linia css/plan.css (blizna 597b) i jedna linia css/trener.css (blizna 601b) (od 568 także moduł karty „Paliwo na dziś”)');
  assert.ok(bez.includes("    return /\\.(html|css|m?js|png|jpg|jpeg|svg|ico|woff2?|ttf|json)$/i.test(url.pathname)\n      || url.pathname === '/';"));
  const t0 = czytaj('tests/blizna-558-forma-emblematy.test.js');
  assert.doesNotMatch(t0, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i); assert.doesNotMatch(t0, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
});
