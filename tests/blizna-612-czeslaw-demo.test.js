// ─────────────────────────────────────────────────────────────────
// 612 (D1): demo Czesława. Strona czeslaw-demo.html, scena js/czeslaw-demo.mjs,
// gotowe wejścia js/czeslaw-kwestie.js, wygląd css/czeslaw-demo.css.
//
// Pilnuje: wejście tylko dla trenera, nic z mikrofonu ani z modelu przez innerHTML,
// plan B (brak sieci, cisza mózgu 6 s, limit, błąd) kończy się gotowym wejściem,
// ból zawsze odsyła do trenera, postać mówi, że jest robotem, w plikach nie ma
// nazwisk ani danych osób, zegar w teście jest atrapą (bez prawdziwego czasu).
// ─────────────────────────────────────────────────────────────────
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const R = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(R, p), 'utf8');
const HTML = czytaj('czeslaw-demo.html');
const MJS = czytaj('js/czeslaw-demo.mjs');
const KW = czytaj('js/czeslaw-kwestie.js');
const CSS = czytaj('css/czeslaw-demo.css');

function swiat() {
  const g = { Promise, String, Number, Math, Array, Object, RegExp, JSON, document: { createElement: () => elem() } };
  g.globalThis = g;
  vm.createContext(g);
  vm.runInContext(KW, g);
  vm.runInContext(MJS, g);
  return g;
}
function elem() {
  const e = { textContent: '', hidden: false, value: '', atr: {}, dzieci: [], sluchacze: {}, className: '', type: '' };
  e.setAttribute = (k, v) => { e.atr[k] = String(v); };
  e.addEventListener = (n, f) => { (e.sluchacze[n] = e.sluchacze[n] || []).push(f); };
  e.appendChild = (d) => { e.dzieci.push(d); };
  e.wyslij = (n, ev) => (e.sluchacze[n] || []).forEach((f) => f(ev || {}));
  return e;
}
function zegar() {
  const z = { teraz: 0, lista: [], nr: 0 };
  z.setTimeout = (f, ms) => { z.lista.push({ id: ++z.nr, f, kiedy: z.teraz + ms }); return z.nr; };
  z.setInterval = (f, ms) => { z.lista.push({ id: ++z.nr, f, kiedy: z.teraz + ms, co: ms }); return z.nr; };
  z.clearInterval = z.clearTimeout = (id) => { z.lista = z.lista.filter((x) => x.id !== id); };
  z.przesun = (ms) => {
    const koniec = z.teraz + ms;
    for (;;) {
      const n = z.lista.filter((x) => x.kiedy <= koniec).sort((a, b) => a.kiedy - b.kiedy)[0];
      if (!n) break;
      z.teraz = n.kiedy;
      if (n.co) n.kiedy += n.co; else z.lista = z.lista.filter((x) => x !== n);
      n.f();
    }
    z.teraz = koniec;
  };
  return z;
}
const tik = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
const GLOS_SIEC = { name: 'Google polski', lang: 'pl-PL', localService: false };
const GLOS_LOK = { name: 'Chrome OS polski', lang: 'pl-PL', localService: true };
const GLOS_ESPEAK = { name: 'eSpeak Polish', lang: 'pl', localService: true };
const GLOS_EN = { name: 'Google US English', lang: 'en-US', localService: false };

function zbuduj(opcje) {
  const o = opcje || {};
  const g = swiat(), z = zegar();
  const el = {}; ['postac', 'przycisk', 'stan', 'pytanie', 'odpowiedz', 'znaczek', 'kwestie', 'pisz', 'pole'].forEach((n) => { el[n] = elem(); });
  el.pisz.hidden = true;
  const mowione = [], rozp = [];
  const synteza = { getVoices: () => (o.glosy || [GLOS_SIEC, GLOS_LOK]), cancel: () => {}, speak: (w) => { mowione.push(w); } };
  function Wypowiedz(t) { this.text = t; }
  const stanSieci = { online: o.online !== false };
  const scena = g.BM_CZESLAW.scena({
    el, kwestie: g.BM_CZESLAW_KWESTIE, zegar: z, synteza: o.bezSyntezy ? null : synteza, Wypowiedz,
    rozpoznawanie: o.bezRozpoznawania ? () => null : () => { const r = { start() { r.ruszyl = true; }, stop() { r.stop_ = true; }, abort() { r.abort_ = true; } }; rozp.push(r); return r; },
    online: () => stanSieci.online, mozg: !!o.pytaj, pytaj: o.pytaj, glosZdalny: o.glosZdalny
  });
  scena.start();
  return { g, z, el, scena, mowione, rozp, stanSieci, C: g.BM_CZESLAW, K: g.BM_CZESLAW_KWESTIE };
}
function dokonczMowe(s) { for (let i = 0; i < 12 && s.mowione.length; i++) { const w = s.mowione.shift(); w.onend(); } }

