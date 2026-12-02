// Blizna #464 (2.12.2026) — Dziś: karta pytania o kształt tras w Społeczności (MAPKI; baza trasy_pytanie, migracja 20261243, blizna-461).
//
// Decyzja Filipa 2.12 (tekst karty od 1.12 23:52 „na mapie”): „Pokazywać Twoje trasy na mapie w Społeczności? Start i meta są ukryte.”, duży „Tak, pokazuj”, mały „Nie teraz”; karta tylko,
// gdy trasy_pytanie() mówi pytac = true; brak funkcji albo błąd = karty nie ma, po cichu. Miejsce: POD „Treningiem na dziś”, nie nad nim. Jedno rpc
// przy wejściu, tylko dla kont z profilem publicznym (is_public dochodzi do tego samego zapytania o profil). Odpowiedź: trasy_pytanie_odpowiedz(p_tak);
// ok = true chowa kartę, błąd zostawia kartę i mówi jednym zdaniem, że się nie zapisało (kontrakt z opisu okna 2 do migracji 20261243).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { strona, MODUL, PROFIL } = require('./_dzis-nowy-strona.js');

const TEKST = 'Pokazywać Twoje trasy na mapie w Społeczności? Start i meta są ukryte.';
const BLAD = 'Nie udało się zapisać odpowiedzi. Zapytamy przy następnym otwarciu.';
/** Strona z profilem (domyślnie publicznym) i z odpowiedziami dwóch nowych funkcji; rpcs = każde wywołanie z argumentem. */
function zPytaniem(o = {}) {
  const publiczny = 'publiczny' in o ? o.publiczny : true;   // jawne undefined = profil bez pola is_public
  const { pyt ={ data: { pytac: true, powod: 'bez_odpowiedzi', ponownie_od: null }, error: null }, odp = { data: { ok: true, trasy_publiczne: true, pytac: false }, error: null } } = o;
  const s = strona(Object.assign({ profil: Object.assign({}, PROFIL, publiczny === undefined ? {} : { is_public: publiczny }) }, o.strona || {})), rpcs = [], stare = s.w.sb.rpc;
  s.pyt = pyt; s.odp = odp; s.rpcs = rpcs;
  s.w.sb.rpc = (n, arg) => {
    if (n !== 'trasy_pytanie' && n !== 'trasy_pytanie_odpowiedz') return stare(n, arg);
    rpcs.push([n, arg === undefined ? null : JSON.parse(JSON.stringify(arg))]);
    const w = n === 'trasy_pytanie' ? s.pyt : s.odp;
    return { then: (a, b) => (w instanceof Error ? Promise.reject(w) : Promise.resolve(typeof w === 'function' ? w(arg) : w)).then(a, b) };
  };
  return s;
}
const nazwy = (s) => s.rpcs.map((r) => r[0]);
const karta = (s) => s.kafel('trasy');
const przycisk = (s, co) => karta(s).querySelector('[data-dn="trasy-' + co + '"]');

test('(1) miejsce: pusta, ukryta sekcja zaraz POD „Treningiem na dziś”, nad Ulicą; bez szkieletu i bez „Wczytuję”', () => {
  const s = strona(); s.B.start();
  const h = s.korzen.innerHTML;
  assert.match(h, /<section class="dn-kafel" data-kafel="trening" aria-busy="true">[\s\S]*?<\/section><section class="dn-kafel dn-pyt" data-kafel="trasy" aria-labelledby="dn-pyt-e" hidden><\/section><section class="dn-kafel" data-kafel="ulica"/);
  assert.ok(h.indexOf('data-kafel="trasy"') > h.indexOf('data-kafel="trening"'), 'pod treningiem, nie nad nim');
});

