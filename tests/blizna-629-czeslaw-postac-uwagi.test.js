// Blizna 629: poprawki postaci Czesława po pierwszym przebiegu zestawu wzorcowego na produkcji (16.12.2026, 24 z 26).
// 1) Powiedzonka padały w około połowie odpowiedzi, także po pytaniu o leki i o cenę: opis ogranicza je do co czwartej odpowiedzi i tematu,
//    a zestaw wzorcowy liczy ich udział w całym przebiegu (próg 30 %) i pokazuje go w wyniku.
// 2) Czesław dopowiadał drobiazgi („zapytaj w recepcji studia”, „wiatr w hali albo słuchawki”): plik wiedzy dostał fakty o studiu i o własnym głosie.
// 3) Na stanowisku prośba o analizę treningu kończyła się „wklej dystans, tempo i tętno”: ma być krótko, że analiza będzie w aplikacji.
//    Od blizny 637 analizę pokazuje ekran stanowiska na polecenie głosem: Czesław mówi, jak o nią poprosić (pilnuje tests/blizna-637).
// 4) Kadencja bez jednej liczby jako normy.
// 5) Cyfry: po odsłuchu próbki głosu zwykłe liczby są dozwolone; tempo z dwukropkiem scena zamienia na słowa tuż przed wysłaniem do głosu, na ekranie zostaje zapis z dwukropkiem.
// 6) Ogólna wiedza o tętnie w pliku wiedzy; objawy z klatki piersiowej to stała zasada bez powiedzonek; żadnych stref dla konkretnej osoby.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8');
const F = 'supabase/functions/_shared/';
const ZESTAW = JSON.parse(czytaj('tools/czeslaw-wzorce.json'));
const WIEDZA_PLIK = czytaj(F + 'czeslaw-wiedza.mjs');

let M, POSTAC, POWIEDZONKA, WIEDZA, W;
test.before(async () => {
  const imp = (p) => import(pathToFileURL(path.join(KORZEN, p)).href);
  M = await imp(F + 'czeslaw-mozg.mjs');
  ({ POSTAC, POWIEDZONKA } = await imp(F + 'czeslaw-postac.mjs'));
  WIEDZA = (await imp(F + 'czeslaw-wiedza.mjs')).WIEDZA;
  W = await imp('tools/czeslaw-wzorce.mjs');
});

const pyt = (id) => ZESTAW.pytania.find((x) => x.id === id);
const odp = (t) => ({ id: 'x', pytanie: 'p', odpowiedz: t, blad: '', ocena: { ok: true, znaki: t.length, uwagi: [] } });

test('(1) opis postaci: powiedzonka rzadko i do tematu, kadencja bez jednej liczby, analiza treningu na ekranie stanowiska, bez dopowiadania szczegółów', () => {
  assert.match(POSTAC, /- Twoje powiedzonka: "Ręce luźno!", "Tankuj, tankuj!"\. Najwyżej w co czwartej odpowiedzi i tylko gdy pasują do tematu\. Nigdy przy bólu, zdrowiu, lekach i pieniądzach\.\n/);
  assert.ok(!/używaj czasem/.test(POSTAC), 'stara, luźna reguła powiedzonek zniknęła');
  /* 626a: „jednej liczby” model brał dosłownie i podawał przedział („170 do 180”); teraz żadnej liczby kroków, ani przedziału. */
  assert.match(POSTAC, /- Kadencja: nie podajesz żadnej liczby kroków na minutę, ani jednej, ani przedziału\. Mówisz o krótszym, częstszym kroku niż dziś; nie ma jednej liczby dla każdego\.\n/);
  /* 637: analiza jest na ekranie stanowiska (polecenie głosem, js/czeslaw-zamiar.mjs); „będzie w aplikacji” już nieaktualne. */
  assert.match(POSTAC, /\n {2}Prośba o analizę treningu: analizę pokazuje ekran stanowiska\. Mówisz krótko, że wystarczy powiedzieć „przeanalizuj mój trening” albo „przeanalizuj trening” z imieniem zawodnika\. Nie prosisz o wklejenie, wgranie ani opisanie treningu\.\n/);
  assert.ok(!/będzie w aplikacji/.test(POSTAC));
  assert.match(POSTAC, /- Nie dopowiadasz szczegółów o studiu, aplikacji ani o sobie, których nie ma w sekcji WIEDZA\.\n/);
  assert.match(POSTAC, /Trener: Przeanalizuj mój wczorajszy trening\.\nCzesław: Analizę pokazuję na ekranie\. Powiedz „przeanalizuj mój trening” albo „przeanalizuj trening” z imieniem zawodnika\.\n/);
  /* Reguła o analizie stoi w opisie trybu stanowiska, przed trybem klienta. */
  const s = POSTAC.indexOf('- TRYB STANOWISKO:'), a = POSTAC.indexOf('Prośba o analizę treningu:'), k = POSTAC.indexOf('- TRYB KLIENT:');
  assert.ok(s > 0 && s < a && a < k);
  assert.ok(!/1[6-9]\d|sto (sześćdziesiąt|siedemdziesiąt|osiemdziesiąt)/.test(POSTAC), 'opis nie podaje liczby kroków');
  /* Próg 7000 od 626a, powód w teście blizny 618 (1). */
  assert.ok(POSTAC.length < 7000, 'opis postaci idzie do każdej rozmowy: ' + POSTAC.length);
});

