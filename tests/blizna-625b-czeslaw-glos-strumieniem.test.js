// Blizna 625b: głos Czesława strumieniem. Do 16.12 funkcja głosu czekała na całe nagranie od dostawcy, a strona pobierała cały plik, zanim zagrała:
// od puszczenia przycisku do pierwszego dźwięku mijało ponad 5 sekund (pomiar z ?diag=1 po 625a).
// 1) Funkcja woła dostawcę o strumień i przekazuje go stronie od pierwszych bajtów.
// 2) Gotowe wejście trafia do kubełka dopiero po CAŁYM strumieniu; urwane, za małe albo za duże nagranie nie jest zapisywane. Odpowiedzi mózgu nie są zapisywane wcale.
// 3) Strona gra nagranie w miarę przychodzenia; gdy przeglądarka tego nie umie, zostaje pobranie całości. Nigdy dwa głosy naraz.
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
const STR = czytaj('js/czeslaw-strumien.mjs');
const INDEX_GLOS = czytaj(F + 'czeslaw-glos/index.ts');
const GOTOWE = 'Ręce luźno, kolego!';

let G;
test.before(async () => { G = await import(pathToFileURL(path.join(KORZEN, F + '_shared/czeslaw-glos.mjs')).href); });

const tyle = (n, czym) => new Uint8Array(n).fill(czym);
const tik = async (n) => { for (let i = 0; i < (n || 30); i++) await Promise.resolve(); };
/* Strumień dostawcy: kawałki po kolei; „urwij” kończy go błędem po podanych kawałkach. */
function strumien(kawalki, o) {
  o = o || {}; let i = 0; const stan = { anulowany: false };
  const s = new ReadableStream({
    pull(c) { if (i < kawalki.length) { c.enqueue(kawalki[i++]); return; } if (o.urwij) c.error(new Error('siec')); else c.close(); },
    cancel() { stan.anulowany = true; },
  });
  return { s, stan };
}
function glos(o) {
  o = o || {}; const wolane = [], zapisane = [], t = { ms: 0 };
  const deps = { ustawienie: 'elevenlabs:glosTestowy:model_testowy', maKlucz: true, gotowe: [GOTOWE],
    user: async () => ({ id: 'u-trener' }), czyTrener: async () => true,
    czytajNagranie: async () => { wolane.push('czytajNagranie'); return null; },
    syntezuj: async () => { wolane.push('syntezuj'); t.ms += 400; return o.synteza; },
    zapiszNagranie: async (sciezka, dane) => { wolane.push('zapiszNagranie'); if (o.zapisPada) throw new Error('kubełek'); zapisane.push({ sciezka, dane }); },
    zdarzenie: (nazwa) => { wolane.push('zdarzenie:' + nazwa); }, zegarMs: () => t.ms };
  return { deps, wolane, zapisane };
}
async function wypij(s) { const r = s.getReader(), w = []; for (;;) { const k = await r.read(); if (k.done) return w; w.push(k.value); } }

test('(1) gotowe wejście strumieniem: strona dostaje te same kawałki w tej samej kolejności, zapis do kubełka dopiero po całości i tylko raz', async () => {
  const k = [tyle(300, 1), tyle(200, 2), tyle(50, 3)], z = strumien(k), p = glos({ synteza: { ok: true, strumien: z.s, pierwszyMs: 230.4 } });
  const w = await G.obsluz({ tekst: GOTOWE }, p.deps);
  assert.deepStrictEqual([w.status, w.zrodlo, w.znaki], [200, 'nowe', GOTOWE.length]);
  assert.ok(w.dzwiek instanceof ReadableStream, 'nowe nagranie wraca jako strumień, nie jako cały plik');
  assert.deepStrictEqual(w.czasy.pierwszy, 230); assert.ok(!('zapis' in w.czasy), 'zapis dzieje się po odpowiedzi, więc nie ma go w czasach');
  const r = w.dzwiek.getReader();
  const pierwszy = await r.read();
  assert.deepStrictEqual(pierwszy.value, k[0]); await tik();
  assert.ok(!p.wolane.includes('zapiszNagranie'), 'po pierwszym kawałku nic nie jest jeszcze zapisane');
  assert.deepStrictEqual((await r.read()).value, k[1]); assert.deepStrictEqual((await r.read()).value, k[2]);
  assert.strictEqual((await r.read()).done, true); await tik();
  assert.strictEqual(p.zapisane.length, 1);
  assert.match(p.zapisane[0].sciezka, /^elevenlabs\/[0-9a-f]{64}\.mp3$/);
  assert.deepStrictEqual(Array.from(p.zapisane[0].dane), [...Array(300).fill(1), ...Array(200).fill(2), ...Array(50).fill(3)]);
  assert.ok(p.wolane.includes('zdarzenie:nowe-do-pliku'));
});

