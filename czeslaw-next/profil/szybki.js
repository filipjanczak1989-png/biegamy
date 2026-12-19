'use strict';
// Jeden detektor na wątek. SinglePose jest dozwolony tylko w teście bez kamery.
let detektor, plotno, rys, opcje, pomiar;
const teraz = () => performance.now();
const czas = () => performance.timeOrigin + teraz();

function instrumentuj(model) {
  const wykonaj = model.execute.bind(model);
  model.execute = (...args) => {
    pomiar.start = teraz();
    const tensor = wykonaj(...args);
    pomiar.inferencja = teraz() - pomiar.start;
    // W WebGL oczekiwanie na GPU może zostać doliczone do odczytu.
    const synchronicznie = tensor.dataSync.bind(tensor);
    const asynchronicznie = tensor.data.bind(tensor);
    tensor.dataSync = (...a) => {
      const t = teraz();
      const wynik = synchronicznie(...a);
      pomiar.odczyt = teraz() - t;
      return wynik;
    };
    tensor.data = async (...a) => {
      const t = teraz();
      const wynik = await asynchronicznie(...a);
      pomiar.odczyt = teraz() - t;
      return wynik;
    };
    return tensor;
  };
}

async function start(d) {
  opcje = d.profil;
  importScripts(...d.skrypty);
  if (d.backend === 'wasm') {
    tf.wasm.setWasmPaths(d.wasm);
    if (opcje.watki) tf.wasm.setThreadsCount(opcje.watki);
  }
  if (!await tf.setBackend(d.backend)) throw Error();
  await tf.ready();
  if (tf.getBackend() !== d.backend) throw Error();
  self.postMessage({ backend: d.backend, watki: d.backend === 'wasm' ? tf.wasm.getThreadsCount() : 1 });
  const typ = poseDetection.movenet.modelType;
  detektor = await poseDetection.createDetector(poseDetection.SupportedModels.MoveNet, {
    modelType: opcje.test && opcje.single ? typ.SINGLEPOSE_LIGHTNING : typ.MULTIPOSE_LIGHTNING,
    multiPoseMaxDimension: d.backend === 'webgl' ? 256 : 160,
    enableTracking: false, minPoseScore: 0.18, enableSmoothing: false, modelUrl: d.modelUrl,
  });
  instrumentuj(detektor.moveNetModel);
  self.postMessage({ gotowy: true });
}

self.onmessage = async ({ data }) => {
  const wejscie = czas();
  const obraz = data.klatka;
  let etap = 'start';
  let tensor;
  try {
    if (!obraz) return await start(data);
    etap = 'tensor';
    const t = teraz();
    const szer = Math.min(opcje.szer, obraz.width);
    const wys = Math.round(szer * obraz.height / obraz.width);
    const skalaX = obraz.width / szer;
    const skalaY = obraz.height / wys;
    plotno ??= new OffscreenCanvas(szer, wys);
    rys ??= plotno.getContext('2d', { willReadFrequently: true });
    rys.drawImage(obraz, 0, 0, szer, wys);
    tensor = tf.browser.fromPixels(rys.getImageData(0, 0, szer, wys));
    rys.clearRect(0, 0, szer, wys);
    pomiar = { transfer: Math.max(0, wejscie - data.wyslano) };
    etap = 'model';
    const wynik = await detektor.estimatePoses(tensor);
    const koniec = teraz();
    for (const osoba of wynik) {
      for (const p of osoba.keypoints) {
        p.x *= skalaX;
        p.y *= skalaY;
      }
    }
    pomiar.tensor = pomiar.start - t;
    pomiar.obrobka = koniec - pomiar.start - pomiar.inferencja - pomiar.odczyt;
    delete pomiar.start;
    self.postMessage({ wynik, pomiar });
  } catch (e) {
    self.postMessage({ blad: true, etap, kod: e instanceof RangeError ? 'zakres' : 'wykonanie' });
  } finally {
    tensor?.dispose();
    obraz?.close();
    if (rys) rys.clearRect(0, 0, plotno.width, plotno.height);
  }
};
