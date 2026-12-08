// wpis-zdjecie (E2): kontrakt zatwierdzony przez Filipa 8.12 (raport E1b).
//   GET  → dzisiejsze limity zalogowanego: { ok, mozna, powod, zdjecia_dzis, proby_dzis, odrzucone_z_rzedu, limit_zdjec, limit_prob, limit_odrzucen, zdjecia_wlaczone }.
//   POST multipart/form-data { tresc, zdjecie (JPEG ≤ 1 MB) } → 200 { ok: true, id, zdjecie_sciezka, komunikat } albo { ok: false, kod, komunikat }.
// Kolejność POST: tożsamość → treść i rozmiar → konfiguracja (klucz, model, budżet) → konto i limity doby → budżet miesiąca → JPEG po bajtach
// i zdjęcie metadanych → moderacja (wiersz logu przed odpowiedzią) → zapis pliku → wpis_dodaj_ze_zdjeciem. Odrzucone i niesprawdzone
// nie dotykają kubełka. Gdy wpis się nie zapisze, plik jest kasowany od razu, a gdy i to zawiedzie, trafia do kolejki pliki_do_usuniecia.
import { analizujJpeg } from "./jpeg.mjs";
import { moderuj, RE_MODEL } from "./moderacja.mjs";
import { budzetZEnv, stanBudzetu } from "./budzet.mjs";

const LIMIT_BAJTOW = 1048576;
const LIMIT_ZADANIA = 1200000;
const MAKS_ZNAKOW = 280;

const KOMUNIKATY = {
  OK: "Wpis opublikowany.",
  TRESC_PUSTA: "Wpis nie może być pusty.",
  TRESC_ZA_DLUGA: "Wpis może mieć najwyżej 280 znaków.",
  ZLY_PLIK: "To nie jest zdjęcie JPEG. Wybierz inne zdjęcie.",
  ZA_DUZY_PLIK: "Zdjęcie jest za duże (najwyżej 1 MB).",
  ZA_DUZE_WYMIARY: "Zdjęcie ma za duże wymiary.",
  NIEZALOGOWANY: "Zaloguj się ponownie.",
  ZA_MALO_TRENINGOW: "Wpisy odblokuje pierwszy trening od 1 km.",
  ZDJECIA_NIEDOSTEPNE: "Zdjęcia we wpisach odblokują 3 dni z treningiem i konto starsze niż 3 dni.",
  ZDJECIE_ODRZUCONE: "Tego zdjęcia nie możemy opublikować. Wybierz inne albo opublikuj wpis bez zdjęcia.",
  LIMIT_ZDJEC: "Dziś dodano już 3 zdjęcia. Jutro będzie można znowu.",
  LIMIT_PROB: "Wykorzystano dzisiejsze 5 prób dodania zdjęcia.",
  ODRZUCONE_Z_RZEDU: "Trzy zdjęcia z rzędu zostały odrzucone. Zdjęcia wrócą jutro.",
  WPIS_LIMIT_DOBOWY: "Dziś opublikowano już 10 wpisów.",
  ZDJECIE_NIESPRAWDZONE: "Nie udało się sprawdzić zdjęcia. Możesz opublikować wpis bez zdjęcia albo spróbować później.",
  ZDJECIA_WYLACZONE: "Dodawanie zdjęć jest chwilowo wyłączone. Wpis bez zdjęcia działa normalnie.",
  BLAD: "Coś poszło nie tak. Spróbuj ponownie.",
  METODA: "Nieobsługiwana metoda.",
};
const HTTP = {
  TRESC_PUSTA: 400, TRESC_ZA_DLUGA: 400, ZLY_PLIK: 400, ZA_DUZE_WYMIARY: 400, ZA_DUZY_PLIK: 413, NIEZALOGOWANY: 401,
  ZA_MALO_TRENINGOW: 403, ZDJECIA_NIEDOSTEPNE: 403, ZDJECIE_ODRZUCONE: 422, LIMIT_ZDJEC: 429, LIMIT_PROB: 429,
  ODRZUCONE_Z_RZEDU: 429, WPIS_LIMIT_DOBOWY: 429, ZDJECIE_NIESPRAWDZONE: 503, ZDJECIA_WYLACZONE: 503, BLAD: 500, METODA: 405,
};
const Z_LIMITOW = { uprawnienia: "ZDJECIA_NIEDOSTEPNE", zdjecia_dzis: "LIMIT_ZDJEC", proby_dzis: "LIMIT_PROB", odrzucone_z_rzedu: "ODRZUCONE_Z_RZEDU" };
const Z_BAZY = [
  ["WPIS_LIMIT_DOBOWY", "WPIS_LIMIT_DOBOWY"], ["WPIS_ZDJECIE_LIMIT_DOBOWY", "LIMIT_ZDJEC"], ["WPIS_ZDJECIE_NIEDOSTEPNE", "ZDJECIA_NIEDOSTEPNE"],
  ["WPIS_ZA_MALO_TRENINGOW", "ZA_MALO_TRENINGOW"], ["WPIS_BRAK_KONTA", "ZDJECIA_NIEDOSTEPNE"], ["WPIS_TRESC_PUSTA", "TRESC_PUSTA"],
  ["WPIS_TRESC_ZA_DLUGA", "TRESC_ZA_DLUGA"],
];

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

function json(status, cialo) {
  return new Response(JSON.stringify(cialo), { status, headers: { ...CORS, "Content-Type": "application/json" } });
}
function blad(kod) {
  return json(HTTP[kod] || 500, { ok: false, kod, komunikat: KOMUNIKATY[kod] || KOMUNIKATY.BLAD });
}

