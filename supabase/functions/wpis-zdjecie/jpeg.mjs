// wpis-zdjecie (E2): sprawdzenie JPEG po bajtach i zdjęcie metadanych bez dekodowania obrazu (bez biblioteki wasm).
// Przechodzi po znacznikach pliku od SOI do EOI; zostawia tylko to, czego potrzebuje dekoder (ramka SOF0–SOF2, tablice DQT i DHT,
// DRI, skany SOS z danymi) oraz krótkie APP0 JFIF bez miniatury. Wycina APP1–APP15 (EXIF z GPS i datą, XMP, ICC, MPF z drugim
// obrazem, Adobe) i COM, odcina wszystko po EOI. Nieznany znacznik, druga ramka, brak SOS albo EOI, ucięty segment = nie JPEG.
const MAKS_PX = 2048;
const DOPUSZCZONE = new Set([0xc4, 0xdb, 0xdd]);
const RAMKI = new Set([0xc0, 0xc1, 0xc2]);

function wycinany(m) {
  return (m >= 0xe1 && m <= 0xef) || m === 0xfe;
}

function jfifBezMiniatury(b, i, dl) {
  return dl <= 16 && dl >= 7 && b[i + 4] === 0x4a && b[i + 5] === 0x46 && b[i + 6] === 0x49 && b[i + 7] === 0x46 && b[i + 8] === 0x00;
}

/** → { ok: true, szer, wys, bajty } albo { ok: false, kod: 'ZLY_PLIK' | 'ZA_DUZE_WYMIARY' } */
function analizujJpeg(wej) {
  const b = wej instanceof Uint8Array ? wej : null;
  const zly = { ok: false, kod: "ZLY_PLIK" };
  if (!b || b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return zly;
  const czesci = [b.subarray(0, 2)];
  let i = 2, szer = 0, wys = 0, ramka = false, skan = false, koniec = false;
  while (i < b.length) {
    if (b[i] !== 0xff) return zly;
    while (i + 1 < b.length && b[i + 1] === 0xff) i++;
    if (i + 1 >= b.length) return zly;
    const m = b[i + 1];
    if (m === 0xd9) { czesci.push(b.subarray(i, i + 2)); koniec = true; break; }
    if (i + 3 >= b.length) return zly;
    const dl = (b[i + 2] << 8) | b[i + 3];
    if (dl < 2 || i + 2 + dl > b.length) return zly;
    const nast = i + 2 + dl;
    if (wycinany(m)) { i = nast; continue; }
    if (m === 0xe0) { if (jfifBezMiniatury(b, i, dl)) czesci.push(b.subarray(i, nast)); i = nast; continue; }
    if (RAMKI.has(m)) {
      if (ramka || dl < 8) return zly;
      wys = (b[i + 5] << 8) | b[i + 6];
      szer = (b[i + 7] << 8) | b[i + 8];
      if (!wys || !szer) return zly;
      ramka = true; czesci.push(b.subarray(i, nast)); i = nast; continue;
    }
    if (DOPUSZCZONE.has(m)) { czesci.push(b.subarray(i, nast)); i = nast; continue; }
    if (m !== 0xda || !ramka) return zly;
    skan = true;
    let j = nast;
    while (j < b.length) {
      if (b[j] !== 0xff) { j++; continue; }
      if (j + 1 >= b.length) return zly;
      const n = b[j + 1];
      if (n === 0x00 || (n >= 0xd0 && n <= 0xd7)) { j += 2; continue; }
      if (n === 0xff) { j++; continue; }
      break;
    }
    if (j >= b.length) return zly;
    czesci.push(b.subarray(i, j));
    i = j;
  }
  if (!koniec || !ramka || !skan) return zly;
  if (szer > MAKS_PX || wys > MAKS_PX) return { ok: false, kod: "ZA_DUZE_WYMIARY" };
  const dlugosc = czesci.reduce((s, c) => s + c.length, 0);
  const bajty = new Uint8Array(dlugosc);
  let o = 0;
  for (const c of czesci) { bajty.set(c, o); o += c.length; }
  return { ok: true, szer, wys, bajty };
}

export { analizujJpeg, MAKS_PX };
