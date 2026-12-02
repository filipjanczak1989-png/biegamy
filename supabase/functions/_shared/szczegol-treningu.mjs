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

/* ── blizna-465: ślad do MAPY w szczególe treningu ──
   Tylko dla właściciela treningu i jego trenera (pilnuje tego funkcja Edge). Współrzędne idą z intervals prosto do odpowiedzi: nie zapisujemy ich
   w bazie, w logach ani w pamięci podręcznej. Tu tylko czyste przeliczenie strumienia na krótką listę punktów. */
export const MAPA_PUNKTY_MAKS = 400, MAPA_DZIURA_M = 300, MAPA_PROBEK_MAKS = 1500;
const _mRad = Math.PI / 180;
function _mOdl(a, b) { const x = (b[1] - a[1]) * _mRad * Math.cos(((a[0] + b[0]) / 2) * _mRad), y = (b[0] - a[0]) * _mRad; return Math.sqrt(x * x + y * y) * 6371000; }
function _mDp(pts, eps) {
  if (pts.length < 3) return pts.slice();
  const zostaw = new Uint8Array(pts.length); zostaw[0] = 1; zostaw[pts.length - 1] = 1;
  const k = Math.cos(pts[0][0] * _mRad), stos = [[0, pts.length - 1]];
  const odOdcinka = (q, a, b) => { const ax = a[1] * k, ay = a[0], dx = b[1] * k - ax, dy = b[0] - ay, L = dx * dx + dy * dy, qx = q[1] * k - ax, qy = q[0] - ay; const t = L ? Math.max(0, Math.min(1, (qx * dx + qy * dy) / L)) : 0; return Math.hypot(qx - t * dx, qy - t * dy); };
  while (stos.length) {
    const [a, b] = stos.pop(); let dmax = -1, idx = -1;
    for (let i = a + 1; i < b; i++) { const d = odOdcinka(pts[i], pts[a], pts[b]); if (d > dmax) { dmax = d; idx = i; } }
    if (idx > 0 && dmax > eps) { zostaw[idx] = 1; stos.push([a, idx], [idx, b]); }
  }
  return pts.filter((_, i) => zostaw[i]);
}
/** Strumień latlng z intervals (data = szerokości, data2 = długości; albo data = pary) → odcinki [[szer, dł], …] w stopniach, 5 miejsc po przecinku,
 *  razem najwyżej `maks` punktów. Dziura w śladzie (skok ponad 300 m) dzieli ślad na odcinki. null, gdy nie ma z czego rysować. */
export function sladMapy(strumien, maks = MAPA_PUNKTY_MAKS) {
  if (!strumien || !Array.isArray(strumien.data)) return null;
  const pkt = [], dobry = (a, b) => typeof a === 'number' && typeof b === 'number' && isFinite(a) && isFinite(b) && Math.abs(a) <= 90 && Math.abs(b) <= 180 && !(a === 0 && b === 0);
  if (Array.isArray(strumien.data2)) { for (let i = 0; i < strumien.data.length; i++) if (dobry(strumien.data[i], strumien.data2[i])) pkt.push([strumien.data[i], strumien.data2[i]]); }
  else for (const x of strumien.data) if (Array.isArray(x) && dobry(x[0], x[1])) pkt.push([x[0], x[1]]);
  if (pkt.length < 2) return null;
  /* długi zapis (kilka godzin co sekundę) najpierw rzedniemy równo do 1500 próbek: upraszczanie ma wtedy stały, mały koszt w funkcji Edge */
  if (pkt.length > MAPA_PROBEK_MAKS) { const krok = Math.ceil(pkt.length / MAPA_PROBEK_MAKS), ost = pkt[pkt.length - 1], rz = pkt.filter((_, i) => i % krok === 0); if (rz[rz.length - 1] !== ost) rz.push(ost); pkt.length = 0; for (const q of rz) pkt.push(q); }
  let odc = [], cur = [pkt[0]];
  for (let i = 1; i < pkt.length; i++) { if (_mOdl(pkt[i - 1], pkt[i]) > MAPA_DZIURA_M) { if (cur.length > 1) odc.push(cur); cur = []; } cur.push(pkt[i]); }
  if (cur.length > 1) odc.push(cur);
  if (!odc.length) return null;
  const limit = Math.max(2 * odc.length, Math.floor(Number(maks)) || MAPA_PUNKTY_MAKS);
  let eps = 0.00002, wynik = odc;
  for (let n = 0; n < 40; n++) { wynik = odc.map((s) => _mDp(s, eps)); if (wynik.reduce((a, s) => a + s.length, 0) <= limit) break; eps *= 2; }
  const z5 = (x) => Math.round(x * 1e5) / 1e5;
  return wynik.map((s) => s.map((q) => [z5(q[0]), z5(q[1])]));
}
