// Jednostki jak w bieg.mjs. Tempo w s/km, tętno w uderzeniach na minutę.
// Cztery indywidualne granice oddzielają pięć stref od lekkiej do intensywnej.
const dodatnia = (x) => Number.isFinite(x) && x > 0;
const puls = (x) => Number.isInteger(x) && x > 0 && x <= 255;

function strefa(wartosc, progi, tetno) {
  const poprawna = tetno ? puls : dodatnia;
  const osiaga = tetno ? (x, y) => x >= y : (x, y) => x <= y;
  if (!Array.isArray(progi) || progi.length !== 4) throw new RangeError('Podaj cztery progi.');
  let numer = 1;
  for (const [i, prog] of progi.entries()) {
    if (!poprawna(prog) || (i > 0 && osiaga(progi[i - 1], prog))) {
      throw new RangeError('Sprawdź wartości i kolejność progów.');
    }
    if (poprawna(wartosc) && osiaga(wartosc, prog)) numer++;
  }
  return poprawna(wartosc) ? numer : null;
}

// Wejściem jest wynik kroku symulacji. Bez odczytu nie przypisujemy strefy.
export function strefy(stan, progi) {
  const przerwa = stan.pauza || stan.zakonczony;
  return {
    tetno: strefa(przerwa || stan.brakBpm ? null : stan.bpm, progi.tetno, true),
    tempo: strefa(przerwa || stan.brakGPS ? null : stan.wygladzone, progi.tempo, false),
  };
}

// Półmaraton ma 21 097,5 m. Ostatnie 97,5 m to osobny odcinek.
// Wartość w s/km razy metry daje czas w ms, bez zaokrąglania kolejnych kilometrów.
const dystanse = new Map([['5km', 5000], ['10km', 10000], ['polmaraton', 21097.5]]);

export function strategia({ dystans, tempo, zatwierdzona }) {
  const metry = dystanse.get(dystans);
  if (!metry || !dodatnia(tempo) || !Number.isSafeInteger(Math.round(tempo * metry)) ||
      tempo * metry < 1) throw new RangeError('Sprawdź dystans i tempo docelowe.');
  const miedzyczasy = [];
  let od = 0;
  while (od < metry) {
    const metr = Math.min(od + 1000, metry);
    miedzyczasy.push({ metr, ms: metr * tempo, odcinek: (metr - od) * tempo });
    od = metr;
  }
  // Szkic można obejrzeć, ale dopiero po potwierdzeniu zwracamy plan dla bieg().
  const plan = zatwierdzona === true ? [{ metry, tempo: [tempo, tempo] }] : null;
  return { metry, tempo, celMs: metry * tempo, miedzyczasy, plan };
}

// Dodatnia różnica oznacza stratę do planu. Prognoza zakłada utrzymanie
// dotychczasowego średniego tempa. Czas symulatora nie zawiera pauz.
export function przebieg(ustawienia, stan) {
  const { metry, tempo, plan, miedzyczasy } = strategia(ustawienia);
  if (!plan) throw new Error('Najpierw zatwierdź strategię.');
  const { m, ms, kilometry } = stan;
  if (![m, ms].every((x) => Number.isFinite(x) && x >= 0) || !Array.isArray(kilometry)) {
    throw new RangeError('Sprawdź wynik symulacji.');
  }
  const wyniki = [];
  let odMs = 0;
  let odM = 0;
  for (const punkt of miedzyczasy) {
    if (punkt.metr > m) break;
    const zapis = kilometry[wyniki.length];
    // Silnik zapisuje pełne kilometry. Na niepełnej końcówce interpolujemy
    // od ostatniego kilometra do pierwszej próbki na mecie lub za nią.
    const czas = punkt.metr % 1000 === 0
      ? (zapis?.metr === punkt.metr ? zapis.ms : null)
      : odMs + (ms - odMs) * ((punkt.metr - odM) / (m - odM));
    if (!dodatnia(czas) || czas <= odMs || czas > ms) throw new RangeError('Sprawdź międzyczasy.');
    wyniki.push({ metr: punkt.metr, ms: czas, odcinek: czas - odMs, roznicaMs: czas - punkt.ms });
    odM = punkt.metr;
    odMs = czas;
  }
  const meta = m >= metry;
  const pomiar = !stan.brakGPS && !stan.pauza && (meta || !stan.zakonczony) && m > 0 && ms > 0;
  const prognozaMs = meta ? odMs : ms / m * metry;
  return {
    meta,
    wyniki,
    pozostaloM: Math.max(0, metry - m),
    prognozaMs: pomiar && Number.isFinite(prognozaMs) ? prognozaMs : null,
    roznicaMs: pomiar ? (meta ? wyniki.at(-1).roznicaMs : ms - m * tempo) : null,
  };
}
