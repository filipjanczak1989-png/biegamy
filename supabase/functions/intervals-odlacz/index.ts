// INTERVALS-ODLACZ (627a, warunki API intervals.icu od 31.12.2026, pkt 5.4 i 16.2): odłączenie zegarka przez serwer.
// POST z JWT właściciela, treść { usun_dane?: boolean }. Kolejno: odwołanie tokena u intervals (DELETE disconnect-app, best-effort,
// z limitem czasu; zatrzymuje też webhooki), skasowanie poświadczeń, zerowanie pól intervals_* w athletes, skasowanie intervals_status;
// usun_dane = także wellness i kopia szczegółów treningów (intervals_activities). Zaimportowane treningi zostają.
// Do 627a robiła to przeglądarka sama: DELETE poświadczeń bez sprawdzenia błędu i bez odwołania tokena (token zostawał ważny u intervals).
// Odpowiedź bez tokenów i bez danych osoby: { ok, odwolany, powod, usuniete_dane, bledy }.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { wymagajUsera } from "../_shared/wymagaj-usera.mjs";
import { rozlacz } from "../_shared/intervals-zapytanie.mjs";

const SB_URL = Deno.env.get("SUPABASE_URL")!;
const SVCKEY = Deno.env.get("SB_SECRET_KEY") || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Content-Type": "application/json" };
const J = (s: number, b: unknown) => new Response(JSON.stringify(b), { status: s, headers: CORS });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return J(405, { ok: false, error: "tylko POST" });
  const user = await wymagajUsera(req);
  if (!user) return J(401, { ok: false, error: "unauthorized" });
  let body: { usun_dane?: unknown } = {};
  try { body = await req.json(); } catch { /* pusta treść = bez usuwania danych */ }
  const usunDane = body.usun_dane === true;
  const svc = createClient(SB_URL, SVCKEY, { auth: { persistSession: false } });
  const { data: ath, error: eAth } = await svc.from("athletes").select("id").eq("user_id", user.id).maybeSingle();
  if (eAth) return J(500, { ok: false, error: "odczyt" });
  if (!ath) return J(404, { ok: false, error: "athlete_not_found" });
  const { data: cred, error: eCred } = await svc.from("intervals_credentials").select("api_key,access_token").eq("athlete_id", ath.id).maybeSingle();
  if (eCred) return J(500, { ok: false, error: "odczyt" });
  const w = await rozlacz(svc, ath.id, cred, { usunDane });
  if (w.bledy.length) console.error("intervals-odlacz: niepełne odłączenie", w.bledy.join(","));
  return J(w.bledy.length ? 500 : 200, { ok: !w.bledy.length, odwolany: w.odwolanie.odwolany, powod: w.odwolanie.powod || null, usuniete_dane: usunDane, bledy: w.bledy });
});
