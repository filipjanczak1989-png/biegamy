// ZRÓDŁO ZEGARKA (627b): źródło i urządzenie treningu z zegarka. Warunki API intervals.icu (pkt 11.2, Załącznik 1): flagi źródła i nazwę
// urządzenia zachowujemy i używamy do oznaczeń, a Garmin wymaga przy swoich danych podpisu „Garmin [model]”. intervals oddaje w aktywności
// pole source (np. GARMIN_CONNECT, COROS, POLAR, SUUNTO) i device_name (np. „Garmin Forerunner 965”). Import (intervals-sync, intervals-webhook,
// wydmuszka, wzbogacenie wpisu ręcznego) zapisuje je w training_logs.icu_zrodlo i icu_urzadzenie (migracja 20261282); szczegół treningu
// w profilu podpisuje trening z Garmina. Plik bez modułowych instrukcji (jak js/tekst.mjs): na stronie zwykły <script src>, w funkcjach Edge
// wczytanie ścieżką względną do js/zrodlo-zegarka.mjs, potem globalThis.BM_ZEGAREK.
// Podpis Garmina tylko przy pewności: źródło GARMIN_* albo nazwa urządzenia zaczynająca się od „Garmin”. Rozpoznanie wydmuszki
// (supabase/functions/_shared/wydmuszka.mjs, zGarmina) jest celowo szersze (nazwy modeli bez marki), bo tam pomyłka nie przypisuje cudzej marki.
// Długości jak w intervals_status (źródło 40, urządzenie 80) i w warunkach kolumn z migracji 20261282.
(function (g) {
  "use strict";
  var MAX_ZRODLO = 40, MAX_URZADZENIE = 80;
  var NAZWA_GARMIN = /^garmin(?![a-z0-9])/i;
  /** tekst bez znaków sterujących i podwójnych odstępów, przycięty po znakach (nie po połówkach par UTF-16); pusty albo brak = null */
  function czysty(v, max) {
    if (v == null || typeof v === "object") return null;
    var t = String(v), s = "", i, k;
    for (i = 0; i < t.length; i++) { k = t.charCodeAt(i); s += (k < 32 || k === 127) ? " " : t.charAt(i); }
    s = s.replace(/\s+/g, " ").trim();
    if (!s) return null;
    return Array.from(s).slice(0, max).join("").trim();
  }
  /** pole source aktywności z intervals, wielkimi literami (GARMIN_CONNECT, COROS, …); brak = null */
  function zrodlo(a) { var s = czysty(a && a.source, MAX_ZRODLO); return s ? s.toUpperCase() : null; }
  /** pole device_name aktywności z intervals, jak przyszło (po oczyszczeniu); brak = null */
  function urzadzenie(a) { return czysty(a && a.device_name, MAX_URZADZENIE); }
  /** dwa pola wiersza training_logs */
  function pola(a) { return { icu_zrodlo: zrodlo(a), icu_urzadzenie: urzadzenie(a) }; }
  /** podpis przy treningu: „Garmin <model>” dla danych z Garmina (flaga źródła albo nazwa urządzenia zaczyna się od Garmin), samo „Garmin”,
      gdy modelu brak; trening spoza Garmina = "" (bez podpisu) */
  function podpis(icuZrodlo, icuUrzadzenie) {
    var z = (czysty(icuZrodlo, MAX_ZRODLO) || "").toUpperCase(), u = czysty(icuUrzadzenie, MAX_URZADZENIE) || "";
    if (z.indexOf("GARMIN") !== 0 && !NAZWA_GARMIN.test(u)) return "";
    var model = u.replace(NAZWA_GARMIN, "").replace(/^[\s:,-]+/, "").trim();
    return model ? "Garmin " + model : "Garmin";
  }
  g.BM_ZEGAREK = Object.freeze({ MAX_ZRODLO: MAX_ZRODLO, MAX_URZADZENIE: MAX_URZADZENIE, zrodlo: zrodlo, urzadzenie: urzadzenie, pola: pola, podpis: podpis });
})(globalThis);
