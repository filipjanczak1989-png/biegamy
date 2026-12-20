import { rdzen } from '../core/rdzen.mjs';
import { bramka, nadajnik } from './bramka.mjs';

// Rozszerzenie Core o stan serii. Jedyna instancja rdzenia obsługuje Safety,
// kolejkę, instrukcje, pauzę i głos. Nie podłączamy zegara ani próbek biegu.
export function seria(sesja, { wykonaj, pokaz, zwolnij, wstrzymaj, odrzuc, blad }) {
  const core = rdzen(wykonaj);
  let ekran = 'recepcja';
  let sposob = null;
  let faza = null;
  let jakosc = null;
  let strona = null;
  let wynik = 0;
  let koniec = false;
  const panel = (typ) => core.panel({ typ });
  function stan() {
    const s = core.stan();
    const poza = ekran === 'wynik' ? 'brawo' :
      s.napis || s.pauza || ekran !== 'trening' ? s.poza :
      faza === 'brak' ? 'slucha' : wynik > 0 && wynik <= 99 ? 'liczy' : 'skupienie';
    return Object.freeze({
      ekran, sposob, faza, jakosc, strona, wynik, poza, pauza: s.pauza,
      napis: s.napis, aktywnyGlos: s.id !== null, oczekuje: s.glos.oczekuje,
    });
  }
  function odswiez() { pokaz(stan()); }
  const porty = bramka(sesja, przyjmij, odrzuc);
  function zakoncz(podsumuj) {
    koniec = true;
    porty.zamknij();
    panel('zamknij');
    zwolnij();
    ekran = podsumuj ? 'wynik' : 'recepcja';
    if (!podsumuj) {
      wynik = 0;
      sposob = null;
    }
    faza = jakosc = strona = null;
  }
  function pomiar(e) {
    if (ekran !== 'trening' || sposob !== 'kamera' || core.stan().pauza) return false;
    if (e.faza === 'dol' && !['gora', 'zejscie', 'dol'].includes(faza)) return false;
    if (e.faza === 'zejscie' && !['gora', 'zejscie'].includes(faza)) return false;
    if (e.typ === 'powtorzenie') {
      // Vision jest jedynym licznikiem. Weryfikujemy pełny powrót i ciągłość.
      if (faza !== 'dol' || e.licznik !== wynik + 1) return false;
    } else if (e.licznik !== wynik) return false;
    wynik = e.licznik;
    faza = e.faza;
    jakosc = e.jakosc;
    strona = e.strona;
    return true;
  }
  function przyjmij(z, e) {
    const s = core.stan();
    if (koniec) return false;
    if (z === 'audio') {
      if (s.id !== e.id || e.generacja !== s.sesja) return false;
      if (e.typ === 'blad' || e.typ === 'awaria') blad();
      core.audio({ typ: e.typ, sesja: e.generacja, id: e.id });
    } else if (z === 'vision') {
      if (!pomiar(e)) return false;
    } else if (z === 'system' && e.typ === 'ukrycie') {
      zakoncz(false);
    } else if (z === 'system' && e.typ === 'koniecKamery') {
      if (sposob !== 'kamera' || ekran !== 'trening') return false;
      if (wynik) zakoncz(true);
      else {
        panel('stop');
        ekran = 'wybor';
        sposob = faza = jakosc = strona = null;
      }
    } else if (e.typ === 'stop' || e.typ === 'powrot') {
      zakoncz(e.typ === 'stop' && ekran === 'trening');
    } else if (e.typ === 'bol') {
      if (ekran === 'alarm') return false;
      ekran = 'alarm';
      zwolnij(false);
      panel('bol');
    } else if (e.typ === 'przerwij') {
      panel('przerwij');
    } else if (e.typ === 'start' && ekran === 'recepcja') {
      ekran = 'sesja';
      panel('rozmowa');
    } else if (e.typ === 'przysiad' && ekran === 'sesja') {
      ekran = 'wybor';
      panel('przerwij');
    } else if (['recznie', 'kamera'].includes(e.typ) && ekran === 'wybor') {
      ekran = 'trening';
      sposob = e.typ;
      faza = sposob === 'kamera' ? 'kalibracja' : null;
      panel('trening');
    } else if (e.typ === 'dodaj' && sposob === 'recznie' && ekran === 'trening' && !s.pauza) {
      // Osobny tryb deklaracji użytkownika bez uruchamiania detektora.
      wynik++;
    } else if (ekran === 'trening' && (e.typ === 'pauza' && !s.pauza || e.typ === 'wznow' && s.pauza)) {
      wstrzymaj(e.typ === 'pauza');
      if (sposob === 'kamera') {
        faza = 'kalibracja';
        jakosc = strona = null;
      }
      panel(e.typ);
    } else return false;
    odswiez();
    return true;
  }
  // Żaden port nie przyjmuje treści od modelu. Panel i źródła asynchroniczne
  // zachowują własne numery do końca tej konkretnej sesji.
  return {
    stan, porty,
    panel: nadajnik(sesja, porty.panel),
    system: nadajnik(sesja, porty.system),
    audio: nadajnik(sesja, porty.audio),
  };
}
