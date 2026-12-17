// Blizna 619: po pierwszej nocy na produkcji.
// 1) Odpowiedź ZAWSZE kończy się pełnym zdaniem: każde cięcie (znaki, zdania, limit tokenów) kończy na ostatniej kropce, wykrzykniku, pytajniku albo wielokropku.
// 2) Model mówił za długo: długość na samej górze postaci, krótsze przykłady, limit 160 tokenów; powód zakończenia w logu bez treści.
// 3) Głos: odmowa limitu kredytów dostawcy to osobna odpowiedź (strona robi 10 minut przerwy i pokazuje powód), nie goły 502.
// 4) Nasłuch: „Słucham…” dopiero, gdy mikrofon naprawdę słucha; po puszczeniu przycisku jeszcze 0,6 s; zjechanie z przycisku nie kończy nasłuchu;
//    ?diag=1 pokazuje, co przeglądarka usłyszała.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8');
const F = 'supabase/functions/_shared/';
const HTML = czytaj('czeslaw-demo.html');
const CSS = czytaj('css/czeslaw-demo.css');
const MJS = czytaj('js/czeslaw-demo.mjs');
const KW = czytaj('js/czeslaw-kwestie.js');
const INDEX_MOZG = czytaj('supabase/functions/czeslaw/index.ts');
const INDEX_GLOS = czytaj('supabase/functions/czeslaw-glos/index.ts');

let M, G, POSTAC;
test.before(async () => {
  M = await import(pathToFileURL(path.join(KORZEN, F + 'czeslaw-mozg.mjs')).href);
  G = await import(pathToFileURL(path.join(KORZEN, F + 'czeslaw-glos.mjs')).href);
  POSTAC = (await import(pathToFileURL(path.join(KORZEN, F + 'czeslaw-postac.mjs')).href)).POSTAC;
});

