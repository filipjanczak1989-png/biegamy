import { bieg, symulator } from './bieg.mjs';

export const scenariusze = {
  spokojny: [{ nazwa: 'Bieg spokojny', sekundy: 600, tempo: [320, 365], tetno: [110, 150] }],
  kilometr: [{ nazwa: 'Jeden kilometr', metry: 1000 }],
  odcinki: [
    { nazwa: 'Rozgrzewka', sekundy: 60 },
    { nazwa: 'Szybszy odcinek', metry: 200, tempo: [280, 310] },
    { nazwa: 'Odpoczynek', sekundy: 45 },
    { nazwa: 'Szybszy odcinek', metry: 200, tempo: [280, 310] },
    { nazwa: 'Schłodzenie', sekundy: 60 },
  ],
};

export function symulacja(id, zapis) {
  if (!Object.hasOwn(scenariusze, id)) throw new Error('Nieznany scenariusz.');
  const plan = scenariusze[id];
  const silnik = bieg({ plan, wznow: zapis });
  let sekunda = 0;
  let przesuniecie = 0;
  let poczatek = true;
  function krok(ustawienia, ile = 1) {
    const { tempo, puls, brakGPS, brakBpm, skok } = ustawienia;
    if (!Number.isInteger(ile) || ile < 1 || ile > 60) throw new Error('Niepoprawny krok.');
    let stan = silnik.wynik();
    const mowa = [];
    for (let i = 0; i < ile && !stan.zakonczony && !stan.pauza; i++) {
      if (!poczatek) {
        przesuniecie += 1 / tempo;
        sekunda++;
      }
      poczatek = false;
      const p = symulator(przesuniecie, 1, puls);
      if (brakGPS) delete p.gps;
      else if (skok && i === 0) p.gps.lon += 0.1;
      if (brakBpm) delete p.bpm;
      stan = silnik.krok(sekunda * 1000, p);
      mowa.push(...stan.mowa);
    }
    return { ...stan, mowa };
  }
  return {
    krok, plan, wynik: silnik.wynik, zapis: silnik.zapis,
    okrazenie: silnik.okrazenie,
    stop: () => silnik.stop(sekunda * 1000),
    pauza: () => silnik.pauza(sekunda * 1000),
    wznow() {
      poczatek = true;
      return silnik.wznow(sekunda * 1000);
    },
  };
}

export function czas(sekundy) {
  if (!Number.isFinite(sekundy)) return 'brak';
  const s = Math.round(sekundy);
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
