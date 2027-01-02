'use strict';
// Katalog wersji 4 MoveNet SinglePose Lightning. TF Hub sam dopisuje nazwę manifestu.
const BAZA_MODELU =
  'https://tfhub.dev/google/tfjs-model/movenet/singlepose/lightning/4';
let backend;
const el = (id) => document.getElementById(id);
const logika = globalThis.BM_CZESLAW_KAMERA;
const obraz = el('obraz');
const plotno = el('szkielet');
const rys = plotno.getContext('2d');
let strumien;
let detektor;
let analizuj = false;
let resetDetektora = false;
const odrzucone = [];
let sesja = 0;
let klatka = 0;
let ostatnia = 0;
let ostatniWynik = 0;
let zajety = false;
const poza = globalThis.BM_NEXT_POZA;
const wybor = el('cwiczenie');
wybor.replaceChildren();
for (const [id, [nazwa]] of Object.entries(poza.widoki)) wybor.add(new Option(nazwa, id));
let analiza;
let kontrola;
let czasKlatki = null;
let zablokowana = false;
const fazy = {
  kalibracja: 'Kalibracja', ustawienie: 'Ustawienie', gotowy: 'Pozycja początkowa',
  ruch: 'Ruch', utrzymanie: 'Utrzymanie', czekaj: 'Ustawienie', gora: 'Wyprost',
  zejscie: 'Zejście', dol: 'Dół', brak: 'Brak pomiaru',
};

async function kamery() {
  const poprzednia = el('kamera').value;
  const id = sesja;
  try {
    const lista = await navigator.mediaDevices.enumerateDevices();
    if (sesja !== id) return;
    el('kamera').replaceChildren(new Option('Domyślna', ''));
    for (const sprzet of lista.filter((x) => x.kind === 'videoinput' && x.deviceId)) {
      el('kamera').add(new Option(sprzet.label || 'Kamera ' + el('kamera').length, sprzet.deviceId));
    }
    el('kamera').value = lista.some((x) => x.deviceId === poprzednia) ? poprzednia : '';
  } catch {
    // Przed zgodą przeglądarka może nie podawać listy.
  }
}
kamery();
const dozwolone = new Set(logika.kwestie());
// Połączenia punktów MoveNet na kończynach i tułowiu.
const krawedzie = [
  [5, 6],
  [5, 7],
  [7, 9],
  [6, 8],
  [8, 10],
  [5, 11],
  [6, 12],
  [11, 12],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
];
el('diag').hidden =
  new URLSearchParams(location.search).get('diag') !== '1';
function mow(tekst) {
  if (!dozwolone.has(tekst) || !window.speechSynthesis) return;
  const glos = speechSynthesis
    .getVoices()
    .find((g) => g.localService && g.lang.toLowerCase() === 'pl-pl');
  if (!glos) return;
  const zdanie = new SpeechSynthesisUtterance(tekst);
  zdanie.lang = 'pl-PL';
  zdanie.voice = glos;
  speechSynthesis.speak(zdanie);
}
function zatrzymaj() {
  sesja++;
  clearTimeout(klatka);
  clearInterval(kontrola);
  el('jakosc').textContent = '';
  analiza = null;
  analizuj = false;
  if (!zajety) detektor?.reset?.();
  detektor = null;
  czasKlatki = null;
  zablokowana = false;
  el('kalibruj').disabled = true;
  el('faza').textContent = '';
  el('wskazowka').textContent = '';
  zakonczCPU?.();
  el('diag').textContent = '';
  el('status').textContent = '';
  strumien?.getTracks().forEach((t) => t.stop());
  strumien = null;
  obraz.srcObject = null;
  rys.clearRect(0, 0, plotno.width, plotno.height);
  window.speechSynthesis?.cancel();
  el('zgoda').hidden = false;
  el('stanowisko').hidden = true;
  el('start').disabled = false;
}
function biblioteka(url) {
  return new Promise((ok, blad) => {
    const s = document.createElement('script');
    s.src = url;
    s.onload = ok;
    s.onerror = blad;
    document.head.append(s);
  });
}
// Jedna wersja rdzenia, backendów i plików binarnych WASM.
const WERSJA_TF = '4.22.0';
const pakiety = new Map();

function katalog(pakiet) {
  return 'https://cdn.jsdelivr.net/npm/@tensorflow/' + pakiet +
    '@' + WERSJA_TF + '/dist/';
}

