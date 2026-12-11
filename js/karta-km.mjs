/* KARTA „KILOMETRY” — wspólny moduł słupków km (blizna-535, Filip 8.12): zakładka Forma w zawodnik.html, potem profil.html.
   Dane wchodzą jako GOTOWY obiekt: { tygodnie, miesiace, lata, zakresMiesiecy }, każdy okres = { lbl, km, okres }.
   Karta niczego nie pobiera, nie liczy tygodni i nie sięga do sieci: rysuje słupki, przerzedza oś, pisze sumę i pokazuje dymek po dotknięciu.
   Kształt HTML kolumny (trzy divy: liczba, słupek, podpis) jest przypięty testem tests/wykres-km.test.js; decyzje o osi opisane niżej pochodzą z tamtych blizn. */
(function (w) {
  "use strict";
  var d = w.document, STANY = new WeakMap();
  var LISTY = { week: "tygodnie", month: "miesiace", year: "lata" };
  var WYS = 110, MIN_WYS = 3;
  var GESTO_OD = 16;
  var SREDNIA_MIN = 2;   /* linia średniej wymaga tylu PEŁNYCH okresów (bieżący, ostatni słupek, jest niepełny i do średniej nie wchodzi) */
  var RUCH = 10, PO_DOTKNIECIU_MS = 700;   /* blizna-559: ruch palca ponad RUCH px to nie dotknięcie; tyle po dotknięciu click z tego samego gestu jest pomijany */
  var NAD = 30;   /* blizna-556: miejsce nad słupkami na dymek (opcja dymekNad), żeby nie zasłaniał słupków ani przełącznika w nagłówku */
  var PODPIS = 15, ODSTEP = 6;   /* wiersz podpisu pod słupkiem z odstępem (gdy nie da się zmierzyć) i odstęp dymka od słupka */
  function maxKm(buckets) { return Math.max.apply(null, buckets.map(function (b) { return b.km; }).concat([1])); }
  function wysSlupka(b, max) { return Math.max(MIN_WYS, Math.round(WYS * b.km / max)); }

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function okresy(dane, tryb) {
    var l = dane && dane[LISTY[tryb] || "miesiace"];
    return (Array.isArray(l) ? l : []).map(function (b) {
      var km = Number(b && b.km); var o = { lbl: String(b && b.lbl != null ? b.lbl : ""), km: isFinite(km) && km > 0 ? km : 0, okres: String(b && b.okres != null ? b.okres : (b && b.lbl != null ? b.lbl : "")) }; if (b && b.przed === true) o.przed = true; return o;
    });
  }
  /** Która kolumna leży pod palcem: cała szerokość wykresu dzielona równo, więc każde dotknięcie w wykresie trafia w najbliższy słupek
      (przy 12 słupkach na 320 px kolumna ma ok. 22 px, celu 44 px szerokości nie da się zmieścić; wysokość celu to cały wykres, 130 px). */
  function kolumnaZX(n, x, szer) {
    if (!(n > 0) || !(szer > 0)) return -1;
    var i = Math.floor(x / (szer / n)); return i < 0 ? 0 : (i > n - 1 ? n - 1 : i);
  }
  function razem(buckets) { return buckets.reduce(function (s, b) { return s + b.km; }, 0).toLocaleString("pl-PL"); }
  function tekstDymka(b) { return b.okres + " · " + b.km.toLocaleString("pl-PL") + " km"; }
  var NAZWY_OKRESOW = { week: ["tydzień", "tygodnie", "tygodni"], month: ["miesiąc", "miesiące", "miesięcy"], year: ["rok", "lata", "lat"] };
  function odmiana(n, f) { var j = n % 10, s = n % 100; return n === 1 ? f[0] : (j >= 2 && j <= 4 && (s < 12 || s > 14) ? f[1] : f[2]); }
  function tekstSumy(tryb, buckets, zakresMies) {
    var n = buckets.length, f = NAZWY_OKRESOW[tryb] || NAZWY_OKRESOW.month;
    return "Suma " + n + " " + odmiana(n, f) + (tryb !== "year" && tryb !== "week" && zakresMies ? " (" + zakresMies + ")" : "") + ": " + razem(buckets) + " km";
  }
  /** Średnia z PEŁNYCH okresów (bez ostatniego, bieżącego) i bez okresów sprzed pierwszego treningu (pole przed: dopełnienie krótkiej historii);
      null, gdy takich okresów jest mniej niż SREDNIA_MIN. */
  function srednia(buckets) {
    var pelne = buckets.slice(0, -1).filter(function (b) { return !b.przed; }); if (pelne.length < SREDNIA_MIN) return null;
    return pelne.reduce(function (s, b) { return s + b.km; }, 0) / pelne.length;
  }
  /** „Średnio 61 km na tydzień (11 pełnych tygodni)”: średnia z pełnych okresów i ich liczba; pusty napis, gdy średniej nie ma. */
  function tekstSredniej(tryb, buckets) {
    var sr = srednia(buckets); if (sr === null) return "";
    var f = NAZWY_OKRESOW[tryb] || NAZWY_OKRESOW.month;
    var n = buckets.slice(0, -1).filter(function (b) { return !b.przed; }).length;
    return "Średnio " + sr.toLocaleString("pl-PL", { maximumFractionDigits: sr >= 10 ? 0 : 1 }) + " km na " + f[0] + " (" + n + " " + odmiana(n, ["pełny", "pełne", "pełnych"]) + " " + odmiana(n, f) + ")";
  }

  function html(buckets, tryb, wybrany) {
    var max = maxKm(buckets);
    /* PRZERZEDZENIE OSI. Etykieta DD.MM ma 24 px (DM Mono 8 px), a kolumna przy 12 kubełkach 19,5 px na ekranie 360 px i 16,2 px na 320 px.
       white-space:nowrap nie pozwala jej zawinąć -> "27.0703.0810.08". Co druga etykieta daje zapas.
       !! KOTWICA OD KOŃCA, nie `i % 2`: przy parzystej liczbie kubełków naiwne modulo zostawiłoby bez podpisu OSTATNI słupek, czyli bieżący tydzień.
       !! Próg 8: poniżej dziewięciu kubełków etykieta się mieści i przerzedzanie tylko odbierałoby informację.
       !! Miesiące i Lata się NIE przerzedzają: tam problemem był wyłącznie sufiks roku, zdjęty do podpisu sumy. */
    /* GĘSTO (blizna-539, profil: 26 tygodni): ponad 16 słupków kolumna na 320 px ma ok. 8 px, więc podpis zostaje co czwarty (dalej od końca),
          a liczba nad słupkiem znika (zachodziłaby na sąsiadów); dystans pokazuje dymek i aria-label. Do 16 słupków nic się nie zmienia. */
    var gesto = buckets.length > GESTO_OD;
    var coKtora = (tryb === "week" && buckets.length > 8) ? (gesto ? 4 : 2) : 1;
    return buckets.map(function (b, i) {
      var pokazEt = (buckets.length - 1 - i) % coKtora === 0;
      var h = wysSlupka(b, max);
      /* Podświetlamy BIEŻĄCY okres, nie rekord (21.08.2026): bieżący okres jest zawsze niepełny, a akcent na rekordzie mylił. */
      var isBiezacy = i === buckets.length - 1 && b.km > 0;
      var col = isBiezacy ? "linear-gradient(180deg,var(--st-akcent),var(--st-akcent3))" : "rgba(232,86,30,0.45)";
      var obrys = i === wybrany ? "outline:2px solid rgba(255,255,255,0.85);outline-offset:1px;" : "";
      return '<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0;" data-kmk="' + i + '" aria-label="' + esc(tekstDymka(b)) + '">'
        + '<div style="font-size:8px;color:rgba(255,255,255,0.5);font-family:\'DM Sans\',sans-serif;font-variant-numeric:tabular-nums;">' + (gesto ? "&nbsp;" : (b.km || "")) + "</div>"
        + '<div style="width:100%;max-width:26px;height:' + h + "px;background:" + col + ";border-radius:4px 4px 0 0;transition:height 0.6s var(--ease-out,ease-out);" + obrys + '"></div>'
        /* &nbsp; zamiast pustki: div bez treści nie tworzy line boxa i ma wysokość 0, więc kolumna bez podpisu byłaby niższa i jej słupek zjechałby w dół. */
        + '<div style="font-size:8px;color:rgba(255,255,255,0.45);font-family:\'DM Sans\',sans-serif;font-variant-numeric:tabular-nums;white-space:nowrap;">' + (pokazEt ? esc(b.lbl) : "&nbsp;") + "</div></div>";
    }).join("");
  }

  function dymek(st) {
    if (st.dymek) return st.dymek;
    var e = d.createElement("div"); e.className = "kmk-dymek"; e.setAttribute("role", "status");
    e.style.cssText = "position:absolute;bottom:0;left:0;transform:translateX(-50%);display:none;pointer-events:none;padding:8px 12px;border-radius:10px;"
      + "background:rgba(20,15,30,0.97);border:1px solid rgba(255,255,255,0.14);color:var(--st-tekst);font:500 12px/1.3 'DM Sans',sans-serif;font-variant-numeric:tabular-nums;white-space:nowrap;z-index:5;box-shadow:0 6px 20px rgba(0,0,0,0.45);";
    st.dymek = e; return e;
  }
  function maluj(box) {
    var st = STANY.get(box); if (!st) return;
    box.innerHTML = html(st.buckets, st.tryb, st.wybrany);
    /* blizna-550: linia średniej bez etykiety na wykresie (wartość stoi w podpisie pod spodem); wysokość liczona tak jak słupki */
    var sr = st.srednia ? srednia(st.buckets) : null;
    if (sr !== null && sr > 0) {
      var linia = d.createElement("div"); linia.className = "kmk-srednia"; linia.setAttribute("aria-hidden", "true");
      linia.style.cssText = "position:absolute;left:0;right:0;height:0;border-top:1px dashed rgba(255,255,255,0.6);pointer-events:none;z-index:2;bottom:" + (PODPIS + Math.round(WYS * sr / maxKm(st.buckets))) + "px;";
      box.appendChild(linia);
    }
    var e = dymek(st), b = st.buckets[st.wybrany];
    /* ⚠️ Najpierw wstawienie, potem pomiar: dymek poza dokumentem ma szerokość 0, więc granice przy skrajnych słupkach nie działały
       (próba w przeglądarce 8.12: dymek pierwszego słupka wychodził 23 px poza kartę). */
    box.appendChild(e);
    if (!b) { e.textContent = ""; e.style.display = "none"; return; }
    e.textContent = tekstDymka(b); e.style.display = "block";
    var r = typeof box.getBoundingClientRect === "function" ? box.getBoundingClientRect() : null, szer = r && r.width > 0 ? r.width : 0;
    if (szer) { var x = (st.wybrany + 0.5) * szer / st.buckets.length, pol = (e.offsetWidth || 0) / 2; e.style.left = Math.round(Math.max(pol, Math.min(szer - pol, x))) + "px"; }
    else e.style.left = ((st.wybrany + 0.5) * 100 / st.buckets.length) + "%";
    /* W pionie: tuż nad dotkniętym słupkiem, ale ZAWSZE w obrębie wykresu. Dymek nad wykresem zasłaniał przełącznik Tydzień / Miesiące / Lata
       w nagłówku karty (ta sama próba), więc przy wysokim słupku nachodzi na jego górę zamiast wychodzić w górę. */
    var kol = box.children && box.children[st.wybrany], slupek = kol && kol.children && kol.children[1];
    var gora = r && slupek && typeof slupek.getBoundingClientRect === "function" ? Number(slupek.getBoundingClientRect().top) : NaN;
    var dol = isFinite(gora) && r.height > 0 ? (r.top + r.height - gora + ODSTEP) : (wysSlupka(b, maxKm(st.buckets)) + PODPIS + ODSTEP);
    var maks = r && r.height > 0 && e.offsetHeight > 0 ? r.height - e.offsetHeight : dol;
    /* blizna-556: z opcją dymekNad dymek stoi w zarezerwowanym pasie NAD wykresem (nie zasłania słupków) */
    e.style.bottom = (st.dymekNad ? Math.round((r && r.height > 0 ? r.height : WYS + PODPIS + 5) + 2) : Math.round(Math.max(0, Math.min(dol, maks)))) + "px";
  }
  /** Zaznacz słupek i (słupek poza zakresem albo ten sam drugi raz przy przelacz = true: zdejmij zaznaczenie). */
  function wybierz(box, i, przelacz) {
    var st = STANY.get(box); if (!st) return -1;
    var n = st.buckets.length, j = (typeof i === "number" && i >= 0 && i < n) ? Math.floor(i) : -1;
    if (przelacz && j === st.wybrany) j = -1;
    if (j === st.wybrany) return j;
    st.wybrany = j; maluj(box); return j;
  }
  function zX(box, ev) {
    var st = STANY.get(box); if (!st || typeof box.getBoundingClientRect !== "function") return -1;
    var r = box.getBoundingClientRect(); return kolumnaZX(st.buckets.length, Number(ev && ev.clientX) - r.left, r.width);
  }
  /* blizna-559: dotknięcie przerysowuje wykres już przy pointerup, więc cel późniejszego click bywa poza wykresem albo poza dokumentem; rozstrzyga miejsce dotknięcia */
  function wProstokacie(box, ev) {
    if (typeof box.getBoundingClientRect !== "function") return false;
    var r = box.getBoundingClientRect(), x = Number(ev && ev.clientX), y = Number(ev && ev.clientY);
    return r.width > 0 && r.height > 0 && x >= r.left && x <= r.left + r.width && y >= r.top && y <= r.top + r.height;
  }
  function podepnij(box, st) {
    if (st.podpiete) return; st.podpiete = true;
    /* blizna-559 (Filip 9.12, telefon): DOTKNIĘCIE = palec w dół i w górę bez ruchu ponad RUCH px. Wcześniej pointermove palca zaznaczał słupek jeszcze
       w trakcie dotknięcia, a click po puszczeniu palca odznaczał ten sam słupek (przełącznik), więc krótkie dotknięcie nie zostawiało dymka;
       zostawał dopiero po długim przytrzymaniu, bo po nim przeglądarka nie wysyła click. Ten sam ruch palca otwierał dymek przy przewijaniu strony.
       Teraz wybiera pointerup (bez czekania na click), a ruch palca niczego nie wybiera. Mysz z wciśniętym przyciskiem dalej przenosi dymek. */
    var start = null, poDotknieciu = null;
    var czas = function (ev) { var t = Number(ev && ev.timeStamp); return isFinite(t) ? t : 0; };
    var ruszyl = function (s, ev) { return Math.abs(Number(ev.clientX) - s.x) > RUCH || Math.abs(Number(ev.clientY) - s.y) > RUCH; };
    box.addEventListener("pointerdown", function (ev) { poDotknieciu = null; start = ev ? { id: ev.pointerId, x: Number(ev.clientX), y: Number(ev.clientY), ruch: false } : null; });
    box.addEventListener("pointermove", function (ev) {
      if (!ev) return;
      if (start && ev.pointerId === start.id && ruszyl(start, ev)) start.ruch = true;
      if (ev.pointerType === "mouse" && ev.buttons > 0) { if (start) start.ruch = true; var i = zX(box, ev); if (i >= 0) wybierz(box, i, false); }
    });
    box.addEventListener("pointercancel", function () { start = null; });   /* przeglądarka przejęła gest: przewijanie strony */
    box.addEventListener("pointerup", function (ev) {
      var s = start; start = null; if (!s || !ev || ev.pointerId !== s.id) return;
      poDotknieciu = czas(ev);   /* click z tego samego gestu już nie przełącza */
      if (s.ruch || ruszyl(s, ev)) return;
      var i = zX(box, ev); if (i >= 0) wybierz(box, i, true);
    });
    /* click zostaje dla wejść bez zdarzeń wskaźnika (czytnik ekranu, stare przeglądarki) */
    box.addEventListener("click", function (ev) {
      if (poDotknieciu !== null) { var swiezy = czas(ev) - poDotknieciu < PO_DOTKNIECIU_MS; poDotknieciu = null; if (swiezy) return; }
      var i = zX(box, ev); if (i >= 0) wybierz(box, i, true);
    });
    box.addEventListener("keydown", function (ev) {
      var s = STANY.get(box), k = ev && ev.key; if (!s || !s.buckets.length) return;
      if (k === "ArrowLeft") wybierz(box, s.wybrany < 0 ? s.buckets.length - 1 : Math.max(0, s.wybrany - 1), false);
      else if (k === "ArrowRight") wybierz(box, s.wybrany < 0 ? s.buckets.length - 1 : Math.min(s.buckets.length - 1, s.wybrany + 1), false);
      else if (k === "Escape") wybierz(box, -1, false);
      else return;
      if (typeof ev.preventDefault === "function") ev.preventDefault();
    });
    /* ⚠️ Faza przechwytywania (trzeci argument true), nie bąbelkowania: dotknięcie słupka przerysowuje wykres, więc w bąbelkowaniu cel zdarzenia
       jest już poza dokumentem, box.contains daje fałsz i dymek znikał w tej samej chwili, w której się pokazał (próba w przeglądarce 8.12). */
    if (d && typeof d.addEventListener === "function") d.addEventListener("click", function (ev) {
      var t = ev && ev.target; if (t && typeof box.contains === "function" && !box.contains(t) && !wProstokacie(box, ev)) wybierz(box, -1, false);
    }, true);
  }

  /** Rysuje kartę. box: kontener słupków, sumEl: podpis sumy (może być null), dane: gotowy obiekt, tryb: week | month | year,
      opcje.srednia: linia średniej z pełnych okresów i jej wartość w podpisie; opcje.dymekNad: dymek w pasie nad wykresem. Zwraca liczbę słupków. */
  function rysuj(box, sumEl, dane, tryb, opcje) {
    if (!box) return 0;
    var t = LISTY[tryb] ? tryb : "month", buckets = okresy(dane, t);
    var st = STANY.get(box); if (!st) { st = { podpiete: false, dymek: null }; STANY.set(box, st); }
    st.buckets = buckets; st.tryb = t; st.wybrany = -1; st.srednia = !!(opcje && opcje.srednia); st.dymekNad = !!(opcje && opcje.dymekNad);
    if (box.style) { if (st.dymekNad) box.style.marginTop = NAD + "px"; box.style.position = "relative"; box.style.touchAction = "pan-y"; box.style.cursor = "pointer"; }
    if (typeof box.setAttribute === "function") { box.setAttribute("tabindex", "0"); box.setAttribute("role", "group"); box.setAttribute("aria-label", "Kilometry: dotknij słupka, żeby zobaczyć okres i dystans"); }
    maluj(box); podepnij(box, st);
    var ts = st.srednia ? tekstSredniej(t, buckets) : "";
    /* blizna-556: ze średnią podpis zaczyna się od niej, a suma mówi wprost, że zawiera bieżący, niepełny okres */
    var zakres = String(dane && dane.zakresMiesiecy != null ? dane.zakresMiesiecy : "");
    if (sumEl) sumEl.textContent = ts ? ts + " · z bieżącym razem " + razem(buckets) + " km" + (t === "month" && zakres ? " (" + zakres + ")" : "") : tekstSumy(t, buckets, zakres);
    return buckets.length;
  }

  w.BM_KARTA_KM = { rysuj: rysuj, wybierz: wybierz, kolumnaZX: kolumnaZX, tekstDymka: tekstDymka, tekstSumy: tekstSumy, tekstSredniej: tekstSredniej, srednia: srednia };
})(typeof window !== "undefined" ? window : globalThis);
