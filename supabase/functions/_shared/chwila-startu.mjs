// PRAWDZIWA CHWILA STARTU aktywności z intervals (blizna-444, 1.12.2026). Czysta logika, ładują ją intervals-sync, intervals-webhook
// i wydmuszka.mjs oraz testy w Node.
//
// Do 1.12.2026 import zapisywał do training_logs.logged_at pole `start_date_local`: napis BEZ strefy („2026-11-30T15:10:00”), czyli czas
// lokalny zawodnika. Kolumna ma typ ze strefą, a baza bierze napis bez strefy jako UTC, więc każdy trening z zegarka lądował o godzinę
// (zimą) albo dwie (latem) za późno: 5131 wpisów u 39 kont, 104 w złym dniu. Zmierzone 1.12: z 556 szybko zaimportowanych treningów
// 490 „kończyło się po zapisie w bazie”; po cofnięciu o 1 h tylko 1.
//
// Intervals podaje dwa pola: `start_date` (UTC, z końcówką „Z”) i `start_date_local` (lokalny, bez strefy). Bierzemy:
//   1. `start_date` ze strefą — to jest prawdziwa chwila; jeśli różni się od lokalnego o więcej niż 14 h, para jest podejrzana
//      i liczymy z lokalnego;
//   2. inaczej `start_date_local` przeliczone ze strefy aktywności (pole `timezone`, gdy jest i jest poprawne) albo z Europe/Warsaw;
//   3. `start_date` bez strefy traktujemy jako UTC (tak je opisuje intervals).
// Wynik: napis ISO w UTC („…Z”) albo null, gdy nie ma z czego liczyć. Klucz DNIA do planu dalej bierze się z napisu lokalnego
// (trainings.date to data polska) — ta funkcja go nie zastępuje.
export const STREFA_DOMYSLNA = 'Europe/Warsaw';
const ZE_STREFA = /(?:[zZ]|[+-]\d{2}:?\d{2})$/;
const NAIWNY = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?$/;
const MAKS_ROZNICA_MIN = 14 * 60;

function strefaPoprawna(s) {
  if (typeof s !== 'string' || !s.trim()) return null;
  try { new Intl.DateTimeFormat('en-US', { timeZone: s.trim() }); return s.trim(); } catch (e) { return null; }
}

/** Przesunięcie strefy wobec UTC w minutach w danej chwili (Europe/Warsaw zimą: 60, latem: 120). */
export function przesuniecieMin(strefa, chwilaMs) {
  const cz = new Intl.DateTimeFormat('en-CA', { timeZone: strefa, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
    .formatToParts(new Date(chwilaMs)).reduce((o, p) => { o[p.type] = p.value; return o; }, {});
  const jakUtc = Date.UTC(+cz.year, +cz.month - 1, +cz.day, +cz.hour, +cz.minute, +cz.second);
  return Math.round((jakUtc - Math.floor(chwilaMs / 1000) * 1000) / 60000);
}

function naiwnyJakUtc(napis) {
  const m = NAIWNY.exec(String(napis == null ? '' : napis).trim());
  if (!m) return NaN;
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0));
  return +m[2] >= 1 && +m[2] <= 12 && +m[3] >= 1 && +m[3] <= 31 && +m[4] <= 23 && +m[5] <= 59 && +(m[6] || 0) <= 59 ? t : NaN;
}

/** Napis lokalny bez strefy → chwila (ms). Godzina, której w strefie nie ma (zmiana czasu wiosną), liczy się jak przed zmianą;
 *  godzina podwójna (jesienią) to pierwsze wystąpienie. Zły napis → NaN. */
export function lokalnyNaChwile(napis, strefa = STREFA_DOMYSLNA) {
  const jak = naiwnyJakUtc(napis);
  if (!Number.isFinite(jak)) return NaN;
  const p1 = przesuniecieMin(strefa, jak - 60 * 60000 * 3), t1 = jak - p1 * 60000;   // przesunięcie sprzed ewentualnej zmiany czasu
  const p2 = przesuniecieMin(strefa, t1);
  return p2 === p1 ? t1 : (przesuniecieMin(strefa, jak - p2 * 60000) === p2 ? jak - p2 * 60000 : t1);
}

/** Prawdziwa chwila startu aktywności intervals jako ISO w UTC albo null. */
export function chwilaStartu(a, strefa = STREFA_DOMYSLNA) {
  if (!a || typeof a !== 'object') return null;
  const utcNapis = typeof a.start_date === 'string' ? a.start_date.trim() : '';
  const lokNapis = typeof a.start_date_local === 'string' ? a.start_date_local.trim() : '';
  const strefaAkt = strefaPoprawna(a.timezone) || strefaPoprawna(strefa) || STREFA_DOMYSLNA;
  const iso = (ms) => (Number.isFinite(ms) ? new Date(ms).toISOString() : null);
  const zLokalnego = () => (ZE_STREFA.test(lokNapis) ? Date.parse(lokNapis) : lokalnyNaChwile(lokNapis, strefaAkt));
  if (utcNapis && ZE_STREFA.test(utcNapis)) {
    const utc = Date.parse(utcNapis), lokJakUtc = naiwnyJakUtc(lokNapis);
    if (Number.isFinite(utc)) {
      if (Number.isFinite(lokJakUtc) && Math.abs(lokJakUtc - utc) / 60000 > MAKS_ROZNICA_MIN) return iso(zLokalnego()) || iso(utc);
      return iso(utc);
    }
  }
  if (lokNapis) { const t = zLokalnego(); if (Number.isFinite(t)) return iso(t); }
  if (utcNapis) return iso(naiwnyJakUtc(utcNapis));
  return null;
}