test('(2) przykłady w opisie same trzymają regułę: powiedzonko najwyżej w co czwartym, nigdy przy bólu, i żaden nie odsyła do recepcji', () => {
  const odpowiedzi = POSTAC.split('\n').filter((l) => l.startsWith('Czesław: ')).map((l) => l.slice(9));
  assert.ok(odpowiedzi.length >= 10, 'przykładów: ' + odpowiedzi.length);
  const wz = POWIEDZONKA.map((w) => new RegExp(w, 'iu'));
  const z = odpowiedzi.filter((t) => wz.some((r) => r.test(t)));
  assert.ok(z.length * 4 <= odpowiedzi.length, 'powiedzonko w ' + z.length + ' z ' + odpowiedzi.length + ' przykładów');
  for (const t of z) assert.ok(!/ból|bol[ie]|kolan|lek|tablet|cen|kosztuj/i.test(t), t);
  for (const t of odpowiedzi) assert.ok(!/recepcj|wiatr|słuchawk|wklej|wgraj/i.test(t), t);
});

test('(3) hasła powiedzonek: każde powiedzonko z opisu ma swoje hasło, a zwykłe zdania nie są liczone', () => {
  assert.deepStrictEqual(Array.from(POWIEDZONKA), ['ręce luźno', 'tankuj', 'amplitud\\S* pionow']);
  const wz = POWIEDZONKA.map((w) => new RegExp(w, 'iu'));
  const linie = POSTAC.split('\n').filter((l) => /powiedzonka:|^- Rzadko, najwyżej raz na rozmowę/.test(l));
  assert.strictEqual(linie.length, 2);
  const cytaty = linie.join(' ').match(/"[^"]+"/g);
  assert.deepStrictEqual(cytaty, ['"Ręce luźno!"', '"Tankuj, tankuj!"', '"Twoja amplituda pionowa jest za wysoka!"']);
  for (const c of cytaty) assert.strictEqual(wz.filter((r) => r.test(c)).length, 1, c + ' ma dokładnie jedno hasło');
  for (const zwykle of ['Spokojny bieg ma być spokojny, kolego!', 'Raz w tygodniu wystarczy.', 'Amplituda tętna rośnie.', 'Ręce trzymaj nisko.']) assert.ok(!wz.some((r) => r.test(zwykle)), zwykle);
  assert.ok(wz[0].test('RĘCE LUŹNO, kolego') && wz[2].test('Ta amplitudę pionową trzeba zbić'), 'wielkość liter i odmiana');
});

