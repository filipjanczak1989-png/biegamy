// Blizna 625a: pomiar szybkości Czesława i rozgrzewka funkcji. Cel: pierwszy dźwięk jak najszybciej po puszczeniu przycisku.
// Do 16.12 zmierzony był tylko czas funkcji głosu (1,8 do 2,9 s); reszty drogi nikt nie widział.
// 1) ?diag=1 pokazuje oś czasu rozmowy od puszczenia przycisku: tekst z rozpoznania, odpowiedź mózgu, nagłówki funkcji głosu, pierwszy dźwięk; do tego mediana z dziesięciu.
// 2) Obie funkcje oddają czasy swoich etapów w nagłówku: same stałe nazwy i liczby.
// 3) Rozgrzewka: puste żądanie przy otwarciu strony i przy wciśnięciu przycisku. Sprawdza sesję i konto; bez modelu, bez dostawcy głosu, bez limitu i bez kosztu.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8');
const F = 'supabase/functions/';
const HTML = czytaj('czeslaw-demo.html');
const MJS = czytaj('js/czeslaw-demo.mjs');
const KW = czytaj('js/czeslaw-kwestie.js');
const INDEX_MOZG = czytaj(F + 'czeslaw/index.ts');
const INDEX_GLOS = czytaj(F + 'czeslaw-glos/index.ts');
const CZASY = czytaj(F + '_shared/czeslaw-czasy.mjs');

let M, G, C;
test.before(async () => {
  M = await import(pathToFileURL(path.join(KORZEN, F + '_shared/czeslaw-mozg.mjs')).href);
  G = await import(pathToFileURL(path.join(KORZEN, F + '_shared/czeslaw-glos.mjs')).href);
  C = await import(pathToFileURL(path.join(KORZEN, F + '_shared/czeslaw-czasy.mjs')).href);
});

/* Zegar atrapy: każde zdarzenie przesuwa go o podaną liczbę milisekund. */
function zegar() { const z = { t: 0 }; return { z, ms: () => z.t, mija: (n) => { z.t += n; } }; }

