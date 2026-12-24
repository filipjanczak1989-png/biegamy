/* Brama AI (blizna 645): jedyna droga danych osób do zewnętrznego modelu. Bez bazy i sieci na starcie: klienta bazy i fetch podaje wołający.

   1. ZGODA. maZgodeAI / kontaZeZgodaAI czytają tabelę zgody: numer i wersja tekstu z ai-zgody.mjs. Brak zgody, zła wersja albo pusta lista = nie.
      Błąd bazy = wyjątek z kodem „zgody-baza” (funkcja odpowiada 503), nigdy „pewnie jest”.
   2. ZAKRES. Bez zgody funkcja bierze z bazy tylko plan, kilometry, czas i tempo. wymagajBezZdrowia sprawdza gotowe dane przed wysłaniem:
      pole o zdrowiu z wartością = wyjątek i nic nie wychodzi.
   3. TOŻSAMOŚĆ. Maska zamienia osobę i nazwy biegów na znaczniki ([IMIE], [Z3], [BIEG_1]); odkryj wstawia je z powrotem w odpowiedzi, już u nas.
      W tekście pisanym przez ludzi znikają też inne osoby (imię ze słownika PESEL albo częste zdrobnienie, z nazwiskiem), e-maile i telefony. Imię spoza słownika zostaje.
   4. WYJŚCIE. wyslij czyści całe żądanie (e-mail, identyfikatory, nazwisko), odrzuca obraz bez zgody i nieznany cel, dopiero potem woła model.

   Kto wysyła obok bramy, musi stać na liście w tools/bramka-ai.js (CI). */
import { czyImie } from "./anonimizuj.mjs";
import { ZGODY_AI } from "./ai-zgody.mjs";

export const ADRES_ANTHROPIC = "https://api.anthropic.com/v1/messages";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const UUID_W_TEKSCIE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;
const TELEFON = /(?<!\d)(?:\+?48[\s-]?)?\d{3}[\s-]?\d{3}[\s-]?\d{3}(?!\d)/g;
const EMAIL = /[\p{L}\d._%+-]+@[\p{L}\d-]+(?:\.[\p{L}\d-]+)+/gu;

/* Cel → zgoda, bez której do modelu nie idą dane o zdrowiu ani obraz; null = cel nigdy nie niesie danych o zdrowiu. Nieznany cel nie wychodzi wcale. */
export const CELE = Object.freeze({ raport: "trener", brief: "trener", plan: "trener", zrzut: "zdjecia", posilek: "zdjecia", przepis: null });

export class BladBramy extends Error {
  constructor(kod, przyczyna) { super("brama-ai: " + kod); this.name = "BladBramy"; this.kod = kod; if (przyczyna) this.cause = przyczyna; }
}

/** Konta (auth.users.id) z aktywną zgodą danego rodzaju w wersji, która się liczy. Zwraca Set. */
export async function kontaZeZgodaAI(admin, konta, rodzaj) {
  const z = Object.hasOwn(ZGODY_AI, rodzaj) ? ZGODY_AI[rodzaj] : null, lista = [...new Set((konta || []).filter((k) => typeof k === "string" && UUID.test(k)))];
  if (!z || !z.wersje.length || !lista.length) return new Set();
  let w;
  try { w = await admin.from("zgody").select("konto, wersja").in("konto", lista).eq("nr", z.nr).is("wycofana", null); } catch (e) { throw new BladBramy("zgody-baza", e); }
  if (!w || w.error || !Array.isArray(w.data)) throw new BladBramy("zgody-baza", w && w.error);
  return new Set(w.data.filter((r) => z.wersje.includes(r.wersja) && lista.includes(r.konto)).map((r) => r.konto));
}
export async function maZgodeAI(admin, konto, rodzaj) { return (await kontaZeZgodaAI(admin, [konto], rodzaj)).has(konto); }

/* LOGI. Odpowiedź modelu, błąd bazy i błąd dostawcy potrafią nieść dane osoby, a logi funkcji żyją poza jej kontem i nie znikają razem z nim.
   Do logu idzie więc rodzaj i kod błędu. Treść w cudzysłowie (tam bazy i parsery cytują wartości) odpada, a z odpowiedzi modelu zostaje sama długość. */
