import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { rozstrzygnijKolizje, WPIS_NADAL_WOLNY, zbudujWzbogacenie } from '../_shared/kolizja-importu.mjs';
import { wstawZOdzyskiem } from '../_shared/wstaw-z-odzyskiem.mjs';

const SB_URL = Deno.env.get('SUPABASE_URL')!;
const ANON   = 'sb_publishable_PeK_bJBiBt20Dxm0g5myWg_R1hc3qlY';   // publiczny (== sb.js:32) — literal przetrwa Disable legacy anon
const SVCKEY = Deno.env.get('SB_SECRET_KEY') || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;   // rotacja: nowy sb_secret ma priorytet, legacy fallback do czasu dezaktywacji

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type',
  'Content-Type': 'application/json',
};
const J = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: CORS });

// sekundy -> "H:MM:SS" / "MM:SS" (training_logs.duration to STRING-zegar, nie sekundy!)
function secToClock(sec: number): string {
  sec = Math.round(sec);
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    : `${m}:${String(s).padStart(2, '0')}`;
}
// pace "M:SS"/km (tylko bieg)
function paceStr(distM: number, sec: number): string | null {
  if (!distM || distM <= 0 || !sec) return null;
  const p = sec / (distM / 1000);
  const t = Math.round(p);   // round TOTAL sekund najpierw → koniec „4:60"
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}
// E2 GŁĘBIA: gap (m/s) → "M:SS"/km. Carry-first (round total s najpierw) + guard v>0.3 jak paceFromV
// (activity-detail:35). ŚWIADOMY DUPLIKAT — kształt identyczny w intervals-webhook.
function gapToPace(v: number): string | null {
  if (!v || v <= 0.3) return null;
  const t = Math.round(1000 / v);
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}
// 06.10.2026: RUN_ACT / ACT_MAP / typeFromPlan / typeForActivity wyniesione do
// ../_shared/typ-aktywnosci.mjs (do tego dnia „świadomy duplikat" z intervals-webhook,
// rozjechany od 27.07 — webhook nie dostał ACT_MAP). Bramka: tools/bramka-reguly.js część D.
import { RUN_ACT, typeForActivity, rawActivityType, strumienieAktywnosci, trenazerAktywnosci } from '../_shared/typ-aktywnosci.mjs';
import { domknijPlanyPoImporcie, kluczDnia } from '../_shared/domknij-plan.mjs';
import { chwilaStartu } from '../_shared/chwila-startu.mjs';
import { trasyWlaczone, zapiszTrase } from '../_shared/trasa-ksztalt.mjs';
import { isRunType } from '../_shared/reguly-treningow.mjs';
const TRASY_NA_SYNC = 20;
import { oknoSyncu } from '../_shared/okno-syncu.mjs';
import { czyWydmuszka, wierszWydmuszki, wydmuszkaGarmina, zeStravy } from '../_shared/wydmuszka.mjs';
import { ICU_API, naglowekIntervals, icuWSciezce, zapytajIntervals, oznaczMartwyToken, bladPrzerwy } from '../_shared/intervals-zapytanie.mjs';
import "../../../js/zrodlo-zegarka.mjs";   // 627b: źródło i urządzenie przy treningu (warunki intervals 11.2, „Garmin <model>”), globalThis.BM_ZEGAREK
const ZEGAREK = (globalThis as any).BM_ZEGAREK;
/* plan B Garmin (3.11): aktywność Garmina bez dystansu/czasu = log „szczegóły niedostępne”, nie ogryzek; 627a: tylko Garmin, Strava pominięta.
   3.11: 90 dni albo pełna historia, jedno miejsce (blizna-121, luka 30 dni → komplet).
   627a: 401 = martwy token przez oznaczMartwyToken (flaga, powiadomienia i skasowanie poświadczeń), 429 = przerwa bez kolejnych prób. */

