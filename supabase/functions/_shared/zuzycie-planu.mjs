/* Wiersz zużycia tokenów dla generate-training-plan (blizna 604).
   CZYSTA FUNKCJA, bez bazy i bez sieci: zapis do ai_usage_log robi index.ts,
   który sam tworzy klienta serwera (wzór blizny 50 i briefBaza).

   ⚠️ DO WIERSZA WCHODZI TYLKO: kto wywołał, model, liczba tokenów, rodzaj planu.
   Nigdy treść prompta, odpowiedzi, zdań trenera ani danych zawodnika. Ta lista
   pól jest zamknięta: nieznane pola z wejścia są ignorowane, więc nikt nie
   „dołoży" treści przez przypadek. */

export const RODZAJE_PLANU = ['weekly', 'micro', 'meso', 'macro'];

function liczba(v) {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) && n >= 0 && n < 100000000 ? n : 0;
}

/** Zwraca wiersz do ai_usage_log albo null, gdy odpowiedź modelu nie dotarła
    (nie ma czego liczyć). `usage` to pole `usage` z odpowiedzi API Anthropic. */
export function wierszZuzyciaPlanu({ userId, model, rodzaj, usage } = {}) {
  if (!userId || !usage || typeof usage !== 'object') return null;
  const wejscie = liczba(usage.input_tokens) + liczba(usage.cache_read_input_tokens) + liczba(usage.cache_creation_input_tokens);
  return {
    athlete_id: String(userId),
    mode: 'plan',
    cache_hit: false,
    tokens_in: wejscie,
    tokens_out: liczba(usage.output_tokens),
    model: typeof model === 'string' ? model.slice(0, 80) : null,
    rodzaj: RODZAJE_PLANU.includes(rodzaj) ? rodzaj : null,
  };
}