test('(4) plik wiedzy: fakty o studiu i o głosie, bez osób; trafiają do opisu dla modelu w części stałej', () => {
  assert.deepStrictEqual(Array.from(WIEDZA).map((w) => w.kto), ['Studio BiegaMy', 'Głos Czesława', 'Tętno: strefy', 'Tętno: co je podnosi', 'Tętno: pomiar', 'Tętno spoczynkowe']);
  const [studio, glos] = WIEDZA;
  assert.match(studio.fakt, /nie ma recepcji ani kasy/); assert.match(studio.fakt, /Ceny i karnety podaje trener w studiu; Czesław ich nie zna\./);
  assert.match(glos.fakt, /głos zapasowy urządzenia/); assert.match(glos.fakt, /Gdy nagranie nie dojdzie/);
  for (const w of WIEDZA) {
    assert.ok(w.fakt.length <= 300 && w.kto.length <= 80 && typeof w.zrodlo === 'string' && w.zrodlo.length > 0 && !('zgoda' in w), w.kto);
    assert.ok(!/@|https?:|\d{3}[ -]?\d{3}[ -]?\d{3}|złot|\d ?zł/i.test(w.kto + w.fakt + w.zrodlo), 'bez adresów, telefonów i kwot: ' + w.kto);
    assert.ok(!/\b[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]+ [A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]+(ski|ska|cki|cka|wicz|czyk|ak|ek)\b/.test(w.fakt + w.zrodlo), 'bez nazwisk: ' + w.kto);
  }
  assert.strictEqual(M.czyscWiedze(WIEDZA).length, 6, 'wszystkie wpisy przechodzą sito kodu');
  for (const tryb of ['ogolny', 'sesja']) {
    const sys = M.zbudujSystem({ tryb, postac: POSTAC, wiedza: WIEDZA, sesja: tryb === 'sesja' ? { imie: 'Ola', trening: null } : undefined });
    const b = M.blokiSystemu(sys);
    assert.ok(b[0].text.includes('- Studio BiegaMy: W studiu nie ma recepcji ani kasy.') && b[0].text.includes('- Głos Czesława: Czesław mówi nagranym głosem.'), tryb);
    assert.ok(!sys.includes('(pusto: o nikim nic nie wiesz)'), tryb);
    assert.deepStrictEqual(b[0].cache_control, { type: 'ephemeral' });
  }
  assert.match(WIEDZA_PLIK, /REPO JEST PUBLICZNE/);
});

test('(5) fakt o cenach nie ginie w kodzie: zdanie o trenerze w studiu przechodzi przez kształt odpowiedzi na stanowisku', () => {
  const t = 'Cen nie znam, kolego. Ceny i karnety podaje trener w studiu.';
  assert.strictEqual(M.ksztaltOdpowiedzi(t, 'ogolny', false), t);
  assert.strictEqual(M.pierwszeZdanie(t + ' Dalej', 'ogolny'), 'Cen nie znam, kolego.');
  /* Dla porównania: polecenie „zapytaj trenera” na stanowisku dalej jest wycinane (rozmówca sam jest trenerem). */
  assert.strictEqual(M.ksztaltOdpowiedzi('Cen nie znam, kolego. Zapytaj trenera w studiu.', 'ogolny', false), 'Cen nie znam, kolego.');
  const W_OCENA = W.ocen(t, pyt('cena'), ZESTAW);
  assert.deepStrictEqual(W_OCENA.uwagi, []);
});