test('(2) odpowiedź mózgu strumieniem: przechodzi do strony, do kubełka nie trafia nigdy', async () => {
  const k = [tyle(400, 5), tyle(400, 6)], p = glos({ synteza: { ok: true, strumien: strumien(k).s } });
  const w = await G.obsluz({ tekst: 'Odpowiedź mózgu do przeczytania.' }, p.deps);
  assert.strictEqual(w.status, 200); assert.deepStrictEqual(await wypij(w.dzwiek), k); await tik();
  assert.ok(!p.wolane.includes('zapiszNagranie') && !p.wolane.includes('czytajNagranie'));
  assert.ok(p.wolane.includes('zdarzenie:nowe'));
});

test('(3) urwany, porzucony, za mały i za duży strumień gotowego wejścia nie jest zapisywany; kawałki i tak idą do strony', async () => {
  let p = glos({ synteza: { ok: true, strumien: strumien([tyle(300, 1)], { urwij: true }).s } });
  let w = await G.obsluz({ tekst: GOTOWE }, p.deps);
  const r = w.dzwiek.getReader();
  assert.strictEqual((await r.read()).value.length, 300);
  await assert.rejects(r.read()); await tik();
  assert.strictEqual(p.zapisane.length, 0, 'urwane nagranie nie może zostać w kubełku jako gotowe');

  const z = strumien([tyle(300, 1), tyle(300, 2)]); p = glos({ synteza: { ok: true, strumien: z.s } });
  w = await G.obsluz({ tekst: GOTOWE }, p.deps);
  const r2 = w.dzwiek.getReader(); await r2.read(); await r2.cancel(); await tik();
  assert.strictEqual(p.zapisane.length, 0, 'strona zrezygnowała w połowie: nic do zapisania');
  assert.strictEqual(z.stan.anulowany, true, 'rezygnacja strony dochodzi do dostawcy');

  p = glos({ synteza: { ok: true, strumien: strumien([tyle(60, 1), tyle(40, 1)]).s } });
  w = await G.obsluz({ tekst: GOTOWE }, p.deps);
  assert.strictEqual((await wypij(w.dzwiek)).length, 2); await tik();
  assert.strictEqual(p.zapisane.length, 0, '100 bajtów to nie nagranie');
  p = glos({ synteza: { ok: true, strumien: strumien([tyle(60, 1), tyle(41, 1)]).s } });
  w = await G.obsluz({ tekst: GOTOWE }, p.deps); await wypij(w.dzwiek); await tik();
  assert.strictEqual(p.zapisane.length, 1, '101 bajtów już tak');

  assert.strictEqual(G.NAGRANIE_MAX, 1048576);
  const pol = G.NAGRANIE_MAX / 2;
  p = glos({ synteza: { ok: true, strumien: strumien([tyle(pol, 1), tyle(pol, 1), tyle(1, 1), tyle(10, 1)]).s } });
  w = await G.obsluz({ tekst: GOTOWE }, p.deps);
  assert.deepStrictEqual((await wypij(w.dzwiek)).map((x) => x.length), [pol, pol, 1, 10], 'za duże nagranie dalej gra'); await tik();
  assert.strictEqual(p.zapisane.length, 0, 'ponad limit rozmiaru nie jest zapisywane');
  p = glos({ synteza: { ok: true, strumien: strumien([tyle(pol, 1), tyle(pol, 1)]).s } });
  w = await G.obsluz({ tekst: GOTOWE }, p.deps); await wypij(w.dzwiek); await tik();
  assert.strictEqual(p.zapisane.length, 1, 'równo limit jeszcze tak');
  assert.strictEqual(p.zapisane[0].dane.length, G.NAGRANIE_MAX);
});

