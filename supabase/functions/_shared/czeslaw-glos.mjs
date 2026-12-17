/* Głos Czesława (blizna 616, etap D3): zamiana tekstu na nagranie u dostawcy głosu, z pamięcią nagrań gotowych kwestii.
   CZYSTE FUNKCJE, bez bazy i bez sieci: dostawcę, magazyn nagrań i sesję podaje index.ts przez `deps`.

   JEDNO USTAWIENIE GŁOSU: napis "dostawca:głos:model", np. "elevenlabs:IDENTYFIKATOR_GLOSU:eleven_v4_turbo".
   Domyślne jest niżej (USTAWIENIE_DOMYSLNE); sekret funkcji CZESLAW_GLOS je zastępuje. Zmiana głosu = zmiana sekretu, bez kodu strony i bez wdrożenia strony.

   PAMIĘĆ NAGRAŃ: tekst z listy gotowych wejść (js/czeslaw-kwestie.js) jest generowany raz i zapisywany w prywatnym kubełku;
   kolejne odtworzenia idą z pliku i nic nie kosztują. Nazwa pliku zależy od ustawienia głosu i tekstu, więc po zmianie głosu
   albo tekstu powstaje nowe nagranie, a stare po prostu przestaje być używane.
   ⚠️ Odpowiedzi mózgu NIE są zapisywane: do kubełka trafia wyłącznie tekst, który jest na liście gotowych wejść w repo.

   ⚠️ Odpowiedzi o konkretnych osobach nie mają głosu (decyzja z 15.12.2026): strona ich tu nie wysyła, a ta funkcja nie dostaje
   niczego poza tekstem do przeczytania. Treść tekstu nie jest logowana. */

import { stoper } from "./czeslaw-czasy.mjs";

const USTAWIENIE_DOMYSLNE = "elevenlabs:nPczCjzI2devNBz1zQrb:eleven_v4_turbo";
const DOSTAWCY = ["elevenlabs"];
const PRZERWA_PO_LIMICIE_MIN = 10;
const TEKST_MAX = 600;
const KUBELEK = "czeslaw-glos";
const J = (status, cialo) => ({ status, cialo });

/** { ok, dostawca, glos, model } z napisu "dostawca:głos:model"; zły napis = { ok: false }. */
function czytajUstawienie(napis) {
  const cz = String(napis == null ? "" : napis).trim().split(":");
  if (cz.length !== 3) return { ok: false };
  const [dostawca, glos, model] = cz;
  if (!DOSTAWCY.includes(dostawca) || !/^[A-Za-z0-9_-]{3,64}$/.test(glos) || !/^[A-Za-z0-9_.-]{3,64}$/.test(model)) return { ok: false };
  return { ok: true, dostawca, glos, model };
}

/** Tekst do przeczytania: napis, pojedyncze spacje, bez znaków sterujących; pusty albo dłuższy niż TEKST_MAX = null. */
function czyscTekst(v) {
  if (typeof v !== "string" || v.length > TEKST_MAX * 4) return null;
  const t = v.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
  return t && t.length <= TEKST_MAX ? t : null;
}

/** Wszystkie teksty gotowych wejść z js/czeslaw-kwestie.js (podstawowe i warianty), a od blizny 622 także zdania treningu
    na stanowisku (dodatkowe: policzalna lista z js/czeslaw-trening.mjs). */
function listaGotowych(K, dodatkowe) {
  const k = K && typeof K === "object" ? K : {}, w = [];
  const dodaj = (t) => { const x = czyscTekst(t); if (x && !w.includes(x)) w.push(x); };
  (Array.isArray(k.KWESTIE) ? k.KWESTIE : []).forEach((e) => { if (!e) return; dodaj(e.tekst); (Array.isArray(e.warianty) ? e.warianty : []).forEach(dodaj); });
  [k.NIE_DOSLYSZALEM, k.BEZ_ODPOWIEDZI, k.AWARIA, k.BEZ_INTERNETU, k.LIMIT_ROZMOW].forEach(dodaj);
  [k.NIE_DOSLYSZALEM_WARIANTY, k.BEZ_ODPOWIEDZI_WARIANTY, k.AWARIA_WARIANTY].forEach((l) => (Array.isArray(l) ? l : []).forEach(dodaj));
  (Array.isArray(dodatkowe) ? dodatkowe : []).forEach(dodaj);
  return w;
}

