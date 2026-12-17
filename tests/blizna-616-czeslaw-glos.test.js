// Blizna 616 (etap D3): głos Czesława z funkcji czeslaw-glos.
// 1) Jedno ustawienie głosu po stronie serwera ("dostawca:głos:model"); strona nie zna dostawcy ani nazwy głosu.
// 2) Pamięć nagrań: tekst z listy gotowych wejść jest generowany raz i potem idzie z pliku; odpowiedzi mózgu nie są zapisywane.
// 3) Odpowiedź oznaczona jako „bez głosu” (o konkretnej osobie) nie idzie ani do funkcji głosu, ani do głosu przeglądarki.
// 4) Każda odmowa albo awaria głosu kończy się głosem przeglądarki, nie ciszą.
// 5) Znacznik „bez głosu” ustawia kod mózgu (dane osoby w kontekście), nigdy treść odpowiedzi modelu.
// 6) Nagranie powstaje tylko dla tekstu, o który ktoś poprosił; nikt nie generuje całej listy naraz.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { pathToFileURL } = require('node:url');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8');
const F = 'supabase/functions/';
const MODUL = czytaj(F + '_shared/czeslaw-glos.mjs');
const INDEX = czytaj(F + 'czeslaw-glos/index.ts');
const MJS = czytaj('js/czeslaw-demo.mjs');
const KW = czytaj('js/czeslaw-kwestie.js');
const HTML = czytaj('czeslaw-demo.html');
const CONFIG = czytaj('supabase/config.toml');
const MIG = czytaj('supabase/migrations/20261278_czeslaw_glos_kubelek.sql');
const WYC = czytaj('supabase/migrations/20261278_WYCOFANIE_czeslaw_glos_kubelek.sql');
const TEST_SH = czytaj('tools/czeslaw-glos-test.sh');
const TEST_SQL = czytaj('tools/czeslaw-glos-test.sql');
const bezKomentarzy = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/^\s*--.*$/gm, '');

let G, K, M;
test.before(async () => {
  M = await import(pathToFileURL(path.join(KORZEN, F + '_shared/czeslaw-mozg.mjs')).href);
  G = await import(pathToFileURL(path.join(KORZEN, F + '_shared/czeslaw-glos.mjs')).href);
  const g = {}; g.globalThis = g; vm.createContext(g); vm.runInContext(KW, g); K = g.BM_CZESLAW_KWESTIE;
});

const UST = 'elevenlabs:GlosProbny123:model_probny';
const DZWIEK = () => new Uint8Array(400).fill(7);
const TRENER = 'aaaaaaaa-1111-2222-3333-444444444444';
function atrapa(o) {
  o = o || {};
  const log = { syntez: [], zapisy: [], odczyty: [], zdarzenia: [] };
  const magazyn = o.magazyn || new Map();
  const deps = {
    ustawienie: o.ustawienie === undefined ? UST : o.ustawienie,
    maKlucz: o.maKlucz !== false,
    gotowe: o.gotowe || G.listaGotowych(K),
    user: async () => (o.user === undefined ? { id: TRENER } : o.user),
    czyTrener: async (id) => { if (o.bazaPada) throw new Error('baza'); return o.trener !== false && id === TRENER; },
    czytajNagranie: async (s) => { log.odczyty.push(s); if (o.odczytPada) throw new Error('magazyn'); return magazyn.has(s) ? magazyn.get(s) : null; },
    zapiszNagranie: async (s, d) => { log.zapisy.push(s); if (o.zapisPada) throw new Error('magazyn'); magazyn.set(s, d); },
    syntezuj: async (w) => { log.syntez.push(w); if (o.dostawcaPada) throw new Error('siec'); return o.syntezWynik || { ok: true, dzwiek: DZWIEK() }; },
    zdarzenie: (n, z) => { log.zdarzenia.push([n, z]); },
  };
  return { deps, log, magazyn };
}

