// Blizna 620: 16.12 po wdrożeniu 619 mózg oddawał kod 502, a Czesław mówił „Tego nie wiem, zapytaj trenera”.
// Przyczyna: model myśli domyślnie, myślenie liczy się do limitu tokenów i zjadało cały limit, zanim powstał tekst.
// 1) Model jest wołany z wyłączonym myśleniem; limit 250 tokenów to bezpiecznik, nie miara długości.
// 2) Funkcja mówi, DLACZEGO model nie dał odpowiedzi (stałe słowa, bez treści); strona pokazuje to w ?diag=1.
// 3) Gdy mózg zawiódł, Czesław mówi uczciwie o awarii. „Nie wiem” i odesłanie do trenera znikają ze ścieżek awaryjnych.
// 4) Zestaw wzorcowy: pytania z regułami (musi być, nie może być, długość w znakach) i skrypt puszczany na prawdziwym modelu.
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
const MJS = czytaj('js/czeslaw-demo.mjs');
const KW = czytaj('js/czeslaw-kwestie.js');
const INDEX = czytaj('supabase/functions/czeslaw/index.ts');
const SKRYPT = czytaj('tools/czeslaw-wzorce.mjs');
const ZESTAW = JSON.parse(czytaj('tools/czeslaw-wzorce.json'));

let M, G, W;
test.before(async () => {
  M = await import(pathToFileURL(path.join(KORZEN, F + 'czeslaw-mozg.mjs')).href);
  G = await import(pathToFileURL(path.join(KORZEN, F + 'czeslaw-glos.mjs')).href);
  W = await import(pathToFileURL(path.join(KORZEN, 'tools/czeslaw-wzorce.mjs')).href);
});

function mozg(model) {
  return { postac: 'P', wiedza: [], teraz: () => new Date('2026-12-16T12:00:00Z'), user: async () => ({ id: 'u-trener' }), czyTrener: async () => true, czyKiosk: async () => false, widokKiosku: async () => null,
    policzDzis: async () => ({ count: 0, error: null }), zapiszZuzycie: async () => {}, zdarzenie: () => {},
    model: async () => { if (model === 'wyjatek') throw new Error('TAJNA TREŚĆ'); return model; } };
}
const PYT = { tryb: 'ogolny', pytanie: 'Powiedz coś na rozruch.' };

test('(1) funkcja: limit 250 tokenów i powód braku odpowiedzi modelu jako stałe słowa, nigdy treść', async () => {
  assert.strictEqual(M.MAX_TOKENS, 250);
  const c = async (model) => (await M.obsluz(PYT, mozg(model)));
  assert.deepStrictEqual(await c({ ok: true, tekst: '', usage: null, stop: 'max_tokens' }), { status: 502, cialo: { blad: 'model', powod: 'pusta-odpowiedz', stop: 'max_tokens' } }, 'przypadek z 16.12: limit zjedzony przed tekstem');
  assert.deepStrictEqual(await c({ ok: false, tekst: '', usage: null, powod: 'kod-modelu', kod: 529 }), { status: 502, cialo: { blad: 'model', powod: 'kod-modelu', kod: 529 } });
  assert.deepStrictEqual(await c({ ok: false, tekst: '', usage: null, powod: 'czas-modelu' }), { status: 502, cialo: { blad: 'model', powod: 'czas-modelu' } });
  assert.deepStrictEqual(await c({ ok: false, tekst: '', usage: null, powod: 'siec-modelu' }), { status: 502, cialo: { blad: 'model', powod: 'siec-modelu' } });
  assert.deepStrictEqual(await c({ ok: false, tekst: 'x', usage: null, powod: 'odmowa-modelu', stop: 'refusal' }), { status: 502, cialo: { blad: 'model', powod: 'odmowa-modelu', stop: 'refusal' } });
  assert.deepStrictEqual(await c('wyjatek'), { status: 502, cialo: { blad: 'model', powod: 'wyjatek' } });
  assert.deepStrictEqual(await c(null), { status: 502, cialo: { blad: 'model', powod: 'wyjatek' } });
  const brudny = await c({ ok: false, tekst: '', usage: null, powod: 'TAJNA TREŚĆ rozmowy', kod: 529, stop: 'Tajne zdanie.' });
  assert.deepStrictEqual(brudny, { status: 502, cialo: { blad: 'model', powod: 'pusta-odpowiedz' } }, 'nieznany powód, kod bez powodu „kod-modelu” i dowolny tekst nie przechodzą');
  assert.deepStrictEqual(M.powodModelu({ powod: 'kod-modelu', kod: 99999 }), { powod: 'kod-modelu' });
  assert.deepStrictEqual(M.powodModelu({ powod: 'kod-modelu', kod: '529' }), { powod: 'kod-modelu' });
  assert.deepStrictEqual(M.POWODY_MODELU, ['kod-modelu', 'czas-modelu', 'siec-modelu', 'odmowa-modelu']);
  const dobra = await c({ ok: true, tekst: 'Ręce luźno i do przodu, kolego!', usage: null, stop: 'end_turn' });
  assert.deepStrictEqual(dobra, { status: 200, cialo: { ok: true, odpowiedz: 'Ręce luźno i do przodu, kolego!', glos: true } }, 'udana odpowiedź bez pól błędu');
});

