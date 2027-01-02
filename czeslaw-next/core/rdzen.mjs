import { glos } from '../voice/glos.mjs';
import { symulacja } from '../run/symulator.mjs';
import { dozwolone, katalog, priorytet, wypowiedz } from './reguly.mjs';

const odcinki = ['rozgrzewka', 'odcinek', 'odpoczynek', 'odcinek', 'schlodzenie'];
const kody = Object.keys(katalog);
const pozy = {
  bezczynnosc: 'gotowy', rozmowa: 'slucha', trening: 'skupienie',
  wynik: 'brawo', analiza: 'mysli', oddech: 'gotowy', alarm: 'zdziwienie',
};

// Jedna instancja na użytkownika. Jedynym odbiorcą dźwięku jest przekazany
// wykonawca. Obserwatorzy dostają wyłącznie migawki, bez poleceń wykonawczych.
export function rdzen(wykonaj = () => {}) {
  const kanal = glos(katalog);
  const obserwatorzy = new Set();
  const kolejka = [];
  const historia = [];
  let trwa = false;
  let wyjscieDostepne = true;
  let bieg = null;
  let s = pusty(1);
  function pusty(sesja) {
    return {
      sesja, tryb: 'bezczynnosc', pauza: false, ukonczony: false, zamkniety: false,
      ms: 0, m: 0, etap: null, technika: null, napis: '', id: null,
    };
  }
  function stan() {
    const poza = s.napis ? 'mowi' : s.pauza ? 'zegarek' : pozy[s.tryb];
    return Object.freeze({ ...s, poza, glos: Object.freeze(kanal.stan()) });
  }

  // Bez tekstu wejściowego, danych uczestnika ani treści wyjątków.
  function slad(modul, kod) {
    historia.push(Object.freeze({ modul, kod, tryb: s.tryb, sesja: s.sesja }));
    if (historia.length > 24) historia.shift();
  }

  function glosnik(e) {
    for (const efekt of kanal.przyjmij(e)) {
      if (efekt.typ === 'przygotuj') {
        // W demie bufor przechowuje kod kwestii, nie nagranie ani dane użytkownika.
        const indeks = kody.indexOf(efekt.klucz);
        if (indeks < 0 || !wypowiedz(efekt.klucz, s)) {
          glosnik({ typ: 'blad', id: efekt.id });
          continue;
        }
        glosnik({ typ: 'gotowe', id: efekt.id, audio: Uint8Array.of(indeks) });
      } else if (efekt.typ === 'odtworz') {
        const klucz = kody[efekt.audio[0]];
        const tekst = wypowiedz(klucz, s);
        if (!tekst || kanal.stan().aktywna !== klucz) {
          slad('Safety', 'odmowa');
          glosnik({ typ: 'blad', id: efekt.id });
          continue;
        }
        s.id = efekt.id;
        try {
          wykonaj({ typ: 'mowa', sesja: s.sesja, id: efekt.id, tekst });
        } catch {
          slad('Voice', 'blad');
          s.id = null;
          glosnik({ typ: 'blad', id: efekt.id });
        }
      } else if (efekt.typ === 'anuluj') {
        s.id = null;
        try {
          wykonaj({ typ: 'anuluj', id: efekt.id, sesja: s.sesja });
        } catch {
          slad('Voice', 'blad');
          // Nie otwieramy drugiego kanału, gdy zatrzymanie pierwszego się nie powiodło.
          wyjscieDostepne = false;
        }
      } else if (efekt.typ === 'napis') {
        const tekst = wypowiedz(kanal.stan().aktywna, s);
        s.napis = tekst && tekst === efekt.tekst ? tekst : '';
      }
    }
  }

  function powiedz(klucz) {
    if (!wyjscieDostepne || !wypowiedz(klucz, s)) {
      slad('Safety', 'odmowa');
      return;
    }
    glosnik({ typ: 'powiedz', klucz });
  }
  function wycisz() {
    glosnik({ typ: 'przerwij' });
    s.napis = '';
    s.id = null;
  }
  function zmien(tryb) {
    wycisz();
    s.sesja++;
    s.tryb = tryb;
    s.technika = null;
  }
  function aktualizuj(w) {
    s.ms = w.ms;
    s.m = w.m;
    s.etap = odcinki[w.etap] ?? null;
    s.pauza = w.pauza;
    s.ukonczony = w.zakonczony;
  }

  function zastosuj(zrodlo, e) {
    if (!dozwolone(zrodlo, e, s)) {
      slad('Safety', 'odmowa');
      return;
    }
    if (zrodlo === 'audio') {
      if (e.typ === 'awaria') {
        slad('Voice', 'blad');
        return;
      }
      if (e.typ !== 'start') s.id = null;
      glosnik(e);
      slad('Voice', e.typ);
      return;
    }
    if (['stop', 'zamknij', 'bol'].includes(e.typ)) {
      kolejka.length = 0;
      wycisz();
      bieg?.stop();
      bieg = null;
      s = pusty(s.sesja + 1);
      if (e.typ === 'zamknij') {
        glosnik({ typ: 'zamknij' });
        s.zamkniety = true;
      } else if (e.typ === 'bol') {
        s.tryb = 'alarm';
        powiedz('bol');
      }
    } else if (e.typ === 'przerwij') {
      kolejka.length = 0;
      wycisz();
      if (s.tryb === 'rozmowa') s.sesja++;
    } else if (e.typ === 'trening') {
      zmien('trening');
      bieg = symulacja('odcinki');
      aktualizuj(bieg.krok({ tempo: 300, puls: 140 }));
      powiedz(s.etap);
    } else if (e.typ === 'tik') {
      const poprzedni = s.etap;
      // Jeden krok panelu to pięć symulowanych sekund. Wszystkie obliczenia wykonuje Run.
      aktualizuj(bieg.krok({ tempo: 300, puls: 140 }, 5));
      if (s.ukonczony) {
        bieg = null;
        zmien('wynik');
        powiedz('meta');
      } else if (s.etap !== poprzedni) {
        wycisz();
        powiedz(s.etap);
      }
    } else if (e.typ === 'pauza' || e.typ === 'wznow') {
      zmien('trening');
      aktualizuj(e.typ === 'pauza' ? bieg.pauza() : bieg.wznow());
      powiedz(e.typ);
    } else if (e.typ === 'pytanie' || e.typ === 'odpowiedz') {
      powiedz('razem');
    } else if (e.typ === 'oddech') {
      zmien('oddech');
      s.technika = e.technika;
      powiedz(e.technika);
    } else if (e.typ === 'rozmowa' || e.typ === 'analiza') {
      zmien(e.typ);
      powiedz(e.typ === 'rozmowa' ? 'witaj' : 'analiza');
    }
    if (e.typ !== 'tik' || s.ukonczony) slad(zrodlo === 'zegar' ? 'Run' : 'Core', e.typ);
  }

  // Priorytet obowiązuje w paczce oraz podczas obsługi zwrotnych zdarzeń.
  // Sortowanie stabilne zachowuje kolejność zdarzeń tej samej rangi.
  function wyslij(zrodlo, paczka) {
    if (s.zamkniety) return;
    for (const wejscie of paczka) {
      const e = { ...wejscie };
      const waga = priorytet(zrodlo, e);
      if (waga === null) slad('Safety', 'odmowa');
      else kolejka.push({ zrodlo, e, waga });
    }
    if (trwa) return;
    trwa = true;
    try {
      do {
        kolejka.sort((a, b) => a.waga - b.waga);
        const zadanie = kolejka.shift();
        if (zadanie) zastosuj(zadanie.zrodlo, zadanie.e);
        const widok = stan();
        for (const odbiorca of obserwatorzy) {
          try { odbiorca(widok); } catch { slad('Panel', 'blad'); }
        }
        if (s.zamkniety) obserwatorzy.clear();
      } while (kolejka.length && !s.zamkniety);
    } finally {
      trwa = false;
    }
  }

  return {
    stan,
    diagnostyka: () => historia.slice(),
    obserwuj(fn) {
      if (!s.zamkniety) obserwatorzy.add(fn);
      return () => obserwatorzy.delete(fn);
    },
    panel: (...e) => wyslij('panel', e),
    model: (e) => wyslij('model', [e]),
    audio: (e) => wyslij('audio', [e]),
    tik: (sesja) => wyslij('zegar', [{ typ: 'tik', sesja }]),
  };
}
