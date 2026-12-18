(() => {
  'use strict';

  // Porównujemy całe wypowiedzi po uproszczeniu pisowni, bez dopasowań rozmytych.
  function uprosc(tekst) {
    return tekst.toLowerCase().normalize('NFD')
      .replace(/\p{M}/gu, '')
      .replaceAll('ł', 'l')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  function pasuje(imie, slowo) {
    const forma = uprosc(imie);
    if (forma === slowo) return true;
    if (forma.endsWith('a')) {
      const temat = forma.slice(0, -1);
      const koncowki = temat.endsWith('i') ? ['', 'e', 'a', 'u'] : ['y', 'e', 'a', 'o'];
      return koncowki.some((koncowka) => temat + koncowka === slowo);
    }
    const temat = forma.replace(/ek$/, 'k');
    return ['a', 'owi', 'em', 'ie', 'u', 'iem'].some((koncowka) => temat + koncowka === slowo);
  }

  const rozmowa = () => ({ rodzaj: 'rozmowa', pewnosc: 0 });

  function analiza(cel, osoby) {
    if (cel === 'ja') return { rodzaj: 'analiza', osoba: 'ja', pewnosc: 1 };
    const zgodne = osoby.filter((imie) => pasuje(imie, cel));
    if (zgodne.length > 1) {
      // Indeksy rozróżniają identyczne napisy bez ujawniania dodatkowych danych.
      const indeksy = osoby.flatMap((imie, i) => zgodne.includes(imie) ? [i] : []);
      return { rodzaj: 'dopytaj', osoby: zgodne, indeksy, pewnosc: 0 };
    }
    if (zgodne.length !== 1) return rozmowa();
    return { rodzaj: 'analiza', osoba: zgodne[0], pewnosc: 1 };
  }

  // Skróty działają tylko wtedy, gdy program istnieje w przekazanym katalogu.
  const skroty = {
    core: ['core'],
    nogi: ['nogi', 'nog', 'na nogi', 'sila nog'],
    rozgrzewka: ['rozgrzewka', 'rozgrzewke', 'rozgrzejmy sie'],
    gora: ['gora ciala', 'gore ciala', 'gory ciala'],
    stabilizacja: ['stabilizacja', 'stabilizacje'],
    pelny: ['pelny zestaw'],
  };

  function rozpoznajZamiar(tekst, { osoby = [], programy = {} } = {}) {
    if (typeof tekst !== 'string') return rozmowa();
    const zdanie = uprosc(tekst)
      .replace(/^(?:czeslawie |czeslaw |hej )?(?:prosze |czy mozesz )?/, '')
      .replace(/ prosze$/, '');
    if (!zdanie || /\b(?:nie|bez|nigdy|wim\w*|hof\w*|oddech mocy)\b/.test(zdanie)) {
      return rozmowa();
    }

    const pytanie = zdanie.match(
      /^(?:przeanalizuj|przeanalizowac|ocen|pokaz|jak poszedl|jak wypadl|jak wygladal|pokaz analize|analiza) (moj )?(?:ostatni )?(?:trening|bieg|treningu|biegu)(?: (?:z )?([a-z]+))?$/,
    );
    if (pytanie) {
      const [, moj, imie] = pytanie;
      if (moj && imie) return rozmowa();
      return analiza(imie || 'ja', osoby);
    }
    const bezposrednio = zdanie.match(/^przeanalizuj ([a-z]+)$/);
    if (bezposrednio) return analiza(bezposrednio[1], osoby);
    const przed = zdanie.match(/^(?:jak poszedl|przeanalizuj) ([a-z]+) (?:ostatni )?trening$/);
    if (przed) return analiza(przed[1], osoby);

    const polecenie = zdanie.replace(
      /^(?:zrobmy|zrob|wlacz|uruchom|zaczynamy|zacznijmy|pocwiczmy|chce pocwiczyc|poprowadz) /, '',
    );
    const oddech = polecenie.replace(/^(?:oddech|oddychanie|cwiczenie oddechowe) /, '');
    if (['4 7 8', '478', 'cztery siedem osiem'].includes(oddech)) {
      return { rodzaj: 'oddech', technika: '478', pewnosc: 1 };
    }
    if (['box', 'box breathing', 'oddech kwadratowy', 'oddech pudelkowy'].includes(polecenie) || oddech === 'box') {
      return { rodzaj: 'oddech', technika: 'box', pewnosc: 1 };
    }
    if (['oddech', 'oddychanie', 'cwiczenia oddechowe', 'pooddychajmy'].includes(polecenie)) {
      return { rodzaj: 'oddech', pewnosc: 1 };
    }

    const nazwa = polecenie.replace(/^(?:program|trening) /, '');
    if (!nazwa) return rozmowa();
    const pasujace = Object.entries(programy).filter(([id, tytul]) => {
      const pelna = uprosc(tytul);
      if (pelna === nazwa || uprosc(id) === nazwa) return true;
      return Object.entries(skroty).some(([klucz, formy]) =>
        (klucz === id || formy.includes(pelna) || (klucz === 'core' && pelna.startsWith('core '))) &&
        formy.includes(nazwa),
      );
    });
    if (pasujace.length !== 1) return rozmowa();
    return { rodzaj: 'trening', program: pasujace[0][0], pewnosc: 1 };
  }

  globalThis.BM_CZESLAW_ZAMIAR = Object.freeze({ rozpoznajZamiar });
})();
