// FORMA, JEDNO ZDANIE (blizna-546, Filip 8.12.2026, runda 2 zakładki Forma). Plik BEZ import/export (globalThis.BM_FORMA_ZDANIE), zwykły <script src>.
// Zakładka mówi o formie jednym zdaniem, które da się obronić liczbami. Progi i zdania stoją tu jako stałe:
// zmiana progu albo brzmienia to JEDNA linia w PROGI, ZDANIA albo WYJATKI (test sprawdza reguły, nie przepisuje zdań).
// Słownik całej zakładki: forma, kondycja, zmęczenie. Słowo „wypoczęty” tylko przy formie.
// Ten plik niczego nie liczy z wpisów i nie zna wzoru formy: dostaje gotowe liczby (forma, kondycja dziś i sprzed 30 dni).
(function (g) {
  "use strict";
  var PROGI = {
    zmeczony: -10,        // forma poniżej: zmęczony
    swiezy: 5,            // forma powyżej: wypoczęty; pomiędzy, razem z granicami: w rytmie
    bardzoZmeczony: -30,  // forma poniżej: wyjątek „zmęczenie bardzo wysokie”
    kierunekProc: 5,      // kondycja z 30 dni: ponad +5 % rośnie, poniżej −5 % spada, pomiędzy, razem z granicami: stoi
    startDni: 14,         // start w ciągu tylu dni przy formie „wypoczęty”: zdanie o starcie
    progDanych: 5,        // poniżej tylu treningów formy nie oceniamy
    lekkiProc: 70,        // obciążenie tygodnia poniżej 70 % własnej średniej: lekki tydzień
    ciezkiProc: 130,      // powyżej 130 %: ciężki tydzień; pomiędzy: typowy
    tygodniDoSredniej: 4, // średnia obciążenia z mniej niż tylu tygodni nie daje słowa
    rekordStaryMies: 6,   // predykcje: rekord starszy niż tyle miesięcy (liczone od końca roku rekordu) to dawny wynik
    spadekPredProc: 10,   // predykcje: kondycja niższa o ponad tyle % niż miesiąc temu daje ten sam dopisek
    zegarekTetno: 5,      // sygnał z zegarka: tętno spoczynkowe wyższe o ponad tyle uderzeń niż średnia z wcześniejszych dni
    zegarekHrvProc: 15,   // sygnał z zegarka: zmienność tętna (HRV) niższa o ponad tyle % niż średnia z wcześniejszych dni
    zegarekGotowosc: 40,  // sygnał z zegarka: ocena gotowości z zegarka poniżej tej wartości
    pasekZapas: 30        // pasek trzech stref: ile punktów formy widać poza progami „zmęczony” i „wypoczęty”
  };
  // [zdanie pełne, sam opis dla konta z trenerem albo z aktywną kontuzją]; null = zdanie pełne nie zawiera rady
  var ZDANIA = {
    "zmeczony|rosnie": ["Mocno trenujesz i kondycja rośnie. Zmęczenie jest wysokie, zaplanuj lżejsze dni.", "Mocno trenujesz i kondycja rośnie. Zmęczenie jest wysokie."],
    "zmeczony|stoi": ["Zmęczenie jest wysokie, a kondycja stoi w miejscu. To sygnał na odpoczynek.", "Zmęczenie jest wysokie, a kondycja stoi w miejscu."],
    "zmeczony|spada": ["Ostatnie dni były mocne po lżejszym okresie. Dokładaj spokojnie.", "Ostatnie dni były mocne po lżejszym okresie."],
    "rytm|rosnie": ["Jesteś w rytmie: kondycja rośnie, zmęczenie pod kontrolą.", null],
    "rytm|stoi": ["Trzymasz poziom: trenujesz tyle, co ostatnio.", null],
    "rytm|spada": ["Trenujesz mniej niż miesiąc temu, kondycja powoli spada.", null],
    "swiezy|rosnie": ["Jesteś wypoczęty, a kondycja rośnie. Dobry moment na mocny trening albo start.", "Jesteś wypoczęty, a kondycja rośnie."],
    "swiezy|stoi": ["Jesteś wypoczęty, a kondycja trzyma poziom. Dobry moment na mocny trening albo start.", "Jesteś wypoczęty, a kondycja trzyma poziom."],
    "swiezy|spada": ["Jesteś wypoczęty, bo trenujesz mniej: kondycja spadła o {X}% przez miesiąc. To odpoczynek, nie szczyt formy.", null]
  };
  var WYJATKI = {
    zegarek: ["Organizm jeszcze pracuje: pomiary z zegarka odbiegają od Twojej normy. Dziś lepiej spokojnie.", "Organizm jeszcze pracuje: pomiary z zegarka odbiegają od Twojej normy."],
    bardzo: ["Zmęczenie jest bardzo wysokie. Najbliższe dni lekko.", "Zmęczenie jest bardzo wysokie."],
    start: "Do startu {N}: forma rośnie, tak ma być przed startem.",
    startDzis: "Start dziś: forma jest wysoka, tak ma być.",
    brakuje: "Masz {MA}, do oceny formy brakuje {BRAK}.",
    brakujeZero: "Do oceny formy brakuje {BRAK}."
  };
  var NAZWY = { zmeczony: "zmęczony", rytm: "w rytmie", swiezy: "wypoczęty", brak: "za mało danych" };
  /* blizna-558: emblematy (ozdoba karty formy i sekcji rekordów). Jeden na kartę, wybierany tam, gdzie zdanie: wyjątek z własną grafiką zastępuje
     emblemat stanu, wyjątek bez grafiki (sygnał z zegarka, zmęczenie bardzo wysokie) zostaje przy emblemacie stanu,
     a gdy stanu nie ma (sygnał z zegarka pod progiem danych, blizna-559), przy emblemacie progu danych: karta nigdy nie jest bez emblematu. Plik: katalog + "forma-" + nazwa + ".webp". */
  var EMBLEMATY = {
    katalog: "assets/ui/forma/", bok: 76, bokSekcji: 64,
    stan: { zmeczony: "zmeczony", rytm: "w-rytmie", swiezy: "wypoczety" },
    wyjatek: { kontuzja: "kontuzja", prog: "malo-danych", start: "start" },
    sekcja: { rekordy: "rekordy" }
  };
  var OBCIAZENIE = { lekki: "lekki tydzień", typowy: "typowy tydzień", ciezki: "ciężki tydzień" };
  /* zdania wiersza „Obciążenie” (blizna-553): {P} punkty ostatniego pełnego tygodnia, {S} słowo, {K} liczba wcześniejszych tygodni, {M} ich średnia, {N} próg, {B} tydzień w toku */
  var OBC_ZDANIA = {
    pelny: "Ostatni pełny tydzień: {P} pkt, {S}. Twoja średnia z {K} wcześniejszych tygodni: {M} pkt.",
    bezSlowa: "Ostatni pełny tydzień: {P} pkt. Ocenę tygodnia pokażemy po {N} wcześniejszych tygodniach treningów.",
    wToku: "Bieżący tydzień jest w toku: {B} pkt.",
    punkty: "Punkty obciążenia liczymy z czasu, rodzaju treningu i samopoczucia.",
  };
  var PROGNOZA = { plan: "według planu", bez: "jeśli nie będziesz trenować" };
  var PLAN_DZIS = "Dziś w planie: {T}";
  var DOPISEK = "Forma to szacunek z czasu, rodzaju treningu i samopoczucia, nie pomiar z tętna.";
  /* dział „Dokąd to zmierza” (blizna-554): {D} liczba dni z odmianą, {L} lista rekordów z rokiem, {P} procent */
  var START = { dzis: "Start dziś.", jutro: "Start jutro.", za: "Do startu {D}.", wWierszu: { dzis: "dziś", jutro: "jutro", za: "za {D}" } };
  var PREDYKCJE = {
    zrodlo: "Szacunki liczymy z Twoich rekordów: {L}.",
    wWierszu: "z rekordu: ",
    dawne: "Dawne wyniki: {L}. Szacunki z nich mogą być dziś za szybkie.",
    kondycja: "Kondycja jest o {P}% niższa niż miesiąc temu, więc dziś te czasy mogą być poza zasięgiem.",
  };
  /* podpis części wykresu trendu po prawej od linii „Dziś” (blizna-552, blizna-557): {D} ostatni dzień z wpisem w planie jako DD.MM */
  var WYKRES = { plan: "Po prawej od „Dziś”: linia ciągła według planu do {D}, dalej przerywana: jeśli potem nie będziesz trenować.", bezPlanu: "Po prawej od „Dziś” linia przerywana: prognoza, jeśli nie będziesz trenować." };

  function liczba(x) { return typeof x === "number" && isFinite(x); }
  function odmiana(n, a, b, c) { var d = n % 10, s = n % 100; return n === 1 ? a : (d >= 2 && d <= 4 && !(s >= 12 && s <= 14)) ? b : c; }
  function treningi(n) { return n + " " + odmiana(n, "trening", "treningi", "treningów"); }
  function treningow(n) { return n + (n === 1 ? " treningu" : " treningów"); }
  function dni(n) { return n + (n === 1 ? " dzień" : " dni"); }

  function stanFormy(forma) { return forma < PROGI.zmeczony ? "zmeczony" : forma > PROGI.swiezy ? "swiezy" : "rytm"; }
  // zmiana kondycji w % względem wartości sprzed 30 dni; null, gdy miesiąc temu kondycji jeszcze nie było
  function zmianaProc(kondycja, kondycja30) { return liczba(kondycja) && liczba(kondycja30) && kondycja30 > 0 ? (kondycja - kondycja30) / kondycja30 * 100 : null; }
  // konto młodsze niż miesiąc (brak wartości sprzed 30 dni): kondycja dopiero powstaje, więc „rośnie”
  function kierunek(proc) { return proc === null ? "rosnie" : proc > PROGI.kierunekProc ? "rosnie" : proc < -PROGI.kierunekProc ? "spada" : "stoi"; }

  // w: { treningow, forma, kondycja, kondycja30, trener, kontuzja, zegarek, startZaDni, planDzis }
  // Zwraca { zdanie, stan, nazwa, kierunek, wyjatek, procent, plan }.
  // Ważność wyjątków: sygnał z zegarka, próg danych (bez niego nie ma formy do opisania), zmęczenie bardzo wysokie, kontuzja, start.
  function zdanie(w) {
    w = w || {};
    var n = liczba(w.treningow) && w.treningow > 0 ? Math.floor(w.treningow) : 0, samOpis = !!(w.trener || w.kontuzja);
    var plan = w.trener && w.planDzis ? PLAN_DZIS.replace("{T}", String(w.planDzis)) : null;
    var maForme = n >= PROGI.progDanych && liczba(w.forma), stan = maForme ? stanFormy(w.forma) : null;
    var wynik = function (tekst, wyj, k, proc) { return { zdanie: tekst, stan: stan, nazwa: NAZWY[stan || "brak"], emblemat: EMBLEMATY.wyjatek[wyj] || EMBLEMATY.stan[stan] || EMBLEMATY.wyjatek.prog, kierunek: k || null, wyjatek: wyj, procent: liczba(proc) ? proc : null, plan: plan }; };
    if (w.zegarek) return wynik(WYJATKI.zegarek[samOpis ? 1 : 0], "zegarek");
    if (!maForme) { var brak = treningow(Math.max(1, PROGI.progDanych - n)); return wynik(n ? WYJATKI.brakuje.replace("{MA}", treningi(n)).replace("{BRAK}", brak) : WYJATKI.brakujeZero.replace("{BRAK}", brak), "prog"); }
    var proc = zmianaProc(w.kondycja, w.kondycja30), k = kierunek(proc);
    if (w.forma < PROGI.bardzoZmeczony) return wynik(WYJATKI.bardzo[samOpis ? 1 : 0], "bardzo", k, proc);
    var para = ZDANIA[stan + "|" + k], tekst = (samOpis && para[1] ? para[1] : para[0]).replace("{X}", proc === null ? "0" : String(Math.round(Math.abs(proc))));
    if (w.kontuzja) return wynik(tekst, "kontuzja", k, proc);
    if (stan === "swiezy" && liczba(w.startZaDni) && w.startZaDni >= 0 && w.startZaDni <= PROGI.startDni) return wynik(w.startZaDni === 0 ? WYJATKI.startDzis : WYJATKI.start.replace("{N}", dni(Math.floor(w.startZaDni))), "start", k, proc);
    return wynik(tekst, null, k, proc);
  }

  // słowo dla tygodnia na tle średniej z własnych tygodni (lista bez ocenianego i bez bieżącego, niepełnego); null, gdy nie ma z czego liczyć
  function obciazenie(tydzien, wczesniejsze) {
    var pelne = (wczesniejsze || []).filter(liczba);
    if (!liczba(tydzien) || pelne.length < PROGI.tygodniDoSredniej) return null;
    var sr = pelne.reduce(function (a, b) { return a + b; }, 0) / pelne.length;
    if (!(sr > 0)) return null;
    var p = tydzien / sr * 100;
    return { procent: Math.round(p), srednia: Math.round(sr), slowo: p < PROGI.lekkiProc ? OBCIAZENIE.lekki : p > PROGI.ciezkiProc ? OBCIAZENIE.ciezki : OBCIAZENIE.typowy };
  }

  // predykcje: czy liczymy je z dawnego wyniku. Baza zna tylko ROK rekordu, więc wiek liczymy od końca tego roku (decyzja Filipa 8.12).
  // dzis: "RRRR-MM-DD". Zwraca { rekord: bool, kondycja: bool, dawny: bool }.
  function dawnyWynik(rokRekordu, dzis, procentKondycji) {
    var rekord = false, m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dzis || ""));
    if (liczba(rokRekordu) && m) { var mies = (Number(m[1]) - rokRekordu - 1) * 12 + Number(m[2]); rekord = mies > PROGI.rekordStaryMies; }
    var kond = liczba(procentKondycji) && procentKondycji < -PROGI.spadekPredProc;
    return { rekord: rekord, kondycja: kond, dawny: rekord || kond };
  }

  // sygnał z zegarka: najnowszy pomiar na tle średniej z wcześniejszych dni. pomiary: od najnowszego, pola resting_hr, hrv, readiness (jak w tabeli pomiarów).
  function sygnalZegarka(pomiary) {
    var p = (pomiary || []).filter(function (x) { return x && typeof x === "object"; });
    if (!p.length) return false;
    var o = p[0], sr = function (k) { var v = p.slice(1).map(function (x) { return x[k]; }).filter(liczba); return v.length ? v.reduce(function (a, b) { return a + b; }, 0) / v.length : null; };
    var t0 = sr("resting_hr"), h0 = sr("hrv");
    if (liczba(o.resting_hr) && t0 !== null && o.resting_hr - t0 > PROGI.zegarekTetno) return true;
    if (liczba(o.hrv) && h0 !== null && h0 > 0 && (h0 - o.hrv) / h0 * 100 > PROGI.zegarekHrvProc) return true;
    return liczba(o.readiness) && o.readiness < PROGI.zegarekGotowosc;
  }
  // pasek trzech stref: położenie znacznika (0–100 %) i szerokości stref (zmęczony, w rytmie, wypoczęty) na skali od progu „zmęczony” − zapas do progu „wypoczęty” + zapas
  function pasek(forma) {
    var od = PROGI.zmeczony - PROGI.pasekZapas, dl = PROGI.swiezy + PROGI.pasekZapas - od, proc = function (x) { return (x - od) / dl * 100; };
    return { znacznik: liczba(forma) ? Math.max(0, Math.min(100, proc(forma))) : null, strefy: [proc(PROGI.zmeczony), proc(PROGI.swiezy) - proc(PROGI.zmeczony), 100 - proc(PROGI.swiezy)], nazwy: [NAZWY.zmeczony, NAZWY.rytm, NAZWY.swiezy] };
  }

  function prognoza(maPlan) { return maPlan ? PROGNOZA.plan : PROGNOZA.bez; }

  g.BM_FORMA_ZDANIE = { PROGI: PROGI, ZDANIA: ZDANIA, WYJATKI: WYJATKI, NAZWY: NAZWY, EMBLEMATY: EMBLEMATY, OBCIAZENIE: OBCIAZENIE, OBC_ZDANIA: OBC_ZDANIA, PROGNOZA: PROGNOZA, PLAN_DZIS: PLAN_DZIS, DOPISEK: DOPISEK, WYKRES: WYKRES, START: START, PREDYKCJE: PREDYKCJE,
    stanFormy: stanFormy, zmianaProc: zmianaProc, kierunek: kierunek, zdanie: zdanie, obciazenie: obciazenie, dawnyWynik: dawnyWynik, prognoza: prognoza, treningi: treningi, dni: dni, sygnalZegarka: sygnalZegarka, pasek: pasek };
})(globalThis);