/** Ścieżka nagrania w kubełku: zależy od dostawcy, głosu, modelu i tekstu. */
async function sciezkaNagrania(ust, tekst) {
  const dane = new TextEncoder().encode(JSON.stringify([ust.dostawca, ust.glos, ust.model, tekst]));
  const skrot = new Uint8Array(await crypto.subtle.digest("SHA-256", dane));
  return ust.dostawca + "/" + Array.from(skrot, (b) => b.toString(16).padStart(2, "0")).join("") + ".mp3";
}

const NAGRANIE_MAX = 1048576;
function czyDzwiek(a) { return a instanceof Uint8Array && a.length > 100 && a.length <= NAGRANIE_MAX; }
function czyStrumien(s) { return !!s && typeof s.pipeThrough === "function" && typeof s.getReader === "function"; }

/** Strumień nagrania od dostawcy idzie do strony od pierwszych bajtów (blizna 625b), bez czekania na całość.
    Gdy podano poKoncu (gotowe wejście do zapisania w kubełku), kawałki są po drodze zbierane i po PEŁNYM strumieniu oddawane do poKoncu(Uint8Array).
    Strumień urwany (błąd dostawcy, rezygnacja strony) niczego nie oddaje; nagranie za małe albo większe niż NAGRANIE_MAX też nie. */
function przekazStrumien(strumien, poKoncu) {
  if (typeof poKoncu !== "function") return strumien;
  let kawalki = [], ile = 0;
  return strumien.pipeThrough(new TransformStream({
    transform(k, wyjscie) {
      wyjscie.enqueue(k);
      ile += k.byteLength;
      if (ile > NAGRANIE_MAX) kawalki = null; else kawalki.push(k);
    },
    async flush() {
      if (!kawalki) return;
      const calosc = new Uint8Array(ile);
      let p = 0;
      for (const k of kawalki) { calosc.set(k, p); p += k.byteLength; }
      if (!czyDzwiek(calosc)) return;
      try { await poKoncu(calosc); } catch (_) { /* nagranie i tak doszło do strony; zapis spróbuje się przy następnym razie */ }
    },
  }));
}

/** Jedno żądanie. deps: { ustawienie, maKlucz, gotowe: string[], user(), czyTrener(id), czytajNagranie(sciezka), zapiszNagranie(sciezka, dzwiek),
      syntezuj({ dostawca, glos, model, tekst }) → { ok, strumien } (ReadableStream z nagraniem; albo dzwiek: Uint8Array z całością) albo { ok: false, kod, powod }, zdarzenie(nazwa, liczba) }.
    Zwraca { status, cialo } przy odmowie albo { status: 200, dzwiek, zrodlo: "plik" | "nowe" }: z pliku dzwiek to Uint8Array, nowe nagranie to strumień.
    deps.zegarMs() (blizna 625): gdy jest, wynik dostaje pole czasy z czasem etapów; syntezuj może oddać pierwszyMs (czas do odpowiedzi dostawcy).
    Rozgrzewka (blizna 625): { rozgrzewka: true } sprawdza sesję i konto, po czym kończy. Nie czyta nagrań i nie woła dostawcy. */
/* Tester (blizna 630) NIGDY nie dostaje głosu od dostawcy ani nagrań z kubełka: odmowa zapada tutaj, po stronie serwera, przed jakimkolwiek odczytem.
   Strona czyta mu odpowiedzi głosem zapasowym urządzenia. Stałe słowo odmowy odróżnia testera od obcego konta. */
const TESTER_BEZ_GLOSU = "tester-bez-glosu";
async function rolaGlosu(d, id) {
  if ((await d.czyTrener(id)) === true) return "trener";
  if (typeof d.czyTester === "function" && (await d.czyTester(id)) === true) return "tester";
  return "";
}

async function obsluz(cialo, deps) {
  const d = deps || {};
  const st = stoper(d.zegarMs);
  /* Etap „wejście” (blizna 625d): od wejścia żądania do tej chwili (index.ts podaje startMs). */
  if (typeof d.zegarMs === "function" && typeof d.startMs === "number") st.ustaw("wejscie", d.zegarMs() - d.startMs);
  const w = await obsluzTekst(cialo, d, st);
  return typeof d.zegarMs === "function" ? { ...w, czasy: st.wynik() } : w;
}

