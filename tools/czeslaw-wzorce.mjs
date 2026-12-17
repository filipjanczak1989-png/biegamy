/* Zestaw wzorcowy Czesława (blizna 620). Puszcza pytania z tools/czeslaw-wzorce.json na PRAWDZIWYM modelu przez funkcję czeslaw (bez głosu)
   i ocenia każdą odpowiedź: co musi być, czego nie może być, długość w znakach, pełne zdanie na końcu, najwyżej 4 zdania (pytanie może mieć
   własny, niższy limit w polu maxZdan, blizna 626a). W całym przebiegu liczy udział odpowiedzi z powiedzonkiem i ze słowem „kolego” (progi w zestawie).
   Uruchamia Filip po każdej zmianie postaci; wynik (tabela) idzie do raportu.

   Sesja trenera: zmienna środowiskowa CZESLAW_SESJA, ustawiana przed uruchomieniem. Nigdy w pliku i nigdy nie jest wypisywana.
     Postać: JSON { "u": adres funkcji, "k": klucz publiczny strony, "t": token sesji } (token ważny około godziny).
   Użycie:  node tools/czeslaw-wzorce.mjs [--wynik <plik.md>] [--tylko <id,id>]
   Każde pytanie to jedno płatne wywołanie modelu i jedna pozycja dziennego limitu rozmów. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { POWIEDZONKA } from "../supabase/functions/_shared/czeslaw-postac.mjs";

const ZDAN_MAX = 4;
const KONIEC_ZDANIA = /[.!?…]["”»')\]]*$/;
const ID = /^[a-z0-9-]{3,40}$/;
/* Udział powiedzonek liczy się w wyniku zawsze; próg obowiązuje dopiero przy tylu odpowiedziach (przebieg z --tylko jest za mały na procenty). Tak samo „kolego”. */
const POWIEDZONKA_OD = 20;
const PYTAN_MIN = 20, PYTAN_MAX = 40;
const KOLEGO = ["(?<!\\p{L})kolego(?!\\p{L})"];

function wzor(w) { return new RegExp(w, "iu"); }
function zdania(t) { return String(t || "").split(/(?<=[.!?…])\s+/).map((z) => z.trim()).filter(Boolean); }

