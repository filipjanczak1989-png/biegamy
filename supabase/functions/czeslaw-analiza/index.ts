// czeslaw-analiza (blizna 624): Czesław czyta plan zawodnika na dziś i 6 kolejnych dni oraz ostatni zapisany trening na tle planu i mówi to w 3 do 4 zdaniach.
// Od blizny 624b także treningi z 43 dni: ostatni na tle średniej z 4 tygodni, kilometry tego i poprzedniego tygodnia, treningi i najdłuższy bieg z 14 dni.
//
// Woła stanowisko czeslaw-demo.html: trener o swoim zawodniku, trener i tester o sobie. Zwykłe konto zawodnika dostaje 403, jak w rozmowie.
// Zgoda: zgody analizy (nr 1 i nr 2) zawodnika, którego dotyczy analiza, przez maZgodeNaAnalize z _shared/zgody.mjs (paczka 627z): ta sama lista
// zgód co karta na stronie, w jednym miejscu. Bez nich stałe zdanie: bez odczytu planu, bez modelu, bez kosztu.
// Odpowiedź tylko na ekran (glos: false), bo niesie dane o zdrowiu. Funkcja rozmowy (czeslaw) dalej nie czyta żadnej tabeli zawodników.
//
// Cała logika jest w _shared/czeslaw-analiza.mjs i ma testy na atrapie. Ten plik tylko podłącza sesję, bazę (klucz serwera), zgodę, model i dziennik kosztów.
// Do modelu idzie skrót bez imienia, identyfikatorów, dat, opisów i komentarzy. Ani skrót, ani odpowiedź nie są logowane ani zapisywane.
// Do dziennika kosztów idzie konto wołającego, tryb (czeslaw albo czeslaw_tester: te same limity co rozmowa), model i liczby tokenów.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { wymagajUsera } from "../_shared/wymagaj-usera.mjs";
import { opisBleduZuzycia } from "../_shared/zuzycie.mjs";
import { obsluzAnalize, wynikModelu } from "../_shared/czeslaw-analiza.mjs";
import { naglowkiCors } from "../_shared/czeslaw-cors.mjs";
import { maZgodeNaAnalize } from "../_shared/zgody.mjs";

const MODEL = Deno.env.get("CZESLAW_MODEL") || "claude-haiku-5-5";
const CZAS_MODELU_MS = 12000;   // strona czeka 20 sekund
const CIALO_MAX = 2000;

function json(cors: Record<string, string>, status: number, cialo: unknown) {
  return new Response(JSON.stringify(cialo), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });
}

