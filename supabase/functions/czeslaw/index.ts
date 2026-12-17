// czeslaw (blizna 614, etap D2): mózg Czesława. Jedno pytanie → jedna krótka odpowiedź do przeczytania na głos.
//
// Tryb OGÓLNY (działa): woła zalogowany trener ze stanowiska testowego czeslaw-demo.html. Model nie dostaje żadnych danych osób.
// Tryb SESJA (wyłączony w _shared/czeslaw-mozg.mjs, SESJA_WLACZONA = false): będzie go wołać konto kiosku na ekranie studia;
//   dostanie tylko imię i dzisiejszy trening osoby, która właśnie weszła (studio_kiosk_widok). Dziś każde żądanie tego trybu kończy się 403,
//   zanim cokolwiek zostanie odczytane z bazy. Włączenie to osobna paczka razem z ekranem studia.
//
// Cała logika (wejście, limit, tekst dla modelu, odpowiedź) jest w _shared/czeslaw-mozg.mjs i ma testy na atrapie.
// Ten plik tylko podłącza prawdziwe rzeczy: sesję wołającego, bazę (klucz serwera), model i dziennik kosztów.
//
// Limit: 300 pytań dziennie na całe studio, liczone w ai_usage_log (tryb czeslaw) od północy w Warszawie.
// Tester (blizna 630): konto z listy czeslaw_testerzy; tylko tryb ogólny, 40 pytań dziennie na konto (tryb czeslaw_tester), osobno od limitu studia.
// Błąd odczytu limitu = odpowiedź { limit: true } bez wołania modelu; strona mówi wtedy gotowym wejściem.
// Treść rozmowy nie jest zapisywana ani logowana. Do dziennika idzie konto wołającego, tryb, model i liczby tokenów.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { wymagajUsera } from "../_shared/wymagaj-usera.mjs";
import { opisBleduZuzycia } from "../_shared/zuzycie.mjs";
import { obsluz } from "../_shared/czeslaw-mozg.mjs";
import { naglowekCzasow } from "../_shared/czeslaw-czasy.mjs";
import { naglowkiCors } from "../_shared/czeslaw-cors.mjs";
import { czytajStrumienModelu, odpowiedzZPierwszymZdaniem } from "../_shared/czeslaw-strumien-modelu.mjs";
import { POSTAC } from "../_shared/czeslaw-postac.mjs";
import { WIEDZA } from "../_shared/czeslaw-wiedza.mjs";

const MODEL = Deno.env.get("CZESLAW_MODEL") || "claude-haiku-5-5";
const CZAS_MODELU_MS = 5500;   // strona czeka 6 sekund, potem mówi gotowym wejściem
const CIALO_MAX = 20000;

