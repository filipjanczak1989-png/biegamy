// wpis-zdjecie (E2): budżet moderacji jak w Okienku. Koszt miesiąca = tokeny z wpisy_zdjecia_log od 1. dnia miesiąca (Warszawa)
// × cena modelu zapisanego w wierszu. MODERACJA_BUDZET_USD: brak, zero albo nie liczba = zdjęcia wyłączone (decyzja D12).
// Przy ≥ 80 % jeden wiersz 'budzet80' na miesiąc (bez konta), przy ≥ 100 % zdjęcia wyłączone dla wszystkich do końca miesiąca.
// Ceny za 1 mln tokenów (wejście, wyjście; myślenie liczy się w wyjściu). Nieznany model liczony drożej niż każdy znany.
const CENY = {
  "claude-opus-5-5": [4, 20],
  "claude-sonnet-5-5": [2, 10],
  "claude-haiku-5-5": [0.1, 0.5],
};
const CENA_NIEZNANEGO = [10, 50];
const PROG_OSTRZEZENIA = 0.8;

const FMT_WAW = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Warsaw", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** Północ 1. dnia bieżącego miesiąca w Warszawie, jako ISO w UTC. Warszawa ma +1 albo +2, sprawdzamy oba (jak poczatekDniaWaw w Okienku). */
function poczatekMiesiacaWaw(teraz) {
  const p = Object.fromEntries(FMT_WAW.formatToParts(teraz).map((x) => [x.type, x.value]));
  const d = p.year + "-" + p.month + "-01";
  const polnocUtc = Date.parse(d + "T00:00:00Z");
  for (const h of [1, 2]) {
    const t = new Date(polnocUtc - h * 3600000);
    const q = Object.fromEntries(FMT_WAW.formatToParts(t).map((x) => [x.type, x.value]));
    if (q.year + "-" + q.month + "-" + q.day === d && q.hour === "00" && q.minute === "00") return t.toISOString();
  }
  throw new Error("poczatekMiesiacaWaw");
}

function kosztUsd(wiersze) {
  let s = 0;
  for (const w of wiersze || []) {
    const [we, wy] = CENY[w.model] || CENA_NIEZNANEGO;
    s += ((Number(w.tok_we) || 0) * we + (Number(w.tok_wy) || 0) * wy) / 1e6;
  }
  return s;
}

function budzetZEnv(tekst) {
  const n = Number(String(tekst ?? "").trim().replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/** → 'ok' | 'wylaczone'. Błąd odczytu logu = 'wylaczone' (fail closed). */
async function stanBudzetu(baza, budzetUsd, teraz) {
  if (!(budzetUsd > 0)) return "wylaczone";
  try {
    const od = poczatekMiesiacaWaw(teraz);
    const koszt = kosztUsd(await baza.logiMiesiaca(od));
    if (koszt >= budzetUsd) return "wylaczone";
    if (koszt >= PROG_OSTRZEZENIA * budzetUsd && !(await baza.jestOstrzezenie(od))) {
      await baza.log({ athlete_id: null, wynik: "budzet80", powod: "budżet: " + koszt.toFixed(2) + " z " + budzetUsd + " USD" });
    }
    return "ok";
  } catch (_) {
    return "wylaczone";
  }
}

export { kosztUsd, budzetZEnv, stanBudzetu, poczatekMiesiacaWaw, CENY, PROG_OSTRZEZENIA };
