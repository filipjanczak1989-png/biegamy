'use strict';
// Ten wątek jest lokalną częścią Vision. Obraz nigdy nie opuszcza urządzenia.
// Wspólny detektor wieloosobowy. Każdy backend działa w osobnym wątku.
let detektor;
let plotno;
self.onmessage = async ({ data }) => {
  try {
    if (!data.klatka) {
      importScripts(...data.skrypty);
      if (data.backend === 'wasm') tf.wasm.setWasmPaths(data.wasm);
      if (!await tf.setBackend(data.backend)) throw Error();
      await tf.ready();
      if (tf.getBackend() !== data.backend) throw Error();
      self.postMessage({ backend: data.backend });
      detektor = await poseDetection.createDetector(poseDetection.SupportedModels.MoveNet, {
        modelType: poseDetection.movenet.modelType.MULTIPOSE_LIGHTNING,
        // Na słabszym sprzęcie mniejsza siatka sieci. Podgląd pozostaje 640 × 480.
        multiPoseMaxDimension: data.backend === 'webgl' ? 256 : 160,
        enableTracking: false, minPoseScore: 0.18, enableSmoothing: false, modelUrl: data.modelUrl,
      });
      self.postMessage({ gotowy: true });
      return;
    }
    const obraz = data.klatka;
    let tensor;
    try {
      plotno ??= new OffscreenCanvas(obraz.width, obraz.height);
      const rys = plotno.getContext('2d', { willReadFrequently: true });
      try {
        rys.drawImage(obraz, 0, 0);
        tensor = tf.browser.fromPixels(rys.getImageData(0, 0, obraz.width, obraz.height));
      } finally {
        rys.clearRect(0, 0, obraz.width, obraz.height);
        obraz.close();
      }
      const wynik = await detektor.estimatePoses(tensor);
      self.postMessage({ wynik });
    } finally {
      tensor?.dispose();
    }
  } catch {
    self.postMessage({ blad: true });
  }
};
