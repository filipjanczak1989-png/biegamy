// ─────────────────────────────────────────────────────────────────────────────
// 606d-2a (blizna 606e): silnik Generała: zapas w tempach według wieku wyniku
// i ściany niezależne od człowieka sprawdzane częściowo (scianyWczesne).
//
// Decyzja Filipa 15.12.2026: zapas 0 / 1,5 / 3 / 5 % (do miesiąca / do 3 mies. /
// do pół roku / do roku); „ponad rok” = zapas 5 % (bieg kontrolny w kolejnej paczce).
// !! Formularz jeszcze niczego nie przekazuje: bez `wiek` i `data` silnik liczy jak dotąd.
// ─────────────────────────────────────────────────────────────────────────────
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const G = require('../js/generator-planu.js');

const TODAY = '2026-12-15';
const idx = G._dzienIdx;
const zaDni = n => G._isoZIdx(idx(TODAY) + n);
const za = n => zaDni(n * 7);

function we(o) {
  return Object.assign({
    dystans: '10k', dniWTygodniu: 4, dataStartu: za(16), today: TODAY, celCzasowy: null,
    poziom: { p10sec: null, wyniki: [{ dystans_km: 10, czas_s: 2400 }], wynik: null, objetoscTygodniowa: 40 }
  }, o);
}
function zWynikiem(wynik, o) {
  const w = we(o || {});
  w.poziom = Object.assign({}, w.poziom, { wyniki: [wynik] });
  return w;
}

test('zapas według wieku: 0 / 1,5 / 3 / 5 / 5 %', () => {
  assert.deepStrictEqual(G.ZAPAS_WIEK, { miesiac: 0, '3m': 0.015, '6m': 0.03, rok: 0.05, ponad: 0.05 });
  assert.strictEqual(G._zapasZWieku('miesiac'), 0);
  assert.strictEqual(G._zapasZWieku('3m'), 0.015);
  assert.strictEqual(G._zapasZWieku('6m'), 0.03);
  assert.strictEqual(G._zapasZWieku('rok'), 0.05);
  assert.strictEqual(G._zapasZWieku('ponad'), 0.05);
  assert.strictEqual(G._zapasZWieku(null), 0);
  assert.strictEqual(G._zapasZWieku('cokolwiek'), 0);
});

test('wiek z daty biegu: granice 31 / 92 / 183 / 365 dni, przyszłość = miesiąc, zły zapis = null', async (t) => {
  const wiek = n => G._wiekWyniku({ data: zaDni(-n) }, TODAY);
  const tab = [[0, 'miesiac'], [31, 'miesiac'], [32, '3m'], [92, '3m'], [93, '6m'], [183, '6m'], [184, 'rok'], [365, 'rok'], [366, 'ponad'], [900, 'ponad']];
  for (const [n, oczek] of tab) await t.test(n + ' dni → ' + oczek, () => assert.strictEqual(wiek(n), oczek));
  assert.strictEqual(G._wiekWyniku({ data: zaDni(5) }, TODAY), 'miesiac');
  assert.strictEqual(G._wiekWyniku({ data: 'wczoraj' }, TODAY), null);
  assert.strictEqual(G._wiekWyniku({}, TODAY), null);
  assert.strictEqual(G._wiekWyniku({ data: zaDni(-10) }, 'zle'), null);
});

test('wiek podany przez zawodnika ma pierwszeństwo przed datą', () => {
  assert.strictEqual(G._wiekWyniku({ wiek: 'rok', data: zaDni(-3) }, TODAY), 'rok');
  assert.strictEqual(G._wiekWyniku({ wiek: 'nieznany', data: zaDni(-3) }, TODAY), 'miesiac');
});

test('bez wieku i bez daty plan jest taki sam jak z wiekiem „miesiac” (zapas 0, zachowanie sprzed 606e)', () => {
  const a = G.uloz(we({}));
  const b = G.uloz(zWynikiem({ dystans_km: 10, czas_s: 2400, wiek: 'miesiac' }));
  assert.strictEqual(a.ok, true);
  assert.deepStrictEqual(Object.assign({}, a, { meta: Object.assign({}, a.meta, { kotwica_wiek: 'miesiac' }) }), b);
  assert.strictEqual(a.meta.zapas_proc, 0);
  assert.strictEqual(a.meta.kotwica_wiek, null);
});

