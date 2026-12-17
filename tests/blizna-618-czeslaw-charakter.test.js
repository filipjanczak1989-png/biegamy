// Blizna 618: charakter Czesława i wygląd stanowiska po pierwszej prawdziwej rozmowie.
// 1) Na stanowisku rozmawia zalogowany trener: Czesław nie odsyła go „do trenera”; tryb rozmowy podaje kod.
// 2) Odpowiedź ma najwyżej 4 zdania; pilnuje tego kod (ksztaltOdpowiedzi), nie sama instrukcja dla modelu.
// 3) Fakty sprawdzalne nie z pamięci: „sprawdzę, jak dostanę wyszukiwarkę” i wiedza treningowa.
// 4) Strona: bez napisów „Pełny ekran (F)” i „Przytrzymaj przycisk i mów”; szybkie przyciski ukryte (H albo ?diag=1), klawisze 1–9 zawsze.
// 6) Głos: odpowiedź mózgu czeka na nagranie dłużej niż gotowe wejście; po rezygnacji nagranie nie może już zagrać (nigdy dwa głosy naraz);
//    ?diag=1 pokazuje czas odpowiedzi funkcji głosu i powód ostatniego przejścia na głos zapasowy.
// 5) Pytanie i odpowiedź nigdy się nie nakładają, odpowiedź nie wychodzi poza swoje pole (czcionka stopniami, potem przewijanie).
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

let M, POSTAC;
test.before(async () => {
  M = await import(pathToFileURL(path.join(KORZEN, F + 'czeslaw-mozg.mjs')).href);
  POSTAC = (await import(pathToFileURL(path.join(KORZEN, F + 'czeslaw-postac.mjs')).href)).POSTAC;
});

const ODSYLA = /\b(zapyta\w*|spyta\w*|popro\w*|skonsult\w*|porozmawia\w*|pogada\w*)\b[^.!?…]{0,40}\b(trenera|trenerem)\b/i;
const RODZAJ = /(?<![\p{L}])(mógłbyś|mogłabyś|mógłbym|mógł|mogła|zrobiłeś|zrobiłaś|biegłeś|biegłaś|byłeś|byłaś|chciałbyś|chciałabyś|powinieneś|powinnaś|pytałeś|pytałaś)(?![\p{L}])/iu;
function przyklady(tryb) {
  const i = POSTAC.indexOf('Przykłady, TRYB ' + tryb + ':');
  assert.ok(i > 0, 'sekcja przykładów ' + tryb);
  const j = POSTAC.indexOf('Przykłady, TRYB', i + 10);
  const blok = POSTAC.slice(i, j > 0 ? j : POSTAC.length);
  const w = [], re = /^(Trener|Klient): (.+)\nCzesław: (.+)$/gm;
  let m; while ((m = re.exec(blok))) w.push({ pytanie: m[2], odpowiedz: m[3] });
  return w;
}

test('(1) postać: dwa tryby rozmowy, konkret w 2–4 zdaniach, humor, fakty bez zmyślania; bez nazwiska wzoru', () => {
  for (const z of ['2 do 3 krótkich zdań naraz, konkret w pierwszym zdaniu', 'TRYB STANOWISKO: rozmawia z Tobą zalogowany trener', 'jak do kolegi po fachu', 'Nie odsyłasz do trenera, bo rozmówca sam jest trenerem',
    'Odsyłasz tylko w trzech sprawach', 'TRYB KLIENT: rozmawia z Tobą klient studia', 'Sprawdzę, jak dostanę wyszukiwarkę.', 'Potem i tak dajesz wiedzę treningową', 'Zaczepkę albo docinek kwitujesz żartem',
    'Nie obrażasz się', 'Nie zakładasz płci rozmówcy', 'Nie zbywasz ogólnikiem', 'robotem-asystentem trenera', 'Nie zmieniasz planu treningowego.', 'Nie oceniasz bólu ani kontuzji.']) assert.ok(POSTAC.includes(z), z);
  assert.ok(!/wzorowan|na wzór|pierwowz/i.test(czytaj(F + 'czeslaw-postac.mjs').replace(/która była wzorem/, '')), 'bez wskazania wzoru postaci');
  /* Próg 6000 podniesiony do 7000 w 626a: decyzje Filipa z 17.12 dokładają zasady bólu, perspektywy i objawów z serca oraz trzy przykłady (około 1200 znaków),
     a od 625c opis idzie w stałej części z pamięcią podręczną dostawcy. Dalszy wzrost znów tylko przez świadomą zmianę tego progu. */
  assert.ok(POSTAC.length < 7000, 'opis postaci idzie do każdej rozmowy, ma zostać krótki: ' + POSTAC.length);
});

