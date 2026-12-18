/* Analiza treningu na stanowisku Czesława (blizna 624). Zwykły skrypt bez import/export, jak js/czeslaw-strumien.mjs: globalThis.CzeslawAnaliza.
   Trener wybiera z listy siebie albo swojego zawodnika (imię i nazwisko widać tylko na tym ekranie; do funkcji idzie sam identyfikator), tester analizuje siebie.
   Odpowiedź trafia do osobnego pola przez textContent: nie do napisów rozmowy, nie do głosu i nie do „Zła odpowiedź”, bo niesie dane o zdrowiu.
   Zgody zawodnika pilnuje funkcja czeslaw-analiza. Przed pytaniem o własne treningi strona daje kartę zgody z js/zgoda-analizy.mjs (paczka 627z,
   BM_ZGODA_ANALIZY.przedPytaniem): pytanie czeka na „Włącz” albo „Nie teraz” i idzie po obu (bez zgody funkcja odpowiada stałym zdaniem o profilu).
   Przy zawodniku trenera karty nie ma: zgodę wyraża zawodnik na swoim koncie, trener nie może jej dać za niego.
   Od blizny 637 start oddaje uchwyt dla poleceń głosem (js/czeslaw-zamiar.mjs): osoby z listy, analiza jak przyciskiem i podpowiedź w polu wyniku.
   Głos dostaje wtedy tylko stałe zdanie; imię i wynik zostają na ekranie. */
