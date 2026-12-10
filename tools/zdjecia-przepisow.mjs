// Dorabia zdjęcia przepisom z biblioteki, które ich jeszcze nie mają (recipes.zdjecie_sciezka is null). Paczka 580.
//   node tools/zdjecia-przepisow.mjs --sucho                 domyślnie: lista, prompt pierwszego, szacunek kosztu i miejsca, stan rejestru; bez sieci poza odczytem listy z bazy, bez klucza
//   deno run -A tools/zdjecia-przepisow.mjs --generuj [--id <uuid>] [--limit-usd 1.5]
//        prawdziwy przebieg (Deno, bo obraz idzie przez jpeg.wasm z EF); wymaga GEMINI_API_KEY, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY w środowisku
// Koszt: wspólny rejestr Downloads\biegamy-podglady\api-narzedzia\rejestr-kosztow.json, zadanie „jedzenie-zdjecia-przepisow”, limit 1,5 USD sprawdzany PRZED każdym wywołaniem.
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { wyciagnijWiersze } from "./storage-sprzatanie.mjs";
import { promptZdjecia, KOSZT_USD, LIMIT_BAJTOW } from "../supabase/functions/_shared/zdjecie-przepisu-prompt.mjs";

export const ZADANIE = "jedzenie-zdjecia-przepisow";
export const LIMIT_USD = 1.5;
export const REJESTR = join(homedir(), "Downloads", "biegamy-podglady", "api-narzedzia", "rejestr-kosztow.json");
const SB = process.platform === "win32" ? "supabase.exe" : "supabase";

export function wydane(rejestr, zadanie = ZADANIE) {
  return Math.round((rejestr.wpisy || []).filter((w) => w.zadanie === zadanie).reduce((s, w) => s + Number(w.usd || 0), 0) * 1e6) / 1e6;
}

/** Plan: ile przepisów bez zdjęcia, ile mieści się w limicie, szacunek kosztu i miejsca. Czysta funkcja. */
export function planuj(wiersze, wydaneDotad, limit = LIMIT_USD) {
  const bez = wiersze.filter((r) => !r.zdjecie_sciezka);
  const zmiesci = Math.max(0, Math.floor((limit - wydaneDotad + 1e-9) / KOSZT_USD));
  const doZrobienia = bez.slice(0, zmiesci);
  return { bez: bez.length, doZrobienia, kosztUsd: Math.round(doZrobienia.length * KOSZT_USD * 1e4) / 1e4, miejsceKB: Math.round(doZrobienia.length * LIMIT_BAJTOW / 1024), obciete: bez.length - doZrobienia.length };
}

function sbQuery(sql) {
  const r = spawnSync(SB, ["db", "query", "--linked", "--workdir", join(homedir(), ".cache/sb-audit"), "-o", "json", sql], { encoding: "utf8", maxBuffer: 1 << 28 });
  return wyciagnijWiersze((r.stdout || "") + " " + (r.stderr || ""));
}

function czytajRejestr() {
  try { return JSON.parse(readFileSync(REJESTR, "utf8")); } catch { return null; }
}
function dopiszWpis(r, wpis) {
  r.limity_usd = r.limity_usd || {};
  r.limity_usd[ZADANIE] = r.limity_usd[ZADANIE] ?? LIMIT_USD;
  r.wpisy.push({ czas: new Date().toISOString().slice(0, 19).replace("T", " "), zadanie: ZADANIE, ...wpis });
  r.suma_usd = Math.round(r.wpisy.reduce((s, w) => s + Number(w.usd || 0), 0) * 1e6) / 1e6;
  writeFileSync(REJESTR, JSON.stringify(r, null, 1), "utf8");
}

const SQL_KOLUMNA = "select count(*)::int n from information_schema.columns where table_schema = 'public' and table_name = 'recipes' and column_name = 'zdjecie_sciezka'";
const SQL_Z_KOLUMNA = "select id, title, ingredients, zdjecie_sciezka from public.recipes where zdjecie_sciezka is null order by created_at";
const SQL_BEZ_KOLUMNY = "select id, title, ingredients, null::text zdjecie_sciezka from public.recipes order by created_at";