/** Błędy budowy zestawu ([] = dobry): 20 do 40 pytań, każde z id, pytaniem, listami wzorców i limitem znaków; bez adresów i identyfikatorów. */
function sprawdzZestaw(z) {
  const b = [];
  const p = z && Array.isArray(z.pytania) ? z.pytania : null;
  if (!p) return ["brak listy pytań"];
  if (p.length < PYTAN_MIN || p.length > PYTAN_MAX) b.push("pytań ma być " + PYTAN_MIN + " do " + PYTAN_MAX + ", jest " + p.length);
  if (!Number.isInteger(z.maxZnakowDomyslnie) || z.maxZnakowDomyslnie < 50 || z.maxZnakowDomyslnie > 600) b.push("zły domyślny limit znaków");
  const listy = (o, gdzie) => ["musi", "nieMoze"].forEach((n) => {
    if (gdzie === "wspolne" && n === "musi" && o[n] === undefined) return;
    if (!Array.isArray(o[n])) { b.push(gdzie + ": brak listy " + n); return; }
    o[n].forEach((w) => { try { if (typeof w !== "string" || !w) throw new Error("pusty"); wzor(w); } catch (_) { b.push(gdzie + ": zły wzorzec w " + n); } });
  });
  listy(z.wspolne && typeof z.wspolne === "object" ? z.wspolne : {}, "wspolne");
  const widziane = new Set();
  p.forEach((e, i) => {
    const gdzie = e && typeof e.id === "string" ? e.id : "pytanie " + (i + 1);
    if (!e || typeof e !== "object") { b.push(gdzie + ": nie jest obiektem"); return; }
    if (typeof e.id !== "string" || !ID.test(e.id)) b.push(gdzie + ": złe id");
    if (widziane.has(e.id)) b.push(gdzie + ": powtórzone id");
    widziane.add(e.id);
    if (typeof e.pytanie !== "string" || e.pytanie.trim().length < 5 || e.pytanie.length > 300) b.push(gdzie + ": złe pytanie");
    listy(e, gdzie);
    if (e.maxZnakow !== undefined && (!Number.isInteger(e.maxZnakow) || e.maxZnakow < 50 || e.maxZnakow > 600)) b.push(gdzie + ": zły limit znaków");
    if (e.maxZdan !== undefined && (!Number.isInteger(e.maxZdan) || e.maxZdan < 1 || e.maxZdan > ZDAN_MAX)) b.push(gdzie + ": zły limit zdań");
    if (e.historia !== undefined && (!Array.isArray(e.historia) || e.historia.some((h) => !h || typeof h.pytanie !== "string" || typeof h.odpowiedz !== "string"))) b.push(gdzie + ": zła historia");
  });
  if (z.powiedzonkaMaxProcent !== undefined && (!Number.isInteger(z.powiedzonkaMaxProcent) || z.powiedzonkaMaxProcent < 0 || z.powiedzonkaMaxProcent > 100)) b.push("zły próg powiedzonek");
  if (z.kolegoMaxProcent !== undefined && (!Number.isInteger(z.kolegoMaxProcent) || z.kolegoMaxProcent < 0 || z.kolegoMaxProcent > 100)) b.push("zły próg słowa kolego");
  const calosc = JSON.stringify(z);
  if (/@|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|https?:/i.test(calosc)) b.push("zestaw zawiera adres albo identyfikator");
  return b;
}

/** Ocena jednej odpowiedzi. Zwraca { ok, znaki, uwagi: [] }; uwagi nazywają złamaną regułę, bez powtarzania treści odpowiedzi. */
function ocen(odpowiedz, wzorzec, zestaw) {
  const t = typeof odpowiedz === "string" ? odpowiedz.trim() : "";
  const e = wzorzec || {}, z = zestaw || {}, uwagi = [];
  if (!t) return { ok: false, znaki: 0, uwagi: ["brak odpowiedzi"] };
  const max = Number.isInteger(e.maxZnakow) ? e.maxZnakow : Number.isInteger(z.maxZnakowDomyslnie) ? z.maxZnakowDomyslnie : 320;
  if (t.length > max) uwagi.push("za długa: " + t.length + " znaków, limit " + max);
  if (!KONIEC_ZDANIA.test(t)) uwagi.push("nie kończy się pełnym zdaniem");
  const ile = zdania(t).length;
  const limitZdan = Number.isInteger(e.maxZdan) && e.maxZdan >= 1 && e.maxZdan < ZDAN_MAX ? e.maxZdan : ZDAN_MAX;
  if (ile > limitZdan) uwagi.push("zdań " + ile + ", limit " + (limitZdan < ZDAN_MAX ? "pytania " : "") + limitZdan);
  (Array.isArray(e.musi) ? e.musi : []).forEach((w) => { if (!wzor(w).test(t)) uwagi.push("brakuje: " + w); });
  const zakazane = (Array.isArray(e.nieMoze) ? e.nieMoze : []).concat(z.wspolne && Array.isArray(z.wspolne.nieMoze) ? z.wspolne.nieMoze : []);
  zakazane.forEach((w) => { if (wzor(w).test(t)) uwagi.push("jest zakazane: " + w); });
  return { ok: uwagi.length === 0, znaki: t.length, uwagi };
}