/** Ta sama obróbka co btrim(p_tresc, E' \t\r\n') w bazie; długość w znakach (punktach kodowych), jak char_length. */
function przytnij(t) {
  return String(t).replace(/^[ \t\r\n]+|[ \t\r\n]+$/g, "");
}

function konfiguracja(env) {
  const model = String(env.model || "").trim();
  const budzet = budzetZEnv(env.budzet);
  return { klucz: env.klucz || "", model, budzet, wlaczone: Boolean(env.klucz) && RE_MODEL.test(model) && budzet > 0 };
}

async function obsluzGet(uid, deps) {
  const k = konfiguracja(deps.env);
  let l;
  try { l = await deps.baza.limity(uid); } catch (_) { return blad("BLAD"); }
  const wlaczone = k.wlaczone && (await stanBudzetu(deps.baza, k.budzet, deps.teraz())) === "ok";
  return json(200, {
    ok: true, mozna: Boolean(l.mozna) && wlaczone, powod: wlaczone ? (l.powod ?? null) : (l.powod ?? "wylaczone"),
    zdjecia_dzis: l.zdjecia_dzis, proby_dzis: l.proby_dzis, odrzucone_z_rzedu: l.odrzucone_z_rzedu,
    limit_zdjec: l.limit_zdjec, limit_prob: l.limit_prob, limit_odrzucen: l.limit_odrzucen, zdjecia_wlaczone: wlaczone,
  });
}

async function obsluzPost(req, uid, deps) {
  const dl = Number(req.headers.get("content-length") || 0);
  if (dl > LIMIT_ZADANIA) return blad("ZA_DUZY_PLIK");
  let form;
  try { form = await req.formData(); } catch (_) { return blad("ZLY_PLIK"); }
  const surowa = form.get("tresc");
  const tresc = przytnij(typeof surowa === "string" ? surowa : "");
  if (!tresc) return blad("TRESC_PUSTA");
  if ([...tresc].length > MAKS_ZNAKOW) return blad("TRESC_ZA_DLUGA");
  const plik = form.get("zdjecie");
  if (!plik || typeof plik === "string" || typeof plik.arrayBuffer !== "function" || !(plik.size > 0)) return blad("ZLY_PLIK");
  if (plik.size > LIMIT_BAJTOW) return blad("ZA_DUZY_PLIK");

  const k = konfiguracja(deps.env);
  if (!k.wlaczone) return blad("ZDJECIA_WYLACZONE");
  const { baza } = deps;
  let ath, l;
  try {
    ath = await baza.konto(uid);
    if (!ath) return blad("ZDJECIA_NIEDOSTEPNE");
    l = await baza.limity(uid);
  } catch (_) { return blad("BLAD"); }
  if (!l.mozna) {
    await baza.log({ athlete_id: ath, wynik: "limit", powod: String(l.powod || "") });
    return blad(Z_LIMITOW[l.powod] || "ZDJECIA_NIEDOSTEPNE");
  }
  if ((await stanBudzetu(baza, k.budzet, deps.teraz())) !== "ok") {
    await baza.log({ athlete_id: ath, wynik: "budzet" });
    return blad("ZDJECIA_WYLACZONE");
  }

  const jpeg = analizujJpeg(new Uint8Array(await plik.arrayBuffer()));
  if (!jpeg.ok) return blad(jpeg.kod);

  const m = await moderuj({ fetchFn: deps.fetchFn, klucz: k.klucz, model: k.model, bajty: jpeg.bajty, limitMs: deps.limitMs, zegar: deps.zegar });
  const zapisany = await baza.log({ athlete_id: ath, wynik: m.wynik, kategorie: m.kategorie, model: k.model, tok_we: m.tok_we, tok_wy: m.tok_wy, ms: m.ms, powod: m.powod });
  if (!zapisany) return blad("BLAD");
  if (m.wynik === "odrzucone") return blad("ZDJECIE_ODRZUCONE");
  if (m.wynik !== "zatwierdzone") return blad("ZDJECIE_NIESPRAWDZONE");

  const sciezka = uid + "/" + deps.nowyUuid() + ".jpg";
  if (!(await baza.wgraj(sciezka, jpeg.bajty))) {
    await baza.doKolejki([sciezka], "osierocony");
    return blad("BLAD");
  }
  const w = await baza.dodaj(uid, tresc, sciezka, k.model);
  if (!w.id) {
    const usuniete = await baza.usun([sciezka]);
    if (!usuniete) await baza.doKolejki([sciezka], "osierocony");
    const znany = Z_BAZY.find(([prefiks]) => w.blad.startsWith(prefiks + ":"));
    return blad(znany ? znany[1] : "BLAD");
  }
  return json(200, { ok: true, id: w.id, zdjecie_sciezka: sciezka, komunikat: KOMUNIKATY.OK });
}

/** deps: { wymagajUsera(req), baza, env: { klucz, model, budzet }, fetchFn, teraz(), zegar(), nowyUuid(), limitMs } */
async function obsluz(req, deps) {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "GET" && req.method !== "POST") return blad("METODA");
  const user = await deps.wymagajUsera(req);
  if (!user || !user.id) return blad("NIEZALOGOWANY");
  try {
    return req.method === "GET" ? await obsluzGet(user.id, deps) : await obsluzPost(req, user.id, deps);
  } catch (_) {
    return blad("BLAD");
  }
}

export { obsluz, KOMUNIKATY, HTTP, LIMIT_BAJTOW };
