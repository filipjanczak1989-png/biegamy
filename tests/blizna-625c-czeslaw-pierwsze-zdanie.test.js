// Blizna 625c: pierwsze zdanie odpowiedzi idzie do głosu przed końcem mózgu, a stała część opisu postaci korzysta z pamięci podręcznej dostawcy modelu.
// Po 625b (pomiar 16.12, produkcja): 3,3 do 4,1 s od puszczenia przycisku do pierwszego dźwięku; dominował czas mózgu do końca odpowiedzi.
// 1) Funkcja mózgu czyta odpowiedź modelu strumieniem; gdy pierwsze zdanie jest gotowe, oddaje je stronie od razu, a resztę w ostatniej linii.
// 2) Wypuszczone zdanie zostaje na początku odpowiedzi; reszta przechodzi przez te same reguły kształtu co zawsze. Dane osób (tryb sesji) nigdy tą drogą.
// 3) Scena mówi pierwsze zdanie, a resztę po nim; od pierwszego zdania limit 6 sekund nie przełącza już na gotowe wejście.
// 4) Znacznik pamięci podręcznej dostaje tylko stała część opisu; pytanie, historia i dane sesji nigdy. ?diag=1 mówi, czy zapytanie trafiło w pamięć.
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
const INDEX = czytaj(F + 'czeslaw/index.ts');
const MODUL = czytaj(F + '_shared/czeslaw-strumien-modelu.mjs');

let M, S;
test.before(async () => {
  M = await import(pathToFileURL(path.join(KORZEN, F + '_shared/czeslaw-mozg.mjs')).href);
  S = await import(pathToFileURL(path.join(KORZEN, F + '_shared/czeslaw-strumien-modelu.mjs')).href);
});

const tik = async (n) => { for (let i = 0; i < (n || 40); i++) await Promise.resolve(); };
const kod = (t) => new TextEncoder().encode(t);
function strumienBajtow(kawalki, o) {
  o = o || {}; let i = 0;
  return new ReadableStream({ pull(c) { if (i < kawalki.length) { c.enqueue(kawalki[i++]); return; } if (o.blad) { const e = new Error('x'); e.name = o.blad; c.error(e); } else c.close(); } });
}
const zd = (x) => 'event: ' + x.type + '\ndata: ' + JSON.stringify(x) + '\n\n';
const delta = (t) => zd({ type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: t } });
const START = zd({ type: 'message_start', message: { usage: { input_tokens: 12, cache_read_input_tokens: 2900, cache_creation_input_tokens: 0, output_tokens: 1 } } }) + zd({ type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } });
const KONIEC = (stop) => zd({ type: 'content_block_stop', index: 0 }) + zd({ type: 'message_delta', delta: { stop_reason: stop || 'end_turn' }, usage: { output_tokens: 31 } }) + zd({ type: 'message_stop' });

test('(1) strumień modelu: tekst składany z przyrostów, cały tekst dotąd po każdym, zużycie z początku i końca, powód zakończenia', async () => {
  const calosc = START + delta('Raz w tygodniu ') + delta('wystarczy, kolego. ') + delta('Żółć nie pomaga.') + KONIEC('end_turn');
  const bajty = kod(calosc);
  /* Cięcie co 7 bajtów: zdarzenia i polskie litery rozpadają się między kawałkami. */
  const kawalki = []; for (let i = 0; i < bajty.length; i += 7) kawalki.push(bajty.slice(i, i + 7));
  const widziane = [];
  const w = await S.czytajStrumienModelu(strumienBajtow(kawalki), (t) => widziane.push(t));
  assert.deepStrictEqual(widziane, ['Raz w tygodniu ', 'Raz w tygodniu wystarczy, kolego. ', 'Raz w tygodniu wystarczy, kolego. Żółć nie pomaga.']);
  assert.deepStrictEqual(w, { tekst: 'Raz w tygodniu wystarczy, kolego. Żółć nie pomaga.', stop: 'end_turn', usage: { input_tokens: 12, cache_read_input_tokens: 2900, cache_creation_input_tokens: 0, output_tokens: 31 }, blad: '' });

  /* Ostatnia linia bez znaku nowej linii, znak powrotu karetki, linie nie-JSON, myślenie i puste przyrosty nie psują tekstu. */
  const dziwne = START.replace(/\n/g, '\r\n') + 'data: to nie JSON\n' + ': komentarz\n' + zd({ type: 'content_block_delta', index: 0, delta: { type: 'thinking_delta', thinking: 'tajne', text: 'TAJNE MYŚLI' } }) +
    zd({ type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: '' } }) + zd({ type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 7 } }) + 'data: null\n' +
    delta('Tak.') + zd({ type: 'ping' }) + 'data: ' + JSON.stringify({ type: 'message_delta', delta: { stop_reason: 'max_tokens' } });
  const przyrosty = [];
  const w2 = await S.czytajStrumienModelu(strumienBajtow([kod(dziwne)]), (t) => przyrosty.push(t));
  assert.deepStrictEqual(przyrosty, ['Tak.'], 'pusty przyrost i przyrost innego typu nie budzą odbiorcy');
  assert.deepStrictEqual([w2.tekst, w2.stop, w2.blad, w2.usage.input_tokens], ['Tak.', 'max_tokens', '', 12]);

  /* Dwa bloki tekstu łączy odstęp, jak przed 625c; blok innego typu nie dokłada odstępu. */
  const dwa = START + delta('Pierwszy.') + zd({ type: 'content_block_start', index: 1, content_block: { type: 'thinking' } }) + zd({ type: 'content_block_start', index: 2, content_block: { type: 'text' } }) + delta('Drugi.') + KONIEC();
  assert.strictEqual((await S.czytajStrumienModelu(strumienBajtow([kod(dwa)]))).tekst, 'Pierwszy. Drugi.');
  const odbiorcaPada = await S.czytajStrumienModelu(strumienBajtow([kod(START + delta('Tak.') + KONIEC())]), () => { throw new Error('x'); });
  assert.deepStrictEqual([odbiorcaPada.tekst, odbiorcaPada.blad], ['Tak.', ''], 'błąd odbiorcy nie psuje czytania');
});

