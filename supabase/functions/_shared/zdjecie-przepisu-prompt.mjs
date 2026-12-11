// ZDJĘCIA PRZEPISÓW z biblioteki: część CZYSTA (bez wasm i Deno): prompt, ścieżka, limity i orkiestracja ze wstrzykniętymi zależnościami.
// Część obrazowa (Gemini + jpeg.wasm) w zdjecie-przepisu.mjs; tu ją ładują też testy w Node. Błąd zdjęcia NIGDY nie wychodzi na zewnątrz (przepis zostaje bez zdjęcia).
export const BUCKET = "przepisy-zdjecia-pub";
export const SZEROKOSC = 720;
export const WYSOKOSC = 480;
export const LIMIT_BAJTOW = 60 * 1024;
export const KOSZT_USD = 0.05;
export const RE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export function sciezkaZdjecia(id) {
  const s = String(id || "").toLowerCase();
  if (!RE_UUID.test(s)) throw new Error("zły id przepisu");
  return `biblioteka/${s}.jpg`;
}

const POMIJANE_SKLADNIKI = /^(sól|woda|olej|oliwa|mąka|pieprz|cukier|przyprawy?)(\s|$)/i;

/** Składniki istotne dla wyglądu dania: bez soli, wody, oleju, oliwy, mąki, pieprzu i cukru (model rysowałby surowe produkty), najwyżej 5. */
export function nazwySkladnikow(ingredients, ile = 5) {
  if (!Array.isArray(ingredients)) return [];
  const out = [];
  for (const e of ingredients) {
    const n = typeof e === "string" ? e : e && (e.item || e.name || e.nazwa);
    if (typeof n !== "string" || !n.trim() || POMIJANE_SKLADNIKI.test(n.trim())) continue;
    out.push(n.trim().slice(0, 60));
    if (out.length >= ile) break;
  }
  return out;
}

/** Pierwsze zdanie opisu (do 140 znaków): cecha wyglądu dania, np. „z chrupiącą cebulką”. */
export function cechaZOpisu(opis) {
  const s = String(opis || "").replace(/\s+/g, " ").trim();
  if (!s) return "";
  const zdanie = s.split(/(?<=[.!?])\s/)[0];
  return zdanie.length > 140 ? zdanie.slice(0, 140).replace(/\s+\S*$/, "") : zdanie;
}

export function promptZdjecia(przepis) {
  const tytul = String(przepis && przepis.title || "").trim().slice(0, 120);
  if (!tytul) throw new Error("brak tytułu przepisu");
  const sk = nazwySkladnikow(przepis.ingredients);
  const cecha = cechaZOpisu(przepis.description);
  return [
    `Realistic dark food photography of the dish "${tytul}"${sk.length ? `, visibly containing: ${sk.join(", ")}` : ""}.`,
    cecha ? `Look of the dish (from its description): ${cecha}${/[.!?]$/.test(cecha) ? "" : "."}` : "",
    "Served in a fitting plate or bowl, the whole vessel fully visible and not cut off by the frame, shot from a 45 degree angle, the dish slightly off-centre.",
    "Near-black, almost pure black background, soft single side light from the left, shallow depth of field, a delicate warm orange highlight and reflection on the rim of the dish (brand colour), natural appetising colours, restaurant magazine quality.",
    "Landscape 3:2 composition. Absolutely no text, no letters, no numbers, no people, no hands, no faces, no logos, no packaging with any writing, no watermark.",
  ].filter(Boolean).join(" ");
}


/** Jedno zdjęcie dla jednego przepisu, który JUŻ jest w bazie. Nigdy nie rzuca; zwraca {ok, sciezka?, bajty?, powod?}.
 *  zaleznosci: { generuj(prompt) -> {bajty,mime}|null, przygotuj(obraz) -> {bajty,mime}, sb (klient service_role: tylko Storage), klucz,
 *  zapiszSciezke(id, sciezka) -> {ok, powod?} (update recipes … where zdjecie_sciezka is null: zapis do tabeli robi plik, który sam tworzy klienta, blizna 50) } */
export async function dodajZdjecie({ sb, klucz, przepis, generuj, przygotuj, zapiszSciezke, nadpisz = false }) {
  let wgrane = null;
  try {
    if (!klucz) return { ok: false, powod: "brak klucza Gemini" };
    if (!przepis || !przepis.id) return { ok: false, powod: "przepis nie jest w bazie" };
    if (przepis.zdjecie_sciezka) return { ok: false, powod: "przepis ma już zdjęcie" };
    const sciezka = sciezkaZdjecia(przepis.id);
    const surowy = await generuj(promptZdjecia(przepis));
    if (!surowy || !surowy.bajty) return { ok: false, powod: "model nie zwrócił obrazu" };
    const obraz = przygotuj(surowy);
    if (!obraz || !obraz.bajty || obraz.bajty.length > LIMIT_BAJTOW) return { ok: false, powod: "plik większy niż limit" };
    const { error: eUp } = await sb.storage.from(BUCKET).upload(sciezka, obraz.bajty, { contentType: obraz.mime, cacheControl: "31536000", upsert: Boolean(nadpisz) });
    if (eUp) return { ok: false, powod: "zapis pliku: " + (eUp.message || "storage") };
    wgrane = sciezka;
    const zapis = await zapiszSciezke(przepis.id, sciezka);
    if (!zapis || !zapis.ok) {
      await sb.storage.from(BUCKET).remove([sciezka]).catch(() => {});
      wgrane = null;
      return { ok: false, powod: "zapis ścieżki: " + ((zapis && zapis.powod) || "brak wiersza") };
    }
    return { ok: true, sciezka, bajty: obraz.bajty.length };
  } catch (e) {
    if (wgrane) { try { await sb.storage.from(BUCKET).remove([wgrane]); } catch (_) { /* best effort */ } }
    return { ok: false, powod: String(e && e.message || e).slice(0, 200) };
  }
}
