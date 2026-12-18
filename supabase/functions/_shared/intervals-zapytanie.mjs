// INTERVALS.ICU: jedno miejsce na zapytania do API (627a, warunki API intervals.icu od 31.12.2026).
// Nagłówek z poświadczeń i limit czasu; 429 z Retry-After (pkt 9.1) zatrzymuje wołającego zamiast kolejnych prób;
// odwołanie tokena przy odłączeniu i usunięciu konta (pkt 5.4 i 16.2, forum: DELETE /api/v1/disconnect-app, zatrzymuje też webhooki);
// 401 = martwy token (intervals nie ma tokenów odświeżania): flaga i powiadomienie jak dotąd, a token znika z bazy.
// Czysta logika; klienta bazy i fetch podaje wołający (funkcje Deno i testy node).

const ICU_API = "https://intervals.icu/api/v1";
const ODWOLANIE_URL = ICU_API + "/disconnect-app";
const LIMIT_MS = 8000;
const CZEKAJ_DOMYSLNIE_S = 900;
const CZEKAJ_MAX_S = 86400;
const MALO_ZAPYTAN = 20;
const POLA_ROZLACZENIA = Object.freeze({
  intervals_athlete_id: null, intervals_connected_at: null, intervals_can_write: false, intervals_can_wellness: false, intervals_token_dead_at: null,
});

/* Stary klucz API (Basic) działa do końca 30.12.2026 (decyzja 5 z 17.12): od 627a nowych kluczy nie przyjmujemy, a od 31.12.2026 00:00 czasu
   warszawskiego (KONIEC_KLUCZY_API, 627b) ta gałąź nie składa już nagłówka, niezależnie od godziny, o której migracja 20261284 skasuje zapisane
   klucze. Samą gałąź usuwa porządek po 31.12. To jedyne miejsce w funkcjach, które składa nagłówek Basic (strażnik: blizna-627a). */
const KONIEC_KLUCZY_API = Date.parse("2026-12-31T00:00:00+01:00");
function naglowekIntervals(cred, teraz = Date.now()) {
  if (cred && cred.access_token) return "Bearer " + cred.access_token;
  if (cred && cred.api_key && teraz < KONIEC_KLUCZY_API) return "Basic " + btoa("API_KEY:" + cred.api_key);
  return null;
}

/** id zawodnika w ścieżce API: przy OAuth zero (właściciel tokena), przy kluczu API numer z athletes.intervals_athlete_id */
function icuWSciezce(cred, intervalsAthleteId) {
  if (cred && cred.access_token) return "0";
  return intervalsAthleteId ? String(intervalsAthleteId) : null;
}

function przezKluczApi(cred) {
  return !!(cred && !cred.access_token && cred.api_key);
}

/** Retry-After: liczba sekund albo data HTTP; brak albo śmieci = 900 s; zawsze od 1 s do doby */
function czekajSekund(wartosc, teraz = Date.now()) {
  const s = String(wartosc ?? "").trim();
  let sek = NaN;
  if (/^\d+$/.test(s)) sek = Number(s);
  else if (s) {
    const t = Date.parse(s);
    if (Number.isFinite(t)) sek = Math.ceil((t - teraz) / 1000);
  }
  if (!Number.isFinite(sek)) return CZEKAJ_DOMYSLNIE_S;
  return Math.min(CZEKAJ_MAX_S, Math.max(1, sek));
}

/** Zapytanie do intervals, nigdy nie rzuca: { status, ok, odpowiedz }; 429 dokłada czekajS; błąd sieci albo limit czasu = status 0 */
async function zapytajIntervals(url, o = {}) {
  const f = o.fetchFn || fetch;
  const naglowki = { ...(o.naglowki || {}) };
  if (o.auth) naglowki.Authorization = o.auth;
  try {
    const r = await f(url, { method: o.method || "GET", headers: naglowki, body: o.body, signal: AbortSignal.timeout(o.limitMs || LIMIT_MS) });
    const w = { status: r.status, ok: r.ok, odpowiedz: r };
    const h = (n) => (r.headers && typeof r.headers.get === "function" ? r.headers.get(n) : null);
    if (r.status === 429) w.czekajS = czekajSekund(h("Retry-After"));
    const zostalo = h("X-RateLimit-Remaining");
    if (zostalo != null && /^\d+$/.test(String(zostalo).trim()) && Number(zostalo) < MALO_ZAPYTAN) console.warn("intervals: zostało mało zapytań w limicie", Number(zostalo));
    return w;
  } catch (e) {
    return { status: 0, ok: false, odpowiedz: null, blad: String((e && e.message) || e).slice(0, 80) };
  }
}

/** Odwołanie tokena OAuth. 401 = token już nieważny, skutek ten sam. Klucza API nie da się odwołać z naszej strony (kasujemy go u siebie). */
async function odwolajToken(cred, o = {}) {
  if (!cred || !cred.access_token) return { odwolany: false, powod: cred && cred.api_key ? "klucz_api" : "brak_tokena" };
  const w = await zapytajIntervals(ODWOLANIE_URL, { method: "DELETE", auth: "Bearer " + cred.access_token, fetchFn: o.fetchFn, limitMs: o.limitMs });
  if (w.ok || w.status === 401) return { odwolany: true, status: w.status };
  return { odwolany: false, powod: w.status === 429 ? "intervals_429" : (w.status ? "intervals_" + w.status : "siec"), status: w.status };
}

