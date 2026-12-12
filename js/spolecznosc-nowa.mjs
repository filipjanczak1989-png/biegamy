/* SPOŁECZNOŚĆ: TABLICA (E2 przebudowy, 30.11.2026, blizna-424; wygląd w stylu B: S-B1, 30.11.2026, blizna-425; decyzje Filipa 30.11).
   Zakładka „Aktywność” sekcji Społeczność w zawodnik.html. Ładowana leniwie (zawodnik.html: _spolAktywnosc, stała SPOL_V)
   przy pierwszym wejściu w zakładkę i tylko u kont z nowym Dziś (html.dzis-nowy + window.BM_DZIS); reszta ma starą Aktywność jako zapas.
   DANE: jedno rpc spolecznosc_tablica (migracja 20261234) na stronę 20 zdarzeń; „Pokaż starsze” po kursorze (dalej), bez przewijania w nieskończoność;
   filtr Wszyscy / Obserwowani; pasek „Dla Ciebie”, gdy coś jest. Ponowne wejście w zakładkę do 60 s po wczytaniu = bez zapytania.
   PRYWATNOŚĆ jest na serwerze (profile publiczne, pierwsze imię, bez czasu i kwot). Tu: dane z bazy tylko przez textContent (jedyne znaczniki z tekstu to stałe
   ikony Lucide), link do profilu tylko z poprawnym UUID, kilometry przez km()/kmSuma() nowego Dziś (U1, blizna-416); adres miniatury odznaki tylko
   z identyfikatora w kształcie [a-z0-9_-].
   BEZ SIECI: ostatnia dobra lista z pamięci karty (zmienna modułu, nic w pamięci telefonu), oznaczona godziną; bez niej ilustracja, zdanie i „Spróbuj jeszcze raz”.
   BŁĄD: zdanie po polsku + client_errors kind 'spolecznosc-tablica' (etap, raz na załadowanie strony; bez sieci nie zgłaszamy).
   Bez czasowników z rodzajem („Zuzanna · Wybieganie”, „zapis na …”, „… ukończony”, „obserwuje Cię”): płci w danych tablicy nie ma.
   S-B2 (blizna-426, migracja 20261235): kafel „w tym tygodniu” z pola tydzien (km razem, osoby, treningi, odznaki; liczy baza, nigdy bieżąca strona;
   bez pola kafla nie ma) i miniatura zdjęcia na kółku z literą (pole awatar = znacznik czasu pliku avatars/<id>.jpg.mini; adres składany tu z UUID,
   przez safeUrlAttr; bez pola, bez sieci albo po błędzie obrazka zostaje litera).
   S-B3 (blizna-427, migracja 20261236): brawa. Przycisk w wierszu tylko, gdy baza oddaje pole brawa; stan zmienia się od razu, rpc spolecznosc_brawo
   potwierdza albo cofamy (zdanie przez toast strony). Inni widzą liczbę; imiona bijących brawo dostaje tylko autor, w „Dla Ciebie” (rodzaj brawa). */
