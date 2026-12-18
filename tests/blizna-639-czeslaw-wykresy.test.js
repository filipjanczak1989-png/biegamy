const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const czytaj = (plik) => fs.readFileSync(path.join(__dirname, '..', plik), 'utf8');
const kod = czytaj('js/czeslaw-wykresy.mjs');
const demo = czytaj('czeslaw-wykresy-demo.html');
const style = czytaj('css/czeslaw-wykresy.css');
let m;
test.before(async () => {
  await import('../js/czeslaw-wykresy.mjs');
  m = globalThis.BM_CZESLAW_WYKRESY;
});

// Minimalny dokument do kontroli SVG bez bibliotek i przeglądarki.
const dokument = {
  createElementNS(przestrzen, nazwa) {
    assert.equal(przestrzen, 'http://www.w3.org/2000/svg');
    return {
      ownerDocument: this,
      nazwa,
      atrybuty: {},
      dzieci: [],
      setAttribute(klucz, wartosc) {
        this.atrybuty[klucz] = wartosc;
      },
      appendChild(dziecko) {
        this.dzieci.push(dziecko);
      },
    };
  },
};
const znajdz = (svg, nazwa) => svg.dzieci.filter((e) => e.nazwa === nazwa);
const teksty = (svg) => znajdz(svg, 'text').map((e) => e.textContent);
const punkty = (svg) => znajdz(svg, 'circle').map((e) => e.atrybuty);
const paski = (svg) => znajdz(svg, 'rect').map((e) => e.atrybuty);
const linie = (svg) => znajdz(svg, 'line').filter((e) => e.atrybuty.class.startsWith('odcinek'));
const bieg = (tempo, tetno, rodzaj = 'spokojny') => ({ tempo, tetno, rodzaj });
const seria = (dane) => m.treningi(dokument, dane, 'spokojny');

test('skala liniowa, obcięcie do granic i odwrócenie', () => {
  const y = m.skala(10, 30, 200, 0);
  assert.deepEqual([0, 10, 15, 30, 45].map(y), [200, 200, 150, 0, 0]);
  assert.equal(m.skala(3, 3, 10, 100)(3), 55);
});

test('tempo zaokrągla sekundy z przeniesieniem minuty', () => {
  assert.equal(m.tempo(359.6), '6:00');
  assert.equal(m.tempo(305), '5:05');
  assert.equal(m.tempo(1), '0:01');
});

test('bez danych nie ma żadnej ramki', () => {
  assert.equal(m.kilometry(dokument), null);
  assert.equal(m.kilometry(dokument, [-2, NaN, null, Infinity]), null);
  assert.deepEqual(seria([]), { tempo: null, tetno: null });
  assert.equal(m.porownanie(dokument, { km: 2 }, {}), null);
  assert.equal(m.porownanie(dokument), null);
});

test('ostatnie cztery sumy, proporcje, zero i polski przecinek', () => {
  const dane = Object.freeze([200, 0, 10, 20, 12.5]);
  const svg = m.kilometry(dokument, dane);
  const slupki = paski(svg);
  assert.equal(slupki.length, 4);
  assert.equal(+slupki[0].height, 0);
  assert.equal(+slupki[1].height * 2, +slupki[2].height);
  assert.ok(teksty(svg).includes('12,5'));
  assert.ok(!teksty(svg).includes('200'));
  assert.equal(+paski(m.kilometry(dokument, [0]))[0].height, 0);
});

test('brak kilometrażu zostawia lukę na właściwej pozycji', () => {
  const slupki = paski(m.kilometry(dokument, [1, null, 2, 3]));
  assert.equal(slupki.length, 3);
  assert.equal(slupki[1].x - slupki[0].x, 2 * (slupki[2].x - slupki[1].x));
});

test('jeden trening daje punkt bez odcinka i czytelną wartość', () => {
  const { tempo, tetno } = seria([[bieg(311, 145)]]);
  for (const svg of [tempo, tetno]) {
    assert.equal(punkty(svg).length, 1);
    assert.equal(linie(svg).length, 0);
    assert.equal(+punkty(svg)[0].cy, 163);
    assert.equal(svg.atrybuty.role, 'img');
  }
  assert.ok(teksty(tempo).includes('5:11'));
  assert.ok(teksty(tetno).includes('145'));
});

test('tylko wskazany rodzaj i ostatnie cztery tygodnie, każda sesja osobno', () => {
  const { tempo, tetno } = seria([
    [bieg(900, 190)], [bieg(350, 130), bieg(280, 160, 'szybki'), bieg(330, 140)],
    [bieg(310, 150)], [], [],
  ]);
  assert.equal(punkty(tempo).length, 3);
  assert.equal(linie(tetno).length, 2);
  assert.ok(+punkty(tempo)[0].cx < +punkty(tempo)[1].cx);
  assert.ok(+punkty(tempo)[0].cy > +punkty(tempo)[2].cy);
  assert.ok(+punkty(tetno)[0].cy > +punkty(tetno)[2].cy);
  assert.ok(!tetno.atrybuty['aria-label'].includes('160'));
});

test('brak tętna i pusty tydzień przerywają odpowiednie linie', () => {
  const { tempo, tetno } = seria([
    [bieg(300, 140), bieg(310, null), bieg(320, 143)], [], [bieg(315, 145)],
  ]);
  assert.equal(linie(tempo).length, 2);
  assert.equal(linie(tetno).length, 0);
  assert.equal(punkty(tetno).length, 3);
  assert.equal(seria([[bieg(300, 0)]]).tetno, null);
  assert.equal(seria([[bieg(-1, 150), bieg(Infinity, 150)]]).tempo, null);
});