test('(2) strumień modelu: urwany, przerwany limitem czasu albo z błędem dostawcy nie jest brany za całą odpowiedź', async () => {
  const pol = START + delta('Raz w tygodniu wystarczy. Potem');
  assert.deepStrictEqual((await S.czytajStrumienModelu(strumienBajtow([kod(pol)]))).blad, 'siec', 'koniec strumienia bez powodu zakończenia');
  assert.strictEqual((await S.czytajStrumienModelu(strumienBajtow([kod(pol)], { blad: 'TypeError' }))).blad, 'siec');
  assert.strictEqual((await S.czytajStrumienModelu(strumienBajtow([kod(pol)], { blad: 'TimeoutError' }))).blad, 'czas');
  assert.strictEqual((await S.czytajStrumienModelu(strumienBajtow([kod(pol)], { blad: 'AbortError' }))).blad, 'czas');
  const zBledem = await S.czytajStrumienModelu(strumienBajtow([kod(pol + zd({ type: 'error', error: { type: 'overloaded_error', message: 'tajny opis' } }) + KONIEC())]));
  assert.strictEqual(zBledem.blad, 'model');
  assert.ok(!/console\.|Deno\.|fetch\(|createClient|Date\.now|performance/.test(MODUL), 'moduł czysty: bez sieci, bazy, logów i zegara');
});

test('(3) pierwsze zdanie: wychodzi dopiero, gdy na pewno się skończyło; odesłanie do trenera, za krótkie i za długie nie wychodzi', () => {
  const p = (t, tryb) => M.pierwszeZdanie(t, tryb || 'ogolny');
  assert.strictEqual(p('Raz w tygodniu wystarczy. Potem'), 'Raz w tygodniu wystarczy.');
  assert.strictEqual(p('Raz w tygodniu wystarczy.'), '', 'kropka na końcu to jeszcze nie pewny koniec zdania (może iść „3.5”)');
  assert.strictEqual(p('Raz w tygodniu wystarczy. '), '');
  assert.strictEqual(p('Raz w tygodniu wystarczy. p'), '', 'po zdaniu musi iść wielka litera');
  assert.strictEqual(p('Biegaj 3. dnia tygodnia spokojnie. Reszta'), 'Biegaj 3. dnia tygodnia spokojnie.');
  assert.strictEqual(p('Np. Tak bywa, kolego! Dalej'), 'Np. Tak bywa, kolego!', 'skrót na początku nie jest zdaniem');
  assert.strictEqual(p('Tak. Biegaj dalej. Reszta'), 'Tak. Biegaj dalej.', 'zdanie krótsze niż ' + M.PIERWSZE_MIN + ' znaków idzie z następnym');
  assert.strictEqual(M.PIERWSZE_MIN, 8); assert.strictEqual(M.PIERWSZE_MAX, 200);
  assert.strictEqual(p('  **Ręce** luźno,\n kolego!  „Barki” w dół.'), 'Ręce luźno, kolego!', 'czyszczenie jak w całej odpowiedzi');
  assert.strictEqual(p('Mówi się „spokojnie!” Potem dalej.'), 'Mówi się „spokojnie!”');
  assert.strictEqual(p('Czy to boli? Żeby wiedzieć, sprawdź. Dalej'), 'Czy to boli?');
  assert.strictEqual(p('Długo to trwa… Łatwo nie będzie. Dalej'), 'Długo to trwa…', 'wielokropek kończy zdanie');
  const dlugie = 'A' + 'a'.repeat(M.PIERWSZE_MAX - 1) + '.';
  assert.strictEqual(p(dlugie + ' Dalej'), ''); assert.strictEqual(p(dlugie.slice(1) + ' Dalej'), dlugie.slice(1));
  assert.strictEqual(p('Zapytaj trenera o ten plan. Potem biegaj.'), '', 'na stanowisku zdanie odsyłające do trenera jest wycinane, więc nie może pójść wcześniej');
  assert.strictEqual(p('Zapytaj trenera o ten plan. Potem biegaj.', 'sesja'), 'Zapytaj trenera o ten plan.');
  assert.strictEqual(p('Przerwij trening i zgłoś ból trenerowi. Potem odpocznij.'), 'Przerwij trening i zgłoś ból trenerowi.', 'zdanie chronione wychodzi');
  assert.strictEqual(p('Zapytaj trenera albo lekarza o ten ból. Potem odpocznij.'), 'Zapytaj trenera albo lekarza o ten ból.', 'odesłanie chronione (lekarz) wychodzi mimo wzmianki o trenerze');
  assert.strictEqual(p('** Ręce luźno, kolego! Barki w dół.'), 'Ręce luźno, kolego!', 'odstęp po wyciętym znaczku nie wchodzi do zdania');
  assert.strictEqual(M.ksztaltOdpowiedzi('Zapytaj trenera o plan.', 'ogolny', false), 'Zapytaj trenera o plan.', 'zwykła droga bez zmian: samo odesłanie zostaje, żeby odpowiedź nie była pusta');
  for (const zle of [null, undefined, 7, {}, '']) assert.strictEqual(p(zle), '');
});

test('(4) pamięć podręczna: znacznik tylko na stałej części opisu; dane sesji, pytanie i historia nigdy go nie dostają', () => {
  const st = M.zbudujSystem({ tryb: 'ogolny', postac: 'POSTAĆ', wiedza: [{ kto: 'Jan Przykładowy', fakt: 'biega rano' }] });
  const b = M.blokiSystemu(st);
  assert.strictEqual(b.length, 2);
  assert.deepStrictEqual(b[0].cache_control, { type: 'ephemeral' }); assert.ok(!('cache_control' in b[1]));
  assert.ok(b.every((x) => x.type === 'text')); assert.strictEqual(b[0].text + b[1].text, st, 'bloki razem to dokładnie ten sam opis');
  assert.ok(b[0].text.startsWith('POSTAĆ') && b[0].text.includes('ZASADY NADRZĘDNE') && b[0].text.includes('WIEDZA (jedyne') && !b[0].text.includes('\n\nDANE SESJI'));
  assert.ok(b[1].text.startsWith('\n\nDANE SESJI: brak.'));

  const ses = M.zbudujSystem({ tryb: 'sesja', postac: 'POSTAĆ', wiedza: [], sesja: { imie: 'Ola', trening: { tytul: 'Rozbieganie', typ: 'easy', dystansKm: 8, opis: 'spokojnie' } } });
  const bs = M.blokiSystemu(ses);
  assert.ok(!bs[0].text.includes('Ola') && !bs[0].text.includes('Rozbieganie') && bs[1].text.includes('Ola'), 'dane osoby są tylko w bloku bez znacznika');
  assert.ok(!('cache_control' in bs[1]));
  assert.deepStrictEqual(M.blokiSystemu('Sam opis'), [{ type: 'text', text: 'Sam opis', cache_control: { type: 'ephemeral' } }]);
  assert.deepStrictEqual(M.blokiSystemu('\n\nDANE SESJI: x'), [{ type: 'text', text: '\n\nDANE SESJI: x', cache_control: { type: 'ephemeral' } }], 'bez stałej części nie ma pustego bloku');
  assert.ok(!JSON.stringify(M.zbudujWiadomosci([{ pytanie: 'a', odpowiedz: 'b' }], 'c')).includes('cache_control'));

  assert.strictEqual(M.stanPamieci({ input_tokens: 10, cache_read_input_tokens: 2900, cache_creation_input_tokens: 0 }), 'trafienie');
  assert.strictEqual(M.stanPamieci({ cache_read_input_tokens: 0, cache_creation_input_tokens: 2900 }), 'zapis');
  assert.strictEqual(M.stanPamieci({ cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }), 'brak');
  assert.strictEqual(M.stanPamieci({ cache_read_input_tokens: 5, cache_creation_input_tokens: 9 }), 'trafienie');
  assert.strictEqual(M.stanPamieci({ cache_creation_input_tokens: 9 }), 'zapis'); assert.strictEqual(M.stanPamieci({ cache_read_input_tokens: 9 }), 'trafienie');
  for (const bez of [null, undefined, {}, { input_tokens: 5, output_tokens: 2 }, { cache_read_input_tokens: '9' }, 'x']) assert.strictEqual(M.stanPamieci(bez), '');
});

/* Model atrapy pisze odpowiedź przyrostami; po każdym woła naTekst z całym tekstem dotąd. */
function mozg(o) {
  o = o || {}; const t = { ms: 0 }, log = { model: [], pierwsze: [], kolejnosc: [] };
  const deps = { postac: 'P', wiedza: [], teraz: () => new Date('2026-12-16T12:00:00Z'), sesjaWlaczona: o.tryb === 'sesja',
    user: async () => ({ id: 'u-1' }), czyTrener: async () => true, czyKiosk: async () => true, widokKiosku: async () => ({ imie: 'Ola', trening: null }),
    policzDzis: async () => ({ count: 0, error: null }), zapiszZuzycie: async () => {}, zdarzenie: () => {},
    model: async (w) => {
      log.model.push(w); let dotad = '';
      for (const k of o.przyrosty || []) { t.ms += 100; dotad += k; if (w.naTekst) w.naTekst(dotad); }
      log.kolejnosc.push('koniec-modelu');
      if (o.modelPada) throw new Error('x');
      return o.wynik || { ok: true, tekst: dotad, usage: o.usage || { input_tokens: 10, output_tokens: 5 }, model: 'm', stop: o.stop || 'end_turn', pierwszyMs: 80.4 };
    } };
  if (o.pierwsze !== false) deps.pierwsze = (z) => { log.kolejnosc.push('pierwsze'); if (o.pierwszePada) throw new Error('x'); log.pierwsze.push(z); };
  if (o.zegar !== false) deps.zegarMs = () => t.ms;
  return { deps, log };
}
const PYT = { tryb: 'ogolny', pytanie: 'Jak często?' };

test('(5) mózg: pierwsze zdanie wychodzi raz, przed końcem modelu, i zostaje na początku odpowiedzi; czasy pokazują pierwszy token i pierwsze zdanie', async () => {
  const p = mozg({ przyrosty: ['Raz w ', 'tygodniu wystarczy. ', 'Po', 'tem dołóż drugi. ', 'Trzeci zostaw na wiosnę.'], usage: { input_tokens: 10, output_tokens: 20, cache_read_input_tokens: 2900, cache_creation_input_tokens: 0 } });
  const w = await M.obsluz(PYT, p.deps);
  assert.deepStrictEqual(p.log.pierwsze, ['Raz w tygodniu wystarczy.']);
  assert.deepStrictEqual(p.log.kolejnosc, ['pierwsze', 'koniec-modelu']);
  assert.deepStrictEqual(w.cialo, { ok: true, odpowiedz: 'Raz w tygodniu wystarczy. Potem dołóż drugi. Trzeci zostaw na wiosnę.', glos: true, pierwsze: 'Raz w tygodniu wystarczy.', pamiec: 'trafienie' });
  assert.strictEqual(w.status, 200);
  assert.deepStrictEqual([w.czasy.zdanie, w.czasy.token], [300, 80], 'pierwsze zdanie było pewne po trzecim przyroście');
  const wolanie = p.log.model[0];
  assert.strictEqual(typeof wolanie.system, 'string'); assert.deepStrictEqual(wolanie.systemBloki, M.blokiSystemu(wolanie.system));
  assert.strictEqual(typeof wolanie.naTekst, 'function');

  /* Bez odbiorcy (stara strona) i bez zegara: odpowiedź jak przed 625c, model nie dostaje odbiorcy tekstu. */
  const stara = mozg({ pierwsze: false, zegar: false, przyrosty: ['Raz w tygodniu wystarczy. ', 'Potem dołóż drugi.'] });
  const ws = await M.obsluz(PYT, stara.deps);
  assert.deepStrictEqual(ws, { status: 200, cialo: { ok: true, odpowiedz: 'Raz w tygodniu wystarczy. Potem dołóż drugi.', glos: true } });
  assert.strictEqual(stara.log.model[0].naTekst, undefined);
  const bezZegara = mozg({ zegar: false, przyrosty: ['Raz w tygodniu wystarczy. ', 'Potem dołóż drugi.'] });
  assert.strictEqual((await M.obsluz(PYT, bezZegara.deps)).cialo.pierwsze, 'Raz w tygodniu wystarczy.');
});

test('(6) mózg: reszta odpowiedzi przechodzi przez reguły kształtu, a wypuszczone zdanie nie znika', async () => {
  /* Sześć zdań: zostają cztery razem z pierwszym. */
  let p = mozg({ przyrosty: ['Jedno jest pewne. ', 'Drugie też. ', 'Trzecie. ', 'Czwarte. ', 'Piąte. ', 'Szóste.'] });
  let w = await M.obsluz(PYT, p.deps);
  assert.strictEqual(w.cialo.odpowiedz, 'Jedno jest pewne. Drugie też. Trzecie. Czwarte.'); assert.strictEqual(M.ZDAN_MAX, 4);
  /* Reszta to samo odesłanie do trenera: na stanowisku wypada w całości, zostaje pierwsze zdanie. */
  p = mozg({ przyrosty: ['Raz w tygodniu wystarczy. ', 'Zapytaj trenera o szczegóły.'] });
  w = await M.obsluz(PYT, p.deps);
  assert.deepStrictEqual([w.cialo.odpowiedz, w.cialo.pierwsze], ['Raz w tygodniu wystarczy.', 'Raz w tygodniu wystarczy.']);
  /* Odpowiedź ucięta limitem tokenów: niedokończony kawałek reszty wypada. */
  p = mozg({ stop: 'max_tokens', przyrosty: ['Raz w tygodniu wystarczy. ', 'Potem dołóż drugi. ', 'A trze'] });
  assert.strictEqual((await M.obsluz(PYT, p.deps)).cialo.odpowiedz, 'Raz w tygodniu wystarczy. Potem dołóż drugi.');
  p = mozg({ stop: 'max_tokens', przyrosty: ['Raz w tygodniu wystarczy. ', 'Pot'] });
  assert.strictEqual((await M.obsluz(PYT, p.deps)).cialo.odpowiedz, 'Raz w tygodniu wystarczy.');
  /* Odesłanie do trenera na początku: nic nie wychodzi wcześniej, odpowiedź idzie zwykłą drogą. */
  p = mozg({ przyrosty: ['Zapytaj trenera o ten plan. ', 'Raz w tygodniu wystarczy. ', 'Potem dołóż drugi.'] });
  w = await M.obsluz(PYT, p.deps);
  assert.deepStrictEqual(p.log.pierwsze, []); assert.ok(!('pierwsze' in w.cialo));
  assert.strictEqual(w.cialo.odpowiedz, 'Raz w tygodniu wystarczy. Potem dołóż drugi.');
  /* Jedno zdanie: nie ma czego wypuszczać wcześniej. */
  p = mozg({ przyrosty: ['Raz w tygodniu ', 'wystarczy.'] });
  w = await M.obsluz(PYT, p.deps);
  assert.deepStrictEqual([p.log.pierwsze.length, w.cialo.odpowiedz, 'pierwsze' in w.cialo], [0, 'Raz w tygodniu wystarczy.', false]);
});

test('(7) mózg: po wypuszczonym zdaniu awaria modelu nie robi z rozmowy błędu; bez wypuszczonego zdania błąd jak dotąd; dane osób nigdy tą drogą', async () => {
  for (const o of [{ modelPada: true }, { wynik: { ok: false, tekst: '', usage: null, model: 'm', powod: 'czas-modelu' } }, { wynik: { ok: false, tekst: 'Odmawiam.', usage: null, model: 'm', stop: 'refusal', powod: 'odmowa-modelu' } }, { wynik: { ok: false, tekst: 'Raz w tygodniu wystarczy. Tego już nie wolno pokazać.', usage: null, model: 'm', stop: 'refusal', powod: 'odmowa-modelu' } },
    { wynik: { ok: true, tekst: 'Zupełnie inny tekst. Bez związku.', usage: null, model: 'm', stop: 'end_turn' } }]) {
    const p = mozg(Object.assign({ przyrosty: ['Raz w tygodniu wystarczy. ', 'Potem'] }, o));
    const w = await M.obsluz(PYT, p.deps);
    assert.deepStrictEqual([w.status, w.cialo.ok, w.cialo.odpowiedz, w.cialo.pierwsze, w.cialo.glos], [200, true, 'Raz w tygodniu wystarczy.', 'Raz w tygodniu wystarczy.', true], JSON.stringify(Object.keys(o)));
  }
  let p = mozg({ przyrosty: ['Raz w tygodniu'], wynik: { ok: false, tekst: '', usage: null, model: 'm', powod: 'czas-modelu' } });
  let w = await M.obsluz(PYT, p.deps);
  assert.deepStrictEqual([w.status, w.cialo.blad, w.cialo.powod], [502, 'model', 'czas-modelu']);

  /* Odbiorca pierwszego zdania zawiódł: jedna próba, potem odpowiedź zwykłą drogą i bez pola pierwsze. */
  p = mozg({ pierwszePada: true, przyrosty: ['Raz w tygodniu wystarczy. ', 'Potem dołóż drugi. ', 'Trzeci zostaw.'] });
  w = await M.obsluz(PYT, p.deps);
  assert.deepStrictEqual(p.log.kolejnosc, ['pierwsze', 'koniec-modelu']);
  assert.deepStrictEqual(w.cialo, { ok: true, odpowiedz: 'Raz w tygodniu wystarczy. Potem dołóż drugi. Trzeci zostaw.', glos: true });

  /* Tryb sesji (dane osoby w kontekście, odpowiedź tylko na ekran): pierwsze zdanie nigdy nie wychodzi wcześniej. */
  p = mozg({ tryb: 'sesja', przyrosty: ['Raz w tygodniu wystarczy. ', 'Potem dołóż drugi.'] });
  w = await M.obsluz({ tryb: 'sesja', pytanie: 'Jak często?' }, p.deps);
  assert.deepStrictEqual([w.status, w.cialo.glos, p.log.pierwsze.length, p.log.model[0].naTekst, 'pierwsze' in w.cialo], [200, false, 0, undefined, false]);
});

async function linieOdpowiedzi(r) { return (await r.text()).split('\n').filter(Boolean).map((x) => JSON.parse(x)); }
const zwykla = (wynik) => new Response(JSON.stringify(wynik.cialo), { status: wynik.status, headers: { 'Content-Type': 'application/json' } });

test('(8) odpowiedź funkcji: z pierwszym zdaniem rusza od razu liniami, bez niego jest zwykłym JSON-em; wyjątek nie zostawia strony bez końca', async () => {
  /* Pierwsze zdanie przed końcem pracy: odpowiedź wraca, zanim praca się skończy. */
  let pusc, dostal;
  const praca = new Promise((ok) => { pusc = ok; });
  let r = await S.odpowiedzZPierwszymZdaniem({ chce: true, naglowki: { 'X-Probny': '1' }, zwykla, awaria: () => zwykla({ status: 500, cialo: { blad: 'blad' } }),
    linia: (w) => ({ ...w.cialo, czasy: 'sesja=1' }),
    uruchom: async (pierwsze) => { dostal = pierwsze; pierwsze(''); pierwsze(7); pierwsze(null); pierwsze('Raz w tygodniu wystarczy.'); pierwsze('Drugie nie wychodzi.'); pierwsze(''); await praca; return { status: 200, cialo: { ok: true, odpowiedz: 'Raz w tygodniu wystarczy. Potem.', glos: true } }; } });
  assert.strictEqual(typeof dostal, 'function');
  /* Od 625d strumień idzie z zakazem przekształcania i buforowania po drodze. */
  assert.deepStrictEqual([r.status, r.headers.get('content-type'), r.headers.get('cache-control'), r.headers.get('x-accel-buffering'), r.headers.get('x-probny')], [200, S.TYP_LINII, 'no-store, no-transform', 'no', '1']);
  assert.strictEqual(S.TYP_LINII, 'application/x-ndjson');
  const czytnik = r.body.getReader(), dek = new TextDecoder();
  assert.strictEqual(dek.decode((await czytnik.read()).value), '{"pierwsze":"Raz w tygodniu wystarczy."}\n', 'pierwsza linia jest do odczytania, zanim praca się skończy');
  pusc();
  assert.strictEqual(dek.decode((await czytnik.read()).value), '{"ok":true,"odpowiedz":"Raz w tygodniu wystarczy. Potem.","glos":true,"czasy":"sesja=1"}\n');
  assert.strictEqual((await czytnik.read()).done, true);

  /* Bez pierwszego zdania: zwykła odpowiedź z własnym kodem. */
  r = await S.odpowiedzZPierwszymZdaniem({ chce: true, zwykla, awaria: () => zwykla({ status: 500, cialo: { blad: 'blad' } }), linia: (w) => w.cialo, uruchom: async () => ({ status: 403, cialo: { blad: 'nie-trener' } }) });
  assert.deepStrictEqual([r.status, r.headers.get('content-type'), await r.json()], [403, 'application/json', { blad: 'nie-trener' }]);
  /* Strona nie prosi o strumień: praca nie dostaje odbiorcy. */
  let bez = 'x';
  r = await S.odpowiedzZPierwszymZdaniem({ chce: false, zwykla, awaria: () => zwykla({ status: 500, cialo: {} }), linia: (w) => w.cialo, uruchom: async (pierwsze) => { bez = pierwsze; return { status: 200, cialo: { ok: true } }; } });
  assert.strictEqual(bez, undefined); assert.strictEqual(r.status, 200);
  r = await S.odpowiedzZPierwszymZdaniem({ chce: 'tak', zwykla, awaria: () => zwykla({ status: 500, cialo: {} }), linia: (w) => w.cialo, uruchom: async (pierwsze) => { bez = pierwsze; return { status: 200, cialo: {} }; } });
  assert.strictEqual(bez, undefined, 'tylko dokładne true włącza strumień');
  /* Wyjątek przed pierwszym zdaniem: odpowiedź awaryjna. Wyjątek po nim: ostatnia linia z błędem, strumień zamknięty. */
  const wolane = [];
  r = await S.odpowiedzZPierwszymZdaniem({ chce: true, zwykla, awaria: (e) => { wolane.push(e.message); return zwykla({ status: 500, cialo: { blad: 'blad' } }); }, linia: (w) => w.cialo, uruchom: async () => { throw new Error('przed'); } });
  assert.deepStrictEqual([r.status, await r.json()], [500, { blad: 'blad' }]);
  r = await S.odpowiedzZPierwszymZdaniem({ chce: true, zwykla, awaria: (e) => { wolane.push(e.message); return zwykla({ status: 500, cialo: {} }); }, linia: (w) => w.cialo, uruchom: async (pierwsze) => { pierwsze('Raz w tygodniu wystarczy.'); throw new Error('po'); } });
  assert.deepStrictEqual(await linieOdpowiedzi(r), [{ pierwsze: 'Raz w tygodniu wystarczy.' }, { blad: 'blad' }]);
  assert.deepStrictEqual(wolane, ['przed', 'po'], 'wyjątek jest zgłaszany także po otwarciu strumienia');
  /* Wyjątek rzucony wprost (nie z obietnicy) też kończy się odpowiedzią. */
  r = await S.odpowiedzZPierwszymZdaniem({ chce: true, zwykla, awaria: () => zwykla({ status: 500, cialo: { blad: 'blad' } }), linia: (w) => w.cialo, uruchom: () => { throw new Error('x'); } });
  assert.strictEqual(r.status, 500);
});

test('(9) plik funkcji: model wołany strumieniem z blokami opisu, pierwsze zdanie tylko na prośbę strony, logów nie przybyło', () => {
  assert.match(INDEX, /body: JSON\.stringify\(\{ model: MODEL, max_tokens: maxTokens, thinking: \{ type: "disabled" \}, system: systemBloki, messages, stream: true \}\),/);
  assert.match(INDEX, /const chceStrumienia = !!cialo && typeof cialo === "object" && \(cialo as any\)\.strumien === true;/);
  assert.match(INDEX, /return await odpowiedzZPierwszymZdaniem\(\{ chce: chceStrumienia, format, naglowki: CORS,/);
  assert.match(INDEX, /linia: \(wynik: any\) => \(\{ \.\.\.wynik\.cialo, czasy: naglowekCzasow\(wynik\.czasy\) \}\),/);
  assert.match(INDEX, /uruchom: \(pierwsze\?: \(zdanie: string\) => void\) => obsluz\(cialo, \{\n      pierwsze,/);
  assert.match(INDEX, /const s = await czytajStrumienModelu\(r\.body, \(dotad: string\) => \{ if \(pierwszyMs === null\) pierwszyMs = performance\.now\(\) - start; if \(naTekst\) naTekst\(dotad\); \}\);/);
  assert.match(INDEX, /if \(s\.blad\) \{ return \{ ok: false, tekst: "", usage: s\.usage, model: MODEL, powod: s\.blad === "czas" \? "czas-modelu" : "siec-modelu", pierwszyMs \}; \}/);
  assert.match(INDEX, /return \{ ok: s\.stop !== "refusal" && !!s\.tekst, tekst: s\.tekst, usage: s\.usage, model: MODEL, stop: s\.stop, powod: s\.stop === "refusal" \? "odmowa-modelu" : "", pierwszyMs \};/);
  assert.match(INDEX, /signal: AbortSignal\.timeout\(CZAS_MODELU_MS\),/, 'limit czasu obejmuje cały strumień modelu');
  assert.ok(!/cache_control/.test(INDEX), 'znacznik pamięci stawia moduł mózgu, nie plik funkcji');
  assert.strictEqual((INDEX.match(/console\.(log|error|warn|info)\(/g) || []).length, 7);
});

test('(10) strona: linie odpowiedzi czytane po kolei; śmieci i niepełne kawałki nie psują odczytu', async () => {
  const g = { console, Promise, JSON, Array }; g.globalThis = g; vm.createContext(g); vm.runInContext(STR, g);
  const czyt = async (kawalki, o) => { const w = []; const ile = await g.CzeslawStrumien.czytajLinie(strumienBajtow(kawalki.map(kod), o), (x) => w.push(JSON.parse(JSON.stringify(x))), TextDecoder); return { w, ile }; };
  let r = await czyt(['{"pierwsze":"Żółw', ' biega."}\n{"ok":true,', '"odpowiedz":"Żółw biega. Dalej."}\n']);
  assert.deepStrictEqual(r, { w: [{ pierwsze: 'Żółw biega.' }, { ok: true, odpowiedz: 'Żółw biega. Dalej.' }], ile: 2 });
  r = await czyt(['\n  \nto nie JSON\n[1,2]\n"napis"\nnull\n7\n{"a":1}\r\n{"b":2}']);
  assert.deepStrictEqual(r, { w: [{ a: 1 }, { b: 2 }], ile: 2 }, 'ostatnia linia bez znaku końca też się liczy');
  const bajty = kod('{"pierwsze":"Żółć."}\n'); const pociete = []; for (let i = 0; i < bajty.length; i += 3) pociete.push(bajty.slice(i, i + 3));
  const w3 = []; await g.CzeslawStrumien.czytajLinie(strumienBajtow(pociete), (x) => w3.push(x.pierwsze), TextDecoder);
  assert.deepStrictEqual(w3, ['Żółć.'], 'polskie litery pocięte między kawałkami');
  await assert.rejects(czyt(['{"a":1}\n'], { blad: 'TypeError' }));
});

/* pytajMozg ze strony uruchomione na atrapie sieci. */
function strona(odp) {
  const i = HTML.indexOf('async function pytajMozg'), kodF = HTML.slice(i, HTML.indexOf('\n  }', i) + 4);
  const g = { console, Promise, JSON, Array }; g.globalThis = g; vm.createContext(g); vm.runInContext(STR, g);
  const stan = { mozgFunkcja: null, diag: 0, wyslane: null };
  const sb = { auth: { getSession: async () => ({ data: { session: { access_token: 'a.b.c' } } }) } };
  const f = new Function('sb', 'window', 'fetch', 'CzeslawStrumien', 'TextDecoder', 'stan', 'var mozgFunkcja = null; function diagGlosu() { stan.diag++; stan.mozgFunkcja = mozgFunkcja; }\n' + kodF + '; return pytajMozg;')(
    sb, { SB_FN_URL: 'u', SB_KEY: 'k', CzeslawStrumien: g.CzeslawStrumien }, async (adres, o) => { stan.wyslane = JSON.parse(o.body); return odp; }, g.CzeslawStrumien, TextDecoder, stan);
  return { pytaj: f, stan };
}
const odpLiniami = (linie, o) => ({ ok: true, status: 200, headers: { get: (n) => (n === 'content-type' ? 'application/x-ndjson' : null) }, body: strumienBajtow([kod(linie.map((x) => JSON.stringify(x) + '\n').join(''))], o), json: async () => { throw new Error('nie tędy'); } });

test('(11) strona: pierwsza linia oddaje pierwsze zdanie od razu, ostatnia zwykłą odpowiedź; urwany strumień zostawia samo pierwsze zdanie; pamięć trafia do diagnostyki', async () => {
  const P = 'Raz w tygodniu wystarczy.';
  let s = strona(odpLiniami([{ pierwsze: P }, { ok: true, odpowiedz: P + ' Potem dołóż drugi.', glos: true, pierwsze: P, pamiec: 'trafienie', czasy: 'sesja=20;token=310;zdanie=450;model=1400' }]));
  const wczesne = [];
  let w = await s.pytaj('Jak często?', [], (z) => wczesne.push(z));
  assert.deepStrictEqual(wczesne, [P]);
  assert.deepStrictEqual(w, { ok: true, odpowiedz: P + ' Potem dołóż drugi.', glos: true });
  assert.deepStrictEqual(s.stan.wyslane, { tryb: 'ogolny', pytanie: 'Jak często?', historia: [], strumien: true, format: 'zdarzenia' });
  /* Od 625d diagnostyka zna kształt strumienia i czasy widziane ze strony; ta atrapa nie ma zegara strony, więc czasów nie ma (null). */
  assert.deepStrictEqual(JSON.parse(JSON.stringify(s.stan.mozgFunkcja)), { czasy: 'sesja=20;token=310;zdanie=450;model=1400', strumien: true, urwane: false, ksztalt: 'linie', naglowkiMs: null, pierwszaMs: null, ostatniaMs: null, pamiec: 'trafienie' });

  /* Strumień urwany po pierwszym zdaniu, ostatnia linia z błędem albo odpowiedź, która nie zaczyna się od wypuszczonego zdania: zostaje pierwsze zdanie. */
  for (const reszta of [[], [{ blad: 'blad' }], [{ ok: true, odpowiedz: 'Zupełnie co innego.', glos: true }], [{ ok: true, odpowiedz: 7 }]]) {
    s = strona(odpLiniami([{ pierwsze: P }].concat(reszta)));
    assert.deepStrictEqual(await s.pytaj('x', [], () => {}), { ok: true, odpowiedz: P, glos: true }, JSON.stringify(reszta));
    assert.strictEqual(s.stan.mozgFunkcja.urwane, true);
  }
  s = strona(odpLiniami([{ pierwsze: P }], { blad: 'TypeError' }));
  assert.deepStrictEqual(await s.pytaj('x', [], () => {}), { ok: true, odpowiedz: P, glos: true });
  /* Odbiorca pierwszego zdania rzuca: odpowiedź i tak wraca. Druga linia „pierwsze” jest pomijana. */
  s = strona(odpLiniami([{ pierwsze: P }, { pierwsze: 'Drugie.' }, { ok: true, odpowiedz: P + ' Dalej.', glos: true }]));
  let ile = 0;
  assert.strictEqual((await s.pytaj('x', [], () => { ile++; throw new Error('x'); })).odpowiedz, P + ' Dalej.'); assert.strictEqual(ile, 1);
  /* Linie bez pierwszego zdania i bez odpowiedzi: błąd jak przy pustej odpowiedzi. */
  s = strona(odpLiniami([]));
  assert.match((await s.pytaj('x', [], () => {})).blad, /^kod HTTP 200/);

  /* Zwykły JSON (funkcja nie wypuściła zdania albo strona nie prosiła): droga sprzed 625c; pamięć spoza listy nie przechodzi. */
  const zwyklaOdp = (d) => ({ ok: true, status: 200, headers: { get: (n) => (n === 'x-czeslaw-czasy' ? 'sesja=5' : n === 'content-type' ? 'application/json' : null) }, body: strumienBajtow([]), json: async () => d });
  s = strona(zwyklaOdp({ ok: true, odpowiedz: 'A.', glos: true, pamiec: 'zapis' }));
  assert.deepStrictEqual(await s.pytaj('x', []), { ok: true, odpowiedz: 'A.', glos: true });
  assert.strictEqual(s.stan.wyslane.strumien, false, 'bez odbiorcy strona nie prosi o strumień');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(s.stan.mozgFunkcja)), { czasy: 'sesja=5', naglowkiMs: null, ostatniaMs: null, pamiec: 'zapis' });
  s = strona(zwyklaOdp({ ok: true, odpowiedz: 'A.', glos: true, pamiec: '<b>tajne</b>' }));
  await s.pytaj('x', []); assert.ok(!('pamiec' in s.stan.mozgFunkcja));
  assert.match(HTML, /pytaj: pytajMozg\n/);
});

function elem() { const e = { textContent: '', hidden: false, value: '', atr: {} }; e.setAttribute = (k, v) => { e.atr[k] = String(v); }; e.sluchacze = {}; e.addEventListener = (n, f) => { e.sluchacze[n] = f; }; e.appendChild = () => {}; return e; }
/* Scena z ręcznie sterowanym mózgiem i głosem: test decyduje, kiedy przychodzi pierwsze zdanie, reszta i koniec nagrania. */
function scena(o) {
  o = o || {};
  const g = { Promise, String, Number, Math, Array, Object, RegExp, JSON, document: { createElement: () => elem() } };
  g.globalThis = g; vm.createContext(g); vm.runInContext(KW, g); vm.runInContext(MJS, g);
  const el = {}; ['postac', 'przycisk', 'stan', 'pytanie', 'odpowiedz', 'znaczek', 'kwestie', 'pisz', 'pole'].forEach((n) => { el[n] = elem(); });
  const budziki = [], glosy = [], mowione = [], stan = { teraz: 1000, czyszczenUst: 0 }, pytania = [];
  let rec = null;
  const zegar = { setTimeout: (f, ms) => { budziki.push({ f, ms }); return budziki.length; }, setInterval: () => 1, clearInterval: () => { stan.czyszczenUst++; }, clearTimeout: () => {} };
  const synteza = { getVoices: () => [{ name: 'Google polski', lang: 'pl-PL', localService: true }], cancel: () => {}, speak: (w) => { mowione.push(w); } };
  function Wypowiedz(t) { this.text = t; }
  const sc = g.BM_CZESLAW.scena({ el, kwestie: g.BM_CZESLAW_KWESTIE, zegar, synteza, Wypowiedz, online: () => true, rozpoznawanie: () => { rec = { start() {}, stop() { this.onend(); }, abort() {} }; return rec; }, mozg: true, teraz: () => stan.teraz, los: () => 0,
    pytaj: (p, historia, naPierwsze) => new Promise((ok, zle) => { pytania.push({ p, historia, naPierwsze, ok, zle }); }),
    glosZdalny: o.bezZdalnego ? undefined : (t, koniec, opcje, znacznik) => { glosy.push({ t, koniec, opcje, znacznik }); if (o.drugaWisi && glosy.filter((x) => !x.stop).length > 1) return new Promise(() => {}); return Promise.resolve(o.zdalnyPada ? false : true); },
    zatrzymajGlos: () => { glosy.push({ stop: true }); } });
  sc.start();
  const ost = () => g.BM_CZESLAW.ostatnio;
  /* Pytanie przyciskiem (z osią czasu): wciśnięcie, usłyszany tekst, puszczenie, dosłuch 600 ms. */
  async function przyciskiem(tekst) {
    sc.nacisnij(); rec.onaudiostart(); rec.onresult({ results: [[{ transcript: tekst }]] }); sc.pusc();
    const b = budziki.filter((x) => x.ms === 600).pop(); stan.teraz += 600; b.f(); await tik();
  }
  return { sc, el, budziki, glosy, mowione, stan, pytania, ost, przyciskiem, grane: () => glosy.filter((x) => !x.stop),
    diag: (mf) => g.BM_CZESLAW.diagnoza({ glosy: [], ostatnio: g.BM_CZESLAW.ostatnio, mozgFunkcja: mf }).join('\n') };
}
const P1 = 'Raz w tygodniu wystarczy.', CALA = P1 + ' Potem dołóż drugi. Trzeci zostaw na wiosnę.';

test('(12) scena: pierwsze zdanie idzie do głosu od razu, reszta po nim; na ekranie cała odpowiedź, w historii też', async () => {
  const s = scena(); s.sc.odpowiedz('Jak często?'); await tik();
  assert.strictEqual(s.sc.stan(), 'mysle'); assert.strictEqual(typeof s.pytania[0].naPierwsze, 'function');
  s.stan.teraz += 700; s.pytania[0].naPierwsze(P1); await tik();
  assert.deepStrictEqual(s.grane().map((x) => x.t), [P1], 'głos dostał pierwsze zdanie, zanim mózg skończył');
  assert.strictEqual(s.grane()[0].opcje.mozg, true); assert.strictEqual(s.el.odpowiedz.textContent, P1);
  assert.strictEqual(s.sc.stan(), 'mowie'); assert.strictEqual(s.ost().wczesneZdanie, true);
  assert.match(s.diag(), /Pierwsze zdanie poszło do głosu przed końcem mózgu; cała odpowiedź jeszcze nie doszła/);
  s.pytania[0].naPierwsze('Drugie zdanie nie wchodzi.'); await tik();
  assert.strictEqual(s.grane().length, 1, 'tylko jedno zdanie wychodzi wcześniej');

  s.stan.teraz += 900; s.pytania[0].ok({ ok: true, odpowiedz: CALA, glos: true }); await tik();
  assert.strictEqual(s.el.odpowiedz.textContent, CALA, 'cała odpowiedź na ekranie, gdy tylko dojdzie');
  assert.strictEqual(s.grane().length, 1, 'reszta czeka na koniec pierwszego zdania');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(s.sc.historia())), [{ pytanie: 'Jak często?', odpowiedz: CALA }]);
  assert.deepStrictEqual([s.ost().znakiOdpowiedzi, s.ost().calaPoMs, s.ost().mozg], [CALA.length, 1600, true]);
  assert.match(s.diag({ czasy: 'token=310;zdanie=450', pamiec: 'trafienie' }), /Funkcja mózgu w środku: model do pierwszego tokenu 310 ms, model do pierwszego zdania 450 ms\nPamięć podręczna modelu: trafienie \(stała część opisu z pamięci\)\nPierwsze zdanie poszło do głosu przed końcem mózgu; cała odpowiedź po 1600 ms od pytania/);

  s.grane()[0].koniec(); await tik();
  assert.deepStrictEqual(s.grane().map((x) => x.t), [P1, 'Potem dołóż drugi. Trzeci zostaw na wiosnę.']);
  assert.strictEqual(s.sc.stan(), 'mowie', 'między częściami scena nie wraca do gotowości');
  s.grane()[1].koniec(); await tik();
  assert.strictEqual(s.sc.stan(), 'gotowy'); assert.strictEqual(s.mowione.length, 0, 'głos zapasowy się nie odezwał');
  s.grane()[0].koniec(); await tik(); assert.strictEqual(s.grane().length, 2, 'spóźniony koniec pierwszej części niczego nie powtarza');
});

test('(13) scena: pierwsze zdanie skończyło się przed resztą, odpowiedź bez reszty, awaria po pierwszym zdaniu i limit 6 sekund', async () => {
  /* Nagranie pierwszego zdania kończy się, zanim przyjdzie reszta: scena czeka i mówi resztę, gdy dojdzie. */
  let s = scena(); s.sc.odpowiedz('Jak często?'); await tik();
  s.pytania[0].naPierwsze(P1); await tik(); s.grane()[0].koniec(); await tik();
  assert.strictEqual(s.sc.stan(), 'mowie'); assert.strictEqual(s.grane().length, 1);
  s.pytania[0].ok({ ok: true, odpowiedz: CALA, glos: true }); await tik();
  assert.strictEqual(s.grane()[1].t, 'Potem dołóż drugi. Trzeci zostaw na wiosnę.');

  /* Odpowiedź to samo pierwsze zdanie: mowa kończy się po nim. */
  s = scena(); s.sc.odpowiedz('x'); await tik(); s.pytania[0].naPierwsze(P1); await tik();
  s.pytania[0].ok({ ok: true, odpowiedz: P1, glos: true }); await tik(); s.grane()[0].koniec(); await tik();
  assert.deepStrictEqual([s.grane().length, s.sc.stan(), s.sc.historia()[0].odpowiedz], [1, 'gotowy', P1]);

  /* Po pierwszym zdaniu mózg zawodzi na każdy sposób: zostaje pierwsze zdanie, żadnego gotowego wejścia ani głosu awarii. */
  for (const koniec of [(p) => p.ok({ blad: 'kod HTTP 502' }), (p) => p.ok({ ok: false, odpowiedz: CALA }), (p) => p.ok({ odpowiedz: CALA }), (p) => p.ok(null), (p) => p.ok({ limit: true }), (p) => p.zle(new Error('x')), (p) => p.ok({ ok: true, odpowiedz: 'Co innego. Zupełnie.', glos: true })]) {
    s = scena(); s.sc.odpowiedz('x'); await tik(); s.pytania[0].naPierwsze(P1); await tik();
    koniec(s.pytania[0]); await tik(); s.grane()[0].koniec(); await tik();
    assert.deepStrictEqual([s.grane().length, s.sc.stan(), s.el.odpowiedz.textContent, s.el.znaczek.hidden, s.sc.historia()[0].odpowiedz, s.ost().bladMozgu], [1, 'gotowy', P1, true, P1, null]);
  }

  /* Limit 6 sekund mija po pierwszym zdaniu: nie ma przejścia na gotowe wejście, a późniejsza odpowiedź mózgu już niczego nie zmienia. */
  s = scena(); s.sc.odpowiedz('x'); await tik(); s.pytania[0].naPierwsze(P1); await tik();
  const limit = s.budziki.filter((b) => b.ms === 6000)[0]; limit.f(); await tik();
  assert.deepStrictEqual([s.el.odpowiedz.textContent, s.el.znaczek.hidden, s.grane().length], [P1, true, 1]);
  s.pytania[0].ok({ ok: true, odpowiedz: CALA, glos: true }); await tik(); s.grane()[0].koniec(); await tik();
  assert.deepStrictEqual([s.grane().length, s.sc.stan(), s.el.odpowiedz.textContent], [1, 'gotowy', P1]);

  /* Limit minął PRZED pierwszym zdaniem: plan B jak dotąd, a spóźnione pierwsze zdanie nie zaczyna mówić. */
  s = scena(); s.sc.odpowiedz('x'); await tik();
  s.budziki.filter((b) => b.ms === 6000)[0].f(); await tik();
  const poLimicie = s.grane().length, tekst = s.el.odpowiedz.textContent;
  assert.strictEqual(s.el.znaczek.hidden, false);
  s.pytania[0].naPierwsze(P1); await tik();
  assert.deepStrictEqual([s.grane().length, s.el.odpowiedz.textContent], [poLimicie, tekst]);
  for (const puste of ['', '   ', null, undefined]) { s = scena(); s.sc.odpowiedz('x'); await tik(); s.pytania[0].naPierwsze(puste); await tik(); assert.strictEqual(s.grane().length, 0); }
});

test('(14) scena: nowe pytanie przerywa obie części; głos zapasowy czyta części po kolei; odpowiedź bez pierwszego zdania działa jak dotąd', async () => {
  /* Nowe pytanie w trakcie pierwszego zdania: reszta starej odpowiedzi nie jest mówiona ani zapisywana. */
  let s = scena(); s.sc.odpowiedz('Pierwsze pytanie'); await tik(); s.pytania[0].naPierwsze(P1); await tik();
  s.sc.odpowiedz('Drugie pytanie'); await tik();
  s.pytania[0].ok({ ok: true, odpowiedz: CALA, glos: true }); await tik(); s.grane()[0].koniec(); await tik();
  assert.strictEqual(s.grane().length, 1); assert.deepStrictEqual(Array.from(s.sc.historia()), []);
  assert.notStrictEqual(s.el.odpowiedz.textContent, CALA);
  s.pytania[0].naPierwsze('Spóźnione zdanie starej rozmowy.'); await tik(); assert.strictEqual(s.grane().length, 1);
  s.pytania[1].ok({ ok: true, odpowiedz: 'Druga odpowiedź.', glos: true }); await tik();
  assert.deepStrictEqual(s.grane().map((x) => x.t), [P1, 'Druga odpowiedź.']);

  /* Stara rozmowa bez pierwszego zdania, potem nowe pytanie: spóźnione pierwsze zdanie starej nie zaczyna mówić. */
  s = scena(); s.sc.odpowiedz('Stare'); await tik(); s.sc.odpowiedz('Nowe'); await tik();
  s.pytania[0].naPierwsze(P1); await tik();
  assert.deepStrictEqual([s.grane().length, s.el.odpowiedz.textContent === P1], [0, false]);

  /* Oś czasu i znaczek: pierwsze zdanie znaczy chwilę odpowiedzi mózgu i drogę, gasi znaczek gotowych wejść po wcześniejszej awarii. */
  s = scena(); s.sc.odpowiedz('x'); await tik(); s.pytania[0].ok({ blad: 'kod HTTP 502' }); await tik();
  assert.strictEqual(s.el.znaczek.hidden, false);
  await s.przyciskiem('Jak często?'); s.stan.teraz += 700; s.pytania[1].naPierwsze(P1); await tik();
  assert.deepStrictEqual([s.el.znaczek.hidden, s.ost().os.mozg, s.ost().os.droga, s.ost().mozg, s.ost().bladMozgu], [true, 1300, 'mozg', true, null]);
  s.stan.teraz += 900; s.pytania[1].ok({ ok: true, odpowiedz: CALA, glos: true }); await tik();
  assert.strictEqual(s.ost().os.mozg, 1300, 'chwila odpowiedzi mózgu na osi to pierwsze zdanie, nie koniec');

  /* Druga część czeka na swoje nagranie w stanie „Mówię…”, nie wraca do „szuka słów”. */
  s = scena({ drugaWisi: true }); s.sc.odpowiedz('x'); await tik(); s.pytania[0].naPierwsze(P1); await tik();
  s.pytania[0].ok({ ok: true, odpowiedz: CALA, glos: true }); await tik(); s.grane()[0].koniec(); await tik();
  assert.deepStrictEqual([s.grane().length, s.sc.stan()], [2, 'mowie']);

  /* mow() z obietnicą reszty wołane wprost: nowa mowa w trakcie pierwszej części kasuje starą resztę (ekran, głos, usta). */
  s = scena(); let daj; s.sc.mow(P1, { mozg: true, dalej: new Promise((ok) => { daj = ok; }) }); await tik();
  s.sc.mow('Inna kwestia.'); await tik();
  const ust = s.stan.czyszczenUst; s.grane()[0].koniec(); await tik();
  assert.strictEqual(s.stan.czyszczenUst, ust, 'spóźniony koniec starej części nie zatrzymuje ust nowej mowy');
  daj({ caly: CALA, reszta: 'Potem dołóż drugi.' }); await tik();
  assert.deepStrictEqual([s.el.odpowiedz.textContent, s.grane().map((x) => x.t)], ['Inna kwestia.', [P1, 'Inna kwestia.']]);
  /* Pierwsza część skończona, nowa mowa, dopiero potem reszta: nie jest mówiona. */
  s = scena(); s.sc.mow(P1, { mozg: true, dalej: new Promise((ok) => { daj = ok; }) }); await tik(); s.grane()[0].koniec(); await tik();
  s.sc.mow('Inna kwestia.'); await tik(); daj({ caly: CALA, reszta: 'Potem dołóż drugi.' }); await tik();
  assert.deepStrictEqual(s.grane().map((x) => x.t), [P1, 'Inna kwestia.']);
  /* Obietnica reszty zawodzi albo oddaje coś innego niż { caly, reszta }: mowa kończy się na pierwszym zdaniu. */
  for (const zla of [Promise.reject(new Error('x')), Promise.resolve(null), Promise.resolve({ reszta: 'Bez całości.' }), Promise.resolve({ caly: CALA }), Promise.resolve({ caly: CALA, reszta: 7 })]) {
    s = scena(); s.sc.mow(P1, { mozg: true, dalej: zla }); await tik(); s.grane()[0].koniec(); await tik();
    assert.deepStrictEqual([s.grane().length, s.sc.stan()], [1, 'gotowy']);
  }

  /* Głos zdalny odmawia: pierwsze zdanie i reszta idą głosem przeglądarki, po kolei, bez powtórek. */
  s = scena({ zdalnyPada: true }); s.sc.odpowiedz('x'); await tik(); s.pytania[0].naPierwsze(P1); await tik();
  assert.deepStrictEqual(s.mowione.map((w) => w.text), [P1]);
  s.pytania[0].ok({ ok: true, odpowiedz: CALA, glos: true }); await tik();
  assert.strictEqual(s.mowione.length, 1);
  s.mowione[0].onend(); await tik();
  assert.deepStrictEqual(s.mowione.map((w) => w.text), [P1, 'Potem dołóż drugi.']);
  s.mowione[1].onend(); await tik(); s.mowione[2].onend(); await tik();
  assert.deepStrictEqual([s.mowione.map((w) => w.text).join(' '), s.sc.stan()], [CALA, 'gotowy']);

  /* Mózg odpowiada w całości (bez pierwszego zdania): jedna część, jak przed 625c; diagnostyka nie mówi o pierwszym zdaniu. */
  s = scena(); s.sc.odpowiedz('x'); await tik(); s.pytania[0].ok({ ok: true, odpowiedz: CALA, glos: true }); await tik();
  assert.deepStrictEqual(s.grane().map((x) => x.t), [CALA]); assert.strictEqual(s.ost().wczesneZdanie, false);
  assert.ok(!/Pierwsze zdanie poszło/.test(s.diag()));
  s.grane()[0].koniec(); await tik(); assert.strictEqual(s.sc.stan(), 'gotowy');
  /* Odpowiedź tylko na ekran (dane osoby) nie ma drugiej części i nie idzie do żadnego głosu. */
  s = scena(); s.sc.odpowiedz('x'); await tik(); s.pytania[0].ok({ ok: true, odpowiedz: CALA, glos: false }); await tik();
  assert.deepStrictEqual([s.grane().length, s.mowione.length, s.el.odpowiedz.textContent], [0, 0, CALA]);

  assert.match(s.diag({ pamiec: 'zapis', czasy: 'sesja=1' }), /Pamięć podręczna modelu: zapis \(pierwsze pytanie po przerwie\)/);
  assert.match(s.diag({ pamiec: 'brak', czasy: 'sesja=1' }), /Pamięć podręczna modelu: brak/);
  assert.ok(!/Pamięć podręczna/.test(s.diag({ pamiec: '<b>x</b>', czasy: 'sesja=1' })), 'tylko trzy stałe słowa');
  assert.ok(!/Date\.now|new Date\(|performance/.test(MJS), 'scena dalej bez własnego zegara');
});