(function (w, d) {
  "use strict";
  if (w.BM_SPOL) return;

  /* ══ KLOCKI STYLU B (S-B1) ═══════════════════════════════════════════════════════════════════
     Wspólny język wyglądu „B” (ilustracyjny, jeden styl) do ponownego użycia w nowym Dziś. Wystawione jako window.BM_STYL_B.
     Użycie: element-korzeń dostaje klasę „bmb” (zmienne kolorów i odstępów), w środku klasy bmb-*:
       bmb-karta     karta bez obwódki, promień 24, tło --bmb-karta        bmb-etykieta  mały nagłówek karty w kolorze akcentu
       bmb-liczba    DUŻA liczba krojem wąskim (Bebas Neue, jest na stronie) bmb-jedn      jednostka przy liczbie („km”)
       bmb-rodzaj    ikona rodzaju + nazwa z wielkiej litery                bmb-ilu       ilustracja pustego stanu 96 px
       bmb-link, bmb-przycisk (drugorzędny, 48 px)
     nazwaRodzaju(typ) → „Wybieganie”. Ilustracje rodzajów (blizna-441): wspólny zestaw assets/ui/rodzaje/<rodzaj>-<n>-96.webp i -144.webp, ten sam co w nowym Dziś.
     Reguły powtórzone z js/dzis-nowy.mjs co do znaku (tablica nie woła Dziś, bo Dziś bywa niezaładowane): rodzajIlu(typ, zBiegu) → 11 rodzajów,
     ileWariantow(rodzaj) → 4 dla biegu, 3 dla reszty, wariantZId(id, n) → FNV-1a z id, wariantyWpisow(wpisy) → sąsiad z tym samym rodzajem i wariantem
     dostaje następny, ikonaRodzaju(typ, wariant, zBiegu) → adres bez końcówki rozmiaru. Listy typów biegowych tu NIE MA: bieg rozpoznaje window.isRunType.
     Grafiki: assets/ui/spolecznosc/ (ten sam styl: ciemne tło var(--st-karta), pomarańcz, krem, morski; bez tekstu i twarzy).
     Gdy Dziś przejdzie na B, tę sekcję wynosimy do osobnego pliku ładowanego zwykłym <script src> (wtedy wersjonuje go deploy). */
  var STYL_B = {
    GRAFIKI: "assets/ui/spolecznosc/",
    RODZAJE_KAT: "assets/ui/rodzaje/", WARIANTOW: 3, WARIANTY_RODZAJU: { bieg: 4 },
    RODZAJ_SLOWA: [[/interwa/, "interwaly"], [/tempo|progres/, "tempo"], [/regenera/, "regeneracja"], [/start|wyści/, "start"],
      [/wybiega|długi/, "wybieganie"], [/spacer|marsz|nordic/, "spacer"], [/rower/, "rower"], [/siłown|wzmacnia/, "silownia"], [/pływa/, "plywanie"]],
    ileWariantow: function (r) { return Object.prototype.hasOwnProperty.call(STYL_B.WARIANTY_RODZAJU, r) ? STYL_B.WARIANTY_RODZAJU[r] : STYL_B.WARIANTOW; },
    rodzajIlu: function (typ, zBiegu) {
      var t = String(typ == null ? "" : typ).trim().toLowerCase(), bieg = zBiegu === true;
      for (var i = 0; i < STYL_B.RODZAJ_SLOWA.length; i++) if (STYL_B.RODZAJ_SLOWA[i][0].test(t)) return STYL_B.RODZAJ_SLOWA[i][1];
      if (!bieg) { try { bieg = typeof w.isRunType === "function" && !!w.isRunType(t); } catch (e) {} }
      return bieg || t === "bieg" ? "bieg" : "inne";
    },
    wariantZId: function (id, n) { var s = String(id == null ? "" : id), h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h % (n > 0 ? n : STYL_B.WARIANTOW); },
    /** Warianty wpisów w kolejności na ekranie: z id, a gdy poprzedni wpis ma ten sam rodzaj i wyszedł mu ten sam wariant, bierzemy następny. */
    wariantyWpisow: function (wpisy) {
      var wynik = [], pr = null, pv = -1;
      (wpisy || []).forEach(function (l) {
        var r = STYL_B.rodzajIlu(l && l.training_type, !!l && l.bieg === true), n = STYL_B.ileWariantow(r), v = STYL_B.wariantZId(l && l.id, n);
        if (r === pr && v === pv) v = (v + 1) % n;
        wynik.push(v); pr = r; pv = v;
      });
      return wynik;
    },
    nazwaRodzaju: function (typ) { var t = String(typ == null ? "" : typ).trim().slice(0, 40); return t ? t.charAt(0).toUpperCase() + t.slice(1) : "Trening"; },
    /** Adres ilustracji rodzaju BEZ końcówki rozmiaru: + "-96.webp" (1×) albo "-144.webp" (2×). Zły wariant = pierwszy. */
    ikonaRodzaju: function (typ, wariant, zBiegu) {
      var r = STYL_B.rodzajIlu(typ, zBiegu), v = Math.floor(Number(wariant));
      return STYL_B.RODZAJE_KAT + r + "-" + ((v >= 0 && v < STYL_B.ileWariantow(r) ? v : 0) + 1);
    },
    CSS:
      ".bmb{--bmb-tlo:var(--st-karta);--bmb-karta:var(--st-karta);--bmb-kreska:var(--st-linia2);--bmb-tekst:var(--st-tekst2);--bmb-mocny:var(--st-tekst);--bmb-cichy:var(--st-tekst2);--bmb-akcent:var(--st-akcent3);--bmb-akcent-tlo:rgba(255,144,96,.12);--bmb-odstep:14px;--bmb-promien:24px;color:var(--bmb-tekst);font:400 14px/1.45 'DM Sans',sans-serif}" +
      ".bmb .bmb-karta{background:var(--bmb-karta);border:0;border-radius:var(--bmb-promien);padding:16px;margin:0 0 var(--bmb-odstep)}" +
      ".bmb .bmb-etykieta{margin:0 0 4px;color:var(--bmb-akcent);font:700 11px/1.4 'DM Sans',sans-serif;letter-spacing:.12em;text-transform:uppercase}" +
      ".bmb .bmb-liczba{color:var(--bmb-mocny);font:400 30px/.9 'Bebas Neue','DM Sans',sans-serif;letter-spacing:.01em}" +
      ".bmb .bmb-jedn{margin-left:3px;color:var(--bmb-cichy);font:400 12px/1 'DM Sans',sans-serif}" +
      ".bmb .bmb-rodzaj{display:inline-flex;align-items:center;gap:6px;color:var(--bmb-tekst);font:400 14px/1.3 'DM Sans',sans-serif}" +
      ".bmb .bmb-rodzaj img{flex:none;width:28px;height:28px;border-radius:8px;object-fit:cover;background:var(--bmb-tlo)}" +
      ".bmb .bmb-ilu{flex:none;width:96px;height:96px;border-radius:18px;object-fit:cover;background:var(--bmb-tlo)}" +
      ".bmb .bmb-link{flex:none;display:inline-flex;align-items:center;min-height:44px;padding:0 4px;border:0;background:none;color:var(--bmb-akcent);font:600 13px/1 'DM Sans',sans-serif;cursor:pointer}" +
      ".bmb .bmb-przycisk{display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;border:1px solid var(--bmb-kreska);border-radius:16px;background:var(--bmb-karta);color:var(--bmb-mocny);font:600 14px/1 'DM Sans',sans-serif;cursor:pointer}" +
      ".bmb .bmb-przycisk[disabled]{opacity:.6;cursor:default}" +
      ".bmb :focus-visible{outline:2px solid var(--bmb-akcent);outline-offset:2px;border-radius:6px}"
  };
  w.BM_STYL_B = STYL_B;
  /* ══ koniec klocków stylu B ══════════════════════════════════════════════════════════════════ */

  var ILE = 20, SWIEZE_MS = 60000, LIMIT_MS = 10000, NBSP = "\u00a0";   /* „5 km” nie łamie się między liczbą a jednostką */
  var RE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, RE_ODZNAKA = /^[a-z0-9][a-z0-9_-]{0,59}$/i;
  var ODZNAKI_MALE = "assets/odznaki/male/", ODZNAK_W_WIERSZU = 4;
  /* Kolor kółka liczony z id profilu tak samo jak w kaflu Społeczność nowego Dziś (spolAwatar): ten sam człowiek = ten sam kolor. */
  var AWATARY = ["#b0452f", "#3d5a99", "#2f6b3a", "#8a4fbf", "#9a6a00", "#1e7f8a"];
  var DNI = ["niedziela", "poniedziałek", "wtorek", "środa", "czwartek", "piątek", "sobota"];
  var RODZAJE = ["trening", "zapis", "ukonczenie", "odznaki", "wpis"];
  var ETAPY = ["blad", "ksztalt", "starsze", "brawo"], zgloszone = {};
  /* Ikony Lucide 1.72.0 (lucide.dev), licencja ISC, tekst: LICENSES/lucide.txt. Ścieżki jak w js/dzis-nowy.mjs (IKONY_SVG), bez zmian. */
  var IKONY = {
    flaga: '<path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528"/>',
    medal: '<path d="M7.21 15 2.66 7.14a2 2 0 0 1 .13-2.2L4.4 2.8A2 2 0 0 1 6 2h12a2 2 0 0 1 1.6.8l1.6 2.14a2 2 0 0 1 .14 2.2L16.79 15"/><path d="M11 12 5.12 2.2"/><path d="m13 12 5.88-9.8"/><path d="M8 7h8"/><circle cx="12" cy="17" r="5"/><path d="M12 18v-2h-.5"/>'
  };

  var stan = { korzen: null, sb: null, zakres: "wszyscy", nr: 0, wToku: false, starszeWToku: false, wczytano: 0,
    zdarzenia: [], dalej: null, dla: [], tydz: null, dobra: {}, uiOk: false, czesc: {}, upr: null, poleKlucz: "", ja: null, prywatny: false,
    kom: {}, przypiety: null, brakWpisu: false, wejscie: "", adresUzyty: false,
    szkicWpisu: "", zdjecie: null, bladZdjecia: "", zdjPrzygotowanie: false, zdjSesja: null, zdjN: -1, poleWpisu: null, podpisy: {}, podglad: null,
    zdjLimity: null, zdjLimNr: 0, bladZdjeciaTekst: "", zdjPotw: false, zdjAiOk: false, zdjWej: null };

  /* ── pomocniki ─────────────────────────────────────────────────────────────────────────── */
  function el(tag, klasa, tekst) { var e = d.createElement(tag); if (klasa) e.className = klasa; if (tekst != null) e.textContent = String(tekst); return e; }
  function wyczysc(e) { while (e.firstChild) e.removeChild(e.firstChild); }
  function offline() { return !!(w.navigator && w.navigator.onLine === false); }
  function zglos(etap) {
    try {
      if (ETAPY.indexOf(etap) < 0 || zgloszone[etap] || offline()) return false;
      if (typeof w._logKlienta !== "function") return false;
      zgloszone[etap] = true;
      w._logKlienta({ kind: "spolecznosc-tablica", message: etap, url: w.location.pathname });
      return true;
    } catch (e) { return false; }
  }
  function km(x) { var t = w.BM_DZIS.km(x); return t === "—" ? "" : t; }
  function kmCel(x) { var n = Number(x); return !(isFinite(n) && n > 0) ? "" : n === Math.round(n) ? w.BM_DZIS.kmSuma(n) : km(n); }
  function odmiana(n, jeden, kilka, wiele) { n = Math.abs(n); var j = n % 10, dz = n % 100; return n === 1 ? jeden : j >= 2 && j <= 4 && !(dz >= 12 && dz <= 14) ? kilka : wiele; }
  function kluczDnia(t) { return t.getFullYear() + "-" + (t.getMonth() + 1) + "-" + t.getDate(); }
  function czasMs(iso) { var t = Date.parse(iso); return isFinite(t) ? t : NaN; }
  function dwie(n) { return (n < 10 ? "0" : "") + n; }
  function godzina(t) { return dwie(t.getHours()) + ":" + dwie(t.getMinutes()); }
  /** „przed chwilą”, „12 min temu”, „3 h temu”, potem „wczoraj”, „4 dni temu” (jak kafel Społeczność). */
  function temu(iso) {
    var t = czasMs(iso), r = Date.now() - t; if (!isFinite(t)) return "";
    if (r < 60000) return "przed chwilą";
    if (r < 3600000) return Math.floor(r / 60000) + " min temu";
    if (r < 86400000) return Math.floor(r / 3600000) + " h temu";
    var n = Math.floor(r / 86400000); return n === 1 ? "wczoraj" : n + " dni temu";
  }
  function etykietaDnia(t) {
    var dzis = new Date(), wczoraj = new Date(dzis.getFullYear(), dzis.getMonth(), dzis.getDate() - 1);
    if (kluczDnia(t) === kluczDnia(dzis)) return "Dziś";
    if (kluczDnia(t) === kluczDnia(wczoraj)) return "Wczoraj";
    return DNI[t.getDay()] + ", " + dwie(t.getDate()) + "." + dwie(t.getMonth() + 1);
  }
  function imieTekst(x) { var s = typeof x === "string" ? x.trim() : ""; return s ? s.slice(0, 30) : "Zawodnik"; }
  /** Nazwa odznaki z katalogów strony (jak kafel): bieg wirtualny i akcja z BM_ODZNAKI_AKCJI, osobiste z BADGES. Nieznana = "" (nigdy surowy kod). */
  function nazwaOdznaki(id) {
    var s = String(id || ""), A = w.BM_ODZNAKI_AKCJI;
    try {
      if (A && /^bieg-/.test(s) && typeof A.biegDef === "function") { var b = A.biegDef(s); if (b && b.name) return String(b.name); }
      if (A && /^akcja-/.test(s) && typeof A.nazwa === "function") { var n = A.nazwa(s); if (n) return String(n); }
      var K = w.BADGES || (typeof BADGES !== "undefined" ? BADGES : null);
      if (K && K.length) for (var i = 0; i < K.length; i++) if (K[i] && K[i].id === s && K[i].name) return String(K[i].name);
    } catch (e) {}
    return "";
  }
  function ikona(nazwa) {
    var s = el("span", "sp-ik"); s.setAttribute("aria-hidden", "true");
    if (Object.prototype.hasOwnProperty.call(IKONY, nazwa)) s.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false">' + IKONY[nazwa] + "</svg>";
    return s;
  }
  /** Obrazek z własnych zasobów: leniwy, z wymiarami (bez skoku układu); gdy się nie wczyta, znika (tekst obok zostaje). */
  function obraz(adres, bok, klasa, alt, odRazu) {
    var i = el("img", klasa); i.setAttribute("src", adres); i.setAttribute("alt", alt || ""); i.setAttribute("width", bok); i.setAttribute("height", bok);
    i.setAttribute("decoding", "async"); if (!odRazu) i.setAttribute("loading", "lazy");
    i.addEventListener("error", function () { if (i.parentNode) i.parentNode.removeChild(i); });
    return i;
  }
  /** Adres miniatury zdjęcia: tylko UUID i dodatnia liczba z bazy, kubełek publiczny, przez safeUrlAttr strony; inaczej "". */
  function adresMiniatury(id, wersja) {
    var v = Number(wersja);
    try {
      if (!RE_UUID.test(String(id || "")) || !(isFinite(v) && v > 0) || Math.floor(v) !== v) return "";
      var u = stan.sb.storage.from("biegamy-assets").getPublicUrl("avatars/" + String(id).toLowerCase() + ".jpg.mini");
      var adres = u && u.data && typeof u.data.publicUrl === "string" ? u.data.publicUrl + "?v=" + v : "";
      return adres && typeof w.safeUrlAttr === "function" ? (w.safeUrlAttr(adres) ? adres : "") : "";
    } catch (e) { return ""; }
  }
  /* Kółko z literą; na nim miniatura zdjęcia, gdy baza ją zna. Litera zostaje pod spodem jako zapas. */
  function awatar(id, imie, wersja) {
    var s = String(id || ""), h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973;
    var znak = (Array.from ? Array.from(imieTekst(imie))[0] : imieTekst(imie).charAt(0)) || "?";
    var a = el("span", "sp-av", znak.toUpperCase()); a.style.background = AWATARY[h % AWATARY.length]; a.setAttribute("aria-hidden", "true");
    var mini = adresMiniatury(id, wersja); if (mini) a.appendChild(obraz(mini, 40, null));
    return a;
  }
  /** Imię: link do profilu tylko z poprawnym UUID z bazy, inaczej sam tekst. */
  /** Adres profilu osoby. Własny wpis (blizna-462) prowadzi do MOJEGO profilu: profil.html bez id; z id strona pokazałaby mnie widokiem dla obcych. */
  function adresProfilu(id, ja) { return ja === true ? "profil.html" : "profil.html?id=" + encodeURIComponent(String(id)); }
  function imie(id, x, ja) {
    if (RE_UUID.test(String(id || ""))) { var a = el("a", "sp-imie", imieTekst(x)); a.setAttribute("href", adresProfilu(id, ja)); return a; }
    return el("span", "sp-imie", imieTekst(x));
  }

  /** Co się stało, bez rodzaju gramatycznego: { tekst, ikona | typ, km, odznaki }. Nieznany rodzaj = null (wiersz pominięty).
      Trening: nazwa rodzaju z wielkiej litery + ilustracja rodzaju, km osobno (duża liczba po prawej); bez km = sama nazwa, bez kropki i pustki. */
  function opis(e) {
    var bieg = typeof e.bieg === "string" && e.bieg.trim() ? e.bieg.trim().slice(0, 80) : "bieg wirtualny";
    if (e.rodzaj === "trening") return { tekst: STYL_B.nazwaRodzaju(e.typ), typ: e.typ, ikona: null, km: km(e.km) };
    if (e.rodzaj === "wpis") return { tekst: "", wpis: true, ikona: null, km: "" };   /* blizna-508: wpis tekstowy, klucz p:<id>; osobny wiersz wierszWpisu() */
    if (e.rodzaj === "zapis") return { tekst: "zapis na " + bieg, ikona: "flaga", km: kmCel(e.km) };
    if (e.rodzaj === "ukonczenie") return { tekst: bieg + " ukończony", ikona: "flaga", km: kmCel(e.km) };
    if (e.rodzaj === "odznaki") {
      var lista = (Array.isArray(e.odznaki) ? e.odznaki : []).filter(function (x) { return typeof x === "string" && RE_ODZNAKA.test(x); });
      var ile = Math.max(1, Math.floor(Number(e.ile)) || lista.length || 1), pierwsza = nazwaOdznaki(lista[0]);
      return { tekst: ile === 1 ? (pierwsza ? "odznaka „" + pierwsza + "”" : "nowa odznaka") : ile + " " + odmiana(ile, "odznaka", "odznaki", "odznak"), ikona: "medal", km: "", odznaki: lista, ile: ile };
    }
    return null;
  }
  function poprawneZdarzenie(e) { return !!e && typeof e === "object" && RODZAJE.indexOf(e.rodzaj) >= 0 && isFinite(czasMs(e.kiedy)) && typeof e.klucz === "string"; }
  function poprawne(r) {
    return !!r && typeof r === "object" && Array.isArray(r.zdarzenia) &&
      (r.dalej == null || (typeof r.dalej === "object" && typeof r.dalej.klucz === "string" && isFinite(czasMs(r.dalej.kiedy)))) &&
      (r.dla_ciebie == null || Array.isArray(r.dla_ciebie));
  }

  /* ── wygląd tablicy (tylko pod #spol-nowa; kolory i karty z klocków .bmb) ──────────────── */
  var CSS =
    "#spol-nowa{display:block;padding:0 0 32px}" +
    "#spol-nowa[hidden],#spol-nowa [hidden]{display:none!important}" +
    "#spol-nowa .sp-tlo{display:none}" +
    "#spol-nowa .sp-filtr{display:flex;gap:8px;margin:0 0 14px;padding:0 4px}" +
    "#spol-nowa .sp-chip{position:relative;display:inline-flex;align-items:center;min-height:32px;padding:0 14px;border:1px solid var(--bmb-kreska);border-radius:16px;background:none;color:var(--bmb-cichy);font:600 12px/1 'DM Sans',sans-serif;cursor:pointer}" +
    "#spol-nowa .sp-chip::after{content:\"\";position:absolute;left:0;right:0;top:-6px;bottom:-6px}" +
    "#spol-nowa .sp-chip[aria-pressed=true]{border-color:var(--bmb-akcent);background:var(--bmb-akcent-tlo);color:var(--bmb-mocny)}" +
    "#spol-nowa .sp-wiersze{list-style:none;margin:0;padding:0}" +
    "#spol-nowa .sp-w{display:flex;align-items:center;gap:12px;min-height:64px;padding:10px 0;border-top:1px solid var(--bmb-kreska)}" +
    "#spol-nowa .sp-w:first-child{border-top:0}" +
    "#spol-nowa .sp-dzien{margin:0 0 var(--bmb-odstep)}" +
    "#spol-nowa .sp-dzien-n{position:relative;display:block;height:72px;margin:0 0 8px;border-radius:16px;overflow:hidden;background:var(--bmb-tlo)}" +
    "#spol-nowa .sp-pas-o{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover}" +
    "#spol-nowa .sp-pas-c{position:absolute;left:0;top:0;right:0;bottom:0;background:linear-gradient(90deg,rgba(15,15,19,.82) 0%,rgba(15,15,19,.82) 50%,rgba(15,15,19,0) 85%)}" +
    "#spol-nowa .sp-pas-t{position:absolute;left:14px;right:14px;bottom:10px;color:var(--bmb-mocny)}" +
    "#spol-nowa .sp-dzien .sp-w{min-height:72px;margin:0 0 8px;padding:12px 14px;border-top:0;border-radius:18px}" +
    "#spol-nowa .sp-dzien .sp-w:last-child{margin-bottom:0}" +
    "#spol-nowa .sp-av{position:relative;overflow:hidden;flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:50%;color:var(--st-tekst);font:700 15px/1 'DM Sans',sans-serif}" +
    "#spol-nowa .sp-av img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}" +
    "#spol-nowa .sp-tydz .bmb-liczba{font-size:44px}" +
    "#spol-nowa .sp-tydz-o{margin:6px 0 0;color:var(--bmb-tekst);font:400 14px/1.4 'DM Sans',sans-serif}" +
    "#spol-nowa .sp-t{flex:1;min-width:0}" +
    "#spol-nowa .sp-g{display:flex;flex-wrap:wrap;align-items:center;gap:2px 8px;margin:0;overflow-wrap:anywhere}" +
    "#spol-nowa .sp-imie{color:var(--bmb-mocny);font:700 15px/1.3 'DM Sans',sans-serif;text-decoration:none}" +
    "#spol-nowa a.sp-imie{position:relative;z-index:1;display:inline-block;padding:13px 0;margin:-13px 0}" +
    "#spol-nowa a.sp-osoba{flex:none;display:grid;place-items:center;min-width:44px;min-height:44px;margin:-2px;border-radius:50%;text-decoration:none}" +
    "#spol-nowa .sp-w[data-otw]{cursor:pointer}" +
    "#spol-nowa .sp-otw{flex:none;display:block;width:44px;height:44px;padding:0;border:0;border-radius:12px;background:none;cursor:pointer}" +
    "#spol-nowa .sp-otw .sp-ilu{pointer-events:none}" +
    "#spol-nowa .sp-trasa{display:block;flex:none;width:44px;height:44px;border-radius:12px;background:var(--bmb-tlo);overflow:hidden;pointer-events:none}#spol-nowa .sp-trasa svg{display:block;width:100%;height:100%}" +
    "#spol-nowa .sp-trasa polyline{fill:none;stroke:var(--bmb-akcent);stroke-width:2.25px;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}" +
    "#spol-nowa .sp-kto{color:var(--bmb-tekst);font:400 15px/1.3 'DM Sans',sans-serif}" +
    "#spol-nowa .sp-ik{flex:none;display:inline-block;width:16px;height:16px;color:#1e9aa8}" +
    "#spol-nowa .sp-ik svg{display:block}" +
    "#spol-nowa .sp-odz{display:flex;align-items:center;gap:6px;margin:6px 0 2px}" +
    "#spol-nowa .sp-odz img{flex:none;width:36px;height:36px}" +
    "#spol-nowa .sp-odz span{color:var(--bmb-cichy);font:600 12px/1 'DM Sans',sans-serif}" +
    "#spol-nowa .sp-m{margin:2px 0 0;color:var(--bmb-cichy);font:400 12px/1.35 'DM Sans',sans-serif;overflow-wrap:anywhere}" +
    "#spol-nowa .sp-ilu{flex:none;display:block;width:44px;height:44px;border-radius:12px;background:var(--bmb-tlo)}" +
    "#spol-nowa .sp-p{flex:none;min-width:68px;white-space:nowrap;text-align:right}" +
    "#spol-nowa .sp-r{flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:2px;min-width:68px}" +
    "#spol-nowa .sp-brawo{display:inline-flex;align-items:center;justify-content:flex-end;min-width:44px;min-height:44px;margin:-6px -4px -8px 0;padding:0 4px;border:0;background:none;cursor:pointer}" +
    "#spol-nowa .sp-brawo-c{display:inline-flex;align-items:center;gap:5px;min-height:32px;padding:0 11px;border-radius:16px;background:none;box-shadow:inset 0 0 0 1px var(--bmb-cichy);color:var(--bmb-tekst);font:700 13px/1 'DM Sans',sans-serif}" +
    "#spol-nowa .sp-ty{flex:none;align-self:center;padding:2px 7px;border-radius:9px;background:var(--bmb-akcent);color:var(--bmb-tlo);font:700 11px/1.2 'DM Sans',sans-serif;letter-spacing:.02em}" +
    "#spol-nowa .sp-brawa{display:inline-flex;align-items:center;justify-content:flex-end}" +
    "#spol-nowa .sp-brawo-ile{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;margin:-6px -6px -8px 4px;padding:0;border:0;background:none;color:var(--bmb-tekst);font:700 14px/1 'DM Sans',sans-serif;cursor:pointer;text-decoration:underline;text-decoration-color:var(--bmb-cichy);text-underline-offset:3px}" +
    "#spol-nowa .sp-brawo-z{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:22px;font-size:16px;line-height:1}" +
    "#spol-nowa .sp-brawo-i{display:block;width:22px;height:22px}" +
    "#spol-nowa .sp-brawo[aria-pressed=true] .sp-brawo-c{background:var(--bmb-akcent);box-shadow:none;color:var(--bmb-tlo)}" +
    "#spol-nowa .sp-av-b{background:var(--bmb-kreska);font-size:18px}" +
    "#spol-nowa .sp-dla-b{display:flex;align-items:center;gap:12px;flex:1;min-width:0;min-height:44px;margin:0;padding:0;border:0;background:none;color:inherit;font-family:inherit;font-size:inherit;line-height:inherit;text-align:left;cursor:pointer}" +
    "#spol-nowa .sp-dla-b .sp-t,#spol-nowa .sp-dla-b .sp-g,#spol-nowa .sp-dla-b .sp-m{display:block}#spol-nowa .sp-dla-b .sp-kto{font-weight:700;color:var(--bmb-mocny)}" +
    "@media (prefers-reduced-motion:no-preference){#spol-nowa .sp-brawo:active .sp-brawo-c{transform:scale(1.1)}}" +
    "#spol-nowa .sp-wpis-box{margin:0 0 14px}" +
    "#spol-nowa .sp-wpis-pole{display:block;width:100%;box-sizing:border-box;min-height:84px;margin:8px 0 0;padding:12px;border:1px solid var(--bmb-kreska);border-radius:14px;background:var(--bmb-tlo);color:var(--bmb-mocny);font:400 16px/1.45 'DM Sans',sans-serif;resize:vertical}" +
    "#spol-nowa .sp-wpis-pasek{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:10px}" +
    "#spol-nowa .sp-wpis-licznik{color:var(--bmb-cichy);font:400 13px/1 'DM Sans',sans-serif}" +
    "#spol-nowa .sp-wpis-licznik[data-za]{color:var(--bmb-akcent)}" +
    "#spol-nowa .sp-wpis-ust{width:auto;margin:10px 0 0;padding:0 20px}" +
    "#spol-nowa .sp-wpis-wyslij{width:auto;min-width:140px;padding:0 20px}" +
    "#spol-nowa .sp-wpis-tresc{margin:8px 0 0;color:var(--bmb-mocny);font:400 16px/1.5 'DM Sans',sans-serif;white-space:pre-wrap;overflow-wrap:anywhere}" +
    "#spol-nowa .sp-w[data-wpis]{align-items:flex-start;padding-left:12px;border-left:3px solid var(--bmb-akcent)}" +
    "#spol-nowa .sp-wpis-zwin{display:flex;align-items:center;gap:12px;width:100%;min-height:52px;padding:0;border:0;background:none;color:var(--bmb-cichy);font:400 15px/1.3 'DM Sans',sans-serif;text-align:left;cursor:pointer}" +
    "#spol-nowa .sp-wpis-zwin[hidden],#spol-nowa .sp-wpis-rozw[hidden]{display:none}" +
    "#spol-nowa .sp-menu{flex:none;display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;margin:-8px -8px -4px 0;padding:0;border:0;background:none;color:var(--bmb-cichy);font:700 22px/1 'DM Sans',sans-serif;cursor:pointer}" +
    "#spol-nowa .sp-wpis-panel{display:flex;flex-direction:column;gap:8px;margin:10px 0 0;padding:12px;border-radius:14px;background:var(--bmb-tlo)}" +
    "#spol-nowa .sp-wpis-panel p{margin:0;color:var(--bmb-tekst);font:400 14px/1.45 'DM Sans',sans-serif}" +
    "#spol-nowa .sp-wpis-op{display:flex;align-items:center;justify-content:center;min-height:44px;padding:0 14px;border:1px solid var(--bmb-kreska);border-radius:12px;background:none;color:var(--bmb-mocny);font:600 14px/1 'DM Sans',sans-serif;cursor:pointer}" +
    "#spol-nowa .sp-wpis-op[data-grozne]{color:var(--bmb-akcent)}" +
    "#spol-nowa .sp-mod-l{display:flex;flex-direction:column;gap:6px;color:var(--bmb-tekst2,var(--bmb-tekst));font:500 13px/1.4 'DM Sans',sans-serif}" +
    "#spol-nowa .sp-mod-powod{min-height:44px;padding:0 12px;border:1px solid var(--bmb-kreska);border-radius:12px;background:var(--bmb-karta,transparent);color:var(--bmb-tekst);font:400 15px/1.4 'DM Sans',sans-serif}" +
    "#spol-nowa .sp-w[data-wpis]{flex-wrap:wrap}" +
    "#spol-nowa .sp-kom-link{display:inline-flex;align-items:center;min-height:44px;margin:0;padding:0;border:0;background:none;color:var(--bmb-akcent);font:600 14px/1 'DM Sans',sans-serif;cursor:pointer}" +
    "#spol-nowa .sp-kom{flex:0 0 100%;box-sizing:border-box;margin:4px 0 0;padding:8px 0 0;border-top:1px solid var(--bmb-kreska)}" +
    "#spol-nowa .sp-kom[hidden]{display:none}" +
    "#spol-nowa .sp-kom-w{display:flex;align-items:flex-start;gap:12px;padding:10px 0}" +
    "#spol-nowa .sp-kom-tresc{margin:4px 0 0;color:var(--bmb-mocny);font:400 15px/1.45 'DM Sans',sans-serif;white-space:pre-wrap;overflow-wrap:anywhere}" +
    "#spol-nowa .sp-kom-info{margin:8px 0;color:var(--bmb-cichy);font:400 14px/1.4 'DM Sans',sans-serif}" +
    "#spol-nowa .sp-kom-starsze{min-height:44px}" +
    "#spol-nowa .sp-kom-pole{min-height:64px}" +
    "#spol-nowa .sp-przyp{margin:0 0 14px}" +
    "#spol-nowa .sp-przyp-pasek{margin:0 0 8px;color:var(--bmb-akcent);font:700 12px/1 'DM Sans',sans-serif;letter-spacing:.06em;text-transform:uppercase}" +
    "#spol-nowa .sp-przyp-brak{margin:0;padding:12px 0;color:var(--bmb-cichy);font:400 15px/1.4 'DM Sans',sans-serif}" +
    "#spol-nowa .sp-zdj{margin:10px 0 0}" +
    "#spol-nowa .sp-zdj-dodaj,#spol-nowa .sp-zdj-usun{display:inline-flex;align-items:center;min-height:44px;padding:0}" +
    "#spol-nowa .sp-zdj-licznik,#spol-nowa .sp-zdj-status{margin:2px 0 0;color:var(--bmb-cichy);font:400 13px/1.4 'DM Sans',sans-serif}" +
    "#spol-nowa .sp-zdj-blad{margin:6px 0;color:var(--bmb-akcent);font:400 14px/1.4 'DM Sans',sans-serif}" +
    "#spol-nowa .sp-zdj-bez{width:auto;margin:4px 0 0;padding:0 20px}" +
    "#spol-nowa .sp-zdj-podglad{margin:0;aspect-ratio:4/3;max-width:240px;border-radius:12px;overflow:hidden;background:var(--bmb-tlo)}" +
    "#spol-nowa .sp-zdj-podglad img,#spol-nowa .sp-wpis-foto img{display:block;width:100%;height:100%;object-fit:cover}" +
    "#spol-nowa .sp-wpis-foto{margin:10px 0 0;aspect-ratio:4/3;width:100%;border-radius:14px;overflow:hidden;background:var(--bmb-tlo)}" +
    "#spol-nowa .sp-wpis-foto-b{display:block;width:100%;height:100%;margin:0;padding:0;border:0;background:none;cursor:zoom-in}" +
    "#spol-nowa .sp-podglad{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.92)}" +
    "#spol-nowa .sp-podglad img{max-width:100%;max-height:100%;object-fit:contain}" +
    "#spol-nowa .sp-podglad-x{position:absolute;top:8px;right:8px;min-width:44px;min-height:44px;border:0;border-radius:22px;background:rgba(0,0,0,.5);color:var(--st-tekst);font:400 28px/1 'DM Sans',sans-serif;cursor:pointer}" +
    "#spol-nowa .sp-szk{display:block;height:14px;border-radius:7px;background:var(--bmb-kreska);margin:10px 0}" +
    "#spol-nowa .sp-szk.k{width:55%}" +
    "#spol-nowa .sp-baner{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 12px;padding:10px 12px;border:1px solid var(--bmb-kreska);border-radius:16px;background:var(--bmb-karta);font:400 13px/1.4 'DM Sans',sans-serif}" +
    "#spol-nowa .sp-pusty{display:flex;align-items:center;gap:14px}" +
    "#spol-nowa .sp-tekst{margin:0;color:var(--bmb-tekst);font:400 14px/1.45 'DM Sans',sans-serif}" +
    "#spol-nowa .sp-starsze{margin:4px 0 0}" +
    "#spol-nowa .sp-koniec{display:flex;align-items:center;justify-content:center;gap:14px;margin:14px 0 0;color:var(--bmb-cichy);font:400 13px/1.4 'DM Sans',sans-serif}" +
    "#spol-nowa .sp-ukryte{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}" +
    "@media (min-width:900px){#spol-nowa .sp-tlo{display:block;position:fixed;inset:0;z-index:-1;pointer-events:none;background:var(--bmb-tlo)}" +
    "#spol-nowa .sp-tlo::before{content:\"\";position:absolute;left:0;right:0;bottom:0;height:46vh;background:url(assets/ui/spolecznosc/tlo-komputer.webp) center bottom/cover no-repeat;filter:brightness(.32) saturate(.45);-webkit-mask-image:linear-gradient(transparent,var(--st-tlo) 70%);mask-image:linear-gradient(transparent,var(--st-tlo) 70%)}" +
    "#spol-nowa .sp-tlo::after{content:\"\";position:absolute;top:0;bottom:0;left:50%;width:680px;transform:translateX(-50%);background:linear-gradient(90deg,rgba(15,15,19,0),rgba(15,15,19,.96) 18%,rgba(15,15,19,.96) 82%,rgba(15,15,19,0))}}" +
    "@media (prefers-reduced-transparency:reduce){#spol-nowa .sp-tlo{display:none!important}}";
  /* Sekcja wokół tablicy (dodatek S-B3, blizna-428): zakładki i baner w stylu B, tylko gdy zawodnik.html da sekcji klasę spol-b (nowa tablica działa).
     Reguły z !important, bo znaczniki sekcji mają style w atrybutach, a przełącznik zakładek ustawia je z kodu. Kolory = wartości klocków (.bmb). */
  var CSS_SEKCJA =
    "#section-social.spol-b .social-baner{height:150px!important;border-radius:24px!important}" +
    "#section-social.spol-b .social-baner-kicker{display:none!important}" +
    "#section-social.spol-b .social-baner-tytul{color:var(--st-tekst)!important;font:800 26px/1.1 'DM Sans',sans-serif!important;letter-spacing:0!important}" +
    "#section-social.spol-b .social-baner-tytul span{display:none!important}" +
    "#section-social.spol-b .social-baner-tytul::after{content:\"Społeczność\"}" +
    "#section-social.spol-b #social-tabs{gap:2px!important;margin-bottom:12px!important;padding:4px!important;border:0!important;border-radius:16px!important;background:var(--st-karta)!important;overflow:hidden!important}" +
    "#section-social.spol-b #social-tabs button{flex:1 1 auto!important;min-width:44px!important;min-height:44px!important;padding:0 2px!important;border:0!important;border-radius:12px!important;background:transparent!important;color:var(--st-tekst2)!important;font:600 13px/1 'DM Sans',sans-serif!important;letter-spacing:0!important;text-transform:none!important;white-space:nowrap}" +
    "@media (max-width:379px){#section-social.spol-b #social-tabs button{font-size:12px!important}}" +
    "#section-social.spol-b #social-tabs #stab-find{flex:0 0 44px!important;display:flex!important;align-items:center;justify-content:center}" +
    "#section-social.spol-b #stab-find .stab-ikona{display:block!important}" +
    "#section-social.spol-b #stab-find .stab-tekst{display:none!important}" +
    "#section-social.spol-b #friends-badge{position:absolute!important;top:1px!important;right:1px!important;width:auto!important;min-width:16px;height:16px!important;padding:0 4px;border-radius:8px!important;background:var(--st-akcent3)!important;color:var(--st-karta);font:700 10px/16px 'DM Sans',sans-serif!important;text-align:center;box-sizing:border-box;pointer-events:none}" +
    "#section-social.spol-b #social-tabs button[aria-pressed=true]{background:var(--st-karta2)!important;color:var(--st-tekst)!important;box-shadow:inset 0 0 0 1px var(--st-akcent3)}" +
    "#section-social.spol-b #social-tabs button:focus-visible{outline:2px solid var(--st-akcent3);outline-offset:-2px}";
  function styl() {
    if (d.getElementById("spol-nowa-styl")) return;
    var s = d.createElement("style"); s.id = "spol-nowa-styl"; s.textContent = STYL_B.CSS + CSS + CSS_SEKCJA; d.head.appendChild(s);
  }

  /* ── szkielet strony ───────────────────────────────────────────────────────────────────── */
  function zbuduj() {
    var k = stan.korzen, c = stan.czesc = {};
    wyczysc(k);
    if (k.classList) k.classList.add("bmb"); else if ((" " + k.className + " ").indexOf(" bmb ") < 0) k.className = (k.className ? k.className + " " : "") + "bmb";
    c.tlo = el("div", "sp-tlo"); c.tlo.setAttribute("aria-hidden", "true");
    c.wpis = el("section", "bmb-karta sp-wpis-box"); c.wpis.hidden = true; stan.poleKlucz = "";
    c.filtr =el("div", "sp-filtr"); c.filtr.setAttribute("role", "group"); c.filtr.setAttribute("aria-label", "Pokaż");
    c.wszyscy = el("button", "sp-chip", "Wszyscy"); c.obserwowani = el("button", "sp-chip", "Obserwowani");
    [["wszyscy", c.wszyscy], ["obserwowani", c.obserwowani]].forEach(function (p) {
      p[1].setAttribute("type", "button"); p[1].setAttribute("data-zakres", p[0]);
      p[1].addEventListener("click", function () { zmienZakres(p[0]); });
      c.filtr.appendChild(p[1]);
    });
    c.baner = el("div", "sp-baner"); c.baner.hidden = true; c.baner.setAttribute("role", "status");
    c.tydz = el("section", "bmb-karta sp-tydz"); c.tydz.hidden = true;
    c.dla = el("section", "bmb-karta sp-dla"); c.dla.hidden = true;
    c.przypiety = el("section", "sp-przyp"); c.przypiety.hidden = true;
    c.lista = el("div", "sp-lista");
    c.starsze = el("button", "bmb-przycisk sp-starsze", "Pokaż starsze"); c.starsze.setAttribute("type", "button"); c.starsze.hidden = true;
    c.starsze.addEventListener("click", starsze);
    c.koniec = el("div", "sp-koniec"); c.koniec.hidden = true;
    c.koniec.appendChild(obraz(STYL_B.GRAFIKI + "koniec.webp", 96, "bmb-ilu")); c.koniec.appendChild(el("p", null, "To wszystko z ostatniego tygodnia."));
    c.bladStarszych = el("p", "sp-koniec", "Nie udało się wczytać starszych. Spróbuj jeszcze raz."); c.bladStarszych.hidden = true; c.bladStarszych.setAttribute("role", "status");
    [c.tlo, c.wpis, c.filtr, c.baner, c.tydz, c.dla, c.przypiety, c.lista, c.starsze, c.bladStarszych, c.koniec].forEach(function (x) { k.appendChild(x); });
    stan.uiOk = true;
    filtr(); zbudujPole();
  }
  function filtr() {
    stan.czesc.wszyscy.setAttribute("aria-pressed", String(stan.zakres === "wszyscy"));
    stan.czesc.obserwowani.setAttribute("aria-pressed", String(stan.zakres === "obserwowani"));
  }
  function szkielet() {
    var c = stan.czesc, k = el("section", "bmb-karta");
    wyczysc(c.lista); c.baner.hidden = true; c.tydz.hidden = true; c.dla.hidden = true; c.starsze.hidden = true; c.koniec.hidden = true; c.bladStarszych.hidden = true;
    k.appendChild(el("span", "sp-szk")); k.appendChild(el("span", "sp-szk k")); k.appendChild(el("span", "sp-szk")); k.appendChild(el("span", "sp-ukryte", "Wczytuję…"));
    c.lista.appendChild(k);
  }
  function baner(tekst) {
    var b = stan.czesc.baner; wyczysc(b);
    b.appendChild(el("span", null, tekst));
    var p = el("button", "bmb-link", "Spróbuj jeszcze raz"); p.setAttribute("type", "button"); p.addEventListener("click", function () { wczytaj(); });
    b.appendChild(p); b.hidden = false;
  }
  /** Pusty stan albo błąd: ilustracja (gdy podana), zdanie i najwyżej jedna akcja. */
  function komunikat(tekst, zPonowieniem, doZnajdz, grafika) {
    var c = stan.czesc, k = el("section", "bmb-karta sp-pusty"), t = el("div", "sp-t");
    wyczysc(c.lista); c.tydz.hidden = true; c.dla.hidden = true; c.starsze.hidden = true; c.koniec.hidden = true; c.bladStarszych.hidden = true; c.baner.hidden = true;
    if (grafika) k.appendChild(obraz(STYL_B.GRAFIKI + grafika + ".webp", 96, "bmb-ilu"));
    t.appendChild(el("p", "sp-tekst", tekst));
    if (zPonowieniem) { var p = el("button", "bmb-link", "Spróbuj jeszcze raz"); p.setAttribute("type", "button"); p.addEventListener("click", function () { wczytaj(); }); t.appendChild(p); }
    if (doZnajdz) { var z = el("button", "bmb-link", "Znajdź ludzi "); var zi = d.createElement("span"); zi.className = "ik ik-prawo"; zi.setAttribute("aria-hidden", "true"); z.appendChild(zi); z.setAttribute("type", "button"); z.addEventListener("click", function () { if (typeof w.switchSocialTab === "function") w.switchSocialTab("find"); }); t.appendChild(z); }
    k.appendChild(t); c.lista.appendChild(k);
  }

  /* ── pasy pejzażu w nagłówkach dni (S-B5, blizna-442) ──────────────────────────────────────
     Wąski pas zimowego pejzażu (72 px) pod etykietą dnia. Wybór bez żadnego zapytania:
       „Dziś”    = pora dnia teraz: dzień do zmroku, potem noc; śnieg tylko, gdy pogoda jest JUŻ w pamięci strony i mówi o śniegu;
       „Wczoraj” = zmierzch; starsze dni = noc.
     Granica zmroku to kopia tabeli ZMROK z js/dzis-nowy.mjs (stała dla pory roku). Etykieta leży na cieniu od lewej: kontrast z najgorszym
     pikselem każdego pasa co najmniej 4,5:1 (zmierzone 1.12: 5,6:1 przy cieniu .82). Wysokość stała, więc układ nie skacze przy wczytaniu. */
  var PAS_ZMROK = { zima: [16, 7], wiosna: [19, 6], lato: [21, 5], jesien: [18, 6] };
  function pasPoraRoku(t) { var m = t.getMonth(); return m === 11 || m <= 1 ? "zima" : m <= 4 ? "wiosna" : m <= 7 ? "lato" : "jesien"; }
  function pasDnia(kluczGrupy, teraz) {
    var wcz = new Date(teraz.getFullYear(), teraz.getMonth(), teraz.getDate() - 1);
    if (kluczGrupy === kluczDnia(wcz)) return "zmierzch";
    if (kluczGrupy !== kluczDnia(teraz)) return "noc";
    try { var D = w.BM_DZIS; if (D && typeof D.pogodaKadru === "function" && D.pogodaKadru(teraz) === "snieg") return "snieg"; } catch (e) {}
    var z = PAS_ZMROK[pasPoraRoku(teraz)], h = teraz.getHours();
    return h >= z[0] || h < z[1] ? "noc" : "dzien";
  }
  function naglowekDnia(tekst, pas) {
    var h = el("h2", "bmb-etykieta sp-dzien-n"), adres = STYL_B.GRAFIKI + "pas-" + pas, o = obraz(adres + "-390.webp", 390, "sp-pas-o"), c = el("span", "sp-pas-c");
    o.setAttribute("height", "78"); o.setAttribute("srcset", adres + "-390.webp 1x, " + adres + "-780.webp 2x"); c.setAttribute("aria-hidden", "true");
    h.appendChild(o); h.appendChild(c); h.appendChild(el("span", "sp-pas-t", tekst));
    return h;
  }

  /* ── rysowanie ─────────────────────────────────────────────────────────────────────────── */
  function wiersz(e, dzisiaj) {
    var o = opis(e); if (!o) return null;
    if (o.wpis === true) return wierszWpisu(e, dzisiaj);
    var li = el("li", "sp-w"), t = el("div", "sp-t"), g = el("p", "sp-g"), co = el("span", "bmb-rodzaj"), kiedyT;
    /* blizna-447: dwa osobne cele. Osoba (awatar, imię) → profil; reszta karty treningu → szczegół tego treningu. Awatar jest drugim linkiem do tego
       samego profilu, więc czytnik i klawiatura go pomijają (imię wystarcza). */
    var av = awatar(e.id, e.imie, e.awatar);
    if (RE_UUID.test(String(e.id || ""))) { var osoba = el("a", "sp-osoba"); osoba.setAttribute("href", adresProfilu(e.id, e.ja)); osoba.setAttribute("tabindex", "-1"); osoba.setAttribute("aria-hidden", "true"); osoba.appendChild(av); li.appendChild(osoba); }
    else li.appendChild(av);
    g.appendChild(imie(e.id, e.imie, e.ja));
    /* blizna-460: własny wpis (baza: ja = true) ma znaczek „Ty”; czytnik słyszy „to Ty” zaraz po imieniu */
    if (e.ja === true) { li.setAttribute("data-ja", "1"); var ty = el("span", "sp-ty", "Ty"); ty.setAttribute("aria-label", "to Ty"); g.appendChild(d.createTextNode(" ")); g.appendChild(ty); }
    if (o.ikona) co.appendChild(ikona(o.ikona));
    co.appendChild(d.createTextNode(o.tekst));
    g.appendChild(d.createTextNode(" ")); g.appendChild(co); t.appendChild(g);   /* spacja dla czytników ekranu; w układzie flex jej nie widać */
    if (o.odznaki && o.odznaki.length) {
      var rzad = el("div", "sp-odz");
      o.odznaki.slice(0, ODZNAK_W_WIERSZU).forEach(function (id) { var m = obraz(ODZNAKI_MALE + id + ".webp", 36, null, nazwaOdznaki(id)); var n = nazwaOdznaki(id); if (n) m.setAttribute("title", n); rzad.appendChild(m); });
      if (o.ile > Math.min(o.odznaki.length, ODZNAK_W_WIERSZU)) rzad.appendChild(el("span", null, "+" + (o.ile - Math.min(o.odznaki.length, ODZNAK_W_WIERSZU))));
      t.appendChild(rzad);
    }
    kiedyT = dzisiaj ? temu(e.kiedy) : godzina(new Date(czasMs(e.kiedy)));
    var miasto = typeof e.miasto === "string" ? e.miasto.trim().slice(0, 40) : "";
    t.appendChild(el("p", "sp-m", [miasto, kiedyT].filter(Boolean).join(" · ")));
    li.appendChild(t);
    if (e.rodzaj === "trening") {   /* blizna-441: ilustracja rodzaju 44 px przy km (jak kafel Społeczność w Dziś); wariant policzony dla całej listy w rysuj() */
      var adres = STYL_B.ikonaRodzaju(e.typ, e._wariant), ilu = obraz(adres + "-96.webp", 44, "sp-ilu");
      ilu.setAttribute("srcset", adres + "-96.webp 1x, " + adres + "-144.webp 2x");
      var linia = trasaMini(e.ksztalt); if (linia) ilu = linia;   /* blizna-479: przy zgodzie autora linia trasy zamiast ilustracji rodzaju */
      var idTreningu = treningZKlucza(e);
      if (idTreningu) {
        var otw = el("button", "sp-otw"); otw.setAttribute("type", "button");
        otw.setAttribute("aria-label", "Szczegół treningu: " + o.tekst + (o.km ? " " + o.km + " km" : "") + ", " + (e.ja === true ? "Twój trening" : imieTekst(e.imie)));
        otw.appendChild(ilu); li.appendChild(otw);
        li.setAttribute("data-otw", "1");
        otw.addEventListener("click", function (z) { if (z && z.stopPropagation) z.stopPropagation(); otworzTrening(e, idTreningu, otw); });
        li.addEventListener("click", function (z) { if (!wCeluInnym(z && z.target, li)) otworzTrening(e, idTreningu, otw); });
      } else li.appendChild(ilu);
    }
    var prawa = el("div", "sp-r");
    if (o.km) { var p = el("div", "sp-p"); p.appendChild(el("span", "bmb-liczba", o.km)); p.appendChild(el("span", "bmb-jedn", NBSP + "km")); prawa.appendChild(p); }
    var b = brawoPrzycisk(e); if (b) prawa.appendChild(b);
    if (prawa.firstChild) li.appendChild(prawa);
    return li;
  }
  /* ── blizna-479: mała linia trasy na liście ──
     Pole ksztalt z tablicy (migracja 20261246) to PUBLICZNY kształt trasy (rysunek bez współrzędnych, początek i koniec ucięte) i przychodzi tylko
     przy zgodzie autora i jego profilu publicznym. Rysujemy go w miejscu ilustracji rodzaju, w tym samym polu 44 px i w tym samym stylu co
     kafel Społeczność w Dziś (blizna-459). Dekoder jest jeden: window._icuDekodujKsztalt z sb.js. Brak pola, zły napis albo brak dekodera =
     ilustracja jak dotąd, nigdy pusta ramka. SVG budujemy elementami (bez innerHTML: jedyne innerHTML modułu to stałe ikony). */
  function trasaMini(napis) {
    try {
      var dek = w._icuDekodujKsztalt;
      if (typeof napis !== "string" || !napis || napis.length > 4000 || typeof dek !== "function") return null;
      var odc = dek(napis), x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      if (!Array.isArray(odc) || !odc.length) return null;
      odc.forEach(function (s) { s.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }); });
      var rozp = Math.max(x1 - x0, y1 - y0); if (!(rozp > 0 && isFinite(rozp))) return null;
      var bok = rozp * 1.36, lx = (x0 + x1 - bok) / 2, ly = (y0 + y1 - bok) / 2;
      var NS = "http://www.w3.org/2000/svg", svg = d.createElementNS(NS, "svg");
      svg.setAttribute("viewBox", Math.round(lx) + " " + Math.round(ly) + " " + Math.round(bok) + " " + Math.round(bok)); svg.setAttribute("focusable", "false");
      odc.forEach(function (s) { var pl = d.createElementNS(NS, "polyline"); pl.setAttribute("points", s.map(function (p) { return Math.round(p[0]) + "," + Math.round(p[1]); }).join(" ")); svg.appendChild(pl); });
      var sp = el("span", "sp-trasa"); sp.setAttribute("aria-hidden", "true"); sp.appendChild(svg);
      return sp;
    } catch (z) { return null; }
  }
  /** Id wpisu treningu z klucza zdarzenia „t:<uuid>”; null dla innych zdarzeń, złego klucza albo strony bez arkusza szczegółu. */
  function treningZKlucza(e) {
    var k = e && e.rodzaj === "trening" && typeof e.klucz === "string" ? e.klucz : "";
    return k.slice(0, 2) === "t:" && RE_UUID.test(k.slice(2)) && typeof w.bmSzczegolTreningu === "function" ? k.slice(2) : null;
  }
  /** Czy kliknięcie trafiło w inny cel wewnątrz karty (link do profilu, przycisk braw, każdy inny przycisk albo link): wtedy karta nie otwiera szczegółu. */
  function wCeluInnym(cel, li) {
    for (var x = cel; x && x !== li; x = x.parentNode) { var t = String(x.tagName || "").toUpperCase(); if (t === "A" || t === "BUTTON") return true; }
    return false;
  }
  function otworzTrening(e, id, wroc) {
    try { var p = w.bmSzczegolTreningu(id, { imie: e.ja === true ? "Ty" : imieTekst(e.imie), brawa: typeof e.brawa === "number" ? e.brawa : null, wroc: wroc, klucz: e.klucz }); if (p && typeof p.catch === "function") p.catch(function () {}); } catch (z) {}
  }
  /** Kafel tygodnia: tylko z pola tydzien z bazy (liczby całkowite ≥ 0, co najmniej jedna osoba); inaczej schowany. Suma km bez miejsc po przecinku (kmSuma). */
  function rysujTydzien() {
    var c = stan.czesc, t = stan.tydz, liczba = function (x) { var n = Number(x); return isFinite(n) && n >= 0 ? Math.floor(n) : -1; };
    wyczysc(c.tydz);
    var osob = t && typeof t === "object" ? liczba(t.osob) : -1, tren = osob > 0 ? liczba(t.treningow) : -1, odzn = osob > 0 ? liczba(t.odznak) : -1, kmR = osob > 0 ? Number(t.km) : NaN;
    if (!(osob > 0) || tren < 0 || !isFinite(kmR) || kmR < 0) { c.tydz.hidden = true; return; }
    c.tydz.appendChild(el("h2", "bmb-etykieta", stan.zakres === "obserwowani" ? "Obserwowani w tym tygodniu" : "Społeczność w tym tygodniu"));
    var p = el("p", "sp-tydz-km"); p.appendChild(el("span", "bmb-liczba", w.BM_DZIS.kmSuma(kmR))); p.appendChild(el("span", "bmb-jedn", NBSP + "km razem")); c.tydz.appendChild(p);
    var czesci = [osob + " " + odmiana(osob, "osoba", "osoby", "osób"), tren + " " + odmiana(tren, "trening", "treningi", "treningów")];
    if (odzn > 0) czesci.push(odzn + " " + odmiana(odzn, "odznaka", "odznaki", "odznak"));
    c.tydz.appendChild(el("p", "sp-tydz-o", czesci.join(" · ")));
    c.tydz.hidden = false;
  }
  /* ── brawa (S-B3) ─────────────────────────────────────────────────────────────────────── */
  function powiedz(tekst) { try { if (tekst && typeof w.toast === "function") w.toast(tekst); } catch (e) {} }
  /** Przyciski braw: tylko gdy baza oddaje liczbę (pole brawa). blizna-480 (decyzja Filipa 2.12): DŁONIE dają albo cofają brawo, LICZBA to osobny
      przycisk (cel 44 px) i otwiera listę osób (window.bmBrawaOsoby z sb.js, rpc spolecznosc_brawa_osoby). Zero braw = bez liczby. */
  function brawoPrzycisk(e) {
    if (typeof e.brawa !== "number" || !isFinite(e.brawa) || e.brawa < 0) return null;
    var b = el("button", "sp-brawo"), znaczek = el("span", "sp-brawo-c"), dlonie = el("span", "sp-brawo-z"), licznik = el("span", "sp-brawo-n");
    /* Ikona w stylu B (blizna-446): koło 22 px, 44 i 88 px w pliku. Gdy plik nie dojdzie, obraz() go usuwa, a w jego miejsce wraca znak dłoni. */
    var ikona = obraz(STYL_B.GRAFIKI + "brawo-44.webp", 22, "sp-brawo-i");
    ikona.setAttribute("srcset", STYL_B.GRAFIKI + "brawo-44.webp 1x, " + STYL_B.GRAFIKI + "brawo-88.webp 2x");
    ikona.addEventListener("error", function () { dlonie.textContent = "\uD83D\uDC4F"; });
    dlonie.appendChild(ikona);
    var para = el("span", "sp-brawa");
    /* blizna-460: sobie braw się nie daje. Przy własnym wpisie zamiast przełącznika jest znaczek z liczbą braw od innych (zero = nic);
       blizna-480: dotknięcie znaczka pokazuje, kto dał brawa (wcześniej sama liczba, imiona tylko w „Dla Ciebie”). */
    if (e.ja === true) {
      var ileMoich = Math.max(0, Math.floor(Number(e.brawa) || 0)); if (!ileMoich) return null;
      var sam = el("button", "sp-brawo sp-brawo-sam"); sam.setAttribute("type", "button"); sam.setAttribute("aria-label", "Brawa od innych: " + ileMoich + ". Pokaż, kto dał brawa");
      dlonie.setAttribute("aria-hidden", "true"); licznik.textContent = String(ileMoich); licznik.setAttribute("aria-hidden", "true");
      znaczek.appendChild(dlonie); znaczek.appendChild(licznik); sam.appendChild(znaczek);
      sam.addEventListener("click", function () { listaBraw(e, sam); });
      para.appendChild(sam); return para;
    }
    b.setAttribute("type", "button"); dlonie.setAttribute("aria-hidden", "true");
    znaczek.appendChild(dlonie); b.appendChild(znaczek);
    var kto = el("button", "sp-brawo-ile"); kto.setAttribute("type", "button"); kto.appendChild(licznik);
    var ustaw = function () {
      var ile = Math.max(0, Math.floor(Number(e.brawa) || 0)), moje = e.moje === true;
      b.setAttribute("aria-pressed", String(moje)); b.setAttribute("aria-label", (moje ? "Cofnij brawo" : "Daj brawo") + ". Brawa: " + ile);
      licznik.textContent = ile > 0 ? String(ile) : "";
      kto.hidden = !(ile > 0); kto.setAttribute("aria-label", "Kto dał brawa: " + ile);
    };
    ustaw(); b.addEventListener("click", function () { brawo(e, ustaw); });
    kto.addEventListener("click", function () { listaBraw(e, kto); });
    para.appendChild(b); para.appendChild(kto);
    return para;
  }
  /** blizna-480: lista osób, które dały brawa (arkusz z sb.js). Bez funkcji strony albo bez klucza nic się nie dzieje. */
  function listaBraw(e, wroc) {
    try { if (typeof w.bmBrawaOsoby === "function" && typeof e.klucz === "string") { var p = w.bmBrawaOsoby(e.klucz, { wroc: wroc }); if (p && typeof p.catch === "function") p.catch(function () {}); } } catch (z) {}
  }
  /** Przełącza brawo: stan od razu, potem jedno rpc; odpowiedź bazy jest ostateczna, błąd albo odmowa cofa zmianę. */
  function brawo(e, ustaw) {
    if (e._brawoWToku) return Promise.resolve();
    if (offline()) { powiedz("Bez internetu. Brawo nie zostało zapisane."); return Promise.resolve(); }
    var byloMoje = e.moje === true, byloIle = Math.max(0, Math.floor(Number(e.brawa) || 0));
    var cofnij = function (tekst) { e.moje = byloMoje; e.brawa = byloIle; ustaw(); powiedz(tekst); };
    e._brawoWToku = true; e.moje = !byloMoje; e.brawa = Math.max(0, byloIle + (byloMoje ? -1 : 1)); ustaw();
    return Promise.resolve().then(function () { return stan.sb.rpc("spolecznosc_brawo", { p_klucz: e.klucz }); }).then(function (r) {
      e._brawoWToku = false;
      if (r && r.error) {
        var siec = offline() || /fetch|network|Failed to/i.test(String(r.error.message || ""));
        if (!siec) zglos("brawo");
        cofnij(siec ? "Bez internetu. Brawo nie zostało zapisane." : "Nie udało się zapisać brawa."); return;
      }
      var o = r ? r.data : null;
      if (o && typeof o.moje === "boolean" && isFinite(Number(o.ile)) && Number(o.ile) >= 0) { e.moje = o.moje; e.brawa = Math.floor(Number(o.ile)); ustaw(); return; }
      if (o && o.blad === "limit") { cofnij("Za dużo braw naraz. Spróbuj za chwilę."); return; }
      if (o && o.blad === "brak") { cofnij("Tego wpisu nie ma już na tablicy."); return; }
      if (o && (o.blad === "wlasne" || o.blad === "konto")) { cofnij(""); return; }
      zglos("brawo"); cofnij("Nie udało się zapisać brawa.");
    }, function () { e._brawoWToku = false; cofnij("Bez internetu. Brawo nie zostało zapisane."); });
  }
  /** Opis własnego zdarzenia w „Dla Ciebie” (pole co z bazy): „Wybieganie 8,2 km”, „zapis na …”, „… ukończony”, „3 odznaki”. */
  function opisCo(co) {
    if (!co || typeof co !== "object") return "";
    if (co.rodzaj === "wpis") return "wpis";
    if (co.rodzaj === "odznaki") { var n = Math.max(1, Math.floor(Number(co.ile)) || 1); return n === 1 ? "odznaka" : n + " " + odmiana(n, "odznaka", "odznaki", "odznak"); }
    var o = opis({ rodzaj: co.rodzaj, typ: co.typ, km: co.km, bieg: co.bieg });
    return o ? o.tekst + (co.rodzaj === "trening" && o.km ? " " + o.km + NBSP + "km" : "") : "";
  }
  /** Wiersz „Dla Ciebie” z brawami (blizna-482, decyzja Filipa 2.12): JEDEN na zdarzenie — najnowsze imię i „i N innych osób: <za co>”. Baza oddaje
      tylko zdarzenia z NIEPRZECZYTANYM wpisem „brawa” w dzwonku, do 48 h od ostatniego brawa. Cały wiersz to przycisk: dotknięcie oznacza wpis jako
      przeczytany (znika z karty i z licznika dzwonka) i pokazuje listę osób, przy treningu na arkuszu treningu. Tylko autor to dostaje. */
  function wierszBraw(x) {
    var osoby = (Array.isArray(x.osoby) ? x.osoby : []).filter(function (o) { return o && typeof o === "object"; }).slice(0, 1);
    var ile = Math.max(osoby.length, Math.floor(Number(x.ile)) || 0), za = opisCo(x.co);
    if (!osoby.length || !za || typeof x.klucz !== "string" || !x.klucz) return null;
    var li = el("li", "sp-w sp-w-dla"), b = el("button", "sp-dla-b"), t = el("span", "sp-t"), g = el("span", "sp-g"), kolko = el("span", "sp-av sp-av-b", "\uD83D\uDC4F");
    b.setAttribute("type", "button"); kolko.setAttribute("aria-hidden", "true"); b.appendChild(kolko);
    var kto = imieTekst(osoby[0].imie) + (ile > 1 ? " i " + (ile - 1) + " " + odmiana(ile - 1, "inna osoba", "inne osoby", "innych osób") : "");
    g.appendChild(el("span", "sp-kto", kto + ":")); g.appendChild(d.createTextNode(" ")); g.appendChild(el("span", "bmb-rodzaj", za));   /* dwukropek przy imieniu: przy łamaniu wiersza nie zaczyna drugiej linii */
    t.appendChild(g); t.appendChild(el("span", "sp-m", temu(x.kiedy)));
    b.appendChild(t); b.setAttribute("aria-label", kto + ": brawa za " + za + ". Pokaż, kto dał brawa");
    b.addEventListener("click", function () { dotknijBraw(x, b); });
    li.appendChild(b); return li;
  }
  /** Dotknięcie wiersza braw: wpis w dzwonku przeczytany (zapytanie jak w dzwonku, RLS: tylko własne), wiersz znika od razu, potem arkusz. */
  function dotknijBraw(x, wroc) {
    przeczytajBrawa(x.klucz);
    stan.dla = (stan.dla || []).filter(function (y) { return !(y && y.rodzaj === "brawa" && y.klucz === x.klucz); });
    if (stan.dobra[stan.zakres]) zapamietaj();
    rysujDla();
    var id = x.co && x.co.rodzaj === "trening" && x.klucz.slice(0, 2) === "t:" && RE_UUID.test(x.klucz.slice(2)) ? x.klucz.slice(2) : null;
    var lista = function () { if (typeof w.bmBrawaOsoby === "function") return w.bmBrawaOsoby(x.klucz, { wroc: wroc }); };
    try {
      if (id && typeof w.bmSzczegolTreningu === "function") {
        Promise.resolve(w.bmSzczegolTreningu(id, { imie: "Ty", brawa: Math.max(0, Math.floor(Number(x.ile)) || 0), wroc: wroc, klucz: x.klucz })).then(function (ok) { if (ok) return lista(); }).catch(function () {});
      } else Promise.resolve(lista()).catch(function () {});
    } catch (z) {}
  }
  function przeczytajBrawa(klucz) {
    try {
      Promise.resolve(stan.sb.from("notifications").update({ read: true }).eq("type", "brawa").eq("klucz", klucz))
        .then(function () { if (typeof w.checkNotifications === "function") w.checkNotifications(); }, function () {});   /* błąd: wpis wróci przy następnym wczytaniu */
    } catch (z) {}
  }
  function rysujDla() {
    var c = stan.czesc, wazne = (stan.dla || []).filter(function (x) { return x && typeof x === "object" && isFinite(czasMs(x.kiedy)); });
    var lista = wazne.filter(function (x) { return x.rodzaj === "brawa"; }).slice(0, 3).concat(wazne.filter(function (x) { return x.rodzaj !== "brawa"; }).slice(0, 3))
      .sort(function (a, b) { return czasMs(b.kiedy) - czasMs(a.kiedy); });
    wyczysc(c.dla);
    if (!lista.length) { c.dla.hidden = true; return; }
    c.dla.appendChild(el("h2", "bmb-etykieta", "Dla Ciebie"));
    var ul = el("ul", "sp-wiersze");
    lista.forEach(function (x) {
      if (x.rodzaj === "brawa") { var lb = wierszBraw(x); if (lb) ul.appendChild(lb); return; }
      var li = el("li", "sp-w"), t = el("div", "sp-t"), g = el("p", "sp-g");
      li.appendChild(awatar(x.id, x.imie, x.awatar));
      g.appendChild(imie(x.id, x.imie)); g.appendChild(d.createTextNode(" ")); g.appendChild(el("span", "bmb-rodzaj", "obserwuje Cię"));
      t.appendChild(g); t.appendChild(el("p", "sp-m", temu(x.kiedy)));
      li.appendChild(t); ul.appendChild(li);
    });
    if (!ul.firstChild) { wyczysc(c.dla); c.dla.hidden = true; return; }
    c.dla.appendChild(ul); c.dla.hidden = false;
  }
  function rysuj() {
    var c = stan.czesc, grupy = [], ostatnia = null, dzis = kluczDnia(new Date());
    wyczysc(c.lista); c.bladStarszych.hidden = true;
    rysujTydzien(); rysujDla(); rysujPrzypiety(); odswiezLicznikZdjec();
    /* blizna-441: warianty ilustracji dla całej listy w kolejności na ekranie. Klucz jak w kaflu Społeczność w Dziś (osoba + chwila), żeby ten sam
       trening miał tę samą scenę w obu miejscach; zdarzenie inne niż trening przerywa sąsiedztwo. */
    var _ciag = [];
    var _zamknij = function () { var wv = STYL_B.wariantyWpisow(_ciag.map(function (x) { return { id: x.id + "|" + x.kiedy, training_type: x.typ }; })); _ciag.forEach(function (x, i) { x._wariant = wv[i]; }); _ciag = []; };
    stan.zdarzenia.forEach(function (e) { if (e && e.rodzaj === "trening") _ciag.push(e); else _zamknij(); });
    _zamknij();
    stan.zdarzenia.forEach(function (e) {
      var t = new Date(czasMs(e.kiedy)), k = kluczDnia(t);
      if (!ostatnia || ostatnia.k !== k) { ostatnia = { k: k, t: t, wiersze: [] }; grupy.push(ostatnia); }
      var li = wiersz(e, k === dzis); if (li) ostatnia.wiersze.push(li);
    });
    grupy = grupy.filter(function (g) { return g.wiersze.length; });
    if (!grupy.length) {
      if (stan.zakres === "obserwowani") komunikat("Osoby, które obserwujesz, nie mają nic nowego z ostatniego tygodnia.", false, true, "pusty-obserwowani");
      else komunikat("W ostatnim tygodniu nikt z profilem publicznym nie dodał treningu.", false, true, "pusty-treningi");
      rysujTydzien(); rysujDla(); return;
    }
    grupy.forEach(function (g) {
      /* S-B5 (blizna-442): każdy wpis to osobna karta z odstępem; nagłówek dnia stoi nad kartami, poza nimi */
      var k = el("section", "sp-dzien"), ul = el("ul", "sp-wiersze");
      k.appendChild(naglowekDnia(etykietaDnia(g.t), pasDnia(g.k, new Date())));
      g.wiersze.forEach(function (li) { li.className = "sp-w bmb-karta"; ul.appendChild(li); });
      k.appendChild(ul); c.lista.appendChild(k);
    });
    c.starsze.hidden = !stan.dalej; c.koniec.hidden = !!stan.dalej;
  }

  /* ── wpisy (blizna-508, migracje 20261250 i 20261251) ─────────────────────────────────────
     Pole „Wpis” na górze tablicy (uprawnienia z rpc wpisy_uprawnienia; bez moze_tekst jedno spokojne zdanie), karta wpisu (klucz p:<id>) z brawem jak przy
     treningu, menu ⋯ (Zgłoś / Zablokuj u cudzych, Usuń u własnych, każde z potwierdzeniem w karcie). Treść wpisu TYLKO przez textContent; nowe wiersze
     zachowuje CSS (pre-wrap); linków w treści nie klikamy. Zdjęcia (paczka E3, blizna-520): osobny blok „zdjęcia we wpisach” niżej; tu tylko wywołania po nazwie. */
  var WPIS_MAX = 280;
  var BLEDY_WPISU = {
    WPIS_NIEZALOGOWANY: "Zaloguj się ponownie, żeby dodać wpis.",
    WPIS_BRAK_KONTA: "Nie znaleźliśmy Twojego konta zawodnika.",
    WPIS_TRESC_PUSTA: "Wpis jest pusty. Napisz kilka słów.",
    WPIS_TRESC_ZA_DLUGA: "Wpis jest za długi. Mieści się 280 znaków.",
    WPIS_ZA_MALO_TRENINGOW: "Wpisy odblokują się po Twoim pierwszym treningu.",
    WPIS_LIMIT_DOBOWY: "Na dziś to już 10 wpisów. Wróć jutro."
  };
  var BLEDY_ZGLOSZENIA = {
    ZGLOSZENIE_BRAK_KONTA: "Nie znaleźliśmy Twojego konta zawodnika.",
    ZGLOSZENIE_ZA_MALO_TRENINGOW: "Zgłaszanie wpisów odblokuje się po Twoim pierwszym treningu.",
    ZGLOSZENIE_NIE_ISTNIEJE: "Tego wpisu nie ma już na tablicy.",
    ZGLOSZENIE_WLASNY_WPIS: "Własnych wpisów nie zgłaszasz. Możesz je usunąć.",
    ZGLOSZENIE_JUZ_ISTNIEJE: "Ten wpis już został przez Ciebie zgłoszony."
  };
  var POWODY = [["spam", "Spam albo reklama"], ["obraza", "Obraza albo agresja"], ["nieodpowiednie", "Nieodpowiednia treść"], ["prywatnosc", "Ujawnia prywatne dane"], ["inne", "Inny powód"]];
  function kodBledu(r) { var m = r && r.error ? String(r.error.message || "") : "", x = /[A-Z]{3,}(?:_[A-Z]+)+/.exec(m); return x ? x[0] : ""; }
  function bezSieci(r) { return offline() || /fetch|network|Failed to/i.test(String(r && r.error ? r.error.message || "" : "")); }
  function dlugosc(s) { return Array.from ? Array.from(String(s)).length : String(s).length; }
  function przytnij(s) { var a = Array.from ? Array.from(String(s)) : String(s).split(""); return a.length > WPIS_MAX ? a.slice(0, WPIS_MAX).join("") : String(s); }
  function idWpisu(e) { var k = e && typeof e.klucz === "string" ? e.klucz : ""; return k.slice(0, 2) === "p:" && RE_UUID.test(k.slice(2)) ? k.slice(2) : null; }

  /** Pole „Wpis” na górze tablicy. Przebudowa tylko przy zmianie uprawnień, żeby odświeżenie listy nie kasowało pisanego tekstu. */
  function zbudujPole() {
    var s = stan.czesc && stan.czesc.wpis, u = stan.upr; if (!s) return;
    var klucz = !u ? "brak" : u.moze_tekst !== true ? "nie" : stan.prywatny === true ? "prywatny" : "tak" + (zdjeciaDostepne() ? (u.moze_zdjecie === true ? "+z" : "+zn") : "");
    if (klucz === stan.poleKlucz) return;
    stan.poleKlucz = klucz; wyczysc(s); stan.czesc.zdj = null; stan.poleWpisu = null;
    if (klucz === "brak") { s.hidden = true; return; }
    s.hidden = false;
    if (klucz.slice(0, 3) !== "tak") s.appendChild(el("h2", "bmb-etykieta", "Wpis"));
    if (klucz === "nie") { s.appendChild(el("p", "sp-tekst", "Wpisy odblokują się po Twoim pierwszym treningu.")); return; }
    if (klucz === "prywatny") {   /* blizna-509: wpis konta prywatnego zapisałby się, ale tablica pokazuje tylko profile publiczne */
      s.appendChild(el("p", "sp-tekst", "Żeby pisać wpisy, ustaw profil jako publiczny."));
      var ust = el("button", "bmb-przycisk sp-wpis-ust", "Ustawienia profilu"); ust.setAttribute("type", "button");
      ust.addEventListener("click", function () { try { w.location.href = "profil.html?open=prywatnosc"; } catch (e) {} });
      s.appendChild(ust); return;
    }
    var pole = el("textarea", "sp-wpis-pole"), pasek = el("div", "sp-wpis-pasek"), licznik = el("span", "sp-wpis-licznik", "0/" + WPIS_MAX), wyslij = el("button", "bmb-przycisk sp-wpis-wyslij", "Opublikuj");
    pole.setAttribute("rows", "3"); pole.setAttribute("aria-label", "Treść wpisu"); pole.setAttribute("placeholder", "Napisz kilka słów do społeczności");
    pole.value = stan.szkicWpisu || "";   /* blizna-520: szkic przeżywa przebudowę pola (zmiana uprawnień) */
    wyslij.setAttribute("type", "button"); wyslij.disabled = true;
    var ustaw = function () {
      var n = dlugosc(pole.value.trim());
      licznik.textContent = n + "/" + WPIS_MAX; if (n > WPIS_MAX) licznik.setAttribute("data-za", "1"); else licznik.removeAttribute("data-za");
      wyslij.disabled = !(n > 0 && n <= WPIS_MAX) || !!pole._wToku;
    };
    pole.addEventListener("input", function () { if (dlugosc(pole.value) > WPIS_MAX) pole.value = przytnij(pole.value); stan.szkicWpisu = pole.value; ustaw(); });
    stan.poleWpisu = { pole: pole, wyslij: wyslij, ustaw: ustaw };
    wyslij.addEventListener("click", function () { opublikuj(pole, wyslij, ustaw); });
    pasek.appendChild(licznik); pasek.appendChild(wyslij);
    /* blizna-511: pole zwinięte do jednej linii (awatar autora + podpowiedź); dotknięcie rozwija i daje fokus, Escape albo dotknięcie poza polem zwija, gdy pole jest puste */
    var zwin = el("button", "sp-wpis-zwin"), rozw = el("div", "sp-wpis-rozw");
    zwin.setAttribute("type", "button"); zwin.setAttribute("aria-expanded", "false"); zwin.setAttribute("aria-label", "Napisz wpis");
    zwin.appendChild(stan.ja ? awatar(stan.ja.id, stan.ja.imie, stan.ja.awatar) : awatar("", "", null)); zwin.appendChild(el("span", null, "Napisz coś do społeczności…"));
    rozw.hidden = true; rozw.appendChild(pole); var zbox = poleZdjecia(); if (zbox) rozw.appendChild(zbox); rozw.appendChild(pasek);
    var rozwin = function () { zwin.hidden = true; zwin.setAttribute("aria-expanded", "true"); rozw.hidden = false; if (typeof pole.focus === "function") pole.focus(); };
    var zwinPole = function () { if (pole.value.trim() !== "" || pole._wToku || stan.zdjecie || stan.zdjPotw || stan.zdjPrzygotowanie) return; rozw.hidden = true; zwin.hidden = false; zwin.setAttribute("aria-expanded", "false"); };
    pole._zwin = zwinPole;
    zwin.addEventListener("click", rozwin);
    pole.addEventListener("keydown", function (ev) { if (ev && ev.key === "Escape") zwinPole(); });
    if (stan.poza && typeof d.removeEventListener === "function") d.removeEventListener("click", stan.poza);
    stan.poza = function (ev) { if (ev && ev.target && ev.target.isConnected !== false && typeof s.contains === "function" && !s.contains(ev.target)) zwinPole(); };   /* blizna-527: element odpięty przez przerysowanie pola (Dodaj zdjęcie, Rozumiem, Anuluj) to nie dotknięcie poza polem */
    if (typeof d.addEventListener === "function") d.addEventListener("click", stan.poza);
    s.appendChild(zwin); s.appendChild(rozw);
    if (pole.value.trim() !== "" || stan.zdjecie) { zwin.hidden = true; zwin.setAttribute("aria-expanded", "true"); rozw.hidden = false; }
    ustaw();
  }
  function uprawnienia() {
    if (offline()) return Promise.resolve();
    var wiersz = czytajWiersz().then(function (a) { stan.prywatny = !!a && a.is_public === false; }, function () { stan.prywatny = false; });   /* błąd odczytu = pole widoczne jak dotąd */
    return Promise.resolve().then(function () { return stan.sb.rpc("wpisy_uprawnienia"); }).then(function (r) {
      stan.upr = r && !r.error && r.data && typeof r.data === "object" ? r.data : null;
      return wiersz.then(function () { zbudujPole(); if (String(stan.poleKlucz).slice(0, 3) === "tak") odswiezLimity(); });
    }, function () {});
  }
  /** Własny wiersz konta (jedno zapytanie, za każdym razem świeże): id, imię, miasto i is_public. Przy okazji odświeża stan.ja. */
  function czytajWiersz() {
    return Promise.resolve().then(function () { return stan.sb.auth.getUser(); }).then(function (r) {
      var uid = r && r.data && r.data.user ? r.data.user.id : null; if (!uid) return null;
      return stan.sb.from("athletes").select("id, full_name, city, is_public").eq("user_id", uid).order("created_at", { ascending: true }).limit(1);
    }).then(function (r) {
      var a = r && Array.isArray(r.data) ? r.data[0] : null; if (!a || !RE_UUID.test(String(a.id || ""))) return null;
      stan.ja = { id: a.id, imie: String(a.full_name || "").trim().split(/\s+/)[0], miasto: typeof a.city === "string" ? a.city : null, awatar: null };
      return a;
    });
  }
  /** Autor własnego wpisu (id i imię) do karty wstawianej od razu: z własnego zdarzenia na tablicy, inaczej z własnego wiersza konta. */
  function ktoJa() {
    if (stan.ja) return Promise.resolve(stan.ja);
    var z = stan.zdarzenia.filter(function (e) { return e && e.ja === true && RE_UUID.test(String(e.id || "")); })[0];
    if (z) { stan.ja = { id: z.id, imie: z.imie, miasto: z.miasto, awatar: z.awatar }; return Promise.resolve(stan.ja); }
    return czytajWiersz().then(function () { return stan.ja; }, function () { return null; });
  }
  function opublikuj(pole, wyslij, ustaw, bezZdjecia) {
    var tresc = pole.value.trim();
    if (!tresc || dlugosc(tresc) > WPIS_MAX || pole._wToku) return Promise.resolve();
    if (stan.zdjecie && zdjeciaDostepne() && bezZdjecia !== true) return opublikujZeZdjeciem(pole, wyslij, ustaw, tresc);
    if (offline()) { powiedz("Bez internetu. Wpis nie został opublikowany."); return Promise.resolve(); }
    pole._wToku = true; wyslij.disabled = true; wyslij.textContent = "Publikuję…";
    var koniec = function () { pole._wToku = false; wyslij.textContent = "Opublikuj"; ustaw(); rysujPoleZdjecia(); };
    return Promise.resolve().then(function () { return stan.sb.rpc("wpis_dodaj", { p_tresc: tresc }); }).then(function (r) {
      if (r && r.error) {
        var kod = kodBledu(r); koniec();
        powiedz(BLEDY_WPISU[kod] || (bezSieci(r) ? "Bez internetu. Wpis nie został opublikowany." : "Nie udało się opublikować wpisu."));
        if (kod === "WPIS_ZA_MALO_TRENINGOW") { stan.upr = { moze_tekst: false, moderator: jestModeratorem() }; zbudujPole(); }
        return;
      }
      var id = r ? r.data : null;
      if (typeof id !== "string" || !RE_UUID.test(id)) { koniec(); powiedz("Nie udało się opublikować wpisu."); return; }
      pole.value = ""; stan.szkicWpisu = ""; usunZdjecie(); koniec(); if (typeof pole._zwin === "function") pole._zwin();
      if (stan.zakres !== "wszyscy") { powiedz("Wpis opublikowany. Zobaczysz go w widoku Wszyscy."); return; }
      return ktoJa().then(function (ja) {
        if (!ja) { powiedz("Wpis opublikowany."); return wczytaj(); }
        var e = { rodzaj: "wpis", klucz: "p:" + id.toLowerCase(), id: ja.id, imie: ja.imie, miasto: ja.miasto || null, awatar: ja.awatar || null,
          kiedy: new Date().toISOString(), brawa: 0, moje: false, ja: true, tresc: tresc };
        stan.zdarzenia = [e].concat(stan.zdarzenia.filter(function (x) { return !(x && x.klucz === e.klucz); }));
        zapamietaj(); rysuj(); powiedz("Wpis opublikowany.");
      });
    }, function () { koniec(); powiedz("Bez internetu. Wpis nie został opublikowany."); });
  }

  /* ── komentarze pod wpisami (blizna-515, migracja 20261253) ───────────────────────────────
     Pod treścią wpisu przycisk „Komentarze (N)” albo „Skomentuj” (N z pola komentarze); dotknięcie rozwija sekcję pod kartą: lista (po 20, najnowsze na dole, „Pokaż starsze”
     u góry) i pole jednowierszowe rozwijane do textarea (280 znaków, licznik, „Wyślij”). Rpc: wpis_komentarze, wpis_komentarz_dodaj, wpis_komentarz_usun, wpis_komentarz_zglos,
     wpis_szczegol (wejście z powiadomienia i z pusha: ?tab=social&wpis=<uuid>). Treść komentarzy TYLKO przez textContent; nowe wiersze zachowuje CSS; linków nie klikamy. */
  var KOM_NA_STRONE = 20;
  var BLEDY_KOM = {
    KOMENTARZ_NIEZALOGOWANY: "Zaloguj się ponownie, żeby dodać komentarz.",
    KOMENTARZ_BRAK_KONTA: "Nie znaleźliśmy Twojego konta zawodnika.",
    KOMENTARZ_TRESC_PUSTA: "Komentarz jest pusty. Napisz kilka słów.",
    KOMENTARZ_TRESC_ZA_DLUGA: "Komentarz jest za długi. Mieści się 280 znaków.",
    KOMENTARZ_ZA_MALO_TRENINGOW: "Wpisy odblokują się po Twoim pierwszym treningu.",
    KOMENTARZ_WPIS_NIE_ISTNIEJE: "Tego wpisu już nie ma albo jest niedostępny.",
    KOMENTARZ_LIMIT_DOBOWY: "Na dziś to już 30 komentarzy. Wróć jutro."
  };
  var NAPIS_MODERACJI = "Usuń (moderacja)", USUNIETO_MODERACJA = "Usunięto (moderacja).", POWOD_MAX = 200,
    POWOD_ZA_DLUGI = "Powód może mieć najwyżej 200 znaków. Nic nie zostało usunięte.";
  var BLEDY_USUN_KOM = {
    KOMENTARZ_USUN_BRAK_KONTA: "Nie znaleźliśmy Twojego konta zawodnika.",
    KOMENTARZ_USUN_BRAK: "Tego komentarza nie ma już pod wpisem.",
    MODERACJA_POWOD_ZA_DLUGI: POWOD_ZA_DLUGI
  };
  var BLEDY_ZGLOSZENIA_KOM = {
    ZGLOSZENIE_KOMENTARZA_BRAK_KONTA: "Nie znaleźliśmy Twojego konta zawodnika.",
    ZGLOSZENIE_KOMENTARZA_POWOD: "Nie udało się wysłać zgłoszenia.",
    ZGLOSZENIE_KOMENTARZA_ZA_MALO_TRENINGOW: "Zgłaszanie komentarzy odblokuje się po Twoim pierwszym treningu.",
    ZGLOSZENIE_KOMENTARZA_NIE_ISTNIEJE: "Tego komentarza nie ma już pod wpisem.",
    ZGLOSZENIE_KOMENTARZA_WLASNY: "Własnych komentarzy nie zgłaszasz. Możesz je usunąć.",
    ZGLOSZENIE_KOMENTARZA_JUZ_ISTNIEJE: "Ten komentarz już został przez Ciebie zgłoszony."
  };
  var BRAK_WPISU = "Tego wpisu już nie ma albo jest niedostępny.";
  function stanKom(id) { return stan.kom[id] || (stan.kom[id] = { otwarte: false, lista: [], dalej: null, wczytano: false, wToku: false, starszeWToku: false, blad: "", szkic: "", pole: false, wysylka: false, e: null, sekcja: null, listaEl: null, poleEl: null, przycisk: null, li: null, ustawPole: null }); }
  function liczbaKom(e) { var n = Math.floor(Number(e && e.komentarze)); return isFinite(n) && n > 0 ? n : 0; }
  function napisKom(e) { var n = liczbaKom(e); return n > 0 ? "Komentarze (" + n + ")" : "Skomentuj"; }
  function poprawnyKom(c) { return !!c && typeof c === "object" && RE_UUID.test(String(c.id || "")) && typeof c.tresc === "string" && isFinite(czasMs(c.kiedy)); }
  function przewin(x, blok) { try { if (x && typeof x.scrollIntoView === "function") x.scrollIntoView({ block: blok || "start", behavior: "smooth" }); } catch (z) {} }
  function odswiezPrzyciskKom(e, sk) { if (sk && sk.przycisk) sk.przycisk.textContent = napisKom(e); }

  /** Jeden komentarz: awatar, imię (link do profilu), czas, treść; menu ⋯ (cudzy: Zgłoś i Zablokuj, własny: Usuń, autor wpisu: Usuń przy każdym). */
  function wierszKom(e, sk, c) {
    var r = el("div", "sp-kom-w"), t = el("div", "sp-t"), g = el("p", "sp-g"), a = c.autor && typeof c.autor === "object" ? c.autor : {}, av = awatar(a.id, a.imie, a.awatar);
    r.setAttribute("data-komentarz", String(c.id));
    if (RE_UUID.test(String(a.id || ""))) { var osoba = el("a", "sp-osoba"); osoba.setAttribute("href", adresProfilu(a.id, c.ja)); osoba.setAttribute("tabindex", "-1"); osoba.setAttribute("aria-hidden", "true"); osoba.appendChild(av); r.appendChild(osoba); }
    else r.appendChild(av);
    g.appendChild(imie(a.id, a.imie, c.ja));
    if (c.ja === true) { var ty = el("span", "sp-ty", "Ty"); ty.setAttribute("aria-label", "to Ty"); g.appendChild(d.createTextNode(" ")); g.appendChild(ty); }
    t.appendChild(g);
    t.appendChild(el("p", "sp-m", [temu(c.kiedy), c.ukryty === true ? "ukryty przez moderację" : ""].filter(Boolean).join(" · ")));
    t.appendChild(el("p", "sp-kom-tresc", c.tresc));
    r.appendChild(t);
    var mozeZglosic = c.ja !== true, mozeUsunac = c.ja === true || c.moge_usunac === true;
    if (mozeZglosic || mozeUsunac) {
      var menu = el("button", "sp-menu", "⋯"); menu.setAttribute("type", "button"); menu.setAttribute("aria-label", "Więcej o komentarzu"); menu.setAttribute("aria-haspopup", "true"); menu.setAttribute("aria-expanded", "false");
      menu.addEventListener("click", function () { przelaczMenuKom(e, sk, c, t, menu, mozeZglosic, mozeUsunac); });
      r.appendChild(menu);
    }
    return r;
  }
  function przelaczMenuKom(e, sk, c, t, menu, mozeZglosic, mozeUsunac) {
    if (t.querySelector(".sp-wpis-panel")) { zamknijPanel(t, menu); return; }
    var p = el("div", "sp-wpis-panel"); p.setAttribute("role", "group"); menu.setAttribute("aria-expanded", "true");
    var anuluj = function () { zamknijPanel(t, menu); }, a = c.autor || {};
    var pokaz = function (zdanie, przyciski) { wyczysc(p); p.appendChild(el("p", null, zdanie)); przyciski.forEach(function (x) { p.appendChild(x); }); p.appendChild(przycisk("Anuluj", false, anuluj)); };
    if (mozeZglosic) {
      p.appendChild(przycisk("Zgłoś komentarz", false, function () {
        pokaz("Zgłosić ten komentarz? Wybierz powód. Trzy zgłoszenia ukrywają komentarz do sprawdzenia.", POWODY.map(function (x) { return przycisk(x[1], false, function () { zglosKom(e, sk, c, x[0]); }); }));
      }));
      if (RE_UUID.test(String(a.id || ""))) p.appendChild(przycisk("Zablokuj " + imieTekst(a.imie), true, function () {
        pokaz("Zablokować: " + imieTekst(a.imie) + "? Wpisy i treningi tej osoby znikną z Twojej tablicy, a Twoje z jej tablicy. Odblokujesz ją w Ustawieniach profilu.", [przycisk("Tak, zablokuj", true, function () { zablokuj({ id: a.id, imie: a.imie }); })]);
      }));
    }
    if (mozeUsunac) p.appendChild(przycisk("Usuń komentarz", true, function () { pokaz("Usunąć ten komentarz? Zniknie na stałe i nie da się go przywrócić.", [przycisk("Tak, usuń", true, function () { usunKom(e, sk, c); })]); }));
    else if (c.ja !== true && jestModeratorem()) p.appendChild(przycisk(NAPIS_MODERACJI, true, function () { kartaModeracji(p, "Usunąć ten komentarz jako moderator? Zniknie na stałe dla wszystkich.", anuluj, function (powod) { usunKom(e, sk, c, powod); }); }));
    p.appendChild(przycisk("Anuluj", false, anuluj));
    t.appendChild(p);
  }
  function rysujListeKom(e, sk) {
    var L = sk.listaEl; if (!L) return; wyczysc(L);
    if (sk.dalej) {
      var st = el("button", "bmb-link sp-kom-starsze", sk.starszeWToku ? "Wczytuję…" : "Pokaż starsze komentarze"); st.setAttribute("type", "button"); st.disabled = !!sk.starszeWToku;
      st.addEventListener("click", function () { wczytajKom(e, sk, true); }); L.appendChild(st);
    }
    sk.lista.forEach(function (c) { L.appendChild(wierszKom(e, sk, c)); });
    if (sk.wToku && !sk.wczytano) L.appendChild(el("p", "sp-kom-info", "Wczytuję…"));
    else if (sk.blad) {
      var p = el("p", "sp-kom-info", sk.blad); p.setAttribute("role", "status"); L.appendChild(p);
      if (!sk.nieMa) { var ponow = el("button", "bmb-link", "Spróbuj jeszcze raz"); ponow.setAttribute("type", "button"); ponow.addEventListener("click", function () { wczytajKom(e, sk, false); }); L.appendChild(ponow); }
    } else if (sk.wczytano && !sk.lista.length) L.appendChild(el("p", "sp-kom-info", "Nikt jeszcze nie skomentował."));
  }
  /** Pole pod listą: bez moze_tekst zdanie jak przy polu „Wpis”, z prawem jedna linia z awatarem, po dotknięciu textarea z licznikiem i „Wyślij”; bez znanych uprawnień nic (serwer i tak pilnuje). */
  function rysujPoleKom(e, sk) {
    var P = sk.poleEl; if (!P) return; wyczysc(P); sk.ustawPole = null;
    var u = stan.upr; if (!u || typeof u !== "object") return;
    if (u.moze_tekst !== true) { P.appendChild(el("p", "sp-tekst", "Wpisy odblokują się po Twoim pierwszym treningu.")); return; }
    if (!sk.pole && sk.szkic === "") {
      var z = el("button", "sp-wpis-zwin sp-kom-zwin"); z.setAttribute("type", "button"); z.setAttribute("aria-label", "Napisz komentarz");
      z.appendChild(stan.ja ? awatar(stan.ja.id, stan.ja.imie, stan.ja.awatar) : awatar("", "", null)); z.appendChild(el("span", null, "Napisz komentarz…"));
      z.addEventListener("click", function () { sk.pole = true; rysujPoleKom(e, sk); var tx = P.querySelector(".sp-wpis-pole"); if (tx && typeof tx.focus === "function") tx.focus(); });
      P.appendChild(z); return;
    }
    var pole = el("textarea", "sp-wpis-pole sp-kom-pole"), pasek = el("div", "sp-wpis-pasek"), licznik = el("span", "sp-wpis-licznik", "0/" + WPIS_MAX), wyslij = el("button", "bmb-przycisk sp-wpis-wyslij", "Wyślij");
    pole.setAttribute("rows", "2"); pole.setAttribute("aria-label", "Treść komentarza"); pole.setAttribute("placeholder", "Napisz komentarz"); pole.value = sk.szkic;
    wyslij.setAttribute("type", "button");
    var ustaw = function () {
      var n = dlugosc(pole.value.trim());
      licznik.textContent = n + "/" + WPIS_MAX; if (n > WPIS_MAX) licznik.setAttribute("data-za", "1"); else licznik.removeAttribute("data-za");
      wyslij.disabled = !(n > 0 && n <= WPIS_MAX) || !!sk.wysylka; wyslij.textContent = sk.wysylka ? "Wysyłam…" : "Wyślij";
    };
    sk.ustawPole = ustaw;
    pole.addEventListener("input", function () { if (dlugosc(pole.value) > WPIS_MAX) pole.value = przytnij(pole.value); sk.szkic = pole.value; ustaw(); });
    pole.addEventListener("keydown", function (ev) { if (ev && ev.key === "Escape" && pole.value.trim() === "" && !sk.wysylka) { sk.pole = false; sk.szkic = ""; rysujPoleKom(e, sk); } });
    wyslij.addEventListener("click", function () { wyslijKom(e, sk); });
    pasek.appendChild(licznik); pasek.appendChild(wyslij); P.appendChild(pole); P.appendChild(pasek); ustaw();
  }
  function rysujKom(e, sk) {
    var S = sk.sekcja; if (!S) return; S.hidden = !sk.otwarte;
    if (sk.przycisk) sk.przycisk.setAttribute("aria-expanded", String(!!sk.otwarte));
    if (!sk.otwarte) return;
    rysujListeKom(e, sk); rysujPoleKom(e, sk);
  }
  function odswiezPolaKom() { Object.keys(stan.kom).forEach(function (id) { var sk = stan.kom[id]; if (sk.otwarte && sk.e) rysujPoleKom(sk.e, sk); }); }
  function przelaczKom(e, sk) {
    sk.otwarte = !sk.otwarte; rysujKom(e, sk);
    if (sk.otwarte && !sk.wczytano && !sk.wToku) return wczytajKom(e, sk, false);
    return Promise.resolve();
  }
  function wczytajKom(e, sk, starsze) {
    var id = idWpisu(e); if (!id || sk.wToku || sk.starszeWToku) return Promise.resolve();
    if (offline()) { sk.blad = "Bez internetu. Komentarze wczytają się, gdy wróci sieć."; rysujListeKom(e, sk); return Promise.resolve(); }
    var arg = { p_wpis_id: id, p_limit: KOM_NA_STRONE }; if (starsze && sk.dalej) arg.p_przed = sk.dalej;
    sk.blad = ""; if (starsze) sk.starszeWToku = true; else sk.wToku = true; rysujListeKom(e, sk);
    var koniec = function () { sk.wToku = false; sk.starszeWToku = false; rysujListeKom(e, sk); };
    return Promise.resolve().then(function () { return stan.sb.rpc("wpis_komentarze", arg); }).then(function (r) {
      if (r && r.error) { sk.blad = bezSieci(r) ? "Bez internetu. Komentarze wczytają się, gdy wróci sieć." : "Nie udało się wczytać komentarzy."; koniec(); return; }
      var o = r ? r.data : null;
      if (!o || !Array.isArray(o.komentarze)) { sk.lista = []; sk.dalej = null; sk.wczytano = true; sk.nieMa = true; sk.blad = BRAK_WPISU; koniec(); return; }
      var nowe = o.komentarze.filter(poprawnyKom);
      if (starsze) { var znane = {}; sk.lista.forEach(function (c) { znane[c.id] = 1; }); sk.lista = nowe.filter(function (c) { return !znane[c.id]; }).concat(sk.lista); } else sk.lista = nowe;
      sk.dalej = typeof o.dalej === "string" && isFinite(Date.parse(o.dalej)) ? o.dalej : null; sk.wczytano = true; sk.nieMa = false; koniec();
    }, function () { sk.blad = "Bez internetu. Komentarze wczytają się, gdy wróci sieć."; koniec(); });
  }
  function wyslijKom(e, sk) {
    var id = idWpisu(e), tresc = String(sk.szkic || "").trim();
    if (!id || sk.wysylka || !tresc || dlugosc(tresc) > WPIS_MAX) return Promise.resolve();
    if (offline()) { powiedz("Bez internetu. Komentarz nie został wysłany."); return Promise.resolve(); }
    sk.wysylka = true; if (sk.ustawPole) sk.ustawPole();
    var koniec = function () { sk.wysylka = false; if (sk.ustawPole) sk.ustawPole(); };
    return Promise.resolve().then(function () { return stan.sb.rpc("wpis_komentarz_dodaj", { p_wpis_id: id, p_tresc: tresc }); }).then(function (r) {
      if (r && r.error) {
        var kod = kodBledu(r); koniec();
        powiedz(BLEDY_KOM[kod] || (bezSieci(r) ? "Bez internetu. Komentarz nie został wysłany." : "Nie udało się wysłać komentarza."));
        if (kod === "KOMENTARZ_ZA_MALO_TRENINGOW") { stan.upr = { moze_tekst: false, moderator: jestModeratorem() }; odswiezPolaKom(); }
        if (kod === "KOMENTARZ_WPIS_NIE_ISTNIEJE") zdejmijWpis(e);
        return;
      }
      var nid = r ? r.data : null;
      if (typeof nid !== "string" || !RE_UUID.test(nid)) { koniec(); powiedz("Nie udało się wysłać komentarza."); return; }
      sk.wysylka = false; sk.szkic = ""; sk.pole = false;
      return ktoJa().then(function (ja) {
        e.komentarze = liczbaKom(e) + 1; odswiezPrzyciskKom(e, sk);
        if (!ja || !sk.wczytano) { sk.wczytano = false; rysujPoleKom(e, sk); return wczytajKom(e, sk, false); }
        sk.lista = sk.lista.concat([{ id: nid, autor: { id: ja.id, imie: ja.imie, awatar: ja.awatar || null }, tresc: tresc, kiedy: new Date().toISOString(), ja: true, moje: true, moge_usunac: true, ukryty: false }]);
        rysujListeKom(e, sk); rysujPoleKom(e, sk);
        przewin(sk.listaEl && sk.listaEl.lastChild, "end");
      });
    }, function () { koniec(); powiedz("Bez internetu. Komentarz nie został wysłany."); });
  }
  function zdejmijKom(e, sk, c) {
    sk.lista = sk.lista.filter(function (x) { return x.id !== c.id; }); e.komentarze = Math.max(0, liczbaKom(e) - 1);
    odswiezPrzyciskKom(e, sk); rysujListeKom(e, sk);
  }
  function usunKom(e, sk, c, powod) {
    if (offline()) { powiedz("Bez internetu. Komentarz nie został usunięty."); return Promise.resolve(); }
    var arg = { p_komentarz_id: c.id }; if (powod) arg.p_powod = powod;
    return Promise.resolve().then(function () { return stan.sb.rpc("wpis_komentarz_usun", arg); }).then(function (r) {
      if (r && r.error) {
        var kod = kodBledu(r);
        if (kod === "KOMENTARZ_USUN_BRAK") zdejmijKom(e, sk, c);
        powiedz(BLEDY_USUN_KOM[kod] || (bezSieci(r) ? "Bez internetu. Komentarz nie został usunięty." : "Nie udało się usunąć komentarza.")); return;
      }
      zdejmijKom(e, sk, c); powiedz(r && r.data && r.data.moderacja === true ? USUNIETO_MODERACJA : "Komentarz usunięty.");
    }, function () { powiedz("Bez internetu. Komentarz nie został usunięty."); });
  }
  function zglosKom(e, sk, c, powod) {
    if (offline()) { powiedz("Bez internetu. Zgłoszenie nie zostało wysłane."); return Promise.resolve(); }
    return Promise.resolve().then(function () { return stan.sb.rpc("wpis_komentarz_zglos", { p_komentarz_id: c.id, p_powod: powod }); }).then(function (r) {
      if (r && r.error) {
        var kod = kodBledu(r);
        if (kod === "ZGLOSZENIE_KOMENTARZA_NIE_ISTNIEJE") zdejmijKom(e, sk, c);
        powiedz(BLEDY_ZGLOSZENIA_KOM[kod] || (bezSieci(r) ? "Bez internetu. Zgłoszenie nie zostało wysłane." : "Nie udało się wysłać zgłoszenia.")); return;
      }
      var o = r ? r.data : null;
      if (o && o.ukryty === true) zdejmijKom(e, sk, c); else rysujListeKom(e, sk);
      powiedz("Dziękujemy. Zgłoszenie przyjęte.");
    }, function () { powiedz("Bez internetu. Zgłoszenie nie zostało wysłane."); });
  }
  /** Zablokowana osoba znika też z otwartych list komentarzy, a liczniki na kartach spadają o tyle, ile zniknęło. */
  function usunKomAutora(kto) {
    Object.keys(stan.kom).forEach(function (id) {
      var sk = stan.kom[id], przed = sk.lista.length;
      sk.lista = sk.lista.filter(function (c) { return !(c && c.autor && c.autor.id === kto); });
      if (sk.e && przed !== sk.lista.length) sk.e.komentarze = Math.max(0, liczbaKom(sk.e) - (przed - sk.lista.length));
    });
    if (stan.przypiety && stan.przypiety.id === kto) stan.przypiety = null;
  }

  /* ── wejście z powiadomienia i z pusha: zawodnik.html?tab=social&wpis=<uuid> ─────────────────
     Zły format uuid = parametr ignorowany. Wpis na liście: przewinięcie do niego i rozwinięcie komentarzy; poza listą: wpis_szczegol i karta u góry z paskiem „Wpis z powiadomienia”;
     brak albo błąd: jedno zdanie. Raz na wejście. */
  function idZAdresu() { var m = /[?&]wpis=([^&#]*)/.exec(String(w.location && w.location.search || "")), v = m ? m[1] : ""; return RE_UUID.test(v) ? v.toLowerCase() : null; }
  function rysujPrzypiety() {
    var P = stan.czesc && stan.czesc.przypiety; if (!P) return; wyczysc(P);
    var e = stan.przypiety, brak = stan.brakWpisu;
    if (brak) { var b = el("p", "sp-przyp-brak", BRAK_WPISU); b.setAttribute("role", "status"); P.appendChild(b); P.hidden = false; return; }
    if (!e || stan.zdarzenia.some(function (x) { return x && x.klucz === e.klucz; })) { P.hidden = true; return; }
    var ul = el("ul", "sp-wiersze"), li = wierszWpisu(e, false); li.className = "sp-w bmb-karta"; ul.appendChild(li);
    P.appendChild(el("p", "sp-przyp-pasek", "Wpis z powiadomienia")); P.appendChild(ul); P.hidden = false;
  }
  /** blizna-526 (TAK Filipa 8.12, wzór przeczytajBrawa): wejście w wpis z dzwonka albo z linku ?wpis= = własne powiadomienia o komentarzach pod tym wpisem
      (typ wpis_komentarz, klucz p:<wpis>:k:<komentarz>) przeczytane. Tylko własne konto (athlete_id), tylko nieprzeczytane; bez migracji. Błąd = po cichu. */
  function przeczytajKomentarze(id) {
    if (!RE_UUID.test(String(id || ""))) return Promise.resolve();
    return ktoJa().then(function (ja) {
      if (!ja || !RE_UUID.test(String(ja.id || ""))) return;
      return Promise.resolve(stan.sb.from("notifications").update({ read: true }).eq("athlete_id", ja.id).eq("type", "wpis_komentarz").eq("read", false).like("klucz", "p:" + String(id).toLowerCase() + ":k:%"))
        .then(function (r) { if (!(r && r.error) && typeof w.checkNotifications === "function") w.checkNotifications(); });
    }).then(null, function () {});
  }
  function otworzKom(e, przewinDoWpisu) {
    var sk = stanKom(idWpisu(e)); sk.otwarte = true; sk.e = e;
    if (sk.sekcja) rysujKom(e, sk);
    if (przewinDoWpisu) przewin(sk.li);
    return (sk.wczytano ? Promise.resolve() : wczytajKom(e, sk, false)).then(function () { przewin(sk.listaEl && sk.listaEl.lastChild, "end"); });
  }
  function wejscieWpis(wprost) {
    var id = wprost || null;
    if (!id) { if (stan.adresUzyty) return Promise.resolve(); id = idZAdresu(); if (!id) return Promise.resolve(); stan.adresUzyty = true; }   /* blizna-523: adres raz na wejście, dzwonek osobno */
    stan.wejscie = id; przeczytajKomentarze(id);
    var klucz = "p:" + id, e =stan.zdarzenia.filter(function (x) { return x && x.klucz === klucz; })[0];
    if (e) return otworzKom(e, true);
    if (offline()) { stan.brakWpisu = true; rysujPrzypiety(); return Promise.resolve(); }
    return Promise.resolve().then(function () { return stan.sb.rpc("wpis_szczegol", { p_wpis_id: id }); }).then(function (r) {
      var o = r && !r.error ? r.data : null;
      if (!o || typeof o !== "object" || o.rodzaj !== "wpis" || o.klucz !== klucz || !isFinite(czasMs(o.kiedy))) { stan.brakWpisu = true; stan.przypiety = null; rysujPrzypiety(); powiedz(BRAK_WPISU); return; }
      stan.brakWpisu = false; stan.przypiety = o; rysujPrzypiety();
      return otworzKom(o, true);
    }, function () { stan.brakWpisu = true; rysujPrzypiety(); powiedz(BRAK_WPISU); });
  }

  /** blizna-523: dzwonek na otwartej Społeczności otwiera wpis bez przeładowania strony. true = obsłużone; false = zakładka niewidoczna albo zły id
      (dzwonek przechodzi wtedy pod adres zawodnik.html?tab=social&wpis=<id>, jak przed blizną 523). */
  function widocznyKorzen() {
    var k = stan.korzen; if (!k || !stan.uiOk || k.isConnected === false) return false;
    try { return typeof k.getClientRects !== "function" || k.getClientRects().length > 0; } catch (e) { return false; }
  }
  function otworzWpis(id) {
    var v = String(id || "").toLowerCase(); if (!RE_UUID.test(v) || !stan.sb || !widocznyKorzen()) return false;
    stan.brakWpisu = false; stan.przypiety = null; rysujPrzypiety();
    wejscieWpis(v); return true;
  }

  /** Karta wpisu: awatar i imię (link do profilu jak przy treningu), czas, treść, po prawej menu ⋯ i brawo. Kliknięcie karty niczego nie otwiera. */
  function wierszWpisu(e, dzisiaj) {
    var li = el("li", "sp-w"), t = el("div", "sp-t"), g = el("p", "sp-g"), av = awatar(e.id, e.imie, e.awatar);
    li.setAttribute("data-wpis", "1");
    if (RE_UUID.test(String(e.id || ""))) { var osoba = el("a", "sp-osoba"); osoba.setAttribute("href", adresProfilu(e.id, e.ja)); osoba.setAttribute("tabindex", "-1"); osoba.setAttribute("aria-hidden", "true"); osoba.appendChild(av); li.appendChild(osoba); }
    else li.appendChild(av);
    g.appendChild(imie(e.id, e.imie, e.ja));
    if (e.ja === true) { li.setAttribute("data-ja", "1"); var ty = el("span", "sp-ty", "Ty"); ty.setAttribute("aria-label", "to Ty"); g.appendChild(d.createTextNode(" ")); g.appendChild(ty); }
    t.appendChild(g);
    var miasto = typeof e.miasto === "string" ? e.miasto.trim().slice(0, 40) : "", kiedyT = dzisiaj ? temu(e.kiedy) : godzina(new Date(czasMs(e.kiedy)));
    t.appendChild(el("p", "sp-m", [miasto, kiedyT].filter(Boolean).join(" · ")));
    t.appendChild(el("p", "sp-wpis-tresc", typeof e.tresc === "string" ? e.tresc : ""));
    var zf = zdjecieWpisu(e); if (zf) t.appendChild(zf);
    var kid = idWpisu(e), kSk = kid ? stanKom(kid) : null;
    if (kSk) {
      kSk.e = e; kSk.li = li; kSk.przycisk = el("button", "sp-kom-link", napisKom(e)); kSk.przycisk.setAttribute("type", "button"); kSk.przycisk.setAttribute("aria-expanded", "false");
      kSk.przycisk.addEventListener("click", function () { przelaczKom(e, kSk); });
      kSk.sekcja = el("div", "sp-kom"); kSk.listaEl = el("div", "sp-kom-lista"); kSk.poleEl = el("div", "sp-kom-pole-box"); kSk.sekcja.hidden = true;
      kSk.sekcja.appendChild(kSk.listaEl); kSk.sekcja.appendChild(kSk.poleEl);
      t.appendChild(kSk.przycisk);
    }
    li.appendChild(t);
    var prawa = el("div", "sp-r"), menu = el("button", "sp-menu", "⋯");
    menu.setAttribute("type", "button"); menu.setAttribute("aria-label", "Więcej o wpisie"); menu.setAttribute("aria-haspopup", "true"); menu.setAttribute("aria-expanded", "false");
    menu.addEventListener("click", function () { przelaczMenu(e, t, menu); });
    prawa.appendChild(menu);
    var b = brawoPrzycisk(e); if (b) prawa.appendChild(b);
    li.appendChild(prawa);
    if (kSk) { li.appendChild(kSk.sekcja); rysujKom(e, kSk); }
    return li;
  }
  function zamknijPanel(t, menu) { var p = t.querySelector(".sp-wpis-panel"); if (p) t.removeChild(p); menu.setAttribute("aria-expanded", "false"); }
  function przycisk(tekst, grozne, fn) { var b = el("button", "sp-wpis-op", tekst); b.setAttribute("type", "button"); if (grozne) b.setAttribute("data-grozne", "1"); b.addEventListener("click", fn); return b; }
  function przelaczMenu(e, t, menu) {
    if (t.querySelector(".sp-wpis-panel")) { zamknijPanel(t, menu); return; }
    var p = el("div", "sp-wpis-panel"); p.setAttribute("role", "group"); menu.setAttribute("aria-expanded", "true");
    var anuluj = function () { zamknijPanel(t, menu); };
    var pokaz = function (zdanie, przyciski) { wyczysc(p); p.appendChild(el("p", null, zdanie)); przyciski.forEach(function (x) { p.appendChild(x); }); p.appendChild(przycisk("Anuluj", false, anuluj)); };
    if (e.ja === true) {
      p.appendChild(przycisk("Usuń wpis", true, function () { pokaz("Usunąć ten wpis? Zniknie na stałe i nie da się go przywrócić.", [przycisk("Tak, usuń", true, function () { usunWpis(e); })]); }));
      p.appendChild(przycisk("Anuluj", false, anuluj));
    } else {
      p.appendChild(przycisk("Zgłoś wpis", false, function () {
        pokaz("Zgłosić ten wpis? Wybierz powód. Trzy zgłoszenia ukrywają wpis do sprawdzenia.", POWODY.map(function (x) { return przycisk(x[1], false, function () { zglosWpis(e, x[0]); }); }));
      }));
      p.appendChild(przycisk("Zablokuj " + imieTekst(e.imie), true, function () {
        pokaz("Zablokować: " + imieTekst(e.imie) + "? Wpisy i treningi tej osoby znikną z Twojej tablicy, a Twoje z jej tablicy. Odblokujesz ją w Ustawieniach profilu.", [przycisk("Tak, zablokuj", true, function () { zablokuj(e); })]);
      }));
      if (jestModeratorem()) p.appendChild(przycisk(NAPIS_MODERACJI, true, function () { kartaModeracji(p, "Usunąć ten wpis jako moderator? Zniknie na stałe dla wszystkich.", anuluj, function (powod) { usunWpis(e, powod); }); }));
      p.appendChild(przycisk("Anuluj", false, anuluj));
    }
    t.appendChild(p);
  }
  /** blizna-531 (kontrakt okna 2, migracja 20261257): moderator (wpisy_uprawnienia().moderator, to samo wywołanie co dla zdjęć) usuwa cudzy
      wpis i komentarz; potwierdzenie z jednym opcjonalnym polem powodu (do 200 znaków). Dla pozostałych kont przycisku nie ma w DOM. */
  function jestModeratorem() { return !!stan.upr && stan.upr.moderator === true; }
  function kartaModeracji(p, zdanie, anuluj, fn) {
    wyczysc(p); p.appendChild(el("p", null, zdanie));
    var lab = el("label", "sp-mod-l", "Powód (nieobowiązkowy, do 200 znaków)"), pole = el("input", "sp-mod-powod");
    pole.setAttribute("type", "text"); pole.setAttribute("maxlength", String(POWOD_MAX)); pole.setAttribute("autocomplete", "off");
    lab.appendChild(pole); p.appendChild(lab);
    p.appendChild(przycisk("Tak, usuń", true, function () {
      var powod = String(pole.value || "").trim();
      if (Array.from(powod).length > POWOD_MAX) { powiedz(POWOD_ZA_DLUGI); return; }
      fn(powod);
    }));
    p.appendChild(przycisk("Anuluj", false, anuluj));
  }
  function zdejmijWpis(e) {
    stan.zdarzenia = stan.zdarzenia.filter(function (x) { return !(x && x.klucz === e.klucz); });
    if (stan.dobra[stan.zakres]) zapamietaj();
    rysuj();
  }
  function usunWpis(e, powod) {
    var id = idWpisu(e); if (!id) return Promise.resolve();
    if (offline()) { powiedz("Bez internetu. Wpis nie został usunięty."); return Promise.resolve(); }
    var arg = { p_wpis_id: id }; if (powod) arg.p_powod = powod;
    return Promise.resolve().then(function () { return stan.sb.rpc("wpis_usun", arg); }).then(function (r) {
      if (r && r.error) {
        var kod = kodBledu(r);
        if (kod === "WPIS_USUN_BRAK") { zdejmijWpis(e); powiedz("Tego wpisu nie ma już na tablicy."); return; }
        if (kod === "MODERACJA_POWOD_ZA_DLUGI") { powiedz(POWOD_ZA_DLUGI); return; }
        powiedz(bezSieci(r) ? "Bez internetu. Wpis nie został usunięty." : "Nie udało się usunąć wpisu."); return;
      }
      zdejmijWpis(e); powiedz(r && r.data && r.data.moderacja === true ? USUNIETO_MODERACJA : "Wpis usunięty.");
    }, function () { powiedz("Bez internetu. Wpis nie został usunięty."); });
  }
  function zglosWpis(e, powod) {
    var id = idWpisu(e); if (!id) return Promise.resolve();
    if (offline()) { powiedz("Bez internetu. Zgłoszenie nie zostało wysłane."); return Promise.resolve(); }
    return Promise.resolve().then(function () { return stan.sb.rpc("wpis_zglos", { p_wpis_id: id, p_powod: powod }); }).then(function (r) {
      if (r && r.error) {
        var kod = kodBledu(r);
        if (kod === "ZGLOSZENIE_NIE_ISTNIEJE") zdejmijWpis(e);
        powiedz(BLEDY_ZGLOSZENIA[kod] || (bezSieci(r) ? "Bez internetu. Zgłoszenie nie zostało wysłane." : "Nie udało się wysłać zgłoszenia.")); return;
      }
      var o = r ? r.data : null;
      if (o && o.ukryty === true) zdejmijWpis(e); else if (stan.czesc && stan.czesc.lista) rysuj();
      powiedz("Dziękujemy. Zgłoszenie przyjęte.");
    }, function () { powiedz("Bez internetu. Zgłoszenie nie zostało wysłane."); });
  }
  function zablokuj(e) {
    if (!RE_UUID.test(String(e.id || ""))) return Promise.resolve();
    if (offline()) { powiedz("Bez internetu. Konto nie zostało zablokowane."); return Promise.resolve(); }
    return Promise.resolve().then(function () { return stan.sb.rpc("uzytkownik_zablokuj", { p_athlete_id: e.id }); }).then(function (r) {
      if (r && r.error) { powiedz(bezSieci(r) ? "Bez internetu. Konto nie zostało zablokowane." : "Nie udało się zablokować konta."); return; }
      var kto = e.id;
      stan.zdarzenia = stan.zdarzenia.filter(function (x) { return !(x && x.id === kto); });
      stan.dla = (stan.dla || []).filter(function (x) { return !(x && (x.id === kto || (Array.isArray(x.osoby) && x.osoby[0] && x.osoby[0].id === kto))); });
      usunKomAutora(kto);
      stan.dobra = {}; zapamietaj(); rysuj();
      powiedz("Zablokowano. Odblokujesz w Ustawieniach profilu.");
    }, function () { powiedz("Bez internetu. Konto nie zostało zablokowane."); });
  }

  /* ── dane ──────────────────────────────────────────────────────────────────────────────── */
  function pytaj(przed) {
    var arg = { p_ile: ILE, p_zakres: stan.zakres };
    if (przed) { arg.p_przed = przed.kiedy; arg.p_przed_klucz = przed.klucz; }
    return new Promise(function (ok, zle) {
      var limit = setTimeout(function () { zle({ siec: true }); }, LIMIT_MS);
      Promise.resolve().then(function () { return stan.sb.rpc("spolecznosc_tablica", arg); }).then(function (r) {
        clearTimeout(limit);
        if (r && r.error) { zle({ siec: offline() || /fetch|network|Failed to/i.test(String(r.error.message || "")), blad: r.error }); return; }
        ok(r ? r.data : null);
      }, function () { clearTimeout(limit); zle({ siec: true }); });
    });
  }
  function zapamietaj() { stan.dobra[stan.zakres] = { zdarzenia: stan.zdarzenia.slice(), dalej: stan.dalej, dla: stan.dla.slice(), tydz: stan.tydz, czas: Date.now() }; }
  /** Bez sieci albo po błędzie: ostatnia dobra lista tego filtra z pamięci karty, z banerem; bez niej ilustracja, zdanie i „Spróbuj jeszcze raz”. */
  function zZapasu(bezSieci) {
    var z = stan.dobra[stan.zakres];
    if (z) {
      stan.zdarzenia = z.zdarzenia.slice(); stan.dalej = z.dalej; stan.dla = z.dla.slice(); stan.tydz = z.tydz || null; rysuj();
      if (bezSieci) stan.czesc.starsze.hidden = true;
      baner((bezSieci ? "Bez internetu. " : "Nie udało się odświeżyć. ") + "Lista z " + godzina(new Date(z.czas)) + ".");
      return;
    }
    komunikat(bezSieci ? "Społeczność potrzebuje internetu." : "Nie udało się wczytać Społeczności.", true, false, bezSieci ? "brak-sieci" : null);
  }
  function wczytaj() {
    var nr = ++stan.nr, c = stan.czesc;
    stan.wToku = true; c.lista.setAttribute("aria-busy", "true");
    var koniec = function () { if (nr === stan.nr) { stan.wToku = false; c.lista.removeAttribute("aria-busy"); } };
    if (offline()) { zZapasu(true); koniec(); return Promise.resolve(); }
    if (!stan.zdarzenia.length) szkielet();
    var pierwsze = pytaj(null); uprawnienia();   /* uprawnienia po zapytaniu o tablicę: kolejność wywołań rpc zostaje taka jak przed blizną 508 */
    return pierwsze.then(function (dane) {
      if (nr !== stan.nr) return;
      if (!poprawne(dane)) { zglos("ksztalt"); zZapasu(false); return; }
      stan.zdarzenia = dane.zdarzenia.filter(poprawneZdarzenie); stan.dalej = dane.dalej || null;
      stan.dla = Array.isArray(dane.dla_ciebie) ? dane.dla_ciebie : [];
      stan.tydz = dane.tydzien && typeof dane.tydzien === "object" ? dane.tydzien : null;
      stan.wczytano = Date.now(); zapamietaj(); rysuj();
      return wejscieWpis();
    }, function (e) {
      if (nr !== stan.nr) return;
      if (!(e && e.siec)) zglos("blad");
      zZapasu(!!(e && e.siec));
    }).then(koniec, koniec);
  }
  function starsze() {
    var c = stan.czesc, nr = stan.nr, przed = stan.dalej;
    if (!przed || stan.starszeWToku || stan.wToku) return Promise.resolve();
    stan.starszeWToku = true; c.starsze.disabled = true; c.starsze.textContent = "Wczytuję…"; c.bladStarszych.hidden = true;
    var koniec = function () { stan.starszeWToku = false; c.starsze.disabled = false; c.starsze.textContent = "Pokaż starsze"; };
    return pytaj(przed).then(function (dane) {
      if (nr !== stan.nr) return;
      if (!poprawne(dane)) { zglos("ksztalt"); c.bladStarszych.hidden = false; return; }
      var znane = {}; stan.zdarzenia.forEach(function (e) { znane[e.klucz] = 1; });
      stan.zdarzenia = stan.zdarzenia.concat(dane.zdarzenia.filter(function (e) { return poprawneZdarzenie(e) && !znane[e.klucz]; }));
      stan.dalej = dane.dalej || null; zapamietaj(); rysuj();
    }, function (e) {
      if (nr !== stan.nr) return;
      if (!(e && e.siec)) zglos("starsze");
      c.bladStarszych.textContent = e && e.siec ? "Bez internetu. Starsze wczytają się, gdy wróci sieć." : "Nie udało się wczytać starszych. Spróbuj jeszcze raz.";
      c.bladStarszych.hidden = false;
    }).then(koniec, koniec);
  }
  function zmienZakres(z) {
    if (z !== "wszyscy" && z !== "obserwowani") return Promise.resolve();
    if (z === stan.zakres && (stan.wToku || stan.wczytano)) return Promise.resolve();
    stan.zakres = z; stan.zdarzenia = []; stan.dalej = null; stan.dla = []; stan.tydz = null; stan.wczytano = 0; filtr();
    return wczytaj();
  }

  /* ── zdjęcia we wpisach, front (blizna-520, paczka E3 przygotowawcza; baza: migracja 20261254) ─────────────────────────────
     PRZYGOTOWANIE w telefonie: plik z galerii albo aparatu (accept image/*), window.prepUpload w trybie publikacji (blizna-501: zawsze nowy JPEG z canvasa,
     bez EXIF i GPS, porażka nigdy nie oddaje oryginału), dłuższy bok ≤ 1280 px, jakość schodzi po ZDJ_JAKOSCI, aż plik zmieści się w 1 MB; na koniec obronne
     sprawdzenie bajtów: JPEG bez segmentu APP1 (Exif/XMP). WYSYŁKA: jedyna droga to adapter wyslijZdjecieWpisu(tresc, blob); jego wnętrze (wysylkaZdjecia) dostarczy
     E2 razem z kontraktem funkcji wpis-zdjecie. Do tego czasu adaptera nie ma, więc przycisku „Dodaj zdjęcie” też nie ma (zdjeciaDostepne()).
     WIDOK na karcie: pole zdjecie_sciezka (brak pola = brak zdjęcia), adres podpisany createSignedUrl na 1 h w tym samym kliencie, podpis dopiero gdy karta
     wjeżdża na ekran, ramka 4:3 od początku (lista nie skacze), po błędzie obrazu jeden nowy podpis, drugi błąd = zdjęcie znika bez komunikatu; dotknięcie
     otwiera pełny podgląd jako warstwę zamykaną „wstecz” (bmWarstwa). Szkic (tekst i wybrane zdjęcie) nie ginie przy błędzie ani przy przebudowie pola. */
  var ZDJ_KUBEL = "wpisy-zdjecia", ZDJ_TTL_S = 3600, ZDJ_BOK = 1280, ZDJ_MAX = 1024 * 1024, ZDJ_DZIENNIE = 3, ZDJ_PROG_DNI = 3;
  var ZDJ_JAKOSCI = [0.85, 0.78, 0.7, 0.62, 0.55, 0.48, 0.4];
  var RE_ZDJ = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$/i;
  var ZDJ_SPRAWDZANIE = "Trwa sprawdzanie zdjęcia…";
  /* Jedno miejsce na komunikaty zdjęć: kody bazy z migracji 20261254 i kody frontu (przygotowanie, adapter). Kody moderacji z funkcji wpis-zdjecie dojdą w E2;
     do tego czasu nieznany kod = zdanie ogólne „Nie udało się sprawdzić zdjęcia.”. Po każdym błędzie jest „Opublikuj bez zdjęcia”. */
  var BLEDY_ZDJECIA = {
    WPIS_ZDJECIE_NIEDOSTEPNE: "Zdjęcia we wpisach odblokują się po 3 dniach treningowych.",
    WPIS_ZDJECIE_LIMIT_DOBOWY: "Na dziś to już 3 zdjęcia. Wróć jutro albo opublikuj bez zdjęcia.",
    WPIS_ZDJECIE_BRAK_PLIKU: "Nie udało się dodać zdjęcia. Spróbuj jeszcze raz albo opublikuj bez zdjęcia.",
    WPIS_ZDJECIE_SCIEZKA: "Nie udało się dodać zdjęcia. Spróbuj jeszcze raz albo opublikuj bez zdjęcia.",
    WPIS_ZDJECIE_SCIEZKA_ZAJETA: "Nie udało się dodać zdjęcia. Spróbuj jeszcze raz albo opublikuj bez zdjęcia.",
    WPIS_ZDJECIE_MODEL: "Nie udało się sprawdzić zdjęcia.",
    WPIS_ZDJECIE_TYLKO_Z_MODERACJA: "Nie udało się sprawdzić zdjęcia.",
    ZDJECIA_NIEGOTOWE: "Zdjęcia we wpisach jeszcze nie działają. Opublikuj bez zdjęcia.",
    PRZETWARZANIE: "Nie udało się przygotować zdjęcia. Wybierz inne albo zapisz je jako JPG.",
    ZA_DUZE: "Zdjęcie jest za duże nawet po zmniejszeniu. Wybierz inne.",
    METADANE: "Nie udało się usunąć danych z pliku zdjęcia. Wybierz inne.",
    SIEC: "Bez internetu. Wpis nie został opublikowany.",
    NIEZALOGOWANY: "Zaloguj się ponownie."
  };
  var ZDJ_OGOLNY = "Nie udało się sprawdzić zdjęcia.";
  /** Komunikat funkcji wpis-zdjecie pokazujemy dosłownie (blizna-523); bez niego zdanie z mapy po kodzie. */
  function komunikatZdjecia(kod, tekst) {
    if (typeof tekst === "string" && tekst.trim()) return tekst.trim().slice(0, 300);
    return BLEDY_ZDJECIA[kod] || BLEDY_WPISU[kod] || ZDJ_OGOLNY;
  }

  /* ── adapter funkcji wpis-zdjecie (blizna-523, kontrakt E2 z raportu okna 2, blizna 521) ─────────────────────────────
     GET functions/v1/wpis-zdjecie = limity dnia { ok, mozna, powod, zdjecia_dzis, limit_zdjec, …, zdjecia_wlaczone }; przycisk zdjęcia tylko przy zdjecia_wlaczone i mozna.
     Brak funkcji, błąd sieci, zła odpowiedź = zdjęcia wyłączone po cichu (pole wygląda jak przed E3). POST FormData { tresc, zdjecie } z Bearer sesji:
     { ok: true, id, zdjecie_sciezka } albo { ok: false, kod, komunikat }. 503 ZDJECIA_WYLACZONE to stan normalny: zdjęcie znika z pola, wpis bez zdjęcia działa.
     Wpis bez zdjęcia dalej przez rpc wpis_dodaj. */
  var EF_ZDJ = "wpis-zdjecie", EF_GET_MS = 8000, EF_POST_MS = 45000;
  function zapytajEF(sb, metoda, cialo, ms) {
    return Promise.resolve().then(function () { return sb.auth.getSession(); }).then(function (s) {
      var sesja = s && s.data && s.data.session, baza = String(w.SB_FN_URL || "");
      if (!sesja || !sesja.access_token) return { status: 401, j: { ok: false, kod: "NIEZALOGOWANY" } };
      if (!/^https:\/\//.test(baza) || typeof w.fetch !== "function") throw new Error("brak adresu funkcji");
      var ster = typeof w.AbortController === "function" ? new w.AbortController() : null, stoper = ster ? setTimeout(function () { ster.abort(); }, ms) : null;
      var naglowki = { Authorization: "Bearer " + sesja.access_token, Accept: "application/json" }; if (w.SB_KEY) naglowki.apikey = String(w.SB_KEY);
      return w.fetch(baza + "/" + EF_ZDJ, { method: metoda, headers: naglowki, body: cialo || undefined, signal: ster ? ster.signal : undefined }).then(function (r) {
        return r.json().then(function (j) { return j; }, function () { return null; }).then(function (j) { if (stoper) clearTimeout(stoper); return { status: r.status, j: j }; });
      }, function (e) { if (stoper) clearTimeout(stoper); throw e; });
    });
  }
  function adapterLimity(sb) {
    return zapytajEF(sb, "GET", null, EF_GET_MS).then(function (o) { var j = o && o.j; return j && typeof j === "object" && j.ok === true ? j : null; }, function () { return null; });
  }
  function adapterWyslij(tresc, blob, sb) {
    var fd = new w.FormData(); fd.append("tresc", tresc); fd.append("zdjecie", blob, "zdjecie.jpg");
    return zapytajEF(sb, "POST", fd, EF_POST_MS).then(function (o) {
      var j = o && o.j && typeof o.j === "object" ? o.j : {};
      if (j.ok === true) return j;
      return { ok: false, kod: typeof j.kod === "string" ? j.kod : "", komunikat: typeof j.komunikat === "string" ? j.komunikat : "" };
    });
  }

  var wysylkaZdjecia = adapterWyslij, limityZdjec = adapterLimity;   /* testy podmieniają przez BM_SPOL._wysylkaZdjecia(wysyłka, limity) */
  function zdjeciaDostepne() { return typeof wysylkaZdjecia === "function"; }
  function zdjeciaWlaczone() { var L = stan.zdjLimity; return !!(zdjeciaDostepne() && L && L.zdjecia_wlaczone === true); }
  /** Świeże limity dnia; po odpowiedzi przerysowuje tylko część zdjęcia (pole Wpis się nie przebudowuje, więc nie zwija się w trakcie pisania). */
  function odswiezLimity() {
    if (!zdjeciaDostepne() || typeof limityZdjec !== "function" || offline()) return Promise.resolve();
    var nr = ++stan.zdjLimNr;
    return Promise.resolve().then(function () { return limityZdjec(stan.sb); }).then(function (L) {
      if (nr !== stan.zdjLimNr) return;
      stan.zdjLimity = L && typeof L === "object" ? L : null; rysujPoleZdjecia();
    }, function () { if (nr === stan.zdjLimNr) { stan.zdjLimity = null; rysujPoleZdjecia(); } });
  }
  /** JEDYNE wywołanie wysyłki wpisu ze zdjęciem. Wynik zawsze { ok: true, id, zdjecie_sciezka } albo { ok: false, kod, komunikat }. */
  function wyslijZdjecieWpisu(tresc, blob) {
    if (!zdjeciaDostepne()) return Promise.resolve({ ok: false, kod: "ZDJECIA_NIEGOTOWE", komunikat: "" });
    return Promise.resolve().then(function () { return wysylkaZdjecia(tresc, blob, stan.sb); }).then(function (r) {
      if (r && r.ok === true) return { ok: true, id: RE_UUID.test(String(r.id || "")) ? String(r.id).toLowerCase() : "", zdjecie_sciezka: RE_ZDJ.test(String(r.zdjecie_sciezka || "")) ? r.zdjecie_sciezka : "" };
      return { ok: false, kod: r && typeof r.kod === "string" ? r.kod : "", komunikat: r && typeof r.komunikat === "string" ? r.komunikat : "" };
    }, function () { return { ok: false, kod: offline() ? "SIEC" : "", komunikat: "" }; });
  }

  /* ── potwierdzenie przed pierwszym zdjęciem (blizna-523, decyzja Filipa 8.12) ─────────────────────────────
     Pierwsze dotknięcie „Dodaj zdjęcie” pokazuje w polu kartę z jednym zdaniem i linkiem do polityki (sekcja „Zdjęcia we Wpisach”); wybór pliku dopiero po „Rozumiem”.
     Potwierdzenie w localStorage tego urządzenia; gdy localStorage nie działa, pamięta je tylko ta strona. „Anuluj” niczego nie zapisuje. Bez bazy i bez nowych zgód. */
  var ZDJ_AI_KLUCZ = "bm_wpis_zdjecie_ai_ok", ZDJ_AI_TEKST = "Zdjęcie jest automatycznie sprawdzane, zanim ktokolwiek je zobaczy. Szczegóły w ", ZDJ_AI_LINK = "privacy.html#zdjecia-wpisy";
  function potwierdzoneAI() {
    if (stan.zdjAiOk) return true;
    try { return !!(w.localStorage && w.localStorage.getItem(ZDJ_AI_KLUCZ) === "1"); } catch (e) { return false; }
  }
  function zapiszPotwierdzenieAI() {
    stan.zdjAiOk = true;
    try { if (w.localStorage) w.localStorage.setItem(ZDJ_AI_KLUCZ, "1"); } catch (e) {}
  }
  function otworzWyborPliku() { var wej = stan.zdjWej; try { if (wej) { wej.value = ""; if (typeof wej.click === "function") wej.click(); } } catch (e) {} }
  function kartaPotwierdzenia(b) {
    var k = el("div", "sp-zdj-ai"), t = el("p", "sp-zdj-ai-t"), a = el("a", "sp-zdj-ai-link", "polityce prywatności");
    k.setAttribute("role", "group"); k.setAttribute("aria-label", "Zdjęcie we wpisie");
    a.setAttribute("href", ZDJ_AI_LINK); a.setAttribute("target", "_blank"); a.setAttribute("rel", "noopener");
    t.appendChild(d.createTextNode(ZDJ_AI_TEKST)); t.appendChild(a); t.appendChild(d.createTextNode("."));
    var tak = el("button", "bmb-przycisk sp-zdj-ai-ok", "Rozumiem"), nie = el("button", "bmb-link sp-zdj-ai-nie", "Anuluj");
    tak.setAttribute("type", "button"); nie.setAttribute("type", "button");
    tak.addEventListener("click", function () { zapiszPotwierdzenieAI(); stan.zdjPotw = false; rysujPoleZdjecia(); otworzWyborPliku(); });
    nie.addEventListener("click", function () { stan.zdjPotw = false; rysujPoleZdjecia(); });
    k.appendChild(t); k.appendChild(tak); k.appendChild(nie); b.appendChild(k);
    if (typeof tak.focus === "function") tak.focus();
  }
  /** Zdanie zamiast przycisku, gdy funkcja mówi mozna=false (zdjęcia włączone, ale nie dziś albo nie dla tego konta). */
  function zdanieLimitu(L, u) {
    var lz = Number(L.limit_zdjec) > 0 ? Math.floor(Number(L.limit_zdjec)) : ZDJ_DZIENNIE, lp = Number(L.limit_prob) > 0 ? Math.floor(Number(L.limit_prob)) : 5;
    if (L.powod === "zdjecia_dzis") return "Na dziś to już " + lz + " zdjęcia. Wróć jutro.";
    if (L.powod === "proby_dzis") return "Wykorzystano dzisiejsze " + lp + " prób dodania zdjęcia. Wróć jutro.";
    if (L.powod === "odrzucone_z_rzedu") return "Trzy zdjęcia z rzędu zostały odrzucone. Zdjęcia wrócą jutro.";
    if (L.powod === "uprawnienia") return zdanieProgu(u);
    return "";
  }

  /** Obronnie: bajty JPEG (FFD8) bez segmentu APP1 (Exif, XMP z GPS) przed początkiem obrazu. Canvas go nie zapisuje; to sprawdza, że tak zostało. */
  function bezMetadanych(blob) {
    if (!blob || typeof blob.slice !== "function") return Promise.resolve(false);
    return Promise.resolve().then(function () { return blob.slice(0, 131072).arrayBuffer(); }).then(function (buf) {
      var b = new Uint8Array(buf), i = 2;
      if (b.length < 4 || b[0] !== 0xFF || b[1] !== 0xD8) return false;
      while (i + 4 <= b.length && b[i] === 0xFF) {
        var m = b[i + 1]; if (m === 0xDA || m === 0xD9) return true;
        if (m === 0xE1) return false;
        i += 2 + ((b[i + 2] << 8) | b[i + 3]);
      }
      return true;
    }, function () { return false; });
  }
  /** Plik → JPEG ≤ 1 MB (dłuższy bok ≤ 1280 px) przez prepUpload w trybie publikacji; jakość schodzi, dopóki plik jest za duży. */
  function przygotujZdjecie(plik) {
    if (!plik || typeof w.prepUpload !== "function") return Promise.resolve({ ok: false, kod: "PRZETWARZANIE" });
    var i = 0;
    var proba = function () {
      var q = ZDJ_JAKOSCI[i];
      return Promise.resolve().then(function () { return w.prepUpload(plik, ZDJ_BOK, q, ZDJ_MAX, { publikacja: true }); }).then(function (r) {
        if (r && r.ok === true && r.data && r.contentType === "image/jpeg" && r.data.size <= ZDJ_MAX)
          return bezMetadanych(r.data).then(function (czysty) { return czysty ? { ok: true, blob: r.data, jakosc: q } : { ok: false, kod: "METADANE" }; });
        if (r && r.tooBig === true && ++i < ZDJ_JAKOSCI.length) return proba();
        return { ok: false, kod: r && r.tooBig === true ? "ZA_DUZE" : "PRZETWARZANIE" };
      }, function () { return { ok: false, kod: "PRZETWARZANIE" }; });
    };
    return proba();
  }
  /** Ile własnych wpisów ze zdjęciem jest dziś na liście (bez nowego zapytania) albo ile wysłano w tej sesji; limit i tak pilnuje baza. */
  function zdjeciaDzis() {
    var dzis = kluczDnia(new Date());
    var zListy = stan.zdarzenia.filter(function (e) { return e && e.rodzaj === "wpis" && e.ja === true && RE_ZDJ.test(String(e.zdjecie_sciezka || "")) && kluczDnia(new Date(czasMs(e.kiedy))) === dzis; }).length;
    var zSesji = stan.zdjSesja && stan.zdjSesja.dzien === dzis ? stan.zdjSesja.ile : 0;
    return Math.max(zListy, zSesji);
  }
  function zdanieProgu(u) {
    var dni = Math.max(0, Math.floor(Number(u && u.dni_treningowe)) || 0);
    return dni < ZDJ_PROG_DNI ? "Zdjęcia we wpisach odblokują się po " + ZDJ_PROG_DNI + " dniach treningowych (masz " + dni + ")." : "Zdjęcia we wpisach odblokują się, gdy konto skończy " + ZDJ_PROG_DNI + " dni.";
  }
  function usunZdjecie() {
    var z = stan.zdjecie; stan.zdjecie = null; stan.bladZdjecia = ""; stan.bladZdjeciaTekst = "";
    try { if (z && z.url && w.URL && typeof w.URL.revokeObjectURL === "function") w.URL.revokeObjectURL(z.url); } catch (e) {}
  }
  function wybierzZdjecie(plik) {
    if (stan.zdjPrzygotowanie) return Promise.resolve();
    stan.zdjPrzygotowanie = true; stan.bladZdjecia = ""; stan.bladZdjeciaTekst = ""; rysujPoleZdjecia();
    return przygotujZdjecie(plik).then(function (r) {
      stan.zdjPrzygotowanie = false;
      if (!r.ok) { rysujPoleZdjecia(); powiedz(komunikatZdjecia(r.kod)); return; }
      var url = ""; try { if (w.URL && typeof w.URL.createObjectURL === "function") url = w.URL.createObjectURL(r.blob); } catch (e) { url = ""; }
      usunZdjecie(); stan.zdjecie = { blob: r.blob, url: url }; rysujPoleZdjecia();
    });
  }
  /** Część pola Wpis ze zdjęciem; null, gdy wysyłki zdjęć nie ma. Pusta, dopóki funkcja wpis-zdjecie nie powie zdjecia_wlaczone (blizna-523). */
  function poleZdjecia() {
    if (!zdjeciaDostepne()) { stan.czesc.zdj = null; return null; }
    var box = el("div", "sp-zdj"), wej = el("input", "sp-zdj-plik"); stan.czesc.zdj = box;
    wej.setAttribute("type", "file"); wej.setAttribute("accept", "image/*"); wej.setAttribute("tabindex", "-1"); wej.setAttribute("aria-hidden", "true"); wej.hidden = true;
    wej.addEventListener("change", function () { var f = wej.files && wej.files[0]; if (f) wybierzZdjecie(f); });
    stan.zdjWej = wej;   /* blizna-527: jedno pole pliku na pole Wpis; przerysowanie go nie podmienia, więc plik wybrany w trakcie przerysowania trafia do pola */
    rysujPoleZdjecia(); return box;
  }
  function rysujPoleZdjecia() {
    var b = stan.czesc && stan.czesc.zdj, u = stan.upr || {}, p = stan.poleWpisu; if (!b) return; wyczysc(b);
    var wToku = !!(p && p.pole && p.pole._wToku), L = stan.zdjLimity;
    if (!stan.zdjecie && !zdjeciaWlaczone()) return;   /* blizna-523: wyłączone, nieznane albo brak funkcji = pole jak przed E3, bez błędu; wybrane zdjęcie zostaje, rozstrzyga POST */
    if (u.moze_zdjecie !== true) { b.appendChild(el("p", "sp-tekst sp-zdj-prog", zdanieProgu(u))); return; }
    if (stan.zdjecie) {
      var fig = el("figure", "sp-zdj-podglad"), img = el("img"); img.setAttribute("alt", "Wybrane zdjęcie"); if (stan.zdjecie.url) img.setAttribute("src", stan.zdjecie.url);
      fig.appendChild(img); b.appendChild(fig);
      if (wToku) { var st = el("p", "sp-zdj-status", ZDJ_SPRAWDZANIE); st.setAttribute("role", "status"); b.appendChild(st); }
      var usun = el("button", "bmb-link sp-zdj-usun", "Usuń zdjęcie"); usun.setAttribute("type", "button"); usun.disabled = wToku;
      usun.addEventListener("click", function () { usunZdjecie(); rysujPoleZdjecia(); if (p && p.ustaw) p.ustaw(); });
      b.appendChild(usun);
      if (stan.bladZdjecia) {
        var info = el("p", "sp-zdj-blad", komunikatZdjecia(stan.bladZdjecia, stan.bladZdjeciaTekst)); info.setAttribute("role", "status"); b.appendChild(info);
        var bez = el("button", "bmb-przycisk sp-zdj-bez", "Opublikuj bez zdjęcia"); bez.setAttribute("type", "button"); bez.disabled = wToku;
        bez.addEventListener("click", function () { if (p) opublikuj(p.pole, p.wyslij, p.ustaw, true); });
        b.appendChild(bez);
      }
      return;
    }
    var n = Math.max(zdjeciaDzis(), Math.floor(Number(L.zdjecia_dzis)) || 0); stan.zdjN = zdjeciaDzis();
    if (n >= ZDJ_DZIENNIE) { b.appendChild(el("p", "sp-tekst sp-zdj-limit", "Na dziś to już " + ZDJ_DZIENNIE + " zdjęcia. Wróć jutro.")); return; }
    if (L.mozna !== true) { var zl = zdanieLimitu(L, u); if (zl) b.appendChild(el("p", "sp-tekst sp-zdj-limit", zl)); return; }
    if (stan.zdjPotw) { kartaPotwierdzenia(b); if (stan.zdjWej) b.appendChild(stan.zdjWej); return; }
    var dodaj = el("button", "bmb-link sp-zdj-dodaj", stan.zdjPrzygotowanie ? "Przygotowuję zdjęcie…" : "Dodaj zdjęcie");
    dodaj.setAttribute("type", "button"); dodaj.disabled = !!stan.zdjPrzygotowanie || wToku;
    dodaj.addEventListener("click", function () { if (!potwierdzoneAI()) { stan.zdjPotw = true; rysujPoleZdjecia(); return; } otworzWyborPliku(); });
    b.appendChild(dodaj); if (stan.zdjWej) b.appendChild(stan.zdjWej);
    b.appendChild(el("p", "sp-zdj-licznik", "Zdjęcia dziś: " + n + " z " + ZDJ_DZIENNIE));
  }
  /** Lista przyszła po zbudowaniu pola: przebudowa części zdjęcia tylko, gdy zmieniła się liczba dzisiejszych zdjęć i nic nie jest wybrane ani w toku. */
  function odswiezLicznikZdjec() {
    if (!stan.czesc || !stan.czesc.zdj || stan.zdjecie || stan.zdjPrzygotowanie || stan.zdjPotw || !zdjeciaWlaczone() || (stan.upr || {}).moze_zdjecie !== true) return;
    if (zdjeciaDzis() !== stan.zdjN) rysujPoleZdjecia();
  }
  function opublikujZeZdjeciem(pole, wyslij, ustaw, tresc) {
    if (offline()) { stan.bladZdjecia = "SIEC"; stan.bladZdjeciaTekst = ""; rysujPoleZdjecia(); powiedz(komunikatZdjecia("SIEC")); return Promise.resolve(); }
    pole._wToku = true; wyslij.disabled = true; wyslij.textContent = ZDJ_SPRAWDZANIE; stan.bladZdjecia = ""; stan.bladZdjeciaTekst = ""; rysujPoleZdjecia();
    var koniec = function () { pole._wToku = false; wyslij.textContent = "Opublikuj"; ustaw(); rysujPoleZdjecia(); };
    return wyslijZdjecieWpisu(tresc, stan.zdjecie.blob).then(function (r) {
      if (!r.ok && r.kod === "ZDJECIA_WYLACZONE") {   /* blizna-523: stan normalny, nie błąd: zdjęcie znika, tekst zostaje, „Opublikuj” wyśle wpis bez zdjęcia */
        stan.zdjLimity = Object.assign({}, stan.zdjLimity || {}, { zdjecia_wlaczone: false, mozna: false }); stan.zdjLimNr++;
        usunZdjecie(); koniec(); powiedz(komunikatZdjecia(r.kod, r.komunikat)); return;
      }
      if (!r.ok) { stan.bladZdjecia = r.kod || "NIEZNANY"; stan.bladZdjeciaTekst = r.komunikat || ""; koniec(); powiedz(komunikatZdjecia(r.kod, r.komunikat)); odswiezLimity(); return; }
      var dzis = kluczDnia(new Date()); stan.zdjSesja = { dzien: dzis, ile: (stan.zdjSesja && stan.zdjSesja.dzien === dzis ? stan.zdjSesja.ile : 0) + 1 };
      pole.value = ""; stan.szkicWpisu = ""; usunZdjecie(); koniec(); if (typeof pole._zwin === "function") pole._zwin(); odswiezLimity();
      if (stan.zakres !== "wszyscy") { powiedz("Wpis opublikowany. Zobaczysz go w widoku Wszyscy."); return; }
      if (!r.id || !r.zdjecie_sciezka) { powiedz("Wpis opublikowany."); return wczytaj(); }
      return ktoJa().then(function (ja) {
        if (!ja) { powiedz("Wpis opublikowany."); return wczytaj(); }
        var e = { rodzaj: "wpis", klucz: "p:" + r.id, id: ja.id, imie: ja.imie, miasto: ja.miasto || null, awatar: ja.awatar || null,
          kiedy: new Date().toISOString(), brawa: 0, moje: false, ja: true, tresc: tresc, zdjecie_sciezka: r.zdjecie_sciezka };
        stan.zdarzenia = [e].concat(stan.zdarzenia.filter(function (x) { return !(x && x.klucz === e.klucz); }));
        zapamietaj(); rysuj(); powiedz("Wpis opublikowany.");
      });
    });
  }

  /** Podpisany adres zdjęcia (1 h) z pamięcią w sesji strony; swiezy = nowy podpis (po wygaśnięciu). Błąd = null. */
  function podpisz(sciezka, swiezy) {
    var p = stan.podpisy[sciezka];
    if (!swiezy && p && p.do - Date.now() > 60000) return Promise.resolve(p.url);
    return Promise.resolve().then(function () { return stan.sb.storage.from(ZDJ_KUBEL).createSignedUrl(sciezka, ZDJ_TTL_S); }).then(function (r) {
      var u = r && !r.error && r.data ? String(r.data.signedUrl || "") : "";
      if (!/^https:\/\//.test(u)) { delete stan.podpisy[sciezka]; return null; }
      stan.podpisy[sciezka] = { url: u, do: Date.now() + ZDJ_TTL_S * 1000 }; return u;
    }, function () { return null; });
  }
  function gdyWidoczne(x, fn) {
    var IO = w.IntersectionObserver;
    if (typeof IO !== "function") { fn(); return; }
    try { var o = new IO(function (wpisy) { if (wpisy.some(function (q) { return q.isIntersecting; })) { o.disconnect(); fn(); } }, { rootMargin: "300px 0px" }); o.observe(x); } catch (e) { fn(); }
  }
  /** Zdjęcie na karcie wpisu albo null (brak pola, zła ścieżka). Ramka 4:3 od razu, obraz po podpisie, jedno ponowienie, potem cisza. */
  function zdjecieWpisu(e) {
    var sc = e && typeof e.zdjecie_sciezka === "string" ? e.zdjecie_sciezka : ""; if (!RE_ZDJ.test(sc)) return null;
    var f = el("figure", "sp-wpis-foto"), b = el("button", "sp-wpis-foto-b"), img = el("img"), proby = 0;
    b.setAttribute("type", "button"); b.setAttribute("aria-label", "Powiększ zdjęcie");
    img.setAttribute("alt", ""); img.setAttribute("loading", "lazy"); img.setAttribute("decoding", "async"); img.setAttribute("width", "1280"); img.setAttribute("height", "960");
    var pokaz = function (swiezy) { return podpisz(sc, swiezy).then(function (u) { if (!u) { f.hidden = true; return; } img.setAttribute("src", u); }); };
    img.addEventListener("error", function () { if (proby++ >= 1) { f.hidden = true; return; } pokaz(true); });
    b.addEventListener("click", function () { var u = img.getAttribute("src"); if (u && !f.hidden) podgladZdjecia(u); });
    b.appendChild(img); f.appendChild(b);
    gdyWidoczne(f, function () { pokaz(false); });
    return f;
  }
  /** Pełny podgląd: warstwa na całym ekranie w #spol-nowa, zamykana krzyżykiem, tłem, Escape i systemowym „wstecz”. */
  function podgladZdjecia(url) {
    var k = stan.korzen; if (!k || (stan.podglad && stan.podglad.parentNode)) return;
    var o = el("div", "sp-podglad"), img = el("img"), x = el("button", "sp-podglad-x"), xi = d.createElement("span"), zamknieta = false;
    o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "Zdjęcie z wpisu");
    img.setAttribute("alt", ""); img.setAttribute("src", url); xi.className = "ik ik-zamknij"; xi.setAttribute("aria-hidden", "true"); x.appendChild(xi); x.setAttribute("type", "button"); x.setAttribute("aria-label", "Zamknij");
    o.appendChild(img); o.appendChild(x); k.appendChild(o); stan.podglad = o;
    var esc = function (ev) { if (ev && ev.key === "Escape") zamknij(); };
    var zdejmij = function () { if (zamknieta) return; zamknieta = true; if (o.parentNode) o.parentNode.removeChild(o); stan.podglad = null; if (typeof d.removeEventListener === "function") d.removeEventListener("keydown", esc); };
    var zamknij = w.bmWarstwa && typeof w.bmWarstwa.otworz === "function" ? w.bmWarstwa.otworz(zdejmij) : zdejmij;
    x.addEventListener("click", function () { zamknij(); });
    o.addEventListener("click", function (ev) { if (ev && ev.target === o) zamknij(); });
    if (typeof d.addEventListener === "function") d.addEventListener("keydown", esc);
    if (typeof x.focus === "function") x.focus();
  }

  /** Wejście w zakładkę. Pierwsze = szkielet strony i jedno zapytanie; kolejne do 60 s po wczytaniu = bez zapytania. Brak km() nowego Dziś = wyjątek
      (zawodnik.html wraca wtedy do starej Aktywności i zgłasza etap „start”). */
  function start(korzen, sb) {
    if (!korzen || !sb || typeof sb.rpc !== "function") throw new Error("spolecznosc-nowa: brak korzenia albo klienta bazy");
    if (!w.BM_DZIS || typeof w.BM_DZIS.km !== "function" || typeof w.BM_DZIS.kmSuma !== "function") throw new Error("spolecznosc-nowa: brak km() nowego Dziś");
    styl();
    stan.sb = sb;
    if (stan.korzen !== korzen || !stan.uiOk) { stan.korzen = korzen; zbuduj(); stan.wczytano = 0; }
    if (stan.wToku) return Promise.resolve();
    if (stan.wczytano && Date.now() - stan.wczytano < SWIEZE_MS) return Promise.resolve();
    return wczytaj();
  }

  /* blizna-482: dzwonek otwarty = wszystkie wpisy przeczytane → brawa znikają z karty od razu (bez czekania na następne wczytanie). */
  try { w.addEventListener("bm-powiadomienia-przeczytane", function () {
    var przed = (stan.dla || []).length; stan.dla = (stan.dla || []).filter(function (y) { return !(y && y.rodzaj === "brawa"); });
    if (stan.dla.length !== przed && stan.czesc) { if (stan.dobra[stan.zakres]) zapamietaj(); rysujDla(); }
  }); } catch (z) {}

  w.BM_SPOL = { _wysylkaZdjecia: function (f, lim) { wysylkaZdjecia = typeof f === "function" ? f : null; limityZdjec = typeof lim === "function" ? lim : null; }, _pasDnia: pasDnia, start: start, zglos: zglos, ETAPY: ETAPY, ILE: ILE, SWIEZE_MS: SWIEZE_MS, opis: opis, temu: temu, etykietaDnia: etykietaDnia, nazwaOdznaki: nazwaOdznaki,
    NAGLOWEK: STYL_B.GRAFIKI + "naglowek.webp", _stan: function () { return stan; }, otworzWpis: otworzWpis };
})(window, document);
