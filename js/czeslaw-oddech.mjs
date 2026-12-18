// czeslaw-oddech.mjs (blizna 637): oddech prowadzony przez Czesława na stanowisku (czeslaw-demo.html), panel jak trening (js/czeslaw-trening.mjs).
// Techniki i fazy z js/cwiczenia-nazwy.mjs (oddech: nazwy, oddechFazy: cykle i fazy jak w zakładce Oddech aplikacji), BEZ oddechu mocy (Wim Hof):
// na stanowisku ćwiczy grupa na stojąco, a hiperwentylacja i wstrzymanie oddechu grożą zawrotami głowy i omdleniem.
// Czesław prowadzi wdech, zatrzymanie i wydech zdaniami z policzalnej listy kwestie(N) (funkcja czeslaw-glos nagrywa każde raz), licznik jest na ekranie.
// Stop w każdej chwili: przycisk, Esc albo spacja. Bez danych osób i zdrowia, bez zapisu; nic nie idzie do modelu.
// Plik BEZ import/export (zwykły <script src> na stanowisku i import w funkcji). Zegar wstrzykiwany: bez własnego zegara i losu.
(function (g) {
  "use strict";
  var BEZ = "wim", FAZY_MAX = 6, LICZBA_MAX = 20, MALE = 0.55;
  var RODZAJE = { wdech: "Wdech", zatrzymanie: "Zatrzymanie", wydech: "Wydech" };
  var SLOWNIE = ["zero", "jeden", "dwa", "trzy", "cztery", "pięć", "sześć", "siedem", "osiem", "dziewięć", "dziesięć", "jedenaście", "dwanaście",
    "trzynaście", "czternaście", "piętnaście", "szesnaście", "siedemnaście", "osiemnaście", "dziewiętnaście", "dwadzieścia"];
  var CYKL = ["cykl", "cykle", "cykli"];
  var GLOWA = "Jak zakręci się w głowie, wracamy do zwykłego oddechu.";
  /* Spacja w trakcie zatrzymuje (stop to bezpieczny kierunek); przed i po spacja należy do mikrofonu: polecenia głosem („zaczynamy”). */
  var KLAWISZE = {
    wybor: "Klawisze: 1–{n} wybór oddechu. Spacja: mów. Esc: powrót do rozmowy.",
    przed: "Enter: zaczynamy. Spacja: mów. Esc: inny oddech.",
    trwa: "Spacja albo Esc: stop.",
    po: "Enter: jeszcze raz. O: inny oddech. Spacja: mów. Esc: powrót do rozmowy."
  };

  function odmiana(n, formy) {
    if (n === 1) return formy[0];
    var j = n % 10, d = n % 100;
    return j >= 2 && j <= 4 && !(d >= 12 && d <= 14) ? formy[1] : formy[2];
  }
  function slownie(n) { return Number.isInteger(n) && n >= 0 && n <= LICZBA_MAX ? SLOWNIE[n] : String(n); }
  function duza(t) { return t ? t.charAt(0).toUpperCase() + t.slice(1) : ""; }
  function mmss(s) { var m = Math.floor(s / 60), r = s % 60; return m + ":" + (r < 10 ? "0" : "") + r; }
  /** Nazwa techniki do głosu: „4-7-8” czytane jako „cztery, siedem, osiem”, reszta małą literą. */
  function mowiona(nazwa) {
    var t = String(nazwa || "");
    return /^\d{1,2}(-\d{1,2})+$/.test(t) ? t.split("-").map(function (x) { return slownie(Number(x)); }).join(", ") : t.toLowerCase();
  }

  /** Technika z pliku: nazwa, cykle i fazy [rodzaj, sekundy]. Oddech mocy, brak nazwy albo zepsute dane = null. */
  function technika(N, id) {
    var n = N || {}, f = n.oddechFazy && typeof id === "string" && Object.prototype.hasOwnProperty.call(n.oddechFazy, id) ? n.oddechFazy[id] : null;
    var nazwa = n.oddech && Object.prototype.hasOwnProperty.call(n.oddech, id) ? n.oddech[id] : null;
    if (id === BEZ || !f || typeof nazwa !== "string" || !nazwa) return null;
    if (!Number.isInteger(f.cykle) || f.cykle < 1 || f.cykle > LICZBA_MAX || !Array.isArray(f.fazy) || !f.fazy.length || f.fazy.length > FAZY_MAX) return null;
    var fazy = [];
    for (var i = 0; i < f.fazy.length; i++) {
      var x = f.fazy[i];
      if (!Array.isArray(x) || x.length !== 2 || !Object.prototype.hasOwnProperty.call(RODZAJE, x[0]) || !Number.isInteger(x[1]) || x[1] < 1 || x[1] > LICZBA_MAX) return null;
      fazy.push({ rodzaj: x[0], sek: x[1] });
    }
    if (fazy[0].rodzaj !== "wdech") return null;
    return { id: id, nazwa: nazwa, mowiona: mowiona(nazwa), cykle: f.cykle, fazy: fazy };
  }
  function techniki(N) { return Object.keys((N && N.oddechFazy) || {}).filter(function (id) { return !!technika(N, id); }); }
  function czasCyklu(t) { return t.fazy.reduce(function (s, f) { return s + f.sek; }, 0); }
  function czasCaly(t) { return t.cykle * czasCyklu(t); }

  /* Wszystko, co Czesław mówi przy oddechu. Formy bez rodzaju: „my” grupy, tryb rozkazujący, rzeczowniki. */
  var LINIE = {
    wstep: function (t) {
      return "Oddech " + t.mowiona + ". " + duza(t.fazy.map(function (f) { return f.rodzaj + " na " + slownie(f.sek); }).join(", ")) + ". " +
        duza(slownie(t.cykle)) + " " + odmiana(t.cykle, CYKL) + ". " + GLOWA;
    },
    faza: function (rodzaj) { return RODZAJE[rodzaj] + "."; },
    pierwsza: function (rodzaj) { return "Zaczynamy. " + RODZAJE[rodzaj] + "."; },
    ostatni: function (rodzaj) { return "Ostatni cykl. " + RODZAJE[rodzaj] + "."; },
    koniec: function (calosc) { return calosc ? "Koniec. Dobra robota, oddychamy już zwykle." : "Stop. Oddychamy zwykle, spokojnie."; },
    wybor: function (lista) { return "Do wyboru: oddech " + lista.map(function (t) { return t.mowiona; }).join(" albo oddech ") + ". Wybierz na ekranie albo powiedz nazwę."; },
    bezMocy: function (lista) {
      return "Tego oddechu tu nie prowadzę: w grupie na stojąco grozi zawrotami głowy i omdleniem." +
        (lista.length ? " Mogę poprowadzić oddech " + lista.map(function (t) { return t.mowiona; }).join(" albo oddech ") + "." : "");
    }
  };

  /** Lista wszystkich zdań oddechu dla tych danych (bez powtórek). */
  function kwestie(N) {
    var w = [], lista = techniki(N).map(function (id) { return technika(N, id); });
    function dodaj(t) { if (t && w.indexOf(t) < 0) w.push(t); }
    if (!lista.length) return w;
    lista.forEach(function (t) {
      dodaj(LINIE.wstep(t));
      dodaj(LINIE.pierwsza(t.fazy[0].rodzaj));
      if (t.cykle > 1) dodaj(LINIE.ostatni(t.fazy[0].rodzaj));
      t.fazy.forEach(function (f) { dodaj(LINIE.faza(f.rodzaj)); });
    });
    [true, false].forEach(function (b) { dodaj(LINIE.koniec(b)); });
    dodaj(LINIE.wybor(lista));
    dodaj(LINIE.bezMocy(lista));
    return w;
  }

  /** Silnik oddechu. o: { N, zegar: { setInterval, clearInterval }, mow(tekst), cisza(), naZmiane(stan) }. */
  function silnik(o) {
    var N = o.N || {}, zegar = o.zegar;
    var s = { faza: "rozmowa", t: null, cykl: 1, nr: 0, sek: 0, calosc: false, zrobione: 0, timer: null };
    function powiedz(t) { try { if (typeof o.mow === "function") o.mow(t); } catch (e) {} }
    function cisza() { try { if (typeof o.cisza === "function") o.cisza(); } catch (e) {} }
    function zglos() { try { if (typeof o.naZmiane === "function") o.naZmiane(stan()); } catch (e) {} }
    function stopZegar() { if (s.timer !== null) { zegar.clearInterval(s.timer); s.timer = null; } }
    function startZegar() { stopZegar(); s.timer = zegar.setInterval(tik, 1000); }
    function lista() { return techniki(N).map(function (id) { return technika(N, id); }); }
    function wejdz() {
      var f = s.t.fazy[s.nr], pierwsza = s.nr === 0;
      s.sek = f.sek;
      powiedz(pierwsza && s.cykl === 1 ? LINIE.pierwsza(f.rodzaj) : pierwsza && s.cykl === s.t.cykle ? LINIE.ostatni(f.rodzaj) : LINIE.faza(f.rodzaj));
      zglos();
    }
    function koniec(calosc) {
      stopZegar();
      s.faza = "po"; s.calosc = calosc; s.zrobione = calosc ? s.t.cykle : s.cykl - 1;
      powiedz(LINIE.koniec(calosc));
      zglos();
    }
    /* Sekunda oddechu jak w aplikacji (BREATH._tick): faza po fazie, cykl po cyklu; po ostatniej fazie ostatniego cyklu koniec. */
    function tik() {
      if (s.faza !== "trwa") return;
      s.sek--;
      if (s.sek > 0) return zglos();
      s.nr++;
      if (s.nr >= s.t.fazy.length) {
        if (s.cykl >= s.t.cykle) { s.nr = s.t.fazy.length - 1; s.sek = 0; return koniec(true); }
        s.nr = 0; s.cykl++;
      }
      wejdz();
    }
    function otworz() { stopZegar(); cisza(); s.faza = "wybor"; zglos(); return true; }
    function wyjdz() { stopZegar(); cisza(); s.faza = "rozmowa"; zglos(); return true; }
    function wybierz(id) {
      if (s.faza !== "wybor") return false;
      var t = technika(N, id);
      if (!t) return false;
      s.t = t; s.faza = "przed"; s.cykl = 1; s.nr = 0; s.calosc = false; s.zrobione = 0;
      powiedz(LINIE.wstep(t));
      zglos();
      return true;
    }
    /* Głosem (blizna 637, js/czeslaw-zamiar.mjs): wybór z rozmowy albo z innego oddechu; w trakcie nic. */
    function wybierzGlosem(id) {
      if (s.faza === "trwa" || !technika(N, id)) return false;
      if (s.faza !== "wybor") otworz();
      return wybierz(id);
    }
    function otworzGlosem() { if (s.faza === "trwa") return false; otworz(); powiedz(LINIE.wybor(lista())); return true; }
    function bezMocy() { if (s.faza === "trwa") return false; otworz(); powiedz(LINIE.bezMocy(lista())); return true; }
    function zacznij() {
      if ((s.faza !== "przed" && s.faza !== "po") || !s.t) return false;
      s.faza = "trwa"; s.cykl = 1; s.nr = 0; s.calosc = false; s.zrobione = 0;
      wejdz();
      startZegar();
      return true;
    }
    function zatrzymaj() { if (s.faza !== "trwa") return false; koniec(false); return true; }
    function stan() {
      var t = s.t, f = s.faza === "trwa" && t ? t.fazy[s.nr] : null;
      return { faza: s.faza, technika: t, cykl: s.cykl, nr: s.nr, sek: s.faza === "trwa" ? s.sek : 0, sekRazem: f ? f.sek : 0, rodzaj: f ? f.rodzaj : "",
        calosc: s.calosc, zrobione: s.zrobione };
    }
    /* Skróty: w rozmowie tylko O (otwiera wybór). W panelu cyfry nie włączają gotowych wejść, T nie otwiera treningu, H nie pokazuje wejść.
       Spacja: w trakcie stop, przed i po mikrofon (przytrzymana spacja po stopie nie włącza mikrofonu). Przycisk z fokusem: Enter i spacja klikają. */
    var SWOJE = ["Enter", "Escape", "ArrowLeft", "ArrowRight", "PageUp", "PageDown", "h", "H", "t", "T", "o", "O", "s", "S", "p", "P"];
    function klawisz(ev) {
      var k = ev && typeof ev.key === "string" ? ev.key : "", spacja = !!ev && (ev.code === "Space" || k === " ");
      if (s.faza === "rozmowa") {
        if (k !== "o" && k !== "O") return false;
        if (ev.preventDefault) ev.preventDefault();
        if (!ev.repeat) otworz();
        return true;
      }
      if (!spacja && !/^[0-9]$/.test(k) && SWOJE.indexOf(k) < 0) return false;
      if (ev.target && ev.target.tagName === "BUTTON" && (k === "Enter" || spacja)) return true;
      if (spacja && s.faza !== "trwa" && !ev.repeat) return false;
      if (ev.preventDefault) ev.preventDefault();
      if (ev.repeat) return true;
      var f = s.faza;
      if (f === "wybor") {
        if (/^[1-9]$/.test(k)) { var id = techniki(N)[Number(k) - 1]; if (id) wybierz(id); }
        else if (k === "Escape" || k === "o" || k === "O") wyjdz();
      } else if (f === "przed") {
        if (k === "Enter" || k === "ArrowRight" || k === "PageDown") zacznij();
        else if (k === "Escape" || k === "o" || k === "O") otworz();
      } else if (f === "trwa") {
        if (spacja || k === "Escape" || k === "s" || k === "S") zatrzymaj();
      } else if (f === "po") {
        if (k === "Enter") zacznij();
        else if (k === "o" || k === "O") otworz();
        else if (k === "Escape") wyjdz();
      }
      return true;
    }
    return { otworz: otworz, wyjdz: wyjdz, wybierz: wybierz, wybierzGlosem: wybierzGlosem, otworzGlosem: otworzGlosem, bezMocy: bezMocy, zacznij: zacznij,
      zatrzymaj: zatrzymaj, stan: stan, klawisz: klawisz, tik: tik,
      techniki: function () { return lista().map(function (t) { return { id: t.id, nazwa: t.nazwa }; }); } };
  }

  /** Stanowisko: przyciski i panel z czeslaw-demo.html (identyfikatory cz-od-*), tekst tylko przez textContent.
      o: { dokument, N, zegar, mow(tekst), cisza(), poZmianie() }. Bez technik stanowisko zostaje jak dotąd (null, przycisk ukryty). */
  function podlacz(o) {
    var d = o.dokument, N = o.N;
    if (!techniki(N).length) return null;
    function $(id) { return d.getElementById(id); }
    function tekst(id, t) { $(id).textContent = t; }
    var scena = $("cz-scena"), kwestieEl = $("cz-kwestie"), kolo = $("cz-od-kolo"), kwestieUkryte = true, poprzednia = "rozmowa", wejscie = "", skala = MALE, ile = 0, wlasne = [];
    var t = silnik({ N: N, zegar: o.zegar, mow: o.mow, cisza: o.cisza, naZmiane: pokaz });
    function puscFokus(ev) { var b = ev && ev.detail > 0 ? ev.currentTarget : null; if (b && typeof b.blur === "function") b.blur(); }
    function podepnij(b, f) { wlasne.push(b); b.addEventListener("click", function (ev) { puscFokus(ev); f(); }); }
    function klik(id, f) { podepnij($(id), f); }
    /* Koło jak w aplikacji: na wdechu rośnie przez całą fazę, na wydechu maleje, przy zatrzymaniu stoi. „Mniej ruchu” w systemie wyłącza przejście (arkusz). */
    function ustawKolo(cel, sek) {
      skala = cel;
      if (kolo.style && typeof kolo.style.setProperty === "function") { kolo.style.setProperty("--cz-od-czas", sek + "s"); kolo.style.setProperty("--cz-od-skala", String(cel)); }
      kolo.setAttribute("data-skala", String(cel));
    }

    techniki(N).forEach(function (id, i) {
      var x = technika(N, id), b = d.createElement("button"), nr = d.createElement("span"), nazwa = d.createElement("span"), meta = d.createElement("span");
      b.type = "button"; b.className = "cz-tr-prog"; b.setAttribute("data-technika", id);
      nr.className = "cz-tr-prog-nr"; nr.textContent = String(i + 1);
      nazwa.className = "cz-tr-prog-nazwa"; nazwa.textContent = x.nazwa;
      meta.className = "cz-tr-prog-meta"; meta.textContent = x.cykle + " " + odmiana(x.cykle, CYKL) + " · razem " + mmss(czasCaly(x));
      b.appendChild(nr); b.appendChild(nazwa); b.appendChild(meta);
      podepnij(b, function () { t.wybierz(id); });
      $("cz-od-techniki").appendChild(b);
      ile++;
    });
    klik("cz-oddech-wejscie", t.otworz);
    klik("cz-od-wroc", t.wyjdz);
    klik("cz-od-zacznij", t.zacznij);
    klik("cz-od-inny", t.otworz);
    klik("cz-od-stop", t.zatrzymaj);
    klik("cz-od-jeszcze", t.zacznij);
    klik("cz-od-inny-po", t.otworz);
    klik("cz-od-wroc-po", t.wyjdz);

    function pokaz(st) {
      var f = st.faza;
      if (f !== poprzednia) {
        var a = d.activeElement;
        if (a && wlasne.indexOf(a) >= 0 && typeof a.blur === "function") a.blur();
        /* Wejście w oddech chowa rząd gotowych wejść i czyści napisy rozmowy; powrót oddaje rząd i czyści napisy oddechu (pasek „Zła odpowiedź” znika). */
        if (poprzednia === "rozmowa") { kwestieUkryte = kwestieEl.hidden; kwestieEl.hidden = true; }
        if (f === "rozmowa") kwestieEl.hidden = kwestieUkryte;
        if (poprzednia === "rozmowa" || f === "rozmowa") { tekst("cz-pytanie", ""); tekst("cz-odpowiedz", ""); }
      }
      if (f === "rozmowa") scena.removeAttribute("data-oddech"); else scena.setAttribute("data-oddech", f);
      $("cz-oddech").hidden = f === "rozmowa";
      ["wybor", "przed", "trwa", "po"].forEach(function (n) { $("cz-od-" + n).hidden = f !== n; });
      tekst("cz-od-klawisze", (KLAWISZE[f] || "").replace("{n}", String(ile)));
      if (f === "przed" && st.technika) {
        tekst("cz-od-nazwa", st.technika.nazwa);
        tekst("cz-od-fazy", st.technika.fazy.map(function (x, i) { return (i ? x.rodzaj : RODZAJE[x.rodzaj]) + " " + x.sek + " s"; }).join(" · "));
        tekst("cz-od-plan", st.technika.cykle + " " + odmiana(st.technika.cykle, CYKL) + " · razem " + mmss(czasCaly(st.technika)));
      }
      if (f === "trwa" && st.technika) {
        var w = st.cykl + ":" + st.nr;
        $("cz-od-trwa").setAttribute("data-faza", st.rodzaj);
        tekst("cz-od-postep", "Cykl " + st.cykl + " z " + st.technika.cykle);
        tekst("cz-od-faza", RODZAJE[st.rodzaj]);
        tekst("cz-od-licznik", String(st.sek));
        if (w !== wejscie) {
          /* Panel trwania mógł właśnie przestać być ukryty: odczyt układu przed zmianą skali, inaczej przeglądarka pokaże od razu koniec przejścia. */
          if (!wejscie && typeof kolo.getBoundingClientRect === "function") kolo.getBoundingClientRect();
          wejscie = w;
          ustawKolo(st.rodzaj === "wdech" ? 1 : st.rodzaj === "wydech" ? MALE : skala, st.rodzaj === "zatrzymanie" ? 0 : st.sekRazem);
        }
      } else {
        wejscie = "";
        ustawKolo(MALE, 0);
      }
      if (f === "po" && st.technika) {
        var c = st.technika.cykle, zCykli = c + " " + (c === 1 ? "cyklu" : "cykli");
        tekst("cz-od-wynik", st.calosc ? "Zrobione " + st.zrobione + " z " + zCykli + " · razem " + mmss(czasCaly(st.technika)) : "Stop w cyklu " + (st.zrobione + 1) + " z " + c);
      }
      if (f !== poprzednia) { poprzednia = f; try { if (typeof o.poZmianie === "function") o.poZmianie(); } catch (e) {} }
    }
    $("cz-oddech-wejscie").hidden = false;
    return t;
  }

  g.BM_CZESLAW_ODDECH = { LINIE: LINIE, KLAWISZE: KLAWISZE, RODZAJE: RODZAJE, odmiana: odmiana, slownie: slownie, mowiona: mowiona, technika: technika, techniki: techniki,
    czasCaly: czasCaly, mmss: mmss, kwestie: kwestie, silnik: silnik, podlacz: podlacz };
})(globalThis);