test('(1) jedno ustawienie głosu: "dostawca:głos:model"; zły napis odrzucony; domyślne jest poprawne', () => {
  assert.deepStrictEqual({ ...G.czytajUstawienie(UST) }, { ok: true, dostawca: 'elevenlabs', glos: 'GlosProbny123', model: 'model_probny' });
  assert.strictEqual(G.czytajUstawienie(G.USTAWIENIE_DOMYSLNE).ok, true);
  assert.strictEqual(G.USTAWIENIE_DOMYSLNE, 'elevenlabs:nPczCjzI2devNBz1zQrb:eleven_v4_turbo', 'domyślnie głos gotowy (Brian), który działa na darmowym planie; głos z biblioteki dałby odmowę');
  assert.strictEqual(G.czytajUstawienie('  ' + UST + ' ').ok, true);
  ['', null, undefined, 'elevenlabs', 'elevenlabs:glos', 'elevenlabs:glos:model:nadmiar', 'inny:GlosProbny123:model', 'elevenlabs:../../x:model', 'elevenlabs:g l o s:model',
    'elevenlabs:GlosProbny123:mo/del', 'elevenlabs:ab:model', 'elevenlabs:' + 'a'.repeat(65) + ':model', 'elevenlabs:GlosProbny123:m?x=1'].forEach((z) => assert.strictEqual(G.czytajUstawienie(z).ok, false, String(z)));
  assert.deepStrictEqual(Array.from(G.DOSTAWCY), ['elevenlabs']);
});

test('(2) tekst do przeczytania: napis do 600 znaków, bez znaków sterujących; reszta odrzucona', () => {
  assert.strictEqual(G.czyscTekst('  Ręce\n luźno!\u0000  '), 'Ręce luźno!');
  assert.strictEqual(G.czyscTekst('a'.repeat(600)).length, 600);
  [null, undefined, 5, {}, [], '', '   ', 'a'.repeat(601), 'a'.repeat(5000)].forEach((z) => assert.strictEqual(G.czyscTekst(z), null));
  assert.strictEqual(G.TEKST_MAX, 600);
});

test('(3) lista gotowych wejść: każda wersja każdego wejścia z pliku strony, bez powtórzeń', () => {
  const l = G.listaGotowych(K);
  let ile = 0;
  K.KWESTIE.forEach((k) => [k.tekst].concat(k.warianty || []).forEach((t) => { ile++; assert.ok(l.includes(t), t); }));
  [K.NIE_DOSLYSZALEM, K.BEZ_ODPOWIEDZI, K.AWARIA, K.BEZ_INTERNETU, K.LIMIT_ROZMOW].concat(K.NIE_DOSLYSZALEM_WARIANTY, K.BEZ_ODPOWIEDZI_WARIANTY, K.AWARIA_WARIANTY).forEach((t) => { ile++; assert.ok(l.includes(t), t); });
  assert.strictEqual(l.length, ile); assert.strictEqual(new Set(l).size, l.length);
  assert.ok(l.length >= 40, 'lista ma kilkadziesiąt wersji: ' + l.length);
  assert.deepStrictEqual(G.listaGotowych(null), []); assert.deepStrictEqual(G.listaGotowych({ KWESTIE: [null, { tekst: 'A' }, { tekst: 'A', warianty: ['B', 5, ''] }] }), ['A', 'B']);
});

test('(4) ścieżka nagrania: stała dla tego samego głosu i tekstu, inna po zmianie głosu, modelu albo tekstu; bez tekstu w nazwie', async () => {
  const u = G.czytajUstawienie(UST), s1 = await G.sciezkaNagrania(u, 'Ręce luźno!');
  assert.match(s1, /^elevenlabs\/[0-9a-f]{64}\.mp3$/);
  assert.strictEqual(await G.sciezkaNagrania(u, 'Ręce luźno!'), s1);
  assert.notStrictEqual(await G.sciezkaNagrania(u, 'Ręce luźno'), s1);
  assert.notStrictEqual(await G.sciezkaNagrania({ ...u, glos: 'InnyGlos456' }, 'Ręce luźno!'), s1);
  assert.notStrictEqual(await G.sciezkaNagrania({ ...u, model: 'inny_model' }, 'Ręce luźno!'), s1);
  assert.notStrictEqual(await G.sciezkaNagrania({ ...u, glos: 'GlosProbny123\nmodel_probny', model: 'x' }, 'y'), await G.sciezkaNagrania({ ...u, glos: 'GlosProbny123', model: 'model_probny\nx' }, 'y'));
});