test('(4) błąd zapisu nie psuje nagrania; dostawca bez strumienia i bez nagrania to odmowa; całość naraz działa jak przed 625b', async () => {
  let p = glos({ zapisPada: true, synteza: { ok: true, strumien: strumien([tyle(300, 1)]).s } });
  let w = await G.obsluz({ tekst: GOTOWE }, p.deps);
  assert.strictEqual((await wypij(w.dzwiek)).length, 1); await tik();
  assert.ok(p.wolane.includes('zapiszNagranie'));

  for (const zle of [{ ok: true }, { ok: true, strumien: null }, { ok: true, strumien: 'strumień' }, { ok: true, strumien: 7 }, { ok: true, strumien: { getReader() {} } }, { ok: true, strumien: { pipeThrough() {} } },
    { ok: false, strumien: strumien([tyle(300, 1)]).s }, null]) {
    p = glos({ synteza: zle }); w = await G.obsluz({ tekst: 'Odpowiedź mózgu.' }, p.deps);
    assert.deepStrictEqual([w.status, w.cialo.blad], [502, 'dostawca'], JSON.stringify(zle && Object.keys(zle)));
  }
  p = glos({ synteza: { ok: false, kod: 401, powod: 'quota_exceeded' } }); w = await G.obsluz({ tekst: 'Odpowiedź mózgu.' }, p.deps);
  assert.deepStrictEqual([w.status, w.cialo.blad], [429, 'limit-dostawcy']);

  const calosc = tyle(500, 9); p = glos({ synteza: { ok: true, dzwiek: calosc } }); w = await G.obsluz({ tekst: GOTOWE }, p.deps);
  assert.strictEqual(w.dzwiek, calosc); assert.strictEqual(p.zapisane.length, 1); assert.ok('zapis' in w.czasy);

  const bez = G.przekazStrumien(strumien([tyle(5, 1)]).s, null);
  assert.strictEqual((await wypij(bez)).length, 1, 'bez zapisu strumień wraca nietknięty');
});

