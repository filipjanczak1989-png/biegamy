/* BLIZNA 607 (G1, 14.12.2026): Generał na serwerze. js/generator-planu.js działa w przeglądarce, w Node i w Edge Function (Deno) jako JEDEN plik,
   bez kopii; js/koperta-planu.js daje koperta() i sprawdz(). Test dowodzi trzech rzeczy: (a) jedna kopia logiki, (b) przeglądarka, Node,
   moduł ESM bez window/module i prawdziwy Deno liczą identycznie, (c) koperta i sprawdz robią to, co obiecują. Bez modelu językowego. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const cp = require('node:child_process');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8');
const SRC = { riegel: czytaj('js/riegel.js'), general: czytaj('js/generator-planu.js'), koperta: czytaj('js/koperta-planu.js') };
const WRAP = czytaj('supabase/functions/_shared/general-serwer.mjs');

const G = require('../js/generator-planu.js');
const K = require('../js/koperta-planu.js');

const TODAY = '2026-12-14';
const BAZA = { dystans: '10k', dataStartu: '2027-03-14', dniWTygodniu: 4, today: TODAY, poziom: { p10sec: 330, wynik: null, objetoscTygodniowa: 30 }, celCzasowy: null, bol: null };
const z = (o) => Object.assign({}, BAZA, o);
const WEJSCIA = [
  z({}),
  z({ dystans: '5k', dataStartu: '2027-02-07', dniWTygodniu: 3 }),
  z({ dystans: 'half', dataStartu: '2027-05-09', dniWTygodniu: 5, poziom: { p10sec: 300, wynik: null, objetoscTygodniowa: 40 } }),
  z({ dystans: 'marathon', dataStartu: '2027-09-05', dniWTygodniu: 5, poziom: { p10sec: 290, wynik: null, objetoscTygodniowa: 55 } }),
  z({ dystans: 'marathon', dataStartu: '2027-09-05', dniWTygodniu: 6, poziom: { p10sec: 270, wynik: null, objetoscTygodniowa: 70 } }),
  z({ celCzasowy: 3000, poziom: { p10sec: 300, wynik: null, objetoscTygodniowa: 35 } }),
  z({ celCzasowy: 1800 }),
  z({ poziom: { p10sec: null, wynik: { dystans_km: 5, czas_s: 1500 }, objetoscTygodniowa: 25 } }),
  z({ bol: { poziom: 1 } }), z({ bol: { poziom: 2 } }), z({ bol: { poziom: 3 } }),
  z({ poziom: { p10sec: null, wynik: null, objetoscTygodniowa: 6 } }),
  z({ poziom: { p10sec: 330, wynik: null, objetoscTygodniowa: 6 } }),
  z({ dystans: '5k', dataStartu: '2027-03-14', dniWTygodniu: 3, poziom: { p10sec: null, wynik: null, objetoscTygodniowa: 5 } }),
  z({ dataStartu: '2026-12-28' }),
  z({ dystans: 'half', dataStartu: '2027-01-24', poziom: { p10sec: 330, wynik: null, objetoscTygodniowa: 25 } }),
  z({ dniWTygodniu: 6, poziom: { p10sec: 255, wynik: null, objetoscTygodniowa: 60 } }),
  z({ poziom: { p10sec: 400, wynik: null, objetoscTygodniowa: 12 } }),
];

/* ── trzy środowiska liczące ───────────────────────────────────────────── */
function wSrodowisku({ przegladarka }) {
  const sb = {};
  vm.createContext(sb);
  if (przegladarka) sb.window = sb;
  for (const k of ['riegel', 'general', 'koperta']) vm.runInContext(SRC[k], sb, { filename: k + '.js' });
  return { G: sb.GeneratorPlanu, K: sb.BM_KOPERTA, sb };
}
function wyniki(g, k) {
  return JSON.stringify(WEJSCIA.map((we) => ({ w: g.ulozZWariantem(JSON.parse(JSON.stringify(we))), u: g.uloz(JSON.parse(JSON.stringify(we))), k: k.koperta(JSON.parse(JSON.stringify(we))) })));
}

