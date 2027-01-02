const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const gotowe = import('../js/czeslaw-kamera.mjs');
const punkt = (x, y) => ({ x, y, score: 1 });
function sylwetka(typ) {
  const p = Array.from({ length: 17 }, () => punkt(0, 0));
  const uklady = {
    gora: [
      [0, 0],
      [0, 40],
      [0, 80],
      [0, 120],
    ],
    dol: [
      [0, 0],
      [0, 80],
      [40, 80],
      [40, 120],
    ],
    kat98: [
      [0, 0],
      [0, 40],
      [30, 70],
      [0, 110],
    ],
    deska: [
      [0, 40],
      [50, 40],
      [80, 40],
      [100, 40],
    ],
    nisko: [
      [0, 40],
      [50, 55],
      [80, 40],
      [100, 40],
    ],
    wysoko: [
      [0, 40],
      [50, 25],
      [80, 40],
      [100, 40],
    ],
  };
  for (const [j, i] of [5, 11, 13, 15].entries())
    p[i] = punkt(...uklady[typ][j]);
  for (const i of [6, 12, 14, 16]) p[i].score = 0;
  return p;
}
async function proba(cwiczenie) {
  await gotowe;
  const m = globalThis.BM_CZESLAW_KAMERA;
  const a = m.utworz(cwiczenie);
  let t = 0;
  return {
    m,
    seria(typ, n = 20) {
      let w;
      for (let i = 0; i < n; i++)
        w = a.krok(typeof typ === 'string' ? sylwetka(typ) : typ, (t += 70));
      for (const zdanie of w.mowa) assert.ok(m.kwestie().includes(zdanie));
      return w;
    },
  };
}
test('kąty', async () => {
  const { m } = await proba();
  assert.equal(m.kat(punkt(0, 1), punkt(0, 0), punkt(1, 0)), 90);
  assert.equal(m.kat(punkt(-1, 0), punkt(0, 0), punkt(1, 0)), 180);
});
test('pełny przysiad', async () => {
  const a = await proba();
  a.seria('gora');
  a.seria('dol');
  assert.equal(a.seria('gora').licznik, 1);
});
test('przysiad do około 98 stopni', async () => {
  const a = await proba();
  a.seria('gora');
  a.seria('kat98');
  assert.equal(a.seria('gora').licznik, 1);
});
test('drgania bez powrotu', async () => {
  const a = await proba();
  a.seria('gora');
  a.seria('dol');
  for (let i = 0; i < 5; i++) {
    a.seria('kat98');
    assert.equal(a.seria('dol').licznik, 0);
  }
});
test('utrata punktów kasuje rozpoczęte powtórzenie', async () => {
  const a = await proba();
  a.seria('gora');
  a.seria('dol');
  const w = a.seria([], 1);
  assert.equal(w.licznik, 0);
  assert.equal(w.wskazowka, 'Nie widzę cię całego. Odsuń się trochę.');
  assert.equal(a.seria([], 1).mowa.length, 0);
  assert.equal(a.seria('gora').licznik, 0);
});
test('deska poprawna', async () => {
  const a = await proba('deska');
  assert.ok(a.seria('deska').czas > 0);
});
test('zamknięta lista kwestii', async () => {
  const a = await proba();
  const lista = a.m.kwestie();
  assert.equal(new Set(lista).size, lista.length);
  for (const typ of ['gora', 'dol', 'kat98'])
    for (const x of a.seria(typ).mowa) assert.ok(lista.includes(x));
  assert.ok(lista.every((x) => !/[—–]/.test(x)));
});
test('prywatność źródeł', () => {
  for (const plik of [
    'js/czeslaw-kamera.mjs',
    'js/czeslaw-kamera-cpu.js',
    'czeslaw-kamera.html',
    'css/czeslaw-kamera.css',
  ]) {
    const kod = fs.readFileSync(path.join(__dirname, '..', plik), 'utf8');
    assert.doesNotMatch(
      kod,
      /toDataURL|toBlob|MediaRecorder|\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|localStorage|innerHTML|[—–]/,
    );
  }
});

