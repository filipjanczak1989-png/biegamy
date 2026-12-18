/* czeslaw-zamiar.mjs (blizna 637): polecenia głosem na stanowisku Czesława (czeslaw-demo.html), rozpoznawane w kodzie po wzorcach, bez modelu.
   Scena pyta ten plik po każdej wypowiedzi, zanim pytanie pójdzie do mózgu. Polecenie analizy, treningu albo oddechu stanowisko wykonuje samo,
   jak przyciskiem albo klawiszem, i do mózgu nie idzie nic. Wypowiedź niepewna = null, czyli zwykła rozmowa. Ból i objawy z serca scena
   sprawdza wcześniej (gotowe kwestie bol i serce), więc taka wypowiedź tu nie trafia.
   Imiona tylko z listy „Czyje treningi” (z bazy): plik nie zna żadnego imienia i niczego nie zgaduje. Odmianę zdejmuje porównanie z formami
   imienia z listy (trening Olka, Olkowi → Olek). Dwie osoby pasujące tak samo = pytanie, którą wybrać.
   Czesław mówi tylko zdania z policzalnej listy ZDANIA (funkcja czeslaw-glos nagrywa je raz). O analizie wyłącznie „Pokazuję analizę na ekranie.”:
   dane o zdrowiu nie idą do głosu, wynik jest w polu analizy. Imiona też nie idą do głosu: podpowiedź z imionami jest tylko na ekranie.
   Plik BEZ import/export (zwykły <script src> na stanowisku i import w funkcji czeslaw-glos). Bez sieci, pamięci przeglądarki, zegara i losu. */