// E3 (#15): po UDANYM pullu token żyje → wyczyść flagę martwego tokena (jeśli wisiała,
// np. po re-connect / fałszywym alarmie). WHERE NOT NULL = zero-op w normalnym przypadku.
async function clearIntervalsDead(svc: any, athleteId: string) {
  try { await svc.from('athletes').update({ intervals_token_dead_at: null }).eq('id', athleteId).not('intervals_token_dead_at', 'is', null); } catch (_) { /* best-effort */ }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    const { athlete_id, api_key, full } = await req.json();
    if (!athlete_id) return J(400, { ok: false, error: 'no_athlete_id' });

    // --- auth: tylko właściciel tego athlete_id ---
    const jwt = (req.headers.get('Authorization') || '').replace('Bearer ', '');
    const u = createClient(SB_URL, ANON, { global: { headers: { Authorization: `Bearer ${jwt}` } } });
    const { data: { user } } = await u.auth.getUser();
    if (!user) return J(401, { ok: false, error: 'unauthorized' });

    const svc = createClient(SB_URL, SVCKEY);   // default OK dla legacy i sb_secret; NIE dodawać Authorization:'' — łamie legacy (42501)
    const { data: ath } = await svc.from('athletes')
      .select('id, user_id, intervals_athlete_id').eq('id', athlete_id).maybeSingle();
    if (!ath || ath.user_id !== user.id) return J(403, { ok: false, error: 'forbidden' });

    /* 627a (warunki API intervals.icu, pkt 3.1, od 31.12.2026 tylko OAuth): nowych kluczy API nie przyjmujemy. Kto ma zapisany klucz,
       synchronizuje się nim do 31.12 (nagłówek Basic tylko w _shared/intervals-zapytanie.mjs) i widzi prośbę o połączenie przez OAuth. */
    if (api_key) return J(200, { ok: false, error: 'klucz_api_wylaczony' });

    // --- AUTH-MODE: OAuth → Bearer i zawodnik '0' (właściciel tokena); stary klucz → Basic i numer z athletes ---
    const { data: cred } = await svc.from('intervals_credentials')
      .select('api_key,access_token').eq('athlete_id', athlete_id).maybeSingle();
    if (!cred) return J(200, { ok: false, error: 'not_connected' });
    const authH = naglowekIntervals(cred);
    if (!authH) return J(200, { ok: false, error: 'no_key' });
    const icuAth = icuWSciezce(cred, ath.intervals_athlete_id);
    if (!icuAth) return J(200, { ok: false, error: 'not_connected' });

    // --- SYNC: 90 dni (zwykly) lub CALA HISTORIA (full=true, np. przy pierwszym polaczeniu/onboardingu) ---
    const { oldest, newest } = oknoSyncu(full === true);   /* 90 dni zwykle; full = do 8 lat wstecz (praktyczny limit historii biegowej) */
    const ar = await zapytajIntervals(`${ICU_API}/athlete/${icuAth}/activities?oldest=${oldest}&newest=${newest}`,
      { auth: authH, limitMs: full === true ? 60000 : 20000 });
    if (ar.status === 429) return J(200, bladPrzerwy(ar.czekajS));
    if (ar.status === 401) { await oznaczMartwyToken(svc, athlete_id); return J(200, { ok: false, error: 'intervals_api_401' }); }
    if (!ar.ok) return J(200, { ok: false, error: 'intervals_api_' + ar.status });
    await clearIntervalsDead(svc, athlete_id);   // E3: pull się udał → token żyje → skasuj flagę jeśli wisiała
    const acts = await ar.odpowiedz.json();
    const stravaPominiete = (Array.isArray(acts) ? acts : []).filter((a: any) => zeStravy(a)).length;

    // --- dedup: pomiń już zaimportowane ---
    const { data: have } = await svc.from('training_logs')
      .select('external_id').eq('athlete_id', athlete_id).eq('external_source', 'intervals');
    const seen = new Set((have || []).map((r: { external_id: string }) => r.external_id));

    // #6: plany na okno 90 dni — JEDNO zapytanie, mapa po dacie (typ biegu z planu, nie z aktywności).
    const { data: plans } = await svc.from('trainings')
      .select('date, type').eq('athlete_id', athlete_id).gte('date', oldest).lte('date', newest);
    const planByDate = new Map((plans || []).map((p: { date: string; type: string }) => [p.date, p.type]));

    /* KOLIZJA Z WPISEM RECZNYM — regula w ../_shared/kolizja-importu.mjs.
       Do 18.08.2026 dedup patrzyl WYLACZNIE na wczesniejsze importy (external_id)
       i o pracy czlowieka nie wiedzial nic: kto prowadzil dzienniczek recznie,
       dostawal po podlaczeniu zegarka komplet duplikatow. Zmierzone: piec osob
       ma dni z obydwoma zrodlami, jedna z nich 62 dni od kwietnia. */
    const { data: reczne } = await svc.from('training_logs')
      .select('id, logged_at, created_at, distance_km, training_type, duration, external_id, external_source, source')   // created_at: K2, blizna-638
      .eq('athlete_id', athlete_id)
      .gte('logged_at', oldest).lte('logged_at', newest + 'T23:59:59');
    const recznePoDacie = new Map<string, any[]>();
    for (const r of (reczne || [])) {
      const k = kluczDnia(r.logged_at);   // blizna-444: doba warszawska (z bazy wraca chwila w UTC), jak w domykaniu planu
      if (!recznePoDacie.has(k)) recznePoDacie.set(k, []);
      recznePoDacie.get(k)!.push(r);
    }

    /* WYDMUSZKI (plan B Garmin, 3.11): aktywność bez dystansu, czasu i obciążenia (intervals bez dostępu do danych Garmina) → wiersz
       „wykonany, szczegóły niedostępne” bez km (nie liczy się do akcji/odznak), plan tego dnia domyka się jak zwykle. Do 3.11 wpadała
       w filtr ogryzków i znikała bez śladu. Istniejących logów nie dotyka (dedup wyżej). */
    const wydmuszki = (Array.isArray(acts) ? acts : [])
      .filter((a: any) => !seen.has(String(a.id)) && wydmuszkaGarmina(a))
      .map((a: any) => { const dateKey = String(a.start_date_local || a.start_date || '').slice(0, 10); return wierszWydmuszki(a, athlete_id, typeForActivity(a, planByDate.get(dateKey) ?? null), rawActivityType(a)); });
    // ⚠️⚠️ NAZWY PÓL = ZAŁOŻENIA — potwierdzić realnym curlem (klasa signed_at) ⚠️⚠️
    const rows = (Array.isArray(acts) ? acts : [])
      .filter((a: any) => !seen.has(String(a.id)) && !czyWydmuszka(a) && !zeStravy(a))
      .filter((a: any) => {                                    // filtr ogryzków start/stop: odrzuć < 60s LUB < 300m
        const sec = Number(a.moving_time || a.elapsed_time || 0);
        const m   = Number(a.distance || 0);
        return !(sec < 60 && m < 300);
      })
      .map((a: any) => {
        const distM = a.distance || 0;
        const sec = a.moving_time || a.elapsed_time || 0;
        const isRun = RUN_ACT.has(String(a.type || ''));
        const dateKey = String(a.start_date_local || a.start_date || '').slice(0, 10);   // lokalny klucz daty = trainings.date
        return {
          athlete_id,
          training_type: typeForActivity(a, planByDate.get(dateKey) ?? null),
          external_type: rawActivityType(a),   // 06.10: surowy typ z intervals — mapowanie odtwarzalne z bazy
          icu_stream_types: strumienieAktywnosci(a),   // 02.11: pomiar do decyzji o mapkach (latlng = GPS), bez UI
          icu_trainer: trenazerAktywnosci(a),

          distance_km: distM ? Math.round(distM / 10) / 100 : null,
          duration: sec ? secToClock(sec) : null,
          pace: isRun ? paceStr(distM, sec) : null,
          heart_rate: a.average_heartrate ? Math.round(a.average_heartrate) : null,
          elevation_gain: a.total_elevation_gain ? Math.round(a.total_elevation_gain) : null,
          calories: a.calories ? Math.round(a.calories) : null,
          comment: a.name || null,
          logged_at: chwilaStartu(a) || a.start_date_local || a.start_date,   // blizna-444: prawdziwa chwila (UTC); do 1.12 szedł tu czas lokalny bez strefy i baza brała go jako UTC (+1 h zimą, +2 h latem)
          source: 'intervals',
          external_source: 'intervals',
          external_id: String(a.id),
          icu_zrodlo: ZEGAREK.zrodlo(a),           // 627b: pole source z intervals (GARMIN_CONNECT, COROS, …), migracja 20261282
          icu_urzadzenie: ZEGAREK.urzadzenie(a),   // 627b: device_name; szczegół treningu podpisuje „Garmin <model>”
          // E2 GŁĘBIA (nazwy potwierdzone dumpem 23.07): brak pola = null (bez wydmuszek).
          icu_load: a.icu_training_load != null ? Math.round(a.icu_training_load) : null,
          cadence: a.average_cadence != null ? Math.round(a.average_cadence) : null,
          gap_pace: gapToPace(a.gap),
          icu_intensity: a.icu_intensity != null ? Math.round(a.icu_intensity) : null,
        };
      });

    /* ROZDZIAL SCIEZEK: co jest nowe -> INSERT, co koliduje jednoznacznie
       z wpisem recznym -> UPDATE tamtego wiersza. Przy watpliwosci INSERT,
       bo duplikat jest widoczny, a bledne scalenie nie jest. */
    const doWstawienia: any[] = [];
    const doWzbogacenia: { cel: string; dane: any; wiersz: any }[] = [];
    const zajeteCele = new Set<string>();
    /* Od najpóźniejszego startu (blizna-640): ostatni bieg dnia mógł opisać tylko wpis zapisany po nim, więc wcześniejszym zostają pozostałe wpisy. */
    for (const r of [...rows].sort((a, b) => String(b.logged_at).localeCompare(String(a.logged_at)))) {
      if (seen.has(r.external_id)) continue;   // K2-B: ta sama aktywność drugi raz w jednej odpowiedzi; bez tego jedna wzbogacała wpis, a druga stawała obok
      seen.add(r.external_id);
      const dateKey = kluczDnia(r.logged_at);   // blizna-444: wiersz ma już chwilę w UTC, dzień liczymy po polsku
      const kandydaci = (recznePoDacie.get(dateKey) || [])
        .filter((k: any) => !zajeteCele.has(k.id));
      const d = rozstrzygnijKolizje(
        { distance_km: r.distance_km, isRun: r.pace != null, duration: r.duration, start: r.logged_at },   // blizna-541: czas potwierdza, że to ten sam trening; 638: start odróżnia drugi
        kandydaci);
      const cel = d && d.akcja === 'wzbogac' ? String(d.cel || '') : '';
      if (cel) {
        zajeteCele.add(cel);                      // jeden wpis reczny wchlania JEDNA aktywnosc
        doWzbogacenia.push({ cel, dane: zbudujWzbogacenie(r), wiersz: r });
      } else {
        doWstawienia.push(r);
      }
    }

    for (const w of wydmuszki) doWstawienia.push(w);   // wydmuszki nigdy nie wzbogacają wpisu ręcznego — zawsze osobny wiersz
    let synced = 0, wzbogacone = 0, trasy = 0;
    /* Wzbogacenia przed wstawianiem (blizna-638): kto w tej samej chwili czyta ten dzień, ma zobaczyć wpis już zajęty, a nie wolny wpis obok cudzego biegu.
       Wpis dostaje ten, kto zastał go wolnym. Spóźniony bieg (0 wierszy) albo błąd zapisu = zwykłe wstawienie niżej, bieg nie ginie. 23505 = ten bieg już jest w bazie. */
    for (const w of doWzbogacenia) {
      const { data: zm, error } = await svc.from('training_logs').update(w.dane).eq('id', w.cel).or(WPIS_NADAL_WOLNY).select('id');
      if (!error && zm && zm.length === 1) wzbogacone++;
      else if (!error || error.code !== '23505') doWstawienia.push(w.wiersz);
    }
    let pominiete: { external_id: string; data: string; powod: string; powodCzytelny: string }[] = [];
    let domkniete = 0;   // plany domknięte logami z tej paczki (06.10)
    if (doWstawienia.length) {
      /* ⚠️ JEDEN ZLY WIERSZ ZABIJAL CALY IMPORT. Do 19.08.2026 bylo tu
         `if (error) return J(200,{ok:false})` — pojedyncza aktywnosc lamiaca
         constraint kasowala synchronizacje WSZYSTKICH pozostalych, a czlowiek
         dostawal `ok:false` bez wskazania winnej. Wzorzec byl niespojny z petla
         wzbogacania NIZEJ, ktora swiadomie nie przerywa.
         Strategia i pomiary — patrz `_shared/wstaw-z-odzyskiem.mjs`.
         ⚠️ RATE LIMIT INTERVALS NIE JEST TU CZYNNIKIEM: API intervals.icu wolamy
         RAZ, po liste aktywnosci (ok. linii 150). Odzysk dotyka wylacznie Supabase. */
      const w = await wstawZOdzyskiem(svc, 'training_logs', doWstawienia);
      synced = w.wstawione;
      /* Bieg, który w tej samej chwili zapisał drugi kanał, to nie pominięcie ani awaria: jest w dzienniku. Do 24.12 cała synchronizacja kończyła się wtedy błędem. */
      pominiete = w.pominiete.filter((p) => !/training_logs_external_uniq/.test(p.powod));
      /* Nie przeszlo NIC = awaria systemowa, nie „import z pominieciami".
         Oddajemy PIERWOTNY blad batcha — inaczej „zsynchronizowano 0 z 452"
         wygladaloby na spokojny wynik. */
      if (!w.ok && pominiete.length) return J(200, { ok: false, error: w.bladBatcha, pominietych: pominiete.length });
      /* 06.10.2026 (paczka 2): import DOMYKA plan jak ręczny zapis logu. Do tego dnia sync
         nie dotykał trainings — plan zostawał `planned` mimo wykonania (główne źródło 293
         wiszących planów z logiem tego samego dnia). Reguła i pomiary: _shared/domknij-plan.mjs.
         Potrzebujemy id wstawionych wierszy, a wstawZOdzyskiem ich nie zwraca — jedno
         zapytanie po external_id tej paczki. Błąd tu NIE przerywa syncu. */
      try {
        const pominieteId = new Set(pominiete.map((p) => p.external_id));
        const wstawioneExt = doWstawienia.map((r: any) => r.external_id).filter((x: string) => !pominieteId.has(x));
        if (wstawioneExt.length) {
          const { data: swieze } = await svc.from('training_logs')
            .select('id,logged_at,training_type,distance_km')
            .eq('athlete_id', athlete_id).eq('external_source', 'intervals')
            .in('external_id', wstawioneExt);
          const d = await domknijPlanyPoImporcie(svc, athlete_id, swieze || []);
          domkniete = d.domkniete;
        }
      } catch (e) { console.error('intervals-sync domkniecie planow', (e as Error)?.message); }
      /* TRASY (T2, plan-s2 §1): kształty dla świeżo wstawionych wpisów ze śladem GPS, tylko za flagą TRASY_WLACZONE=1 (domyślnie wyłączone).
         Najnowsze najpierw, najwyżej TRASY_NA_SYNC na wywołanie (pełna historia nie zasypie intervals); starsze dojdą z uzupełnieniem (T3).
         Jedno wywołanie intervals na aktywność. Błąd nie przerywa syncu. */
      if (trasyWlaczone(Deno.env.get('TRASY_WLACZONE'))) {
        try {
          const pominieteT = new Set(pominiete.map((p) => p.external_id));
          const zeSladem = doWstawienia
            .filter((r: any) => !pominieteT.has(r.external_id) && Array.isArray(r.icu_stream_types) && r.icu_stream_types.includes('latlng'))
            .sort((p: any, q: any) => String(q.logged_at).localeCompare(String(p.logged_at))).slice(0, TRASY_NA_SYNC);
          if (zeSladem.length) {
            const { data: wpisy } = await svc.from('training_logs').select('id,external_id,training_type,icu_trainer')
              .eq('athlete_id', athlete_id).eq('external_source', 'intervals').in('external_id', zeSladem.map((r: any) => r.external_id));
            for (const w of (wpisy || [])) {
              const t = await zapiszTrase(svc, { logId: w.id, athleteId: athlete_id, activityId: String(w.external_id), auth: authH, czyBieg: isRunType(w.training_type) && w.icu_trainer !== true });
              if (t.zapisano) trasy++; else if (t.powod !== 'bez trasy') console.error('intervals-sync trasa', t.powod);
              if (t.status === 429) break;   // 627a: intervals prosi o przerwę, reszta tras dojdzie z dociąganiem (T3)
              if (t.status === 401) { await oznaczMartwyToken(svc, athlete_id); break; }
            }
          }
        } catch (e) { console.error('intervals-sync trasy', (e as Error)?.message); }
      }
    }
    /* ═ E3-K3 WELLNESS: rura HRV/RHR/sen/gotowość (nazwy potwierdzone dumpem 23.07).
       Gate: intervals_can_wellness (flaga z probe'a K1b). 403 mimo flagi = cofnieta
       zgoda -> samonaprawa flagi. Bledy wellness NIGDY nie psuja syncu aktywnosci. ═ */
    let wellnessSynced = 0;
    try {
      const { data: athW } = await svc.from('athletes')
        .select('intervals_can_wellness').eq('id', athlete_id).maybeSingle();
      if (athW?.intervals_can_wellness === true) {
        const wOld = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
        const wNew = new Date().toISOString().slice(0, 10);
        const wr = await zapytajIntervals(`${ICU_API}/athlete/${icuAth}/wellness?oldest=${wOld}&newest=${wNew}`, { auth: authH });
        if (wr.status === 403) {
          await svc.from('athletes').update({ intervals_can_wellness: false }).eq('id', athlete_id);
        } else if (wr.ok) {
          const wdays = await wr.odpowiedz.json();
          /* 627a (decyzja Filipa 17.12, minimalizacja danych o zdrowiu): tylko cztery pola, których używamy (tętno spoczynkowe, HRV, sen,
             gotowość). Waga, ocena snu, VO2max i SpO2 nie są już zapisywane; zapisane wcześniej czyści migracja w 627b. */
          const wrows = (Array.isArray(wdays) ? wdays : [])
            .filter((d: any) => d && d.id)
            .map((d: any) => ({
              athlete_id,
              date: String(d.id).slice(0, 10),   /* wellness.id = data YYYY-MM-DD (dump) */
              resting_hr: d.restingHR != null ? Math.round(d.restingHR) : null,
              hrv: d.hrv != null ? Math.round(d.hrv) : null,
              sleep_secs: d.sleepSecs != null ? Math.round(d.sleepSecs) : null,
              readiness: d.readiness != null ? Math.round(d.readiness) : null,        /* WELLNESS-2 */
              updated_at: new Date().toISOString(),
            }))
            .filter((r: any) => r.resting_hr != null || r.hrv != null || r.sleep_secs != null || r.readiness != null);
          if (wrows.length) {
            const { error: wErr } = await svc.from('wellness')
              .upsert(wrows, { onConflict: 'athlete_id,date' });
            if (!wErr) wellnessSynced = wrows.length;
          }
        }
      }
    } catch (_) { /* wellness best-effort */ }
    /* `pominiete` NIESIE POWOD, nie tylko liczbe — bez tego czlowiek wie, ze cos
       odpadlo, i nie ma jak sie dowiedziec co. Klient sklada z tego zdanie
       „zaimportowano 438 z 440, 2 pominiete". */
    return J(200, {
      ok: true, synced, wzbogacone, wellness: wellnessSynced, wydmuszki: wydmuszki.length,
      strava: stravaPominiete,             // 627a: aktywności ze Stravy pominięte (intervals oddaje przez API tylko zaślepkę)
      domkniete,                           // 06.10: plany oznaczone done przez ten import
      trasy,                               // T2: zapisane kształty tras (0, gdy TRASY_WLACZONE wyłączone)
      pominietych: pominiete.length,
      pominiete: pominiete.slice(0, 20),   // cap na odpowiedz; licznik zostaje pelny
    });
  } catch (e) {
    return J(500, { ok: false, error: (e as Error).message });
  }
});