test('(1) stoper etapów: czas od poprzedniego etapu, same stałe nazwy i liczby; bez zegara nic nie mierzy', () => {
  const k = zegar(), st = C.stoper(k.ms);
  k.mija(12); st.etap('sesja'); k.mija(30.4); st.etap('baza'); k.mija(5); st.etap('baza'); st.ustaw('pierwszy', 410.6);
  assert.deepStrictEqual(st.wynik(), { sesja: 12, baza: 35, pierwszy: 411 });
  st.etap('ZŁA nazwa'); st.etap('zbytdluganazwaetapu'); st.ustaw('model', -5); st.ustaw('model', 'dużo'); st.ustaw('model', NaN);
  assert.deepStrictEqual(Object.keys(st.wynik()), ['sesja', 'baza', 'pierwszy'], 'zła nazwa albo zła liczba nie wchodzi');
  st.ustaw('model', 99999999); assert.strictEqual(st.wynik().model, C.MS_MAX, 'liczba ma górną granicę');
  const pelny = C.stoper(k.ms);
  'abcdefghij'.split('').forEach((n) => pelny.ustaw(n, 1));
  assert.strictEqual(Object.keys(pelny.wynik()).length, C.ETAPOW_MAX);
  const bez = C.stoper(undefined); bez.etap('sesja'); bez.ustaw('model', 5);
  assert.deepStrictEqual(bez.wynik(), {}, 'bez zegara pusty wynik');

  assert.strictEqual(C.naglowekCzasow({ sesja: 12, baza: 35 }), 'sesja=12;baza=35');
  assert.strictEqual(C.naglowekCzasow({ sesja: 12, 'Tajne pytanie': 3, model: 'Tajna odpowiedź', baza: -1, limit: 7.6 }), 'sesja=12;limit=8', 'do nagłówka nie przechodzi nic poza nazwą etapu i liczbą');
  assert.strictEqual(C.naglowekCzasow({ model: 99999999, zapis: '15', baza: null }), 'model=600000', 'górna granica; liczba zapisana napisem albo pusta wypada');
  assert.strictEqual(C.naglowekCzasow({ a: 1, b: 2, c: 3, d: 4, e: 5, f: 6, g: 7, h: 8, i: 9, j: 10 }).split(';').length, C.ETAPOW_MAX);
  for (const zle of [null, undefined, 'sesja=1', ['sesja'], 5, {}]) assert.strictEqual(C.naglowekCzasow(zle), '');
  assert.ok(!/console\.|Deno\.|fetch\(|createClient|Date\.now|performance/.test(CZASY), 'moduł czasów czysty: bez sieci, bazy, logów i własnego zegara');
});

function mozg(o) {
  o = o || {}; const k = zegar(), wolane = [];
  const deps = { postac: 'P', wiedza: [], teraz: () => new Date('2026-12-16T12:00:00Z'), czyKiosk: async () => false, widokKiosku: async () => null,
    user: async () => { k.mija(20); return o.user === undefined ? { id: 'u-trener' } : o.user; },
    czyTrener: async () => { wolane.push('czyTrener'); k.mija(30); if (o.baza === 'blad') throw new Error('x'); return o.trener !== false; },
    policzDzis: async () => { wolane.push('policzDzis'); k.mija(40); return { count: 0, error: null }; },
    model: async () => { wolane.push('model'); k.mija(700); return { ok: true, tekst: 'Ręce luźno, kolego!', usage: { input_tokens: 10, output_tokens: 5 }, model: 'm', stop: 'end_turn' }; },
    zapiszZuzycie: async () => { wolane.push('zapiszZuzycie'); k.mija(60); }, zdarzenie: () => { wolane.push('zdarzenie'); } };
  if (o.zegar !== false) deps.zegarMs = k.ms;
  return { deps, wolane };
}

test('(2) funkcja mózgu: z zegarem oddaje czasy etapów; bez zegara wynik jak przed zmianą', async () => {
  const a = mozg();
  const w = await M.obsluz({ tryb: 'ogolny', pytanie: 'Powiedz coś na rozruch.' }, a.deps);
  /* Od 625d licznik limitu rusza razem z rolą. Zegar tej atrapy przesuwa się w chwili wywołania, więc licznik wlicza się tu do bazy, a limit (czekanie po roli) wynosi 0.
     Prawdziwe nakładanie się czasów sprawdza blizna 625d na zegarze, który zna równoległość. */
  assert.deepStrictEqual(w, { status: 200, cialo: { ok: true, odpowiedz: 'Ręce luźno, kolego!', glos: true }, czasy: { sesja: 20, baza: 70, limit: 0, model: 700, zapis: 60 } });
  assert.strictEqual(C.naglowekCzasow(w.czasy), 'sesja=20;baza=70;limit=0;model=700;zapis=60');
  const b = mozg({ zegar: false });
  assert.deepStrictEqual(await M.obsluz({ tryb: 'ogolny', pytanie: 'Powiedz coś na rozruch.' }, b.deps), { status: 200, cialo: { ok: true, odpowiedz: 'Ręce luźno, kolego!', glos: true } });
  const c = mozg({ user: null });
  assert.deepStrictEqual(await M.obsluz({ tryb: 'ogolny', pytanie: 'x' }, c.deps), { status: 401, cialo: { blad: 'brak-sesji' }, czasy: { sesja: 20 } }, 'odmowa też ma czasy');
  assert.ok(!JSON.stringify(w.czasy).includes('Ręce'), 'w czasach nie ma treści');
});

test('(3) rozgrzewka mózgu: sesja i konto jak przy zwykłym pytaniu; bez limitu, bez modelu, bez zapisu kosztu', async () => {
  const a = mozg();
  assert.deepStrictEqual(await M.obsluz({ rozgrzewka: true }, a.deps), { status: 200, cialo: { rozgrzewka: true }, czasy: { sesja: 20, baza: 30 } });
  assert.deepStrictEqual(a.wolane, ['czyTrener'], 'nic poza sprawdzeniem konta');
  const zPytaniem = mozg();
  assert.deepStrictEqual((await M.obsluz({ rozgrzewka: true, tryb: 'ogolny', pytanie: 'Czy to przejdzie do modelu?' }, zPytaniem.deps)).cialo, { rozgrzewka: true });
  assert.deepStrictEqual(zPytaniem.wolane, ['czyTrener'], 'pytanie doklejone do rozgrzewki nie idzie do modelu');
  assert.deepStrictEqual((await M.obsluz({ rozgrzewka: true }, mozg({ user: null }).deps)).cialo, { blad: 'brak-sesji' });
  const obcy = mozg({ trener: false }), o = await M.obsluz({ rozgrzewka: true }, obcy.deps);
  assert.deepStrictEqual([o.status, o.cialo], [403, { blad: 'nie-trener' }]);
  const padla = await M.obsluz({ rozgrzewka: true }, mozg({ baza: 'blad' }).deps);
  assert.deepStrictEqual([padla.status, padla.cialo], [503, { blad: 'baza' }]);
  for (const nie of [{ rozgrzewka: 'true' }, { rozgrzewka: 1 }, { rozgrzewka: false }, [{ rozgrzewka: true }]]) {
    const x = mozg(), r = await M.obsluz(nie, x.deps);
    assert.strictEqual(r.status, 400, 'tylko dokładnie true jest rozgrzewką: ' + JSON.stringify(nie)); assert.ok(!x.wolane.includes('model'));
  }
  const bezZegara = mozg({ zegar: false });
  assert.deepStrictEqual(await M.obsluz({ rozgrzewka: true }, bezZegara.deps), { status: 200, cialo: { rozgrzewka: true } });
});

const DZWIEK = new Uint8Array(500).fill(7);
function glos(o) {
  o = o || {}; const k = zegar(), wolane = [];
  const deps = { ustawienie: 'elevenlabs:glosTestowy:model_testowy', maKlucz: true, gotowe: ['Ręce luźno, kolego!'],
    user: async () => { k.mija(15); return o.user === undefined ? { id: 'u-trener' } : o.user; },
    czyTrener: async () => { wolane.push('czyTrener'); k.mija(25); if (o.baza === 'blad') throw new Error('x'); return o.trener !== false; },
    czytajNagranie: async () => { wolane.push('czytajNagranie'); k.mija(80); return o.plik ? DZWIEK : null; },
    syntezuj: async () => { wolane.push('syntezuj'); k.mija(1900); return { ok: true, dzwiek: DZWIEK, pierwszyMs: o.pierwszy === undefined ? 1750.4 : o.pierwszy }; },
    zapiszNagranie: async () => { wolane.push('zapiszNagranie'); k.mija(120); }, zdarzenie: () => {} };
  if (o.zegar !== false) deps.zegarMs = k.ms;
  return { deps, wolane };
}

test('(4) funkcja głosu: czasy etapów razem z czasem do odpowiedzi dostawcy; rozgrzewka nie czyta nagrań i nie woła dostawcy', async () => {
  const nowe = await G.obsluz({ tekst: 'Odpowiedź mózgu do przeczytania.' }, glos().deps);
  assert.deepStrictEqual(nowe.czasy, { sesja: 15, baza: 25, dostawca: 1900, pierwszy: 1750 });
  const doPliku = await G.obsluz({ tekst: 'Ręce luźno, kolego!' }, glos().deps);
  assert.deepStrictEqual(doPliku.czasy, { sesja: 15, baza: 25, plik: 80, dostawca: 1900, pierwszy: 1750, zapis: 120 });
  const zPliku = await G.obsluz({ tekst: 'Ręce luźno, kolego!' }, glos({ plik: true }).deps);
  assert.deepStrictEqual([zPliku.zrodlo, zPliku.czasy], ['plik', { sesja: 15, baza: 25, plik: 80 }]);
  assert.deepStrictEqual((await G.obsluz({ tekst: 'Odpowiedź mózgu.' }, glos({ pierwszy: null }).deps)).czasy, { sesja: 15, baza: 25, dostawca: 1900 }, 'czas dostawcy inny niż liczba wypada');
  const stare = await G.obsluz({ tekst: 'Odpowiedź mózgu.' }, glos({ zegar: false }).deps);
  assert.ok(!('czasy' in stare), 'bez zegara wynik jak przed zmianą');

  const a = glos();
  assert.deepStrictEqual(await G.obsluz({ rozgrzewka: true }, a.deps), { status: 200, cialo: { rozgrzewka: true }, czasy: { sesja: 15, baza: 25 } });
  assert.deepStrictEqual(a.wolane, ['czyTrener']);
  const zTekstem = glos();
  assert.deepStrictEqual((await G.obsluz({ rozgrzewka: true, tekst: 'Czy to pójdzie do dostawcy?' }, zTekstem.deps)).cialo, { rozgrzewka: true });
  assert.deepStrictEqual(zTekstem.wolane, ['czyTrener'], 'tekst doklejony do rozgrzewki nie idzie do dostawcy');
  assert.deepStrictEqual((await G.obsluz({ rozgrzewka: true }, glos({ user: null }).deps)).cialo, { blad: 'brak-sesji' });
  assert.strictEqual((await G.obsluz({ rozgrzewka: true }, glos({ trener: false }).deps)).status, 403);
  assert.strictEqual((await G.obsluz({ rozgrzewka: true }, glos({ baza: 'blad' }).deps)).status, 503);
  const nie = glos();
  assert.strictEqual((await G.obsluz({ rozgrzewka: 'true' }, nie.deps)).status, 400); assert.ok(!nie.wolane.includes('syntezuj'));
});

test('(5) pliki funkcji: zegar podaje index.ts, czasy idą nagłówkiem dostępnym dla strony, logów nie przybyło', () => {
  for (const [nazwa, kod] of [['czeslaw', INDEX_MOZG], ['czeslaw-glos', INDEX_GLOS]]) {
    assert.match(kod, /zegarMs: \(\) => performance\.now\(\),/, nazwa);
    assert.match(kod, /import \{ naglowekCzasow \} from "\.\.\/_shared\/czeslaw-czasy\.mjs";/, nazwa);
    assert.match(kod, /function json\(cors: Record<string, string>, status: number, cialo: unknown, czasy\?: unknown\) \{\n  const etapy = naglowekCzasow\(czasy\);\n  return new Response\(JSON\.stringify\(cialo\), \{ status, headers: \{ \.\.\.cors, "Content-Type": "application\/json", "Cache-Control": "no-store", \.\.\.\(etapy \? \{ "x-czeslaw-czasy": etapy \} : \{\}\) \} \}\);/, nazwa);
    assert.strictEqual((kod.match(/"x-czeslaw-czasy": /g) || []).every(() => true) && (kod.match(/x-czeslaw-czasy": (?!etapy)/g) || []).length, 0, nazwa + ': nagłówek tylko z naglowekCzasow');
  }
  assert.match(INDEX_MOZG, /const UJAWNIJ = "x-czeslaw-czasy";/);
  assert.match(INDEX_MOZG, /zwykla: \(wynik: any\) => json\(CORS, wynik\.status, wynik\.cialo, wynik\.czasy\),/);
  assert.match(INDEX_GLOS, /const UJAWNIJ = "x-czeslaw-glos, x-czeslaw-znaki, x-czeslaw-czasy";/);
  assert.match(INDEX_GLOS, /if \(wynik\.status !== 200 \|\| !wynik\.dzwiek\) return json\(CORS, wynik\.status, wynik\.cialo, wynik\.czasy\);/, 'odmowa funkcji głosu też oddaje czasy');
  assert.match(INDEX_GLOS, /const start = performance\.now\(\);\n        const r = await fetch\(/);
  assert.match(INDEX_GLOS, /const pierwszyMs = performance\.now\(\) - start;/);
  assert.match(INDEX_GLOS, /return \{ ok: true, strumien: r\.body, pierwszyMs \};/);
  assert.match(INDEX_GLOS, /"x-czeslaw-znaki": String\(wynik\.znaki\), \.\.\.\(etapy \? \{ "x-czeslaw-czasy": etapy \} : \{\}\) \} \}\);/);
  assert.strictEqual((INDEX_MOZG.match(/console\./g) || []).length, 7, 'w funkcji mózgu nie przybyło logów');
  assert.strictEqual((INDEX_GLOS.match(/console\./g) || []).length, 5, 'w funkcji głosu nie przybyło logów');
});

function elem() { const e = { textContent: '', hidden: false, value: '', atr: {} }; e.setAttribute = (k, v) => { e.atr[k] = String(v); }; e.sluchacze = {}; e.addEventListener = (n, f) => { e.sluchacze[n] = f; }; e.appendChild = () => {}; return e; }
function zbuduj(o) {
  o = o || {};
  const g = { Promise, String, Number, Math, Array, Object, RegExp, JSON, document: { createElement: () => elem() } };
  g.globalThis = g; vm.createContext(g); vm.runInContext(KW, g); vm.runInContext(MJS, g);
  const el = {}; ['postac', 'przycisk', 'stan', 'pytanie', 'odpowiedz', 'znaczek', 'kwestie', 'pisz', 'pole'].forEach((n) => { el[n] = elem(); });
  const budziki = [], mowione = [], log = { rozgrzej: 0 };
  const zegarSceny = { setTimeout: (f, ms) => { budziki.push({ f, ms }); return budziki.length; }, setInterval: () => 1, clearInterval: () => {}, clearTimeout: () => {} };
  const synteza = { getVoices: () => (o.bezGlosowPl ? [] : [{ name: 'Google polski', lang: 'pl-PL', localService: true }]), cancel: () => {}, speak: (w) => { mowione.push(w); } };
  function Wypowiedz(t) { this.text = t; }
  const stan = { teraz: 1000 };
  let rec = null;
  const rozpoznawanie = () => { rec = { start() {}, stop() { this.onend(); }, abort() {} }; return rec; };
  const scena = g.BM_CZESLAW.scena({ el, kwestie: g.BM_CZESLAW_KWESTIE, zegar: zegarSceny, synteza, Wypowiedz, rozpoznawanie, online: () => true, mozg: true, pytaj: o.pytaj, glosZdalny: o.glosZdalny,
    rozgrzej: o.rozgrzej === undefined ? () => { log.rozgrzej++; } : o.rozgrzej, teraz: () => stan.teraz, los: () => 0 });
  scena.start();
  /* Jedna rozmowa przyciskiem: wciśnięcie, usłyszany tekst, puszczenie, dosłuch (zegar idzie o doslMs), koniec nasłuchu. */
  async function rozmowa(tekst, doslMs) {
    scena.nacisnij(); rec.onaudiostart();
    rec.onresult({ results: [[{ transcript: tekst }]] });
    scena.pusc();
    const b = budziki.filter((x) => x.ms === 600).pop();
    stan.teraz += doslMs === undefined ? 600 : doslMs; b.f();
    for (let i = 0; i < 20; i++) await Promise.resolve();
  }
  const ost = () => g.BM_CZESLAW.ostatnio;
  return { g, el, scena, budziki, stan, log, mowione, rozmowa, ost, rec: () => rec, C: g.BM_CZESLAW, K: g.BM_CZESLAW_KWESTIE,
    diag: (dodatki) => g.BM_CZESLAW.diagnoza(Object.assign({ glosy: [], ostatnio: g.BM_CZESLAW.ostatnio }, dodatki || {})).join('\n') };
}

test('(6) oś czasu: od puszczenia przycisku przez tekst, mózg i nagłówki głosu do pierwszego dźwięku; wszystko liczone zegarem podanym scenie', async () => {
  const s = zbuduj({
    pytaj: async () => { s.stan.teraz += 900; return { ok: true, odpowiedz: 'Raz w tygodniu wystarczy.', glos: true }; },
    glosZdalny: async (t, koniec, opcje, znacznik) => { s.stan.teraz += 1100; znacznik('naglowki'); s.stan.teraz += 50; znacznik('dzwiek'); znacznik('dzwiek'); znacznik('cokolwiek'); return true; } });
  assert.ok(!/Od puszczenia przycisku/.test(s.diag()), 'przed pierwszą rozmową nie ma osi');
  await s.rozmowa('Jak często robić interwały');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(s.ost().os)), { tekst: 600, mozg: 1500, naglowki: 2600, dzwiek: 2650, droga: 'mozg', glos: 'zdalny' });
  assert.match(s.diag(), /Od puszczenia przycisku do pierwszego dźwięku: 2650 ms \(odpowiedź mózgu, głos zdalny\)\n  tekst z rozpoznania po 600 ms, odpowiedź mózgu po 1500 ms, nagłówki funkcji głosu po 2600 ms, pierwszy dźwięk po 2650 ms\nMediana do pierwszego dźwięku \(odpowiedzi mózgu, ostatnie 1\): 2650 ms/);
  s.stan.teraz += 5000;
  await s.rozmowa('Ile pić na długim wybieganiu przy upale', 300);
  assert.strictEqual(s.ost().os.tekst, 300, 'każda rozmowa liczy od swojego puszczenia przycisku');
  assert.strictEqual(s.ost().os.dzwiek, 2350);
  assert.match(s.diag(), /Mediana do pierwszego dźwięku \(odpowiedzi mózgu, ostatnie 2\): 2500 ms/);
  assert.ok(!/Date\.now|new Date\(|performance/.test(MJS), 'scena dalej bez własnego zegara');
});

test('(7) oś czasu: do mediany wchodzą tylko odpowiedzi mózgu i najwyżej dziesięć ostatnich; gotowe wejście i tekst zastępczy mają własny opis', async () => {
  let tryb = 'mozg', dzwiekPo = 100;
  const s = zbuduj({
    pytaj: async () => { s.stan.teraz += 500; return tryb === 'mozg' ? { ok: true, odpowiedz: 'Krótka odpowiedź.', glos: true } : { blad: 'kod HTTP 502 (model)' }; },
    glosZdalny: async (t, koniec, opcje, znacznik) => { znacznik('naglowki'); s.stan.teraz += dzwiekPo; znacznik('dzwiek'); return true; } });
  for (let i = 1; i <= 12; i++) { dzwiekPo = i * 100; await s.rozmowa('stolica Peru numer ' + i, 0); }
  assert.strictEqual(s.ost().osProb, s.C.OS_MAX); assert.strictEqual(s.C.OS_MAX, 10);
  assert.strictEqual(s.ost().osMediana, 1250, 'mediana z rozmów 3 do 12: (500 + 700 i 500 + 800) / 2');
  tryb = 'awaria';
  await s.rozmowa('jaka kadencja jest dobra', 0);
  assert.strictEqual(s.ost().os.droga, 'wejscie'); assert.match(s.diag(), /do pierwszego dźwięku: \d+ ms \(gotowe wejście, głos zdalny\)/);
  await s.rozmowa('stolica Peru', 0);
  assert.strictEqual(s.ost().os.droga, 'zastepczy'); assert.match(s.diag(), /\(tekst zastępczy, głos zdalny\)/);
  assert.strictEqual(s.ost().osProb, 10); assert.strictEqual(s.ost().osMediana, 1250, 'gotowe wejście i awaria nie zmieniają mediany odpowiedzi mózgu');
  assert.strictEqual(s.C.mediana([]), null); assert.strictEqual(s.C.mediana([5]), 5); assert.strictEqual(s.C.mediana([9, 1, 5]), 5); assert.strictEqual(s.C.mediana([1, 2, 4, 10]), 3);
  assert.strictEqual(s.C.mediana(['7', NaN, null, 4]), 4); assert.strictEqual(s.C.mediana(null), null);
});

test('(8) oś czasu: spóźniony znacznik z poprzedniej rozmowy nie trafia do nowej; pytanie wpisane i gotowe wejście z klawisza nie mają osi', async () => {
  const znaczniki = [];
  const s = zbuduj({ pytaj: async () => ({ ok: true, odpowiedz: 'Odpowiedź.', glos: true }),
    glosZdalny: (t, koniec, opcje, znacznik) => { znaczniki.push(znacznik); return new Promise(() => {}); } });
  await s.rozmowa('stolica Peru', 0);
  assert.strictEqual(s.ost().os.dzwiek, null); assert.match(s.diag(), /do pierwszego dźwięku: jeszcze nie zagrał \(odpowiedź mózgu\)/);
  assert.ok(!/Mediana/.test(s.diag()), 'bez żadnego pomiaru nie ma mediany');
  s.stan.teraz += 3000;
  await s.rozmowa('stolica Chile', 0);
  s.stan.teraz += 200; znaczniki[0]('dzwiek');
  assert.strictEqual(s.ost().os.dzwiek, null, 'znacznik pierwszej rozmowy nie wchodzi do drugiej');
  assert.strictEqual(s.ost().osProb, 0);
  znaczniki[1]('dzwiek');
  assert.strictEqual(s.ost().os.dzwiek, 200); assert.strictEqual(s.ost().osProb, 1);

  s.scena.nacisnij();
  znaczniki[1]('naglowki');
  assert.strictEqual(s.ost().os.naglowki, null, 'po nowym wciśnięciu stara rozmowa jest zamknięta');

  /* Po skończonej rozmowie gotowe wejście z klawisza i pytanie wpisane w pole nie dopisują się do jej osi. */
  for (const jak of ['klawisz', 'pole']) {
    const zn = [];
    const k = zbuduj({ pytaj: async () => ({ ok: true, odpowiedz: 'Odpowiedź.', glos: true }), glosZdalny: (t, koniec, opcje, znacznik) => { zn.push(znacznik); return new Promise(() => {}); } });
    await k.rozmowa('stolica Peru', 0);
    assert.strictEqual(k.ost().os.naglowki, null);
    if (jak === 'klawisz') k.scena.kwestia(0); else { k.el.pole.value = 'stolica Chile'; k.el.pisz.sluchacze.submit({ preventDefault() {} }); }
    for (let i = 0; i < 20; i++) await Promise.resolve();
    assert.strictEqual(zn.length, 2, jak);
    zn[1]('naglowki'); zn[1]('dzwiek');
    assert.deepStrictEqual([k.ost().os.naglowki, k.ost().os.dzwiek, k.ost().osProb], [null, null, 0], jak + ': bez puszczenia przycisku nie ma od czego liczyć');
  }
  const pisany = zbuduj({ pytaj: async () => ({ ok: true, odpowiedz: 'Odpowiedź.', glos: true }), glosZdalny: async (t, k, o, znacznik) => { znacznik('dzwiek'); return true; } });
  await pisany.scena.odpowiedz('stolica Peru'); for (let i = 0; i < 20; i++) await Promise.resolve();
  assert.strictEqual(pisany.ost().os, undefined, 'strona bez żadnej rozmowy przyciskiem nie ma osi');
});

test('(9) oś czasu: głos zapasowy liczy pierwszy dźwięk od startu wypowiedzi; odpowiedź bez głosu i brak polskiego głosu to „bez dźwięku”', async () => {
  const s = zbuduj({ pytaj: async () => ({ ok: true, odpowiedz: 'Pierwsze zdanie. Drugie zdanie.', glos: true }), glosZdalny: async (t, k, o, znacznik) => { s.stan.teraz += 4000; znacznik('naglowki'); return false; } });
  await s.rozmowa('stolica Peru', 0);
  assert.strictEqual(s.mowione.length, 1); assert.strictEqual(s.ost().os.dzwiek, null);
  s.stan.teraz += 150; s.mowione[0].onstart();
  assert.deepStrictEqual([s.ost().os.dzwiek, s.ost().os.glos, s.ost().os.naglowki], [4150, 'zapasowy', 4000]);
  assert.match(s.diag(), /do pierwszego dźwięku: 4150 ms \(odpowiedź mózgu, głos zapasowy\)/);
  s.stan.teraz += 900; s.mowione[0].onend(); s.mowione[1].onstart();
  assert.strictEqual(s.ost().os.dzwiek, 4150, 'drugie zdanie nie przesuwa pierwszego dźwięku');

  const cichy = zbuduj({ pytaj: async () => ({ ok: true, odpowiedz: 'Tylko na ekranie.', glos: false }), glosZdalny: async () => { throw new Error('nie powinno być wołane'); } });
  await cichy.rozmowa('stolica Peru', 0);
  assert.strictEqual(cichy.ost().os.glos, 'brak'); assert.match(cichy.diag(), /do pierwszego dźwięku: bez dźwięku \(same napisy\) \(odpowiedź mózgu\)/);
  assert.strictEqual(cichy.ost().osProb, 0, 'rozmowa bez dźwięku nie wchodzi do mediany');
  cichy.el.pole.value = 'stolica Chile'; cichy.el.pisz.sluchacze.submit({ preventDefault() {} });
  for (let i = 0; i < 20; i++) await Promise.resolve();
  assert.strictEqual(cichy.el.odpowiedz.textContent, 'Tylko na ekranie.', 'odpowiedź bez głosu na pytanie wpisane (bez osi) przechodzi bez błędu');
  const niemy = zbuduj({ bezGlosowPl: true, pytaj: async () => ({ ok: true, odpowiedz: 'Odpowiedź.', glos: true }), glosZdalny: async () => false });
  await niemy.rozmowa('stolica Peru', 0);
  assert.match(niemy.diag(), /do pierwszego dźwięku: bez dźwięku \(same napisy\)/);
  const pusty = zbuduj({ pytaj: async () => ({}), glosZdalny: async () => false });
  await pusty.rozmowa('', 0);
  assert.strictEqual(pusty.ost().os.droga, 'pusty'); assert.strictEqual(pusty.ost().os.mozg, null, 'puste pytanie nie idzie do mózgu');
});

test('(10) rozgrzewka w scenie: przy każdym wciśnięciu przycisku, przed nasłuchem; jej błąd nie psuje rozmowy', async () => {
  const s = zbuduj({ pytaj: async () => ({ ok: true, odpowiedz: 'Odpowiedź.', glos: true }), glosZdalny: async () => false });
  assert.strictEqual(s.log.rozgrzej, 0);
  await s.rozmowa('stolica Peru', 0); await s.rozmowa('stolica Chile', 0);
  assert.strictEqual(s.log.rozgrzej, 2);
  const zly = zbuduj({ rozgrzej: () => { throw new Error('x'); }, pytaj: async () => ({ ok: true, odpowiedz: 'Odpowiedź mimo wszystko.', glos: true }), glosZdalny: async () => false });
  await zly.rozmowa('stolica Peru', 0);
  assert.strictEqual(zly.el.odpowiedz.textContent, 'Odpowiedź mimo wszystko.');
  const bez = zbuduj({ rozgrzej: null, pytaj: async () => ({ ok: true, odpowiedz: 'Bez rozgrzewki też działa.', glos: true }), glosZdalny: async () => false });
  await bez.rozmowa('stolica Peru', 0);
  assert.strictEqual(bez.el.odpowiedz.textContent, 'Bez rozgrzewki też działa.');
});

test('(11) diagnostyka: czasy z nagłówków funkcji tylko w ustalonym kształcie; rozgrzewka z czasem i kodem', () => {
  const s = zbuduj({});
  assert.deepStrictEqual(JSON.parse(JSON.stringify(s.C.czytajCzasy('sesja=20;baza=30;model=700'))), [['sesja', 20], ['baza', 30], ['model', 700]]);
  for (const zle of ['', null, undefined, 'sesja=20; baza=30', 'Tajne pytanie=5', 'sesja=abc', 'sesja=20;', 'sesja=1234567', '<b>=1', 'a=1;b=2;c=3;d=4;e=5;f=6;g=7;h=8;i=9'])
    assert.deepStrictEqual(JSON.parse(JSON.stringify(s.C.czytajCzasy(zle))), [], 'odrzucone: ' + zle);
  const d = s.diag({ mozgFunkcja: { czasy: 'sesja=20;baza=30;limit=40;model=700;zapis=60' }, glosFunkcja: { ms: 2100, zrodlo: 'nowe', czasy: 'sesja=15;baza=25;dostawca=1900;pierwszy=1750' },
    rozgrzewka: { mozg: { ms: 240, kod: 200 }, glos: { ms: 310, kod: 200 } } });
  assert.match(d, /Funkcja mózgu w środku: sesja 20 ms, baza 30 ms, limit 40 ms, model 700 ms, zapis 60 ms/);
  assert.match(d, /Funkcja głosu, ostatnia odpowiedź: 2100 ms \(nowe nagranie\)\nFunkcja głosu w środku: sesja 15 ms, baza 25 ms, dostawca 1900 ms, dostawca do odpowiedzi 1750 ms\nRozgrzewka funkcji: mózg 240 ms \(kod 200\), głos 310 ms \(kod 200\)/);
  const brudna = s.diag({ mozgFunkcja: { czasy: 'Tajne pytanie zawodnika' }, glosFunkcja: { ms: 5, zrodlo: '', czasy: '<script>' }, rozgrzewka: { mozg: { ms: 1, kod: 0 } } });
  assert.ok(!/w środku|Tajne|script|Rozgrzewka/.test(brudna), 'napis w innym kształcie nie trafia do diagnostyki');
});

test('(12) strona: rozgrzewka przy otwarciu i z przycisku, nie częściej niż co pół minuty, tylko puste żądanie do obu funkcji; pierwszy dźwięk ze zdarzenia odtwarzania', () => {
  const i = HTML.indexOf('async function rozgrzej() {'), f = HTML.slice(i, HTML.indexOf('\n  }\n', i));
  assert.ok(i > 0);
  assert.match(HTML, /var ROZGRZEWKA_CO_MS = 30000, rozgrzewkaOd = 0, rozgrzewka = null, mozgFunkcja = null;/);
  assert.match(f, /if \(!navigator\.onLine \|\| \(rozgrzewkaOd && start - rozgrzewkaOd < ROZGRZEWKA_CO_MS\)\) return;\n    rozgrzewkaOd = start;/, 'próg sprawdzany i ustawiany przed pierwszym await');
  assert.match(f, /if \(!token\) return;/);
  assert.match(f, /\(TESTER \? \["czeslaw"\] : \["czeslaw", "czeslaw-glos"\]\)\.map\(function \(funkcja\) \{/);
  assert.match(f, /return fetch\(window\.SB_FN_URL \+ "\/" \+ funkcja, \{/);
  assert.match(f, /body: JSON\.stringify\(\{ rozgrzewka: true \}\)/);
  assert.strictEqual((f.match(/JSON\.stringify\(/g) || []).length, 1, 'rozgrzewka nie wysyła niczego poza swoim znacznikiem');
  assert.ok(!/tekst|pytanie|historia|console\./.test(f), 'bez treści rozmowy i bez logów');
  assert.match(f, /function \(\) \{ return \{ ms: Math\.round\(teraz\(\) - t0\), kod: 0 \}; \}/, 'błąd sieci to kod 0, nie wyjątek');
  assert.match(HTML, /      rozgrzej: rozgrzej,\n      mozg: true,\n      pytaj: pytajMozg\n    \}\);\n    scena\.start\(\);\n    rozgrzej\(\);/);
  assert.match(MJS, /      s\.os = null;\n[^\n]*\n      try \{ if \(typeof o\.rozgrzej === "function"\) o\.rozgrzej\(\); \} catch \(e\) \{\}/);

  const j = HTML.indexOf('async function glosZdalny(tekst, koniec, opcje, znacznik) {'), gz = HTML.slice(j, HTML.indexOf('\n  }\n', j));
  assert.ok(j > 0);
  assert.match(gz, /function znacz\(nazwa\) \{ try \{ if \(typeof znacznik === "function"\) znacznik\(nazwa\); \} catch \(e\) \{\} \}/);
  assert.match(gz, /czasy: String\(odp\.headers\.get\("x-czeslaw-czasy"\) \|\| ""\) \}; diagGlosu\(\);\n      znacz\("naglowki"\);/);
  assert.match(gz, /a\.onplaying = function \(\) \{ if \(moj === glosNr\) znacz\("dzwiek"\); \};\n      glosOdtwarzacz = a;\n      await a\.play\(\);/, 'pierwszy dźwięk to zdarzenie odtwarzania ustawione przed startem, nie początek pobierania');
  assert.strictEqual((gz.match(/znacz\("dzwiek"\)/g) || []).length, 2, 'dwie drogi odtwarzania (strumień od 625b i pobranie całości), każda znaczy dźwięk raz');
  assert.match(HTML, /try \{ mozgFunkcja = \{ czasy: String\(odp\.headers\.get\("x-czeslaw-czasy"\) \|\| ""\), naglowkiMs: naglowkiMs \}; diagGlosu\(\); \} catch \(e\) \{ mozgFunkcja = null; \}/);
  assert.match(HTML, /        rozgrzewka: rozgrzewka,\n        mozgFunkcja: mozgFunkcja,\n        tester: TESTER\n/);
  assert.match(MJS, /o\.glosZdalny\(doGlosu\(t\), skoncz, \{ mozg: mozg \}, function \(nazwa\) \{ if \(nazwa === "naglowki" \|\| nazwa === "dzwiek"\) osZnacz\(os, nazwa, "zdalny"\); \}\)/);
});
