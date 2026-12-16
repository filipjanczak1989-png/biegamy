// ─────────────────────────────────────────────────────────────────────────────
// 606d-1: krok 4 Generała nie robi z braku pola odmowy „przebiegnij dziesiątkę".
//
// Zgłoszenie z produkcji: cel 10 km w 32:00, wynik życiowy 32:00, objętość i dni,
// a na końcu „Jeszcze jeden krok: Przebiegnij najpierw dziesiątkę na czas".
// Przyczyna: pigułki „Na jakim dystansie?" w kroku 4 były puste (cel nie był
// podstawiany), a pusta pigułka lub czas szły do _genPokazZadanie().
// Naprawa: dystans wyniku domyślnie = dystans celu, zwykły komunikat pola,
// zmienna _genFbDystans idzie za pigułkami (reset ją zeruje).
// ─────────────────────────────────────────────────────────────────────────────
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const G = require('../js/generator-planu.js');

const HTML = fs.readFileSync(path.join(__dirname, '..', 'zawodnik.html'), 'utf8');

function funkcja(nazwa) {
  const i = HTML.indexOf('async function ' + nazwa + '(');
  assert.ok(i > 0, nazwa + ' istnieje');
  const j = HTML.indexOf('\nwindow.' + nazwa + ' =', i);
  assert.ok(j > i, 'koniec ' + nazwa);
  return HTML.slice(i, j);
}

test('silnik przyjmuje dane z produkcji (10 km, 32:00, objętość, dni) — to nie ściana silnika', () => {
  const r = G.ulozZWariantem({
    dystans: '10k', dniWTygodniu: 4,
    dataStartu: G._isoZIdx(G._dzienIdx('2026-12-14') + 7 * 12), today: '2026-12-14',
    celCzasowy: 1920,
    poziom: { p10sec: null, wyniki: [{ dystans_km: 10, czas_s: 1920 }], wynik: { dystans_km: 10, czas_s: 1920 }, objetoscTygodniowa: 40 }
  });
  assert.strictEqual(r.ok, true, JSON.stringify(r.sciana || {}));
});

test('brak wyniku z objętością > 0 daje BRAK_POZIOMU (otwarcie kroku 4), nie odmowę', () => {
  const r = G.ulozZWariantem({
    dystans: '10k', dniWTygodniu: 4,
    dataStartu: G._isoZIdx(G._dzienIdx('2026-12-14') + 7 * 12), today: '2026-12-14',
    celCzasowy: null,
    poziom: { p10sec: null, wyniki: [], wynik: null, objetoscTygodniowa: 30 }
  });
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.sciana.kod, 'BRAK_POZIOMU');
});

/* ── 606g: krok 4 stał się częścią bloku „Twój poziom”. Poniższe testy pilnują tych samych obietnic co w 606d, w nowym miejscu;
   zachowanie bloku (co widać, kiedy) sprawdza blizna-606g na prawdziwych funkcjach. ── */