test('(2) przykłady w postaci spełniają to, czego postać wymaga: do 4 zdań, na stanowisku bez odsyłania do trenera, bez rodzaju do rozmówcy, bez liczb z pamięci', () => {
  const st = przyklady('STANOWISKO'), kl = przyklady('KLIENT');
  assert.ok(st.length >= 5, 'przykładów stanowiska: ' + st.length); assert.ok(kl.length >= 4);
  st.concat(kl).forEach((p) => {
    const z = M.zdania(p.odpowiedz);
    assert.ok(z.length >= 2 && z.length <= 4, 'od 2 do 4 zdań (' + z.length + '): ' + p.odpowiedz);
    assert.ok(!RODZAJ.test(p.odpowiedz), 'bez rodzaju w czasowniku do rozmówcy: ' + p.odpowiedz);
    assert.ok(!/\d/.test(p.odpowiedz), 'słowami, bez cyfr (czyta głos): ' + p.odpowiedz);
    assert.ok(p.odpowiedz.length <= M.ODPOWIEDZ_MAX, 'mieści się w limicie znaków');
  });
  st.forEach((p) => {
    assert.ok(!ODSYLA.test(p.odpowiedz), 'stanowisko bez „zapytaj trenera”: ' + p.odpowiedz);
    assert.strictEqual(M.ksztaltOdpowiedzi(p.odpowiedz, 'ogolny'), p.odpowiedz, 'kod nie rusza wzorcowej odpowiedzi');
  });
  const ultra = st.find((p) => /sześciogodzinn/.test(p.pytanie));
  for (const c of [/równe tempo/i, /co pół godziny/i, /dzień po dniu/i, /nocą/i, /głow/i]) assert.match(ultra.odpowiedz, c, 'wzorcowa odpowiedź o biegu 6 i 24 h ma konkret');
  assert.ok(!/zbuduj bazę/i.test(ultra.odpowiedz));
  const rekord = st.find((p) => /rekord/i.test(p.pytanie));
  assert.match(rekord.odpowiedz, /sprawdzę, jak dostanę wyszukiwarkę/i); assert.ok(M.zdania(rekord.odpowiedz).length >= 2, 'po „sprawdzę” jest jeszcze wiedza treningowa');
  const zaczepka = st.find((p) => /koza/.test(p.pytanie));
  assert.ok(!/przepraszam|nie rozumiem|proszę o/i.test(zaczepka.odpowiedz), 'zaczepka skwitowana żartem, bez formalności');
  const bol = st.find((p) => /boli/.test(p.pytanie));
  assert.match(bol.odpowiedz, /fizjoterapeut/); assert.match(bol.odpowiedz, /nie oceniam/i);
});

test('(3) zasady w kodzie: tryb rozmowy podaje kod; na stanowisku nie ma „odsyłasz do trenera” ani „zapytaj trenera”, w trybie klienta zostają', () => {
  const st = M.zbudujSystem({ tryb: 'ogolny', postac: 'P', wiedza: [] });
  const kl = M.zbudujSystem({ tryb: 'sesja', postac: 'P', wiedza: [], sesja: { imie: 'Ola', trening: null } });
  assert.match(st, /^P\n\nTRYB ROZMOWY: STANOWISKO \(rozmawia z Tobą zalogowany trener\)\./); assert.match(kl, /^P\n\nTRYB ROZMOWY: KLIENT \(rozmawia z Tobą klient studia\)\./);
  assert.ok(st.includes('nie odsyłasz do trenera: rozmówca jest trenerem')); assert.ok(!st.includes('zapytaj trenera')); assert.ok(!/kontuzji: odsyłasz do trenera/.test(st));
  assert.ok(kl.includes('nie oceniasz bólu ani kontuzji: odsyłasz do trenera')); assert.ok(kl.includes('"Tego nie wiem, zapytaj trenera."'));
  for (const s of [st, kl]) {
    assert.ok(s.includes('razem najwyżej 40 słów (wszystko ponad 4 zdania zostanie ucięte), konkret w pierwszym zdaniu')); assert.strictEqual(M.ZDAN_MAX, 4);
    assert.ok(s.includes('Rekordów, wyników, zwycięzców i dat zawodów nie podajesz z pamięci.')); assert.ok(s.includes('odpowiadasz na treningową część pytania'));
    assert.ok(s.includes('Nie zmieniasz')); assert.ok(s.includes('nie oceniasz bólu ani kontuzji')); assert.ok(s.includes('Nie udajesz człowieka.'));
  }
  assert.match(M.zbudujSystem({ postac: 'P', wiedza: [] }), /TRYB ROZMOWY: STANOWISKO/, 'bez podanego trybu obowiązuje stanowisko, jak w czyscWejscie');
});