test('(5) odmowy: bez sesji 401, zły tekst 400, nie trener 403, baza 503, złe ustawienie 503 z wyłączeniem; dostawca nie jest wtedy wołany', async () => {
  const t = K.KWESTIE[0].tekst;
  const przyp = [[{ user: null }, { tekst: t }, 401, 'brak-sesji'], [{ user: {} }, { tekst: t }, 401, 'brak-sesji'], [{}, {}, 400, 'zly-tekst'], [{}, null, 400, 'zly-tekst'], [{}, { tekst: 'a'.repeat(601) }, 400, 'zly-tekst'],
    [{ trener: false }, { tekst: t }, 403, 'nie-trener'], [{ bazaPada: true }, { tekst: t }, 503, 'baza'], [{ ustawienie: 'zle' }, { tekst: t }, 503, 'ustawienie'], [{ ustawienie: 'obcy:GlosProbny123:model' }, { tekst: t }, 503, 'ustawienie']];
  for (const [o, cialo, status, blad] of przyp) {
    const a = atrapa(o), w = await G.obsluz(cialo, a.deps);
    assert.strictEqual(w.status, status, blad); assert.strictEqual(w.cialo.blad, blad);
    assert.strictEqual(a.log.syntez.length, 0, blad + ': dostawca nie wołany'); assert.strictEqual(a.log.zapisy.length, 0); assert.strictEqual(w.dzwiek, undefined);
  }
  assert.strictEqual((await G.obsluz({ tekst: t }, atrapa({ ustawienie: 'zle' }).deps)).cialo.wylacz, true);
  const pad = atrapa({}); pad.deps.user = async () => { throw new Error('x'); };
  assert.strictEqual((await G.obsluz({ tekst: t }, pad.deps)).status, 401);
});

test('(6) gotowe wejście: pierwszy raz od dostawcy i do pliku, potem z pliku bez dostawcy (także bez klucza)', async () => {
  const t = K.KWESTIE[2].warianty[0], magazyn = new Map();
  const a = atrapa({ magazyn }), w1 = await G.obsluz({ tekst: t }, a.deps);
  assert.strictEqual(w1.status, 200); assert.strictEqual(w1.zrodlo, 'nowe'); assert.ok(w1.dzwiek instanceof Uint8Array); assert.strictEqual(w1.znaki, t.length);
  assert.strictEqual(magazyn.size, 1, 'jedno żądanie = jedno nagranie; reszta listy nie jest generowana');
  assert.strictEqual(a.log.syntez.length, 1);
  assert.deepStrictEqual({ ...a.log.syntez[0] }, { dostawca: 'elevenlabs', glos: 'GlosProbny123', model: 'model_probny', tekst: t }, 'do dostawcy idzie tylko ustawienie i tekst');
  const sc = await G.sciezkaNagrania(G.czytajUstawienie(UST), t);
  assert.deepStrictEqual(a.log.zapisy, [sc]); assert.ok(magazyn.has(sc));
  assert.deepStrictEqual(a.log.zdarzenia, [['nowe-do-pliku', t.length]]);
  const b = atrapa({ magazyn, maKlucz: false }), w2 = await G.obsluz({ tekst: '  ' + t + '  ' }, b.deps);
  assert.strictEqual(w2.status, 200); assert.strictEqual(w2.zrodlo, 'plik'); assert.strictEqual(w2.znaki, 0, 'z pliku nic nie idzie do dostawcy'); assert.strictEqual(b.log.syntez.length, 0, 'drugi raz bez dostawcy'); assert.strictEqual(b.log.zapisy.length, 0);
  const c = atrapa({ magazyn, ustawienie: 'elevenlabs:InnyGlos456:model_probny' }), w3 = await G.obsluz({ tekst: t }, c.deps);
  assert.strictEqual(w3.zrodlo, 'nowe', 'po zmianie głosu stare nagranie nie jest używane'); assert.strictEqual(c.log.syntez.length, 1); assert.strictEqual(magazyn.size, 2);
});

