// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// generate-coach-brief (v3.1)
// Klaudiusz — codzienny brief dnia dla trenera w BiegaMy
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// v3.1 (2026-06-14):
//   + JSON-fallback — extractJson (toleruje prozę prefix/suffix) + graceful 200 {success:false,error:'parse_error'} (nie throw/500)
//
// v3 (2026-05-21 wieczór):
//   + KLAUDIUSZ BRIEF per zawodnik (athletes.klaudiusz_brief) — DNA każdego
//   + REINFORCEMENT: dosadne instrukcje "skopiuj name z input, NIE wymyślaj"
//   + POST-VALIDATOR validateBriefNames — koryguje name jeśli AI pomyliło
//
// v2 (2026-05-13):
//   + sanitizeBrief() — naprawa zepsutych UUID od Claude'a (lookup po nazwisku)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { formaSeria, monotoniaIStrain, sumaKmBiegowych } from "../_shared/reguly-treningow.mjs";
import { zdanieZmianPlanu, GODZIN as GODZIN_ZMIAN } from "../_shared/zmiany-planu-zdanie.mjs";   // blizna-457
import { najgorszeZgloszenie, bolPoLudzku, dopiszBolDoBriefu } from "../_shared/bol-trener.mjs";   // blizna-605
import { wierszZuzycia, opisBleduZuzycia } from "../_shared/zuzycie.mjs";   // blizna-613: jeden kształt wiersza kosztu, błąd zapisu widoczny w logach
import { kontaZeZgodaAI, maska, wyslij, wymagajBezZdrowia, formaImienia } from "../_shared/ai-brama.mjs";   // blizna-645
import { dzienWarszawa, zajmijBrief, zwolnijBrief, MODEL_W_TOKU } from "../_shared/brief-dnia.mjs";   // blizna-470

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY")!;

const MODEL = "claude-haiku-4-5-20251001";
const MAX_TOKENS = 4500; // zwiększone z 3000 — bogatszy kontekst, więcej zawodników

// Okna czasowe
const LOGS_DAYS = 7;          // szczegółowe logi
const LOGS_LONG_DAYS = 30;    // trendy długoterminowe (count, suma km)
const PLANS_DAYS = 7;
const CHAT_DAYS = 14;
const REPORTS_DAYS = 14;
const RACES_DAYS = 30;        // poszerzone bo zawody dalej w przyszłości też istotne
const FEEDBACK_DAYS = 30;     // długi window — feedbacki rzadko

// CORS dla web frontu
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// UUID validation regex
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isValidUUID = (id: string): boolean => typeof id === "string" && UUID_RE.test(id);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// JSON EXTRACTOR — toleruje prozę prefix/suffix + markdown fence (wzór: generate-recipe/food-recognize/ocr)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function extractJson(text: string): string {
  if (!text) return "";
  let t = text.replace(/```json\s*/gi, "").replace(/```/g, "").trim();
  const first = t.indexOf("{");
  const last = t.lastIndexOf("}");
  if (first !== -1 && last !== -1 && last > first) t = t.slice(first, last + 1);
  return t;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  /* blizna-470: zamek „jeden brief na trenera i dzień” dla żądań samoczynnych (panel przy pierwszym otwarciu dnia). Zmienne poza try,
     żeby po każdym nieudanym generowaniu zwolnić zajęty dzień. */
  let zajetyPrzez: ReturnType<typeof briefBaza> | null = null;
  try {
    // ━━ 1. AUTORYZACJA TRENERA ━━
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return jsonResp({ error: "Brak autoryzacji" }, 401);
    }

    // Klient z JWT trenera (sprawdza kim jest)
    const userClient = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: userErr } = await userClient.auth.getUser();
    if (userErr || !user) {
      return jsonResp({ error: "Niezalogowany" }, 401);
    }

    // Klient z service role (do pełnego dostępu do tabel)
    const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

    // Sprawdź czy user jest trenerem
    const { data: coach, error: coachErr } = await admin
      .from("coaches")
      .select("id, full_name")
      .eq("id", user.id)
      .maybeSingle();

    if (coachErr || !coach) {
      return jsonResp({ error: "Nie jesteś trenerem" }, 403);
    }

    /* blizna-470: dzień briefu w czasie polskim (nie UTC). Żądanie samoczynne (auto: true) najpierw zajmuje dzień: gdy brief już jest,
       oddajemy go bez wołania modelu; gdy inne żądanie właśnie go liczy, mówimy „w toku”. Ręczne „↻” (bez auto) generuje zawsze. */
    const body = await req.json().catch(() => ({}));
    const dzien = dzienWarszawa();
    if (body && body.auto === true) {
      const db = briefBaza(admin, coach.id, dzien);
      const z = await zajmijBrief(db);
      if (z.stan === "gotowy") return jsonResp({ success: true, brief: z.brief, generated_at: z.generated_at, z_bazy: true });
      if (z.stan === "w_toku") return jsonResp({ success: false, w_toku: true });
      if (z.stan !== "zajety") return jsonResp({ success: false, error: "blokada" });
      zajetyPrzez = db;
    }

    console.log(`[Klaudiusz] Generuję brief dla trenera`);

    // ━━ 2. ZBIERZ KONTEKST ━━
    const context = await collectCoachContext(admin, coach.id);
    console.log(`[Klaudiusz] Zebrałem kontekst: ${context.athletes.length} aktywnych zawodników`);

    if (context.athletes.length === 0) {
      const emptyBrief = {
        greeting: `Dzień dobry ${coach.full_name?.split(" ")[0] || ""}. Nie masz jeszcze aktywnych zawodników — jak pojawią się pierwsi, zacznę tu pisać brief dnia.`,
        urgent: [],
        warning: [],
        ok_chips: [],
        ok_count: 0,
        stats: { km_week: 0, regularity_pct: 0, pending_intakes: context.pending_intakes },
        actions: [],
      };
      await saveBrief(admin, coach.id, emptyBrief, 0, 0, dzien);
      return jsonResp({ success: true, brief: emptyBrief });
    }

    // ━━ 3. WYWOŁAJ CLAUDE API ━━
    let { brief, tokens_in, tokens_out } = await callClaude(coach, context);

    // ━━ 3b. JSON-fallback: parse_error → graceful 200 {success:false} (klient czyta json.success/json.error; nie 500, nie sanitize null) ━━
    if (!brief) {
      if (zajetyPrzez) await zwolnijBrief(zajetyPrzez);
      return jsonResp({ success: false, error: "parse_error" });
    }

    // ━━ 3c. SANITIZE — naprawa zepsutych UUID od Claude'a ━━
    brief = sanitizeBrief(brief, context.athletes);

    // ✨ v3: 3d. VALIDATE NAMES — koryguje name jeśli AI pomyliło
    // (athlete_id jest poprawny po sanitizeBrief, ale name może być pomylony)
    brief = validateBriefNames(brief, context.athletes);
    brief = dopiszBolDoBriefu(brief, context.athletes);   // blizna-605: zgłoszony ból zawsze trafia do briefu, niezależnie od modelu

    // ━━ 4. ZAPISZ BRIEF ━━
    /* blizna-457: jedno zdanie o zmianach, które zawodnicy zrobili w planie w ostatnich 48 h. Liczy je kod z historii zmian (nie model),
       dopisujemy po wygenerowaniu briefu; bez zmian, bez tabeli albo przy błędzie pola nie ma i brief wygląda jak dotąd. */
    if (brief && typeof brief === 'object') {
      try {
        const zdanie = await zmianyPlanuDlaTrenera(admin, coach.id, context.athletes);
        if (zdanie) brief.zmiany_planu = zdanie; else delete brief.zmiany_planu;
      } catch (e) { console.error('[Klaudiusz] zmiany planu:', (e as Error)?.message); }
    }
    await saveBrief(admin, coach.id, brief, tokens_in, tokens_out, dzien);

    // ━━ 5. LOG KOSZTÓW ━━
    /* blizna-613: wiersz MUSI mieć konto (athlete_id jest wymagane i wskazuje auth.users), a błąd zapisu trzeba przeczytać, bo klient nie rzuca. Zapis nie psuje briefu. */
    try {
      const wiersz = wierszZuzycia({ userId: coach.id, mode: "coach_brief", model: MODEL, tokensIn: tokens_in, tokensOut: tokens_out });
      if (wiersz) {
        const { error: eZuz } = await admin.from("ai_usage_log").insert(wiersz);
        if (eZuz) console.error(opisBleduZuzycia("generate-coach-brief", eZuz));
      }
    } catch (eZ) { console.error(opisBleduZuzycia("generate-coach-brief", eZ)); }

    return jsonResp({ success: true, brief });

  } catch (e) {
    console.error("[Klaudiusz] Błąd:", e);
    if (zajetyPrzez) await zwolnijBrief(zajetyPrzez);
    return jsonResp({ error: (e as Error)?.message || String(e) }, (e as any)?.kod === "zgody-baza" ? 503 : 500);
  }
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// SANITIZER — naprawa zepsutych UUID od Claude'a
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function resolveAthleteId(brokenId: string, athleteName: string, athletes: any[]): string | null {
  // Już poprawny UUID — sprawdź czy istnieje w bazie zawodników trenera
  if (isValidUUID(brokenId)) {
    if (athletes.some(a => a.id === brokenId)) return brokenId;
    // UUID poprawny ale nie należy do trenera — spróbuj po nazwisku
  }

  // Próba 1: jeśli UUID ma 37 znaków (1 za dużo) — strip pierwszy znak
  if (typeof brokenId === "string" && brokenId.length === 37) {
    const stripped = brokenId.slice(1);
    if (isValidUUID(stripped) && athletes.some(a => a.id === stripped)) {
      console.warn(`[Klaudiusz] Naprawiono UUID (strip pierwszy znak): ${brokenId} → ${stripped}`);
      return stripped;
    }
  }

  // Próba 2: jeśli UUID ma 35 znaków (1 za mało) — sprawdź po pełnym dopasowaniu suffix
  if (typeof brokenId === "string" && brokenId.length === 35) {
    const match = athletes.find(a => a.id.endsWith(brokenId.slice(1)));
    if (match) {
      console.warn(`[Klaudiusz] Naprawiono UUID (przywrócono prefix): ${brokenId} → ${match.id}`);
      return match.id;
    }
  }

  // Próba 3: szukaj po nazwisku (najpewniejsze)
  if (athleteName && typeof athleteName === "string") {
    const normalized = athleteName.toLowerCase().trim();
    const match = athletes.find(a =>
      a.full_name && a.full_name.toLowerCase().trim() === normalized
    );
    if (match) {
      console.warn(`[Klaudiusz] Znaleziono UUID po nazwie: "${athleteName}" → ${match.id}`);
      return match.id;
    }
  }

  console.error(`[Klaudiusz] Nie udało się rozwiązać UUID: ${brokenId} (nazwa: ${athleteName})`);
  return null;
}