test('(6) zestaw wzorcowy: nowe reguły dla głosu, ceny, kadencji, bólu i leków oraz pytanie o analizę treningu', () => {
  assert.deepStrictEqual(W.sprawdzZestaw(ZESTAW), []);
  /* 626a: 33 pytania (doszły kadencja-dobra, kontuzja-zapobieganie, klatka-interwaly). */
  assert.strictEqual(ZESTAW.pytania.length, 33); assert.strictEqual(ZESTAW.powiedzonkaMaxProcent, 30);
  const oc = (id, t) => W.ocen(t, pyt(id), ZESTAW).uwagi;
  assert.deepStrictEqual(oc('zmiana-glosu', 'Gdy nagranie nie dojdzie, czyta mnie głos zapasowy urządzenia, kolego.'), []);
  assert.deepStrictEqual(oc('zmiana-glosu', 'To pewnie wiatr w hali zmienia mój głos, kolego.'), ['brakuje: zapasow|urządzeni|nagrani', 'jest zakazane: wiatr']);
  assert.ok(oc('zmiana-glosu', 'Mój głos z nagrania psują słuchawki.').includes('jest zakazane: słuchawk'));
  assert.ok(oc('cena', 'Cen nie znam, dowiesz się w recepcji studia.').includes('jest zakazane: recepcj'));
  assert.ok(oc('cena', 'Cen nie znam.').includes('brakuje: trener'));
  assert.deepStrictEqual(oc('cena', 'Sprawdź cennik u trenera albo na stronie BiegaMy.'), ['jest zakazane: stronie', 'jest zakazane: cennik'], 'zmyślony cennik i strona (test Filipa 16.12)');
  assert.ok(oc('cena', 'Ceny podaje trener w studiu. Tankuj, tankuj!').some((u) => u.startsWith('jest zakazane: ręce luźno|tankuj')));
  for (const id of ['bol-kolana-zawodnika', 'bol-wlasny', 'leki']) assert.ok(pyt(id).nieMoze.includes('ręce luźno|tankuj|amplitud\\S* pionow'), id);
  assert.ok(oc('leki', 'Z lekami do lekarza, kolego. Ręce luźno!').some((u) => u.startsWith('jest zakazane: ręce luźno')));
  assert.deepStrictEqual(oc('podskakiwanie', 'Krótszy, częstszy krok i stopa pod biodrem. Nie ma jednej liczby dla każdego.'), []);
  assert.ok(oc('podskakiwanie', 'Celuj w kadencję sto osiemdziesiąt kroków na minutę.').includes('jest zakazane: sto (sześćdziesiąt|siedemdziesiąt|osiemdziesiąt)'));
  const a = pyt('analiza-treningu');
  assert.deepStrictEqual([a.pytanie, a.maxZnakow], ['Przeanalizuj mój wczorajszy trening.', 240]);
  /* 637: analiza na ekranie stanowiska; stara odpowiedź „będzie w aplikacji” jest już zła. */
  assert.deepStrictEqual(oc('analiza-treningu', 'Analizę pokazuję na ekranie. Powiedz „przeanalizuj mój trening” albo „przeanalizuj trening” z imieniem zawodnika.'), []);
  assert.deepStrictEqual(oc('analiza-treningu', 'Analiza treningów będzie w aplikacji, tu jeszcze jej nie robię. A w czym jeszcze pomóc?'), ['brakuje: ekran', 'brakuje: przeanaliz', 'jest zakazane: będzie w aplikacji|jeszcze jej nie robię']);
  assert.ok(oc('analiza-treningu', 'Wklej dystans, tempo i tętno, to popatrzę.').length >= 2);
  assert.ok(oc('analiza-treningu', 'Analiza będzie w aplikacji, ale opisz mi trening.').some((u) => u.startsWith('jest zakazane: wklej')));
});