// Pionowa goleń, udo długości 100 px obrócone względem goleni.
function przysiad(stopnie) {
  const radiany = (stopnie * Math.PI) / 180;
  const p = sylwetka('gora');
  p[15] = punkt(300, 400);
  p[13] = punkt(300, 300);
  p[11] = punkt(300 - 100 * Math.sin(radiany), 300 + 100 * Math.cos(radiany));
  p[5] = punkt(p[11].x, p[11].y - 100);
  return p;
}
test('120 stopni to za płytko, 100 wystarcza', async () => {
  const a = await proba();
  a.seria('gora');
  assert.equal(a.seria(przysiad(120)).wskazowka, 'Głębiej.');
  assert.equal(a.seria(przysiad(180)).licznik, 0);
  assert.equal(a.seria(przysiad(180)).wskazowka, '');
  a.seria(przysiad(100));
  assert.equal(a.seria(przysiad(180)).licznik, 1);
});
test('start od dołu i drgania przed wyprostem', async () => {
  const a = await proba();
  a.seria(przysiad(100));
  assert.equal(a.seria(przysiad(180)).licznik, 0);
  assert.equal(a.seria(przysiad(150)).wskazowka, '');
  assert.equal(a.seria(przysiad(144)).wskazowka, 'Głębiej.');
  a.seria(przysiad(104));
  for (const kat of [107, 103, 150, 164, 103, 164]) {
    assert.equal(a.seria(przysiad(kat)).licznik, 0);
  }
  assert.equal(a.seria(przysiad(166)).licznik, 1);
});
test('pojedyncza klatka na dole nie przechodzi filtra', async () => {
  const a = await proba();
  a.seria(przysiad(180));
  a.seria(przysiad(90), 1);
  assert.equal(a.seria(przysiad(180)).licznik, 0);
});
for (const kroki of [4, 24]) {
  test('10 przysiadów z szumem, liczba kroków w dół ' + kroki, async () => {
    const a = await proba();
    // Stałe ziarno generatora liniowego, zakłócenia do 3 px.
    let ziarno = 636;
    function szum() {
      ziarno = (Math.imul(1664525, ziarno) + 1013904223) >>> 0;
      return (6 * ziarno) / 2 ** 32 - 3;
    }
    function klatka(kat) {
      const p = przysiad(kat);
      for (const v of p) {
        v.x += szum();
        v.y += szum();
      }
      return a.seria(p, 1);
    }
    klatka(180);
    for (let numer = 1; numer <= 10; numer++) {
      for (let i = 1; i <= kroki; i++) klatka(180 - (80 * i) / kroki);
      for (let i = 0; i < 4; i++) klatka(100);
      for (let i = 1; i <= kroki; i++) klatka(100 + (80 * i) / kroki);
      assert.equal(klatka(180).licznik, numer);
    }
  });
}
test('kolana z przodu i pochylenie tułowia', async () => {
  const a = await proba();
  a.seria(przysiad(180));
  const p = przysiad(120);
  p[5].x -= 160;
  assert.equal(a.seria(p).wskazowka, 'Plecy prosto.');
  for (const i of [5, 11, 13, 15]) p[i + 1] = punkt(700 - p[i].x, p[i].y);
  p[5].x = p[11].x;
  p[6].x = p[12].x;
  p[13].x = 320;
  p[14].x = 380;
  assert.equal(a.seria(p).wskazowka, 'Kolana na zewnątrz.');
});
test('deska mierzy wyłącznie odstępy między poprawnymi klatkami', async () => {
  for (const [typ, rada] of [
    ['nisko', 'Biodra wyżej.'],
    ['wysoko', 'Biodra niżej.'],
  ]) {
    const a = await proba('deska');
    assert.equal(a.seria('gora').czas, 0);
    const blad = a.seria(typ);
    assert.equal(blad.wskazowka, rada);
    assert.equal(blad.czas, 0);
    assert.equal(a.seria('deska', 1).czas, 0);
    assert.equal(a.seria('deska', 10).czas, 700);
    assert.equal(a.seria('deska', 1).wskazowka, 'Dobrze, trzymaj.');
    assert.equal(a.seria([], 1).czas, 770);
  }
});
test('deska odrzuca pion i zgięte nogi', async () => {
  const a = await proba('deska');
  const p = sylwetka('deska');
  p[13].y += 10;
  for (const typ of ['gora', p])
    assert.equal(
      a.seria(typ).wskazowka,
      'Nie widzę cię całego. Odsuń się trochę.',
    );
});
test('pewność, przerwa i głos dokładnie po czterech sekundach', async () => {
  const { m } = await proba();
  assert.equal(m.pewny({ ...punkt(1, 1), score: 0.54 }), false);
  assert.equal(m.pewny({ ...punkt(1, 1), score: 0.55 }), true);
  const a = m.utworz();
  const brak = 'Nie widzę cię całego. Odsuń się trochę.';
  assert.deepEqual(a.krok([], 0).mowa, [brak]);
  assert.deepEqual(a.krok([], 3999).mowa, []);
  assert.deepEqual(a.krok([], 4000).mowa, [brak]);
  const b = m.utworz('deska');
  b.krok(sylwetka('deska'), 0);
  assert.equal(b.krok(sylwetka('deska'), 250).czas, 250);
  assert.equal(b.krok(sylwetka('deska'), 501).czas, 250);
});
test('każde powtórzenie wymawia liczebnik, po 20 stałą kwestię', async () => {
  const { m } = await proba();
  const a = m.utworz();
  const liczby = [];
  for (let i = 0; i < 43; i++) {
    for (let j = 0; j < 8; j++) {
      const w = a.krok(przysiad(i % 2 ? 90 : 180), (8 * i + j) * 70);
      if (w.powtorzenie) liczby.push(w.mowa[0]);
    }
  }
  assert.equal(liczby.length, 21);
  assert.equal(liczby[0], 'Jeden.');
  assert.equal(liczby[19], 'Dwadzieścia.');
  assert.equal(liczby[20], 'Kolejne powtórzenie.');
  assert.equal(new Set(liczby).size, 21);
  assert.ok(liczby.every((x) => m.kwestie().includes(x)));
  assert.ok(m.kwestie().includes(m.BOL));
});

