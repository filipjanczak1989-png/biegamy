/* ── KOLIZJA IMPORTU Z WPISEM RĘCZNYM ──────────────────────────────────────
   Czysta decyzja: czy aktywność z zegarka jest tym samym treningiem, który
   człowiek już wpisał ręcznie. Bez I/O, bez DOM, bez Deno — żeby dała się
   przetestować z Node tak samo jak działa w Edge Function.

   POWÓD ISTNIENIA. 18.08.2026 Damian podłączył zegarek mając wpisany ręcznie
   dzienniczek. `intervals-sync` deduplikował WYŁĄCZNIE wobec wcześniejszych
   importów (po `external_id`) i o wpisach ręcznych nie wiedział nic — więc
   zaimportował te same biegi drugi raz. 18,5 km wpadło do licznika wyzwania
   podwójnie. Zmierzone: to nie jest incydent jednego konta — pięć osób ma dni
   z obydwoma źródłami, a Damian Bolewski ma ich 62, od kwietnia, i nikt tego
   nie zauważył.

   ⚠️ ZASADA NACZELNA: PRZY WĄTPLIWOŚCI IMPORTUJ OSOBNO, NIGDY NIE ZGADUJ.
   Duplikat jest widoczny — wyjdzie w liczniku, u trenera albo w oczy rzuci się
   samemu zawodnikowi. Błędne scalenie jest NIEWIDOCZNE: dwa różne treningi
   zlewają się w jeden i nikt się nie dowie, bo nie ma czego porównać.
   Dlatego każdy warunek niżej domyka się w stronę „wstaw osobno".

   ⚠️ CZEGO TA REGUŁA NIE ROBI — świadomie, żeby nikt nie uznał sprawy
   za zamkniętą:
     • nie chroni wpisu ręcznego zrobionego PO imporcie (sync widzi tylko stan
       z chwili synchronizacji),
     • nie ma tolerancji czasu startu. Sprawdzone 18.08.2026 na całej bazie:
       ZERO zduplikowanych `external_id`, czyli intervals nie re-eksportuje
       aktywności pod nowym ID. Tolerancja ±90 s leczyłaby zjawisko, którego
       nie ma, a zjadałaby po cichu realnie różne aktywności zaczęte blisko
       siebie (u Natalii 15.08 dwie aktywności dzieli 1,5 godziny, ale
       u kogoś na siłowni odstęp bywa minutowy). */

/* REGUŁA OD 8.12.2026 (blizna-541, decyzja Filipa po raporcie dubli, blizna-534). Dopasowanie TYLKO jednoznaczne:
   ten sam dzień w Warszawie (wybiera wołający), ta sama klasa (bieg / nie-bieg), dystans równy co do 0,1 km, OBA czasy
   podane i zgodne (różnica ≤ max(2 min, 10 %), ta sama tolerancja co w raporcie dubli) i DOKŁADNIE JEDEN taki wpis
   człowieka. Do 8.12 wystarczał dystans w 5 % bez czasu, ale reguła i tak nie działała: odrzucała każdy wpis z
   `external_id`, a od warstwy D (klucz formularza, external_source='app') ma go każdy wpis z aplikacji, ręczny i OCR;
   do tego intervals-webhook w ogóle jej nie wołał. Raport dubli 8.12: 99 ze 100 par zegarek + człowiek to import PO
   wpisie człowieka. Przy KAŻDEJ wątpliwości (brak czasu, czas różny, dwóch podobnych, wpis już w parze z zegarkiem)
   import idzie osobno jak dotąd. */
/* K2 (23.12.2026, blizna-638): DWA RÓWNE TRENINGI JEDNEGO DNIA. Rano ktoś wpisał z ręki 5 km, wieczorem pobiegł z zegarkiem drugie 5 km. Dzień,
   dystans i czas się zgadzały, więc wieczorny bieg wsiąkał w poranny wpis: znikał z dziennika, statystyk i licznika akcji, a poranek dostawał
   wieczorne tętno. `logged_at` wpisu człowieka tego nie rozstrzygnie, bo to dzień treningu z doklejonym południem. Rozstrzyga `created_at`:
   trening wpisuje się po nim, więc wpis starszy niż KONIEC biegu z zegarka opisuje inny trening. Bez którejś z tych chwil (wpisy sprzed
   16.08.2026 nie mają created_at) nie ma dowodu i reguła działa jak dotąd. Warunek może tylko ODMÓWIĆ scalenia, nigdy go nie dodaje.
   Zostaje jeden przypadek nie do rozróżnienia: zegarek dosłał poranny bieg dopiero po tym, jak człowiek wpisał z ręki wieczorny. */