(function (g) {
  "use strict";
  var JA = "ja", SLOW_MAX = 14, NIEZNANE_PRZY_OSOBIE = 2, NIEZNANE_BEZ_OSOBY = 2;
  var ZDANIA = {
    pokazuje: "Pokazuję analizę na ekranie.",
    ktora: "Pasuje więcej niż jedna osoba z listy. Którą wybrać?",
    nieMa: "Nie wiem, czyj to trening. Powiedz imię z listy albo wybierz osobę na ekranie.",
    tylkoMoje: "Na tym koncie analizuję tylko własne treningi. Powiedz: przeanalizuj mój trening.",
    trwa: "Chwila, poprzednia analiza jeszcze trwa."
  };

  function zbior(napis) { var z = Object.create(null); napis.split(" ").forEach(function (x) { if (x) z[x] = true; }); return z; }
  /** Małe litery, bez polskich znaków i interpunkcji, pojedyncze spacje (jak normalizuj w js/czeslaw-demo.mjs). */
  function normalizuj(s) {
    return String(s == null ? "" : s).toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  }
  function slowa(tekst) { var n = normalizuj(tekst); return n ? n.split(" ") : []; }

  /* Słowa poleceń. Wszystko spoza tych list i spoza imion z listy osób to słowo nieznane: przy poleceniach treningu i oddechu
     jedno nieznane słowo wystarcza, żeby wypowiedź poszła do zwykłej rozmowy. */
  var WYPELNIACZE = zbior("a i no to ok okej dobra dobrze teraz juz wiec tak hej czeslaw czeslawie prosze poprosze czy mozesz mozemy mozna " +
    "na dla z ze w we do od o u sobie nam");
  var UPRZEJME = zbior("mozesz mozemy mozna moglbys dasz damy zrobisz zrobimy przeanalizujesz pokazesz sprawdzisz");
  /* Analiza: polecenie („przeanalizuj”), prośba („możesz przeanalizować”, „chcę ocenić”), „jak poszedł … trening” albo sam rzeczownik bez innych słów
     („analiza treningu Olka”). Zdanie o analizie („analiza pokazuje, że…”, „analiza była dobra”) poleceniem nie jest. */
  var A_ROZKAZ = zbior("przeanalizuj przeanalizujmy przeanalizujesz zanalizuj zanalizujmy analizuj analizujmy");
  var A_ROZKAZ_TRENING = zbior("ocen sprawdz zerknij omow przejrzyj podsumuj rzuc");
  var A_BEZOKOLICZNIK = zbior("przeanalizowac zanalizowac analizowac ocenic sprawdzic omowic przejrzec podsumowac");
  var A_MOGE = zbior("mozesz mozemy mozna moglbys moglabys chce chcemy chcialbym chcialabym trzeba prosze poprosze");
  var A_RZECZOWNIK = zbior("analiza analize analizy analizie analizke");
  var A_POKAZ = zbior("pokaz pokazac zrob zrobic daj dawaj prosze poprosze chce chcemy wlacz odpal uruchom");
  var A_JAK = zbior("poszedl poszla poszlo poszly wypadl wypadla wypadlo wyszedl wyszla wyszlo");
  var A_TRENING = zbior("trening treningu treningi treningow treningiem bieg biegu biegi biegow bieganie biegania");
  var A_INNE = zbior("jak okiem ostatni ostatniego ostatnie ostatnia ostatnim ostatnich wczorajszy wczorajszego wczorajsze dzisiejszy dzisiejszego dzisiejsze " +
    "poprzedni poprzedniego ten tego te ta wczoraj dzis dzisiaj zawodnik zawodnika zawodniczka zawodniczki ekran ekranie");
  /* „mój trening” = własne treningi. „mi” i „mnie” tylko w pytaniu „jak mi poszedł trening”: w „pokaż mi analizę” to zwykłe „pokaż”. */
  var MOJ = zbior("moj moja moje mojego mojej moim moich"), MNIE = zbior("mi mnie ja");
  var A_BLOKADY = zbior("co czym czemu dlaczego polega dziala dzialac jest sa znaczy oznacza daje umiesz potrafisz wiesz kogo kto czyj czyje czyja ile kiedy gdzie nie " +
    "byl bylo byla byly bedzie");
  var KOMENDA = zbior("zrob zrobmy zrobimy zrobic robimy rob robmy dawaj dajemy chcemy chce wlacz wlaczmy wlaczyc odpal odpalmy odpalic pusc puszczaj " +
    "zacznij zacznijmy zaczynamy zaczynaj zaczynajmy zaczac lecimy jedziemy ruszamy startujemy start trening treningu program programu zestaw zestawu " +
    "cwiczenia cwiczenie cwiczen chwile chwila troche szybki szybka szybko krotki krotka krotko jeszcze raz razem wszyscy przed biegiem bieganiem treningiem " +
    "technika technike techniki teraz czas biegacz biegacza biegaczy");
  var P_BLOKADY = zbior("jak ile kiedy co gdzie jaki jaka jakie jakiego jakiej jakim dlaczego czemu kto ktory ktora ktore czym polega wiesz znasz nie jest sa " +
    "byl bylo byla robilismy robilem robilam robiles robilas");
  var START = zbior("zaczynamy zacznijmy zaczynajmy zaczynaj zacznij startujemy startuj start jedziemy lecimy ruszamy dawaj dajemy");
  /* Programy treningu (klucze z js/cwiczenia-nazwy.mjs). Kreska pionowa na końcu = cały wyraz albo cała fraza; bez niej = początek wyrazu. */
  var PROGRAMY = {
    rozgrzewka: ["rozgrz"],
    core: ["core|", "kor|", "brzuch", "brzusz"],
    nogi: ["nogi|", "nog|", "nogami|", "nogach|", "nogom|", "nozki|", "nozek|"],
    gora: ["gora ciala|", "gore ciala|", "gory ciala|", "gorna czesc|", "gornej czesci|", "gorne partie|", "pompk", "pompek|"],
    stabilizacja: ["stabiliz", "rownowag", "balans"],
    pelny: ["pelny zestaw|", "pelen zestaw|", "pelnego zestawu|", "pelnym zestawem|", "caly zestaw|", "calego zestawu|", "calym zestawem|", "wszystkie cwiczenia|"]
  };
  var ODDECH = ["oddech", "oddych", "pooddych"];
  /* Oddech mocy (Wim Hof): na stanowisku go nie ma. Nazwy z js/cwiczenia-nazwy.mjs (oddech.wim, synonimy.wim) i to, co z nich robi rozpoznawanie mowy. */
  var MOC = ["wim|", "wima|", "vim|", "wimhof", "hof|", "hofa|", "hoff|", "hofem|", "oddech mocy|", "oddechu mocy|", "oddechem mocy|", "hiperwentyl"];
  var TECHNIKI = { "478": ["478|", "4 7 8|", "cztery siedem osiem|"], box: ["box|", "boks|", "boxa|", "boksa|", "pudelk", "kwadrat"] };
  var SLOWNIK = Object.create(null);
  [WYPELNIACZE, UPRZEJME, A_ROZKAZ, A_ROZKAZ_TRENING, A_BEZOKOLICZNIK, A_MOGE, A_RZECZOWNIK, A_POKAZ, A_JAK, A_TRENING, A_INNE, MOJ, MNIE, KOMENDA, START].forEach(function (z) { Object.keys(z).forEach(function (x) { SLOWNIK[x] = true; }); });
  /* Słowa, które po zdjęciu polskich znaków wyglądają jak forma imienia (Alę → „ale”, mają → „maja”, idzie → Ida): nigdy nie są imieniem. */
  var NIE_IMIE = zbior("a i o u w z ze we na do od po za przed pod nad przy dla bez przez oraz albo lub ale czy bo jak co kto gdzie kiedy ile " +
    "to ta te ten tego tej tym tu tam tak nie juz jeszcze tylko tez bardzo dobrze dobra dobry ok okej no hej czesc prosze dzieki dziekuje " +
    "mi mnie mu jej go ja ty on ona my wy oni one ci sie sobie nam twoj jego ich nasz ma mam masz mamy maja jest sa byl bylo byla bedzie " +
    "ida ide idzie raz dwa trzy wczoraj jutro zaraz potem");
  function nieImie(x) { return !x || x.length < 2 || !!NIE_IMIE[x] || !!SLOWNIK[x] || !!A_BLOKADY[x] || !!P_BLOKADY[x]; }

  /* Odmiana imion i nazwisk (blizna 637): formy jednego wyrazu z listy osób, żeby „trening Olka” i „Olkowi” trafiały w „Olek”.
     Nadmiar form nie szkodzi: porównanie idzie tylko z osobami z listy, a słowa NIE_IMIE i słowa poleceń nigdy nie są imieniem. */
  function przedE(s) {
    var w = [];
    if (/st$/.test(s)) w.push(s.slice(0, -2) + "scie"); else if (/t$/.test(s)) w.push(s.slice(0, -1) + "cie");
    if (/ch$/.test(s)) w.push(s.slice(0, -2) + "sze"); else if (/k$/.test(s)) w.push(s.slice(0, -1) + "ce");
    if (/g$/.test(s)) w.push(s.slice(0, -1) + "dze");
    if (/r$/.test(s)) w.push(s.slice(0, -1) + "rze");
    if (/d$/.test(s)) w.push(s.slice(0, -1) + "dzie");
    return w;
  }
  /** Tematy wyrazu zakończonego spółgłoską: e ruchome znika w przypadkach zależnych (Marek → Marka, Heniek → Heńka, Paweł → Pawła, Kacper → Kacpra). */
  function tematy(oryginal, n) {
    var w = [n];
    if (/[^aeiouy]iek$/.test(n)) w.push(n.slice(0, -3) + "k"); else if (/[^aeiouy]ek$/.test(n)) w.push(n.slice(0, -2) + "k");
    if (/eł$/.test(oryginal)) w.push(n.slice(0, -2) + "l");
    if (/[^aeiouy]er$/.test(n)) w.push(n.slice(0, -2) + "r");
    if (/[^aeiouy]iec$/.test(n)) w.push(n.slice(0, -3) + "c"); else if (/[^aeiouy]ec$/.test(n)) w.push(n.slice(0, -2) + "c");
    return w;
  }
  function formy(wyraz) {
    var o = String(wyraz == null ? "" : wyraz).toLowerCase().trim(), n = normalizuj(o), w = [];
    function dodaj(x) { if (!nieImie(x) && w.indexOf(x) < 0) w.push(x); }
    if (n.length < 2 || n.indexOf(" ") >= 0) return w;
    dodaj(n);
    var r = n.slice(0, -1), z = n.slice(-1);
    /* Nazwisko żeńskie odmieniane jak przymiotnik (Testowa → Testowej, Testową; Kowalska → Kowalskiej): bez form rzeczownika,
       bo „testowy” i „kowalski” to mianownik męskiego nazwiska z tej samej rodziny. Imię Ewa jest krótsze, więc odmienia się jak rzeczownik. */
    if (n.length >= 5 && /(sk|ck|dzk|ow|ew)a$/.test(n)) { dodaj(r + (/k$/.test(r) ? "iej" : "ej")); return w; }
    if (z === "a") {
      ["y", "i", "e", "o", "u", "ie", "ej", "iej"].forEach(function (k) { dodaj(r + k); });
      przedE(r).forEach(dodaj);
      if (/i$/.test(r)) dodaj(r);
      if (/j$/.test(r)) dodaj(r.slice(0, -1) + "i");
    } else if (z === "o") {
      ["a", "owi", "em", "iem", "u", "y", "i", "e", "ie"].forEach(function (k) { dodaj(r + k); });
    } else if (z === "i" || z === "y") {
      ["ego", "emu", "m"].forEach(function (k) { dodaj(n + k); dodaj(r + k); });
    } else if (z !== "e" && z !== "u" && /[a-z]/.test(z)) {
      tematy(o, n).forEach(function (s) {
        ["a", "owi", "em", "iem", "u", "ie", "e"].forEach(function (k) { dodaj(s + k); });
        przedE(s).forEach(dodaj);
      });
    }
    return w;
  }

  /** Osoby z listy pasujące do wypowiedzi: najwięcej trafionych wyrazów imienia i nazwiska. Pozycja „Moje treningi” i wiersz bez imienia (imie: false) nie mają imion. */
  function osoby(t, lista) {
    var mam = Object.create(null), naj = 0, wynik = [], uzyte = Object.create(null);
    t.forEach(function (x) { mam[x] = true; });
    (Array.isArray(lista) ? lista : []).forEach(function (x) {
      if (!x || x.wartosc === JA || x.imie === false || typeof x.nazwa !== "string") return;
      var pkt = 0;
      x.nazwa.split(/[\s-]+/).forEach(function (wyraz) {
        var traf = formy(wyraz).filter(function (f) { return mam[f]; });
        if (traf.length) { pkt++; traf.forEach(function (f) { uzyte[f] = true; }); }
      });
      if (pkt > naj) { naj = pkt; wynik = [x]; } else if (pkt && pkt === naj) wynik.push(x);
    });
    return { osoby: wynik, uzyte: uzyte };
  }

  /** „czy” zostaje tylko w prośbie („czy możesz…”, „czy możemy…”); inaczej to pytanie, więc zwykła rozmowa. */
  function blokada(t, B) {
    for (var i = 0; i < t.length; i++) {
      if (B[t[i]]) return true;
      if (t[i] === "czy" && !UPRZEJME[t[i + 1]]) return true;
    }
    return false;
  }
  /** Indeksy słów zużytych przez wzorce z listy (cały wyraz, fraza albo początek wyrazu); brak trafienia = null. */
  function zuzyj(t, wzorce) {
    var z = null;
    (wzorce || []).forEach(function (w0) {
      var caly = /\|$/.test(w0), w = normalizuj(w0), cz = w ? w.split(" ") : [];
      if (!cz.length) return;
      for (var i = 0; i + cz.length <= t.length; i++) {
        var ok = true;
        for (var j = 0; j < cz.length && ok; j++) ok = caly || cz.length > 1 ? t[i + j] === cz[j] : t[i + j].indexOf(cz[j]) === 0;
        if (ok) { z = z || {}; for (var k = 0; k < cz.length; k++) z[i + k] = true; }
      }
    });
    return z;
  }
  function ileNieznanych(t, uzyte) { return t.filter(function (x) { return !SLOWNIK[x] && !uzyte[x]; }).length; }
  function wlasne(obj, k) { return Object.prototype.hasOwnProperty.call(obj, k) ? obj[k] : []; }
  function dolicz(a, b) { if (b) Object.keys(b).forEach(function (k) { a[k] = true; }); return a; }
  function wszystkieZnane(t, zuzyte, slowniki) {
    for (var i = 0; i < t.length; i++) {
      if (zuzyte[i]) continue;
      if (!slowniki.some(function (s) { return s[t[i]]; })) return false;
    }
    return true;
  }

  /* Samo „jak” bez polecenia i bez „poszedł” to pytanie („jak przeanalizować trening?”, „jak wygląda analiza?”), więc zwykła rozmowa.
     Osoba z listy wygrywa z „moim”; bez osoby i bez „mojego” = osoba wybrana na liście, jak przyciskiem. „Mi” i „mnie” znaczą własne treningi
     tylko w pytaniu „jak mi poszedł trening”; słowa „poszedł”, „wyszło” poza tym pytaniem są nieznane („analiza wyszła dobrze” to nie polecenie). */
  function analiza(t, lista) {
    var jest = function (z) { return t.some(function (x) { return z[x]; }); };
    var trening = jest(A_TRENING), poszlo = jest(A_JAK), jak = t.indexOf("jak") >= 0;
    var rozkaz = jest(A_ROZKAZ) || (trening && jest(A_ROZKAZ_TRENING));
    var pytanieJak = jak && poszlo && trening;
    var mocne = rozkaz || (jest(A_BEZOKOLICZNIK) && jest(A_MOGE)) || (jest(A_RZECZOWNIK) && jest(A_POKAZ)) || pytanieJak;
    if (jak && !rozkaz && !pytanieJak) return null;
    if (!mocne && !jest(A_RZECZOWNIK)) return null;
    if (blokada(t, A_BLOKADY)) return null;
    var o = osoby(t, lista), ja = t.some(function (x) { return MOJ[x] || (pytanieJak && MNIE[x]); });
    var nieznane = t.filter(function (x) { return (!SLOWNIK[x] || (A_JAK[x] && !pytanieJak)) && !o.uzyte[x]; }).length;
    if (!mocne && nieznane) return null;
    if (o.osoby.length || ja) {
      if (nieznane > NIEZNANE_PRZY_OSOBIE) return null;
      if (o.osoby.length > 1) return { typ: "analiza-ktora", kandydaci: o.osoby.slice() };
      return { typ: "analiza", kto: o.osoby.length ? o.osoby[0].wartosc : JA };
    }
    if (!nieznane) return { typ: "analiza", kto: null };
    return trening && nieznane <= NIEZNANE_BEZ_OSOBY ? { typ: "analiza-nie-ma" } : null;
  }
  function trening(t, programy) {
    var traf = [], zuzyte = {};
    (Array.isArray(programy) ? programy : []).forEach(function (p) {
      if (!p || typeof p.id !== "string") return;
      var z = zuzyj(t, wlasne(PROGRAMY, p.id).concat(typeof p.nazwa === "string" && p.nazwa ? [p.nazwa + "|"] : []));
      if (z) { traf.push(p.id); dolicz(zuzyte, z); }
    });
    if (traf.length !== 1 || blokada(t, P_BLOKADY) || !wszystkieZnane(t, zuzyte, [KOMENDA, WYPELNIACZE])) return null;
    return { typ: "trening", program: traf[0] };
  }
  function oddech(t, techniki, otwarty) {
    var moc = zuzyj(t, MOC), og = zuzyj(t, ODDECH), traf = [], zuzyte = dolicz(dolicz({}, moc), og);
    (Array.isArray(techniki) ? techniki : []).forEach(function (x) {
      if (!x || typeof x.id !== "string") return;
      var z = zuzyj(t, wlasne(TECHNIKI, x.id).concat(typeof x.nazwa === "string" && x.nazwa ? [x.nazwa + "|"] : []));
      if (z) { traf.push(x.id); dolicz(zuzyte, z); }
    });
    if (!moc && !og && !(otwarty && traf.length)) return null;
    if (blokada(t, P_BLOKADY) || !wszystkieZnane(t, zuzyte, [KOMENDA, WYPELNIACZE])) return null;
    if (moc) return { typ: "oddech-mocy" };
    return traf.length > 1 ? null : { typ: "oddech", technika: traf[0] || null };
  }
  function start(t, k) {
    var gotowe = k.trening === "przed" || k.trening === "po" || k.oddech === "przed" || k.oddech === "po";
    var jest = t.some(function (x) { return START[x]; }) || !!zuzyj(t, ["do dziela|", "jeszcze raz|"]);
    if (!gotowe || !jest || blokada(t, P_BLOKADY)) return null;
    return wszystkieZnane(t, zuzyj(t, ["do dziela|"]) || {}, [KOMENDA, WYPELNIACZE, START]) ? { typ: "start" } : null;
  }

  /** Zamiar wypowiedzi albo null (zwykła rozmowa). k: { osoby, kandydaci, programy, techniki, trening, oddech } (fazy paneli). */
  function rozpoznaj(tekst, kontekst) {
    var k = kontekst || {}, t = slowa(tekst);
    if (!t.length || t.length > SLOW_MAX) return null;
    /* Odpowiedź na „którą wybrać?”: samo imię i nazwisko („Testowej”, „tę Alę Testową”); pytanie albo dłuższe zdanie idzie dalej zwykłą drogą. */
    if (Array.isArray(k.kandydaci) && k.kandydaci.length) {
      var c = osoby(t, k.kandydaci);
      if (c.osoby.length === 1 && !blokada(t, A_BLOKADY) && ileNieznanych(t, c.uzyte) <= NIEZNANE_PRZY_OSOBIE) return { typ: "analiza", kto: c.osoby[0].wartosc };
    }
    return analiza(t, k.osoby) || oddech(t, k.techniki, !!k.oddech && k.oddech !== "rozmowa") || trening(t, k.programy) || start(t, k);
  }

  /** Podpowiedź na ekran przy kilku pasujących osobach (imiona tylko tu, nie w głosie). */
  function podpowiedz(kandydaci) {
    var n = kandydaci.map(function (x) { return x.nazwa; });
    return "Którą osobę wybrać: " + (n.length > 1 ? n.slice(0, -1).join(", ") + " czy " + n[n.length - 1] : n[0] || "") + "? Powiedz imię i nazwisko albo wybierz osobę na liście.";
  }
  function kwestie() { return Object.keys(ZDANIA).map(function (k) { return ZDANIA[k]; }); }

  /** Stanowisko: wykonuje zamiar na panelach strony. o: { trening(), oddech(), analiza() } oddają silniki albo null.
      Oddaje { id, powiedz } (powiedz = zdanie dla Czesława; puste, gdy mówi sam panel) albo null = zwykła rozmowa.
      W trakcie treningu albo oddechu nic nie przerywa. Kandydaci po pytaniu „którą?” czekają tylko na jedną wypowiedź. */
  function stanowisko(o) {
    var czeka = null;
    function daj(f) { try { return typeof f === "function" ? f() || null : null; } catch (e) { return null; } }
    function faza(x) { try { return x ? String(x.stan().faza) : "rozmowa"; } catch (e) { return "rozmowa"; } }
    function obsluz(tekst) {
      var tr = daj(o && o.trening), od = daj(o && o.oddech), an = daj(o && o.analiza), ftr = faza(tr), fod = faza(od), kandydaci = czeka;
      czeka = null;
      if (ftr === "trwa" || fod === "trwa") return null;
      var r = rozpoznaj(tekst, { osoby: an ? an.osoby() : [], kandydaci: kandydaci, programy: tr ? tr.programy() : [], techniki: od ? od.techniki() : [], trening: ftr, oddech: fod });
      if (!r) return null;
      function zamknij(oprocz) {
        if (oprocz !== "trening" && tr && ftr !== "rozmowa") tr.wyjdz();
        if (oprocz !== "oddech" && od && fod !== "rozmowa") od.wyjdz();
      }
      if (r.typ.indexOf("analiza") === 0) {
        if (!an) return null;
        zamknij("");
        if (r.typ === "analiza-ktora") {
          if (an.podpowiedz(podpowiedz(r.kandydaci)) === false) return { id: "analiza-trwa", powiedz: ZDANIA.trwa };
          czeka = r.kandydaci;
          return { id: "analiza-ktora", powiedz: ZDANIA.ktora };
        }
        if (r.typ === "analiza-nie-ma") return { id: "analiza-nie-ma", powiedz: an.osoby().length < 2 ? ZDANIA.tylkoMoje : ZDANIA.nieMa };
        var w = an.analizuj(r.kto);
        if (w === "trwa") return { id: "analiza-trwa", powiedz: ZDANIA.trwa };
        return w === "start" ? { id: "analiza", powiedz: ZDANIA.pokazuje } : { id: "analiza-nie-ma", powiedz: ZDANIA.nieMa };
      }
      if (r.typ === "trening") {
        if (!tr) return null;
        zamknij("trening");
        return tr.wybierzGlosem(r.program) ? { id: "trening", powiedz: "" } : null;
      }
      if (r.typ === "oddech" || r.typ === "oddech-mocy") {
        if (!od) return null;
        zamknij("oddech");
        var ok = r.typ === "oddech-mocy" ? od.bezMocy() : r.technika ? od.wybierzGlosem(r.technika) : od.otworzGlosem();
        return ok ? { id: r.typ, powiedz: "" } : null;
      }
      if (tr && (ftr === "przed" || ftr === "po")) return tr.zacznij() ? { id: "start", powiedz: "" } : null;
      if (od && (fod === "przed" || fod === "po")) return od.zacznij() ? { id: "start", powiedz: "" } : null;
      return null;
    }
    return { obsluz: obsluz, czeka: function () { return czeka ? czeka.slice() : null; } };
  }

  g.BM_CZESLAW_ZAMIAR = { JA: JA, SLOW_MAX: SLOW_MAX, ZDANIA: ZDANIA, PROGRAMY: PROGRAMY, TECHNIKI: TECHNIKI, MOC: MOC, normalizuj: normalizuj, formy: formy, osoby: osoby,
    rozpoznaj: rozpoznaj, podpowiedz: podpowiedz, kwestie: kwestie, stanowisko: stanowisko };
})(globalThis);
