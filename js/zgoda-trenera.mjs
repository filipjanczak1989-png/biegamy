// Zgoda zawodnika na wgląd trenera w dane o zdrowiu (blizna 653, Privacy Shield II): zgoda nr 4 w tabeli zgody (migracje 20261280 i 20261291).
// Relacja trenerska nie zastępuje zgody: bez niej trener ma widzieć plan, kilometry, czas i tempo, a tętna, snu, odczuć i zgłoszeń bólu nie.
// „Włącz” zapisuje zgodę nr 4 przez zgody_wyraz z wersją tekstu karty; konto i czas bierze baza. „Nie teraz” niczego nie zapisuje.
// Wyłączenie jednym kliknięciem (zgody_wycofaj). Zmiana trenera wycofuje zgodę w bazie (wyzwalacz z 20261291), więc karta wraca przy nowym trenerze.
// ⚠️ TEKST KARTY CZEKA NA PRAWNIKA I DYREKTORA. Dopóki ZATWIERDZONA jest false, wlacz() odmawia i żadna strona nie może zebrać zgody na tekst roboczy.
//    Zatwierdzenie = zmiana ZATWIERDZONA na true w osobnym commicie z decyzją (docs/prywatnosc/status-wdrozen.md); zmiana tekstu = nowa wersja.
// Plik BEZ import/export, jak js/zgoda-analizy.mjs: działa jako zwykły <script src> i jako moduł w testach. Bez innerHTML: wszystko przez textContent.
// Jeszcze NIE jest podpięty do żadnej strony (podpięcie: docs/prywatnosc/zgoda-trenera-projekt.md).
(function (g) {
  "use strict";
  var ZATWIERDZONA = false;
  var NR = 4;
  var KARTA = Object.freeze({
    wersja: "trener-zdrowie-1",
    tekst: "Twój trener zobaczy Twoje tętno, sen, odczucia po treningu i zgłoszenia bólu, żeby lepiej prowadzić Twój trening. Bez tej zgody widzi plan, kilometry, czas i tempo.",
    wiecej: "Więcej",
    adres: "privacy.html#zdrowie",
    wlacz: "Włącz",
    nieTeraz: "Nie teraz"
  });
  var PROFIL = Object.freeze({
    nazwa: "Dane o zdrowiu dla trenera",
    opis: "Trener widzi Twoje tętno, sen, odczucia po treningu i zgłoszenia bólu.",
    wlaczona: "Trener widzi Twoje dane o zdrowiu",
    wylaczona: "Trener nie widzi Twoich danych o zdrowiu"
  });
  var TRENER = Object.freeze({
    brakZgody: "Zawodnik nie udostępnia danych o zdrowiu.",
    nieWiadomo: "Nie udało się sprawdzić, czy zawodnik udostępnia dane o zdrowiu."
  });
  var BLAD_ZAPISU = "Nie udało się zapisać. Spróbuj ponownie.";
  var BLAD_TEKSTU = "Ta zgoda nie jest jeszcze dostępna.";

  /** Stan z bazy (RLS: tylko własne wiersze): { wlaczona: true | false } albo { wlaczona: null }, gdy nie wiadomo (brak tabeli, błąd sieci). */
  function stan(sb) {
    return Promise.resolve().then(function () {
      return sb.from("zgody").select("nr, wersja").eq("nr", NR).is("wycofana", null);
    }).then(function (r) {
      if (!r || r.error || !Array.isArray(r.data)) return { wlaczona: null };
      return { wlaczona: r.data.some(function (w) { return Number(w && w.nr) === NR; }) };
    }, function () { return { wlaczona: null }; });
  }
  function wynikRpc(oczekiwany) {
    return function (r) { return r && !r.error && r.data === oczekiwany ? { ok: true } : { ok: false, blad: BLAD_ZAPISU }; };
  }
  function bladRpc() { return { ok: false, blad: BLAD_ZAPISU }; }
  /** Zapis zgody. Przy niezatwierdzonym tekście nie woła bazy wcale. */
  function wlacz(sb) {
    if (ZATWIERDZONA !== true) return Promise.resolve({ ok: false, blad: BLAD_TEKSTU });
    return Promise.resolve().then(function () {
      return sb.rpc("zgody_wyraz", { p_numery: [NR], p_wersja: KARTA.wersja });
    }).then(wynikRpc("zapisane"), bladRpc);
  }
  /** Wycofanie działa zawsze, także gdy tekst nie jest zatwierdzony: cofnąć zgodę musi być łatwiej niż ją dać. */
  function wylacz(sb) {
    return Promise.resolve().then(function () {
      return sb.rpc("zgody_wycofaj", { p_numery: [NR] });
    }).then(wynikRpc("wycofane"), bladRpc);
  }
  /** Panel trenera: czy zawodnik udostępnia dane o zdrowiu. { udostepnia: true | false | null, komunikat }.
      null = nie wiadomo (funkcji jeszcze nie ma, błąd sieci, cudzy zawodnik): wtedy NIE pokazujemy danych i NIE piszemy „brak danych”. */
  function stanDlaTrenera(sb, athleteId) {
    return Promise.resolve().then(function () {
      return sb.rpc("zgoda_trenera_zdrowie_stan", { p_athlete_id: athleteId });
    }).then(function (r) {
      if (!r || r.error || (r.data !== true && r.data !== false)) return { udostepnia: null, komunikat: TRENER.nieWiadomo };
      return r.data ? { udostepnia: true, komunikat: "" } : { udostepnia: false, komunikat: TRENER.brakZgody };
    }, function () { return { udostepnia: null, komunikat: TRENER.nieWiadomo }; });
  }
  /** Czy pokazać kartę zawodnikowi: ma trenera, zgoda na pewno wyłączona, tekst zatwierdzony. */
  function czyPokazacKarte(st, maTrenera) {
    return ZATWIERDZONA === true && maTrenera === true && !!st && st.wlaczona === false;
  }

  /** Karta zgody (element do wstawienia). o: { sb, poWlaczeniu, poOdlozeniu }. */
  function karta(dok, o) {
    o = o || {};
    var el = dok.createElement("div");
    el.className = "st-karta zg-karta";
    el.setAttribute("role", "group");
    el.setAttribute("aria-label", PROFIL.nazwa);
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
    nie.addEventListener("click", function () { if (typeof o.poOdlozeniu === "function") o.poOdlozeniu(); });
    return el;
  }

  var api = Object.freeze({ NR: NR, KARTA: KARTA, PROFIL: PROFIL, TRENER: TRENER, zatwierdzona: function () { return ZATWIERDZONA === true; },
    stan: stan, wlacz: wlacz, wylacz: wylacz, stanDlaTrenera: stanDlaTrenera, czyPokazacKarte: czyPokazacKarte, karta: karta });
  g.BM_ZGODA_TRENERA = api;
})(globalThis);
