// Blizna 625d (krok 1): Czesław szybciej, bez zmiany tego, kto ma dostęp i co jest sprawdzane.
// 1) CORS obu funkcji: zgoda tylko dla stron BiegaMy (przed 625d była gwiazdka, czyli każda strona). Przeglądarka pamięta zgodę 2 godziny
//    (Access-Control-Max-Age), więc nie pyta OPTIONS przed prawie każdym pytaniem i nagraniem.
// 2) Pierwsza linia mózgu: strona prosi o strumień zdarzeń (text/event-stream), który pośrednicy przepuszczają kawałek po kawałku.
//    Oba kształty idą z zakazem przekształcania i buforowania po drodze. Strona czyta oba, więc stara strona i stara funkcja dalej działają.
// 3) Limit rusza razem z rolą, po potwierdzonej sesji. Żadne sprawdzenie nie znika: odmowa albo błąd odczytu roli kończy rozmowę,
//    zanim wynik licznika zostanie użyty; licznik, który przyjdzie albo padnie później, nie zostawia nieobsłużonego błędu.
// 4) ?diag=1: etap „wejście” w obu funkcjach, czasy mózgu widziane ze strony (nagłówki, pierwsza linia, ostatnia linia), rozgrzewka w środku funkcji,
//    mikrofon (przerwa od poprzedniego nasłuchu, czy Czesław mówił) i dosłuch (ostatni tekst, tekst ostateczny, zamknięcie). Same liczby, bez treści rozmowy.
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
const STR = czytaj('js/czeslaw-strumien.mjs');
const INDEX_MOZG = czytaj(F + 'czeslaw/index.ts');
const INDEX_GLOS = czytaj(F + 'czeslaw-glos/index.ts');
const CORS_KOD = czytaj(F + '_shared/czeslaw-cors.mjs');

let M, G, S, C, CO;
test.before(async () => {
  const wez = (p) => import(pathToFileURL(path.join(KORZEN, F + '_shared/' + p)).href);
  M = await wez('czeslaw-mozg.mjs'); G = await wez('czeslaw-glos.mjs'); S = await wez('czeslaw-strumien-modelu.mjs');
  C = await wez('czeslaw-czasy.mjs'); CO = await wez('czeslaw-cors.mjs');
});

const tik = async (n) => { for (let i = 0; i < (n || 40); i++) await Promise.resolve(); };
const kod = (t) => new TextEncoder().encode(t);
/** Strumień bajtów pocięty na kawałki po n bajtów: linie i polskie litery rozpadają się między kawałkami. */
function pociety(bajty, n) {
  let i = 0;
  return new ReadableStream({ pull(c) { if (i < bajty.length) { c.enqueue(bajty.slice(i, i + n)); i += n; } else c.close(); } });
}
const PYT = { tryb: 'ogolny', pytanie: 'Jak często interwały?' };
const P = 'Raz w tygodniu wystarczy.';

/* Zegar wirtualny, który zna równoległość: każde wołanie atrapy kończy się po swoim czasie, licząc od chwili wywołania.
   prowadz() oddaje pierwszeństwo mikrozadaniom i dopiero wtedy budzi najwcześniejszy budzik. */
function zegarRownolegly() {
  let t = 0, nr = 0; const budziki = [];
  const ms = () => t;
  const po = (n, wartosc, blad) => new Promise((ok, zle) => { budziki.push({ kiedy: t + n, nr: nr++, f: () => (blad ? zle(blad) : ok(wartosc)) }); });
  const krok = () => new Promise((ok) => setImmediate(ok));
  async function prowadz(obietnica) {
    let koniec = false, wynik, blad = null;
    obietnica.then((w) => { koniec = true; wynik = w; }, (e) => { koniec = true; blad = e; });
    for (let i = 0; i < 500 && !koniec; i++) {
      await krok();
      if (koniec || !budziki.length) continue;
      budziki.sort((a, b) => a.kiedy - b.kiedy || a.nr - b.nr);
      const b = budziki.shift(); t = Math.max(t, b.kiedy); b.f();
    }
    if (!koniec) throw new Error('obsługa się nie skończyła');
    if (blad) throw blad;
    return wynik;
  }
  /** Budzi wszystko, co zostało po odpowiedzi (licznik spóźniony za odmową roli). */
  async function dokoncz() { while (budziki.length) { await krok(); budziki.sort((a, b) => a.kiedy - b.kiedy || a.nr - b.nr); const b = budziki.shift(); t = Math.max(t, b.kiedy); b.f(); } await krok(); }
  return { ms, po, prowadz, dokoncz };
}