/* BLIZNA-640 (24.12.2026): ODWROTNY BŁĄD, ten sam bieg policzony dwa razy. Kto wpisuje z ręki dwa równe biegi dnia, dostawał z zegarka trzeci (15 km
   zamiast 10), bo reguła widziała dwa podobne wpisy albo brała poranny, już połączony wpis za parę wieczornego. Ten sam dowód co w K2 działa w drugą
   stronę: wpis starszy niż koniec biegu go nie opisuje, więc nie konkuruje o dopasowanie i nie jest parą innego biegu z zegarka. W takim dniu łączymy
   sami tylko wtedy, gdy po odrzuceniu zostaje DOKŁADNIE JEDEN wpis i powstał najwyżej 2 godziny po tym biegu. W każdym innym razie bieg idzie osobno,
   a o tym, czy to ten sam trening, decyduje zawodnik (migracja 20261285, js/powtorki.mjs). */
export const TOLERANCJA_CZASU_S = 120;
export const TOLERANCJA_CZASU_UDZIAL = 0.1;
export const KROTKO_PO_BIEGU_S = 2 * 3600;

/* Czas m:ss albo h:mm:ss na sekundy; inny zapis = null (ta sama reguła co forma_czas_s w bazie, migracja 20261258). */
export function czasS(txt) {
  const s = String(txt == null ? '' : txt).trim();
  if (!/^[0-9]+:[0-9]{2}(:[0-9]{2})?$/.test(s)) return null;
  const c = s.split(':').map(Number);
  return c.length === 3 ? c[0] * 3600 + c[1] * 60 + c[2] : c[0] * 60 + c[1];
}

export function czasZgodny(a, b) {
  const x = czasS(a), y = czasS(b);
  if (x == null || y == null || x <= 0 || y <= 0) return false;
  return Math.abs(x - y) <= Math.max(TOLERANCJA_CZASU_S, TOLERANCJA_CZASU_UDZIAL * Math.max(x, y));
}

/* Dystans co do 0,1 km jako liczba całkowita setek metrów — bez porównywania ułamków dziesiętnych. */
export function km01(x) {
  const n = Number(x);
  return n > 0 ? Math.round(n * 10) : null;
}

/* Chwila tylko z jawną strefą. Napis bez strefy znaczyłby co innego w Deno i co innego na laptopie, więc niczego nie dowodzi. */
const ZE_STREFA = /(?:[zZ]|[+-]\d{2}:?\d{2})$/;
const chwilaMs = (v) => {
  const s = String(v == null ? '' : v).trim(), t = ZE_STREFA.test(s) ? Date.parse(s) : NaN;
  return Number.isFinite(t) ? t : null;
};

/* Ile sekund po końcu biegu powstał wpis człowieka (ujemne = przed końcem). Bez którejś z chwil: null, czyli brak dowodu. */
function poBieguS(wpis, akt) {
  const kiedy = chwilaMs(wpis && wpis.created_at), start = chwilaMs(akt && akt.start), czas = czasS(akt && akt.duration);
  return kiedy != null && start != null && czas != null ? (kiedy - start) / 1000 - czas : null;
}

/* Czy wpis człowieka powstał, zanim ten bieg się skończył. TOLERANCJA_CZASU_S to zapas na różnicę zegarów zegarka i bazy. */
export function wpisanyPrzedKoncem(wpis, akt) {
  const po = poBieguS(wpis, akt);
  return po != null && po < -TOLERANCJA_CZASU_S;
}

const zZegarka = (k) => String(k.source || '') === 'intervals' || String(k.external_source || '') === 'intervals';