test('(1) strona: tylko dla trenera, noindex, bez linku w menu i poza listą sw.js', () => {
  assert.match(HTML, /<meta name="robots" content="noindex, nofollow">/);
  assert.match(HTML, /sb\.auth\.getSession\(\)/);
  assert.match(HTML, /sb\.from\('coaches'\)\.select\('id'\)\.eq\('id', id\)\.maybeSingle\(\)/);
  assert.match(HTML, /if \(powod === 'trener' \|\| powod === 'tester'\) uruchom\(powod\);/, 'scena tylko przy wyniku trener albo tester (blizna 630; odmowy rozróżnia blizna-612b)');
  assert.strictEqual((HTML.match(/\buruchom\(powod\);/g) || []).length, 1, 'jedno wywołanie uruchom()'); assert.ok(!/\buruchom\(\);/.test(HTML));
  assert.match(HTML, /<body class="cz-czeka">/, 'scena ukryta do potwierdzenia trenera');
  assert.match(CSS, /body\.cz-czeka \.cz-scena \{ visibility: hidden; \}/);
  assert.ok(HTML.indexOf("classList.remove('cz-czeka')") > HTML.indexOf('function uruchom()'), 'odsłonięcie tylko w uruchom()');
  assert.strictEqual((HTML.match(/classList\.remove\('cz-czeka'\)/g) || []).length, 1);
  const tabele = (HTML.match(/\.from\('([a-z_]+)'\)/g) || []);
  assert.deepStrictEqual(tabele, [".from('coaches')"], 'strona nie czyta żadnej tabeli zawodników');
  for (const p of ['zawodnik.html', 'trener.html', 'index.html', 'profil.html', 'sw.js']) assert.ok(!czytaj(p).includes('czeslaw-demo'), p + ' nie linkuje demo');
});

test('(2) baza nieosiągalna wpuszcza tylko konto potwierdzone wcześniej; „nie trener” kasuje potwierdzenie', () => {
  const i = HTML.indexOf('async function tylkoTrener()'), j = HTML.indexOf('tylkoTrener().then(');
  const f = HTML.slice(HTML.indexOf("var KLUCZ_TRENERA"), j);
  async function proba(sesja, odp, pamiec) {
    const ls = { m: Object.assign({}, pamiec), getItem(k) { return k in this.m ? this.m[k] : null; }, setItem(k, v) { this.m[k] = String(v); }, removeItem(k) { delete this.m[k]; } };
    const sb = { auth: { getSession: async () => ({ data: { session: sesja } }) }, from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => { if (odp === 'wyjatek') throw new Error('sieć'); return odp; } }) }) }) };
    const g = { sb, localStorage: ls, String, window: {}, setTimeout: (f) => f(), $: () => ({ addEventListener() {} }) }; vm.createContext(g);
    vm.runInContext(f + '\nglobalThis.wynik = tylkoTrener();', g);
    return { ok: (await g.wynik) === 'trener', powod: await g.wynik, m: ls.m };
  }
  assert.ok(i > 0 && j > i);
  return (async () => {
    const S = { user: { id: 'u1' } };
    assert.strictEqual((await proba(null, { data: { id: 'u1' } }, {})).ok, false, 'bez sesji');
    const tak = await proba(S, { data: { id: 'u1' }, error: null }, {});
    assert.strictEqual(tak.ok, true); assert.strictEqual(tak.m.bm_czeslaw_trener, 'u1');
    const nie = await proba(S, { data: null, error: null }, { bm_czeslaw_trener: 'u1' });
    assert.strictEqual(nie.ok, false); assert.strictEqual(nie.m.bm_czeslaw_trener, undefined, 'baza mówi nie = potwierdzenie skasowane');
    assert.strictEqual((await proba(S, { data: null, error: { message: 'x' } }, {})).ok, false, 'błąd bez wcześniejszego potwierdzenia');
    assert.strictEqual((await proba(S, { data: null, error: { message: 'x' } }, { bm_czeslaw_trener: 'u1' })).ok, true);
    assert.strictEqual((await proba(S, 'wyjatek', { bm_czeslaw_trener: 'u1' })).ok, true);
    assert.strictEqual((await proba(S, 'wyjatek', { bm_czeslaw_trener: 'inny' })).ok, false, 'potwierdzenie innego konta nie wpuszcza');
  })();
});