/** Atrapa zależności mózgu: sesja 20 ms, trener 30 ms, lista testerów 30 ms, liczniki 40 ms, model 700 ms, zapis 60 ms (o. zmienia czasy i wyniki). */
function mozgRownolegly(o) {
  o = o || {};
  const z = zegarRownolegly(), log = [], argTestera = [], wczesne = [];
  const blad = (x) => (x ? new Error('baza') : null);
  const deps = {
    postac: 'POSTAĆ TESTOWA', wiedza: [], teraz: () => new Date('2026-12-16T12:00:00Z'), zegarMs: z.ms,
    czyKiosk: () => { log.push('czyKiosk'); return z.po(10, o.kiosk === true); }, widokKiosku: () => { log.push('widokKiosku'); return z.po(10, o.widok || null); },
    user: () => { log.push('user'); return z.po(20, 'user' in o ? o.user : { id: 'u-1' }); },
    czyTrener: () => { log.push('czyTrener'); return z.po(o.rolaMs === undefined ? 30 : o.rolaMs, o.trener === undefined ? true : o.trener, blad(o.trenerBlad)); },
    czyTester: () => { log.push('czyTester'); return z.po(30, o.tester === true, blad(o.testerBlad)); },
    policzDzis: () => { log.push('policzDzis'); return z.po(o.licznikMs === undefined ? 40 : o.licznikMs, o.licznik || { count: 0, error: null }, blad(o.licznikBlad)); },
    policzDzisTestera: (od, id) => { log.push('policzDzisTestera'); argTestera.push([od, id]); return z.po(40, o.licznikTestera || { count: 0, error: null }, blad(o.licznikTesteraBlad)); },
    model: (w) => {
      log.push('model');
      return (async () => {
        if (o.strumien) { await z.po(310); if (w.naTekst) w.naTekst(P + ' Potem'); await z.po(390); }
        else await z.po(700);
        return { ok: true, tekst: o.strumien ? P + ' Potem dołóż drugi.' : 'Ręce luźno, kolego!', usage: { input_tokens: 10, output_tokens: 5 }, model: 'm', stop: 'end_turn', ...(o.strumien ? { pierwszyMs: 300 } : {}) };
      })();
    },
    zapiszZuzycie: () => { log.push('zapis'); return z.po(60); },
  };
  if (o.startMs !== undefined) deps.startMs = o.startMs;
  if (o.strumien) deps.pierwsze = (x) => { wczesne.push(x); };
  if (o.sesjaWlaczona) deps.sesjaWlaczona = true;
  if (o.bezTestera) delete deps.czyTester;
  if (o.bezLicznikaTestera) delete deps.policzDzisTestera;
  return { deps, log, z, argTestera, wczesne };
}
const pytaj = async (o, cialo) => { const a = mozgRownolegly(o); const r = await a.z.prowadz(M.obsluz(cialo || PYT, a.deps)); return { a, r }; };