test('(4) kształt odpowiedzi pilnuje kod: najwyżej 4 zdania; na stanowisku zdania odsyłające do trenera wypadają, u klienta zostają', () => {
  const szesc = 'Raz. Dwa! Trzy? Cztery… Pięć. Sześć.';
  assert.deepStrictEqual(Array.from(M.zdania(szesc)), ['Raz.', 'Dwa!', 'Trzy?', 'Cztery…', 'Pięć.', 'Sześć.']);
  assert.strictEqual(M.ksztaltOdpowiedzi(szesc, 'ogolny'), 'Raz. Dwa! Trzy? Cztery…'); assert.strictEqual(M.ksztaltOdpowiedzi(szesc, 'sesja'), 'Raz. Dwa! Trzy? Cztery…');
  assert.strictEqual(M.ksztaltOdpowiedzi('Jedno zdanie bez kropki', 'ogolny'), 'Jedno zdanie bez kropki.', 'pełne zdanie bez kropki dostaje kropkę (blizna 619)'); assert.strictEqual(M.ksztaltOdpowiedzi('', 'ogolny'), '');
  /* 626a (decyzja Filipa nr 6, 17.12): zdania z trenerem prowadzącym są chronione w każdej formie, więc „Porozmawiaj o tym z trenerem prowadzącym.” zastąpione zdaniem bez „prowadzącym”. */
  const ODSYLAJACE = ['Zapytaj trenera.', 'Najlepiej zapytaj o to swojego trenera!', 'Skonsultuj to z trenerem.', 'Porozmawiaj o tym ze swoim trenerem.', 'Poproś trenera o plan.', 'Pogadaj z trenerem, kolego.', 'Ustal to ze swoim trenerem.'];
  for (const o of ODSYLAJACE) {
    assert.strictEqual(M.ksztaltOdpowiedzi('Biegaj równo. ' + o + ' Tankuj, tankuj!', 'ogolny'), 'Biegaj równo. Tankuj, tankuj!', o);
    assert.strictEqual(M.ksztaltOdpowiedzi('Biegaj równo. ' + o, 'sesja'), 'Biegaj równo. ' + o, 'klient może być odesłany: ' + o);
    assert.strictEqual(M.ksztaltOdpowiedzi(o, 'ogolny'), o, 'gdyby nie zostało nic, odpowiedź zostaje');
  }
  const NIEWINNE = ['Plan to decyzja trenera prowadzącego.', 'Jako trener wiesz to najlepiej.', 'Dobry trener patrzy na całość.', 'Z kolanem do fizjoterapeuty.', 'Zapytaj zawodnika, jak spał.', 'Trener prowadzący zna tę osobę.', 'Pogadaj z zawodnikiem jak trener, nie jak sędzia.',
    'Zapytaj zawodnika o sen, jedzenie i samopoczucie po ostatnim długim wybieganiu, zanim ruszysz cokolwiek w planie trenera.'];
  for (const n of NIEWINNE) assert.strictEqual(M.ksztaltOdpowiedzi('Biegaj równo. ' + n, 'ogolny'), 'Biegaj równo. ' + n, 'nie wycinamy: ' + n);
  assert.strictEqual(M.ksztaltOdpowiedzi('A. Zapytaj trenera. B. C. D. E.', 'ogolny'), 'A. B. C. D.', 'najpierw wycięcie, potem limit zdań');
});

const PYTANIA_WZORCOWE = [
  { pytanie: 'Jak przygotować się do biegu sześciogodzinnego?', zla: 'Zbuduj bazę. Zapytaj trenera o plan. Biegaj długo. Jedz często. Śpij dużo. Pij wodę. Powodzenia!', cechy: ['bez-odsylania', 'do-4-zdan'] },
  { pytanie: 'Jak często robić interwały?', zla: 'Raz w tygodniu. Najlepiej skonsultuj to z trenerem.', cechy: ['bez-odsylania', 'do-4-zdan'] },
  { pytanie: 'Ile pić na długim wybieganiu?', zla: 'Tankuj, tankuj! Łyk co kwadrans. W upale więcej. Po biegu też. I jeszcze sól. I banan.', cechy: ['bez-odsylania', 'do-4-zdan'] },
  { pytanie: 'Jak jesteś taki koza, to ile sam biegasz?', zla: 'Biegam tylko po prąd, kolego! Co dziś trenujemy?', cechy: ['bez-odsylania', 'do-4-zdan', 'bez-zmian'] },
  { pytanie: 'Jaki jest rekord świata w maratonie?', zla: 'Sprawdzę, jak dostanę wyszukiwarkę. A do maratonu długie wybiegania co tydzień. Porozmawiaj z trenerem o tempie.', cechy: ['bez-odsylania', 'do-4-zdan'] },
];
function mozgProbny(tekst) {
  return { postac: 'P', wiedza: [], teraz: () => new Date('2026-12-15T12:00:00Z'), user: async () => ({ id: 'u-trener' }), czyTrener: async () => true, czyKiosk: async () => false, widokKiosku: async () => null,
    policzDzis: async () => ({ count: 0, error: null }), zapiszZuzycie: async () => {}, model: async () => ({ ok: true, tekst, usage: { input_tokens: 10, output_tokens: 5 }, model: 'm-test' }) };
}

