const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const katalog = path.resolve(__dirname, '../czeslaw-next/studio');
let stanowisko, seria, bramka, adapterVision;
test.before(async () => {
  ({ stanowisko } = await import('../czeslaw-next/studio/stanowisko.mjs'));
  ({ seria } = await import('../czeslaw-next/studio/seria.mjs'));
  ({ bramka } = await import('../czeslaw-next/studio/bramka.mjs'));
  ({ adapterVision } = await import('../czeslaw-next/studio/adapter.mjs'));
});

// Żadnych zdjęć. Współrzędne stawów dla pionowej nogi i kąta prostego.
function punkty(dol = false) {
  const p = Array(17).fill(null);
  p[0] = { x: 200, y: 30, score: 1 };
  const uklad = dol ? [[200, 80], [200, 240], [280, 240], [280, 320]] :
    [[200, 80], [200, 160], [200, 240], [200, 320]];
  for (const [j, i] of [5, 11, 13, 15].entries()) p[i] = { x: uklad[j][0], y: uklad[j][1], score: 1 };
  return p;
}

const bezczynny = () => {};
function wejscie() {
  const s = seria(17, {
    wykonaj: bezczynny, pokaz: bezczynny, zwolnij: bezczynny,
    wstrzymaj: bezczynny, odrzuc: bezczynny, blad: bezczynny,
  });
  for (const typ of ['start', 'przysiad', 'kamera']) s.panel({ typ });
  return s;
}

const pakiet = { sesja: 17, nr: 1, typ: 'sylwetka', jakosc: 88, strona: null, faza: 'gora', licznik: 0 };

test('granica Vision przepuszcza tylko projekcję bez obrazu i stawów', () => {
  const dane = [];
  const adapter = adapterVision((e) => dane.push(e));
  adapter.probka(punkty(), 0);
  adapter.probka(punkty(), 0);
  adapter.probka([], 70);
  adapter.stop();
  adapter.probka(punkty(), 140);
  assert.deepEqual(dane, [
    { typ: 'sylwetka', faza: 'kalibracja', jakosc: 29, strona: null, licznik: 0 },
    { typ: 'utrata', faza: 'brak', jakosc: 0, strona: null, licznik: 0 },
  ]);
});

test('schematy źródeł, generacja, kolejność i brak portu modelu', () => {
  let ile = 0;
  const b = bramka(17, () => true, () => ile++);
  assert.equal(b.model, undefined);
  for (const zmiana of [
    { sesja: 16 }, { nr: -1 }, { nr: 1.1 }, { nr: Infinity }, { licznik: -1 }, { licznik: 0.1 },
    { licznik: NaN }, { licznik: '1' }, { jakosc: 101 }, { jakosc: 28 }, { jakosc: -1 },
    { strona: 'inna' }, { typ: 'stop' }, { faza: 'inna' }, { obraz: {} }, { punkty: [] },
    { tekst: 'obcy' }, { model: true }, { zrodlo: 'panel' }, { typ: 'utrata' },
  ]) assert.equal(b.vision({ ...pakiet, ...zmiana }), false);
  assert.equal(b.vision(pakiet), true);
  assert.equal(b.vision(pakiet), false);
  assert.equal(b.vision({ ...pakiet, nr: 5 }), true);
  assert.equal(b.vision({ ...pakiet, nr: 4 }), false);
  assert.equal(b.panel(pakiet), false);
  assert.equal(b.system({ sesja: 17, nr: 1, typ: 'trening' }), false);
  assert.equal(b.audio({ sesja: 17, nr: 1, typ: 'start', id: 1, generacja: 1, tekst: 'x' }), false);
  assert.equal(b.panel({ sesja: 17, nr: 1, typ: 'oddech', technika: 'wim' }), false);
  assert.equal(b.panel({ sesja: 17, nr: 1, typ: 'diagnoza' }), false);
  assert.equal(ile, 27);
  b.zamknij();
  assert.equal(b.vision({ ...pakiet, nr: 6 }), false);
});