test('skośna pozycja stojąca nie jest deską', async () => {
  const a = await proba('deska');
  const p = sylwetka('gora');
  for (const i of [5, 11, 13, 15]) p[i].x = p[i].y / 2;
  assert.equal(a.seria(p).wskazowka, 'Nie widzę cię całego. Odsuń się trochę.');
});
test('przerwa w obrazie i zdegenerowane kolano kasują zejście', async () => {
  const { m } = await proba();
  for (const przerwa of [true, false]) {
    const a = m.utworz();
    a.krok(przysiad(180), 0);
    for (let i = 1; i <= 12; i++) a.krok(przysiad(90), 70 * i);
    if (!przerwa) {
      const p = przysiad(90);
      p[15] = punkt(300, 200);
      a.krok(p, 910);
    }
    let wynik;
    for (let i = 0; i < 12; i++)
      wynik = a.krok(przysiad(180), (przerwa ? 1200 : 980) + 70 * i);
    assert.equal(wynik.licznik, 0);
  }
});

test('kolejność prób i wyczerpanie backendów', async () => {
  await gotowe;
  const { wybierzBackend } = globalThis.BM_CZESLAW_KAMERA;
  const odrzucone = Object.freeze(['webgl']);
  assert.equal(wybierzBackend([]), 'webgl');
  assert.equal(wybierzBackend(odrzucone), 'wasm');
  assert.equal(wybierzBackend(['webgl', 'wasm']), 'cpu');
  assert.equal(wybierzBackend(['cpu', 'wasm', 'webgl']), null);
});

