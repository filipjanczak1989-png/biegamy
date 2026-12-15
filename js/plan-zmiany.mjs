/* Zmiany w planie ze śladem (etap 1 przesuwania, blizna-450; baza: migracja 20261239, blizna-448).
   Jeden moduł dla kalendarza (później także Dziś i Okienko): arkusz „Przesuń” z podglądem i ostrzeżeniami, „Nie zrobię”, usunięcie, edycja,
   pasek „Cofnij” i lista zmian widoczna dla trenera. ZASADY SĄ W BAZIE (plan_przesun_podglad i pokrewne); moduł tylko pyta, pokazuje i woła.
   Baza bez funkcji (front wszedł przed migracją albo po jej wycofaniu): każde wywołanie oddaje { brakFunkcji: true } i strona robi po staremu.
   Wszystko budowane przez createElement i textContent: tekst z bazy nigdy nie jest wstawiany jako kod strony. */
(function (w, d) {
  "use strict";
  var DNI = ["poniedziałek", "wtorek", "środa", "czwartek", "piątek", "sobota", "niedziela"], DNI_KROTKO = ["pon.", "wt.", "śr.", "czw.", "pt.", "sob.", "niedz."];
  var BLOKADY = {
    brak: "Nie mogę zmienić tego treningu.", nie_zaplanowany: "Ten trening jest już wykonany albo odpuszczony.", przeszly: "To trening z przeszłości.",
    ten_sam_dzien: "Trening już jest w tym dniu.", cel_przeszly: "Ten dzień już minął.", inny_tydzien: "Przesunąć można tylko w obrębie tego samego tygodnia.",
    dzien_startu: "W tym dniu masz start.", zrodlo: "Nie mogę zmienić tego treningu.", trenerski: "Ten trening ułożył trener. Możesz go odpuścić, usunąć może tylko trener.",
    pole: "Tego pola w treningu od trenera nie można zmienić.", wartosc: "Sprawdź wpisane wartości.", zmieniony: "Nie da się cofnąć: trening zmienił się w międzyczasie.",
    juz_cofniete: "Ta zmiana jest już cofnięta.",
    trenerski_prosba: "Ten trening ułożył trener. Skrócenie, zamianę i pominięcie zgłoś przez „Poproś o zmianę”.",
    bez_trenera: "Prośby o zmianę są tylko dla kont z trenerem.", nie_trenerski: "Prośbę można złożyć tylko dla treningu od trenera.", odpoczynek: "Dnia odpoczynku nie trzeba zmieniać.",
    start: "Start zmienia się w celach startowych, nie prośbą.", za_krotki: "Po skróceniu trening byłby za krótki.", juz_spokojny: "Ten trening jest już spokojny.",
    juz_jest: "Prośba o ten trening już czeka na trenera.", limit_otwartych: "Masz już 5 próśb czekających na trenera.", limit_dobowy: "Dziś wysłano już dużo próśb. Spróbuj jutro.",
    parametry: "Wybierz dzień albo wielkość skrócenia.", rodzaj: "Wybierz, o co prosisz.", rozstrzygnieta: "Ta prośba jest już rozstrzygnięta.", nieaktualna: "Trening zmienił się od prośby. Prośba jest nieaktualna."
  };
  var OSTRZEZENIA = {
    dwa_treningi: "W tym dniu jest już inny trening.", akcent_obok: "Dwa mocne treningi dzień po dniu.", przed_startem: "To mocny trening na 1–2 dni przed startem."
  };
  var RE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, RE_DATA = /^\d{4}-\d{2}-\d{2}$/;

  function el(tag, klasa, tekst) { var e = d.createElement(tag); if (klasa) e.className = klasa; if (tekst != null) e.textContent = String(tekst); return e; }
  function dwie(n) { return (n < 10 ? "0" : "") + n; }
  function klucz(x) { return x.getFullYear() + "-" + dwie(x.getMonth() + 1) + "-" + dwie(x.getDate()); }   /* klucz LOKALNY, nie toISOString */
  function dzis() { return klucz(new Date()); }
  function zKlucza(ds) { var c = String(ds).split("-"); return new Date(Number(c[0]), Number(c[1]) - 1, Number(c[2]), 12, 0, 0); }
  function numerDnia(ds) { return (zKlucza(ds).getDay() + 6) % 7; }   /* 0 = poniedziałek */
  function dniTygodnia(ds) { var p = zKlucza(ds); p.setDate(p.getDate() - numerDnia(ds)); var out = []; for (var i = 0; i < 7; i++) { var x = new Date(p.getTime()); x.setDate(p.getDate() + i); out.push(klucz(x)); } return out; }
  function dzienTekst(ds, krotko) { var x = zKlucza(ds); return (krotko ? DNI_KROTKO : DNI)[numerDnia(ds)] + " " + x.getDate() + "." + dwie(x.getMonth() + 1); }
  function kmTekst(km) { var n = Number(km); return n > 0 ? (Math.round(n * 10) / 10).toString().replace(".", ",") + " km" : ""; }
  function nazwaTreningu(t) { return [String(t && t.type || "Trening").slice(0, 40), kmTekst(t && (t.dist != null ? t.dist : t.distance_km))].filter(Boolean).join(" "); }

  /** Wywołanie funkcji bazy. Wynik: dane funkcji albo { brakFunkcji: true } (baza jej nie ma) albo { blad: true } (sieć, inny błąd). */
  function wolaj(sb, nazwa, args) {
    return Promise.resolve().then(function () { return sb.rpc(nazwa, args); }).then(function (r) {
      if (r && r.error) {
        var e = r.error, tekst = String(e.message || "");
        if (e.code === "PGRST202" || e.code === "42883" || /Could not find the function/i.test(tekst)) return { brakFunkcji: true };
        return { blad: true };
      }
      return r && r.data && typeof r.data === "object" ? r.data : { blad: true };
    }, function () { return { blad: true }; });
  }
  function tekstBlokady(wynik) { return (wynik && BLOKADY[wynik.blokada]) || "Nie udało się. Spróbuj ponownie."; }

  /** Zegarek: zdejmuje wpis treningu z kalendarza zegarka (true = był i został zdjęty) albo wysyła go ponownie. Zawsze po cichu. */
  function zegarek(sb, id, akcja) {
    return Promise.resolve().then(function () { return sb.auth.getSession(); }).then(function (s) {
      var sesja = s && s.data && s.data.session; if (!sesja || typeof w.fetch !== "function") return false;
      var adres = (w.SB_FN_URL || "https://afqojgkaveykxbltxzwm.supabase.co/functions/v1") + "/intervals-push";
      var ster = typeof AbortController === "function" ? new AbortController() : null, stoper = ster ? setTimeout(function () { ster.abort(); }, 6000) : null;
      return w.fetch(adres, { method: "POST", signal: ster ? ster.signal : undefined, headers: { "Authorization": "Bearer " + sesja.access_token, "Content-Type": "application/json" },
        body: JSON.stringify(akcja === "zdejmij" ? { training_id: id, action: "delete" } : { training_id: id }) })
        .then(function (r) { return r.json(); }).then(function (j) { if (stoper) clearTimeout(stoper); return !!(j && j.ok && (akcja === "zdejmij" ? j.deleted === true : true)); });
    }).catch(function () { return false; });
  }

  /* ── style (raz na stronę) ── */
  function style() {
    if (d.getElementById("bm-plan-styl")) return;
    var s = el("style"); s.id = "bm-plan-styl";
    s.textContent =
      "#bm-plan-ark{position:fixed;inset:0;z-index:9500;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.8)}" +
      "#bm-plan-ark .pz-a{width:100%;max-width:480px;max-height:92vh;max-height:92dvh;overflow-y:auto;-webkit-overflow-scrolling:touch;box-sizing:border-box;padding:14px 16px max(env(safe-area-inset-bottom,0px),18px);border-radius:22px 22px 0 0;background:#14121c;color:var(--st-tekst);font:400 14px/1.45 'DM Sans',sans-serif}" +
      "#bm-plan-ark .pz-g{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 4px}" +
      "#bm-plan-ark h2{margin:0;font:700 17px/1.25 'DM Sans',sans-serif;color:#fff}" +
      "#bm-plan-ark .pz-co{margin:0 0 12px;color:rgba(240,237,232,.7);font-size:13px}" +
      "#bm-plan-ark button{font-family:'DM Sans',sans-serif;cursor:pointer}" +
      "#bm-plan-ark .pz-x{flex:none;min-width:44px;min-height:44px;padding:0 12px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.07);color:var(--st-tekst);font-size:13px}" +
      "#bm-plan-ark .pz-dni{display:grid;gap:6px;margin:0 0 12px;padding:0;list-style:none}" +
      "#bm-plan-ark .pz-d{display:flex;align-items:center;gap:10px;width:100%;min-height:48px;padding:6px 12px;box-sizing:border-box;border-radius:12px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);color:var(--st-tekst);text-align:left;font-size:14px}" +
      "#bm-plan-ark .pz-d b{flex:none;width:92px;font-weight:700}" +
      "#bm-plan-ark .pz-d span{flex:1;min-width:0;color:rgba(240,237,232,.66);font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
      "#bm-plan-ark .pz-d[disabled]{opacity:.42;cursor:default}" +
      "#bm-plan-ark .pz-d[aria-pressed=true]{border-color:var(--st-akcent,var(--st-akcent));background:rgba(var(--st-akcent-rgb),.14)}" +
      "#bm-plan-ark .pz-pod{margin:0 0 12px;padding:12px;border-radius:12px;background:rgba(255,255,255,.05)}" +
      "#bm-plan-ark .pz-pod p{margin:0 0 6px}#bm-plan-ark .pz-pod p:last-child{margin:0}" +
      "#bm-plan-ark .pz-jak{font-weight:700;color:#fff}" +
      "#bm-plan-ark .pz-o{color:#ffc46b}#bm-plan-ark .pz-b{color:#ff8a8a}#bm-plan-ark .pz-i{color:rgba(240,237,232,.7);font-size:13px}" +
      "#bm-plan-ark .pz-tak{display:block;width:100%;min-height:48px;border:0;border-radius:14px;background:var(--st-akcent,var(--st-akcent));color:#fff;font-weight:700;font-size:15px}" +
      "#bm-plan-ark .pz-tak[disabled]{opacity:.45;cursor:default}" +
      "#bm-plan-ark textarea{display:block;width:100%;box-sizing:border-box;min-height:64px;margin:0 0 12px;padding:10px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.05);color:var(--st-tekst);font:400 14px/1.4 'DM Sans',sans-serif}" +
      "#bm-plan-cofnij{position:fixed;left:12px;right:12px;bottom:max(env(safe-area-inset-bottom,0px),14px);z-index:9600;display:flex;align-items:center;gap:10px;max-width:456px;margin:0 auto;padding:8px 8px 8px 14px;border-radius:14px;background:#22202c;border:1px solid rgba(255,255,255,.16);color:var(--st-tekst);font:400 14px/1.35 'DM Sans',sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.5)}" +
      "#bm-plan-cofnij span{flex:1;min-width:0}" +
      "#bm-plan-cofnij button{flex:none;min-width:44px;min-height:44px;padding:0 14px;border-radius:10px;border:1px solid var(--st-akcent,var(--st-akcent));background:none;color:var(--st-akcent,var(--st-akcent));font:700 14px/1 'DM Sans',sans-serif;cursor:pointer}" +
      ".bm-plan-hist{margin:14px 0 0;padding:12px 14px;border-radius:14px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);color:var(--st-tekst);font:400 13px/1.45 'DM Sans',sans-serif}" +
      ".bm-plan-hist h3{margin:0 0 8px;font:700 12px/1.2 'DM Sans',sans-serif;letter-spacing:.1em;text-transform:uppercase;color:rgba(240,237,232,.6)}" +
      ".bm-plan-hist ul{margin:0;padding:0;list-style:none}" +
      ".bm-plan-hist li{display:flex;align-items:center;gap:10px;padding:7px 0;border-top:1px solid rgba(255,255,255,.07)}.bm-plan-hist li:first-child{border-top:0}" +
      ".bm-plan-hist li div{flex:1;min-width:0}.bm-plan-hist small{display:block;color:rgba(240,237,232,.55);font-size:12px}" +
      ".bm-plan-hist .pz-cof{text-decoration:line-through;color:rgba(240,237,232,.5)}" +
      ".bm-plan-hist button{flex:none;min-width:44px;min-height:44px;padding:0 12px;border-radius:10px;border:1px solid rgba(255,255,255,.22);background:none;color:var(--st-tekst);font:700 13px/1 'DM Sans',sans-serif;cursor:pointer}";
    (d.head || d.documentElement).appendChild(s);
  }

  /* ── arkusz (warstwa zamykana „wstecz”, gdy strona ma window.bmWarstwa) ── */
  function arkusz(tytul, podtytul) {
    style();
    var stary = d.getElementById("bm-plan-ark"); if (stary && stary.parentNode) stary.parentNode.removeChild(stary);
    var ov = el("div"); ov.id = "bm-plan-ark"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", tytul);
    var a = el("div", "pz-a"), g = el("div", "pz-g"), x = el("button", "pz-x", "Zamknij"); x.setAttribute("type", "button");
    g.appendChild(el("h2", null, tytul)); g.appendChild(x); a.appendChild(g);
    if (podtytul) a.appendChild(el("p", "pz-co", podtytul));
    ov.appendChild(a); d.body.appendChild(ov);
    var usun = function () { if (ov.parentNode) ov.parentNode.removeChild(ov); };
    var zamknij = w.bmWarstwa && typeof w.bmWarstwa.otworz === "function" ? w.bmWarstwa.otworz(usun) : usun;
    x.addEventListener("click", function () { zamknij(); });
    ov.addEventListener("click", function (z) { if (z && z.target === ov) zamknij(); });
    return { korzen: a, zamknij: zamknij };
  }

  /* ── pasek „Cofnij” ── */
  var stoperCofnij = null;
  function schowajCofnij() { var p = d.getElementById("bm-plan-cofnij"); if (p && p.parentNode) p.parentNode.removeChild(p); if (stoperCofnij) { clearTimeout(stoperCofnij); stoperCofnij = null; } }
  function pasekCofnij(tekst, zmiana, o, poCofnieciu) {
    style(); schowajCofnij();
    if (typeof zmiana !== "string" || !RE_UUID.test(zmiana)) { if (o && o.powiedz) o.powiedz(tekst); return; }
    var p = el("div"); p.id = "bm-plan-cofnij"; p.setAttribute("role", "status");
    var b = el("button", null, "Cofnij"); b.setAttribute("type", "button");
    p.appendChild(el("span", null, tekst)); p.appendChild(b); d.body.appendChild(p);
    b.addEventListener("click", function () {
      b.disabled = true;
      cofnij(zmiana, o).then(function (wynik) { schowajCofnij(); if (wynik && wynik.ok && typeof poCofnieciu === "function") poCofnieciu(); });
    });
    stoperCofnij = setTimeout(schowajCofnij, 12000);
  }
  /** Cofnięcie zmiany: funkcja bazy, komunikat, odświeżenie strony. */
  function cofnij(zmiana, o) {
    return wolaj(o.sb, "plan_cofnij", { p_zmiana: zmiana }).then(function (v) {
      if (v.ok) { if (o.powiedz) o.powiedz("Cofnięte."); if (o.poZmianie) o.poZmianie(); }
      else if (o.powiedz) o.powiedz(v.brakFunkcji || v.blad ? "Nie udało się cofnąć. Spróbuj ponownie." : tekstBlokady(v));
      return v;
    });
  }

  /** Co jest w dniu, do wiersza arkusza: nazwy treningów albo „wolne”. */
  function opisDnia(lista, pomin) {
    var n = (lista || []).filter(function (x) { return x && x._id !== pomin && String(x.type || "").toLowerCase() !== "odpoczynek"; }).map(function (x) { return nazwaTreningu(x); });
    return n.length ? n.join(", ") : "wolne";
  }

  /** Arkusz „Przesuń”: siedem dni tygodnia treningu, po wyborze dnia podgląd z bazy, przy ostrzeżeniu z potwierdzeniem drugie dotknięcie.
      o: { sb, z (dzień treningu), na? (dzień wybrany z góry, np. po przeciągnięciu), coJestWDniu(ds), poZmianie(), powiedz(tekst), zrodlo? }.
      Wynik (Promise): { brakFunkcji: true } gdy baza nie ma funkcji (strona robi po staremu), inaczej { otwarty: true }. */
  function przesun(t, o) {
    if (!t || !RE_UUID.test(String(t._id || "")) || !o || !o.sb || !RE_DATA.test(String(o.z || ""))) return Promise.resolve({ blad: true });
    var dziś = dzis(), wybrany = null, podglad = null, potwierdzone = false, wToku = false;
    /* najpierw jedno pytanie do bazy: czy funkcje są (dzień „z” daje blokadę ten_sam_dzien albo inną, ale nie brak funkcji) */
    return wolaj(o.sb, "plan_przesun_podglad", { p_training: t._id, p_na: o.na && RE_DATA.test(o.na) ? o.na : o.z }).then(function (pierwszy) {
      if (pierwszy.brakFunkcji) return pierwszy;
      var A = arkusz("Przesuń trening", nazwaTreningu(t) + " · " + dzienTekst(o.z)), lista = el("ul", "pz-dni"), pod = el("div", "pz-pod"), tak = el("button", "pz-tak", "Wybierz dzień");
      tak.setAttribute("type", "button"); tak.disabled = true; pod.hidden = true;
      var guziki = {};
      var pokaz = function (v) {
        while (pod.firstChild) pod.removeChild(pod.firstChild);
        pod.hidden = false; podglad = v; potwierdzone = false;
        if (v.brakFunkcji || v.blad) { pod.appendChild(el("p", "pz-b", "Nie udało się sprawdzić tego dnia. Spróbuj ponownie.")); tak.disabled = true; tak.textContent = "Przesuń"; return; }
        if (!v.ok) { pod.appendChild(el("p", "pz-b", tekstBlokady(v))); tak.disabled = true; tak.textContent = "Przesuń"; return; }
        pod.appendChild(el("p", "pz-jak", nazwaTreningu(t) + ": " + dzienTekst(o.z) + " → " + dzienTekst(wybrany)));
        if (v.zamiana_odpoczynku) pod.appendChild(el("p", "pz-i", "Dzień odpoczynku przejdzie na " + dzienTekst(o.z, true) + "."));
        (Array.isArray(v.ostrzezenia) ? v.ostrzezenia : []).forEach(function (k) { if (OSTRZEZENIA[k]) pod.appendChild(el("p", "pz-o", "Uwaga: " + OSTRZEZENIA[k])); });
        if (v.trening && v.trening.trenerski && v.rola === "zawodnik") pod.appendChild(el("p", "pz-i", "Ten trening ułożył trener. Dostanie powiadomienie o zmianie i może ją cofnąć."));
        tak.disabled = false; tak.textContent = v.potwierdz ? "Rozumiem, przesuń mimo to" : "Przesuń";
      };
      var wybierz = function (ds, gotowy) {
        wybrany = ds; Object.keys(guziki).forEach(function (k) { guziki[k].setAttribute("aria-pressed", String(k === ds)); });
        tak.disabled = true; tak.textContent = "Sprawdzam…";
        if (gotowy) { pokaz(gotowy); return; }
        wolaj(o.sb, "plan_przesun_podglad", { p_training: t._id, p_na: ds }).then(function (v) { if (wybrany === ds) pokaz(v); });
      };
      dniTygodnia(o.z).forEach(function (ds) {
        var li = el("li"), b = el("button", "pz-d"); b.setAttribute("type", "button"); b.setAttribute("aria-pressed", "false");
        b.appendChild(el("b", null, dzienTekst(ds, true)));
        b.appendChild(el("span", null, ds === o.z ? "tu jest teraz" : ds < dziś ? "minął" : opisDnia(o.coJestWDniu ? o.coJestWDniu(ds) : [], t._id)));
        if (ds === o.z || ds < dziś) b.disabled = true; else b.addEventListener("click", function () { wybierz(ds); });
        guziki[ds] = b; li.appendChild(b); lista.appendChild(li);
      });
      A.korzen.appendChild(lista); A.korzen.appendChild(pod); A.korzen.appendChild(tak);
      tak.addEventListener("click", function () {
        if (wToku || !podglad || !podglad.ok || !wybrany) return;
        if (podglad.potwierdz && !potwierdzone) { potwierdzone = true; tak.textContent = "Potwierdź przesunięcie"; return; }   /* drugie potwierdzenie = drugie dotknięcie */
        wToku = true; tak.disabled = true; tak.textContent = "Przesuwam…";
        var cel = wybrany, bylNaZegarku = false;
        zegarek(o.sb, t._id, "zdejmij").then(function (byl) { bylNaZegarku = byl;
          return wolaj(o.sb, "plan_przesun", { p_training: t._id, p_na: cel, p_zrodlo: o.zrodlo || "plan", p_potwierdzam: !!podglad.potwierdz });
        }).then(function (v) {
          wToku = false;
          if (!v.ok) {
            if (bylNaZegarku) zegarek(o.sb, t._id, "wyslij");
            if (v.wymaga_potwierdzenia) { wybierz(cel, Object.assign({}, v, { ok: true, potwierdz: true })); return; }   /* stan zmienił się między podglądem a zapisem: pokaż ostrzeżenia, nie zapisuj po cichu */
            pokaz(v.brakFunkcji || v.blad ? { blad: true } : v); return;
          }
          if (bylNaZegarku) zegarek(o.sb, t._id, "wyslij");
          A.zamknij(); if (o.poZmianie) o.poZmianie();
          pasekCofnij("Przesunięte na " + dzienTekst(cel) + ".", v.zmiana, o, function () { if (bylNaZegarku) zegarek(o.sb, t._id, "zdejmij").then(function () { zegarek(o.sb, t._id, "wyslij"); }); });
        });
      });
      if (o.na && RE_DATA.test(o.na) && guziki[o.na] && !guziki[o.na].disabled) wybierz(o.na, pierwszy);
      return { otwarty: true };
    });
  }

  /** „Nie zrobię”: trening zostaje w planie jako odpuszczony; przy treningu trenera trener dostaje powiadomienie. */
  function odpusc(t, o) {
    if (!t || !RE_UUID.test(String(t._id || "")) || !o || !o.sb) return Promise.resolve({ blad: true });
    var A = arkusz("Nie zrobię tego treningu", nazwaTreningu(t) + (o.z ? " · " + dzienTekst(o.z) : "")), pole = el("textarea"), tak = el("button", "pz-tak", "Nie zrobię"), info = el("p", "pz-co");
    info.textContent = t._coachId ? "Trening zostanie w planie jako odpuszczony. Trener dostanie powiadomienie i może go przywrócić." : "Trening zostanie w planie jako odpuszczony. Możesz to cofnąć.";
    pole.setAttribute("maxlength", "200"); pole.setAttribute("placeholder", "Powód (nieobowiązkowo), np. przeziębienie"); pole.setAttribute("aria-label", "Powód"); tak.setAttribute("type", "button");
    var blad = el("p", "pz-b"); blad.hidden = true;
    A.korzen.appendChild(info); A.korzen.appendChild(pole); A.korzen.appendChild(blad); A.korzen.appendChild(tak);
    return new Promise(function (gotowe) {
      tak.addEventListener("click", function () {
        tak.disabled = true;
        wolaj(o.sb, "plan_odpusc", { p_training: t._id, p_powod: String(pole.value || "").trim().slice(0, 200) || null, p_zrodlo: o.zrodlo || "plan" }).then(function (v) {
          if (v.ok) { A.zamknij(); if (o.poZmianie) o.poZmianie(); pasekCofnij("Odpuszczone.", v.zmiana, o); gotowe(v); return; }
          if (v.brakFunkcji) { A.zamknij(); gotowe(v); return; }
          tak.disabled = false; blad.hidden = false; blad.textContent = v.blad ? "Nie udało się. Spróbuj ponownie." : tekstBlokady(v);
        });
      });
    });
  }

  /** Usunięcie własnego treningu ze śladem (cały trening zostaje w historii, „Cofnij” go przywraca). Pytanie „Usunąć?” zadaje strona.
      Zegarek: wpis zdejmowany PRZED usunięciem (funkcja wysyłki potrzebuje treningu w bazie); gdy baza odmówi, wraca na miejsce;
      po „Cofnij” przywrócony trening jest wysyłany ponownie, jeśli wcześniej tam był. */
  function usun(t, o) {
    if (!t || !RE_UUID.test(String(t._id || "")) || !o || !o.sb) return Promise.resolve({ blad: true });
    var bylNaZegarku = false;
    return zegarek(o.sb, t._id, "zdejmij").then(function (byl) { bylNaZegarku = byl; return wolaj(o.sb, "plan_usun", { p_training: t._id, p_zrodlo: o.zrodlo || "plan" }); }).then(function (v) {
      if (v.ok) { if (o.poZmianie) o.poZmianie(); pasekCofnij("Trening usunięty.", v.zmiana, o, function () { if (bylNaZegarku) zegarek(o.sb, t._id, "wyslij"); }); }
      else { if (bylNaZegarku && !v.brakFunkcji) zegarek(o.sb, t._id, "wyslij"); if (!v.brakFunkcji) v.tekst = v.blad ? "Nie udało się usunąć. Spróbuj ponownie." : tekstBlokady(v); }
      return v;
    });
  }

  /** Edycja zaplanowanego treningu ze śladem. pola: tylko to, co formularz pozwala zmienić. Wynik jak z bazy, z polem tekst przy odmowie. */
  function edytuj(id, pola, o) {
    if (!RE_UUID.test(String(id || "")) || !pola || typeof pola !== "object" || !o || !o.sb) return Promise.resolve({ blad: true, tekst: "Nie udało się zapisać." });
    return wolaj(o.sb, "plan_edytuj", { p_training: id, p_pola: pola, p_zrodlo: o.zrodlo || "plan" }).then(function (v) {
      if (v.ok && v.zmiana) pasekCofnij("Zapisane.", v.zmiana, o);
      else if (!v.ok && !v.brakFunkcji) v.tekst = v.blad ? "Nie udało się zapisać. Spróbuj ponownie." : tekstBlokady(v);
      return v;
    });
  }

  /* ── lista zmian (to widzi trener w kalendarzu zawodnika, a zawodnik u siebie) ── */
  var CO = { przesuniecie: "przesunięcie", edycja: "zmiana", odpuszczenie: "odpuszczony", usuniecie: "usunięty" };
  var POLA = { type: "rodzaj", distance_km: "km", duration_min: "czas", pace: "tempo", heart_rate: "tętno", description: "opis", steps: "rozpiska", steps_version: "rozpiska" };
  function opisZmiany(z, typ) {
    var nazwa = "„" + String(typ || "trening").slice(0, 40) + "”", p = z.przed || {}, po = z.po || {};
    if (z.rodzaj === "przesuniecie" && RE_DATA.test(String(p.date || "")) && RE_DATA.test(String(po.date || ""))) return nazwa + ": " + dzienTekst(p.date, true) + " → " + dzienTekst(po.date, true);
    if (z.rodzaj === "edycja") {
      var pola = Object.keys(po).map(function (k) { return POLA[k]; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; });
      var km = Object.prototype.hasOwnProperty.call(po, "distance_km") ? " (" + (p.distance_km == null ? "—" : p.distance_km) + " → " + (po.distance_km == null ? "—" : po.distance_km) + " km)" : "";
      return nazwa + ": zmiana (" + (pola.join(", ") || "szczegóły") + ")" + km;
    }
    if (z.rodzaj === "odpuszczenie") return nazwa + ": odpuszczony" + (po.powod ? " (" + String(po.powod).slice(0, 200) + ")" : "");
    if (z.rodzaj === "usuniecie") return nazwa + ": usunięty";
    return nazwa + ": " + (CO[z.rodzaj] || "zmiana");
  }
  /** Rysuje w korzeniu listę zmian z ostatnich 14 dni. o: { sb, athleteId, rola ('coach' | 'athlete'), poZmianie(), powiedz() }.
      Nic do pokazania, brak tabeli albo błąd: korzeń pusty i schowany (żadnej pustej ramki). */
  function historia(korzen, o) {
    if (!korzen) return Promise.resolve(0);
    var czysc = function () { while (korzen.firstChild) korzen.removeChild(korzen.firstChild); korzen.hidden = true; };
    if (!o || !o.sb || !RE_UUID.test(String(o.athleteId || ""))) { czysc(); return Promise.resolve(0); }
    var od = new Date(Date.now() - 14 * 86400000).toISOString(), ja = null, wiersze = [];
    return Promise.resolve().then(function () { return o.sb.auth.getSession(); }).then(function (s) {
      ja = s && s.data && s.data.session && s.data.session.user ? s.data.session.user.id : null;
      return o.sb.from("plan_zmiany").select("id,training_id,kto,rodzaj,trenerski,przed,po,utworzono,cofnieto_at").eq("athlete_id", o.athleteId).gte("utworzono", od).order("utworzono", { ascending: false }).limit(30);
    }).then(function (r) {
      if (!r || r.error || !Array.isArray(r.data) || !r.data.length) { czysc(); return 0; }
      wiersze = r.data;
      var ids = wiersze.map(function (z) { return z.training_id; }).filter(function (x, i, a) { return RE_UUID.test(String(x || "")) && a.indexOf(x) === i; });
      return (ids.length ? o.sb.from("trainings").select("id,type").in("id", ids) : Promise.resolve({ data: [] })).then(function (t) {
        var typy = {}; (t && Array.isArray(t.data) ? t.data : []).forEach(function (x) { typy[x.id] = x.type; });
        style(); czysc(); korzen.hidden = false; korzen.className = "bm-plan-hist";
        korzen.appendChild(el("h3", null, "Zmiany w planie (14 dni)"));
        var ul = el("ul");
        wiersze.forEach(function (z) {
          var li = el("li"), srodek = el("div"), kiedy = new Date(z.utworzono), moja = ja && z.kto === ja;
          var kto = moja ? "Ty" : o.rola === "coach" ? "Zawodnik" : "Trener";
          var tekst = el("span", z.cofnieto_at ? "pz-cof" : null, opisZmiany(z, typy[z.training_id] || (z.przed && z.przed.type)));
          srodek.appendChild(tekst);
          srodek.appendChild(el("small", null, kto + " · " + dzienTekst(klucz(kiedy), true) + " " + dwie(kiedy.getHours()) + ":" + dwie(kiedy.getMinutes()) + (z.cofnieto_at ? " · cofnięte" : "")));
          li.appendChild(srodek);
          var wolno = !z.cofnieto_at && (o.rola === "coach" ? (z.trenerski === true || moja) : moja);
          if (wolno) {
            var b = el("button", null, "Cofnij"); b.setAttribute("type", "button"); b.setAttribute("aria-label", "Cofnij: " + tekst.textContent);
            b.addEventListener("click", function () { b.disabled = true; cofnij(z.id, o).then(function (v) { if (!v.ok) b.disabled = false; }); });
            li.appendChild(b);
          }
          ul.appendChild(li);
        });
        korzen.appendChild(ul);
        return wiersze.length;
      });
    }).catch(function () { czysc(); return 0; });
  }

  w.BM_PLAN = { przesun: przesun, odpusc: odpusc, usun: usun, edytuj: edytuj, cofnij: cofnij, historia: historia, zegarek: zegarek,
    dzis: dzis, dniTygodnia: dniTygodnia, dzienTekst: dzienTekst, tekstBlokady: tekstBlokady, BLOKADY: BLOKADY, OSTRZEZENIA: OSTRZEZENIA, _opisZmiany: opisZmiany, _opisDnia: opisDnia,
    _arkusz: arkusz, _wolaj: wolaj };   /* blizna-608: arkusz i wołanie bazy dla js/plan-prosby.mjs */
})(window, document);