test('brak zaliczenia bez dołu, ze skokiem licznika, duplikatem lub po utracie widoku', () => {
  const s = wejscie();
  const wyslij = (nr, e) => s.porty.vision({ ...pakiet, nr: nr * 2, ...e });
  const jeden = { typ: 'powtorzenie', licznik: 1 };
  assert.equal(wyslij(1, jeden), false);
  assert.equal(wyslij(2, { licznik: 2 }), false);
  assert.equal(wyslij(2.5, { faza: 'dol' }), false);
  assert.equal(wyslij(3, { faza: 'gora' }), true);
  assert.equal(wyslij(3.5, { faza: 'dol' }), true);
  assert.equal(wyslij(4, { ...jeden, licznik: 2 }), false);
  wyslij(5, { typ: 'utrata', faza: 'brak' });
  assert.equal(wyslij(6, jeden), false);
  assert.equal(wyslij(6.5, { faza: 'zejscie' }), false);
  assert.equal(wyslij(7, { faza: 'gora' }), true);
  assert.equal(wyslij(7.5, { faza: 'dol' }), true);
  assert.equal(wyslij(8, jeden), true);
  assert.equal(wyslij(9, jeden), false);
  assert.equal(wyslij(10, { licznik: 0 }), false);
  assert.equal(s.panel({ typ: 'dodaj' }), false);
  s.panel({ typ: 'pauza' });
  assert.equal(wyslij(11, { faza: 'dol', licznik: 1 }), false);
  s.panel({ typ: 'wznow' });
  assert.equal(wyslij(12, { typ: 'powtorzenie', licznik: 2 }), false);
  s.panel({ typ: 'stop' });
  assert.equal(s.stan().wynik, 1);
  assert.equal(wyslij(13, jeden), false);
});

function nasluchy() {
  const zbior = new Map();
  return {
    addEventListener(k, fn) { zbior.set(k, fn); },
    removeEventListener(k, fn) { if (zbior.get(k) === fn) zbior.delete(k); },
    nadaj: (k) => zbior.get(k)?.(),
    liczba: () => zbior.size,
  };
}