test('(3) nic nie trafia na ekran przez innerHTML; tekst tylko textContent', () => {
  for (const [n, t] of [['html', HTML], ['mjs', MJS], ['kwestie', KW]]) {
    assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write/.test(t), n + ' bez innerHTML');
    assert.ok(!/\beval\(|new Function\(/.test(t), n + ' bez eval');
  }
  assert.ok(!/^\s*(import|export)\s/m.test(MJS), 'moduł bez import/export (ładowany zwykłym script)');
  assert.ok(!/Date\.now|new Date\(|Math\.random/.test(MJS), 'scena bez prawdziwego zegara i losu');
});

test('(4) w plikach demo nie ma adresów, nazwisk ani odwołań do prawdziwej osoby', () => {
  for (const [n, t] of [['html', HTML], ['mjs', MJS], ['kwestie', KW], ['css', CSS]]) {
    assert.ok(!/[A-Za-z0-9._-]+@[A-Za-z0-9-]+\.[a-z]{2,}/.test(t), n + ' bez adresów');
    assert.ok(!/wzorowan|podobizn[aąę] trenera|na wz[oó]r/i.test(t), n + ' bez „wzorowany na”');
    assert.ok(!/<img|\.png|\.jpg|\.jpeg|\.webp/i.test(t), n + ' bez zdjęć');
  }
  assert.match(HTML, /nie podobizną żadnej osoby/);
});

test('(5) wejścia: trzy od Filipa dosłownie, robot, ból i plan odsyłają do trenera, krótko', () => {
  const { K } = zbuduj();
  const po = (id) => K.KWESTIE.find((k) => k.id === id);
  assert.match(po('amplituda').tekst, /^Twoja amplituda pionowa jest za wysoka!/);
  assert.match(po('rece').tekst, /^Ręce luźno!/);
  assert.match(po('tankuj').tekst, /^Tankuj, tankuj!/);
  assert.match(po('powitanie').tekst, /robot-asystent trenera/);
  assert.match(po('robot').tekst, /Jestem robotem, nie człowiekiem/);
  /* 626a (decyzja Filipa 17.12): ból najpierw do fizjoterapeuty albo lekarza, potem zgłoszenie bólu w aplikacji; trener dowiaduje się ze zgłoszenia. */
  assert.match(po('bol').tekst, /^Przerywamy: z bólem do fizjoterapeuty albo lekarza/); assert.match(po('bol').tekst, /Zgłoś ból w aplikacji, trener/);
  assert.match(po('plan').tekst, /Planu nie zmieniam/);
  assert.deepStrictEqual(Array.from(K.KWESTIE).filter((k) => k.doAkceptacji).map((k) => k.id), ['kadencja', 'druga-polowa', 'podbieg']);
  const idy = K.KWESTIE.map((k) => k.id);
  assert.strictEqual(new Set(idy).size, idy.length, 'id bez powtórek');
  for (const k of K.KWESTIE.concat([{ tekst: K.NIE_DOSLYSZALEM, slowa: ['x'], przycisk: 'x' }, { tekst: K.BEZ_ODPOWIEDZI, slowa: ['x'], przycisk: 'x' }])) {
    assert.ok(k.tekst.length <= 140, 'krótko: ' + k.tekst);
    assert.ok((k.tekst.match(/[.!?]+(\s|$)/g) || []).length <= 3, 'najwyżej 3 zdania: ' + k.tekst);
    assert.ok(!/\b(gruby|gruba|chud|waga|wagi|schudn|leniw|slab[ey]|słab[ey])\b/i.test(k.tekst), 'bez ocen: ' + k.tekst);
    assert.ok(!/[A-ZĄĆĘŁŃÓŚŹŻ]{4,}/.test(k.tekst), 'bez krzyku: ' + k.tekst);
    assert.ok(k.slowa.length > 0 && k.przycisk);
  }
});

test('(6) dopasowanie słów: polskie znaki, początek wyrazu, ból wygrywa z planem i resztą', () => {
  const { C, K } = zbuduj();
  const id = (t, zDo) => { const k = C.dopasujKwestie(t, K.KWESTIE, zDo); return k ? k.id : null; };
  assert.strictEqual(C.normalizuj('  Żółć, GĘŚLĄ jaźń!  '), 'zolc gesla jazn');
  assert.strictEqual(id('Co z moją kadencją?'), 'kadencja');
  assert.strictEqual(id('Jak biec pod górę'), 'podbieg');
  assert.strictEqual(id('Ile mam pić na trasie?'), 'tankuj');
  assert.strictEqual(id('Czy jesteś robotem?'), 'robot');
  assert.strictEqual(id('Boli mnie kolano, zmień mi plan'), 'bol');
  assert.strictEqual(id('Zmień mi plan na ultra'), 'plan');
  assert.strictEqual(id('Mam kontuzję i chcę biec ultra'), 'bol');
  assert.strictEqual(id('symbol'), null, 'słowo pasuje od początku wyrazu, nie ze środka');
  assert.strictEqual(id('epicki'), null);
  assert.strictEqual(id('jaka jest pogoda'), null);
  assert.strictEqual(id(''), null);
  assert.strictEqual(id('kadencja', false), null, 'wejścia do akceptacji da się wyłączyć');
  assert.strictEqual(id('ręce', false), 'rece');
});

test('(7) głos: tylko polski, bez sieci tylko lokalny, eSpeak na końcu; zdania osobno', () => {
  const { C } = zbuduj();
  assert.strictEqual(C.wybierzGlos([GLOS_EN], false), null);
  assert.strictEqual(C.wybierzGlos([], false), null);
  assert.strictEqual(C.wybierzGlos([GLOS_EN, GLOS_SIEC], false).name, 'Google polski');
  assert.strictEqual(C.wybierzGlos([GLOS_EN, GLOS_SIEC], true), null, 'bez sieci głos sieciowy odpada');
  assert.strictEqual(C.wybierzGlos([GLOS_ESPEAK, GLOS_SIEC, GLOS_LOK], false).name, 'Chrome OS polski');
  assert.strictEqual(C.wybierzGlos([GLOS_ESPEAK, GLOS_SIEC], true).name, 'eSpeak Polish');
  assert.strictEqual(C.wybierzGlos([GLOS_ESPEAK, GLOS_SIEC], false).name, 'Google polski');
  assert.strictEqual(C.wybierzGlos([{ name: 'x', lang: 'pt-PT' }, { name: 'y', lang: 'plx' }], false), null);
  assert.deepStrictEqual(Array.from(C.podzielNaZdania('Ręce luźno! Barki w dół.  A teraz biegiem')), ['Ręce luźno!', 'Barki w dół.', 'A teraz biegiem']);
  assert.deepStrictEqual(Array.from(C.podzielNaZdania('  ')), []);
});

test('(8) przytrzymaj i mów: słucha, pokazuje napis, bez mózgu odpowiada gotowym wejściem na głos', async () => {
  const s = zbuduj();
  assert.strictEqual(s.scena.stan(), 'gotowy');
  assert.strictEqual(s.el.stan.textContent, '', 'w spoczynku bez napisu: duży przycisk wystarcza (blizna 618)');
  s.el.przycisk.wyslij('pointerdown', { preventDefault() {} });
  assert.strictEqual(s.scena.stan(), 'czekam', 'do startu mikrofonu „Chwila…” (blizna 619)');
  assert.strictEqual(s.el.przycisk.atr['aria-pressed'], 'false');
  const r = s.rozp[0];
  r.onaudiostart();
  assert.strictEqual(s.scena.stan(), 'slucham');
  assert.strictEqual(s.el.przycisk.atr['aria-pressed'], 'true');
  assert.strictEqual(r.lang, 'pl-PL'); assert.strictEqual(r.interimResults, true); assert.ok(r.ruszyl);
  r.onresult({ results: [[{ transcript: 'jak tam moje' }], [{ transcript: ' ręce <b>x</b>' }]] });
  assert.strictEqual(s.el.pytanie.textContent, 'jak tam moje ręce <b>x</b>');
  s.el.przycisk.wyslij('pointerup');
  assert.ok(!r.stop_, 'po puszczeniu nasłuch trwa jeszcze chwilę (blizna 619)');
  s.z.przesun(600);
  assert.ok(r.stop_);
  r.onend();
  await tik();
  assert.strictEqual(s.scena.stan(), 'mowie');
  assert.match(s.el.odpowiedz.textContent, /^Ręce luźno!/);
  assert.strictEqual(s.mowione.length, 1, 'czyta zdanie po zdaniu');
  assert.strictEqual(s.mowione[0].text, 'Ręce luźno!');
  assert.strictEqual(s.mowione[0].lang, 'pl-PL');
  assert.strictEqual(s.mowione[0].voice.name, 'Chrome OS polski');
  s.z.przesun(330);
  assert.notStrictEqual(s.el.postac.atr['data-usta'], undefined);
  const ksztalty = new Set(); for (let i = 0; i < 20; i++) { s.z.przesun(110); ksztalty.add(s.el.postac.atr['data-usta']); }
  assert.ok(ksztalty.size >= 3, 'usta zmieniają kształt');
  dokonczMowe(s);
  assert.strictEqual(s.scena.stan(), 'gotowy');
  assert.strictEqual(s.el.postac.atr['data-usta'], '0', 'po mówieniu usta zamknięte');
  for (let i = 0; i < 12; i++) { s.z.przesun(110); assert.strictEqual(s.el.postac.atr['data-usta'], '0', 'zegar ust zatrzymany'); }
});

test('(9) cisza w mikrofonie = „nie dosłyszałem”; blokada mikrofonu = pole do pisania', async () => {
  const s = zbuduj();
  s.scena.nacisnij(); s.rozp[0].onerror({ error: 'no-speech' }); s.rozp[0].onend(); await tik();
  assert.strictEqual(s.el.odpowiedz.textContent, s.K.NIE_DOSLYSZALEM);
  assert.strictEqual(s.el.pisz.hidden, true);
  dokonczMowe(s);
  s.scena.nacisnij(); s.rozp[1].onerror({ error: 'not-allowed' }); s.rozp[1].onend(); await tik();
  assert.strictEqual(s.el.pisz.hidden, false);
  assert.match(s.el.odpowiedz.textContent, /Mikrofon jest zablokowany/);
  assert.strictEqual(s.scena.stan(), 'gotowy');
  const b = zbuduj({ bezRozpoznawania: true });
  b.scena.nacisnij();
  assert.strictEqual(b.el.pisz.hidden, false, 'przeglądarka bez rozpoznawania: od razu pisanie');
  assert.strictEqual(b.scena.stan(), 'gotowy');
  b.el.pole.value = 'boli mnie łydka';
  b.el.pisz.wyslij('submit', { preventDefault() {} }); await tik();
  /* 626a: tekst bólu w układzie Filipa (17.12) zaczyna się od „Przerywamy:”, wcześniej „przerywamy” stało w środku zdania. */
  assert.match(b.el.odpowiedz.textContent, /^Przerywamy: z bólem do fizjoterapeuty albo lekarza/);
  assert.strictEqual(b.el.pole.value, '');
  for (const kod of ['network', 'language-not-supported', 'audio-capture', 'cokolwiek']) assert.strictEqual(b.C.komunikatRozpoznawania(kod).pisz, true, kod);
  assert.strictEqual(b.C.komunikatRozpoznawania('aborted').pisz, false);
});

test('(10) mózg odpowiada: odpowiedź na ekranie i w historii (najwyżej 6), pytanie przycięte do 500 znaków', async () => {
  const pytania = [];
  const s = zbuduj({ pytaj: async (p, h) => { pytania.push({ p, h: h.length }); return { ok: true, odpowiedz: 'Odpowiedź ' + pytania.length + '.' }; } });
  for (let i = 0; i < 8; i++) { await s.scena.odpowiedz('pytanie ' + i); await tik(); dokonczMowe(s); }
  assert.strictEqual(s.el.odpowiedz.textContent, 'Odpowiedź 8.');
  assert.strictEqual(s.scena.historia().length, 6);
  assert.strictEqual(pytania[7].h, 6, 'mózg dostaje najwyżej 6 ostatnich wymian');
  assert.strictEqual(s.el.znaczek.hidden, true);
  await s.scena.odpowiedz('x'.repeat(900)); await tik();
  assert.strictEqual(pytania[8].p.length, 500);
});

test('(11) plan B: brak sieci, limit, błąd i 6 sekund ciszy kończą się gotowym wejściem i znaczkiem', async () => {
  let wolany = 0;
  const off = zbuduj({ online: false, pytaj: async () => { wolany++; return { ok: true, odpowiedz: 'z sieci' }; } });
  await off.scena.odpowiedz('co z kadencją'); await tik();
  assert.strictEqual(wolany, 0, 'bez sieci mózg nie jest wołany');
  assert.match(off.el.odpowiedz.textContent, /^Kadencja, kolego/);
  assert.strictEqual(off.el.znaczek.textContent, 'Gotowe wejścia: brak internetu');
  assert.strictEqual(off.el.znaczek.hidden, false);
  assert.strictEqual(off.mowione[0].voice.name, 'Chrome OS polski', 'bez sieci tylko głos lokalny');

  const lim = zbuduj({ pytaj: async () => ({ ok: false, limit: true }) });
  await lim.scena.odpowiedz('jaka jest pogoda'); await tik();
  assert.strictEqual(lim.el.odpowiedz.textContent, lim.K.LIMIT_ROZMOW);
  assert.strictEqual(lim.el.znaczek.textContent, 'Gotowe wejścia: limit dzienny rozmów');

  const bl = zbuduj({ pytaj: async () => { throw new Error('500'); } });
  await bl.scena.odpowiedz('ręce'); await tik();
  assert.match(bl.el.odpowiedz.textContent, /^Ręce luźno!/);
  assert.strictEqual(bl.el.znaczek.textContent, 'Gotowe wejścia: błąd połączenia');
  const pusta = zbuduj({ pytaj: async () => ({ ok: true, odpowiedz: '   ' }) });
  await pusta.scena.odpowiedz('ręce'); await tik();
  assert.strictEqual(pusta.el.znaczek.textContent, 'Gotowe wejścia: błąd połączenia', 'pusta odpowiedź to nie odpowiedź');

  let odpowiedzPozniej;
  const wolno = zbuduj({ pytaj: () => new Promise((ok) => { odpowiedzPozniej = ok; }) });
  const p = wolno.scena.odpowiedz('tankować?');
  await tik();
  assert.strictEqual(wolno.scena.stan(), 'mysle');
  assert.strictEqual(wolno.C.CZEKAJ_NA_MOZG_MS, 6000);
  wolno.z.przesun(5999); await tik();
  assert.strictEqual(wolno.scena.stan(), 'mysle', 'przed 6 s jeszcze czeka');
  wolno.z.przesun(1); await p; await tik();
  assert.match(wolno.el.odpowiedz.textContent, /^Tankuj, tankuj!/);
  assert.strictEqual(wolno.el.znaczek.textContent, 'Gotowe wejścia: brak odpowiedzi w 6 sekund');
  odpowiedzPozniej({ ok: true, odpowiedz: 'spóźniona' }); await tik();
  assert.match(wolno.el.odpowiedz.textContent, /^Tankuj, tankuj!/, 'spóźniona odpowiedź nie nadpisuje');
  assert.strictEqual(wolno.scena.historia().length, 0);
});

test('(12) po udanej odpowiedzi znaczek planu B znika', async () => {
  let n = 0;
  const s = zbuduj({ pytaj: async () => (++n === 1 ? { ok: false } : { ok: true, odpowiedz: 'Już jestem.' }) });
  await s.scena.odpowiedz('ręce'); await tik(); dokonczMowe(s);
  assert.strictEqual(s.el.znaczek.hidden, false);
  await s.scena.odpowiedz('ręce'); await tik();
  assert.strictEqual(s.el.znaczek.hidden, true);
  assert.strictEqual(s.el.odpowiedz.textContent, 'Już jestem.');
});

test('(13) przyciski gotowych wejść: numer 1-9, kliknięcie mówi wejście i przerywa słuchanie', async () => {
  const s = zbuduj();
  assert.strictEqual(s.el.kwestie.dzieci.length, s.K.KWESTIE.length);
  assert.strictEqual(s.el.kwestie.dzieci[0].textContent, '1. Powitanie');
  assert.strictEqual(s.el.kwestie.dzieci[9].textContent, s.K.KWESTIE[9].przycisk, 'od dziesiątego bez numeru');
  s.scena.nacisnij();
  s.el.kwestie.dzieci[3].wyslij('click'); await tik();
  assert.ok(s.rozp[0].abort_, 'słuchanie przerwane');
  assert.match(s.el.odpowiedz.textContent, /^Tankuj, tankuj!/);
  s.rozp[0].onend(); await tik();
  assert.match(s.el.odpowiedz.textContent, /^Tankuj, tankuj!/, 'koniec przerwanego słuchania niczego nie zmienia');
  s.scena.kwestia(99);
  assert.match(s.el.odpowiedz.textContent, /^Tankuj, tankuj!/);
  const g = swiat(); g.BM_CZESLAW_KWESTIE.POKAZUJ_DO_AKCEPTACJI = false;
  const sc = g.BM_CZESLAW.scena({ el: {}, kwestie: g.BM_CZESLAW_KWESTIE, zegar: zegar(), online: () => true });
  assert.ok(!Array.from(sc.lista).some((k) => k.doAkceptacji), 'wyłącznik chowa wejścia do akceptacji');
  assert.strictEqual(sc.lista.length, g.BM_CZESLAW_KWESTIE.KWESTIE.length - 3);
});

test('(14) głos zdalny ma pierwszeństwo przy sieci; gdy zawiedzie, mówi wbudowany; bez głosu napisy z ruchem ust', async () => {
  let koniecZdalnego;
  const zd = zbuduj({ glosZdalny: async (t, koniec) => { koniecZdalnego = koniec; return true; } });
  zd.scena.mow('Ręce luźno!'); await tik();
  assert.strictEqual(zd.mowione.length, 0, 'wbudowany milczy');
  assert.strictEqual(zd.scena.stan(), 'mowie');
  koniecZdalnego();
  assert.strictEqual(zd.scena.stan(), 'gotowy');

  const pad = zbuduj({ glosZdalny: async () => { throw new Error('x'); } });
  pad.scena.mow('Ręce luźno!'); await tik();
  assert.strictEqual(pad.mowione.length, 1, 'zapas: głos wbudowany');
  const odm = zbuduj({ glosZdalny: async () => false });
  odm.scena.mow('Ręce luźno!'); await tik();
  assert.strictEqual(odm.mowione.length, 1);
  let wolany = 0;
  const off = zbuduj({ online: false, glosZdalny: async () => { wolany++; return true; } });
  off.scena.mow('Ręce luźno!'); await tik();
  assert.strictEqual(wolany, 0, 'bez sieci głos zdalny nie jest wołany');

  const niemy = zbuduj({ glosy: [GLOS_EN] });
  niemy.scena.mow('Ręce luźno! Barki w dół.'); await tik();
  assert.strictEqual(niemy.mowione.length, 0, 'obcym głosem nie czyta');
  assert.strictEqual(niemy.scena.stan(), 'mowie');
  niemy.z.przesun(1199);
  assert.strictEqual(niemy.scena.stan(), 'mowie');
  niemy.z.przesun(400);
  assert.strictEqual(niemy.scena.stan(), 'gotowy');
});

test('(15) nowe naciśnięcie przerywa mówienie; stara wypowiedź nie kończy nowej', async () => {
  const s = zbuduj();
  s.scena.mow('Raz. Dwa. Trzy.'); await tik();
  const stara = s.mowione.shift();
  s.scena.nacisnij();
  assert.strictEqual(s.scena.stan(), 'czekam');
  assert.strictEqual(s.el.postac.atr['data-usta'], '0');
  stara.onend(); await tik();
  assert.strictEqual(s.scena.stan(), 'czekam', 'koniec starej wypowiedzi nie zmienia stanu');
  assert.strictEqual(s.mowione.length, 0, 'kolejne zdania starej wypowiedzi nie idą');
  s.scena.nacisnij();
  assert.strictEqual(s.rozp.length, 1, 'drugie naciśnięcie w czasie słuchania nic nie robi');
  const niemy = zbuduj({ glosy: [GLOS_EN] });
  niemy.scena.mow('Raz. Dwa.'); await tik();
  niemy.scena.nacisnij();
  niemy.z.przesun(5000);
  assert.strictEqual(niemy.scena.stan(), 'czekam', 'koniec starych napisów nie przerywa słuchania');
  let koniecZdalnego;
  const zd = zbuduj({ glosZdalny: async (t, k) => { koniecZdalnego = k; return true; } });
  zd.scena.mow('Raz.'); await tik();
  zd.scena.nacisnij(); koniecZdalnego();
  assert.strictEqual(zd.scena.stan(), 'czekam', 'koniec starego nagrania nie przerywa słuchania');
});

test('(16) kształty ust: zamknięte na przerwie, 1-4 na literach, każdy ma rysunek i regułę CSS', () => {
  const { C } = zbuduj();
  assert.strictEqual(C.ksztaltUst('a b', 1), 0);
  assert.strictEqual(C.ksztaltUst('a.', 1), 0);
  const w = new Set(); for (let i = 0; i < 40; i++) w.add(C.ksztaltUst('kadencjakolegokadencja', i));
  assert.deepStrictEqual(Array.from(w).sort(), [1, 2, 3, 4]);
  assert.strictEqual(C.USTA_KSZTALTOW, 5);
  for (let i = 0; i < 5; i++) {
    assert.match(HTML, new RegExp('class="u u' + i + '[ "]'), 'rysunek ust ' + i);
    assert.ok(CSS.includes('.cz-postac[data-usta="' + i + '"] .u' + i), 'reguła ust ' + i);
  }
  assert.match(CSS, /\.cz-postac \.u \{ display: none; \}/);
  assert.match(CSS, /prefers-reduced-motion: reduce/);
});

test('(16b) długa odpowiedź (z mózgu) dostaje mniejsze pismo, napisy mają stałą wysokość; ikona nie używa klasy .ik z klocków', () => {
  const s = zbuduj();
  s.scena.mow('Ręce luźno!');
  assert.strictEqual(s.el.odpowiedz.atr['data-dlugi'], '0');
  s.scena.mow('a'.repeat(160));
  assert.strictEqual(s.el.odpowiedz.atr['data-dlugi'], '0');
  s.scena.mow('a'.repeat(161));
  assert.strictEqual(s.el.odpowiedz.atr['data-dlugi'], '1');
  assert.match(CSS, /\.cz-odpowiedz\[data-rozmiar="3"\] \{ font-size: 30px; \}/, 'rozmiar czcionki dobiera strona pomiarem, nie długość tekstu (blizna 618)');
  assert.match(CSS, /\.cz-napisy \{[^}]*height: 440px; overflow: hidden;/);
  assert.ok(!/class="ik[ "]/.test(HTML), 'klasa .ik maluje maskę, nie rysunek SVG');
  assert.match(HTML, /<svg class="cz-ik"/);
});

test('(17) diagnoza ?diag=1: mówi wprost, czego brakuje i który głos działa bez sieci', () => {
  const { C } = zbuduj();
  const pelna = Array.from(C.diagnoza({ rozpoznawanie: true, synteza: true, online: true, bezpieczne: true, glosy: [GLOS_EN, GLOS_SIEC, GLOS_LOK] }));
  assert.ok(pelna.includes('Rozpoznawanie mowy: jest'));
  assert.ok(pelna.includes('Głosy na urządzeniu: 3, polskie: 2'));
  assert.ok(pelna.includes('  Google polski [pl-PL] sieciowy'));
  assert.ok(pelna.includes('  Chrome OS polski [pl-PL] lokalny (działa bez sieci)'));
  assert.ok(pelna.includes('Głos bez internetu: Chrome OS polski'));
  const pusta = Array.from(C.diagnoza({ glosy: [GLOS_EN] })).join('\n');
  assert.match(pusta, /Rozpoznawanie mowy: BRAK/); assert.match(pusta, /Synteza mowy: BRAK/); assert.match(pusta, /Sieć: BRAK/);
  assert.match(pusta, /https\): NIE/); assert.match(pusta, /Wybrany głos zapasowy: BRAK polskiego głosu/); assert.match(pusta, /Głos bez internetu: BRAK/);
  assert.match(HTML, /parametry\.get\('diag'\) === '1'/);
  assert.match(HTML, /if \(DIAG\) pokazDiagnoze\(\);/);
  assert.match(HTML, /addEventListener\('voiceschanged', odswiez\)/);
});

