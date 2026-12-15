// Logowanie dwuskładnikowe (TOTP) dla trenerów, paczka 611a (tylko front; baza jeszcze niczego nie wymaga, wymóg wchodzi w 611b za przełącznikiem).
// Używa wyłącznie wbudowanego MFA Supabase Auth (sb.auth.mfa.*): zapis czynnika (kod QR i klucz), wyzwanie i weryfikacja kodu, lista i usunięcie czynnika.
// Dwa miejsca użycia: (1) krok „kod z aplikacji” na login.html i index.html po haśle oraz przy powrocie z zapisaną sesją poziomu aal1, (2) karta „Bezpieczeństwo” w Ustawieniach profilu
// (tylko konto trenera): lista urządzeń, dodanie (QR + klucz + kod), usunięcie. Zalecane i wymagane przez Filipa przed 611b: DWA urządzenia na osobę.
// Plik BEZ import/export, jak js/bieg-panel.mjs. Bez innerHTML: wszystko przez textContent. Kod QR (adres data:image/svg+xml od Supabase) trafia tylko do img.src po walidacji.
(function (g) {
  "use strict";
  var WYMAGANE_URZADZENIA = 2;

  /** 6 cyfr (spacje dozwolone, np. „123 456”) albo "". */
  function kodWazny(s) { var t = String(s == null ? "" : s).replace(/\s+/g, ""); return /^\d{6}$/.test(t) ? t : ""; }
  /** Tylko adres SVG z danymi, w rozsądnym rozmiarze; wszystko inne "". Do img.src (SVG w <img> nie uruchamia skryptów). */
  function qrBezpieczny(s) { var t = String(s == null ? "" : s); return /^data:image\/svg\+xml(;[a-z0-9=-]+)*,/i.test(t) && t.length < 40000 ? t : ""; }
  function wymagaKodu(aal) { return !!aal && aal.obecny === "aal1" && aal.nastepny === "aal2"; }
  function nazwaCzynnika(f, i) { var n = String((f && f.friendly_name) || "").trim(); return n || "Urządzenie " + (i + 1); }
  function dataPl(iso) {
    var t = iso ? new Date(iso) : null;
    return t && isFinite(t.getTime()) ? new Intl.DateTimeFormat("pl-PL", { timeZone: "Europe/Warsaw", day: "numeric", month: "numeric", year: "numeric" }).format(t) : "";
  }
  /** Komunikat po polsku z błędu Supabase; surowy tekst nigdy nie trafia na ekran. */
  function komunikatBledu(e) {
    var m = String((e && (e.message || e.msg)) || e || ""), c = String((e && (e.code || e.error_code)) || ""), s = Number(e && e.status) || 0;
    if (c === "mfa_verification_failed" || /invalid totp|invalid.*code/i.test(m)) return "Zły kod. Sprawdź, czy godzina w telefonie ustawia się automatycznie, i wpisz najnowszy kod.";
    if (s === 429 || /rate.?limit|too many/i.test(c + " " + m)) return "Za dużo prób. Poczekaj minutę i spróbuj ponownie.";
    if (/expired/i.test(m)) return "Kod wygasł. Wpisz najnowszy kod z aplikacji.";
    if (/name.*(conflict|already|exists)/i.test(c + " " + m)) return "Urządzenie o tej nazwie już jest. Wpisz inną nazwę.";
    if (/maximum|too many.*factor/i.test(m)) return "Masz już maksymalną liczbę urządzeń.";
    if (c === "insufficient_aal" || /aal2/i.test(m)) return "Usunięcie urządzenia wymaga zalogowania kodem. Zaloguj się ponownie z kodem i spróbuj jeszcze raz.";
    if (/failed to fetch|network/i.test(m)) return "Brak połączenia. Spróbuj za chwilę.";
    return "Nie udało się. Spróbuj ponownie.";
  }

  function bezBledu(r) { if (r && r.error) throw r.error; return r ? r.data : null; }
  /** { obecny, nastepny, czynniki: [{ id, nazwa, utworzony, zweryfikowany }] } tylko czynniki TOTP. */
  function stan(sb) {
    return Promise.all([sb.auth.mfa.getAuthenticatorAssuranceLevel(), sb.auth.mfa.listFactors()]).then(function (w) {
      var a = bezBledu(w[0]) || {}, l = bezBledu(w[1]) || {};
      var wszystkie = (l.all || l.totp || []).filter(function (f) { return !f.factor_type || f.factor_type === "totp"; });
      return {
        obecny: a.currentLevel || null, nastepny: a.nextLevel || null,
        czynniki: wszystkie.map(function (f, i) { return { id: f.id, nazwa: nazwaCzynnika(f, i), utworzony: f.created_at || null, zweryfikowany: f.status === "verified" }; })
      };
    });
  }
  /** Czy po haśle trzeba jeszcze podać kod: { wymaga, factorId }. Błąd odczytu nie blokuje strony (zamkiem jest baza w 611b). */
  function czyWymagaKodu(sb) {
    return stan(sb).then(function (s) {
      var z = s.czynniki.filter(function (c) { return c.zweryfikowany; })[0];
      return { wymaga: wymagaKodu(s) && !!z, factorId: z ? z.id : null };
    }, function () { return { wymaga: false, factorId: null, blad: true }; });
  }
  function zweryfikuj(sb, factorId, kod) {
    var k = kodWazny(kod);
    if (!k) return Promise.resolve({ ok: false, blad: "Wpisz 6 cyfr z aplikacji." });
    return Promise.resolve(sb.auth.mfa.challenge({ factorId: factorId })).then(function (ch) {
      var d = bezBledu(ch);
      return sb.auth.mfa.verify({ factorId: factorId, challengeId: d.id, code: k });
    }).then(function (v) { bezBledu(v); return { ok: true }; }).then(null, function (e) { return { ok: false, blad: komunikatBledu(e) }; });
  }
  /** Zapis nowego urządzenia: porzucone, niedokończone zapisy znikają; wynik { ok, id, qr, sekret } albo { ok:false, blad }. */
  function rozpocznijZapis(sb, nazwa) {
    var n = String(nazwa || "").trim().slice(0, 30);
    return stan(sb).then(function (s) {
      return Promise.all(s.czynniki.filter(function (c) { return !c.zweryfikowany; }).map(function (c) { return Promise.resolve(sb.auth.mfa.unenroll({ factorId: c.id })).then(null, function () { return null; }); }))
        .then(function () { return n || "Urządzenie " + (s.czynniki.filter(function (c) { return c.zweryfikowany; }).length + 1); });
    }).then(function (nazwaDomyslna) {
      return sb.auth.mfa.enroll({ factorType: "totp", friendlyName: nazwaDomyslna });
    }).then(function (r) {
      var d = bezBledu(r), t = (d && d.totp) || {};
      var qr = qrBezpieczny(t.qr_code);
      if (!d || !d.id || !qr || !t.secret) throw new Error("brak danych zapisu");
      return { ok: true, id: d.id, qr: qr, sekret: String(t.secret) };
    }).then(null, function (e) { return { ok: false, blad: komunikatBledu(e) }; });
  }
  function usunCzynnik(sb, id) {
    return Promise.resolve(sb.auth.mfa.unenroll({ factorId: id })).then(function (r) { bezBledu(r); return { ok: true }; }).then(null, function (e) { return { ok: false, blad: komunikatBledu(e) }; });
  }

  /* ── interfejs ────────────────────────────────────────────────────────── */
  function el(tag, klasa, rodzic, tekst) {
    var e = g.document.createElement(tag);
    if (klasa) e.className = klasa;
    if (tekst != null) e.textContent = tekst;
    if (rodzic) rodzic.appendChild(e);
    return e;
  }
  function wyczysc(k) { while (k.firstChild) k.removeChild(k.firstChild); }
  function poleKodu(rodzic, klasa) {
    var i = el("input", klasa, rodzic);
    i.type = "text"; i.inputMode = "numeric"; i.maxLength = 7; i.placeholder = "123456";
    i.setAttribute("autocomplete", "one-time-code"); i.setAttribute("aria-label", "Kod z aplikacji (6 cyfr)"); i.setAttribute("pattern", "[0-9 ]*");
    return i;
  }

  /** Krok logowania: pole na kod, „Zatwierdź”, „Użyj innego konta”. o: { naSukces, naAnuluj, blad(tekst) } (blad = alert strony). Strony logowania mają klasy .field i .btn. */
  function krokKodu(kont, sb, factorId, o) {
    wyczysc(kont);
    var opt = o || {};
    el("div", "mfa-krok-tytul", kont, "Kod z aplikacji");
    el("div", "mfa-krok-opis", kont, "Otwórz aplikację uwierzytelniającą na telefonie i wpisz 6-cyfrowy kod dla BiegaMy.");
    var pole = el("div", "field", kont);
    var wej = poleKodu(pole);
    var bl = el("div", "mfa-krok-blad", kont); bl.setAttribute("role", "alert");
    var ok = el("button", "btn btn-primary btn-block", kont, "Zatwierdź"); ok.type = "button";
    var inny = el("button", "btn mfa-krok-inny", kont, "Użyj innego konta"); inny.type = "button";
    var zajety = false;
    function wyslij() {
      if (zajety) return;
      zajety = true; ok.disabled = true; bl.textContent = "";
      zweryfikuj(sb, factorId, wej.value).then(function (r) {
        zajety = false; ok.disabled = false;
        if (r.ok) { if (opt.naSukces) opt.naSukces(); return; }
        bl.textContent = r.blad; wej.value = ""; wej.focus();
        if (opt.blad) opt.blad(r.blad);
      });
    }
    ok.addEventListener("click", wyslij);
    wej.addEventListener("keydown", function (ev) { if (ev.key === "Enter") { ev.preventDefault(); wyslij(); } });
    inny.addEventListener("click", function () { if (opt.naAnuluj) opt.naAnuluj(); });
    if (typeof wej.focus === "function") wej.focus();
    return { pole: wej, zatwierdz: ok, blad: bl };
  }

  /** Karta „Bezpieczeństwo” w Ustawieniach (konto trenera): o.komunikat(tekst) (toast strony), o.potwierdz (domyślnie g.potwierdz z js/dialogi.js). */
  function panelBezpieczenstwa(kont, sb, o) {
    var opt = o || {};
    var komunikat = opt.komunikat || function () {};
    var pytaj = opt.potwierdz || function (t, p) { return g.potwierdz(t, p); };
    var zajety = false;

    function rysuj(s, blad) {
      wyczysc(kont);
      var ile = s.czynniki.filter(function (c) { return c.zweryfikowany; }).length;
      var status = el("div", "mfa-status" + (ile >= WYMAGANE_URZADZENIA ? " mfa-status--ok" : ile ? " mfa-status--uwaga" : ""), kont);
      el("span", "ik " + (ile >= WYMAGANE_URZADZENIA ? "ik-ok" : "ik-ostrzezenie"), status).setAttribute("aria-hidden", "true");
      el("span", null, status, ile >= WYMAGANE_URZADZENIA ? "Logowanie dwuskładnikowe włączone, " + ile + " urządzenia."
        : ile ? "Włączone na " + ile + " urządzeniu. Dodaj jeszcze jedno (wymagane są dwa)."
          : "Wyłączone. Włącz je i dodaj dwa urządzenia.");
      if (blad) { var b = el("div", "mfa-blad", kont, blad); b.setAttribute("role", "alert"); }
      var lista = el("ul", "mfa-lista", kont);
      s.czynniki.filter(function (c) { return c.zweryfikowany; }).forEach(function (c) {
        var li = el("li", "mfa-wiersz", lista);
        var tr = el("div", "mfa-wiersz-tekst", li, c.nazwa);
        var d = dataPl(c.utworzony); if (d) el("small", null, tr, "dodane " + d);
        var us = el("button", "mfa-przycisk mfa-przycisk--usun", li, "Usuń"); us.type = "button";
        us.addEventListener("click", function () { usun(c); });
      });
      el("div", "mfa-opis", kont, "Dwa urządzenia (np. telefon i drugi telefon albo komputer) chronią przed zablokowaniem konta po zgubieniu jednego. Kodów zapasowych system nie ma.");
      var dod = el("button", "mfa-przycisk mfa-przycisk--glowny", kont, "Dodaj urządzenie"); dod.type = "button";
      dod.addEventListener("click", dodaj);
    }
    function odswiez(blad) {
      return stan(sb).then(function (s) { rysuj(s, blad || ""); }, function (e) { wyczysc(kont); var b = el("div", "mfa-blad", kont, komunikatBledu(e)); b.setAttribute("role", "alert"); });
    }
    function usun(c) {
      if (zajety) return;
      Promise.resolve(pytaj("Usunąć urządzenie „" + c.nazwa + "”? Przy następnym logowaniu nie użyjesz z niego kodu.", { tak: "Usuń", niebezpieczne: true })).then(function (tak) {
        if (!tak) return null;
        zajety = true;
        return usunCzynnik(sb, c.id).then(function (r) { zajety = false; if (r.ok) komunikat("Urządzenie usunięte"); return odswiez(r.ok ? "" : r.blad); });
      });
    }
    function dodaj() {
      if (zajety) return;
      zajety = true;
      rozpocznijZapis(sb, "").then(function (z) {
        zajety = false;
        if (!z.ok) return odswiez(z.blad);
        wyczysc(kont);
        el("div", "mfa-krok-tytul", kont, "Dodaj urządzenie");
        el("div", "mfa-opis", kont, "1. Zainstaluj aplikację uwierzytelniającą (np. Google Authenticator, Microsoft Authenticator, Aegis). 2. Zeskanuj kod QR albo wpisz klucz ręcznie. 3. Wpisz 6-cyfrowy kod z aplikacji.");
        var img = el("img", "mfa-qr", kont); img.alt = "Kod QR do aplikacji uwierzytelniającej"; img.src = z.qr; img.width = 200; img.height = 200;
        el("div", "mfa-opis", kont, "Nie możesz zeskanować? Wpisz ten klucz w aplikacji:");
        el("code", "mfa-klucz", kont, z.sekret);
        var wej = poleKodu(kont, "mfa-pole");
        var bl = el("div", "mfa-blad", kont); bl.setAttribute("role", "alert");
        var ok = el("button", "mfa-przycisk mfa-przycisk--glowny", kont, "Potwierdź"); ok.type = "button";
        var anuluj = el("button", "mfa-przycisk", kont, "Anuluj"); anuluj.type = "button";
        function potwierdzKod() {
          if (zajety) return; zajety = true; ok.disabled = true; bl.textContent = "";
          zweryfikuj(sb, z.id, wej.value).then(function (r) {
            zajety = false; ok.disabled = false;
            if (!r.ok) { bl.textContent = r.blad; wej.value = ""; return null; }
            komunikat("Urządzenie dodane"); return odswiez("");
          });
        }
        ok.addEventListener("click", potwierdzKod);
        wej.addEventListener("keydown", function (ev) { if (ev.key === "Enter") { ev.preventDefault(); potwierdzKod(); } });
        anuluj.addEventListener("click", function () { Promise.resolve(sb.auth.mfa.unenroll({ factorId: z.id })).then(null, function () { return null; }).then(function () { return odswiez(""); }); });
      });
    }
    return { odswiez: odswiez };
  }

  g.BM_MFA = { WYMAGANE_URZADZENIA: WYMAGANE_URZADZENIA, kodWazny: kodWazny, qrBezpieczny: qrBezpieczny, wymagaKodu: wymagaKodu, komunikatBledu: komunikatBledu, dataPl: dataPl, stan: stan, czyWymagaKodu: czyWymagaKodu,
    zweryfikuj: zweryfikuj, rozpocznijZapis: rozpocznijZapis, usunCzynnik: usunCzynnik, krokKodu: krokKodu, panelBezpieczenstwa: panelBezpieczenstwa };
})(globalThis);
