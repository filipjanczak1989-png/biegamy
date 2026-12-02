// BRIEF TRENERA: dzień briefu i blokada „jeden brief na trenera i dzień” (blizna-470, decyzja Filipa 2.12.2026). Czysta logika: baza wchodzi
// z zewnątrz, więc ten sam kod woła funkcja generate-coach-brief i testy.
//
// Brief generuje się sam przy pierwszym otwarciu panelu danego dnia. Dwa otwarcia naraz (dwie karty, telefon i komputer) nie mogą wywołać
// modelu dwa razy: pierwsze żądanie ZAJMUJE dzień wierszem-znacznikiem (unikalność coach_id + brief_date w tabeli daily_briefs robi z tego
// zamek), drugie dostaje „w toku” albo gotowy brief. Znacznik starszy niż 3 minuty uznajemy za porzucony (funkcja padła) i wolno go przejąć.
// Dzień liczymy w czasie polskim: brief wygenerowany o 0:30 należy do nowego dnia, nie do wczorajszego (wcześniej data szła z UTC).

export const W_TOKU_MS = 180000, MODEL_W_TOKU = 'w_toku';

/** Dzisiejsza data w Polsce jako RRRR-MM-DD. */
export function dzienWarszawa(teraz = new Date()) {
  const cz = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Warsaw', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(teraz);
  const w = (t) => cz.find((x) => x.type === t).value;
  return w('year') + '-' + w('month') + '-' + w('day');
}

export const toZnacznik = (tresc) => !!tresc && typeof tresc === 'object' && tresc.w_toku === true;

/** Próba zajęcia dnia. Wynik: { stan: 'zajety' } (wolno generować) | { stan: 'gotowy', brief, generated_at } | { stan: 'w_toku' } | { stan: 'blad' }. Nie rzuca. */
export async function zajmijBrief(admin, coachId, dzien, teraz = Date.now()) {
  try {
    const iso = new Date(teraz).toISOString();
    const ins = await admin.from('daily_briefs').insert({ coach_id: coachId, brief_date: dzien, content_json: { w_toku: true }, generated_at: iso, model_used: MODEL_W_TOKU, tokens_in: 0, tokens_out: 0 });
    if (!ins.error) return { stan: 'zajety' };
    if (ins.error.code !== '23505') return { stan: 'blad' };
    const s = await admin.from('daily_briefs').select('content_json, generated_at').eq('coach_id', coachId).eq('brief_date', dzien).maybeSingle();
    if (s.error || !s.data) return { stan: 'blad' };
    if (!toZnacznik(s.data.content_json)) return { stan: 'gotowy', brief: s.data.content_json, generated_at: s.data.generated_at };
    if (teraz - Date.parse(s.data.generated_at) < W_TOKU_MS) return { stan: 'w_toku' };
    /* porzucony znacznik: przejmuje go dokładnie jedno żądanie (warunek na starą chwilę; drugie nie trafi w żaden wiersz) */
    const u = await admin.from('daily_briefs').update({ generated_at: iso }).eq('coach_id', coachId).eq('brief_date', dzien).eq('model_used', MODEL_W_TOKU).eq('generated_at', s.data.generated_at).select('brief_date');
    if (u.error) return { stan: 'blad' };
    return Array.isArray(u.data) && u.data.length === 1 ? { stan: 'zajety' } : { stan: 'w_toku' };
  } catch (e) { return { stan: 'blad' }; }
}

/** Zwolnienie dnia po nieudanym generowaniu: kasuje TYLKO znacznik (gotowego briefu nie dotyka). Nie rzuca. */
export async function zwolnijBrief(admin, coachId, dzien) {
  try { await admin.from('daily_briefs').delete().eq('coach_id', coachId).eq('brief_date', dzien).eq('model_used', MODEL_W_TOKU); } catch (e) { /* znacznik wygaśnie sam po 3 minutach */ }
}
