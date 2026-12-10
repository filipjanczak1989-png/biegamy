#!/usr/bin/env node
// Sprzątanie Supabase Storage (decyzja Filipa 10.12, wariant A'): z radio-audio znikają utwory mp3 poza N najnowszymi,
// z training-screenshots jedyny film MOV. Kasowane jest WYŁĄCZNIE to, co przeszło weryfikację:
//   - plik jest w kopii na dysku, o rozmiarze z bazy, a jego SHA-256 zgadza się z listą sum z chwili kopiowania,
//   - dla mp3 plik z m3 (radio.biegamy.run) ma identyczne SHA-256,
//   - film nie jest wskazywany w żadnej kolumnie tekstowej bazy (inaczej zostaje i raport mówi gdzie).
// Domyślnie --sucho: lista, suma MB i skrót planu, nic nie jest kasowane. Prawdziwe kasowanie: --usun --plan <skrót z --sucho>
// (zmiana stanu między próbą a kasowaniem zmienia skrót i narzędzie odmawia). Kasowanie idzie przez `supabase storage rm`
// (Storage API usuwa też plik, nie tylko wiersz; z --yes, bez niego CLI pyta i bez TTY odpowiada N); po kasowaniu liczba obiektów w bazie MUSI spaść o plan, inaczej kod 4; wymaga zalogowanego i podlinkowanego CLI jak db query.
//   node tools/storage-sprzatanie.mjs --kopia <folder> --lista <LISTA-SHA256.txt> [--zostaw 10] [--bez-filmu | --film-mimo-odwolan] [--krotko] [--oczekiwany <skrót>] [--sucho | --usun --plan <skrót>]
import { createHash } from "node:crypto";
import { readFileSync, createReadStream, statSync, existsSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

let MIMO = false;
const SB = process.platform === "win32" ? "supabase.exe" : "supabase";
export const M3 = "https://radio.biegamy.run/";
export const DOMYSLNIE_ZOSTAW = 10;

/** Czysta funkcja: z wierszy storage.objects wybiera kandydatów (mp3 poza N najnowszymi i filmy MOV). */
export function zaplanuj(wiersze, zostaw = DOMYSLNIE_ZOSTAW) {
  const mp3 = wiersze.filter((w) => w.b === "radio-audio" && /\.mp3$/i.test(w.n))
    .sort((a, b) => (a.created_at < b.created_at ? 1 : a.created_at > b.created_at ? -1 : a.n < b.n ? -1 : 1));
  const zostaja = mp3.slice(0, zostaw);
  const kand = mp3.slice(zostaw).map((w) => ({ ...w, rodzaj: "mp3" }));
  const filmy = wiersze.filter((w) => w.b === "training-screenshots" && w.mime === "video/quicktime").map((w) => ({ ...w, rodzaj: "film" }));
  return { zostaja, kand: [...kand, ...filmy] };
}

/** Skrót planu: z samych zatwierdzonych pozycji (bucket, nazwa, rozmiar, sha). */
export function skrotPlanu(pozycje) {
  const linie = pozycje.map((p) => `${p.b}/${p.n}:${p.s}:${p.sha}`).sort();
  return createHash("sha256").update(linie.join("\n")).digest("hex").slice(0, 16);
}

export function czytajListe(tekst) {
  const m = new Map();
  for (const l of tekst.split(/\r?\n/)) {
    const t = l.match(/^([0-9a-f]{64}) [ *](.+)$/);
    if (t) m.set(t[2].replace(/\\/g, "/"), t[1]);
  }
  return m;
}

function sha(plik) {
  return new Promise((ok, err) => {
    const h = createHash("sha256");
    createReadStream(plik).on("data", (d) => h.update(d)).on("end", () => ok(h.digest("hex"))).on("error", err);
  });
}

/** Z wyjścia CLI (JSON z doklejonym tekstem przed i po, np. „A new version of Supabase CLI is available”) wycina pierwszy pełny blok JSON
 *  (od [ albo { do pasującego zamknięcia, z uwzględnieniem napisów) i zwraca wiersze: tablica albo pole rows. Reszta tekstu jest ignorowana. */
export function wyciagnijWiersze(o) {
  const s = String(o);
  for (let p = 0; p < s.length; p++) {
    const c = s[p];
    if (c !== "[" && c !== "{") continue;
    let g = 0, wNapisie = false, ucieczka = false, k = -1;
    for (let q = p; q < s.length; q++) {
      const z = s[q];
      if (wNapisie) { if (ucieczka) ucieczka = false; else if (z === "\\") ucieczka = true; else if (z === "\"") wNapisie = false; continue; }
      if (z === "\"") wNapisie = true;
      else if (z === "[" || z === "{") g++;
      else if (z === "]" || z === "}") { g--; if (g === 0) { k = q; break; } }
    }
    if (k < 0) continue;
    try {
      const j = JSON.parse(s.slice(p, k + 1));
      if (Array.isArray(j)) return j;
      if (j && Array.isArray(j.rows)) return j.rows;
    } catch { /* to nie był JSON (np. „[skip ci]”): szukam dalej */ }
  }
  throw new Error("db query: nie umiem odczytać wyniku: " + s.slice(0, 300));
}

function sbQuery(sql) {
  const r = spawnSync(SB, ["db", "query", "--linked", "--workdir", join(homedir(), ".cache/sb-audit"), "-o", "json", sql], { encoding: "utf8", maxBuffer: 1 << 28 });
  return wyciagnijWiersze((r.stdout || "") + " " + (r.stderr || ""));
}

async function m3Sha(nazwa) {
  const r = await fetch(M3 + encodeURIComponent(nazwa));
  if (r.status !== 200) return { blad: "m3: status " + r.status };
  const buf = Buffer.from(await r.arrayBuffer());
  return { sha: createHash("sha256").update(buf).digest("hex"), s: buf.length };
}

function odwolania(nazwaBezSciezki) {
  const kol = sbQuery("select table_name t, column_name c from information_schema.columns where table_schema = 'public' and (data_type in ('text','character varying','json','jsonb','ARRAY')) and table_name in (select table_name from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE')");
  const wzor = nazwaBezSciezki.replace(/'/g, "''");
  const czesci = kol.map((k) => `select '${k.t}.${k.c}' k, count(*) n from public."${k.t}" where "${k.c}"::text like '%${wzor}%'`);
  const wyn = [];
  for (let i = 0; i < czesci.length; i += 60) wyn.push(...sbQuery(czesci.slice(i, i + 60).join(" union all ")));
  return wyn.filter((w) => Number(w.n) > 0).map((w) => `${w.k} (${w.n})`);
}

/** Kasowanie z potwierdzeniem w bazie. deps: rm(sciezki) woła Storage API/CLI, stan() zwraca { licz: { kubelek: liczba }, istnieja: Set("kubelek/nazwa") }.
 *  Wynik ok tylko wtedy, gdy liczba obiektów w każdym kubełku spadła dokładnie o liczbę z planu i żadna planowana pozycja już nie istnieje.
 *  Samo „CLI zwróciło 0” niczego nie dowodzi: 10.12 `storage rm` bez --yes zapytał o potwierdzenie, dostał pusty stdin, odpowiedział N i wyszedł z kodem 0. */
export function wykonajKasowanie(plan, deps, paczka = 20) {
  const przed = deps.stan();
  for (let i = 0; i < plan.length; i += paczka) deps.rm(plan.slice(i, i + paczka).map((p) => `${p.b}/${p.n}`));
  const po = deps.stan();
  const planowe = new Map();
  for (const p of plan) planowe.set(p.b, (planowe.get(p.b) || 0) + 1);
  const braki = [];
  for (const [b, n] of planowe) {
    const spadek = (przed.licz[b] || 0) - (po.licz[b] || 0);
    if (spadek !== n) braki.push(`${b}: spadek ${spadek}, w planie ${n}`);
  }
  const zostaly = plan.filter((p) => po.istnieja.has(`${p.b}/${p.n}`));
  if (zostaly.length) braki.push(`nadal istnieje ${zostaly.length} planowanych plików (np. ${zostaly[0].b}/${zostaly[0].n})`);
  return braki.length ? { ok: false, powod: braki.join("; "), przed: przed.licz, po: po.licz } : { ok: true, usuniete: plan.length, przed: przed.licz, po: po.licz };
}

async function main() {
  const a = process.argv.slice(2);
  const arg = (n) => { const i = a.indexOf(n); return i >= 0 ? a[i + 1] : null; };
  const usun = a.includes("--usun");
  MIMO = a.includes("--film-mimo-odwolan");
  const bezFilmu = a.includes("--bez-filmu"), krotko = a.includes("--krotko"), oczekiwany = arg("--oczekiwany");
  if (bezFilmu && MIMO) { console.error("--bez-filmu i --film-mimo-odwolan razem: nie."); process.exit(1); }
  if (usun && a.includes("--sucho")) { console.error("--sucho i --usun razem: nie."); process.exit(1); }
  const kopia = arg("--kopia"), lista = arg("--lista"), zostaw = Number(arg("--zostaw") || DOMYSLNIE_ZOSTAW);
  if (!kopia || !lista || !(zostaw >= 0)) { console.error("Podaj --kopia <folder> --lista <LISTA-SHA256.txt> [--zostaw N] [--sucho | --usun --plan <skrót>]"); process.exit(1); }
  if (usun && !arg("--plan")) { console.error("Kasowanie wymaga --plan <skrót z przebiegu --sucho>."); process.exit(1); }
  const sumy = czytajListe(readFileSync(lista, "utf8"));
  const wiersze = sbQuery("select bucket_id b, name n, (metadata->>'size')::bigint s, metadata->>'mimetype' mime, created_at::text created_at from storage.objects where bucket_id in ('radio-audio','training-screenshots')");
  wiersze.forEach((w) => { w.s = Number(w.s); });
  const plan = zaplanuj(wiersze, zostaw);
  const zostaja = plan.zostaja, kand = bezFilmu ? plan.kand.filter((k) => k.rodzaj !== "film") : plan.kand;
  console.log(`Tryb: ${usun ? "KASOWANIE" : "SUCHO (nic nie jest kasowane)"}; mp3 w kubełku: ${zostaja.length + kand.filter((k) => k.rodzaj === "mp3").length}, zostaje najnowszych: ${zostaja.length}; kandydatów: ${kand.length}`);
  const dobre = [], zle = [];
  for (const k of kand) {
    const klucz = `${k.b}/${k.n}`;
    const plik = resolve(kopia, k.b, k.n);
    let powod = null;
    if (!existsSync(plik)) powod = "brak w kopii";
    else if (statSync(plik).size !== k.s) powod = `rozmiar kopii ${statSync(plik).size} ≠ baza ${k.s}`;
    else if (!sumy.has(klucz)) powod = "brak na liście SHA-256";
    else {
      k.sha = await sha(plik);
      if (k.sha !== sumy.get(klucz)) powod = "SHA kopii ≠ lista";
      else if (k.rodzaj === "mp3") {
        const m = await m3Sha(k.n);
        if (m.blad) powod = m.blad; else if (m.sha !== k.sha) powod = "SHA z m3 ≠ kopia";
      } else {
        const ref = odwolania(k.n.split("/").pop());
        if (ref.length && !MIMO) powod = "wskazywany w bazie: " + ref.join(", ") + " (kasowanie mimo: --film-mimo-odwolan)";
        else if (ref.length) console.log("UWAGA: film jest wskazany w bazie (" + ref.join(", ") + "), po usunięciu to odwołanie będzie martwe");
      }
    }
    (powod ? zle : dobre).push({ ...k, powod });
    if (powod || !krotko) console.log(`${powod ? "ODRZUCONY" : "ok       "} ${klucz.slice(0, 40)}${klucz.length > 40 ? "…" : ""} ${(k.s / 1048576).toFixed(2)} MB ${powod || ""}`);
  }
  const mb = dobre.reduce((s, p) => s + p.s, 0) / 1048576;
  const skrot = skrotPlanu(dobre);
  console.log(`\nDO USUNIĘCIA: ${dobre.length} plików, ${mb.toFixed(1)} MB (mp3: ${dobre.filter((p) => p.rodzaj === "mp3").length}, filmy: ${dobre.filter((p) => p.rodzaj === "film").length}); odrzuconych: ${zle.length}`);
  console.log(`ZOSTAJE w radio-audio (najnowsze): ${zostaja.map((z) => z.n).join(", ")}`);
  console.log(`SKRÓT PLANU: ${skrot}`);
  if (oczekiwany) console.log(oczekiwany === skrot ? `SKRÓT ZGODNY z oczekiwanym (${oczekiwany})` : `SKRÓT RÓŻNY: jest ${skrot}, oczekiwany ${oczekiwany}`);
  if (!usun) { process.exit(zle.length ? 2 : (oczekiwany && oczekiwany !== skrot) ? 3 : 0); }
  if (zle.length) { console.error("Są odrzucone pozycje: nic nie kasuję. Najpierw przebieg --sucho do czysta."); process.exit(2); }
  if (arg("--plan") !== skrot) { console.error(`Skrót planu ${skrot} ≠ podany ${arg("--plan")}: stan się zmienił od próby, nic nie kasuję.`); process.exit(3); }
  const katSb = join(homedir(), ".cache/sb-audit");
  const deps = {
    rm: (sciezki) => {
      const r = spawnSync(SB, ["storage", "rm", ...sciezki.map((s) => `ss:///${s}`), "--yes", "--linked", "--workdir", katSb, "--experimental"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
      if (r.status !== 0) { console.error(`BŁĄD storage rm (kod ${r.status}): ${((r.stderr || "") + (r.stdout || "")).slice(-300)}`); }
    },
    stan: () => {
      const licz = {};
      for (const w of sbQuery("select bucket_id b, count(*) n from storage.objects where bucket_id in ('radio-audio','training-screenshots') group by 1")) licz[w.b] = Number(w.n);
      const istnieja = new Set(sbQuery("select bucket_id || '/' || name k from storage.objects where bucket_id = 'radio-audio' and name like '%.mp3'").map((w) => w.k));
      return { licz, istnieja };
    },
  };
  const wynik = wykonajKasowanie(dobre, deps);
  if (!wynik.ok) {
    console.error(`KASOWANIE NIE ZADZIAŁAŁO: ${wynik.powod}. Przed: ${JSON.stringify(wynik.przed)}, po: ${JSON.stringify(wynik.po)}`);
    process.exit(4);
  }
  console.log(`POTWIERDZONO W BAZIE: usunięto ${wynik.usuniete} z ${dobre.length}. Przed: ${JSON.stringify(wynik.przed)}. Po: ${JSON.stringify(wynik.po)}`);
  writeFileSync(join(kopia, `usuniete-${new Date().toISOString().slice(0, 10)}.txt`), dobre.map((p) => `${p.sha}  ${p.b}/${p.n}`).join(String.fromCharCode(10)) + String.fromCharCode(10));
  process.exit(0);
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) main().catch((e) => { console.error(e.message); process.exit(1); });