/* Warunek zapisu wzbogacenia (filtr .or w supabase-js): wpis nadal nie ma pary z zegarkiem. Webhook i synchronizacja działają w tej samej chwili, więc od odczytu
   dnia do zapisu wpis mógł dostać inny bieg. Bez tego warunku drugi zapis nadpisywał pierwszy i bieg znikał. Zero zmienionych wierszy = spóźnieni, bieg idzie osobno. */
export const WPIS_NADAL_WOLNY = 'external_source.is.null,external_source.neq.intervals';

/* K2-A (24.12.2026, audyt Astry): wieczorny bieg z zegarka doszedł przed porannym i stał obok porannego wpisu jako „stara para”, więc poranny bieg
   nie trafiał już do swojego wpisu i dzień miał 15 km zamiast 10. Ten sam dowód co wyżej: wpis starszy niż koniec biegu, który zegarek dodał osobno,
   nie jest jego parą. Do 1.12.2026 18:00 UTC import zapisywał start z przesuniętą strefą (blizna-444, zimą o godzinę), więc starszym wierszom nie ufamy. */
const STREFA_POPRAWIONA = Date.UTC(2026, 11, 1, 18);
const innyBieg = (z, wpis) => String(z.source || '') === 'intervals'
  && (chwilaMs(z.created_at) >= STREFA_POPRAWIONA || chwilaMs(z.logged_at) >= STREFA_POPRAWIONA + 3600e3)
  && wpisanyPrzedKoncem(wpis, { start: z.logged_at, duration: z.duration });

/* 07.10.2026: lista biegowa NIE jest już kopią — idzie z reguly-treningow.mjs (jedyna kopia
   po stronie Deno, porównywana z sb.js przez tools/bramka-reguly.js). Do tego dnia była tu
   TRZECIA kopia, a komentarz twierdził „pilnuje jej tools/sprawdz-run-types.py" — nieprawda:
   bramka pythonowa nie ma wzorca dla .mjs; jedynym strażnikiem był tests/kolizja-importu.test.js.
   Po co lista: żeby nie scalić roweru z biegiem — 15.08 Damian miał ręcznie „Regeneracja
   24,89 km" i z zegarka „Rower 24,89 km" — identyczny dystans, zupełnie inny trening.
   Re-eksport zostaje dla zgodności (test i ewentualni importerzy). */
import { RUN_TYPES, isRunType } from './reguly-treningow.mjs';
export { RUN_TYPES };

export function jestBiegiem(typ) {
  return isRunType(typ);
}

/**
 * @param akt        {{ distance_km:number|null, isRun:boolean, duration:string|null, start:string|null }} aktywność z zegarka; start to chwila
 *                   ze strefą (training_logs.logged_at importu)
 * @param kandydaci  wpisy zawodnika z TEJ SAMEJ doby warszawskiej, dowolnego źródła (także z zegarka: po nich
 *                   rozpoznajemy wpis człowieka, który już ma parę z zegarka — starych par nie ruszamy)
 * @returns {{akcja:'wzbogac'|'wstaw', cel?:string, powod:string}}
 */