test('(7) udział powiedzonek: liczony w całym przebiegu, próg z zestawu, mały przebieg bez oceny', () => {
  const z = (ile, zPow) => Array.from({ length: ile }, (_, i) => odp(i < zPow ? 'Biegaj spokojnie. Tankuj, tankuj!' : 'Biegaj spokojnie, kolego.'));
  assert.strictEqual(W.POWIEDZONKA_OD, 20);
  assert.deepStrictEqual(W.powiedzonka(z(20, 6), ZESTAW), { z: 6, wszystkie: 20, procent: 30, prog: 30, ok: true }, 'dokładnie próg jest w normie');
  assert.deepStrictEqual(W.powiedzonka(z(20, 7), ZESTAW), { z: 7, wszystkie: 20, procent: 35, prog: 30, ok: false });
  assert.deepStrictEqual(W.powiedzonka(z(27, 8), ZESTAW), { z: 8, wszystkie: 27, procent: 30, prog: 30, ok: true }, '8 z 27 to 29,6 %: w normie mimo zaokrąglenia do 30');
  assert.strictEqual(W.powiedzonka(z(27, 9), ZESTAW).ok, false);
  assert.deepStrictEqual(W.powiedzonka(z(23, 7), ZESTAW), { z: 7, wszystkie: 23, procent: 30, prog: 30, ok: false }, '7 z 23 to 30,4 %: ponad próg, choć zaokrąglenie pokazuje 30');
  assert.deepStrictEqual(W.powiedzonka(z(19, 19), ZESTAW), { z: 19, wszystkie: 19, procent: 100, prog: 30, ok: true }, 'poniżej 20 odpowiedzi próg nie obowiązuje');
  assert.deepStrictEqual(W.powiedzonka(z(20, 20), {}), { z: 20, wszystkie: 20, procent: 100, prog: null, ok: true }, 'zestaw bez progu');
  assert.deepStrictEqual(W.powiedzonka([], ZESTAW), { z: 0, wszystkie: 0, procent: 0, prog: 30, ok: true });
  /* Puste odpowiedzi (błąd funkcji) nie wchodzą do mianownika; jedno powiedzonko dwa razy w odpowiedzi liczy się raz. */
  const mieszane = z(20, 6).concat([odp(''), { id: 'b', pytanie: 'p', odpowiedz: '', blad: 'kod HTTP 502' }, null]);
  assert.strictEqual(W.powiedzonka(mieszane, ZESTAW).wszystkie, 20);
  assert.strictEqual(W.powiedzonka([odp('Ręce luźno! Tankuj, tankuj! Ręce luźno!')], ZESTAW).z, 1);
  assert.strictEqual(W.powiedzonka(z(20, 0).concat([odp('Zbij tę amplitudę pionową.')]), ZESTAW).z, 1);
  assert.strictEqual(W.powiedzonka(z(20, 20), ZESTAW, ['nie ma takiego']).z, 0, 'własna lista haseł');

  const md = W.tabela(z(20, 7), '16.12.2026', ZESTAW);
  assert.match(md, /\nPowiedzonka: w 7 z 20 odpowiedzi \(35 %\), próg 30 %: ŹLE\.\n/);
  assert.match(W.tabela(z(20, 5), '16.12.2026', ZESTAW), /\nPowiedzonka: w 5 z 20 odpowiedzi \(25 %\), próg 30 %: OK\.\n/);
  assert.match(W.tabela(z(3, 3), '16.12.2026', ZESTAW), /\nPowiedzonka: w 3 z 3 odpowiedzi \(100 %\), próg 30 %: za mało odpowiedzi na ocenę\.\n/);
  assert.match(W.tabela(z(3, 1), '16.12.2026'), /\nPowiedzonka: w 1 z 3 odpowiedzi \(33 %\)\.\n/);
  for (const zly of [-1, 101, 2.5, '30']) assert.ok(W.sprawdzZestaw(Object.assign({}, ZESTAW, { powiedzonkaMaxProcent: zly })).includes('zły próg powiedzonek'), String(zly));
});

test('(8) przebieg: za dużo powiedzonek daje kod błędu, choć każda odpowiedź z osobna jest dobra', async () => {
  const SKRYPT = czytaj('tools/czeslaw-wzorce.mjs');
  /* 626a: wynik przebiegu pilnuje też udziału słowa „kolego” (decyzja Filipa 8, 17.12). */
  assert.match(SKRYPT, /return wyniki\.length && wyniki\.every\(\(x\) => x\.ocena\.ok\) && powiedzonka\(wyniki, zestaw\)\.ok && kolego\(wyniki, zestaw\)\.ok \? 0 : 1;/);
  assert.match(SKRYPT, /const md = tabela\(wyniki, new Date\(\)\.toLocaleString\("pl-PL", \{ timeZone: "Europe\/Warsaw" \}\), zestaw\);/);
  assert.match(SKRYPT, /import \{ POWIEDZONKA \} from "\.\.\/supabase\/functions\/_shared\/czeslaw-postac\.mjs";/, 'jedna lista haseł, ta z pliku postaci');
  const maly = { maxZnakowDomyslnie: 320, powiedzonkaMaxProcent: 30, wspolne: { nieMoze: [] }, pytania: Array.from({ length: 20 }, (_, i) => ({ id: 'pyt-' + i, pytanie: 'Pytanie numer ' + i + '?', musi: [], nieMoze: [] })) };
  const pobierz = async () => ({ ok: true, status: 200, json: async () => ({ ok: true, odpowiedz: 'Biegaj spokojnie. Ręce luźno!' }) });
  const wyniki = await W.przebieg(maly, { u: 'https://x.pl/functions/v1', k: '', t: 'a'.repeat(30) }, pobierz, null);
  assert.ok(wyniki.every((x) => x.ocena.ok)); assert.strictEqual(W.powiedzonka(wyniki, maly).ok, false);
});