test('(7) odpowiedź mózgu (tekst spoza listy): od dostawcy, NIE zapisana i nie szukana w plikach; bez klucza odmowa z wyłączeniem', async () => {
  const t = 'Spokojny bieg ma być spokojny, kolego! Tak, żeby dało się swobodnie gadać.';
  const a = atrapa({}), w = await G.obsluz({ tekst: '  ' + t.replace(' ', '\n ') + '  ' }, a.deps);
  assert.strictEqual(w.status, 200); assert.strictEqual(w.zrodlo, 'nowe');
  assert.strictEqual(a.log.syntez[0].tekst, t, 'do dostawcy idzie tekst oczyszczony');
  assert.strictEqual(a.log.syntez.length, 1); assert.strictEqual(a.log.zapisy.length, 0, 'odpowiedź mózgu nie trafia do kubełka'); assert.strictEqual(a.log.odczyty.length, 0); assert.strictEqual(a.magazyn.size, 0);
  assert.deepStrictEqual(a.log.zdarzenia, [['nowe', t.length]], 'w zdarzeniu rodzaj i liczba znaków, bez treści');
  const b = atrapa({ maKlucz: false }), w2 = await G.obsluz({ tekst: t }, b.deps);
  assert.strictEqual(w2.status, 503); assert.strictEqual(w2.cialo.blad, 'brak-klucza'); assert.strictEqual(w2.cialo.wylacz, true); assert.strictEqual(b.log.syntez.length, 0);
  const c = atrapa({ maKlucz: false }), w3 = await G.obsluz({ tekst: K.KWESTIE[0].tekst }, c.deps);
  assert.strictEqual(w3.status, 503, 'gotowe wejście bez nagrania i bez klucza też odmawia'); assert.strictEqual(c.log.syntez.length, 0);
  const d = atrapa({ gotowe: 'nie lista' }), w4 = await G.obsluz({ tekst: K.KWESTIE[0].tekst }, d.deps);
  assert.strictEqual(w4.status, 200); assert.strictEqual(d.log.zapisy.length, 0, 'bez listy gotowych nic nie jest zapisywane');
});

test('(8) awarie: dostawca 502; zepsuty magazyn nie blokuje głosu; zły plik z magazynu jest pomijany', async () => {
  const t = K.KWESTIE[1].tekst;
  for (const o of [{ dostawcaPada: true }, { syntezWynik: { ok: false, dzwiek: DZWIEK() } }, { syntezWynik: { ok: false, dzwiek: null } }, { syntezWynik: { ok: true, dzwiek: new Uint8Array(5) } }, { syntezWynik: { ok: true, dzwiek: 'tekst' } }, { syntezWynik: { ok: true, dzwiek: new Uint8Array(1048577) } }]) {
    const a = atrapa(o), w = await G.obsluz({ tekst: t }, a.deps);
    assert.strictEqual(w.status, 502); assert.strictEqual(w.cialo.blad, 'dostawca'); assert.strictEqual(a.log.zapisy.length, 0, 'zły dźwięk nie trafia do pliku'); assert.strictEqual(a.log.zdarzenia.length, 0);
  }
  const a = atrapa({ odczytPada: true }), w = await G.obsluz({ tekst: t }, a.deps);
  assert.strictEqual(w.status, 200); assert.strictEqual(w.zrodlo, 'nowe');
  const b = atrapa({ zapisPada: true }), w2 = await G.obsluz({ tekst: t }, b.deps);
  assert.strictEqual(w2.status, 200, 'błąd zapisu nagrania nie zabiera głosu');
  const sc = await G.sciezkaNagrania(G.czytajUstawienie(UST), t);
  const c = atrapa({ magazyn: new Map([[sc, new Uint8Array(3)]]) }), w3 = await G.obsluz({ tekst: t }, c.deps);
  assert.strictEqual(w3.zrodlo, 'nowe', 'za krótki plik = generuj od nowa'); assert.strictEqual(c.log.syntez.length, 1);
  const e = atrapa({}); e.deps.zdarzenie = () => { throw new Error('log'); };
  assert.strictEqual((await G.obsluz({ tekst: t }, e.deps)).status, 200);
});