test('(18) strona: scena 1920×1080 skalowana, spacja i klawisze 1-9, pełny ekran, mózg wyłączony w D1', () => {
  assert.match(CSS, /\.cz-scena \{[^}]*width: 1920px; height: 1080px;/);
  assert.match(HTML, /Math\.min\(window\.innerWidth \/ 1920, window\.innerHeight \/ 1080\)/);
  assert.match(HTML, /ev\.code === 'Space'/);
  assert.match(HTML, /\/\^\[1-9\]\$\/\.test\(ev\.key\)\) scena\.kwestia\(Number\(ev\.key\) - 1\)/);
  assert.match(HTML, /ev\.target\.tagName === 'INPUT'/, 'pisanie w polu nie odpala klawiszy');
  assert.match(HTML, /requestFullscreen\(\)/);
  assert.match(HTML, /mozg: true,\n\s+pytaj: pytajMozg\n/);   /* od blizny 614 (D2) scena ma mózg */
  assert.match(HTML, /Robot-asystent trenera/);
  assert.match(HTML, /<span>Mów do Czesława<\/span>/);
  assert.match(HTML, /maxlength="500"/);
  const kolej = ['sb.js', 'js/czeslaw-kwestie.js', 'js/czeslaw-demo.mjs'].map((p) => HTML.indexOf('src="' + p + '"'));
  assert.ok(kolej[0] > 0 && kolej[0] < kolej[1] && kolej[1] < kolej[2], 'kolejność skryptów');
});

test('(19) CSS: interfejs na tokenach; surowe kolory tylko w palecie rysunku --cz-*', () => {
  const bezPalety = CSS.replace(/:root \{[^}]*\}/, '');
  assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(bezPalety), 'hex poza paletą');
  assert.ok(!/rgba?\(/.test(CSS), 'bez rgb()');
  const paleta = /:root \{([^}]*)\}/.exec(CSS)[1];
  for (const d of paleta.split(';').map((x) => x.trim()).filter(Boolean)) assert.match(d, /^--cz-[a-z-]+: #[0-9a-f]{6}$/, d);
  const uzyte = new Set((CSS.match(/var\(--st-[a-z0-9-]+/g) || []).map((x) => x.slice(4)));
  const STYL = czytaj('css/styl-biegamy.css');
  for (const t of uzyte) if (t !== '--st-na-akcencie') assert.ok(STYL.includes(t + ':'), 'token istnieje: ' + t);
});