test('(1) CORS: zgoda tylko dla stron BiegaMy, bez gwiazdki; przeglądarka pamięta ją 2 godziny', () => {
  assert.deepStrictEqual([...CO.ZRODLA], ['https://biegamy.run', 'https://run.biegamy.app']);
  assert.ok(Object.isFrozen(CO.ZRODLA));
  assert.strictEqual(CO.PAMIEC_ZGODY_S, 7200, 'Chrome i tak nie pamięta dłużej niż 2 godziny');
  for (const z of CO.ZRODLA) {
    assert.deepStrictEqual(CO.naglowkiCors(z, 'x-czeslaw-czasy'), {
      'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'authorization, content-type, x-client-info, apikey',
      'Access-Control-Max-Age': '7200', Vary: 'Origin', 'Access-Control-Expose-Headers': 'x-czeslaw-czasy', 'Access-Control-Allow-Origin': z,
    });
  }
  for (const obca of [null, undefined, '', '*', 'null', 'http://biegamy.run', 'https://biegamy.run/', 'https://BIEGAMY.RUN', ' https://biegamy.run', 'https://biegamy.run.zly.example',
    'https://zly.example', 'https://filipjanczak.github.io', ['https://biegamy.run'], 5, {}]) {
    const h = CO.naglowkiCors(obca, 'x-czeslaw-czasy');
    assert.ok(!('Access-Control-Allow-Origin' in h), 'obca strona nie dostaje zgody: ' + JSON.stringify(obca));
    assert.strictEqual(h['Access-Control-Max-Age'], '7200'); assert.strictEqual(h.Vary, 'Origin');
  }
  assert.ok(!('Access-Control-Expose-Headers' in CO.naglowkiCors('https://biegamy.run')), 'bez listy nic nie jest ujawniane');
  for (const z of [...CO.ZRODLA, '*', null]) assert.ok(!Object.values(CO.naglowkiCors(z, 'x')).some((v) => v.includes('*')), 'gwiazdki nie ma w żadnym nagłówku');
  /* Te same dwie domeny co w pozostałych funkcjach wołanych z przeglądarki; pierwsza to domena strony. */
  const dozwolone = (czytaj(F + 'akcja-licznik/index.ts').match(/const DOZWOLONE = new Set\(\[([^\]]*)\]\);/) || [])[1];
  assert.ok(dozwolone, 'wzór z akcja-licznik');
  assert.deepStrictEqual(dozwolone.split(',').map((x) => x.trim().replace(/^['"]|['"]$/g, '')), [...CO.ZRODLA]);
  assert.strictEqual(new URL(CO.ZRODLA[0]).host, czytaj('CNAME').trim());
  assert.ok(!/console\.|Deno\.|fetch\(|createClient/.test(CORS_KOD), 'moduł czysty');
});

test('(2) obie funkcje: nagłówki CORS z modułu przy każdej odpowiedzi, OPTIONS 204, żadnej zgody składanej w pliku funkcji; logów nie przybyło', () => {
  for (const [nazwa, kodF, ujawnij, logow] of [['czeslaw', INDEX_MOZG, 'x-czeslaw-czasy', 7], ['czeslaw-glos', INDEX_GLOS, 'x-czeslaw-glos, x-czeslaw-znaki, x-czeslaw-czasy', 5]]) {
    assert.match(kodF, /import \{ naglowkiCors \} from "\.\.\/_shared\/czeslaw-cors\.mjs";/, nazwa);
    assert.ok(kodF.includes('const UJAWNIJ = "' + ujawnij + '";'), nazwa + ': strona widzi te same nagłówki co przed 625d');
    assert.match(kodF, /Deno\.serve\(async \(req\) => \{\n  \/\/ [^\n]+\n  const odWejscia = performance\.now\(\);\n  const CORS = naglowkiCors\(req\.headers\.get\("origin"\), UJAWNIJ\);\n  if \(req\.method === "OPTIONS"\) return new Response\(null, \{ status: 204, headers: CORS \}\);\n  if \(req\.method !== "POST"\) return json\(CORS, 405, \{ blad: "metoda" \}\);/, nazwa);
    assert.ok(!/Access-Control-|"\*"/.test(kodF), nazwa + ': nagłówki CORS tylko z modułu, bez gwiazdki');
    const odpowiedzi = kodF.split('new Response(').slice(1).map((x) => x.slice(0, x.indexOf(');')));
    assert.ok(odpowiedzi.length >= 2, nazwa);
    for (const x of odpowiedzi) assert.match(x, /headers: (CORS \}|\{ \.\.\.(CORS|cors),)/, nazwa + ': odpowiedź bez nagłówków CORS: ' + x.slice(0, 60));
    const wolania = [...kodF.matchAll(/(?<![.\w])json\(([^,)]*)/g)].map((m) => m[1]).filter((a) => !a.startsWith('cors: '));
    assert.ok(wolania.length >= 5, nazwa + ': ' + wolania.length);
    assert.deepStrictEqual([...new Set(wolania)], ['CORS'], nazwa + ': każda odpowiedź JSON z nagłówkami CORS tego żądania');
    assert.match(kodF, /      startMs: odWejscia,\n/, nazwa + ': etap wejścia liczony od początku obsługi żądania');
    assert.strictEqual((kodF.match(/console\./g) || []).length, logow, nazwa + ': logów nie przybyło');
  }
  assert.match(INDEX_MOZG, /const format = !!cialo && typeof cialo === "object" && \(cialo as any\)\.format === "zdarzenia" \? "zdarzenia" : "linie";\n  return await odpowiedzZPierwszymZdaniem\(\{ chce: chceStrumienia, format, naglowki: CORS,/);
});

const zwykla = (w) => new Response(JSON.stringify(w.cialo), { status: w.status, headers: { 'Content-Type': 'application/json' } });
const awaria = () => zwykla({ status: 500, cialo: { blad: 'blad' } });

test('(3) strumień: na prośbę strony zdarzenia "data: {...}", bez prośby linie JSON jak dotąd; oba bez przekształcania i buforowania; pierwsza linia przed końcem pracy', async () => {
  assert.strictEqual(S.TYP_ZDARZEN, 'text/event-stream'); assert.strictEqual(S.TYP_LINII, 'application/x-ndjson');
  assert.deepStrictEqual({ ...S.BEZ_BUFOROWANIA }, { 'Cache-Control': 'no-store, no-transform', 'X-Accel-Buffering': 'no' }); assert.ok(Object.isFrozen(S.BEZ_BUFOROWANIA));
  const zdarzenie = (x) => 'data: ' + JSON.stringify(x) + '\n\n', linia = (x) => JSON.stringify(x) + '\n';
  for (const [format, typ, ksztalt] of [['zdarzenia', 'text/event-stream', zdarzenie], [undefined, 'application/x-ndjson', linia], ['linie', 'application/x-ndjson', linia], ['ZDARZENIA', 'application/x-ndjson', linia], [true, 'application/x-ndjson', linia]]) {
    let pusc; const praca = new Promise((ok) => { pusc = ok; });
    const r = await S.odpowiedzZPierwszymZdaniem({ chce: true, format, naglowki: { 'X-Probny': '1' }, zwykla, awaria, linia: (w) => ({ ...w.cialo, czasy: 'sesja=1' }),
      uruchom: async (pierwsze) => { pierwsze(P); await praca; return { status: 200, cialo: { ok: true, odpowiedz: P + ' Potem.', glos: true } }; } });
    assert.deepStrictEqual([r.status, r.headers.get('content-type'), r.headers.get('cache-control'), r.headers.get('x-accel-buffering'), r.headers.get('x-probny')], [200, typ, 'no-store, no-transform', 'no', '1'], String(format));
    const czytnik = r.body.getReader(), dek = new TextDecoder();
    assert.strictEqual(dek.decode((await czytnik.read()).value), ksztalt({ pierwsze: P }), 'pierwsza linia do odczytu, zanim praca się skończy: ' + String(format));
    pusc();
    assert.strictEqual(dek.decode((await czytnik.read()).value), ksztalt({ ok: true, odpowiedz: P + ' Potem.', glos: true, czasy: 'sesja=1' }));
    assert.strictEqual((await czytnik.read()).done, true);
  }
  const zle = await S.odpowiedzZPierwszymZdaniem({ chce: true, format: 'zdarzenia', zwykla, awaria, linia: (w) => w.cialo, uruchom: async (pierwsze) => { pierwsze('Raz.'); await tik(); throw new Error('x'); } });
  assert.strictEqual(await zle.text(), 'data: {"pierwsze":"Raz."}\n\ndata: {"blad":"blad"}\n\n', 'wyjątek po otwarciu strumienia kończy się linią błędu');
  const bez = await S.odpowiedzZPierwszymZdaniem({ chce: true, format: 'zdarzenia', zwykla, awaria, linia: (w) => w.cialo, uruchom: async () => ({ status: 403, cialo: { blad: 'nie-trener' } }) });
  assert.deepStrictEqual([bez.status, bez.headers.get('content-type'), await bez.json()], [403, 'application/json', { blad: 'nie-trener' }], 'bez pierwszego zdania zwykły JSON bez względu na kształt');
});

test('(4) strona czyta oba kształty: zdarzenia i linie z funkcji pocięte na dowolne kawałki; komentarze, inne pola i puste linie nie niosą obiektu', async () => {
  const g = { console, Promise, JSON, Array }; g.globalThis = g; vm.createContext(g); vm.runInContext(STR, g);
  const czyt = async (strumien) => { const w = []; await g.CzeslawStrumien.czytajLinie(strumien, (x) => w.push(JSON.parse(JSON.stringify(x))), TextDecoder); return w; };
  const OCZEKIWANE = [{ pierwsze: 'Żółć? Raz w tygodniu.' }, { ok: true, odpowiedz: 'Żółć? Raz w tygodniu. Potem łyk wody.', glos: true, czasy: 'sesja=1' }];
  for (const format of ['zdarzenia', undefined]) {
    let pusc; const praca = new Promise((ok) => { pusc = ok; });
    const r = await S.odpowiedzZPierwszymZdaniem({ chce: true, format, zwykla, awaria, linia: (w) => ({ ...w.cialo, czasy: 'sesja=1' }),
      uruchom: async (pierwsze) => { pierwsze(OCZEKIWANE[0].pierwsze); await praca; return { status: 200, cialo: { ok: true, odpowiedz: OCZEKIWANE[1].odpowiedz, glos: true } }; } });
    pusc();
    const bajty = new Uint8Array(await r.arrayBuffer());
    for (const n of [1, 2, 3, 7, 1000]) assert.deepStrictEqual(await czyt(pociety(bajty, n)), OCZEKIWANE, String(format) + ' po ' + n + ' bajtów');
  }
  const surowe = ': komentarz\n\nevent: wiadomosc\nid: 7\nretry: 100\ndata:{"a":1}\r\n\r\ndata: [1,2]\n\ndata: 5\n\ndata: nie-json\n\ndata: {"b":"ł"}\n\n{"c":3}\ndata: {"d":4}';
  assert.deepStrictEqual(await czyt(pociety(kod(surowe), 3)), [{ a: 1 }, { b: 'ł' }, { c: 3 }, { d: 4 }]);
  assert.match(HTML, /ksztalt = typ\.indexOf\("event-stream"\) >= 0 \? "zdarzenia" : typ\.indexOf\("ndjson"\) >= 0 \? "linie" : "";/);
});

test('(5) odmowa roli dalej blokuje odpowiedź mimo równoległego limitu: bez modelu i zapisu, bez śladu limitu; błąd odczytu roli to 503', async () => {
  const nieobsluzone = [], lapacz = (e) => { nieobsluzone.push(e); };
  process.on('unhandledRejection', lapacz);
  try {
    const PELNY = { count: 100000, error: null };
    for (const [o, status, blad] of [
      [{ trener: false }, 403, 'nie-trener'],
      [{ trener: false, licznikMs: 1 }, 403, 'nie-trener'],
      [{ trener: false, licznik: PELNY }, 403, 'nie-trener'],
      [{ trener: false, licznik: PELNY, licznikMs: 1 }, 403, 'nie-trener'],
      [{ trener: false, licznikBlad: true }, 403, 'nie-trener'],
      [{ trener: false, licznikBlad: true, licznikMs: 1 }, 403, 'nie-trener'],
      [{ trener: false, bezTestera: true, licznikMs: 1 }, 403, 'nie-trener'],
      [{ trener: 'tak', licznikMs: 1 }, 403, 'nie-trener'],
      [{ trener: false, licznikTestera: PELNY }, 403, 'nie-trener'],
      [{ trenerBlad: true }, 503, 'baza'],
      [{ trenerBlad: true, licznikMs: 1, licznik: PELNY }, 503, 'baza'],
      [{ trener: false, testerBlad: true, licznikMs: 1 }, 503, 'baza'],
      [{ trener: false, testerBlad: true, licznikTesteraBlad: true }, 503, 'baza'],
    ]) {
      const { a, r } = await pytaj(o);
      const opis = JSON.stringify(o);
      assert.deepStrictEqual([r.status, r.cialo], [status, { blad }], opis);
      assert.ok(!a.log.includes('model') && !a.log.includes('zapis'), 'bez modelu i zapisu: ' + opis);
      assert.ok(a.log.indexOf('policzDzis') >= 0 && a.log.indexOf('policzDzis') < a.log.indexOf('czyTrener'), 'licznik ruszył razem z rolą: ' + opis);
      assert.ok(!('limit' in r.czasy), 'odmowa nie czeka na licznik: ' + opis + ' ' + JSON.stringify(r.czasy));
      await a.z.dokoncz();
    }
    await new Promise((ok) => setTimeout(ok, 5));
  } finally { process.off('unhandledRejection', lapacz); }
  assert.deepStrictEqual(nieobsluzone, [], 'licznik, który przyszedł albo padł po odmowie, nie zostawia nieobsłużonego błędu');
});

test('(6) limit razem z rolą: nic przed sesją, rozgrzewka bez licznika; trener nie czyta listy testerów, tester ma własny licznik; limit dalej zatrzymuje', async () => {
  for (const user of [null, {}, { id: 5 }, { id: '' }]) {
    const { a, r } = await pytaj({ user });
    assert.strictEqual(r.status, 401); assert.deepStrictEqual(a.log, ['user'], 'bez potwierdzonej sesji żadnego odczytu: ' + JSON.stringify(user));
  }
  let x = await pytaj({}, { rozgrzewka: true });
  assert.deepStrictEqual([x.r.status, x.a.log], [200, ['user', 'czyTrener']], 'rozgrzewka sprawdza rolę bez licznika');
  x = await pytaj({ trener: false, tester: true }, { rozgrzewka: true });
  assert.deepStrictEqual([x.r.cialo, x.a.log], [{ rozgrzewka: true, tester: true }, ['user', 'czyTrener', 'czyTester']]);

  x = await pytaj({});
  assert.deepStrictEqual(x.r.cialo, { ok: true, odpowiedz: 'Ręce luźno, kolego!', glos: true });
  assert.deepStrictEqual(x.a.log, ['user', 'policzDzis', 'czyTrener', 'model', 'zapis'], 'licznik stanowiska rusza przed końcem sprawdzania roli; trener nie czyta listy testerów ani licznika testera');
  for (const o of [{ licznik: { count: M.LIMIT_DZIENNY, error: null } }, { licznikBlad: true }, { licznik: { count: null, error: { message: 'x' } } }, { licznik: { count: 0, error: null }, licznikMs: 500 }]) {
    x = await pytaj(o);
    const pelny = o.licznikMs !== 500;
    assert.deepStrictEqual(x.r.cialo, pelny ? { limit: true } : { ok: true, odpowiedz: 'Ręce luźno, kolego!', glos: true }, JSON.stringify(o));
    assert.strictEqual(x.a.log.includes('model'), !pelny, 'pełny albo nieczytelny licznik zatrzymuje przed modelem; wolny licznik jest doczekany: ' + JSON.stringify(o));
  }

  x = await pytaj({ trener: false, tester: true });
  assert.deepStrictEqual(x.r.cialo, { ok: true, odpowiedz: 'Ręce luźno, kolego!', glos: true, tester: true });
  assert.deepStrictEqual(x.a.log, ['user', 'policzDzis', 'czyTrener', 'policzDzisTestera', 'czyTester', 'model', 'zapis'], 'licznik testera rusza razem z listą testerów, po sprawdzeniu trenera');
  assert.deepStrictEqual(x.a.argTestera, [['2026-12-15T23:00:00.000Z', 'u-1']], 'licznik testera liczony od początku doby, na konto');
  const TESTER_OK = { ok: true, odpowiedz: 'Ręce luźno, kolego!', glos: true, tester: true }, TESTER_LIMIT = { limit: true, tester: true };
  for (const [o, cialo] of [[{ licznikTestera: { count: M.LIMIT_TESTERA, error: null } }, TESTER_LIMIT], [{ licznikTesteraBlad: true }, TESTER_LIMIT], [{ bezLicznikaTestera: true }, TESTER_LIMIT],
    [{ licznik: { count: M.LIMIT_DZIENNY, error: null } }, TESTER_OK], [{ licznikBlad: true }, TESTER_OK]]) {
    x = await pytaj({ trener: false, tester: true, ...o });
    assert.deepStrictEqual(x.r.cialo, cialo, 'o limicie testera decyduje tylko jego licznik: ' + JSON.stringify(o));
  }

  /* Tryb sesji (wyłączony na produkcji): licznik po sprawdzeniu stanowiska, jak przed 625d. */
  x = await pytaj({ sesjaWlaczona: true }, { tryb: 'sesja', pytanie: 'Co dziś?' });
  assert.deepStrictEqual([x.r.status, x.a.log], [403, ['user', 'czyKiosk']]);
});

test('(7) czasy etapów: licznik nakłada się na rolę (limit = czekanie po roli), etap „wejście” w obu funkcjach, pełna droga mieści się w 8 etapach', async () => {
  let x = await pytaj({});
  assert.deepStrictEqual(x.r.czasy, { sesja: 20, baza: 30, limit: 10, model: 700, zapis: 60 }, 'rola 30 ms i licznik 40 ms razem: 10 ms czekania po roli zamiast 40');
  x = await pytaj({ licznikMs: 5 });
  assert.deepStrictEqual(x.r.czasy, { sesja: 20, baza: 30, limit: 0, model: 700, zapis: 60 }, 'licznik gotowy przed rolą: zero czekania');
  x = await pytaj({ trener: false, tester: true });
  assert.deepStrictEqual(x.r.czasy, { sesja: 20, baza: 60, limit: 10, model: 700, zapis: 60 }, 'tester: lista po trenerze, licznik testera razem z listą');
  x = await pytaj({ startMs: -7 });
  assert.deepStrictEqual(Object.entries(x.r.czasy)[0], ['wejscie', 7], 'wejście jest pierwszym etapem');
  for (const startMs of [undefined, '5', NaN, null, 50]) {
    x = await pytaj({ startMs });
    assert.ok(!('wejscie' in x.r.czasy), 'bez poprawnej chwili wejścia nie ma etapu: ' + String(startMs));
  }
  x = await pytaj({ startMs: -3, strumien: true });
  assert.deepStrictEqual(x.a.wczesne, [P]);
  assert.deepStrictEqual(Object.keys(x.r.czasy), ['wejscie', 'sesja', 'baza', 'limit', 'zdanie', 'token', 'model', 'zapis'], 'pełna droga ze strumieniem: wszystkie etapy, zapis na końcu');
  assert.strictEqual(Object.keys(x.r.czasy).length, C.ETAPOW_MAX);
  const naglowek = C.naglowekCzasow(x.r.czasy);
  assert.strictEqual(naglowek.split(';').length, 8);
  const g = { Promise, String, Number, Math, Array, Object, RegExp, JSON, document: { createElement: () => elem() } }; g.globalThis = g; vm.createContext(g); vm.runInContext(KW, g); vm.runInContext(MJS, g);
  assert.strictEqual(g.BM_CZESLAW.czytajCzasy(naglowek).length, 8, 'strona przyjmuje wszystkie 8 etapów');

  const gl = await G.obsluz({ rozgrzewka: true }, { user: async () => ({ id: 'u' }), czyTrener: async () => true, zegarMs: () => 100, startMs: 93 });
  assert.strictEqual(gl.status, 200); assert.deepStrictEqual(Object.entries(gl.czasy)[0], ['wejscie', 7], 'funkcja głosu też mierzy wejście');
  const bz = await G.obsluz({ rozgrzewka: true }, { user: async () => ({ id: 'u' }), czyTrener: async () => true, startMs: 93 });
  assert.ok(!('czasy' in bz), 'bez zegara nic');
});

/* pytajMozg ze strony: zegar strony atrapy (teraz) i odpowiedź prosto z modułu funkcji (prawdziwy Response). */
function strona(daj, o) {
  o = o || {};
  const i = HTML.indexOf('async function pytajMozg'), kodF = HTML.slice(i, HTML.indexOf('\n  }', i) + 4);
  const g = { console, Promise, JSON, Array }; g.globalThis = g; vm.createContext(g); vm.runInContext(STR, g);
  const stan = { mozgFunkcja: null, wyslane: null }, zegar = { t: 5000 };
  const sb = { auth: { getSession: async () => ({ data: { session: { access_token: 'a.b.c' } } }) } };
  const f = new Function('sb', 'window', 'fetch', 'CzeslawStrumien', 'TextDecoder', 'stan', 'teraz', 'var mozgFunkcja = null; function diagGlosu() { stan.mozgFunkcja = mozgFunkcja; }\n' + kodF + '; return pytajMozg;')(
    sb, { SB_FN_URL: 'u', SB_KEY: 'k', CzeslawStrumien: g.CzeslawStrumien },
    async (adres, x) => { stan.wyslane = JSON.parse(x.body); zegar.t += 300; return daj(zegar, stan.wyslane); }, g.CzeslawStrumien, TextDecoder, stan, o.bezZegara ? undefined : () => zegar.t);
  return { pytaj: f, stan, zegar };
}
/** Funkcja mózgu w miniaturze: nowa rozumie pole format jak index.ts, stara (sprzed 625d) go nie zna. */
function funkcja(nowa, brama) {
  return (zegar, wyslane) => S.odpowiedzZPierwszymZdaniem({ chce: wyslane.strumien === true, format: nowa && wyslane.format === 'zdarzenia' ? 'zdarzenia' : 'linie', zwykla, awaria,
    linia: (w) => ({ ...w.cialo, czasy: 'wejscie=2;sesja=20' }),
    uruchom: async (pierwsze) => { if (pierwsze) pierwsze(P); await brama; zegar.t += 900; return { status: 200, cialo: { ok: true, odpowiedz: P + ' Potem dołóż drugi.', glos: true } }; } });
}

test('(8) strona: prosi o strumień zdarzeń; mierzy nagłówki, pierwszą i ostatnią linię od wysłania; stara funkcja z liniami i zwykły JSON dalej działają', async () => {
  for (const nowa of [true, false]) {
    let pusc; const brama = new Promise((ok) => { pusc = ok; });
    const s = strona(funkcja(nowa, brama)), wczesne = [];
    const w = await s.pytaj('Jak często?', [], (z) => { wczesne.push(z); pusc(); });
    assert.deepStrictEqual(s.stan.wyslane, { tryb: 'ogolny', pytanie: 'Jak często?', historia: [], strumien: true, format: 'zdarzenia' });
    assert.deepStrictEqual(wczesne, [P]);
    assert.deepStrictEqual(w, { ok: true, odpowiedz: P + ' Potem dołóż drugi.', glos: true });
    assert.deepStrictEqual(JSON.parse(JSON.stringify(s.stan.mozgFunkcja)),
      { czasy: 'wejscie=2;sesja=20', strumien: true, urwane: false, ksztalt: nowa ? 'zdarzenia' : 'linie', naglowkiMs: 300, pierwszaMs: 300, ostatniaMs: 1200 }, 'nowa funkcja: ' + nowa);
  }
  /* Bez odbiorcy pierwszego zdania: zwykły JSON, więc nagłówki przychodzą dopiero po całej pracy (300 + 900 ms) razem z odpowiedzią. */
  const s = strona(funkcja(true, Promise.resolve()));
  assert.deepStrictEqual(await s.pytaj('x', []), { ok: true, odpowiedz: P + ' Potem dołóż drugi.', glos: true });
  assert.strictEqual(s.stan.wyslane.strumien, false);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(s.stan.mozgFunkcja)), { czasy: '', naglowkiMs: 1200, ostatniaMs: 1200 });
  /* Typ, którego strona nie zna: zwykła droga, nie strumień. */
  const obcy = strona(async () => new Response('data: {"pierwsze":"Raz."}\n\n', { status: 200, headers: { 'Content-Type': 'text/plain' } }));
  assert.match((await obcy.pytaj('x', [], () => assert.fail('to nie strumień'))).blad, /^kod HTTP 200/);
  /* Bez zegara strony (stara atrapa): czasy puste, odpowiedź ta sama. */
  let pusc; const brama = new Promise((ok) => { pusc = ok; });
  const bz = strona(funkcja(true, brama), { bezZegara: true });
  assert.strictEqual((await bz.pytaj('x', [], () => pusc())).odpowiedz, P + ' Potem dołóż drugi.');
  assert.deepStrictEqual([bz.stan.mozgFunkcja.naglowkiMs, bz.stan.mozgFunkcja.pierwszaMs, bz.stan.mozgFunkcja.ostatniaMs], [null, null, null]);
});

test('(9) strona: rozgrzewka zapamiętuje czasy z wnętrza obu funkcji; bez nagłówka nic', async () => {
  const i = HTML.indexOf('async function rozgrzej() {'), kodF = HTML.slice(i, HTML.indexOf('\n  }\n', i) + 4);
  const sb = { auth: { getSession: async () => ({ data: { session: { access_token: 'a.b.c' } } }) } };
  const uruchom = async (naglowki) => {
    const stan = {};
    const f = new Function('sb', 'window', 'fetch', 'navigator', 'TESTER', 'teraz', 'stan', 'var ROZGRZEWKA_CO_MS = 30000, rozgrzewkaOd = 0, rozgrzewka = null; function diagGlosu() { stan.rozgrzewka = rozgrzewka; }\n' + kodF + '; return rozgrzej;')(
      sb, { SB_FN_URL: 'u', SB_KEY: 'k' }, async (adres) => ({ status: 200, headers: naglowki ? { get: (n) => (n === 'x-czeslaw-czasy' ? naglowki[adres] || null : null) } : undefined }), { onLine: true }, false, () => 1000, stan);
    await f();
    return JSON.parse(JSON.stringify(stan.rozgrzewka));
  };
  assert.deepStrictEqual(await uruchom({ 'u/czeslaw': 'wejscie=1;sesja=20;baza=30', 'u/czeslaw-glos': 'sesja=15;baza=25' }),
    { mozg: { ms: 0, kod: 200, czasy: 'wejscie=1;sesja=20;baza=30' }, glos: { ms: 0, kod: 200, czasy: 'sesja=15;baza=25' } });
  assert.deepStrictEqual(await uruchom(null), { mozg: { ms: 0, kod: 200, czasy: '' }, glos: { ms: 0, kod: 200, czasy: '' } }, 'odpowiedź bez nagłówków nie psuje rozgrzewki');
});

function elem() {
  const e = { textContent: '', hidden: false, value: '', atr: {}, sluchacze: {}, przechwycone: [] };
  e.setAttribute = (k, v) => { e.atr[k] = String(v); }; e.addEventListener = (n, f) => { (e.sluchacze[n] = e.sluchacze[n] || []).push(f); };
  e.appendChild = () => {}; e.setPointerCapture = (id) => { e.przechwycone.push(id); }; e.wyslij = (n, ev) => (e.sluchacze[n] || []).forEach((f) => f(ev)); return e;
}
function diagnoza(srodowisko) {
  const g = { Promise, String, Number, Math, Array, Object, RegExp, JSON, document: { createElement: () => elem() } };
  g.globalThis = g; vm.createContext(g); vm.runInContext(KW, g); vm.runInContext(MJS, g);
  return g.BM_CZESLAW.diagnoza(Object.assign({ glosy: [] }, srodowisko)).join('\n');
}

test('(10) ?diag=1: mózg widziany ze strony, kształt strumienia, wejście i rozgrzewka w środku funkcji; liczby w złym kształcie nie przechodzą', () => {
  let d = diagnoza({ mozgFunkcja: { czasy: 'wejscie=3;sesja=20;baza=30;limit=0;zdanie=450;token=310;model=1400;zapis=60', strumien: true, urwane: false, ksztalt: 'zdarzenia', naglowkiMs: 1650, pierwszaMs: 1652, ostatniaMs: 2610 } });
  assert.match(d, /\nFunkcja mózgu w środku: wejście \(przed sprawdzeniami\) 3 ms, sesja 20 ms, baza 30 ms, limit 0 ms, model do pierwszego zdania 450 ms, model do pierwszego tokenu 310 ms, model 1400 ms, zapis 60 ms\nMózg widziany ze strony \(od wysłania\): nagłówki po 1650 ms, pierwsza linia po 1652 ms, ostatnia linia po 2610 ms \(strumień zdarzeń\)(\n|$)/);
  d = diagnoza({ mozgFunkcja: { czasy: '', strumien: true, urwane: true, ksztalt: 'linie', naglowkiMs: 1700, pierwszaMs: 2400, ostatniaMs: 2400 } });
  assert.match(d, /Mózg widziany ze strony \(od wysłania\): nagłówki po 1700 ms, pierwsza linia po 2400 ms, ostatnia linia po 2400 ms \(linie JSON, funkcja sprzed 625d\)/);
  d = diagnoza({ mozgFunkcja: { czasy: 'sesja=5', naglowkiMs: 900, ostatniaMs: 905 } });
  assert.match(d, /Mózg widziany ze strony \(od wysłania\): nagłówki po 900 ms, cała odpowiedź po 905 ms \(zwykła odpowiedź\)/);
  d = diagnoza({ mozgFunkcja: { czasy: '', strumien: true, ksztalt: '<b>x</b>', naglowkiMs: 10, pierwszaMs: -4, ostatniaMs: 'dużo' } });
  assert.match(d, /Mózg widziany ze strony \(od wysłania\): nagłówki po 10 ms \(strumień\)/, 'zła liczba albo nieznany kształt wypada');
  for (const zle of ['900', -1, 1.5, 700000, NaN, null, undefined, Infinity]) assert.ok(!/Mózg widziany/.test(diagnoza({ mozgFunkcja: { czasy: '', naglowkiMs: zle } })), String(zle));

  d = diagnoza({ rozgrzewka: { mozg: { ms: 240, kod: 200, czasy: 'wejscie=1;sesja=20;baza=30' }, glos: { ms: 310, kod: 200, czasy: 'sesja=15;baza=25' } } });
  assert.match(d, /Rozgrzewka funkcji: mózg 240 ms \(kod 200\), głos 310 ms \(kod 200\)\nRozgrzewka funkcji w środku: mózg: wejście \(przed sprawdzeniami\) 1 ms, sesja 20 ms, baza 30 ms; głos: sesja 15 ms, baza 25 ms(\n|$)/);
  d = diagnoza({ tester: true, rozgrzewka: { mozg: { ms: 240, kod: 200, czasy: 'sesja=20;baza=60' }, glos: null } });
  assert.match(d, /Rozgrzewka funkcji w środku: mózg: sesja 20 ms, baza 60 ms(\n|$)/);
  assert.ok(!/w środku/.test(diagnoza({ rozgrzewka: { mozg: { ms: 1, kod: 200, czasy: 'Tajne pytanie' }, glos: { ms: 1, kod: 200, czasy: '<script>' } } })), 'napis w innym kształcie nie przechodzi');
});

function scenaProbna() {
  const g = { Promise, String, Number, Math, Array, Object, RegExp, JSON, document: { createElement: () => elem() } };
  g.globalThis = g; vm.createContext(g); vm.runInContext(KW, g); vm.runInContext(MJS, g);
  const el = {}; ['postac', 'przycisk', 'stan', 'pytanie', 'odpowiedz', 'znaczek', 'kwestie', 'pisz', 'pole'].forEach((n) => { el[n] = elem(); });
  const czasowe = []; let teraz = 1000;
  const zegar = { setTimeout: (f, ms) => { czasowe.push({ f, kiedy: teraz + ms, ms }); return czasowe.length; }, setInterval: () => 1, clearInterval: () => {}, clearTimeout: () => {} };
  const przesun = (ms) => { teraz += ms; czasowe.filter((c) => !c.byl && c.kiedy <= teraz).forEach((c) => { c.byl = true; c.f(); }); };
  const rozp = [];
  const scena = g.BM_CZESLAW.scena({ el, kwestie: g.BM_CZESLAW_KWESTIE, zegar, teraz: () => teraz, synteza: { getVoices: () => [{ name: 'Polski próbny', lang: 'pl-PL', localService: true }], cancel: () => {}, speak: () => {} },
    Wypowiedz: function (t) { this.text = t; }, online: () => true, mozg: false,
    rozpoznawanie: () => { const r = { start() {}, stop() { r.stop_ = (r.stop_ || 0) + 1; }, abort() {} }; rozp.push(r); return r; } });
  scena.start();
  const diag = () => g.BM_CZESLAW.diagnoza({ glosy: [], ostatnio: scena.ostatnio() }).join('\n');
  return { scena, rozp, przesun, diag };
}
const wynik = (tekst, ostateczny) => Object.assign([{ transcript: tekst }], ostateczny ? { isFinal: true } : {});
const linia = (d, poczatek) => d.split('\n').find((x) => x.startsWith(poczatek)) || '';

test('(11) ?diag=1: mikrofon (pierwszy nasłuch albo przerwa, czy Czesław mówił) i dosłuch (ostatni tekst, ostateczny, zamknięcie) od puszczenia; bez treści rozmowy', async () => {
  const s = scenaProbna();
  s.scena.nacisnij(); const r1 = s.rozp[0];
  s.przesun(100); r1.onaudiostart();
  s.przesun(300); r1.onresult({ results: [wynik('ile razy w tygodniu', true)] });
  s.przesun(100); s.scena.pusc();
  s.przesun(600); assert.strictEqual(r1.stop_, 1);
  s.przesun(250); r1.onend(); await tik();
  const sl = s.scena.ostatnio().sluch;
  assert.deepStrictEqual([sl.przerwaMs, sl.mowil, sl.ostatniTekstMs, sl.ostatecznyMs, sl.zamkniecieMs], [null, false, -100, -100, 850]);
  let d = s.diag();
  assert.strictEqual(linia(d, 'Mikrofon przy wciśnięciu: '), 'Mikrofon przy wciśnięciu: pierwszy nasłuch od wczytania strony; Czesław nie mówił');
  assert.strictEqual(linia(d, 'Dosłuch: '), 'Dosłuch: ostatni tekst 100 ms przed puszczeniem, tekst ostateczny 100 ms przed puszczeniem, rozpoznawanie zamknięte 850 ms po puszczeniu (stały dosłuch 600 ms)');
  assert.strictEqual(s.scena.stan(), 'mowie', 'Czesław odpowiada');

  s.przesun(12345); s.scena.nacisnij(); const r2 = s.rozp[1];
  s.przesun(800); r2.onaudiostart(); r2.onresult({ results: [wynik('a', false)] });
  s.przesun(200); s.scena.pusc();
  s.przesun(600); assert.strictEqual(r2.stop_, 1);
  s.przesun(50); r2.onresult({ results: [wynik('a ile', true)] });
  s.przesun(150); r2.onend(); await tik();
  d = s.diag();
  assert.strictEqual(linia(d, 'Mikrofon przy wciśnięciu: '), 'Mikrofon przy wciśnięciu: przerwa od poprzedniego nasłuchu 12,3 s; Czesław mówił (wciśnięcie przerwało mowę)');
  assert.strictEqual(linia(d, 'Dosłuch: '), 'Dosłuch: ostatni tekst 650 ms po puszczeniu, tekst ostateczny 650 ms po puszczeniu, rozpoznawanie zamknięte 800 ms po puszczeniu (stały dosłuch 600 ms)');

  /* Nasłuch skończony bez puszczenia (błąd przeglądarki): mikrofon tak, dosłuchu nie ma. Tekst tylko nieostateczny: ostateczny „nie przyszedł”. */
  s.przesun(2000); s.scena.nacisnij(); const r3 = s.rozp[2];
  s.przesun(100); r3.onaudiostart(); r3.onerror({ error: 'no-speech' }); r3.onend(); await tik();
  d = s.diag();
  assert.match(linia(d, 'Mikrofon przy wciśnięciu: '), /^Mikrofon przy wciśnięciu: przerwa od poprzedniego nasłuchu 2,0 s; /);
  assert.strictEqual(linia(d, 'Dosłuch: '), '', 'bez puszczenia nie ma czego liczyć');
  s.przesun(1000); s.scena.nacisnij(); const r4 = s.rozp[3];
  s.przesun(100); r4.onaudiostart(); r4.onresult({ results: [wynik('raz', false)] }); s.przesun(50); s.scena.pusc(); s.przesun(700); r4.onend(); await tik();
  d = s.diag();
  assert.strictEqual(linia(d, 'Dosłuch: '), 'Dosłuch: ostatni tekst 50 ms przed puszczeniem, tekst ostateczny nie przyszedł, rozpoznawanie zamknięte 700 ms po puszczeniu (stały dosłuch 600 ms)');
  for (const p of ['Mikrofon przy wciśnięciu: ', 'Dosłuch: ']) assert.ok(!/ile|razy|tygodniu|raz\b/.test(linia(d, p).replace('rozpoznawanie', '')), 'same liczby, bez treści rozmowy: ' + p);

  /* Nasłuch sprzed 625d (bez nowych pól) nie dostaje nowych wierszy. */
  const stare = diagnoza({ ostatnio: { sluch: { uslyszane: 'x', blad: '', doMikrofonuMs: 5, trzymanieMs: 9 } } });
  assert.ok(!/Mikrofon przy wciśnięciu|Dosłuch:/.test(stare));
});
