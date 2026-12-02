// Pomocnik testów (blizna-472, 2.12.2026): kanał alfa pliku WebP bez bibliotek. RIFF → VP8X + ALPH; ALPH bez kompresji albo z kompresją VP8L
// (strumień bez nagłówka: przekształcenia predyktor / kolor / odjęcie zielonego / paleta, kody prefiksowe, LZ77, pamięć kolorów), potem filtr
// (brak / poziomy / pionowy / gradient). Wartości alfy siedzą w zielonym kanale obrazu VP8L. Sprawdzony na wszystkich ikonach rodzajów
// i stanach Dziś co do piksela z dekoderem libwebp (Pillow). Plik z podkreśleniem: nie jest testem, glob „tests/*.test.js” go pomija.
'use strict';

function kawalki(b) {
  if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WEBP') throw new Error('to nie WebP');
  const wyn = [];
  for (let o = 12; o + 8 <= b.length;) { const n = b.readUInt32LE(o + 4); wyn.push({ tag: b.toString('ascii', o, o + 4), dane: b.subarray(o + 8, o + 8 + n) }); o += 8 + n + (n & 1); }
  return wyn;
}

class Bity {
  constructor(b) { this.b = b; this.p = 0; }
  czytaj(n) { let v = 0; for (let i = 0; i < n; i++) { const x = this.b[this.p >> 3]; if (x === undefined) throw new Error('koniec danych VP8L'); v |= ((x >> (this.p & 7)) & 1) << i; this.p++; } return v >>> 0; }
}

function kod(dl) {
  const nz = []; dl.forEach((l, s) => { if (l) nz.push(s); });
  if (nz.length <= 1) return { jeden: nz.length ? nz[0] : 0 };
  const ile = new Array(16).fill(0), sym = [];
  for (const l of dl) if (l) ile[l]++;
  for (let l = 1; l < 16; l++) dl.forEach((d, s) => { if (d === l) sym.push(s); });
  return { ile, sym };
}
function symbol(k, br) {
  if (k.jeden !== undefined) return k.jeden;
  let c = 0, pierwszy = 0, ind = 0;
  for (let l = 1; l < 16; l++) {
    c |= br.czytaj(1); const n = k.ile[l];
    if (c - n < pierwszy) return k.sym[ind + (c - pierwszy)];
    ind += n; pierwszy = (pierwszy + n) << 1; c <<= 1;
  }
  throw new Error('zły kod prefiksowy');
}
const KOLEJNOSC = [17, 18, 0, 1, 2, 3, 4, 5, 16, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
function czytajKod(br, n) {
  const dl = new Array(n).fill(0);
  if (br.czytaj(1)) {
    const ile = br.czytaj(1) + 1, osiem = br.czytaj(1);
    dl[br.czytaj(osiem ? 8 : 1)] = 1; if (ile === 2) dl[br.czytaj(8)] = 1;
    return kod(dl);
  }
  const cl = new Array(19).fill(0), ileCl = br.czytaj(4) + 4;
  for (let i = 0; i < ileCl; i++) cl[KOLEJNOSC[i]] = br.czytaj(3);
  const kcl = kod(cl);
  let max = n; if (br.czytaj(1)) max = 2 + br.czytaj(2 + 2 * br.czytaj(3));
  let s = 0, pop = 8;
  while (s < n) {
    if (max-- === 0) break;
    const c = symbol(kcl, br);
    if (c < 16) { dl[s++] = c; if (c) pop = c; continue; }
    const [ile, w] = c === 16 ? [3 + br.czytaj(2), pop] : c === 17 ? [3 + br.czytaj(3), 0] : [11 + br.czytaj(7), 0];
    for (let j = 0; j < ile && s < n; j++) dl[s++] = w;
  }
  return kod(dl);
}
const MAPA = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, 2], [2, 0], [1, 2], [-1, 2], [2, 1], [-2, 1], [2, 2], [-2, 2], [0, 3], [3, 0], [1, 3], [-1, 3], [3, 1], [-3, 1], [2, 3], [-2, 3], [3, 2], [-3, 2], [0, 4], [4, 0], [1, 4], [-1, 4], [4, 1], [-4, 1], [3, 3], [-3, 3], [2, 4], [-2, 4], [4, 2], [-4, 2], [0, 5], [3, 4], [-3, 4], [4, 3], [-4, 3], [5, 0], [1, 5], [-1, 5], [5, 1], [-5, 1], [2, 5], [-2, 5], [5, 2], [-5, 2], [4, 4], [-4, 4], [3, 5], [-3, 5], [5, 3], [-5, 3], [0, 6], [6, 0], [1, 6], [-1, 6], [6, 1], [-6, 1], [2, 6], [-2, 6], [6, 2], [-6, 2], [4, 5], [-4, 5], [5, 4], [-5, 4], [3, 6], [-3, 6], [6, 3], [-6, 3], [0, 7], [7, 0], [1, 7], [-1, 7], [5, 5], [-5, 5], [7, 1], [-7, 1], [4, 6], [-4, 6], [6, 4], [-6, 4], [2, 7], [-2, 7], [7, 2], [-7, 2], [3, 7], [-3, 7], [7, 3], [-7, 3], [5, 6], [-5, 6], [6, 5], [-6, 5], [8, 0], [4, 7], [-4, 7], [7, 4], [-7, 4], [8, 1], [8, 2], [6, 6], [-6, 6], [8, 3], [5, 7], [-5, 7], [7, 5], [-7, 5], [8, 4], [6, 7], [-6, 7], [7, 6], [-7, 6], [8, 5], [7, 7], [-7, 7], [8, 6], [8, 7]];
function prefiks(p, br) { if (p < 4) return p + 1; const e = (p - 2) >> 1; return ((2 + (p & 1)) << e) + br.czytaj(e) + 1; }