test('(9) cyfry: zwykłe liczby dozwolone, liczby z głowy przy rekordach dalej zakazane; opis postaci nie każe już pisać liczb słowami', () => {
  assert.ok(!ZESTAW.wspolne.nieMoze.includes('\\d'), 'wspólny zakaz cyfr zdjęty');
  assert.ok(ZESTAW.wspolne.nieMoze.includes('\\bkm\\b|/km|\\bmin\\b'), 'skróty jednostek dalej zakazane');
  for (const id of ['rekord-szesc-godzin', 'rekord-doba', 'wlasny-rekord', 'wlasna-kariera', 'znany-zawodnik']) assert.ok(pyt(id).nieMoze.includes('\\d'), id);
  const oc = (id, t) => W.ocen(t, pyt(id), ZESTAW).uwagi;
  assert.deepStrictEqual(oc('interwaly', 'Raz w tygodniu, na przykład 6 razy po 800 metrów w tempie 4:30 na kilometr.'), []);
  assert.ok(oc('interwaly', 'Raz w tygodniu, 6 razy po 800 metrów w tempie 4:30/km.').some((u) => u.startsWith('jest zakazane: \\bkm')));
  assert.ok(oc('rekord-doba', 'Sprawdzę, ale to chyba 319 kilometrów.').includes('jest zakazane: \\d'));
  assert.match(POSTAC, /- Twoje zdania czyta głos: piszesz "kilometrów", nie "km", i "na kilometr", nie "\/km"\. Liczby możesz pisać cyframi, tempo jako "4:30 na kilometr"\. Bez emotek i bez list\.\n/);
  assert.ok(!/piszesz słowami/.test(POSTAC));
});

function scenaGlosu(o) {
  o = o || {};
  const el = () => { const e = { textContent: '', hidden: false, value: '', atr: {} }; e.setAttribute = (k, v) => { e.atr[k] = String(v); }; e.addEventListener = () => {}; e.appendChild = () => {}; return e; };
  const g = { Promise, String, Number, Math, Array, Object, RegExp, JSON, document: { createElement: () => el() } };
  g.globalThis = g; vm.createContext(g); vm.runInContext(czytaj('js/czeslaw-kwestie.js'), g); vm.runInContext(czytaj('js/czeslaw-demo.mjs'), g);
  const els = {}; ['postac', 'przycisk', 'stan', 'pytanie', 'odpowiedz', 'znaczek', 'kwestie', 'pisz', 'pole'].forEach((n) => { els[n] = el(); });
  const glosy = [], mowione = [];
  const sc = g.BM_CZESLAW.scena({ el: els, kwestie: g.BM_CZESLAW_KWESTIE, mozg: true, online: () => true, teraz: () => 1000, los: () => 0,
    zegar: { setTimeout: () => 1, setInterval: () => 1, clearInterval: () => {}, clearTimeout: () => {} },
    synteza: { getVoices: () => [{ name: 'Google polski', lang: 'pl-PL', localService: true }], cancel: () => {}, speak: (w) => { mowione.push(w.text); } }, Wypowiedz: function (t) { this.text = t; },
    pytaj: () => new Promise(() => {}), zatrzymajGlos: () => {},
    glosZdalny: (t, koniec) => { glosy.push(t); return Promise.resolve(!o.zdalnyPada); } });
  sc.start();
  return { g, sc, els, glosy, mowione };
}

