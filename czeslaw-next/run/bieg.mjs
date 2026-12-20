// Zegar i próbki należą do wywołującego. Czas w ms, dystans w metrach, tempo w s/km.
const PROMIEN = 6371000;
const RAD = Math.PI / 180;
const BRAK_SYGNALU = 15000;
const OKNO_TEMPA = 30000;
const ODSTEP_RAD = 20000;
const dodatnia = (x) => Number.isFinite(x) && x > 0;

// Odległość po powierzchni Ziemi, bez użycia wysokości.
export function metry(a, b) {
  const szer = (b.lat - a.lat) * RAD;
  const dl = (b.lon - a.lon) * RAD;
  const h = Math.sin(szer / 2) ** 2 +
    Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(dl / 2) ** 2;
  return 2 * PROMIEN * Math.asin(Math.sqrt(Math.min(1, h)));
}

function poprawny(p) {
  return Number.isFinite(p.lat) && Math.abs(p.lat) <= 90 &&
    Number.isFinite(p.lon) && Math.abs(p.lon) <= 180 &&
    Number.isFinite(p.dokladnosc) && p.dokladnosc >= 0 && p.dokladnosc <= 30;
}

function sprawdz(plan) {
  if (!Array.isArray(plan) || plan.length > 200) throw new Error('Sprawdź plan.');
  for (const etap of plan) {
    if ((etap.sekundy != null && !dodatnia(etap.sekundy)) ||
        (etap.metry != null && !dodatnia(etap.metry)) ||
        dodatnia(etap.sekundy) === dodatnia(etap.metry)) {
      throw new Error('Wybierz czas albo dystans.');
    }
    for (const zakres of [etap.tempo, etap.tetno]) {
      if (zakres != null && (!Array.isArray(zakres) || zakres.length !== 2 ||
        !zakres.every(dodatnia) || zakres[0] > zakres[1])) throw new Error('Sprawdź zakres.');
    }
  }
}

