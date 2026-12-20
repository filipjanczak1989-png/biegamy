// Kopia do pracy offline z 7c0aade8 js/cwiczenia-plynne.mjs
// Nakładka na oryginalne rysunki 622b. Bez zegara JS i bez nowych kopii sylwetek.
(() => {
  'use strict';
  const baza = globalThis.BM_CWICZENIA_ANIMACJE;
  const podzial = 10;

  // Średnia harmoniczna sąsiednich przyrostów daje wspólną prędkość po obu
  // stronach klatki. Przy zmianie kierunku wygaszamy ją bez przestrzelenia celu.
  function styczna(a, b) {
    return a * b > 0 ? 2 * a * b / (a + b) : 0;
  }

  function punkt(a, b, c, d, t) {
    const start = styczna(b - a, c - b);
    const koniec = styczna(c - b, d - c);
    const pozycja = b + t * t * (3 - 2 * t) * (c - b)
      + t * (1 - t) * ((1 - t) * start - t * koniec);
    return Math.round(pozycja * 100) / 100;
  }

  // Wspólna oś czasu dla wszystkich warstw. Bez powtarzanych klatek
  // na nawrocie i szwie pętli. W deskach utrzymanie zostaje częścią ruchu.
  function indeksy(id, ile) {
    if (id === 'plank' || id === 'plankBok') return [0, 1, 2, 3, 4, 5];
    if (id === 'deadBug' || id === 'russianTwist') return Array.from({ length: ile }, (_, i) => i);
    return ile === 6 ? [0, 1, 2, 4] : [0, 1];
  }

  function wygladz(animacja, id) {
    const dane = animacja.getAttribute('values').split(';');
    const wybrane = indeksy(id, dane.length - 1);
    const szablon = dane[0];
    const liczba = /-?\d+(?:\.\d+)?/g;
    const klatki = wybrane.map((i) => dane[i].match(liczba).map(Number));
    const n = klatki.length;
    const nowa = [];
    for (let i = 0; i < n; i++) {
      const a = klatki[(i + n - 1) % n];
      const b = klatki[i];
      const c = klatki[(i + 1) % n];
      const d = klatki[(i + 2) % n];
      for (let j = 0; j < podzial; j++) {
        let k = 0;
        nowa.push(szablon.replace(liczba, () => {
          const os = k++;
          return String(punkt(a[os], b[os], c[os], d[os], j / podzial));
        }));
      }
    }
    nowa.push(nowa[0]);
    animacja.setAttribute('values', nowa.join(';'));
    // SVG interpoluje już wygładzoną krzywą bez hamowania przed każdą próbką.
    animacja.setAttribute('calcMode', 'linear');
    animacja.removeAttribute('keySplines');
    animacja.removeAttribute('keyTimes');
  }

  function ilustracja(id, opcje = {}) {
    const svg = baza.ilustracja(id, opcje);
    for (const animacja of svg.querySelectorAll('animate')) wygladz(animacja, id);
    return svg;
  }

  const modul = { ilustracja, opisy: baza.opisy };
  globalThis.BM_CWICZENIA_PLYNNE = modul;
  // Tylko osobny podgląd wybiera tę wersję dla istniejących kontrolek galerii.
  if (globalThis.document?.currentScript?.hasAttribute('data-galeria')) {
    globalThis.BM_CWICZENIA_ANIMACJE = modul;
  }
})();
