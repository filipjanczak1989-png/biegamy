// czeslaw-glos (blizna 616, etap D3): głos Czesława. Tekst → nagranie mp3.
//
// Woła zalogowany trener ze stanowiska czeslaw-demo.html. Gdy funkcja odmówi albo nie odpowie na czas, strona czyta głosem przeglądarki.
// Ustawienie głosu jest JEDNO: sekret CZESLAW_GLOS ("dostawca:głos:model"), a bez niego wartość domyślna z _shared/czeslaw-glos.mjs.
// Klucz dostawcy (ELEVENLABS_API_KEY) jest tylko w sekretach funkcji. Bez klucza funkcja oddaje gotowe nagrania z kubełka, a nowych nie robi.
//
// Pamięć nagrań: tekst z listy gotowych wejść (js/czeslaw-kwestie.js, ta sama kopia co na stronie) jest generowany raz
// i zapisywany w prywatnym kubełku czeslaw-glos; potem idzie z pliku. Odpowiedzi mózgu nie są zapisywane.
// Od blizny 622 na liście są też zdania treningu na stanowisku: policzalna lista z js/czeslaw-trening.mjs dla programów z js/cwiczenia-nazwy.mjs.
// Od blizny 637 także zdania oddechu (js/czeslaw-oddech.mjs, techniki i fazy z js/cwiczenia-nazwy.mjs) i poleceń głosem (js/czeslaw-zamiar.mjs).
// Treść tekstu nie jest logowana: w logach jest tylko rodzaj zdarzenia i liczba znaków wysłanych do dostawcy.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import "../../../js/czeslaw-kwestie.js";
import "../../../js/cwiczenia-nazwy.mjs";
import "../../../js/czeslaw-trening.mjs";
import "../../../js/czeslaw-oddech.mjs";
import "../../../js/czeslaw-zamiar.mjs";
import { wymagajUsera } from "../_shared/wymagaj-usera.mjs";
import { naglowekCzasow } from "../_shared/czeslaw-czasy.mjs";
import { naglowkiCors } from "../_shared/czeslaw-cors.mjs";
import { KUBELEK, USTAWIENIE_DOMYSLNE, listaGotowych, obsluz } from "../_shared/czeslaw-glos.mjs";

const CZAS_DOSTAWCY_MS = 8000;      // do odpowiedzi dostawcy (nagłówków)
const CZAS_STRUMIENIA_MS = 30000;   // na cały strumień nagrania
const CIALO_MAX = 6000;
const GOTOWE = listaGotowych((globalThis as any).BM_CZESLAW_KWESTIE, (globalThis as any).BM_CZESLAW_TRENING.kwestie((globalThis as any).BM_CWICZENIA_NAZWY)
  .concat((globalThis as any).BM_CZESLAW_ODDECH.kwestie((globalThis as any).BM_CWICZENIA_NAZWY), (globalThis as any).BM_CZESLAW_ZAMIAR.kwestie()));