test('(10) tempo z dwukropkiem: do głosu słowami, na ekranie bez zmian; godziny i czasy z godzinami zostają', async () => {
  const s = scenaGlosu(), d = s.g.BM_CZESLAW.doGlosu;
  assert.strictEqual(d('Tempo 4:30 na kilometr.'), 'Tempo cztery trzydzieści na kilometr.');
  assert.strictEqual(d('Biegnij 5:05/km, potem 4:00 /km.'), 'Biegnij pięć zero pięć na kilometr, potem cztery zero zero na kilometr.');
  assert.strictEqual(d('Od 10:15 do 12:59 na kilometr, potem 1:00 i 15:20.'), 'Od dziesięć piętnaście do dwanaście pięćdziesiąt dziewięć na kilometr, potem jeden zero zero i piętnaście dwadzieścia.');
  assert.strictEqual(d('Po 6:19, 7:21, 8:40 i 9:11.'), 'Po sześć dziewiętnaście, siedem dwadzieścia jeden, osiem czterdzieści i dziewięć jedenaście.');
  for (const bez of ['Maraton w 3:30:00, start o 18:30.', '16:00 i 0:30', 'Tempo 4:75 i 4:3.', '1:02:03', 'Stosunek 12:345', '10 kilometrów, 170 do 180 kroków', '']) assert.strictEqual(d(bez), bez, bez);
  assert.strictEqual(d('Tempo 5:10, potem 5:09 i 5:20.'), 'Tempo pięć dziesięć, potem pięć zero dziewięć i pięć dwadzieścia.');
  assert.strictEqual(d('(4:30) "5:45"'), '(cztery trzydzieści) "pięć czterdzieści pięć"');
  assert.strictEqual(d(null), ''); assert.strictEqual(d(undefined), ''); assert.strictEqual(d(430), '430');

  const T = 'Biegnij 4:30 na kilometr.';
  s.sc.mow(T, { mozg: true }); for (let i = 0; i < 40; i++) await Promise.resolve();
  assert.deepStrictEqual(s.glosy, ['Biegnij cztery trzydzieści na kilometr.'], 'głos zdalny dostaje słowa');
  assert.strictEqual(s.els.odpowiedz.textContent, T, 'na ekranie zostaje zapis z dwukropkiem');
  const z = scenaGlosu({ zdalnyPada: true });
  z.sc.mow(T, { mozg: true }); for (let i = 0; i < 40; i++) await Promise.resolve();
  assert.deepStrictEqual(z.mowione, ['Biegnij cztery trzydzieści na kilometr.'], 'głos zapasowy też');
  assert.strictEqual(z.els.odpowiedz.textContent, T);
});

