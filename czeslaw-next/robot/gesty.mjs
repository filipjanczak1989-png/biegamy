// Wyłącznie wartości ilustracji w przedziale 0..1. Bez jednostek fizycznych.
// Kolejność to uniesienie i zgięcie lewej ręki, potem prawej. Czas w ms.
const spoczynek = [0, 0, 0, 0, 0];
const gesty = new Map([
  ['machanie', [spoczynek, [600, 0.8, 0.4, 0, 0], [900, 0.8, 0.9, 0, 0],
    [1200, 0.8, 0.4, 0, 0], [1500, 0.8, 0.9, 0, 0], [2200, 0, 0, 0, 0]]],
  ['wskazanie', [spoczynek, [700, 0.6, 0.1, 0, 0], [1700, 0.6, 0.1, 0, 0], [2400, 0, 0, 0, 0]]],
  ['powitanie', [spoczynek, [650, 0.45, 0.6, 0.45, 0.6], [1100, 0.45, 0.6, 0.45, 0.6],
    [1750, 0, 0, 0, 0]]],
  ['gratulacje', [spoczynek, [800, 0.95, 0.25, 0.95, 0.25], [1300, 0.95, 0.25, 0.95, 0.25],
    [2100, 0, 0, 0, 0]]],
]);

export function poczatek() {
  return { czas: 0, numer: 0, blokada: false, akcja: null };
}

// Zdarzenia jednej sesji w kolejności dostarczenia. Stop ma pierwszeństwo
// również przy starym numerze. Nie ma kolejki zaległych gestów.
export function zdarzenie(stan, polecenie) {
  const { typ, czas, numer, gest, strona } = polecenie;
  if (typ === 'stop' || typ === 'rozlaczenie') {
    return { ...stan, blokada: true, akcja: null };
  }
  if (!Number.isSafeInteger(czas) || czas < stan.czas) return stan;
  if (stan.blokada) return stan;
  const zakonczona = stan.akcja && czas - stan.akcja.od >= gesty.get(stan.akcja.gest).at(-1)[0];
  const teraz = { ...stan, czas, akcja: zakonczona ? null : stan.akcja };
  if (typ !== 'gest' || !Number.isSafeInteger(numer) || numer <= stan.numer) return teraz;
  teraz.numer = numer;
  if (teraz.akcja || !gesty.has(gest)) return teraz;
  const jednostronny = gest === 'machanie' || gest === 'wskazanie';
  if (jednostronny && strona !== 'lewa' && strona !== 'prawa') return teraz;
  if (!jednostronny && strona !== undefined) return teraz;
  teraz.akcja = { gest, od: czas, zamien: strona === 'prawa' };
  return teraz;
}

export function obraz(stan) {
  if (stan.blokada) return { tryb: 'blokada', lewa: null, prawa: null };
  const akcja = stan.akcja;
  const ramie = (uniesienie = 0, zgiecie = 0) => ({ uniesienie, zgiecie });
  if (!akcja) return { tryb: 'spoczynek', lewa: ramie(), prawa: ramie() };
  const klatki = gesty.get(akcja.gest);
  const t = stan.czas - akcja.od;
  const i = klatki.findIndex(([ms]) => ms > t);
  const a = klatki[i - 1];
  const b = klatki[i];
  const u = (t - a[0]) / (b[0] - a[0]);
  // Łagodne rozpoczęcie i zatrzymanie każdej części gestu.
  const w = u * u * (3 - 2 * u);
  const os = (j) => a[j] + w * (b[j] - a[j]);
  const pierwsze = ramie(os(1), os(2));
  const drugie = ramie(os(3), os(4));
  return {
    tryb: akcja.gest,
    lewa: akcja.zamien ? drugie : pierwsze,
    prawa: akcja.zamien ? pierwsze : drugie,
  };
}
