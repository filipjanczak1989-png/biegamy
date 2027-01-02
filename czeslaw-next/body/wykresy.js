// Kopia do pracy offline z ab8d9ade js/czeslaw-wykresy.mjs
(() => {
  'use strict';

  // Tygodnie w kolejności od najstarszego do najnowszego.
  const TYGODNIE = 4;
  const podpisy = ['3 tyg. temu', '2 tyg. temu', 'tydz. temu', 'ten tydzień'];
  const SVG = 'http://www.w3.org/2000/svg';
  // Wspólne pole danych zostawia miejsce na opisy skali i tygodni.
  const LEWO = 88;
  const PRAWO = 598;
  const GORA = 91;
  const DOL = 235;
  const SZEROKOSC = (PRAWO - LEWO) / TYGODNIE;

  const dystans = (x) => Number.isFinite(x) && x >= 0;
  const dodatnia = (x) => dystans(x) && x > 0;
  const liczba = (x) => x.toLocaleString('pl-PL', { maximumFractionDigits: 2 });

  // Wejście w sekundach na kilometr. Zaokrąglamy przed podziałem na minuty.
  function tempo(sekundy) {
    const czas = Math.round(sekundy);
    return Math.floor(czas / 60) + ':' + String(czas % 60).padStart(2, '0');
  }

  function skala(min, max, od, doPunktu) {
    return (x) => {
      if (min === max) return (od + doPunktu) / 2;
      const udzial = Math.min(1, Math.max(0, (x - min) / (max - min)));
      return od + udzial * (doPunktu - od);
    };
  }

  // Dokument przekazuje wywołujący. Funkcje zwracają odłączone drzewa SVG.
  function dodaj(rodzic, nazwa, atrybuty, tekst) {
    const element = rodzic.ownerDocument.createElementNS(SVG, nazwa);
    for (const [klucz, wartosc] of Object.entries(atrybuty)) {
      element.setAttribute(klucz, String(wartosc));
    }
    if (tekst !== undefined) element.textContent = String(tekst);
    rodzic.appendChild(element);
    return element;
  }

  function napis(svg, x, y, tekst, styl, kotwica = 'start') {
    dodaj(svg, 'text', { x, y, class: styl, 'text-anchor': kotwica }, tekst);
  }

  function ramka(dokument, tytul, jednostka, opis) {
    const svg = dokument.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', '0 0 620 292');
    svg.setAttribute('class', 'czeslaw-wykres');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', [tytul, jednostka, ...opis].join(', '));
    napis(svg, 22, 42, tytul, 'tytul');
    if (jednostka) napis(svg, PRAWO, 42, jednostka, 'jednostka', 'end');
    return svg;
  }

  function srodek(indeks) {
    return LEWO + (indeks + 0.5) * SZEROKOSC;
  }

  function osie(svg, podzialka, y, format) {
    for (const wartosc of podzialka) {
      const poziom = y(wartosc);
      dodaj(svg, 'line', {
        x1: LEWO, x2: PRAWO, y1: poziom, y2: poziom, class: 'siatka',
      });
      napis(svg, LEWO - 10, poziom + 7, format(wartosc), 'os', 'end');
    }
    for (let i = 0; i < TYGODNIE; i++) {
      napis(svg, srodek(i), 274, podpisy[i], 'os', 'middle');
    }
  }

  // Tablica sum kilometrów. null oznacza brak pomiaru, 0 to tydzień bez biegu.
  function kilometry(dokument, dane = []) {
    const tygodnie = (dane ?? []).slice(-TYGODNIE);
    // Krótszą historię wyrównujemy do bieżącego tygodnia po prawej.
    const przesuniecie = TYGODNIE - tygodnie.length;
    if (!tygodnie.some(dystans)) return null;
    const opis = tygodnie.map((km, i) =>
      podpisy[i + przesuniecie] + ': ' + (dystans(km) ? liczba(km) : 'brak danych'),
    );
    const svg = ramka(dokument, 'Dystans tygodniowy', 'km', opis);
    const maksimum = Math.max(...tygodnie.filter(dystans));
    const krok = Math.max(1, Math.ceil(maksimum / 2));
    const y = skala(0, 2 * krok, DOL, GORA);
    osie(svg, [0, krok, 2 * krok], y, liczba);
    tygodnie.forEach((km, i) => {
      if (!dystans(km)) return;
      const x = srodek(i + przesuniecie);
      dodaj(svg, 'rect', {
        x: x - 36, y: y(km), width: 72, height: DOL - y(km), rx: 7,
        class: i === tygodnie.length - 1 ? 'ostatni' : 'slupek',
      });
      napis(svg, x, y(km) - 10, liczba(km), 'wartosc', 'middle');
    });
    return svg;
  }

  // Każdy tydzień to chronologiczna tablica treningów. Nie uśredniamy sesji.
  function przebieg(dokument, tygodnie, rodzaj, pole) {
    const czyTempo = pole === 'tempo';
    const format = czyTempo ? tempo : liczba;
    const grupy = (tygodnie ?? []).slice(-TYGODNIE).map((lista) =>
      (lista ?? []).filter((trening) => trening?.rodzaj === rodzaj),
    );
    const przesuniecie = TYGODNIE - grupy.length;
    const punkty = grupy.flatMap((grupa, i) =>
      grupa.map((trening, j) => ({
        x: LEWO + (i + przesuniecie + (j + 0.5) / grupa.length) * SZEROKOSC,
        tydzien: i + przesuniecie,
        wartosc: trening[pole],
      })),
    );
    const poprawne = punkty.filter((p) => dodatnia(p.wartosc));
    if (!poprawne.length) return null;
    const opis = poprawne.map((p) => podpisy[p.tydzien] + ': ' + format(p.wartosc));
    const svg = ramka(
      dokument, czyTempo ? 'Tempo' : 'Średnie tętno',
      czyTempo ? 'min/km' : 'uderzenia/min', [rodzaj, ...opis],
    );
    const wartosci = poprawne.map((p) => p.wartosc);
    // Dwa równe przedziały z całkowitymi etykietami, również dla stałej serii.
    const min = Math.floor(Math.min(...wartosci));
    const max = Math.ceil(Math.max(...wartosci));
    const krok = Math.max(1, Math.ceil((max - min) / 2));
    const dol = min === max ? Math.max(0, min - krok) : min;
    const gora = dol + 2 * krok;
    const y = czyTempo ? skala(dol, gora, GORA, DOL) : skala(dol, gora, DOL, GORA);
    osie(svg, [dol, dol + krok, gora], y, format);
    const kolor = czyTempo ? 'tempo' : 'tetno';
    let poprzedni;
    for (const p of punkty) {
      if (!dodatnia(p.wartosc)) {
        poprzedni = null;
        continue;
      }
      if (poprzedni && p.tydzien - poprzedni.tydzien <= 1) {
        dodaj(svg, 'line', {
          x1: poprzedni.x, y1: y(poprzedni.wartosc),
          x2: p.x, y2: y(p.wartosc), class: 'odcinek ' + kolor,
        });
      }
      poprzedni = p;
    }
    for (const p of poprawne) {
      const punkt = dodaj(svg, 'circle', {
        cx: p.x, cy: y(p.wartosc), r: 7, class: kolor,
      });
      dodaj(punkt, 'title', {}, format(p.wartosc));
    }
    const ostatni = poprawne.at(-1);
    napis(svg, ostatni.x, y(ostatni.wartosc) - 14, format(ostatni.wartosc),
      'wartosc', ostatni.x > PRAWO - 40 ? 'end' : 'middle');
    return svg;
  }

  function treningi(dokument, tygodnie = [], rodzaj) {
    return {
      tempo: przebieg(dokument, tygodnie, rodzaj, 'tempo'),
      tetno: przebieg(dokument, tygodnie, rodzaj, 'tetno'),
    };
  }

  // Długości pasków porównujemy tylko w ramach tej samej jednostki.
  function porownanie(dokument, plan, wykonanie) {
    const miary = [
      { pole: 'km', nazwa: 'Dystans', jednostka: 'km', sprawdz: dystans, format: liczba },
      { pole: 'tempo', nazwa: 'Tempo', jednostka: 'min/km', sprawdz: dodatnia, format: tempo },
    ].filter(({ pole, sprawdz }) => sprawdz(plan?.[pole]) && sprawdz(wykonanie?.[pole]));
    if (!miary.length) return null;
    const opis = miary.map(({ pole, nazwa, jednostka, format }) =>
      nazwa + ', plan ' + format(plan[pole]) + ', zrobione ' + format(wykonanie[pole]) + ' ' + jednostka,
    );
    const svg = ramka(dokument, 'Ostatni trening', '', opis);
    for (const [i, miara] of miary.entries()) {
      const { pole, nazwa, jednostka, format } = miara;
      const x = 22 + i * 300;
      const szerokosc = skala(0, Math.max(plan[pole], wykonanie[pole], 1), 0, 272);
      napis(svg, x, 88, nazwa + ' (' + jednostka + ')', 'jednostka');
      for (const [j, dane] of [plan, wykonanie].entries()) {
        const y = 138 + j * 82;
        napis(svg, x, y, j ? 'Zrobione' : 'Plan', 'os');
        napis(svg, x + 272, y, format(dane[pole]), 'wartosc', 'end');
        dodaj(svg, 'rect', {
          x, y: y + 13, width: szerokosc(dane[pole]), height: 19, rx: 6,
          class: j ? 'ostatni' : 'plan',
        });
      }
    }
    return svg;
  }

  globalThis.BM_CZESLAW_WYKRESY = Object.freeze({
    skala, tempo, kilometry, treningi, porownanie,
  });
})();
