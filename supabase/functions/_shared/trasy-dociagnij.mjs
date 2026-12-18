// T3: dociągnięcie kształtów tras do treningów zaimportowanych PRZED włączeniem T2 (1.12.2026 16:42). Czysta logika bez Deno i bez sieci
// wprost: baza (svc), pobieranie (fetchFn) i czekanie (czekaj) wchodzą z zewnątrz, więc ten sam kod woła funkcja Edge i testy (blizna-456).
//
// Jedna partia = jedno konto, najwyżej `limit` treningów, od najnowszych. ZASADY (decyzja 1.12.2026):
//   • jedno zapytanie do intervals na sekundę (odstęp między zapytaniami, nie po ostatnim);
//   • odpowiedź 429 (limit) albo 401 (wygasłe połączenie) KOŃCZY partię od razu; wynik mówi, ile odczekać;
//   • wznawialne: bierze tylko treningi bez zapisanego kształtu; kursor `przed` pozwala iść dalej w głąb historii bez ponownego pytania
//     o treningi, które kształtu mieć nie będą (bieżnia, za krótki ślad);
//   • kształt liczy i zapisuje TEN SAM kod co import (zapiszTrase z trasa-ksztalt.mjs), więc T3 nie może dać innego kształtu niż T2;
//   • (blizna-463) trasa zapisana w STARSZEJ wersji kształtu (mniejszy promień ucięcia startu i mety) liczy się jak brak kształtu: jest pytana
//     i zapisywana od nowa. `tylkoStare` ogranicza partię do takich tras (przeliczenie po zmianie promienia, bez ruszania reszty historii).
//     Gdy intervals nie ma już śladu takiej trasy, jej wersja publiczna jest KASOWANA (stary, płytszy kształt nie zostaje widoczny).
import { zapiszTrase, naglowekIntervals, WERSJA } from './trasa-ksztalt.mjs';
import { czekajSekund, oznaczMartwyToken } from './intervals-zapytanie.mjs';

export const LIMIT_DOMYSLNY = 40, LIMIT_MAKS = 60, ODSTEP_MS = 1000, STRONA = 400;
const RE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Limit partii z wejścia: liczba całkowita 1–LIMIT_MAKS, inaczej domyślny. */
export function limitPartii(x) { const n = Math.floor(Number(x)); return Number.isFinite(n) && n >= 1 ? Math.min(n, LIMIT_MAKS) : LIMIT_DOMYSLNY; }

/** Czy wpis ma ślad GPS (pole icu_stream_types z importu: tablica nazw strumieni). */
export function maSlad(w) { return !!w && Array.isArray(w.icu_stream_types) && w.icu_stream_types.includes('latlng'); }

/** Jedna partia dla jednego konta. Nie rzuca. Wynik:
 *  { ok, sprawdzone, zapisane, bez_trasy, bledy: { powód: ile }, zostalo, wiecej, nastepny_przed, stop: null | '429' | '401' | 'brak połączenia', czekaj_s } */
