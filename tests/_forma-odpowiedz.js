/* blizna-543: odpowiedź funkcji bazy forma_statystyki złożona z wpisów testu (kształt z kontraktu blizny 533).
   Tygodnie od poniedziałku (26), 12 miesięcy, lata od pierwszego wpisu; km i liczba tylko z biegów z dystansem, reszta jako „inne”.
   To jest atrapa na potrzeby testów frontu. Samą regułę bazy pilnuje test 533 (tools/forma-test.sh), nie ten plik. */
'use strict';

function odpowiedzBazy(logi, kiedy, czyBieg) {
  const D = (s) => new Date(s), dz = (d) => d.toISOString().slice(0, 10), t = D(kiedy);
  const dzis = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate())), pon = new Date(dzis.getTime() - ((dzis.getUTCDay() + 6) % 7) * 864e5);
  const bieg = (l) => czyBieg(l.training_type) && l.distance_km > 0;
  const okres = (od, doo) => {
    const w = logi.filter((l) => D(l.logged_at) >= od && D(l.logged_at) < doo), b = w.filter(bieg), inne = w.filter((l) => !bieg(l));
    return { od: dz(od), treningi: w.length, liczba: b.length, km: b.reduce((s, l) => s + l.distance_km, 0), czas_s: null, czas_liczba: 0, przewyzszenie_m: null, przewyzszenie_liczba: 0,
      inne_liczba: inne.length, inne_km: inne.reduce((s, l) => s + (l.distance_km || 0), 0) };
  };
  const tygodnie = [], miesiace = [], lata = [];
  for (let i = 25; i >= 0; i--) { const od = new Date(pon.getTime() - i * 7 * 864e5); tygodnie.push(okres(od, new Date(od.getTime() + 7 * 864e5))); }
  for (let i = 11; i >= 0; i--) miesiace.push(okres(new Date(Date.UTC(dzis.getUTCFullYear(), dzis.getUTCMonth() - i, 1)), new Date(Date.UTC(dzis.getUTCFullYear(), dzis.getUTCMonth() - i + 1, 1))));
  const pierwszy = logi.length ? Math.min(...logi.map((l) => D(l.logged_at).getUTCFullYear())) : dzis.getUTCFullYear() + 1;
  for (let r = pierwszy; r <= dzis.getUTCFullYear(); r++) lata.push(okres(new Date(Date.UTC(r, 0, 1)), new Date(Date.UTC(r + 1, 0, 1))));
  const calosc = okres(new Date(Date.UTC(1990, 0, 1)), new Date(Date.UTC(2200, 0, 1)));
  calosc.od = logi.length ? logi.map((l) => String(l.logged_at).slice(0, 10)).sort()[0] : null;
  return { poziom: 'pelny', dzis: dz(dzis), tydzien: tygodnie[25], poprzedni_tydzien: tygodnie[24], miesiac: miesiace[11],
    rok: okres(new Date(Date.UTC(dzis.getUTCFullYear(), 0, 1)), new Date(Date.UTC(dzis.getUTCFullYear() + 1, 0, 1))), calosc, tygodnie, miesiace, lata, seria_tygodni: 0, najdluzszy_bieg: null, prywatne: null };
}

module.exports = { odpowiedzBazy };