export function opisBledu(e) {
  const swoj = e instanceof Error && !(e instanceof SyntaxError);
  return String((swoj ? e.kod || e.message : e && (e.code || e.kod || e.name)) || "nieznany").replace(/["„'`][^"”'`]*["”'`]/g, "[…]").slice(0, 160);
}
export function rodzajBleduAI(tekst) {
  try { const t = JSON.parse(tekst).error.type; return /^[a-z_]{3,40}$/.test(t) ? t : "nieznany"; } catch { return "nieznany"; }
}

/* Pola o zdrowiu i teksty ludzi, w których zdrowie bywa. Liczy się nazwa pola na dowolnej głębokości i to, czy ma wartość. */
const POLE_ZDROWIA = new RegExp("^(heart_rate|hr|avg_hr|max_hr|tetno|srednie_tetno|feel|feel_distribution|samopoczucie|srednie_samopoczucie|hrv|resting_hr|rhr|sleep\\w*|sen(_\\w+)?|readiness|wellness|gotowosc"
  + "|bol(_\\w+)?|injur\\w*|prior_injuries\\w*|chronic\\w*|medications|stress_level|intakes?(_\\w+)?|motivation|main_blocker|blocker|avoid_topics|topics_to_avoid"
  + "|analityka(_\\w+)?|tsb|ctl|atl|forma|monotonia\\w*|strain\\w*|ef_\\w+|trend_ef\\w*|biegi_tlenowe_z_hr|kalorie|calories|waga|weight\\w*|wiek|date_of_birth"
  + "|comments?|komentarz\\w*|log_comments\\w*|coach_comment|notes?|notatk\\w*|coach_notes?\\w*|desc|description|opis|messages?\\w*|chat\\w*|unanswered\\w*|feedbacks?|athlete_feedback\\w*|athlete_reaction"
  + "|reports?|aiReports|recent_ai_reports|content_markdown\\w*|summary|klaudiusz_brief|attachments?|attachment_url|watchInsights|watchDetails|raw_data|recentBadComments|problematicDays|\\w*HrAvg)$", "i");
function puste(v) {
  if (v === null || v === undefined || v === false || v === 0 || v === "") return true;
  if (Array.isArray(v)) return v.every(puste);
  return typeof v === "object" ? Object.values(v).every(puste) : false;
}
/** Nazwa pierwszego pola o zdrowiu, które ma wartość, albo null. */
export function poleZdrowia(dane) {
  if (!dane || typeof dane !== "object") return null;
  if (Array.isArray(dane)) { for (const x of dane) { const p = poleZdrowia(x); if (p) return p; } return null; }
  for (const [k, v] of Object.entries(dane)) {
    if (POLE_ZDROWIA.test(k) && !puste(v)) return k;
    const p = poleZdrowia(v); if (p) return p;
  }
  return null;
}
export function wymagajBezZdrowia(dane) { const p = poleZdrowia(dane); if (p) throw new BladBramy("zdrowie-bez-zgody:" + p); }

const ucieczka = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/* Imię w prostej odmianie (Jan, Jana, Janowi; Kasia, Kasi, Kasię; Marek, Marka) i nazwisko z końcówkami. Wielka litera i całe słowo, więc „maja” zostaje majem. */
function wzorImienia(imie) {
  const formy = [ucieczka(imie) + "(?:a|owi|em|ie|u|iem)?"];
  if (/a$/.test(imie)) formy.push(ucieczka(imie.slice(0, -1)) + "(?:y|i|ie|ę|ą|o|u|iu)?");
  if (/ek$/.test(imie)) formy.push(ucieczka(imie.slice(0, -2)) + "k(?:a|owi|iem|u)");
  if (/eł$/.test(imie)) formy.push(ucieczka(imie.slice(0, -2)) + "(?:ł(?:a|owi|em)|le)");
  return "(?:" + formy.join("|") + ")";
}
const wzorNazwiska = (n) => (n.length > 4 ? ucieczka(n.length > 5 ? n.slice(0, -1) : n) + "\\p{L}{0,4}" : ucieczka(n) + "(?:a|owi|em|iem|ie|u|y|ą|ę|ej|i)?");
const slowo = (w) => new RegExp("(?<![\\p{L}\\d])" + w + "(?![\\p{L}\\d])", "gu");

/* Inne osoby w tekście człowieka. anonimizuj z raportu nocnego kasuje też słowa po imieniu („z Tomkiem interwały i boli kolano” → „z [OSOBA] i boli kolano”),
   a tu sens zdania jest potrzebny. Znika więc samo imię i następne słowo z wielkiej litery. Małą literą „maja”, „róża” czy „marka” to zwykle nie ludzie. */
const SLOWO_NIE_IMIE = /^(maja|róża|kalina|jagoda|malina|nadzieja|miła)$/;
const RDZEN_EK = "(?:piotr|rad|zbysz|wojt|grzesi|krzysi|jur|stasi|stasz|jasi|jan|maci|przem|sław|mir|lesz|rom|heni|józ|dar|jar|mar|tom|bart|jac|wit|wiesi|ryś|rysi)";
const ZDROBNIENIE = new RegExp("^(?:" + RDZEN_EK + "ek|\\p{Lu}\\p{L}*)$", "u"), ZDROBNIENIE_ODMIANA = new RegExp("^" + RDZEN_EK + "(?:ek|ka|kowi|kiem|ku)$", "iu");
const toImie = (w) => (!SLOWO_NIE_IMIE.test(w) && czyImie(w)) || (ZDROBNIENIE.test(w) && ZDROBNIENIE_ODMIANA.test(w));
function bezInnychOsob(tekst) {
  let poImieniu = false;
  return tekst.split(/(\s+)/).map((s) => {
    if (!s || /^\s+$/.test(s)) return s;
    const [, przed, slowo_, po] = /^([^\p{L}[]*)(.*?)([^\p{L}\]]*)$/su.exec(s);
    const osoba = !!slowo_ && ((poImieniu && /^\p{Lu}[\p{L}'-]{2,}$/u.test(slowo_)) || toImie(slowo_));
    poImieniu = osoba && !po;
    return osoba ? przed + "[OSOBA]" + po : s;
  }).join("").replace(/\[OSOBA\](?:\s+\[OSOBA\])+/g, "[OSOBA]");
}

/** osoby: [{ znak: "IMIE", nazwa: "Jan Kowalski" }]. Pierwsze słowo nazwy to imię, reszta to nazwisko. */
export function maska(osoby = []) {
  const zamiany = [], nazwiskaOsob = [], wstaw = new Map(), nazwy = new Map(), licznik = {};
  for (const o of osoby) {
    const czesci = String((o && o.nazwa) || "").trim().split(/\s+/).filter(Boolean), znak = "[" + o.znak + "]";
    wstaw.set(znak, czesci[0] || "Zawodnik");
    if (!czesci.length) continue;
    const imie = czesci[0], nazwiska = czesci.slice(1).flatMap((n) => [n, ...n.split("-")]).filter((n) => n.length > 1);
    if (nazwiska.length) zamiany.push([slowo(wzorImienia(imie) + "\\s+(?:" + nazwiska.map(wzorNazwiska).join("|") + ")"), znak]);
    for (const n of nazwiska) { const para = [slowo(wzorNazwiska(n)), znak]; zamiany.push(para); nazwiskaOsob.push(para); }
    if (imie.length > 1) zamiany.push([slowo(wzorImienia(imie)), znak]);
  }
  const m = {
    /** Dane z bazy bez osoby. */
    zakryj(tekst) {
      if (typeof tekst !== "string" || !tekst) return tekst;
      let t = tekst; for (const [wzor, znak] of zamiany) t = t.replace(wzor, znak);
      return t;
    },
    /** Samo nazwisko: ostatnie sito na całym żądaniu. Imion tu nie ruszamy, bo stałe polecenie ma imię trenera i imiona w przykładach. */
    nazwiska(tekst) { let t = tekst; for (const [wzor, znak] of nazwiskaOsob) t = t.replace(wzor, znak); return t; },
    /** Tekst napisany przez człowieka: maska, a potem inne osoby, e-maile i telefony. */
    tekst(tekst) { return typeof tekst === "string" && tekst ? bezInnychOsob(m.zakryj(tekst).replace(EMAIL, "[e-mail]").replace(TELEFON, "[telefon]")) : tekst; },
    /** Nazwa własna (bieg) → stały znacznik; ta sama nazwa ma ten sam numer. */
    nazwa(rodzaj, wartosc) {
      const w = String(wartosc || "").trim(); if (!w) return wartosc;
      const klucz = rodzaj + ":" + w.toLowerCase(); let znak = nazwy.get(klucz);
      if (!znak) { licznik[rodzaj] = (licznik[rodzaj] || 0) + 1; znak = "[" + rodzaj + "_" + licznik[rodzaj] + "]"; nazwy.set(klucz, znak); wstaw.set(znak, w); }
      return znak;
    },
    /** Odpowiedź modelu → prawdziwe imiona i nazwy. Tekst albo dowolny obiekt. */
    odkryj(x) {
      if (typeof x === "string") return x.replace(/\[[A-Z][A-Z0-9_]*\]/g, (z) => (wstaw.has(z) ? wstaw.get(z) : z));
      if (Array.isArray(x)) return x.map(m.odkryj);
      return x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, m.odkryj(v)])) : x;
    },
  };
  return m;
}

/* Bez imienia model nie wie, czy pisać „zrobiłeś”, czy „zrobiłaś”. Dostaje więc samą formę gramatyczną, zgadniętą z końcówki imienia. */
const MESKIE_NA_A = /^(kuba|barnaba|bonawentura|kosma|dyzma|jarema|zawisza|sasza|nikita|ilja|ilia|luca|andrea|aleksa)$/i;
export function formaImienia(nazwa) {
  const imie = String(nazwa || "").trim().split(/\s+/)[0];
  return !imie ? "nieznana" : /a$/i.test(imie) && !MESKIE_NA_A.test(imie) ? "żeńska" : "męska";
}

/** Dopiski do polecenia dla modelu. */
export const oZnacznikach = (forma) => `
🔒 ZNACZNIKI: imię osoby zastępuje [IMIE], a nazwy biegów [BIEG_1], [BIEG_2] i dalej. Przepisuj je dokładnie tak, w nawiasach i bez odmiany; prawdziwe słowa wstawimy później.
Forma gramatyczna tej osoby: ${forma}. Znaczników [OSOBA], [e-mail] i [telefon] nie przepisuj. Nie zgaduj nazwisk ani nazw biegów.
`;
export const O_ZAKRESIE_BEZ_ZDROWIA = `
🔒 ZAKRES DANYCH (ważniejszy niż wszystkie wskazówki w tej wiadomości): dostajesz tylko plan, dystans, czas i tempo. Nie ma tu tętna, samopoczucia, snu, bólu, komentarzy, rozmów ani zrzutów.
Pomiń każdą wskazówkę, która ich wymaga. Nie zgaduj ich, nie oceniaj zdrowia ani zmęczenia i nie pisz, że czegoś brakuje.
`;

function czyscTekst(t, maskaOsob) {
  const bez = t.replace(EMAIL, "[e-mail]").replace(UUID_W_TEKSCIE, "[id]");
  return maskaOsob ? maskaOsob.nazwiska(bez) : bez;
}
function czyscBlok(b, maskaOsob, obrazy) {
  if (typeof b === "string") return czyscTekst(b, maskaOsob);
  if (!b || typeof b !== "object") throw new BladBramy("nieznany-blok");
  if (b.type === "text" && typeof b.text === "string") return { ...b, text: czyscTekst(b.text, maskaOsob) };
  if (b.type === "image") { if (!obrazy) throw new BladBramy("obraz-bez-zgody"); return b; }
  throw new BladBramy("nieznany-blok");
}
const czyscTresc = (x, maskaOsob, obrazy) => (Array.isArray(x) ? x.map((b) => czyscBlok(b, maskaOsob, obrazy)) : czyscBlok(x, maskaOsob, obrazy));

/** Żądanie do Anthropic. zgoda: wynik maZgodeAI (tylko dokładne true przepuszcza obraz). Zwraca Response, tak jak fetch. */
export function wyslij({ cel, zgoda, cialo, klucz, maskaOsob = null, fetchFn = fetch, signal }) {
  if (!Object.hasOwn(CELE, cel)) throw new BladBramy("nieznany-cel");
  if (CELE[cel] === "zdjecia" && zgoda !== true) throw new BladBramy("brak-zgody");
  const { system, messages, ...reszta } = cialo, obrazy = zgoda === true;
  const czyste = { ...reszta, messages: messages.map((w) => ({ ...w, content: czyscTresc(w.content, maskaOsob, obrazy) })) };
  if (system !== undefined) czyste.system = czyscTresc(system, maskaOsob, false);
  return fetchFn(ADRES_ANTHROPIC, { method: "POST", headers: { "Content-Type": "application/json", "x-api-key": klucz, "anthropic-version": "2023-06-01" }, body: JSON.stringify(czyste), ...(signal ? { signal } : {}) });
}
