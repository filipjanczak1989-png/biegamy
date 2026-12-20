(() => {
  'use strict';
  // Robocze progi geometryczne prototypu, do kalibracji z trenerem.
  const PROGI = Object.freeze({
    pewnosc: 0.55, // Roboczo odrzucamy punkty poniżej 55% oceny modelu.
    gora: 165, // Wyprost z tolerancją 15 stopni.
    zejscie: 145, // 20 stopni poniżej wyprostu odcina drgania.
    dol: 105, // Cel 100 stopni plus 5 na szum i opóźnienie filtra.
    biodra: 0.08, // Odchylenie o 8% długości bark-kostka w rzucie bocznym.
    kolana: 0.75, // Alarm przy zwężeniu rozstawu o ponad ćwierć.
    przod: 0.6, // Rozstaw kostek względem tułowia odróżnia front od profilu.
    tulow: 55, // Robocza granica pochylenia od pionu w stopniach.
    poziom: 0.7, // Rzut poziomy co najmniej około cos(45 stopni).
    noga: 150, // W desce dopuszczamy 30 stopni ugięcia.
    alfa: 0.5, // Połowa wagi ostatniej próbki ogranicza opóźnienie przy 15 klatkach/s.
    przerwa: 250, // Po utracie około czterech klatek przerywamy ciągłość.
    glos: 4000, // Wymagany odstęp w ms dla tej samej rady.
  });
  // Kolejność dla jednej osoby: karta graficzna, WebAssembly, procesor.
  const BACKENDY = Object.freeze(['webgl', 'wasm', 'cpu']);
  // Na CPU zostawiamy więcej czasu na obsługę przycisków i odtwarzanie.
  const LIMIT_FPS = Object.freeze({ webgl: 15, wasm: 15, cpu: 5 });
  // Nawet po kosztownej klatce oddajemy stronie co najmniej 16 ms.
  const ODDECH_MS = 16;
  const WOLNY = 'Ten komputer jest za wolny na kamerę Czesława.';

  function wybierzBackend(odrzucone) {
    return BACKENDY.find((nazwa) => !odrzucone.includes(nazwa)) ?? null;
  }

  function odstep(backend, uplynelo) {
    const okres = 1000 / LIMIT_FPS[backend];
    return Math.max(ODDECH_MS, Math.ceil(okres - uplynelo));
  }

  // Komunikaty zgody na przerwę i utraty sylwetki według scenariusza prototypu.
  const BRAK = 'Nie widzę cię całego. Odsuń się trochę.';
  const BOL = 'Jak coś boli, przerywamy i mówimy trenerowi.';
  // Zamknięta lista nagrań do dwudziestu.
  const liczby =
    'Jeden,Dwa,Trzy,Cztery,Pięć,Sześć,Siedem,Osiem,Dziewięć,Dziesięć,Jedenaście,Dwanaście,Trzynaście,Czternaście,Piętnaście,Szesnaście,Siedemnaście,Osiemnaście,Dziewiętnaście,Dwadzieścia'
      .split(',')
      .map((x) => x + '.');
  const kwestie = () => [
    WOLNY,
    BRAK,
    BOL,
    'Głębiej.',
    'Kolana na zewnątrz.',
    'Plecy prosto.',
    'Biodra wyżej.',
    'Biodra niżej.',
    'Dobrze, trzymaj.',
    'Kolejne powtórzenie.',
    ...liczby,
  ];
  const odleglosc = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function kat(a, b, c) {
    const d = odleglosc(a, b) * odleglosc(c, b);
    return d
      ? (Math.acos(
          Math.max(
            -1,
            Math.min(
              1,
              ((a.x - b.x) * (c.x - b.x) + (a.y - b.y) * (c.y - b.y)) / d,
            ),
          ),
        ) *
          180) /
          Math.PI
      : NaN;
  }
  const pewny = (p) =>
    !!p &&
    Number.isFinite(p.x) &&
    Number.isFinite(p.y) &&
    p.score >= PROGI.pewnosc;
  function utworz(cwiczenie = 'przysiad') {
    let faza = 'czekaj';
    let licznik = 0;
    let czas = 0;
    let ostatni = null;
    let poprzednie = null;
    let trzyma = false;
    const glos = new Map();
    function krok(punkty, t) {
      let wskazowka = '';
      let mowa = [];
      let powtorzenie = false;
      const wynik = () => ({ licznik, czas, wskazowka, mowa, powtorzenie, faza: cwiczenie === 'deska' ? (trzyma ? 'utrzymanie' : 'ustawienie') : faza });
      // Indeksy MoveNet po obu stronach ciała: bark, biodro, kolano, kostka.
      const boki = [
        [5, 11, 13, 15],
        [6, 12, 14, 16],
      ];
      const widoczne = boki.filter((b) => b.every((i) => pewny(punkty[i])));
      function powiedz() {
        if (wskazowka && t - (glos.get(wskazowka) ?? -Infinity) >= PROGI.glos) {
          glos.set(wskazowka, t);
          mowa.push(wskazowka);
        }
      }
      if (!widoczne.length || !pewny(punkty[0])) {
        faza = 'czekaj';
        poprzednie = null;
        ostatni = null;
        trzyma = false;
        wskazowka = BRAK;
        powiedz();
        return wynik();
      }
      if (ostatni !== null && t - ostatni > PROGI.przerwa) {
        faza = 'czekaj';
        poprzednie = null;
        ostatni = null;
      }
      const dt = ostatni === null ? 0 : Math.max(0, t - ostatni);
      ostatni = t;
      const p = punkty.map((v, i) =>
        pewny(v) && pewny(poprzednie?.[i])
          ? {
              ...v,
              x: v.x * PROGI.alfa + poprzednie[i].x * (1 - PROGI.alfa),
              y: v.y * PROGI.alfa + poprzednie[i].y * (1 - PROGI.alfa),
            }
          : v,
      );
      poprzednie = p;
      const [bark, biodro, kolano, kostka] = widoczne[0].map((i) => p[i]);
      const zgiecie = kat(biodro, kolano, kostka);
      if (cwiczenie === 'deska') {
        const kontynuacja = trzyma;
        trzyma = false;
        const dx = kostka.x - bark.x;
        if (
          dx === 0 ||
          Math.abs(dx) < odleglosc(bark, kostka) * PROGI.poziom ||
          !Number.isFinite(zgiecie) ||
          zgiecie < PROGI.noga
        ) {
          wskazowka = BRAK;
          powiedz();
          return wynik();
        }
        const blad =
          (biodro.y -
            bark.y -
            ((kostka.y - bark.y) * (biodro.x - bark.x)) / dx) /
          odleglosc(bark, kostka);
        wskazowka =
          blad > PROGI.biodra
            ? 'Biodra wyżej.'
            : blad < -PROGI.biodra
              ? 'Biodra niżej.'
              : 'Dobrze, trzymaj.';
        trzyma = wskazowka === 'Dobrze, trzymaj.';
        if (trzyma && kontynuacja) czas += dt;
      } else {
        const gleboko = zgiecie <= PROGI.dol;
        if (!Number.isFinite(zgiecie)) {
          faza = 'czekaj';
          wskazowka = BRAK;
          powiedz();
          return wynik();
        }
        if (faza === 'czekaj' && zgiecie >= PROGI.gora) faza = 'gora';
        else if (faza === 'gora' && zgiecie <= PROGI.zejscie) faza = 'zejscie';
        if (faza === 'zejscie' && gleboko) faza = 'dol';
        else if (faza === 'dol' && zgiecie >= PROGI.gora) {
          faza = 'gora';
          licznik++;
          powtorzenie = true;
          mowa.push(liczby[licznik - 1] || 'Kolejne powtórzenie.');
        } else if (faza === 'zejscie' && zgiecie >= PROGI.gora) {
          faza = 'gora';
          wskazowka = 'Głębiej.';
        }
        if (faza === 'zejscie' && !gleboko) wskazowka = 'Głębiej.';
        if (
          zgiecie < PROGI.zejscie &&
          (Math.atan2(Math.abs(bark.x - biodro.x), biodro.y - bark.y) * 180) /
            Math.PI >
            PROGI.tulow
        )
          wskazowka = 'Plecy prosto.';
        if (
          widoczne.length === 2 &&
          zgiecie < PROGI.zejscie &&
          Math.abs(p[15].x - p[16].x) > odleglosc(bark, biodro) * PROGI.przod &&
          Math.abs(p[13].x - p[14].x) <
            Math.abs(p[15].x - p[16].x) * PROGI.kolana
        )
          wskazowka = 'Kolana na zewnątrz.';
      }
      powiedz();
      return wynik();
    }
    return { krok };
  }
  globalThis.BM_CZESLAW_KAMERA = Object.freeze({
    wybierzBackend,
    odstep,
    WOLNY,
    PROGI,
    kat,
    pewny,
    utworz,
    kwestie,
    BOL,
  });
})();