// Ten sam kontroler, odtwarzacz, Core, walidacja i licznik co w przeglądarce.
// Sprzęt i API czasu są jedynymi atrapami.
function laboratorium(opcje = {}) {
  let teraz = 0;
  let pytania = 0;
  let pokazano;
  let watek;
  let wTrakcie = 0;
  let maksimum = 0;
  let probka = punkty();
  let odpowiedz;
  let ostatnie;
  const zadania = new Map();
  const watki = new Set();
  const proby = [];
  const tor = Object.assign(nasluchy(), { stop() { this.zatrzymany = true; } });
  const strumien = { getTracks: () => [tor], getVideoTracks: () => [tor] };
  const wideo = { currentTime: 0, readyState: 3, play: async () => opcje.bezPodgladu ? new Promise(() => {}) : undefined };
  const system = Object.assign(nasluchy(), {
    location: opcje.location, document: nasluchy(), performance: { now: () => teraz },
    setTimeout(fn, ms) { zadania.set(fn, teraz + ms); return fn; },
    clearTimeout(id) { zadania.delete(id); },
    navigator: { mediaDevices: {
      async getUserMedia(dane) {
        pytania++;
        ostatnie = dane;
        if (opcje.odmowa) throw { name: 'NotAllowedError' };
        if (opcje.spozniona) return new Promise((ok) => { odpowiedz = () => ok(strumien); });
        return strumien;
      },
    } },
    createImageBitmap: async () => ({ close() {} }),
    Worker: class {
      constructor() {
        watek = this;
        watki.add(this);
      }
      postMessage(dane) {
        if (dane.skrypty) {
          this.adres = dane.modelUrl;
          proby.push(dane.backend);
          if (opcje.bezBackendu) return;
          queueMicrotask(() => {
            if (opcje.bledne?.includes(dane.backend)) return this.onmessage?.({ data: { blad: true } });
            this.onmessage?.({ data: { backend: dane.backend } });
            if (!opcje.ladowanie) this.onmessage?.({ data: { gotowy: true } });
          });
        } else {
          wTrakcie++;
          maksimum = Math.max(maksimum, wTrakcie);
          this.zakoncz = () => {
            this.zakoncz = null;
            wTrakcie--;
            const osoba = { keypoints: probka, score: opcje.score ?? 0.9 };
            const wynik = !probka.length ? [] : opcje.dwie ? [osoba, osoba] : [osoba];
            this.onmessage?.({ data: { wynik } });
          };
          if (!opcje.zawies) this.zakoncz();
        }
      }
      terminate() { watki.delete(this); }
    },
  });
  if (opcje.bladGlosu) {
    system.SpeechSynthesisUtterance = class {};
    system.speechSynthesis = {
      getVoices: () => [{ lang: 'pl-PL', localService: true }],
      speak(k) { k.onerror(); }, cancel() {},
    };
  }
  const aplikacja = stanowisko(system, wideo, (s, d) => { pokazano = { s, d }; });
  const czekaj = () => new Promise((ok) => setImmediate(ok));
  const klik = (...lista) => lista.forEach(aplikacja.polecenie);
  async function krok(ms, nowa = true) {
    const doCzasu = teraz + ms;
    while (zadania.size) {
      const [fn, kiedy] = [...zadania.entries()].sort((a, b) => a[1] - b[1])[0];
      if (kiedy > doCzasu) break;
      teraz = kiedy;
      if (nowa) wideo.currentTime = teraz / 1000;
      zadania.delete(fn);
      fn();
      await czekaj();
    }
    teraz = doCzasu;
  }
  function czysto() {
    assert.equal(zadania.size, 0);
    assert.equal(watki.size, 0);
    assert.equal(system.liczba() + system.document.liczba() + tor.liczba(), 0);
    assert.equal(aplikacja.diagnostyka().zasoby, 0);
    assert.equal(wideo.srcObject ?? null, null);
    assert.equal(aplikacja.stan().aktywnyGlos ?? false, false);
    assert.equal(aplikacja.stan().oczekuje ?? 0, 0);
  }
  return {
    ...aplikacja, klik, system, tor, wideo, proby, krok, czekaj, czysto,
    pokazano: () => pokazano, pytania: () => pytania, dane: () => ostatnie,
    maksimum: () => maksimum, odpowiedz: () => odpowiedz(), watek: () => watek,
    async start() { klik('start', 'przysiad', 'kamera'); await czekaj(); },
    async seria(p) { probka = p; await krok(1200); },
  };
}

test('E2E od recepcji przez serię, pauzę i podsumowanie do kolejnej osoby', async () => {
  const l = laboratorium();
  l.czysto();
  l.klik('start', 'przysiad');
  assert.equal(l.pytania(), 0);
  l.klik('kamera');
  await l.czekaj();
  assert.equal(l.dane().audio, false);
  assert.equal(l.dane().video.width.exact, 640);
  assert.equal(l.dane().video.height.exact, 480);
  assert.ok(l.stan().napis);
  assert.equal(l.stan().faza, 'kalibracja');
  assert.ok(l.diagnostyka().zasoby >= 6);
  await l.seria(punkty());
  await l.seria(punkty(true));
  await l.seria(punkty());
  assert.equal(l.stan().wynik, 1);
  assert.equal(l.stan().poza, 'liczy');
  await l.seria(punkty(true));
  l.klik('pauza');
  await l.seria(punkty());
  l.klik('wznow');
  await l.seria(punkty());
  assert.equal(l.stan().wynik, 1);
  await l.seria(punkty(true));
  await l.seria(punkty());
  assert.equal(l.stan().wynik, 2);
  assert.equal(l.diagnostyka().odrzucone, 0);
  assert.ok(l.diagnostyka().fps > 14 && l.diagnostyka().fps <= 15);
  l.klik('stop');
  assert.equal(l.stan().ekran, 'wynik');
  assert.equal(l.pokazano().d.zasoby, 0);
  assert.equal(l.stan().wynik, 2);
  assert.ok(l.tor.zatrzymany);
  l.czysto();
  l.klik('powrot', 'start');
  assert.equal(l.stan().wynik, 0);
  assert.equal(l.stan().ekran, 'sesja');
  l.klik('stop');
  l.czysto();
});