export function bieg({ plan = [], wznow, teraz = 0 } = {}) {
  sprawdz(plan);
  plan = structuredClone(plan);
  const s = wznow ? structuredClone(wznow) : {
    ms: 0, m: 0, etap: 0, odMs: 0, odM: 0, okrazenia: [], kilometry: [],
    zakonczony: false, sumaBpm: 0, probkiBpm: 0, nadchodzi: false,
  };
  if (![s.ms, s.m, s.odMs, s.odM, s.etap, s.sumaBpm, s.probkiBpm, teraz].every(
    (x) => Number.isFinite(x) && x >= 0,
  ) || !Number.isInteger(s.etap) || s.etap > plan.length ||
      !Array.isArray(s.kilometry) || !Array.isArray(s.okrazenia) ||
      s.odMs > s.ms || s.odM > s.m) throw new Error('Niepoprawny zapis.');

  let pauza = !!wznow && !s.zakonczony;
  let t = teraz;
  let poprzedni = null;
  let ostatnieGPS = teraz;
  let ostatniPuls = teraz;
  let bpm = null;
  let chwilowe = null;
  let okno = [];
  let ostatniaRada = -Infinity;
  let brakGPS = false;
  let brakBpm = false;
  const mowa = [];

  function ostrzez(tekst) {
    if (t - ostatniaRada < ODSTEP_RAD || mowa.length) return;
    mowa.push(tekst);
    ostatniaRada = t;
  }

  function przerwijSlad() {
    poprzedni = null;
    chwilowe = null;
    okno = [];
  }

  function lokalizacja(p) {
    if (!poprawny(p)) {
      ostrzez('Niedokładny pomiar GPS.');
      return;
    }
    if (t - ostatnieGPS >= BRAK_SYGNALU) przerwijSlad();
    if (poprzedni) {
      const dt = t - ostatnieGPS;
      if (dt <= 0) return;
      const d = metry(poprzedni, p);
      // Filtr skoków symulowanego odbiornika, 12 m/s. Do weryfikacji w terenie.
      if (d * 1000 > 12 * dt) {
        ostrzez('Pomijam skok GPS.');
        return;
      }
      chwilowe = d > 0 ? dt / d : null;
      const prog = (s.kilometry.length + 1) * 1000;
      if (s.m + d >= prog) {
        const czas = s.ms - dt + dt * (prog - s.m) / d;
        const odcinek = czas - (s.kilometry.at(-1)?.ms ?? 0);
        s.kilometry.push({ metr: prog, ms: czas, odcinek });
        mowa.push('Kilometr ' + s.kilometry.length + '.');
      }
      s.m += d;
    }
    poprzedni = { lat: p.lat, lon: p.lon };
    ostatnieGPS = t;
    brakGPS = false;
    okno.push({ t, m: s.m });
    while (okno.length > 2 && okno[1].t <= t - OKNO_TEMPA) okno.shift();
  }

  function tempoOkna() {
    const pierwszy = okno[0];
    return pierwszy && s.m > pierwszy.m ? (ostatnieGPS - pierwszy.t) / (s.m - pierwszy.m) : null;
  }

  function wynik() {
    return {
      ...structuredClone(s), pauza, chwilowe, wygladzone: tempoOkna(),
      srednie: s.m ? s.ms / s.m : null, bpm, brakGPS, brakBpm,
      srednieBpm: s.probkiBpm ? Math.round(s.sumaBpm / s.probkiBpm) : null,
      mowa: mowa.splice(0),
    };
  }

  function odcinki() {
    while (plan[s.etap]) {
      const etap = plan[s.etap];
      const pozostalo = etap.sekundy ? etap.sekundy - (s.ms - s.odMs) / 1000 : etap.metry - (s.m - s.odM);
      if (pozostalo > 0) {
        if (!s.nadchodzi && pozostalo <= (etap.sekundy ? 5 : 20)) {
          s.nadchodzi = true;
          mowa.push('Za chwilę koniec odcinka.');
        }
        break;
      }
      s.nadchodzi = false;
      s.odMs = etap.sekundy ? s.odMs + etap.sekundy * 1000 : s.ms;
      s.odM = etap.metry ? s.odM + etap.metry : s.m;
      s.etap++;
      if (plan[s.etap]) mowa.push('Odcinek ' + (s.etap + 1) + '.');
    }
    if (plan.length && s.etap === plan.length) {
      s.zakonczony = true;
      mowa.splice(0, mowa.length, 'Koniec. Dobra robota!');
    }
  }

  function krok(czas, probka = {}) {
    if (!Number.isFinite(czas) || czas < t || s.zakonczony) return wynik();
    if (!pauza) s.ms += czas - t;
    t = czas;
    if (pauza) return wynik();
    if (probka.gps) lokalizacja(probka.gps);
    if (probka.bpm !== undefined && probka.bpm !== null) {
      if (Number.isInteger(probka.bpm) && dodatnia(probka.bpm) && probka.bpm <= 255) {
        bpm = probka.bpm;
        ostatniPuls = t;
        brakBpm = false;
        s.sumaBpm += bpm;
        s.probkiBpm++;
      } else {
        bpm = null;
        ostrzez('Niepewny pomiar tętna.');
      }
    }
    if ((probka.gps === null || t - ostatnieGPS >= BRAK_SYGNALU) && !brakGPS) {
      brakGPS = true;
      przerwijSlad();
      mowa.push('Brak sygnału GPS.');
    }
    if ((probka.bpm === null || t - ostatniPuls >= BRAK_SYGNALU) && !brakBpm) {
      brakBpm = true;
      bpm = null;
      mowa.push('Brak odczytu pulsometru.');
    }

    odcinki();
    const etap = plan[s.etap];
    const tempo = tempoOkna();
    if (etap?.tetno && bpm && bpm > etap.tetno[1]) ostrzez('Tętno powyżej ustalonej strefy.');
    else if (etap?.tetno && bpm && bpm < etap.tetno[0]) ostrzez('Tętno poniżej ustalonej strefy.');
    else if (etap?.tempo && tempo && ostatnieGPS - okno[0].t >= 10000) {
      if (tempo < etap.tempo[0]) ostrzez('Tempo szybsze od planu.');
      if (tempo > etap.tempo[1]) ostrzez('Tempo wolniejsze od planu.');
    }
    return wynik();
  }

  return {
    krok, wynik,
    pauza(czas) {
      const w = krok(czas);
      if (s.zakonczony) return w;
      pauza = true;
      przerwijSlad();
      bpm = null;
      return { ...wynik(), mowa: w.mowa };
    },
    wznow(czas) {
      if (pauza && Number.isFinite(czas) && czas >= t) {
        pauza = false;
        t = ostatnieGPS = ostatniPuls = czas;
      }
      return wynik();
    },
    okrazenie() {
      if (!pauza && !s.zakonczony && s.ms > (s.okrazenia.at(-1)?.ms ?? 0)) {
        s.okrazenia.push({ m: s.m, ms: s.ms });
      }
      return wynik();
    },
    stop(czas) {
      krok(czas);
      s.zakonczony = true;
      pauza = false;
      poprzedni = null;
      return wynik();
    },
    zapis: () => structuredClone(s),
  };
}

// Deterministyczne źródło symulowane na równiku, bez uprawnień urządzenia.
export function symulator(sekunda, tempo = 330, bpm = 140) {
  if (!dodatnia(tempo) || !Number.isFinite(sekunda)) throw new Error('Sprawdź dane symulatora.');
  return {
    gps: { lat: 0, lon: sekunda * 1000 / tempo / PROMIEN / RAD, dokladnosc: 2 },
    bpm,
  };
}
