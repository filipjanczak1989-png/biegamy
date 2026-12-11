// EF zdjecia-przepisow-kolejka (paczka 585): robi zdjęcia przepisom bez zdjecie_sciezka. Woła ją pg_cron co 2 min (migracja 20261269), tylko gdy
// zdjecia_kolejka_jest_praca() (są przepisy do obsłużenia i dzienny limit 40 prób nie wyczerpany), z x-push-secret z Vault (push_hook_secret = PUSH_HOOK_SECRET).
// verify_jwt = false. Env: GEMINI_API_KEY, PUSH_HOOK_SECRET, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.
// Przepisy bierze po jednym przez rpc zdjecia_kolejka_zajmij() (blokada, maks. 3 próby), zdjęcie robi SYNCHRONICZNIE; jedna linia logu na przepis; powód porażki także w recipes.zdjecie_blad.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { zdjecieDlaPrzepisu } from "../_shared/zdjecie-przepisu.mjs";
import { przetworz, wpuscic } from "./kolejka.mjs";

const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY") || "";

const zapiszSciezke = async (id: string, sciezka: string) => {
  const { data, error } = await supabase.from("recipes").update({ zdjecie_sciezka: sciezka, zdjecie_blad: null }).eq("id", id).is("zdjecie_sciezka", null).select("id");
  return error || !data || data.length !== 1 ? { ok: false, powod: error?.message || "brak wiersza" } : { ok: true };
};
const zapiszBlad = async (id: string, powod: string) => {
  await supabase.from("recipes").update({ zdjecie_blad: powod }).eq("id", id);
};

Deno.serve(async (req) => {
  if (!wpuscic(req, Deno.env.get("PUSH_HOOK_SECRET") || "")) return new Response("forbidden", { status: 401 });
  try {
    let cpu = 0;
    const wynik = await przetworz({
      zajmij: async () => {
        const { data, error } = await supabase.rpc("zdjecia_kolejka_zajmij");
        if (error) throw new Error(error.message);
        return Array.isArray(data) && data.length ? data[0] : null;
      },
      zdjecie: (p: { id: string }) => zdjecieDlaPrzepisu(supabase, GEMINI_API_KEY, p, zapiszSciezke, { nadpisz: true, mierz: (ms: number) => { cpu += ms; } }),
      zapiszBlad,
      cpuMs: () => cpu,
      log: (s: string) => console.log(s),
    });
    return new Response(JSON.stringify({ ok: true, ...wynik }), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (e) {
    console.error("[zdjecia-kolejka] błąd:", (e as Error)?.message);
    return new Response(JSON.stringify({ ok: false }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
});