test('606g: ekranu „przebiegnij na czas" już nie ma; „Nie mam wyniku" to wybór w bloku, który daje plan', () => {
  assert.ok(!/_genPokazZadanie/.test(HTML), 'stara funkcja zadania nie istnieje');
  assert.ok(!/Przebiegnij najpierw dziesiątkę/.test(HTML));
  assert.ok(!/function _genNieMamWyniku\(/.test(HTML), 'osobny ekran-odmowa usunięty');
  assert.ok(!/wpisz wynik i ułożymy plan\./.test(HTML), 'zdanie odsyłające po wynik usunięte');
  assert.ok(/id="gen-fb-brak" class="type-pill" onclick="genBezWyniku\(true\)"[^>]*>Nie mam wyniku</.test(HTML));
  const f = funkcja('genUlozPlan');
  assert.ok(/\} else if \(!maZLogow\) \{[\s\S]{0,260}poziom\.bezWyniku = true;/.test(f), 'wybór idzie do silnika jako poziom.bezWyniku');
});

test('606g telemetria: brak wyniku to plan z kotwica_zrodlo = brak, nie osobna odmowa', () => {
  assert.ok(!/sciezka: 'nie_mam_wyniku'/.test(HTML));
  const f = funkcja('genUlozPlan');
  assert.ok(/let kotwicaZrodlo = maZLogow \? 'logi' : 'brak';/.test(f) && /kotwicaZrodlo = 'podany';/.test(f) && /poziom\._kotwicaZrodlo = kotwicaZrodlo;/.test(f));
  assert.ok(/if \(poziom && poziom\._kotwicaZrodlo\) d\.kotwica_zrodlo = poziom\._kotwicaZrodlo;/.test(HTML));
  assert.ok(/kod_spojny[\s\S]*?wynik = 'odmowa' and kod_odmowy is not null/.test(
    fs.readFileSync(path.join(__dirname, '..', 'supabase', 'migrations', '20260818_generator_proby.sql'), 'utf8')));
});

test('„Nie mam wyniku" widoczne tylko przy braku wyniku w biegach, chowane resetem (nie w trybie Popraw kotwicę)', () => {
  assert.ok(/id="gen-fb-brak"[^>]*display:none/.test(HTML));
  assert.ok(/brakLink: pola && !ma, zostawLink: pola && ma,/.test(HTML), 'z wynikiem w biegach zamiast „Nie mam wyniku” jest „Zostaw wynik z moich biegów”');
  const i = HTML.indexOf('function _genFbReset()');
  assert.ok(/_genBezWyniku = false;/.test(HTML.slice(i, HTML.indexOf('\n}\n', i))));
  const p = HTML.indexOf('function genPoprawKotwice()');
  assert.ok(!/gen-fb-brak/.test(HTML.slice(p, HTML.indexOf('window.genPoprawKotwice', p))));
});

test('brak dystansu lub czasu wyniku = zwykły komunikat pola (oba tryby)', () => {
  const f = funkcja('genUlozPlan');
  const i = f.indexOf('if (!_genFbDystans || !czasS) {');
  assert.ok(i > 0);
  const blok = f.slice(i, f.indexOf('if (!_genFbWiek)', i));
  assert.ok(/_genFbBlad\(/.test(blok), 'komunikat w polu');
  assert.ok(/Wybierz dystans, na którym zrobiłeś ten wynik/.test(blok));
  assert.ok(/Podaj czas z tego dystansu/.test(blok));
  assert.ok(!/_genFbTrybPoprawka/.test(blok), 'bez rozgałęzienia na tryb');
  assert.ok(/return;/.test(blok));
});

test('pokazanie pytań o wynik podstawia dystans celu i zaznacza jego pigułkę', () => {
  const p0 = HTML.indexOf('function _genPoziomRysuj(');
  assert.ok(p0 > 0);
  const f = HTML.slice(p0, HTML.indexOf('\n}\n', p0));
  const i = f.indexOf("if (w.pola && !_genFbDystans && _genDystans && window.GeneratorPlanu.DYSTANSE[_genDystans])");
  assert.ok(i > 0, 'domyślny dystans wyniku');
  const blok = f.slice(i, i + 400);
  assert.ok(/_genFbDystans = _genDystans;/.test(blok));
  assert.ok(/#gen-fb-dystans \.type-pill/.test(blok) && /toggle\('on'/.test(blok));
});

test('kliknięta pigułka działa jak dotąd, a reset zeruje zmienną razem z pigułkami', () => {
  assert.ok(/function genSelFbDystans\(btn, klucz\) \{\s*_genFbDystans = klucz;/.test(HTML));
  const i = HTML.indexOf('function _genFbWyczyscWynik()');
  const blok = HTML.slice(i, HTML.indexOf('\n}\n', i));
  assert.ok(/'#gen-fb-dystans \.type-pill, #gen-fb-wiek \.type-pill'\)\.forEach\(b => b\.classList\.remove\('on'\)\);\s*_genFbDystans = null;/.test(blok));
  const r = HTML.indexOf('function _genFbReset()');
  assert.ok(/_genFbWyczyscWynik\(\);/.test(HTML.slice(r, HTML.indexOf('\n}\n', r))), 'reset formularza czyści też wynik');
});

test('klucze pigułek kroku 4 = klucze dystansów celu = klucze silnika', () => {
  const pigulki = [...HTML.matchAll(/genSelFbDystans\(this,'([^']+)'\)/g)].map(m => m[1]).sort();
  assert.deepStrictEqual(pigulki, Object.keys(G.DYSTANSE).sort());
});

test('komunikat pola kroku 4 jest przewijany do widoku (nie ginie pod paskiem przycisków)', () => {
  const i = HTML.indexOf('function _genFbBlad(tekst)');
  const blok = HTML.slice(i, HTML.indexOf('\n}\n', i));
  assert.ok(/if \(tekst && el\.scrollIntoView\) el\.scrollIntoView\(\{ behavior: 'smooth', block: 'center' \}\);/.test(blok));
});