function adresPakietu(pakiet) {
  return katalog(pakiet) + pakiet.replace('tfjs-', 'tf-') + '.min.js';
}

async function zaladuj(pakiet) {
  if (pakiety.has(pakiet)) return pakiety.get(pakiet);
  const proba = biblioteka(adresPakietu(pakiet));
  pakiety.set(pakiet, proba);
  try {
    await proba;
  } catch (blad) {
    pakiety.delete(pakiet);
    throw blad;
  }
}

async function uruchomBackend() {
  let nazwa = logika.wybierzBackend(odrzucone);
  while (nazwa) {
    try {
      await zaladuj('tfjs-backend-' + nazwa);
      if (nazwa === 'wasm') {
        tf.wasm.setWasmPaths(katalog('tfjs-backend-wasm'));
      }
      if (await tf.setBackend(nazwa)) {
        await tf.ready();
        if (tf.getBackend() === nazwa) return nazwa;
      }
    } catch {
      // Także brak skryptu lub binarnego pliku WASM pozwala na kolejną próbę.
    }
    odrzucone.push(nazwa);
    nazwa = logika.wybierzBackend(odrzucone);
  }
  throw new Error('Nie można uruchomić analizy.');
}

// Kod detektora jest wspólny dla strony i osobnego wątku CPU.
const DETEKTOR_URL =
  'https://cdn.jsdelivr.net/npm/@tensorflow-models/pose-detection@2.1.3/dist/pose-detection.min.js';
const modelUrl = BAZA_MODELU.startsWith('https://tfhub.dev/')
  ? BAZA_MODELU
  : BAZA_MODELU + '/model.json';

let zakonczCPU;
async function przygotujCPU() {
  const watek = new Worker('js/czeslaw-kamera-cpu.js');
  let przerwany = false;
  let odrzuc;
  zakonczCPU = () => {
    przerwany = true;
    watek.terminate();
    odrzuc?.(new Error('Przerwano analizę.'));
    zakonczCPU = null;
  };
  function zlec(dane, transfer = []) {
    return new Promise((ok, blad) => {
      odrzuc = blad;
      watek.onerror = () => blad(new Error('Błąd wątku CPU.'));
      watek.onmessage = ({ data }) => {
        odrzuc = null;
        if (data.blad) blad(new Error('Błąd analizy CPU.'));
        else ok(data.wynik);
      };
      watek.postMessage(dane, transfer);
    });
  }
  await zlec({
    modelUrl,
    skrypty: [
      adresPakietu('tfjs-core'),
      adresPakietu('tfjs-converter'),
      adresPakietu('tfjs-backend-cpu'),
      DETEKTOR_URL,
    ],
  });
  return {
    async estimatePoses(wideo) {
      const klatka = await createImageBitmap(wideo);
      if (przerwany) {
        klatka.close();
        return [];
      }
      return zlec({ klatka }, [klatka]);
    },
  };
}

let ladowanie;
function model() {
  return (ladowanie ||= (async () => {
    await zaladuj('tfjs-core');
    await zaladuj('tfjs-converter');
    // WebGL korzysta też z operacji pakietu CPU.
    await zaladuj('tfjs-backend-cpu');
    backend = await uruchomBackend();
    if (backend === 'cpu') return null;
    if (!window.poseDetection) await biblioteka(DETEKTOR_URL);
    return poseDetection.createDetector(
      poseDetection.SupportedModels.MoveNet,
      {
        modelUrl,
        modelType: poseDetection.movenet.modelType.SINGLEPOSE_LIGHTNING,
        enableSmoothing: false,
      },
    );
  })().catch((e) => {
    ladowanie = null;
    throw e;
  }));
}
function rysuj(p) {
  rys.clearRect(0, 0, plotno.width, plotno.height);
  if (plotno.hidden) return;
  rys.strokeStyle = getComputedStyle(document.documentElement)
    .getPropertyValue('--st-ok')
    .trim();
  rys.lineWidth = 2;
  rys.fillStyle = rys.strokeStyle;
  for (const punkt of p) {
    if (!logika.pewny(punkt)) continue;
    rys.beginPath();
    rys.arc(punkt.x, punkt.y, 3, 0, Math.PI * 2);
    rys.fill();
  }
  for (const [a, b] of krawedzie)
    if (logika.pewny(p[a]) && logika.pewny(p[b])) {
      rys.beginPath();
      rys.moveTo(p[a].x, p[a].y);
      rys.lineTo(p[b].x, p[b].y);
      rys.stroke();
    }
}
// Następną próbę planujemy dopiero po zakończeniu bieżącej.
function zaplanuj(id) {
  if (!analizuj || id !== sesja) return;
  const odczyt = zablokowana || obraz.currentTime === czasKlatki || obraz.readyState < 2;
  const zwloka = odczyt ? logika.odstep(backend, 0) :
    logika.odstep(backend, performance.now() - ostatnia);
  klatka = setTimeout(() => petla(id), zwloka);
}