test('starszy wynik = wolniejsze tempa, rosnąco z wiekiem; zapas liczony od formy', async (t) => {
  const baza = G.uloz(we({}));
  let poprzednie = baza.meta.p10sec;
  for (const [wiek, proc] of [['3m', 1.5], ['6m', 3], ['rok', 5], ['ponad', 5]]) {
    await t.test(wiek, () => {
      const r = G.uloz(zWynikiem({ dystans_km: 10, czas_s: 2400, wiek: wiek }));
      assert.strictEqual(r.ok, true);
      assert.strictEqual(r.meta.zapas_proc, proc);
      assert.strictEqual(r.meta.kotwica_wiek, wiek);
      const iloraz = r.meta.p10sec / baza.meta.p10sec;
      assert.ok(Math.abs(iloraz - (1 + proc / 100)) < 0.003, 'iloraz ' + iloraz);
      assert.ok(r.meta.p10sec >= poprzednie, 'tempo nie przyspiesza ze starzeniem wyniku');
      poprzednie = r.meta.p10sec;
      assert.notStrictEqual(r.meta.tempa.E, baza.meta.tempa.E, 'tempo E zwolniło');
    });
  }
});

test('data z logów daje wiek bez pytania: ten sam wynik sprzed 5 miesięcy liczy się z zapasem 3 %', () => {
  const r = G.uloz(zWynikiem({ dystans_km: 10, czas_s: 2400, data: zaDni(-150) }));
  assert.strictEqual(r.meta.kotwica_wiek, '6m');
  assert.strictEqual(r.meta.zapas_proc, 3);
});

test('zdanie o zapasie tylko gdy zapas > 0 i tempa idą z wyniku; z celu tempa bez zapasu i bez zdania', () => {
  const stary = G.uloz(zWynikiem({ dystans_km: 10, czas_s: 2400, wiek: 'rok' }));
  assert.ok(/Wynik jest starszy, więc tempa mają zapas 5 %\./.test(stary.plan.ai_summary), stary.plan.ai_summary);
  const p3 = G.uloz(zWynikiem({ dystans_km: 10, czas_s: 2400, wiek: '3m' }));
  assert.ok(/zapas 1,5 %\./.test(p3.plan.ai_summary), 'przecinek zamiast kropki');
  const swiezy = G.uloz(zWynikiem({ dystans_km: 10, czas_s: 2400, wiek: 'miesiac' }));
  assert.ok(!/zapas/.test(swiezy.plan.ai_summary));
  const zCelem = G.uloz(zWynikiem({ dystans_km: 10, czas_s: 2400, wiek: 'rok' }, { celCzasowy: 2400 }));
  const zCelemSwiezy = G.uloz(zWynikiem({ dystans_km: 10, czas_s: 2400, wiek: 'miesiac' }, { celCzasowy: 2400 }));
  assert.ok(!/zapas/.test(zCelem.plan.ai_summary));
  assert.deepStrictEqual(zCelem.meta.tempa, zCelemSwiezy.meta.tempa, 'z celu tempa bez zapasu');
});

test('p10 podane wprost nie dostaje zapasu (to nie jest wynik z wiekiem)', () => {
  const w = we({});
  w.poziom = { p10sec: 300, wyniki: [{ dystans_km: 10, czas_s: 2400, wiek: 'rok' }], wynik: null, objetoscTygodniowa: 40 };
  const r = G.uloz(w);
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.meta.zapas_proc, 0);
  assert.strictEqual(r.meta.p10sec, 300);
});

test('zapas działa przez ulozZWariantem tak samo jak przez uloz', () => {
  const a = G.uloz(zWynikiem({ dystans_km: 10, czas_s: 2400, wiek: '6m' }));
  const b = G.ulozZWariantem(zWynikiem({ dystans_km: 10, czas_s: 2400, wiek: '6m' }));
  assert.deepStrictEqual(a.meta.tempa, b.meta.tempa);
  assert.strictEqual(b.meta.zapas_proc, 3);
});

test('scianyWczesne: puste wejście i brakujące pola nie odmawiają', () => {
  assert.deepStrictEqual(G._scianyWczesne({}), { ok: true });
  assert.deepStrictEqual(G._scianyWczesne(undefined), { ok: true });
  assert.deepStrictEqual(G._scianyWczesne({ dystans: 'marathon' }), { ok: true });
  assert.deepStrictEqual(G._scianyWczesne({ dniWTygodniu: 3 }), { ok: true });
  assert.deepStrictEqual(G._scianyWczesne({ dystans: 'marathon', dniWTygodniu: null }), { ok: true }, 'null to brak pola, nie zero dni');
  assert.deepStrictEqual(G._scianyWczesne({ dystans: 'marathon', dniWTygodniu: '' }), { ok: true });
  assert.deepStrictEqual(G._scianyWczesne({ today: TODAY, dataStartu: za(20) }), { ok: true });
});

