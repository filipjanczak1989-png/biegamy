// CZUJKA STORAGE (decyzja Filipa 10.12): w nocnym raporcie sekcja „Storage” z zajętością i alarm, gdy Storage przekroczy 85 % limitu planu.
// Dane z EF storage-zajetosc-raport (nagłówek x-raport-secret = RAPORT_SECRET, jak okienko-raport-dane; klucza bazy w GitHubie nie ma).
// Limit: STORAGE_LIMIT_BAJTOW (domyślnie 1 000 000 000 = 1 GB planu Free, liczone dziesiętnie, ostrożniej niż panel). Próg: STORAGE_PROG (0,85).
// Wyjście: 0 = poniżej progu, 5 = ALARM (plik docs/okienko-raport/.storage-alarm → issue w workflow), 6 = czujka nie umiała odczytać (też alarm:
// czujka, która milczy przy awarii, jest gorsza niż jej brak). Do raportu dopisywane są tylko liczby (repo publiczne).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const KORZEN = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
export const LIMIT_DOMYSLNY = 1_000_000_000;
export const PROG_DOMYSLNY = 0.85;
const mb = (b) => (b / 1048576).toFixed(1);

/** czysta: z odpowiedzi EF, limitu i progu → { procent, alarm, sekcja (markdown) } */
export function ocen(dane, limit = LIMIT_DOMYSLNY, prog = PROG_DOMYSLNY) {
  if (!dane || dane.ok !== true || !Number.isFinite(Number(dane.bajty)) || !Array.isArray(dane.kubelki)) throw new Error("zła odpowiedź EF");
  const bajty = Number(dane.bajty);
  const procent = (100 * bajty) / limit;
  const alarm = bajty >= limit * prog;
  const wiersze = dane.kubelki.slice(0, 6).map((k) => `| ${k.kubelek} | ${mb(Number(k.bajty))} | ${k.plikow} |`);
  const sekcja = [
    "", "## Storage", "",
    `Zajęte: **${mb(bajty)} MB** z limitu ${mb(limit)} MB (**${procent.toFixed(1)} %**), plików: ${dane.plikow}. Próg alarmu: ${Math.round(prog * 100)} %.${alarm ? " **ALARM: ponad próg.**" : ""}`, "",
    "| kubełek | MB | plików |", "|---|---|---|", ...wiersze, "",
  ].join("\n");
  return { procent, alarm, sekcja };
}

async function main() {
  const dzien = new Date().toISOString().slice(0, 10);
  const plikRaportu = path.join(KORZEN, "docs/okienko-raport", dzien + ".md");
  const plikAlarmu = path.join(KORZEN, "docs/okienko-raport/.storage-alarm");
  const dopisz = (t) => { if (fs.existsSync(plikRaportu)) fs.appendFileSync(plikRaportu, t); };
  try {
    const sekret = process.env.RAPORT_SECRET;
    if (!sekret) throw new Error("brak RAPORT_SECRET");
    const adres = (process.env.SUPABASE_URL || "https://afqojgkaveykxbltxzwm.supabase.co") + "/functions/v1/storage-zajetosc-raport";
    const r = await fetch(adres, { method: "POST", headers: { "x-raport-secret": sekret, "content-type": "application/json" }, body: "{}" });
    if (!r.ok) throw new Error("storage-zajetosc-raport: http " + r.status);
    const w = ocen(await r.json(), Number(process.env.STORAGE_LIMIT_BAJTOW) || LIMIT_DOMYSLNY, Number(process.env.STORAGE_PROG) || PROG_DOMYSLNY);
    dopisz(w.sekcja);
    console.log(w.sekcja);
    if (w.alarm) { fs.writeFileSync(plikAlarmu, `Storage Supabase: ${w.procent.toFixed(1)} % limitu (próg ${Math.round((Number(process.env.STORAGE_PROG) || PROG_DOMYSLNY) * 100)} %). Rozbicie w raporcie nocy.\n`); process.exit(5); }
    process.exit(0);
  } catch (e) {
    dopisz(`\n## Storage\n\nCzujka nie odczytała zajętości: ${String(e.message).slice(0, 120)}.\n`);
    fs.writeFileSync(plikAlarmu, `Czujka Storage nie odczytała zajętości (${String(e.message).slice(0, 120)}).\n`);
    console.error("czujka-storage:", e.message);
    process.exit(6);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
