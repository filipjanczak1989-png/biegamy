/* Zgody konta dla funkcji Edge (blizna 634, paczka 627z). CZYSTE FUNKCJE, bez importów: klienta bazy podaje wołający.
   KONTRAKT dla 624 (analiza treningów, okno 2), wpisany w raporty\okno-2.md 17.12.2026 18:05: nazwy i zachowanie zmieniają się tylko z wpisem tam.

   konto = auth.users.id (to samo co athletes.user_id), NIE athletes.id. Analiza cudzych treningów (trener) pyta o konto ZAWODNIKA.
   Baza: public.ma_zgode(p_konto uuid, p_nr integer), migracja 20261280; wołać może tylko service role, więc `admin` to klient z kluczem serwera.
   Numery: 1 = dane o zdrowiu, 2 = AI z danymi o zdrowiu. Karta „Analiza Czesława” zapisuje oba jednym kliknięciem i przełącznik w profilu wycofuje oba,
   dlatego analiza z tętnem sprawdza obie zgody (maZgodeNaAnalize). Numery 3-7 należą do 627a/b/c. */

const ZGODA = Object.freeze({ ZDROWIE: 1, AI_ZDROWIE: 2 });
const ZGODY_ANALIZY = Object.freeze([ZGODA.ZDROWIE, ZGODA.AI_ZDROWIE]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function bladBazy(przyczyna) {
  const e = new Error("zgody: nie udało się odczytać zgody z bazy");
  e.kod = "zgody-baza";
  if (przyczyna) e.cause = przyczyna;
  return e;
}

/** Czy konto ma wyrażoną i niewycofaną zgodę o numerze nr (liczba całkowita 1-7).
    true tylko przy odpowiedzi bazy dokładnie true. Złe konto albo nr = false bez pytania bazy.
    Błąd bazy albo sieci = wyjątek z polem kod "zgody-baza": funkcja odpowiada wtedy 503, a nie „brak zgody”. */
async function maZgode(admin, konto, nr) {
  if (typeof konto !== "string" || !UUID.test(konto) || !Number.isInteger(nr) || nr < 1 || nr > 7) return false;
  let wynik;
  try {
    wynik = await admin.rpc("ma_zgode", { p_konto: konto, p_nr: nr });
  } catch (e) {
    throw bladBazy(e);
  }
  if (!wynik || wynik.error) throw bladBazy(wynik ? wynik.error : null);
  return wynik.data === true;
}

/** Obie zgody analizy (1 i 2), po kolei; brak pierwszej kończy bez pytania o drugą. Wyjątki jak w maZgode. */
async function maZgodeNaAnalize(admin, konto) {
  for (const nr of ZGODY_ANALIZY) {
    if (!(await maZgode(admin, konto, nr))) return false;
  }
  return true;
}

export { ZGODA, ZGODY_ANALIZY, maZgode, maZgodeNaAnalize };
