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

/** Wszystkie teksty gotowych wejść z js/czeslaw-kwestie.js (podstawowe i warianty). */
function listaGotowych(K) {
  const k = K && typeof K === "object" ? K : {}, w = [];
  const dodaj = (t) => { const x = czyscTekst(t); if (x && !w.includes(x)) w.push(x); };
  (Array.isArray(k.KWESTIE) ? k.KWESTIE : []).forEach((e) => { if (!e) return; dodaj(e.tekst); (Array.isArray(e.warianty) ? e.warianty : []).forEach(dodaj); });
  [k.NIE_DOSLYSZALEM, k.BEZ_ODPOWIEDZI, k.AWARIA, k.BEZ_INTERNETU, k.LIMIT_ROZMOW].forEach(dodaj);
  [k.NIE_DOSLYSZALEM_WARIANTY, k.BEZ_ODPOWIEDZI_WARIANTY, k.AWARIA_WARIANTY].forEach((l) => (Array.isArray(l) ? l : []).forEach(dodaj));
  return w;
}

/** Ścieżka nagrania w kubełku: zależy od dostawcy, głosu, modelu i tekstu. */
async function sciezkaNagrania(ust, tekst) {
  const dane = new TextEncoder().encode(JSON.stringify([ust.dostawca, ust.glos, ust.model, tekst]));
  const skrot = new Uint8Array(await crypto.subtle.digest("SHA-256", dane));
  return ust.dostawca + "/" + Array.from(skrot, (b) => b.toString(16).padStart(2, "0")).join("") + ".mp3";
}

function czyDzwiek(a) { return a instanceof Uint8Array && a.length > 100 && a.length <= 1048576; }

/** Jedno żądanie. deps: { ustawienie, maKlucz, gotowe: string[], user(), czyTrener(id), czytajNagranie(sciezka), zapiszNagranie(sciezka, dzwiek),
      syntezuj({ dostawca, glos, model, tekst }), zdarzenie(nazwa, liczba) }.
    Zwraca { status, cialo } przy odmowie albo { status: 200, dzwiek: Uint8Array, zrodlo: "plik" | "nowe" }.
    deps.zegarMs() (blizna 625): gdy jest, wynik dostaje pole czasy z czasem etapów; syntezuj może oddać pierwszyMs (czas do odpowiedzi dostawcy).
    Rozgrzewka (blizna 625): { rozgrzewka: true } sprawdza sesję i konto, po czym kończy. Nie czyta nagrań i nie woła dostawcy. */
async function obsluz(cialo, deps) {
  const d = deps || {};
  const st = stoper(d.zegarMs);
  const w = await obsluzTekst(cialo, d, st);
  return typeof d.zegarMs === "function" ? { ...w, czasy: st.wynik() } : w;
}

async function obsluzTekst(cialo, d, st) {
  let user = null;
  try { user = await d.user(); } catch (_) { user = null; }
  st.etap("sesja");
  if (!user || typeof user.id !== "string" || !user.id) return J(401, { blad: "brak-sesji" });

  if (cialo && typeof cialo === "object" && !Array.isArray(cialo) && cialo.rozgrzewka === true) {
    let rozgrzany = false;
    try { rozgrzany = (await d.czyTrener(user.id)) === true; } catch (_) { return J(503, { blad: "baza" }); }
    st.etap("baza");
    return rozgrzany ? J(200, { rozgrzewka: true }) : J(403, { blad: "nie-trener" });
  }

  const tekst = czyscTekst(cialo && typeof cialo === "object" ? cialo.tekst : null);
  if (!tekst) return J(400, { blad: "zly-tekst" });

  let trener = false;
  try { trener = (await d.czyTrener(user.id)) === true; } catch (_) { return J(503, { blad: "baza" }); }
  st.etap("baza");
  if (!trener) return J(403, { blad: "nie-trener" });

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
  if (!s || s.ok !== true || !czyDzwiek(s.dzwiek)) {
    /* Odmowa dostawcy: limit kredytów klucza to osobna odpowiedź (strona robi przerwę i pokazuje powód), reszta to 502 z kodem dostawcy (blizna 619). */
    const powod = s && typeof s.powod === "string" && /^[a-z_]{1,40}$/.test(s.powod) ? s.powod : "";
    const kod = s && Number.isInteger(s.kod) && s.kod >= 100 && s.kod <= 599 ? s.kod : 0;
    if (powod === "quota_exceeded") return J(429, { blad: "limit-dostawcy", przerwaMin: PRZERWA_PO_LIMICIE_MIN });
    return J(502, { blad: "dostawca", kod, powod });
  }
  if (typeof d.zdarzenie === "function") { try { d.zdarzenie(gotowe ? "nowe-do-pliku" : "nowe", tekst.length); } catch (_) { /* log nie może zepsuć odpowiedzi */ } }

  if (gotowe) { try { await d.zapiszNagranie(sciezka, s.dzwiek); } catch (_) { /* nagranie i tak wraca do strony; zapis spróbuje się przy następnym razie */ } st.etap("zapis"); }
  return { status: 200, dzwiek: s.dzwiek, zrodlo: "nowe", znaki: tekst.length };
}

export { USTAWIENIE_DOMYSLNE, DOSTAWCY, PRZERWA_PO_LIMICIE_MIN, TEKST_MAX, KUBELEK, czytajUstawienie, czyscTekst, listaGotowych, sciezkaNagrania, obsluz };
