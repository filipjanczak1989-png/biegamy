// MAPKI (b): po udzieleniu zgody dociągamy linie do mapy z ostatnich 30 dni (blizna-469). Zgoda nie sięga wstecz sama: przed nią linii
// nie wolno było zapisać. Czysta logika (baza, pobieranie i czekanie z zewnątrz), wołana przez funkcję trasy-mapa-dociagnij i testy.
//   • tylko konto pytającego, tylko gdy ma profil publiczny i zgodę (baza i tak odrzuci wiersz bez zgody);
//   • tylko biegi ze śladem GPS z ostatnich DNI dni, które nie mają jeszcze linii; najwyżej LIMIT treningów na jedno wywołanie;
//   • jedno zapytanie do intervals na sekundę; 429 albo 401 kończy od razu;
//   • linię liczy i zapisuje TEN SAM kod co import (zapiszTrase), tokenem właściciela.
import { zapiszTrase, naglowekIntervals } from './trasa-ksztalt.mjs';
import { oznaczMartwyToken } from './intervals-zapytanie.mjs';

export const DNI = 30, LIMIT = 40, ODSTEP_MS = 1000;

export async function dociagnijMapy({ svc, athlete, teraz = Date.now(), fetchFn = globalThis.fetch, czekaj = (ms) => new Promise((ok) => setTimeout(ok, ms)), czyBieg = () => false }) {
  const wynik = { ok: false, sprawdzone: 0, zostalo: 0, stop: null };
  if (!svc || !athlete || typeof athlete.id !== 'string') return { ...wynik, error: 'konto' };
  if (athlete.is_public !== true || athlete.trasy_publiczne !== true) return { ...wynik, error: 'bez_zgody' };
  let cred, wpisy, gotowe;
  try {
    const c = await svc.from('intervals_credentials').select('api_key,access_token').eq('athlete_id', athlete.id).maybeSingle();
    cred = c && !c.error ? c.data : null;
    const w = await svc.from('training_logs').select('id,external_id,training_type,icu_trainer,icu_stream_types,logged_at')
      .eq('athlete_id', athlete.id).eq('external_source', 'intervals').not('external_id', 'is', null)
      .gte('logged_at', new Date(teraz - DNI * 864e5).toISOString()).order('logged_at', { ascending: false }).limit(200);
    if (!w || w.error) return { ...wynik, error: 'odczyt' };
    wpisy = w.data || [];
    const t = await svc.from('trasy_mapa').select('log_id').eq('athlete_id', athlete.id).limit(5000);
    if (!t || t.error) return { ...wynik, error: 'odczyt' };
    gotowe = new Set((t.data || []).map((x) => x.log_id));
    /* blizna-479: trening, którego kształt już policzyliśmy i który NIE ma wersji publicznej (za krótki po ucięciu startu i mety), linii do mapy
       też nie dostanie (te same reguły). Nie pytamy o niego intervals przy każdym włączeniu zgody (było: 3 zbędne zapytania na konto Filipa). */
    const k = await svc.from('trasy').select('log_id').eq('athlete_id', athlete.id).is('ksztalt_pub', null).limit(5000);
    if (!k || k.error) return { ...wynik, error: 'odczyt' };
    for (const x of (k.data || [])) gotowe.add(x.log_id);
  } catch (e) { return { ...wynik, error: 'odczyt' }; }
  const auth = naglowekIntervals(cred);
  if (!auth) return { ...wynik, ok: true, stop: 'brak połączenia' };
  const kandydaci = wpisy.filter((x) => Array.isArray(x.icu_stream_types) && x.icu_stream_types.includes('latlng') && x.icu_trainer !== true && czyBieg(x.training_type) && !gotowe.has(x.id));
  const partia = kandydaci.slice(0, LIMIT);
  for (let i = 0; i < partia.length; i++) {
    const w = partia[i];
    if (i > 0) await czekaj(ODSTEP_MS);
    const r = await zapiszTrase(svc, { logId: w.id, athleteId: athlete.id, activityId: String(w.external_id), auth, czyBieg: true, fetchFn });
    if (r.powod === 'intervals 429' || r.powod === 'intervals 401') {
      wynik.stop = r.powod === 'intervals 429' ? '429' : '401';
      if (wynik.stop === '401') await oznaczMartwyToken(svc, athlete.id);   // 627a: martwy token znika z bazy
      break;
    }
    wynik.sprawdzone++;
  }
  wynik.zostalo = kandydaci.length - wynik.sprawdzone;
  wynik.ok = true;
  return wynik;
}