async function obsluzTekst(cialo, d, st) {
  let user = null;
  try { user = await d.user(); } catch (_) { user = null; }
  st.etap("sesja");
  if (!user || typeof user.id !== "string" || !user.id) return J(401, { blad: "brak-sesji" });

  if (cialo && typeof cialo === "object" && !Array.isArray(cialo) && cialo.rozgrzewka === true) {
    let rozgrzany = "";
    try { rozgrzany = await rolaGlosu(d, user.id); } catch (_) { return J(503, { blad: "baza" }); }
    st.etap("baza");
    return rozgrzany === "trener" ? J(200, { rozgrzewka: true }) : J(403, { blad: rozgrzany === "tester" ? TESTER_BEZ_GLOSU : "nie-trener" });
  }

  const tekst = czyscTekst(cialo && typeof cialo === "object" ? cialo.tekst : null);
  if (!tekst) return J(400, { blad: "zly-tekst" });

  let rola = "";
  try { rola = await rolaGlosu(d, user.id); } catch (_) { return J(503, { blad: "baza" }); }
  st.etap("baza");
  if (rola !== "trener") return J(403, { blad: rola === "tester" ? TESTER_BEZ_GLOSU : "nie-trener" });

  const ust = czytajUstawienie(d.ustawienie);
  if (!ust.ok) return J(503, { blad: "ustawienie", wylacz: true });

  const gotowe = Array.isArray(d.gotowe) && d.gotowe.includes(tekst);
  const sciezka = gotowe ? await sciezkaNagrania(ust, tekst) : "";
  if (gotowe) {
    let zPliku = null;
    try { zPliku = await d.czytajNagranie(sciezka); } catch (_) { zPliku = null; }
    st.etap("plik");
    if (czyDzwiek(zPliku)) return { status: 200, dzwiek: zPliku, zrodlo: "plik", znaki: 0 };
  }

  if (d.maKlucz !== true) return J(503, { blad: "brak-klucza", wylacz: true });
  let s = null;
  try { s = await d.syntezuj({ dostawca: ust.dostawca, glos: ust.glos, model: ust.model, tekst }); } catch (_) { s = null; }
  st.etap("dostawca");
  if (s && typeof s.pierwszyMs === "number") st.ustaw("pierwszy", s.pierwszyMs);
  const strumieniem = !!s && s.ok === true && czyStrumien(s.strumien);
  if (!s || s.ok !== true || !(strumieniem || czyDzwiek(s.dzwiek))) {
    /* Odmowa dostawcy: limit kredytów klucza to osobna odpowiedź (strona robi przerwę i pokazuje powód), reszta to 502 z kodem dostawcy (blizna 619). */
    const powod = s && typeof s.powod === "string" && /^[a-z_]{1,40}$/.test(s.powod) ? s.powod : "";
    const kod = s && Number.isInteger(s.kod) && s.kod >= 100 && s.kod <= 599 ? s.kod : 0;
    if (powod === "quota_exceeded") return J(429, { blad: "limit-dostawcy", przerwaMin: PRZERWA_PO_LIMICIE_MIN });
    return J(502, { blad: "dostawca", kod, powod });
  }
  if (typeof d.zdarzenie === "function") { try { d.zdarzenie(gotowe ? "nowe-do-pliku" : "nowe", tekst.length); } catch (_) { /* log nie może zepsuć odpowiedzi */ } }

  /* Dostawca oddał całość naraz: zapis gotowego wejścia od razu, jak przed 625b. */
  if (!strumieniem) {
    if (gotowe) { try { await d.zapiszNagranie(sciezka, s.dzwiek); } catch (_) { /* nagranie i tak wraca do strony; zapis spróbuje się przy następnym razie */ } st.etap("zapis"); }
    return { status: 200, dzwiek: s.dzwiek, zrodlo: "nowe", znaki: tekst.length };
  }
  /* Strumień: gotowe wejście jest zapisywane w kubełku dopiero po całym strumieniu; odpowiedzi mózgu nie są zapisywane wcale. */
  const poKoncu = gotowe ? (calosc) => d.zapiszNagranie(sciezka, calosc) : null;
  return { status: 200, dzwiek: przekazStrumien(s.strumien, poKoncu), zrodlo: "nowe", znaki: tekst.length };
}

export { TESTER_BEZ_GLOSU, USTAWIENIE_DOMYSLNE, DOSTAWCY, PRZERWA_PO_LIMICIE_MIN, TEKST_MAX, KUBELEK, NAGRANIE_MAX, przekazStrumien, czytajUstawienie, czyscTekst, listaGotowych, sciezkaNagrania, obsluz };
