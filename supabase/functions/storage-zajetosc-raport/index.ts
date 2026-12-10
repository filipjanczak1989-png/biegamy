// STORAGE-ZAJETOSC-RAPORT (decyzja Filipa 10.12): oddaje nocnemu raportowi w GitHub Actions zajętość Supabase Storage (bajty i liczba plików
// per kubełek), tylko liczby, bez nazw plików i danych osób. verify_jwt OFF; nagłówek x-raport-secret musi być równy sekretowi RAPORT_SECRET
// (ten sam co okienko-raport-dane); bez sekretu → 401. Klucz service żyje tylko tu (env EF). Zapis: ŻADEN, jedno wywołanie funkcji tylko do odczytu.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SB_URL = Deno.env.get("SUPABASE_URL")!;
const SVCKEY = Deno.env.get("SB_SECRET_KEY") || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const SEKRET = Deno.env.get("RAPORT_SECRET") || "";
const J = (s: number, b: unknown) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method !== "POST" && req.method !== "GET") return J(405, { ok: false, error: "tylko POST/GET" });
  if (!SEKRET || (req.headers.get("x-raport-secret") || "") !== SEKRET) return J(401, { ok: false, error: "unauthorized" });
  const svc = createClient(SB_URL, SVCKEY, { auth: { persistSession: false } });
  const { data, error } = await svc.rpc("storage_zajetosc");
  if (error || !data) return J(500, { ok: false, error: "odczyt" });
  return J(200, { ok: true, ...data });
});