test('(2) profil publiczny + pytac = true: JEDNO rpc trasy_pytanie bez argumentu, po profilu; karta z tekstem Filipa, duże „Tak, pokazuj”, małe „Nie teraz”', async () => {
  const s = zPytaniem(); s.B.start(); await s.doKonca();
  assert.deepEqual(s.rpcs, [['trasy_pytanie', null]]);
  assert.match(s.zapytania.find((z) => z.nazwa === 'athletes').opis, /select\("[^"]*,is_public"\)/, 'is_public z tego samego zapytania o profil');
  assert.equal(s.zapytania.filter((z) => z.nazwa === 'athletes').length, 1, 'profil dalej raz');
  const k = karta(s);
  assert.equal(k.hidden, false);
  /* od blizna-468: w nagłówku „Jak to działa ›” do polityki, zamiast linii 44 px podgląd mapy (statyczny obrazek, blizna-468 pilnuje pliku) */
  assert.equal(k.innerHTML, '<div class="dn-gora"><div><h2 class="dn-etykieta" id="dn-pyt-e">Twoje trasy</h2></div><a class="dn-link" href="privacy.html#trasy">Jak to działa ›</a></div>' +
    '<img class="dn-pyt-mapa" src="assets/ui/dzis/mapa/przyklad-390.webp" srcset="assets/ui/dzis/mapa/przyklad-390.webp 1x, assets/ui/dzis/mapa/przyklad-780.webp 2x" width="390" height="180" alt="Przykład: trasa na mapie, start i meta ukryte" loading="lazy" decoding="async">' +
    '<p class="dn-pyt-t">' + TEKST + '</p><button type="button" class="dn-glowny" data-dn="trasy-tak">Tak, pokazuj</button><button type="button" class="dn-cichy dn-pod" data-dn="trasy-nie">Nie teraz</button>' +
    '<p class="dn-pyt-blad" data-dn="trasy-blad" role="status" hidden></p>');
});

test('(3) bez profilu publicznego ZERO rpc; pytac różne od true, brak funkcji, błąd i wyjątek = karty nie ma, bez wpisu do client_errors', async () => {
  for (const p of [false, null, undefined, 'true', 1]) {
    const s = zPytaniem({ publiczny: p }); s.B.start(); await s.doKonca();
    assert.deepEqual(s.rpcs, [], 'is_public = ' + p); assert.notEqual(karta(s).hidden, false, 'is_public = ' + p);
  }
  const ZLE = [{ data: { pytac: false, powod: 'bez_zegarka' }, error: null }, { data: { pytac: 'true' }, error: null }, { data: null, error: null }, { data: [true], error: null },
    { data: null, error: { code: 'PGRST202', message: 'Could not find the function public.trasy_pytanie without parameters in the schema cache' }, status: 404 },
    { data: null, error: { message: 'TypeError: Failed to fetch' }, status: 0 }, new Error('sieć')];
  const wzor = zPytaniem({ pyt: ZLE[0] }); wzor.B.start(); await wzor.doKonca();
  for (const z of ZLE) {
    const s = zPytaniem({ pyt: z }); s.B.start(); await s.doKonca();
    assert.deepEqual(nazwy(s), ['trasy_pytanie']); assert.notEqual(karta(s).hidden, false, JSON.stringify(z));
    assert.equal(s.zgloszenia.length, wzor.zgloszenia.length, 'po cichu: ' + JSON.stringify(z).slice(0, 60));
  }
  const bezSieci = zPytaniem({ strona: { online: false } }); bezSieci.B.start(); await bezSieci.doKonca(); assert.deepEqual(bezSieci.rpcs, [], 'bez sieci nie pytamy');
});

test('(4) najwyżej raz na życie strony: kolejne wczytania nie pytają; karta z pytac = true wraca bez nowego rpc', async () => {
  const s = zPytaniem(); s.B.start(); await s.doKonca();
  s.B.wczytaj(true); await s.doKonca(); s.B.wczytaj(true); await s.doKonca();
  assert.deepEqual(nazwy(s), ['trasy_pytanie']); assert.equal(karta(s).hidden, false);
  for (const z of [{ data: { pytac: false }, error: null }, { data: null, error: { code: 'PGRST202', message: 'x' }, status: 404 }]) {
    const n = zPytaniem({ pyt: z }); n.B.start(); await n.doKonca(); n.pyt = { data: { pytac: true }, error: null };
    n.B.wczytaj(true); await n.doKonca();
    assert.deepEqual(nazwy(n), ['trasy_pytanie'], 'po „nie” i po błędzie w tej stronie już nie pytamy'); assert.notEqual(karta(n).hidden, false);
  }
});

test('(5) „Tak, pokazuj” i „Nie teraz”: trasy_pytanie_odpowiedz(p_tak) z dotknięcia; ok = true chowa kartę i nie wraca przy następnym wczytaniu', async () => {
  for (const [co, tak] of [['tak', true], ['nie', false]]) {
    const s = zPytaniem(); s.B.start(); await s.doKonca();
    s.dotknij('trasy-' + co); s.dotknij('trasy-' + co);   // podwójne dotknięcie w trakcie zapisu: jedno wysłanie
    await s.doKonca();
    assert.deepEqual(s.rpcs, [['trasy_pytanie', null], ['trasy_pytanie_odpowiedz', { p_tak: tak }]]);
    assert.equal(karta(s).hidden, true, co);
    s.B.wczytaj(true); await s.doKonca();
    assert.deepEqual(nazwy(s), ['trasy_pytanie', 'trasy_pytanie_odpowiedz'], 'po odpowiedzi w tej stronie bez pytania'); assert.equal(karta(s).hidden, true);
  }
});

test('(6) zapis się nie udał (błąd, sieć, odpowiedź bez ok): karta zostaje, jedno zdanie, przyciski znów czynne, można spróbować jeszcze raz', async () => {
  for (const zle of [{ data: { blad: 'konto' }, error: null }, { data: null, error: { message: 'TypeError: Failed to fetch' }, status: 0 }, new Error('sieć'), { data: { ok: false }, error: null }]) {
    const s = zPytaniem({ odp: zle }); s.B.start(); await s.doKonca();
    s.dotknij('trasy-tak');
    assert.equal(przycisk(s, 'tak').disabled, true, 'w trakcie zapisu wyłączone'); assert.equal(przycisk(s, 'nie').disabled, true);
    await s.doKonca();
    const b = karta(s).querySelector('[data-dn="trasy-blad"]');
    assert.equal(karta(s).hidden, false); assert.equal(b.hidden, false); assert.equal(b.textContent, BLAD);
    assert.equal(przycisk(s, 'tak').disabled, false); assert.equal(przycisk(s, 'nie').disabled, false);
    s.odp = { data: { ok: true, trasy_publiczne: true, pytac: false }, error: null }; s.dotknij('trasy-tak'); await s.doKonca();
    assert.deepEqual(nazwy(s), ['trasy_pytanie', 'trasy_pytanie_odpowiedz', 'trasy_pytanie_odpowiedz']); assert.equal(karta(s).hidden, true, 'druga próba się udała');
  }
});

test('(7) granice: tylko dwie nowe funkcje, odpowiedź wyłącznie z dotknięcia, bez pamięci przeglądarki; przyciski ≥ 44 px', () => {
  const kod = MODUL.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  assert.deepEqual((kod.match(/\.rpc\("trasy_[a-z_]+"/g) || []).sort(), ['.rpc("trasy_pytanie"', '.rpc("trasy_pytanie_odpowiedz"']);
  assert.match(kod, /else if \(co === "trasy-tak" \|\| co === "trasy-nie"\) trasyOdpowiedz\(co === "trasy-tak"\);/, 'odpowiedź tylko z dotknięcia');
  assert.doesNotMatch(kod.slice(kod.indexOf('var trasyPyt'), kod.indexOf('function trasyOdpowiedz') + 1600), /localStorage|sessionStorage|zglos\(/, 'bez pamięci przeglądarki i bez client_errors');
  assert.match(MODUL, /#dzis-nowy \.dn-glowny,#dzis-nowy \.dn-drugi\{[^}]*min-height:44px/); /* 48 → 44 od blizna-474 */ assert.match(MODUL, /#dzis-nowy \.dn-cichy\{min-height:44px/);
});