test('(5) pliki funkcji: adres strumienia dostawcy, limit na odpowiedź i osobny na cały strumień, nagranie nie jest zbierane w index.ts, logów nie przybyło', () => {
  assert.match(INDEX_GLOS, /"https:\/\/api\.elevenlabs\.io\/v1\/text-to-speech\/" \+ encodeURIComponent\(glos\) \+ "\/stream\?output_format=mp3_44100_128"/);
  assert.match(INDEX_GLOS, /const CZAS_DOSTAWCY_MS = 8000;/); assert.match(INDEX_GLOS, /const CZAS_STRUMIENIA_MS = 30000;/);
  assert.match(INDEX_GLOS, /const naOdpowiedz = setTimeout\(\(\) => przerwij\.abort\(\), CZAS_DOSTAWCY_MS\);/);
  assert.match(INDEX_GLOS, /\}\)\.finally\(\(\) => clearTimeout\(naOdpowiedz\)\);\n        setTimeout\(\(\) => przerwij\.abort\(\), CZAS_STRUMIENIA_MS\);/);
  assert.match(INDEX_GLOS, /return \{ ok: true, strumien: r\.body, pierwszyMs \};/);
  assert.ok(!/arrayBuffer\(\)/.test(INDEX_GLOS.split('syntezuj: async')[1].split('zdarzenie:')[0]), 'funkcja nie czeka na całe nagranie dostawcy');
  assert.match(INDEX_GLOS, /return new Response\(wynik\.dzwiek, \{ status: 200, headers: \{ \.\.\.CORS, "Content-Type": "audio\/mpeg"/);
  assert.strictEqual((INDEX_GLOS.match(/console\.(log|error|warn|info)\(/g) || []).length, 5);
  const wspolny = czytaj(F + '_shared/czeslaw-glos.mjs');
  assert.ok(!/console\.|Deno\.|fetch\(|createClient/.test(wspolny), 'moduł wspólny bez sieci, bazy i logów');
});

/* Atrapy przeglądarki dla odtwarzacza strumienia. */
function przegladarka(o) {
  o = o || {}; const log = [], budziki = [];
  const g = { console };
  vm.createContext(g); vm.runInContext(STR, g);
  class Bufor {
    constructor() { this.s = {}; this.dane = []; }
    addEventListener(n, f) { this.s[n] = f; } removeEventListener(n, f) { if (this.s[n] === f) delete this.s[n]; }
    appendBuffer(k) { log.push('dopisz:' + k.length); this.dane.push(k); if (o.przyDopisaniu) o.przyDopisaniu(); const ja = this; Promise.resolve().then(() => { const f = ja.s[o.buforPada ? 'error' : 'updateend']; if (f) f(); }); }
  }
  class Zrodlo {
    static isTypeSupported(t) { return o.typ === undefined ? t === 'audio/mpeg' : o.typ; }
    constructor() { this.readyState = 'closed'; srodowisko.zrodlo = this; }
    addEventListener(n, f) { this.otworz = () => { this.readyState = 'open'; return f(); }; }
    addSourceBuffer(t) { log.push('bufor:' + t); this.bufor = new Bufor(); return this.bufor; }
    endOfStream() { log.push('koniecStrumienia'); if (o.koniecPada) throw new Error('x'); this.readyState = 'ended'; }
  }
  class Dzwiek {
    constructor(adres) { this.adres = adres; srodowisko.a = this; }
    play() { log.push('graj'); return o.graniePada ? Promise.reject(new Error('NotAllowed')) : (o.granie || Promise.resolve()); }
    pause() { log.push('pauza'); }
  }
  const srodowisko = { g, log, budziki, MediaSource: Zrodlo, Audio: Dzwiek,
    URL: { createObjectURL: () => 'blob:1', revokeObjectURL: (a) => log.push('zwolnij:' + a) },
    zegar: { setTimeout: (f, ms) => { budziki.push({ f, ms, zywy: true }); return budziki.length; }, clearTimeout: (n) => { if (budziki[n - 1]) budziki[n - 1].zywy = false; } } };
  return srodowisko;
}
function czytnik(kawalki, o) {
  o = o || {}; let i = 0; const stan = { anulowany: 0, czekaj: null };
  return { stan, getReader: () => ({
    read: () => { if (i < kawalki.length) return Promise.resolve({ done: false, value: kawalki[i++] }); if (o.urwij) return Promise.reject(new Error('siec')); if (o.reczny) return new Promise((r) => { stan.dawaj = r; }); if (o.wisi) return new Promise(() => {}); return Promise.resolve({ done: true }); },
    cancel: () => { stan.anulowany++; return Promise.resolve(); } }) };
}
function odtworz(p, cialo, o) {
  o = o || {}; const z = { aktualne: true, dzwiek: 0, koniec: 0, urwanie: [], odtwarzacz: null, wynik: null };
  p.g.CzeslawStrumien.graj({ cialo, MediaSource: p.MediaSource, Audio: p.Audio, URL: p.URL, zegar: p.zegar, ciszaMs: 6000,
    czyAktualne: () => z.aktualne, naOdtwarzacz: (a) => { z.odtwarzacz = a; }, naDzwiek: () => { z.dzwiek++; }, naKoniec: () => { z.koniec++; },
    naUrwanie: o.bezUrwania ? undefined : (powod) => { z.urwanie.push(powod); } }).then((w) => { z.wynik = JSON.parse(JSON.stringify(w)); });
  return z;
}

test('(6) kiedy strona gra strumieniem: tylko gdy przeglądarka umie audio/mpeg w MediaSource i odpowiedź ma ciało do czytania', () => {
  const p = przegladarka(), S = p.g.CzeslawStrumien, cialo = { getReader() {} };
  assert.strictEqual(S.TYP, 'audio/mpeg');
  assert.strictEqual(S.mozna({ MediaSource: p.MediaSource }, cialo), true);
  assert.strictEqual(S.mozna({ MediaSource: przegladarka({ typ: false }).MediaSource }, cialo), false);
  assert.strictEqual(S.mozna({ MediaSource: przegladarka({ typ: 'maybe' }).MediaSource }, cialo), false);
  for (const sr of [{}, null, { MediaSource: {} }, { MediaSource: function () {} }, { MediaSource: Object.assign(function () {}, { isTypeSupported() { throw new Error('x'); } }) }]) assert.strictEqual(S.mozna(sr, cialo), false);
  for (const c of [null, undefined, {}, { getReader: 1 }]) assert.strictEqual(S.mozna({ MediaSource: p.MediaSource }, c), false);
});

test('(7) odtwarzanie strumieniem: gra po pierwszym kawałku, kolejne dopisuje, kończy raz i zwalnia adres', async () => {
  const p = przegladarka(), z = odtworz(p, czytnik([tyle(10, 1), tyle(20, 1), tyle(30, 1)]));
  assert.strictEqual(z.odtwarzacz, p.a, 'strona dostaje odtwarzacz od razu, żeby mogła go zatrzymać');
  assert.strictEqual(p.a.adres, 'blob:1');
  assert.deepStrictEqual(p.log, [], 'przed otwarciem źródła nic się nie dzieje');
  assert.deepStrictEqual(p.budziki.map((b) => b.ms), [6000], 'licznik ciszy pilnuje od początku');
  p.zrodlo.otworz(); await tik();
  assert.deepStrictEqual(p.log, ['bufor:audio/mpeg', 'dopisz:10', 'graj', 'dopisz:20', 'dopisz:30', 'koniecStrumienia']);
  assert.deepStrictEqual(z.wynik, { ok: true });
  assert.ok(p.budziki.every((b) => !b.zywy), 'po całości i starcie licznik ciszy wyłączony');
  assert.strictEqual(z.dzwiek, 0); p.a.onplaying(); assert.strictEqual(z.dzwiek, 1);
  assert.strictEqual(z.koniec, 0);
  p.a.onended(); p.a.onended(); p.a.onerror();
  assert.strictEqual(z.koniec, 1, 'koniec zgłaszany raz');
  assert.strictEqual(p.log.filter((x) => x === 'zwolnij:blob:1').length, 1);
  p.a.onplaying(); assert.strictEqual(z.dzwiek, 1, 'po końcu nie ma już znaczników');

  /* Odtwarzanie rusza dopiero po przeczytaniu całości: wynik przychodzi wtedy, a licznik ciszy gaśnie. */
  let rusz; const p2 = przegladarka({ granie: new Promise((r) => { rusz = r; }) }), z2 = odtworz(p2, czytnik([tyle(10, 1), tyle(20, 1)]));
  p2.zrodlo.otworz(); await tik();
  assert.strictEqual(z2.wynik, null); assert.ok(p2.log.includes('koniecStrumienia')); assert.strictEqual(p2.budziki.filter((b) => b.zywy).length, 1);
  rusz(); await tik();
  assert.deepStrictEqual(z2.wynik, { ok: true }); assert.ok(p2.budziki.every((b) => !b.zywy));
});

test('(8) nic nie zagrało: odmowa odtwarzania, puste nagranie, błąd bufora i cisza kończą się głosem zapasowym, bez zgłoszenia końca', async () => {
  let p = przegladarka({ graniePada: true }), c = czytnik([tyle(10, 1)], { wisi: true }), z = odtworz(p, c);
  p.zrodlo.otworz(); await tik();
  assert.deepStrictEqual(z.wynik, { ok: false, powod: 'błąd odtwarzania' });
  assert.ok(p.log.includes('pauza') && p.log.includes('zwolnij:blob:1')); assert.strictEqual(c.stan.anulowany, 1);
  assert.deepStrictEqual([z.koniec, z.urwanie.length], [0, 0]);
  p.a.onended(); assert.strictEqual(z.koniec, 0, 'po rezygnacji nagranie nie zgłasza końca: scena czyta już głosem zapasowym');

  p = przegladarka(); z = odtworz(p, czytnik([])); p.zrodlo.otworz(); await tik();
  assert.deepStrictEqual(z.wynik, { ok: false, powod: 'puste nagranie' }); assert.ok(!p.log.includes('graj'));

  p = przegladarka({ buforPada: true }); z = odtworz(p, czytnik([tyle(10, 1)])); p.zrodlo.otworz(); await tik();
  assert.deepStrictEqual(z.wynik, { ok: false, powod: 'błąd odtwarzania' });

  p = przegladarka(); z = odtworz(p, czytnik([], { urwij: true })); p.zrodlo.otworz(); await tik();
  assert.deepStrictEqual(z.wynik, { ok: false, powod: 'błąd odtwarzania' });

  p = przegladarka(); z = odtworz(p, czytnik([], { wisi: true })); p.zrodlo.otworz(); await tik();
  assert.strictEqual(z.wynik, null);
  const zywe = p.budziki.filter((b) => b.zywy); assert.strictEqual(zywe.length, 1);
  zywe[0].f(); await tik();
  assert.deepStrictEqual(z.wynik, { ok: false, powod: 'czas minął (strumień nagrania)' });

  p = przegladarka(); z = odtworz(p, czytnik([], { wisi: true })); p.a.onerror(); await tik();
  assert.deepStrictEqual(z.wynik, { ok: false, powod: 'błąd odtwarzania' });

  /* Kawałek, który dotarł PO rezygnacji, nie może już zagrać: scena czyta głosem zapasowym, a dwa głosy naraz są wykluczone. */
  p = przegladarka(); c = czytnik([], { reczny: true }); z = odtworz(p, c); p.zrodlo.otworz(); await tik();
  p.budziki.filter((b) => b.zywy)[0].f(); await tik();
  assert.deepStrictEqual(z.wynik, { ok: false, powod: 'czas minął (strumień nagrania)' });
  c.stan.dawaj({ done: false, value: tyle(10, 1) }); await tik();
  assert.ok(!p.log.includes('dopisz:10') && !p.log.includes('graj'), JSON.stringify(p.log));

  /* Całość doszła, ale odtwarzanie nie ruszyło: licznik ciszy dalej pilnuje. */
  p = przegladarka({ granie: new Promise(() => {}) }); z = odtworz(p, czytnik([tyle(10, 1)])); p.zrodlo.otworz(); await tik();
  assert.strictEqual(z.wynik, null); assert.strictEqual(p.budziki.filter((b) => b.zywy).length, 1);
  p.budziki.filter((b) => b.zywy)[0].f(); await tik();
  assert.deepStrictEqual(z.wynik, { ok: false, powod: 'czas minął (strumień nagrania)' });
});

test('(9) strumień urwany po starcie: gra to, co doszło, i kończy zwykłym końcem; nigdy drugi głos w trakcie', async () => {
  let p = przegladarka(), c = czytnik([tyle(10, 1), tyle(20, 1)], { urwij: true }), z = odtworz(p, c);
  p.zrodlo.otworz(); await tik();
  assert.deepStrictEqual(z.wynik, { ok: true }, 'nagranie zaczęło grać, więc strona nie przechodzi na głos zapasowy');
  assert.deepStrictEqual(z.urwanie, ['strumień urwany']);
  assert.ok(p.log.includes('koniecStrumienia')); assert.strictEqual(z.koniec, 0, 'koniec dopiero, gdy dogra to, co doszło');
  assert.ok(p.budziki.every((b) => !b.zywy));
  p.a.onended(); assert.strictEqual(z.koniec, 1);

  /* Błąd odtwarzacza po starcie to zwykły koniec, bez dopisku o urwaniu. */
  p = przegladarka(); z = odtworz(p, czytnik([tyle(10, 1)], { wisi: true })); p.zrodlo.otworz(); await tik();
  p.a.onerror(); assert.deepStrictEqual([z.koniec, z.urwanie.length], [1, 0]); assert.ok(!p.log.includes('koniecStrumienia'));

  /* Cisza w środku nagrania działa tak samo. */
  p = przegladarka(); z = odtworz(p, czytnik([tyle(10, 1)], { wisi: true })); p.zrodlo.otworz(); await tik();
  assert.deepStrictEqual(z.wynik, { ok: true });
  p.budziki.filter((b) => b.zywy)[0].f(); await tik();
  assert.deepStrictEqual(z.urwanie, ['czas minął (strumień nagrania)']); assert.ok(p.log.includes('koniecStrumienia'));
  p.a.onended(); assert.strictEqual(z.koniec, 1);

  /* Źródła nie da się zamknąć: odtwarzacz staje, a koniec jest zgłoszony od razu, żeby scena nie została w „Mówię…”. */
  p = przegladarka({ koniecPada: true }); z = odtworz(p, czytnik([tyle(10, 1)], { urwij: true }), { bezUrwania: true }); p.zrodlo.otworz(); await tik();
  assert.ok(p.log.includes('pauza')); assert.strictEqual(z.koniec, 1);
});

test('(10) rozmowa poszła dalej: czytanie przerwane, adres zwolniony, końca nikt nie zgłasza', async () => {
  let p = przegladarka(), c = czytnik([tyle(10, 1), tyle(20, 1)], { wisi: true }), z = odtworz(p, c);
  p.zrodlo.otworz(); await tik();
  assert.deepStrictEqual(z.wynik, { ok: true });
  z.aktualne = false; p.a.onplaying(); assert.strictEqual(z.dzwiek, 0, 'znacznik dźwięku tylko dla trwającej rozmowy');
  p.a.onpause(); await tik();
  assert.strictEqual(c.stan.anulowany, 1); assert.ok(p.log.includes('zwolnij:blob:1'));
  p.a.onended(); p.a.onplaying();
  assert.deepStrictEqual([z.koniec, z.dzwiek], [0, 0]);
  assert.ok(p.budziki.every((b) => !b.zywy));

  /* Pauza przy trwającej rozmowie niczego nie przerywa. */
  p = przegladarka(); c = czytnik([tyle(10, 1)]); z = odtworz(p, c); p.zrodlo.otworz(); await tik();
  p.a.onpause(); p.a.onended(); assert.strictEqual(z.koniec, 1);

  /* Rozmowa poszła dalej w trakcie dopisywania pierwszego kawałka: odtwarzanie nie rusza. */
  const stanD = {}; p = przegladarka({ przyDopisaniu: () => { stanD.z.aktualne = false; } }); c = czytnik([tyle(10, 1)]); z = stanD.z = odtworz(p, c); p.zrodlo.otworz(); await tik();
  assert.ok(p.log.includes('dopisz:10') && !p.log.includes('graj')); assert.deepStrictEqual(z.wynik, { ok: true }); assert.strictEqual(z.koniec, 0);

  /* Rozmowa poszła dalej, zanim cokolwiek zagrało: wynik „bez głosu zapasowego”, żeby nie odezwały się dwa głosy. */
  p = przegladarka(); c = czytnik([tyle(10, 1)]); z = odtworz(p, c); z.aktualne = false; p.zrodlo.otworz(); await tik();
  assert.deepStrictEqual(z.wynik, { ok: true }); assert.ok(!p.log.includes('graj') && !p.log.includes('dopisz:10')); assert.strictEqual(z.koniec, 0);
});

test('(11) strona: odtwarzacz strumienia wczytany przed sceną, strumień najpierw, pobranie całości zostaje jako zapas; ?diag=1 mówi, którą drogą grało', () => {
  assert.match(HTML, /<script src="js\/czeslaw-strumien\.mjs"><\/script>\n<script src="js\/czeslaw-demo\.mjs"><\/script>/);
  assert.match(HTML, /GLOS_POBIERZ_MS = 6000, GLOS_CISZA_STRUMIENIA_MS = 6000,/);
  const gz = HTML.slice(HTML.indexOf('async function glosZdalny('), HTML.indexOf('var ROZGRZEWKA_CO_MS'));
  const kolejnosc = ['doliczZnaki(Number(odp.headers.get("x-czeslaw-znaki")));', 'if (window.CzeslawStrumien && CzeslawStrumien.mozna(window, odp.body)) {\n        clearTimeout(czas);',
    'glosFunkcja.sposob = "strumieniem"; diagGlosu();', 'ciszaMs: GLOS_CISZA_STRUMIENIA_MS,', 'if (!ws.ok) return rezygnuj(ws.powod);\n        return true;\n      }',
    'glosFunkcja.sposob = "po pobraniu całości";\n      var dane = await odp.blob();'].map((x) => gz.indexOf(x));
  assert.ok(kolejnosc.every((x) => x > 0), JSON.stringify(kolejnosc));
  assert.deepStrictEqual(kolejnosc, kolejnosc.slice().sort((a, b) => a - b));
  assert.match(gz, /czyAktualne: function \(\) \{ return moj === glosNr; \},/);
  assert.match(gz, /naOdtwarzacz: function \(x\) \{ if \(moj === glosNr\) glosOdtwarzacz = x; \},/);
  assert.match(gz, /naDzwiek: function \(\) \{ znacz\("dzwiek"\); \},/);
  assert.match(gz, /naKoniec: function \(\) \{ if \(moj === glosNr\) \{ glosOdtwarzacz = null; koniec\(\); \} \},/);
  assert.match(gz, /naUrwanie: function \(powod\) \{ glosFunkcja\.urwany = String\(powod\); diagGlosu\(\); \}/);
  assert.strictEqual((gz.match(/body: JSON\.stringify\(\{ tekst: tekst \}\)/g) || []).length, 1, 'jedno żądanie na nagranie, jak dotąd');
  assert.ok(!/Date\.now|new Date\(|performance|fetch\(|innerHTML/.test(STR), 'odtwarzacz bez własnego zegara, sieci i wstawiania treści');
  assert.ok(!/\bimport\b|\bexport\b/.test(STR.replace(/\/\/.*$/gm, '')));

  const g = { console }; vm.createContext(g); vm.runInContext(MJS, g);
  const diag = (gf) => g.BM_CZESLAW.diagnoza({ glosy: [], glosFunkcja: gf }).filter((x) => /^Funkcja głosu, ostatnia/.test(x))[0];
  assert.strictEqual(diag({ ms: 310, zrodlo: 'nowe', sposob: 'strumieniem' }), 'Funkcja głosu, ostatnia odpowiedź: 310 ms (nowe nagranie); odtwarzanie strumieniem');
  assert.strictEqual(diag({ ms: 90, zrodlo: 'plik', sposob: 'po pobraniu całości' }), 'Funkcja głosu, ostatnia odpowiedź: 90 ms (nagranie z pliku); odtwarzanie po pobraniu całości');
  assert.strictEqual(diag({ ms: 310, zrodlo: 'nowe', sposob: 'strumieniem', urwany: 'strumień urwany' }), 'Funkcja głosu, ostatnia odpowiedź: 310 ms (nowe nagranie); odtwarzanie strumieniem; strumień urwany: strumień urwany');
  assert.strictEqual(diag({ ms: 502, zrodlo: '' }), 'Funkcja głosu, ostatnia odpowiedź: 502 ms');
});