/** Odłączenie (profil) i usunięcie konta: odwołanie tokena (best-effort), skasowanie poświadczeń, zerowanie pól intervals_* w athletes,
    skasowanie intervals_status; usunDane = także wellness i kopia szczegółów (intervals_activities). Zaimportowane treningi zostają. */
async function rozlacz(svc, athleteId, cred, o = {}) {
  const odwolanie = await odwolajToken(cred, o);
  const bledy = [];
  const krok = async (nazwa, zapytanie) => {
    try { const { error } = await zapytanie; if (error) bledy.push(nazwa); } catch (_) { bledy.push(nazwa); }
  };
  await krok("poswiadczenia", svc.from("intervals_credentials").delete().eq("athlete_id", athleteId));
  await krok("athletes", svc.from("athletes").update({ ...POLA_ROZLACZENIA }).eq("id", athleteId));
  await krok("status", svc.from("intervals_status").delete().eq("athlete_id", athleteId));
  if (o.usunDane) {
    await krok("wellness", svc.from("wellness").delete().eq("athlete_id", athleteId));
    await krok("szczegoly", svc.from("intervals_activities").delete().eq("athlete_id", athleteId));
  }
  return { odwolanie, bledy };
}

/** 401 = martwy token. Flaga tylko przy pierwszym wykryciu (NULL na teraz) i wtedy powiadomienie zawodnika i trenera; potem poświadczenia
    znikają z bazy, żeby nikt dalej nie pukał martwym tokenem. intervals_athlete_id i flaga zostają: profil pokazuje „Połącz ponownie”. */
async function oznaczMartwyToken(svc, athleteId) {
  try {
    const { data: hit } = await svc.from("athletes")
      .update({ intervals_token_dead_at: new Date().toISOString() })
      .eq("id", athleteId).is("intervals_token_dead_at", null)
      .select("full_name, coach_id");
    if (hit && hit.length) {
      await svc.from("notifications").insert({
        athlete_id: athleteId, from_athlete_id: null, type: "intervals_dead", read: false,
        message: "Połączenie z zegarkiem (intervals.icu) wygasło — połącz ponownie w profilu.",
      });
      const coachUid = hit[0].coach_id;
      if (coachUid) {
        const { data: c } = await svc.from("athletes").select("id").eq("user_id", coachUid).maybeSingle();
        if (c && c.id) {
          await svc.from("notifications").insert({
            athlete_id: c.id, from_athlete_id: athleteId, type: "intervals_dead", read: false,
            message: (hit[0].full_name || "Zawodnik") + " — zegarek (intervals.icu) rozłączony, token wygasł.",
          });
        }
      }
    }
  } catch (_) { /* best-effort: powiadomienie nie może zepsuć odpowiedzi funkcji */ }
  try { await svc.from("intervals_credentials").delete().eq("athlete_id", athleteId); } catch (_) { /* best-effort */ }
}

/** Połączeni starym kluczem API dostają JEDNO powiadomienie z prośbą o ponowne połączenie (klucze przestają działać 31.12.2026).
    Bez duplikatów: najpierw odczyt typu na koncie; błąd odczytu = bez wpisu (następne sprawdzenie spróbuje znowu). Lista powiadomień
    rysuje nieznany typ z samej treści (bez przejścia po dotknięciu), więc treść mówi, gdzie to zrobić. Best-effort. */
const TYP_KLUCZ_API = "intervals_klucz_api";
const TRESC_KLUCZ_API = "Zegarek łączy się z BiegaMy starym kluczem API, który przestanie działać 31.12.2026 (nowe zasady intervals.icu). Połącz go ponownie w profilu, w sekcji Połączenia; treningi z zegarka zostaną.";
async function powiadomOKluczuApi(svc, athleteId) {
  try {
    const { data: jest, error } = await svc.from("notifications").select("id").eq("athlete_id", athleteId).eq("type", TYP_KLUCZ_API).limit(1);
    if (error || !Array.isArray(jest) || jest.length) return false;
    const { error: bladZapisu } = await svc.from("notifications").insert({ athlete_id: athleteId, from_athlete_id: null, type: TYP_KLUCZ_API, read: false, message: TRESC_KLUCZ_API });
    return !bladZapisu;
  } catch (_) { return false; }
}

/** odpowiedź funkcji przy 429: bez kolejnych prób, z czasem przerwy dla klienta */
function bladPrzerwy(czekajS) {
  return { ok: false, error: "intervals_429", czekaj_s: czekajS || CZEKAJ_DOMYSLNIE_S };
}

export {
  ICU_API, ODWOLANIE_URL, LIMIT_MS, CZEKAJ_DOMYSLNIE_S, POLA_ROZLACZENIA, TYP_KLUCZ_API, KONIEC_KLUCZY_API,
  naglowekIntervals, icuWSciezce, przezKluczApi, czekajSekund, zapytajIntervals, odwolajToken, rozlacz, oznaczMartwyToken, bladPrzerwy,
  powiadomOKluczuApi,
};