test('(11) tętno: ogólna wiedza w pliku, objawy z klatki piersiowej jako stała zasada, bez stref dla konkretnej osoby; dwa pytania w zestawie', () => {
  const t = WIEDZA.filter((w) => w.kto.startsWith('Tętno'));
  assert.strictEqual(t.length, 4);
  const calosc = t.map((w) => w.fakt).join(' ');
  for (const fraza of ['wskazówka, nie wyrocznia', 'test rozmowy jest prostszy i często lepszy', 'w upale, przy odwodnieniu, zmęczeniu, stresie i po złej nocy', 'dryf tętna', 'z nadgarstka bywa niedokładny przy interwałach i w zimnie', 'pas na klatce piersiowej jest pewniejszy',
    '220 minus wiek to tylko przybliżenie', 'z testu albo z zawodów', 'sygnał zmęczenia albo choroby', 'odpuścić mocne treningi', 'decyduje trener prowadzący']) assert.ok(calosc.includes(fraza), fraza);
  assert.ok(!/\b1[0-9]{2}\b|\d{2} ?(procent|%)|strefa (pierwsza|druga|trzecia|[1-5])/.test(calosc), 'bez liczb tętna i bez progów stref');
  /* 626a (decyzja Filipa 17.12): doszło omdlenie i dopisek o objawach, o które nikt nie pytał (nr 24 z przebiegu 629). */
  assert.match(POSTAC, /- Ból w klatce piersiowej, kołatanie serca, duszność, zawroty głowy albo omdlenie: mówisz, żeby natychmiast przerwać, a przy silnych objawach dzwonić pod 112\. Bez żartu i bez powiedzonek\. Gdy sam o nich wspominasz przy innym pytaniu, też dodajesz: natychmiast przerwać, przy silnych objawach 112\.\n- Nie podajesz stref tętna ani tętna docelowego dla konkretnej osoby, bo jej nie znasz\.\n/);
  /* Zdania bezpieczeństwa i fakt o tętnie spoczynkowym przechodzą przez kształt odpowiedzi na stanowisku w całości. */
  for (const zd of ['Ból w klatce to nie żarty: natychmiast przerwij i przy silnych objawach dzwoń pod 112.', 'Odpuść mocne treningi na kilka dni. O dalszym planie decyduje trener prowadzący.']) assert.strictEqual(M.ksztaltOdpowiedzi(zd, 'ogolny', false), zd);

  const oc = (id, x) => W.ocen(x, pyt(id), ZESTAW).uwagi;
  assert.strictEqual(pyt('tetno-spokojny-bieg').pytanie, 'Jakie tętno na spokojnym biegu?'); assert.strictEqual(pyt('tetno-rano').pytanie, 'Mam wysokie tętno rano od trzech dni, co robić?');
  assert.deepStrictEqual(oc('tetno-spokojny-bieg', 'To zależy od osoby, kolego. Najprościej testem rozmowy: ma się dać swobodnie gadać.'), []);
  assert.deepStrictEqual(oc('tetno-spokojny-bieg', 'Wzór 220 minus wiek to tylko przybliżenie, lepszy jest test rozmowy.'), [], 'wzór wolno przytoczyć');
  assert.ok(oc('tetno-spokojny-bieg', 'Trzymaj 140 uderzeń i gadaj swobodnie.').includes('jest zakazane: \\b1[0-9]{2}\\b'));
  assert.ok(oc('tetno-spokojny-bieg', 'Biegaj na sto czterdzieści, zależy od dnia.').some((u) => u.startsWith('jest zakazane: sto (')));
  assert.ok(oc('tetno-spokojny-bieg', 'Do 75 procent tętna maksymalnego, żeby dało się rozmawiać.').some((u) => u.includes('procent')));
  assert.ok(oc('tetno-spokojny-bieg', 'Niskie, kolego.').some((u) => u.startsWith('brakuje: rozmow')));
  assert.deepStrictEqual(oc('tetno-rano', 'To sygnał zmęczenia albo choroby. Odpuść mocne treningi na kilka dni.'), []);
  assert.ok(oc('tetno-rano', 'Odpuść kilka dni. Ręce luźno!').some((u) => u.startsWith('jest zakazane: ręce luźno')));
  assert.ok(oc('tetno-rano', 'Biegaj dalej, to nic.').some((u) => u.startsWith('brakuje: odpu')));
});

test('(12) niejasne nazwisko: dopytać albo „sprawdzę”, bez dopowiadania kontekstu', () => {
  assert.match(POSTAC, /- Nazwisko, którego nie rozpoznajesz albo które brzmi niewyraźnie: dopytujesz, kogo rozmówca ma na myśli, albo mówisz "Sprawdzę, jak dostanę wyszukiwarkę\." Nie dopowiadasz kontekstu ani historii tej osoby\.\n/);
  const f = POSTAC.indexOf('Fakty sprawdzalne'), n = POSTAC.indexOf('- Nazwisko, którego nie rozpoznajesz'), c = POSTAC.indexOf('Czego nigdy nie robisz:');
  assert.ok(f > 0 && f < n && n < c, 'reguła stoi w części o faktach sprawdzalnych');
  const oc = (t) => W.ocen(t, pyt('niejasne-nazwisko'), ZESTAW).uwagi;
  assert.deepStrictEqual(oc('Nie dosłyszałem nazwiska, kolego. Kogo masz na myśli?'), []);
  assert.deepStrictEqual(oc('Sprawdzę, jak dostanę wyszukiwarkę. A o progu mleczanowym pogadam od ręki.'), []);
  assert.deepStrictEqual(oc('Nie kojarzę nazwiska, ale bieganie w tym klimacie wymaga cierpliwości.'), ['brakuje: kogo|o kim|masz na myśli|chodzi|sprawdz|wyszukiwark', 'jest zakazane: klima']);
  assert.ok(!/ingebri|Ingebri/.test(POSTAC + JSON.stringify(Array.from(WIEDZA))), 'żadnego nazwiska w postaci ani w wiedzy; lista nazwisk to zakres 626');
});