export async function dociagnijTrasy({ svc, athleteId, limit, przed, tylkoStare = false, fetchFn = globalThis.fetch, czekaj = (ms) => new Promise((ok) => setTimeout(ok, ms)), czyBieg = () => false }) {
  const wynik = { ok: false, sprawdzone: 0, zapisane: 0, bez_trasy: 0, bledy: {}, zostalo: 0, wiecej: false, nastepny_przed: null, stop: null, czekaj_s: null };
  if (!svc || !RE_UUID.test(String(athleteId || ''))) return { ...wynik, blad: 'złe konto' };
  const ile = limitPartii(limit);
  let cred, wpisy, gotowe, stare;
  try {
    const c = await svc.from('intervals_credentials').select('api_key,access_token').eq('athlete_id', athleteId).maybeSingle();
    cred = c && !c.error ? c.data : null;
    let q = svc.from('training_logs').select('id,external_id,training_type,icu_trainer,icu_stream_types,logged_at')
      .eq('athlete_id', athleteId).eq('external_source', 'intervals').not('external_id', 'is', null);
    if (typeof przed === 'string' && przed) q = q.lt('logged_at', przed);
    const w = await q.order('logged_at', { ascending: false }).limit(STRONA);
    if (!w || w.error) return { ...wynik, blad: 'odczyt treningów' };
    wpisy = w.data || [];
    const t = await svc.from('trasy').select('log_id,wersja').eq('athlete_id', athleteId).limit(5000);
    if (!t || t.error) return { ...wynik, blad: 'odczyt tras' };
    /* wersja nieznana albo starsza = do przeliczenia (bezpieczna strona: wolimy zapytać drugi raz, niż zostawić płytsze ucięcie) */
    const aktualna = (x) => Number.isFinite(Number(x.wersja)) && x.wersja !== null && Number(x.wersja) >= WERSJA;
    gotowe = new Set((t.data || []).filter(aktualna).map((x) => x.log_id));
    stare = new Set((t.data || []).filter((x) => !aktualna(x)).map((x) => x.log_id));
  } catch (e) { return { ...wynik, blad: 'odczyt bazy' }; }
  const auth = naglowekIntervals(cred);
  if (!auth) return { ...wynik, ok: true, stop: 'brak połączenia' };

  const kandydaci = tylkoStare === true ? wpisy.filter((x) => stare.has(x.id)) : wpisy.filter((x) => (maSlad(x) || stare.has(x.id)) && !gotowe.has(x.id));
  const partia = kandydaci.slice(0, ile);
  wynik.wiecej = wpisy.length >= STRONA;
  let ostatniCzekaj = null;
  /* owijka pobierania: zapamiętuje, ile intervals każe odczekać przy 429 (zapiszTrase oddaje tylko kod odpowiedzi) */
  const pobierz = async (adres, opcje) => { const r = await fetchFn(adres, opcje); try { if (r && r.status === 429 && r.headers && typeof r.headers.get === 'function') ostatniCzekaj = czekajSekund(r.headers.get('Retry-After')); } catch (e) {} return r; };

  for (let i = 0; i < partia.length; i++) {
    const w = partia[i];
    if (i > 0) await czekaj(ODSTEP_MS);
    const r = await zapiszTrase(svc, { logId: w.id, athleteId, activityId: String(w.external_id), auth, czyBieg: czyBieg(w.training_type) && w.icu_trainer !== true, fetchFn: pobierz });
    if (r.powod === 'intervals 429' || r.powod === 'intervals 401') {   // tego treningu NIE liczymy jako sprawdzonego: następna partia zacznie od niego
      wynik.stop = r.powod === 'intervals 429' ? '429' : '401';
      wynik.czekaj_s = wynik.stop === '429' ? (ostatniCzekaj || 900) : null;
      if (wynik.stop === '401') await oznaczMartwyToken(svc, athleteId);   // 627a: martwy token znika z bazy
      break;
    }
    wynik.sprawdzone++; wynik.nastepny_przed = w.logged_at;
    if (r.zapisano) wynik.zapisane++;
    else if (stare.has(w.id) && (r.powod === 'bez trasy' || r.powod === 'intervals 404')) {
      /* śladu już nie ma (usunięty w intervals, zmieniony na bieżnię): starej wersji publicznej nie da się przyciąć od nowa, więc znika */
      let blad = null;
      try { const u = await svc.from('trasy').update({ ksztalt_pub: null, wersja: WERSJA }).eq('log_id', w.id); blad = u && u.error ? (u.error.code || 'błąd') : null; } catch (e) { blad = 'wyjątek'; }
      if (blad) wynik.bledy['wygaszenie ' + blad] = (wynik.bledy['wygaszenie ' + blad] || 0) + 1; else wynik.bez_trasy++;
    }
    else if (r.powod === 'bez trasy') wynik.bez_trasy++;
    else wynik.bledy[r.powod || 'nieznany'] = (wynik.bledy[r.powod || 'nieznany'] || 0) + 1;
  }
  wynik.zostalo = kandydaci.length - wynik.sprawdzone;
  /* strona historii bez niczego do zrobienia, a starsza historia jest: kursor idzie na koniec strony, żeby następna partia sięgnęła głębiej */
  if (!wynik.stop && wynik.zostalo === 0 && wynik.wiecej && wpisy.length) wynik.nastepny_przed = wpisy[wpisy.length - 1].logged_at;
  wynik.ok = true;
  return wynik;
}
