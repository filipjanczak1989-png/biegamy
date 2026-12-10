// ZDJĘCIA PRZEPISÓW z biblioteki: część CZYSTA (bez wasm i Deno): prompt, ścieżka, limity i orkiestracja ze wstrzykniętymi zależnościami.
// Część obrazowa (Gemini + jpeg.wasm) w zdjecie-przepisu.mjs; tu ją ładują też testy w Node. Błąd zdjęcia NIGDY nie wychodzi na zewnątrz (przepis zostaje bez zdjęcia).
export const BUCKET = "przepisy-zdjecia-pub";
export const SZEROKOSC = 720;
export const WYSOKOSC = 480;
export const LIMIT_BAJTOW = 45 * 1024;
export const KOSZT_USD = 0.05;
export const RE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export function sciezkaZdjecia(id) {
  const s = String(id || "").toLowerCase();
  if (!RE_UUID.test(s)) throw new Error("zły id przepisu");
  return `biblioteka/${s}.jpg`;
}

function nazwySkladnikow(ingredients, ile = 8) {
  if (!Array.isArray(ingredients)) return [];
  const out = [];
  for (const e of ingredients) {
    const n = typeof e === "string" ? e : e && (e.item || e.name || e.nazwa);
    if (typeof n === "string" && n.trim()) out.push(n.trim().slice(0, 60));
    if (out.length >= ile) break;
  }
  return out;
}

export function promptZdjecia(przepis) {
  const tytul = String(przepis && przepis.title || "").trim().slice(0, 120);
  if (!tytul) throw new Error("brak tytułu przepisu");
  const sk = nazwySkladnikow(przepis.ingredients);
  return [
    `Realistic food photograph of the dish "${tytul}"${sk.length ? ` made of: ${sk.join(", ")}` : ""}.`,
    "One plated portion on a simple matte dark ceramic plate, shot from directly above or from a 45 degree angle.",
    "Dark moody background in near-black charcoal with a faint deep violet tint, soft warm side light, shallow depth of field, natural appetising colours, restaurant magazine quality.",
    "Landscape 3:2 composition with the dish slightly off-centre. Absolutely no text, no letters, no numbers, no people, no hands, no faces, no logos, no packaging, no watermark.",
  ].join(" ");
}

/** Jedno zdjęcie dla jednego przepisu, który JUŻ jest w bazie. Nigdy nie rzuca; zwraca {ok, sciezka?, bajty?, powod?}.
 *  zaleznosci: { generuj(prompt) -> {bajty,mime}|null, przygotuj(obraz) -> {bajty,mime}, sb (klient service_role: tylko Storage), klucz,
 *  zapiszSciezke(id, sciezka) -> {ok, powod?} (update recipes … where zdjecie_sciezka is null: zapis do tabeli robi plik, który sam tworzy klienta, blizna 50) } */
export async function dodajZdjecie({ sb, klucz, przepis, generuj, przygotuj, zapiszSciezke }) {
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
    const { error: eUp } = await sb.storage.from(BUCKET).upload(sciezka, obraz.bajty, { contentType: obraz.mime, cacheControl: "31536000", upsert: false });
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
