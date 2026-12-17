// czeslaw-trening.mjs (blizna 622): trening prowadzony przez Czesława na stanowisku (czeslaw-demo.html).
// Trener wybiera na ekranie program z zakładki Wzmacnianie i dawkę; dane są te same co w aplikacji (js/cwiczenia-nazwy.mjs: skład,
// opis „po co”, strony ćwiczeń, ustawienia obwodu). Czesław mówi przed treningiem, w trakcie (start, zmiana nogi albo strony w połowie
// pracy, przerwa z następnym ćwiczeniem) i po nim. Przebieg obwodu jak w aplikacji: przygotowanie, praca, przerwa, rundy, dalej i wstecz.
// Bez danych zdrowotnych: żadnej osoby, tętna, odczuć ani zapisu; nic nie idzie do modelu, podsumowanie jest tylko na ekranie.
// Czesław mówi wyłącznie zdania z policzalnej listy kwestie(N): funkcja czeslaw-glos importuje ten plik i zapisuje każde nagranie raz.
// Plik BEZ import/export (zwykły <script src> na stanowisku i import w funkcji). Zegar wstrzykiwany: bez własnego zegara i losu.
(function (g) {
  "use strict";
  var SLOWNIE = ["zero", "jeden", "dwa", "trzy", "cztery", "pięć", "sześć", "siedem", "osiem", "dziewięć", "dziesięć", "jedenaście", "dwanaście",
    "trzynaście", "czternaście", "piętnaście", "szesnaście", "siedemnaście", "osiemnaście", "dziewiętnaście", "dwadzieścia"];
  var CWICZENIE = ["ćwiczenie", "ćwiczenia", "ćwiczeń"], RUNDA = ["runda", "rundy", "rund"];
  var BOL = "Jak coś boli, przerywamy i mówimy trenerowi.";
  var ETAPY = { przygotowanie: "Przygotowanie", praca: "Praca", przerwa: "Przerwa" };
  var DAWKA = ["praca", "przerwa", "rundy"];
  /* Spacja tylko pauzuje; nic niszczącego nie leży pod przypadkowym klawiszem (Esc w pełnym ekranie zamyka pełny ekran, więc w trakcie nie kończy). */
  var KLAWISZE = {
    wybor: "Klawisze: 1–{n} wybór treningu. Esc: powrót do rozmowy.",
    przed: "Enter: zaczynamy. Esc: inny trening.",
    trwa: "Spacja: pauza. Strzałki: wstecz i dalej.",
    po: "Enter: jeszcze raz. T: inny trening. Esc: powrót do rozmowy."
  };

  /** Forma rzeczownika po liczbie: [1, 2–4 (bez 12–14), reszta]. */
  function odmiana(n, formy) {
    if (n === 1) return formy[0];
    var j = n % 10, d = n % 100;
    return j >= 2 && j <= 4 && !(d >= 12 && d <= 14) ? formy[1] : formy[2];
  }
  /** Liczba słownie (0–20, dalej cyframi) w rodzaju rzeczownika: "z" żeński (jedna, dwie), "n" nijaki (jedno). */
  function slownie(n, rodzaj) {
    if (n === 1 && rodzaj === "z") return "jedna";
    if (n === 1 && rodzaj === "n") return "jedno";
    if (n === 2 && rodzaj === "z") return "dwie";
    return Number.isInteger(n) && n >= 0 && n <= 20 ? SLOWNIE[n] : String(n);
  }
  function duza(t) { return t ? t.charAt(0).toUpperCase() + t.slice(1) : ""; }
  function mala(t) { return t ? t.charAt(0).toLowerCase() + t.slice(1) : ""; }
  function bokiem(c) { return c.strony === "noga" ? "nogę" : "stronę"; }

  /* Wszystko, co Czesław mówi w treningu. Formy bez rodzaju: „my” trenera i grupy, tryb rozkazujący, rzeczowniki. */
  var LINIE = {
    wstep: function (p) {
      var n = p.cwiczenia.length;
      return p.nazwa + ". " + (p.poCo ? p.poCo + " " : "") + duza(slownie(n, "n")) + " " + odmiana(n, CWICZENIE) + ", " + slownie(p.rundy, "z") + " " + odmiana(p.rundy, RUNDA) + ". " + BOL;
    },
    przygotowanie: function (c) { return "Przygotowanie. Pierwsze ćwiczenie: " + mala(c.nazwa) + "."; },
    start: function (c) { return c.nazwa + "." + (c.strony ? " Połowa czasu na każdą " + bokiem(c) + "." : "") + " Start!"; },
    zmiana: function (c) { return c.strony === "noga" ? "Zmiana nogi!" : "Zmiana strony!"; },
    przerwa: function (nastepne, koniecRundy) { return (koniecRundy ? "Koniec rundy. " : "") + "Przerwa. Następne ćwiczenie: " + mala(nastepne.nazwa) + "."; },
    koniec: function (calosc) { return "Koniec treningu." + (calosc ? " Dobra robota!" : "") + " Chwila spokojnego oddechu, a dalej prowadzi trener."; },
    pauza: function () { return "Pauza."; },
    wracamy: function () { return "Wracamy."; }
  };

  function zakres(z) { return Array.isArray(z) && z.length === 3 && z.every(Number.isInteger) && z[2] > 0 && z[0] <= z[1] ? z : null; }
  /** Wartość dawki tylko z zakresu suwaka (od, do, krok); inaczej domyślna z pliku. */
  function wDawce(v, z, dom) { return z && Number.isInteger(v) && v >= z[0] && v <= z[1] && (v - z[0]) % z[2] === 0 ? v : dom; }
  function dawkaZ(N, d) {
    var o = (N && N.obwod) || {}, z = o.zakres || {}, x = d || {}, w = { przygotowanie: o.przygotowanie };
    DAWKA.forEach(function (k) { w[k] = wDawce(x[k], zakres(z[k]), o[k]); });
    var dobra = Number.isInteger(w.przygotowanie) && w.przygotowanie > 0 && DAWKA.every(function (k) { return zakres(z[k]) && wDawce(w[k], zakres(z[k]), null) === w[k]; });
    return dobra ? w : null;
  }
  /** Plan treningu: program z pliku (skład, nazwy, strony) i dawka. Brak programu albo zepsute dane = null. */
  function plan(N, id, dawka) {
    var n = N || {}, sklad = n.sklad && Object.prototype.hasOwnProperty.call(n.sklad, id) ? n.sklad[id] : null, d = dawkaZ(n, dawka);
    if (!Array.isArray(sklad) || !d) return null;
    var nazwy = n.cwiczenia || {}, strony = n.strony || {}, cw = [];
    sklad.forEach(function (k) { if (typeof nazwy[k] === "string" && nazwy[k]) cw.push({ id: k, nazwa: nazwy[k], strony: strony[k] === "noga" || strony[k] === "strona" ? strony[k] : "" }); });
    if (!cw.length || cw.length !== sklad.length) return null;
    return { id: id, nazwa: (n.programy && n.programy[id]) || id, poCo: (n.poCo && n.poCo[id]) || "", cwiczenia: cw,
      praca: d.praca, przerwa: d.przerwa, rundy: d.rundy, przygotowanie: d.przygotowanie };
  }
  function programy(N) { return Object.keys((N && N.sklad) || {}).filter(function (id) { return !!plan(N, id); }); }
  /** Czas całego treningu w sekundach: przygotowanie, każda praca i przerwy między nimi (po ostatniej pracy przerwy nie ma). */
  function czasTreningu(p) { var k = p.cwiczenia.length * p.rundy; return p.przygotowanie + k * p.praca + (k - 1) * p.przerwa; }
  function mmss(s) { var m = Math.floor(s / 60), r = s % 60; return m + ":" + (r < 10 ? "0" : "") + r; }

  /** Lista wszystkich zdań treningu dla tych danych: każdy program z każdą liczbą rund, każde ćwiczenie programów w każdym miejscu. */
  function kwestie(N) {
    var w = [], o = (N && N.obwod) || {}, zr = zakres((o.zakres || {}).rundy), cw = {};
    function dodaj(t) { if (t && w.indexOf(t) < 0) w.push(t); }
    if (!zr) return w;
    programy(N).forEach(function (id) {
      for (var r = zr[0]; r <= zr[1]; r += zr[2]) dodaj(LINIE.wstep(plan(N, id, { rundy: r })));
      plan(N, id).cwiczenia.forEach(function (c) { cw[c.id] = c; });
    });
    Object.keys(cw).forEach(function (k) {
      var c = cw[k];
      dodaj(LINIE.przygotowanie(c)); dodaj(LINIE.start(c)); dodaj(LINIE.przerwa(c, false)); dodaj(LINIE.przerwa(c, true));
      if (c.strony) dodaj(LINIE.zmiana(c));
    });
    [true, false].forEach(function (b) { dodaj(LINIE.koniec(b)); });
    dodaj(LINIE.pauza()); dodaj(LINIE.wracamy());
    return w;
  }

  /** Silnik treningu. o: { N, zegar: { setInterval, clearInterval }, mow(tekst), cisza(), naZmiane(stan) }. */
  function silnik(o) {
    var N = o.N || {}, zegar = o.zegar;
    var s = { faza: "rozmowa", plan: null, dawka: dawkaZ(N, null) || { praca: 0, przerwa: 0, rundy: 0, przygotowanie: 0 }, etap: "", idx: 0, runda: 1, sek: 0, sekRazem: 0,
      zmiana: false, pauza: false, zrobione: 0, czasPracy: 0, pominiete: false, calosc: false, timer: null };
    function powiedz(t) { try { if (typeof o.mow === "function") o.mow(t); } catch (e) {} }
    function cisza() { try { if (typeof o.cisza === "function") o.cisza(); } catch (e) {} }
    function zglos() { try { if (typeof o.naZmiane === "function") o.naZmiane(stan()); } catch (e) {} }
    function stopZegar() { if (s.timer !== null) { zegar.clearInterval(s.timer); s.timer = null; } }
    function startZegar() { stopZegar(); s.timer = zegar.setInterval(tik, 1000); }
    function cw(i) { return s.plan.cwiczenia[i]; }
    function ostatnieWRundzie() { return s.idx === s.plan.cwiczenia.length - 1; }
    function nastepne() {
      var i = s.idx + 1, r = s.runda;
      if (i >= s.plan.cwiczenia.length) { i = 0; r++; }
      return r > s.plan.rundy ? null : cw(i);
    }
    function wejdz(etap) {
      s.etap = etap; s.zmiana = false; s.sek = s.sekRazem = s.plan[etap];
      if (etap === "przygotowanie") powiedz(LINIE.przygotowanie(cw(s.idx)));
      else if (etap === "praca") powiedz(LINIE.start(cw(s.idx)));
      else powiedz(LINIE.przerwa(nastepne(), ostatnieWRundzie()));
      zglos();
    }
    function koniec() {
      stopZegar();
      s.faza = "po"; s.etap = ""; s.pauza = false;
      s.calosc = !s.pominiete && s.zrobione >= s.plan.cwiczenia.length * s.plan.rundy;
      powiedz(LINIE.koniec(s.calosc));
      zglos();
    }
    /* Sekunda obwodu jak w aplikacji: czas pracy liczy tylko pracę; w połowie pracy ćwiczenia na jedną nogę albo stronę pada zmiana. */
    function tik() {
      if (s.faza !== "trwa" || s.pauza) return;
      s.sek--;
      if (s.etap === "praca") s.czasPracy++;
      if (s.sek > 0) {
        var c = cw(s.idx);
        if (s.etap === "praca" && c.strony && !s.zmiana && s.sek <= Math.floor(s.sekRazem / 2)) { s.zmiana = true; powiedz(LINIE.zmiana(c)); }
        return zglos();
      }
      if (s.etap === "przygotowanie") return wejdz("praca");
      if (s.etap === "praca") {
        s.zrobione++;
        if (ostatnieWRundzie() && s.runda === s.plan.rundy) return koniec();
        return wejdz("przerwa");
      }
      s.idx++;
      if (s.idx >= s.plan.cwiczenia.length) { s.idx = 0; s.runda++; }
      wejdz("praca");
    }
    function otworz() { stopZegar(); cisza(); s.faza = "wybor"; s.etap = ""; s.pauza = false; zglos(); return true; }
    function wyjdz() { stopZegar(); cisza(); s.faza = "rozmowa"; s.etap = ""; s.pauza = false; zglos(); return true; }
    function wybierz(id) {
      if (s.faza !== "wybor") return false;
      var p = plan(N, id, s.dawka);
      if (!p) return false;
      s.plan = p; s.faza = "przed";
      powiedz(LINIE.wstep(p));
      zglos();
      return true;
    }
    function zmienDawke(nazwa, kierunek) {
      var z = zakres((((N.obwod || {}).zakres) || {})[nazwa]);
      if (s.faza !== "wybor" || DAWKA.indexOf(nazwa) < 0 || !z || (kierunek !== 1 && kierunek !== -1)) return false;
      var v = s.dawka[nazwa] + kierunek * z[2];
      if (v < z[0] || v > z[1]) return false;
      s.dawka[nazwa] = v;
      zglos();
      return true;
    }
    function zacznij() {
      if ((s.faza !== "przed" && s.faza !== "po") || !s.plan) return false;
      s.faza = "trwa"; s.idx = 0; s.runda = 1; s.zrobione = 0; s.czasPracy = 0; s.pominiete = false; s.calosc = false; s.pauza = false;
      wejdz("przygotowanie");
      startZegar();
      return true;
    }
    function pauza() { if (s.faza !== "trwa" || s.pauza) return false; s.pauza = true; stopZegar(); powiedz(LINIE.pauza()); zglos(); return true; }
    function wznow() { if (s.faza !== "trwa" || !s.pauza) return false; s.pauza = false; powiedz(LINIE.wracamy()); startZegar(); zglos(); return true; }
    /* Dalej i wstecz jak w obwodzie aplikacji, tylko gdy zegar leci. Pominięta praca odbiera „Dobra robota” na koniec; powtórka nie. */
    function dalej() {
      if (s.faza !== "trwa" || s.pauza) return false;
      if (s.etap === "przygotowanie") { wejdz("praca"); startZegar(); return true; }
      if (s.etap === "praca") s.pominiete = true;
      var i = s.idx + 1, r = s.runda;
      if (i >= s.plan.cwiczenia.length) { i = 0; r++; }
      if (r > s.plan.rundy) { koniec(); return true; }
      s.idx = i; s.runda = r;
      wejdz("praca"); startZegar();
      return true;
    }
    function wstecz() {
      if (s.faza !== "trwa" || s.pauza) return false;
      if (s.etap === "przygotowanie") { wejdz("przygotowanie"); startZegar(); return true; }
      if (s.etap === "praca" && s.sekRazem - s.sek <= 3) {
        var i = s.idx - 1, r = s.runda;
        if (i < 0) { if (r > 1) { r--; i = s.plan.cwiczenia.length - 1; } else i = 0; }
        s.idx = i; s.runda = r;
      }
      wejdz("praca"); startZegar();
      return true;
    }
    function zakoncz() { return s.faza === "trwa" ? (koniec(), true) : wyjdz(); }
    function stan() {
      var p = s.plan, razem = p ? p.cwiczenia.length * p.rundy : 0, trwa = s.faza === "trwa" && !!p;
      return { faza: s.faza, etap: s.etap, pauza: s.pauza, dawka: { praca: s.dawka.praca, przerwa: s.dawka.przerwa, rundy: s.dawka.rundy }, plan: p,
        idx: s.idx, runda: s.runda, sek: s.sek, sekRazem: s.sekRazem, zmiana: s.zmiana, cwiczenie: trwa ? cw(s.idx) : null, nastepne: trwa ? nastepne() : null,
        koniecRundy: trwa && ostatnieWRundzie(), zrobione: Math.min(s.zrobione, razem), razem: razem, czasPracy: s.czasPracy, calosc: s.calosc };
    }
    /* Skróty: w rozmowie tylko T (otwiera wybór). W treningu spacja i cyfry nie włączają mikrofonu ani gotowych wejść,
       a przycisk z fokusem obsługuje Enter i spację sam (klik), bez skrótu strony. F (pełny ekran) i Tab działają jak zawsze. */
    var SWOJE = ["Enter", "Escape", "ArrowLeft", "ArrowRight", "PageUp", "PageDown", "h", "H", "t", "T", "p", "P"];
    function klawisz(ev) {
      var k = ev && typeof ev.key === "string" ? ev.key : "", spacja = !!ev && (ev.code === "Space" || k === " ");
      if (s.faza === "rozmowa") {
        if (k !== "t" && k !== "T") return false;
        if (ev.preventDefault) ev.preventDefault();
        if (!ev.repeat) otworz();
        return true;
      }
      if (!spacja && !/^[0-9]$/.test(k) && SWOJE.indexOf(k) < 0) return false;
      if (ev.target && ev.target.tagName === "BUTTON" && (k === "Enter" || spacja)) return true;
      if (ev.preventDefault) ev.preventDefault();
      if (ev.repeat) return true;
      var f = s.faza;
      if (f === "wybor") {
        if (/^[1-9]$/.test(k)) { var id = programy(N)[Number(k) - 1]; if (id) wybierz(id); }
        else if (k === "Escape" || k === "t" || k === "T") wyjdz();
      } else if (f === "przed") {
        if (k === "Enter" || k === "ArrowRight" || k === "PageDown") zacznij();
        else if (k === "Escape" || k === "t" || k === "T") otworz();
      } else if (f === "trwa") {
        if (spacja || k === "p" || k === "P") { if (s.pauza) wznow(); else pauza(); }
        else if (k === "ArrowRight" || k === "PageDown") dalej();
        else if (k === "ArrowLeft" || k === "PageUp") wstecz();
      } else if (f === "po") {
        if (k === "Enter") zacznij();
        else if (k === "t" || k === "T") otworz();
        else if (k === "Escape") wyjdz();
      }
      return true;
    }
    return { otworz: otworz, wyjdz: wyjdz, wybierz: wybierz, zmienDawke: zmienDawke, zacznij: zacznij, pauza: pauza, wznow: wznow, dalej: dalej, wstecz: wstecz,
      zakoncz: zakoncz, stan: stan, klawisz: klawisz, tik: tik };
  }

  /** Stanowisko: przyciski i panel z czeslaw-demo.html (identyfikatory cz-tr-*), tekst tylko przez textContent.
      o: { dokument, N, zegar, mow(tekst), cisza(), poZmianie() }. Bez listy programów stanowisko zostaje jak dotąd (null, przycisk ukryty). */
  function podlacz(o) {
    var d = o.dokument, N = o.N;
    if (!programy(N).length) return null;
    function $(id) { return d.getElementById(id); }
    function tekst(id, t) { $(id).textContent = t; }
    var scena = $("cz-scena"), kwestieEl = $("cz-kwestie"), kwestieUkryte = true, poprzednia = "rozmowa", przyciski = [], wlasne = [];
    var t = silnik({ N: N, zegar: o.zegar, mow: o.mow, cisza: o.cisza, naZmiane: pokaz });
    /* Klik myszą nie zostawia fokusu na przycisku: spacja ma pauzować, a nie klikać drugi raz ostatni przycisk. Klawiatura (Tab, Enter) zostaje jak w przeglądarce. */
    function puscFokus(ev) { var b = ev && ev.detail > 0 ? ev.currentTarget : null; if (b && typeof b.blur === "function") b.blur(); }
    function podepnij(b, f) { wlasne.push(b); b.addEventListener("click", function (ev) { puscFokus(ev); f(); }); }
    function klik(id, f) { podepnij($(id), f); }

    programy(N).forEach(function (id, i) {
      var b = d.createElement("button"), nr = d.createElement("span"), nazwa = d.createElement("span"), meta = d.createElement("span");
      b.type = "button"; b.className = "cz-tr-prog"; b.setAttribute("data-program", id);
      nr.className = "cz-tr-prog-nr"; nr.textContent = String(i + 1);
      nazwa.className = "cz-tr-prog-nazwa"; nazwa.textContent = plan(N, id).nazwa;
      meta.className = "cz-tr-prog-meta";
      b.appendChild(nr); b.appendChild(nazwa); b.appendChild(meta);
      podepnij(b, function () { t.wybierz(id); });
      $("cz-tr-programy").appendChild(b);
      przyciski.push({ id: id, meta: meta });
    });
    DAWKA.forEach(function (k) {
      klik("cz-tr-" + k + "-mniej", function () { t.zmienDawke(k, -1); });
      klik("cz-tr-" + k + "-wiecej", function () { t.zmienDawke(k, 1); });
    });
    klik("cz-trening-wejscie", t.otworz);
    klik("cz-tr-wroc", t.wyjdz);
    klik("cz-tr-zacznij", t.zacznij);
    klik("cz-tr-inny", t.otworz);
    klik("cz-tr-wstecz", t.wstecz);
    klik("cz-tr-pauza", function () { if (t.stan().pauza) t.wznow(); else t.pauza(); });
    klik("cz-tr-dalej", t.dalej);
    klik("cz-tr-zakoncz", t.zakoncz);
    klik("cz-tr-jeszcze", t.zacznij);
    klik("cz-tr-inny-po", t.otworz);
    klik("cz-tr-wroc-po", t.wyjdz);

    function opisPlanu(p) {
      return p.cwiczenia.length + " " + odmiana(p.cwiczenia.length, CWICZENIE) + " · " + p.rundy + " " + odmiana(p.rundy, RUNDA) + " · praca " + p.praca + " s · przerwa " + p.przerwa + " s · około " + Math.ceil(czasTreningu(p) / 60) + " min";
    }
    function pokaz(st) {
      var f = st.faza, z = ((N.obwod || {}).zakres) || {};
      if (f !== poprzednia) {
        /* Przycisk z fokusem znika razem z fazą: fokus wraca do strony, żeby Enter i spacja szły do skrótów, a nie do ukrytego przycisku. */
        var a = d.activeElement;
        if (a && wlasne.indexOf(a) >= 0 && typeof a.blur === "function") a.blur();
        /* Wejście w trening chowa rząd gotowych wejść i czyści napisy rozmowy; powrót oddaje rząd i czyści napisy treningu (pasek „Zła odpowiedź” znika). */
        if (poprzednia === "rozmowa") { kwestieUkryte = kwestieEl.hidden; kwestieEl.hidden = true; }
        if (f === "rozmowa") kwestieEl.hidden = kwestieUkryte;
        if (poprzednia === "rozmowa" || f === "rozmowa") { tekst("cz-pytanie", ""); tekst("cz-odpowiedz", ""); }
      }
      if (f === "rozmowa") scena.removeAttribute("data-trening"); else scena.setAttribute("data-trening", f);
      $("cz-trening").hidden = f === "rozmowa";
      ["wybor", "przed", "trwa", "po"].forEach(function (n) { $("cz-tr-" + n).hidden = f !== n; });
      tekst("cz-tr-klawisze", (KLAWISZE[f] || "").replace("{n}", String(przyciski.length)));
      if (f === "wybor") {
        DAWKA.forEach(function (k) {
          var zk = zakres(z[k]);
          tekst("cz-tr-" + k, String(st.dawka[k]) + (k === "rundy" ? "" : " s"));
          $("cz-tr-" + k + "-mniej").disabled = !zk || st.dawka[k] - zk[2] < zk[0];
          $("cz-tr-" + k + "-wiecej").disabled = !zk || st.dawka[k] + zk[2] > zk[1];
        });
        przyciski.forEach(function (b) {
          var p = plan(N, b.id, st.dawka);
          b.meta.textContent = p.cwiczenia.length + " " + odmiana(p.cwiczenia.length, CWICZENIE) + " · około " + Math.ceil(czasTreningu(p) / 60) + " min";
        });
      } else if (f === "przed" && st.plan) {
        var lista = $("cz-tr-lista");
        tekst("cz-tr-program", st.plan.nazwa);
        tekst("cz-tr-poco", st.plan.poCo);
        while (lista.firstChild) lista.removeChild(lista.firstChild);
        st.plan.cwiczenia.forEach(function (c) {
          var li = d.createElement("li");
          li.textContent = c.nazwa + (c.strony ? " · każda " + c.strony : "");
          lista.appendChild(li);
        });
        tekst("cz-tr-plan", opisPlanu(st.plan));
      } else if (f === "trwa" && st.cwiczenie) {
        var c = st.etap === "przerwa" ? st.nastepne : st.cwiczenie, n = st.plan.cwiczenia.length, pod = "";
        if (st.etap === "przygotowanie") pod = "Pierwsze ćwiczenie";
        else if (st.etap === "przerwa") pod = "Następne ćwiczenie" + (st.koniecRundy ? " · runda " + (st.runda + 1) + " z " + st.plan.rundy : "");
        else if (c.strony) pod = st.zmiana ? "Zmień " + bokiem(c) : "Połowa czasu na każdą " + bokiem(c);
        else pod = st.nastepne ? "Następne: " + st.nastepne.nazwa : "Ostatnie ćwiczenie";
        $("cz-tr-trwa").setAttribute("data-etap", st.etap);
        $("cz-tr-trwa").setAttribute("data-pauza", st.pauza ? "1" : "0");
        $("cz-tr-pod").setAttribute("data-zmiana", st.etap === "praca" && st.zmiana ? "1" : "0");
        tekst("cz-tr-postep", "Runda " + st.runda + " z " + st.plan.rundy + " · ćwiczenie " + (st.idx + 1) + " z " + n);
        tekst("cz-tr-licznik", String(st.sek));
        tekst("cz-tr-etap", st.pauza ? "Pauza" : ETAPY[st.etap]);
        tekst("cz-tr-cwiczenie", c ? c.nazwa : "");
        tekst("cz-tr-pod", pod);
        tekst("cz-tr-pauza", st.pauza ? "Wznów" : "Pauza");
        $("cz-tr-wstecz").disabled = st.pauza;
        $("cz-tr-dalej").disabled = st.pauza;
      } else if (f === "po" && st.plan) {
        tekst("cz-tr-wynik", "Zrobione " + st.zrobione + " z " + st.razem + " " + (st.razem === 1 ? "ćwiczenia" : "ćwiczeń") + " · czas pracy " + mmss(st.czasPracy));
      }
      if (f !== poprzednia) { poprzednia = f; try { if (typeof o.poZmianie === "function") o.poZmianie(); } catch (e) {} }
    }
    $("cz-trening-wejscie").hidden = false;
    return t;
  }

  g.BM_CZESLAW_TRENING = { LINIE: LINIE, KLAWISZE: KLAWISZE, odmiana: odmiana, slownie: slownie, plan: plan, programy: programy, czasTreningu: czasTreningu, mmss: mmss,
    kwestie: kwestie, silnik: silnik, podlacz: podlacz };
})(globalThis);