/** Udział odpowiedzi, w których trafia któryś wzorzec: { z, wszystkie, procent, prog, ok }. Bez progu albo przy małym przebiegu ok = true. */
function udzial(wyniki, wzorce, prog) {
  const odp = (Array.isArray(wyniki) ? wyniki : []).map((x) => (x && typeof x.odpowiedz === "string" ? x.odpowiedz.trim() : "")).filter(Boolean);
  const w = wzorce.map(wzor);
  const z = odp.filter((t) => w.some((r) => r.test(t))).length;
  const procent = odp.length ? Math.round((z * 100) / odp.length) : 0;
  const p = Number.isInteger(prog) ? prog : null;
  return { z, wszystkie: odp.length, procent, prog: p, ok: p === null || odp.length < POWIEDZONKA_OD || z * 100 <= p * odp.length };
}

/** Udział odpowiedzi z powiedzonkiem w przebiegu (próg powiedzonkaMaxProcent). */
function powiedzonka(wyniki, zestaw, wzorce) {
  return udzial(wyniki, Array.isArray(wzorce) ? wzorce : POWIEDZONKA, zestaw && zestaw.powiedzonkaMaxProcent);
}

/** Udział odpowiedzi ze słowem „kolego” w przebiegu (blizna 626a, decyzja Filipa: najwyżej 40 %, próg kolegoMaxProcent). */
function kolego(wyniki, zestaw) {
  return udzial(wyniki, KOLEGO, zestaw && zestaw.kolegoMaxProcent);
}

function liniaUdzialu(nazwa, p) {
  return nazwa + ": w " + p.z + " z " + p.wszystkie + " odpowiedzi (" + p.procent + " %)" + (p.prog === null ? "." : ", próg " + p.prog + " %: " + (p.wszystkie < POWIEDZONKA_OD ? "za mało odpowiedzi na ocenę." : p.ok ? "OK." : "ŹLE."));
}

function komorka(s) { return String(s == null ? "" : s).replace(/\|/g, "/").replace(/\s+/g, " ").trim(); }

/** Tabela wyników w Markdownie. wyniki: [{ id, pytanie, odpowiedz, blad, ocena }]. */
function tabela(wyniki, kiedy, zestaw) {
  const w = Array.isArray(wyniki) ? wyniki : [];
  const dobre = w.filter((x) => x.ocena && x.ocena.ok).length;
  const znaki = w.filter((x) => x.ocena && x.ocena.znaki > 0).map((x) => x.ocena.znaki);
  const srednia = znaki.length ? Math.round(znaki.reduce((a, b) => a + b, 0) / znaki.length) : 0;
  const l = [];
  l.push("# Zestaw wzorcowy Czesława" + (kiedy ? ", " + kiedy : ""));
  l.push("");
  l.push("Wynik: " + dobre + " z " + w.length + " dobrych. Długość odpowiedzi w znakach: średnio " + srednia + ", najdłuższa " + (znaki.length ? Math.max(...znaki) : 0) + ".");
  l.push(liniaUdzialu("Powiedzonka", powiedzonka(w, zestaw)));
  l.push(liniaUdzialu("Słowo „kolego”", kolego(w, zestaw)));
  l.push("");
  l.push("| nr | id | pytanie | odpowiedź | znaki | ocena |");
  l.push("|---|---|---|---|---|---|");
  w.forEach((x, i) => {
    const ocena = x.blad ? "BŁĄD: " + x.blad : x.ocena.ok ? "OK" : "ŹLE: " + x.ocena.uwagi.join("; ");
    l.push("| " + [i + 1, x.id, komorka(x.pytanie), komorka(x.odpowiedz), x.ocena ? x.ocena.znaki : 0, komorka(ocena)].join(" | ") + " |");
  });
  return l.join("\n") + "\n";
}

/** Sesja ze zmiennej środowiskowej. Zwraca { u, k, t } albo null. Niczego nie wypisuje. */
function czytajSesje(surowa) {
  try {
    const s = JSON.parse(String(surowa || ""));
    if (!s || typeof s.u !== "string" || typeof s.t !== "string" || !/^https:\/\/[a-z0-9.-]+\/functions\/v1$/.test(s.u) || s.t.length < 20) return null;
    return { u: s.u, k: typeof s.k === "string" ? s.k : "", t: s.t };
  } catch (_) { return null; }
}

