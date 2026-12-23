// Karta „To ten sam trening?” na ekranie Dziś (blizna 642). Zegarek przysłał bieg, który może być wpisem zrobionym wcześniej z ręki. Decyduje zawodnik.
// Zasady i zapis są w bazie (migracja 20261285: powtorki_moje, powtorka_odpowiedz, powtorka_cofnij). Tu jest tylko pytanie, odpowiedź i cofnięcie.
// Dopóki nie ma odpowiedzi, nic się nie zmienia. Bez migracji, bez sieci i bez pytań karty nie ma.
// Pokazujemy jedno pytanie naraz (baza oddaje najwyżej 5). Udzielona odpowiedź stoi pod spodem przez dobę z przyciskiem „Cofnij”; „OK” chowa ją na tym urządzeniu.
// Plik BEZ import/export, jak js/zgoda-analizy.mjs: działa jako zwykły <script src> i jako moduł w testach. Bez innerHTML: wszystko przez textContent.
(function (g) {
  "use strict";
  var TEKST = Object.freeze({
    tytul: "To ten sam trening?",
    tenSam: "To ten sam trening",
    osobny: "To osobny trening",
    zaden: "Żaden, to osobny trening",
    cofnij: "Cofnij",
    ok: "OK",
    blad: "Nie udało się zapisać. Spróbuj ponownie.",
    zmienione: "Te treningi już się zmieniły. Pokazujemy aktualne."
  });
  var KLUCZ = "bm_powtorki_ok", STREFA = "Europe/Warsaw";
  var CSS = ".pw-karta{display:flex;flex-direction:column;gap:var(--st-odstep-3);margin:var(--st-odstep-2) var(--st-odstep-4) 0}" +
    "html.dzis-nowy .pw-karta{margin-top:max(var(--st-odstep-2),env(safe-area-inset-top,0px))}" +   // nowe Dziś nie ma paska u góry, a w aplikacji na iPhonie treść zaczyna się pod zegarem
    ".pw-karta:focus{outline:none}.pw-karta .st-podpis{color:var(--st-tekst2)}.pw-karta .st-tytul,.pw-karta p{margin:0}.pw-karta p{overflow-wrap:anywhere}.pw-karta .st-tekst b{color:var(--st-tekst);font-weight:600}" +
    ".pw-rzad{display:flex;flex-wrap:wrap;gap:var(--st-odstep-2)}.pw-rzad .st-przycisk{flex:1 1 140px}" +
    ".pw-rzad .pw-wpis{flex:1 1 100%;padding:var(--st-odstep-2) var(--st-odstep-3);justify-content:flex-start;text-align:left;line-height:1.35;overflow-wrap:anywhere}" +
    ".pw-blad{font:500 13px/1.4 var(--st-font-tekst);color:var(--st-blad)}.pw-blad[hidden]{display:none}" +
    ".pw-odp{display:flex;align-items:center;flex-wrap:wrap;gap:var(--st-odstep-2)}.pw-odp p{flex:1 1 180px}" +
    ".pw-odp button{min-width:44px;min-height:44px;padding:0 var(--st-odstep-3);border:0;background:none;font:600 14px/1 var(--st-font-tekst);color:var(--st-akcent3);cursor:pointer}" +
    ".pw-odp button:focus-visible{outline:2px solid var(--st-akcent3);outline-offset:-2px}.pw-odp button:disabled{opacity:.45}";

  function czesci(t) {
    var cz = {};
    new Intl.DateTimeFormat("en-GB", { timeZone: STREFA, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(t).forEach(function (p) { cz[p.type] = p.value; });
    return cz;
  }
  function numerDnia(cz) { return Date.UTC(+cz.year, +cz.month - 1, +cz.day) / 86400000; }
  /** „dziś o 7:30”, „wczoraj o 19:00”, „21.12 o 7:30” czasu polskiego; nieczytelna chwila = "". */
  function kiedy(chwila, teraz) {
    var t = new Date(chwila);
    if (chwila == null || !isFinite(t.getTime())) return "";
    var a = czesci(t), ile = numerDnia(czesci(teraz)) - numerDnia(a);
    return (ile === 0 ? "dziś" : ile === 1 ? "wczoraj" : Number(a.day) + "." + a.month) + " o " + Number(a.hour) + ":" + a.minute;
  }
  function km(n) { var x = Number(n); return x > 0 ? String(Math.round(x * 100) / 100).replace(".", ",") + " km" : ""; }
  function polacz(lista) { return lista.filter(function (x) { return x != null && String(x).trim() !== ""; }).join(", "); }
  function opisWpisu(w, teraz) {
    var z = kiedy(w.zapisany, teraz);
    return polacz([w.typ, km(w.km), w.czas, z && "zapisany " + z]) + (w.opis ? " („" + w.opis + "”)" : "");
  }
  function opisBiegu(p, teraz) { return polacz([kiedy(p.start, teraz), km(p.km), p.czas]); }
  /** Tylko dane w znanym kształcie; reszta odpada, zamiast psuć kartę. */
  function lista(x) { return Array.isArray(x) ? x.filter(function (e) { return e && typeof e === "object" && typeof e.id === "string" && e.id; }) : []; }

  /** kontener: pusty element; o: { sb, poZmianie(), komunikat(tekst), schowek, teraz() }. Zwraca { odswiez() }. */
  function karta(kontener, o) {
    var dok = kontener.ownerDocument, nr = 0, zajete = false, naKarte = false, guziki = [], blad = null;
    function teraz() { return o.teraz ? o.teraz() : new Date(); }
    function el(tag, klasa, tekst) { var e = dok.createElement(tag); if (klasa) e.className = klasa; if (tekst != null) e.textContent = tekst; return e; }
    function zdanie(przed, wazne) { var p = el("p", "st-tekst", przed); p.appendChild(el("b", null, wazne)); p.appendChild(el("span", null, ".")); return p; }
    function guzik(klasa, tekst, fn) { var b = el("button", klasa, tekst); b.type = "button"; b.addEventListener("click", fn); guziki.push(b); return b; }
    function wolaj(nazwa, dane) {
      return Promise.resolve().then(function () { return o.sb.rpc(nazwa, dane); }).then(function (r) { return r && !r.error ? r.data : null; }, function () { return null; });
    }
    function ustawStyl() {
      if (dok.getElementById("bm-powtorki-styl")) return;
      var s = el("style", null, CSS); s.id = "bm-powtorki-styl"; dok.head.appendChild(s);
    }
    // Pamięć przeglądarki bywa zablokowana i rzuca już przy odczycie. Wtedy udzielona odpowiedź po prostu stoi do końca doby.
    function schowane() {
      try { var l = JSON.parse((o.schowek || g.localStorage).getItem(KLUCZ) || "[]"); return Array.isArray(l) ? l.map(String) : []; } catch (e) { return []; }
    }
    function schowaj(id) {
      try { (o.schowek || g.localStorage).setItem(KLUCZ, JSON.stringify(schowane().filter(function (x) { return x !== id; }).concat(id).slice(-20))); } catch (e) {}
    }

    /** Jedna zmiana naraz: na czas zapisu przyciski karty stoją. Sukces = świeże dane z bazy i odświeżony ekran, błąd = zdanie w karcie. */
    function wyslij(nazwa, dane, dobre) {
      if (zajete) return Promise.resolve();
      zajete = true; blad.hidden = true;
      guziki.forEach(function (b) { b.disabled = true; });
      return wolaj(nazwa, dane).then(function (wynik) {
        zajete = false;
        if (dobre.indexOf(wynik) < 0 && wynik !== "nieaktualne") {
          blad.textContent = TEKST.blad; blad.hidden = false;
          guziki.forEach(function (b) { b.disabled = false; });
          return;
        }
        naKarte = true;   // po odpowiedzi klawiatura i czytnik ekranu zostają przy karcie
        if (wynik === "nieaktualne" && o.komunikat) o.komunikat(TEKST.zmienione);
        if (wynik !== "osobny" && o.poZmianie) o.poZmianie();
        return odswiez();
      });
    }

    function pytanie(pudlo, p, zostalo) {
      var t = teraz(), wpisy = lista(p.wpisy), jeden = wpisy.length === 1, rzad = el("div", "pw-rzad");
      function odpowiedz(wpis) { return function () { return wyslij("powtorka_odpowiedz", { p_zegarek: p.id, p_wpis: wpis }, ["polaczony", "osobny"]); }; }
      pudlo.appendChild(el("h2", "st-tytul", TEKST.tytul));
      pudlo.appendChild(zdanie("Zegarek przysłał " + (p.bieg ? "bieg" : "trening") + ": ", opisBiegu(p, t)));
      if (jeden) {
        pudlo.appendChild(zdanie("Masz już podobny wpis: ", opisWpisu(wpisy[0], t)));
        rzad.appendChild(guzik("st-przycisk", TEKST.tenSam, odpowiedz(wpisy[0].id)));
        rzad.appendChild(guzik("st-przycisk st-przycisk--drugi", TEKST.osobny, odpowiedz(null)));
      } else {
        pudlo.appendChild(el("p", "st-tekst", "Masz już podobne wpisy. Który opisuje ten sam trening?"));
        wpisy.forEach(function (w) { rzad.appendChild(guzik("st-przycisk st-przycisk--drugi pw-wpis", opisWpisu(w, t), odpowiedz(w.id))); });
        rzad.appendChild(guzik("st-przycisk st-przycisk--drugi pw-wpis", TEKST.zaden, odpowiedz(null)));
      }
      pudlo.appendChild(rzad);
      pudlo.appendChild(el("p", "st-podpis", "Dopóki nie odpowiesz, liczymy " + (jeden ? "oba" : "wszystkie") + "." + (zostalo > 0 ? " Jeszcze " + zostalo + (zostalo === 1 ? " pytanie." : " pytania.") : "")));
    }
    function odpowiedz(pudlo, d) {
      var w = el("div", "pw-odp"), opis = opisBiegu(d, teraz());
      var cofnij = guzik("", TEKST.cofnij, function () { return wyslij("powtorka_cofnij", { p_zegarek: d.id }, ["cofniety"]); });
      var ok = guzik("", TEKST.ok, function () { schowaj(d.id); naKarte = true; return odswiez(); });
      cofnij.setAttribute("aria-label", TEKST.cofnij + " odpowiedź: " + opis);
      ok.setAttribute("aria-label", TEKST.ok + ", ukryj odpowiedź: " + opis);
      w.appendChild(el("p", "st-tekst", (d.decyzja === "ten_sam" ? "Został jeden wpis: " : "Osobny trening: ") + opis + "."));
      w.appendChild(cofnij); w.appendChild(ok); pudlo.appendChild(w);
    }
    function rysuj(dane) {
      var ukryte = schowane();
      var pytania = lista(dane && dane.pytania).filter(function (p) { return lista(p.wpisy).length > 0; });
      var udzielone = lista(dane && dane.cofnij).filter(function (d) { return ukryte.indexOf(d.id) < 0; });
      if (kontener.contains(dok.activeElement)) naKarte = true;   // odświeżenie z dziennikiem nie wyrzuca klawiatury z karty
      kontener.textContent = ""; guziki = [];
      kontener.hidden = !pytania.length && !udzielone.length;
      if (kontener.hidden) { naKarte = false; return; }
      ustawStyl();
      var pudlo = el("section", "st-karta pw-karta");
      pudlo.setAttribute("aria-label", TEKST.tytul); pudlo.tabIndex = -1;
      if (pytania.length) pytanie(pudlo, pytania[0], pytania.length - 1);
      udzielone.forEach(function (d) { odpowiedz(pudlo, d); });
      blad = el("p", "pw-blad"); blad.setAttribute("role", "alert"); blad.hidden = true; pudlo.appendChild(blad);
      kontener.appendChild(pudlo);
      if (naKarte) { naKarte = false; pudlo.focus(); }
    }
    function odswiez() {
      var moj = ++nr;
      return wolaj("powtorki_moje", {}).then(function (dane) { if (moj === nr && !zajete) rysuj(dane); });
    }
    return { odswiez: odswiez };
  }

  g.BM_POWTORKI = { TEKST: TEKST, KLUCZ: KLUCZ, kiedy: kiedy, km: km, opisWpisu: opisWpisu, karta: karta };
})(globalThis);
