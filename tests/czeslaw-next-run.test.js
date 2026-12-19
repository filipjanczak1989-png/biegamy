const test = require('node:test');
const assert = require('node:assert/strict');
let r, sym;
test.before(async () => {
  r = await import('../czeslaw-next/run/bieg.mjs');
  sym = await import('../czeslaw-next/run/symulator.mjs');
});

test('symulator biegnie 2 km, czas i międzyczasy w sekundach na km', () => {
  const b = r.bieg();
  for (let i = 0; i <= 601; i++) b.krok(i * 1000, r.symulator(i, 300));
  const w = b.wynik();
  assert.ok(Math.abs(w.m - 6010 / 3) < 0.001);
  assert.ok(Math.abs(w.srednie - 300) < 0.001);
  assert.ok(Math.abs(w.wygladzone - 300) < 0.001);
  assert.ok(Math.abs(w.kilometry[1].odcinek - 300000) < 1);
  assert.equal(w.srednieBpm, 140);
  assert.equal(b.okrazenie().okrazenia.length, 1);
});

test('niepewny sygnał, skok GPS, brak tętna i powrót bez skrótu', () => {
  const b = r.bieg();
  b.krok(0, r.symulator(0));
  b.krok(1000, r.symulator(100));
  const brak = b.krok(16000);
  assert.ok(brak.brakGPS && brak.brakBpm);
  assert.equal(brak.bpm, null);
  assert.equal(b.krok(18000, r.symulator(80)).m, 0);
  assert.equal(b.krok(19000, { gps: { lat: 1, lon: 1, dokladnosc: 100 } }).m, 0);
  assert.equal(b.krok(20000, { bpm: 999 }).bpm, null);
});

test('pauza, anulowanie, zapis bez pozycji i odtworzenie bez czasu awarii', () => {
  const b = r.bieg();
  b.krok(0, r.symulator(0));
  b.krok(1000, r.symulator(1));
  b.pauza(2000);
  assert.equal(b.krok(99999).ms, 2000);
  const stan = b.zapis();
  assert.doesNotMatch(JSON.stringify(stan), /lat|lon|gps/i);
  const po = r.bieg({ wznow: stan });
  assert.ok(po.wynik().pauza);
  po.wznow(100000);
  assert.equal(po.krok(101000, r.symulator(100)).m, stan.m);
  po.stop(102000);
  assert.equal(po.krok(200000).ms, 4000);
});

test('odcinki według czasu i odległości, plan nie może być niejednoznaczny', () => {
  assert.throws(() => r.bieg({ plan: [{ sekundy: 1, metry: 1 }] }));
  assert.throws(() => r.bieg({ plan: [{ sekundy: 2, tempo: [400, 200] }] }));
  const b = r.bieg({ plan: [{ sekundy: 10 }, { metry: 10 }] });
  b.krok(0, r.symulator(0));
  assert.equal(b.krok(10000, r.symulator(10)).etap, 1);
  assert.ok(b.krok(14000, r.symulator(14)).zakonczony);
});

test('limit komunikatów i strefy', () => {
  const b = r.bieg({ plan: [{ sekundy: 300, tetno: [120, 140], tempo: [300, 330] }] });
  assert.match(b.krok(0, r.symulator(0, 360, 170)).mowa[0], /powyżej/);
  assert.deepEqual(b.krok(10000, r.symulator(10, 360, 170)).mowa, []);
  assert.match(b.krok(20000, r.symulator(20, 360, 130)).mowa[0], /wolniejsze/);
});

test('symulacja wszystkich etapów od rozgrzewki do końca', () => {
  const s = sym.symulacja('odcinki');
  const kolejne = new Set();
  const ustawienia = { tempo: 300, puls: 135 };
  for (let i = 0; i < 400; i++) {
    const w = s.krok(ustawienia);
    if (w.zakonczony) break;
    kolejne.add(w.etap);
  }
  assert.deepEqual([...kolejne], [0, 1, 2, 3, 4]);
  assert.ok(s.wynik().zakonczony);
  assert.ok(s.wynik().ms >= 285000 && s.wynik().ms <= 287000);
  assert.equal(s.wynik().srednieBpm, 135);
});

