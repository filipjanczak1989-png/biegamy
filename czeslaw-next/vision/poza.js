(() => {
  'use strict';
  const baza = globalThis.BM_CZESLAW_KAMERA;
  const brak = 'Nie widzę cię całego. Odsuń się trochę.';
  // Wskazówki dotyczą obserwowalnych wielkości w rzucie 2D.
  const widoki = {
    przysiad: ['Przysiad', 'Bokiem do głębokości, przodem do kolan'],
    wykrok: ['Wykroki', 'Lekko z boku, obie nogi w kadrze'],
    deska: ['Deska', 'Bokiem, widoczny bark i kostka'],
    plankBok: ['Deska boczna', 'Klatką do kamery, barki jeden nad drugim'],
    wspiecia: ['Wspięcia na palce', 'Przodem, nieruchoma kamera, najpierw stań płasko'],
    jaskolka: ['Stanie na jednej nodze', 'Przodem, widoczne kostki'],
    mostek: ['Most biodrowy', 'Bokiem, zacznij z biodrami na dole'],
    birdDog: ['Bird dog', 'Lekko z boku, widoczne ręce i nogi'],
    deadBug: ['Dead bug', 'Lekko z boku, leżąc na plecach'],
    pompki: ['Pompki', 'Bokiem, widoczne dłonie, barki i kostki'],
    wspinaczka: ['Mountain climbers', 'Lekko z boku, obie nogi w kadrze'],
  };
  const boki = [[5, 7, 9, 11, 13, 15], [6, 8, 10, 12, 14, 16]];
  const odleglosc = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const pewny = (p) => baza.pewny(p) && p.x >= 0 && p.x < 640 && p.y >= 0 && p.y < 480;
  const strony = ['lewa', 'prawa'];
  function utworz(id) {
    if (!Object.hasOwn(widoki, id)) throw new Error('Brak pomiaru dla ćwiczenia.');
    const klasyczny = ['przysiad', 'deska'].includes(id) ? baza.utworz(id) : null;
    const czasowy = ['deska', 'plankBok', 'jaskolka'].includes(id);
    let licznik = 0;
    let czas = 0;
    let stan = 'kalibracja';
    let probki = 0;
    let odniesienie;
    let wybranyBok;
    let kostki = 0;
    let glos = -Infinity;
    let ostatnio = null;
    let ostatniaStrona = '';
    let strona = '';
    let filtr;
    let dobra = false;
    let klatki = 0;

    function reset() {
      stan = 'kalibracja';
      odniesienie = null;
      wybranyBok = null;
      ostatniaStrona = '';
      filtr = null;
      probki = 0;
      klatki = 0;
      dobra = false;
      ostatnio = null;
      kostki = 0;
      strona = '';
    }

    function krok(punkty, t) {
      const pewne = punkty.filter(pewny).length;
      const jakosc = Math.round(pewne * 100 / 17);
      const obecny = [5, 6, 11, 12].some((i) => pewny(punkty[i]));
      const przerwa = ostatnio !== null && (t - ostatnio > 750 || t < ostatnio);
      const dt = ostatnio === null || przerwa ? 0 : t - ostatnio;
      if (przerwa) {
        reset();
        klasyczny?.krok([], t);
      }
      const wymagaRak = ['birdDog', 'deadBug', 'pompki'].includes(id);
      const dwa = ['wykrok', 'wspiecia', 'jaskolka', 'birdDog', 'deadBug', 'wspinaczka', 'plankBok'].includes(id);
      const pasuja = boki.filter((bok) => bok.every((i) =>
        (!wymagaRak && i >= 7 && i <= 10) || pewny(punkty[i]),
      ));
      let powtorzenie = false;
      function wynik(wskazowka) {
        const mowa = [];
        if (powtorzenie) mowa.push(baza.kwestie().slice(-20)[licznik - 1] || 'Kolejne powtórzenie.');
        else if (wskazowka === brak && t - glos >= 4000) {
          mowa.push(brak);
          glos = t;
        }
        return {
          stan: wskazowka === brak ? 'brak' : stan, obecny, jakosc, przerwa, czas, czasowy, licznik, powtorzenie,
          strona: strona || ostatniaStrona, wskazowka, mowa,
        };
      }
      if (pasuja.length < (dwa ? 2 : 1) || (klasyczny && !pewny(punkty[0]))) {
        reset();
        klasyczny?.krok([], t);
        return wynik(brak);
      }
      if (wybranyBok && wybranyBok !== pasuja[0]) {
        reset();
        klasyczny?.krok([], t);
      }
      wybranyBok = pasuja[0];
      ostatnio = t;
      const p = punkty.map((v, i) => pewny(v) && pewny(filtr?.[i]) ?
        { ...v, x: (v.x + filtr[i].x) / 2, y: (v.y + filtr[i].y) / 2 } : v);
      filtr = p;
      const [bark, lokiec, dlon, biodro, kolano, kostka] = pasuja[0].map((i) => p[i]);
      const tu = odleglosc(bark, biodro);
      if (tu < 32 || odleglosc(kolano, kostka) < 12) {
        reset();
        klasyczny?.krok([], t);
        return wynik(brak);
      }
      if (probki < 4) {
        if (odniesienie && odleglosc(odniesienie, biodro) > tu * 0.1) {
          probki = 0;
          kostki = 0;
        }
        if (!probki) odniesienie = biodro;
        probki++;
        if (id === 'wspiecia') kostki += (p[15].y + p[16].y) / 8;
        return wynik(przerwa ? 'Przerwa w pomiarze. Ustaw się ponownie.' : 'Kalibracja. Pozostań w miejscu.');
      }
      if (klasyczny) {
        const w = klasyczny.krok(punkty.map((v) => pewny(v) ? v : null), t);
        licznik = w.licznik;
        czas = w.czas;
        return { ...wynik(''), ...w, stan: w.wskazowka === brak ? 'brak' : w.faza };
      }
      const poziomo = Math.abs(bark.x - biodro.x) > tu * 0.65;
      const pionowo = biodro.y - bark.y > tu * 0.65;
      const linia = baza.kat(bark, biodro, kostka);
      const kolana = pasuja.map(([,,, h, k, a]) => baza.kat(p[h], p[k], p[a]));
      let neutralnie = false;
      let aktywnie = false;
      let bok = '';
      let widok = true;
      switch (id) {
        case 'pompki': {
          const kat = baza.kat(bark, lokiec, dlon);
          widok = poziomo && linia > 145 && dlon.y > bark.y && Number.isFinite(kat);
          neutralnie = kat >= 155;
          aktywnie = kat <= 105;
          break;
        }
        case 'mostek': {
          const kat = baza.kat(bark, biodro, kolano);
          widok = poziomo && kolana[0] < 145 && kostka.y > kolano.y;
          neutralnie = kat <= 140;
          aktywnie = kat >= 160;
          break;
        }
        case 'plankBok':
          widok = poziomo && Math.abs(p[5].y - p[6].y) > tu * 0.25;
          aktywnie = linia >= 160 && kolana[0] >= 150;
          bok = strony[p[5].y > p[6].y ? 0 : 1];
          break;
        case 'jaskolka': {
          const delta = (p[15].y - p[16].y) / tu;
          widok = pionowo;
          aktywnie = Math.abs(delta) > 0.22 && kolana[delta > 0 ? 0 : 1] >= 150;
          if (aktywnie) bok = strony[delta > 0 ? 0 : 1];
          break;
        }
        case 'wspiecia': {
          const wznios = (kostki - (p[15].y + p[16].y) / 2) / tu;
          widok = pionowo && Math.min(...kolana) > 150 && Math.abs(p[15].y - p[16].y) < tu * 0.12;
          neutralnie = Math.abs(wznios) < 0.035;
          aktywnie = wznios > 0.08 && wznios < 0.3;
          break;
        }
        case 'wykrok':
          widok = pionowo && Math.abs(p[15].x - p[16].x) > tu * 0.65;
          neutralnie = Math.min(...kolana) >= 150;
          aktywnie = Math.min(...kolana) <= 108;
          // Strona bardziej zgiętego kolana, bez zgadywania przy symetrii.
          if (Math.abs(kolana[0] - kolana[1]) > 8) bok = strony[kolana[0] < kolana[1] ? 0 : 1];
          break;
        case 'wspinaczka': {
          const katy = boki.map(([b,,, h, k]) => baza.kat(p[b], p[h], p[k]));
          widok = poziomo;
          neutralnie = Math.min(...katy) > 140;
          aktywnie = Math.min(...katy) < 95 && Math.max(...katy) > 140;
          bok = strony[katy[0] < katy[1] ? 0 : 1];
          break;
        }
        case 'deadBug':
        case 'birdDog': {
          const gora = id === 'deadBug';
          const kierunek = gora ? -1 : 1;
          widok = poziomo;
          const pary = boki.map(([b, e, w, h], i) => {
            const [,,, hip, k, a] = boki[1 - i];
            const prosto = baza.kat(p[b], p[e], p[w]) > 140 && kolana[1 - i] > 145;
            const poziom = Math.abs(p[w].y - p[b].y) < tu * 0.4 && Math.abs(p[a].y - p[hip].y) < tu * 0.4;
            const przeciwnie = (p[w].x - p[b].x) * (p[a].x - p[hip].x) < 0;
            const bazaPary = kierunek * (p[w].y - p[b].y) > tu * 0.4 &&
              kierunek * (p[k].y - p[h].y) > tu * 0.25;
            return { ruch: prosto && poziom && przeciwnie, bazaPary };
          });
          neutralnie = pary.every((para) => para.bazaPary);
          aktywnie = pary[0].ruch !== pary[1].ruch;
          bok = strony[pary[0].ruch ? 0 : 1];
          break;
        }
      }
      if (!widok || !kolana.every(Number.isFinite)) {
        stan = 'ustawienie';
        dobra = false;
        ostatniaStrona = '';
        klatki = 0;
        strona = '';
        return wynik(widoki[id][1]);
      }
      if (czasowy) {
        if (aktywnie && dobra && bok === strona) czas += dt;
        dobra = aktywnie;
        strona = bok;
        stan = aktywnie ? 'utrzymanie' : 'ustawienie';
        return wynik(aktywnie ? 'Dobrze, trzymaj.' : widoki[id][1]);
      }
      if (!['gotowy', 'ruch'].includes(stan)) {
        if (!neutralnie) return wynik('Wróć do pozycji początkowej.');
        stan = 'gotowy';
      }
      if (stan === 'gotowy') {
        klatki = aktywnie ? klatki + 1 : 0;
        if (klatki >= 2) {
          stan = 'ruch';
          strona = bok;
        }
      } else if (stan === 'ruch' && neutralnie) {
        licznik++;
        powtorzenie = true;
        ostatniaStrona = strona;
        strona = '';
        klatki = 0;
        stan = 'gotowy';
      }
      return wynik('');
    }
    return { krok };
  }
  globalThis.BM_NEXT_POZA = { widoki, utworz };
})();
