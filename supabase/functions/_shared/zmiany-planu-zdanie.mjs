// Jedno zdanie do porannego briefu trenera o zmianach, które zawodnicy zrobili w planie (blizna-457; historia zmian: migracja 20261239).
// LICZY JE KOD, nie model: z wierszy plan_zmiany z ostatnich 48 godzin. Bez zmian zdania nie ma (null). Wspólne dla funkcji Edge i testów.
// Czasowniki w czasie teraźniejszym („przesuwa”, „odpuszcza”), bo nie zależą od płci zawodnika.

export const GODZIN = 48, OSOB_MAKS = 3;
const DNI_NA = ['poniedziałek', 'wtorek', 'środę', 'czwartek', 'piątek', 'sobotę', 'niedzielę'];
const czysc = (x, ile) => String(x == null ? '' : x).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, ile);

/** „na piątek” z daty YYYY-MM-DD (dzień tygodnia liczony z samej daty, bez stref). Zła data = ''. */
export function naDzien(data) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(data || ''));
  if (!m) return '';
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  if (Number.isNaN(d.getTime()) || d.getUTCDate() !== +m[3] || d.getUTCMonth() !== +m[2] - 1) return '';   // 30 lutego i miesiąc 13 to nie daty
  return 'na ' + DNI_NA[(d.getUTCDay() + 6) % 7];
}

/** Co zawodnik zrobił, jednym kawałkiem zdania; null dla nieznanego rodzaju zmiany. */
export function opisZmiany(z, typ) {
  const co = czysc(typ, 40) || 'trening', przed = (z && z.przed) || {}, po = (z && z.po) || {};
  if (z.rodzaj === 'przesuniecie') { const d = naDzien(po.date); return 'przesuwa ' + co + (d ? ' ' + d : ''); }
  if (z.rodzaj === 'odpuszczenie') { const p = czysc(po.powod, 80); return 'odpuszcza ' + co + (p ? ' (' + p + ')' : ''); }
  if (z.rodzaj === 'usuniecie') return 'usuwa ' + co;   // rodzaj usuniętego treningu podaje wołający (z historii: przed.type)
  if (z.rodzaj === 'edycja') {
    const km = Object.prototype.hasOwnProperty.call(po, 'distance_km') ? ' (' + (przed.distance_km == null ? '—' : przed.distance_km) + ' → ' + (po.distance_km == null ? '—' : po.distance_km) + ' km)' : '';
    return 'zmienia ' + co + km;
  }
  return null;
}

/** Zdanie albo null. zmiany: wiersze plan_zmiany; imiona: { athlete_id: imię }; typy: { training_id: rodzaj }; trenerUid: konto trenera (jego własnych zmian nie raportujemy).
 * @param {{ zmiany: any, imiona?: Record<string, string>, typy?: Record<string, string>, trenerUid?: string | null, teraz?: number }} wejscie
 * @returns {string | null} */
export function zdanieZmianPlanu({ zmiany, imiona = {}, typy = {}, trenerUid = null, teraz = Date.now() }) {
  const od = teraz - GODZIN * 3600000;
  const swieze = (Array.isArray(zmiany) ? zmiany : []).filter((z) => {
    if (!z || z.cofnieto_at || !z.athlete_id || (trenerUid && z.kto === trenerUid)) return false;
    const t = Date.parse(z.utworzono);
    return Number.isFinite(t) && t >= od && t <= teraz;
  }).sort((a, b) => Date.parse(b.utworzono) - Date.parse(a.utworzono));
  const osoby = [];   // kolejność: od najnowszej zmiany; jedna pozycja na zawodnika
  for (const z of swieze) {
    let o = osoby.find((x) => x.id === z.athlete_id);
    if (!o) { o = { id: z.athlete_id, pierwsza: null, ile: 0 }; osoby.push(o); }
    const opis = opisZmiany(z, typy[z.training_id] || (z.przed && z.przed.type));
    if (!opis) continue;
    o.ile++; if (!o.pierwsza) o.pierwsza = opis;
  }
  const zOpisem = osoby.filter((o) => o.pierwsza);
  if (!zOpisem.length) return null;
  const kawalki = zOpisem.slice(0, OSOB_MAKS).map((o) => (czysc(imiona[o.id], 30) || 'Zawodnik') + ' ' + o.pierwsza + (o.ile > 1 ? ' (+' + (o.ile - 1) + ')' : ''));
  const reszta = zOpisem.length - OSOB_MAKS;
  const ogon = reszta > 0 ? ' i ' + reszta + (reszta === 1 ? ' inna osoba' : reszta < 5 ? ' inne osoby' : ' innych osób') : '';
  return 'Zmiany w planie z ostatnich ' + GODZIN + ' h: ' + kawalki.join(', ') + ogon + '.';
}

/** Licznik na kartę zawodnika w panelu trenera: { athlete_id: liczba niecofniętych zmian zrobionych przez kogoś innego niż trener, z ostatnich 48 h }. */
export function licznikZmian(zmiany, trenerUid, teraz = Date.now()) {
  const od = teraz - GODZIN * 3600000, w = {};
  for (const z of (Array.isArray(zmiany) ? zmiany : [])) {
    if (!z || z.cofnieto_at || !z.athlete_id || (trenerUid && z.kto === trenerUid)) continue;
    const t = Date.parse(z.utworzono); if (!Number.isFinite(t) || t < od || t > teraz) continue;
    w[z.athlete_id] = (w[z.athlete_id] || 0) + 1;
  }
  return w;
}
