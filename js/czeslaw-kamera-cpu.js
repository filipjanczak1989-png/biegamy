'use strict';

// Tylko lokalny wątek CPU. Adresy bibliotek i modelu ustala strona.
let detektor;
let plotno;

async function przygotuj({ skrypty, modelUrl }) {
  importScripts(...skrypty);
  if (!(await tf.setBackend('cpu'))) throw new Error('CPU niedostępny.');
  await tf.ready();
  detektor = await poseDetection.createDetector(
    poseDetection.SupportedModels.MoveNet,
    {
      modelUrl,
      modelType: poseDetection.movenet.modelType.SINGLEPOSE_LIGHTNING,
      enableSmoothing: false,
    },
  );
}

async function analizuj(klatka) {
  // Bufor jest lokalny i nadpisywany, a przekazana bitmapa zwalniana od razu.
  plotno ??= new OffscreenCanvas(klatka.width, klatka.height);
  const rys = plotno.getContext('2d', { willReadFrequently: true });
  try {
    rys.drawImage(klatka, 0, 0);
  } finally {
    klatka.close();
  }
  const piksele = rys.getImageData(0, 0, plotno.width, plotno.height);
  rys.clearRect(0, 0, plotno.width, plotno.height);
  const tensor = tf.browser.fromPixels(piksele);
  try {
    return await detektor.estimatePoses(tensor);
  } finally {
    tensor.dispose();
  }
}

self.onmessage = async ({ data }) => {
  try {
    if (data.klatka) {
      self.postMessage({ wynik: await analizuj(data.klatka) });
    } else {
      await przygotuj(data);
      self.postMessage({ gotowy: true });
    }
  } catch {
    self.postMessage({ blad: true });
  }
};
