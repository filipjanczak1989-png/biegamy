// WYNIKI BIEGU (29.11.2026, blizna-419): osobna strona wyników biegu (wyniki-biegu.html → biegamy.run/wyniki-biegu), prosta dla każdego
// i czytelna na rzutniku. Adres /wyniki jest zajęty przez wyniki.html (baza wyników imprez), dlatego wyniki-biegu.
// DANE: te same co /bieg i nic więcej. Bieg (nazwa, dystanse) z publicznego licznika akcji (funkcja akcja-licznik, pole bieg), lista z funkcji
// bieg-ukonczyli (ta sama co lista „Ukończyli” na /bieg; funkcja trzyma odpowiedź 60 s, więc strona nie odświeża częściej niż co 60 s).
// Na ekranie: miejsce, imię (za zgodą; inaczej „bez imienia”), czas, dystans, dopisek „wpisane przez organizatora”. Bez numerów startowych,
// profili, kont i identyfikatorów (funkcja oddaje pole profil: strona go nie czyta). Imiona tylko przez textContent.
// Plik BEZ import/export (zwykły <script src>), jak js/bieg-panel.mjs; w testach przez import.
(function (g) {
  "use strict";
  var BAZA = "https://afqojgkaveykxbltxzwm.supabase.co", SLUG_AKCJI = "dla-fabianka", ODSWIEZ_MS = 60000, NA_STRONE = 50, MAX_STRON = 20;
  var stan = { bieg: null, lista: [], razem: 0, dystans: null, szukaj: "", blad: false, wczytano: false, ostatnio: 0, trwa: false };

  /** „25:30”, „1:02:05”; zły czas → "". */
  function czas(x) {
    var s = Math.round(Number(x)); if (!(s > 0)) return "";
    var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), k = s % 60, d = function (v) { return (v < 10 ? "0" : "") + v; };
    return h ? h + ":" + d(m) + ":" + d(k) : m + ":" + d(k);
  }
  /** „5 km”, „1,5 km”; zła liczba → "". */
  function km(x) { var n = Number(x); if (!(n > 0)) return ""; return String(Math.round(n * 100) / 100).replace(".", ",") + " km"; }
  /** Do szukania: małe litery, bez polskich znaków i akcentów („Łucja” = „lucja”). */
  function normalizuj(t) { return String(t == null ? "" : t).toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim(); }
  /** Czy wiersz ma miejsce w rankingu (czas i miejsce z serwera, dorosły). */
  function zMiejscem(u) { return !!u && !u.dziecko && u.miejsce != null && Number(u.czas_s) > 0; }
  /** Wiersze do pokazania: zakładka dystansu (dorośli na tym dystansie, jak zakładka na /bieg) i szukajka po imieniu. */
  function widoczne(lista, dystans, szukaj) {
    var q = normalizuj(szukaj);
    return (Array.isArray(lista) ? lista : []).filter(function (u) {
      if (!u || typeof u !== "object") return false;
      if (dystans != null && (u.dziecko || Number(u.dystans_km) !== Number(dystans))) return false;
      return !q || (typeof u.imie === "string" && normalizuj(u.imie).indexOf(q) >= 0);
    });
  }
  function el(doc, tag, klasa, tekst, rodzic) { var e = doc.createElement(tag); if (klasa) e.className = klasa; if (tekst != null) e.textContent = tekst; if (rodzic) rodzic.appendChild(e); return e; }
  /** Jeden wiersz: miejsce, imię (+ „dziecko”, + „wpisane przez organizatora”), czas, dystans. Tylko textContent; żadnych numerów, profili ani id. */
  function wierszEl(doc, u) {
    var li = el(doc, "li", "w-wiersz" + (zMiejscem(u) ? " w-wiersz--miejsce" : ""));
    el(doc, "span", "w-miejsce", zMiejscem(u) ? String(u.miejsce) + "." : "", li);
    var kto = el(doc, "span", "w-kto", null, li);
    el(doc, "span", u.imie ? "w-imie" : "w-imie w-bez", typeof u.imie === "string" && u.imie ? u.imie : "bez imienia", kto);
    if (u.dziecko) el(doc, "small", "w-dopisek", "dziecko", kto);
    if (u.organizator === true && !u.dziecko) el(doc, "small", "w-dopisek", "wpisane przez organizatora", kto);
    var wynik = el(doc, "span", "w-wynik", null, li);
    var bezMiejsca = !zMiejscem(u) && !u.dziecko && Number(u.czas_s) > 0 && Number(u.trening_km) > 0;   // dłuższy trening ze zgodą: czas bez miejsca, prawdziwy dystans
    el(doc, "b", "w-czas", zMiejscem(u) || bezMiejsca ? czas(u.czas_s) : "", wynik);
    el(doc, "span", "w-dystans", bezMiejsca ? km(u.trening_km) : km(u.dystans_km), wynik);
    return li;
  }
  function $(id) { return g.document.getElementById(id); }
  /** Cała lista z bieżącego stanu (bez sieci): liczba, zakładki, wiersze, komunikaty. */
  function rysuj() {
    var doc = g.document, l = $("w-lista"), zak = $("w-zakladki"), liczba = $("w-liczba-n"), info = $("w-pusto");
    if (!l) return;
    if (stan.bieg && stan.bieg.nazwa && $("w-nazwa")) { $("w-nazwa").textContent = String(stan.bieg.nazwa); doc.title = "Wyniki · " + String(stan.bieg.nazwa) + " · BiegaMy"; }
    if (liczba) liczba.textContent = stan.wczytano ? String(stan.razem) : "…";
    if (zak) {
      zak.textContent = "";
      var dyst = stan.bieg && Array.isArray(stan.bieg.dystanse_km) ? stan.bieg.dystanse_km.map(Number).filter(function (d) { return d > 0; }) : [];
      if (dyst.length > 1) [null].concat(dyst).forEach(function (d) {
        var b = el(doc, "button", "w-zakladka", d == null ? "Wszyscy" : km(d), zak); b.type = "button";
        b.setAttribute("aria-pressed", String(d === stan.dystans)); b.setAttribute("data-dystans", d == null ? "" : String(d));
      });
    }
    l.textContent = "";
    var w = widoczne(stan.lista, stan.dystans, stan.szukaj);
    w.forEach(function (u) { l.appendChild(wierszEl(doc, u)); });
    if (info) {
      info.textContent = !stan.wczytano ? (stan.blad ? "Nie udało się wczytać wyników. Sprawdź internet i dotknij „Odśwież”." : "Wczytuję wyniki…")
        : !stan.lista.length ? "Wyniki pojawią się po pierwszym zaliczonym biegu."
        : !w.length ? (stan.szukaj ? "Nie ma nikogo o takim imieniu. Sprawdź pisownię albo wpisz mniej liter." : "Na tym dystansie nikt jeszcze nie ukończył.") : "";
      info.hidden = !info.textContent;
    }
  }
  function pobierzJson(adres) {
    return g.fetch(adres, { headers: { Accept: "application/json" } }).then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); });
  }
  /** Bieg z publicznego licznika akcji (ta sama droga co /bieg): { slug, nazwa, dystanse_km, … } albo null. */
  function pobierzBieg() {
    return pobierzJson(BAZA + "/functions/v1/akcja-licznik?slug=" + encodeURIComponent(SLUG_AKCJI)).then(function (d) {
      var b = d && d.bieg && typeof d.bieg === "object" ? d.bieg : null;
      return b && typeof b.slug === "string" && /^[a-z0-9-]{3,40}$/.test(b.slug) ? b : null;
    });
  }
  /** Cała lista „ukończyli” porcjami po 50 (funkcja bieg-ukonczyli, jak /bieg). → { razem, lista }. */
  function pobierzListe(slug) {
    var lista = [], razem = 0;
    function porcja(od, n) {
      return pobierzJson(BAZA + "/functions/v1/bieg-ukonczyli?slug=" + encodeURIComponent(slug) + "&od=" + od).then(function (d) {
        var l = d && Array.isArray(d.lista) ? d.lista : [];
        razem = Math.max(0, Number(d && d.razem) || 0); lista = lista.concat(l);
        if (l.length >= NA_STRONE && lista.length < razem && n + 1 < MAX_STRON) return porcja(od + l.length, n + 1);
        return { razem: razem || lista.length, lista: lista };
      });
    }
    return porcja(0, 0);
  }
  function godzina(t) { var d = new Date(t), p = function (v) { return (v < 10 ? "0" : "") + v; }; return p(d.getHours()) + ":" + p(d.getMinutes()); }
  /** Odświeżenie: bieg (gdy jeszcze go nie ma) i lista. Błąd = ostatnia dobra lista zostaje, z komunikatem. */
  function odswiez() {
    if (stan.trwa) return Promise.resolve(false);
    stan.trwa = true;
    var st = $("w-stan"), przycisk = $("w-odswiez");
    if (przycisk) przycisk.disabled = true;
    return (stan.bieg ? Promise.resolve(stan.bieg) : pobierzBieg()).then(function (b) {
      stan.bieg = b;
      if (!b) return { razem: 0, lista: [] };
      return pobierzListe(b.slug);
    }).then(function (d) {
      stan.lista = d.lista; stan.razem = d.razem; stan.wczytano = true; stan.blad = false; stan.ostatnio = Date.now();
      if (st) st.textContent = "Zaktualizowano " + godzina(stan.ostatnio) + " · odświeża się samo co minutę";
      return true;
    }, function () {
      stan.blad = true;
      if (st) st.textContent = stan.wczytano ? "Nie udało się odświeżyć. Widzisz wyniki z " + godzina(stan.ostatnio) + "." : "";
      return false;
    }).then(function (ok) { stan.trwa = false; if (przycisk) przycisk.disabled = false; rysuj(); return ok; });
  }
  /** Samo odświeżanie: co ODSWIEZ_MS (60 s, nie częściej: funkcja i tak trzyma 60 s), tylko gdy strona jest widoczna; po powrocie do karty od razu, jeśli minęła minuta. */
  function tik() { if (g.document.hidden) return; if (Date.now() - stan.ostatnio >= ODSWIEZ_MS - 1000) odswiez(); }
  function start() {
    var doc = g.document;
    var s = $("w-szukaj"); if (s) s.addEventListener("input", function () { stan.szukaj = String(s.value || ""); rysuj(); });
    var p = $("w-odswiez"); if (p) p.addEventListener("click", function () { odswiez(); });
    var z = $("w-zakladki"); if (z) z.addEventListener("click", function (e) {
      var t = e.target && e.target.closest ? e.target.closest("[data-dystans]") : null; if (!t) return;
      var v = t.getAttribute("data-dystans"); stan.dystans = v ? Number(v) : null; rysuj();
    });
    doc.addEventListener("visibilitychange", function () { if (!doc.hidden) tik(); });
    rysuj();
    odswiez();
    return g.setInterval(tik, ODSWIEZ_MS);
  }
  g.BM_WYNIKI_BIEGU = { czas: czas, km: km, normalizuj: normalizuj, zMiejscem: zMiejscem, widoczne: widoczne, wierszEl: wierszEl, rysuj: rysuj, odswiez: odswiez,
    pobierzBieg: pobierzBieg, pobierzListe: pobierzListe, start: start, tik: tik, stan: stan, ODSWIEZ_MS: ODSWIEZ_MS, BAZA: BAZA, SLUG_AKCJI: SLUG_AKCJI };
  if (g.document && g.document.getElementById && g.document.getElementById("w-lista")) {
    if (g.document.readyState === "loading") g.document.addEventListener("DOMContentLoaded", start); else start();
  }
})(globalThis);
