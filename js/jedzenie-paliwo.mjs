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

  // dzis: "RRRR-MM-DD"; treningi: wiersze planu [{date, type, status}] (dziś i jutro; statusy "missed" i "excused" się nie liczą); starty: daty celów startowych
  function kategoria(dzis, treningi, starty) {
    var wiersze = Array.isArray(treningi) ? treningi.filter(function (w) { return w && w.status !== "missed" && w.status !== "excused"; }) : [];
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

  // ── PRZEPISY (blizna-570): pory z tabeli przepisy_reczne, dobór do kategorii dnia, limity z migracji 20261261, komunikaty błędów ──
  var PORY = {
    przed_treningiem: "Przed treningiem",
    po_treningu: "Po treningu",
    po_dlugim_biegu: "Po długim biegu",
    dzien_przed_startem: "Dzień przed startem",
    dzien_odpoczynku: "Dzień odpoczynku",
    na_co_dzien: "Na co dzień"
  };
  // kategoria dnia → pory przepisów, które do niej pasują (przepisy z pasującą porą idą pierwsze, reszta za nimi)
  var PORY_DNIA = {
    "lekki": ["przed_treningiem", "po_treningu", "na_co_dzien"],
    "jakosci": ["przed_treningiem", "po_treningu"],
    "dlugi": ["przed_treningiem", "po_dlugim_biegu", "po_treningu"],
    "przed-startem": ["dzien_przed_startem"],
    "start": ["przed_treningiem", "po_dlugim_biegu"],
    "wolny": ["dzien_odpoczynku", "na_co_dzien"],
    "brak-planu": ["na_co_dzien"]
  };
  var LIMITY = { tytul: 120, opis: 400, skladniki: 60, skladnikZnakow: 400, kroki: 40, krokZnakow: 1000, czasMax: 1440, porcjeMin: 1, porcjeMax: 50, zdjecieBajty: 1048576 };

  function przepisPasuje(przepis, kategoriaDnia) {
    var pasujace = PORY_DNIA[kategoriaDnia];
    if (!pasujace || !przepis || !Array.isArray(przepis.pory)) return false;
    return przepis.pory.some(function (p) { return pasujace.indexOf(p) >= 0; });
  }
  // stabilnie: najpierw pasujące do dnia (w kolejności z listy), potem reszta (w kolejności z listy); bez kategorii kolejność bez zmian
  function uporzadkujPrzepisy(przepisy, kategoriaDnia) {
    var lista = Array.isArray(przepisy) ? przepisy.slice() : [];
    if (!PORY_DNIA[kategoriaDnia]) return lista;
    return lista.filter(function (p) { return przepisPasuje(p, kategoriaDnia); }).concat(lista.filter(function (p) { return !przepisPasuje(p, kategoriaDnia); }));
  }

  function czyscListe(lista) {
    return (Array.isArray(lista) ? lista : []).map(function (x) { return String(x == null ? "" : x).trim(); }).filter(function (x) { return x.length > 0; });
  }
  function liczbaCalkowita(x) {
    if (x === "" || x == null) return null;
    var n = Number(x);
    return isFinite(n) && Math.floor(n) === n ? n : NaN;
  }
  // formularz: { tytul, opis, skladniki[], kroki[], czas, porcje, pory[], opublikowany } → { ok, bledy: [zdania], wiersz: obiekt do zapisu }
  function sprawdzFormularz(f) {
    f = f || {};
    var bledy = [], tytul = String(f.tytul == null ? "" : f.tytul).trim(), opis = String(f.opis == null ? "" : f.opis).trim();
    var skladniki = czyscListe(f.skladniki), kroki = czyscListe(f.kroki), czas = liczbaCalkowita(f.czas), porcje = liczbaCalkowita(f.porcje);
    var pory = (Array.isArray(f.pory) ? f.pory : []).filter(function (p, i, a) { return a.indexOf(p) === i; });
    if (!tytul) bledy.push("Wpisz tytuł przepisu.");
    else if (tytul.length > LIMITY.tytul) bledy.push("Tytuł może mieć do " + LIMITY.tytul + " znaków.");
    if (opis.length > LIMITY.opis) bledy.push("Opis może mieć do " + LIMITY.opis + " znaków.");
    if (skladniki.length > LIMITY.skladniki) bledy.push("Składników może być do " + LIMITY.skladniki + ".");
    if (skladniki.some(function (x) { return x.length > LIMITY.skladnikZnakow; })) bledy.push("Jeden składnik może mieć do " + LIMITY.skladnikZnakow + " znaków.");
    if (kroki.length > LIMITY.kroki) bledy.push("Kroków może być do " + LIMITY.kroki + ".");
    if (kroki.some(function (x) { return x.length > LIMITY.krokZnakow; })) bledy.push("Jeden krok może mieć do " + LIMITY.krokZnakow + " znaków.");
    if (czas !== null && (isNaN(czas) || czas < 0 || czas > LIMITY.czasMax)) bledy.push("Czas to liczba minut od 0 do " + LIMITY.czasMax + ".");
    if (porcje !== null && (isNaN(porcje) || porcje < LIMITY.porcjeMin || porcje > LIMITY.porcjeMax)) bledy.push("Porcje to liczba od " + LIMITY.porcjeMin + " do " + LIMITY.porcjeMax + ".");
    if (pory.some(function (p) { return !Object.prototype.hasOwnProperty.call(PORY, p); })) bledy.push("Wybrana pora jest nieznana.");
    if (f.opublikowany && (!skladniki.length || !kroki.length)) bledy.push("Żeby opublikować przepis, dodaj co najmniej jeden składnik i jeden krok.");
    return {
      ok: bledy.length === 0,
      bledy: bledy,
      wiersz: { tytul: tytul, opis: opis || null, skladniki: skladniki, kroki: kroki, czas_min: czas, porcje: porcje, pory: pory, opublikowany: !!f.opublikowany }
    };
  }

  // błąd z bazy albo ze Storage na zwykłe zdanie (nazwy ograniczeń z migracji 20261261 i 20261262)
  function zdanieBledu(err) {
    var tekst = String(err && (err.message || err.error_description || err.error || err.details) || err || "") + " " + String(err && err.code || "") + " " + String(err && err.statusCode || "");
    var t = tekst.toLowerCase();
    var wg = [
      ["przepisy_reczne_tytul_check", "Tytuł musi mieć od 1 do " + LIMITY.tytul + " znaków."],
      ["przepisy_reczne_opis_check", "Opis może mieć do " + LIMITY.opis + " znaków."],
      ["przepisy_reczne_czas_check", "Czas to liczba minut od 0 do " + LIMITY.czasMax + "."],
      ["przepisy_reczne_porcje_check", "Porcje to liczba od " + LIMITY.porcjeMin + " do " + LIMITY.porcjeMax + "."],
      ["przepisy_reczne_pory_check", "Wybrana pora jest nieznana."],
      ["przepisy_reczne_sciezka_check", "Nazwa pliku ze zdjęciem jest nieprawidłowa. Spróbuj wybrać zdjęcie jeszcze raz."],
      ["przepisy_reczne_skladniki_check", "Składniki: do " + LIMITY.skladniki + " pozycji, każda od 1 do " + LIMITY.skladnikZnakow + " znaków."],
      ["przepisy_reczne_kroki_check", "Kroki: do " + LIMITY.kroki + " pozycji, każdy od 1 do " + LIMITY.krokZnakow + " znaków."],
      ["przepisy_reczne_publikacja_check", "Żeby opublikować przepis, dodaj co najmniej jeden składnik i jeden krok."]
    ];
    for (var i = 0; i < wg.length; i++) if (t.indexOf(wg[i][0]) >= 0) return wg[i][1];
    if (t.indexOf("row-level security") >= 0 || t.indexOf("row level security") >= 0 || t.indexOf("42501") >= 0 || t.indexOf("unauthorized") >= 0) return "Przepisy mogą zapisywać tylko moderatorzy.";
    if (t.indexOf("exceeded the maximum") >= 0 || t.indexOf("too large") >= 0 || t.indexOf("413") >= 0 || t.indexOf("payload") >= 0) return "Zdjęcie jest za duże. Wybierz mniejsze.";
    if (t.indexOf("mime") >= 0 || t.indexOf("415") >= 0 || t.indexOf("not supported") >= 0) return "To zdjęcie ma nieobsługiwany format. Wybierz zdjęcie z galerii albo zrób je aparatem.";
    if (t.indexOf("already exists") >= 0 || t.indexOf("duplicate") >= 0 || t.indexOf("409") >= 0) return "Takie zdjęcie już istnieje. Spróbuj jeszcze raz.";
    if (t.indexOf("failed to fetch") >= 0 || t.indexOf("network") >= 0 || t.indexOf("timeout") >= 0) return "Brak połączenia. Spróbuj jeszcze raz za chwilę.";
    return "Nie udało się zapisać przepisu. Spróbuj jeszcze raz.";
  }

  // nazwa pliku w kubełku przepisy-zdjecia: ^[a-z0-9][a-z0-9_-]{0,80}\.jpg$
  function nazwaZdjecia(losowe) {
    var s = String(losowe == null ? Math.random().toString(36).slice(2) : losowe).toLowerCase().replace(/[^a-z0-9]/g, "");
    return "p" + (s || "0").slice(0, 40) + ".jpg";
  }
  var DRABINA = [[1280, 0.82], [1280, 0.7], [1024, 0.7], [1024, 0.58], [800, 0.58], [800, 0.45], [640, 0.45], [480, 0.4]];
  // rysuj(bok, jakosc) → Promise<Blob>: zwraca pierwszy wynik mieszczący się w limicie kubełka (1 MB) albo null
  function zmniejszDoLimitu(rysuj, limit) {
    var granica = limit || LIMITY.zdjecieBajty, i = 0;
    function dalej() {
      if (i >= DRABINA.length) return Promise.resolve(null);
      var krok = DRABINA[i++];
      return Promise.resolve(rysuj(krok[0], krok[1])).then(function (blob) {
        return blob && blob.size > 0 && blob.size <= granica ? blob : dalej();
      });
    }
    return dalej();
  }

  // ── GRUPY PRZEPISÓW I GRAFIKI (blizna-576) ──
  // Grafiki: assets/ui/jedzenie/. Karta Paliwa nie ma emblematu (baner dnia pokazuje typ dnia); w Tygodniu wiersz ma okrągłe zdjęcie z baner-<kategoria>.webp.
  // Grupy: assets/ui/jedzenie/grupa-<klucz>.webp (pliki dorabia okno 2; do czasu ich powstania kafel ma tło w kolorach marki).
  var KATALOG_GRAFIK = "assets/ui/jedzenie/";
  var GRAFIKI = { naglowek: "naglowek.webp", pustaSekcja: "pusta-sekcja.webp" };
  // ── BANER DNIA i TYDZIEŃ NA TALERZU (blizna-577) ──
  // Baner nagłówka: assets/ui/jedzenie/baner-<kategoria>.webp (zdjęcia jedzenia, blizna-588).
  function banerPaliwa(kategoria) {
    return TEKSTY[kategoria] ? KATALOG_GRAFIK + "baner-" + kategoria + ".webp" : null;
  }
  var DNI_TYGODNIA = ["niedziela", "poniedziałek", "wtorek", "środa", "czwartek", "piątek", "sobota"];
  // „W ten dzień”: jedno zdanie, skrót tekstu „Przed” z TEKSTY (test pilnuje, że każde zdanie jest w tekście kategorii; brak planu ma własne)
  var TYDZIEN_ZDANIE = {
    "lekki": "Jedz normalnie.",
    "jakosci": "Ostatni większy posiłek 2 do 3 godzin przed: ryż, makaron, kasza albo pieczywo z czymś lekkim.",
    "dlugi": "Śniadanie 2 do 3 godzin przed biegiem: owsianka, bułki z miodem lub dżemem, ryż na mleku.",
    "przed-startem": "Więcej węglowodanów na talerzu niż zwykle: makaron, ryż, ziemniaki, pieczywo.",
    "start": "Śniadanie 3 godziny przed startem, dokładnie takie jak przed długimi biegami.",
    "wolny": "Jedz normalnie, do syta i regularnie.",
    "brak-planu": "Nic w planie. Jedz normalnie."
  };
  // „Wieczór przed”: tylko gdy NASTĘPNY dzień jest długi albo jakościowy
  var WIECZOR_PRZED = {
    "dlugi": "Jutro długie. Na kolację porcja makaronu, ryżu albo ziemniaków, bez nowych potraw.",
    "jakosci": "Jutro mocniej. Zwykła kolacja z porcją węglowodanów, rano zjedz 2-3 godziny przed treningiem."
  };
  // pełne Paliwo dnia w zakładce Tydzień: brak planu na inny dzień niż dziś nie mówi „dziś”
  var BRAK_PLANU_INNY_DZIEN = "Nie masz tego dnia nic w planie. Gdy dodasz trening, podpowiemy, co pasuje przed nim i po nim.";
  var ZAKUPY = "Warto mieć w domu: makaron albo ryż, banany, jogurt, miód.";
  function dodajDni(dzien, n) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dzien || ""));
    if (!m) return null;
    return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3] + n)).toISOString().slice(0, 10);
  }
  // Emblemat dnia w Tygodniu: dzień startu = start, 1 do 3 dni przed startem = przed-startem, inaczej kategoria dnia
  function emblematDnia(d, k, treningi, starty) {
    if (k === KATEGORIE.start) return KATEGORIE.start;
    for (var j = 1; j <= 3; j++) if (kategoria(dodajDni(d, j), treningi, starty) === KATEGORIE.start) return KATEGORIE.przedStartem;
    return k;
  }
  // 7 dni od dzis (włącznie); treningi muszą obejmować 8 dni (dzień po ostatnim daje „Wieczór przed”)
  // → { dni: [{ data, dzien, kategoria, nazwa, zdanie, wieczor }], podsumowanie, zakupy }
  function tydzien(dzis, treningi, starty) {
    var dni = [], dlugie = 0, mocne = 0, i, d, k, nast;
    for (i = 0; i < 7; i++) {
      d = dodajDni(dzis, i); if (!d) return null;
      k = kategoria(d, treningi, starty);
      nast = kategoria(dodajDni(d, 1), treningi, starty);
      if (k === KATEGORIE.dlugi) dlugie++;
      if (k === KATEGORIE.jakosci) mocne++;
      dni.push({
        data: d,
        dzien: DNI_TYGODNIA[new Date(d + "T12:00:00Z").getUTCDay()],
        kategoria: k,
        nazwa: TEKSTY[k].nazwa,
        zdanie: TYDZIEN_ZDANIE[k],
        emblemat: emblematDnia(d, k, treningi, starty),
        wieczor: (nast === KATEGORIE.dlugi || nast === KATEGORIE.jakosci) ? WIECZOR_PRZED[nast] : null
      });
    }
    return { dni: dni, podsumowanie: "W tym tygodniu: " + dlugie + " długie, " + mocne + " mocne.", zakupy: (dlugie > 0 || mocne > 0) ? ZAKUPY : "" };
  }
  // ── TYDZIEŃ STARTOWY (blizna-579): karta nad Paliwem, gdy start jest w ciągu 3 dni (od dziś do dnia startu) ──
  var PROG_DLUGI_START_KM = 21;
  var START_TEKSTY = {
    trzy: "Do startu 3 dni. Jedz normalnie, ale do każdego posiłku dołóż porcję węglowodanów: makaron, ryż, ziemniaki albo pieczywo.",
    dwa: "Do startu 2 dni. Węglowodany w każdym posiłku, mniej surowych warzyw i ostrych przypraw. Pij regularnie.",
    przed: "Jutro start. Kolacja wcześnie i znana: makaron albo ryż, bez nowości i ciężkich sosów. Przygotuj śniadanie i to, co weźmiesz na trasę.",
    rano: "Śniadanie 2-3 godziny przed startem, takie jak przed mocnymi treningami. Ostatnie łyki wody do 30 minut przed.",
    trasa: "Na trasie żel albo coś słodkiego co 30-45 minut, popijane wodą. Tylko to, co sprawdziłeś na treningu.",
    meta: "Najpierw picie i coś słodkiego, w ciągu 2 godzin normalny posiłek.",
    krotki: "Krótki start. Nie musisz jeść więcej, liczy się znana kolacja i dobre śniadanie."
  };
  var START_ETYKIETY = { trzy: "3 dni przed", dwa: "2 dni przed", przed: "Dzień przed", rano: "Dzień startu, rano", trasa: "Na trasie", meta: "Po mecie", krotki: "Krótki start" };
  function roznicaDni(od, doDnia) {
    var a = /^(\d{4})-(\d{2})-(\d{2})$/.exec(od), b = /^(\d{4})-(\d{2})-(\d{2})$/.exec(doDnia);
    if (!a || !b) return null;
    return Math.round((Date.UTC(+b[1], +b[2] - 1, +b[3]) - Date.UTC(+a[1], +a[2] - 1, +a[3])) / 86400000);
  }
  // cele: [{ date, distance_km }] (race_goals); treningi: wiersze planu [{ date, type, status, distance_km }], z nich bierzemy dystans, gdy cel go nie ma
  // → null (brak startu w ciągu 3 dni) albo { dniDoStartu, dystansKm (liczba albo null), wiersze: [{ klucz, etykieta, tekst, dzis }], stopka }
  function tydzienStartowy(dzis, cele, treningi) {
    var lista = Array.isArray(cele) ? cele : [], wiersze = Array.isArray(treningi) ? treningi.filter(function (w) { return w && w.status !== "missed" && w.status !== "excused"; }) : [];
    var n = null, dystans = null, i, c, d, x;
    for (i = 0; i < lista.length; i++) {
      c = lista[i]; d = roznicaDni(dzis, dzien10(c && c.date));
      if (d !== null && d >= 0 && d <= 3 && (n === null || d < n)) { n = d; dystans = Number(c.distance_km) > 0 ? Number(c.distance_km) : null; }
    }
    for (i = 0; i < wiersze.length; i++) {
      x = wiersze[i]; d = roznicaDni(dzis, dzien10(x.date));
      if (d !== null && d >= 0 && d <= 3 && kategoriaTypu(x.type) === KATEGORIE.start && (n === null || d <= n)) { n = d; if (dystans === null && Number(x.distance_km) > 0) dystans = Number(x.distance_km); }
    }
    if (n === null) return null;
    var krotki = dystans !== null && dystans < PROG_DLUGI_START_KM, klucze = [];
    if (krotki) { if (n >= 2) klucze.push({ k: "krotki", dzis: n >= 2 }); }
    else { if (n >= 3) klucze.push({ k: "trzy", dzis: n === 3 }); if (n >= 2) klucze.push({ k: "dwa", dzis: n === 2 }); }
    if (n >= 1) klucze.push({ k: "przed", dzis: n === 1 });
    klucze.push({ k: "rano", dzis: n === 0 });
    if (dystans !== null && dystans >= PROG_DLUGI_START_KM) klucze.push({ k: "trasa", dzis: false });
    klucze.push({ k: "meta", dzis: false });
    return {
      dniDoStartu: n,
      dystansKm: dystans,
      wiersze: klucze.map(function (e) { return { klucz: e.k, etykieta: START_ETYKIETY[e.k], tekst: START_TEKSTY[e.k], dzis: e.dzis }; }),
      stopka: STOPKA
    };
  }
  // Grupa = tag z tabeli recipes (tags), pora z przepisy_reczne (pory) albo słowo w tytule i składnikach (rdzenie bez polskich znaków, dopasowanie do początku słowa).
  // Przepis może być w kilku grupach; bez żadnej: „inne”. Ręczne przepisy trenerów są też zawsze w „od trenerów”.
  var GRUPY = [
    { klucz: "sniadania", nazwa: "Śniadania", tagi: ["śniadanie"], slowa: ["sniadan", "owsian", "jajeczn", "omlet", "musli", "granol", "jaglank", "szakszuk", "tost", "platki"] },
    { klucz: "obiady", nazwa: "Obiady", tagi: ["obiad", "lunch"], slowa: ["obiad", "makaron", "spaghetti", "lazan", "ryz ", "ryzu", "ryzem", "ryzow", "risotto", "kasz", "ziemniak", "kurczak", "indyk", "wolowin", "wieprz", "schab", "kotlet", "pizza", "zup", "gulasz", "leczo", "curry", "pierog", "kluski", "losos", "dorsz", "ryba", "burger", "bigos", "zapiekan"] },
    { klucz: "kolacje", nazwa: "Kolacje", tagi: ["kolacja"], slowa: ["kolacj", "salatk", "kanapk", "wrap", "tortill", "twarog"] },
    { klucz: "przekaski", nazwa: "Przekąski", tagi: ["przekąska"], slowa: ["przekask", "baton", "orzech", "smoothie", "koktajl", "hummus", "kulki"] },
    { klucz: "przed", nazwa: "Przed treningiem", tagi: ["wysokowęglowe", "pre-trening", "przed-treningiem", "przed biegiem"], pory: ["przed_treningiem", "dzien_przed_startem"], slowa: ["przed treningiem", "przed biegiem", "przed startem"] },
    { klucz: "po", nazwa: "Po treningu", tagi: ["wysokobiałkowe"], pory: ["po_treningu", "po_dlugim_biegu"], slowa: ["po treningu", "po biegu", "regenerac", "bialkow"] },
    { klucz: "slodkie", nazwa: "Słodkie", tagi: ["słodkie"], slowa: ["slodk", "ciast", "ciastk", "deser", "czekolad", "miod", "nalesnik", "placek", "brownie", "muffin", "szarlot", "lody", "budyn", "kisiel", "sernik", "babk", "rogal", "dzem", "pancake", "wafl", "tiramisu", "pudding", "brulee", "panna cotta", "sorbet", "makowiec"] },
    { klucz: "trenerzy", nazwa: "Od trenerów", reczne: true }
  ];
  var GRUPA_INNE = { klucz: "inne", nazwa: "Inne" };
  // „Moje”: ulubione przepisy konta (blizna-579); nie z tagów, widoczna tylko gdy coś jest zapamiętane, grafika grupa-biblioteka.webp
  var GRUPA_MOJE = { klucz: "moje", nazwa: "Moje" };
  // Śniadaniowy tytuł (jajecznica, omlet, owsianka…) bez tagu „obiad” nie trafia do Obiadów przez składnik typu kurczak czy wołowina (blizna-597b). Danie główne w TYTULE przesądza: pizza, makaron itp. nie jest śniadaniem, nawet gdy tag w bazie mówi „śniadanie” (blizna-599). Samo „drożdżowe” niczego nie przesądza.
  var DANIA_GLOWNE = ["pizza", "makaron", "pasta", "spaghetti", "lazan", "zapiekan", "burger", "pierog", "zup", "gulasz", "curry", "risotto", "sushi", "kotlet", "bigos", "kluski"];
  var SNIADANIOWY_TYTUL = ["sniadan", "owsian", "jajeczn", "omlet", "musli", "granol", "jaglank", "szakszuk", "tost", "platki"];
  // Słodki tytuł (blizna-602): deser po nazwie to „Słodkie”, nie „Kolacje” ani „Obiady”, nawet gdy tag w bazie mówi „kolacja”. Rdzenie dopasowane do początku słowa, krótkie słowa („mus”, „lody”, „tarta”) tylko jako całe słowo.
  var SLODKI_TYTUL = ["deser", "ciast", "ciastk", "sernik", "tiramisu", "panna cotta", "brulee", "pudding", "budyn", "brownie", "muffin", "szarlot", "kisiel", "babk", "makowiec", "sorbet", "galaretk"];
  var SLODKI_TYTUL_CALE = ["mus", "lody"];
  function bezZnakow(s) { return String(s == null ? "" : s).toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
  function poczatkiSlow(s) { return " " + bezZnakow(s).replace(/[^a-z0-9]+/g, " ") + " "; }
  // zrodlo: "reczny" (przepisy_reczne: tytul, skladniki[], pory[]) albo "biblioteka" (recipes: title, ingredients[{item}], tags[]) → tablica kluczy grup
  function grupyPrzepisu(przepis, zrodlo) {
    var reczny = zrodlo === "reczny", p = przepis || {};
    var tytul = reczny ? p.tytul : p.title;
    var skl = (reczny ? p.skladniki : p.ingredients) || [];
    var tagi = reczny ? [] : (Array.isArray(p.tags) ? p.tags : []);
    var pory = reczny && Array.isArray(p.pory) ? p.pory : [];
    var tekst = poczatkiSlow([tytul].concat(Array.isArray(skl) ? skl.map(function (x) { return x && typeof x === "object" ? x.item : x; }) : []).join(" "));
    var wynik = [];
    GRUPY.forEach(function (gr) {
      var trafia = (gr.reczne && reczny)
        || (gr.tagi || []).some(function (x) { return tagi.indexOf(x) >= 0; })
        || (gr.pory || []).some(function (x) { return pory.indexOf(x) >= 0; })
        || (gr.slowa || []).some(function (w) { return tekst.indexOf(" " + w) >= 0; });
      if (trafia) wynik.push(gr.klucz);
    });
    var tytulSlow = poczatkiSlow(tytul);
    var danieGlowne = DANIA_GLOWNE.some(function (w) { return tytulSlow.indexOf(" " + w) >= 0; });
    var sniadaniowy = SNIADANIOWY_TYTUL.some(function (w) { return tytulSlow.indexOf(" " + w) >= 0; });
    if (sniadaniowy && !danieGlowne && tagi.indexOf("obiad") < 0 && tagi.indexOf("lunch") < 0) wynik = wynik.filter(function (k) { return k !== "obiady"; });
    if (danieGlowne && !sniadaniowy && wynik.indexOf("sniadania") >= 0) {
      wynik = wynik.filter(function (k) { return k !== "sniadania"; });
      if (wynik.indexOf("obiady") < 0 && wynik.indexOf("kolacje") < 0) wynik.unshift("obiady");
    }
    var slodkiTytul = SLODKI_TYTUL.some(function (w) { return tytulSlow.indexOf(" " + w) >= 0; }) || SLODKI_TYTUL_CALE.some(function (w) { return tytulSlow.indexOf(" " + w + " ") >= 0; }) || (tytulSlow.indexOf(" tart") >= 0 && tytulSlow.indexOf(" slodk") >= 0);
    if (slodkiTytul && !danieGlowne) {
      wynik = wynik.filter(function (k) { return k !== "kolacje" && k !== "obiady"; });
      if (wynik.indexOf("slodkie") < 0) wynik.push("slodkie");
    }
    return wynik.length ? wynik : [GRUPA_INNE.klucz];
  }
  function nazwaGrupy(klucz) {
    var wszystkie = GRUPY.concat([GRUPA_INNE, GRUPA_MOJE]);
    for (var i = 0; i < wszystkie.length; i++) if (wszystkie[i].klucz === klucz) return wszystkie[i].nazwa;
    return "";
  }

  g.BM_JEDZENIE_PALIWO = {
    KATEGORIE: KATEGORIE, TEKSTY: TEKSTY, MOMENTY: MOMENTY, STOPKA: STOPKA, kategoriaTypu: kategoriaTypu, kategoria: kategoria, paliwo: paliwo,
    PORY: PORY, PORY_DNIA: PORY_DNIA, LIMITY: LIMITY, DRABINA: DRABINA, przepisPasuje: przepisPasuje, uporzadkujPrzepisy: uporzadkujPrzepisy,
    sprawdzFormularz: sprawdzFormularz, zdanieBledu: zdanieBledu, nazwaZdjecia: nazwaZdjecia, zmniejszDoLimitu: zmniejszDoLimitu,
    KATALOG_GRAFIK: KATALOG_GRAFIK, GRAFIKI: GRAFIKI, GRUPY: GRUPY, GRUPA_INNE: GRUPA_INNE, GRUPA_MOJE: GRUPA_MOJE, grupyPrzepisu: grupyPrzepisu, nazwaGrupy: nazwaGrupy,
    banerPaliwa: banerPaliwa, DNI_TYGODNIA: DNI_TYGODNIA, TYDZIEN_ZDANIE: TYDZIEN_ZDANIE, WIECZOR_PRZED: WIECZOR_PRZED, ZAKUPY: ZAKUPY, BRAK_PLANU_INNY_DZIEN: BRAK_PLANU_INNY_DZIEN, tydzien: tydzien,
    PROG_DLUGI_START_KM: PROG_DLUGI_START_KM, START_TEKSTY: START_TEKSTY, START_ETYKIETY: START_ETYKIETY, tydzienStartowy: tydzienStartowy
  };
})(globalThis);