test('odstęp uwzględnia koszt analizy i daje stronie czas po długiej klatce', async () => {
  await gotowe;
  const { odstep } = globalThis.BM_CZESLAW_KAMERA;
  for (const nazwa of ['webgl', 'wasm']) {
    assert.equal(odstep(nazwa, 0), 67);
    assert.equal(odstep(nazwa, 10.1), 57);
    assert.equal(odstep(nazwa, 90), 16);
  }
  assert.equal(odstep('cpu', 0), 200);
  assert.equal(odstep('cpu', 81.5), 119);
  assert.equal(odstep('cpu', 230), 16);
});

test('ostrzeżenie o procesorze należy do kwestii', async () => {
  await gotowe;
  const m = globalThis.BM_CZESLAW_KAMERA;
  assert.equal(m.WOLNY, 'Ten komputer jest za wolny na kamerę Czesława.');
  assert.ok(m.kwestie().includes(m.WOLNY));
});

const strona = fs.readFileSync(path.join(__dirname, '..', 'czeslaw-kamera.html'), 'utf8');

test('CSP pozwala kompilować tylko WASM bez nowych źródeł', () => {
  const polityka = strona.match(/http-equiv="Content-Security-Policy"\s+content="([^"]+)"/)[1];
  assert.doesNotMatch(polityka, /'unsafe-eval'/);
  assert.deepEqual(polityka.split('; '), [
    "default-src 'self'",
    "script-src 'self' https://cdn.jsdelivr.net 'unsafe-inline' 'wasm-unsafe-eval'",
    "connect-src 'self' https://cdn.jsdelivr.net https://tfhub.dev https://storage.googleapis.com https://www.kaggle.com",
    "style-src 'self'",
    "media-src 'self' blob:",
    "img-src 'self' data: blob:",
  ]);
  assert.doesNotMatch(strona, /requestAnimationFrame/);
});

// Symulacja urządzenia i zegara. Żaden skrypt z CDN nie jest wykonywany.
function stanowisko(docelowy) {
  const elementy = {};
  const proby = [];
  const timery = new Map();
  const wypowiedzi = [];
  let teraz = 0;
  let zatrzymano = false;
  let zamknietoWatek = false;
  let klatki = 0;
  function oczekiwanie() {
    const stan = {};
    stan.promise = new Promise((ok, blad) => {
      stan.resolve = ok;
      stan.reject = blad;
    });
    return stan;
  }
  const gotowosc = oczekiwanie();
  const wynik = oczekiwanie();
  const element = (id) => (elementy[id] ??= { hidden: true });
  const strumien = {
    getTracks: () => [{ stop() { zatrzymano = true; } }],
  };
  element('obraz').play = async () => {};
  element('obraz').readyState = 4;
  element('obraz').currentTime = 1;
  element('szkielet').getContext = () => ({ clearRect() {} });
  element('cwiczenie').value = 'przysiad';
  const otoczenie = {
    BM_CZESLAW_KAMERA: globalThis.BM_CZESLAW_KAMERA,
    document: {
      getElementById: element,
      createElement: () => ({}),
      head: { append: (skrypt) => skrypt.onload() },
      addEventListener() {},
    },
    location: { search: '?diag=1' },
    URLSearchParams,
    addEventListener() {},
    navigator: { mediaDevices: { getUserMedia: async () => strumien } },
    performance: { now: () => teraz },
    setTimeout(funkcja, czas) {
      timery.set(funkcja, czas);
      return funkcja;
    },
    clearTimeout: (id) => timery.delete(id),
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    speechSynthesis: {
      cancel() {},
      getVoices: () => [{ lang: 'pl-PL', localService: true }],
      speak: (zdanie) => wypowiedzi.push(zdanie.tekst),
    },
    SpeechSynthesisUtterance: class {
      constructor(tekst) {
        this.tekst = tekst;
      }
    },
    createImageBitmap: async () => ({ close() {} }),
    Worker: class {
      postMessage(dane) {
        if (dane.klatka) {
          klatki++;
          wynik.promise.then((pozy) => this.onmessage({ data: { wynik: pozy } }));
        } else {
          this.onmessage({ data: { gotowy: true } });
        }
      }
      terminate() {
        zamknietoWatek = true;
      }
    },
    tf: {
      wasm: { setWasmPaths: (url) => assert.match(url, /tfjs-backend-wasm@4\.22\.0\/dist\/$/) },
      async setBackend(nazwa) {
        proby.push(nazwa);
        if (nazwa === 'wasm' && docelowy === 'cpu') throw new Error('Brak WASM');
        return nazwa === docelowy;
      },
      ready: async () => {},
      getBackend: () => docelowy,
    },
    poseDetection: {
      SupportedModels: {},
      movenet: { modelType: {} },
      createDetector: () => gotowosc.promise,
    },
  };
  otoczenie.window = otoczenie;
  require('node:vm').runInNewContext(strona.split('<script>')[1].split('</script>')[0], otoczenie);
  return {
    elementy, proby, timery, wypowiedzi, wynik, gotowosc,
    zatrzymano: () => zatrzymano,
    zamknietoWatek: () => zamknietoWatek,
    przesunCzas(ms) {
      teraz += ms;
    },
    liczbaKlatek: () => klatki,
    zaladuj() {
      gotowosc.resolve({
        estimatePoses() {
          klatki++;
          return wynik.promise;
        },
      });
    },
    krok() {
      assert.equal(timery.size, 1);
      const [[funkcja, czas]] = timery;
      timery.delete(funkcja);
      teraz += czas;
      return funkcja();
    },
  };
}

