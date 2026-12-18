// blizna-622b: obrazki ćwiczeń na stanowisku Czesława z tej samej listy co aplikacja.
// Pilnuje:
//   1  jedna lista: obrazki (img, frames, opcjonalnie anim) są tylko w js/cwiczenia-nazwy.mjs; zawodnik.html dokleja je w bloku M3c,
//      a karta ćwiczenia i obwód (CIRCUIT._showMedia) dostają te same pliki co przed zmianą (aplikacja bez zmian w wyglądzie);
//   2  obraz(N, id): kolejność jak w obwodzie aplikacji (klatki, film ze zdjęciem w zapasie, zdjęcie), adres tylko biegamy-assets,
//      nazwa pliku tylko według wzoru, brak = null;
//   3  stanowisko na atrapie strony: miniatury przed treningiem, duży obrazek w trakcie (przygotowanie i praca: bieżące, przerwa: następne),
//      klatki, film z powrotem do zdjęcia, pauza filmu, brak obrazka i błąd pliku = sama nazwa bez pustej ramki, sprzątanie po treningu;
//   4  losowe przejścia: pole obrazka zawsze pokazuje ćwiczenie z ekranu albo nic, poza treningiem puste, bez nowych zegarów;
//   5  arkusz i strona: pole 320 px bez tła i obramowania obok licznika, pasek klatek co 700 ms, pauza, „mniej ruchu”, układ bloku „trwa”;
//   6  bez nowych adresów i danych; zdania Czesława te same co przed 622b, więc funkcja czeslaw-glos nie wymaga wdrożenia.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');

const KORZEN = path.join(__dirname, '..');
const czytaj = (...p) => fs.readFileSync(path.join(KORZEN, ...p), 'utf8').replace(/\r\n/g, '\n');
const NAZWY_PLIK = czytaj('js', 'cwiczenia-nazwy.mjs');
const TRENING_PLIK = czytaj('js', 'czeslaw-trening.mjs');
const HTML = czytaj('zawodnik.html');
const DEMO = czytaj('czeslaw-demo.html');
const CSS = czytaj('css', 'czeslaw-trening.css');

vm.runInThisContext(NAZWY_PLIK, { filename: 'cwiczenia-nazwy.mjs' });
vm.runInThisContext(TRENING_PLIK, { filename: 'czeslaw-trening.mjs' });
const N = globalThis.BM_CWICZENIA_NAZWY, T = globalThis.BM_CZESLAW_TRENING;
const klon = (x) => JSON.parse(JSON.stringify(x));
const bezKomentarzy = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const wytnij = (od, doT) => { const a = HTML.indexOf(od), b = HTML.indexOf(doT, a + 1); assert.ok(a > -1 && b > a, od); return HTML.slice(a, b); };
const ADRES = 'https://filipjanczak1989-png.github.io/biegamy-assets/';
const K = (nazwa) => ['1', '2', '3'].map((n) => 'exercise-' + nazwa + '-' + n + '.webp');

/* pliki z EXERCISES w zawodnik.html przed 622b (main 61250d44): aplikacja ma dostać dokładnie te */
const PRZED = {
  przysiad: { img: 'exercise-przysiad.webp' }, wykrok: { img: 'exercise-wykrok.webp' }, wykrokRotacja: { img: 'exercise-wykrok-rotacja.webp' },
  mostek: { img: 'exercise-mostek.webp' }, mostekJednonoz: { img: 'exercise-mostek-jednonoz.webp' }, plank: { img: 'exercise-plank.webp' },
  plankBok: { img: 'exercise-plank-bok.webp' }, deadBug: { img: 'exercise-dead-bug.webp' }, jaskolka: { img: 'exercise-jaskolka.webp' },
  wspiecia: { img: 'exercise-wspiecia.webp' }, pompki: { frames: K('pompki') }, pompkiKolana: { frames: K('pompki-kolana') },
  superman: { frames: K('superman') }, pompkiDiament: { frames: K('pompki-diament') }, brzuszki: { frames: K('brzuszki') },
  russianTwist: { frames: K('russian-twist') }
};