test('scianyWczesne: każda ściana niezależna od człowieka odmawia od razu, tym samym kodem co pełna ściana', async (t) => {
  const przyp = [
    ['maraton przy 3 dniach (bez daty)', { dystans: 'marathon', dniWTygodniu: 3 }, 'MARATON_PRZY_3_DNIACH'],
    ['dni poza zakresem (bez dystansu i daty)', { dniWTygodniu: 2 }, 'ZLE_DNI'],
    ['dni niecałkowite', { dniWTygodniu: 3.5 }, 'ZLE_DNI'],
    ['nieznany dystans', { dystans: 'ultra' }, 'NIEZNANY_DYSTANS'],
    ['start dzisiaj to już przeszłość', { today: TODAY, dataStartu: TODAY }, 'START_W_PRZESZLOSCI'],
    ['zła data startu', { dataStartu: 'jutro' }, 'ZLA_DATA'],
    ['zła data odniesienia', { today: 'dzis' }, 'ZLA_DATA'],
    ['data w przeszłości (bez dystansu i dni)', { today: TODAY, dataStartu: zaDni(-3) }, 'START_W_PRZESZLOSCI'],
    ['za mało tygodni (bez dni)', { dystans: 'marathon', today: TODAY, dataStartu: za(5) }, 'ZA_MALO_TYGODNI']
  ];
  for (const [opis, wej, kod] of przyp) {
    await t.test(opis, () => {
      const r = G._scianyWczesne(wej);
      assert.strictEqual(r.ok, false);
      assert.strictEqual(r.sciana.kod, kod);
    });
  }
});

test('scianyWczesne zgodne z pełną ścianą na siatce wejść; pełna ściana bez zmian', () => {
  const WCZESNE = new Set(['NIEZNANY_DYSTANS', 'ZLA_DATA', 'ZLE_DNI', 'START_W_PRZESZLOSCI', 'MARATON_PRZY_3_DNIACH', 'ZA_MALO_TYGODNI']);
  let n = 0;
  for (const dystans of ['5k', '10k', 'half', 'marathon'])
    for (const dni of [2, 3, 4, 6, 7])
      for (const tyg of [-2, 0, 1, 3, 5, 8, 14, 20, 40, 150]) {
        const wej = { dystans, dniWTygodniu: dni, today: TODAY, dataStartu: za(tyg), poziom: { wyniki: [{ dystans_km: 10, czas_s: 2400 }], objetoscTygodniowa: 40 } };
        const pelna = G._sprawdzSciane(wej), wczesna = G._scianyWczesne(wej);
        if (!pelna.ok && WCZESNE.has(pelna.sciana.kod)) {
          assert.strictEqual(wczesna.ok, false, JSON.stringify(wej));
          assert.strictEqual(wczesna.sciana.kod, pelna.sciana.kod);
          assert.strictEqual(wczesna.sciana.komunikat, pelna.sciana.komunikat);
        } else {
          assert.strictEqual(wczesna.ok, true, JSON.stringify([wej, pelna.sciana && pelna.sciana.kod]));
        }
        n++;
      }
  assert.strictEqual(n, 200);
});

test('scianyWczesne nie dotyka ścian zależnych od człowieka (brak poziomu, cel, objętość)', () => {
  const wej = { dystans: '10k', dniWTygodniu: 4, today: TODAY, dataStartu: za(16), celCzasowy: 60, poziom: {} };
  assert.deepStrictEqual(G._scianyWczesne(wej), { ok: true });
  assert.strictEqual(G._sprawdzSciane(wej).ok, false, 'pełna ściana odmawia (brak poziomu), wczesna o tym nie wie');
});

test('kod: sprawdzSciane i scianyWczesne mają jedno źródło reguł (scianyNiezalezne), bez kopii warunków', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'generator-planu.js'), 'utf8');
  assert.ok(/function scianyNiezalezne\(we, czesciowo\)/.test(src));
  assert.ok(/function scianyWczesne\(we\) \{\s*var r = scianyNiezalezne\(we \|\| \{\}, true\);/.test(src));
  assert.ok(/function sprawdzSciane\(we\) \{\s*var s0 = scianyNiezalezne\(we, false\);/.test(src));
  assert.strictEqual(src.split("odmowa('MARATON_PRZY_3_DNIACH'").length, 2, 'jedno miejsce odmowy');
  const i = src.indexOf('function scianyNiezalezne('), j = src.indexOf('function scianyWczesne(');
  assert.ok(i > 0 && j > i && src.slice(i, j).indexOf("odmowa('ZA_MALO_TYGODNI'") > -1, 'ściana tygodni do startu jest w jednym wspólnym miejscu');
  assert.strictEqual(src.split("odmowa('START_W_PRZESZLOSCI'").length, 2);
});