test('(9) funkcja: JWT wymagane, sesja i trener sprawdzani, klucze tylko z sekretów, limit czasu dostawcy, treść nie trafia do logów', () => {
  assert.match(CONFIG, /\[functions\.czeslaw-glos\]\s*\nverify_jwt = true/);
  const kod = bezKomentarzy(INDEX);
  assert.match(kod, /user: \(\) => wymagajUsera\(req\)/);
  assert.match(kod, /from\("coaches"\)\.select\("id"\)\.eq\("id", id\)\.maybeSingle\(\);\s*if \(error\) throw error;/);
  assert.match(kod, /Deno\.env\.get\("ELEVENLABS_API_KEY"\)/); assert.match(kod, /ustawienie: Deno\.env\.get\("CZESLAW_GLOS"\) \|\| USTAWIENIE_DOMYSLNE/);
  assert.ok(!/sk_[A-Za-z0-9]{10,}|xi-api-key": "[^"]/.test(INDEX), 'żadnego klucza w kodzie');
  assert.match(kod, /const naOdpowiedz = setTimeout\(\(\) => przerwij\.abort\(\), CZAS_DOSTAWCY_MS\);/);
  assert.match(kod, /signal: przerwij\.signal,\n        \}\)\.finally\(\(\) => clearTimeout\(naOdpowiedz\)\);\n        setTimeout\(\(\) => przerwij\.abort\(\), CZAS_STRUMIENIA_MS\);/);
  assert.match(kod, /import "\.\.\/\.\.\/\.\.\/js\/czeslaw-kwestie\.js";/, 'lista gotowych wejść z tej samej kopii co strona');
  assert.strictEqual((kod.match(/\bGOTOWE\b/g) || []).length, 2, 'lista gotowych tylko policzona i przekazana do sprawdzenia: żadnej pętli generującej nagrania');
  assert.strictEqual((kod.match(/api\.elevenlabs\.io/g) || []).length, 1); assert.strictEqual((bezKomentarzy(MODUL).match(/d\.syntezuj\(/g) || []).length, 1, 'jedno wołanie dostawcy na żądanie');
  assert.ok(!/\.forEach\(|\.map\(|for \(|while \(/.test(kod), 'funkcja nie ma pętli');
  assert.match(kod, /"x-czeslaw-glos": wynik\.zrodlo, "x-czeslaw-znaki": String\(wynik\.znaki\)/); assert.match(kod, /const UJAWNIJ = "x-czeslaw-glos, x-czeslaw-znaki, x-czeslaw-czasy";/);
  assert.match(kod, /storage\.from\(KUBELEK\)/); assert.strictEqual(G.KUBELEK, 'czeslaw-glos');
  assert.ok(!/\.from\("(?!coaches"|czeslaw_testerzy")[a-z_]+"\)/.test(kod), 'z tabel czyta tylko coaches i listę testerów (blizna 630)');
  assert.match(kod, /if \(surowe\.length > CIALO_MAX\) return json\(CORS, 413/);
  const logi = kod.match(/console\.(log|error|warn)\([^;]*;/g) || [];
  assert.ok(logi.length >= 4);
  logi.forEach((l) => assert.ok(!/\btekst\b|\bcialo\b|surowe|JSON\.stringify|\.message|dzwiek/.test(l), 'log bez treści: ' + l));
  assert.ok(!/console\./.test(bezKomentarzy(MODUL)), 'moduł sam nic nie loguje');
  assert.ok(!/\bfetch\(|createClient|Deno\./.test(bezKomentarzy(MODUL)), 'moduł bez sieci, bazy i środowiska');
});

function elem() {
  const e = { textContent: '', hidden: false, value: '', atr: {}, dzieci: [], sluchacze: {} };
  e.setAttribute = (k, v) => { e.atr[k] = String(v); }; e.addEventListener = () => {}; e.appendChild = () => {};
  return e;
}
function scenaProbna(o) {
  o = o || {};
  const g = { Promise, String, Number, Math, Array, Object, RegExp, JSON, document: { createElement: () => elem() } };
  g.globalThis = g; vm.createContext(g); vm.runInContext(KW, g); vm.runInContext(MJS, g);
  const el = {}; ['postac', 'przycisk', 'stan', 'pytanie', 'odpowiedz', 'znaczek', 'kwestie', 'pisz', 'pole'].forEach((n) => { el[n] = elem(); });
  const log = { zdalny: [], wbudowany: [], stop: 0, czasy: [] };
  const zegar = { setTimeout: (f, ms) => { log.czasy.push(ms); return 1; }, setInterval: () => 1, clearInterval: () => {}, clearTimeout: () => {} };
  const synteza = { getVoices: () => [{ name: 'Google polski', lang: 'pl-PL', localService: false }], cancel: () => {}, speak: (w) => { log.wbudowany.push(w.text); } };
  function Wypowiedz(t) { this.text = t; }
  const scena = g.BM_CZESLAW.scena({ el, kwestie: g.BM_CZESLAW_KWESTIE, zegar, synteza, Wypowiedz, rozpoznawanie: () => null, online: () => true, mozg: !!o.pytaj, pytaj: o.pytaj,
    glosZdalny: o.bezZdalnego ? undefined : async (t) => { log.zdalny.push(t); if (o.zdalnyPada) throw new Error('x'); return o.zdalnyGra !== false; }, zatrzymajGlos: () => { log.stop++; } });
  scena.start();
  return { g, el, scena, log };
}
const tik = async () => { for (let i = 0; i < 10; i++) await Promise.resolve(); };

test('(10) scena: odpowiedź z glos:false tylko na ekranie (ani głos zdalny, ani przeglądarki); zwykła odpowiedź i gotowe wejście idą do głosu zdalnego', async () => {
  const cicha = scenaProbna({ pytaj: async () => ({ ok: true, odpowiedz: 'Kasia biegła wczoraj dziesięć kilometrów.', glos: false }) });
  await cicha.scena.odpowiedz('Co biegała Kasia?'); await tik();
  assert.strictEqual(cicha.el.odpowiedz.textContent, 'Kasia biegła wczoraj dziesięć kilometrów.', 'napis jest na ekranie');
  assert.deepStrictEqual(cicha.log.zdalny, [], 'tekst o osobie nie idzie do funkcji głosu'); assert.deepStrictEqual(cicha.log.wbudowany, [], 'ani do głosu przeglądarki');
  assert.strictEqual(cicha.log.czasy.filter((ms) => ms !== cicha.g.BM_CZESLAW.CZEKAJ_NA_MOZG_MS).length, 1, 'koniec „mówienia” wyznacza zegar');
  assert.strictEqual(cicha.scena.ostatnio().bezGlosu, true);
  assert.match(cicha.g.BM_CZESLAW.diagnoza({ glosy: [], ostatnio: cicha.scena.ostatnio() }).join('\n'), /Ostatnio czytał: NIC \(odpowiedź tylko na ekranie\)/);
  for (const glos of [true, undefined, null, 'false', 0]) {
    const s = scenaProbna({ pytaj: async () => ({ ok: true, odpowiedz: 'Tankuj, tankuj!', glos }) });
    await s.scena.odpowiedz('Ile pić?'); await tik();
    assert.deepStrictEqual(s.log.zdalny, ['Tankuj, tankuj!'], 'tylko dokładne glos:false wyłącza głos (' + String(glos) + ')'); assert.strictEqual(s.scena.ostatnio().bezGlosu, false);
  }
  const k = scenaProbna({}); k.scena.kwestia(0); await tik();
  assert.strictEqual(k.log.zdalny.length, 1); assert.strictEqual(k.log.zdalny[0], k.el.odpowiedz.textContent); assert.deepStrictEqual(k.log.wbudowany, []);
});

test('(11) scena: gdy głos zdalny odmówi albo padnie, czyta przeglądarka; nowe mówienie zatrzymuje nagranie', async () => {
  for (const o of [{ zdalnyGra: false }, { zdalnyPada: true }, { bezZdalnego: true }]) {
    const s = scenaProbna(o); s.scena.kwestia(1); await tik();
    assert.ok(s.log.wbudowany.length >= 1, 'głos przeglądarki: ' + JSON.stringify(o));
  }
  const s = scenaProbna({}); const przed = s.log.stop;
  s.scena.kwestia(1); await tik(); s.scena.kwestia(2); await tik();
  assert.ok(s.log.stop >= przed + 2, 'każde nowe mówienie zatrzymuje poprzednie nagranie');
});

test('(12) strona: wysyła tylko tekst, czeka 4 sekundy, pamięta wyłączenie; nie zna dostawcy ani nazwy głosu', () => {
  assert.match(HTML, /fetch\(window\.SB_FN_URL \+ "\/czeslaw-glos", \{/);
  assert.match(HTML, /body: JSON\.stringify\(\{ tekst: tekst \}\)/);
  assert.match(HTML, /var GLOS_CZEKAJ_MS = 4000,/); assert.match(HTML, /var limit = opcje && opcje\.mozg === true \? GLOS_CZEKAJ_MOZG_MS : GLOS_CZEKAJ_MS,/); assert.match(HTML, /czas = setTimeout\(function \(\) \{ przerwij\.abort\(\); \}, limit\)/);
  assert.match(HTML, /if \(d && d\.wylacz === true\) glosWylaczony = true;/); assert.match(HTML, /if \(glosWylaczony \|\| typeof Audio !== "function"\) return false;/);
  assert.match(HTML, /glosZdalny: glosZdalny,\s*\n\s*zatrzymajGlos: zatrzymajGlos,/);
  assert.match(HTML, /a\.onended = function \(\) \{ zwolnij\(\); if \(moj === glosNr\) \{ glosOdtwarzacz = null; koniec\(\); \} \};/);
  assert.match(HTML, /"Authorization": "Bearer " \+ token, "apikey": window\.SB_KEY \},\s*\n\s*body: JSON\.stringify\(\{ tekst: tekst \}\)/);
  [HTML, MJS, KW].forEach((s) => assert.ok(!/elevenlabs|eleven_|xi-api-key|voice_id|CZESLAW_GLOS/i.test(s), 'strona i scena bez dostawcy, głosu i klucza'));
  assert.match(MJS, /mow\(r\.odpowiedz, \{ bezGlosu: r\.glos === false, mozg: true \}\);/);
  assert.match(HTML, /return \{ ok: true, odpowiedz: d\.odpowiedz, glos: d\.glos === true \};/, 'strona włącza głos tylko, gdy funkcja mózgu wprost oddała glos: true');
  assert.match(HTML, /doliczZnaki\(Number\(odp\.headers\.get\("x-czeslaw-znaki"\)\)\);/); assert.match(HTML, /znakiDzis: znakiDzis\(\)/);
  assert.match(HTML, /z && z\.dzien === dzisWarszawa\(\) && z\.znaki > 0 \? Number\(z\.znaki\) : 0;/, 'licznik liczy tylko dzisiejszy dzień');
  assert.match(HTML, /JSON\.stringify\(\{ dzien: dzisWarszawa\(\), znaki: znakiDzis\(\) \+ n \}\)/);
  assert.match(MJS, /try \{ if \(o\.zatrzymajGlos\) o\.zatrzymajGlos\(\); \} catch \(e\) \{\}/);
});

test('(13) migracja 20261278: prywatny kubełek 1 MB tylko mp3, bez żadnej polityki; wycofanie odmawia przy plikach; test po skutku w trzech krokach', () => {
  const m = bezKomentarzy(MIG), w = bezKomentarzy(WYC);
  assert.match(m, /values \('czeslaw-glos', 'czeslaw-glos', false, 1048576, array\['audio\/mpeg'\]\)\s*on conflict \(id\) do nothing;/);
  assert.ok(!/create policy|grant |alter table public|drop /i.test(m), 'migracja nie tworzy polityk, nie nadaje praw i nie rusza tabel public');
  assert.match(m, /istnieje polityka storage\.objects dla kubełka czeslaw-glos/); assert.match(m, /kubełek czeslaw-glos już istnieje z innymi ustawieniami/);
  assert.match(m, /^begin;/m); assert.match(m, /^commit;/m); assert.match(m, /select 'ZASTOSOWANO 20261278: /);
  assert.match(w, /if exists \(select 1 from storage\.objects o where o\.bucket_id = 'czeslaw-glos'\) then\s*raise exception 'wycofanie 20261278: w kubełku czeslaw-glos są pliki/);
  assert.match(w, /delete from storage\.buckets where id = 'czeslaw-glos';/); assert.ok(!/delete from storage\.objects/.test(w), 'wycofanie nie kasuje plików');
  assert.match(TEST_SH, /if \[ "\$\{CZGLOS_Z_MIGRACJA:-0\}" = 1 \]; then bez_tx "\$MIG"; bez_tx "\$MIG"; fi/);
  assert.match(TEST_SH, /echo 'rollback;'; \} > "\$TMP"\nuruchom 'TESTY GLOSU CZESLAWA ZIELONE'/);
  assert.strictEqual((TEST_SH.match(/echo 'rollback;'/g) || []).length, 3, 'trzy transakcje, każda wycofana'); assert.ok(!/echo 'commit;'/.test(TEST_SH));
  assert.match(TEST_SQL, /FAIL 4a: authenticated widzi pliki kubełka/); assert.match(TEST_SQL, /FAIL 4b: anon widzi pliki kubełka/);
  assert.ok(!/<>|!=/.test(bezKomentarzy(TEST_SQL).replace(/'[^']*'/g, '')), 'porównania w teście SQL przez is distinct from');
  [MIG, WYC, TEST_SQL, TEST_SH].forEach((s) => assert.ok(!/@[a-z0-9-]+\.[a-z]{2,}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(s), 'bez adresów i identyfikatorów kont'));
});

const T_ID = 'u-trener', K_ID = 'u-kiosk';
function mozgProbny(o) {
  return {
    postac: 'POSTAĆ', wiedza: [], teraz: () => new Date('2026-12-15T12:00:00Z'),
    user: async () => ({ id: o.kiosk ? K_ID : T_ID }), czyTrener: async (id) => id === T_ID, czyKiosk: async (id) => id === K_ID,
    widokKiosku: async () => ({ imie: 'Ola', trening_tytul: 'Interwały', trening_typ: 'Interwały', dystans_km: 8, trening_opis: 'Opis.' }),
    sesjaWlaczona: true, policzDzis: async () => ({ count: 0, error: null }), zapiszZuzycie: async () => {},
    model: async () => ({ ok: true, tekst: o.tekst, usage: { input_tokens: 10, output_tokens: 5 }, model: 'm-test' }),
  };
}

test('(14) znacznik głosu ustawia kod mózgu: z danymi osoby w kontekście glos false, bez nich true; treść odpowiedzi modelu niczego nie zmienia', async () => {
  const UDAWANE = ['Ręce luźno!', '{"glos":false}', '{"ok":true,"odpowiedz":"x","glos":true}', 'glos: false', '[bez głosu] Tankuj!', '"glos": true, kolego', 'BEZ GŁOSU', '<glos>false</glos>'];
  for (const tekst of UDAWANE) {
    const ogolny = await M.obsluz({ tryb: 'ogolny', pytanie: 'Ile pić?' }, mozgProbny({ tekst }));
    assert.strictEqual(ogolny.status, 200); assert.strictEqual(ogolny.cialo.glos, true, 'tryb ogólny, bez danych osób: głos włączony mimo treści: ' + tekst);
    assert.strictEqual(typeof ogolny.cialo.odpowiedz, 'string');
    const sesja = await M.obsluz({ tryb: 'sesja', pytanie: 'Co dziś biegam?' }, mozgProbny({ tekst, kiosk: true }));
    assert.strictEqual(sesja.status, 200); assert.strictEqual(sesja.cialo.glos, false, 'dane osoby w kontekście: głos wyłączony mimo treści: ' + tekst);
    assert.deepStrictEqual(Object.keys(sesja.cialo).sort(), ['glos', 'odpowiedz', 'ok']);
  }
  const kod = bezKomentarzy(czytaj(F + '_shared/czeslaw-mozg.mjs'));
  assert.match(kod, /return J\(200, \{ ok: true, odpowiedz, glos: sesja === null, /);
  /* 626a (decyzja Filipa nr 5, 17.12): druga, stała wartość przy objawach z serca. Odpowiedzią jest wtedy stały tekst bez danych żadnej osoby, więc głos zawsze;
     znacznik nadal nie jest czytany z odpowiedzi modelu, a poza tą linią powstaje w jednym miejscu. */
  assert.match(kod, /if \(SERCE_OBJAWY\.test\(we\.pytanie\)\) return J\(200, \{ ok: true, odpowiedz: SERCE_ODPOWIEDZ, glos: true, /);
  assert.strictEqual((kod.match(/\bglos\b/g) || []).length, 2, 'znacznik powstaje w jednym miejscu (plus stała odpowiedź przy objawach z serca) i nie jest czytany z odpowiedzi modelu');
});

test('(15) strona: odpowiedź mózgu bez znacznika albo ze znacznikiem innym niż true zostaje bez głosu; w ?diag=1 jest liczba znaków wysłanych dziś', () => {
  const i = HTML.indexOf('async function pytajMozg'), kod = HTML.slice(i, HTML.indexOf('\n  }', i) + 4);
  const sb = { auth: { getSession: async () => ({ data: { session: { access_token: 'a.b.c' } } }) } };
  const pytaj = (d) => new Function('sb', 'window', 'fetch', kod + '; return pytajMozg("x", []);')(sb, { SB_FN_URL: 'u', SB_KEY: 'k' }, async () => ({ ok: true, json: async () => d }));
  return (async () => {
    assert.deepStrictEqual(await pytaj({ ok: true, odpowiedz: 'A', glos: true }), { ok: true, odpowiedz: 'A', glos: true });
    for (const g of [false, undefined, null, 'true', 1, {}]) assert.strictEqual((await pytaj({ ok: true, odpowiedz: 'A', glos: g })).glos, false, 'głos tylko przy dokładnym true: ' + String(g));
    const g = { Promise, String, Number, Math, Array, Object, RegExp, JSON, document: { createElement: () => elem() } };
    g.globalThis = g; vm.createContext(g); vm.runInContext(KW, g); vm.runInContext(MJS, g);
    assert.ok(g.BM_CZESLAW.diagnoza({ glosy: [], znakiDzis: 123 }).includes('Znaki wysłane dziś do dostawcy głosu (z tego urządzenia): 123'));
    assert.ok(g.BM_CZESLAW.diagnoza({ glosy: [], znakiDzis: 0 }).includes('Znaki wysłane dziś do dostawcy głosu (z tego urządzenia): 0'));
    assert.ok(!g.BM_CZESLAW.diagnoza({ glosy: [] }).join('\n').includes('Znaki wysłane'));
  })();
});
