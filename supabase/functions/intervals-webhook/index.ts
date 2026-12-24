// EF: intervals-webhook  (NOWY — Verify JWT OFF)
// PROJEKT do przeglądu — NIE wdrożone. Deploy: supabase functions deploy intervals-webhook
//   --project-ref afqojgkaveykxbltxzwm --use-api --no-verify-jwt   (JWT OFF: intervals nie ma naszego JWT)
// Wołający = serwer intervals.icu (nie przeglądarka) → CORS zbędny; auth CAŁKOWICIE na guardzie sekretu.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SB_URL      = Deno.env.get('SUPABASE_URL')!;
const SVCKEY      = Deno.env.get('SB_SECRET_KEY') || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;   // rotacja: nowy sb_secret priorytet, legacy fallback (deploy --no-verify-jwt!)
const HOOK_SECRET = Deno.env.get('INTERVALS_WEBHOOK_SECRET')!;   // secret WYGENEROWANY przez intervals → skopiowany do Supabase Secrets. NIGDY w repo.

const J = (s: number, b: unknown) =>
  new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json' } });

// ── mapowanie aktywność intervals → wiersz training_logs ──
// 06.10.2026: B2 wykonane — RUN_ACT/ACT_MAP/typeFromPlan/typeForActivity w ../_shared/typ-aktywnosci.mjs.
import { wierszWydmuszki, wydmuszkaGarmina, zeStravy } from '../_shared/wydmuszka.mjs';   // plan B Garmin (3.11); 627a: tylko Garmin, Strava pominięta
import { oznaczMartwyToken } from '../_shared/intervals-zapytanie.mjs';
//    „Świadomy duplikat" z B1 rozjechał się 27.07 (sync dostał ACT_MAP, webhook nie): przez 10 tygodni
//    każdy nie-bieg z webhooka wpadał jako 'Zastępczy'. secToClock/paceStr/kształt wiersza nadal lokalnie.
import { RUN_ACT, typeForActivity, rawActivityType, strumienieAktywnosci, trenazerAktywnosci } from '../_shared/typ-aktywnosci.mjs';
import { trasyWlaczone, zapiszTrase, naglowekIntervals } from '../_shared/trasa-ksztalt.mjs';
import { isRunType } from '../_shared/reguly-treningow.mjs';
import { domknijPlanyPoImporcie, kluczDnia } from '../_shared/domknij-plan.mjs';
import { rozstrzygnijKolizje, WPIS_NADAL_WOLNY, zbudujWzbogacenie } from '../_shared/kolizja-importu.mjs';   // blizna-541: ta sama reguła co intervals-sync
import { chwilaStartu } from '../_shared/chwila-startu.mjs';
import { sekretWebhookaOk } from '../_shared/sekret-webhooka.mjs';   // 12.11: jedna czysta funkcja, testowana w Node
import "../../../js/zrodlo-zegarka.mjs";   // 627b: źródło i urządzenie przy treningu (warunki intervals 11.2, „Garmin <model>”), globalThis.BM_ZEGAREK
const ZEGAREK = (globalThis as any).BM_ZEGAREK;
function secToClock(sec: number): string {
  sec = Math.round(sec);
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    : `${m}:${String(s).padStart(2, '0')}`;
}
function paceStr(distM: number, sec: number): string | null {
  if (!distM || distM <= 0 || !sec) return null;
  const p = sec / (distM / 1000);
  const t = Math.round(p);   // round TOTAL sekund najpierw → koniec „4:60"
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}
// E2 GŁĘBIA: gap (m/s) → "M:SS"/km. Carry-first + guard v>0.3 jak paceFromV. ŚWIADOMY DUPLIKAT z intervals-sync.
function gapToPace(v: number): string | null {
  if (!v || v <= 0.3) return null;
  const t = Math.round(1000 / v);
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}
function mapActivity(a: any, athlete_id: string, planType: string | null) {
  const distM = a.distance || 0;
  const sec   = a.moving_time || a.elapsed_time || 0;
  const isRun = RUN_ACT.has(String(a.type || ''));
  return {
    athlete_id,
    training_type: typeForActivity(a, planType),
    external_type: rawActivityType(a),   // 06.10: surowy typ z intervals — mapowanie odtwarzalne z bazy
    icu_stream_types: strumienieAktywnosci(a),   // 02.11: pomiar do decyzji o mapkach (latlng = GPS), bez UI
    icu_trainer: trenazerAktywnosci(a),
    distance_km: distM ? Math.round(distM / 10) / 100 : null,       // metry → km, 2 miejsca
    duration: sec ? secToClock(sec) : null,                         // STRING "H:MM:SS" (NIE sekundy)
    pace: isRun ? paceStr(distM, sec) : null,                       // "M:SS"/km, tylko bieg
    heart_rate: a.average_heartrate ? Math.round(a.average_heartrate) : null,
    elevation_gain: a.total_elevation_gain ? Math.round(a.total_elevation_gain) : null,
    calories: a.calories ? Math.round(a.calories) : null,
    comment: a.name || null,
    logged_at: chwilaStartu(a) || a.start_date_local || a.start_date,   // blizna-444: prawdziwa chwila (UTC); do 1.12 szedł tu czas lokalny bez strefy i baza brała go jako UTC (+1 h zimą, +2 h latem)
    source: 'intervals', external_source: 'intervals',             // dziedziczy pominięcie Silnika Momentu + cooldown
    external_id: String(a.id),                                     // klucz idempotencji
    icu_zrodlo: ZEGAREK.zrodlo(a),                                 // 627b: pole source z intervals, migracja 20261282
    icu_urzadzenie: ZEGAREK.urzadzenie(a),                         // 627b: device_name; szczegół podpisuje „Garmin <model>”
    // E2 GŁĘBIA (nazwy potwierdzone dumpem 23.07): brak pola = null.
    icu_load: a.icu_training_load != null ? Math.round(a.icu_training_load) : null,
    cadence: a.average_cadence != null ? Math.round(a.average_cadence) : null,
    gap_pace: gapToPace(a.gap),
    icu_intensity: a.icu_intensity != null ? Math.round(a.icu_intensity) : null,
  };
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return J(405, { ok: false, error: 'method' });

  let body: any = null;
  try { body = await req.json(); } catch { body = null; }

  // ── 1) GUARD SEKRETU — PIERWSZA rzecz, PRZED parsowaniem events / jakimkolwiek zapisem (F4-na-odwrót) ──
  //    Verify JWT jest OFF → to jedyna bramka autoryzacji.
  //    ⚠️ secret = plaintext w body (nie HMAC-nad-treścią): chroni przed losowym ruchem, NIE przed kimś
  //    kto zna sekret. To model webhooków intervals.icu, nie nasz wybór. HTTPS + secret server-side.
  //    Pusty albo nieustawiony sekret po naszej stronie = odmowa, pusty sekret w treści = odmowa (11.11). BEZ wymogu długości (12.11): sekret ustawia
  //    intervals.icu, warunek „≥ 16 znaków” odrzucał wszystkie prawdziwe wywołania przez 53 minuty. Warunek w ../_shared/sekret-webhooka.mjs.
  if (!sekretWebhookaOk(HOOK_SECRET, body)) {
    return J(401, { ok: false, error: 'bad_secret' });            // 401 TYLKO tutaj
  }

  const svc = createClient(SB_URL, SVCKEY);   // default OK dla legacy i sb_secret; NIE dodawać Authorization:'' — łamie legacy (42501)
  const events = Array.isArray(body.events) ? body.events : [];
  let imported = 0, dup = 0, skipped = 0, unmatched = 0, domkniete = 0, wzbogacone = 0, rozlaczone = 0, strava = 0;
  let ostatniAth: string | null = null;   // 3.11: `ath` jest stałą pętli — hak wyprawy niżej czytał ją spoza pętli (ReferenceError przy imported > 0)

  for (const ev of events) {
    // ── 2) FILTR TYPU — tylko ACTIVITY_UPLOADED. Reszta (ACTIVITY_ANALYZED/CALENDAR_*/SPORT_SETTINGS…) pomijana ──
    if (ev?.type !== 'ACTIVITY_UPLOADED') { skipped++; continue; }

    // ── 3) DEMUX athlete_id (ich → nasz), odporny na prefiks ──
    // ⚠️ DO POTWIERDZENIA 1. WEBHOOKIEM: API zwraca 'i583138'; intervals-oauth zapisuje znormalizowane
    //    (startsWith('i')?raw:'i'+raw). NIE wiemy czy webhook przyśle z 'i' czy gołe cyfry → sprawdzamy OBA.
    const rawId = String(ev.athlete_id ?? '');
    if (!rawId) { unmatched++; continue; }
    const withI = rawId.startsWith('i') ? rawId : ('i' + rawId);
    const noI   = rawId.startsWith('i') ? rawId.slice(1) : rawId;
    const cands = [...new Set([rawId, withI, noI])];
    const { data: ath } = await svc.from('athletes')
      .select('id').in('intervals_athlete_id', cands).limit(1).maybeSingle();
    if (!ath) { unmatched++; continue; }                          // niepodłączony/nieznany → GRACEFUL, nie błąd
    /* 627a (warunki API intervals.icu 5.4 i 16.2, RODO): import tylko przy żywym połączeniu, czyli z wierszem poświadczeń. Konto odłączone,
       usunięte (delete_my_account kasuje poświadczenia) albo z martwym tokenem nie dostaje nowych treningów, nawet gdy intervals jeszcze wysyła.
       Błąd odczytu też pomija zdarzenie: sync z profilu dociągnie trening (dedup po external_id). */
    const { data: polaczenie, error: ePol } = await svc.from('intervals_credentials').select('athlete_id').eq('athlete_id', ath.id).maybeSingle();
    if (ePol) console.error('intervals-webhook poswiadczenia', rawId, ePol.code);
    if (!polaczenie) { rozlaczone++; continue; }

    // ── 4) MAPOWANIE — A1: wprost z embedded event.activity (bez calla do API intervals) ──
    let a = ev.activity;
    // A2 (FALLBACK — odkomentuj gdy realny payload pokaże że activity jest za chudy, np. brak moving_time):
    //   const { data: cred } = await svc.from('intervals_credentials')
    //     .select('access_token,api_key').eq('athlete_id', ath.id).maybeSingle();
    //   const authH = naglowekIntervals(cred);   // 627a: nagłówek tylko z _shared/intervals-zapytanie.mjs
    //   const icuAct = a?.id;
    //   const r = await fetch(`https://intervals.icu/api/v1/activity/${icuAct}`, { headers: { Authorization: authH } });
    //   if (r.ok) a = await r.json();
    if (!a || a.id == null) { skipped++; continue; }              // brak aktywności/id → nie ma co zapisać
    if (zeStravy(a)) { strava++; continue; }                      // 627a: Strava przez intervals = zaślepka, a jej danych i tak nie przetwarzamy

    const wydmuszka = wydmuszkaGarmina(a);   // plan B Garmin (3.11): bez dystansu/czasu/obciążenia → log „szczegóły niedostępne”; 627a: tylko Garmin
    // filtr ogryzków (spójny z sync): pomiń mikro-aktywności start/stop — < 60s LUB < 300m
    const _sec = Number(a.moving_time || a.elapsed_time || 0);
    const _m   = Number(a.distance || 0);
    if (!wydmuszka && _sec < 60 && _m < 300) { skipped++; continue; }

    // #6: typ biegu z PLANU tego dnia (pojedynczy select — webhook to jedna aktywność/event).
    const dateKey = String(a.start_date_local || a.start_date || '').slice(0, 10);   // lokalny klucz = trainings.date
    const { data: plan } = await svc.from('trainings')
      .select('type').eq('athlete_id', ath.id).eq('date', dateKey).maybeSingle();
    const row = wydmuszka ? wierszWydmuszki(a, ath.id, typeForActivity(a, plan?.type ?? null), rawActivityType(a)) : mapActivity(a, ath.id, plan?.type ?? null);

    // ── 4b) KOLIZJA Z WPISEM CZŁOWIEKA (blizna-541, 8.12.2026) — reguła w ../_shared/kolizja-importu.mjs, ta sama co w sync.
    //    Do 8.12 webhook jej nie wołał: trening wpisany ręcznie albo z OCR, a potem przysłany z zegarka, wpadał drugi raz.
    //    Jednoznaczne dopasowanie → UPDATE wpisu człowieka TYLKO telemetrią (km, typ, czas, komentarz, samopoczucie zostają),
    //    przy każdej wątpliwości albo błędzie odczytu → zwykły insert jak dotąd. Wydmuszki nigdy nie wzbogacają.
    //    Ponowne doręczenie tego samego eventu: wzbogacony wpis ma już external_source/external_id tej aktywności,
    //    więc reguła go pomija, a insert niżej kończy się 23505 → dup (idempotentnie).
    if (!wydmuszka) {
      const t0 = Date.parse(String((row as any).logged_at || ''));
      if (Number.isFinite(t0)) {
        const dzien = kluczDnia((row as any).logged_at);
        const { data: dnia, error: eDnia } = await svc.from('training_logs')
          .select('id, logged_at, created_at, distance_km, training_type, duration, external_id, external_source, source')
          .eq('athlete_id', ath.id)
          .gte('logged_at', new Date(t0 - 36 * 3600e3).toISOString()).lte('logged_at', new Date(t0 + 36 * 3600e3).toISOString());
        if (!eDnia) {
          const kandydaci = (dnia || []).filter((k: any) => kluczDnia(k.logged_at) === dzien);
          const d = rozstrzygnijKolizje({ distance_km: (row as any).distance_km, isRun: (row as any).pace != null, duration: (row as any).duration, start: (row as any).logged_at }, kandydaci);   // start + created_at: K2, blizna-638
          if (d.akcja === 'wzbogac' && d.cel) {
            const wzb = zbudujWzbogacenie(row as any);
            const { data: zm, error: eW } = await svc.from('training_logs').update(wzb).eq('id', d.cel).eq('athlete_id', ath.id).or(WPIS_NADAL_WOLNY).select('id');
            if (!eW && zm && zm.length === 1) { wzbogacone++; continue; }   // 0 wierszy (wpis zniknął albo w tej samej chwili dostał inny bieg) → insert niżej, import nie ginie
            if (eW && eW.code === '23505') { dup++; continue; }
            console.error('intervals-webhook wzbogacenie', rawId, eW ? eW.message : '0 wierszy');   // nie wyszło → zwykły insert niżej
          }
        }
      }
    }

    // ── 5) IDEMPOTENCJA — insert + catch 23505 (unique training_logs_external_uniq) ──
    // ⚠️ NIE upsert onConflict: indeks jest PARTIAL (WHERE external_source/external_id NOT NULL),
    //    supabase-js nie dopisze predykatu → ON CONFLICT nie znajdzie arbitra. Catch 23505 jest odporny.
    //    Chroni przed: retry po nie-2xx, redelivery ORAZ UPLOADED+ANALYZED dla tego samego activity.
    const { data: wstawiony, error } = await svc.from('training_logs').insert(row as any)
      .select('id,logged_at,training_type,distance_km').single();
    if (error) {
      if (error.code === '23505') { dup++; continue; }           // już zaimportowany → idempotentny sukces
      console.error('intervals-webhook insert fail', rawId, error.message);   // błąd JEDNEGO eventu nie wywala batcha
      skipped++; continue;
    }
    imported++;
    ostatniAth = ath.id;
    /* 06.10.2026 (paczka 2): import DOMYKA plan jak ręczny zapis logu — reguła w
       _shared/domknij-plan.mjs (SSOT: sb.js wybierzPlanDoDomkniecia). Błąd nie psuje importu. */
    try {
      const d = await domknijPlanyPoImporcie(svc, ath.id, wstawiony ? [wstawiony] : []);
      domkniete += d.domkniete;
    } catch (e) { console.error('intervals-webhook domkniecie planu', rawId, (e as Error)?.message); }
    /* TRASY (T2, plan-s2 §1): kształt trasy do tabeli trasy, tylko za flagą TRASY_WLACZONE=1 (domyślnie wyłączone) i tylko przy śladzie GPS.
       Jedno dodatkowe wywołanie intervals na aktywność. Błąd nie psuje importu; poświadczenia nigdy do logu. */
    if (trasyWlaczone(Deno.env.get('TRASY_WLACZONE')) && wstawiony?.id && Array.isArray((row as any).icu_stream_types) && (row as any).icu_stream_types.includes('latlng')) {
      try {
        const { data: cred } = await svc.from('intervals_credentials').select('api_key,access_token').eq('athlete_id', ath.id).maybeSingle();
        const auth = naglowekIntervals(cred);
        if (auth) {
          const t = await zapiszTrase(svc, { logId: wstawiony.id, athleteId: ath.id, activityId: String(a.id), auth, czyBieg: isRunType((row as any).training_type) && (row as any).icu_trainer !== true });
          if (!t.zapisano && t.powod !== 'bez trasy') console.error('intervals-webhook trasa', rawId, t.powod);
          if (t.status === 401) await oznaczMartwyToken(svc, ath.id);   // 627a: martwy token znika z bazy
        }
      } catch (e) { console.error('intervals-webhook trasa', rawId, (e as Error)?.message); }
    }
  }

  // ── 5b) WYPRAWA (komenda Filipa 4.11): nowa aktywność konta wyprawy → odświeżenie śladu (EF sama sprawdza, czy konto jest w trwającej
  //       wyprawie; błąd nie psuje importu; ten sam sekret co cron) ──
  if (imported > 0 && ostatniAth && Deno.env.get('PUSH_HOOK_SECRET')) {
    try {
      await fetch(`${SB_URL}/functions/v1/akcja-wyprawa-slad`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-push-secret': Deno.env.get('PUSH_HOOK_SECRET')! },
        body: JSON.stringify({ rodzaj: 'odswiez', athlete_id: ostatniAth }) });
    } catch (e) { console.error('intervals-webhook wyprawa', (e as Error)?.message); }
  }
  // ── 6) ZAWSZE 200 przy poprawnym secret (miss/skip/dup też) — inaczej intervals retry-uje w kółko ──
  return J(200, { ok: true, imported, dup, skipped, unmatched, domkniete, wzbogacone, rozlaczone, strava });
});