// CORS (blizna 625d): zgoda tylko dla stron BiegaMy, pamiętana przez przeglądarkę 2 godziny (_shared/czeslaw-cors.mjs).
const UJAWNIJ = "x-czeslaw-glos, x-czeslaw-znaki, x-czeslaw-czasy";
// Czasy etapów (blizna 625): same nazwy etapów i liczby milisekund, do pomiaru w ?diag=1.
function json(cors: Record<string, string>, status: number, cialo: unknown, czasy?: unknown) {
  const etapy = naglowekCzasow(czasy);
  return new Response(JSON.stringify(cialo), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store", ...(etapy ? { "x-czeslaw-czasy": etapy } : {}) } });
}

Deno.serve(async (req) => {
  // Etap „wejście” (blizna 625d): czas od wejścia żądania do pierwszego sprawdzenia (konfiguracja, odczyt ciała, klient bazy).
  const odWejscia = performance.now();
  const CORS = naglowkiCors(req.headers.get("origin"), UJAWNIJ);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST") return json(CORS, 405, { blad: "metoda" });

  const SB_URL = Deno.env.get("SUPABASE_URL");
  const KLUCZ_SERWERA = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const KLUCZ_GLOSU = Deno.env.get("ELEVENLABS_API_KEY") || "";
  if (!SB_URL || !KLUCZ_SERWERA) { console.error("[czeslaw-glos] brak konfiguracji funkcji"); return json(CORS, 500, { blad: "konfiguracja" }); }

  let cialo: unknown = null;
  try {
    const surowe = await req.text();
    if (surowe.length > CIALO_MAX) return json(CORS, 413, { blad: "za-duze" });
    cialo = JSON.parse(surowe);
  } catch (_) { return json(CORS, 400, { blad: "zle-wejscie" }); }

  const admin = createClient(SB_URL, KLUCZ_SERWERA);

  try {
    const wynik: any = await obsluz(cialo, {
      zegarMs: () => performance.now(),
      startMs: odWejscia,
      ustawienie: Deno.env.get("CZESLAW_GLOS") || USTAWIENIE_DOMYSLNE,
      maKlucz: !!KLUCZ_GLOSU,
      gotowe: GOTOWE,
      user: () => wymagajUsera(req),
      czyTrener: async (id: string) => {
        const { data, error } = await admin.from("coaches").select("id").eq("id", id).maybeSingle();
        if (error) throw error;
        return !!data;
      },
      czyTester: async (id: string) => {
        const { data, error } = await admin.from("czeslaw_testerzy").select("user_id").eq("user_id", id).maybeSingle();
        if (error) throw error;
        return !!data;
      },
      czytajNagranie: async (sciezka: string) => {
        const { data, error } = await admin.storage.from(KUBELEK).download(sciezka);
        if (error || !data) return null;
        return new Uint8Array(await data.arrayBuffer());
      },
      zapiszNagranie: async (sciezka: string, dzwiek: Uint8Array) => {
        const { error } = await admin.storage.from(KUBELEK).upload(sciezka, dzwiek, { contentType: "audio/mpeg", upsert: true });
        if (error) console.error("[czeslaw-glos] zapis nagrania nieudany");
      },
      syntezuj: async ({ glos, model, tekst }: { glos: string; model: string; tekst: string }) => {
        // Strumień (blizna 625b): dostawca oddaje nagranie w miarę powstawania, a funkcja przekazuje je stronie bez czekania na całość.
        const przerwij = new AbortController();
        const naOdpowiedz = setTimeout(() => przerwij.abort(), CZAS_DOSTAWCY_MS);
        const start = performance.now();
        const r = await fetch("https://api.elevenlabs.io/v1/text-to-speech/" + encodeURIComponent(glos) + "/stream?output_format=mp3_44100_128", {
          method: "POST",
          headers: { "Content-Type": "application/json", "xi-api-key": KLUCZ_GLOSU },
          body: JSON.stringify({ text: tekst, model_id: model, language_code: "pl" }),
          signal: przerwij.signal,
        }).finally(() => clearTimeout(naOdpowiedz));
        setTimeout(() => przerwij.abort(), CZAS_STRUMIENIA_MS);
        const pierwszyMs = performance.now() - start;
        if (!r.ok) {
          let powod = "";
          try { const j = await r.json(); powod = String(j?.detail?.code || j?.detail?.status || "").slice(0, 40); } catch (_) { powod = ""; }
          console.error("[czeslaw-glos] dostawca odpowiedział kodem", r.status, powod || "bez powodu");
          return { ok: false, dzwiek: null, kod: r.status, powod };
        }
        return { ok: true, strumien: r.body, pierwszyMs };
      },
      zdarzenie: (nazwa: string, znaki: number) => { console.log("[czeslaw-glos]", nazwa, "znaki:", znaki); },
    });
    if (wynik.status !== 200 || !wynik.dzwiek) return json(CORS, wynik.status, wynik.cialo, wynik.czasy);
    const etapy = naglowekCzasow(wynik.czasy);
    return new Response(wynik.dzwiek, { status: 200, headers: { ...CORS, "Content-Type": "audio/mpeg", "Cache-Control": "no-store", "x-czeslaw-glos": wynik.zrodlo, "x-czeslaw-znaki": String(wynik.znaki), ...(etapy ? { "x-czeslaw-czasy": etapy } : {}) } });
  } catch (e) {
    console.error("[czeslaw-glos] błąd:", (e as Error)?.name || "bez nazwy");
    return json(CORS, 500, { blad: "blad" });
  }
});
