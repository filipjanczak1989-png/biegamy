// Samodzielny eksport danych użytkownika (blizna 653, Privacy Shield II): jedna kopia własnych danych w pliku JSON, składana w przeglądarce.
// Czyta wyłącznie przez klienta zalogowanej osoby, więc reguły bazy (RLS) i tak oddają tylko to, co ta osoba może zobaczyć. Każde zapytanie
// ma dodatkowo filtr po własnym koncie albo własnym wierszu zawodnika: bez niego tabele z treściami społeczności oddałyby też cudze wpisy.
// Bez funkcji po stronie serwera, bez klucza serwera, bez zapisu czegokolwiek w bazie. Sekretów (tokeny połączeń, klucze) nie ma na liście wcale.
// Tabela, której nie ma albo do której nie ma dostępu, nie przerywa eksportu: trafia do listy „pominiete” z powodem, a plik mówi o tym wprost.
// Czego tu NIE MA, bo osoba nie ma do tego odczytu: notatki trenera o zawodniku i alerty AI dla trenera (wydawane na prośbę, patrz polityka).
// Plik BEZ import/export, jak js/zgoda-analizy.mjs. Jeszcze NIE jest podpięty do żadnej strony (podpięcie: docs/prywatnosc/eksport-i-retencja.md).
(function (g) {
  "use strict";
  var WERSJA = 1;
  var STRONA = 1000;
  var LIMIT_WIERSZY = 200000;
  /* klucz: "zawodnik" = athletes.id, "konto" = auth.users.id (to samo co athletes.user_id). kolumny: lista tam, gdzie zalogowany nie ma odczytu
     wszystkich kolumn (odczyt „*” kończyłby się odmową); bez listy idzie „*”. */
  var ZRODLA = Object.freeze([
    { tabela: "athletes", opis: "profil", kolumna: "user_id", klucz: "konto",
      kolumny: "id, full_name, email, phone, date_of_birth, gender, city, goal, target_race, target_date, race_goals, pb_5k, pb_5k_year, pb_10k, pb_10k_year, pb_half, pb_half_year, pb_marathon, pb_marathon_year, hr_max, hr_public, is_public, avatar_url, link_strava, link_garmin, link_instagram, link_facebook, coach_id, created_at, terms_accepted_at, intervals_connected_at, email_reports_enabled, morning_push_enabled" },
    { tabela: "zgody", opis: "zgody i ich historia", kolumna: "konto", klucz: "konto" },
    { tabela: "training_logs", opis: "treningi wykonane", kolumna: "athlete_id", klucz: "zawodnik" },
    { tabela: "trainings", opis: "treningi zaplanowane", kolumna: "athlete_id", klucz: "zawodnik" },
    { tabela: "training_plans", opis: "plany treningowe", kolumna: "athlete_id", klucz: "zawodnik" },
    { tabela: "wellness", opis: "tętno spoczynkowe, HRV, sen i gotowość z zegarka", kolumna: "athlete_id", klucz: "zawodnik", kolumny: "date, resting_hr, hrv, sleep_secs, readiness" },
    { tabela: "injuries", opis: "zgłoszenia bólu", kolumna: "athlete_id", klucz: "zawodnik" },
    { tabela: "nutrition_profiles", opis: "profil żywieniowy", kolumna: "athlete_id", klucz: "konto" },
    { tabela: "nutrition_meals", opis: "dziennik posiłków", kolumna: "athlete_id", klucz: "konto" },
    { tabela: "ai_reports", opis: "raporty udostępnione przez trenera", kolumna: "athlete_id", klucz: "zawodnik" },
    { tabela: "achievements", opis: "odznaki", kolumna: "athlete_id", klucz: "zawodnik" },
    { tabela: "race_signups", opis: "zapisy na zawody", kolumna: "athlete_id", klucz: "zawodnik" },
    { tabela: "wyniki_zgloszone", opis: "zgłoszone wyniki", kolumna: "athlete_id", klucz: "zawodnik" },
    { tabela: "trasy", opis: "kształty tras", kolumna: "athlete_id", klucz: "zawodnik" },
    { tabela: "wpisy", opis: "wpisy w Społeczności", kolumna: "athlete_id", klucz: "zawodnik" },
    { tabela: "wpisy_komentarze", opis: "komentarze pod wpisami", kolumna: "athlete_id", klucz: "zawodnik" },
    { tabela: "log_comments", opis: "komentarze przy treningach", kolumna: "athlete_id", klucz: "zawodnik" },
    { tabela: "messages", opis: "wiadomości z trenerem", kolumna: "athlete_id", klucz: "zawodnik" },
    { tabela: "notifications", opis: "powiadomienia", kolumna: "athlete_id", klucz: "zawodnik" },
    { tabela: "okienko_pamiec", opis: "to, co zapamiętał asystent", kolumna: "athlete_id", klucz: "zawodnik" },
    { tabela: "intervals_activities", opis: "aktywności pobrane z zegarka", kolumna: "athlete_id", klucz: "zawodnik" },
    { tabela: "akcja_bieg_uczestnicy", opis: "zapisy na bieg wirtualny", kolumna: "konto_id", klucz: "zawodnik" }
  ]);
  var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  /* Pola, które nie wychodzą nawet wtedy, gdy baza je odda: klucze i tokeny nie są „danymi do przeniesienia”, a ich wyciek otwiera konto. */
  var SEKRET = /token|secret|api_key|runner_key|password|haslo/i;

  function bezSekretow(w) {
    if (!w || typeof w !== "object" || Array.isArray(w)) return w;
    var o = {};
    Object.keys(w).forEach(function (k) { if (!SEKRET.test(k)) o[k] = w[k]; });
    return o;
  }

  /** Wszystkie własne wiersze jednego źródła, stronami. Zwraca { wiersze } albo { blad }. */
  function czytajZrodlo(sb, z, wartosc) {
    var wiersze = [];
    function strona(od) {
      return Promise.resolve().then(function () {
        return sb.from(z.tabela).select(z.kolumny || "*").eq(z.kolumna, wartosc).range(od, od + STRONA - 1);
      }).then(function (r) {
        if (!r || r.error || !Array.isArray(r.data)) return { blad: String((r && r.error && (r.error.code || r.error.message)) || "brak odpowiedzi") };
        r.data.forEach(function (w) { wiersze.push(bezSekretow(w)); });
        if (r.data.length < STRONA) return { wiersze: wiersze };
        if (wiersze.length >= LIMIT_WIERSZY) return { wiersze: wiersze, uciete: true };
        return strona(od + STRONA);
      }, function () { return { blad: "błąd sieci" }; });
    }
    return strona(0);
  }

  /** o: { sb, konto, zawodnik, teraz: () => Date }. Promise<{ ok, dane } | { ok: false, blad }>.
      Bez konta albo bez wiersza zawodnika nie pyta bazy: eksport cudzych danych „przez pomyłkę w id” ma być niemożliwy już tutaj. */
  function zbierz(o) {
    o = o || {};
    if (!o.sb || !UUID.test(String(o.konto || "")) || !UUID.test(String(o.zawodnik || ""))) return Promise.resolve({ ok: false, blad: "Nie udało się ustalić Twojego konta. Zaloguj się ponownie." });
    var teraz = typeof o.teraz === "function" ? o.teraz() : new Date();
    var dane = { format: "biegamy-eksport", wersja: WERSJA, wygenerowano: teraz.toISOString(), konto: o.konto, zawodnik: o.zawodnik,
      opis: "Kopia Twoich danych z BiegaMy.run. Sekcja „pominiete” wymienia to, czego nie udało się odczytać. Notatki trenera i alerty dla trenera wydajemy na prośbę: biegamy.run@gmail.com.",
      tabele: {}, pominiete: [] };
    var kolejka = Promise.resolve();
    ZRODLA.forEach(function (z) {
      kolejka = kolejka.then(function () {
        return czytajZrodlo(o.sb, z, z.klucz === "konto" ? o.konto : o.zawodnik).then(function (r) {
          if (r.blad) { dane.pominiete.push({ tabela: z.tabela, opis: z.opis, powod: r.blad }); return; }
          dane.tabele[z.tabela] = { opis: z.opis, wierszy: r.wiersze.length, wiersze: r.wiersze };
          if (r.uciete) dane.pominiete.push({ tabela: z.tabela, opis: z.opis, powod: "więcej niż " + LIMIT_WIERSZY + " wierszy: plik zawiera pierwsze" });
        });
      });
    });
    return kolejka.then(function () {
      if (!dane.tabele.athletes || dane.tabele.athletes.wierszy !== 1) return { ok: false, blad: "Nie udało się odczytać Twojego profilu. Spróbuj ponownie za chwilę." };
      return { ok: true, dane: dane };
    });
  }

  function nazwaPliku(teraz) {
    var t = teraz instanceof Date && isFinite(teraz.getTime()) ? teraz : new Date();
    return "biegamy-moje-dane-" + t.toISOString().slice(0, 10) + ".json";
  }

  /** Zapis pliku na urządzeniu. okno: window (potrzebne Blob, URL i document). Zwraca true, gdy pobieranie ruszyło. */
  function pobierz(okno, dane, teraz) {
    try {
      var blob = new okno.Blob([JSON.stringify(dane, null, 2)], { type: "application/json" });
      var adres = okno.URL.createObjectURL(blob);
      var a = okno.document.createElement("a");
      a.href = adres;
      a.download = nazwaPliku(teraz);
      a.rel = "noopener";
      okno.document.body.appendChild(a);
      a.click();
      a.remove();
      okno.setTimeout(function () { okno.URL.revokeObjectURL(adres); }, 10000);
      return true;
    } catch (e) { return false; }
  }

  g.BM_EKSPORT_DANYCH = Object.freeze({ WERSJA: WERSJA, ZRODLA: ZRODLA, zbierz: zbierz, pobierz: pobierz, nazwaPliku: nazwaPliku, bezSekretow: bezSekretow });
})(globalThis);
