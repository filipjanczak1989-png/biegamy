// Czyste funkcje szczegółu treningu z zegarka (intervals-activity-detail) — wspólne dla funkcji Edge i testów (blizna-447).
// Bez sieci, bez bazy, bez Deno: tylko przeliczenia na tablicach strumieni i na gotowej odpowiedzi.

/** Odcinki co 1 km: tempo, średnie tętno, podejście i ZEJŚCIE (suma dodatnich i suma ujemnych różnic wysokości, w metrach, obie nieujemne).
 *  Ostatni niepełny odcinek (ponad 50 m) ma partial:true. Bez strumienia wysokości podejście i zejście to null. */
export function splityKm(time, dist, hr, alt) {
  const out = []; if (!dist || !dist.length) return out;
  const maWys = !!(alt && alt.some((x) => x != null));
  let k = 1, prevT = 0, hrW = 0, hrDt = 0, gora = 0, dol = 0, lastAlt = maWys && alt[0] != null ? alt[0] : null;
  const wys = () => (maWys ? { elev_gain_m: Math.round(gora), elev_loss_m: Math.round(dol) } : { elev_gain_m: null, elev_loss_m: null });
  for (let i = 1; i < dist.length; i++) {
    const dt = time[i] - time[i - 1];
    if (hr && hr[i] != null && dt > 0) { hrW += hr[i] * dt; hrDt += dt; }
    if (maWys && alt[i] != null) { if (lastAlt != null) { const d = alt[i] - lastAlt; if (d > 0) gora += d; else dol -= d; } lastAlt = alt[i]; }
    while (dist[i] >= k * 1000) {
      const d0 = dist[i - 1], d1 = dist[i], t0 = time[i - 1], t1 = time[i];
      const tB = t0 + ((k * 1000 - d0) / ((d1 - d0) || 1)) * (t1 - t0);
      out.push({ km: k, pace_s: Math.round(tB - prevT), hr_avg: hrDt ? Math.round(hrW / hrDt) : null, ...wys() });
      prevT = tB; k++; hrW = 0; hrDt = 0; gora = 0; dol = 0;
    }
  }
  const lastD = dist[dist.length - 1], lastT = time[time.length - 1];
  if (lastD > (k - 1) * 1000 + 50) {
    const partKm = (lastD - (k - 1) * 1000) / 1000;
    out.push({ km: Math.round(lastD / 1000 * 100) / 100, pace_s: partKm > 0 ? Math.round((lastT - prevT) / partKm) : null,
      hr_avg: hrDt ? Math.round(hrW / hrDt) : null, ...wys(), partial: true });
  }
  return out;
}

/** Zapisana odpowiedź sprzed blizny-447: ma odcinki z podejściem, ale bez pola zejścia. Taką wolno odświeżyć tylko właścicielowi i trenerowi. */
export function bezZejsc(p) {
  const s = p && Array.isArray(p.splits) ? p.splits : [];
  return s.length > 0 && !s.some((x) => x && Object.prototype.hasOwnProperty.call(x, 'elev_loss_m'));
}

/** Odpowiedź dla OBCEGO widza (ani właściciel, ani jego trener): zostaje tempo, dystans, czas, wysokość i przewyższenia.
 *  Znika wszystko o ciele: tętno i strefy, obciążenie, kadencja, długość kroku, oddech, temperatura. Kopia; zapis w bazie zostaje pełny.
 *  zTetnem = właściciel sam włączył w profilu „Tętno widoczne” (hr_public): wtedy zostaje tętno, strefy i obciążenie, reszta znika tak samo. */
export function dlaObcego(p, zTetnem = false) {
  if (!p || typeof p !== 'object') return p;
  const c = structuredClone(p);
  const tetno = zTetnem === true;
  c.publiczny = true;
  if (!tetno) { c.has_hr = false; c.hr_zones = null; }
  if (c.series && typeof c.series === 'object') { if (!tetno) c.series.hr = null; c.series.cad = null; c.series.resp = null; c.series.temp = null; }
  if (!tetno && Array.isArray(c.splits)) for (const s of c.splits) { if (s) s.hr_avg = null; }
  if (c.stats && typeof c.stats === 'object') for (const k of ['avg_cadence', 'avg_stride_m', 'avg_temp_c', 'max_temp_c'].concat(tetno ? [] : ['max_hr', 'load', 'intensity'])) c.stats[k] = null;
  return c;
}