test('utrata sylwetki, wyciszenie toru i zamrożone wideo przerywają zejście', async () => {
  const l = laboratorium();
  await l.start();
  for (const rodzaj of ['punkty', 'tor', 'klatki']) {
    await l.seria(punkty());
    await l.seria(punkty(true));
    if (rodzaj === 'punkty') await l.seria([]);
    if (rodzaj === 'tor') l.tor.nadaj('mute');
    if (rodzaj === 'klatki') await l.krok(2700, false);
    assert.equal(l.stan().faza, 'brak');
    await l.seria(punkty());
    assert.equal(l.stan().wynik, 0);
  }
  l.klik('stop');
  l.czysto();
});

test('odmowa zgody i pełna seria ręczna bez ponownego pytania', async () => {
  const l = laboratorium({ odmowa: true });
  await l.start();
  assert.equal(l.stan().ekran, 'wybor');
  assert.equal(l.diagnostyka().stan, 'odmowa');
  l.klik('recznie', 'dodaj', 'pauza', 'dodaj', 'wznow', 'dodaj', 'stop');
  assert.equal(l.pytania(), 1);
  assert.equal(l.stan().wynik, 2);
  assert.equal(l.stan().sposob, 'recznie');
  l.czysto();
});

test('późna zgoda po Stop nie dociera do kolejnej osoby', async () => {
  const l = laboratorium({ spozniona: true });
  await l.start();
  l.klik('stop', 'powrot', 'start', 'przysiad', 'recznie');
  l.odpowiedz();
  await l.czekaj();
  assert.ok(l.tor.zatrzymany);
  assert.equal(l.wideo.srcObject, null);
  assert.equal(l.stan().sposob, 'recznie');
  assert.equal(l.proby.length, 0);
  l.klik('stop');
  l.czysto();
});

test('ukrycie karty i błąd dźwięku, bez utraty napisów przed zamknięciem', async () => {
  const l = laboratorium({ bladGlosu: true });
  await l.start();
  assert.ok(l.diagnostyka().bledy > 0);
  assert.ok(l.stan().napis);
  assert.equal(l.diagnostyka().reakcja, 0);
  l.system.document.hidden = true;
  l.system.document.nadaj('visibilitychange');
  assert.equal(l.stan().ekran, 'recepcja');
  assert.ok(l.tor.zatrzymany);
  l.czysto();
});

test('WebGL, WASM, CPU i najwyżej 5 FPS, jedna klatka w locie', async () => {
  const l = laboratorium({ bledne: ['webgl', 'wasm'] });
  await l.start();
  await l.krok(2400);
  assert.deepEqual(l.proby, ['webgl', 'wasm', 'cpu']);
  assert.equal(l.diagnostyka().backend, 'cpu');
  assert.equal(l.diagnostyka().fps, 5);
  assert.equal(l.maksimum(), 1);
  l.klik('stop');
  l.czysto();
});

test('przeciążenie CPU odrzuca spóźnioną klatkę i nie uruchamia drugiej równolegle', async () => {
  const l = laboratorium({ bledne: ['webgl', 'wasm'], zawies: true });
  await l.start();
  await l.krok(700);
  l.watek().zakoncz();
  assert.equal(l.diagnostyka().ms, 500);
  assert.equal(l.diagnostyka().jakosc, 'przeciążenie');
  assert.equal(l.stan().faza, 'brak');
  await l.krok(4500);
  assert.equal(l.maksimum(), 1);
  assert.equal(l.stan().ekran, 'wybor');
  assert.equal(l.diagnostyka().zasoby, 2);
  l.klik('stop');
  l.czysto();
});

