// Zgłoszenia „Zła odpowiedź” (blizna 630) → kandydaci do zestawu wzorcowego (tools/czeslaw-wzorce.json).
// Wejście: plik JSON z wynikiem zapytania odczytu zgłoszeń (zapisany przez właściciela poza repo). Wyjście: plik JSON POZA repo.
// Do kandydata idzie tylko pytanie, zła odpowiedź, uwaga i źródło. Konto zgłaszającego i diagnoza nie są przenoszone.
// Kandydat ma puste listy „musi” i „nieMoze”: reguły dopisuje człowiek, dopiero potem pytanie trafia do zestawu.
//   node tools/czeslaw-zgloszenia-kandydaci.mjs <zgloszenia.json> <kandydaci.json>
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ZRODLA = ["mozg", "gotowe", "awaryjny"];
const klucz = (t) => String(t).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l").replace(/[^a-z0-9]+/g, " ").trim();

/** Wiersze zgłoszeń z dowolnego kształtu wyniku narzędzia (tablica albo obiekt z tablicą w środku). */
function wiersze(dane) {
  if (Array.isArray(dane)) return dane.some((x) => x && typeof x === "object" && !Array.isArray(x) && "odpowiedz" in x) ? dane : dane.flatMap(wiersze);
  if (dane && typeof dane === "object") return Object.values(dane).flatMap(wiersze);
  return [];
}

function kandydaci(dane) {
  const widziane = new Set(), wynik = [];
  for (const w of wiersze(dane)) {
    if (!w || w.tryb !== "ogolny" || !ZRODLA.includes(w.zrodlo)) continue;
    const pytanie = typeof w.pytanie === "string" ? w.pytanie.replace(/\s+/g, " ").trim() : "";
    const k = klucz(pytanie);
    if (!k || widziane.has(k)) continue;
    widziane.add(k);
    wynik.push({
      id: "zgloszenie-" + (Number.isInteger(Number(w.id)) && Number(w.id) > 0 ? Number(w.id) : wynik.length + 1),
      pytanie: pytanie.slice(0, 500), musi: [], nieMoze: [],
      _zlaOdpowiedz: typeof w.odpowiedz === "string" ? w.odpowiedz.slice(0, 1500) : "",
      _uwaga: typeof w.uwaga === "string" ? w.uwaga.slice(0, 300) : "",
      _zrodlo: w.zrodlo,
    });
  }
  return wynik;
}

function wRepo(plik, korzen) {
  const wzgl = path.relative(path.resolve(korzen), path.resolve(plik));
  return wzgl === "" || (!wzgl.startsWith("..") && !path.isAbsolute(wzgl));
}

const TU = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === TU) {
  const [we, wy] = process.argv.slice(2);
  const korzen = path.join(path.dirname(TU), "..");
  if (!we || !wy) { console.error("użycie: node tools/czeslaw-zgloszenia-kandydaci.mjs <zgloszenia.json> <kandydaci.json>"); process.exit(2); }
  if (wRepo(wy, korzen) || wRepo(we, korzen)) { console.error("pliki zgłoszeń i kandydatów muszą leżeć poza repo"); process.exit(2); }
  const lista = kandydaci(JSON.parse(fs.readFileSync(we, "utf8").replace(/^﻿/, "")));
  fs.writeFileSync(wy, JSON.stringify(lista, null, 2) + "\n");
  console.log("kandydatów: " + lista.length);
}

export { kandydaci, wiersze, wRepo };