function obraz(br, w, h, glowny) {
  let cb = 0; if (br.czytaj(1)) { cb = br.czytaj(4); if (cb < 1 || cb > 11) throw new Error('zła pamięć kolorów'); }
  let mb = 0, meta = null, mw = 0, grup = 1;
  if (glowny && br.czytaj(1)) {
    mb = br.czytaj(3) + 2; mw = Math.ceil(w / (1 << mb)); meta = obraz(br, mw, Math.ceil(h / (1 << mb)), false);
    grup = 0; for (const p of meta) grup = Math.max(grup, ((p >>> 8) & 0xffff) + 1);
  }
  const cs = cb ? 1 << cb : 0, grupy = [];
  for (let g = 0; g < grup; g++) grupy.push([czytajKod(br, 280 + cs), czytajKod(br, 256), czytajKod(br, 256), czytajKod(br, 256), czytajKod(br, 40)]);
  const px = new Uint32Array(w * h), pam = cs ? new Uint32Array(cs) : null;
  const doPam = (v) => { if (pam) pam[Math.imul(0x1e35a7bd, v) >>> (32 - cb)] = v; };
  for (let i = 0; i < w * h;) {
    const x = i % w, y = (i / w) | 0;
    const G = meta ? grupy[(meta[(y >> mb) * mw + (x >> mb)] >>> 8) & 0xffff] : grupy[0];
    const s = symbol(G[0], br);
    if (s < 256) { const r = symbol(G[1], br), b = symbol(G[2], br), a = symbol(G[3], br); const v = ((a << 24) | (r << 16) | (s << 8) | b) >>> 0; px[i++] = v; doPam(v); }
    else if (s < 280) {
      const dl = prefiks(s - 256, br), kd = prefiks(symbol(G[4], br), br);
      const d = kd > 120 ? kd - 120 : Math.max(1, MAPA[kd - 1][0] + MAPA[kd - 1][1] * w);
      if (d > i) throw new Error('odległość LZ77 poza obrazem');
      for (let k = 0; k < dl && i < w * h; k++) { const v = px[i - d]; px[i++] = v; doPam(v); }
    } else { if (!pam) throw new Error('kod pamięci bez pamięci'); const v = pam[s - 280]; px[i++] = v; doPam(v); }
  }
  return px;
}

