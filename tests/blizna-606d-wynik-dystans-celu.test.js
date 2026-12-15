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

test('ekran „przebiegnij na czas" jest tylko za linkiem „Nie mam wyniku", bez dystansu celu', () => {
  assert.ok(!/_genPokazZadanie/.test(HTML), 'stara funkcja zadania nie istnieje');
  assert.ok(!/Przebiegnij najpierw dziesiątkę/.test(HTML));
  const i = HTML.indexOf('function _genNieMamWyniku()');
  assert.ok(i > 0);
  const blok = HTML.slice(i, HTML.indexOf('window._genNieMamWyniku =', i));
  assert.ok(blok.indexOf('Przebiegnij na czas 5 km albo 10 km, równym, mocnym tempem, wpisz wynik i ułożymy plan.') > -1);
  assert.ok(!/_genDystans\b[^;]*(etykieta|km)/.test(blok.replace(/dystans: _genDystans \|\| null/, '')), 'tekst nie zależy od dystansu celu (maraton)');
  assert.ok(/Wróć/.test(blok) && /_genWrocDoFormularza\(\)/.test(blok));
  assert.ok(/id="gen-fb-brak" onclick="_genNieMamWyniku\(\)"/.test(HTML) && />Nie mam wyniku</.test(HTML));
});

test('telemetria: nie_mam_wyniku w szczegoly, zgodnie z constraintem (odmowa + kod)', () => {
  const i = HTML.indexOf('function _genNieMamWyniku()');
  const blok = HTML.slice(i, HTML.indexOf('const box =', i));
  assert.ok(/from\('generator_proby'\)\.insert/.test(blok));
  assert.ok(/wynik: 'odmowa', kod_odmowy: 'BRAK_POZIOMU'/.test(blok));
  assert.ok(/sciezka: 'nie_mam_wyniku'/.test(blok));
  assert.ok(/catch \(e\) \{\}/.test(blok), 'fire and forget');
  assert.ok(/kod_spojny[\s\S]*?wynik = 'odmowa' and kod_odmowy is not null/.test(
    fs.readFileSync(path.join(__dirname, '..', 'supabase', 'migrations', '20260818_generator_proby.sql'), 'utf8')));
});

test('link „Nie mam wyniku" widoczny tylko przy braku danych, chowany resetem (nie w trybie Popraw kotwicę)', () => {
  assert.ok(/id="gen-fb-brak"[^>]*display:none/.test(HTML));
  const f = funkcja('genUlozPlan');
  assert.ok(/getElementById\('gen-fb-brak'\);[^;]*fbBrak2\.style\.display = 'block'/.test(f));
  const i = HTML.indexOf('function _genFbReset()');
  assert.ok(/gen-fb-brak'\); if \(fbBrak\) fbBrak\.style\.display = 'none'/.test(HTML.slice(i, HTML.indexOf('\n}\n', i))));
  const p = HTML.indexOf('function genPoprawKotwice()');
  assert.ok(!/gen-fb-brak/.test(HTML.slice(p, HTML.indexOf('window.genPoprawKotwice', p))));
});

test('brak dystansu lub czasu w kroku 4 = zwykły komunikat pola (oba tryby)', () => {
  const f = funkcja('genUlozPlan');
  const i = f.indexOf('if (!_genFbDystans || !czasS) {');
  assert.ok(i > 0);
  const blok = f.slice(i, f.indexOf('if (!(km > 0))', i));
  assert.ok(/_genFbBlad\(/.test(blok), 'komunikat w polu');
  assert.ok(/Wybierz dystans, na którym zrobiłeś ten wynik/.test(blok));
  assert.ok(/Podaj czas z tego dystansu/.test(blok));
  assert.ok(!/_genFbTrybPoprawka/.test(blok), 'jeden komunikat, bez rozgałęzienia na tryb');
  assert.ok(/return;/.test(blok));
});

test('otwarcie kroku 4 podstawia dystans celu i zaznacza jego pigułkę', () => {
  const f = funkcja('genUlozPlan');
  const i = f.indexOf("if (!_genFbDystans && _genDystans && window.GeneratorPlanu.DYSTANSE[_genDystans])");
  assert.ok(i > 0, 'domyślny dystans wyniku');
  const blok = f.slice(i, i + 500);
  assert.ok(/_genFbDystans = _genDystans;/.test(blok));
  assert.ok(/#gen-fb-dystans \.type-pill/.test(blok) && /toggle\('on'/.test(blok));
  const otwarcie = f.indexOf("fb2.style.display = 'block'");
  assert.ok(i < otwarcie, 'podstawienie przed pokazaniem kroku');
});

test('kliknięta pigułka działa jak dotąd, a reset zeruje zmienną razem z pigułkami', () => {
  assert.ok(/function genSelFbDystans\(btn, klucz\) \{\s*_genFbDystans = klucz;/.test(HTML));
  const i = HTML.indexOf('function _genFbReset()');
  const blok = HTML.slice(i, HTML.indexOf('\n}\n', i));
  assert.ok(/fb\.querySelectorAll\('\.type-pill'\)\.forEach\(b => b\.classList\.remove\('on'\)\);\s*_genFbDystans = null;/.test(blok));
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