/* ── 1. jedna lista, aplikacja bez zmian ── */
function aplikacja(dane) {
  const el = {};
  const E = (id) => el[id] || (el[id] = { id, src: '', textContent: '', innerHTML: '', className: '', value: '', style: {}, disabled: false,
    removeAttribute(n) { if (n === 'src') this.src = ''; }, pause() {}, play() { this.gra = true; }, getBoundingClientRect: () => ({}) });
  const odstepy = [];
  const Anim = { _playBreathCue: () => {}, _playSuccess: () => {} }, navigator = { vibrate: () => true };
  const ctx = {
    window: { BM_CWICZENIA_NAZWY: dane, assetUrl: (x) => x, matchMedia: () => ({ matches: false }), icHtml: () => '', ikonyWTekscie: (b, t) => { b.textContent = t; }, formaCalories: () => 0, Anim, navigator },
    document: { getElementById: E, querySelectorAll: () => [], createElement: () => ({ style: {} }) },
    localStorage: { getItem: () => null, setItem: () => {} }, navigator, Anim, console,
    setInterval: (f, ms) => { odstepy.push({ f, ms }); return odstepy.length; }, clearInterval: () => {}, setTimeout: () => 1,
    getComputedStyle: () => ({ strokeDashoffset: '0' }), requestAnimationFrame: () => {}, _wagaSwoja: async () => {}, _athleteId: null, sb: null
  };
  vm.runInNewContext(wytnij('const EX_BASE = ', 'const BREATH = {') + ';globalThis.S = { EX_BASE, EXERCISES, PROGRAMS, CIRCUIT, renderExerciseCard };', ctx);
  return { S: ctx.S, E, odstepy };
}
test('(1) jedna lista: obrazki tylko w js/cwiczenia-nazwy.mjs, karta i obwód aplikacji dostają te same pliki co przed zmianą', () => {
  assert.deepStrictEqual(klon(N.obrazy), PRZED, 'te same pliki co w EXERCISES przed 622b');
  assert.deepStrictEqual(Object.keys(N.obrazy), Object.keys(N.cwiczenia), 'każde ćwiczenie ma obrazek, w kolejności nazw');
  const slownik = wytnij('const EXERCISES = {', '\n};');
  assert.ok(!/\b(img|frames|anim)\s*:/.test(slownik), 'EXERCISES bez obrazków');
  assert.strictEqual(slownik.split('\n').filter((l) => /^ {2}\w+: +\{ cat:'[a-z]+', desc:'/.test(l)).length, 16, 'każde ćwiczenie: kategoria, opis, partie');
  const kodCiala = wytnij('const EX_BASE = ', 'const BREATH = {').replace(/const PROGRAMS = \[[\s\S]*?\];/, '');
  assert.deepStrictEqual(kodCiala.match(/exercise-[a-z0-9-]+\.(webp|webm|png|jpe?g)/g), null, 'nazw plików ćwiczeń nie ma w kodzie Ciała (okładki programów zostają w PROGRAMS)');
  assert.match(HTML, /\n {2}Object\.keys\(N\.obrazy \|\| \{\}\)\.forEach\(function \(k\) \{ const o = N\.obrazy\[k\]; if \(!EXERCISES\[k\] \|\| !o\) return; if \(typeof o\.img === 'string'\) EXERCISES\[k\]\.img = o\.img; if \(Array\.isArray\(o\.frames\)\) EXERCISES\[k\]\.frames = o\.frames\.slice\(\); if \(typeof o\.anim === 'string'\) EXERCISES\[k\]\.anim = o\.anim; \}\);   \/\* blizna-622b \*\/\n/);

  const { S, E, odstepy } = aplikacja(N);
  assert.strictEqual(S.EX_BASE, ADRES);
  assert.strictEqual(T.OBRAZY_ADRES, S.EX_BASE, 'stanowisko bierze obrazki z tego samego adresu co aplikacja');
  for (const [k, o] of Object.entries(PRZED)) {
    const ex = S.EXERCISES[k];
    assert.deepStrictEqual(klon({ img: ex.img, frames: ex.frames, anim: ex.anim }), o, k);
    assert.ok(S.renderExerciseCard(ex, false).includes('<img class="cw-obraz" src="' + ADRES + (o.frames ? o.frames[0] : o.img) + '" alt="" loading="lazy" onerror="cwBrakZdjecia(this)">'), k + ': karta jak przed 622b');
  }
  assert.notStrictEqual(S.EXERCISES.pompki.frames, N.obrazy.pompki.frames, 'aplikacja dostaje kopię klatek, nie tablicę z pliku');
  S.CIRCUIT.st = { frameTimer: null };
  S.CIRCUIT._showMedia(S.EXERCISES.pompki);
  assert.strictEqual(E('circuit-img').src, ADRES + 'exercise-pompki-1.webp');
  assert.strictEqual(odstepy[odstepy.length - 1].ms, 700);
  odstepy[odstepy.length - 1].f();
  assert.strictEqual(E('circuit-img').src, ADRES + 'exercise-pompki-2.webp', 'obwód przełącza klatki z pliku');
  S.CIRCUIT._showMedia(S.EXERCISES.mostek);
  assert.deepStrictEqual([E('circuit-img').src, E('circuit-img').style.display], [ADRES + 'exercise-mostek.webp', 'block'], 'zdjęcie z pliku');

  const zFilmem = klon(N); zFilmem.obrazy.plank.anim = 'exercise-plank.webm';
  const w = aplikacja(zFilmem);
  w.S.CIRCUIT.st = { frameTimer: null };
  w.S.CIRCUIT._showMedia(w.S.EXERCISES.plank);
  assert.deepStrictEqual([w.E('circuit-video').src, w.E('circuit-video').gra, w.S.EXERCISES.plank.img], [ADRES + 'exercise-plank.webm', true, 'exercise-plank.webp'], 'opcjonalny film z pliku gra w obwodzie jak dawne anim, zdjęcie zostaje');
  const bez = aplikacja(Object.assign(klon(N), { obrazy: undefined }));
  assert.strictEqual(bez.S.EXERCISES.pompki.frames, undefined, 'stary plik bez obrazków: aplikacja się nie wykłada (karta pokaże hantlę)');
  assert.match(bez.S.renderExerciseCard(bez.S.EXERCISES.mostek, false), /onerror="cwBrakZdjecia\(this\)"/);
});

/* ── 2. obraz() ── */
test('(2) obraz(): kolejność jak w obwodzie aplikacji, adres tylko biegamy-assets, nazwa pliku tylko według wzoru', () => {
  const A = (x) => ADRES + x;
  assert.deepStrictEqual(klon(T.obraz(N, 'pompki')), { klatki: K('pompki').map(A), film: '', miniatura: A('exercise-pompki-1.webp') });
  assert.deepStrictEqual(klon(T.obraz(N, 'mostek')), { klatki: [A('exercise-mostek.webp')], film: '', miniatura: A('exercise-mostek.webp') });
  const X = (o) => klon(T.obraz({ obrazy: { x: o } }, 'x'));
  assert.deepStrictEqual(X({ img: 'a.webp', anim: 'a.webm' }), { klatki: [A('a.webp')], film: A('a.webm'), miniatura: A('a.webp') }, 'film, zdjęcie w zapasie i na miniaturze');
  assert.deepStrictEqual(X({ anim: 'a.mp4' }), { klatki: [], film: A('a.mp4'), miniatura: '' }, 'sam film: bez zapasu i bez miniatury');
  assert.deepStrictEqual(X({ frames: ['a-1.webp', 'a-2.png'], anim: 'a.webm', img: 'a.jpg' }), { klatki: [A('a-1.webp'), A('a-2.png')], film: '', miniatura: A('a-1.webp') }, 'klatki przed filmem i zdjęciem, jak CIRCUIT._showMedia');
  assert.deepStrictEqual(X({ frames: ['a-1.webp', '../b.webp'], img: 'a.jpeg' }), { klatki: [A('a.jpeg')], film: '', miniatura: A('a.jpeg') }, 'jedna zła klatka: klatki odpadają całe, zostaje zdjęcie');
  assert.deepStrictEqual(X({ frames: [], img: 'a.webp' }).klatki, [A('a.webp')]);
  for (const zly of ['../a.webp', 'https://example.com/a.webp', '//example.com/a.webp', 'a.svg', 'a.webp?x=1', 'a.webp#x', 'A.webp', 'a b.webp', 'a/b.webp', '-a.webp', 'javascript:a.webp', '', ' a.webp', 'a.webp\n', 5, null, ['a.webp']]) {
    assert.strictEqual(T.obraz({ obrazy: { x: { img: zly } } }, 'x'), null, 'zdjęcie ' + JSON.stringify(zly));
    assert.strictEqual(T.obraz({ obrazy: { x: { frames: [zly] } } }, 'x'), null, 'klatka ' + JSON.stringify(zly));
    assert.strictEqual(T.obraz({ obrazy: { x: { anim: typeof zly === 'string' ? zly.replace('.webp', '.webm') : zly } } }, 'x'), null, 'film ' + JSON.stringify(zly));
  }
  assert.strictEqual(T.obraz({ obrazy: { x: { anim: 'a.webp' } } }, 'x'), null, 'film tylko webm albo mp4');
  assert.strictEqual(T.obraz({ obrazy: { x: { img: 'a.webm' } } }, 'x'), null, 'zdjęcie tylko webp, png albo jpg');
  assert.strictEqual(T.obraz({ obrazy: { x: 'a.webp' } }, 'x'), null, 'wpis ćwiczenia musi być obiektem');
  for (const id of ['constructor', '__proto__', 'toString', 'hasOwnProperty', 'nie-ma', '', null, undefined, 5]) assert.strictEqual(T.obraz(N, id), null, String(id));
  for (const d of [null, undefined, {}, { obrazy: null }, { obrazy: 'x' }]) assert.strictEqual(T.obraz(d, 'pompki'), null, JSON.stringify(d));
  for (const k of Object.keys(N.cwiczenia)) { const o = T.obraz(N, k); assert.ok(o && o.miniatura.startsWith(ADRES) && o.klatki.length >= 1 && o.film === '', k); }
});

/* ── 3. stanowisko na atrapie strony ── */
function zegarAtrapa() {
  const aktywne = new Map();
  let nr = 0;
  return {
    aktywne,
    setInterval(f, ms) { assert.strictEqual(ms, 1000, 'jedyny zegar to sekunda obwodu: klatki przesuwa arkusz'); nr++; aktywne.set(nr, f); return nr; },
    clearInterval(id) { aktywne.delete(id); },
    tik(n = 1) { for (let i = 0; i < n; i++) { assert.ok(aktywne.size <= 1); const f = [...aktywne.values()][0]; if (f) f(); } }
  };
}
function atrapaStrony() {
  const dokument = { activeElement: null };
  class El {
    constructor(tag, hidden) {
      this.tagName = String(tag).toUpperCase(); this.hidden = !!hidden; this.disabled = false; this.children = []; this.attrs = {}; this.sluchacze = {};
      this.wlasny = ''; this.className = ''; this.type = ''; this.styl = {}; this.style = { setProperty: (n, v) => { this.styl[n] = String(v); } };
      this.wolania = []; this.granie = null;
    }
    get textContent() { return this.wlasny + this.children.map((c) => c.textContent).join(''); }
    set textContent(v) { this.wlasny = String(v); this.children = []; }
    get firstChild() { return this.children[0] || null; }
    appendChild(c) { this.children.push(c); return c; }
    removeChild(c) { const i = this.children.indexOf(c); if (i < 0) throw new Error('NotFoundError'); this.children.splice(i, 1); return c; }
    setAttribute(n, v) { this.attrs[n] = String(v); }
    getAttribute(n) { return Object.prototype.hasOwnProperty.call(this.attrs, n) ? this.attrs[n] : null; }
    removeAttribute(n) { delete this.attrs[n]; }
    addEventListener(n, f) { (this.sluchacze[n] = this.sluchacze[n] || []).push(f); }
    zdarz(n) { (this.sluchacze[n] || []).forEach((f) => f({ type: n, currentTarget: this })); }
    click(detail = 0) { (this.sluchacze.click || []).forEach((f) => f({ detail, currentTarget: this })); }
    focus() { dokument.activeElement = this; }
    blur() { if (dokument.activeElement === this) dokument.activeElement = null; }
    play() { this.wolania.push('play'); return this.granie || Promise.resolve(); }
    pause() { this.wolania.push('pause'); }
    load() { this.wolania.push('load'); }
  }
  const el = {};
  for (const m of DEMO.matchAll(/<([a-z0-9]+)\b([^>]*)>/g)) {
    const id = /\sid="([^"]+)"/.exec(m[2]);
    if (id) el[id[1]] = new El(m[1], /\shidden(?=\s|$)/.test(m[2]));
  }
  dokument.getElementById = (id) => el[id] || null;
  dokument.createElement = (t) => new El(t, false);
  return { el, dokument };
}
function stanowisko(dane) {
  const { el, dokument } = atrapaStrony(), zegar = zegarAtrapa();
  const t = T.podlacz({ dokument, N: dane || N, zegar, mow: () => {}, cisza: () => {} });
  const pole = el['cz-tr-obraz'], klatki = el['cz-tr-klatki'], film = el['cz-tr-film'];
  const obrazy = () => klatki.children.map((i) => i.getAttribute('src').replace(ADRES, ''));
  const widac = () => (pole.hidden ? 'nic' : !film.hidden ? 'film ' + film.getAttribute('src').replace(ADRES, '') : obrazy().join(' '));
  return { t, el, zegar, pole, klatki, film, obrazy, widac };
}
const mikro = () => new Promise((r) => setImmediate(r));

test('(3a) przed treningiem: mała miniatura przed każdą nazwą; bez obrazka albo przy błędzie pliku sama nazwa', () => {
  const s = stanowisko();
  assert.deepStrictEqual([s.pole.hidden, s.film.hidden, s.klatki.children.length], [true, true, 0], 'w HTML pole i film ukryte, bez stałych obrazków');
  s.t.otworz(); s.t.wybierz('core');
  const li = s.el['cz-tr-lista'].children;
  assert.deepStrictEqual(li.map((x) => [x.children.map((c) => c.tagName + (c.className ? '.' + c.className : '')).join(' '), (x.children[0].getAttribute('src') || '').replace(ADRES, ''), x.children[0].getAttribute('alt'), x.textContent]), [
    ['IMG.cz-tr-miniatura SPAN', 'exercise-plank.webp', '', 'Deska'], ['IMG.cz-tr-miniatura SPAN', 'exercise-plank-bok.webp', '', 'Deska bokiem · każda strona'],
    ['IMG.cz-tr-miniatura SPAN', 'exercise-dead-bug.webp', '', 'Martwy robak'], ['IMG.cz-tr-miniatura SPAN', 'exercise-mostek.webp', '', 'Mostek'],
    ['IMG.cz-tr-miniatura SPAN', 'exercise-brzuszki-1.webp', '', 'Brzuszki'], ['IMG.cz-tr-miniatura SPAN', 'exercise-russian-twist-1.webp', '', 'Skręty tułowia']],
    'miniatura = zdjęcie albo pierwsza klatka; tekst w osobnym elemencie, jak dotąd tylko przez textContent');
  li[1].children[0].zdarz('error');
  assert.deepStrictEqual([li[1].children.map((c) => c.tagName), li[1].textContent], [['SPAN'], 'Deska bokiem · każda strona'], 'plik się nie wczytał: znika miniatura, zostaje nazwa');
  li[1].zdarz('error');
  assert.doesNotThrow(() => { const im = s.el['cz-tr-lista'].children[0].children[0]; im.zdarz('error'); im.zdarz('error'); }, 'drugi błąd tego samego pliku nic nie psuje');
  s.t.otworz(); s.t.wybierz('core');
  assert.strictEqual(s.el['cz-tr-lista'].children.length, 6, 'lista nie rośnie przy ponownym wyborze');
  assert.strictEqual(s.pole.hidden, true, 'przed treningiem dużego obrazka nie ma');

  const bezMartwego = klon(N); delete bezMartwego.obrazy.deadBug; bezMartwego.obrazy.mostek = { img: 'https://example.com/zly.webp' };
  const b = stanowisko(bezMartwego);
  b.t.otworz(); b.t.wybierz('core');
  assert.deepStrictEqual(b.el['cz-tr-lista'].children.map((x) => x.children.map((c) => c.tagName).join(' ')), ['IMG SPAN', 'IMG SPAN', 'SPAN', 'SPAN', 'IMG SPAN', 'IMG SPAN'], 'bez obrazka (albo z adresem spoza wzoru) sama nazwa, bez pustej ramki');
  const film = klon(N); film.obrazy.deadBug = { anim: 'exercise-dead-bug.webm' }; film.obrazy.plank.anim = 'exercise-plank.webm';
  const f = stanowisko(film);
  f.t.otworz(); f.t.wybierz('core');
  assert.deepStrictEqual(f.el['cz-tr-lista'].children.map((x) => x.children.map((c) => (c.getAttribute('src') || c.tagName).replace(ADRES, '')).join(' ')),
    ['exercise-plank.webp SPAN', 'exercise-plank-bok.webp SPAN', 'SPAN', 'exercise-mostek.webp SPAN', 'exercise-brzuszki-1.webp SPAN', 'exercise-russian-twist-1.webp SPAN'], 'sam film bez zdjęcia: bez miniatury; film ze zdjęciem: miniaturą jest zdjęcie');
  const c = stanowisko(Object.assign(klon(N), { obrazy: undefined }));
  c.t.otworz(); c.t.wybierz('gora');
  assert.ok(c.el['cz-tr-lista'].children.every((x) => x.children.length === 1 && x.children[0].tagName === 'SPAN'), 'plik bez obrazków: lista jak w 622');
});

test('(3b) w trakcie: przygotowanie i praca pokazują bieżące ćwiczenie, przerwa następne; pole zmienia się tylko z ćwiczeniem', () => {
  const s = stanowisko();
  s.t.otworz(); s.t.wybierz('core'); s.t.zacznij();
  assert.deepStrictEqual([s.t.stan().etap, s.widac(), s.klatki.hidden, s.klatki.children[0].getAttribute('alt')], ['przygotowanie', 'exercise-plank.webp', false, ''], 'przygotowanie: pierwsze ćwiczenie');
  assert.strictEqual(s.klatki.getAttribute('data-gotowe'), null, 'jedno zdjęcie się nie przesuwa');
  const pierwszy = s.klatki.children[0];
  pierwszy.zdarz('load');
  assert.strictEqual(s.klatki.getAttribute('data-gotowe'), null, 'jedno zdjęcie po wczytaniu też stoi');
  s.zegar.tik(10);
  assert.deepStrictEqual([s.t.stan().etap, s.widac()], ['praca', 'exercise-plank.webp']);
  assert.strictEqual(s.klatki.children[0], pierwszy, 'to samo ćwiczenie: pole bez zmian (bez mignięcia co sekundę)');
  s.zegar.tik(40);
  assert.deepStrictEqual([s.t.stan().etap, s.widac(), s.el['cz-tr-cwiczenie'].textContent], ['przerwa', 'exercise-plank-bok.webp', 'Deska bokiem'], 'przerwa: następne ćwiczenie');
  const drugi = s.klatki.children[0];
  s.zegar.tik(20);
  assert.deepStrictEqual([s.t.stan().etap, s.widac()], ['praca', 'exercise-plank-bok.webp']);
  assert.strictEqual(s.klatki.children[0], drugi, 'z przerwy do pracy tego samego ćwiczenia bez przeładowania');
  pierwszy.zdarz('error');
  assert.strictEqual(s.widac(), 'exercise-plank-bok.webp', 'spóźniony błąd poprzedniego pliku nie rusza obecnego');

  s.t.dalej(); s.t.dalej(); s.t.dalej();
  assert.deepStrictEqual([s.el['cz-tr-cwiczenie'].textContent, s.widac(), s.klatki.styl['--klatek']], ['Brzuszki', 'exercise-brzuszki-1.webp exercise-brzuszki-2.webp exercise-brzuszki-3.webp', '3'], 'klatki jedna pod drugą, liczba klatek dla arkusza');
  assert.strictEqual(s.klatki.getAttribute('data-gotowe'), null, 'pasek stoi, dopóki klatki się nie wczytają');
  s.klatki.children[2].zdarz('load'); s.klatki.children[0].zdarz('load');
  assert.strictEqual(s.klatki.getAttribute('data-gotowe'), null);
  pierwszy.zdarz('load'); drugi.zdarz('load');
  assert.strictEqual(s.klatki.getAttribute('data-gotowe'), null, 'wczytanie starych plików się nie liczy');
  s.klatki.children[1].zdarz('load');
  assert.strictEqual(s.klatki.getAttribute('data-gotowe'), '1', 'wszystkie trzy wczytane: arkusz przesuwa klatki');
  s.t.pauza();
  assert.deepStrictEqual([s.el['cz-tr-trwa'].getAttribute('data-pauza'), s.klatki.getAttribute('data-gotowe'), s.widac()].join('|'), '1|1|exercise-brzuszki-1.webp exercise-brzuszki-2.webp exercise-brzuszki-3.webp', 'pauza: klatki zatrzymuje arkusz (data-pauza), pole zostaje');
  s.t.wznow();
  s.t.dalej();
  assert.deepStrictEqual([s.el['cz-tr-cwiczenie'].textContent, s.klatki.getAttribute('data-gotowe'), s.obrazy()], ['Skręty tułowia', null, K('russian-twist')], 'nowe ćwiczenie: pasek od pierwszej klatki, znów czeka na wczytanie');
  const stare = s.klatki.children.slice();
  stare[0].zdarz('load'); stare[1].zdarz('load');
  s.t.wstecz();
  assert.deepStrictEqual([s.el['cz-tr-cwiczenie'].textContent, s.obrazy(), s.klatki.getAttribute('data-gotowe')], ['Brzuszki', K('brzuszki'), null], 'wstecz w pierwszych sekundach: poprzednie ćwiczenie, jego klatki od nowa');
  stare[2].zdarz('load');
  assert.strictEqual(s.klatki.getAttribute('data-gotowe'), null, 'spóźnione klatki poprzedniego ćwiczenia nie ruszają paska, którego pliki jeszcze się wczytują');
  s.t.dalej();
  assert.deepStrictEqual([s.el['cz-tr-cwiczenie'].textContent, s.klatki.getAttribute('data-gotowe')], ['Skręty tułowia', null]);
  s.klatki.children[1].zdarz('error');
  assert.deepStrictEqual([s.pole.hidden, s.klatki.children.length, s.el['cz-tr-cwiczenie'].textContent], [true, 0, 'Skręty tułowia'], 'plik się nie wczytał: pole znika, zostaje nazwa');
  s.zegar.tik(5);
  assert.strictEqual(s.pole.hidden, true, 'bez ponawiania co sekundę');
  s.zegar.tik(35);
  assert.deepStrictEqual([s.t.stan().etap, s.t.stan().koniecRundy, s.widac()], ['przerwa', true, 'exercise-plank.webp'], 'koniec rundy: w przerwie pierwsze ćwiczenie następnej');
  s.t.zakoncz();
  assert.deepStrictEqual([s.t.stan().faza, s.pole.hidden, s.klatki.children.length, s.klatki.getAttribute('data-gotowe')], ['po', true, 0, null], 'po treningu pole puste');
  s.t.zacznij();
  assert.strictEqual(s.widac(), 'exercise-plank.webp', 'jeszcze raz: od pierwszego obrazka');
  s.t.otworz();
  assert.deepStrictEqual([s.pole.hidden, s.klatki.children.length], [true, 0], 'inny trening: pole puste');
  s.t.wybierz('core'); s.t.zacznij(); s.t.wyjdz();
  assert.deepStrictEqual([s.t.stan().faza, s.pole.hidden, s.klatki.children.length], ['rozmowa', true, 0], 'powrót do rozmowy: pole puste');

  const bezMartwego = klon(N); delete bezMartwego.obrazy.deadBug;
  const b = stanowisko(bezMartwego);
  b.t.otworz(); b.t.wybierz('core'); b.t.zacznij(); b.t.dalej(); b.t.dalej(); b.t.dalej();
  assert.deepStrictEqual([b.el['cz-tr-cwiczenie'].textContent, b.pole.hidden, b.klatki.children.length], ['Martwy robak', true, 0], 'ćwiczenie bez obrazka: sama nazwa, bez pustej ramki');
  b.t.dalej();
  assert.deepStrictEqual([b.el['cz-tr-cwiczenie'].textContent, b.widac()], ['Mostek', 'exercise-mostek.webp'], 'następne z obrazkiem wraca');
});

test('(3c) film (anim): gra w pętli, pauza go zatrzymuje, przy błędzie albo odmowie wraca do zdjęcia; „mniej ruchu” = zdjęcie', async () => {
  const dane = klon(N); dane.obrazy.plank.anim = 'exercise-plank.webm'; dane.obrazy.deadBug = { anim: 'exercise-dead-bug.webm' };
  const s = stanowisko(dane);
  s.t.otworz(); s.t.wybierz('core'); s.t.zacznij();
  assert.deepStrictEqual([s.widac(), s.klatki.hidden, s.film.wolania], ['film exercise-plank.webm', true, ['play']], 'film zamiast zdjęcia, gra od razu');
  s.zegar.tik(12);
  assert.deepStrictEqual(s.film.wolania, ['play'], 'co sekundę nic nie woła filmu od nowa');
  s.t.pauza();
  assert.deepStrictEqual(s.film.wolania, ['play', 'pause']);
  s.zegar.tik(3);
  s.t.wznow();
  assert.deepStrictEqual([s.film.wolania, s.widac()], [['play', 'pause', 'play'], 'film exercise-plank.webm'], 'wznowienie: film gra dalej');
  s.film.zdarz('error');
  assert.deepStrictEqual([s.widac(), s.film.hidden, s.film.getAttribute('src'), s.film.wolania.slice(-2)], ['exercise-plank.webp', true, null, ['pause', 'load']], 'błąd filmu: zdjęcie z zapasu, film zatrzymany i odpięty');
  s.film.zdarz('error');
  assert.strictEqual(s.widac(), 'exercise-plank.webp', 'drugi błąd bez skutku');

  s.t.dalej();
  s.t.dalej();
  assert.deepStrictEqual([s.el['cz-tr-cwiczenie'].textContent, s.widac()], ['Martwy robak', 'film exercise-dead-bug.webm'], 'sam film bez zdjęcia');
  s.film.zdarz('error');
  assert.deepStrictEqual([s.pole.hidden, s.film.getAttribute('src')], [true, null], 'film bez zapasu się nie wczytał: pole znika, sama nazwa');
  s.t.dalej();
  assert.deepStrictEqual([s.widac(), s.film.hidden], ['exercise-mostek.webp', true], 'dalej zdjęcie, film schowany');

  const odmowa = stanowisko(dane);
  odmowa.film.granie = Promise.reject(Object.assign(new Error('autoodtwarzanie'), { name: 'NotAllowedError' }));
  odmowa.t.otworz(); odmowa.t.wybierz('core'); odmowa.t.zacznij();
  await mikro();
  assert.deepStrictEqual([odmowa.widac(), odmowa.film.getAttribute('src')], ['exercise-plank.webp', null], 'przeglądarka nie pozwoliła grać: zdjęcie');
  const przerwane = stanowisko(dane);
  przerwane.film.granie = Promise.reject(Object.assign(new Error('pauza'), { name: 'AbortError' }));
  przerwane.t.otworz(); przerwane.t.wybierz('core'); przerwane.t.zacznij();
  await mikro();
  assert.strictEqual(przerwane.widac(), 'film exercise-plank.webm', 'pauza przerwała start (AbortError): film zostaje');
  przerwane.t.zakoncz();
  assert.deepStrictEqual([przerwane.pole.hidden, przerwane.film.hidden, przerwane.film.getAttribute('src'), przerwane.film.wolania.slice(-2)], [true, true, null, ['pause', 'load']], 'koniec treningu zatrzymuje i odpina film');

  globalThis.matchMedia = (q) => ({ matches: q === '(prefers-reduced-motion: reduce)' });
  try {
    const spokojnie = stanowisko(dane);
    spokojnie.t.otworz(); spokojnie.t.wybierz('core'); spokojnie.t.zacznij();
    assert.deepStrictEqual([spokojnie.widac(), spokojnie.film.wolania], ['exercise-plank.webp', []], '„mniej ruchu” w systemie: zdjęcie zamiast filmu');
  } finally { delete globalThis.matchMedia; }
});

/* ── 4. losowe przejścia ── */
test('(4) 3000 losowych kroków: pole pokazuje obrazek ćwiczenia z ekranu albo nic; poza treningiem puste; jeden zegar', () => {
  /* mulberry32 ze stałym ziarnem: niskie bity prostego LCG mają krótki okres i omijały całe gałęzie przejść */
  let ziarno = 6222;
  const los = (n) => { ziarno = (ziarno + 0x6D2B79F5) | 0; let t = Math.imul(ziarno ^ (ziarno >>> 15), 1 | ziarno); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; };
  const dane = klon(N); delete dane.obrazy.wspiecia;
  for (const k of ['superman', 'mostek', 'przysiad', 'plank']) dane.obrazy[k].anim = 'exercise-' + k + '.webm';
  const s = stanowisko(dane), ids = T.programy(dane);
  /* plik wczytany albo nie: klatka (częściej wczytana) albo film; zdarzenia na plikach, których już nie ma, też idą */
  const zdarzenie = () => {
    if (!s.film.hidden && los(3) === 0) return s.film.zdarz('error');
    const i = s.klatki.children[los(Math.max(1, s.klatki.children.length))];
    if (i) i.zdarz(los(4) ? 'load' : 'error');
  };
  const wTreningu = [() => s.zegar.tik(1 + los(30)), () => s.zegar.tik(1 + los(30)), () => s.zegar.tik(60 + los(200)), () => s.t.pauza(), () => s.t.wznow(), () => s.t.wznow(),
    () => s.t.dalej(), () => s.t.wstecz(), zdarzenie, zdarzenie];
  const wyjscia = [() => s.t.zakoncz(), () => s.t.otworz(), () => s.t.wyjdz()];
  const wszystkie = wyjscia.concat(wTreningu, [() => s.t.wybierz(ids[los(ids.length)]), () => s.t.zacznij()]);
  const doTreningu = { rozmowa: () => s.t.otworz(), wybor: () => s.t.wybierz(ids[los(ids.length)]), przed: () => s.t.zacznij(), po: () => (los(2) ? s.t.zacznij() : s.t.otworz()) };
  const widziane = new Set();
  let zle = 0, wTrakcie = 0;
  for (let i = 0; i < 3000; i++) {
    /* w treningu wyjście rzadko (1 na 25), poza nim zwykle krok w stronę treningu; każdy ruch może paść w każdej fazie */
    const f = s.t.stan().faza;
    if (f === 'trwa') (los(25) ? wTreningu[los(wTreningu.length)] : wyjscia[los(wyjscia.length)])();
    else (los(3) ? doTreningu[f] : wszystkie[los(wszystkie.length)])();
    const st = s.t.stan();
    if (st.faza === 'trwa') wTrakcie++;
    if (st.faza !== 'trwa') {
      assert.deepStrictEqual([s.pole.hidden, s.klatki.children.length, s.film.getAttribute('src')], [true, 0, null], 'poza treningiem pole puste (' + st.faza + ')');
      continue;
    }
    const c = st.etap === 'przerwa' ? st.nastepne : st.cwiczenie, o = T.obraz(dane, c.id), w = s.widac();
    widziane.add(w === 'nic' ? 'nic' : w.startsWith('film') ? 'film' : 'obraz');
    if (w === 'nic') { if (o) zle++; continue; }
    const pliki = w.startsWith('film ') ? [ADRES + w.slice(5)] : s.obrazy().map((x) => ADRES + x);
    assert.ok(o && (pliki.join() === (w.startsWith('film ') ? o.film : o.klatki.join())), 'pole pokazuje ćwiczenie z ekranu: ' + c.id + ' → ' + w);
    if (w.startsWith('film ')) assert.strictEqual(s.film.wolania[s.film.wolania.length - 1] === 'play', !st.pauza, 'film gra wtedy i tylko wtedy, gdy nie ma pauzy');
  }
  assert.ok(wTrakcie > 500, 'losowe kroki spędziły dość czasu w treningu: ' + wTrakcie);
  for (const x of ['nic', 'obraz', 'film']) assert.ok(widziane.has(x), 'przejścia odwiedziły: ' + x + ' (kroków w treningu: ' + wTrakcie + ')');
  assert.ok(zle > 0, 'błędy plików też się zdarzały (pole znika przy obrazku na liście)');
});

/* ── 5. arkusz i strona ── */
test('(5) arkusz i strona: pole obrazka obok licznika bez tła i obramowania, klatki co 700 ms z pauzą i „mniej ruchu”; układ bloku „trwa”', () => {
  const regula = (sel) => { const m = new RegExp('^' + sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' \\{([^}]*)\\}', 'm').exec(CSS); assert.ok(m, sel); return m[1]; };
  assert.strictEqual(regula('.cz-tr-zegar'), ' --cz-tr-obraz: 320px; display: flex; align-items: center; gap: 36px; min-height: var(--cz-tr-obraz); ', 'obrazek obok licznika; wiersz ma wysokość obrazka także bez niego');
  const pole = regula('.cz-tr-obraz');
  assert.strictEqual(pole, ' flex: none; width: var(--cz-tr-obraz); height: var(--cz-tr-obraz); overflow: hidden; border-radius: var(--st-r-3); ');
  assert.ok(!/background|border:|border-(color|width|style)|box-shadow|outline/.test(pole + regula('.cz-tr-klatki img, .cz-tr-film')), 'bez tła i obramowania: wczytywany plik nie zostawia pustej ramki');
  assert.strictEqual(regula('.cz-tr-klatki img, .cz-tr-film'), ' display: block; width: var(--cz-tr-obraz); height: var(--cz-tr-obraz); object-fit: cover; ', 'kadr jak w obwodzie aplikacji (cover)');
  assert.strictEqual(regula('.cz-tr-klatki[data-gotowe="1"]'), ' animation: cz-tr-klatki calc(var(--klatek, 1) * 700ms) steps(var(--klatek, 1)) infinite; ', 'klatka co 700 ms jak w obwodzie aplikacji, skokiem');
  assert.strictEqual(regula('.cz-tr-trwa[data-pauza="1"] .cz-tr-klatki'), ' animation-play-state: paused; ');
  assert.ok(CSS.includes('\n@keyframes cz-tr-klatki { to { transform: translateY(-100%); } }\n'));
  assert.ok(CSS.includes('\n@media (prefers-reduced-motion: reduce) { .cz-tr-klatki[data-gotowe="1"] { animation: none; } }\n'), '„mniej ruchu”: pierwsza klatka stoi');
  assert.ok(CSS.indexOf('@media (prefers-reduced-motion') > CSS.indexOf('.cz-tr-klatki[data-gotowe="1"] {'), 'reguła „mniej ruchu” po animacji, więc wygrywa');
  assert.strictEqual(regula('.cz-tr-miniatura'), ' width: 34px; height: 34px; margin-right: 12px; vertical-align: top; border-radius: var(--st-r-1); object-fit: cover; ');
  assert.match(regula('.cz-tr-lista'), / line-height: 34px; /, 'wiersz listy na wysokość miniatury');
  assert.ok(CSS.includes('.cz-trening[hidden], .cz-trening [hidden] { display: none; }'), 'ukryte pole, klatki i film znikają mimo display: block');
  assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(CSS) && !/rgba?\(/.test(CSS), 'bez surowych kolorów');

  const trwa = DEMO.slice(DEMO.indexOf('      <div class="cz-tr-trwa"'), DEMO.indexOf('        <div class="cz-tr-przyciski"><button type="button" class="cz-tr-drugi" id="cz-tr-wstecz">'));
  assert.strictEqual(trwa, '      <div class="cz-tr-trwa" id="cz-tr-trwa" hidden>\n        <div class="cz-tr-zegar">\n'
    + '          <div class="cz-tr-obraz" id="cz-tr-obraz" hidden><div class="cz-tr-klatki" id="cz-tr-klatki"></div><video class="cz-tr-film" id="cz-tr-film" muted loop playsinline preload="none" aria-hidden="true" hidden></video></div>\n'
    + '          <div class="cz-tr-czas">\n            <p class="cz-tr-postep" id="cz-tr-postep"></p>\n            <p class="cz-tr-etap" id="cz-tr-etap"></p>\n            <p class="cz-tr-licznik" id="cz-tr-licznik"></p>\n          </div>\n'
    + '        </div>\n        <div class="cz-tr-teraz">\n          <p class="cz-tr-cwiczenie" id="cz-tr-cwiczenie"></p>\n          <p class="cz-tr-pod" id="cz-tr-pod"></p>\n        </div>\n',
    'obrazek obok licznika, nad licznikiem runda i etap, pod spodem ćwiczenie i linia pod nim; film wyciszony, w pętli, bez pobierania z góry');
  assert.ok(!/<img\b/.test(DEMO), 'stanowisko nie ma stałych obrazków: wszystkie z listy przez moduł');
  /* 637: tę samą listę dostaje też panel oddechu (techniki i fazy); obrazki dalej tylko przez moduł treningu */
  assert.strictEqual(DEMO.split('BM_CWICZENIA_NAZWY').length - 1, 2, 'lista idzie tylko do modułów: treningu (622) i oddechu (637), bez innego wpięcia');
  assert.strictEqual(DEMO.split('.podlacz({ dokument: document, N: window.BM_CWICZENIA_NAZWY, zegar: window, ').length - 1, 2, 'oba wpięcia tym samym wywołaniem podlacz');
});

/* ── 6. adresy, dane, funkcja głosu ── */
test('(6) bez nowych adresów i danych; zdania Czesława te same co przed 622b, więc funkcja czeslaw-glos nie wymaga wdrożenia', () => {
  const kod = bezKomentarzy(TRENING_PLIK);
  assert.deepStrictEqual(kod.match(/https?:\/\/[^"'\s]*/g), [ADRES], 'jeden adres w module: obrazki z biegamy-assets');
  assert.deepStrictEqual(kod.match(/setAttribute\("src", [^)]*\)/g), ['setAttribute("src", a)', 'setAttribute("src", o.film)', 'setAttribute("src", o.miniatura)'], 'adres pliku tylko z obraz(), czyli z listy według wzoru');
  assert.ok(!/\.src\s*=|innerHTML|outerHTML|insertAdjacentHTML|srcdoc|srcset|poster/.test(kod), 'bez innych dróg do adresu i bez wstawiania HTML');
  assert.ok(!/fetch\(|XMLHttpRequest|localStorage|sessionStorage|indexedDB|sendBeacon|\bsb\b/.test(kod), 'obrazki nie dokładają sieci poza samymi plikami ani pamięci');
  const lista = T.kwestie(N);
  assert.deepStrictEqual([lista.length, lista.reduce((s, z) => s + z.length, 0)], [100, 7031]);
  assert.strictEqual(crypto.createHash('sha256').update(JSON.stringify(lista)).digest('hex'), 'ff0a31b062a898b1f93e08796a4d1d214df107038aa17cc7bbbefffad242e2c3',
    'ta sama lista zdań co w funkcji wdrożonej po 622: obrazki nie zmieniają zdań, więc czeslaw-glos zostaje bez wdrożenia');
});