test('podgląd działa przed załadowaniem modelu i po jego błędzie', async () => {
  await gotowe;
  const s = stanowisko('webgl');
  const start = s.elementy.start.onclick();
  await new Promise((ok) => setImmediate(ok));
  assert.equal(s.elementy.stanowisko.hidden, false);
  assert.ok(s.elementy.obraz.srcObject);
  assert.equal(s.elementy.status.textContent, 'Czesław się rozgrzewa…');
  s.gotowosc.reject(new Error('Brak wag'));
  await start;
  assert.deepEqual(s.proby, ['webgl']);
  assert.match(s.elementy.status.textContent, /tylko podgląd/);
  assert.equal(s.timery.size, 0);
  assert.equal(s.elementy.licznik.textContent, '0');
  s.elementy.stop.onclick();
  assert.ok(s.zatrzymano());
});

for (const backend of ['wasm', 'cpu']) {
  test('przejście na ' + backend + ', jedna analiza i Stop w trakcie', async () => {
    await gotowe;
    const s = stanowisko(backend);
    s.zaladuj();
    await s.elementy.start.onclick();
    const cpu = backend === 'cpu';
    assert.deepEqual(s.proby, cpu ? ['webgl', 'wasm', 'cpu'] : ['webgl', 'wasm']);
    assert.equal(s.elementy.diag.textContent, 'Backend: ' + backend);
    const wolny = globalThis.BM_CZESLAW_KAMERA.WOLNY;
    assert.equal(s.elementy.status.textContent, cpu ? wolny : '');
    assert.deepEqual([...s.timery.values()], [cpu ? 200 : 67]);
    const analiza = s.krok();
    await new Promise((ok) => setImmediate(ok));
    assert.equal(s.liczbaKlatek(), 1);
    assert.equal(s.timery.size, 0);
    s.przesunCzas(cpu ? 1800 : 933);
    s.wynik.resolve([]);
    await analiza;
    assert.ok(s.elementy.diag.textContent.includes(cpu ? 'FPS: 0.5' : 'FPS: 1.0'));
    const druga = s.krok();
    s.elementy.stop.onclick();
    await druga;
    assert.equal(s.zamknietoWatek(), cpu);
    assert.equal(s.timery.size, 0);
    assert.ok(s.zatrzymano());
    assert.equal(s.wypowiedzi.filter((x) => x === wolny).length, cpu ? 1 : 0);
  });
}
