/* CORS funkcji Czesława (blizna 625d): czeslaw i czeslaw-glos.
   Zgodę dostają tylko strony BiegaMy: te same dwie domeny co w pozostałych funkcjach wołanych z przeglądarki (akcja-licznik, firma-panel…).
   Inna strona nie dostaje nagłówka zgody, więc przeglądarka nie odda jej odpowiedzi. Przed 625d była tu gwiazdka (każda strona).
   Access-Control-Max-Age: przeglądarka pamięta zgodę na zapytanie wstępne (OPTIONS) przez 2 godziny. Bez tego nagłówka Chrome pamięta ją
   5 sekund, więc prawie każde pytanie i każde nagranie zaczynało się od osobnego zapytania OPTIONS.
   Vary: Origin, bo nagłówek zgody zależy od strony, która pyta.
   CZYSTA FUNKCJA (bez Deno): testowana w node, podłączana w index.ts obu funkcji. */

const ZRODLA = Object.freeze(["https://biegamy.run", "https://run.biegamy.app"]);
const PAMIEC_ZGODY_S = 7200;

/** Nagłówki CORS dla jednej odpowiedzi. origin: nagłówek Origin żądania (albo null). ujawnij: nagłówki odpowiedzi dostępne dla strony. */
function naglowkiCors(origin, ujawnij) {
  const h = {
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, content-type, x-client-info, apikey",
    "Access-Control-Max-Age": String(PAMIEC_ZGODY_S),
    "Vary": "Origin",
  };
  if (typeof ujawnij === "string" && ujawnij) h["Access-Control-Expose-Headers"] = ujawnij;
  if (typeof origin === "string" && ZRODLA.includes(origin)) h["Access-Control-Allow-Origin"] = origin;
  return h;
}

export { ZRODLA, PAMIEC_ZGODY_S, naglowkiCors };