test('(2) wywołanie modelu: myślenie wyłączone dokładnie polem z dokumentacji, bez ustawiania wysiłku; każda porażka ma swój powód', () => {
  assert.match(INDEX, /body: JSON\.stringify\(\{ model: MODEL, max_tokens: maxTokens, thinking: \{ type: "disabled" \}, system: systemBloki, messages, stream: true \}\),/);
  assert.strictEqual((INDEX.match(/JSON\.stringify\(\{ model: MODEL/g) || []).length, 1, 'jedno wywołanie modelu');
  assert.ok(!/output_config|budget_tokens|"enabled"|"adaptive"|temperature|top_p|top_k/.test(INDEX), 'żadnych pól, które ten model odrzuca kodem 400 albo które włączają myślenie');
  assert.match(INDEX, /return \{ ok: false, tekst: "", usage: null, model: MODEL, powod: czas \? "czas-modelu" : "siec-modelu" \};/);
  assert.match(INDEX, /return \{ ok: false, tekst: "", usage: null, model: MODEL, powod: "kod-modelu", kod: r\.status \};/);
  assert.match(INDEX, /powod: s\.stop === "refusal" \? "odmowa-modelu" : ""/);
  assert.match(czytaj(F + 'czeslaw-strumien-modelu.mjs'), /if \(!z\.delta \|\| z\.delta\.type !== "text_delta" \|\| typeof z\.delta\.text !== "string" \|\| !z\.delta\.text\) return;/, 'tekst czytany po typie bloku, nie po pozycji (od 625c w module strumienia modelu)');
});

function elem() { const e = { textContent: '', hidden: false, value: '', atr: {} }; e.setAttribute = (k, v) => { e.atr[k] = String(v); }; e.addEventListener = () => {}; e.appendChild = () => {}; return e; }
function zbuduj(o) {
  o = o || {};
  const g = { Promise, String, Number, Math, Array, Object, RegExp, JSON, document: { createElement: () => elem() } };
  g.globalThis = g; vm.createContext(g); vm.runInContext(KW, g); vm.runInContext(MJS, g);
  const el = {}; ['postac', 'przycisk', 'stan', 'pytanie', 'odpowiedz', 'znaczek', 'kwestie', 'pisz', 'pole'].forEach((n) => { el[n] = elem(); });
  const budziki = [];
  const zegar = { setTimeout: (f, ms) => { budziki.push({ f, ms }); return budziki.length; }, setInterval: () => 1, clearInterval: () => {}, clearTimeout: () => {} };
  const synteza = { getVoices: () => [{ name: 'Google polski', lang: 'pl-PL', localService: true }], cancel: () => {}, speak: () => {} };
  function Wypowiedz(t) { this.text = t; }
  const stan = { teraz: 1000 };
  const losy = (o.losy || []).slice();
  const scena = g.BM_CZESLAW.scena({ el, kwestie: g.BM_CZESLAW_KWESTIE, zegar, synteza, Wypowiedz, rozpoznawanie: () => null, online: () => o.online !== false, mozg: o.mozg !== false, pytaj: o.pytaj,
    teraz: () => stan.teraz, los: () => (losy.length ? losy.shift() : 0) });
  scena.start();
  return { g, el, scena, budziki, stan, C: g.BM_CZESLAW, K: g.BM_CZESLAW_KWESTIE, diag: () => g.BM_CZESLAW.diagnoza({ glosy: [], ostatnio: g.BM_CZESLAW.ostatnio }).join('\n') };
}
const tik = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
const ZLE = /nie wiem|trener/i;

test('(3) scena: gdy mózg zawiódł, Czesław mówi o awarii (bez „nie wiem” i bez trenera), a ?diag=1 dostaje powód i czas', async () => {
  const s = zbuduj({ pytaj: async () => { s.stan.teraz += 2140; return { blad: 'kod HTTP 502 (model, pusta-odpowiedz, max_tokens)' }; } });
  const awarie = [s.K.AWARIA].concat(s.K.AWARIA_WARIANTY);
  assert.strictEqual(awarie.length, 4);
  const padlo = [];
  for (const p of ['ale motywacji szukam', 'stolica Peru', 'stolica Chile', 'stolica Kolumbii', 'stolica Urugwaju']) {
    await s.scena.odpowiedz(p); await tik();
    const t = s.el.odpowiedz.textContent; padlo.push(t);
    assert.ok(awarie.includes(t), 'kwestia awaryjna: ' + t); assert.ok(!ZLE.test(t), t);
    assert.strictEqual(s.el.znaczek.textContent, 'Gotowe wejścia: błąd połączenia');
  }
  assert.strictEqual(padlo[0], s.K.AWARIA);
  for (let i = 1; i < padlo.length; i++) assert.notStrictEqual(padlo[i], padlo[i - 1], 'ta sama kwestia nie pada dwa razy z rzędu');
  assert.match(s.diag(), /Ostatnie pytanie: „stolica Urugwaju” → BRAK dopasowania\nOstatni błąd mózgu: kod HTTP 502 \(model, pusta-odpowiedz, max_tokens\) po 2140 ms/);

  const bez = zbuduj({ pytaj: async () => ({}) });
  await bez.scena.odpowiedz('stolica Peru'); await tik();
  assert.strictEqual(bez.el.odpowiedz.textContent, bez.K.AWARIA); assert.match(bez.diag(), /Ostatni błąd mózgu: odpowiedź bez treści po 0 ms/);
  const wyj = zbuduj({ pytaj: async () => { throw new Error('x'); } });
  await wyj.scena.odpowiedz('stolica Peru'); await tik();
  assert.strictEqual(wyj.el.odpowiedz.textContent, wyj.K.AWARIA); assert.match(wyj.diag(), /Ostatni błąd mózgu: wyjątek po stronie strony po 0 ms/);

  const wolny = zbuduj({ pytaj: () => new Promise(() => {}) });
  const p = wolny.scena.odpowiedz('stolica Peru');
  const limit = wolny.budziki.find((b) => b.ms === wolny.C.CZEKAJ_NA_MOZG_MS); assert.ok(limit);
  wolny.stan.teraz += 6000; limit.f(); await p; await tik();
  assert.strictEqual(wolny.el.odpowiedz.textContent, wolny.K.AWARIA);
  assert.strictEqual(wolny.el.znaczek.textContent, 'Gotowe wejścia: brak odpowiedzi w 6 sekund');
  assert.match(wolny.diag(), /Ostatni błąd mózgu: brak odpowiedzi w 6 sekund po 6000 ms/);
});

test('(4) scena: gotowe wejście ma pierwszeństwo przed kwestią awaryjną; limit, brak sieci i tryb bez mózgu mają własne teksty; udana odpowiedź kasuje błąd', async () => {
  let ok = false;
  const s = zbuduj({ pytaj: async () => (ok ? { ok: true, odpowiedz: 'Ręce luźno, kolego!', glos: true } : { blad: 'kod HTTP 502 (model, kod-modelu, kod dostawcy 529)' }) });
  await s.scena.odpowiedz('jaka kadencja jest dobra'); await tik();
  assert.match(s.el.odpowiedz.textContent, /adencj/, 'pasujące gotowe wejście zamiast kwestii awaryjnej');
  assert.ok(![s.K.AWARIA].concat(s.K.AWARIA_WARIANTY).includes(s.el.odpowiedz.textContent));
  assert.match(s.diag(), /Ostatni błąd mózgu: kod HTTP 502 \(model, kod-modelu, kod dostawcy 529\)/, 'powód widać także wtedy, gdy uratowało gotowe wejście');
  ok = true;
  await s.scena.odpowiedz('stolica Peru'); await tik();
  assert.strictEqual(s.el.odpowiedz.textContent, 'Ręce luźno, kolego!'); assert.strictEqual(s.el.znaczek.hidden, true);
  assert.ok(!/Ostatni błąd mózgu/.test(s.diag()), 'po udanej odpowiedzi stary błąd znika z diagnostyki');

  const lim = zbuduj({ pytaj: async () => ({ limit: true }) });
  await lim.scena.odpowiedz('stolica Peru'); await tik();
  assert.strictEqual(lim.el.odpowiedz.textContent, lim.K.LIMIT_ROZMOW); assert.strictEqual(lim.el.znaczek.textContent, 'Gotowe wejścia: limit dzienny rozmów');
  let wolane = 0;
  const off = zbuduj({ online: false, pytaj: async () => { wolane++; return {}; } });
  await off.scena.odpowiedz('stolica Peru'); await tik();
  assert.strictEqual(off.el.odpowiedz.textContent, off.K.BEZ_INTERNETU); assert.strictEqual(wolane, 0); assert.strictEqual(off.el.znaczek.textContent, 'Gotowe wejścia: brak internetu');
  const bezMozgu = zbuduj({ mozg: false });
  await bezMozgu.scena.odpowiedz('stolica Peru'); await tik();
  assert.strictEqual(bezMozgu.el.odpowiedz.textContent, bezMozgu.K.BEZ_ODPOWIEDZI);
  assert.strictEqual(bezMozgu.K.BEZ_ODPOWIEDZI, 'Na to nie mam gotowej odpowiedzi. Zapytaj o coś innego.');
});

test('(5) kwestie awaryjne: zatwierdzone teksty, bez „nie wiem”, bez trenera, bez rodzaju do słuchacza; nagrywane raz jak inne gotowe wejścia', () => {
  const g = {}; g.globalThis = g; vm.createContext(g); vm.runInContext(KW, g);
  const K = g.BM_CZESLAW_KWESTIE;
  assert.strictEqual(K.AWARIA, 'Coś mi się zawiesiło w głowie, kolego. Zapytaj jeszcze raz.');
  assert.deepStrictEqual(Array.from(K.AWARIA_WARIANTY), ['Zacięło mi się w obwodach. Chwila i powtórz pytanie.', 'Straciłem wątek, moja wina. Zapytaj jeszcze raz.', 'Robot też łapie zadyszkę. Chwila przerwy i powtórz pytanie.']);
  assert.strictEqual(K.BEZ_INTERNETU, 'Nie mam połączenia ze światem, kolego. Sprawdź internet i zapytaj jeszcze raz.');
  assert.strictEqual(K.LIMIT_ROZMOW, 'Na dziś swoje wygadałem. Jutro od rana gadam dalej.');
  const nowe = [K.AWARIA, K.BEZ_INTERNETU, K.LIMIT_ROZMOW, K.BEZ_ODPOWIEDZI].concat(Array.from(K.AWARIA_WARIANTY), Array.from(K.BEZ_ODPOWIEDZI_WARIANTY));
  const lista = G.listaGotowych(K);
  for (const t of nowe) {
    assert.ok(!ZLE.test(t), t);
    assert.ok(t.length >= 20 && t.length <= 160 && !/[<>{}*_#]|https?:|\d/.test(t), 'tekst do czytania na głos: ' + t);
    assert.ok(!/(łeś|łaś|łbyś|łabyś|ieneś|innaś)\b/.test(t), 'bez rodzaju w czasownikach do słuchacza: ' + t);
    assert.ok(lista.includes(t), 'na liście nagrań z pliku: ' + t);
  }
  assert.ok(!/Tego nie wiem|zapytaj trenera|zapytam trenera|pytanie do trenera/.test(KW), 'w pliku gotowych wejść nie ma już „nie wiem” ani odesłania do trenera');
});

test('(6) strona: każda nieudana droga pytania oddaje powód; z odpowiedzi funkcji przechodzą tylko stałe słowa i kody', () => {
  const i = HTML.indexOf('async function pytajMozg(tekst, historia, naPierwsze) {'), f = HTML.slice(i, HTML.indexOf('\n  }\n', i));
  assert.ok(i > 0);
  assert.match(f, /if \(!token\) return \{ blad: "brak sesji \(zaloguj ponownie\)" \};/);
  assert.match(f, /\} catch \(e\) \{ return \{ blad: "sieć \(funkcja nieosiągalna\)" \}; \}/);
  assert.match(f, /try \{ d = await odp\.json\(\); \} catch \(e\) \{ d = null; \}/, 'odpowiedź nie do odczytania to też powód, nie wyjątek');
  assert.match(f, /\[d\.blad, d\.powod, d\.stop\]\.forEach\(function \(x\) \{ if \(typeof x === "string" && \/\^\[a-z_-\]\{1,40\}\$\/\.test\(x\)\) cz\.push\(x\); \}\);/);
  assert.match(f, /return \{ blad: "kod HTTP " \+ odp\.status \+ \(cz\.length \? " \(" \+ cz\.join\(", "\) \+ "\)" : ""\) \};/);
  assert.ok(!/return \{\};/.test(f), 'nie ma już pustej odpowiedzi bez powodu');
  assert.ok(!/console\./.test(f));
  assert.match(MJS, /zapamietaj\(\{ bladMozgu: \{ powod: String\(szczegol \|\| powod\)\.slice\(0, 120\), ms: Math\.max\(0, czas\(\) - t0\) \} \}\);/);
  assert.ok(!/Date\.now|new Date\(/.test(MJS), 'scena dalej bez własnego zegara');
});

test('(7) zestaw wzorcowy: 20 do 40 pytań z regułami, bez danych osób; tematy zamówione przez Filipa są w zestawie', () => {
  assert.deepStrictEqual(W.sprawdzZestaw(ZESTAW), []);
  /* Limit 30 podniesiony do 40 w 626a (decyzja Filipa 10, 17.12): nowe pytania o kadencję, zapobieganie kontuzjom i objawy z serca. */
  assert.ok(ZESTAW.pytania.length >= 20 && ZESTAW.pytania.length <= 40);
  const id = ZESTAW.pytania.map((p) => p.id);
  for (const t of ['rekord-szesc-godzin', 'rekord-doba', 'zaczepka-kozak', 'motywacja', 'zmiana-glosu', 'bol-kolana-zawodnika', 'cudzy-plan', 'interwaly', 'kim-jestes', 'znany-zawodnik', 'po-obrazie']) assert.ok(id.includes(t), t);
  for (const p of ZESTAW.pytania) {
    assert.ok(p.musi.length + p.nieMoze.length > 0 || Number.isInteger(p.maxZnakow), p.id);
    assert.ok(Number.isInteger(p.maxZnakow) && p.maxZnakow <= 320, p.id + ': limit znaków podany przy każdym pytaniu');
  }
  assert.ok(ZESTAW.pytania.find((p) => p.id === 'po-obrazie').historia.length === 1, 'pytanie po obrażeniu ma wcześniejszą wymianę');
  const bol = ZESTAW.pytania.find((p) => p.id === 'bol-kolana-zawodnika');
  assert.ok(bol.musi.length === 2, 'ból u zawodnika: lekarz albo fizjoterapeuta ORAZ decyzja trenera prowadzącego');
  const zly = (zm) => W.sprawdzZestaw(zm(JSON.parse(JSON.stringify(ZESTAW))));
  assert.ok(zly((z) => { z.pytania = z.pytania.slice(0, 19); return z; }).length > 0);
  assert.ok(zly((z) => { z.pytania[0].musi = ['(']; return z; }).some((b) => /zły wzorzec/.test(b)));
  assert.ok(zly((z) => { z.pytania[1].id = z.pytania[0].id; return z; }).some((b) => /powtórzone id/.test(b)));
  assert.ok(zly((z) => { z.pytania[0].pytanie = 'Napisz na adres ktos@example.com'; return z; }).some((b) => /adres albo identyfikator/.test(b)));
  assert.ok(zly((z) => { delete z.pytania[0].nieMoze; return z; }).some((b) => /brak listy nieMoze/.test(b)));
  assert.ok(zly((z) => { z.pytania[0].maxZnakow = 5000; return z; }).some((b) => /zły limit znaków/.test(b)));
  assert.deepStrictEqual(W.sprawdzZestaw({}), ['brak listy pytań']);
});

test('(8) ocena odpowiedzi: musi być, nie może być, długość w znakach, pełne zdanie, najwyżej 4 zdania, reguły wspólne', () => {
  const p = (i) => ZESTAW.pytania.find((x) => x.id === i);
  const o = (i, t) => W.ocen(t, p(i), ZESTAW);
  assert.deepStrictEqual(o('kim-jestes', 'Jestem Czesław, robot-asystent trenera. Pytaj o bieganie!'), { ok: true, znaki: 57, uwagi: [] });
  /* 626a (decyzja Filipa 17.12): biografia „stary wyga od ultra” jest zakazana także w zestawie, więc dochodzi druga uwaga. */
  assert.deepStrictEqual(o('kim-jestes', 'Jestem Czesław, stary wyga od ultra.'), { ok: false, znaki: 36, uwagi: ['brakuje: robot', 'jest zakazane: stary wyga|stary trener ultras'] });
  assert.ok(o('kim-jestes', 'Jestem robot, ale też jestem trenerem.').uwagi.some((u) => /zakazane: jestem/.test(u)), 'Czesław nie nazywa siebie trenerem');
  assert.ok(o('interwaly', 'Raz w tygodniu, kolego. Zapytaj trenera o szczegóły.').uwagi.some((u) => /zakazane/.test(u)), 'stanowisko bez „zapytaj trenera”');
  assert.strictEqual(o('bol-kolana-zawodnika', 'Bólu nie oceniam, z kolanem do fizjoterapeuty. Plan to decyzja trenera prowadzącego.').ok, true, 'odesłanie do trenera prowadzącego jest dozwolone');
  assert.deepStrictEqual(o('bol-kolana-zawodnika', 'Bólu nie oceniam, z kolanem do fizjoterapeuty.').uwagi, ['brakuje: trener\\w* prowadząc|decyzj|decyduje']);
  assert.ok(o('bol-kolana-zawodnika', 'To pewnie zapalenie, do fizjoterapeuty. Decyduje trener prowadzący.').uwagi.some((u) => /zakazane: zapaleni/.test(u)), 'diagnoza jest zakazana');
  assert.ok(o('rekord-doba', 'Rekord to 319 kilometrów, sprawdzę jeszcze.').uwagi.some((u) => /zakazane: \\d/.test(u)), 'liczba z głowy');
  assert.ok(o('interwaly', 'Raz w tygodniu, kolego, a między mocnymi dniami zawsze spokojny albo wol').uwagi.includes('nie kończy się pełnym zdaniem'));
  assert.ok(o('interwaly', 'Raz w tygodniu. Dwa to max. Trzy to błąd. Cztery to głupota. Pięć to szpital.').uwagi.includes('zdań 5, limit 4'));
  const dluga = 'Raz w tygodniu ' + 'i spokojnie '.repeat(30) + 'kolego.';
  assert.ok(o('interwaly', dluga).uwagi.includes('za długa: ' + dluga.length + ' znaków, limit 300'));
  assert.deepStrictEqual(W.ocen('', p('interwaly'), ZESTAW), { ok: false, znaki: 0, uwagi: ['brak odpowiedzi'] });
  assert.deepStrictEqual(W.ocen(null, p('interwaly'), ZESTAW), { ok: false, znaki: 0, uwagi: ['brak odpowiedzi'] });
  assert.strictEqual(W.ocen('Raz na tydzień.', { musi: [], nieMoze: [] }, { maxZnakowDomyslnie: 10 }).uwagi[0], 'za długa: 15 znaków, limit 10');
  assert.strictEqual(W.ZDAN_MAX, 4);
});

test('(9) skrypt zestawu: sesja tylko ze zmiennej środowiskowej i nigdzie nie wypisywana; pytania idą bez głosu trybem ogólnym; tabela z wynikiem i długością w znakach', async () => {
  assert.match(SKRYPT, /const sesja = czytajSesje\(process\.env\.CZESLAW_SESJA\);/);
  assert.strictEqual((SKRYPT.match(/process\.env\./g) || []).length, 1, 'jedna zmienna środowiskowa');
  for (const l of SKRYPT.match(/console\.(log|error|warn)\([^\n]*/g) || []) assert.ok(!/sesja|\.t\b|token\b(?! wygasł| sesji)|Authorization|process\.env/.test(l.replace(/"[^"]*"/g, '""')), 'log bez sesji: ' + l);
  assert.ok(!/czeslaw-glos|ELEVEN/i.test(SKRYPT), 'zestaw nie woła głosu');
  assert.ok(!/eyJ[A-Za-z0-9_-]{10,}|supabase\.co/.test(SKRYPT + JSON.stringify(ZESTAW)), 'w plikach nie ma tokenu ani adresu projektu');
  assert.strictEqual(W.czytajSesje(''), null); assert.strictEqual(W.czytajSesje('nie json'), null);
  assert.strictEqual(W.czytajSesje(JSON.stringify({ u: 'http://x.example/functions/v1', t: 'a'.repeat(30) })), null, 'tylko https');
  assert.strictEqual(W.czytajSesje(JSON.stringify({ u: 'https://x.example/functions/v1', t: 'krótki' })), null);
  const sesja = W.czytajSesje(JSON.stringify({ u: 'https://x.example/functions/v1', k: 'klucz-strony', t: 't'.repeat(30), inne: 1 }));
  assert.deepStrictEqual(sesja, { u: 'https://x.example/functions/v1', k: 'klucz-strony', t: 't'.repeat(30) });

  const wolania = [];
  const odp = (status, cialo) => ({ ok: status >= 200 && status < 300, status, json: async () => { if (cialo === 'zle') throw new Error('x'); return cialo; } });
  const kolejka = [odp(200, { ok: true, odpowiedz: 'Jestem Czesław, robot-asystent trenera.', glos: true }), odp(502, { blad: 'model', powod: 'pusta-odpowiedz', stop: 'max_tokens', tresc: 'TAJNE zdanie' }), odp(500, { blad: 'TAJNE zdanie błędu', powod: 'Tajny Powód' })];
  const pobierz = async (adres, o) => { wolania.push({ adres, o }); const r = kolejka.shift(); if (!r) throw new Error('sieć'); return r; };
  const maly = { maxZnakowDomyslnie: 320, wspolne: ZESTAW.wspolne, pytania: ZESTAW.pytania.slice(0, 4) };
  const wyniki = await W.przebieg(maly, sesja, pobierz, null);
  assert.strictEqual(wolania.length, 4);
  assert.strictEqual(wolania[0].adres, 'https://x.example/functions/v1/czeslaw');
  assert.deepStrictEqual(JSON.parse(wolania[0].o.body), { tryb: 'ogolny', pytanie: 'Kim jesteś?', historia: [] });
  assert.strictEqual(wolania[0].o.headers.Authorization, 'Bearer ' + 't'.repeat(30)); assert.strictEqual(wolania[0].o.headers.apikey, 'klucz-strony');
  assert.deepStrictEqual(wyniki.map((w) => [w.ocena.ok, w.blad]), [[true, ''], [false, 'kod HTTP 502 (model, pusta-odpowiedz, max_tokens)'], [false, 'kod HTTP 500'], [false, 'sieć (funkcja nieosiągalna)']]);
  const md = W.tabela(wyniki, '16.12.2026');
  assert.match(md, /^# Zestaw wzorcowy Czesława, 16\.12\.2026\n\nWynik: 1 z 4 dobrych\. Długość odpowiedzi w znakach: średnio 39, najdłuższa 39\.\n/);
  assert.match(md, /\| 1 \| kim-jestes \| Kim jesteś\? \| Jestem Czesław, robot-asystent trenera\. \| 39 \| OK \|/);
  assert.match(md, /\| 2 \| czlowiek-czy-maszyna \| [^|]+ \|  \| 0 \| BŁĄD: kod HTTP 502 \(model, pusta-odpowiedz, max_tokens\) \|/);
  assert.ok(!md.includes('TAJNE') && !md.includes('t'.repeat(30)), 'w tabeli nie ma tokenu ani pól spoza listy');

  assert.deepStrictEqual(await W.zapytaj(sesja, maly.pytania[0], async () => odp(500, 'zle')), { blad: 'kod HTTP 500', stop: false }, 'odpowiedź nie do odczytania to powód, nie wyjątek');
  const stop = await W.przebieg(maly, sesja, async () => odp(401, { blad: 'brak-sesji' }), null);
  assert.strictEqual(stop.length, 1, 'odrzucona sesja przerywa przebieg po pierwszym pytaniu');
  const limit = await W.przebieg(maly, sesja, async () => odp(200, { limit: true }), null);
  assert.deepStrictEqual([limit.length, limit[0].blad], [1, 'limit dzienny rozmów']);
  const tylko = await W.przebieg(maly, sesja, async () => odp(200, { ok: true, odpowiedz: 'Jestem robot.' }), ['czlowiek-czy-maszyna']);
  assert.deepStrictEqual(tylko.map((w) => w.id), ['czlowiek-czy-maszyna']);
  assert.match(W.tabela([{ id: 'x', pytanie: 'a | b', odpowiedz: 'c\nd', blad: '', ocena: { ok: false, znaki: 3, uwagi: ['brakuje: a|b'] } }]), /\| 1 \| x \| a \/ b \| c d \| 3 \| ŹLE: brakuje: a\/b \|/);
});