// CORS (blizna 625d): zgoda tylko dla stron BiegaMy, pamiętana przez przeglądarkę 2 godziny (_shared/czeslaw-cors.mjs).
const UJAWNIJ = "x-czeslaw-czasy";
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
  const KLUCZ_MODELU = Deno.env.get("ANTHROPIC_API_KEY");
  if (!SB_URL || !KLUCZ_SERWERA || !KLUCZ_MODELU) { console.error("[czeslaw] brak konfiguracji funkcji"); return json(CORS, 500, { blad: "konfiguracja" }); }

  let cialo: unknown = null;
  try {
    const tekst = await req.text();
    if (tekst.length > CIALO_MAX) return json(CORS, 413, { blad: "za-duze" });
    cialo = JSON.parse(tekst);
  } catch (_) { return json(CORS, 400, { blad: "zle-wejscie" }); }

  const admin = createClient(SB_URL, KLUCZ_SERWERA);

  // Pierwsze zdanie przed końcem modelu (blizna 625c): gdy strona o to prosi i zdanie jest gotowe wcześniej, odpowiedź rusza od razu liniami JSON.
  const chceStrumienia = !!cialo && typeof cialo === "object" && (cialo as any).strumien === true;
  // Kształt strumienia (blizna 625d): strona od 625d prosi o strumień zdarzeń; starsza strona bez pola format dostaje linie JSON.
  const format = !!cialo && typeof cialo === "object" && (cialo as any).format === "zdarzenia" ? "zdarzenia" : "linie";
  return await odpowiedzZPierwszymZdaniem({ chce: chceStrumienia, format, naglowki: CORS,
    zwykla: (wynik: any) => json(CORS, wynik.status, wynik.cialo, wynik.czasy),
    linia: (wynik: any) => ({ ...wynik.cialo, czasy: naglowekCzasow(wynik.czasy) }),
    awaria: (e: unknown) => { console.error("[czeslaw] błąd:", (e as Error)?.name || "bez nazwy"); return json(CORS, 500, { blad: "blad" }); },
    uruchom: (pierwsze?: (zdanie: string) => void) => obsluz(cialo, {
      pierwsze,
      zegarMs: () => performance.now(),
      startMs: odWejscia,
      postac: POSTAC,
      wiedza: WIEDZA,
      teraz: () => new Date(),
      user: () => wymagajUsera(req),
      czyTrener: async (id: string) => {
        const { data, error } = await admin.from("coaches").select("id").eq("id", id).maybeSingle();
        if (error) throw error;
        return !!data;
      },
      // Tester (blizna 630): konto z listy czeslaw_testerzy, tylko tryb ogólny, własny limit pytań liczony w dzienniku w trybie czeslaw_tester.
      czyTester: async (id: string) => {
        const { data, error } = await admin.from("czeslaw_testerzy").select("user_id").eq("user_id", id).maybeSingle();
        if (error) throw error;
        return !!data;
      },
      policzDzisTestera: async (od: string, id: string) => {
        const { count, error } = await admin.from("ai_usage_log").select("id", { count: "exact", head: true }).eq("mode", "czeslaw_tester").eq("athlete_id", id).eq("cache_hit", false).gte("created_at", od);
        return { count, error };
      },
      // Tryb sesja jest wyłączony: te dwie funkcje nie są dziś wołane. Zostają zamknięte, dopóki paczka ekranu studia nie podłączy konta kiosku i studio_kiosk_widok.
      czyKiosk: async (_id: string) => false,
      widokKiosku: async () => null,
      policzDzis: async (od: string) => {
        const { count, error } = await admin.from("ai_usage_log").select("id", { count: "exact", head: true }).eq("mode", "czeslaw").eq("cache_hit", false).gte("created_at", od);
        if (error) console.error("[czeslaw] odczyt limitu nieudany:", error.code || "bez kodu");
        return { count, error };
      },
      model: async ({ systemBloki, messages, maxTokens, naTekst }: { systemBloki: unknown[]; messages: unknown[]; maxTokens: number; naTekst?: (dotad: string) => void }) => {
        // Strumień (blizna 625c): tekst przychodzi w miarę pisania. Opis postaci idzie w blokach; stały blok ma znacznik pamięci podręcznej dostawcy, pytanie nigdy.
        const start = performance.now();
        let pierwszyMs: number | null = null;
        // Myślenie wyłączone (blizna 620): ten model myśli domyślnie, a myślenie liczy się do max_tokens i potrafiło zjeść cały limit przed tekstem.
        let r: Response;
        try {
          r = await fetch("https://api.anthropic.com/v1/messages", {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-api-key": KLUCZ_MODELU, "anthropic-version": "2023-06-01" },
            body: JSON.stringify({ model: MODEL, max_tokens: maxTokens, thinking: { type: "disabled" }, system: systemBloki, messages, stream: true }),
            signal: AbortSignal.timeout(CZAS_MODELU_MS),
          });
        } catch (e) {
          const czas = (e as Error)?.name === "TimeoutError" || (e as Error)?.name === "AbortError";
          console.error("[czeslaw] model bez odpowiedzi:", czas ? "czas" : "sieć");
          return { ok: false, tekst: "", usage: null, model: MODEL, powod: czas ? "czas-modelu" : "siec-modelu" };
        }
        if (!r.ok) { console.error("[czeslaw] model odpowiedział kodem", r.status); return { ok: false, tekst: "", usage: null, model: MODEL, powod: "kod-modelu", kod: r.status }; }
        if (!r.body) return { ok: false, tekst: "", usage: null, model: MODEL, powod: "siec-modelu" };
        const s = await czytajStrumienModelu(r.body, (dotad: string) => { if (pierwszyMs === null) pierwszyMs = performance.now() - start; if (naTekst) naTekst(dotad); });
        // Urwany strumień nie dostaje własnego logu: powód (stałe słowo) wraca do strony i jest w ?diag=1.
        if (s.blad) { return { ok: false, tekst: "", usage: s.usage, model: MODEL, powod: s.blad === "czas" ? "czas-modelu" : "siec-modelu", pierwszyMs }; }
        return { ok: s.stop !== "refusal" && !!s.tekst, tekst: s.tekst, usage: s.usage, model: MODEL, stop: s.stop, powod: s.stop === "refusal" ? "odmowa-modelu" : "", pierwszyMs };
      },
      // Bez treści: tylko powód zakończenia od modelu i długości w znakach (blizna 619).
      zdarzenie: (z: { stop: string; surowe: number; wynik: number }) => { console.log("[czeslaw] koniec:", z.stop || "brak", "znaki od modelu:", z.surowe, "znaki odpowiedzi:", z.wynik); },
      zapiszZuzycie: async (wiersz: any) => {
        const { error: eZuz } = await admin.from("ai_usage_log").insert(wiersz);
        if (eZuz) console.error(opisBleduZuzycia("czeslaw", eZuz));
      },
    }),
  });
});
