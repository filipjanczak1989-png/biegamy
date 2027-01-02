import { bieg, symulator } from './bieg.mjs';

// Dawki, zakresy i kolejność ustala autor planu. Bez domyślnego zwiększania obciążenia.
export function trening({ rodzaj, etapy, powtorzenia = 1, zatwierdzony }) {
  if (zatwierdzony !== true) throw new Error('Zatwierdź plan przed symulacją.');
  if (!Array.isArray(etapy) || !etapy.length || !Number.isInteger(powtorzenia) ||
      powtorzenia < 1 || powtorzenia * etapy.length > 200) throw new RangeError('Sprawdź liczbę etapów.');
  const cykl = ['fartlek', 'podbiegi', 'przebiezki'].includes(rodzaj);
  if (!cykl && !['czas', 'dystans', 'trener', 'progresywny'].includes(rodzaj)) {
    throw new RangeError('Nieznany trening.');
  }
  if (cykl && (etapy.length < 2 || etapy.length % 2 !== 0)) throw new Error('Dodaj odpoczynek.');
  if (rodzaj === 'progresywny' && (etapy.length < 2 || powtorzenia !== 1)) {
    throw new Error('Sprawdź progresję.');
  }
  const plan = [];
  for (let runda = 1; runda <= powtorzenia; runda++) {
    for (const [i, etap] of etapy.entries()) {
      const { sekundy, metry, tempo, tetno, nachylenie } = etap;
      if ((rodzaj === 'czas' && !sekundy) || (rodzaj === 'dystans' && !metry)) {
        throw new Error('Sprawdź jednostkę etapu.');
      }
      const praca = cykl && i % 2 === 0;
      if (praca && rodzaj === 'podbiegi' && !(Number.isFinite(nachylenie) && nachylenie > 0)) {
        throw new Error('Podaj nachylenie podbiegu w procentach.');
      }
      if (rodzaj === 'progresywny' && (!tempo || (i > 0 &&
          !(tempo[0] < etapy[i - 1].tempo[0] && tempo[1] < etapy[i - 1].tempo[1])))) {
        throw new Error('Sprawdź progresję tempa.');
      }
      const faza = cykl ? (praca ? 'praca' : 'odpoczynek') : 'etap';
      const wynik = { faza, runda };
      if (sekundy != null) wynik.sekundy = sekundy;
      if (metry != null) wynik.metry = metry;
      if (tempo != null) wynik.tempo = [...tempo];
      if (tetno != null) wynik.tetno = [...tetno];
      if (praca && rodzaj === 'podbiegi') wynik.nachylenie = nachylenie;
      plan.push(wynik);
    }
  }
  // Wspólny walidator czasu, dystansu i zakresów w silniku Run.
  bieg({ plan });
  return plan;
}

// Czyste odtworzenie skończonej listy próbek sekundowych, od t = 0.
// Nachylenie jest opisem planu. Symulator GPS nie mierzy wysokości.
export function odtworz(ustawienia, probki) {
  const plan = trening(ustawienia);
  const sesja = bieg({ plan });
  const zmiany = [];
  let stan = sesja.wynik();
  let km = 0;
  for (const [i, p] of probki.entries()) {
    if (stan.zakonczony) break;
    if (i > 0) {
      if (!Number.isFinite(p.tempo) || p.tempo <= 0) throw new RangeError('Sprawdź tempo próbki.');
      km += 1 / p.tempo;
    }
    const probka = {};
    if (!p.brakGPS) probka.gps = symulator(km, 1).gps;
    if (p.bpm != null) probka.bpm = p.bpm;
    const etap = stan.etap;
    stan = sesja.krok(i * 1000, probka);
    if (stan.etap !== etap) zmiany.push({ zakonczonyEtap: etap + 1, ms: stan.ms, m: stan.m });
  }
  return { plan, zmiany, stan };
}