const KONIEC = /[.!?…]["”»')\]]*$/;
function mozgProbny(tekst, stop, zdarzenia) {
  return { postac: 'P', wiedza: [], teraz: () => new Date('2026-12-16T12:00:00Z'), user: async () => ({ id: 'u-trener' }), czyTrener: async () => true, czyKiosk: async () => false, widokKiosku: async () => null,
    policzDzis: async () => ({ count: 0, error: null }), zapiszZuzycie: async () => {}, zdarzenie: (z) => { if (zdarzenia) zdarzenia.push(z); },
    model: async (w) => { if (zdarzenia) zdarzenia.maxTokens = w.maxTokens; return { ok: true, tekst, usage: { input_tokens: 10, output_tokens: 5 }, model: 'm-test', stop }; } };
}

test('(1) pełne zdanie: tekst urwany w pół słowa albo w pół zdania traci niedokończony koniec; sam urwany kawałek nie idzie na ekran', () => {
  const P = M.pelneZdania;
  assert.strictEqual(P('Kolego, ja głosu nie zmieniam, ja tylko piszę tekst. Czytanie na gł'), 'Kolego, ja głosu nie zmieniam, ja tylko piszę tekst.', 'w pół słowa (przypadek z 16.12)');
  assert.strictEqual(P('Raz w tygodniu wystarczy. Między mocnymi dniami zawsze dzień'), 'Raz w tygodniu wystarczy.', 'w pół zdania');
  assert.strictEqual(P('Raz! Dwa? Trzy… Cztery i pół'), 'Raz! Dwa? Trzy…');
  assert.strictEqual(P('Pełne zdanie. I drugie pełne!'), 'Pełne zdanie. I drugie pełne!', 'pełnego tekstu nie rusza');
  assert.strictEqual(P('Biegaj równo. A potem…'), 'Biegaj równo. A potem…', 'wielokropek kończy zdanie');
  assert.strictEqual(P('Mówi: "Tankuj, tankuj!"'), 'Mówi: "Tankuj, tankuj!"', 'cudzysłów po znaku kończy zdanie');
  assert.strictEqual(P('Czytanie na gł', true), '', 'jedyny kawałek po cięciu: nic');
  assert.strictEqual(P('Jasne, kolego', false), 'Jasne, kolego.', 'jedyny kawałek bez cięcia: całe zdanie bez kropki dostaje kropkę');
  assert.strictEqual(P('Jasne, kolego'), 'Jasne, kolego.'); assert.strictEqual(P(''), ''); assert.strictEqual(P('   ', true), '');
  for (const [t, tryb, uciete] of [['Raz. Dwa. Trzy. Cztery. Pięć. Sześć i pó', 'ogolny', true], ['Zapytaj trenera. Biegaj równo. A potem odpocz', 'ogolny', false], ['Przerwij trening. Idź do lekarza. A potem zgł', 'sesja', true],
    ['Kolego, ja głosu nie zmieniam, ja tylko piszę tekst. Czytanie na gł', 'ogolny', false]]) {
    const w = M.ksztaltOdpowiedzi(t, tryb, uciete);
    assert.ok(w && KONIEC.test(w), 'kształt kończy pełnym zdaniem: ' + w);
    assert.ok(t.includes(w), 'i jest kawałkiem oryginału: ' + w);
  }
  assert.strictEqual(M.ksztaltOdpowiedzi('Czytanie na gł', 'ogolny', true), '');
  const dluga = 'Zdanie pierwsze. ' + 'bardzo długie zdanie bez końca '.repeat(40);
  assert.strictEqual(M.czyscOdpowiedz(dluga), 'Zdanie pierwsze.', 'cięcie na 600 znakach kończy na ostatnim pełnym zdaniu, nawet krótkim');
  assert.strictEqual(M.czyscOdpowiedz('x'.repeat(900)), '');
  const rowno = 'A'.repeat(590) + '. Koniec.';
  assert.strictEqual(M.czyscOdpowiedz(rowno), rowno, 'tekst do 600 znaków bez zmian');
});

test('(2) mózg: odpowiedź urwana limitem tokenów albo w pół słowa wraca jako pełne zdania; sam urwany kawałek = 502; log dostaje powód zakończenia i długości, bez treści', async () => {
  assert.strictEqual(M.MAX_TOKENS, 250);
  const zd = [];
  let r = await M.obsluz({ tryb: 'ogolny', pytanie: 'Zmień głos.' }, mozgProbny('Kolego, ja głosu nie zmieniam, ja tylko piszę tekst. Czytanie na gł', 'max_tokens', zd));
  assert.strictEqual(r.status, 200); assert.strictEqual(r.cialo.odpowiedz, 'Kolego, ja głosu nie zmieniam, ja tylko piszę tekst.');
  assert.strictEqual(zd.maxTokens, 250, 'model dostaje limit 250 tokenów (od 620 bezpiecznik, bez myślenia)');
  assert.deepStrictEqual(zd[0], { stop: 'max_tokens', surowe: 67, wynik: 52 });
  assert.ok(!JSON.stringify(zd).includes('Kolego'), 'w zdarzeniu nie ma treści');
  r = await M.obsluz({ tryb: 'ogolny', pytanie: 'Zmień głos.' }, mozgProbny('Kolego, ja głosu nie zmieniam. Czytanie na gł', 'end_turn'));
  assert.strictEqual(r.cialo.odpowiedz, 'Kolego, ja głosu nie zmieniam.', 'także gdy model nie zgłosił limitu');
  r = await M.obsluz({ tryb: 'ogolny', pytanie: 'Zmień głos.' }, mozgProbny('Czytanie na gł', 'max_tokens'));
  assert.strictEqual(r.status, 502, 'sam urwany kawałek nie idzie na ekran; strona weźmie gotowe wejście');
  r = await M.obsluz({ tryb: 'ogolny', pytanie: 'Cześć.' }, mozgProbny('Cześć, kolego', 'end_turn'));
  assert.strictEqual(r.cialo.odpowiedz, 'Cześć, kolego.');
  const pada = mozgProbny('Raz. Dwa.', 'end_turn'); pada.zdarzenie = () => { throw new Error('log'); };
  r = await M.obsluz({ tryb: 'ogolny', pytanie: 'Cześć.' }, pada);
  assert.strictEqual(r.cialo.odpowiedz, 'Raz. Dwa.', 'błąd logu nie psuje rozmowy');
  for (let i = 0; i < 40; i++) {
    const t = 'Równe tempo od startu. Jedzenie co pół godziny! Długie wybiegania dzień po dniu? Nocą głowa… I jeszcze buty większe o pół numeru.'.slice(0, 20 + i * 3);
    const w = await M.obsluz({ tryb: 'ogolny', pytanie: 'Jak?' }, mozgProbny(t, 'max_tokens'));
    if (w.status === 200) assert.ok(KONIEC.test(w.cialo.odpowiedz), 'cięcie w znaku ' + (20 + i * 3) + ': ' + w.cialo.odpowiedz); else assert.strictEqual(w.status, 502);
  }
  assert.match(INDEX_MOZG, /tekst: s\.tekst, usage: s\.usage, model: MODEL, stop: s\.stop,/);
  assert.match(INDEX_MOZG, /zdarzenie: \(z: \{ stop: string; surowe: number; wynik: number \}\) => \{ console\.log\("\[czeslaw\] koniec:", z\.stop \|\| "brak", "znaki od modelu:", z\.surowe, "znaki odpowiedzi:", z\.wynik\); \},/);
});

test('(3) postać: długość na samej górze, zasada w kodzie, przykłady krótkie (do 3 zdań i 40 słów)', () => {
  assert.ok(POSTAC.startsWith('DŁUGOŚĆ: każda Twoja odpowiedź to 2 do 3 krótkich zdań, razem najwyżej 40 słów. Wszystko ponad to zostanie ucięte.\n\nJesteś Czesław,'));
  const s = M.zbudujSystem({ tryb: 'ogolny', postac: POSTAC, wiedza: [], sesja: null });
  assert.ok(s.includes('krótko: 2 do 3 zdań, razem najwyżej 40 słów (wszystko ponad 4 zdania zostanie ucięte)'));
  const odp = POSTAC.split('\n').filter((l) => l.startsWith('Czesław: ')).map((l) => l.slice(9));
  assert.ok(odp.length >= 9);
  for (const o of odp) {
    assert.ok(M.zdania(o).length <= 3, 'do 3 zdań: ' + o);
    assert.ok(o.split(/\s+/).length <= 40, 'do 40 słów: ' + o);
    assert.ok(KONIEC.test(o), 'pełne zdanie: ' + o);
  }
  const srednio = odp.reduce((a, o) => a + o.length, 0) / odp.length;
  assert.ok(srednio < 150, 'średnia długość przykładu ' + Math.round(srednio) + ' znaków');
});

const UST = 'elevenlabs:GLOS1:model1', TRENER = 't-1';
function glosProbny(wynik) {
  return { ustawienie: UST, maKlucz: true, gotowe: [], user: async () => ({ id: TRENER }), czyTrener: async () => true, czytajNagranie: async () => null, zapiszNagranie: async () => {},
    syntezuj: async () => wynik, zdarzenie: () => {} };
}
test('(4) funkcja głosu: limit kredytów dostawcy to 429 z przerwą 10 minut, inne odmowy to 502 z kodem i powodem dostawcy', async () => {
  assert.strictEqual(G.PRZERWA_PO_LIMICIE_MIN, 10);
  let r = await G.obsluz({ tekst: 'Raz w tygodniu.' }, glosProbny({ ok: false, dzwiek: null, kod: 401, powod: 'quota_exceeded' }));
  assert.strictEqual(r.status, 429); assert.deepStrictEqual(r.cialo, { blad: 'limit-dostawcy', przerwaMin: 10 });
  r = await G.obsluz({ tekst: 'Raz w tygodniu.' }, glosProbny({ ok: false, dzwiek: null, kod: 401, powod: 'invalid_api_key' }));
  assert.strictEqual(r.status, 502); assert.deepStrictEqual(r.cialo, { blad: 'dostawca', kod: 401, powod: 'invalid_api_key' });
  r = await G.obsluz({ tekst: 'Raz w tygodniu.' }, glosProbny({ ok: false, dzwiek: null, kod: 500, powod: '' }));
  assert.deepStrictEqual(r.cialo, { blad: 'dostawca', kod: 500, powod: '' });
  for (const zly of ['Quota <b>x</b>', 'a b', 'x'.repeat(41), 7, null, 'quota_exceeded ']) {
    r = await G.obsluz({ tekst: 'Raz w tygodniu.' }, glosProbny({ ok: false, dzwiek: null, kod: 99999, powod: zly }));
    assert.deepStrictEqual(r.cialo, { blad: 'dostawca', kod: 0, powod: '' }, 'powód i kod spoza wzorca nie idą do strony: ' + zly);
  }
  r = await G.obsluz({ tekst: 'Raz w tygodniu.' }, glosProbny(null));
  assert.deepStrictEqual(r.cialo, { blad: 'dostawca', kod: 0, powod: '' });
  r = await G.obsluz({ tekst: 'Raz w tygodniu.' }, glosProbny({ ok: true, dzwiek: new Uint8Array(5000).fill(3) }));
  assert.strictEqual(r.status, 200);
  assert.match(INDEX_GLOS, /try \{ const j = await r\.json\(\); powod = String\(j\?\.detail\?\.code \|\| j\?\.detail\?\.status \|\| ""\)\.slice\(0, 40\); \} catch \(_\) \{ powod = ""; \}/);
  assert.match(INDEX_GLOS, /return \{ ok: false, dzwiek: null, kod: r\.status, powod \};/);
  assert.match(INDEX_GLOS, /if \(wynik\.status !== 200 \|\| !wynik\.dzwiek\) return json\(CORS, wynik\.status, wynik\.cialo, wynik\.czasy\);/);
});

function elem() { const e = { textContent: '', hidden: false, value: '', atr: {}, sluchacze: {}, przechwycone: [] }; e.setAttribute = (k, v) => { e.atr[k] = String(v); }; e.addEventListener = (n, f) => { (e.sluchacze[n] = e.sluchacze[n] || []).push(f); };
  e.appendChild = () => {}; e.setPointerCapture = (id) => { e.przechwycone.push(id); }; e.wyslij = (n, ev) => (e.sluchacze[n] || []).forEach((f) => f(ev)); return e; }
function scenaProbna() {
  const g = { Promise, String, Number, Math, Array, Object, RegExp, JSON, document: { createElement: () => elem() } };
  g.globalThis = g; vm.createContext(g); vm.runInContext(KW, g); vm.runInContext(MJS, g);
  const el = {}; ['postac', 'przycisk', 'stan', 'pytanie', 'odpowiedz', 'znaczek', 'kwestie', 'pisz', 'pole'].forEach((n) => { el[n] = elem(); });
  const czasowe = []; let teraz = 1000;
  const zegar = { setTimeout: (f, ms) => { czasowe.push({ f, kiedy: teraz + ms, ms }); return czasowe.length; }, setInterval: () => 1, clearInterval: () => {}, clearTimeout: () => {} };
  const przesun = (ms) => { teraz += ms; czasowe.filter((c) => !c.byl && c.kiedy <= teraz).forEach((c) => { c.byl = true; c.f(); }); };
  const rozp = [], mowione = [];
  const scena = g.BM_CZESLAW.scena({ el, kwestie: g.BM_CZESLAW_KWESTIE, zegar, teraz: () => teraz, synteza: { getVoices: () => [{ name: 'Polski próbny', lang: 'pl-PL', localService: true }], cancel: () => {}, speak: (w) => { mowione.push(w.text); } },
    Wypowiedz: function (t) { this.text = t; }, online: () => true, mozg: false,
    rozpoznawanie: () => { const r = { start() { r.ruszyl = true; }, stop() { r.stop_ = (r.stop_ || 0) + 1; }, abort() {} }; rozp.push(r); return r; } });
  scena.start();
  return { g, el, scena, rozp, mowione, czasowe, przesun };
}
const tik = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };

