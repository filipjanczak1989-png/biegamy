// KOLEJKA ZDJĘĆ PRZEPISÓW: część czysta (bez bazy i sieci, wstrzykiwane zależności), testowana w tests/blizna-585-*.
// Wywołanie z crona robi najwyżej `maks` przepisów JEDEN PO DRUGIM, synchronicznie (bez pracy w tle po odpowiedzi, która nie dochodziła do końca).
// Bezpieczniki czasu: budżet ścienny całego wywołania, limit na jeden przepis i budżet czasu procesora na obróbkę obrazu (limit CPU funkcji brzegowych to 2 s).

export const MAKS_NA_WYWOLANIE = 3;
export const BUDZET_MS = 100000;
export const LIMIT_JEDNEGO_MS = 70000;
export const SZACUNEK_JEDNEGO_MS = 30000;
export const BUDZET_CPU_MS = 1000;

export function wpuscic(req, sekret) {
  const got = req.headers.get("x-push-secret") || "";
  return Boolean(sekret) && got === sekret;
}

function zLimitem(obietnica, ms) {
  let t;
  const limit = new Promise((_, odrzuc) => { t = setTimeout(() => odrzuc(new Error("przekroczony czas jednego zdjęcia")), ms); });
  return Promise.race([obietnica, limit]).finally(() => clearTimeout(t));
}

/** zajmij() -> przepis {id,title,description,ingredients} albo null; zdjecie(przepis) -> {ok, powod?, bajty?}; zapiszBlad(id, powod); cpuMs() -> dotychczasowy czas obróbki obrazu. Nie rzuca. */
export async function przetworz({ zajmij, zdjecie, zapiszBlad, cpuMs = () => 0, teraz = () => Date.now(), log = () => {}, maks = MAKS_NA_WYWOLANIE, budzetMs = BUDZET_MS, limitJednegoMs = LIMIT_JEDNEGO_MS, szacunekMs = SZACUNEK_JEDNEGO_MS, budzetCpuMs = BUDZET_CPU_MS }) {
  const start = teraz();
  const wynik = { zajete: 0, ok: 0, bledy: 0, stop: "" };
  for (let i = 0; i < maks; i++) {
    if (i > 0 && teraz() - start + szacunekMs > budzetMs) { wynik.stop = "budżet czasu"; break; }
    if (i > 0 && cpuMs() > budzetCpuMs) { wynik.stop = "budżet CPU"; break; }
    let p = null;
    try { p = await zajmij(); } catch (e) { wynik.stop = "zajmij: " + String(e && e.message || e).slice(0, 120); log(`[zdjecia-kolejka] ${wynik.stop}`); break; }
    if (!p) { wynik.stop = "pusto"; break; }
    wynik.zajete++;
    let w;
    try { w = await zLimitem(Promise.resolve(zdjecie(p)), limitJednegoMs); } catch (e) { w = { ok: false, powod: String(e && e.message || e).slice(0, 200) }; }
    if (w && w.ok) { wynik.ok++; log(`[zdjecia-kolejka] ${p.id} ok ${w.bajty || 0} B`); continue; }
    wynik.bledy++;
    const powod = String((w && w.powod) || "nieznany powód").slice(0, 280);
    log(`[zdjecia-kolejka] ${p.id} pominięte: ${powod}`);
    try { await zapiszBlad(p.id, powod); } catch (_) { /* powód tylko pomocniczy */ }
  }
  return wynik;
}
