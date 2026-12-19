import { zasoby } from './zasoby.mjs';
import { adapterVision } from './adapter.mjs';

const tf = 'https://cdn.jsdelivr.net/npm/@tensorflow/';
const katalog = (nazwa) => tf + 'tfjs-' + nazwa + '@4.22.0/dist/';
const skrypt = (nazwa) => katalog(nazwa) + 'tf-' + nazwa + '.min.js';
const modelUrl = 'https://tfhub.dev/google/tfjs-model/movenet/multipose/lightning/1';
const detekcja = 'https://cdn.jsdelivr.net/npm/@tensorflow-models/pose-detection@2.1.3/dist/pose-detection.min.js';

// Niezależne budżety demonstratora w ms. Wolny transfer wag nie skraca
// czasu na uprawnienia, uruchomienie sprzętu ani pierwszą próbę ustawienia.
export const limity = Object.freeze({
  zgoda: 45000, podglad: 8000, backend: 20000, model: 75000, klatka: 4000, kalibracja: 15000,
});

function ustawienia(backend, adres) {
  // Tylko stała lokalna ścieżka. Parametr nigdy nie wybiera hosta.
  const lokalnie = adres && new URL(adres).searchParams.get('wagi') === 'lokalne';
  const plik = lokalnie ? new URL('./wagi/model.json', adres).href : modelUrl;
  const pakiety = ['core', 'converter', 'backend-cpu'];
  if (backend !== 'cpu') pakiety.push('backend-' + backend);
  return { backend, modelUrl: plik, wasm: katalog('backend-wasm'), skrypty: [...pakiety.map(skrypt), detekcja] };
}

