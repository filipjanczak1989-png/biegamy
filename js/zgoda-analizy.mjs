// Zgoda „Analiza Czesława” po stronie przeglądarki (blizna 634, paczka 627z): karta przy pierwszym wejściu do Czesława i przełącznik w profilu.
// „Włącz” zapisuje zgody nr 1 (dane o zdrowiu) i nr 2 (AI z danymi o zdrowiu) jednym wywołaniem zgody_wyraz, z wersją tekstu karty; konto i czas bierze baza.
// „Nie teraz” niczego nie zapisuje w bazie: pamięć przeglądarki dostaje tylko dzień (strefa Europe/Warsaw), więc karta wraca przy następnym pytaniu
// o trening, nie częściej niż raz dziennie. Przełącznik w profilu wycofuje obie zgody jednym kliknięciem (zgody_wycofaj); włączenie idzie zawsze przez kartę.
// Zmiana TEKSTU karty = nowa WERSJA (test blizny 634 przypina skrót tekstu do numeru wersji). Na przycisku nie ma słów o akceptacji polityki (decyzja Filipa).
// Plik BEZ import/export, jak js/mfa.mjs: działa jako zwykły <script src> i jako moduł w testach. Bez innerHTML: wszystko przez textContent.
(function (g) {
  "use strict";
  var KARTA = Object.freeze({
    wersja: "analiza-czeslawa-1",
    tekst: "Nowość: Czesław analizuje Twoje treningi. Porówna Twój ostatni trening z planem i powie, jak poszło. Do analizy użyje Twoich treningów i tętna.",
    wiecej: "Więcej",
    adres: "privacy.html#zdrowie",
    wlacz: "Włącz",
    nieTeraz: "Nie teraz"
  });
  var PROFIL = Object.freeze({
    nazwa: "Analiza Czesława",
    opis: "Czesław porównuje Twój ostatni trening z planem, używając Twoich treningów i tętna.",
    link: "Polityka prywatności",
    wlaczona: "Analiza Czesława włączona",
    wylaczona: "Analiza Czesława wyłączona"
  });
  var NUMERY = Object.freeze([1, 2]);
  var KLUCZ = "bm_analiza_nie_teraz_";
  var BLAD_ZAPISU = "Nie udało się zapisać. Spróbuj ponownie.";

  /** Dzień „RRRR-MM-DD” w Warszawie dla podanej chwili (Date); zła data = "". */
  function dzien(teraz) {
    var t = teraz instanceof Date ? teraz : new Date(NaN);
    if (!isFinite(t.getTime())) return "";
    var cz = {};
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Warsaw", year: "numeric", month: "2-digit", day: "2-digit" })
      .formatToParts(t).forEach(function (p) { cz[p.type] = p.value; });
    return cz.year + "-" + cz.month + "-" + cz.day;
  }

  /** Stan z bazy (RLS: tylko własne wiersze): { wlaczona: true | false } albo { wlaczona: null }, gdy nie wiadomo
      (tabeli jeszcze nie ma, błąd sieci): wtedy przełącznik się chowa, a karta się nie pokazuje. Włączona = obie zgody aktywne. */
  function stan(sb) {
    return Promise.resolve().then(function () {
      return sb.from("zgody").select("nr, wersja").is("wycofana", null);
    }).then(function (r) {
      if (!r || r.error || !Array.isArray(r.data)) return { wlaczona: null };
      var aktywne = r.data.map(function (w) { return Number(w && w.nr); });
      return { wlaczona: NUMERY.every(function (nr) { return aktywne.indexOf(nr) >= 0; }) };
    }, function () { return { wlaczona: null }; });
  }
  function wynikRpc(oczekiwany) {
    return function (r) { return r && !r.error && r.data === oczekiwany ? { ok: true } : { ok: false, blad: BLAD_ZAPISU }; };
  }
  function bladRpc() { return { ok: false, blad: BLAD_ZAPISU }; }
  function wlacz(sb) {
    return Promise.resolve().then(function () {
      return sb.rpc("zgody_wyraz", { p_numery: NUMERY.slice(), p_wersja: KARTA.wersja });
    }).then(wynikRpc("zapisane"), bladRpc);
  }
  function wylacz(sb) {
    return Promise.resolve().then(function () {
      return sb.rpc("zgody_wycofaj", { p_numery: NUMERY.slice() });
    }).then(wynikRpc("wycofane"), bladRpc);
  }

  function odlozonaDnia(schowek, konto) {
    try { return schowek ? String(schowek.getItem(KLUCZ + String(konto || "")) || "") : ""; } catch (e) { return ""; }
  }
  function odloz(schowek, konto, teraz) {
    try { if (schowek) schowek.setItem(KLUCZ + String(konto || ""), dzien(teraz)); } catch (e) { /* pamięć przeglądarki zablokowana: karta wróci przy następnym pytaniu */ }
  }
  /** Karta przed pytaniem o trening: tylko gdy analiza na pewno wyłączona i karty nie odłożono tego dnia. */
  function czyPokazacKarte(st, odlozona, teraz) {
    return !!st && st.wlaczona === false && odlozona !== dzien(teraz);
  }

  /** Karta zgody (element do wstawienia). o: { sb, konto, schowek, teraz: () => Date, poWlaczeniu, poOdlozeniu, odkladaj }.
      odkladaj: false w profilu (tam „Nie teraz” tylko zamyka kartę). */
  function karta(dok, o) {
    o = o || {};
    var el = dok.createElement("div");
    el.className = "st-karta zg-karta";
    el.setAttribute("role", "group");
    el.setAttribute("aria-label", PROFIL.nazwa);
    el.tabIndex = -1;
    var p = dok.createElement("p");
    p.className = "zg-tekst";
    p.textContent = KARTA.tekst;
    var a = dok.createElement("a");
    a.className = "zg-wiecej";
    a.href = KARTA.adres;
    a.target = "_blank";
    a.rel = "noopener";
    a.textContent = KARTA.wiecej;
    var blad = dok.createElement("p");
    blad.className = "zg-blad";
    blad.setAttribute("role", "alert");
    blad.hidden = true;
    var rzad = dok.createElement("div");
    rzad.className = "zg-przyciski";
    var tak = dok.createElement("button");
    tak.type = "button";
    tak.className = "st-przycisk zg-wlacz";
    tak.textContent = KARTA.wlacz;
    var nie = dok.createElement("button");
    nie.type = "button";
    nie.className = "st-przycisk st-przycisk--drugi zg-nie-teraz";
    nie.textContent = KARTA.nieTeraz;
    rzad.appendChild(tak);
    rzad.appendChild(nie);
    el.appendChild(p);
    el.appendChild(a);
    el.appendChild(blad);
    el.appendChild(rzad);
    tak.addEventListener("click", function () {
      tak.disabled = true;
      nie.disabled = true;
      blad.hidden = true;
      return wlacz(o.sb).then(function (r) {
        if (r.ok) { if (typeof o.poWlaczeniu === "function") o.poWlaczeniu(); return; }
        blad.textContent = r.blad;
        blad.hidden = false;
        tak.disabled = false;
        nie.disabled = false;
      });
    });
    nie.addEventListener("click", function () {
      if (o.odkladaj !== false) odloz(o.schowek, o.konto, typeof o.teraz === "function" ? o.teraz() : new Date());
      if (typeof o.poOdlozeniu === "function") o.poOdlozeniu();
    });
    return el;
  }

  /** Ekran Czesława, przed pytaniem o trening. o: { sb, konto, schowek, teraz, poWlaczeniu, poOdlozeniu }.
      Promise<"wlaczona" | "karta" | "odlozona" | "nie-wiadomo">: przy "karta" karta stoi w kontenerze, a pytanie czeka na decyzję osoby. */
  function przedPytaniem(kontener, o) {
    o = o || {};
    return stan(o.sb).then(function (st) {
      if (st.wlaczona === true) return "wlaczona";
      if (st.wlaczona === null) return "nie-wiadomo";
      var teraz = typeof o.teraz === "function" ? o.teraz() : new Date();
      if (!czyPokazacKarte(st, odlozonaDnia(o.schowek, o.konto), teraz)) return "odlozona";
      kontener.textContent = "";
      var k = karta(kontener.ownerDocument, {
        sb: o.sb, konto: o.konto, schowek: o.schowek, teraz: o.teraz,
        poWlaczeniu: function () { kontener.textContent = ""; if (typeof o.poWlaczeniu === "function") o.poWlaczeniu(); },
        poOdlozeniu: function () { kontener.textContent = ""; if (typeof o.poOdlozeniu === "function") o.poOdlozeniu(); }
      });
      kontener.appendChild(k);
      return "karta";
    });
  }

  /** Przełącznik „Analiza Czesława” w Ustawieniach profilu. kontener: pusty element; o: { sb, konto, komunikat(tekst) }.
      Zwraca { odswiez }. Nie wiadomo (brak tabeli, błąd) = kontener schowany. Włączenie: karta pod przełącznikiem (tekst zgody przed zapisem),
      po jej zamknięciu fokus wraca na przełącznik; wyłączenie: od razu, jednym kliknięciem, tak łatwo jak włączenie. */
  function przelacznik(kontener, o) {
    o = o || {};
    var dok = kontener.ownerDocument;
    var etykieta = dok.createElement("label");
    etykieta.className = "st-przelacznik zg-przelacznik";
    var we = dok.createElement("input");
    we.type = "checkbox";
    we.setAttribute("role", "switch");
    var suwak = dok.createElement("span");
    suwak.className = "st-przelacznik-suwak";
    suwak.setAttribute("aria-hidden", "true");
    var napis = dok.createElement("span");
    napis.textContent = PROFIL.nazwa;
    etykieta.appendChild(we);
    etykieta.appendChild(suwak);
    etykieta.appendChild(napis);
    var opis = dok.createElement("p");
    opis.className = "zg-opis";
    opis.textContent = PROFIL.opis;
    var link = dok.createElement("a");
    link.className = "zg-wiecej";
    link.href = KARTA.adres;
    link.textContent = PROFIL.link;
    var miejsce = dok.createElement("div");
    miejsce.className = "zg-miejsce-karty";
    kontener.textContent = "";
    kontener.appendChild(etykieta);
    kontener.appendChild(opis);
    kontener.appendChild(link);
    kontener.appendChild(miejsce);
    kontener.hidden = true;
    var wlaczona = null;
    function ustaw(w) {
      wlaczona = w;
      we.checked = w === true;
      kontener.hidden = w === null;
    }
    function zamknijKarte() { miejsce.textContent = ""; }
    function zamknijIWroc() { zamknijKarte(); if (typeof we.focus === "function") we.focus(); }
    function komunikat(t) { if (typeof o.komunikat === "function") o.komunikat(t); }
    we.addEventListener("click", function (e) {
      if (wlaczona === true) return;
      e.preventDefault();
      if (wlaczona === null || miejsce.firstChild) return;
      var k = karta(dok, {
        sb: o.sb, konto: o.konto, odkladaj: false,
        poWlaczeniu: function () { ustaw(true); zamknijIWroc(); komunikat(PROFIL.wlaczona); },
        poOdlozeniu: zamknijIWroc
      });
      miejsce.appendChild(k);
      if (typeof k.focus === "function") k.focus();
    });
    we.addEventListener("change", function () {
      if (wlaczona !== true) return;
      we.disabled = true;
      return wylacz(o.sb).then(function (r) {
        we.disabled = false;
        if (r.ok) { ustaw(false); komunikat(PROFIL.wylaczona); return; }
        ustaw(true);
        komunikat(r.blad);
      });
    });
    return {
      odswiez: function () {
        return stan(o.sb).then(function (s) { zamknijKarte(); ustaw(s.wlaczona); return s; });
      }
    };
  }

  g.BM_ZGODA_ANALIZY = {
    KARTA: KARTA, PROFIL: PROFIL, NUMERY: NUMERY, KLUCZ: KLUCZ, BLAD_ZAPISU: BLAD_ZAPISU,
    dzien: dzien, stan: stan, wlacz: wlacz, wylacz: wylacz, odlozonaDnia: odlozonaDnia, odloz: odloz,
    czyPokazacKarte: czyPokazacKarte, karta: karta, przedPytaniem: przedPytaniem, przelacznik: przelacznik
  };
})(globalThis);
