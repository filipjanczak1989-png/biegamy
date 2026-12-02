// MAPKI (b): dociągnięcie linii do mapy z ostatnich 30 dni po udzieleniu zgody (blizna-469). Woła ją strona zaraz po „Tak” (karta w Dziś)
// albo po włączeniu przełącznika w profilu. Wejście: POST bez treści. Działa wyłącznie na koncie zalogowanego: nie przyjmuje identyfikatora.
// Logika i zasady: ../_shared/trasy-mapa-dociagnij.mjs. Działa tylko przy TRASY_WLACZONE=1.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { dociagnijMapy } from '../_shared/trasy-mapa-dociagnij.mjs';
import { trasyWlaczone } from '../_shared/trasa-ksztalt.mjs';
import { isRunType } from '../_shared/reguly-treningow.mjs';

const SB_URL = Deno.env.get('SUPABASE_URL')!;
const ANON   = 'sb_publishable_PeK_bJBiBt20Dxm0g5myWg_R1hc3qlY';   // publiczny, jak w intervals-activity-detail
const SVCKEY = Deno.env.get('SB_SECRET_KEY') || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const CORS = { 'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Headers':'authorization, content-type, apikey', 'Content-Type':'application/json', 'Cache-Control':'no-store' };
const J = (s: number, b: unknown) => new Response(JSON.stringify(b), { status: s, headers: CORS });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    if (req.method !== 'POST') return J(405, { ok: false, error: 'method' });
    const jwt = (req.headers.get('Authorization') || '').replace('Bearer ', '');
    const u = createClient(SB_URL, ANON, { global: { headers: { Authorization: `Bearer ${jwt}` } } });
    const { data: { user } } = await u.auth.getUser();
    if (!user) return J(401, { ok: false, error: 'unauthorized' });
    if (!trasyWlaczone(Deno.env.get('TRASY_WLACZONE'))) return J(200, { ok: false, error: 'trasy_wylaczone' });
    const svc = createClient(SB_URL, SVCKEY);
    const { data: athlete } = await svc.from('athletes').select('id,is_public,trasy_publiczne').eq('user_id', user.id).order('created_at').limit(1).maybeSingle();
    const w = await dociagnijMapy({ svc, athlete, czyBieg: isRunType });
    return J(200, w);
  } catch (e) { return J(500, { ok: false, error: 'wyjatek' }); }
});