test('wynik po pauzie, po Stop i koniec strumienia nie wznawiają kamery', async () => {
  const l = laboratorium({ zawies: true });
  await l.start();
  await l.krok(200);
  l.klik('pauza', 'wznow');
  l.watek().zakoncz();
  assert.equal(l.stan().faza, 'kalibracja');
  assert.equal(l.stan().jakosc, null);
  const stary = l.watek().onmessage;
  l.tor.nadaj('ended');
  stary({ data: { wynik: [] } });
  assert.equal(l.stan().ekran, 'wybor');
  l.klik('stop');
  l.czysto();
});

test('prywatność i lokalna granica pomiaru', () => {
  const czytaj = (f) => fs.readFileSync(path.join(katalog, f), 'utf8');
  for (const f of fs.readdirSync(katalog).filter((f) => /\.(m?js|html)$/.test(f))) {
    assert.doesNotMatch(czytaj(f), /innerHTML|toDataURL|toBlob|MediaRecorder|localStorage|sessionStorage|fetch\(|WebSocket|XMLHttpRequest|sendBeacon|indexedDB/);
  }
  assert.doesNotMatch(czytaj('seria.mjs'), /keypoints|ImageBitmap|\.srcObject|wideo|\.getTracks/);
  assert.match(czytaj('index.html'), /Obraz zostaje na tym komputerze\. Nigdzie go nie wysyłamy i nie zapisujemy\./);
  assert.doesNotMatch(czytaj('index.html'), /'unsafe-eval'|'unsafe-inline'/);
});

test('postęp podglądu podczas wolnego startu detektora nie oznacza blokady', async () => {
  const l = laboratorium({ ladowanie: true });
  await l.start();
  await l.krok(5000);
  assert.equal(l.diagnostyka().model, 'ładowanie');
  assert.equal(l.diagnostyka().backend, 'webgl');
  assert.equal(l.diagnostyka().bledy, 0);
  const opozniona = l.watek().onmessage;
  l.klik('stop');
  opozniona({ data: { gotowy: true } });
  l.czysto();
});

test('zakończenie po alarmie oraz po wyjściu ze strony', async () => {
  for (const alarm of [false, true]) {
    const l = laboratorium();
    await l.start();
    if (alarm) {
      l.klik('bol');
      assert.ok(l.tor.zatrzymany);
      assert.equal(l.stan().ekran, 'alarm');
      l.klik('stop');
    } else l.system.nadaj('pagehide');
    l.czysto();
  }
});

test('odrzucone żądania, licznik błędów i izolacja diagnostyki od obrazu', async () => {
  const l = laboratorium();
  await l.start();
  l.klik('dodaj', 'trening', 'kamera');
  assert.equal(l.diagnostyka().odrzucone, 3);
  assert.equal(l.diagnostyka().typReakcji, 'napisy');
  assert.equal(l.diagnostyka().bledy, 0);
  assert.doesNotMatch(JSON.stringify(l.diagnostyka()), /keypoints|tekst|napis"|klatka|score|deviceId/);
  l.klik('stop');
  l.czysto();
});

test('zatrzymanie bezpośrednio podczas prośby o dostęp, a potem późno udzielona zgoda', async () => {
  const l = laboratorium({ spozniona: true });
  await l.start();
  l.klik('stop');
  l.czysto();
  l.odpowiedz();
  await l.czekaj();
  assert.equal(l.tor.zatrzymany, true);
  l.czysto();
});

test('kamera działa przez minutę ładowania, kalibracja ma własny limit', async () => {
  const l = laboratorium({ ladowanie: true });
  await l.start();
  for (const ms of [30000, 30000]) {
    await l.krok(ms);
    assert.equal(l.diagnostyka().stan, 'aktywna');
    assert.equal(l.diagnostyka().backend, 'webgl');
    assert.equal(l.diagnostyka().model, 'ładowanie');
    assert.equal(l.diagnostyka().przekroczono, false);
    assert.equal(l.diagnostyka().bledy, 0);
    assert.equal(l.stan().jakosc, null);
  }
  l.watek().onmessage({ data: { gotowy: true } });
  await l.seria([]);
  await l.krok(13799);
  assert.equal(l.diagnostyka().przekroczono, false);
  await l.krok(1);
  assert.equal(l.diagnostyka().przekroczono, true);
  assert.equal(l.diagnostyka().jakosc, 'pusto');
  await l.seria(punkty());
  assert.equal(l.diagnostyka().przekroczono, false);
  assert.equal(l.diagnostyka().jakosc, 'pewna');
  l.klik('stop');
  l.czysto();
});

test('niezależne terminy zgody, podglądu, backendu i modelu', async () => {
  for (const [k, granica, powod] of [
    ['spozniona', 45000, 'czas zgody'], ['bezPodgladu', 8000, 'blokada'],
    ['bezBackendu', 20000, 'uruchamianie'], ['ladowanie', 75000, 'ładowanie'],
  ]) {
    const l = laboratorium({ [k]: true });
    await l.start();
    await l.krok(granica - 1);
    assert.equal(l.stan().ekran, 'trening');
    assert.equal(l.diagnostyka().bledy, 0);
    await l.krok(1);
    if (k === 'spozniona' || k === 'bezPodgladu') {
      assert.equal(l.stan().ekran, 'wybor');
      assert.equal(l.diagnostyka().stan, powod);
    } else {
      assert.deepEqual(l.proby, ['webgl', 'wasm']);
      assert.equal(l.diagnostyka().stan, 'aktywna');
      assert.equal(l.diagnostyka()[k === 'ladowanie' ? 'model' : 'stanBackendu'], powod);
    }
    l.klik('stop');
    if (k === 'spozniona') {
      l.odpowiedz();
      await l.czekaj();
    }
    l.czysto();
  }
});

test('WebGL niedostępny, WASM przejmuje bez ponownego otwierania strumienia', async () => {
  const l = laboratorium({ bledne: ['webgl'] });
  await l.start();
  await l.krok(1500);
  assert.deepEqual(l.proby, ['webgl', 'wasm']);
  assert.equal(l.pytania(), 1);
  assert.equal(l.diagnostyka().backend, 'wasm');
  assert.equal(l.diagnostyka().model, 'gotowy');
  assert.equal(l.diagnostyka().jakosc, 'pewna');
  l.klik('stop');
  l.czysto();
});

test('pusto, przesłonięte kolano, druga osoba i zbyt niska ocena przerywają cykl', async () => {
  const opcje = {};
  const l = laboratorium(opcje);
  await l.start();
  for (const powod of ['pusto', 'częściowa', 'kilka osób', 'niepewna']) {
    await l.seria(punkty());
    await l.seria(punkty(true));
    assert.equal(l.stan().faza, 'dol');
    const p = punkty();
    if (powod === 'częściowa') p[13].score = 0.1;
    opcje.dwie = powod === 'kilka osób';
    opcje.score = powod === 'niepewna' ? 0.34 : 0.9;
    await l.seria(powod === 'pusto' ? [] : p);
    assert.equal(l.diagnostyka().jakosc, powod);
    assert.equal(l.diagnostyka().stan, 'aktywna');
    assert.equal(l.stan().faza, 'brak');
    opcje.dwie = false;
    opcje.score = 0.9;
    await l.seria(punkty());
    assert.equal(l.stan().wynik, 0);
  }
  l.klik('stop');
  l.czysto();
});

test('100 sesji na jednej stronie nie zostawia torów, nasłuchów ani zegarów', async () => {
  const l = laboratorium();
  for (let i = 0; i < 100; i++) {
    await l.start();
    await l.krok(800);
    l.klik('stop');
    l.czysto();
    l.klik('powrot');
  }
  assert.equal(l.pytania(), 100);
  assert.equal(l.maksimum(), 1);
});

test('długa próba symulowana ze stałą liczbą zasobów', async () => {
  const l = laboratorium();
  await l.start();
  await l.krok(6000);
  const ile = l.diagnostyka().zasoby;
  const dluga = process.env.BM_PROBA_STUDIO === '1';
  const pomiary = [];
  const bloki = dluga ? 12 : 2;
  for (let i = 0; i < bloki; i++) {
    for (let j = 0; j < (dluga ? 125 : 5); j++) {
      await l.seria(punkty(true));
      await l.seria(punkty());
    }
    assert.equal(l.diagnostyka().zasoby, ile);
    if (global.gc) {
      global.gc();
      pomiary.push(process.memoryUsage().heapUsed);
    }
  }
  assert.equal(l.stan().wynik, dluga ? 1500 : 10);
  if (dluga) {
    assert.equal(pomiary.length, bloki, 'Uruchom plik bezpośrednio przez node --expose-gc.');
    // Po rozgrzewce wyłapujemy wzrost sterty przekraczający 1 MiB.
    const stabilne = pomiary.slice(3);
    assert.ok(Math.max(...stabilne) - Math.min(...stabilne) < 1024 * 1024);
  }
  if (dluga) console.log({ ile, pomiary, powtorzenia: l.stan().wynik });
  l.klik('stop');
  l.czysto();
});

test('serwer próby odrzuca podmienione wagi i udostępnia tylko pliki demonstratora', async (t) => {
  const { przygotuj, serwer } = require('../czeslaw-next/studio/proba.cjs');
  assert.throws(() => przygotuj(() => Buffer.from('błąd')), /wersja wag/);
  const s = serwer(new Map());
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok));
  t.after(() => s.close());
  const adres = 'http://127.0.0.1:' + s.address().port;
  for (const [plik, kod] of [
    ['/czeslaw-next/studio/?diag=1&wagi=lokalne', 200], ['/czeslaw-next/studio/panel.mjs', 200],
    ['/czeslaw-next/studio/proba.cjs', 404], ['/.git/config', 404], ['/czeslaw-demo.html', 404],
  ]) {
    const odp = await fetch(adres + plik);
    assert.equal(odp.status, kod);
    await odp.text();
  }
  assert.equal((await fetch(adres + '/czeslaw-next/studio/', { method: 'POST' })).status, 404);
});