test('(1) jedna kopia logiki: serwer importuje pliki js/, nie ma własnej wersji silnika', () => {
  assert.match(WRAP, /import "\.\.\/\.\.\/\.\.\/js\/riegel\.js";\s+import "\.\.\/\.\.\/\.\.\/js\/generator-planu\.js";\s+import "\.\.\/\.\.\/\.\.\/js\/koperta-planu\.js";/);
  const kopie = [];
  (function skan(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) skan(p);
      else if (/\.(ts|mjs|js)$/.test(e.name) && !/general-serwer\.mjs$/.test(e.name)) {
        const s = fs.readFileSync(p, 'utf8');
        if (/DANIELS_A\s*=|function uloz\s*\(|function ulozZWariantem\s*\(|function sufitWybiegania\s*\(/.test(s)) kopie.push(path.relative(KORZEN, p));
      }
    }
  })(path.join(KORZEN, 'supabase', 'functions'));
  assert.deepEqual(kopie, [], 'w funkcjach nie wolno trzymać drugiej kopii silnika');
  assert.ok(!/DANIELS_A\s*=|MAX_PRZYROST_TYG\s*=|PRZYROST_WG_BAZY\s*=/.test(SRC.koperta), 'koperta nie ma własnych stałych treningowych');
});

test('(2) przeglądarka (window), moduł bez window i module oraz Node liczą identycznie (18 wejść: plany, ściany, ból, Pierwszy plan)', () => {
  const przegladarka = wSrodowisku({ przegladarka: true });
  const modul = wSrodowisku({ przegladarka: false });
  const wzor = wyniki(G, K);
  assert.equal(wyniki(przegladarka.G, przegladarka.K), wzor, 'przeglądarka = Node');
  assert.equal(wyniki(modul.G, modul.K), wzor, 'moduł ESM = Node');
});

test('(3) bez window i bez module silnik wystawia się na globalThis; w przeglądarce i Node nie dokłada nic globalnego', () => {
  assert.equal(typeof wSrodowisku({ przegladarka: false }).sb.GeneratorPlanu, 'object');
  assert.equal(typeof globalThis.GeneratorPlanu, 'undefined', 'Node (CommonJS): nic na globalThis');
  assert.equal(typeof globalThis.BM_KOPERTA, 'object', 'koperta jak riegel: wystawia się zawsze');
});

const PROPOZYCJA_PRZYKLAD = { tydzien: 1, jednostki: [{ typ: 'Wybieganie', km: 14, tempo_s_km: 300 }, { typ: 'Tempo', km: 9 }, { typ: 'Interwały', km: 5 }, { typ: 'Bieg spokojny', km: 8 }, { typ: 'Regeneracja', km: 6 }] };
const DENO = (() => { try { const r = cp.spawnSync('deno', ['--version'], { encoding: 'utf8' }); return r.status === 0; } catch (e) { return false; } })();
test('(4) prawdziwy Deno: import _shared/general-serwer.mjs liczy tak samo jak Node', { skip: DENO ? false : 'brak deno w tym środowisku (CI); wariant (2) pokrywa moduł ESM' }, () => {
  const tmp = path.join(require('node:os').tmpdir(), 'bm-g1-deno-' + process.pid + '.mjs');
  const url = require('node:url').pathToFileURL(path.join(KORZEN, 'supabase/functions/_shared/general-serwer.mjs')).href;
  fs.writeFileSync(tmp, 'import { uloz, ulozZWariantem, koperta, sprawdz } from ' + JSON.stringify(url) + ';\n' +
    'const W = ' + JSON.stringify(WEJSCIA) + ';\n' +
    'console.log(JSON.stringify(W.map((we) => ({ w: ulozZWariantem(JSON.parse(JSON.stringify(we))), u: uloz(JSON.parse(JSON.stringify(we))), k: koperta(JSON.parse(JSON.stringify(we))) }))));\n' +
    'console.log(JSON.stringify(sprawdz(' + JSON.stringify(PROPOZYCJA_PRZYKLAD) + ', koperta(W[0]))));\n');
  try {
    const r = cp.spawnSync('deno', ['run', '-A', tmp], { encoding: 'utf8', maxBuffer: 1 << 28 });
    assert.equal(r.status, 0, r.stderr);
    const l = r.stdout.trim().split('\n');
    assert.equal(l[0], wyniki(G, K));
    assert.equal(l[1], JSON.stringify(K.sprawdz(PROPOZYCJA_PRZYKLAD, K.koperta(WEJSCIA[0]))), 'nazwany eksport sprawdz');
  } finally { fs.rmSync(tmp, { force: true }); }
});

/* ── koperta ───────────────────────────────────────────────────────────── */
function propozycjaZPlanu(r, nr) {
  return {
    tydzien: nr,
    jednostki: r.treningi.filter((t) => t.week_number === nr && t.workout_type !== 'Odpoczynek').map((t) => {
      const m = /^(\d+):(\d{2})/.exec(t.target_pace || '');
      const u = { typ: t.workout_type };
      if (t.target_distance_km != null) u.km = t.target_distance_km;
      if (m) u.tempo_s_km = +m[1] * 60 + +m[2];
      return u;
    }),
  };
}

test('(5) własny plan Generała mieści się w jego kopercie, w każdym tygodniu każdego wejścia', () => {
  let tygodni = 0;
  for (const we of WEJSCIA) {
    const k = K.koperta(we);
    const r = G.ulozZWariantem(JSON.parse(JSON.stringify(we)));
    assert.equal(k.ok, r.ok);
    if (!k.ok) continue;
    for (const w of k.tygodnie) {
      const s = K.sprawdz(propozycjaZPlanu(r, w.nr), k);
      assert.deepEqual(s.naruszenia, [], 'tydzień ' + w.nr + ' ' + we.dystans);
      tygodni++;
    }
  }
  assert.ok(tygodni > 150, 'sprawdzono ' + tygodni + ' tygodni');
});

test('(6) ściana silnika = koperta bez granic, z tą samą ścianą', () => {
  const k = K.koperta(z({ poziom: { p10sec: null, wynik: null, objetoscTygodniowa: 20 } }));
  assert.equal(k.ok, false);
  assert.equal(k.sciana.kod, 'BRAK_POZIOMU');
  assert.equal(K.sprawdz({ tydzien: 1, jednostki: [] }, k).naruszenia[0].kod, 'TYDZIEN_POZA_KOPERTA');
});

const K1 = K.koperta(BAZA);
const W1 = K1.tygodnie[0];
const kody = (s) => s.naruszenia.map((n) => n.kod);

test('(7) każde naruszenie ma kod, wartość, limit i obciętą wartość', () => {
  const s = K.sprawdz({ tydzien: 1, jednostki: [{ typ: 'Wybieganie', km: W1.jednostkaMaxKm + 4 }] }, K1);
  assert.deepEqual(kody(s), ['JEDNOSTKA_ZA_DLUGA']);
  assert.deepEqual(s.naruszenia[0], { kod: 'JEDNOSTKA_ZA_DLUGA', jednostka: 0, pole: 'km', wartosc: W1.jednostkaMaxKm + 4, limit: W1.jednostkaMaxKm, obcieta: W1.jednostkaMaxKm });
  assert.equal(s.zgodna, false);
  assert.equal(s.poprawiona.jednostki[0].km, W1.jednostkaMaxKm);
});

test('(8) tempo szybsze niż granica silnika jest cięte do granicy; wolniejsze przechodzi', () => {
  const lim = W1.tempoMinS['Bieg spokojny'];
  const s = K.sprawdz({ tydzien: 1, jednostki: [{ typ: 'Bieg spokojny', km: 5, tempo_s_km: lim - 40 }, { typ: 'Bieg spokojny', km: 5, tempo_s_km: lim + 40 }] }, K1);
  assert.deepEqual(kody(s), ['TEMPO_ZA_SZYBKIE']);
  assert.equal(s.poprawiona.jednostki[0].tempo_s_km, lim);
  assert.equal(s.poprawiona.jednostki[1].tempo_s_km, lim + 40);
});

test('(9) za dużo akcentów: nadmiarowe stają się spokojnym biegiem; za długi akcent jest cięty', () => {
  const s = K.sprawdz({ tydzien: 1, jednostki: [{ typ: 'Tempo', km: 4 }, { typ: 'Interwały', km: 4 }, { typ: 'Tempo', km: 4 }] }, K1);
  assert.ok(kody(s).includes('AKCENTY_LICZBA'));
  assert.equal(s.poprawiona.jednostki.filter((u) => u.typ === 'Tempo' || u.typ === 'Interwały').length, W1.akcentyMax);
  const d = K.sprawdz({ tydzien: 1, jednostki: [{ typ: 'Tempo', km: W1.akcentMaxKm + 3 }] }, K1);
  assert.deepEqual(kody(d), ['AKCENT_ZA_DLUGI']);
});

test('(10) za dużo dni biegowych: najkrótsze jednostki zamieniają się w odpoczynek', () => {
  const jednostki = [];
  for (let i = 0; i < W1.dniBiegoweMax + 2; i++) jednostki.push({ typ: 'Bieg spokojny', km: 3 + i * 0.5 });
  const s = K.sprawdz({ tydzien: 1, jednostki: jednostki }, K1);
  assert.ok(kody(s).includes('LICZBA_DNI'));
  assert.equal(s.poprawiona.jednostki.filter((u) => u.typ !== 'Odpoczynek').length, W1.dniBiegoweMax);
  assert.equal(s.poprawiona.jednostki[0].typ, 'Odpoczynek', 'najkrótsza poszła pierwsza');
});

test('(11) suma kilometrów tygodnia nie przekracza kmMax, cięcie proporcjonalne do 0,5 km', () => {
  const s = K.sprawdz({ tydzien: 1, jednostki: [{ typ: 'Bieg spokojny', km: 10 }, { typ: 'Bieg spokojny', km: 10 }, { typ: 'Bieg spokojny', km: 10 }, { typ: 'Bieg spokojny', km: 10 }] }, K1);
  assert.ok(kody(s).includes('SUMA_KM'));
  const suma = s.poprawiona.jednostki.reduce((a, u) => a + (u.km || 0), 0);
  assert.ok(suma <= W1.kmMax + 1e-9 && suma > W1.kmMax - 2, 'suma ' + suma + ' vs ' + W1.kmMax);
  s.poprawiona.jednostki.forEach((u) => assert.equal(u.km * 2, Math.round(u.km * 2), 'krok 0,5'));
});

test('(12) ból poziomu 3: pierwszy tydzień bez biegania, każda jednostka biegowa staje się odpoczynkiem; poziom 2 tnie objętość', () => {
  const k3 = K.koperta(z({ bol: { poziom: 3 } }));
  assert.equal(k3.tygodnie[0].kmMax, 0);
  const s = K.sprawdz({ tydzien: 1, jednostki: [{ typ: 'Bieg spokojny', km: 5 }, { typ: 'Wybieganie', km: 8 }] }, k3);
  assert.equal(s.zgodna, false);
  assert.ok(s.poprawiona.jednostki.every((u) => u.typ === 'Odpoczynek' && u.km === 0));
  const k2 = K.koperta(z({ bol: { poziom: 2 } }));
  assert.ok(k2.tygodnie[0].kmMax <= K1.tygodnie[0].kmMax * 0.65, 'poziom 2 ≈ 60% objętości');
  assert.ok(k2.tygodnie[0].akcentyMax === 0, 'poziom 2 bez akcentów');
});

test('(13) Pierwszy plan: limit minut biegu jednostki, bez kilometrów i temp', () => {
  const k = K.koperta(WEJSCIA[13]);
  assert.equal(k.rezim, 'pierwszy_plan');
  const w = k.tygodnie[0];
  assert.equal(w.kmMax, null);
  const s = K.sprawdz({ tydzien: 1, jednostki: [{ typ: 'Bieg spokojny', minutBiegu: w.minutBieguMax + 20 }] }, k);
  assert.deepEqual(kody(s), ['MINUTY_BIEGU']);
  assert.equal(s.poprawiona.jednostki[0].minutBiegu, w.minutBieguMax);
});

test('(14) śmieci na wejściu: nieznany typ, ujemne i nienumeryczne wartości, brak jednostek, zły tydzień', () => {
  const s = K.sprawdz({ tydzien: 1, jednostki: [{ typ: 'Skakanka', km: 3 }, { typ: 'Bieg spokojny', km: -4, tempo_s_km: 'szybko' }, { typ: 'Bieg spokojny', km: NaN }, null, 'x'] }, K1);
  assert.ok(kody(s).includes('TYP_NIEZNANY'));
  assert.ok(kody(s).includes('WARTOSC_NIEPOPRAWNA'));
  assert.ok(s.poprawiona.jednostki.every((u) => u.typ === 'Odpoczynek' || (u.km >= 0 && u.km === u.km)));
  assert.equal(K.sprawdz({ tydzien: 1 }, K1).zgodna, true);
  assert.equal(K.sprawdz(null, K1).naruszenia[0].kod, 'TYDZIEN_POZA_KOPERTA');
  assert.equal(K.sprawdz({ tydzien: 99, jednostki: [] }, K1).naruszenia[0].kod, 'TYDZIEN_POZA_KOPERTA');
  assert.equal(K.sprawdz({ tydzien: 1, jednostki: [] }, null).zgodna, false);
});

test('(15) ostrzeżenia nie są naruszeniami: bardzo lekki tydzień i jednostka krótsza niż minimum', () => {
  const s = K.sprawdz({ tydzien: 5, jednostki: [{ typ: 'Bieg spokojny', km: 2 }] }, K1);
  assert.equal(s.zgodna, true);
  assert.deepEqual(s.ostrzezenia.map((o) => o.kod).sort(), ['JEDNOSTKA_KROTKA', 'TYDZIEN_LEKKI']);
});

test('(16) własność: poprawiona propozycja jest zgodna, idempotentna i nigdy cięższa niż wejście (800 losowych propozycji)', () => {
  let ziarno = 12345;
  const los = () => { ziarno = (ziarno * 1103515245 + 12345) & 0x7fffffff; return ziarno / 0x7fffffff; };
  const typy = ['Bieg spokojny', 'Wybieganie', 'Regeneracja', 'Tempo', 'Interwały', 'Odpoczynek', 'Skakanka'];
  const kopy = [K1, K.koperta(z({ bol: { poziom: 3 } })), K.koperta(z({ bol: { poziom: 2 } })), K.koperta(WEJSCIA[3])];
  for (let n = 0; n < 800; n++) {
    const k = kopy[n % kopy.length];
    const nr = 1 + Math.floor(los() * k.tygodnie.length);
    const il = Math.floor(los() * 8);
    const jednostki = [];
    for (let i = 0; i < il; i++) jednostki.push({ typ: typy[Math.floor(los() * typy.length)], km: Math.round(los() * 40 * 2) / 2, tempo_s_km: 200 + Math.floor(los() * 300) });
    const s = K.sprawdz({ tydzien: nr, jednostki: jednostki }, k);
    const s2 = K.sprawdz(s.poprawiona, k);
    assert.equal(s2.zgodna, true, 'poprawiona nadal narusza: ' + JSON.stringify(s2.naruszenia));
    assert.deepEqual(s2.poprawiona, s.poprawiona, 'idempotencja');
    const sumaPrzed = jednostki.reduce((a, u) => a + (u.typ === 'Skakanka' || u.typ === 'Odpoczynek' ? 0 : u.km), 0);
    const sumaPo = s.poprawiona.jednostki.reduce((a, u) => a + (u.km || 0), 0);
    assert.ok(sumaPo <= sumaPrzed + 1e-9, 'objętość nie rośnie');
    const w = k.tygodnie[nr - 1];
    if (w.kmMax != null) assert.ok(sumaPo <= w.kmMax + 1e-9);
    assert.ok(s.poprawiona.jednostki.filter((u) => u.typ !== 'Odpoczynek').length <= w.dniBiegoweMax);
  }
});

test('(17) wejście nie jest mutowane; wynik zależy tylko od wejścia (bez zegara i losowości)', () => {
  const we = JSON.parse(JSON.stringify(BAZA));
  const przed = JSON.stringify(we);
  K.koperta(we);
  assert.equal(JSON.stringify(we), przed);
  const p = { tydzien: 1, jednostki: [{ typ: 'Wybieganie', km: 99 }] };
  const pp = JSON.stringify(p);
  K.sprawdz(p, K1);
  assert.equal(JSON.stringify(p), pp);
  assert.ok(!/Date\.now|new Date\(|Math\.random|document\.|window\./.test(SRC.koperta.replace(/\/\*[\s\S]*?\*\//g, '')));
});

test('(18) pliki js/ ładowane przez serwer nie mają w liniach import/export napisu-adresu (CLI deploy bierze go za plik)', () => {
  const RX = /(?:import|export)\s+(?:{[^{}]+}|.*?)\s*(?:from)?\s*['"](.*?)['"]|import\(\s*['"](.*?)['"]\)/g;
  for (const p of ['js/riegel.js', 'js/generator-planu.js', 'js/koperta-planu.js']) {
    const s = czytaj(p).replace(/\r/g, '');
    for (const m of s.matchAll(RX)) assert.ok(!/^[./]/.test(m[1] || m[2] || ''), p + ':' + s.slice(0, m.index).split('\n').length + ' → ' + (m[1] || m[2]));
  }
});

test('(20) kmMax = plan Generała zaokrąglony w górę do 0,5 km, bez luzu; o 0,5 km więcej to naruszenie', () => {
  let sprawdzone = 0;
  for (const we of WEJSCIA) {
    const k = K.koperta(we); if (!k.ok) continue;
    const r = G.ulozZWariantem(JSON.parse(JSON.stringify(we)));
    for (const w of k.tygodnie) {
      if (w.kmMax == null || w.kmMax === 0) continue;
      const suma = r.treningi.filter((t) => t.week_number === w.nr).reduce((s, t) => s + (t.target_distance_km || 0), 0);
      const obj = (r.meta.objetosciTygodni || [])[w.nr - 1] || 0;
      assert.equal(w.kmMax, Math.ceil(Math.max(suma, obj) * 2 - 1e-9) / 2, 'tydzień ' + w.nr);
      const jednostki = []; let reszta = w.kmMax + 0.5;
      while (reszta > 0 && jednostki.length < w.dniBiegoweMax) { const km = Math.min(reszta, w.jednostkaMaxKm); jednostki.push({ typ: 'Bieg spokojny', km: km }); reszta -= km; }
      if (reszta > 0) continue;
      assert.ok(K.sprawdz({ tydzien: w.nr, jednostki: jednostki }, k).naruszenia.some((n) => n.kod === 'SUMA_KM'), 'tydzień ' + w.nr + ' +0,5 km');
      sprawdzone++;
    }
  }
  assert.ok(sprawdzone > 50, 'sprawdzone tygodnie: ' + sprawdzone);
});

test('(21) granica tempa: tempoMinS = najszybsze tempo planu minus dokładnie 5 s; sekunda szybciej to naruszenie, na granicy nie', () => {
  const r = G.ulozZWariantem(JSON.parse(JSON.stringify(BAZA)));
  const sek = (p) => { const m = /^(\d+):(\d{2})/.exec(p); return +m[1] * 60 + +m[2]; };
  const spokojne = r.treningi.filter((t) => t.week_number === 1 && t.workout_type === 'Bieg spokojny').map((t) => sek(t.target_pace));
  const lim = W1.tempoMinS['Bieg spokojny'];
  assert.equal(K.TOLERANCJA_TEMPA_S, 5);
  assert.equal(lim, Math.min.apply(null, spokojne) - 5);
  assert.deepEqual(kody(K.sprawdz({ tydzien: 1, jednostki: [{ typ: 'Bieg spokojny', km: 5, tempo_s_km: lim }] }, K1)), []);
  assert.deepEqual(kody(K.sprawdz({ tydzien: 1, jednostki: [{ typ: 'Bieg spokojny', km: 5, tempo_s_km: lim - 1 }] }, K1)), ['TEMPO_ZA_SZYBKIE']);
});

test('(22) wrapper serwera eksportuje GeneratorPlanu, Koperta, uloz, ulozZWariantem, koperta, sprawdz, każdy ze swojego źródła', () => {
  assert.match(WRAP, /export const uloz = general\.uloz;/);
  assert.match(WRAP, /export const ulozZWariantem = general\.ulozZWariantem;/);
  assert.match(WRAP, /export const koperta = Koperta\.koperta;/);
  assert.match(WRAP, /export const sprawdz = Koperta\.sprawdz;/);
  assert.match(WRAP, /export \{ general as GeneratorPlanu, Koperta \};/);
});

test('(19) żaden tekst dla użytkownika w kopercie nie zawiera "AI"; moduł nie woła modelu ani sieci', () => {
  assert.ok(!/\bAI\b|fetch\(|XMLHttpRequest|anthropic|gemini/i.test(SRC.koperta));
});
