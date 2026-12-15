// Demo Czesława (paczka 612, etap D1): scena rozmowy z postacią na ekranie studia. Przytrzymaj przycisk i mów (rozpoznawanie mowy Chrome, pl-PL), odpowiedź na głos
// (głos zdalny, gdy strona go poda, inaczej wbudowany głos przeglądarki), usta poruszają się w czasie mówienia, napisy pokazują pytanie i odpowiedź.
// Plan B: gotowe wejścia z js/czeslaw-kwestie.js (przyciski, klawisze 1-9, dopasowanie słów) przy braku sieci, błędzie albo ciszy mózgu dłuższej niż 6 s i po limicie dziennym.
// Plik BEZ import/export. Wszystko, co przychodzi z mikrofonu albo z modelu, trafia na ekran wyłącznie przez textContent. Nic nie jest zapisywane ani wysyłane poza funkcję `pytaj`.
// Zależności (rozpoznawanie, synteza, zegar, sieć) są podawane z zewnątrz, żeby scenę dało się sprawdzić bez przeglądarki.
(function (g) {
  "use strict";
  var CZEKAJ_NA_MOZG_MS = 6000, HISTORIA_MAX = 6, PYTANIE_MAX = 500, USTA_MS = 110, USTA_KSZTALTOW = 5, DLUGI_OD = 160;
  var STANY = { gotowy: "Przytrzymaj przycisk i mów", slucham: "Słucham…", mysle: "Myślę…", mowie: "Mówię…" };

  /** Małe litery, bez polskich znaków i interpunkcji, pojedyncze spacje. */
  function normalizuj(s) {
    return String(s == null ? "" : s).toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  }
  /** Wejście pasujące do pytania albo null. Słowo-klucz pasuje do początku wyrazu (kilka wyrazów: do fragmentu zdania). Wygrywa wyższy priorytet, potem dłuższe słowo-klucz. */
  function dopasujKwestie(tekst, kwestie, zDoAkceptacji) {
    var t = " " + normalizuj(tekst) + " ", najl = null, wynik = -1;
    if (t.length < 3) return null;
    (kwestie || []).forEach(function (k) {
      if (k.doAkceptacji && zDoAkceptacji === false) return;
      (k.slowa || []).forEach(function (s) {
        var n = normalizuj(s);
        if (!n || t.indexOf(" " + n) < 0) return;
        var w = (Number(k.priorytet) || 0) * 1000 + n.length;
        if (w > wynik) { wynik = w; najl = k; }
      });
    });
    return najl;
  }
  /** Zdania do czytania pojedynczo (długie wypowiedzi głosem sieciowym Chrome się urywają). */
  function podzielNaZdania(tekst) {
    var t = String(tekst == null ? "" : tekst).replace(/\s+/g, " ").trim();
    if (!t) return [];
    return (t.match(/[^.!?…]+[.!?…]*/g) || [t]).map(function (z) { return z.trim(); }).filter(Boolean);
  }
  /** Polski głos z listy urządzenia albo null. Bez sieci tylko głos lokalny. Mechaniczny eSpeak na końcu kolejki. */
  function wybierzGlos(glosy, bezSieci) {
    var pl = (glosy || []).filter(function (v) { return v && /^pl([-_]|$)/i.test(String(v.lang || "")); });
    if (bezSieci) pl = pl.filter(function (v) { return v.localService === true; });
    if (!pl.length) return null;
    function ocena(v) { return (/espeak/i.test(String(v.name || "")) ? 0 : 10) + (v.localService === true ? 1 : 0); }
    return pl.slice().sort(function (a, b) { return ocena(b) - ocena(a); })[0];
  }
  /** Komunikat po polsku dla błędu rozpoznawania; { tekst, pisz } (pisz = pokaż pole do wpisania pytania). */
  function komunikatRozpoznawania(kod) {
    var k = String(kod || "");
    if (k === "not-allowed" || k === "service-not-allowed") return { tekst: "Mikrofon jest zablokowany. Zezwól na mikrofon w przeglądarce albo wpisz pytanie.", pisz: true };
    if (k === "language-not-supported") return { tekst: "Ta przeglądarka nie rozpoznaje mowy po polsku. Wpisz pytanie.", pisz: true };
    if (k === "network") return { tekst: "Rozpoznawanie mowy wymaga internetu. Wybierz gotowe wejście albo wpisz pytanie.", pisz: true };
    if (k === "audio-capture") return { tekst: "Nie widzę mikrofonu. Podłącz go albo wpisz pytanie.", pisz: true };
    if (k === "no-speech" || k === "aborted") return { tekst: "", pisz: false };
    return { tekst: "Rozpoznawanie mowy nie zadziałało. Wpisz pytanie.", pisz: true };
  }
  /** Kształt ust (1..USTA_KSZTALTOW-1) dla kolejnego kroku animacji; 0 = zamknięte. Zależy od tekstu, nie od losu, więc zrzuty są powtarzalne. */
  function ksztaltUst(tekst, krok) {
    var t = String(tekst || " "), c = t.charCodeAt(krok % t.length) || 0;
    return /[\s.,!?…]/.test(t.charAt(krok % t.length)) ? 0 : 1 + (c + krok) % (USTA_KSZTALTOW - 1);
  }
  /** Wiersze do trybu ?diag=1: co ta przeglądarka umie. */
  function diagnoza(srodowisko) {
    var s = srodowisko || {}, glosy = s.glosy || [], pl = glosy.filter(function (v) { return /^pl([-_]|$)/i.test(String(v.lang || "")); });
    var w = [];
    w.push("Rozpoznawanie mowy: " + (s.rozpoznawanie ? "jest" : "BRAK (zostaje pisanie i gotowe wejścia)"));
    w.push("Synteza mowy: " + (s.synteza ? "jest" : "BRAK (zostają napisy)"));
    w.push("Sieć: " + (s.online ? "jest" : "BRAK"));
    w.push("Bezpieczne połączenie (https): " + (s.bezpieczne ? "tak" : "NIE (mikrofon nie zadziała)"));
    w.push("Głosy na urządzeniu: " + glosy.length + ", polskie: " + pl.length);
    pl.forEach(function (v) { w.push("  " + String(v.name || "?") + " [" + String(v.lang) + "] " + (v.localService ? "lokalny (działa bez sieci)" : "sieciowy")); });
    var wyb = wybierzGlos(glosy, false), lok = wybierzGlos(glosy, true);
    w.push("Wybrany głos zapasowy: " + (wyb ? String(wyb.name) : "BRAK polskiego głosu"));
    w.push("Głos bez internetu: " + (lok ? String(lok.name) : "BRAK (bez sieci tylko napisy)"));
    return w;
  }

  /** o: { el: { postac, przycisk, stan, pytanie, odpowiedz, znaczek, kwestie, pisz, pole }, kwestie, rozpoznawanie(), synteza, Wypowiedz, pytaj(tekst, historia), glosZdalny(tekst), online(), zegar, mozg } */
  function scena(o) {
    var el = o.el, K = o.kwestie || {}, zegar = o.zegar || g;
    var s = { stan: "gotowy", rec: null, tekst: "", historia: [], mowa: 0, usta: null, planB: "" };
    var lista = (K.KWESTIE || []).filter(function (k) { return !k.doAkceptacji || K.POKAZUJ_DO_AKCEPTACJI !== false; });

    function ustawStan(n) {
      s.stan = n;
      if (el.stan) el.stan.textContent = STANY[n];
      if (el.postac) el.postac.setAttribute("data-stan", n);
      if (el.przycisk) el.przycisk.setAttribute("aria-pressed", n === "slucham" ? "true" : "false");
    }
    function usta(n) { if (el.postac) el.postac.setAttribute("data-usta", String(n)); }
    function znaczek(powod) {
      s.planB = powod || "";
      if (!el.znaczek) return;
      el.znaczek.textContent = powod ? "Gotowe wejścia: " + powod : "";
      el.znaczek.hidden = !powod;
    }
    function pokazPisanie() { if (el.pisz) el.pisz.hidden = false; }

    function zatrzymajMowe() {
      s.mowa++;
      if (s.usta) { zegar.clearInterval(s.usta); s.usta = null; }
      try { if (o.synteza) o.synteza.cancel(); } catch (e) {}
      usta(0);
    }
    function ruszajUstami(tekst) {
      var krok = 0;
      if (s.usta) zegar.clearInterval(s.usta);
      s.usta = zegar.setInterval(function () { usta(ksztaltUst(tekst, krok++)); }, USTA_MS);
    }
    /** Mówi tekst: głos zdalny (gdy jest), inaczej wbudowany zdanie po zdaniu, a bez głosu same napisy z ruchem ust. */
    function mow(tekst) {
      zatrzymajMowe();
      var moje = s.mowa, t = String(tekst || "");
      if (el.odpowiedz) { el.odpowiedz.textContent = t; el.odpowiedz.setAttribute("data-dlugi", t.length > DLUGI_OD ? "1" : "0"); }
      ustawStan("mowie");
      ruszajUstami(t);
      function koniec() {
        if (moje !== s.mowa) return;
        if (s.usta) { zegar.clearInterval(s.usta); s.usta = null; }
        usta(0); ustawStan("gotowy");
      }
      function wbudowany() {
        var glos = o.synteza && o.Wypowiedz ? wybierzGlos(o.synteza.getVoices(), !o.online()) : null;
        if (!glos) { zegar.setTimeout(koniec, Math.max(1200, t.length * 60)); return; }
        var zdania = podzielNaZdania(t), i = 0;
        (function nastepne() {
          if (moje !== s.mowa) return;
          if (i >= zdania.length) return koniec();
          var w = new o.Wypowiedz(zdania[i++]);
          w.lang = "pl-PL"; w.voice = glos; w.rate = 0.95; w.pitch = 0.8;
          w.onend = nastepne; w.onerror = nastepne;
          o.synteza.speak(w);
        })();
      }
      Promise.resolve(o.glosZdalny && o.online() ? o.glosZdalny(t, koniec) : false).then(function (zagrane) {
        if (moje !== s.mowa) return;
        if (!zagrane) wbudowany();
      }, function () { if (moje === s.mowa) wbudowany(); });
    }

    function zPlanuB(tekst, powod) {
      znaczek(powod);
      var k = dopasujKwestie(tekst, lista, true);
      mow(k ? k.tekst : K.BEZ_ODPOWIEDZI);
    }
    function odpowiedz(pytanie) {
      var p = String(pytanie || "").replace(/\s+/g, " ").trim().slice(0, PYTANIE_MAX);
      if (el.pytanie) el.pytanie.textContent = p;
      if (!p) { mow(K.NIE_DOSLYSZALEM); return Promise.resolve(); }
      if (!o.mozg || !o.pytaj) { zPlanuB(p, ""); return Promise.resolve(); }
      if (!o.online()) { zPlanuB(p, "brak internetu"); return Promise.resolve(); }
      ustawStan("mysle");
      var moje = ++s.mowa, zaPozno = false;
      var limit = new Promise(function (ok) { zegar.setTimeout(function () { zaPozno = true; ok({ czas: true }); }, CZEKAJ_NA_MOZG_MS); });
      return Promise.race([Promise.resolve().then(function () { return o.pytaj(p, s.historia.slice()); }), limit]).then(function (r) {
        if (moje !== s.mowa) return;
        if (r && r.ok && typeof r.odpowiedz === "string" && r.odpowiedz.trim()) {
          znaczek("");
          s.historia.push({ pytanie: p, odpowiedz: r.odpowiedz });
          if (s.historia.length > HISTORIA_MAX) s.historia = s.historia.slice(-HISTORIA_MAX);
          mow(r.odpowiedz);
        } else zPlanuB(p, r && r.limit ? "limit dzienny rozmów" : zaPozno ? "brak odpowiedzi w 6 sekund" : "błąd połączenia");
      }, function () { if (moje === s.mowa) zPlanuB(p, "błąd połączenia"); });
    }

    function nacisnij() {
      if (s.stan === "slucham") return;
      zatrzymajMowe();
      s.tekst = "";
      if (el.pytanie) el.pytanie.textContent = "";
      var rec = o.rozpoznawanie ? o.rozpoznawanie() : null;
      if (!rec) { pokazPisanie(); if (el.odpowiedz) el.odpowiedz.textContent = komunikatRozpoznawania(o.online() ? "" : "network").tekst; ustawStan("gotowy"); return; }
      s.rec = rec;
      rec.lang = "pl-PL"; rec.interimResults = true; rec.continuous = true; rec.maxAlternatives = 1;
      var blad = "";
      rec.onresult = function (ev) {
        var t = "";
        for (var i = 0; i < ev.results.length; i++) t += ev.results[i][0].transcript + " ";
        s.tekst = t.replace(/\s+/g, " ").trim();
        if (el.pytanie) el.pytanie.textContent = s.tekst;
      };
      rec.onerror = function (ev) { blad = String((ev && ev.error) || "inny"); };
      rec.onend = function () {
        if (s.rec !== rec) return;
        s.rec = null;
        var k = blad ? komunikatRozpoznawania(blad) : null;
        if (k && k.pisz) { pokazPisanie(); if (el.odpowiedz) el.odpowiedz.textContent = k.tekst; ustawStan("gotowy"); return; }
        odpowiedz(s.tekst);
      };
      ustawStan("slucham");
      try { rec.start(); } catch (e) { s.rec = null; pokazPisanie(); ustawStan("gotowy"); }
    }
    function pusc() {
      if (s.stan !== "slucham" || !s.rec) return;
      try { s.rec.stop(); } catch (e) {}
    }
    function kwestia(i) {
      var k = lista[i];
      if (!k) return;
      if (s.rec) { var r = s.rec; s.rec = null; try { r.abort(); } catch (e) {} }
      if (el.pytanie) el.pytanie.textContent = "";
      mow(k.tekst);
    }

    function start() {
      if (el.kwestie) {
        lista.forEach(function (k, i) {
          var b = g.document.createElement("button");
          b.type = "button"; b.className = "cz-kwestia";
          b.textContent = (i < 9 ? (i + 1) + ". " : "") + k.przycisk;
          b.addEventListener("click", function () { kwestia(i); });
          el.kwestie.appendChild(b);
        });
      }
      if (el.przycisk) {
        el.przycisk.addEventListener("pointerdown", function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); nacisnij(); });
        ["pointerup", "pointercancel", "pointerleave"].forEach(function (n) { el.przycisk.addEventListener(n, pusc); });
      }
      if (el.pisz) el.pisz.addEventListener("submit", function (ev) {
        if (ev && ev.preventDefault) ev.preventDefault();
        var t = el.pole ? el.pole.value : "";
        if (el.pole) el.pole.value = "";
        zatrzymajMowe(); odpowiedz(t);
      });
      ustawStan("gotowy"); usta(0); znaczek("");
    }
    return { start: start, nacisnij: nacisnij, pusc: pusc, kwestia: kwestia, odpowiedz: odpowiedz, mow: mow, stan: function () { return s.stan; }, historia: function () { return s.historia.slice(); }, lista: lista };
  }

  g.BM_CZESLAW = { normalizuj: normalizuj, dopasujKwestie: dopasujKwestie, podzielNaZdania: podzielNaZdania, wybierzGlos: wybierzGlos, komunikatRozpoznawania: komunikatRozpoznawania,
    ksztaltUst: ksztaltUst, diagnoza: diagnoza, scena: scena, CZEKAJ_NA_MOZG_MS: CZEKAJ_NA_MOZG_MS, HISTORIA_MAX: HISTORIA_MAX, PYTANIE_MAX: PYTANIE_MAX, USTA_KSZTALTOW: USTA_KSZTALTOW };
})(globalThis);
