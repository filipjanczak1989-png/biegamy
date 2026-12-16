/* Czasy etapów funkcji Czesława (blizna 625): ile milisekund zajęła sesja, baza, model albo dostawca głosu.
   Do strony idą w nagłówku x-czeslaw-czasy jako "nazwa=liczba;nazwa=liczba". Same stałe nazwy etapów i liczby, nigdy treść rozmowy.
   CZYSTE FUNKCJE: zegar podaje index.ts. Bez zegara stoper nic nie mierzy i nagłówek jest pusty. */

const NAZWA_ETAPU = /^[a-z]{1,12}$/;
const ETAPOW_MAX = 8;
const MS_MAX = 600000;

function ms(v) {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= 0 ? Math.min(n, MS_MAX) : null;
}

/** Stoper etapów: etap(nazwa) zapisuje czas od poprzedniego etapu, ustaw(nazwa, ms) wpisuje czas zmierzony gdzie indziej. */
function stoper(teraz) {
  const maZegar = typeof teraz === "function";
  const czasy = {};
  const odczyt = () => { const n = Number(teraz()); return Number.isFinite(n) ? n : 0; };
  let t = maZegar ? odczyt() : 0;
  const wpisz = (nazwa, wartosc) => {
    const w = ms(wartosc);
    if (w === null || !NAZWA_ETAPU.test(String(nazwa))) return;
    if (!(nazwa in czasy) && Object.keys(czasy).length >= ETAPOW_MAX) return;
    czasy[nazwa] = Math.min(MS_MAX, (czasy[nazwa] || 0) + w);
  };
  return {
    etap(nazwa) { if (!maZegar) return; const n = odczyt(); wpisz(nazwa, n - t); t = n; },
    ustaw(nazwa, wartosc) { if (maZegar) wpisz(nazwa, wartosc); },
    wynik() { return { ...czasy }; },
  };
}

/** Napis do nagłówka: "sesja=12;baza=30". Wpis o złej nazwie albo liczbie wypada; nic do pokazania = "". */
function naglowekCzasow(czasy) {
  if (!czasy || typeof czasy !== "object" || Array.isArray(czasy)) return "";
  const w = [];
  for (const [nazwa, wartosc] of Object.entries(czasy)) {
    const liczba = typeof wartosc === "number" ? ms(wartosc) : null;
    if (liczba === null || !NAZWA_ETAPU.test(nazwa) || w.length >= ETAPOW_MAX) continue;
    w.push(nazwa + "=" + liczba);
  }
  return w.join(";");
}

export { NAZWA_ETAPU, ETAPOW_MAX, MS_MAX, stoper, naglowekCzasow };
