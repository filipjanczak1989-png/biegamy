// JEDZENIE, PALIWO NA DZIŚ (blizna-568, Filip 10.12.2026). Plik BEZ import/export (globalThis.BM_JEDZENIE_PALIWO), zwykły <script src>.
// Karta na górze Jedzenia mówi, co zwykle pasuje do dnia z planu: Przed, W trakcie, Po. Wzór: js/forma-zdanie.mjs (stałe osobno, jedna funkcja).
// Zmiana brzmienia to JEDNA linia w TEKSTY. Kolejność rozstrzygania: start dziś, start jutro, typ treningu z planu, dzień wolny, brak planu.
// Ten plik niczego nie liczy z posiłków ani z wagi i niczego nie ocenia: dostaje datę, wiersze planu i daty startów.
(function (g) {
  "use strict";
  var KATEGORIE = {
    lekki: "lekki",
    jakosci: "jakosci",
    dlugi: "dlugi",
    przedStartem: "przed-startem",
    start: "start",
    wolny: "wolny",
    brak: "brak-planu"
  };
  // wiersze: [Przed, W trakcie, Po]; tekst: jeden tekst zamiast trzech wierszy
  var TEKSTY = {
    "lekki": {
      nazwa: "Dzień lekki",
      wiersze: [
        "Jedz normalnie. Jeśli biegasz rano, wystarczy banan albo kromka z miodem i kilka łyków wody.",
        "Do godziny spokojnego biegu wystarczy woda, a często i ona nie jest potrzebna.",
        "Zwykły posiłek o zwykłej porze. Nie musisz niczego nadrabiać."
      ]
    },
    "jakosci": {
      nazwa: "Dzień jakości",
      wiersze: [
        "Ostatni większy posiłek 2 do 3 godzin przed: ryż, makaron, kasza albo pieczywo z czymś lekkim. Godzinę przed najwyżej banan lub bułka z dżemem. Tłuste i ciężkie zostaw na później.",
        "Woda małymi łykami między odcinkami. Przy sesji dłuższej niż 75 minut weź coś słodkiego na drugą połowę.",
        "W ciągu dwóch godzin zjedz normalny posiłek z węglowodanami i białkiem, na przykład ryż z kurczakiem albo makaron z twarogiem. Wypij więcej niż zwykle."
      ]
    },
    "dlugi": {
      nazwa: "Dzień długi",
      wiersze: [
        "Śniadanie 2 do 3 godzin przed biegiem: owsianka, bułki z miodem lub dżemem, ryż na mleku. Tylko to, co już jadłeś przed długim biegiem.",
        "Pij od początku, małymi łykami. Mniej więcej od 45. minuty jedz coś słodkiego co 30 do 40 minut: żel, banan, daktyle, żelki. Długi bieg to też trening jedzenia w ruchu.",
        "Zacznij od picia i czegoś małego od razu: banan, kakao, bułka. Pełny posiłek z węglowodanami i białkiem w ciągu dwóch godzin."
      ]
    },
    "przed-startem": {
      nazwa: "Dzień przed startem",
      tekst: "Więcej węglowodanów na talerzu niż zwykle: makaron, ryż, ziemniaki, pieczywo. Mniej surowych warzyw, strączków, tłustego i ostrego. Kolacja o zwykłej porze, bez przejadania się. Nic nowego. Pij regularnie przez cały dzień."
    },
    "start": {
      nazwa: "Dzień startu",
      wiersze: [
        "Śniadanie 3 godziny przed startem, dokładnie takie jak przed długimi biegami. Potem tylko woda małymi łykami, ewentualnie banan godzinę przed.",
        "Do 10 km wystarczy woda na punktach. Półmaraton i dłużej: jedz i pij tak, jak ćwiczyłeś na treningach, od początku, a nie dopiero gdy zabraknie sił.",
        "Pij i zjedz od razu po mecie cokolwiek, co wejdzie. Porządny posiłek, gdy wróci apetyt."
      ]
    },
    "wolny": {
      nazwa: "Dzień wolny",
      tekst: "Dzień bez biegania to też część treningu. Jedz normalnie, do syta i regularnie."
    },
    "brak-planu": {
      nazwa: "Brak planu",
      tekst: "Nie masz dziś nic w planie. Gdy dodasz trening, podpowiemy, co pasuje przed nim i po nim."
    }
  };
  var MOMENTY = ["Przed", "W trakcie", "Po"];
  var STOPKA = "To ogólne wskazówki, nie dieta. Przy alergii, chorobie albo lekach decyduje lekarz lub dietetyk.";

  // Typ wiersza planu (trainings.type) na kategorię treningu. Siła i sprawność (wzmacniający) to dzień lekki, tak samo spokojny, regeneracja i zastępczy.
  function kategoriaTypu(typ) {
    var t = String(typ == null ? "" : typ).toLowerCase();
    if (!t.trim()) return null;
    if (t.indexOf("odpoczyn") >= 0 || t.indexOf("wolne") >= 0) return KATEGORIE.wolny;
    if (t.indexOf("start") >= 0 || t.indexOf("wyścig") >= 0 || t.indexOf("wyscig") >= 0) return KATEGORIE.start;
    if (t.indexOf("długi") >= 0 || t.indexOf("dlugi") >= 0 || t.indexOf("wybieganie") >= 0) return KATEGORIE.dlugi;
    if (t.indexOf("tempo") >= 0 || t.indexOf("interwa") >= 0 || t.indexOf("progresj") >= 0) return KATEGORIE.jakosci;
    return KATEGORIE.lekki;
  }
  var SILA = {}; SILA[KATEGORIE.dlugi] = 3; SILA[KATEGORIE.jakosci] = 2; SILA[KATEGORIE.lekki] = 1;

  function jutro(dzien) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dzien || ""));
    if (!m) return null;
    return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3] + 1)).toISOString().slice(0, 10);
  }
  function dzien10(x) { return typeof x === "string" ? x.slice(0, 10) : ""; }

  // dzis: "RRRR-MM-DD"; treningi: wiersze planu [{date, type, status}] (dziś i jutro; status "missed" się nie liczy); starty: daty celów startowych
  function kategoria(dzis, treningi, starty) {
    var wiersze = Array.isArray(treningi) ? treningi.filter(function (w) { return w && w.status !== "missed"; }) : [];
    var daty = (Array.isArray(starty) ? starty : []).map(dzien10);
    var j = jutro(dzis), kat = function (d) { return wiersze.filter(function (w) { return dzien10(w.date) === d; }).map(function (w) { return kategoriaTypu(w.type); }).filter(Boolean); };
    var dzisiaj = kat(dzis), jutrzejsze = kat(j);
    if (daty.indexOf(dzis) >= 0 || dzisiaj.indexOf(KATEGORIE.start) >= 0) return KATEGORIE.start;
    if (daty.indexOf(j) >= 0 || jutrzejsze.indexOf(KATEGORIE.start) >= 0) return KATEGORIE.przedStartem;
    var najmocniejszy = null;
    dzisiaj.forEach(function (k) { if (SILA[k] && (!najmocniejszy || SILA[k] > SILA[najmocniejszy])) najmocniejszy = k; });
    if (najmocniejszy) return najmocniejszy;
    if (dzisiaj.indexOf(KATEGORIE.wolny) >= 0) return KATEGORIE.wolny;
    return KATEGORIE.brak;
  }

  // → { kategoria, nazwa, wiersze: [[moment, tekst], ...] albo null, tekst: jeden tekst albo null, stopka }
  function paliwo(dzis, treningi, starty) {
    var k = kategoria(dzis, treningi, starty), t = TEKSTY[k];
    return {
      kategoria: k,
      nazwa: t.nazwa,
      wiersze: t.wiersze ? t.wiersze.map(function (txt, i) { return [MOMENTY[i], txt]; }) : null,
      tekst: t.tekst || null,
      stopka: STOPKA
    };
  }

  g.BM_JEDZENIE_PALIWO = { KATEGORIE: KATEGORIE, TEKSTY: TEKSTY, MOMENTY: MOMENTY, STOPKA: STOPKA, kategoriaTypu: kategoriaTypu, kategoria: kategoria, paliwo: paliwo };
})(globalThis);