async function petla(id) {
  if (id !== sesja) return;
  const t = performance.now();
  const dt = t - ostatnia;
  // Timer może obudzić się za wcześnie. Poprzednia sesja może jeszcze liczyć.
  if (zajety || zablokowana || obraz.currentTime === czasKlatki || obraz.readyState < 2 || dt < logika.odstep(backend, 0)) {
    zaplanuj(id);
    return;
  }
  czasKlatki = obraz.currentTime;
  ostatnia = t;
  zajety = true;
  const biezacaAnaliza = analiza;
  const uzyty = detektor;
  try {
    if (resetDetektora) {
      uzyty.reset?.();
      resetDetektora = false;
    }
    const pozy = await uzyty.estimatePoses(obraz);
    if (id !== sesja || zablokowana || analiza !== biezacaAnaliza) return;
    const p = pozy[0]?.keypoints || [];
    rysuj(p);
    const wynik = analiza.krok(p, t);
    el('licznik').textContent =
      wynik.czasowy
        ? Math.floor(wynik.czas / 1000)
        : wynik.licznik;
    if (el('wskazowka').textContent !== wynik.wskazowka) {
      el('wskazowka').textContent = wynik.wskazowka;
    }
    const sygnal = wynik.obecny ? 'Pewne punkty: ' + wynik.jakosc + '%' :
      'Brak sylwetki. Jeśli widać kłódkę, sprawdź osłonę i tryb prywatności kamery.';
    el('jakosc').textContent = sygnal + (wynik.strona ? ' · ' + wynik.strona : '') +
      (wynik.przerwa ? ' · Pomiar przerwany' : '');
    el('faza').textContent = fazy[wynik.stan] || 'Brak pomiaru';
    wynik.mowa.forEach(mow);
    if (!el('diag').hidden) {
      // Mierzymy odstęp między wynikami, łącznie z kosztem pierwszej analizy.
      const koniec = performance.now();
      const fps = 1000 / (koniec - ostatniWynik);
      ostatniWynik = koniec;
      el('diag').textContent =
        'Backend: ' + backend +
        ' | FPS: ' + fps.toFixed(1) +
        ' | Klatka: ' + (koniec - t).toFixed(1) +
        ' ms | Pewne punkty: ' + p.filter(logika.pewny).length +
        ' | Wideo: ' + obraz.videoWidth + '×' + obraz.videoHeight +
        ' | Czas wideo: ' + obraz.currentTime.toFixed(1) + ' s';
    }
  } catch {
    if (id !== sesja) return;
    analizuj = false;
    rys.clearRect(0, 0, plotno.width, plotno.height);
    el('wskazowka').textContent = '';
    el('faza').textContent = 'Pomiar wstrzymany';
    el('kalibruj').disabled = true;
    zakonczCPU?.();
    uzyty.dispose?.();
    ladowanie = null;
    detektor = null;
    if (backend !== 'cpu') {
      odrzucone.push(backend);
      el('status').textContent = 'Zmieniam sposób analizy. Pozostań w miejscu.';
      analiza.krok([], performance.now());
      await uruchomPomiar(id, true);
    } else {
      el('status').textContent = 'Analiza niedostępna. Działa tylko podgląd.';
    }
  } finally {
    if (id !== sesja) uzyty.reset?.();
    zajety = false;
    zaplanuj(id);
  }
}
el('start').onclick = async () => {
  const id = ++sesja;
  el('start').disabled = true;
  if (document.hidden) return zatrzymaj();
  el('status').textContent = 'Uruchamiam kamerę.';
  try {
    const s = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        width: { exact: 640 }, height: { exact: 480 },
        ...(el('kamera').value ? { deviceId: { exact: el('kamera').value } } : {}),
      },
    });
    if (id !== sesja) {
      s.getTracks().forEach((t) => t.stop());
      return;
    }
    strumien = s;
    obraz.srcObject = s;
    kamery();
    const [tor] = s.getVideoTracks();
    function blokada(brakKlatek) {
      if (id !== sesja) return;
      zablokowana = brakKlatek;
      if (brakKlatek) {
        analiza?.krok([], performance.now());
        rys.clearRect(0, 0, plotno.width, plotno.height);
        el('jakosc').textContent = 'Brak nowych klatek. Sprawdź kamerę i jej osłonę.';
        el('faza').textContent = 'Pomiar wstrzymany';
        el('wskazowka').textContent = '';
      } else {
        el('jakosc').textContent = '';
      }
    }
    tor.onmute = () => blokada(true);
    tor.onunmute = () => blokada(false);
    tor.onended = () => {
      if (id !== sesja) return;
      zatrzymaj();
      el('status').textContent = 'Kamera została odłączona.';
    };
    let czasWideo = -1;
    kontrola = setInterval(() => {
      const brakKlatek = tor.muted === true || obraz.currentTime === czasWideo;
      if (brakKlatek !== zablokowana) blokada(brakKlatek);
      czasWideo = obraz.currentTime;
    }, 2000);
    el('zgoda').hidden = true;
    el('stanowisko').hidden = false;
    el('licznik').textContent = '0';
    el('wskazowka').textContent = '';
    el('status').textContent = 'Czesław się rozgrzewa…';
    await obraz.play();
  } catch {
    if (id === sesja) {
      zatrzymaj();
      el('status').textContent = 'Kamera niedostępna. Sprawdź uprawnienia, wybór kamery i tryb 640 × 480.';
    }
    return;
  }
  if (id !== sesja) return;
  await uruchomPomiar(id);
  zaplanuj(id);
};

