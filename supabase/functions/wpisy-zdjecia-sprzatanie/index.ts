// EF wpisy-zdjecia-sprzatanie (Wpisy E2): kasuje pliki z kolejki pliki_do_usuniecia (kubełek wpisy-zdjecia) przez Storage API,
// bo SQL nie może kasować obiektów Storage (storage.protect_delete). Woła ją pg_cron co 15 min (migracja 20261256) z x-push-secret
// z Vault (push_hook_secret = PUSH_HOOK_SECRET, jak miesiac-cron i bieg-przypomnienie). verify_jwt = false.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { bazaZKlienta } from "../_shared/wpisy-zdjecia-baza.mjs";
import { sprzataj, wpuscic } from "./sprzatanie.mjs";

const adm = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const baza = bazaZKlienta(adm);

Deno.serve(async (req) => {
  if (!wpuscic(req, Deno.env.get("PUSH_HOOK_SECRET") || "")) return new Response("forbidden", { status: 401 });
  try {
    const wynik = await sprzataj(baza);
    return new Response(JSON.stringify({ ok: true, ...wynik }), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (e) {
    console.error("[wpisy-zdjecia-sprzatanie]", String(e && (e as Error).message));
    return new Response(JSON.stringify({ ok: false }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
});
