/* Dziennik kosztów modeli: jeden kształt wiersza ai_usage_log dla wszystkich funkcji (blizna 613).
   CZYSTE FUNKCJE, bez bazy i bez sieci: zapis robi index.ts funkcji, który sam tworzy klienta serwera (wzór blizny 50).

   Po co: 15.12.2026 okazało się, że produkcja przyjmowała tylko tryby vision, text i recipe, a zapisy briefu i planu
   odpadały po cichu, bo nikt nie czytał błędu zapisu. Dlatego:
   1. TRYBY to jedyna lista trybów; test pilnuje, że jest taka sama jak ograniczenie w migracji 20261277
      i że każdy tryb zapisywany w kodzie funkcji do niej należy. Nowy tryb = nowa migracja ograniczenia.
   2. opisBleduZuzycia daje jedną linię do console.error: nazwa funkcji i kod błędu, bez treści.
      Klient Supabase NIE rzuca wyjątku przy błędzie zapisu, tylko oddaje pole error: trzeba je przeczytać.

   ⚠️ DO WIERSZA WCHODZI TYLKO: konto, które wywołało (auth.users), tryb, model, liczba tokenów, rodzaj planu.
   Nigdy treść prompta, odpowiedzi ani dane zawodnika. Lista pól jest zamknięta. */

const TRYBY = ['vision', 'text', 'recipe', 'plan', 'coach_brief', 'report', 'czeslaw', 'czeslaw_tester'];
const RODZAJE = ['weekly', 'micro', 'meso', 'macro'];

function liczba(v) {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) && n >= 0 && n < 100000000 ? n : 0;
}

/** Wiersz do ai_usage_log albo null, gdy nie ma kogo albo czego zapisać (brak konta, nieznany tryb).
    Tokeny: `usage` z odpowiedzi API Anthropic (wejście razem z odczytem i zapisem pamięci podręcznej) albo gotowe liczby tokensIn i tokensOut.
    cacheHit = odpowiedź z własnego zapasu bez wywołania modelu: tokeny 0, model pusty. */
function wierszZuzycia({ userId, mode, model, usage, tokensIn, tokensOut, cacheHit, rodzaj } = {}) {
  if (!userId || typeof userId !== 'string' || !TRYBY.includes(mode)) return null;
  const zapas = cacheHit === true;
  const u = usage && typeof usage === 'object' ? usage : null;
  const wejscie = u ? liczba(u.input_tokens) + liczba(u.cache_read_input_tokens) + liczba(u.cache_creation_input_tokens) : liczba(tokensIn);
  const wyjscie = u ? liczba(u.output_tokens) : liczba(tokensOut);
  return {
    athlete_id: userId,
    mode,
    cache_hit: zapas,
    tokens_in: zapas ? 0 : wejscie,
    tokens_out: zapas ? 0 : wyjscie,
    model: !zapas && typeof model === 'string' && model ? model.slice(0, 80) : null,
    rodzaj: RODZAJE.includes(rodzaj) ? rodzaj : null,
  };
}

/** Jedna linia do console.error po nieudanym zapisie kosztu. Tylko nazwa funkcji i kod błędu (albo krótki rodzaj wyjątku), nigdy treść wiersza. */
function opisBleduZuzycia(funkcja, blad) {
  const kod = blad && typeof blad === 'object' ? (blad.code || blad.name || 'bez kodu') : 'bez kodu';
  return '[zuzycie] ' + String(funkcja).slice(0, 60) + ': zapis kosztu nieudany (' + String(kod).slice(0, 40) + ')';
}

export { TRYBY, RODZAJE, wierszZuzycia, opisBleduZuzycia };