async function uruchomPomiar(id, zachowaj = false) {
  try {
    const wynik = await model();
    if (id !== sesja) return;
    const gotowy = wynik ?? await przygotujCPU();
    if (id !== sesja) return;
    detektor = gotowy;
  } catch {
    if (id === sesja) {
      zakonczCPU?.();
      el('status').textContent = 'Nie udało się wczytać modelu. Działa tylko podgląd.';
    }
    return;
  }
  if (id !== sesja) return;
  analizuj = true;
  resetDetektora = true;
  if (!zachowaj) {
    analiza = poza.utworz(wybor.value);
    el('licznik').textContent = '0';
  }
  el('kalibruj').disabled = false;
  el('diag').textContent = 'Backend: ' + backend;
  el('status').textContent = backend === 'cpu' ? logika.WOLNY : '';
  if (backend === 'cpu') mow(logika.WOLNY);
  ostatnia = performance.now();
  ostatniWynik = ostatnia;
}
el('cwiczenie').onchange = () => {
  resetDetektora = true;
  analiza = poza.utworz(wybor.value);
  el('licznik').textContent = '0';
  el('wskazowka').textContent = '';
  el('jakosc').textContent = '';
  el('faza').textContent = '';
  rys.clearRect(0, 0, plotno.width, plotno.height);
  el('widok').textContent = poza.widoki[wybor.value][1];
  window.speechSynthesis?.cancel();
  el('jednostka').textContent =
    ['deska', 'plankBok', 'jaskolka'].includes(wybor.value) ? 'Sekundy' : 'Powtórzenia';
};
el('lustro').onchange = () => {
  el('podglad').classList.toggle('lustro', el('lustro').checked);
};
el('nakladka').onchange = () => {
  plotno.hidden = !el('nakladka').checked;
};
wybor.onchange();
el('kalibruj').onclick = wybor.onchange;
el('kamera').onchange = () => {
  if (strumien || el('start').disabled) {
    zatrzymaj();
    el('status').textContent = 'Wybrano inną kamerę. Włącz ją, gdy będziesz gotowy.';
  }
};
el('stop').onclick = zatrzymaj;
el('odmowa').onclick = () => {
  zatrzymaj();
  el('status').textContent = 'Kamera wyłączona.';
};
el('bol').onclick = () => {
  zatrzymaj();
  el('status').textContent = logika.BOL;
  mow(logika.BOL);
};
addEventListener('pagehide', zatrzymaj);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) zatrzymaj();
});