(function (g) {
  "use strict";
  var JA = "ja", FUNKCJA = "/czeslaw-analiza", CZEKAJ_MS = 20000, BEZ_IMIENIA = "Zawodnik bez imienia";
  var CZEKA = "Czesław czyta plan i ostatni trening…";
  var KOMUNIKATY = {
    "brak-sesji": "Sesja wygasła. Trzeba zalogować się ponownie.",
    "nie-trener": "To konto nie ma dostępu do analizy.",
    "brak-profilu": "To konto nie ma profilu zawodnika, więc nie ma czego analizować.",
    "nie-twoj-zawodnik": "Analiza jest tylko dla własnych zawodników.",
    "zgoda": "Nie udało się sprawdzić zgody. Spróbuj za chwilę.",
    "baza": "Nie udało się odczytać planu ani treningów. Spróbuj za chwilę.",
    "model": "Czesław nie dał rady odpowiedzieć. Spróbuj jeszcze raz.",
    "limit": "Dzienny limit pytań do Czesława wyczerpany. Jutro można dalej.",
    "siec": "Brak połączenia z analizą. Sprawdź internet.",
    "inne": "Coś poszło nie tak. Spróbuj jeszcze raz."
  };

  /** Pozycje listy: „Moje treningi” i aktywni zawodnicy trenera po nazwie. Wiersz bez identyfikatora odpada; bez imienia = „Zawodnik bez imienia”. */
  function opcje(zawodnicy) {
    var lista = (Array.isArray(zawodnicy) ? zawodnicy : []).filter(function (a) { return !!a && typeof a.id === "string" && !!a.id && a.active !== false; })
      .map(function (a) { return { wartosc: a.id, nazwa: String(a.full_name || "").replace(/\s+/g, " ").trim() || BEZ_IMIENIA }; });
    lista.sort(function (a, b) { return a.nazwa.localeCompare(b.nazwa, "pl"); });
    return [{ wartosc: JA, nazwa: "Moje treningi" }].concat(lista);
  }

  /** Odpowiedź funkcji → tekst na ekran: odpowiedź Czesława albo stały komunikat. Kod błędu spoza listy = „inne”. */
  function tekstWyniku(status, d) {
    if (d && d.limit === true) return KOMUNIKATY.limit;
    if (status === 200 && d && d.ok === true && typeof d.odpowiedz === "string" && d.odpowiedz.trim()) return d.odpowiedz.trim();
    var kod = d && typeof d.blad === "string" ? d.blad : "";
    return Object.prototype.hasOwnProperty.call(KOMUNIKATY, kod) ? KOMUNIKATY[kod] : KOMUNIKATY.inne;
  }

  async function token(sb) {
    try { var r = await sb.auth.getSession(); return r && r.data && r.data.session ? String(r.data.session.access_token || "") : ""; } catch (e) { return ""; }
  }

  /** Konto z sesji (auth.users.id): trener do listy zawodników, karta zgody do pamięci odłożenia. Brak sesji albo błąd = "". */
  async function kontoSesji(sb) {
    try { var s = await sb.auth.getSession(); return s && s.data && s.data.session && s.data.session.user ? String(s.data.session.user.id || "") : ""; } catch (e) { return ""; }
  }

  /** Jedna analiza: o = { sb, fetch, adres, klucz }, zawodnik = "ja" albo identyfikator. Zwraca tekst na ekran. */
  async function zapytaj(o, zawodnik) {
    var t = await token(o.sb);
    if (!t) return KOMUNIKATY["brak-sesji"];
    var przerwij = typeof AbortController === "function" ? new AbortController() : null;
    var czas = przerwij ? setTimeout(function () { przerwij.abort(); }, CZEKAJ_MS) : null;
    try {
      var odp = await o.fetch(o.adres + FUNKCJA, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + t, "apikey": o.klucz },
        body: JSON.stringify({ analiza: { zawodnik: zawodnik } }),
        signal: przerwij ? przerwij.signal : undefined
      });
      var d = null;
      try { d = await odp.json(); } catch (e) { d = null; }
      return tekstWyniku(odp.status, d);
    } catch (e) {
      return KOMUNIKATY.siec;
    } finally {
      if (czas) clearTimeout(czas);
    }
  }

  /** Zawodnicy trenera do listy (tester: żadnych). Błąd odczytu = sama pozycja „Moje treningi”. */
  async function zawodnicyTrenera(o) {
    if (o.tester) return [];
    var id = await kontoSesji(o.sb);
    if (!id) return [];
    try {
      var r = await o.sb.from("athletes").select("id,full_name,active").eq("coach_id", id).order("full_name");
      return r && !r.error && Array.isArray(r.data) ? r.data : [];
    } catch (e) { return []; }
  }

  /** Pamięć przeglądarki na „Nie teraz” (dzień odłożenia karty). Zablokowana = null: karta wraca przy każdym pytaniu. */
  function pamiec(o) {
    if (o.schowek !== undefined) return o.schowek;
    try { return g.localStorage || null; } catch (e) { return null; }
  }

  /** Karta zgody przed pytaniem o własne treningi. true = pytać (zgoda włączona, „Włącz”, „Nie teraz”, karta odłożona na dziś, stan nieznany,
      błąd albo brak modułu: funkcja i tak sprawdza zgodę); false = pytanie porzucone, bo przy otwartej karcie zmienił się wybór na liście. */
  async function poKarcie(o, el, stan) {
    var Z = o.zgoda;
    if (!Z || !el.zgoda) return true;
    var decyzja = null, budz = null;
    function zdecyduj(x) { if (decyzja === null) decyzja = x; if (budz) budz(); }
    stan.porzuc = function () { zdecyduj(false); };
    try {
      var konto = await kontoSesji(o.sb), w = "nie-wiadomo";
      if (konto && decyzja === null) {
        try {
          w = await Z.przedPytaniem(el.zgoda, { sb: o.sb, konto: konto, schowek: pamiec(o), teraz: o.teraz,
            poWlaczeniu: function () { zdecyduj(true); }, poOdlozeniu: function () { zdecyduj(true); } });
        } catch (e) { w = "nie-wiadomo"; }
      }
      if (w === "karta" && decyzja === null) {
        el.wynik.textContent = "";
        var k = el.zgoda.firstChild;
        if (k && typeof k.focus === "function") k.focus();
        await new Promise(function (r) { budz = r; });
      }
      if (decyzja === false) { el.zgoda.textContent = ""; return false; }
      return true;
    } finally { stan.porzuc = null; }
  }

  /** o = { sb, fetch, adres, klucz, tester, zgoda, el: { panel, kto, przycisk, zgoda, wynik } }. Wynik spóźniony po zmianie wyboru nie trafia na ekran.
      Oddaje uchwyt { osoby(), analizuj(kto), podpowiedz(tekst) } (blizna 637) albo null, gdy strona nie ma pól analizy. */
  async function start(o) {
    var el = o && o.el;
    if (!el || !el.panel || !el.kto || !el.przycisk || !el.wynik) return null;
    var lista = opcje(await zawodnicyTrenera(o)), doc = el.panel.ownerDocument;
    el.kto.textContent = "";
    lista.forEach(function (x) { var op = doc.createElement("option"); op.value = x.wartosc; op.textContent = x.nazwa; el.kto.appendChild(op); });
    el.kto.hidden = lista.length < 2;
    var nr = 0, trwa = false, stan = { porzuc: null };
    function zmiana() { nr++; el.wynik.textContent = ""; if (stan.porzuc) stan.porzuc(); }
    async function uruchom() {
      if (trwa) return;
      var moj = ++nr, kto = el.kto.value || JA;
      trwa = true; el.przycisk.disabled = true;
      try { el.przycisk.blur(); } catch (e) {}
      try {
        if (kto === JA && !(await poKarcie(o, el, stan))) return;
        el.wynik.textContent = CZEKA;
        var tekst = await zapytaj(o, kto);
        if (moj === nr) el.wynik.textContent = tekst;
      } finally { trwa = false; el.przycisk.disabled = false; }
    }
    el.kto.addEventListener("change", zmiana);
    el.przycisk.addEventListener("click", uruchom);
    el.panel.hidden = false;
    /* Głosem (blizna 637): kto = pozycja z listy albo null (osoba wybrana na liście, jak przyciskiem). Wybór na liście zmienia się jak ręcznie, z tymi samymi skutkami. */
    function analizuj(kto) {
      if (trwa) return "trwa";
      if (kto !== null && kto !== undefined) {
        if (!lista.some(function (x) { return x.wartosc === kto; })) return "brak";
        if (el.kto.value !== kto) { el.kto.value = kto; zmiana(); }
      }
      uruchom();
      return "start";
    }
    return {
      osoby: function () { return lista.map(function (x) { return { wartosc: x.wartosc, nazwa: x.nazwa, imie: x.wartosc !== JA && x.nazwa !== BEZ_IMIENIA }; }); },
      analizuj: analizuj,
      podpowiedz: function (t) { if (trwa) return false; el.wynik.textContent = String(t == null ? "" : t); return true; }
    };
  }

  g.CzeslawAnaliza = { JA: JA, FUNKCJA: FUNKCJA, CZEKAJ_MS: CZEKAJ_MS, CZEKA: CZEKA, KOMUNIKATY: KOMUNIKATY, opcje: opcje, tekstWyniku: tekstWyniku, zapytaj: zapytaj, start: start };
})(globalThis);