const K = (v, s) => (v >>> s) & 0xff;
const ARGB = (a, r, g, b) => (((a & 0xff) << 24) | ((r & 0xff) << 16) | ((g & 0xff) << 8) | (b & 0xff)) >>> 0;
const dodaj = (p, q) => ARGB(K(p, 24) + K(q, 24), K(p, 16) + K(q, 16), K(p, 8) + K(q, 8), K(p, 0) + K(q, 0));
const sr = (p, q) => ARGB((K(p, 24) + K(q, 24)) >> 1, (K(p, 16) + K(q, 16)) >> 1, (K(p, 8) + K(q, 8)) >> 1, (K(p, 0) + K(q, 0)) >> 1);
const obetnij = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
const S = [24, 16, 8, 0];
const PRED = [
  () => 0xff000000, (L) => L, (L, T) => T, (L, T, TL, TR) => TR, (L, T, TL) => TL,
  (L, T, TL, TR) => sr(sr(L, TR), T), (L, T, TL) => sr(L, TL), (L, T) => sr(L, T), (L, T, TL) => sr(TL, T), (L, T, TL, TR) => sr(T, TR),
  (L, T, TL, TR) => sr(sr(L, TL), sr(T, TR)),
  (L, T, TL) => { let pl = 0, pt = 0; for (const s of S) { const p = K(L, s) + K(T, s) - K(TL, s); pl += Math.abs(p - K(L, s)); pt += Math.abs(p - K(T, s)); } return pl < pt ? L : T; },
  (L, T, TL) => ARGB(...S.map((s) => obetnij(K(L, s) + K(T, s) - K(TL, s)))),
  (L, T, TL) => { const a = sr(L, T); return ARGB(...S.map((s) => obetnij(K(a, s) + Math.trunc((K(a, s) - K(TL, s)) / 2)))); },
  () => 0xff000000, () => 0xff000000,
];
const s8 = (v) => (v << 24) >> 24;
function odwroc(t, px, h) {
  const w = t.xs;
  if (t.t === 0) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; let p;
      if (y === 0) p = x === 0 ? 0xff000000 : px[i - 1];
      else if (x === 0) p = px[i - w];
      else p = PRED[(t.dane[(y >> t.bity) * t.bw + (x >> t.bity)] >>> 8) & 0xf](px[i - 1], px[i - w], px[i - w - 1], px[i - w + 1]);
      px[i] = dodaj(px[i], p);
    }
    return px;
  }
  if (t.t === 1) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, e = t.dane[(y >> t.bity) * t.bw + (x >> t.bity)], v = px[i], g = s8(K(v, 8));
      let r = (K(v, 16) + ((s8(K(e, 0)) * g) >> 5)) & 0xff, b = K(v, 0) + ((s8(K(e, 8)) * g) >> 5);
      b = (b + ((s8(K(e, 16)) * s8(r)) >> 5)) & 0xff;
      px[i] = ARGB(K(v, 24), r, K(v, 8), b);
    }
    return px;
  }
  if (t.t === 2) { for (let i = 0; i < px.length; i++) { const v = px[i], g = K(v, 8); px[i] = ARGB(K(v, 24), K(v, 16) + g, g, K(v, 0) + g); } return px; }
  const pw = Math.ceil(w / (1 << t.wb)), bpp = 8 >> t.wb, m = (1 << bpp) - 1, out = new Uint32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const g = K(px[y * pw + (x >> t.wb)], 8), ind = t.wb ? (g >> ((x & ((1 << t.wb) - 1)) * bpp)) & m : g;
    out[y * w + x] = ind < t.tab.length ? t.tab[ind] : 0;
  }
  return out;
}
function vp8l(dane, w, h) {
  const br = new Bity(dane), tr = []; let xs = w;
  while (br.czytaj(1)) {
    const t = br.czytaj(2);
    if (t === 0 || t === 1) { const bity = br.czytaj(3) + 2, bw = Math.ceil(xs / (1 << bity)); tr.push({ t, bity, bw, xs, dane: obraz(br, bw, Math.ceil(h / (1 << bity)), false) }); }
    else if (t === 2) tr.push({ t, xs });
    else {
      const n = br.czytaj(8) + 1, tab = obraz(br, n, 1, false); for (let i = 1; i < n; i++) tab[i] = dodaj(tab[i], tab[i - 1]);
      const wb = n <= 2 ? 3 : n <= 4 ? 2 : n <= 16 ? 1 : 0; tr.push({ t, tab, wb, xs }); xs = Math.ceil(xs / (1 << wb));
    }
  }
  let px = obraz(br, xs, h, true);
  for (let k = tr.length - 1; k >= 0; k--) px = odwroc(tr[k], px, h);
  return px;
}

/** { w, h, alfa: Uint8Array(w*h), vp8: Buffer (dane koloru) } albo null, gdy plik nie ma kanału alfa (brak VP8X z flagą albo brak ALPH). */
function alfaWebp(b) {
  const ch = kawalki(b), x = ch.find((c) => c.tag === 'VP8X'), al = ch.find((c) => c.tag === 'ALPH'), vp8 = ch.find((c) => c.tag === 'VP8 ');
  if (!x || !(x.dane[0] & 0x10) || !al) return null;
  const w = 1 + x.dane.readUIntLE(4, 3), h = 1 + x.dane.readUIntLE(7, 3), nag = al.dane[0], c = nag & 3, f = (nag >> 2) & 3;
  let a;
  if (c === 0) a = Uint8Array.from(al.dane.subarray(1, 1 + w * h));
  else if (c === 1) { const px = vp8l(al.dane.subarray(1), w, h); a = new Uint8Array(w * h); for (let i = 0; i < a.length; i++) a[i] = K(px[i], 8); }
  else throw new Error('nieznana kompresja alfy ' + c);
  if (a.length !== w * h) throw new Error('za mało danych alfy');
  if (f) for (let y = 0; y < h; y++) for (let x2 = 0; x2 < w; x2++) {
    const i = y * w + x2; let p;
    if (i === 0) p = 0; else if (y === 0) p = a[i - 1]; else if (x2 === 0) p = a[i - w];
    else if (f === 1) p = a[i - 1]; else if (f === 2) p = a[i - w]; else p = obetnij(a[i - 1] + a[i - w] - a[i - w - 1]);
    a[i] = (a[i] + p) & 0xff;
  }
  return { w, h, alfa: a, vp8: vp8 ? vp8.dane : null, filtr: f, kompresja: c };
}

module.exports = { alfaWebp, kawalki };
