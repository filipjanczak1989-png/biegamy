/* Prośby o zmianę planu (P1a, blizna-608; baza: migracja 20261274). Zawodnik z trenerem prosi o zmianę w treningu od trenera, trener akceptuje albo odrzuca.
   Zasady są w bazie (plan_prosba_zloz, plan_prosba_rozstrzygnij); moduł tylko pyta, pokazuje i woła. Zawodnik: arkusz „Poproś o zmianę”, status prośby.
   Trener: lista próśb zawodnika z Akceptuj / Odrzuć i polem odpowiedzi. Ból nie idzie tą drogą: przy „Pomiń” i przy słowach o bólu jest przycisk zgłoszenia bólu.
   Wszystko budowane przez createElement i textContent: tekst z bazy (komentarz, odpowiedź) nigdy nie jest wstawiany jako kod strony.
   Wymaga js/plan-zmiany.mjs (arkusz, wolaj, style). Baza bez funkcji: wywołania oddają { brakFunkcji: true }, strona nie pokazuje przycisku. */
(function (w, d) {
  "use strict";
  var RODZAJE = { przesun: "Przesuń na inny dzień", skroc: "Skróć", spokojny: "Zamień na spokojny bieg", pomin: "Pomiń ten trening" };
  var STATUSY = { czeka: "Czeka na trenera", zaakceptowana: "Zaakceptowana", odrzucona: "Odrzucona", wycofana: "Wycofana", wygasla: "Wygasła", nieaktualna: "Nieaktualna (trening się zmienił)" };
  var RE_BOL = /ból|boli|bolą|boląc|kontuzj|uraz|ścięg|achill|zerwan|naderwan|skręc/i;
  var RE_MOCNY = /^(długi|tempo|progresja|interwały)$/i;
  var RE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  var DNI = ["poniedziałek", "wtorek", "środa", "czwartek", "piątek", "sobota", "niedziela"];

  function el(tag, klasa, tekst) { var e = d.createElement(tag); if (klasa) e.className = klasa; if (tekst != null) e.textContent = String(tekst); return e; }
  function plan() { return w.BM_PLAN || null; }
  function dzienTekst(ds) { return plan() ? plan().dzienTekst(ds, true) : String(ds); }
  function km(x) { var n = Number(x); return n > 0 ? (Math.round(n * 10) / 10).toString().replace(".", ",") + " km" : ""; }
  function wolaj(sb, nazwa, args) { return plan()._wolaj(sb, nazwa, args); }

  /* Skrócenie do pokazania w arkuszu (to samo co plan__skrocenie w bazie; baza i tak sprawdza od nowa). Zwraca { km, min } albo null. */
  function skrocenie(dist, czas, proc) {
    var d0 = Number(dist) || 0, m0 = Number(czas) || 0;
    if (proc !== 25 && proc !== 50) return null;
    if (d0 > 0) { var nk = Math.round(d0 * (100 - proc) / 100 * 2) / 2; return nk < 3 ? null : { km: nk, min: m0 > 0 ? Math.round(m0 * (100 - proc) / 100) : null }; }
    if (m0 > 0) { var nm = Math.round(m0 * (100 - proc) / 100); return nm < 20 ? null : { km: null, min: nm }; }
    return null;
  }

  function opisProsby(p) {
    var t = p.trening || {}, par = p.parametry || {}, typ = String(t.type || "trening").slice(0, 40), z = /^\d{4}-\d{2}-\d{2}$/.test(String(t.date || "")) ? dzienTekst(t.date) : "";
    if (p.rodzaj === "przesun") return "Przesuń „" + typ + "”" + (z ? " z " + z : "") + (/^\d{4}-\d{2}-\d{2}$/.test(String(par.na || "")) ? " na " + dzienTekst(par.na) : "");
    if (p.rodzaj === "skroc") return "Skróć „" + typ + "”" + (z ? " (" + z + ")" : "") + " o " + (Number(par.procent) || "?") + "%";
    if (p.rodzaj === "spokojny") return "Zamień „" + typ + "”" + (z ? " (" + z + ")" : "") + " na spokojny bieg";
    return "Pomiń „" + typ + "”" + (z ? " (" + z + ")" : "");
  }

  function style() {
    if (d.getElementById("bm-prosby-styl")) return;
    var s = el("style"); s.id = "bm-prosby-styl";
    s.textContent =
      "#bm-plan-ark .pr-op{display:grid;gap:6px;margin:0 0 12px;padding:0;list-style:none}" +
      "#bm-plan-ark .pr-o{display:block;width:100%;min-height:48px;padding:8px 12px;box-sizing:border-box;border-radius:12px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);color:var(--st-tekst);text-align:left;font-size:14px;font-weight:700}" +
      "#bm-plan-ark .pr-o[aria-pressed=true]{border-color:var(--st-akcent);background:rgba(var(--st-akcent-rgb),.14)}" +
      "#bm-plan-ark .pr-o[disabled]{opacity:.42;cursor:default}" +
      "#bm-plan-ark .pr-st{margin:0 0 12px;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.05);font-size:13px}" +
      "#bm-plan-ark .pr-bol{margin:0 0 12px;padding:10px 12px;border-radius:12px;border:1px solid rgba(var(--st-uwaga-rgb),.55);background:rgba(var(--st-uwaga-rgb),.1);font-size:13px}" +
      "#bm-plan-ark .pr-bol button{display:block;width:100%;min-height:44px;margin:8px 0 0;border-radius:10px;border:1px solid rgba(var(--st-uwaga-rgb),.7);background:none;color:var(--st-uwaga);font-weight:700;font-size:14px}" +
      "#bm-plan-ark .pr-skr{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:0 0 12px}" +
      ".bm-prosby{margin:14px 0 0;padding:12px 14px;border-radius:14px;background:rgba(255,255,255,.04);border:1px solid rgba(var(--st-uwaga-rgb),.4);color:var(--st-tekst);font:400 13px/1.45 'DM Sans',sans-serif}" +
      ".bm-prosby h3{margin:0 0 8px;font:700 12px/1.2 'DM Sans',sans-serif;letter-spacing:.1em;text-transform:uppercase;color:rgba(240,237,232,.6)}" +
      ".bm-prosby ul{margin:0;padding:0;list-style:none}" +
      ".bm-prosby li{padding:10px 0;border-top:1px solid rgba(255,255,255,.07)}.bm-prosby li:first-child{border-top:0}" +
      ".bm-prosby b{display:block;color:#fff}.bm-prosby small{display:block;color:rgba(240,237,232,.6);font-size:12px}" +
      ".bm-prosby .pr-ost{color:#ffc46b}.bm-prosby .pr-bl{color:#ff8a8a}" +
      ".bm-prosby textarea{display:block;width:100%;box-sizing:border-box;min-height:44px;margin:8px 0;padding:8px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.05);color:var(--st-tekst);font:400 14px/1.4 'DM Sans',sans-serif}" +
      ".bm-prosby .pr-bt{display:flex;gap:8px}.bm-prosby .pr-bt button{flex:1;min-height:44px;border-radius:10px;border:1px solid rgba(255,255,255,.22);background:none;color:var(--st-tekst);font:700 14px/1 'DM Sans',sans-serif;cursor:pointer}" +
      ".bm-prosby .pr-bt .pr-tak{background:var(--st-akcent);border-color:var(--st-akcent);color:#fff}" +
      ".pr-plakietka{display:inline-block;margin-top:6px;padding:3px 8px;border-radius:10px;font-size:11px;font-weight:700;border:1px solid rgba(var(--st-uwaga-rgb),.55);color:var(--st-uwaga);background:rgba(var(--st-uwaga-rgb),.1)}";
    (d.head || d.documentElement).appendChild(s);
  }

  /** Prośby konta (najnowsze pierwsze); wygasanie liczy baza przy odświeżeniu. Brak tabeli albo błąd: pusta lista. */
  function wczytaj(sb, athleteId) {
    if (!sb || !RE_UUID.test(String(athleteId || ""))) return Promise.resolve([]);
    return wolaj(sb, "plan_prosby_odswiez", {}).then(function () {
      return sb.from("plan_prosby").select("id,athlete_id,training_id,rodzaj,parametry,trening,komentarz,status,odpowiedz,utworzono,rozstrzygnieto_at").eq("athlete_id", athleteId).order("utworzono", { ascending: false }).limit(60);
    }).then(function (r) { return r && !r.error && Array.isArray(r.data) ? r.data : []; }).catch(function () { return []; });
  }
  /** Najnowsza prośba na trening: { treningId: prośba }. */
  function poTreningu(lista) { var m = {}; (lista || []).forEach(function (p) { if (p && !m[p.training_id]) m[p.training_id] = p; }); return m; }
  function plakietka(p) {
    if (!p) return "";
    if (p.status === "czeka") return "Prośba wysłana";
    if (p.status === "zaakceptowana") return "Prośba zaakceptowana";
    if (p.status === "odrzucona") return "Prośba odrzucona";
    return "";
  }

  /** Arkusz zawodnika. t: trening z kalendarza ({ _id, type, dist, time }); o: { sb, z (dzień), coJestWDniu(ds), prosba? (najnowsza na ten trening), zglosBol(), poZmianie(), powiedz(tekst) }. */
  function otworz(t, o) {
    if (!plan() || !t || !RE_UUID.test(String(t._id || "")) || !o || !o.sb) return Promise.resolve({ blad: true });
    style();
    var P = plan(), A = P._arkusz("Poproś o zmianę", String(t.type || "Trening").slice(0, 40) + (km(t.dist != null ? t.dist : t.distance_km) ? " " + km(t.dist != null ? t.dist : t.distance_km) : "") + " · " + P.dzienTekst(o.z)), dz = P.dzis();
    var rodzaj = null, param = {}, wToku = false;
    var dist = t.dist != null ? t.dist : t.distance_km, czas = t.time != null ? t.time : t.duration_min;

    var stan = o.prosba;
    if (stan) {
      var blok = el("div", "pr-st");
      blok.appendChild(el("b", null, STATUSY[stan.status] || stan.status));
      blok.appendChild(el("div", null, opisProsby(stan)));
      if (stan.odpowiedz) blok.appendChild(el("div", null, "Trener: " + stan.odpowiedz));
      if (stan.status === "czeka") {
        var wyc = el("button", "pz-x", "Wycofaj prośbę"); wyc.setAttribute("type", "button"); wyc.style.marginTop = "8px";
        wyc.addEventListener("click", function () {
          wyc.disabled = true;
          wolaj(o.sb, "plan_prosba_wycofaj", { p_id: stan.id }).then(function (v) { if (v.ok) { A.zamknij(); if (o.powiedz) o.powiedz("Prośba wycofana."); if (o.poZmianie) o.poZmianie(); } else { wyc.disabled = false; if (o.powiedz) o.powiedz(P.tekstBlokady(v)); } });
        });
        blok.appendChild(wyc);
      }
      A.korzen.appendChild(blok);
      if (stan.status === "czeka") return Promise.resolve({ otwarty: true });
    }

    var lista = el("ul", "pr-op"), guziki = {}, sekcja = el("div"), bol = el("div", "pr-bol"), kom = el("textarea"), tak = el("button", "pz-tak", "Wyślij prośbę"), blad = el("p", "pz-b");
    bol.hidden = true; blad.hidden = true; tak.setAttribute("type", "button"); tak.disabled = true;
    kom.setAttribute("maxlength", "300"); kom.setAttribute("placeholder", "Komentarz do trenera (nieobowiązkowo)"); kom.setAttribute("aria-label", "Komentarz do trenera");
    bol.appendChild(el("div", null, "Boli? Nie zgłaszaj tego prośbą. Zgłoś ból przyciskiem bólu: trener dowie się od razu i dostosuje plan."));
    var bb = el("button", null, "Zgłoś ból"); bb.setAttribute("type", "button");
    bb.addEventListener("click", function () { A.zamknij(); if (o.zglosBol) o.zglosBol(); });
    bol.appendChild(bb);

    function odswiez() {
      var ok = false;
      if (rodzaj === "przesun") ok = !!param.na; else if (rodzaj === "skroc") ok = !!param.procent; else ok = rodzaj === "spokojny" || rodzaj === "pomin";
      tak.disabled = !ok || wToku;
      bol.hidden = !(rodzaj === "pomin" || RE_BOL.test(kom.value || ""));
    }
    function rysujSekcje() {
      while (sekcja.firstChild) sekcja.removeChild(sekcja.firstChild);
      if (rodzaj === "przesun") {
        var ul = el("ul", "pz-dni");
        P.dniTygodnia(o.z).forEach(function (ds) {
          var li = el("li"), b = el("button", "pz-d"); b.setAttribute("type", "button"); b.setAttribute("aria-pressed", String(param.na === ds));
          b.appendChild(el("b", null, P.dzienTekst(ds, true)));
          b.appendChild(el("span", null, ds === o.z ? "tu jest teraz" : ds < dz ? "minął" : P._opisDnia(o.coJestWDniu ? o.coJestWDniu(ds) : [], t._id)));
          if (ds === o.z || ds < dz) b.disabled = true; else b.addEventListener("click", function () { param = { na: ds }; rysujSekcje(); odswiez(); });
          li.appendChild(b); ul.appendChild(li);
        });
        sekcja.appendChild(ul);
        sekcja.appendChild(el("p", "pz-i", "Trener zdecyduje, czy się zgadza."));
      } else if (rodzaj === "skroc") {
        var wr = el("div", "pr-skr");
        [25, 50].forEach(function (proc) {
          var wyn = skrocenie(dist, czas, proc), b = el("button", "pr-o", "O " + proc + "%" + (wyn ? " → " + (wyn.km ? km(wyn.km) : wyn.min + " min") : ""));
          b.setAttribute("type", "button"); b.setAttribute("aria-pressed", String(param.procent === proc));
          if (!wyn) { b.disabled = true; b.textContent = "O " + proc + "% (za krótki)"; } else b.addEventListener("click", function () { param = { procent: proc }; rysujSekcje(); odswiez(); });
          wr.appendChild(b);
        });
        sekcja.appendChild(wr);
      }
    }
    Object.keys(RODZAJE).forEach(function (k) {
      var li = el("li"), b = el("button", "pr-o", RODZAJE[k]); b.setAttribute("type", "button"); b.setAttribute("aria-pressed", "false");
      if (k === "spokojny" && !RE_MOCNY.test(String(t.type || "").trim())) b.disabled = true;
      if (k === "skroc" && !skrocenie(dist, czas, 25)) b.disabled = true;
      b.addEventListener("click", function () { rodzaj = k; param = {}; Object.keys(guziki).forEach(function (x) { guziki[x].setAttribute("aria-pressed", String(x === k)); }); rysujSekcje(); odswiez(); });
      guziki[k] = b; li.appendChild(b); lista.appendChild(li);
    });
    kom.addEventListener("input", odswiez);
    A.korzen.appendChild(lista); A.korzen.appendChild(sekcja); A.korzen.appendChild(kom); A.korzen.appendChild(bol); A.korzen.appendChild(blad); A.korzen.appendChild(tak);
    tak.addEventListener("click", function () {
      if (wToku || !rodzaj) return;
      wToku = true; tak.disabled = true; tak.textContent = "Wysyłam…"; blad.hidden = true;
      wolaj(o.sb, "plan_prosba_zloz", { p_training: t._id, p_rodzaj: rodzaj, p_parametry: param, p_komentarz: String(kom.value || "").trim().slice(0, 300) || null }).then(function (v) {
        wToku = false; tak.textContent = "Wyślij prośbę";
        if (v.ok) { A.zamknij(); if (o.powiedz) o.powiedz("Prośba wysłana do trenera."); if (o.poZmianie) o.poZmianie(); return; }
        blad.hidden = false; blad.textContent = v.brakFunkcji || v.blad ? "Nie udało się wysłać. Spróbuj ponownie." : P.tekstBlokady(v); odswiez();
      });
    });
    return Promise.resolve({ otwarty: true });
  }

  /** Panel trenera: prośby zawodnika (czekające z przyciskami, rozstrzygnięte z ostatnich 14 dni). Pusto albo brak tabeli: korzeń pusty i schowany.
      o: { sb, athleteId, poZmianie(), powiedz(tekst) }. Wynik: liczba czekających. */
  function panelTrenera(korzen, o) {
    if (!korzen) return Promise.resolve(0);
    var czysc = function () { while (korzen.firstChild) korzen.removeChild(korzen.firstChild); korzen.hidden = true; };
    if (!plan() || !o || !o.sb || !RE_UUID.test(String(o.athleteId || ""))) { czysc(); return Promise.resolve(0); }
    return wczytaj(o.sb, o.athleteId).then(function (wiersze) {
      var od = Date.now() - 14 * 86400000;
      wiersze = wiersze.filter(function (p) { return p.status === "czeka" || (p.status === "zaakceptowana" || p.status === "odrzucona") && new Date(p.rozstrzygnieto_at || p.utworzono).getTime() >= od; });
      if (!wiersze.length) { czysc(); return 0; }
      style(); czysc(); korzen.hidden = false; korzen.className = "bm-prosby"; korzen.id = korzen.id || "plan-prosby";
      korzen.appendChild(el("h3", null, "Prośby o zmianę w planie"));
      var ul = el("ul"), czekajace = 0;
      wiersze.forEach(function (p) {
        var li = el("li"); li.appendChild(el("b", null, opisProsby(p)));
        if (p.komentarz) li.appendChild(el("small", null, "Zawodnik: " + p.komentarz));
        if (p.status !== "czeka") { li.appendChild(el("small", null, (STATUSY[p.status] || p.status) + (p.odpowiedz ? " · Ty: " + p.odpowiedz : ""))); ul.appendChild(li); return; }
        czekajace++;
        var info = el("small", null, "Sprawdzam…"), odp = el("textarea"), bt = el("div", "pr-bt"), ak = el("button", "pr-tak", "Akceptuj"), od2 = el("button", null, "Odrzuć"), potw = false, ostatni = null;
        odp.setAttribute("maxlength", "300"); odp.setAttribute("placeholder", "Odpowiedź (nieobowiązkowo)"); odp.setAttribute("aria-label", "Odpowiedź dla zawodnika");
        ak.setAttribute("type", "button"); od2.setAttribute("type", "button");
        bt.appendChild(ak); bt.appendChild(od2); li.appendChild(info); li.appendChild(odp); li.appendChild(bt);
        var P = plan(), OSTRZ = P.OSTRZEZENIA;
        wolaj(o.sb, "plan_prosba_rozstrzygnij", { p_id: p.id, p_decyzja: "podglad", p_odpowiedz: null, p_potwierdzam: false }).then(function (v) {
          ostatni = v;
          if (v.blokada === "nieaktualna" || v.status === "nieaktualna") { info.className = "pr-bl"; info.textContent = "Trening zmienił się od prośby. Prośba jest nieaktualna."; ak.disabled = true; return; }
          if (!v.ok) { info.className = "pr-bl"; info.textContent = v.brakFunkcji || v.blad ? "Nie udało się sprawdzić prośby." : P.tekstBlokady(v); ak.disabled = true; return; }
          var ost = (Array.isArray(v.ostrzezenia) ? v.ostrzezenia : []).map(function (k) { return OSTRZ[k]; }).filter(Boolean);
          info.textContent = ost.length ? "Uwaga: " + ost.join(" ") + " Akceptacja wymaga drugiego dotknięcia." : "Brak ostrzeżeń.";
          if (ost.length) info.className = "pr-ost";
        });
        function rozstrzygnij(decyzja) {
          ak.disabled = true; od2.disabled = true;
          wolaj(o.sb, "plan_prosba_rozstrzygnij", { p_id: p.id, p_decyzja: decyzja, p_odpowiedz: String(odp.value || "").trim().slice(0, 300) || null, p_potwierdzam: potw }).then(function (v) {
            if (v.ok) { if (o.powiedz) o.powiedz(decyzja === "akceptuj" ? "Zaakceptowane. Plan zmieniony." : "Odrzucone."); if (o.poZmianie) o.poZmianie(); panelTrenera(korzen, o); return; }
            if (v.wymaga_potwierdzenia) { potw = true; ak.disabled = false; od2.disabled = false; ak.textContent = "Potwierdź akceptację mimo ostrzeżenia"; return; }
            ak.disabled = false; od2.disabled = false; info.className = "pr-bl";
            info.textContent = v.brakFunkcji || v.blad ? "Nie udało się. Spróbuj ponownie." : P.tekstBlokady(v);
            if (v.blokada === "nieaktualna" || v.status === "nieaktualna") { ak.disabled = true; }
          });
        }
        ak.addEventListener("click", function () { if (ostatni && ostatni.potwierdz && !potw) { potw = true; ak.textContent = "Potwierdź akceptację mimo ostrzeżenia"; return; } rozstrzygnij("akceptuj"); });
        od2.addEventListener("click", function () { rozstrzygnij("odrzuc"); });
        ul.appendChild(li);
      });
      korzen.appendChild(ul);
      return czekajace;
    }).catch(function () { czysc(); return 0; });
  }

  w.BM_PROSBY = { otworz: otworz, wczytaj: wczytaj, poTreningu: poTreningu, plakietka: plakietka, panelTrenera: panelTrenera, _skrocenie: skrocenie, _opisProsby: opisProsby, STATUSY: STATUSY, RODZAJE: RODZAJE, _RE_BOL: RE_BOL };
})(window, document);