test('symulator nie łączy przerw i zmiana tempa nie przesuwa przeszłości', () => {
  const s = sym.symulacja('spokojny');
  const p = { tempo: 300, puls: 135 };
  s.krok(p, 31);
  assert.ok(Math.abs(s.wynik().m - 100) < 0.001);
  const wolniej = s.krok({ ...p, tempo: 600 }, 30);
  assert.ok(Math.abs(wolniej.wygladzone - 600) < 0.001);
  assert.ok(Math.abs(wolniej.srednie - 400) < 0.001);
  const utrata = s.krok({ ...p, brakGPS: true, brakBpm: true }, 15);
  assert.equal(utrata.wygladzone, null);
  assert.equal(utrata.bpm, null);
  assert.equal(s.krok(p).m, utrata.m);
  const odtworzony = sym.symulacja('spokojny', s.zapis());
  assert.equal(odtworzony.wynik().pauza, true);
  odtworzony.wznow();
  assert.equal(odtworzony.krok(p).m, s.wynik().m);
});

test('brakujące pomiary, granice i uszkodzony zapis', () => {
  assert.throws(() => sym.symulacja('błąd'));
  assert.throws(() => sym.symulacja('spokojny', {}));
  assert.throws(() => r.symulator(0, 0));
  assert.equal(sym.czas(null), 'brak');
  assert.equal(sym.czas(359.6), '6:00');
  const b = r.bieg();
  b.krok(0, { gps: { lat: 90.1, lon: 0, dokladnosc: 1 } });
  assert.equal(b.krok(14999).brakGPS, false);
  assert.equal(b.krok(15000).brakGPS, true);
  assert.equal(b.wynik().srednie, null);
  assert.equal(b.wynik().srednieBpm, null);
});

test('pauza i zakończenie pozostają rozłączne', () => {
  const b = r.bieg({ plan: [{ sekundy: 1 }] });
  assert.equal(b.pauza(1000).zakonczony, true);
  assert.equal(b.wznow(2000).pauza, false);
  assert.equal(b.okrazenie().okrazenia.length, 0);
});

test('tryb offline ogranicza się do lokalnych plików symulacji', async () => {
  const fs = require('node:fs');
  const vm = require('node:vm');
  const podstawa = 'http://localhost/czeslaw-next/run/';
  const kod = (nazwa) => fs.readFileSync(require('node:path').join(__dirname, '../czeslaw-next/run', nazwa), 'utf8');
  const zdarzenia = {};
  const kopia = new Set();
  const cache = {
    addAll: (pliki) => pliki.forEach((url) => kopia.add(url)),
    match: (url) => kopia.has(url) ? 'kopia' : null,
  };
  vm.runInNewContext(kod('offline.js'), {
    URL, caches: { open: async () => cache },
    self: {
      location: { href: podstawa + 'offline.js' },
      registration: { scope: podstawa },
      addEventListener: (typ, fn) => { zdarzenia[typ] = fn; },
    },
  });
  let odpowiedz;
  await new Promise((ok) => zdarzenia.install({ waitUntil: ok }));
  for (const url of kopia) {
    assert.ok(fs.existsSync(require('node:path').join(__dirname, '..', new URL(url).pathname)));
  }
  function pobierz(url) {
    odpowiedz = null;
    zdarzenia.fetch({ request: { url, method: 'GET' }, respondWith: (p) => { odpowiedz = p; } });
    return odpowiedz;
  }
  assert.equal(await pobierz(podstawa), 'kopia');
  assert.equal(await pobierz(podstawa + 'widok.mjs'), 'kopia');
  assert.equal(pobierz(podstawa + 'api'), null);
  for (const plik of ['index.html', 'bieg.mjs', 'widok.mjs', 'symulator.mjs']) {
    assert.doesNotMatch(kod(plik), /innerHTML|geolocation|navigator\.bluetooth|supabase|fetch\(|https?:/);
  }
});

test('znany łuk geograficzny i odrzucenie słabej dokładności', () => {
  const d = r.metry({ lat: 0, lon: 0 }, { lat: 0, lon: 1 });
  assert.ok(Math.abs(d - 111194.93) < 0.1);
  const b = r.bieg();
  b.krok(0, r.symulator(0));
  b.krok(1000, { gps: { ...r.symulator(1).gps, dokladnosc: 100 } });
  assert.equal(b.wynik().m, 0);
});

test('nie łączy punktów po długiej luce nawet bez kroków zegara', () => {
  const b = r.bieg();
  b.krok(0, r.symulator(0));
  assert.equal(b.krok(20000, r.symulator(20)).m, 0);
});

test('skok GPS zachowuje ostatni wiarygodny odczyt', () => {
  const s = sym.symulacja('kilometr');
  const p = { tempo: 300, puls: 140 };
  s.krok(p);
  assert.equal(s.krok({ ...p, skok: true }).m, 0);
  assert.ok(Math.abs(s.krok(p).m - 20 / 3) < 0.001);
});
