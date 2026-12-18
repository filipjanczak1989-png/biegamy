// Kopia do pracy offline z 9eddb757 js/czeslaw-oddech.mjs
(() => {
  'use strict';

  // Czasy w sekundach i liczby cykli z BREATH_TECHNIQUES w zawodnik.html.
  // Lista dozwolonych kluczy jest zamknięta niezależnie od zawartości katalogu.
  const plany = {
    '478': { cykle: 4, sekundy: [4, 7, 8] },
    box: { cykle: 6, sekundy: [4, 4, 4, 4] },
  };
  const fazy = ['Wdech', 'Wstrzymaj', 'Wydech', 'Wstrzymaj'];
  // Skala koła na granicach faz zgodnie z polem scale w aplikacji.
  const skale = [0.55, 1, 1, 0.55, 0.55];
  const koniec = 'To już koniec.';
  const kwestie = () => [...new Set(fazy.map((faza) => faza + '.')), koniec];

  function techniki(nazwy = globalThis.BM_CWICZENIA_NAZWY?.oddech) {
    return Object.keys(plany)
      .filter((id) => nazwy?.[id])
      .map((id) => ({ id, nazwa: nazwy[id], cykle: plany[id].cykle }));
  }

  // Zegar zwraca milisekundy. Widok sam wywołuje krok, silnik nie ustawia timerów.
  function utworz(id, zegar) {
    if (typeof id !== 'string' || !Object.hasOwn(plany, id)) {
      throw new RangeError('Nieznana technika.');
    }
    const { cykle, sekundy } = plany[id];
    const okres = sekundy.reduce((suma, czas) => suma + czas, 0) * 1000;
    const calosc = okres * cykle;
    let stan = 'gotowy';
    let uplynelo = 0;
    let poprzedniCzas = 0;
    let ostatniaFaza = -1;

    function aktualizuj() {
      if (stan !== 'trwa') return;
      const teraz = Math.max(zegar(), poprzedniCzas);
      uplynelo = Math.min(calosc, uplynelo + teraz - poprzedniCzas);
      poprzedniCzas = teraz;
      if (uplynelo >= calosc) stan = 'koniec';
    }

    function krok() {
      aktualizuj();
      const ukonczone = Math.floor(uplynelo / okres);
      const wynik = {
        stan, cykle, ukonczone, cykl: Math.min(ukonczone + 1, cykle),
        faza: null, pozostalo: 0, skala: skale[0], mowa: [],
      };
      if (stan === 'koniec' && ostatniaFaza !== -2) {
        wynik.mowa.push(koniec);
        ostatniaFaza = -2;
      }
      if (stan !== 'trwa' && stan !== 'pauza') return wynik;

      // Wyliczenie z czasu bezwzględnego pomija zaległe komunikaty po opóźnieniu.
      let czas = uplynelo % okres;
      let i = 0;
      while (i < sekundy.length - 1 && czas >= sekundy[i] * 1000) {
        czas -= sekundy[i] * 1000;
        i++;
      }
      const dlugosc = sekundy[i] * 1000;
      wynik.faza = fazy[i];
      wynik.pozostalo = Math.ceil((dlugosc - czas) / 1000);
      wynik.skala = skale[i] + (skale[i + 1] - skale[i]) * czas / dlugosc;
      const numer = ukonczone * sekundy.length + i;
      if (stan === 'trwa' && ostatniaFaza !== numer) {
        wynik.mowa.push(fazy[i] + '.');
        ostatniaFaza = numer;
      }
      return wynik;
    }

    function start() {
      if (stan === 'trwa' || stan === 'pauza') return krok();
      uplynelo = 0;
      poprzedniCzas = zegar();
      ostatniaFaza = -1;
      stan = 'trwa';
      return krok();
    }

    function pauza() {
      aktualizuj();
      if (stan === 'trwa') stan = 'pauza';
      return krok();
    }

    function wznow() {
      if (stan === 'pauza') {
        poprzedniCzas = zegar();
        stan = 'trwa';
      }
      return krok();
    }

    function stop() {
      aktualizuj();
      stan = 'stop';
      return krok();
    }

    return { start, krok, pauza, wznow, stop };
  }

  globalThis.BM_CZESLAW_ODDECH = Object.freeze({ techniki, utworz, kwestie });
})();
