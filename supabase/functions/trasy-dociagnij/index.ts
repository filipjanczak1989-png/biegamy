// T3: dociągnięcie kształtów tras do starych treningów z zegarka. Uruchamiana RĘCZNIE partiami (tools/trasy-dociagnij.sh), nigdy z przeglądarki.
// Wejście (POST, JSON): { athlete_id, limit?, przed?, tylko_stare? } (tylko_stare: sam przelicznik tras w starszej wersji kształtu, blizna-463). Jedna partia = jedno konto, najwyżej 60 treningów, jedno zapytanie do intervals na sekundę;
// odpowiedź 429 albo 401 z intervals kończy partię. Logika i jej zasady: ../_shared/trasy-dociagnij.mjs (blizna-456).
// Dostęp: nagłówek x-trasy-sekret równy sekretowi TRASY_SEKRET; bez ustawionego sekretu funkcja odmawia każdemu. Działa tylko przy TRASY_WLACZONE=1.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { dociagnijTrasy } from '../_shared/trasy-dociagnij.mjs';
import { trasyWlaczone } from '../_shared/trasa-ksztalt.mjs';
import { isRunType } from '../_shared/reguly-treningow.mjs';

const SB_URL = Deno.env.get('SUPABASE_URL')!;
const SVCKEY = Deno.env.get('SB_SECRET_KEY') || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const J = (s: number, b: unknown) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  try {
    if (req.method !== 'POST') return J(405, { ok: false, error: 'method' });
    const chce = Deno.env.get('TRASY_SEKRET');
    const ma = req.headers.get('x-trasy-sekret') || '';
    if (!chce || chce.length < 24 || ma !== chce) return J(401, { ok: false, error: 'unauthorized' });
    if (!trasyWlaczone(Deno.env.get('TRASY_WLACZONE'))) return J(200, { ok: false, error: 'trasy_wylaczone' });
    const body = await req.json().catch(() => ({}));
    const svc = createClient(SB_URL, SVCKEY);
    const w = await dociagnijTrasy({ svc, athleteId: body.athlete_id, limit: body.limit, przed: body.przed, tylkoStare: body.tylko_stare === true, czyBieg: isRunType });
    return J(200, w);
  } catch (e) { return J(500, { ok: false, error: 'wyjatek' }); }
});