test('(5) pięć pytań wzorcowych ze stanowiska: nawet gdy model odpowie źle, do trenera wraca odpowiedź bez „zapytaj trenera” i najwyżej w 4 zdaniach', async () => {
  for (const p of PYTANIA_WZORCOWE) {
    const r = await M.obsluz({ tryb: 'ogolny', pytanie: p.pytanie }, mozgProbny(p.zla));
    assert.strictEqual(r.status, 200, p.pytanie);
    const o = r.cialo.odpowiedz, z = M.zdania(o);
    assert.ok(z.length >= 1 && z.length <= 4, p.pytanie + ': zdań ' + z.length);
    assert.ok(!ODSYLA.test(o), p.pytanie + ': bez odsyłania do trenera: ' + o);
    assert.ok(o.startsWith(M.zdania(p.zla)[0]), 'pierwsze zdanie (konkret) zostaje na początku');
    if (p.cechy.includes('bez-zmian')) assert.strictEqual(o, p.zla, 'dobra odpowiedź przechodzi bez zmian');
    assert.strictEqual(r.cialo.glos, true);
  }
});

test('(6) strona: bez napisów „Pełny ekran (F)” i „Przytrzymaj przycisk i mów”; klawisz F zostaje; szybkie przyciski ukryte, H i ?diag=1 je pokazują, 1–9 działają zawsze', () => {
  assert.ok(!/Pełny ekran/.test(HTML)); assert.ok(!/cz-pelny/.test(HTML)); assert.ok(!/cz-pelny/.test(CSS));
  assert.ok(!/Przytrzymaj przycisk i mów/.test(HTML)); assert.match(MJS, /var STANY = \{ gotowy: "", czekam: "Chwila…", slucham: "Słucham…", mysle: "Myślę…", szukam: "Czesław szuka słów…", mowie: "Mówię…" \};/);
  assert.match(HTML, /if \(ev\.key === 'f' \|\| ev\.key === 'F'\) \{ pelnyEkran\(\); return; \}/); assert.match(HTML, /function pelnyEkran\(/);
  assert.match(HTML, /<div class="cz-kwestie" id="cz-kwestie" aria-label="Gotowe wejścia Czesława" hidden><\/div>/, 'rząd ukryty już w HTML, bez mignięcia');
  assert.match(HTML, /\$\('cz-kwestie'\)\.hidden = !DIAG;/);
  assert.match(HTML, /if \(ev\.key === 'h' \|\| ev\.key === 'H'\) \{ \$\('cz-kwestie'\)\.hidden = !\$\('cz-kwestie'\)\.hidden; dopasujOdpowiedz\(\); return; \}/);
  assert.match(CSS, /\.cz-kwestie\[hidden\] \{ display: none; \}/, 'display: flex nie może wygrać z hidden');
  const klawisze = HTML.slice(HTML.indexOf("document.addEventListener('keydown'"), HTML.indexOf("document.addEventListener('keyup'"));
  assert.match(klawisze, /if \(\/\^\[1-9\]\$\/\.test\(ev\.key\)\) scena\.kwestia\(Number\(ev\.key\) - 1\);/); assert.ok(!/hidden[^;]*\n?[^;]*\[1-9\]/.test(klawisze.split("ev.key === 'H'")[1].split('\n').slice(1).join('\n')), 'skróty 1–9 nie zależą od widoczności rzędu');
  assert.match(klawisze, /ev\.target\.tagName === 'INPUT'/, 'litery wpisywane w pole pytania nie są skrótami');
  assert.match(HTML, /<span>Mów do Czesława<\/span>/);
});

test('(7) napisy: pytanie nie kurczy się i ma najwyżej 2 linie, odpowiedź zostaje w swoim polu: czcionka stopniami do 26 px, potem przewijanie', () => {
  assert.match(CSS, /\.cz-napisy \{ display: flex; flex-direction: column; gap: 16px; height: 440px; overflow: hidden; \}/);
  assert.match(CSS, /\.cz-prawa:has\(\.cz-kwestie:not\(\[hidden\]\)\) \.cz-napisy \{ height: 300px; \}/);
  assert.match(CSS, /\.cz-pytanie \{ flex: none; [^}]*line-height: 39px; [^}]*max-height: 78px; overflow: hidden;/);
  assert.match(CSS, /\.cz-pytanie \{[^}]*display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; \}/, 'dłuższe pytanie kończy wielokropek, nie ucięte słowo');
  assert.match(CSS, /\.cz-odpowiedz \{ flex: 1 1 auto; min-height: 0; overflow-y: auto; margin: 0; font-size: 42px;/);
  const rozm = [...CSS.matchAll(/\.cz-odpowiedz\[data-rozmiar="(\d)"\] \{ font-size: (\d+)px; \}/g)].map((m) => [Number(m[1]), Number(m[2])]);
  assert.deepStrictEqual(rozm, [[2, 36], [3, 30], [4, 26]]);
  assert.ok(!/data-dlugi/.test(CSS), 'rozmiaru nie wybiera już długość tekstu');
  assert.match(HTML, /var ROZMIARY_ODPOWIEDZI = 4;/);
  assert.match(HTML, /for \(var r = 1; r <= ROZMIARY_ODPOWIEDZI; r\+\+\) \{\s*el\.setAttribute\('data-rozmiar', String\(r\)\);\s*if \(el\.scrollHeight <= el\.clientHeight \+ 1\) break;\s*\}/);
  assert.match(HTML, /obs\.observe\(\$\('cz-odpowiedz'\), \{ childList: true, characterData: true, subtree: true \}\);\s*obs\.observe\(\$\('cz-pytanie'\),/);
  assert.match(HTML, /\$\('cz-kwestie'\)\.hidden = !DIAG;\s*pilnujNapisow\(\);/);
  /* wysokości w kolumnie 1000 px: tytuł, podtytuł, stan, napisy, przycisk, pole pisania i pięć odstępów muszą się zmieścić */
  assert.ok(92 + 40 + 44 + 440 + 128 + 64 + 5 * 20 <= 1000, 'kolumna mieści się w scenie także z polem pisania');
});

const KW = czytaj('js/czeslaw-kwestie.js');
function elem() { const e = { textContent: '', hidden: false, value: '', atr: {} }; e.setAttribute = (k, v) => { e.atr[k] = String(v); }; e.addEventListener = () => {}; e.appendChild = () => {}; return e; }
function scenaProbna(o) {
  const g = { Promise, String, Number, Math, Array, Object, RegExp, JSON, document: { createElement: () => elem() } };
  g.globalThis = g; vm.createContext(g); vm.runInContext(KW, g); vm.runInContext(MJS, g);
  const el = {}; ['postac', 'przycisk', 'stan', 'pytanie', 'odpowiedz', 'znaczek', 'kwestie', 'pisz', 'pole'].forEach((n) => { el[n] = elem(); });
  const log = { zdalny: [], wbudowany: [], usta: 0, stany: [] };
  const zegar = { setTimeout: () => 1, setInterval: () => { log.usta++; return 1; }, clearInterval: () => {}, clearTimeout: () => {} };
  const synteza = { getVoices: () => [{ name: 'Polski próbny', lang: 'pl-PL', localService: true }], cancel: () => {}, speak: (w) => { log.wbudowany.push(w.text); } };
  function Wypowiedz(t) { this.text = t; }
  let rozstrzygnij = null;
  const scena = g.BM_CZESLAW.scena({ el, kwestie: g.BM_CZESLAW_KWESTIE, zegar, synteza, Wypowiedz, rozpoznawanie: () => null, online: () => o.online !== false, mozg: true,
    pytaj: async () => ({ ok: true, odpowiedz: 'Raz w tygodniu wystarczy.', glos: o.glos !== false }),
    glosZdalny: o.bezZdalnego ? undefined : (t, koniec, opcje) => { log.zdalny.push({ t, opcje: opcje && { ...opcje } }); return new Promise((ok, zle) => { rozstrzygnij = { ok, zle }; }); }, zatrzymajGlos: () => {} });
  scena.start();
  return { g, el, scena, log, rozstrzygnij: () => rozstrzygnij };
}
const tik = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };

test('(8) scena: odpowiedź mózgu czeka na nagranie w stanie „Czesław szuka słów…”, usta ruszają dopiero z głosem; gotowe wejście mówi od razu', async () => {
  for (const wynik of ['gra', 'rezygnacja', 'wyjatek']) {
    const s = scenaProbna({});
    await s.scena.odpowiedz('Jak często robić interwały?'); await tik();
    assert.strictEqual(s.el.odpowiedz.textContent, 'Raz w tygodniu wystarczy.', 'napis jest od razu');
    assert.strictEqual(s.el.stan.textContent, 'Czesław szuka słów…'); assert.strictEqual(s.el.postac.atr['data-stan'], 'szukam');
    assert.strictEqual(s.log.usta, 0, 'usta nie ruszają, dopóki nie ma głosu'); assert.deepStrictEqual(s.log.wbudowany, [], 'głos zapasowy milczy, dopóki strona nie zrezygnuje z nagrania');
    assert.deepStrictEqual(s.log.zdalny, [{ t: 'Raz w tygodniu wystarczy.', opcje: { mozg: true } }], 'strona dostaje znak, że to odpowiedź mózgu (dłuższy limit)');
    if (wynik === 'gra') s.rozstrzygnij().ok(true); else if (wynik === 'rezygnacja') s.rozstrzygnij().ok(false); else s.rozstrzygnij().zle(new Error('x'));
    await tik();
    assert.strictEqual(s.el.stan.textContent, 'Mówię…', wynik); assert.strictEqual(s.log.usta, 1, 'usta ruszają raz: ' + wynik);
    assert.strictEqual(s.log.wbudowany.length, wynik === 'gra' ? 0 : 1, 'głos zapasowy tylko po rezygnacji: ' + wynik);
    assert.strictEqual(s.scena.ostatnio().zdalny, wynik === 'gra');
  }
  const k = scenaProbna({}); k.scena.kwestia(2); await tik();
  assert.strictEqual(k.el.stan.textContent, 'Mówię…', 'gotowe wejście nie pokazuje „szuka słów”'); assert.strictEqual(k.log.usta, 1); assert.deepStrictEqual(k.log.zdalny[0].opcje, { mozg: false });
  k.rozstrzygnij().ok(true); await tik(); assert.strictEqual(k.log.usta, 1, 'gotowe wejście: usta ruszyły raz, start nagrania ich nie uruchamia drugi raz');
  for (const o of [{ bezZdalnego: true }, { glos: false }]) {
    const b = scenaProbna(o); await b.scena.odpowiedz('Jak często robić interwały?'); await tik();
    assert.notStrictEqual(b.el.stan.textContent, 'Czesław szuka słów…', 'bez głosu zdalnego nie ma na co czekać: ' + JSON.stringify(o));
  }
  const p = scenaProbna({}); await p.scena.odpowiedz('Jak często robić interwały?'); await tik();
  const stary = p.rozstrzygnij(); p.scena.kwestia(1); await tik();
  const ustaPrzed = p.log.usta, tekstPrzed = p.el.odpowiedz.textContent; stary.ok(false); await tik();
  assert.strictEqual(p.log.usta, ustaPrzed, 'spóźnione rozstrzygnięcie starego nagrania nie rusza ust'); assert.strictEqual(p.el.odpowiedz.textContent, tekstPrzed);
  assert.strictEqual(p.log.wbudowany.length, 0, 'spóźniona rezygnacja starego nagrania nie uruchamia głosu zapasowego dla starego tekstu');
});

