import './js/czeslaw-kamera.mjs';
import './poza.js';

// Filtr trzech kolejnych próbek odrzuca pojedynczy skok, nigdy nie odtwarza brakującego punktu.
const mediana = (a, b, c) => [a, b, c].sort((x, y) => x - y)[1];
const widac = (p) => globalThis.BM_CZESLAW_KAMERA.pewny(p) &&
  p.x >= 0 && p.x < 640 && p.y >= 0 && p.y < 480;

// Jeden obiekt na ćwiczenie. Po sesji należy porzucić obiekt razem z historią filtra.
export function obserwacja(id, odpoczynekMs = 5000) {
  if (!Number.isFinite(odpoczynekMs) || odpoczynekMs <= 0) throw new RangeError('Sprawdź próg przerwy.');
  const pomiar = globalThis.BM_NEXT_POZA.utworz(id);
  const strony = { lewa: 0, prawa: 0, wspolnie: 0 };
  let historia = [];
  let ostatnio = null;
  let faza;
  let od;
  let czas = 0;
  let seriaMs = 0;
  let poprzedniaStrona;
  let rozpoczal = false;

  return function krok(punkty, t) {
    if (!Number.isFinite(t) || t < 0 || (ostatnio !== null && t <= ostatnio)) return null;
    // Granica ciągłości zgodna z poza.js.
    const luka = ostatnio !== null && t - ostatnio > 750;
    ostatnio = t;
    if (luka) historia = [];
    const teraz = Array.from({ length: 17 }, (_, i) => {
      const p = punkty?.[i];
      return widac(p) ? { x: p.x, y: p.y, score: p.score } : null;
    });
    const filtr = teraz.map((p, i) => {
      const a = historia[0]?.[i];
      const b = historia[1]?.[i];
      if (!a || !b || !p) return p;
      return { ...p, x: mediana(a.x, b.x, p.x), y: mediana(a.y, b.y, p.y) };
    });
    historia = [teraz, historia[0]];
    const w = pomiar.krok(filtr, t);
    const trzyma = w.stan === 'utrzymanie';
    const ruch = w.stan === 'ruch' || w.stan === 'dol' || w.stan === 'zejscie';
    const strona = (ruch || trzyma || w.powtorzenie) && w.strona ? w.strona : null;
    const klucz = strona ?? 'wspolnie';
    if (luka || faza !== w.stan || w.powtorzenie || poprzedniaStrona !== strona) od = t;
    faza = w.stan;
    poprzedniaStrona = strona;
    const przyrost = w.czas - czas;
    czas = w.czas;
    seriaMs = trzyma && przyrost > 0 ? seriaMs + przyrost : 0;
    if (trzyma) strony[klucz] += przyrost;
    if (w.powtorzenie) strony[klucz]++;
    const utrata = luka || faza === 'brak' || w.przerwa;
    if (utrata) rozpoczal = false;
    if (trzyma || ruch || w.powtorzenie) rozpoczal = true;
    const odpoczywa = rozpoczal && !trzyma && !ruch && t - od >= odpoczynekMs;
    return {
      faza: w.powtorzenie ? 'powrot' : faza,
      strona, seriaMs, czasMs: czas, licznik: w.licznik,
      jednostka: w.czasowy ? 'ms' : 'powtórzenia',
      strony: { ...strony },
      przerwa: utrata ? 'pomiar' : odpoczywa ? 'odpoczynek' : null,
    };
  };
}