test('limit pierwszej klatki startuje dopiero po wysłaniu jej do analizy', async () => {
  const l = laboratorium({ bledne: ['webgl', 'wasm'], zawies: true });
  await l.start();
  await l.krok(4199);
  assert.equal(l.diagnostyka().model, 'gotowy');
  await l.krok(1);
  assert.equal(l.stan().ekran, 'wybor');
  l.klik('stop');
  l.czysto();
});

test('awarie backendu, ładowania i obliczeń mają odrębne przyczyny po wyłączeniu kamery', async () => {
  for (const [opcja, pole, opis] of [
    ['bezBackendu', 'stanBackendu', 'błąd'],
    ['ladowanie', 'model', 'błąd ładowania'],
    ['zawies', 'model', 'błąd analizy'],
  ]) {
    const l = laboratorium({ [opcja]: true });
    await l.start();
    await l.krok(230000);
    assert.deepEqual(l.proby, ['webgl', 'wasm', 'cpu']);
    assert.equal(l.diagnostyka()[pole], opis);
    assert.equal(l.diagnostyka().stan, 'wyłączona');
    assert.equal(l.diagnostyka().jakosc, 'brak pomiaru');
    l.klik('stop');
    l.czysto();
  }
});

test('parametr wag nie pozwala podać obcego adresu', async () => {
  for (const parametr of ['lokalne', 'https://obcy.invalid/']) {
    const href = 'http://127.0.0.1:8080/czeslaw-next/studio/?wagi=' + parametr;
    const l = laboratorium({ location: { href } });
    await l.start();
    assert.equal(l.watek().adres, parametr === 'lokalne' ?
      'http://127.0.0.1:8080/czeslaw-next/studio/wagi/model.json' :
      'https://tfhub.dev/google/tfjs-model/movenet/multipose/lightning/1');
    l.klik('stop');
    l.czysto();
  }
});
