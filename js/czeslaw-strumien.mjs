// Głos Czesława strumieniem (blizna 625b): nagranie gra od pierwszych kawałków odpowiedzi funkcji, bez czekania na cały plik.
// Plik BEZ import/export. Zależności (MediaSource, Audio, URL, zegar) są podawane z zewnątrz, żeby odtwarzanie dało się sprawdzić bez przeglądarki.
(function (g) {
  "use strict";
  var TYP = "audio/mpeg";

  /** Czy przeglądarka umie grać nagranie w miarę przychodzenia (inaczej strona pobiera całość jak dotąd). */
  function mozna(srodowisko, cialo) {
    try {
      var M = srodowisko && srodowisko.MediaSource;
      return typeof M.isTypeSupported === "function" && M.isTypeSupported(TYP) === true && !!cialo && typeof cialo.getReader === "function";
    } catch (e) { return false; }
  }

  function dopisz(bufor, kawalek) {
    return new Promise(function (dalej, blad) {
      function sprzataj() { bufor.removeEventListener("updateend", ok); bufor.removeEventListener("error", zle); }
      function ok() { sprzataj(); dalej(); }
      function zle() { sprzataj(); blad(new Error("bufor")); }
      bufor.addEventListener("updateend", ok); bufor.addEventListener("error", zle);
      bufor.appendBuffer(kawalek);
    });
  }

  /** o: { cialo, MediaSource, Audio, URL, zegar: { setTimeout, clearTimeout }, ciszaMs, czyAktualne(), naOdtwarzacz(a), naDzwiek(), naKoniec(), naUrwanie(powod) }.
      Oddaje obietnicę: { ok: true } gdy nagranie zaczęło grać (albo rozmowa poszła dalej i nie ma już czego grać), { ok: false, powod } gdy nie zagrało nic
      i scena ma czytać głosem zapasowym. Gdy strumień urwie się PO starcie, gra to, co doszło, i kończy zwykłym naKoniec (dwa głosy naraz są wykluczone). */
  function graj(o) {
    return new Promise(function (oddaj) {
      var zrodlo = new o.MediaSource(), adres = o.URL.createObjectURL(zrodlo), a = new o.Audio(adres);
      var zaczete = false, skonczone = false, oddane = false, przeczytane = false, czytnik = null, czas = null;
      function wynik(w) { if (!oddane) { oddane = true; oddaj(w); } }
      function cisza(wlacz) {
        if (czas !== null) { o.zegar.clearTimeout(czas); czas = null; }
        if (wlacz) czas = o.zegar.setTimeout(function () { czas = null; awaria("czas minął (strumień nagrania)"); }, o.ciszaMs);
      }
      function zamknij() {
        skonczone = true; cisza(false);
        try { if (czytnik) czytnik.cancel().catch(function () {}); } catch (e) {}
        try { o.URL.revokeObjectURL(adres); } catch (e2) {}
      }
      function koniec() { if (skonczone) return; zamknij(); o.naKoniec(); }
      function porzuc() { if (skonczone) return; zamknij(); try { a.pause(); } catch (e) {} wynik({ ok: true }); }
      function awaria(powod) {
        if (skonczone) return;
        if (!zaczete) { zamknij(); try { a.pause(); } catch (e) {} wynik({ ok: false, powod: powod }); return; }
        cisza(false);
        try { o.naUrwanie(powod); } catch (e2) {}
        try { if (czytnik) czytnik.cancel().catch(function () {}); } catch (e3) {}
        try { if (zrodlo.readyState === "open") { zrodlo.endOfStream(); return; } } catch (e4) {}
        try { a.pause(); } catch (e5) {}
        koniec();
      }
      a.onended = koniec;
      a.onerror = function () { if (zaczete) koniec(); else awaria("błąd odtwarzania"); };
      a.onplaying = function () { if (!skonczone && o.czyAktualne()) o.naDzwiek(); };
      a.onpause = function () { if (!o.czyAktualne()) porzuc(); };
      o.naOdtwarzacz(a);
      zrodlo.addEventListener("sourceopen", async function () {
        try {
          var bufor = zrodlo.addSourceBuffer(TYP), puszczone = false;
          czytnik = o.cialo.getReader();
          for (;;) {
            cisza(true);
            var k = await czytnik.read();
            if (skonczone) return;
            if (!o.czyAktualne()) { porzuc(); return; }
            if (k.done) break;
            await dopisz(bufor, k.value);
            if (skonczone) return;
            if (!o.czyAktualne()) { porzuc(); return; }
            if (!puszczone) {
              /* Odtwarzanie rusza po pierwszym kawałku i nie wstrzymuje czytania następnych: przeglądarka może potrzebować więcej danych, żeby zacząć. */
              puszczone = true;
              Promise.resolve(a.play()).then(function () { if (skonczone) return; zaczete = true; if (przeczytane) cisza(false); wynik({ ok: true }); }, function () { awaria("błąd odtwarzania"); });
            }
          }
          przeczytane = true;
          if (!puszczone) { awaria("puste nagranie"); return; }
          /* Całość doszła, ale odtwarzanie jeszcze nie ruszyło: licznik ciszy pilnuje dalej, żeby scena nie została bez głosu. */
          if (zaczete) cisza(false);
          if (zrodlo.readyState === "open") zrodlo.endOfStream();
        } catch (e) { awaria(zaczete ? "strumień urwany" : "błąd odtwarzania"); }
      }, { once: true });
      cisza(true);
    });
  }

  /** Odpowiedź mózgu liniami JSON (blizna 625c): każda pełna linia trafia do naObiekt(obiekt) w kolejności przychodzenia; linia, która nie jest obiektem JSON, jest pomijana.
      Obietnica kończy się razem ze strumieniem i oddaje liczbę przyjętych obiektów; błąd czytania kończy ją odrzuceniem. */
  function czytajLinie(cialo, naObiekt, Dekoder) {
    var czytnik = cialo.getReader(), dekoder = new Dekoder(), bufor = "", ile = 0;
    function linia(tekst) {
      var t = tekst.trim(), x = null;
      /* Strumień zdarzeń (blizna 625d): obiekt idzie w linii "data: {...}". Pusta linia, komentarz ":" i inne pola (event:, id:) nie niosą obiektu. */
      if (t.indexOf("data:") === 0) t = t.slice(5).trim();
      try { x = JSON.parse(t); } catch (e) { return; }
      if (x && typeof x === "object" && !Array.isArray(x)) { ile++; naObiekt(x); }
    }
    function krok() {
      return czytnik.read().then(function (k) {
        if (k.done) { bufor += dekoder.decode(); linia(bufor); return ile; }
        bufor += dekoder.decode(k.value, { stream: true });
        for (var i = bufor.indexOf("\n"); i >= 0; i = bufor.indexOf("\n")) { linia(bufor.slice(0, i)); bufor = bufor.slice(i + 1); }
        return krok();
      });
    }
    return krok();
  }

  g.CzeslawStrumien = { TYP: TYP, mozna: mozna, graj: graj, czytajLinie: czytajLinie };
})(globalThis);
