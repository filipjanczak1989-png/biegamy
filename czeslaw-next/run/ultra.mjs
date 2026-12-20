import { strategia } from './zawody.mjs';
import { bieg } from './bieg.mjs';

// Oficjalny dystans maratonu i dwa dystanse ultra w metrach.
const dlugie = new Map([['maraton', 42195], ['50km', 50000], ['100km', 100000]]);

export function strategiaStartu(ustawienia) {
  const { dystans, tempo, zatwierdzona, przypomnienia = [] } = ustawienia;
  if (zatwierdzona !== true) throw new Error('Zatwierdź strategię i przypomnienia.');
  const metry = dlugie.get(dystans);
  let baza;
  if (!metry) baza = strategia(ustawienia);
  else {
    const plan = [{ metry, tempo: [tempo, tempo] }];
    bieg({ plan });
    if (!Number.isSafeInteger(Math.round(metry * tempo)) || metry * tempo < 1) {
      throw new RangeError('Sprawdź czas docelowy.');
    }
    const miedzyczasy = [];
    for (let od = 0; od < metry; od += 1000) {
      const metr = Math.min(od + 1000, metry);
      miedzyczasy.push({ metr, ms: metr * tempo, odcinek: (metr - od) * tempo });
    }
    baza = { plan, metry, tempo, celMs: metry * tempo, miedzyczasy };
  }
  const unikalne = new Set();
  const lista = [];
  for (const { rodzaj, sekundy, metr } of przypomnienia) {
    if (!['picie', 'jedzenie'].includes(rodzaj) || (sekundy == null) === (metr == null)) {
      throw new RangeError('Wybierz rodzaj i jeden warunek przypomnienia.');
    }
    const pole = metr == null ? 'ms' : 'm';
    const prog = metr == null ? sekundy * 1000 : metr;
    if (!Number.isFinite(metr ?? sekundy) || !Number.isFinite(prog) || prog <= 0 ||
        (pole === 'm' && prog >= baza.metry)) throw new RangeError('Sprawdź próg przypomnienia.');
    const klucz = [rodzaj, pole, prog].join('/');
    if (unikalne.has(klucz)) throw new Error('Powtórzone przypomnienie.');
    unikalne.add(klucz);
    lista.push({ rodzaj, pole, prog });
  }
  return { ...baza, przypomnienia: lista };
}

// Kolejne stany tego samego biegu. Od rozpoczęcia do zatrzymania włącznie.
// Zwracamy zdarzenia z historii, bez wysyłania powiadomień i bez sugerowania dawek.
export function raportStartu(ustawienia, stany) {
  const cel = strategiaStartu(ustawienia);
  const czeka = new Set(cel.przypomnienia);
  const zdarzenia = [];
  let ostatni = { ms: 0, m: 0 };
  let wynikMs = null;
  let luka = false;
  for (const stan of stany) {
    if (ostatni.zakonczony || wynikMs !== null) break;
    if (![stan.ms, stan.m].every(Number.isFinite) || stan.ms < ostatni.ms || stan.m < ostatni.m) {
      throw new RangeError('Sprawdź kolejność próbek.');
    }
    if (stan.brakGPS) luka = true;
    if (stan.m >= cel.metry) {
      const udzial = (cel.metry - ostatni.m) / (stan.m - ostatni.m);
      wynikMs = ostatni.ms + udzial * (stan.ms - ostatni.ms);
    } else if (!stan.pauza && !stan.zakonczony) {
      for (const wpis of czeka) {
        if (wpis.pole === 'm' && stan.brakGPS) continue;
        if (stan[wpis.pole] < wpis.prog) continue;
        zdarzenia.push({ rodzaj: wpis.rodzaj, ms: stan.ms, m: stan.m });
        czeka.delete(wpis);
      }
    }
    ostatni = stan;
  }
  const meta = wynikMs !== null;
  const m = meta ? cel.metry : ostatni.m;
  const ms = wynikMs ?? ostatni.ms;
  const trwa = !(ostatni.zakonczony || ostatni.pauza || ostatni.brakGPS);
  const tempo = m > 0 && ms > 0 ? ms / m : null;
  return {
    meta, m, ms, tempo, luka, zdarzenia, celMs: cel.celMs,
    pozostaloM: cel.metry - m,
    prognozaMs: meta ? wynikMs : trwa && tempo ? tempo * cel.metry : null,
    roznicaMs: m > 0 && !ostatni.brakGPS ? ms - m * cel.tempo : null,
  };
}