export function rozstrzygnijKolizje(akt, kandydaci) {
  const lista = Array.isArray(kandydaci) ? kandydaci : [];

  /* Bez dystansu nie ma czym porównywać. Dotyczy siłowni i większości
     aktywności bez GPS — tam scalenie opierałoby się wyłącznie na dacie,
     a jednego dnia mieści się kilka takich jednostek. */
  const km = Number(akt && akt.distance_km);
  if (!(km > 0)) return { akcja: 'wstaw', powod: 'brak_dystansu' };
  /* Bez czasu z zegarka nie ma czym potwierdzić, że to ten sam trening. */
  if (czasS(akt && akt.duration) == null) return { akcja: 'wstaw', powod: 'brak_czasu' };

  const bieg = !!(akt && akt.isRun), dz = km01(km);
  const tenSamRodzaj = (k) => jestBiegiem(k.training_type) === bieg && km01(k.distance_km) === dz;
  /* Wpisy człowieka tej samej klasy i dystansu, jeszcze bez zegarka. Wpis już wzbogacony ma
     external_source='intervals' (nie: dowolny external_id, bo wpisy z aplikacji mają tam klucz formularza). */
  const podobne = lista.filter((k) => !zZegarka(k) && tenSamRodzaj(k));
  if (!podobne.length) return { akcja: 'wstaw', powod: 'brak_dopasowania' };
  /* ⚠️ WIĘCEJ NIŻ JEDEN PODOBNY = NIEJEDNOZNACZNIE, nawet gdy tylko jeden ma zgodny czas: dwa wpisy o tym samym
     dystansie tego samego dnia to albo dwa realne wyjścia, albo podwójny zapis — a tego stąd nie widać.
     Wyjątek z dowodem (blizna-640): wpis zapisany przed końcem tego biegu na pewno go nie opisuje. */
  const mozliwe = podobne.length > 1 ? podobne.filter((k) => !wpisanyPrzedKoncem(k, akt)) : podobne;
  if (!mozliwe.length) return { akcja: 'wstaw', powod: 'wpis_sprzed_biegu' };
  if (mozliwe.length > 1) return { akcja: 'wstaw', powod: 'wielu_kandydatow' };
  const k = mozliwe[0];
  /* Stara para: tego dnia jest już wiersz z zegarka zgodny z tym wpisem. Nowa aktywność nie jest wtedy jego
     brakującą połową; wpisu nie ruszamy (decyzja Filipa 8.12: istniejących par nie dotykamy). */
  const rowne = lista.filter((z) => zZegarka(z) && tenSamRodzaj(z) && czasZgodny(z.duration, k.duration) && !innyBieg(z, k));
  if (rowne.some((z) => String(z.source || '') === 'intervals')) return { akcja: 'wstaw', powod: 'wpis_ma_juz_pare' };
  if (czasS(k.duration) == null) return { akcja: 'wstaw', powod: 'brak_czasu_wpisu' };
  if (!czasZgodny(akt.duration, k.duration)) return { akcja: 'wstaw', powod: 'czas_rozny' };
  if (wpisanyPrzedKoncem(k, akt)) return { akcja: 'wstaw', powod: 'wpis_sprzed_biegu' };   // K2
  /* Kilka równych wpisów jednego dnia, także już połączonych z zegarkiem: wpis zrobiony długo po tym biegu mógł opisywać inny z nich. Pyta o to karta na Dziś. */
  const po = poBieguS(k, akt);
  if ((podobne.length > 1 || rowne.length) && !(po != null && po <= KROTKO_PO_BIEGU_S)) return { akcja: 'wstaw', powod: 'wpis_dlugo_po_biegu' };
  return { akcja: 'wzbogac', cel: k.id, powod: 'jednoznaczna' };
}

/* Pola, które import WOLNO dopisać do wpisu ręcznego. Świadomie NIE MA tu
   `feel`, `comment`, `attachment_url`, `training_type`, `distance_km`,
   `duration` — to jest wkład człowieka i on wygrywa z telemetrią.
   ⚠️ `external_source:'intervals'` przy `source` innym niż 'intervals' JEST
   ŚLADEM wzbogacenia i to jedyny ślad, jakiego potrzebujemy: kombinacja dziś
   nie występuje ani razu (sprawdzone 18.08.2026 — 4 wiersze mają
   external_source='app', czyli inny mechanizm). Nie zakładamy nowej tabeli ani
   nie doklejamy „[auto]" do notatki zawodnika. */
export const POLA_WZBOGACENIA = [
  'heart_rate', 'pace', 'gap_pace', 'cadence',
  'icu_load', 'icu_intensity', 'elevation_gain', 'calories',
  'icu_stream_types', 'icu_trainer',   // 02.11: telemetria do pomiaru GPS — wzbogacony wpis ręczny też się liczy
  'icu_zrodlo', 'icu_urzadzenie'       // 627b: telemetria z zegarka niesie źródło i urządzenie (podpis „Garmin <model>”)
];

export function zbudujWzbogacenie(wiersz) {
  const out = {};
  for (const p of POLA_WZBOGACENIA) {
    if (wiersz[p] != null) out[p] = wiersz[p];
  }
  out.external_id = wiersz.external_id;
  out.external_source = 'intervals';
  return out;
}