test('plan i wykonanie mają osobne skale dystansu i tempa', () => {
  const svg = m.porownanie(dokument, { km: 10, tempo: 360 }, { km: 5, tempo: 300 });
  const [a, b, c, d] = paski(svg);
  assert.equal(+a.width, +b.width * 2);
  assert.equal(+d.width / +c.width, 300 / 360);
  for (const tekst of ['Plan', 'Zrobione', 'Dystans (km)', 'Tempo (min/km)', '6:00', '5:00']) {
    assert.ok(teksty(svg).includes(tekst));
  }
});

test('niepełne porównanie pomija miarę bez pary, zachowuje wykonanie zerowe', () => {
  const svg = m.porownanie(dokument, { km: 5, tempo: 320 }, { km: 0, tempo: 0 });
  assert.equal(paski(svg).length, 2);
  assert.equal(+paski(svg)[1].width, 0);
  assert.ok(!teksty(svg).includes('Tempo (min/km)'));
});

test('osie mają polskie opisy z jednostkami i numerami tygodni', () => {
  const { tempo, tetno } = seria([[bieg(350, 141)]]);
  for (const [svg, tytul, jednostka] of [
    [m.kilometry(dokument, [1]), 'Dystans tygodniowy', 'km'],
    [tempo, 'Tempo', 'min/km'],
    [tetno, 'Średnie tętno', 'uderzenia/min'],
  ]) {
    const podpisy = teksty(svg);
    assert.ok(podpisy.includes(tytul));
    assert.ok(podpisy.includes(jednostka));
    assert.deepEqual(podpisy.filter((tekst) => /temu|ten tydzień/.test(tekst)), [
      '3 tyg. temu', '2 tyg. temu', 'tydz. temu', 'ten tydzień',
    ]);
  }
});

test('demo buduje cztery dostępne SVG z prawidłowymi współrzędnymi', () => {
  const widoki = [];
  const strona = {
    ...dokument,
    getElementById: () => ({ append: (...svg) => widoki.push(...svg) }),
  };
  const kontekst = vm.createContext({ document: strona });
  vm.runInContext(kod, kontekst);
  vm.runInContext(demo.split('<script>')[1].split('</script>')[0], kontekst);
  assert.equal(widoki.length, 4);
  for (const svg of widoki) {
    assert.equal(svg.nazwa, 'svg');
    assert.ok(svg.atrybuty['aria-label']);
    assert.doesNotMatch(JSON.stringify(svg), /NaN|Infinity|undefined/);
    for (const e of svg.dzieci) {
      for (const [klucz, wartosc] of Object.entries(e.atrybuty)) {
        if (/^(c?[xy][12]?|width|height)$/.test(klucz)) {
          assert.ok(+wartosc >= 0 && +wartosc <= (klucz.includes('y') ? 292 : 620));
        }
      }
    }
  }
});

test('bez wstrzykiwania HTML, długich myślników i obcych zależności', () => {
  for (const plik of [kod, demo, style]) {
    assert.doesNotMatch(plik, /innerHTML|[\u2013\u2014]|https:\/\//);
  }
  assert.doesNotMatch(kod, /\b(import|export)\b/);
  assert.match(demo, /href="css\/styl-biegamy.css"/);
  assert.doesNotMatch(style, /var\(--(?!st-)|#[a-f0-9]{3,8}\b/i);
});

test('wartości ułamkowe mieszczą się na osi bez obcięcia', () => {
  const { tetno } = seria([[bieg(330, 140.6), bieg(335, 142.6)]]);
  const [niski, wysoki] = punkty(tetno);
  assert.ok(+niski.cy < 235 && +wysoki.cy > 91);
  assert.ok(teksty(tetno).includes('140'));
});

test('puste źródło i obcy rodzaj treningu nie tworzą wykresu', () => {
  assert.equal(m.kilometry(dokument, null), null);
  assert.deepEqual(seria(null), { tempo: null, tetno: null });
  assert.deepEqual(seria([[bieg(300, 150, 'szybki')]]), { tempo: null, tetno: null });
});

test('podpisy są niepuste, a stała seria pozioma', () => {
  const { tempo } = seria([[bieg(310, 150)], [bieg(310, 155)]]);
  assert.equal(punkty(tempo)[0].cy, punkty(tempo)[1].cy);
  const svg = m.porownanie(dokument, { km: 0 }, { km: 0 });
  assert.ok(teksty(svg).every(Boolean));
  assert.deepEqual(paski(svg).map((e) => +e.width), [0, 0]);
});

test('krótka historia kończy się pod etykietą ten tydzień', () => {
  const km = m.kilometry(dokument, [10, 12]);
  const { tempo, tetno } = seria([[bieg(300, 140)]]);
  const podpis = (svg) => znajdz(svg, 'text').find((e) => e.textContent === 'ten tydzień');
  const ostatni = paski(km).at(-1);
  assert.equal(+ostatni.x + ostatni.width / 2, +podpis(km).atrybuty.x);
  assert.match(km.atrybuty['aria-label'], /tydz\. temu: 10, ten tydzień: 12/);
  for (const svg of [tempo, tetno]) {
    assert.equal(punkty(svg)[0].cx, podpis(svg).atrybuty.x);
    assert.match(svg.atrybuty['aria-label'], /ten tydzień:/);
  }
});

test('pusty bieżący tydzień nie przesuwa ostatniego treningu', () => {
  const { tempo } = seria([[bieg(300, 140)], []]);
  assert.match(tempo.atrybuty['aria-label'], /tydz\. temu: 5:00/);
  assert.doesNotMatch(tempo.atrybuty['aria-label'], /ten tydzień:/);
});