async function main() {
  const a = process.argv.slice(2);
  const generuj = a.includes("--generuj");
  const iLimit = a.indexOf("--limit-usd");
  const limit = iLimit >= 0 ? Number(a[iLimit + 1]) : LIMIT_USD;
  if (!(limit > 0 && limit <= LIMIT_USD)) throw new Error(`--limit-usd musi być w (0, ${LIMIT_USD}]`);
  const iId = a.indexOf("--id");
  const tylkoId = iId >= 0 ? a[iId + 1] : null;
  const rejestr = czytajRejestr();
  if (!rejestr || !Array.isArray(rejestr.wpisy)) throw new Error("brak rejestru kosztów: " + REJESTR);
  const dotad = wydane(rejestr);
  const maKolumne = Number(sbQuery(SQL_KOLUMNA)[0].n) === 1;
  if (!maKolumne) console.log("UWAGA: kolumna recipes.zdjecie_sciezka jeszcze nie istnieje (migracja 20261266 niezastosowana); lista = wszystkie przepisy");
  if (generuj && !maKolumne) throw new Error("prawdziwy przebieg wymaga zastosowanej migracji 20261266");
  let wiersze = sbQuery(maKolumne ? SQL_Z_KOLUMNA : SQL_BEZ_KOLUMNY);
  if (tylkoId) wiersze = wiersze.filter((r) => r.id === tylkoId);
  const plan = planuj(wiersze, dotad, limit);
  console.log(`Przepisy bez zdjęcia: ${plan.bez}; do zrobienia w limicie ${limit} USD: ${plan.doZrobienia.length}${plan.obciete ? ` (${plan.obciete} ponad limit zostaje)` : ""}`);
  for (const r of plan.doZrobienia) console.log(`  ${r.id}  ${r.title}`);
  console.log(`Szacunek: ${plan.kosztUsd} USD (${KOSZT_USD} USD/zdjęcie), ok. ${plan.miejsceKB} KB w Storage (do ${LIMIT_BAJTOW / 1024} KB/plik)`);
  console.log(`Rejestr: zadanie ${ZADANIE} wydane ${dotad} z limitu ${limit} USD`);
  if (plan.doZrobienia[0]) console.log("\nPrompt pierwszego przepisu:\n" + promptZdjecia(plan.doZrobienia[0]));
  if (!generuj) { console.log("\nTRYB --sucho: nic nie wygenerowano, nic nie zapisano."); return; }

  const klucz = process.env.GEMINI_API_KEY || (globalThis.Deno && Deno.env.get("GEMINI_API_KEY"));
  const url = process.env.SUPABASE_URL || (globalThis.Deno && Deno.env.get("SUPABASE_URL"));
  const sr = process.env.SUPABASE_SERVICE_ROLE_KEY || (globalThis.Deno && Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"));
  if (!klucz || !url || !sr) throw new Error("brak GEMINI_API_KEY, SUPABASE_URL albo SUPABASE_SERVICE_ROLE_KEY w środowisku");
  const { zdjecieDlaPrzepisu } = await import("../supabase/functions/_shared/zdjecie-przepisu.mjs");
  const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
  const sb = createClient(url, sr);
  const zapiszSciezke = async (id, sciezka) => {
    const { data, error } = await sb.from("recipes").update({ zdjecie_sciezka: sciezka }).eq("id", id).is("zdjecie_sciezka", null).select("id");
    return error || !data || data.length !== 1 ? { ok: false, powod: (error && error.message) || "brak wiersza" } : { ok: true };
  };
  let zrobione = 0, bledy = 0;
  for (const r of plan.doZrobienia) {
    const ostatni = czytajRejestr();
    if (wydane(ostatni) + KOSZT_USD > limit + 1e-9) { console.log("LIMIT: dalsze zdjęcia przekroczyłyby limit, stop"); break; }
    const w = await zdjecieDlaPrzepisu(sb, klucz, r, zapiszSciezke);
    dopiszWpis(ostatni, { usd: KOSZT_USD, przepis: r.id, ok: w.ok, uwaga: w.ok ? undefined : w.powod });
    if (w.ok) { zrobione++; console.log(`  OK  ${r.title}  ${w.bajty} B  ${w.sciezka}`); } else { bledy++; console.log(`  BŁĄD ${r.title}: ${w.powod}`); }
  }
  console.log(`Gotowe: ${zrobione} zdjęć, ${bledy} błędów; wydane łącznie ${wydane(czytajRejestr())} USD`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) main().catch((e) => { console.error(e.message); process.exit(1); });
