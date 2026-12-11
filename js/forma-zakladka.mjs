// FORMA, ZAKŁADKA W WARIANCIE B (blizna-543, Filip 8.12.2026). Plik BEZ import/export (globalThis.BM_FORMA_ZAKLADKA), zwykły <script src>.
// Pierwszy ekran odpowiada: „Ten tydzień” z trzema kaflami, karta Kilometry, niżej wiersze z gotową liczbą (rozwinięty naraz jeden).
// Skąd liczby: kilometry i sumy z funkcji bazy forma_statystyki (blizna-533), forma (TSB, CTL, ATL) z renderFormaForAthlete,
// która liczy ją przez window.formaSeria. Ten plik niczego nie sumuje z wpisów i nie zna wzoru formy.
// Tekst wchodzi do strony wyłącznie przez textContent (żadnego innerHTML z danych).
// Stany: nowe konto (jedna spokojna karta), wpisy bez czasu (zdanie z „Uzupełnij”), brak sieci (ostatni zapisany stan z dopiskiem „stan z ...”),
// błąd (komunikat i „Spróbuj ponownie”; gdy padł jeden blok, komunikat tylko w nim).
(function (g) {
  "use strict";
  var MIES = ["sty", "lut", "mar", "kwi", "maj", "cze", "lip", "sie", "wrz", "paź", "lis", "gru"];
  var MIES_M = ["styczeń", "luty", "marzec", "kwiecień", "maj", "czerwiec", "lipiec", "sierpień", "wrzesień", "październik", "listopad", "grudzień"];
  var MIES_D = ["stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia", "września", "października", "listopada", "grudnia"];
  var PROG_FORMY = 5;        /* tyle treningów w 90 dniach, żeby pokazać formę (ta sama liczba co dotychczasowe „Za mało danych”) */
  var TYGODNI_NA_KARCIE = 12;
  var MIN_SLUPKOW = 4;   /* krótka historia: słupki od pierwszego okresu z treningiem, ale nie mniej niż tyle pozycji */
  var BRAK = "brak danych";
  var WIERSZE_FORMY = ["forma", "trend", "obciazenie", "wiecej"];
  var WIERSZE = ["forma", "trend", "obciazenie", "rekordy", "start", "predykcje", "wiecej", "porownaj"];
  var SERIA_MIN = 2;         /* seria tygodni jest rekordem dopiero od dwóch tygodni z rzędu */
  var OKRESY_REKORDU = 2;    /* „najlepszy tydzień / miesiąc” ma sens, gdy jest z czym porównać: tyle okresów z biegiem */

  function liczba(x) { if (x === null || x === undefined || x === "" || typeof x === "boolean") return null; var n = Number(x); return isFinite(n) && n >= 0 ? n : null; }
  function pole(o, k) { return o && typeof o === "object" ? liczba(o[k]) : null; }
  function data(s) { var p = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s == null ? "" : s)); return p ? new Date(Date.UTC(+p[1], +p[2] - 1, +p[3])) : null; }
  function dw(n) { return (n < 10 ? "0" : "") + n; }
  function odmiana(n, f) { var j = n % 10, d = n % 100; return n === 1 ? f[0] : (j >= 2 && j <= 4 && (d < 12 || d > 14) ? f[1] : f[2]); }
  /* km do wyświetlenia: poniżej 100 z jedną cyfrą po przecinku, od 100 w całości */
  function km(n) { return n === null || n === undefined || !isFinite(n) ? BRAK : (n >= 100 ? Math.round(n) : Math.round(n * 10) / 10).toLocaleString("pl-PL"); }
  function czas(s) { if (s === null) return ""; var m = Math.round(s / 60), h = Math.floor(m / 60); return h ? h + " h " + (m % 60) + " min" : m + " min"; }
  function zeZnakiem(n) { var r = Math.round(n); return (r > 0 ? "+" : r < 0 ? "−" : "") + Math.abs(r); }

  function okresTygodnia(od, krotko) {
    var ost = new Date(od.getTime() + 6 * 864e5), M = krotko ? MIES : MIES_D;
    if (od.getUTCMonth() === ost.getUTCMonth()) return od.getUTCDate() + "–" + ost.getUTCDate() + " " + M[ost.getUTCMonth()];
    return od.getUTCDate() + " " + MIES[od.getUTCMonth()] + "–" + ost.getUTCDate() + " " + MIES[ost.getUTCMonth()];
  }

  /* Odpowiedź forma_statystyki → wszystko, co widać na pierwszym ekranie. null w polu zostaje „brak danych”, zero z bazy zostaje zerem. */
  /* plan (blizna-549): { od, km } z ekranu Dziś, czyli kilometry biegowe z planu na tydzień zaczynający się w dniu „od”; liczy się tylko dla tego samego tygodnia co odpowiedź bazy */
  function model(w, plan) {
    w = w && typeof w === "object" ? w : {};
    var dzis = data(w.dzis) || data(w.tydzien && w.tydzien.od), t = w.tydzien, odT = data(t && t.od);
    var biegi = pole(t, "liczba"), cz = pole(t, "czas_s"), inne = pole(t, "inne_liczba"), inneKm = pole(t, "inne_km"), pop = pole(w.poprzedni_tydzien, "km");
    var szczegoly = [];
    if (biegi !== null) szczegoly.push(biegi + " " + odmiana(biegi, ["bieg", "biegi", "biegów"]));
    if (cz !== null && cz > 0) szczegoly.push(czas(cz));
    var kafel = function (et, o) { var k = pole(o, "km"); return { et: et, v: k === null ? BRAK : km(k) + " km", n: k === null ? "" : km(k), brak: k === null }; };
    var odM = data(w.miesiac && w.miesiac.od);
    /* poprzedni miesiąc z listy miesięcy bazy (ten, który zaczyna się miesiąc przed bieżącym); gdy lista go nie ma, kafel mówi „brak danych” */
    var odP = odM ? new Date(Date.UTC(odM.getUTCFullYear(), odM.getUTCMonth() - 1, 1)) : null, popM = null;
    if (odP) (Array.isArray(w.miesiace) ? w.miesiace : []).forEach(function (o) { var od = data(o && o.od); if (od && od.getTime() === odP.getTime()) popM = o; });
    var planKm = plan && typeof plan === "object" && odT && data(plan.od) && data(plan.od).getTime() === odT.getTime() ? liczba(plan.km) : null;
    var kmRok = pole(w.rok, "km"), kmCalosc = pole(w.calosc, "km");
    var tyg = [], mies = [], lata = [];
    /* blizna-551: rekordy wprost z odpowiedzi bazy (najdłuższy bieg, seria tygodni, najlepszy z listy tygodni i miesięcy); zakładka nie czyta treningów.
       Najlepszy tydzień i miesiąc mówią, z ilu okresów pochodzą, bo baza oddaje ograniczone okno. Przy remisie wygrywa okres późniejszy. */
    var rek = [], skrot = [];
    var nb = w.najdluzszy_bieg, nbKm = pole(nb, "km"), nbD = data(nb && nb.data), nbCz = pole(nb, "czas_s");
    if (nbKm !== null && nbKm > 0) {
      rek.push({ n: km(nbKm), j: "km", et: "najdłuższy bieg", pod: [nbD ? nbD.getUTCDate() + " " + MIES[nbD.getUTCMonth()] + " " + nbD.getUTCFullYear() : "", nbCz !== null && nbCz > 0 ? czas(nbCz) : ""].filter(Boolean).join(" · ") });
      skrot.push(km(nbKm) + " km");
    }
    var seria = liczba(w.seria_tygodni), TYG = ["tydzień", "tygodnie", "tygodni"];
    if (seria !== null && seria >= SERIA_MIN) {
      seria = Math.round(seria); rek.push({ n: String(seria), j: odmiana(seria, TYG), et: "seria z rzędu", pod: "tygodnie z biegiem" }); skrot.push("seria " + seria + " tyg.");
    }
    /* blizna-556: wiersz zwinięty w jednej linii („49,4 km · seria 37 tyg.”); sam najdłuższy bieg, bez serii, zostaje podpisany */
    if (skrot.length === 1 && nbKm !== null && nbKm > 0) skrot[0] = "najdłuższy bieg " + skrot[0];
    var najlepszy = function (lista) {
      var b = null, ile = 0, l = Array.isArray(lista) ? lista : [];
      l.forEach(function (o) { var k = pole(o, "km"), od = data(o && o.od); if (k === null || k <= 0 || !od) return; ile++; if (!b || k >= b.km) b = { km: k, od: od }; });
      return b && ile >= OKRESY_REKORDU ? { km: b.km, od: b.od, z: l.length } : null;
    };
    var nt = najlepszy(w.tygodnie), nm = najlepszy(w.miesiace);
    if (nt) rek.push({ n: km(nt.km), j: "km", et: "najlepszy tydzień", pod: okresTygodnia(nt.od, true) + " · z ostatnich " + nt.z + " tyg." });
    if (nm) rek.push({ n: km(nm.km), j: "km", et: "najlepszy miesiąc", pod: MIES[nm.od.getUTCMonth()] + " " + nm.od.getUTCFullYear() + " · z ostatnich " + nm.z + " mies." });
    /* blizna-550: konto z krótką historią nie dostaje rzędu pustych słupków. Lista zaczyna się od pierwszego okresu z jakimkolwiek treningiem,
       ale zostaje co najmniej MIN_SLUPKOW ostatnich pozycji; okresy bez treningu PO pierwszym treningu zostają (przerwa to informacja).
       Pozycje dopełniające, sprzed pierwszego treningu, niosą przed: true i karta nie bierze ich do średniej. */
    var odPierwszego = function (lista) {
      var pierwszy = -1; lista.forEach(function (x, i) { if (pierwszy < 0 && x.jest) pierwszy = i; });
      var start = Math.max(0, Math.min(pierwszy < 0 ? lista.length : pierwszy, lista.length - MIN_SLUPKOW));
      return lista.slice(start).map(function (x, i) { var o = {}; Object.keys(x).forEach(function (k) { if (k !== "jest") o[k] = x[k]; }); if (pierwszy < 0 || start + i < pierwszy) o.przed = true; return o; });
    };
    var jest = function (o, k) { return (k !== null && k > 0) || (pole(o, "treningi") || 0) > 0; };
    (Array.isArray(w.tygodnie) ? w.tygodnie : []).slice(-TYGODNI_NA_KARCIE).forEach(function (o) {
      var od = data(o && o.od); if (!od) return; var k = pole(o, "km");
      tyg.push({ lbl: dw(od.getUTCDate()) + "." + dw(od.getUTCMonth() + 1), km: k === null ? 0 : Math.round(k), okres: okresTygodnia(od, true), jest: jest(o, k) });
    });
    (Array.isArray(w.miesiace) ? w.miesiace : []).forEach(function (o) {
      var od = data(o && o.od); if (!od) return; var k = pole(o, "km");
      mies.push({ lbl: MIES[od.getUTCMonth()], km: k === null ? 0 : Math.round(k), okres: MIES[od.getUTCMonth()] + " " + od.getUTCFullYear(), rok: od.getUTCFullYear(), jest: jest(o, k) });
    });
    tyg = odPierwszego(tyg); mies = odPierwszego(mies);
    (Array.isArray(w.lata) ? w.lata : []).forEach(function (o) {
      var od = data(o && o.od); if (!od) return; var k = pole(o, "km");
      lata.push({ lbl: String(od.getUTCFullYear()), km: k === null ? 0 : Math.round(k), okres: String(od.getUTCFullYear()) });
    });
    var zakres = "";
    if (mies.length) {
      var a = mies[0], b = mies[mies.length - 1], ra = String(a.rok).slice(2), rb = String(b.rok).slice(2);
      zakres = ra === rb ? a.lbl + " – " + b.lbl + " '" + rb : a.lbl + " '" + ra + " – " + b.lbl + " '" + rb;
    }
    return {
      pusto: pole(w.calosc, "treningi") === 0,
      naglowek: "Ten tydzień" + (odT ? " · " + okresTygodnia(odT, false) : ""),
      km: km(pole(t, "km")), kmBrak: pole(t, "km") === null,
      szczegoly: szczegoly.join(" · "),
      poprzedni: pop === null ? "" : "poprzedni tydzień: " + km(pop) + " km",
      plan: planKm !== null && planKm > 0 ? "w planie: " + km(planKm) + " km" : "",
      inne: inne ? "+ " + inne + " " + odmiana(inne, ["inna aktywność", "inne aktywności", "innych aktywności"]) + (inneKm ? " · " + km(inneKm) + " km" : "") : "",
      kafle: [kafel(odM ? MIES_M[odM.getUTCMonth()] : "ten miesiąc", w.miesiac), kafel(odP ? MIES_M[odP.getUTCMonth()] : "poprzedni miesiąc", popM), kafel(dzis ? "rok " + dzis.getUTCFullYear() : "ten rok", w.rok)],
      /* „od początku” tylko wtedy, gdy mówi coś innego niż kafel roku (konto starsze niż bieżący rok) */
      calosc: kmCalosc !== null && kmRok !== null && km(kmCalosc) !== km(kmRok) ? "od początku: " + km(kmCalosc) + " km" : "",
      rekordy: { skrot: skrot.join(" · "), kafle: rek },
      wykres: { tygodnie: tyg, miesiace: mies.map(function (x) { var o = { lbl: x.lbl, km: x.km, okres: x.okres }; if (x.przed) o.przed = true; return o; }), lata: lata, zakresMiesiecy: zakres },
    };
  }

  /* Wynik renderFormaForAthlete → gotowe liczby w wierszach. Same liczby i nazwa strefy z istniejących progów, bez ocen człowieka. */
  function wiersze(f, strefa) {
    f = f || {};
    var jest = function (x) { return typeof x === "number" && isFinite(x); }, logow = liczba(f.logow) || 0;
    var podProgiem = logow < PROG_FORMY, brakuje = PROG_FORMY - logow;
    var tyg = Array.isArray(f.tygodnie) ? f.tygodnie.map(function (b) { return b && jest(b.trimp) ? b.trimp : 0; }) : [];
    /* blizna-553: ocenę dostaje OSTATNI PEŁNY tydzień (przedostatni kubełek) na tle wcześniejszych; ostatni kubełek to tydzień w toku.
       Tygodnie sprzed pierwszego treningu nie wchodzą do średniej (nowe konto nie dostaje „ciężkiego” tygodnia z samego początku). */
    var n = tyg.length, biez = n ? tyg[n - 1] : null, ost = n >= 2 ? tyg[n - 2] : null, wcz = tyg.slice(0, Math.max(0, n - 2));
    while (wcz.length && !(wcz[0] > 0)) wcz.shift();
    if (ost !== null && !(ost > 0) && !wcz.length) ost = null;   /* pierwszy tydzień konta: przed nim nie było pełnego tygodnia, o którym warto mówić */
    var Zd = g.BM_FORMA_ZDANIE, oc = Zd && ost !== null ? Zd.obciazenie(ost, wcz) : null, zd = [];
    if (Zd && ost !== null) zd.push(oc ? Zd.OBC_ZDANIA.pelny.replace("{P}", ost).replace("{S}", oc.slowo).replace("{K}", wcz.length).replace("{M}", oc.srednia) : Zd.OBC_ZDANIA.bezSlowa.replace("{P}", ost).replace("{N}", Zd.PROGI.tygodniDoSredniej));
    if (Zd && biez !== null) { zd.push(Zd.OBC_ZDANIA.wToku.replace("{B}", biez)); zd.push(Zd.OBC_ZDANIA.punkty); }
    return {
      podProgiem: podProgiem,
      zdanieProgu: podProgiem ? "Formę pokażemy po " + PROG_FORMY + " treningach z ostatnich 90 dni. " + (logow ? "Masz " + logow + ", brakuje " : "Brakuje ") + brakuje + "." : "",
      forma: podProgiem ? "za mało danych" : (jest(f.tsb) ? (strefa ? String(strefa(Math.round(f.tsb))).toLowerCase() + " · " : "") + "forma " + zeZnakiem(f.tsb) : ""),
      trend: podProgiem ? "" : (f.wykres === false ? "bez internetu" : (jest(f.ctl) ? "kondycja " + (jest(f.ctlStart) && f.ctlStart > 0 ? Math.round(f.ctlStart) + " → " : "") + Math.round(f.ctl) : "")),
      obciazenie: !n ? "" : ost === null ? "w toku: " + biez + " pkt" : (oc ? oc.slowo + " · " : "ostatni tydzień ") + ost + " pkt",
      obcZdanie: zd.join(" "),
      bezCzasu: liczba(f.bezCzasu) || 0,
      zdanieBezCzasu: f.bezCzasu ? f.bezCzasu + " " + odmiana(f.bezCzasu, ["wpis nie ma", "wpisy nie mają", "wpisów nie ma"]) + " czasu trwania, więc nie " + (f.bezCzasu === 1 ? "liczy" : "liczą") + " się do formy." : "",
      liczby: jest(f.tsb) && jest(f.ctl) && jest(f.atl) ? { forma: zeZnakiem(f.tsb), kondycja: String(Math.round(f.ctl)), zmeczenie: String(Math.round(f.atl)) } : null,
    };
  }

  /* „stan z 8.12, 7:40” w czasie warszawskim */
  function kiedyTekst(iso) {
    var d = new Date(iso); if (isNaN(d.getTime())) return "";
    var p = {}; new Intl.DateTimeFormat("pl-PL", { timeZone: "Europe/Warsaw", day: "numeric", month: "numeric", hour: "numeric", minute: "2-digit", hour12: false }).formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
    return p.day + "." + p.month + ", " + (+p.hour) + ":" + p.minute;
  }

  var KLUCZ = "bm_forma_stan_";
  function zapisz(pamiec, id, w, f, teraz) {
    try {
      var bez = {}; Object.keys(w).forEach(function (k) { if (k !== "prywatne") bez[k] = w[k]; });
      pamiec.setItem(KLUCZ + id, JSON.stringify({ kiedy: new Date(teraz === undefined ? Date.now() : teraz).toISOString(), w: bez,
        f: f && !f.blad ? { ctl: f.ctl, atl: f.atl, tsb: f.tsb, ctl30: f.ctl30, ctlStart: f.ctlStart, logow: f.logow, bezCzasu: f.bezCzasu,
          tygodnie: (f.tygodnie || []).map(function (b) { return { trimp: b && b.trimp }; }) } : null }));
    } catch (e) {}
  }
  function odczytaj(pamiec, id) {
    try { var s = JSON.parse(pamiec.getItem(KLUCZ + id) || "null"); return s && typeof s === "object" && s.w && typeof s.w === "object" && typeof s.kiedy === "string" && kiedyTekst(s.kiedy) ? s : null; } catch (e) { return null; }
  }

  /* ── DOM ── */
  function el(doc, tag, klasa, tekst) { var e = doc.createElement(tag); if (klasa) e.className = klasa; if (tekst !== undefined && tekst !== null) e.textContent = tekst; return e; }
  function czysc(e) { while (e && e.firstChild) e.removeChild(e.firstChild); }
  function ukryj(e, tak) { if (e) e.hidden = !!tak; }
  function przycisk(doc, tekst, klik) { var b = el(doc, "button", "fz-przycisk", tekst); b.type = "button"; b.onclick = klik; return b; }

  /* Wiersz „Twoje rekordy” (blizna-551): zwinięty pokazuje gotową liczbę, kafle są w rozwinięciu; bez rekordów wiersza nie ma. */
  /* blizna-558: emblemat to ozdoba: pusty alt, aria-hidden, stałe wymiary (układ nie skacze, także gdy plik nie dojdzie). Poza kartą górną ładowany leniwie. */
  function emblemat(doc, nazwa, bok, leniwie) {
    var E = g.BM_FORMA_ZDANIE && g.BM_FORMA_ZDANIE.EMBLEMATY; if (!E || !nazwa) return null;
    var im = el(doc, "img", "fz-emblemat");
    im.setAttribute("src", E.katalog + "forma-" + nazwa + ".webp"); im.setAttribute("alt", ""); im.setAttribute("aria-hidden", "true");
    im.setAttribute("width", String(bok)); im.setAttribute("height", String(bok)); im.setAttribute("decoding", "async");
    if (leniwie) im.setAttribute("loading", "lazy");
    return im;
  }
  function rysujRekordy(doc, r) {
    var w = wiersz(doc, "rekordy"), box = doc.getElementById("fz-rekordy-kafle"); if (!w || !box) return;
    var kafle = r && Array.isArray(r.kafle) ? r.kafle : [];
    czysc(box); liczbaWiersza(doc, "rekordy", kafle.length ? r.skrot : "");
    if (!kafle.length) {
      var n = doc.getElementById("fz-n-rekordy"), c = doc.getElementById("fz-c-rekordy");
      if (n) n.setAttribute("aria-expanded", "false"); if (c) c.hidden = true;
      ukryj(w, true); return;
    }
    var gl = doc.getElementById("fz-rekordy-gl"), E = g.BM_FORMA_ZDANIE && g.BM_FORMA_ZDANIE.EMBLEMATY, eRek = E ? emblemat(doc, E.sekcja.rekordy, E.bokSekcji, true) : null;
    if (gl) { czysc(gl); if (eRek) gl.appendChild(eRek); ukryj(gl, !eRek); }
    kafle.forEach(function (x) {
      var kf = el(doc, "div", "fz-kaf"), lb = el(doc, "b", "", x.n);
      lb.appendChild(el(doc, "small", "", " " + x.j)); kf.appendChild(lb);
      kf.appendChild(el(doc, "span", "", x.et));
      if (x.pod) kf.appendChild(el(doc, "span", "fz-rek-pod", x.pod));
      box.appendChild(kf);
    });
    ukryj(w, false);
  }
  function rysujGore(doc, m) {
    var box = doc.getElementById("fz-gora"); if (!box) return;
    czysc(box); ukryj(box, false);
    var k = el(doc, "div", "fz-karta");
    k.appendChild(el(doc, "div", "fz-et", m.naglowek));
    var rz = el(doc, "div", "fz-tydzien"), duza = el(doc, "div", "fz-duza" + (m.kmBrak ? " fz-brak" : ""), m.km);
    if (!m.kmBrak) duza.appendChild(el(doc, "small", "", " km"));
    rz.appendChild(duza);
    var bok = el(doc, "div", "fz-bok");
    if (m.plan) bok.appendChild(el(doc, "div", "fz-wplanie", m.plan));
    if (m.szczegoly) bok.appendChild(el(doc, "div", "", m.szczegoly));
    if (m.poprzedni) bok.appendChild(el(doc, "div", "", m.poprzedni));
    rz.appendChild(bok); k.appendChild(rz);
    if (m.inne) k.appendChild(el(doc, "div", "fz-inne", m.inne));
    var trzy = el(doc, "div", "fz-trzy");
    m.kafle.forEach(function (x) {
      var kf = el(doc, "div", "fz-kaf");
      var lb = el(doc, "b", (x.brak ? "fz-brak" : "") + (!x.brak && x.v.length > 8 ? " fz-dluga" : ""), x.brak ? x.v : x.n);
      if (!x.brak) lb.appendChild(el(doc, "small", "", " km"));   /* jednostka małymi literami: krój liczb ma same wersaliki */
      kf.appendChild(lb);
      kf.appendChild(el(doc, "span", "", x.et));
      trzy.appendChild(kf);
    });
    k.appendChild(trzy);
    if (m.calosc) k.appendChild(el(doc, "div", "fz-calosc", m.calosc));
    box.appendChild(k);
  }

  /* blizna-548: dni do najbliższego startu (0 = dziś), liczone na dniach kalendarza z bazy; null, gdy nie ma startu przed sobą */
  /* Dzień warszawski chwili `ms` jako RRRR-MM-DD: zapas, gdy odpowiedź bazy z „dziś” nie doszła. */
  function dzienWaw(ms) { try { return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Warsaw", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ms)); } catch (e) { return null; } }
  /* Najbliższy start nie wcześniej niż dziś: { dni, data, nazwa } albo null. opisy: [{ data: "RRRR-MM-DD", nazwa }]. Przy tej samej dacie pierwszy z listy. */
  function najblizszyStart(opisy, dzis) {
    var d0 = data(dzis), naj = null; if (!d0) return null;
    (Array.isArray(opisy) ? opisy : []).forEach(function (s) {
      var d = data(String(s && s.data != null ? s.data : "").slice(0, 10)); if (!d) return;
      var n = Math.round((d.getTime() - d0.getTime()) / 864e5);
      if (n >= 0 && (naj === null || n < naj.dni)) naj = { dni: n, data: d, nazwa: String(s.nazwa == null ? "" : s.nazwa).trim() };
    });
    return naj;
  }
  /* Nagłówek działu „Dokąd to zmierza” widać tylko wtedy, gdy jest pod nim choć jeden wiersz (start albo przewidywane czasy);
     razem z nim kreska, która zamyka dział przed wierszami „Więcej” i „Porównaj ze znajomym” (blizna-556). */
  function dzial(doc) {
    var e = doc.getElementById("fz-dzial-dokad"), s = wiersz(doc, "start"), p = wiersz(doc, "predykcje");
    var widac = !!((s && !s.hidden) || (p && !p.hidden));
    ukryj(e, !widac); ukryj(doc.getElementById("fz-dzial-koniec"), !widac);
  }
  /* Wiersz „Do startu” (blizna-554): tylko z celem w przyszłości. W wierszu liczba dni i nazwa, w rozwinięciu nazwa, data i zdanie. */
  function rysujStart(doc, opisy, dzis) {
    var w = wiersz(doc, "start"), tr = doc.getElementById("fz-start-tresc"), Z = g.BM_FORMA_ZDANIE; if (!w) return;
    var s = Z ? najblizszyStart(opisy, dzis) : null;
    if (!s) {
      var n = doc.getElementById("fz-n-start"), c = doc.getElementById("fz-c-start");
      if (n) n.setAttribute("aria-expanded", "false"); if (c) c.hidden = true;
      liczbaWiersza(doc, "start", ""); if (tr) tr.textContent = ""; ukryj(w, true); dzial(doc); return;
    }
    var klucz = s.dni === 0 ? "dzis" : s.dni === 1 ? "jutro" : "za", ile = Z.dni(s.dni);
    liczbaWiersza(doc, "start", Z.START.wWierszu[klucz].replace("{D}", ile) + (s.nazwa ? " · " + s.nazwa : ""));
    if (tr) tr.textContent = (s.nazwa ? s.nazwa + ", " : "Start ") + s.data.getUTCDate() + " " + MIES_D[s.data.getUTCMonth()] + " " + s.data.getUTCFullYear() + ". " + Z.START[klucz].replace("{D}", ile);
    ukryj(w, false); dzial(doc);
  }
  function startZaDni(daty, dzis) {
    var d0 = data(dzis), naj = null; if (!d0) return null;
    (Array.isArray(daty) ? daty : []).forEach(function (s) { var d = data(String(s == null ? "" : s).slice(0, 10)); if (!d) return; var n = Math.round((d.getTime() - d0.getTime()) / 864e5); if (n >= 0 && (naj === null || n < naj)) naj = n; });
    return naj;
  }
  function styl(e, k, v) { if (e && e.style) e.style[k] = v; }
  /* Pasek trzech stref ze znacznikiem: szerokości i położenie z progów modułu zdań (Z.pasek). */
  function pasek3(doc, forma, stan, podpisy) {
    var p = g.BM_FORMA_ZDANIE.pasek(forma), ps = el(doc, "div", "fz-pasek3" + (podpisy ? "" : " fz-pasek3-maly")), tor = el(doc, "div", "fz-pasek3-tor"), klucze = ["zmeczony", "rytm", "swiezy"];
    p.strefy.forEach(function (s, i) { var seg = el(doc, "i", "fz-s-" + klucze[i] + (klucze[i] === stan ? " fz-s-on" : "")); styl(seg, "width", s + "%"); tor.appendChild(seg); });
    var zn = el(doc, "b", "fz-pasek3-zn"); styl(zn, "left", Math.max(1, Math.min(99, p.znacznik)) + "%"); tor.appendChild(zn);
    ps.appendChild(tor);
    if (podpisy) {
      var pod = el(doc, "div", "fz-pasek3-pod");
      p.nazwy.forEach(function (n, i) { var e = el(doc, "span", klucze[i] === stan ? "fz-s-on" : "", n); styl(e, "width", p.strefy[i] + "%"); pod.appendChild(e); });
      ps.appendChild(pod);
    }
    return ps;
  }
  /* blizna-548: karta formy na górze zakładki. Etykieta stanu, JEDNO zdanie, „Dziś w planie” (konto z trenerem) i pasek trzech stref ze znacznikiem.
     Brzmienia i progi: js/forma-zdanie.mjs. Pod progiem danych licznik treningów zamiast paska. ff = wynik rysownika formy, k = kontekst konta, dzis = dzień z bazy. */
  function rysujKarteFormy(doc, ff, k, dzis) {
    var box = doc.getElementById("fz-forma-karta"), Z = g.BM_FORMA_ZDANIE; if (!box) return null;
    czysc(box);
    if (!Z || !ff) { ukryj(box, true); return null; }
    k = k || {};
    var jest = typeof ff.tsb === "number" && isFinite(ff.tsb), logow = liczba(ff.logow) || 0, forma = jest ? Math.round(ff.tsb) : null;
    var z = Z.zdanie({ treningow: logow, forma: forma, kondycja: ff.ctl, kondycja30: ff.ctl30, trener: !!k.trener, kontuzja: !!k.kontuzja, zegarek: !!k.zegarek, startZaDni: startZaDni(ff.starty, dzis), planDzis: k.planDzis || null });
    var karta = el(doc, "div", "fz-karta fz-forma"), gl = el(doc, "div", "fz-forma-gl");
    gl.appendChild(el(doc, "div", "fz-et", "Forma"));
    gl.appendChild(el(doc, "div", "fz-stan fz-stan-" + (z.stan || "brak"), z.nazwa));
    karta.appendChild(gl);
    /* blizna-558: emblemat pływa po prawej od pierwszej linii, zdanie go opływa; blok zamyka pływanie, więc karta ma wysokość większego z dwojga */
    var blok = el(doc, "div", "fz-zd-blok"), emb = emblemat(doc, z.emblemat, Z.EMBLEMATY ? Z.EMBLEMATY.bok : 0, false);
    if (emb) blok.appendChild(emb);
    if (!z.stan) {
      var licz = el(doc, "div", "fz-licznik", Math.min(logow, Z.PROGI.progDanych) + "/" + Z.PROGI.progDanych);
      licz.appendChild(el(doc, "small", "", " treningów"));
      blok.appendChild(licz);
    }
    blok.appendChild(el(doc, "div", "fz-zdanie", z.zdanie));
    karta.appendChild(blok);
    if (z.plan) karta.appendChild(el(doc, "div", "fz-plan", z.plan));
    if (z.stan) karta.appendChild(pasek3(doc, forma, z.stan, true));
    /* blizna-556: kafel „Forma” w rozwinięciu ma ten sam pasek i te same progi co karta (bez podpisów stref: nie mieszczą się w kaflu) */
    var kp = doc.getElementById("fz-kafel-pasek");
    if (kp) { czysc(kp); if (z.stan) kp.appendChild(pasek3(doc, forma, z.stan, false)); }
    box.appendChild(karta); ukryj(box, false);
    return z;
  }

  function komunikat(doc, klasa, mocno, reszta, tekstPrzycisku, klik) {
    var k = el(doc, "div", "fz-info " + klasa), t = el(doc, "div", "fz-info-t");
    t.appendChild(el(doc, "b", "", mocno)); if (reszta) t.appendChild(doc.createTextNode(" " + reszta));
    k.appendChild(t); if (tekstPrzycisku) k.appendChild(przycisk(doc, tekstPrzycisku, klik));
    return k;
  }

  /* Rozwinięty naraz tylko jeden wiersz; dotknięcie rozwiniętego zwija go. */
  function przelacz(doc, klucz) {
    var otwarty = null;
    WIERSZE.forEach(function (k) {
      var n = doc.getElementById("fz-n-" + k), c = doc.getElementById("fz-c-" + k); if (!n || !c) return;
      var ma = k === klucz && n.getAttribute("aria-expanded") !== "true";
      n.setAttribute("aria-expanded", ma ? "true" : "false"); c.hidden = !ma;
      if (ma) otwarty = klucz;
    });
    if (otwarty === "trend") { try { var ch = g._formaChart_forma, tb = g._formaTrimpChart_forma; if (ch && ch.resize) ch.resize(); if (tb && tb.resize) tb.resize(); } catch (e) {} }
    return otwarty;
  }
  function otworz(doc, klucz) {
    var w = wiersz(doc, klucz), n = doc.getElementById("fz-n-" + klucz);
    if (w && n && n.getAttribute("aria-expanded") !== "true" && !w.hidden) przelacz(doc, klucz);
  }
  function podlacz(doc) {
    var lista = doc.getElementById("fz-lista"); if (!lista || lista._fz) return;
    lista._fz = true;
    lista.addEventListener("click", function (e) {
      var n = e.target && e.target.closest ? e.target.closest(".fz-wn") : null; if (!n || !lista.contains(n)) return;
      przelacz(doc, String(n.id).replace("fz-n-", ""));
    });
  }
  function liczbaWiersza(doc, klucz, tekst) { var e = doc.getElementById("fz-l-" + klucz); if (e) e.textContent = tekst || ""; }
  function wiersz(doc, klucz) { return doc.getElementById("fz-w-" + klucz); }
  function maKlase(e, k) { return (" " + (e.className || "") + " ").indexOf(" " + k + " ") >= 0; }
  function notka(doc, klucz, klasa, budowa) {
    var c = doc.getElementById("fz-c-" + klucz); if (!c) return;
    [].slice.call(c.children).forEach(function (x) { if (maKlase(x, klasa)) c.removeChild(x); });
    if (!budowa) return;
    var n = el(doc, "div", "fz-notka " + klasa); budowa(n); c.insertBefore(n, c.firstChild);
  }

  /* „Więcej”: bloki powstają z wzorca przed każdym wczytaniem i znikają z DOM, gdy nie dostały danych (zegarek, strefy tętna, kalorie). */
  function przygotujWiecej(doc) {
    var c = doc.getElementById("fz-c-wiecej"), wz = doc.getElementById("fz-wiecej-wzor"); if (!c || !wz || !wz.content) return;
    czysc(c); c.appendChild(wz.content.cloneNode(true));
    if (g.assetUrl && c.querySelectorAll) [].forEach.call(c.querySelectorAll("img[data-ic]"), function (i) { i.src = g.assetUrl(i.getAttribute("data-ic")); });
  }
  function sprzatnijWiecej(doc) {
    var c = doc.getElementById("fz-c-wiecej"); if (!c) return [];
    [].slice.call(c.children).forEach(function (b) { if (b.getAttribute("data-fz-gdy-dane") !== null && b.style.display === "none") c.removeChild(b); });
    var nazwy = [].map.call(c.children, function (b) { return b.getAttribute("data-fz-pusty") === null ? b.getAttribute("data-fz-nazwa") : null; }).filter(Boolean);
    liczbaWiersza(doc, "wiecej", nazwy.join(", "));
    return nazwy;
  }

  function rysujWiersze(doc, wm, o) {
    liczbaWiersza(doc, "forma", wm.forma); liczbaWiersza(doc, "trend", wm.trend); liczbaWiersza(doc, "obciazenie", wm.obciazenie);
    ukryj(doc.getElementById("fz-forma-kafle"), wm.podProgiem || !!o.zeStanu);
    notka(doc, "forma", "fz-n-prog", wm.podProgiem ? function (n) { n.textContent = wm.zdanieProgu; } : null);
    notka(doc, "forma", "fz-n-czas", !wm.podProgiem && wm.bezCzasu ? function (n) {
      n.appendChild(doc.createTextNode(wm.zdanieBezCzasu + " "));
      if (o.uzupelnij) { var a = przycisk(doc, "Uzupełnij", o.uzupelnij); a.className = "fz-odnosnik"; n.appendChild(a); }
    } : null);
    notka(doc, "forma", "fz-n-stan", o.zeStanu && !wm.podProgiem && wm.liczby ? function (n) {
      var trzy = el(doc, "div", "fz-trzy");
      [["forma", wm.liczby.forma], ["kondycja", wm.liczby.kondycja], ["zmęczenie", wm.liczby.zmeczenie]].forEach(function (p) {
        var kf = el(doc, "div", "fz-kaf"); kf.appendChild(el(doc, "b", "", p[1])); kf.appendChild(el(doc, "span", "", p[0])); trzy.appendChild(kf);
      });
      n.appendChild(trzy);
    } : null);
    var Z = g.BM_FORMA_ZDANIE;
    notka(doc, "forma", "fz-n-szacunek", Z && !wm.podProgiem ? function (n) { n.textContent = Z.DOPISEK; } : null);
    var bezWykresu = !!o.zeStanu || o.wykres === false;
    ukryj(doc.getElementById("fz-trend-wykres"), bezWykresu);
    notka(doc, "trend", "fz-n-siec", bezWykresu ? function (n) { n.textContent = "Wykres trendu wymaga internetu." + (o.zeStanu ? " Liczby formy są z ostatniego odczytu." : ""); } : null);
    notka(doc, "trend", "fz-n-prognoza", Z && !bezWykresu ? function (n) { var pd = /^\d{4}-(\d{2})-(\d{2})$/.exec(String(o.planDo == null ? "" : o.planDo)); n.textContent = pd ? Z.WYKRES.plan.replace("{D}", pd[2] + "." + pd[1]) : Z.WYKRES.bezPlanu; } : null);
    ukryj(doc.getElementById("fz-obc-slupki"), !!o.zeStanu);
    notka(doc, "obciazenie", "fz-n-obc", wm.obcZdanie ? function (n) { n.textContent = wm.obcZdanie; } : null);
    notka(doc, "obciazenie", "fz-n-siec", o.zeStanu ? function (n) { n.textContent = "Słupki obciążenia wrócą razem z internetem."; } : null);
    ukryj(wiersz(doc, "wiecej"), !!o.zeStanu);
  }

  var trybKm = "week", daneKm = null;
  /* ostatni odczyt potrzebny podpisowi predykcji (blizna-554): dzień warszawski i zmiana kondycji w % */
  var ostDzis = null, ostKond = null, ostRekordy = null;
  function rysujKm(doc, tryb) {
    if (tryb) trybKm = tryb;
    var karta = doc.getElementById("forma-km-longterm-card"), box = doc.getElementById("forma-km-longterm"), sum = doc.getElementById("forma-km-longterm-sum");
    if (!karta || !box) return;
    if (!daneKm || !g.BM_KARTA_KM) { karta.style.display = "none"; return; }
    karta.style.display = "block";
    [["week", "km-lt-btn-week"], ["month", "km-lt-btn-month"], ["year", "km-lt-btn-year"]].forEach(function (p) {
      var b = doc.getElementById(p[1]); if (!b) return; var on = p[0] === trybKm;
      b.style.background = on ? "var(--st-akcent)" : "transparent"; b.style.color = on ? "#fff" : "rgba(255,255,255,0.5)"; b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    g.BM_KARTA_KM.rysuj(box, sum, daneKm, trybKm, { srednia: true, dymekNad: true });
  }

  var bieg = 0;
  /* Jedno wejście zakładki. o: { doc, athleteId, sb, pamiec, siec(), forma(), poFormie(), predykcje(), zapisTreningu(), uzupelnij(id), strefa(tsb), teraz } */
  function zaladuj(o) {
    var doc = o.doc || g.document, moj = ++bieg, id = o.athleteId;
    var pamiec = o.pamiec || g.localStorage, ponow = function () { return zaladuj(o); };
    var planTyg = null; try { planTyg = o.planTygodnia ? o.planTygodnia() : null; } catch (e) { planTyg = null; }
    var kartaFormy = doc.getElementById("fz-forma-karta"), gora = doc.getElementById("fz-gora"), pasek = doc.getElementById("fz-pasek"), reszta = doc.getElementById("fz-reszta"), lista = doc.getElementById("fz-lista"), bladFormy = doc.getElementById("fz-lista-blad");
    /* blizna-545: w pamięci telefonu zostaje tylko zapis tego konta (zapisy innych kont z tego telefonu znikają przy wejściu) */
    try { if (id && g.formaStanWyczysc) g.formaStanWyczysc(id, o.pamiec); } catch (e) {}
    try { if (id && g.gotowoscWyczysc) g.gotowoscWyczysc(id, o.pamiec); } catch (e) {}
    podlacz(doc);
    przygotujWiecej(doc);
    var pStat = Promise.resolve().then(function () { return o.sb.rpc("forma_statystyki", { p_athlete_id: id }); })
      .then(function (r) { return r && !r.error && r.data && typeof r.data === "object" ? { w: r.data } : { blad: true }; }, function () { return { blad: true }; });
    var pForma = Promise.resolve().then(function () { return o.forma(); }).then(function (f) { return f && !f.blad ? f : { blad: true }; }, function () { return { blad: true }; });
    /* blizna-548: kontekst konta do zdania o formie (trener, kontuzja, sygnał z zegarka, dzisiejszy plan); jego brak albo błąd nie zatrzymuje zakładki */
    var pKontekst = Promise.resolve().then(function () { return o.kontekst ? o.kontekst() : null; }).then(function (k) { return k && typeof k === "object" ? k : {}; }, function () { return {}; });
    return Promise.all([pStat, pForma, pKontekst]).then(function (r) {
      if (moj !== bieg) return "nieaktualne";
      var st = r[0], f = r[1], kon = r[2], stan = null, wynik;
      czysc(pasek); ukryj(pasek, true); ukryj(bladFormy, true); czysc(bladFormy); ukryj(reszta, false); ukryj(lista, false);
      WIERSZE_FORMY.forEach(function (k) { ukryj(wiersz(doc, k), false); });
      if (st.blad) {
        stan = odczytaj(pamiec, id);
        if (!stan && f.blad) {
          /* nic się nie wczytało i nie ma czego pokazać z pamięci: jeden komunikat na całą zakładkę */
          czysc(gora); ukryj(gora, true); ukryj(reszta, true); ukryj(kartaFormy, true); daneKm = null;
          pasek.appendChild(komunikat(doc, "fz-blad", "Nie udało się wczytać Formy.", "Twoje treningi są bezpieczne, to tylko kłopot z połączeniem.", "Spróbuj ponownie", ponow));
          ukryj(pasek, false);
          return "blad";
        }
      }
      if (stan) {
        var bezSieci = o.siec ? o.siec() === false : (g.navigator && g.navigator.onLine === false);
        pasek.appendChild(komunikat(doc, "fz-off", bezSieci ? "Bez internetu." : "Nie udało się odświeżyć.", "Pokazuję stan z " + kiedyTekst(stan.kiedy) + ".", "Spróbuj ponownie", ponow));
        ukryj(pasek, false);
      }
      var w = stan ? stan.w : st.w, m = w ? model(w, planTyg) : null;
      if (m && m.pusto) {
        /* nowe konto: jeden spokojny stan, bez pustych kafli i wykresów */
        czysc(gora); ukryj(gora, false); ukryj(reszta, true); ukryj(kartaFormy, true); daneKm = null;
        var k = el(doc, "div", "fz-karta fz-pusto");
        k.appendChild(el(doc, "div", "fz-pusto-t", "Tu pojawią się Twoje kilometry i forma."));
        k.appendChild(el(doc, "div", "fz-pusto-p", "Wystarczy pierwszy trening. Formę pokażemy po " + PROG_FORMY + " treningach."));
        if (o.zapisTreningu) k.appendChild(przycisk(doc, "Zapisz trening", o.zapisTreningu));
        gora.appendChild(k);
        return "pusto";
      }
      if (m) { rysujGore(doc, m); daneKm = m.wykres; rysujKm(doc); rysujRekordy(doc, m.rekordy); }
      else {
        /* padły tylko kilometry i sumy: komunikat w ich miejscu, forma niżej działa */
        czysc(gora); ukryj(gora, false); daneKm = null; rysujKm(doc); rysujRekordy(doc, null);
        gora.appendChild(komunikat(doc, "fz-blad", "Nie udało się wczytać kilometrów.", "", "Spróbuj ponownie", ponow));
      }
      var zeStanu = !!(stan && f.blad);
      if (f.blad && !(stan && stan.f)) {
        /* padła tylko forma: komunikat w liście, wiersze formy schowane; Predykcje i Porównaj zostają */
        WIERSZE_FORMY.forEach(function (k2) { ukryj(wiersz(doc, k2), true); });
        bladFormy.appendChild(komunikat(doc, "fz-blad", "Nie udało się wczytać formy.", "", "Spróbuj ponownie", ponow));
        ukryj(bladFormy, false); ukryj(kartaFormy, true);
        ostKond = null; rysujStart(doc, null, null); podpisPredykcji(doc);
        wynik = stan ? "stan" : "blad-formy";
      } else {
        var ff = f.blad ? stan.f : f, wm = wiersze(ff, o.strefa || nazwaStanu());
        rysujKarteFormy(doc, ff, kon, w && w.dzis);
        ostDzis = (w && w.dzis) || (o.teraz !== undefined ? dzienWaw(o.teraz) : null);   /* bez własnego zegara: zapas tylko z czasu podanego przez stronę */
        ostKond = g.BM_FORMA_ZDANIE ? g.BM_FORMA_ZDANIE.zmianaProc(ff.ctl, ff.ctl30) : null;
        rysujStart(doc, ff.startyOpis, ostDzis); podpisPredykcji(doc);
        rysujWiersze(doc, wm, { zeStanu: zeStanu, wykres: ff.wykres, planDo: ff.planDo, uzupelnij: o.uzupelnij && ff.bezCzasuId ? function () { o.uzupelnij(ff.bezCzasuId); } : null });
        if (!zeStanu) {
          sprzatnijWiecej(doc);
          if (ff.zegarek && ff.zegarek.then) ff.zegarek.then(function () { if (moj === bieg) sprzatnijWiecej(doc); });
        }
        wynik = stan ? "stan" : "ok";
        if (!WIERSZE.some(function (k3) { var n3 = doc.getElementById("fz-n-" + k3); return n3 && n3.getAttribute("aria-expanded") === "true"; })) otworz(doc, "forma");
      }
      if (!stan && !f.blad && st.w) zapisz(pamiec, id, st.w, f, o.teraz);
      try { if (o.poFormie) o.poFormie(); } catch (e) {}
      try { if (o.predykcje) o.predykcje(); } catch (e) {}
      return wynik;
    });
  }

  /* Wiersz „Przewidywane czasy”: w wierszu rekordy, z których liczy karta („z rekordu: maraton 2:27:00 (2023)”, jeden, najnowszy); bez rekordów wiersza nie ma. */
  function predykcje(doc, rekordy) {
    var w = wiersz(doc, "predykcje"); if (!w) return;
    var jest = Array.isArray(rekordy) && rekordy.length > 0;
    ukryj(w, !jest);
    var Zp = g.BM_FORMA_ZDANIE, rokW = function (r) { var x = liczba(r && r.rok); return x !== null && x > 0 ? " (" + Math.round(x) + ")" : ""; };
    /* jeden rekord w wierszu (więcej nie mieści się na telefonie): najnowszy, przy tym samym roku albo bez lat ostatni z listy, czyli najdłuższy dystans; wszystkie wymienia podpis w rozwinięciu */
    var naj = null; if (jest) rekordy.forEach(function (r) { var x = liczba(r && r.rok) || 0; if (naj === null || x >= (liczba(naj.rok) || 0)) naj = r; });
    liczbaWiersza(doc, "predykcje", naj ? (Zp ? Zp.PREDYKCJE.wWierszu : "") + String(naj.n).toLowerCase() + " " + naj.czas + rokW(naj) : "");
    ostRekordy = jest ? rekordy : null; podpisPredykcji(doc); dzial(doc);
  }
  /* blizna-554: podpis mówi, z których rekordów są szacunki i z którego roku; dawny wynik (reguła w module zdań) i spadek kondycji dostają osobne zdanie.
     Rysuje się po predykcjach i po wczytaniu formy, bo kolejność obu odpowiedzi nie jest stała. */
  function podpisPredykcji(doc) {
    var rekordy = ostRekordy, jest = !!rekordy;
    var Z = g.BM_FORMA_ZDANIE, zd = [];
    if (Z && jest) {
      var rokR = function (r) { var x = liczba(r && r.rok); return x !== null && x > 0 ? Math.round(x) : null; };
      var opis = function (r) { return String(r.n).toLowerCase() + (rokR(r) !== null ? " (" + rokR(r) + ")" : ""); };
      zd.push(Z.PREDYKCJE.zrodlo.replace("{L}", rekordy.map(opis).join(", ")));
      var dawne = rekordy.filter(function (r) { return rokR(r) !== null && Z.dawnyWynik(rokR(r), ostDzis, null).rekord; });
      if (dawne.length) zd.push(Z.PREDYKCJE.dawne.replace("{L}", dawne.map(opis).join(", ")));
      if (Z.dawnyWynik(null, ostDzis, ostKond).kondycja) zd.push(Z.PREDYKCJE.kondycja.replace("{P}", Math.abs(Math.round(ostKond))));
    }
    notka(doc, "predykcje", "fz-n-pred", zd.length ? function (n) { n.textContent = zd.join(" "); } : null);
  }

  /* SŁOWNIK FORMY (blizna-547): nazwa stanu w wierszu „Forma teraz” z progów js/forma-zdanie.mjs (zmęczony, w rytmie, wypoczęty); bez tego modułu wiersz pokazuje samą liczbę */
  function nazwaStanu() { var z = g.BM_FORMA_ZDANIE; return z ? function (forma) { return z.NAZWY[z.stanFormy(forma)]; } : null; }

  g.BM_FORMA_ZAKLADKA = { model: model, wiersze: wiersze, nazwaStanu: nazwaStanu, kiedyTekst: kiedyTekst, zapisz: zapisz, odczytaj: odczytaj, przelacz: przelacz, zaladuj: zaladuj, km: function (tryb, doc) { rysujKm(doc || g.document, tryb); }, daneKm: function (w) { daneKm = w ? model(w).wykres : null; }, predykcje: predykcje, start: rysujStart, najblizszyStart: najblizszyStart, rekordy: rysujRekordy, kartaFormy: rysujKarteFormy, startZaDni: startZaDni, PROG_FORMY: PROG_FORMY, KLUCZ: KLUCZ };
})(globalThis);