// Pętla należy wyłącznie do Vision. Do Core wychodzą tylko projekcje z adaptera.
// Czas ładowania, brak klatek i koszty obliczeń mają osobne granice.
export function kamera({ system, wideo, wyslij, awaria, odswiez, blad, adapterVision:podglad }) {
  const logika = globalThis.BM_CZESLAW_KAMERA;
  const pomiar = (podglad ?? adapterVision)((e) => {
    if (e.typ === 'utrata') {
      if (jakosc === 'osoba') jakosc = 'częściowa';
    } else {
      jakosc = e.faza === 'kalibracja' ? 'kalibracja' : 'pewna';
    }
    return wyslij(e);
  });
  const zas = zasoby(system, blad);
  const teraz = () => system.performance.now();
  const odrzucone = [];
  let stan = 'wyłączona';
  let backend = null;
  let fps = null;
  let ms = null;
  let koniec = false;
  let pauza = false;
  let generacja = 0;
  let zwolnijWatek;
  let tor;
  let ostatniCzas = null;
  let ostatniaKlatka = null;
  let kontrolaWideo = null;
  let ostatniWynik = null;
  let nastepna;
  let limit;
  let zajety = false;
  let proba = 0;
  let stanBackendu = 'wyłączony';
  let model = 'wyłączony';
  let jakosc = 'brak pomiaru';
  let terminKalibracji = null;
  let przekroczono = false;
  function kalibruj() {
    terminKalibracji = teraz() + limity.kalibracja;
    przekroczono = false;
  }

  function stop(powod = 'wyłączona') {
    if (koniec) return;
    koniec = true;
    stan = powod;
    if (stanBackendu !== 'błąd') stanBackendu = 'wyłączony';
    if (!model.startsWith('błąd')) model = 'wyłączony';
    jakosc = 'brak pomiaru';
    przekroczono = false;
    generacja++;
    pomiar.stop();
    zas.stop();
    wideo.srcObject = null;
    fps = null;
  }

  function przerwij(powod) {
    if (koniec) return;
    blad();
    stop(powod);
    awaria();
  }

  function utrata() {
    generacja++;
    ostatniWynik = null;
    fps = null;
    if (!pauza) {
      jakosc = 'brak pomiaru';
      pomiar.probka([], teraz());
    }
  }

  function sprawdz() {
    if (koniec) return;
    // Podgląd może działać długo przed pierwszą klatką detektora.
    if (!tor.muted && wideo.readyState >= 2 && wideo.currentTime !== kontrolaWideo) {
      kontrolaWideo = wideo.currentTime;
      ostatniaKlatka = teraz();
      if (stan === 'blokada') {
        stan = 'aktywna';
        odswiez();
      }
    }
    if (!pauza && model === 'gotowy' && terminKalibracji !== null && teraz() >= terminKalibracji) {
      przekroczono = true;
      terminKalibracji = null;
      blad();
      odswiez();
    }
    if (!pauza && (tor.muted || teraz() - ostatniaKlatka > 2000)) {
      if (stan !== 'blokada') {
        stan = 'blokada';
        blad();
        utrata();
        odswiez();
      }
    }
    zas.pozniej(sprawdz, 500);
  }

  function zmienBackend() {
    if (koniec) return;
    blad();
    utrata();
    zwolnijWatek?.();
    odrzucone.push(backend);
    uruchom();
  }

  function uruchom() {
    if (koniec) return;
    backend = logika.wybierzBackend(odrzucone);
    if (!backend) {
      if (stanBackendu === 'uruchamianie') stanBackendu = 'błąd';
      else model = model === 'gotowy' ? 'błąd analizy' : 'błąd ładowania';
      stop();
      awaria();
      return;
    }
    stanBackendu = 'uruchamianie';
    model = 'oczekuje';
    terminKalibracji = null;
    przekroczono = false;
    ms = null;
    zajety = false;
    const numer = ++proba;
    let watek;
    try {
      watek = new system.Worker('./detektor.js');
    } catch {
      zmienBackend();
      return;
    }
    let gotowy = false;
    let poczatek;
    let znacznik;
    const aktualny = () => !koniec && numer === proba;
    zwolnijWatek = zas.dodaj(() => {
      limit?.();
      nastepna?.();
      watek.onmessage = null;
      watek.onerror = null;
      watek.terminate();
    });
    function zaplanuj(ile = 0) {
      nastepna?.();
      if (aktualny() && !pauza && !zajety && gotowy) {
        const minimum = logika.odstep(backend, ile);
        const czas = system.odstep?.(minimum, ile, backend) ?? minimum;
        nastepna = zas.pozniej(petla, Math.max(minimum, czas));
      }
    }
    wznowPetle = zaplanuj;

    async function petla() {
      if (!aktualny() || zajety || pauza) return;
      const t = teraz();
      if (tor.muted || wideo.readyState < 2 || wideo.currentTime === ostatniCzas ||
          (poczatek !== undefined && t - poczatek < logika.odstep(backend, 0))) {
        zaplanuj();
        return;
      }
      ostatniCzas = wideo.currentTime;
      ostatniaKlatka = poczatek = t;
      zajety = true;
      znacznik = generacja;
      // Również zawieszony transfer bitmapy nie może zawiesić sesji.
      limit = zas.pozniej(bladWatku, limity.klatka);
      let klatka;
      try {
        klatka = await system.createImageBitmap(wideo);
        if (!aktualny() || pauza || znacznik !== generacja) {
          klatka.close();
          if (aktualny()) {
            limit();
            zajety = false;
            zaplanuj();
          }
          return;
        }
        watek.postMessage({ klatka }, [klatka]);
      } catch {
        klatka?.close();
        if (aktualny()) zmienBackend();
      }
    }
    function bladWatku() {
      if (aktualny()) zmienBackend();
    }
    watek.onerror = bladWatku;
    watek.onmessage = ({ data }) => {
      if (!aktualny()) return;
      if (data?.blad) return bladWatku();
      if (data?.backend === backend && stanBackendu === 'uruchamianie') {
        limit();
        stanBackendu = 'gotowy';
        model = 'ładowanie';
        limit = zas.pozniej(bladWatku, limity.model);
        odswiez();
        return;
      }
      if (!gotowy) {
        if (!data?.gotowy || model !== 'ładowanie') return bladWatku();
        gotowy = true;
        model = 'gotowy';
        limit();
        kalibruj();
        zaplanuj();
        odswiez();
        return;
      }
      if (!zajety || !Array.isArray(data?.wynik)) return;
      limit();
      zajety = false;
      const koniecKlatki = teraz();
      ms = koniecKlatki - poczatek;
      if (!pauza && znacznik === generacja && !tor.muted) {
        fps = ostatniWynik !== null && koniecKlatki > ostatniWynik ?
          1000 / (koniecKlatki - ostatniWynik) : null;
        ostatniWynik = koniecKlatki;
        // Próg ciągłości przysiadu z 636. Nie zaliczamy spóźnionej pozycji.
        const osoby = data.wynik;
        const ocena = osoby[0]?.score;
        if (ms > 250) jakosc = 'przeciążenie';
        else if (!osoby.length) jakosc = 'pusto';
        else if (osoby.length > 1) jakosc = 'kilka osób';
        // Roboczy próg całej sylwetki. Dalej obowiązują progi stawów z 636.
        else if (!Number.isFinite(ocena) || ocena < 0.35 || ocena > 1) jakosc = 'niepewna';
        else jakosc = 'osoba';
        // Wyłącznie lokalny obserwator podglądu potrzebuje obrysu całej detekcji.
        const dane = jakosc === 'osoba' ? osoby : [];
        if (podglad) pomiar.probka(dane, poczatek, ms);
        else pomiar.probka(dane[0]?.keypoints ?? [], poczatek);
        if (jakosc === 'pewna') {
          terminKalibracji = null;
          przekroczono = false;
        } else if (terminKalibracji === null && !przekroczono) kalibruj();
      }
      zaplanuj(ms);
      odswiez();
    };
    limit = zas.pozniej(bladWatku, limity.backend);
    try { watek.postMessage(ustawienia(backend, system.location?.href)); } catch { bladWatku(); }
    odswiez();
  }

  let wznowPetle;
  function wstrzymaj(czy) {
    if (koniec || pauza === czy) return;
    pauza = czy;
    generacja++;
    nastepna?.();
    pomiar.pauza(czy);
    fps = ostatniWynik = null;
    jakosc = czy ? 'pauza' : 'brak pomiaru';
    if (!czy && model === 'gotowy') kalibruj();
    ostatniaKlatka = teraz();
    if (!czy) wznowPetle?.();
  }

  async function start() {
    if (koniec || stan !== 'wyłączona') return;
    stan = 'pytanie o zgodę';
    const zgoda = zas.pozniej(() => przerwij('czas zgody'), limity.zgoda);
    odswiez();
    try {
      const strumien = await system.navigator.mediaDevices.getUserMedia({
        audio: false, video: { width: { exact: 640 }, height: { exact: 480 } },
      });
      if (koniec) {
        for (const t of strumien.getTracks()) t.stop();
        return;
      }
      zgoda();
      stan = 'start podglądu';
      for (const t of strumien.getTracks()) zas.dodaj(() => t.stop());
      [tor] = strumien.getVideoTracks();
      if (!tor || tor.readyState === 'ended') return przerwij('odłączona');
      zas.sluchaj(tor, 'ended', () => przerwij('odłączona'));
      zas.sluchaj(tor, 'mute', () => {
        if (koniec || pauza) return;
        stan = 'blokada';
        utrata();
        blad();
        odswiez();
      });
      wideo.srcObject = strumien;
      odswiez();
      const czekanie = zas.pozniej(() => przerwij('blokada'), limity.podglad);
      await wideo.play();
      if (koniec) return;
      czekanie();
      stan = 'aktywna';
      ostatniaKlatka = teraz();
      sprawdz();
      uruchom();
    } catch (e) {
      przerwij(e?.name === 'NotAllowedError' ? 'odmowa' : 'niedostępna');
    }
  }

  return {
    start, stop, wstrzymaj,
    diagnostyka: () => ({
      stan, backend: stanBackendu === 'gotowy' ? backend : null, proba: backend,
      stanBackendu, model, jakosc, przekroczono, fps, ms, zasoby: zas.ile(),
    }),
  };
}