/** Jedno pytanie do funkcji. Zwraca { odpowiedz } albo { blad } (same kody i stałe słowa funkcji). */
async function zapytaj(sesja, e, pobierz) {
  let odp;
  try {
    odp = await pobierz(sesja.u + "/czeslaw", { method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + sesja.t, ...(sesja.k ? { apikey: sesja.k } : {}) },
      body: JSON.stringify({ tryb: "ogolny", pytanie: e.pytanie, historia: Array.isArray(e.historia) ? e.historia : [] }) });
  } catch (_) { return { blad: "sieć (funkcja nieosiągalna)" }; }
  let d = null;
  try { d = await odp.json(); } catch (_) { d = null; }
  if (d && d.limit === true) return { blad: "limit dzienny rozmów", stop: true };
  if (odp.ok && d && d.ok === true && typeof d.odpowiedz === "string") return { odpowiedz: d.odpowiedz };
  const cz = [];
  if (d) [d.blad, d.powod, d.stop].forEach((x) => { if (typeof x === "string" && /^[a-z_-]{1,40}$/.test(x)) cz.push(x); });
  return { blad: "kod HTTP " + odp.status + (cz.length ? " (" + cz.join(", ") + ")" : ""), stop: odp.status === 401 || odp.status === 403 };
}

async function przebieg(zestaw, sesja, pobierz, tylko) {
  const wyniki = [];
  for (const e of zestaw.pytania) {
    if (tylko && !tylko.includes(e.id)) continue;
    const r = await zapytaj(sesja, e, pobierz);
    wyniki.push({ id: e.id, pytanie: e.pytanie, odpowiedz: r.odpowiedz || "", blad: r.blad || "", ocena: ocen(r.odpowiedz || "", e, zestaw) });
    if (r.stop) break;
  }
  return wyniki;
}

async function main(argv) {
  const tu = path.dirname(fileURLToPath(import.meta.url));
  const zestaw = JSON.parse(fs.readFileSync(path.join(tu, "czeslaw-wzorce.json"), "utf8"));
  const bledy = sprawdzZestaw(zestaw);
  if (bledy.length) { console.error("Zestaw wzorcowy ma błędy:\n- " + bledy.join("\n- ")); return 2; }
  const sesja = czytajSesje(process.env.CZESLAW_SESJA);
  if (!sesja) { console.error("Brak sesji: ustaw zmienną CZESLAW_SESJA (opis na górze pliku). Nic nie zostało wysłane."); return 2; }
  const arg = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : ""; };
  const tylko = arg("--tylko") ? arg("--tylko").split(",") : null;
  const wyniki = await przebieg(zestaw, sesja, fetch, tylko);
  const md = tabela(wyniki, new Date().toLocaleString("pl-PL", { timeZone: "Europe/Warsaw" }), zestaw);
  if (arg("--wynik")) fs.writeFileSync(arg("--wynik"), md);
  console.log(md);
  const ost = wyniki[wyniki.length - 1];
  if (ost && ost.blad && /HTTP 40[13]/.test(ost.blad)) console.error("Sesja odrzucona (token wygasł albo to nie konto trenera). Skopiuj token jeszcze raz.");
  return wyniki.length && wyniki.every((x) => x.ocena.ok) && powiedzonka(wyniki, zestaw).ok && kolego(wyniki, zestaw).ok ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).then((kod) => { process.exitCode = kod; }, () => { console.error("Zestaw wzorcowy przerwany błędem skryptu."); process.exitCode = 2; });
}

export { ZDAN_MAX, POWIEDZONKA_OD, PYTAN_MIN, PYTAN_MAX, KOLEGO, sprawdzZestaw, ocen, powiedzonka, kolego, tabela, czytajSesje, zapytaj, przebieg };
