// ZDJĘCIA PRZEPISÓW: część OBRAZOWA (Deno): Gemini Interactions API (generujGemini z okladka-gemini.mjs), skalowanie do 720x480 i jpeg.wasm z drabinką jakości do 60 KB (LIMIT_BAJTOW).
// Część czysta (prompt, ścieżka, orkiestracja) w zdjecie-przepisu-prompt.mjs.
import * as jpeg from "https://deno.land/x/imagescript@1.2.15/utils/wasm/jpeg.js";
import { generujGemini, przeskaluj } from "./okladka-gemini.mjs";
import { dodajZdjecie, SZEROKOSC, WYSOKOSC, LIMIT_BAJTOW } from "./zdjecie-przepisu-prompt.mjs";
export * from "./zdjecie-przepisu-prompt.mjs";

const DRABINKA_JAKOSCI = [74, 68, 62, 56, 50, 44, 38, 32];

export function przygotujJpeg(surowy) {
  if (!surowy || surowy.mime !== "image/jpeg") throw new Error("model zwrócił " + (surowy && surowy.mime || "brak") + ", oczekiwany image/jpeg");
  const { width: W, height: H } = jpeg.decode(surowy.bajty, 0, 0);
  if (Math.abs(W / H - SZEROKOSC / WYSOKOSC) > 0.03) throw new Error(`proporcje ${W}x${H} zamiast 3:2`);
  let o = przeskaluj(surowy, () => [SZEROKOSC, WYSOKOSC]);
  for (const q of DRABINKA_JAKOSCI) {
    if (o.bajty.length <= LIMIT_BAJTOW) return o;
    const d = jpeg.decode(o.bajty, 0, 0);
    const kan = d.buffer.length / (d.width * d.height);
    const rgba = new Uint8Array(d.width * d.height * 4);
    for (let i = 0, j = 0; i < d.width * d.height; i++, j += 4) {
      for (let c = 0; c < 3; c++) rgba[j + c] = d.buffer[i * kan + (kan === 1 ? 0 : c)];
      rgba[j + 3] = 255;
    }
    o = { bajty: jpeg.encode(rgba, d.width, d.height, q), mime: "image/jpeg" };
  }
  if (o.bajty.length > LIMIT_BAJTOW) throw new Error(`plik ${o.bajty.length} B ponad limit ${LIMIT_BAJTOW} B mimo najniższej jakości`);
  return o;
}

/** Zdjęcie dla przepisu zapisanego w bazie; nie rzuca. sb = klient service_role (tu tylko Storage), zapiszSciezke = zapis do recipes z pliku z klientem, klucz = sekret EF (GEMINI_API_KEY). */
export function zdjecieDlaPrzepisu(sb, klucz, przepis, zapiszSciezke, { nadpisz = false, mierz = null } = {}) {
  const przygotuj = mierz ? (o) => { const t0 = performance.now(); try { return przygotujJpeg(o); } finally { mierz(performance.now() - t0); } } : przygotujJpeg;
  return dodajZdjecie({ sb, klucz, przepis, zapiszSciezke, nadpisz, generuj: (prompt) => generujGemini({ klucz, prompt, aspect: "3:2", rozmiar: "1K" }), przygotuj });
}
