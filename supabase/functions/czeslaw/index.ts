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
// Błąd odczytu limitu = odpowiedź { limit: true } bez wołania modelu; strona mówi wtedy gotowym wejściem.
// Treść rozmowy nie jest zapisywana ani logowana. Do dziennika idzie konto wołającego, tryb, model i liczby tokenów.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { wymagajUsera } from "../_shared/wymagaj-usera.mjs";
import { opisBleduZuzycia } from "../_shared/zuzycie.mjs";
import { obsluz } from "../_shared/czeslaw-mozg.mjs";
import { naglowekCzasow } from "../_shared/czeslaw-czasy.mjs";
import { POSTAC } from "../_shared/czeslaw-postac.mjs";
import { WIEDZA } from "../_shared/czeslaw-wiedza.mjs";

const MODEL = Deno.env.get("CZESLAW_MODEL") || "claude-haiku-5-5";
const CZAS_MODELU_MS = 5500;   // strona czeka 6 sekund, potem mówi gotowym wejściem
const CIALO_MAX = 20000;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, content-type, x-client-info, apikey",
  "Access-Control-Expose-Headers": "x-czeslaw-czasy",
};
// Czasy etapów (blizna 625): same nazwy etapów i liczby milisekund, do pomiaru w ?diag=1.
function json(status: number, cialo: unknown, czasy?: unknown) {
  const etapy = naglowekCzasow(czasy);
  return new Response(JSON.stringify(cialo), { status, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store", ...(etapy ? { "x-czeslaw-czasy": etapy } : {}) } });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json(405, { blad: "metoda" });

  const SB_URL = Deno.env.get("SUPABASE_URL");
  const KLUCZ_SERWERA = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const KLUCZ_MODELU = Deno.env.get("ANTHROPIC_API_KEY");
  if (!SB_URL || !KLUCZ_SERWERA || !KLUCZ_MODELU) { console.error("[czeslaw] brak konfiguracji funkcji"); return json(500, { blad: "konfiguracja" }); }

  let cialo: unknown = null;
  try {
    const tekst = await req.text();
    if (tekst.length > CIALO_MAX) return json(413, { blad: "za-duze" });
    cialo = JSON.parse(tekst);
  } catch (_) { return json(400, { blad: "zle-wejscie" }); }

  const admin = createClient(SB_URL, KLUCZ_SERWERA);

  try {
    const wynik: any = await obsluz(cialo, {
      zegarMs: () => performance.now(),
      postac: POSTAC,
      wiedza: WIEDZA,
      teraz: () => new Date(),
      user: () => wymagajUsera(req),
      czyTrener: async (id: string) => {
        const { data, error } = await admin.from("coaches").select("id").eq("id", id).maybeSingle();
        if (error) throw error;
        return !!data;
      },
      // Tryb sesja jest wyłączony: te dwie funkcje nie są dziś wołane. Zostają zamknięte, dopóki paczka ekranu studia nie podłączy konta kiosku i studio_kiosk_widok.
      czyKiosk: async (_id: string) => false,
      widokKiosku: async () => null,
      policzDzis: async (od: string) => {
        const { count, error } = await admin.from("ai_usage_log").select("id", { count: "exact", head: true }).eq("mode", "czeslaw").eq("cache_hit", false).gte("created_at", od);
        if (error) console.error("[czeslaw] odczyt limitu nieudany:", error.code || "bez kodu");
        return { count, error };
      },
      model: async ({ system, messages, maxTokens }: { system: string; messages: unknown[]; maxTokens: number }) => {
        // Myślenie wyłączone (blizna 620): ten model myśli domyślnie, a myślenie liczy się do max_tokens i potrafiło zjeść cały limit przed tekstem.
        let r: Response;
        try {
          r = await fetch("https://api.anthropic.com/v1/messages", {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-api-key": KLUCZ_MODELU, "anthropic-version": "2023-06-01" },
            body: JSON.stringify({ model: MODEL, max_tokens: maxTokens, thinking: { type: "disabled" }, system, messages }),
            signal: AbortSignal.timeout(CZAS_MODELU_MS),
          });
        } catch (e) {
          const czas = (e as Error)?.name === "TimeoutError" || (e as Error)?.name === "AbortError";
          console.error("[czeslaw] model bez odpowiedzi:", czas ? "czas" : "sieć");
          return { ok: false, tekst: "", usage: null, model: MODEL, powod: czas ? "czas-modelu" : "siec-modelu" };
        }
        if (!r.ok) { console.error("[czeslaw] model odpowiedział kodem", r.status); return { ok: false, tekst: "", usage: null, model: MODEL, powod: "kod-modelu", kod: r.status }; }
        const d = await r.json();
        const tekst = Array.isArray(d?.content) ? d.content.filter((b: any) => b?.type === "text").map((b: any) => b.text).join(" ") : "";
        const stop = typeof d?.stop_reason === "string" ? d.stop_reason : "";
        return { ok: stop !== "refusal" && !!tekst, tekst, usage: d?.usage || null, model: MODEL, stop, powod: stop === "refusal" ? "odmowa-modelu" : "" };
      },
      // Bez treści: tylko powód zakończenia od modelu i długości w znakach (blizna 619).
      zdarzenie: (z: { stop: string; surowe: number; wynik: number }) => { console.log("[czeslaw] koniec:", z.stop || "brak", "znaki od modelu:", z.surowe, "znaki odpowiedzi:", z.wynik); },
      zapiszZuzycie: async (wiersz: any) => {
        const { error: eZuz } = await admin.from("ai_usage_log").insert(wiersz);
        if (eZuz) console.error(opisBleduZuzycia("czeslaw", eZuz));
      },
    });
    return json(wynik.status, wynik.cialo, wynik.czasy);
  } catch (e) {
    console.error("[czeslaw] błąd:", (e as Error)?.name || "bez nazwy");
    return json(500, { blad: "blad" });
  }
});