test('(5) nasłuch: „Chwila…” do startu mikrofonu, potem „Słucham…” i kolor; po puszczeniu jeszcze 0,6 s; zjechanie z przycisku nie kończy; diagnoza pokazuje, co usłyszano', async () => {
  const s = scenaProbna();
  s.el.przycisk.wyslij('pointerdown', { preventDefault() {}, pointerId: 7 });
  assert.deepStrictEqual(s.el.przycisk.przechwycone, [7], 'wskaźnik przechwycony');
  assert.strictEqual(s.el.stan.textContent, 'Chwila…'); assert.strictEqual(s.el.przycisk.atr['aria-pressed'], 'false'); assert.strictEqual(s.el.przycisk.atr['data-czeka'], '1');
  const r = s.rozp[0]; assert.ok(r.ruszyl, 'nasłuch startuje od razu przy wciśnięciu');
  s.el.przycisk.wyslij('pointerdown', { preventDefault() {}, pointerId: 7 }); assert.strictEqual(s.rozp.length, 1, 'drugie wciśnięcie w trakcie nie zaczyna drugiego nasłuchu');
  s.przesun(430); r.onaudiostart();
  assert.strictEqual(s.el.stan.textContent, 'Słucham…'); assert.strictEqual(s.el.przycisk.atr['aria-pressed'], 'true'); assert.strictEqual(s.el.przycisk.atr['data-czeka'], '0');
  assert.strictEqual((s.el.przycisk.sluchacze.pointerleave || []).length, 0, 'zjechanie z przycisku nie kończy nasłuchu');
  assert.strictEqual((s.el.przycisk.sluchacze.pointerup || []).length, 1); assert.strictEqual((s.el.przycisk.sluchacze.pointercancel || []).length, 1);
  s.przesun(1500);
  s.el.przycisk.wyslij('pointerup');
  assert.ok(!r.stop_, 'puszczenie nie kończy nasłuchu od razu');
  s.el.przycisk.wyslij('pointerup'); s.przesun(599); assert.ok(!r.stop_);
  s.przesun(1); assert.strictEqual(r.stop_, 1, 'koniec po 600 ms, raz');
  r.onend(); await tik();
  assert.match(s.el.odpowiedz.textContent, /./, 'pusty nasłuch kończy się gotową kwestią „nie dosłyszałem”');
  const o = s.scena.ostatnio();
  /* Od 625d nasłuch niesie też liczby mikrofonu i dosłuchu (pierwszy nasłuch, Czesław nie mówił, zamknięcie 600 ms po puszczeniu). */
  assert.deepStrictEqual(JSON.parse(JSON.stringify(o.sluch)), { uslyszane: '', blad: '', doMikrofonuMs: 430, trzymanieMs: 1930, przerwaMs: null, mowil: false, ostatniTekstMs: null, ostatecznyMs: null, zamkniecieMs: 600 });
  const d = s.g.BM_CZESLAW.diagnoza({ glosy: [], ostatnio: o }).join('\n');
  assert.match(d, /Ostatni nasłuch: usłyszane NIC; błąd: brak; mikrofon ruszył po 430 ms; przycisk trzymany 1930 ms/);

  const k = scenaProbna();
  k.scena.nacisnij(); const rk = k.rozp[0];
  k.przesun(200); k.scena.pusc();
  assert.strictEqual(k.el.stan.textContent, 'Chwila…', 'puszczone przed startem mikrofonu');
  k.przesun(300); rk.onaudiostart(); rk.onresult({ results: [[{ transcript: 'ręce' }]] });
  k.przesun(300); assert.strictEqual(rk.stop_, 1);
  rk.onerror({ error: 'no-speech' }); rk.onend(); await tik();
  const ok = k.scena.ostatnio();
  /* 625d: tekst przyszedł 300 ms po puszczeniu (nieostateczny), rozpoznawanie zamknięte po 600 ms. */
  assert.deepStrictEqual(JSON.parse(JSON.stringify(ok.sluch)), { uslyszane: 'ręce', blad: 'no-speech', doMikrofonuMs: 500, trzymanieMs: 200, przerwaMs: null, mowil: false, ostatniTekstMs: 300, ostatecznyMs: null, zamkniecieMs: 600 });
  assert.match(k.g.BM_CZESLAW.diagnoza({ glosy: [], ostatnio: ok }).join('\n'), /Ostatni nasłuch: usłyszane „ręce”; błąd: no-speech; mikrofon ruszył po 500 ms; przycisk trzymany 200 ms/);

  const b = scenaProbna();
  b.scena.nacisnij(); b.scena.pusc(); b.przesun(600); b.rozp[0].onend(); await tik();
  assert.match(b.g.BM_CZESLAW.diagnoza({ glosy: [], ostatnio: b.scena.ostatnio() }).join('\n'), /mikrofon ruszył po — \(nie zgłosił startu\); przycisk trzymany 0 ms/);
  const stary = scenaProbna();
  stary.scena.nacisnij(); const r1 = stary.rozp[0]; stary.scena.pusc(); r1.onend(); await tik();
  stary.scena.nacisnij(); const r2 = stary.rozp[1]; stary.przesun(600);
  assert.ok(!r2.stop_, 'spóźniony koniec poprzedniego nasłuchu nie zatrzymuje nowego'); assert.ok(!r1.stop_, 'zakończonego nasłuchu nikt już nie zatrzymuje');
  assert.ok(!/Date\.now|new Date\(/.test(MJS), 'scena bez prawdziwego zegara: czas podaje strona');
  assert.match(HTML, /teraz: function \(\) \{ return Date\.now\(\); \},/);
  assert.match(CSS, /\.cz-mow\[data-czeka="1"\] \{ opacity: 0\.6; \}/);
  assert.match(CSS, /\.cz-mow\[aria-pressed="true"\] \{ [^}]*background: var\(--st-ok\);/);
});

test('(6) strona: odmowa limitu kredytów ma własny napis i 10 minut przerwy dla odpowiedzi mózgu; inne odmowy pokazują kod i powód dostawcy; diagnoza pokazuje długość odpowiedzi', () => {
  const f = HTML.slice(HTML.indexOf('async function glosZdalny'), HTML.indexOf('async function pytajMozg'));
  assert.match(f, /if \(opcje && opcje\.mozg === true && Date\.now\(\) < glosPrzerwaDo\) return rezygnuj\("limit kredytów klucza wyczerpany \(przerwa do "/);
  assert.ok(f.indexOf('Date.now() < glosPrzerwaDo') < f.indexOf('await sb.auth.getSession()'), 'w czasie przerwy strona nie woła funkcji');
  assert.match(f, /if \(d && d\.blad === "limit-dostawcy"\) \{\s*var min = Number\(d\.przerwaMin\);\s*glosPrzerwaDo = Date\.now\(\) \+ \(min > 0 && min <= 60 \? min : 10\) \* 60000;\s*return rezygnuj\("limit kredytów klucza wyczerpany"\);/);
  assert.match(f, /return rezygnuj\("kod HTTP " \+ odp\.status \+ \(d && d\.powod \? " \(dostawca: " \+ String\(d\.powod\)\.slice\(0, 40\) \+ "\)" : d && d\.kod \? " \(dostawca: kod " \+ Number\(d\.kod\) \+ "\)" : ""\)\);/);
  assert.match(MJS, /zapamietaj\(\{ znakiOdpowiedzi: caly\.length \}\);/);
  const g = {}; g.globalThis = g; g.document = { createElement: () => elem() }; vm.createContext(g); vm.runInContext(MJS, g);
  const d = g.BM_CZESLAW.diagnoza({ glosy: [], ostatnio: { znakiOdpowiedzi: 187 }, glosZapas: { powod: 'limit kredytów klucza wyczerpany', ms: 512 } }).join('\n');
  assert.match(d, /Ostatnia odpowiedź mózgu: 187 znaków/);
  assert.match(d, /Ostatnie przejście na głos zapasowy: limit kredytów klucza wyczerpany po 512 ms/);
  assert.ok(!/Ostatni nasłuch|odpowiedź mózgu/.test(g.BM_CZESLAW.diagnoza({ glosy: [], ostatnio: {} }).join('\n')));
});