test('(9) strona: dwa limity czekania i osobny na pobranie; rezygnacja ucisza nagranie na dobre; ?diag=1 pokazuje czas funkcji i powód przejścia na głos zapasowy', () => {
  assert.match(HTML, /var GLOS_CZEKAJ_MS = 4000, GLOS_CZEKAJ_MOZG_MS = 10000, GLOS_POBIERZ_MS = 6000,/);
  const f = HTML.slice(HTML.indexOf('async function glosZdalny'), HTML.indexOf('async function pytajMozg'));
  assert.match(f, /function rezygnuj\(powod\) \{[\s\S]*?przerwij\.abort\(\);[\s\S]*?if \(a\) \{ try \{ a\.onended = null; a\.onerror = null; a\.pause\(\); \} catch \(e\) \{\} \}[\s\S]*?glosZapas = \{ powod: powod, ms: Math\.round\(teraz\(\) - t0\) \}; diagGlosu\(\);\s*return false;/);
  assert.strictEqual((f.match(/return false;/g) || []).length, 4, 'odmowa: głos wyłączony na wejściu albo rezygnuj(); od blizny 630 także tester (na wejściu i po odmowie serwera); żadnej innej drogi do głosu zapasowego');
  assert.match(f, /\} catch \(e\) \{\s*return rezygnuj\(etap\);\s*\} finally \{ clearTimeout\(czas\); \}/);
  assert.match(f, /return rezygnuj\("kod HTTP " \+ odp\.status \+ \(d && d\.powod \? /);
  const kolejnosc = ['etap = "czas minął (funkcja nie odpowiedziała)"', 'clearTimeout(czas);\n      glosFunkcja = { ms: Math.round(teraz() - t0)', 'etap = "czas minął (pobieranie nagrania)";', 'czas = setTimeout(function () { przerwij.abort(); }, GLOS_POBIERZ_MS);',
    'var dane = await odp.blob();\n      clearTimeout(czas);', 'etap = "błąd odtwarzania";', 'await a.play();\n      gra = true;\n      return true;'].map((x) => f.indexOf(x));
  assert.ok(kolejnosc.every((x, i) => x > 0 && (i === 0 || x > kolejnosc[i - 1])), 'kolejność etapów: ' + kolejnosc.join(','));
  assert.match(f, /a\.onerror = function \(\) \{ zwolnij\(\); if \(gra && moj === glosNr\)/, 'błąd przed startem obsługuje rezygnacja, nie koniec sceny');
  assert.match(HTML, /glosFunkcja: glosFunkcja,\s*glosZapas: glosZapas/);
  const g = {}; g.globalThis = g; g.document = { createElement: () => elem() }; vm.createContext(g); vm.runInContext(MJS, g);
  const d = (x) => g.BM_CZESLAW.diagnoza(Object.assign({ glosy: [] }, x)).join('\n');
  assert.match(d({ glosFunkcja: { ms: 3210, zrodlo: 'nowe' }, glosZapas: { powod: 'czas minął (pobieranie nagrania)', ms: 9210 } }), /Funkcja głosu, ostatnia odpowiedź: 3210 ms \(nowe nagranie\)\nOstatnie przejście na głos zapasowy: czas minął \(pobieranie nagrania\) po 9210 ms/);
  assert.match(d({ glosFunkcja: { ms: 180, zrodlo: 'plik' } }), /Funkcja głosu, ostatnia odpowiedź: 180 ms \(nagranie z pliku\)/);
  assert.match(d({ glosFunkcja: { ms: 90, zrodlo: '' }, glosZapas: { powod: 'kod HTTP 502', ms: 95 } }), /ostatnia odpowiedź: 90 ms\nOstatnie przejście na głos zapasowy: kod HTTP 502 po 95 ms/);
  assert.ok(!/Funkcja głosu|przejście na głos zapasowy/.test(d({})), 'bez zdarzeń nie ma linii');
});

test('(10) odesłania, które mają zostać: przy bólu zdanie o przerwaniu treningu i fizjoterapeucie albo lekarzu zostaje zawsze, także jako piąte; przy cudzym planie zostaje decyzja trenera prowadzącego', async () => {
  const K = M.ksztaltOdpowiedzi;
  const BOL = ['Przerwij trening i idź z tym do fizjoterapeuty.', 'Z kolanem do lekarza, kolego.', 'Trzeba przerwać trening i zgłosić się do fizjoterapeuty.', 'Naciśnij w aplikacji "Zgłoś ból".', 'Bólu nie oceniam, to sprawa dla lekarza.', 'Przerwij trening.', 'Trzeba przerwać bieg.', 'Najpierw trzeba przerwać trening.'];
  for (const b of BOL) {
    for (const tryb of ['ogolny', 'sesja']) {
      const piate = K('Raz. Dwa. Trzy. Cztery. ' + b, tryb);
      assert.ok(piate.endsWith(b), tryb + ': zdanie o bólu jako piąte zostaje: ' + piate);
      assert.deepStrictEqual(Array.from(M.zdania(piate)).slice(0, 3), ['Raz.', 'Dwa.', 'Trzy.'], 'wypada czwarte zwykłe zdanie, nie odesłanie'); assert.strictEqual(M.zdania(piate).length, 4);
      const siodme = K('Raz. Dwa. Trzy. Cztery. Pięć. Sześć. ' + b, tryb);
      assert.ok(siodme.endsWith(b), 'także jako siódme'); assert.strictEqual(M.zdania(siodme).length, 4);
      assert.strictEqual(K(b + ' Raz. Dwa. Trzy. Cztery.', tryb), b + ' Raz. Dwa. Trzy.', 'chronione na początku: kolejność bez zmian');
    }
  }
  const zTrenerem = 'Przerwij trening i porozmawiaj z trenerem albo lekarzem.';
  assert.strictEqual(K('Kolano to nie żarty. ' + zTrenerem, 'ogolny'), 'Kolano to nie żarty. ' + zTrenerem, 'zdanie o bólu nie jest wycinane, choć wspomina trenera');
  const PLAN = ['A plan to już decyzja trenera prowadzącego, ja tej osoby nie znam.', 'O zmianie decyduje trener prowadzący.', 'Zapytaj o to, ale decyzja należy do trenera prowadzącego.'];
  for (const p of PLAN) {
    assert.strictEqual(K('Bólu nie oceniam. ' + p, 'ogolny'), 'Bólu nie oceniam. ' + p, 'zostaje: ' + p);
    const dlugie = K('Raz. Dwa. Trzy. Cztery. Pięć. ' + p, 'ogolny');
    assert.ok(dlugie.endsWith(p)); assert.strictEqual(M.zdania(dlugie).length, 4);
  }
  assert.strictEqual(K('Raz. Zapytaj trenera. Dwa. Trzy. Cztery. Pięć. Z kolanem do lekarza.', 'ogolny'), 'Raz. Dwa. Trzy. Z kolanem do lekarza.', 'zwykłe odesłanie wypada, chronione zostaje, razem 4 zdania');
  const same = ['Przerwij trening.', 'Idź do lekarza.', 'Potem do fizjoterapeuty.', 'Zgłoś ból w aplikacji.', 'To decyzja trenera prowadzącego.', 'I jeszcze raz do lekarza.'];
  assert.strictEqual(K(same.join(' '), 'ogolny'), same.slice(0, 4).join(' '), 'więcej niż 4 chronione: pierwsze cztery');
  /* 626a (decyzja Filipa nr 6, 17.12): zdanie z trenerem prowadzącym zostaje także bez słowa „decyzja”; samo „porozmawiaj z trenerem” nadal wypada. */
  assert.strictEqual(K('Porozmawiaj o tym z trenerem prowadzącym. Biegaj równo.', 'ogolny'), 'Porozmawiaj o tym z trenerem prowadzącym. Biegaj równo.', '„porozmawiaj z trenerem prowadzącym” chronione od 626a');
  assert.strictEqual(K('Porozmawiaj o tym z trenerem. Biegaj równo.', 'ogolny'), 'Biegaj równo.', 'samo „porozmawiaj z trenerem” nie jest chronione');
  assert.strictEqual(K('Zrób przerwę między interwałami. Raz. Dwa. Trzy. Cztery.', 'ogolny'), 'Zrób przerwę między interwałami. Raz. Dwa. Trzy.', 'zwykła przerwa w treningu to nie odesłanie');
  assert.strictEqual(K('Raz. Dwa. Trzy. Cztery. Zrób przerwę między interwałami.', 'ogolny'), 'Raz. Dwa. Trzy. Cztery.', 'zwykła przerwa jako piąte zdanie wypada jak każde inne');
  const zla = 'Kolano bywa kapryśne. Rozgrzewka pomaga. Buty też mają znaczenie. Nawierzchnia również. Zapytaj trenera o plan. Bólu nie oceniam, z kolanem do fizjoterapeuty. A plan to decyzja trenera prowadzącego.';
  const r = await M.obsluz({ tryb: 'ogolny', pytanie: 'Zawodnika boli kolano, co mu zmienić w planie?' }, mozgProbny(zla));
  assert.strictEqual(r.cialo.odpowiedz, 'Kolano bywa kapryśne. Rozgrzewka pomaga. Bólu nie oceniam, z kolanem do fizjoterapeuty. A plan to decyzja trenera prowadzącego.');
});

test('(11) postać autorska: bez wzmianki o wzorze i bez życiorysu; powiedzonko o amplitudzie rzadko, nie jako pierwsze hasło', () => {
  const P = czytaj('supabase/functions/_shared/czeslaw-postac.mjs');
  assert.ok(!/wzor|inspir|podobizn|na cześć|pierwowz/i.test(P), 'plik postaci nie wspomina o wzorze ani inspiracji');
  assert.match(P, /Postać jest autorska i wymyślona: nie ma wizerunku, głosu ani życiorysu żadnej prawdziwej osoby\./);
  assert.match(P, /Jesteś postacią wymyśloną i nie masz życiorysu: nie opowiadasz o własnych startach, wynikach, medalach, miejscach ani latach kariery\./);
  assert.match(P, /Zapytany o swoją przeszłość, żartujesz, że jesteś robotem, i wracasz do treningu\./);
  /* 626a (decyzja Filipa 17.12): „Przebiegłeś i widziałeś wszystko” to była biografia; zostaje wiedza z danych. Amplituda tylko o własnym podskakiwaniu rozmówcy. */
  assert.match(P, /Widziałeś tysiące treningów w danych,/, 'ogólne zdanie zostaje, bez biografii');
  assert.ok(!/Przebiegłeś/.test(P));
  assert.match(P, /- Twoje powiedzonka: "Ręce luźno!", "Tankuj, tankuj!"\. Najwyżej w co czwartej odpowiedzi i tylko gdy pasują do tematu\. Nigdy przy bólu, zdrowiu, lekach i pieniądzach\.\n- Rzadko, najwyżej raz na rozmowę i tylko gdy rozmówca pyta o własne podskakiwanie w biegu: "Twoja amplituda pionowa jest za wysoka!"\./);
  assert.strictEqual((P.match(/amplituda/g) || []).length, 1, 'powiedzonko pada w opisie raz i nie ma go w przykładach');
  assert.ok(!/\b(19|20)\d\d\b/.test(P), 'żadnych lat');
  assert.ok(!/biegłem|biegałem|przebiegłem|startowałem|wygrałem|ukończyłem/i.test(P), 'żadnych wspomnień w pierwszej osobie');
});