Deno.serve(async (req) => {
  const CORS = naglowkiCors(req.headers.get("origin"), "");
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST") return json(CORS, 405, { blad: "metoda" });

  const SB_URL = Deno.env.get("SUPABASE_URL");
  const KLUCZ_SERWERA = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const KLUCZ_MODELU = Deno.env.get("ANTHROPIC_API_KEY");
  if (!SB_URL || !KLUCZ_SERWERA || !KLUCZ_MODELU) { console.error("[czeslaw-analiza] brak konfiguracji funkcji"); return json(CORS, 500, { blad: "konfiguracja" }); }

  let cialo: unknown = null;
  try {
    const tekst = await req.text();
    if (tekst.length > CIALO_MAX) return json(CORS, 413, { blad: "za-duze" });
    cialo = JSON.parse(tekst);
  } catch (_) { return json(CORS, 400, { blad: "zle-wejscie" }); }

  const admin = createClient(SB_URL, KLUCZ_SERWERA);
  try {
    const wynik = await obsluzAnalize(cialo, {
      teraz: () => new Date(),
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
      // Zawodnik po identyfikatorze (trener o podopiecznym) albo po koncie (analiza o sobie): tylko kto to jest, czyje to konto i kto trenuje.
      zawodnik: async (k: { id?: string; konto?: string }) => {
        const zapytanie = admin.from("athletes").select("id, user_id, coach_id");
        const { data, error } = await (k.konto ? zapytanie.eq("user_id", k.konto) : zapytanie.eq("id", k.id)).maybeSingle();
        if (error) throw error;
        return data || null;
      },
      // Zgoda (627z): konto zawodnika (athletes.user_id), zgody z listy ZGODY_ANALIZY (nr 1 dane o zdrowiu, nr 2 AI z danymi o zdrowiu). Błąd bazy rzuca wyjątek, moduł odpowiada wtedy 503.
      maZgode: async (konto: string) => (await maZgodeNaAnalize(admin, konto)) === true,
      policzDzis: async (od: string) => {
        const { count, error } = await admin.from("ai_usage_log").select("id", { count: "exact", head: true }).eq("mode", "czeslaw").eq("cache_hit", false).gte("created_at", od);
        return { count, error };
      },
      policzDzisTestera: async (od: string, id: string) => {
        const { count, error } = await admin.from("ai_usage_log").select("id", { count: "exact", head: true }).eq("mode", "czeslaw_tester").eq("athlete_id", id).eq("cache_hit", false).gte("created_at", od);
        return { count, error };
      },
      // Plan bez opisu i tytułu (opisy bywają pisane po imieniu); ostatni trening bez komentarzy, linków i notatek trenera.
      plan: async (zawodnikId: string, od: string, doDnia: string) => {
        const { data, error } = await admin.from("trainings").select("id, date, type, distance_km, duration_min, pace, status").eq("athlete_id", zawodnikId).gte("date", od).lte("date", doDnia).order("date").limit(60);
        if (error) throw error;
        return data || [];
      },
      ostatniTrening: async (zawodnikId: string) => {
        const { data, error } = await admin.from("training_logs").select("training_type, distance_km, duration, pace, heart_rate, feel, logged_at, planned_training_id").eq("athlete_id", zawodnikId).not("training_type", "like", "__badge__%").order("logged_at", { ascending: false }).limit(1);
        if (error) throw error;
        return (data && data[0]) || null;
      },
      // Historia do porównań (624b): te same kolumny co ostatni trening bez powiązania z planem; odczyt od chwili podanej przez moduł, najwyżej 200 wierszy.
      historia: async (zawodnikId: string, od: string) => {
        const { data, error } = await admin.from("training_logs").select("training_type, distance_km, duration, pace, heart_rate, feel, logged_at").eq("athlete_id", zawodnikId).not("training_type", "like", "__badge__%").gte("logged_at", od).order("logged_at", { ascending: false }).limit(200);
        if (error) throw error;
        return data || [];
      },
      model: async ({ systemBloki, messages, maxTokens }: { systemBloki: unknown[]; messages: unknown[]; maxTokens: number }) => {
        // Bez strumienia: odpowiedź idzie tylko na ekran, w całości. Myślenie wyłączone jak w rozmowie (blizna 620).
        let r: Response;
        try {
          r = await fetch("https://api.anthropic.com/v1/messages", {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-api-key": KLUCZ_MODELU, "anthropic-version": "2023-06-01" },
            body: JSON.stringify({ model: MODEL, max_tokens: maxTokens, thinking: { type: "disabled" }, system: systemBloki, messages }),
            signal: AbortSignal.timeout(CZAS_MODELU_MS),
          });
        } catch (e) {
          const czas = (e as Error)?.name === "TimeoutError" || (e as Error)?.name === "AbortError";
          console.error("[czeslaw-analiza] model bez odpowiedzi:", czas ? "czas" : "sieć");
          return { ok: false, tekst: "", usage: null, model: MODEL, powod: czas ? "czas-modelu" : "siec-modelu" };
        }
        if (!r.ok) { console.error("[czeslaw-analiza] model odpowiedział kodem", r.status); return { ok: false, tekst: "", usage: null, model: MODEL, powod: "kod-modelu", kod: r.status }; }
        let j: unknown = null;
        try { j = await r.json(); } catch (_) { return { ok: false, tekst: "", usage: null, model: MODEL, powod: "siec-modelu" }; }
        return wynikModelu(j, MODEL);
      },
      zapiszZuzycie: async (wiersz: any) => {
        const { error: eZuz } = await admin.from("ai_usage_log").insert(wiersz);
        if (eZuz) console.error(opisBleduZuzycia("czeslaw-analiza", eZuz));
      },
    });
    return json(CORS, wynik.status, wynik.cialo);
  } catch (e) {
    console.error("[czeslaw-analiza] błąd:", (e as Error)?.name || "bez nazwy");
    return json(CORS, 500, { blad: "blad" });
  }
});
