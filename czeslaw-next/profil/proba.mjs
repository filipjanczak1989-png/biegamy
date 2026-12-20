// Wyłącznie generowany wzorzec. Brak wejścia wideo i wyjścia do licznika.
export async function proba(backend, szer, watki, hz, single = false, ile = 12) {
  const w = new Worker('./szybki.js');
  const p = new OffscreenCanvas(640, 480);
  const r = p.getContext('2d');
  r.fillStyle = '#07070a';
  r.fillRect(0, 0, 640, 480);
  r.fillStyle = '#e8561e';
  r.fillRect(100, 30, 180, 400);
  const baza = 'https://cdn.jsdelivr.net/npm/';
  const katalog = (n) => baza + '@tensorflow/tfjs-' + n + '@4.22.0/dist/';
  const pakiety = ['core', 'converter', 'backend-cpu'];
  if (backend !== 'cpu') pakiety.push('backend-' + backend);
  const skrypty = pakiety.map(n => katalog(n) + 'tf-' + n + '.min.js');
  skrypty.push(baza + '@tensorflow-models/pose-detection@2.1.3/dist/pose-detection.min.js');
  const teraz = () => performance.now();
  let liczba, timer;
  function odbierz() {
    return new Promise((ok, blad) => {
      timer = setTimeout(() => blad(Error('limit 30 s')), 30000);
      w.onerror = () => blad(Error('wątek'));
      w.onmessage = ({ data }) => {
        if (data.backend) {
          liczba = data.watki;
          return;
        }
        clearTimeout(timer);
        if (data.blad) blad(Error(data.etap));
        else ok(data);
      };
    });
  }
  try {
    const start = odbierz();
    w.postMessage({ backend, skrypty, wasm: katalog('backend-wasm'),
      modelUrl: new URL((single ? './single/' : './wagi/') + 'model.json', location.href).href,
      profil: { test: true, single, szer, watki } });
    await start;
    const probki = [];
    let od, pierwsza;
    const pole = document.createElement('output');
    document.body.append(pole);
    try {
      for (let i = 0; i <= ile; i++) {
        const t = teraz();
        if (i === 1) od = t;
        const klatka = await createImageBitmap(p);
        const pobranie = teraz() - t;
        const odpowiedz = odbierz();
        w.postMessage({ klatka, wyslano: performance.timeOrigin + teraz() }, [klatka]);
        const { pomiar } = await odpowiedz;
        const wiek = teraz() - t;
        const u = teraz();
        pole.textContent = String(i);
        const widok = teraz() - u;
        if (i === 0) pierwsza = wiek;
        else probki.push({ pobranie, ...pomiar, wiek, widok });
        await new Promise(ok => setTimeout(ok, Math.max(0, 1000 / hz - wiek)));
      }
      const percentyl = (k, q) => probki.map(s => s[k]).sort((a,b) => a-b)[Math.ceil(ile*q)-1];
      return { pierwsza, liczba, fps: ile * 1000 / (teraz() - od),
        odrzucone: probki.filter(s => s.wiek > 250).length,
        ...Object.fromEntries(Object.keys(probki[0]).map(k => [k, [percentyl(k,.5), percentyl(k,.95)]])) };
    } finally { pole.remove(); }
  } finally {
    clearTimeout(timer);
    w.terminate();
  }
}