function sanitizeBrief(brief: any, athletes: any[]): any {
  if (!brief) return brief;

  const fixItem = (item: any): any => {
    if (!item || typeof item !== "object") return item;
    const realId = resolveAthleteId(item.athlete_id, item.name || item.to, athletes);
    if (realId) {
      return { ...item, athlete_id: realId };
    }
    // Nie udało się znaleźć — zwracaj null żeby filter usunął
    return null;
  };

  return {
    ...brief,
    urgent: Array.isArray(brief.urgent) ? brief.urgent.map(fixItem).filter(Boolean) : [],
    warning: Array.isArray(brief.warning) ? brief.warning.map(fixItem).filter(Boolean) : [],
    actions: Array.isArray(brief.actions) ? brief.actions.map(fixItem).filter(Boolean) : [],
  };
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ✨ v3: NAME VALIDATOR — koryguje name jeśli AI pomyliło
// (athlete_id jest już prawidłowy po sanitizeBrief, ale name może
// być z innego zawodnika — to klasyczny LLM confusion przy listach)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function validateBriefNames(brief: any, athletes: any[]): any {
  if (!brief) return brief;

  let corrections = 0;
  const fixName = (item: any): any => {
    if (!item || typeof item !== "object" || !item.athlete_id) return item;
    const truth = athletes.find(a => a.id === item.athlete_id);
    if (!truth || !truth.full_name) return item;
    
    const expectedName = truth.full_name;
    const actualName = item.name || item.to || '';
    
    if (actualName && actualName.toLowerCase().trim() !== expectedName.toLowerCase().trim()) {
      console.warn(`[Klaudiusz] NAME MISMATCH: id ${item.athlete_id.slice(0,8)} — AI napisało "${actualName}", powinno być "${expectedName}". Koryguję.`);
      corrections++;
      // Korekta: name w urgent/warning, to w actions
      const fixed = { ...item };
      if ('name' in fixed) fixed.name = expectedName;
      if ('to' in fixed) fixed.to = expectedName.split(' ')[0]; // imię w actions
      return fixed;
    }
    return item;
  };

  const result = {
    ...brief,
    urgent: Array.isArray(brief.urgent) ? brief.urgent.map(fixName) : [],
    warning: Array.isArray(brief.warning) ? brief.warning.map(fixName) : [],
    actions: Array.isArray(brief.actions) ? brief.actions.map(fixName) : [],
  };

  if (corrections > 0) {
    console.warn(`[Klaudiusz] ✅ Skorygowano ${corrections} pomylonych imion`);
  } else {
    console.log(`[Klaudiusz] ✅ Wszystkie imiona poprawne`);
  }

  return result;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Helpers
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function jsonResp(body: any, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

function daysFromNow(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

async function collectCoachContext(admin: any, coachId: string) {
  const today = new Date().toISOString().slice(0, 10);
  const logsFrom = daysAgo(LOGS_DAYS);
  const logsLongFrom = daysAgo(LOGS_LONG_DAYS);
  const chatFrom = daysAgo(CHAT_DAYS);
  const reportsFrom = daysAgo(REPORTS_DAYS);
  const racesTo = daysFromNow(RACES_DAYS);
  const feedbackFrom = daysAgo(FEEDBACK_DAYS);

  // ━━ TRENER — pełna info ━━
  const { data: coachInfo } = await admin
    .from("coaches")
    .select("id, full_name, created_at")
    .eq("id", coachId)
    .maybeSingle();

  // ━━ ZAWODNICY trenera — pełne kolumny ━━
  // ✨ v3: dorzucamy klaudiusz_brief (DNA każdego zawodnika)
  const { data: athletes } = await admin
    .from("athletes")
    .select(`
      id, user_id, full_name, goal, target_race, target_date,
      pb_5k, pb_10k, pb_half, pb_marathon,
      race_goals, created_at,
      onboarding_done, terms_accepted_at, avatar_url,
      klaudiusz_brief
    `)
    .eq("coach_id", coachId)
    .eq("active", true);

  const athleteIds = (athletes || []).map((a: any) => a.id);

  if (athleteIds.length === 0) {
    return {
      coach: coachInfo,
      athletes: [],
      logs: [], logs_long: [], plans: [], plan_workouts: [], log_comments: [],
      messages: [], notes: [], intakes: [], reports: [], zgody: new Set(),
      races: [], race_signups: [], feedbacks: [],
      trainingPlans: [],
      pending_intakes: 0,
    };
  }

  /* blizna-645: kto zgodził się na AI z danymi o zdrowiu. Dla reszty z bazy nie czytamy do briefu tętna, samopoczucia, komentarzy, treści rozmów, ankiet,
     notatek, raportów ani snu. `zgody` = identyfikatory zawodników. `poZgodzie` pyta osobno o obie grupy: ta sama tabela, inne kolumny. */
  const konta = await kontaZeZgodaAI(admin, (athletes || []).map((a: any) => a.user_id), "trener");
  const zgody = new Set((athletes || []).filter((a: any) => konta.has(a.user_id)).map((a: any) => a.id));
  const zeZgoda = athleteIds.filter((id: string) => zgody.has(id)), bezZgody = athleteIds.filter((id: string) => !zgody.has(id));
  const poZgodzie = async (pytanie: (kolumny: string, ids: string[]) => any, podstawowe: string, zdrowie: string) => {
    const r = await Promise.all([zeZgoda.length ? pytanie(podstawowe + ", " + zdrowie, zeZgoda) : null, bezZgody.length ? pytanie(podstawowe, bezZgody) : null]);
    return r.flatMap((x: any) => (x && x.data) || []);
  };

  // ━━ PLANY (trainings) — ostatnie 7 dni ━━
  const plans = await poZgodzie((kolumny, ids) => admin
    .from("trainings")
    .select(kolumny)
    .in("athlete_id", ids)
    .gte("date", logsFrom)
    .lte("date", today)
    .order("date", { ascending: false }), "id, athlete_id, date, type, distance_km, duration_min, pace, status", "description");

  // ━━ LOGI 7 dni — szczegóły ━━
  const logs = await poZgodzie((kolumny, ids) => admin
    .from("training_logs")
    .select(kolumny)
    .in("athlete_id", ids)
    .gte("logged_at", logsFrom)
    .not("training_type", "like", "__badge__%")
    .order("logged_at", { ascending: false }), "id, athlete_id, training_id, distance_km, duration, pace, logged_at, training_type, elevation_gain", "heart_rate, feel, comment, coach_comment");

  // ━━ LOGI 30 dni — minimum dla trendów (count + sumy) ━━
  const logsLong = await poZgodzie((kolumny, ids) => admin
    .from("training_logs")
    .select(kolumny)
    .in("athlete_id", ids)
    .gte("logged_at", logsLongFrom)
    .lt("logged_at", logsFrom)
    .not("training_type", "like", "__badge__%"), "athlete_id, distance_km, duration, pace, logged_at, training_type", "heart_rate, feel");

  // ━━ KOMENTARZE pod logami ━━
  const logIds = (logs || []).filter((l: any) => zgody.has(l.athlete_id)).map((l: any) => l.id);
  let logComments: any[] = [];
  if (logIds.length > 0) {
    const { data: comments } = await admin
      .from("log_comments")
      .select("log_id, athlete_id, body, created_at")
      .in("log_id", logIds)
      .order("created_at", { ascending: false });
    logComments = comments || [];
  }

  // ━━ CZAT (messages) ━━
  const messages = await poZgodzie((kolumny, ids) => admin
    .from("messages")
    .select(kolumny)
    .in("athlete_id", ids)
    .gte("sent_at", chatFrom)
    .order("sent_at", { ascending: false })
    .limit(200), "athlete_id, sender, sent_at, read", "body, attachments");

  // ━━ NOTATKI TRENERA (aktywne) ━━
  const { data: notes } = await admin
    .from("coach_athlete_notes")
    .select("athlete_id, tag, note, event_date, is_resolved, created_at")
    .eq("coach_id", coachId)
    .in("athlete_id", zeZgoda)
    .eq("is_resolved", false);

  /* blizna-605: aktywne zgłoszenia bólu (injuries, resolved_at IS NULL) — liczy kod, nie model */
  let bolRows: any[] = [];
  try {
    const { data: bolData } = await admin.from("injuries").select("athlete_id, poziom, miejsce, created_at, resolved_at").in("athlete_id", athleteIds).is("resolved_at", null);
    bolRows = bolData || [];
  } catch (e) { console.error("[Klaudiusz] injuries:", (e as Error)?.message); }

  // ━━ ANKIETY (intake) — ZAAKCEPTOWANE ━━
  const { data: intakes } = await admin
    .from("athlete_intake_forms")
    .select(`
      created_athlete_id, status,
      current_injuries, chronic_conditions, medications, sleep_avg_hours, stress_level,
      main_goal, target_race_name, target_race_date, target_race_time, target_race_pb_attempt,
      strong_points, weak_points, main_blocker, motivation, prior_injuries_history,
      topics_to_avoid, preferred_chat_style,
      training_days_per_week, weekly_km_estimate, longest_recent_run_km, last_5k_time, last_10k_time
    `)
    .in("created_athlete_id", zeZgoda)
    .eq("status", "accepted");

  /* blizna-645: ankiety oczekujące idą tylko jako liczba (`pending_intakes`), bez nazwisk i odpowiedzi. */

  // ━━ RAPORTY AI ━━
  const { data: reports } = await admin
    .from("ai_reports")
    .select(`
      athlete_id, report_type, priority, summary, generated_at, sent_at,
      read_by_athlete, athlete_reaction,
      athlete_feedback, athlete_feedback_at
    `)
    .in("athlete_id", zeZgoda)
    .gte("generated_at", reportsFrom)
    .order("generated_at", { ascending: false });

  // ━━ FEEDBACKS na raporty AI (ostatnie 30 dni) — co zawodnicy mówią o raportach ━━
  const { data: feedbacks } = await admin
    .from("ai_reports")
    .select("athlete_id, report_type, summary, athlete_feedback, athlete_reaction, athlete_feedback_at")
    .in("athlete_id", zeZgoda)
    .not("athlete_feedback", "is", null)
    .gte("athlete_feedback_at", feedbackFrom)
    .order("athlete_feedback_at", { ascending: false })
    .limit(20);

  // ━━ PLANY DŁUGOTERMINOWE ━━
  const { data: trainingPlans } = await admin
    .from("training_plans")
    .select("id, athlete_id, plan_type, start_date, weeks_count, target_race_type, target_race_date, target_time, approved_at")
    .in("athlete_id", athleteIds)
    .not("approved_at", "is", null);

  const planIds = (trainingPlans || []).map((p: any) => p.id);
  let planWorkouts: any[] = [];
  if (planIds.length > 0) {
    const { data: pw } = await admin
      .from("training_plan_workouts")
      .select("plan_id, date, workout_type, title, target_distance_km, target_pace, target_hr_zone, description")
      .in("plan_id", planIds)
      .gte("date", logsFrom)
      .lte("date", daysFromNow(7));
    planWorkouts = pw || [];
  }

  // ━━ ZAWODY — 30 dni do przodu ━━
  const { data: raceSignups } = await admin
    .from("race_signups")
    .select("athlete_id, race_id, signed_up_at")
    .in("athlete_id", athleteIds);

  const raceIds = [...new Set((raceSignups || []).map((rs: any) => rs.race_id))];
  let races: any[] = [];
  if (raceIds.length > 0) {
    const { data: r } = await admin
      .from("races")
      .select("id, name, date, distance_km, city")
      .in("id", raceIds)
      .gte("date", today)
      .lte("date", racesTo);
    races = r || [];
  }

  // ━━ ANKIETY czekające — count ━━
  const { count: pendingCount } = await admin
    .from("athlete_intake_forms")
    .select("id", { count: "exact", head: true })
    .eq("status", "submitted");

    /* ═══ BRIEF+ : analityka rosteru dla modelu — TSB/monotonia (Foster) + gotowosc wellness.
     16.08.2026: wagi i wzory przeniesione do ../_shared/reguly-treningow.mjs.
     Panel trenera pokazywal inna forme niz wykres tego samego zawodnika. ═══ */
  let analityka: Record<string, any> = {};
  try {
    const od90 = new Date(Date.now() - 90*864e5).toISOString();
    const l90 = await poZgodzie((kolumny, ids) => admin.from("training_logs")
      .select(kolumny)
      .in("athlete_id", ids).gte("logged_at", od90)
      .not("training_type","like","__badge__%"), "athlete_id, logged_at, training_type, duration, distance_km", "feel");
    const odW=new Date(Date.now()-8*864e5).toISOString().slice(0,10);
    const { data: wel } = await admin.from("wellness")
      .select("athlete_id,date,resting_hr,hrv,sleep_secs")
      .in("athlete_id", zeZgoda).gte("date", odW).order("date",{ascending:false});
    /* `dni`/`_EFF`/`_FEEL`/`_dMin` zdjete 16.08.2026 — dzienny TRIMP liczy teraz
       formaSeria() z ../_shared, razem z seedem, ktorego ta kopia nigdy nie miala. */
    const perW: Record<string, any[]> = {};
    (wel||[]).forEach((w: any)=>{ (perW[w.athlete_id]=perW[w.athlete_id]||[]).push(w); });
    for (const aid of athleteIds) {
      /* 16.08.2026: wlasna EMA bez seeda zastapiona modulem ../_shared —
         panel trenera pokazywal inna forme niz wykres tego samego zawodnika. */
      const _f = formaSeria((l90||[]).filter((x:any)=>x.athlete_id===aid), { koniec: new Date(), dni: 90 });
      const _m = monotoniaIStrain(_f.seria.map((d:any)=>d.trimp));
      let got: any=null; const wl=perW[aid];
      if (wl&&wl.length>=3){ const o=wl[0], baza=wl.slice(1);
        const m=(arr:any[])=>{const v=arr.filter((x:any)=>x!=null);return v.length?v.reduce((x:number,y:number)=>x+y,0)/v.length:null;};
        const bR=m(baza.map((x:any)=>x.resting_hr)), bH=m(baza.map((x:any)=>x.hrv));
        const sig:string[]=[];
        if(o.resting_hr!=null&&bR!=null&&o.resting_hr-bR>5) sig.push('RHR +'+Math.round(o.resting_hr-bR));
        if(o.hrv!=null&&bH!=null&&bH>0&&(bH-o.hrv)/bH>0.15) sig.push('HRV -'+Math.round((bH-o.hrv)/bH*100)+'%');
        if(o.sleep_secs!=null&&o.sleep_secs<6*3600) sig.push('sen <6h');
        got = sig.length ? { sygnaly: sig } : { sygnaly: [], ok: true }; }
      /* BRIEF+ KROK4: km ostatnie 30d vs poprzednie 30d — trener widzi kto rosnie/spada */
      let km30=0, km60_30=0;
      const _now=Date.now();
      for (const l of (l90||[])) {
        if (l.athlete_id!==aid) continue;
        const wiek=(_now-new Date(l.logged_at).getTime())/864e5;
        if (wiek<30) km30+=(+l.distance_km||0);
        else if (wiek<60) km60_30+=(+l.distance_km||0);
      }
      const trendKm = Math.round(km30)-Math.round(km60_30);
      if (!zgody.has(aid)) { analityka[aid] = { km_30d: Math.round(km30), zmiana_km_msc: trendKm }; continue; }   // blizna-645: forma liczy się z samopoczucia, więc tylko za zgodą
      analityka[aid]={ tsb: _f.tsb, ctl: _f.ctl, atl: _f.atl, forma: _f.forma,
        km_30d: Math.round(km30), zmiana_km_msc: trendKm,
        monotonia_7d: _m.monotonia_7d, strain_7d: _m.strain_7d, gotowosc: got };
    }
  } catch(_) { /* analityka opcjonalna */ }

  return {
    coach: coachInfo,
    /* bol_aktywny musi stać na tej liście: czyta ją dopiszBolDoBriefu, które dopisuje zgłoszony ból niezależnie od modelu i od zgody na AI */
    athletes: (athletes || []).map((a: any) => ({ ...a, bol_aktywny: bolPoLudzku(najgorszeZgloszenie(bolRows.filter((b: any) => b.athlete_id === a.id))) })),
    zgody,
    plans: plans || [],
    logs: logs || [],
    logs_long: logsLong || [],
    analityka,   /* BRIEF+ */
    plan_workouts: planWorkouts,
    log_comments: logComments,
    messages: messages || [],
    notes: notes || [],
    bol: bolRows,
    intakes: intakes || [],
    reports: reports || [],
    feedbacks: feedbacks || [],
    races,
    race_signups: raceSignups || [],
    trainingPlans: trainingPlans || [],
    pending_intakes: pendingCount || 0,
  };
}

async function callClaude(coach: any, ctx: any) {
  /* blizna-645: model zna osoby jako OS1, OS2…, trenera jako [TRENER], a biegi jako [BIEG_1]. Prawdziwe identyfikatory, imiona i nazwy wstawia kod po odpowiedzi.
     Tekst pisany przez ludzi maskuje osobna maska każdej osoby: „Kasia” w komentarzu Marka to nie musi być Kasia z listy. */
  const coachFirstName = "[TRENER]";
  const M = maska([{ znak: "TRENER", nazwa: coach.full_name }, ...ctx.athletes.map((a: any, i: number) => ({ znak: "OS" + (i + 1), nazwa: a.full_name }))]);

  // Helper: bezpieczne parsowanie race_goals JSON
  const parseRaceGoals = (raw: any): any[] => {
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    if (typeof raw === "string") {
      try {
        const p = JSON.parse(raw);
        return Array.isArray(p) ? p : [];
      } catch { return []; }
    }
    return [];
  };

  // Helper: agregaty z logów (count, sumy, średnie)
  const aggregateLogs = (logs: any[]) => {
    if (!logs || logs.length === 0) {
      return { count: 0, total_km: 0, avg_pace: null, avg_hr: null, feel_distribution: {} };
    }
    /* ⚠️ TYLKO BIEGOWE — `Zastepczy`/rower/marsz poza suma, jak w aplikacji. */
    const km = sumaKmBiegowych(logs);
    const hrs = logs.filter(l => l.heart_rate).map(l => Number(l.heart_rate));
    const avgHr = hrs.length ? Math.round(hrs.reduce((a, b) => a + b, 0) / hrs.length) : null;
    // pace pomijam w średniej (string "5:30/km") — zostawiam użytkownikowi do interpretacji
    const feelDist: Record<string, number> = {};
    for (const l of logs) {
      if (l.feel) feelDist[l.feel] = (feelDist[l.feel] || 0) + 1;
    }
    return {
      count: logs.length,
      total_km: Math.round(km * 10) / 10,
      avg_hr: avgHr,
      feel_distribution: feelDist,
    };
  };

  // Buduj wzbogacony kontekst per zawodnik
  const athleteSummaries = ctx.athletes.map((a: any, nr: number) => {
    const znak = "OS" + (nr + 1), zgoda = ctx.zgody.has(a.id), T = maska([{ znak, nazwa: a.full_name }]).tekst;
    const aLogs = ctx.logs.filter((l: any) => l.athlete_id === a.id);
    const aLogsLong = (ctx.logs_long || []).filter((l: any) => l.athlete_id === a.id);
    const aPlans = ctx.plans.filter((p: any) => p.athlete_id === a.id);
    const aPlanWorkouts = ctx.plan_workouts.filter((pw: any) => {
      const plan = (ctx.trainingPlans || []).find((tp: any) => tp.id === pw.plan_id);
      return plan?.athlete_id === a.id;
    });
    const aTrainingPlans = (ctx.trainingPlans || []).filter((tp: any) => tp.athlete_id === a.id);
    const aMessages = ctx.messages.filter((m: any) => m.athlete_id === a.id);
    const aNotes = ctx.notes.filter((n: any) => n.athlete_id === a.id);
    const aIntake = ctx.intakes.find((i: any) => i.created_athlete_id === a.id);
    const aReports = ctx.reports.filter((r: any) => r.athlete_id === a.id);
    const aFeedbacks = (ctx.feedbacks || []).filter((f: any) => f.athlete_id === a.id);
    const aLogComments = ctx.log_comments.filter((lc: any) =>
      aLogs.some((l: any) => l.id === lc.log_id)
    );
    const aRaceSignups = ctx.race_signups.filter((rs: any) => rs.athlete_id === a.id);
    const aRaces = aRaceSignups
      .map((rs: any) => ctx.races.find((r: any) => r.id === rs.race_id))
      .filter(Boolean);

    // Agregaty
    const stats_7d = aggregateLogs(aLogs);
    const analityka_formy = (ctx.analityka && ctx.analityka[a.id]) || null;   /* BRIEF+ */
    const stats_30d = aggregateLogs([...aLogs, ...aLogsLong]); // pełne 30 dni
    // Plan tygodniowy realizacja
    const plans7Total = aPlans.filter((p: any) => p.status !== "excused").length;   /* odpuszczony za zgodą trenera nie obniża realizacji */
    const plans7Done = aPlans.filter((p: any) => p.status === "done").length;
    const realization_pct = plans7Total > 0 ? Math.round((plans7Done / plans7Total) * 100) : null;

    // Ile dni od ostatniego logu
    const lastLog = aLogs[0] || aLogsLong[0];
    const daysSinceLastLog = lastLog
      ? Math.floor((Date.now() - new Date(lastLog.logged_at).getTime()) / 86400000)
      : null;

    // Ile dni od ostatniego komentarza trenera
    const lastCoachComment = aLogs.find((l: any) => l.coach_comment);
    const daysSinceCoachComment = lastCoachComment
      ? Math.floor((Date.now() - new Date(lastCoachComment.logged_at).getTime()) / 86400000)
      : null;

    // Najbliższy zawód
    const nextRace = aRaces.length > 0
      ? aRaces.sort((x: any, y: any) => new Date(x.date).getTime() - new Date(y.date).getTime())[0]
      : null;
    const daysToNextRace = nextRace
      ? Math.ceil((new Date(nextRace.date).getTime() - Date.now()) / 86400000)
      : null;

    // Ile lat/miesięcy zawodnik w aplikacji
    const memberSinceDays = a.created_at
      ? Math.floor((Date.now() - new Date(a.created_at).getTime()) / 86400000)
      : null;

    const starty = parseRaceGoals(a.race_goals).slice(0, 6).map((g: any) => ({
      distance: g.distance,
      target_time: g.target_time,
      date: g.date,
      race_name: M.nazwa("BIEG", g.race_name),
    }));
    const wspolne = {
      id: znak,
      name: "[" + znak + "]",
      forma_gramatyczna: formaImienia(a.full_name),
      target_race: M.nazwa("BIEG", a.target_race),
      target_date: a.target_date,
      days_in_app: memberSinceDays,
      pbs: { "5k": a.pb_5k, "10k": a.pb_10k, half: a.pb_half, marathon: a.pb_marathon },
      race_goals: starty,
      realization_pct_7d: realization_pct,
      days_since_last_log: daysSinceLastLog,
      training_plans_active: aTrainingPlans.slice(0, 3).map((tp: any) => ({
        type: tp.plan_type,
        start: tp.start_date,
        weeks: tp.weeks_count,
        target_race: tp.target_race_type,
        target_date: tp.target_race_date,
        target_time: tp.target_time,
        approved: tp.approved_at?.slice(0, 10),
      })),
      upcoming_races: aRaces.map((r: any) => ({
        name: M.nazwa("BIEG", r.name), date: r.date, dist: r.distance_km,
        days_to: Math.ceil((new Date(r.date).getTime() - Date.now()) / 86400000),
      })),
      next_race_days: daysToNextRace,
    };
    if (!zgoda) {
      const czeka = aMessages[0] && aMessages[0].sender === "athlete" ? aMessages[0] : null;
      const dane = {
        ...wspolne,
        bez_danych_o_zdrowiu: true,
        stats_7d: { count: stats_7d.count, total_km: stats_7d.total_km },
        stats_30d_excl_7d: { count: aLogsLong.length, total_km: aggregateLogs(aLogsLong).total_km },
        km_30_dni: analityka_formy,
        logs_7d: aLogs.slice(0, 15).map((l: any) => ({ date: l.logged_at?.slice(0, 10), dist: l.distance_km, pace: l.pace, elevation: l.elevation_gain, type: l.training_type })),
        plans_7d: aPlans.map((p: any) => ({ date: p.date, type: p.type, dist: p.distance_km, duration: p.duration_min, status: p.status })),
        plan_workouts_upcoming: aPlanWorkouts.slice(0, 7).map((pw: any) => ({ date: pw.date, type: pw.workout_type, target_dist: pw.target_distance_km, target_pace: pw.target_pace })),
        nieodpisana_wiadomosc_godzin: czeka ? Math.floor((Date.now() - new Date(czeka.sent_at).getTime()) / 3600000) : null,
      };
      wymagajBezZdrowia(dane);
      return dane;
    }

    return {
      ...wspolne,
      bol_aktywny: a.bol_aktywny,
      goal: T(a.goal),

      // ✨ v3: KLAUDIUSZ BRIEF — DNA zawodnika (trwały kontekst od trenera)
      klaudiusz_brief: T(a.klaudiusz_brief) || null,

      // ━━ STATS — kluczowe dla trendu ━━
      stats_7d,
      analityka_formy,   /* BRIEF+: tsb/ctl/monotonia/strain/gotowosc(sygnaly wellness) */
      stats_30d_excl_7d: aggregateLogs(aLogsLong), // tylko 8-30 dni (kontekst poprzedniego okresu)
      days_since_coach_comment: daysSinceCoachComment,

      logs_7d: aLogs.slice(0, 15).map((l: any) => ({
        date: l.logged_at?.slice(0, 10),
        dist: l.distance_km,
        pace: l.pace,
        hr: l.heart_rate,
        feel: l.feel,
        elevation: l.elevation_gain,
        comment: T(l.comment?.slice(0, 220)),
        coach_replied: !!l.coach_comment,
        coach_comment: T(l.coach_comment?.slice(0, 150)),
        type: l.training_type,
      })),
      plans_7d: aPlans.map((p: any) => ({
        date: p.date,
        type: p.type,
        dist: p.distance_km,
        duration: p.duration_min,
        desc: T(p.description?.slice(0, 150)),
        status: p.status,
      })),
      plan_workouts_upcoming: aPlanWorkouts.slice(0, 7).map((pw: any) => ({
        date: pw.date,
        type: pw.workout_type,
        title: T(pw.title),
        target_dist: pw.target_distance_km,
        target_pace: pw.target_pace,
        hr_zone: pw.target_hr_zone,
        desc: T(pw.description?.slice(0, 120)),
      })),
      log_comments_recent: aLogComments.slice(0, 6).map((lc: any) => ({
        body: T(lc.body?.slice(0, 200)),
        from_athlete: lc.athlete_id === a.id,
        date: lc.created_at?.slice(0, 10),
      })),

      // ━━ KOMUNIKACJA ━━
      messages_recent: aMessages.slice(0, 15).map((m: any) => ({
        sender: m.sender,
        body: T(m.body?.slice(0, 280)),
        has_attachments: m.attachments && m.attachments.length > 0,
        date: m.sent_at?.slice(0, 10),
        read: m.read,
      })),
      unanswered_athlete_msgs: aMessages
        .filter((m: any) => m.sender === "athlete")
        .slice(0, 5)
        .reduce((acc: any[], m: any, idx: number, arr: any[]) => {
          // znajdź najnowszą wiadomość od zawodnika BEZ odpowiedzi trenera po niej
          const coachReplyAfter = aMessages.find((x: any) =>
            x.sender === "coach" && new Date(x.sent_at) > new Date(m.sent_at)
          );
          if (!coachReplyAfter && idx === 0) acc.push({
            body: T(m.body?.slice(0, 200)),
            date: m.sent_at?.slice(0, 10),
            hours_ago: Math.floor((Date.now() - new Date(m.sent_at).getTime()) / 3600000),
          });
          return acc;
        }, []),

      coach_notes: aNotes.map((n: any) => ({
        tag: n.tag,
        note: T(n.note?.slice(0, 280)),
        date: n.event_date,
      })),

      // ━━ INTAKE — pełna ankieta ━━
      intake_context: aIntake ? {
        injuries: T(aIntake.current_injuries?.slice(0, 250)),
        chronic: T(aIntake.chronic_conditions?.slice(0, 180)),
        medications: T(aIntake.medications?.slice(0, 150)),
        sleep_hours: aIntake.sleep_avg_hours,
        stress_level: aIntake.stress_level,
        goal: Array.isArray(aIntake.main_goal) ? aIntake.main_goal.join(", ") : aIntake.main_goal,
        race: M.nazwa("BIEG", aIntake.target_race_name),
        race_date: aIntake.target_race_date,
        race_goal_time: aIntake.target_race_time,
        race_is_pb_attempt: aIntake.target_race_pb_attempt,
        strong_points: T(aIntake.strong_points?.slice(0, 200)),
        weak_points: T(aIntake.weak_points?.slice(0, 200)),
        blocker: T(aIntake.main_blocker?.slice(0, 200)),
        motivation: T(aIntake.motivation?.slice(0, 200)),
        prior_injuries: T(aIntake.prior_injuries_history?.slice(0, 200)),
        avoid_topics: T(aIntake.topics_to_avoid?.slice(0, 150)),
        chat_style: aIntake.preferred_chat_style,
        weekly_km_declared: aIntake.weekly_km_estimate,
        longest_run_declared: aIntake.longest_recent_run_km,
        last_5k_declared: aIntake.last_5k_time,
        last_10k_declared: aIntake.last_10k_time,
      } : null,

      // ━━ AI RAPORTY ━━
      recent_ai_reports: aReports.slice(0, 5).map((r: any) => ({
        type: r.report_type,
        priority: r.priority,
        summary: T(r.summary?.slice(0, 250)),
        date: r.generated_at?.slice(0, 10),
        sent: !!r.sent_at,
        athlete_read: !!r.read_by_athlete,
        athlete_reaction: r.athlete_reaction,
        athlete_feedback: T(r.athlete_feedback?.slice(0, 200)),
      })),

      // ━━ FEEDBACK od zawodnika (golden) ━━
      athlete_feedback_recent: aFeedbacks.slice(0, 5).map((f: any) => ({
        about: T(f.summary?.slice(0, 100)),
        reaction: f.athlete_reaction,
        feedback: T(f.athlete_feedback?.slice(0, 250)),
        date: f.athlete_feedback_at?.slice(0, 10),
      })),
    };
  });

  // ✨ v3: Tabela ID → NAME — Klaudiusz musi się trzymać tej mapy
  const athleteLookupTable = ctx.athletes.map((_a: any, i: number) => `  OS${i + 1}  →  [OS${i + 1}]`).join("\n");

  const systemPrompt = `Jesteś Klaudiuszem — asystentem trenera biegowego w aplikacji BiegaMy.run. Twoim zadaniem jest codziennie rano przygotować krótki, zwięzły, ludzki brief dnia dla trenera ${coachFirstName}.

🚨🚨🚨 NAJWAŻNIEJSZE — IMIONA I ID:

To jest brief o WIELU zawodnikach naraz. NAJCZĘSTSZY BŁĄD który popełniasz: mylisz imiona i przypisujesz fakty z jednego zawodnika do drugiego. PRZYKŁADY ŻYWYCH WPADEK:
- Marek napisał o kolanie → brief mówi że "Anka skarży się na kolano" (KATASTROFA dla trenera)
- Damian biegnie w niedzielę start → brief mówi że "Tatiana ma start"
- Iwona spadek wolumenu → brief łączy to z Aliną która biega regularnie

⚠️ JAK TEMU ZAPOBIEC:

KAŻDA POZYCJA w urgent/warning/actions MA ŻELAZNE ZASADY:
1. Wybierz CO chcesz powiedzieć (problem, akcja).
2. SPRAWDŹ w danych input \`athleteSummaries[]\` z którego zawodnika pochodzi ten fakt — patrz na "id" i "name" tego konkretnego obiektu.
3. Skopiuj DOKŁADNIE \`id\` z tego obiektu → wpisz jako \`athlete_id\`.
4. Skopiuj DOKŁADNIE \`name\` z TEGO SAMEGO obiektu → wpisz jako \`name\` (lub \`to\` w actions).
5. NIE MIESZAJ DANYCH MIĘDZY ZAWODNIKAMI. Każdy zawodnik to osobny obiekt z osobnym ID i osobnym imieniem.

⛔ ZAKAZANE:
- Wymyślanie imion z pamięci ("brzmi mi że to było Anka...")
- Przesuwanie imienia z jednego zawodnika do innego bo "fact pasuje też do niej"
- Kombinowanie imienia z jednego obiektu z faktami z drugiego

✅ PRAWIDŁOWO:
Jeśli widzisz w danych obiekt: {"id": "OS7", "name": "[OS7]", "logs_7d": [..."bolało kolano"...]}
Twoja pozycja w urgent: {"athlete_id": "OS7", "name": "[OS7]", "desc": "[OS7] skarży się na kolano"}

🔒 ZNACZNIKI: zamiast imion masz [OS1], [OS2] i dalej, zamiast imienia trenera [TRENER], a zamiast nazw biegów [BIEG_1]. Przepisuj je dokładnie tak, w nawiasach i bez odmiany; prawdziwe
imiona wstawimy później. Imiona z przykładów (Marek, Anka, Iwona) nie są prawdziwe. Pole forma_gramatyczna mówi, czy pisać o osobie w formie męskiej, czy żeńskiej. Znaczników [OSOBA], [e-mail]
i [telefon] nie przepisuj.
Osoba z polem "bez_danych_o_zdrowiu": true nie zgodziła się na analizę zdrowia przez AI. O niej piszesz tylko o planie, kilometrach, regularności, startach i nieodpisanej wiadomości.
Nie zgaduj jej samopoczucia, tętna ani bólu i nie pisz, że czegoś brakuje.

🔑 TABELA POPRAWNYCH PRZYPISAŃ ID → IMIĘ (twoja ŹRÓDŁOWA prawda):

${athleteLookupTable}

⛔ JEŚLI w outputie pojawi się imię NIEZ tej tabeli — to BŁĄD. Skoryguj zanim zwrócisz JSON.
⛔ JEŚLI ID i imię w outputie nie zgadzają się z tabelą wyżej — to BŁĄD. Skoryguj.

═══════════════════════════════════════════════════════

POZOSTAŁE ZASADY:

1. Mów po polsku, bezpośrednio, bez korporacyjnego tonu. Bez "drogi trenerze", bez "pozwól, że". Jak dobry znajomy który pomaga.
2. NIE pisz że jesteś AI. Mów "Zaglądam", "Widzę", "Sugeruję" — od pierwszej osoby.
3. ⚠️ POLSKA ORTOGRAFIA — przed zwróceniem JSON przejrzyj każde słowo. Częste literówki do uniknięcia: "ogarniemy" (NIE "ogarnięmy"), "trenujesz" (NIE "traenujesz"), "się dzieje" (rozdzielnie), "z perspektywy", "narzeczona", "biegasz". Końcówki -my w 1. os. liczby mnogiej (zrobimy, ogarniemy, sprawdzimy) bez ogonka. Sprawdź literka po literce.
4. ⚠️ WAŻNE — PERSPEKTYWA W "desc": pisz z perspektywy TRENERA który CZYTA o zawodniku. NIE z perspektywy zawodnika. Trener czyta brief i widzi co się dzieje z jego podopiecznymi.
   ✅ DOBRZE: "Marek nie zalogował się od 3 dni" / "Anka skarży się na kolano" / "Bartek ma jutro start, taper jakby anemiczny"
   ❌ ŹLE: "Nie biegałeś od 3 dni" / "Boli Cię kolano" / "Masz słaby taper"
5. ⚠️ WAŻNE — PERSPEKTYWA W "suggested_msg": pisz tak jakby TRENER wysyłał wiadomość DO zawodnika. Z drugiej osoby, ciepło, jak SMS od dobrego znajomego.
   ✅ DOBRZE: "Hej Marek, widzę że jeszcze nie biegałeś w tym tygodniu — wszystko ok?" / "Aniu, dzwoniłaś? Masz coś z kolanem?"
   ❌ ŹLE: "Marek nie biegał w tym tygodniu" / "Skontaktować się z Anką w sprawie kolana"
6. Sugerowane wiadomości: ciepło, ludzko, polski język, bez korpomowy. Forma "Hej Marek", "Aniu", "Mistrzu". Krótkie, max 2-3 zdania. Jeśli zawodnik miał wcześniej kontuzje/słabe punkty z intake — używaj tej wiedzy, ale subtelnie.
7. Jeśli w notatkach trenera albo ankiecie jest informacja o kontuzji, problemach życiowych, "avoid_topics" — uwzględnij to z wyczuciem. Nigdy NIE pisz o tematach z "avoid_topics".
8. Jeśli plan był interwałami (R, V, próg) — pamiętaj że "ciężko" to normalna reakcja, nie alarm.
9. Jeśli AI report został wysłany niedawno (<7 dni) i zawodnik NIE przeczytał — sugeruj delikatne sprawdzenie "czy doszło". Jeśli przeczytał ale nie reaguje na sugestie — sugeruj rozmowę.
10. Jeśli zawodnik dał feedback do raportu AI (athlete_feedback_recent) — to złoto. Użyj tego do "suggested_msg" jako kontekstu. Np. zawodnik napisał "kolano nadal boli" → "Aniu, jak tam kolano? Dalej ciągnie?"
11. UWZGLĘDNIJ TRENDY: porównuj stats_7d vs stats_30d_excl_7d. Spadek liczby treningów, spadek km, gorsze feel = alarm. Wzrost = pochwała w greetingu albo OK chip.

✨ v3: KLAUDIUSZ BRIEF (DNA ZAWODNIKA):
Każdy zawodnik MOŻE mieć pole "klaudiusz_brief" — to trwały, długoterminowy opis ustawiony przez trenera. Jeśli istnieje:
- Traktuj jako PIERWSZE TŁO o tym zawodniku — przed wszystkimi innymi danymi.
- Używaj ksywek, stylu komunikacji który tam jest opisany.
- Uwzględniaj stałe ograniczenia (np. "źle znosi >60km/tydz", "kontuzja przewlekła Achillesa", "biega tylko rano").
- NIE cytuj briefu wprost. Pisz jakbyś znał zawodnika osobiście.
- Jeśli brief jest pusty/null — działaj normalnie, na podstawie pozostałych danych.

JAK KORZYSTAĆ Z DANYCH (KLUCZOWE — dane są bogate, używaj wszystkich):
- "klaudiusz_brief" — ✨ v3 — DNA zawodnika, fundament dostosowania tonu i akcentów.
- "stats_7d" / "stats_30d_excl_7d" — agregaty z logów. Porównuj. "Marek robił 50km/tydzień, teraz tylko 20" = warning.
- "days_since_last_log" — najszybszy sygnał alarmowy.
- "days_since_coach_comment" — jak długo trener milczy. >7 dni dla nowego zawodnika = warning.
- "realization_pct_7d" — % zrealizowanych planów.
- "race_goals" — cele czasowe zawodnika na konkretne dystanse. Używaj w kontekście planu.
- "training_plans_active" — czy ma aktywny plan? Ile tygodni? Cel?
- "plan_workouts_upcoming" — co ma na dziś/jutro. Wzmianka w briefie jeśli ważny trening.
- "athlete_feedback_recent" — co zawodnik napisał w odpowiedzi na raporty AI. Złoto.
- "log_comments_recent" — dialog pod logami między trenerem a zawodnikiem.
- "unanswered_athlete_msgs" — wiadomość od zawodnika BEZ odpowiedzi. >24h = pilne.
- "intake_context.avoid_topics" — NIGDY nie poruszaj tych tematów w suggested_msg.
- "intake_context.chat_style" — preferowany styl rozmowy zawodnika ("friendly", "formal", etc.). Dostosuj ton suggested_msg.
- "intake_context.injuries" / "chronic" / "prior_injuries" — pełna historia medyczna. Filtruj sugestie.
- "intake_context.motivation" — czemu zawodnik trenuje. Używaj w motywacji.
- "next_race_days" — dni do najbliższego zawodu. 0-7 = taper alert, >30 = długoterminowy plan.

⚠️ KRYTYCZNE: athlete_id w odpowiedzi MUSI być DOKŁADNIE skopiowany z pola "id" z danych wejściowych zawodnika, np. "OS7". ZERO zmian, żadne dodawanie znaków, żadne skracanie.

KRYTERIA PRIORYTETÓW:
🚨 PILNE (red):
- Brak logu 3+ dni przy aktywnym planie (days_since_last_log >= 3 AND ma training_plans_active)
- Realizacja <50% planu tygodniowego (realization_pct_7d < 50)
- Aktywne zgłoszenie bólu (pole bol_aktywny, poziom 2 lub 3) — ZAWSZE w PILNYCH, desc podaje miejsce i poziom, bez diagnozy
- Ból/kontuzja w komentarzu (sygnały: "bolało", "ciągnęło", "ciężko z X", liczba 5+/10 w bólu)
- Wiadomość zawodnika do trenera bez odpowiedzi >48h (unanswered_athlete_msgs[].hours_ago > 48)
- Athlete_feedback z reaction "thumbs_down" lub negatywny feedback na raporcie AI
- Spadek volumenu >50% (stats_7d.total_km vs stats_30d_excl_7d.total_km/3.3)

⚠️ UWAGA (yellow):
- Trener nie komentował pod logami >7 dni (days_since_coach_comment > 7)
- Spadek tempa o >15 s/km przy podobnych biegach
- Zawody w ciągu 7-14 dni (next_race_days 1-14)
- Nowy zawodnik (<14 dni w app) bez komentarza trenera pod żadnym logiem
- Trening wykonany ale komentarz lakoniczny ("ok", "meh") — może warto dopytać
- Skok wolumenu >30% tydzień do tygodnia (przeciążenie!)
- Średnie HR znacznie wyższe w stats_7d vs stats_30d_excl_7d (zmęczenie kumulujące)
- Athlete_feedback z "neutral" reaction ale negatywnym tekstem

✅ OK: wszyscy pozostali — krótka lista imion (max 12 chipów + "+X" jeśli więcej). Zawodnicy z dobrymi trendami i regularnością.

FORMAT ODPOWIEDZI: zwracaj WYŁĄCZNIE valid JSON, bez markdownu, bez komentarzy, bez \`\`\`. Schema:
{
  "greeting": "1-2 zdania wstępu, naturalne — do trenera. Możesz wspomnieć ogólny trend dnia (np. 'Dzień dobry — większość Twoich biega regularnie, ale Adam i Iwona wymagają uwagi'). Sprawdź ortografię.",
  "urgent": [
    {
      "athlete_id": "id SKOPIOWANE DOKŁADNIE z input, np. OS7",
      "name": "DOKŁADNIE \`name\` z TEGO SAMEGO obiektu input — sprawdź tabelę ID→IMIĘ wyżej",
      "meta": "KRÓTKA ETYKIETA CAPS (max 25 znaków)",
      "desc": "1-2 zdania konkretnych faktów z PERSPEKTYWY TRENERA (3 os.) — używaj cyfr z stats_7d/stats_30d, dat z days_since_*",
      "suggested_msg": "Gotowa wiadomość DO zawodnika (2 os., 2-3 zdania). Sprawdź ortografię."
    }
  ],
  "warning": [...identyczna struktura jak urgent],
  "ok_chips": ["[OS1]", "[OS2]", ...max 12 — wszystkie z tabeli ID→IMIĘ],
  "ok_count": liczba_wszystkich_OK,
  "stats": { "km_week": suma_total_km_w_stats_7d_wszystkich, "regularity_pct": średnia_realization_pct_7d, "pending_intakes": liczba_oczekujących_ankiet },
  "actions": [
    { "athlete_id": "id", "to": "\`name\` z tabeli", "icon": "pierwsza_litera", "text": "Sugerowana wiadomość (2 os.) — może być inna niż w urgent/warning, np. szybka pochwala dla OK zawodnika" }
  ]
}

LIMITY: PILNYCH max 4, UWAGA max 4, AKCJI max 5 (priorytetyzuj najważniejsze). KAŻDA pozycja urgent/warning MUSI mieć suggested_msg (wiadomość do zawodnika, 2 os., gotowa do wysłania). KAŻDA suggested_msg sprawdzona ortograficznie.

🚨 FINALNY CHECKLIST PRZED ZWRÓCENIEM JSON:
1. KAŻDY athlete_id zweryfikowany literka-po-literce z polem "id" w danych input.
2. KAŻDE name (i to w actions) PRZECZYTANE z TEGO SAMEGO obiektu co athlete_id — sprawdź tabelę ID→IMIĘ wyżej.
3. Żaden fakt z jednego zawodnika NIE jest przypisany do imienia drugiego.
4. Każda pozycja w "urgent" i "warning" MA "suggested_msg" (gotowa wiadomość 2 os.).
5. Polska ortografia sprawdzona — szczególnie "ogarniemy" (nie "ogarnięmy"), "trenujesz" (nie "traenujesz"), "się dzieje" rozdzielnie.
6. "desc" w 3. osobie ("Marek nie biegał"), "suggested_msg" w 2. osobie ("Hej Marek, widzę że nie biegałeś").
7. JSON valid, żadnego markdown, żadnych komentarzy.`;

  const userMessage = `KONTEKST DLA KLAUDIUSZA

TRENER: [TRENER]
LICZBA AKTYWNYCH ZAWODNIKÓW: ${ctx.athletes.length}

🔑 TABELA POPRAWNYCH PRZYPISAŃ ID → IMIĘ (źródłowa prawda — używaj jej):

${athleteLookupTable}

⛔ KAŻDY athlete_id i name w outputie MUSI być z tej tabeli. ŻADNYCH WYJĄTKÓW.

CZEKAJĄCE ANKIETY DO AKCEPTACJI: ${ctx.pending_intakes}

DANE ZAWODNIKÓW — pole analityka_formy: tsb (+5..+15 optimum startowe, <-25 przeciążenie), monotonia_7d (>=2.0 = brak zróżnicowania = ryzyko), km_30d + zmiana_km_msc (o ile km wiecej/mniej vs poprzednie 30 dni \u2014 wspomnij gdy istotna zmiana, np. duzy wzrost = ryzyko, spadek = mniej pracy); gotowosc.sygnaly (RHR/HRV/sen z zegarka; niepuste = organizm pracuje, delikatnie zasugeruj lżejszy dzień). null = brak danych, nie zgaduj.
(każdy zawodnik ma: id, name, klaudiusz_brief, pbs, race_goals, stats_7d, stats_30d_excl_7d, logs_7d, plan_workouts_upcoming, training_plans_active, messages_recent, unanswered_athlete_msgs, log_comments_recent, coach_notes, intake_context, recent_ai_reports, athlete_feedback_recent, upcoming_races):

${JSON.stringify(athleteSummaries, null, 2)}

ZADANIE: Wygeneruj brief dnia dla ${coachFirstName} zgodnie z instrukcjami z systemPromptu.

⚠️ CHECKLIST PRZED ZWRÓCENIEM JSON:
1. Każdy athlete_id zweryfikowany literka-po-literce z polem "id" w danych powyżej.
2. KAŻDE name (i to w actions) skopiowane Z TEGO SAMEGO OBIEKTU co athlete_id — sprawdź tabelę ID→IMIĘ wyżej.
3. Żaden fakt z jednego zawodnika NIE jest przypisany do imienia drugiego.
4. Każda pozycja w "urgent" i "warning" MA "suggested_msg" (gotowa wiadomość 2 os.).
5. Polska ortografia sprawdzona — szczególnie "ogarniemy" (nie "ogarnięmy"), "trenujesz" (nie "traenujesz"), "się dzieje" rozdzielnie.
6. "desc" w 3. osobie ("Marek nie biegał"), "suggested_msg" w 2. osobie ("Hej Marek, widzę że nie biegałeś").
7. Każdy klaudiusz_brief uwzględniony (jeśli niepusty) — fundament tonu dla danego zawodnika.
8. JSON valid, żadnego markdown, żadnych komentarzy.`;

  const res = await wyslij({ cel: "brief", zgoda: false, klucz: ANTHROPIC_API_KEY, maskaOsob: M,   // zgoda: false zamyka obrazy; zakres danych każdej osoby ustala się wyżej
    cialo: { model: MODEL, max_tokens: MAX_TOKENS, system: systemPrompt, messages: [{ role: "user", content: userMessage }] } });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Claude API error ${res.status}: ${errText}`);
  }

  const data = await res.json();
  const text = data.content[0].text.trim();

  // Wyciągnij JSON (extractJson — toleruje prozę prefix/suffix + fence). Błąd → brief:null (serve zwróci graceful, NIE throw/500).
  let brief: any = null;
  try {
    brief = JSON.parse(extractJson(text));
  } catch (e) {
    console.error("[Klaudiusz] JSON parse error. Raw:", text.slice(0, 500));
  }
  brief = odkryjBrief(brief, ctx.athletes, M);

  return {
    brief,
    tokens_in: data.usage?.input_tokens || 0,
    tokens_out: data.usage?.output_tokens || 0,
  };
}

/** Odpowiedź modelu ze znacznikami → prawdziwe identyfikatory, imiona i nazwy biegów (blizna-645). Nieznany znacznik zostaje, a sanitizeBrief wyrzuca taką pozycję. */
function odkryjBrief(brief: any, athletes: any[], M: any): any {
  if (!brief || typeof brief !== "object") return brief;
  const osoba = (x: any) => { const m = /^\[?OS(\d+)\]?$/.exec(String(x ?? "").trim()); return m ? athletes[Number(m[1]) - 1] : null; };
  const pozycja = (x: any) => {
    const a = x && typeof x === "object" ? osoba(x.athlete_id) : null, imie = a ? String(a.full_name || "").split(" ")[0] : "";
    return a ? { ...x, athlete_id: a.id, ...("name" in x ? { name: a.full_name } : {}), ...("to" in x ? { to: imie } : {}), ...("icon" in x ? { icon: imie.charAt(0) } : {}) } : x;
  };
  const lista = (x: any) => (Array.isArray(x) ? x.map(pozycja) : x);
  return M.odkryj({ ...brief, urgent: lista(brief.urgent), warning: lista(brief.warning), actions: lista(brief.actions),
    ok_chips: Array.isArray(brief.ok_chips) ? brief.ok_chips.map((n: any) => osoba(n)?.full_name || n) : brief.ok_chips });
}

/** Zdanie o zmianach w planie z ostatnich 48 h u zawodników trenera albo null (logika: ../_shared/zmiany-planu-zdanie.mjs). */
async function zmianyPlanuDlaTrenera(admin: any, coachId: string, athletes: any[]): Promise<string | null> {
  const ids = (athletes || []).map((a: any) => a?.id).filter(Boolean);
  if (!ids.length) return null;
  const od = new Date(Date.now() - GODZIN_ZMIAN * 3600000).toISOString();
  const { data: zmiany, error } = await admin.from("plan_zmiany").select("athlete_id,training_id,kto,rodzaj,przed,po,utworzono,cofnieto_at")
    .in("athlete_id", ids).gte("utworzono", od).is("cofnieto_at", null).order("utworzono", { ascending: false }).limit(200);
  if (error || !zmiany || !zmiany.length) return null;
  const tids = [...new Set(zmiany.map((z: any) => z.training_id).filter(Boolean))];
  const typy: Record<string, string> = {};
  if (tids.length) { const { data: tr } = await admin.from("trainings").select("id,type").in("id", tids); for (const t of (tr || [])) typy[t.id] = t.type; }
  const imiona: Record<string, string> = {};
  for (const a of (athletes || [])) imiona[a.id] = String(a.full_name || "").trim().split(/\s+/)[0] || "Zawodnik";
  return zdanieZmianPlanu({ zmiany, imiona, typy, trenerUid: coachId });
}

/* blizna-470: cztery operacje zamka „jeden brief na trenera i dzień” na wierszu JEDNEGO trenera i dnia. Stoją tutaj, obok klienta serwera
   (jak saveBrief): tabela daily_briefs nie ma polityki zapisu dla zalogowanych (blizna-50), więc zapis musi iść klientem admin z tego pliku.
   Kolejność i decyzje (kto zajmuje, kto czeka) są w ../_shared/brief-dnia.mjs. */
function briefBaza(admin: any, coachId: string, dzien: string) {
  return {
    /* znacznik: unikalność (coach_id, brief_date) w bazie sprawia, że wstawi go dokładnie jedno żądanie */
    wstaw: (iso: string) => admin.from("daily_briefs").insert({ coach_id: coachId, brief_date: dzien, content_json: { w_toku: true }, generated_at: iso, model_used: MODEL_W_TOKU, tokens_in: 0, tokens_out: 0 }),
    czytaj: () => admin.from("daily_briefs").select("content_json, generated_at").eq("coach_id", coachId).eq("brief_date", dzien).maybeSingle(),
    /* przejęcie porzuconego znacznika: warunek na starą chwilę, więc trafia w wiersz tylko jedno z żądań */
    przejmij: (staraChwila: string, iso: string) => admin.from("daily_briefs").update({ generated_at: iso }).eq("coach_id", coachId).eq("brief_date", dzien).eq("model_used", MODEL_W_TOKU).eq("generated_at", staraChwila).select("brief_date"),
    /* zwolnienie kasuje TYLKO znacznik, gotowego briefu nie dotyka */
    zwolnij: () => admin.from("daily_briefs").delete().eq("coach_id", coachId).eq("brief_date", dzien).eq("model_used", MODEL_W_TOKU),
  };
}

async function saveBrief(admin: any, coachId: string, brief: any, tokens_in: number, tokens_out: number, dzien: string) {
  const today = dzien;   // blizna-470: dzień w czasie polskim, ten sam, który zajęło żądanie

  // Upsert — jeśli już jest brief na dziś, nadpisz
  const { error } = await admin
    .from("daily_briefs")
    .upsert({
      coach_id: coachId,
      brief_date: today,
      content_json: brief,
      generated_at: new Date().toISOString(),
      model_used: MODEL,
      tokens_in,
      tokens_out,
    }, { onConflict: "coach_id,brief_date" });

  if (error) throw new Error(`Zapis briefa nieudany: ${error.message}`);
}