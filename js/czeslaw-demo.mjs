// Demo Czesława (paczka 612, etap D1): scena rozmowy z postacią na ekranie studia. Przytrzymaj przycisk i mów (rozpoznawanie mowy Chrome, pl-PL), odpowiedź na głos
// (głos zdalny, gdy strona go poda, inaczej wbudowany głos przeglądarki), usta poruszają się w czasie mówienia, napisy pokazują pytanie i odpowiedź.
// Plan B: gotowe wejścia z js/czeslaw-kwestie.js (przyciski, klawisze 1-9, dopasowanie słów) przy braku sieci, błędzie albo ciszy mózgu dłuższej niż 6 s i po limicie dziennym.
// Plik BEZ import/export. Wszystko, co przychodzi z mikrofonu albo z modelu, trafia na ekran wyłącznie przez textContent. Nic nie jest zapisywane ani wysyłane poza funkcję `pytaj`.
// Zależności (rozpoznawanie, synteza, zegar, sieć) są podawane z zewnątrz, żeby scenę dało się sprawdzić bez przeglądarki.
(function (g) {
  "use strict";
  var CZEKAJ_NA_MOZG_MS = 6000, HISTORIA_MAX = 6, PYTANIE_MAX = 500, USTA_MS = 110, USTA_KSZTALTOW = 5, DLUGI_OD = 160, DOSLUCH_MS = 600, OS_MAX = 10;
  var PRZEDROSTKI = ["prze", "przy", "roz", "pod", "nad", "na", "wy", "po", "za", "do", "od", "ze", "z", "s", "u", "o"];
  var STANY = { gotowy: "", czekam: "Chwila…", slucham: "Słucham…", mysle: "Myślę…", szukam: "Czesław szuka słów…", mowie: "Mówię…" };

  /** Małe litery, bez polskich znaków i interpunkcji, pojedyncze spacje. */
  function normalizuj(s) {
    return String(s == null ? "" : s).toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  }
  /** Wyrazy pytania po zdjęciu jednego przedrostka czasownika (napić → pić, zabolało → bolało); tylko gdy zostają co najmniej 3 litery. */
  function bezPrzedrostkow(znormalizowany) {
    var w = [];
    String(znormalizowany || "").split(" ").forEach(function (wyraz) {
      PRZEDROSTKI.forEach(function (pr) { if (wyraz.length >= pr.length + 3 && wyraz.indexOf(pr) === 0) w.push(wyraz.slice(pr.length)); });
    });
    return w.join(" ");
  }
  /** Wejście pasujące do pytania albo null. Słowo-klucz pasuje do początku wyrazu (kilka wyrazów: do fragmentu zdania), także po zdjęciu przedrostka;
      zakończone kreską pionową pasuje tylko do całego wyrazu ("gora|" łapie „góra”, nie „gorąco”).
      Wygrywa wyższy priorytet, potem dłuższe słowo-klucz. */
  function dopasujKwestie(tekst, kwestie, zDoAkceptacji) {
    var n0 = normalizuj(tekst), t = " " + n0 + " ", najl = null, wynik = -1;
    if (t.length < 3) return null;
    var t2 = " " + bezPrzedrostkow(n0) + " ";
    (kwestie || []).forEach(function (k) {
      if (k.doAkceptacji && zDoAkceptacji === false) return;
      (k.slowa || []).forEach(function (s) {
        var caly = /\|$/.test(String(s)), n = normalizuj(s);
        if (!n) return;
        if (caly) { if (t.indexOf(" " + n + " ") < 0) return; }
        else if (t.indexOf(" " + n) < 0 && t2.indexOf(" " + n) < 0) return;
        var w = (Number(k.priorytet) || 0) * 1000 + n.length;
        if (w > wynik) { wynik = w; najl = k; }
      });
    });
    return najl;
  }
  /** Zdania do czytania pojedynczo (długie wypowiedzi głosem sieciowym Chrome się urywają). */
  /* Tempo z dwukropkiem dla głosu (blizna 629): „4:30 na kilometr” głos czyta źle, więc tuż przed wysłaniem do głosu idzie „cztery trzydzieści na kilometr”.
     Na ekranie zostaje zapis z dwukropkiem. Tylko M:SS z minutami do 15; czasy z godzinami (3:30:00) i godziny zegara od 16 w górę zostają bez zmian. */
  var JEDNOSCI = ["zero", "jeden", "dwa", "trzy", "cztery", "pięć", "sześć", "siedem", "osiem", "dziewięć", "dziesięć", "jedenaście", "dwanaście", "trzynaście", "czternaście", "piętnaście", "szesnaście", "siedemnaście", "osiemnaście", "dziewiętnaście"];
  var DZIESIATKI = ["", "", "dwadzieścia", "trzydzieści", "czterdzieści", "pięćdziesiąt"];
  function liczbaSlownie(n) { return n < 20 ? JEDNOSCI[n] : DZIESIATKI[Math.floor(n / 10)] + (n % 10 ? " " + JEDNOSCI[n % 10] : ""); }
  function doGlosu(tekst) {
    return String(tekst == null ? "" : tekst).replace(/(^|[^\d:])(\d{1,2}):([0-5]\d)(?![\d:])(\s?\/\s?km\b)?/g, function (calosc, przed, m, s, km) {
      var min = Number(m), sek = Number(s);
      if (min < 1 || min > 15) return calosc;
      return przed + liczbaSlownie(min) + " " + (sek < 10 ? "zero " + JEDNOSCI[sek] : liczbaSlownie(sek)) + (km ? " na kilometr" : "");
    });
  }

  function podzielNaZdania(tekst) {
    var t = String(tekst == null ? "" : tekst).replace(/\s+/g, " ").trim();
    if (!t) return [];
    return (t.match(/[^.!?…]+[.!?…]*/g) || [t]).map(function (z) { return z.trim(); }).filter(Boolean);
  }
  /** Polski głos z listy urządzenia albo null: NIGDY głos innego języka. Bez sieci tylko głos lokalny. Mechaniczny eSpeak na końcu kolejki,
      głosy „wielojęzyczne” (czytają polski z obcym akcentem) tuż przed nim. */
  function wybierzGlos(glosy, bezSieci) {
    var pl = (glosy || []).filter(function (v) { return v && /^pl([-_]|$)/i.test(String(v.lang || "")); });
    if (bezSieci) pl = pl.filter(function (v) { return v.localService === true; });
    if (!pl.length) return null;
    function ocena(v) { var n = String(v.name || ""); return (/espeak/i.test(n) ? 0 : /multilingual|wieloj/i.test(n) ? 4 : 10) + (/^pl[-_]PL$/i.test(String(v.lang || "")) ? 2 : 0) + (v.localService === true ? 1 : 0); }
    return pl.slice().sort(function (a, b) { return ocena(b) - ocena(a); })[0];
  }
  /** Komunikat po polsku dla błędu rozpoznawania; { tekst, pisz } (pisz = pokaż pole do wpisania pytania). */
  function komunikatRozpoznawania(kod) {
    var k = String(kod || "");
    if (k === "not-allowed" || k === "service-not-allowed") return { tekst: "Mikrofon jest zablokowany. Zezwól na mikrofon w przeglądarce albo wpisz pytanie.", pisz: true };
    if (k === "language-not-supported") return { tekst: "Ta przeglądarka nie rozpoznaje mowy po polsku. Wpisz pytanie.", pisz: true };
    if (k === "network") return { tekst: "Rozpoznawanie mowy wymaga internetu. Wybierz gotowe wejście albo wpisz pytanie.", pisz: true };
    if (k === "audio-capture") return { tekst: "Nie widzę mikrofonu. Podłącz go albo wpisz pytanie.", pisz: true };
    if (k === "no-speech" || k === "aborted") return { tekst: "", pisz: false };
    return { tekst: "Rozpoznawanie mowy nie zadziałało. Wpisz pytanie.", pisz: true };
  }
  /** Opis głosu do diagnozy. */
  function opisGlosu(v) { return v ? String(v.name || "?") + " [" + String(v.lang || "?") + "] " + (v.localService ? "lokalny" : "sieciowy") : "BRAK polskiego głosu (same napisy)"; }
  /** Indeks wariantu inny niż ostatni; los to liczba z [0, 1). Jeden wariant = zawsze on. */
  function losujBezPowtorki(ile, ostatni, los) {
    var n = Math.floor(Number(ile) || 0);
    if (n <= 1) return 0;
    var poprz = Number.isInteger(ostatni) && ostatni >= 0 && ostatni < n ? ostatni : -1;
    var pula = poprz < 0 ? n : n - 1, x = Number(los);
    var i = Math.min(pula - 1, Math.max(0, Math.floor((x >= 0 && x < 1 ? x : 0) * pula)));
    return poprz >= 0 && i >= poprz ? i + 1 : i;
  }
  /** Wszystkie wersje wejścia: tekst podstawowy i warianty (bez pustych i powtórzeń). */
  function wersje(tekst, warianty) {
    var w = [];
    [tekst].concat(Array.isArray(warianty) ? warianty : []).forEach(function (t) { var x = String(t == null ? "" : t).trim(); if (x && w.indexOf(x) < 0) w.push(x); });
    return w;
  }
  /** Kształt ust (1..USTA_KSZTALTOW-1) dla kolejnego kroku animacji; 0 = zamknięte. Zależy od tekstu, nie od losu, więc zrzuty są powtarzalne. */
  function ksztaltUst(tekst, krok) {
    var t = String(tekst || " "), c = t.charCodeAt(krok % t.length) || 0;
    return /[\s.,!?…]/.test(t.charAt(krok % t.length)) ? 0 : 1 + (c + krok) % (USTA_KSZTALTOW - 1);
  }
  /** Mediana liczb (blizna 625); pusta lista = null. */
  function mediana(liczby) {
    var l = (Array.isArray(liczby) ? liczby : []).filter(function (x) { return typeof x === "number" && isFinite(x); }).sort(function (a, b) { return a - b; });
    if (!l.length) return null;
    var p = Math.floor(l.length / 2);
    return l.length % 2 ? l[p] : Math.round((l[p - 1] + l[p]) / 2);
  }
  /** Czasy etapów z nagłówka funkcji ("sesja=12;baza=30") jako lista [nazwa, ms]. Napis w innym kształcie = pusta lista: do diagnostyki nie przechodzi nic poza stałymi nazwami i liczbami. */
  function czytajCzasy(napis) {
    var t = String(napis == null ? "" : napis);
    if (!/^[a-z]{1,12}=\d{1,6}(;[a-z]{1,12}=\d{1,6}){0,7}$/.test(t)) return [];
    return t.split(";").map(function (cz) { var p = cz.split("="); return [p[0], Number(p[1])]; });
  }
  var ETAPY = { wejscie: "wejście (przed sprawdzeniami)", pierwszy: "dostawca do odpowiedzi", token: "model do pierwszego tokenu", zdanie: "model do pierwszego zdania" };
  /* Kształt odpowiedzi mózgu (blizna 625d): strona prosi o strumień zdarzeń; linie JSON znaczą funkcję sprzed 625d. */
  var KSZTALTY = { zdarzenia: "strumień zdarzeń", linie: "linie JSON, funkcja sprzed 625d" };
  function liczbaMs(x) { return typeof x === "number" && isFinite(x) && x >= 0 && x <= 600000 && Math.round(x) === x; }
  /** Czas względem puszczenia przycisku (blizna 625d); ujemny = przed puszczeniem. */
  function wzgledemPuszczenia(x) {
    if (typeof x !== "number" || !isFinite(x) || Math.abs(x) > 600000) return "nie przyszedł";
    return x < 0 ? Math.round(-x) + " ms przed puszczeniem" : Math.round(x) + " ms po puszczeniu";
  }
  function sekundy(x) { return (Math.round(x / 100) / 10).toFixed(1).replace(".", ",") + " s"; }
  var PAMIEC = { trafienie: "trafienie (stała część opisu z pamięci)", zapis: "zapis (pierwsze pytanie po przerwie)", brak: "brak" };
  function opisCzasow(napis) { return czytajCzasy(napis).map(function (e) { return (ETAPY[e[0]] || e[0]) + " " + e[1] + " ms"; }).join(", "); }
  var DROGI = { mozg: "odpowiedź mózgu", wejscie: "gotowe wejście", zastepczy: "tekst zastępczy", pusty: "nic nie usłyszał", zamiar: "polecenie stanowiska" }, GLOSY = { zdalny: "głos zdalny", zapasowy: "głos zapasowy" };
  /** Oś czasu ostatniej rozmowy (blizna 625): wszystkie czasy liczone od puszczenia przycisku. */
  function wierszeOsi(ost) {
    var os = ost && ost.os, w = [];
    if (!os) return w;
    var opis = [DROGI[os.droga], GLOSY[os.glos]].filter(Boolean).join(", ");
    w.push("Od puszczenia przycisku do pierwszego dźwięku: " + (os.dzwiek !== null ? os.dzwiek + " ms" : os.glos === "brak" ? "bez dźwięku (same napisy)" : "jeszcze nie zagrał") + (opis ? " (" + opis + ")" : ""));
    var kroki = [["tekst z rozpoznania", os.tekst], ["odpowiedź mózgu", os.mozg], ["nagłówki funkcji głosu", os.naglowki], ["pierwszy dźwięk", os.dzwiek]]
      .filter(function (k) { return k[1] !== null; }).map(function (k) { return k[0] + " po " + k[1] + " ms"; });
    if (kroki.length) w.push("  " + kroki.join(", "));
    if (ost.osProb > 0) w.push("Mediana do pierwszego dźwięku (odpowiedzi mózgu, ostatnie " + ost.osProb + "): " + ost.osMediana + " ms");
    return w;
  }
  /** Wiersze do trybu ?diag=1: co ta przeglądarka umie. */
  /* Zgłoszenie „Zła odpowiedź” (blizna 630): skąd wzięła się ostatnia odpowiedź. "mozg" = model, "gotowe" = gotowe wejście (z dopasowania albo z przycisku),
     "awaryjny" = tekst zastępczy (awaria, limit, brak sieci, niedosłyszane). "" = nie ma czego zgłaszać albo odpowiedź była tylko na ekran (dane osoby).
     Polecenie stanowiska (blizna 637, wejście "zamiar:…") też "": to nie odpowiedź, a pytanie o analizę niesie imię osoby. */
  function zrodloOdpowiedzi(ost) {
    if (!ost || typeof ost !== "object" || ost.bezGlosu === true) return "";
    if (typeof ost.wejscie === "string" && ost.wejscie.indexOf("zamiar:") === 0) return "";
    if (ost.mozg === true) return "mozg";
    return typeof ost.wejscie === "string" && ost.wejscie ? "gotowe" : "awaryjny";
  }

  function diagnoza(srodowisko) {
    var s = srodowisko || {}, glosy = s.glosy || [], pl = glosy.filter(function (v) { return /^pl([-_]|$)/i.test(String(v.lang || "")); });
    var w = [];
    w.push("Rozpoznawanie mowy: " + (s.rozpoznawanie ? "jest" : "BRAK (zostaje pisanie i gotowe wejścia)"));
    w.push("Synteza mowy: " + (s.synteza ? "jest" : "BRAK (zostają napisy)"));
    w.push("Sieć: " + (s.online ? "jest" : "BRAK"));
    w.push("Bezpieczne połączenie (https): " + (s.bezpieczne ? "tak" : "NIE (mikrofon nie zadziała)"));
    w.push("Głosy na urządzeniu: " + glosy.length + ", polskie: " + pl.length);
    pl.forEach(function (v) { w.push("  " + String(v.name || "?") + " [" + String(v.lang) + "] " + (v.localService ? "lokalny (działa bez sieci)" : "sieciowy")); });
    var wyb = wybierzGlos(glosy, false), lok = wybierzGlos(glosy, true);
    w.push("Wybrany głos zapasowy: " + (wyb ? String(wyb.name) : "BRAK polskiego głosu"));
    w.push("Głos bez internetu: " + (lok ? String(lok.name) : "BRAK (bez sieci tylko napisy)"));
    if (!pl.length && glosy.length) w.push("UWAGA: urządzenie ma głosy, ale żadnego polskiego. Czesław nie czyta obcym głosem, zostają napisy.");
    var ost = s.ostatnio;
    if (ost) {
      w.push("Ostatnio czytał: " + (ost.bezGlosu ? "NIC (odpowiedź tylko na ekranie)" : ost.zdalny ? "głos zdalny" : ost.glos ? opisGlosu(ost.glos) : "NIC (brak polskiego głosu, same napisy)"));
      if (ost.pytanie !== undefined) w.push("Ostatnie pytanie: " + (ost.pytanie ? "„" + ost.pytanie + "” → " + (ost.wejscie ? "wejście " + ost.wejscie : ost.mozg ? "mózg" : "BRAK dopasowania") : "puste (mikrofon nic nie oddał)"));
      if (ost.bladMozgu) w.push("Ostatni błąd mózgu: " + String(ost.bladMozgu.powod) + " po " + ost.bladMozgu.ms + " ms");
      if (ost.znakiOdpowiedzi !== undefined) w.push("Ostatnia odpowiedź mózgu: " + ost.znakiOdpowiedzi + " znaków");
      var sl = ost.sluch;
      if (sl) w.push("Ostatni nasłuch: usłyszane " + (sl.uslyszane ? "„" + sl.uslyszane + "”" : "NIC") + "; błąd: " + (sl.blad || "brak") + "; mikrofon ruszył po " + (sl.doMikrofonuMs === null ? "— (nie zgłosił startu)" : sl.doMikrofonuMs + " ms") +
        "; przycisk trzymany " + (sl.trzymanieMs === null ? "—" : sl.trzymanieMs + " ms"));
      /* Mikrofon i dosłuch (blizna 625d): same liczby, bez treści rozmowy. */
      if (sl && typeof sl.mowil === "boolean") w.push("Mikrofon przy wciśnięciu: " + (liczbaMs(sl.przerwaMs) ? "przerwa od poprzedniego nasłuchu " + sekundy(sl.przerwaMs) : "pierwszy nasłuch od wczytania strony") +
        "; Czesław " + (sl.mowil ? "mówił (wciśnięcie przerwało mowę)" : "nie mówił"));
      if (sl && typeof sl.zamkniecieMs === "number") w.push("Dosłuch: ostatni tekst " + wzgledemPuszczenia(sl.ostatniTekstMs) + ", tekst ostateczny " + wzgledemPuszczenia(sl.ostatecznyMs) +
        ", rozpoznawanie zamknięte " + wzgledemPuszczenia(sl.zamkniecieMs) + " (stały dosłuch " + DOSLUCH_MS + " ms)");
      wierszeOsi(ost).forEach(function (x) { w.push(x); });
    } else w.push("Ostatnio czytał: jeszcze nic");
    var gf = s.glosFunkcja, gz = s.glosZapas, rg = s.rozgrzewka, mf = s.mozgFunkcja;
    if (mf && opisCzasow(mf.czasy)) w.push("Funkcja mózgu w środku: " + opisCzasow(mf.czasy));
    if (mf && liczbaMs(mf.naglowkiMs)) w.push("Mózg widziany ze strony (od wysłania): nagłówki po " + mf.naglowkiMs + " ms" + (liczbaMs(mf.pierwszaMs) ? ", pierwsza linia po " + mf.pierwszaMs + " ms" : "") +
      (liczbaMs(mf.ostatniaMs) ? (mf.strumien === true ? ", ostatnia linia po " : ", cała odpowiedź po ") + mf.ostatniaMs + " ms" : "") + " (" + (mf.strumien === true ? KSZTALTY[mf.ksztalt] || "strumień" : "zwykła odpowiedź") + ")");
    if (mf && PAMIEC[mf.pamiec]) w.push("Pamięć podręczna modelu: " + PAMIEC[mf.pamiec]);
    if (ost && ost.wczesneZdanie === true) w.push("Pierwsze zdanie poszło do głosu przed końcem mózgu; cała odpowiedź " + (typeof ost.calaPoMs === "number" ? "po " + ost.calaPoMs + " ms od pytania" : "jeszcze nie doszła") + (mf && mf.urwane === true ? " (strumień mózgu urwany, zostało samo pierwsze zdanie)" : ""));
    if (gf) w.push("Funkcja głosu, ostatnia odpowiedź: " + gf.ms + " ms" + (gf.zrodlo ? " (" + (gf.zrodlo === "plik" ? "nagranie z pliku" : "nowe nagranie") + ")" : "") +
      (gf.sposob ? "; odtwarzanie " + gf.sposob : "") + (gf.urwany ? "; strumień urwany: " + gf.urwany : ""));
    if (gf && opisCzasow(gf.czasy)) w.push("Funkcja głosu w środku: " + opisCzasow(gf.czasy));
    if (rg && rg.mozg && rg.glos) w.push("Rozgrzewka funkcji: mózg " + Number(rg.mozg.ms) + " ms (kod " + Number(rg.mozg.kod) + "), głos " + Number(rg.glos.ms) + " ms (kod " + Number(rg.glos.kod) + ")");
    if (s.tester === true && rg && rg.mozg && !rg.glos) w.push("Rozgrzewka funkcji: mózg " + Number(rg.mozg.ms) + " ms (kod " + Number(rg.mozg.kod) + ")");
    var rgSrodek = [["mózg", rg && rg.mozg], ["głos", rg && rg.glos]].filter(function (x) { return x[1] && opisCzasow(x[1].czasy); }).map(function (x) { return x[0] + ": " + opisCzasow(x[1].czasy); });
    if (rgSrodek.length) w.push("Rozgrzewka funkcji w środku: " + rgSrodek.join("; "));
    if (s.tester === true) w.push("Głos: głos zapasowy (tester)");
    if (gz) w.push("Ostatnie przejście na głos zapasowy: " + gz.powod + " po " + gz.ms + " ms");
    if (s.znakiDzis !== undefined) w.push("Znaki wysłane dziś do dostawcy głosu (z tego urządzenia): " + s.znakiDzis);
    return w;
  }

  /** o: { el: { postac, przycisk, stan, pytanie, odpowiedz, znaczek, kwestie, pisz, pole }, kwestie, rozpoznawanie(), synteza, Wypowiedz, pytaj(tekst, historia), glosZdalny(tekst, koniec, opcje, znacznik), zatrzymajGlos(), rozgrzej(), online(), zegar, mozg, los(), zamiar(tekst) } */
  function scena(o) {
    var el = o.el, K = o.kwestie || {}, zegar = o.zegar || g;
    var s = { stan: "gotowy", rec: null, tekst: "", historia: [], mowa: 0, usta: null, planB: "", wariant: {}, ostatnio: null, os: null, osCzasy: [] };
    var los = typeof o.los === "function" ? o.los : function () { return 0; };
    function wariant(id, tekst, warianty) {
      var w = wersje(tekst, warianty), i = losujBezPowtorki(w.length, s.wariant[id], los());
      s.wariant[id] = i;
      return w[i] || "";
    }
    function tekstKwestii(k) { return wariant("k:" + k.id, k.tekst, k.warianty); }
    function zapamietaj(pola) {
      s.ostatnio = s.ostatnio || {};
      Object.keys(pola).forEach(function (n) { s.ostatnio[n] = pola[n]; });
      if (g.BM_CZESLAW) g.BM_CZESLAW.ostatnio = s.ostatnio;
      try { if (typeof g.dispatchEvent === "function" && typeof g.Event === "function") g.dispatchEvent(new g.Event("czeslaw-diag")); } catch (e) {}
    }
    /* Oś czasu rozmowy (blizna 625): start przy puszczeniu przycisku, potem tekst z rozpoznania, odpowiedź mózgu, nagłówki funkcji głosu i pierwszy dźwięk.
       Znacznik trafia tylko do rozmowy, która go zamówiła; spóźniony z poprzedniej jest pomijany. Do mediany wchodzą same odpowiedzi mózgu. */
    function osPokaz(os) {
      zapamietaj({ os: { tekst: os.tekst, mozg: os.mozg, naglowki: os.naglowki, dzwiek: os.dzwiek, droga: os.droga, glos: os.glos }, osMediana: mediana(s.osCzasy), osProb: s.osCzasy.length });
    }
    function osNowa() { s.os = { t0: czas(), tekst: null, mozg: null, naglowki: null, dzwiek: null, droga: "", glos: "" }; osPokaz(s.os); }
    function osZnacz(os, nazwa, glos) {
      if (!os || os !== s.os || os[nazwa] !== null) return;
      os[nazwa] = Math.max(0, Math.round(czas() - os.t0));
      if (nazwa === "dzwiek") {
        os.glos = glos;
        if (os.droga === "mozg") { s.osCzasy.push(os.dzwiek); if (s.osCzasy.length > OS_MAX) s.osCzasy = s.osCzasy.slice(-OS_MAX); }
      }
      osPokaz(os);
    }
    function osDroga(droga) { if (s.os && !s.os.droga) { s.os.droga = droga; osPokaz(s.os); } }
    function osBezDzwieku(os) { if (os) { os.glos = "brak"; osPokaz(os); } }
    var lista = (K.KWESTIE || []).filter(function (k) { return !k.doAkceptacji || K.POKAZUJ_DO_AKCEPTACJI !== false; });

    function ustawStan(n) {
      s.stan = n;
      if (el.stan) el.stan.textContent = STANY[n];
      if (el.postac) el.postac.setAttribute("data-stan", n);
      if (el.przycisk) { el.przycisk.setAttribute("aria-pressed", n === "slucham" ? "true" : "false"); el.przycisk.setAttribute("data-czeka", n === "czekam" ? "1" : "0"); }
    }
    function usta(n) { if (el.postac) el.postac.setAttribute("data-usta", String(n)); }
    function znaczek(powod) {
      s.planB = powod || "";
      if (!el.znaczek) return;
      el.znaczek.textContent = powod ? "Gotowe wejścia: " + powod : "";
      el.znaczek.hidden = !powod;
    }
    function pokazPisanie() { if (el.pisz) el.pisz.hidden = false; }

    function zatrzymajMowe() {
      s.mowa++;
      if (s.usta) { zegar.clearInterval(s.usta); s.usta = null; }
      try { if (o.synteza) o.synteza.cancel(); } catch (e) {}
      try { if (o.zatrzymajGlos) o.zatrzymajGlos(); } catch (e) {}
      usta(0);
    }
    function ruszajUstami(tekst) {
      var krok = 0;
      if (s.usta) zegar.clearInterval(s.usta);
      s.usta = zegar.setInterval(function () { usta(ksztaltUst(tekst, krok++)); }, USTA_MS);
    }
    /** Mówi tekst (w jednej części albo, przy pierwszym zdaniu wypuszczonym wcześniej, w dwóch).
        opcje.bezGlosu = odpowiedź tylko na ekranie: nie idzie ani do głosu zdalnego, ani do głosu przeglądarki (odpowiedzi o konkretnych osobach). */
    function mow(tekst, opcje) {
      zatrzymajMowe();
      var moje = s.mowa, os = s.os, mozg = !!(opcje && opcje.mozg === true), dalej = opcje && opcje.dalej;
      function pokaz(t) { if (el.odpowiedz) { el.odpowiedz.textContent = t; el.odpowiedz.setAttribute("data-dlugi", t.length > DLUGI_OD ? "1" : "0"); } }
      function koniec() {
        if (moje !== s.mowa) return;
        if (s.usta) { zegar.clearInterval(s.usta); s.usta = null; }
        usta(0); ustawStan("gotowy");
      }
      /* Jedna część odpowiedzi: głos zdalny (gdy jest), inaczej wbudowany zdanie po zdaniu, a bez głosu same napisy z ruchem ust. Po części woła po(). */
      function czesc(t, pierwsza, po) {
        /* Odpowiedź mózgu czeka na nagranie dłużej niż gotowe wejście (blizna 618): do pierwszego dźwięku stan „szuka słów”, usta ruszają dopiero z głosem. */
        var czeka = !!(pierwsza && mozg && !(opcje && opcje.bezGlosu === true) && o.glosZdalny);
        function ruszaj() { if (czeka) { czeka = false; ustawStan("mowie"); ruszajUstami(t); } }
        if (czeka) ustawStan("szukam"); else { ustawStan("mowie"); ruszajUstami(t); }
        var skonczona = false;
        function skoncz() { if (skonczona || moje !== s.mowa) return; skonczona = true; po(); }
        function wbudowany() {
          var glos = o.synteza && o.Wypowiedz ? wybierzGlos(o.synteza.getVoices(), !o.online()) : null;
          zapamietaj({ zdalny: false, glos: glos ? { name: glos.name, lang: glos.lang, localService: glos.localService } : null });
          if (!glos) { osBezDzwieku(os); zegar.setTimeout(skoncz, Math.max(1200, t.length * 60)); return; }
          var zdania = podzielNaZdania(doGlosu(t)), i = 0;
          (function nastepne() {
            if (moje !== s.mowa) return;
            if (i >= zdania.length) return skoncz();
            var w = new o.Wypowiedz(zdania[i++]);
            w.lang = "pl-PL"; w.voice = glos; w.rate = 0.95; w.pitch = 0.8;
            w.onstart = function () { osZnacz(os, "dzwiek", "zapasowy"); };
            w.onend = nastepne; w.onerror = nastepne;
            o.synteza.speak(w);
          })();
        }
        if (opcje && opcje.bezGlosu === true) {
          zapamietaj({ zdalny: false, glos: null, bezGlosu: true });
          osBezDzwieku(os);
          zegar.setTimeout(skoncz, Math.max(1200, t.length * 60));
          return;
        }
        zapamietaj({ bezGlosu: false });
        Promise.resolve(o.glosZdalny && o.online() ? o.glosZdalny(doGlosu(t), skoncz, { mozg: mozg }, function (nazwa) { if (nazwa === "naglowki" || nazwa === "dzwiek") osZnacz(os, nazwa, "zdalny"); }) : false).then(function (zagrane) {
          if (moje !== s.mowa) return;
          ruszaj();
          if (!zagrane) wbudowany(); else zapamietaj({ zdalny: true, glos: null });
        }, function () { if (moje === s.mowa) { ruszaj(); wbudowany(); } });
      }
      var t1 = String(tekst || "");
      pokaz(t1);
      /* Pierwsze zdanie przed końcem mózgu (blizna 625c): opcje.dalej to obietnica { caly, reszta }. Cały tekst trafia na ekran, gdy tylko dojdzie;
         reszta jest mówiona po pierwszym zdaniu. Bez reszty (albo gdy obietnica zawiedzie) mowa kończy się na pierwszym zdaniu. */
      if (!dalej) return czesc(t1, true, koniec);
      var reszta = Promise.resolve(dalej).then(function (r) { return r && typeof r.caly === "string" ? r : null; }, function () { return null; });
      reszta.then(function (r) { if (moje === s.mowa && r && r.caly) pokaz(r.caly); });
      czesc(t1, true, function () {
        if (s.usta) { zegar.clearInterval(s.usta); s.usta = null; }
        usta(0);
        reszta.then(function (r) {
          if (moje !== s.mowa) return;
          if (!r || typeof r.reszta !== "string" || !r.reszta) return koniec();
          czesc(r.reszta, false, koniec);
        });
      });
    }

    /* Gdy nie ma gotowego wejścia (blizna 620): przy awarii mózgu Czesław mówi uczciwie o awarii, bez sieci o sieci, po limicie o limicie.
       „Nie mam gotowej odpowiedzi” zostaje tylko dla trybu bez mózgu. */
    function zastepczy(rodzaj) {
      if (rodzaj === "awaria" && K.AWARIA) return wariant("awaria", K.AWARIA, K.AWARIA_WARIANTY);
      if (rodzaj === "siec" && K.BEZ_INTERNETU) return String(K.BEZ_INTERNETU);
      if (rodzaj === "limit" && K.LIMIT_ROZMOW) return String(K.LIMIT_ROZMOW);
      return wariant("bez", K.BEZ_ODPOWIEDZI, K.BEZ_ODPOWIEDZI_WARIANTY);
    }
    /* bezWejsc (blizna 630): po limicie testera Czesław mówi uczciwie o limicie i nie podstawia gotowego wejścia w miejsce odpowiedzi.
       Wyjątek: ból i objawy z serca (blizna 626a). Zgłoszenie bólu albo objawu z serca dostaje gotową kwestię w każdym stanie, także po limicie. */
    function zPlanuB(tekst, powod, rodzaj, bezWejsc) {
      znaczek(powod);
      var k = dopasujKwestie(tekst, lista, true);
      if (bezWejsc && k && k.id !== "bol" && k.id !== "serce") k = null;
      zapamietaj({ pytanie: String(tekst || ""), wejscie: k ? k.id : "", mozg: false });
      osDroga(k ? "wejscie" : "zastepczy");
      mow(k ? tekstKwestii(k) : zastepczy(rodzaj));
    }
    /* Polecenie stanowiska (blizna 637): analiza, trening albo oddech głosem. o.zamiar (js/czeslaw-zamiar.mjs) rozpoznaje je po wzorcach, zanim pytanie
       pójdzie do mózgu, i wykonuje na panelach; oddaje { id, powiedz } albo null (zwykła rozmowa). Ból i objawy z serca zawsze idą zwykłą drogą. */
    function zamiar(p) {
      if (typeof o.zamiar !== "function") return null;
      var k = dopasujKwestie(p, K.KWESTIE || [], true);
      if (k && (k.id === "bol" || k.id === "serce")) return null;
      var z = null;
      try { z = o.zamiar(p); } catch (e) { z = null; }
      return z && typeof z.id === "string" && /^[a-z-]{1,30}$/.test(z.id) ? { id: z.id, powiedz: typeof z.powiedz === "string" ? z.powiedz : "" } : null;
    }
    function odpowiedz(pytanie) {
      var p = String(pytanie || "").replace(/\s+/g, " ").trim().slice(0, PYTANIE_MAX);
      if (el.pytanie) el.pytanie.textContent = p;
      if (!p) { zapamietaj({ pytanie: "", wejscie: "", mozg: false }); osDroga("pusty"); mow(wariant("nie", K.NIE_DOSLYSZALEM, K.NIE_DOSLYSZALEM_WARIANTY)); return Promise.resolve(); }
      var z = zamiar(p);
      if (z) {
        /* Panel mówi sam (wstęp treningu albo oddechu); bez zdania stan wraca do „gotowy”, inaczej „Słucham…” zostałoby po puszczeniu przycisku. */
        znaczek("");
        zapamietaj({ pytanie: p, wejscie: "zamiar:" + z.id, mozg: false, bladMozgu: null });
        osDroga("zamiar");
        if (z.powiedz) mow(z.powiedz);
        else if (s.stan === "slucham" || s.stan === "czekam" || s.stan === "mysle") ustawStan("gotowy");
        return Promise.resolve();
      }
      if (!o.mozg || !o.pytaj) { zPlanuB(p, ""); return Promise.resolve(); }
      if (!o.online()) { zPlanuB(p, "brak internetu", "siec"); return Promise.resolve(); }
      ustawStan("mysle");
      var moje = ++s.mowa, zaPozno = false, t0 = czas(), os = s.os, wczesne = null;
      function awaria(powod, szczegol, rodzaj, bezWejsc) {
        zapamietaj({ bladMozgu: { powod: String(szczegol || powod).slice(0, 120), ms: Math.max(0, czas() - t0) } });
        zPlanuB(p, powod, rodzaj, bezWejsc);
      }
      var limit = new Promise(function (ok) { zegar.setTimeout(function () { zaPozno = true; ok({ czas: true }); }, CZEKAJ_NA_MOZG_MS); });
      function przyjmij(caly) {
        s.historia.push({ pytanie: p, odpowiedz: caly });
        if (s.historia.length > HISTORIA_MAX) s.historia = s.historia.slice(-HISTORIA_MAX);
        zapamietaj({ znakiOdpowiedzi: caly.length });
      }
      /* Pierwsze zdanie przed końcem mózgu (blizna 625c): Czesław zaczyna je mówić od razu, reszta dojdzie w tej samej rozmowie.
         Od tej chwili limit 6 sekund nie przełącza już na gotowe wejście: w najgorszym razie odpowiedzią jest samo pierwsze zdanie. */
      function naPierwsze(zdanie) {
        var z = String(zdanie == null ? "" : zdanie).trim();
        if (moje !== s.mowa || wczesne || !z) return;
        osZnacz(os, "mozg");
        znaczek("");
        osDroga("mozg");
        zapamietaj({ pytanie: p, wejscie: "", mozg: true, bladMozgu: null, wczesneZdanie: true, calaPoMs: null });
        wczesne = { zdanie: z, daj: null };
        var obietnica = new Promise(function (ok) { wczesne.daj = ok; });
        mow(z, { mozg: true, dalej: obietnica });
        moje = s.mowa;
      }
      function dokonczWczesne(r) {
        var caly = r && r.ok && typeof r.odpowiedz === "string" && r.odpowiedz.trim().indexOf(wczesne.zdanie) === 0 ? r.odpowiedz.trim() : wczesne.zdanie;
        przyjmij(caly);
        zapamietaj({ calaPoMs: Math.max(0, Math.round(czas() - t0)) });
        wczesne.daj({ caly: caly, reszta: caly.slice(wczesne.zdanie.length).trim() });
      }
      return Promise.race([Promise.resolve().then(function () { return o.pytaj(p, s.historia.slice(), naPierwsze); }), limit]).then(function (r) {
        if (moje !== s.mowa) return;
        if (wczesne) return dokonczWczesne(r);
        osZnacz(os, "mozg");
        if (r && r.ok && typeof r.odpowiedz === "string" && r.odpowiedz.trim()) {
          znaczek("");
          osDroga("mozg");
          zapamietaj({ pytanie: p, wejscie: "", mozg: true, bladMozgu: null, wczesneZdanie: false, calaPoMs: null });
          przyjmij(r.odpowiedz);
          mow(r.odpowiedz, { bezGlosu: r.glos === false, mozg: true });
        } else if (r && r.limit) awaria(r.tester === true ? "limit dzienny testera" : "limit dzienny rozmów", "", "limit", r.tester === true);
        else if (zaPozno) awaria("brak odpowiedzi w 6 sekund", "", "awaria");
        else awaria("błąd połączenia", r && typeof r.blad === "string" && r.blad ? r.blad : "odpowiedź bez treści", "awaria");
      }, function () { if (moje !== s.mowa) return; if (wczesne) dokonczWczesne(null); else awaria("błąd połączenia", "wyjątek po stronie strony", "awaria"); });
    }

    function czas() { return typeof o.teraz === "function" ? Number(o.teraz()) || 0 : 0; }
    /* Nasłuch (blizna 619): „Słucham…” i kolor przycisku dopiero, gdy przeglądarka zgłosi, że mikrofon naprawdę słucha (onaudiostart);
       wcześniej „Chwila…”. Po puszczeniu przycisku nasłuch trwa jeszcze DOSLUCH_MS, żeby nie uciąć ostatniego słowa. */
    function nacisnij() {
      if (s.stan === "slucham" || s.stan === "czekam") return;
      /* Mikrofon w diagnozie (blizna 625d): czy Czesław mówił w chwili wciśnięcia i ile minęło od końca poprzedniego nasłuchu (null = pierwszy od wczytania strony). */
      var mowil = s.stan === "mowie", przerwa = typeof s.koniecNasluchu === "number" ? Math.max(0, Math.round(czas() - s.koniecNasluchu)) : null;
      zatrzymajMowe();
      s.os = null;
      /* Rozgrzewka funkcji (blizna 625): zanim padnie pytanie, obie funkcje dostają puste żądanie; strona pilnuje, żeby nie częściej niż co pół minuty. */
      try { if (typeof o.rozgrzej === "function") o.rozgrzej(); } catch (e) {}
      s.tekst = "";
      if (el.pytanie) el.pytanie.textContent = "";
      var rec = o.rozpoznawanie ? o.rozpoznawanie() : null;
      if (!rec) { pokazPisanie(); if (el.odpowiedz) el.odpowiedz.textContent = komunikatRozpoznawania(o.online() ? "" : "network").tekst; ustawStan("gotowy"); return; }
      s.rec = rec;
      rec.lang = "pl-PL"; rec.interimResults = true; rec.continuous = true; rec.maxAlternatives = 1;
      var blad = "", t0 = czas(), ostatniT = null, ostatecznyT = null;
      var sluch = { uslyszane: "", blad: "", doMikrofonuMs: null, trzymanieMs: null, przerwaMs: przerwa, mowil: mowil, ostatniTekstMs: null, ostatecznyMs: null, zamkniecieMs: null };
      s.sluch = sluch; s.wcisniete = t0; s.puszczam = false;
      rec.onaudiostart = function () {
        if (s.rec !== rec) return;
        if (sluch.doMikrofonuMs === null) sluch.doMikrofonuMs = Math.round(czas() - t0);
        if (s.stan === "czekam") ustawStan("slucham");
      };
      rec.onresult = function (ev) {
        var t = "", ostateczny = ev.results.length > 0;
        for (var i = 0; i < ev.results.length; i++) { t += ev.results[i][0].transcript + " "; if (ev.results[i].isFinal !== true) ostateczny = false; }
        s.tekst = t.replace(/\s+/g, " ").trim();
        if (el.pytanie) el.pytanie.textContent = s.tekst;
        ostatniT = czas(); if (ostateczny) ostatecznyT = ostatniT;
      };
      rec.onerror = function (ev) { blad = String((ev && ev.error) || "inny"); };
      rec.onend = function () {
        if (s.rec !== rec) return;
        s.rec = null; s.puszczam = false;
        /* Dosłuch w diagnozie (blizna 625d): ostatni tekst, tekst ostateczny i zamknięcie liczone od puszczenia przycisku (s.os.t0); bez puszczenia = brak liczb. */
        var koniec = czas(), puszczone = s.os && typeof s.os.t0 === "number" ? s.os.t0 : null;
        var odPuszczenia = function (t) { return puszczone === null || t === null ? null : Math.round(t - puszczone); };
        s.koniecNasluchu = koniec;
        sluch.ostatniTekstMs = odPuszczenia(ostatniT); sluch.ostatecznyMs = odPuszczenia(ostatecznyT); sluch.zamkniecieMs = odPuszczenia(koniec);
        sluch.uslyszane = s.tekst; sluch.blad = blad;
        zapamietaj({ sluch: sluch });
        var k = blad ? komunikatRozpoznawania(blad) : null;
        if (k && k.pisz) { pokazPisanie(); if (el.odpowiedz) el.odpowiedz.textContent = k.tekst; ustawStan("gotowy"); return; }
        osZnacz(s.os, "tekst");
        odpowiedz(s.tekst);
      };
      ustawStan("czekam");
      try { rec.start(); } catch (e) { s.rec = null; pokazPisanie(); ustawStan("gotowy"); }
    }
    function pusc() {
      if ((s.stan !== "slucham" && s.stan !== "czekam") || !s.rec || s.puszczam) return;
      var rec = s.rec;
      s.puszczam = true;
      if (s.sluch) s.sluch.trzymanieMs = Math.round(czas() - s.wcisniete);
      osNowa();
      zegar.setTimeout(function () { if (s.rec === rec) { try { rec.stop(); } catch (e) {} } }, DOSLUCH_MS);
    }
    function kwestia(i) {
      var k = lista[i];
      if (!k) return;
      if (s.rec) { var r = s.rec; s.rec = null; try { r.abort(); } catch (e) {} }
      if (el.pytanie) el.pytanie.textContent = "";
      s.os = null;
      zapamietaj({ pytanie: "", wejscie: k.id, mozg: false, bladMozgu: null });
      mow(tekstKwestii(k));
    }

    function start() {
      if (el.kwestie) {
        lista.forEach(function (k, i) {
          var b = g.document.createElement("button");
          b.type = "button"; b.className = "cz-kwestia";
          b.textContent = (i < 9 ? (i + 1) + ". " : "") + k.przycisk;
          b.addEventListener("click", function () { kwestia(i); });
          el.kwestie.appendChild(b);
        });
      }
      if (el.przycisk) {
        el.przycisk.addEventListener("pointerdown", function (ev) {
          if (ev && ev.preventDefault) ev.preventDefault();
          /* Przechwycenie wskaźnika: zjechanie palcem albo myszą z przycisku nie kończy nasłuchu. */
          try { if (ev && ev.pointerId !== undefined && el.przycisk.setPointerCapture) el.przycisk.setPointerCapture(ev.pointerId); } catch (e) {}
          nacisnij();
        });
        ["pointerup", "pointercancel"].forEach(function (n) { el.przycisk.addEventListener(n, pusc); });
      }
      if (el.pisz) el.pisz.addEventListener("submit", function (ev) {
        if (ev && ev.preventDefault) ev.preventDefault();
        var t = el.pole ? el.pole.value : "";
        if (el.pole) el.pole.value = "";
        zatrzymajMowe(); s.os = null; odpowiedz(t);
      });
      ustawStan("gotowy"); usta(0); znaczek("");
    }
    /* Cisza (blizna 622): trening na stanowisku ucisza bieżącą wypowiedź przy wejściu i wyjściu; czekanie na mózg też przepada. Nasłuch zostaje. */
    function cisza() {
      zatrzymajMowe();
      if (s.stan === "mowie" || s.stan === "szukam" || s.stan === "mysle") ustawStan("gotowy");
    }
    return { start: start, nacisnij: nacisnij, pusc: pusc, kwestia: kwestia, odpowiedz: odpowiedz, mow: mow, cisza: cisza, stan: function () { return s.stan; }, historia: function () { return s.historia.slice(); }, ostatnio: function () { return s.ostatnio; }, lista: lista };
  }

  g.BM_CZESLAW = { zrodloOdpowiedzi: zrodloOdpowiedzi, doGlosu: doGlosu, normalizuj: normalizuj, dopasujKwestie: dopasujKwestie, podzielNaZdania: podzielNaZdania, wybierzGlos: wybierzGlos, komunikatRozpoznawania: komunikatRozpoznawania,
    ksztaltUst: ksztaltUst, diagnoza: diagnoza, losujBezPowtorki: losujBezPowtorki, wersje: wersje, bezPrzedrostkow: bezPrzedrostkow, opisGlosu: opisGlosu, mediana: mediana, czytajCzasy: czytajCzasy, scena: scena, OS_MAX: OS_MAX, CZEKAJ_NA_MOZG_MS: CZEKAJ_NA_MOZG_MS, HISTORIA_MAX: HISTORIA_MAX, PYTANIE_MAX: PYTANIE_MAX, USTA_KSZTALTOW: USTA_KSZTALTOW };
})(globalThis);
