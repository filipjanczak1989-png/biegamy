import '../vision/js/czeslaw-kamera.mjs';
import '../vision/poza.js';

// Jedyny odbiorca punktów. Eksport jawnie wylicza pola, bez wskazówek tekstowych,
// klatek, współrzędnych, surowych wyników modelu ani tablic z pozy.
export function adapterVision(wyslij) {
  const pomiar = globalThis.BM_NEXT_POZA.utworz('przysiad');
  let ostatnio = -Infinity;
  let pauza = false;
  let koniec = false;
  function zerwij() {
    pomiar.krok([], Math.max(0, ostatnio));
  }
  return {
    probka(p, t) {
      if (koniec || pauza || !Number.isFinite(t) || t < 0 || t <= ostatnio) return false;
      ostatnio = t;
      const poprawne = Array.isArray(p) && p.length === 17 ?
        Array.from(p, (v) => Number.isFinite(v?.score) && v.score <= 1 ? v : null) : [];
      const w = pomiar.krok(poprawne, t);
      const brak = !w.obecny || w.stan === 'brak';
      return wyslij({
        typ: brak ? 'utrata' : w.powtorzenie ? 'powtorzenie' : 'sylwetka',
        faza: brak ? 'brak' : w.stan,
        jakosc: w.jakosc,
        strona: brak || !w.strona ? null : w.strona,
        licznik: w.licznik,
      });
    },
    pauza(wartosc) {
      if (koniec) return;
      pauza = wartosc;
      zerwij();
    },
    stop() {
      koniec = true;
      zerwij();
    },
  };
}
