// Blizna #493 (4.12.2026) — generator planu, METODYKA V2 paczka 1: tempa. Za przełącznikiem we.metodyka === 'v2'; brak pola albo inna wartość = V1 (Daniels), bez zmian.
//
// Decyzje Filipa 2.12 23:25: strefy z praktyki jako MNOŻNIKI P10 (spokojne i wybieganie ×1,30–1,37, regeneracja ×1,43–1,50 i ≥ 20 s/km wolniej niż wolny koniec
// spokojnego, próg ×1,08–1,13, interwały ×1,00–1,03); spokojne i regeneracja ZAWSZE z formy; progresja akcentów po tygodniach lżejszych, największy krok
// 4 s/km; cel wymagający więcej niż suma kroków = jasny komunikat „cel ambitny”, bez cichego ścinania. Tempo startowe (M) zostaje z celu jak w V1.
// 6 profili = TEST ZŁOTY (plansza 2.12/3.12): A 5 km, B 10 km, C półmaraton, D maraton, E 10 km P10 3:12, F 10 km P10 7:00. Oczekiwania liczone tu NIEZALEŻNIE
// (mnożniki z decyzji), nie wołają wzorów silnika.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../js/generator-planu.js');

const DZIS = '2026-11-30';
const PROFILE = {
  A: { dystans: '5k', start: '2027-03-07', dni: 4, km: 25, wynik: { dystans_km: 5, czas_s: 1590 }, cel: 1500, tyg: 14 },
  B: { dystans: '10k', start: '2027-03-07', dni: 6, km: 70, wynik: { dystans_km: 10, czas_s: 2010 }, cel: 1920, tyg: 14 },
  C: { dystans: 'half', start: '2027-03-21', dni: 4, km: 35, wynik: { dystans_km: 10, czas_s: 3000 }, cel: 6300, tyg: 16 },
  D: { dystans: 'marathon', start: '2027-04-18', dni: 4, km: 40, wynik: { dystans_km: 10, czas_s: 3600 }, cel: null, tyg: 20 },
  E: { dystans: '10k', start: '2027-02-21', dni: 6, km: 80, wynik: { dystans_km: 10, czas_s: 1920 }, cel: 1920, tyg: 12 },
  F: { dystans: '10k', start: '2027-02-21', dni: 4, km: 20, wynik: { dystans_km: 10, czas_s: 4200 }, cel: null, tyg: 12 }
};
const we = (p, metodyka) => Object.assign({ dystans: p.dystans, dataStartu: p.start, dniWTygodniu: p.dni, today: DZIS, poziom: { p10sec: null, wyniki: [p.wynik], objetoscTygodniowa: p.km }, celCzasowy: p.cel, bol: null }, metodyka === undefined ? {} : { metodyka });
const ulozOk = (p, m) => { const r = G.uloz(we(p, m)); assert.equal(r.ok, true, JSON.stringify(r.sciana || null)); return r; };
const p10Z = (w) => w.czas_s * Math.pow(10 / w.dystans_km, 1.06) / 10;   // Riegel 1,06 jak w silniku (js/riegel.js)
/* Forma z silnika (meta.p10sec_forma, całe sekundy) musi zgadzać się z niezależnym Riegelem co do 2 s; wzory V2 liczymy od niej, z tolerancją 1 s na zaokrąglenie. */
const blisko = (akt, oczek, opis) => assert.ok(Math.abs(sek(akt) - oczek) <= 1.001, opis + ': ' + akt + ' vs ' + mmss(oczek));
const mmss = (s) => { s = Math.round(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const sek = (t) => { const [m, s] = t.split(':').map(Number); return m * 60 + s; };
const paceZ = (t) => { const m = /(\d+:\d\d)\/km/.exec(t.target_pace || ''); return m ? sek(m[1]) : null; };
const pole = (r) => r.treningi.filter((t) => t.workout_type);

test('(1) V1 jest domyślne: brak pola, „v1” i nieznana wartość („V2”, „v3”, pusta) dają ten sam plan co dotąd (Daniels: B = E 4:01, Reg 4:22, M 3:31, T 3:19, I 3:04)', () => {
  const baza = JSON.stringify(ulozOk(PROFILE.B));
  for (const m of ['v1', 'V2', 'v3', '', null, 2]) assert.equal(JSON.stringify(ulozOk(PROFILE.B, m)), baza, 'metodyka=' + JSON.stringify(m));
  const r = ulozOk(PROFILE.B);
  assert.equal(r.meta.metodyka, 'v1'); assert.equal(r.meta.v2, null);
  assert.equal(JSON.stringify(r.meta.tempa), JSON.stringify({ E: '4:01', Reg: '4:22', M: '3:31', T: '3:19', I: '3:04', R: '2:50' }));
});

test('(2) V2, 6 profili: spokojne ×1,335 P10 i regeneracja ×1,465 (≥ 20 s za wolnym końcem spokojnego), z FORMY a nie z celu; próg ×1,105 i interwały ×1,015 na starcie', () => {
  for (const [id, p] of Object.entries(PROFILE)) {
    const r = ulozOk(p, 'v2'), pf = r.meta.p10sec_forma, t = r.meta.tempa;
    assert.equal(r.meta.metodyka, 'v2', id);
    assert.ok(Math.abs(pf - p10Z(p.wynik)) <= 2, id + ': forma z silnika zgodna z Riegelem');
    blisko(t.E, pf * 1.335, id + ' E');
    blisko(t.Reg, Math.max(pf * 1.465, pf * 1.37 + 20), id + ' Reg');
    assert.ok(sek(t.Reg) >= pf * 1.37 + 20 - 1, id + ': regeneracja ≥ 20 s/km wolniej niż wolny koniec spokojnego');
    blisko(t.T, pf * 1.105, id + ' T na starcie');
    blisko(t.I, pf * 1.015, id + ' I na starcie');
  }
});

test('(3) V2: spokojne, wybieganie i regeneracja stoją na jednym tempie z formy przez cały plan (zakres z formy, przesuwa go tylko nowy wynik); tempo startowe M zostaje z celu jak w V1', () => {
  for (const [id, p] of Object.entries(PROFILE)) {
    const r = ulozOk(p, 'v2'), v1 = ulozOk(p, 'v1');
    for (const typ of ['Bieg spokojny', 'Wybieganie', 'Regeneracja']) {
      const zbior = new Set(pole(r).filter((t) => t.workout_type === typ && paceZ(t)).map(paceZ));
      assert.ok(zbior.size === 1 || (zbior.size === 0 && typ !== 'Bieg spokojny' && !(id === 'B' && typ === 'Regeneracja')), id + ' ' + typ + ': jedno tempo przez cały plan (bywa 0 tylko tam, gdzie plan nie ma takich jednostek): ' + [...zbior].join(','));
    }
    assert.equal(r.meta.tempa.M, v1.meta.tempa.M, id + ': M z celu bez zmian'); assert.equal(r.meta.tempa.R, v1.meta.tempa.R, id + ': R bez zmian');
  }
});

test('(4) V2: kroki tempa akcentów — co tydzień lżejszy, największy krok 4 s/km, nie dalej niż do celu; plan krokowy liczony z liczby tygodni budowy', () => {
  for (const [id, p] of Object.entries(PROFILE)) {
    const r = ulozOk(p, 'v2'), pf = r.meta.p10sec_forma, pc = p.cel ? r.meta.p10sec : null;   /* P10 celu liczy silnik (meta.p10sec = z czego liczone strefy, przy celu: z celu) */
    const budowa = r.meta.tygodnie - r.meta.taperTygodni, ile = Math.floor((budowa - 2) / G.LIMITY.ZRZUT_CO), luka = r.meta.v2.lukaFormaCel_s;   /* tygodnie lżejsze 4, 8, … nie później niż budowa − 2 (paczka 2, blizna-495) */
    assert.ok(Math.abs(luka - (pc != null ? Math.max(0, pf - pc) : 0)) <= 1, id + ': luka forma → cel zgodna z meta (±1 s na zaokrąglenia)');
    const krok = ile > 0 && luka > 0 ? Math.min(4, Math.round(luka / ile)) : 0;
    assert.equal(r.meta.v2.krokiTempa, ile, id); assert.equal(r.meta.v2.krokS, krok, id);
    for (const typ of ['Tempo', 'Interwały']) {
      const baza = typ === 'Tempo' ? pf * 1.105 : pf * 1.015;
      const wTyg = {}; pole(r).filter((t) => t.workout_type === typ && paceZ(t) != null).forEach((t) => { wTyg[t.week_number || t.tydzien] = paceZ(t); });
      const tygodnie = Object.keys(wTyg).map(Number).sort((a, b) => a - b);
      assert.ok(tygodnie.length >= 3, id + ' ' + typ + ': plan ma co najmniej 3 jednostki z tempem (bez tego pętla nic nie sprawdza)');
      for (const t of pole(r).filter((x) => x.workout_type === typ && paceZ(x) != null)) {   /* opis jednostki niesie to samo tempo co pole target_pace */
        const md = /@ (\d+:\d\d)\/km|(\d+) min ciągłego biegu @ (\d+:\d\d)\/km/.exec(t.description || '');
        assert.ok(md, id + ' ' + typ + ': opis bez tempa: ' + t.description); assert.equal(sek(md[1] || md[3]), paceZ(t), id + ' ' + typ + ' tydz. ' + t.week_number + ': tempo w opisie = target_pace');
      }
      let poprz = null;
      for (const n of tygodnie) {
        const oczek = baza - Math.min(luka, Math.min(ile, Math.floor((n - 1) / G.LIMITY.ZRZUT_CO)) * krok);
        assert.ok(Math.abs(wTyg[n] - oczek) <= 1, id + ' ' + typ + ' tydz. ' + n + ': ' + wTyg[n] + ' vs ' + Math.round(oczek));
        if (poprz != null) { assert.ok(wTyg[n] <= poprz, id + ': tempo akcentu nie zwalnia'); assert.ok(poprz - wTyg[n] <= 4 + 1, id + ': krok ≤ 4 s/km'); }
        poprz = wTyg[n];
      }
    }
    blisko(r.meta.v2.tempaNaKoniecBudowy.T, pf * 1.105 - Math.min(luka, ile * krok), id + ' T na koniec budowy');
  }
});

test('(4b) V2: kroki nigdy nie przekraczają luki do celu (cel o ~2 s/km szybszy od formy: zaokrąglony krok × liczba kroków byłby większy niż luka)', () => {
  const p = Object.assign({}, PROFILE.E, { cel: 1908 });   // 31:48 przy formie 32:00
  const r = ulozOk(p, 'v2'), pf = r.meta.p10sec_forma, luka = r.meta.v2.lukaFormaCel_s;
  assert.ok(luka >= 1 && luka <= 3, 'luka ' + luka);
  assert.ok(r.meta.v2.krokiTempa * r.meta.v2.krokS > luka, 'warunek przypadku: suma kroków > luka');
  blisko(r.meta.v2.tempaNaKoniecBudowy.T, pf * 1.105 - luka, 'T nie schodzi poniżej tempa z celu');
  const wTyg = pole(r).filter((t) => t.workout_type === 'Tempo' && paceZ(t) != null).map(paceZ);
  assert.ok(Math.min(...wTyg) >= pf * 1.105 - luka - 1);
});

test('(4c) formularz (zawodnik.html): V2 tylko przez localStorage bm_generator_metodyka = "v2", odczyt w try/catch, domyślnie "v1"', () => {
  const Z = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'zawodnik.html'), 'utf8');
  /* 606h: odczyt ma jedno miejsce (_genMetodyka), z którego biorą formularz i „Przelicz tempa” */
  assert.ok(Z.includes("function _genMetodyka() { try { return localStorage.getItem('bm_generator_metodyka') === 'v2' ? 'v2' : 'v1'; } catch (e) { return 'v1'; } }"));
  assert.equal(Z.split('metodyka: _genMetodyka(),').length - 1, 2, 'formularz i „Przelicz tempa”');
  assert.equal((Z.match(/bm_generator_metodyka/g) || []).length, 2, 'klucz tylko w tym jednym miejscu (kod + komentarz)');
});

test('(5) V2, cel ambitny: gdy cel wymaga więcej niż suma kroków, plan NIE ścina po cichu — meta.v2.celAmbitny z liczbą i zdaniem; cel w zasięgu formy i brak celu: bez komunikatu i bez kroków', () => {
  const r = {}; for (const id of Object.keys(PROFILE)) r[id] = ulozOk(PROFILE[id], 'v2').meta.v2;
  for (const id of ['A', 'B', 'C']) {   /* B od paczki 2: budowa 13 tyg. ma tylko 2 tygodnie lżejsze (nie w 2 ostatnich), więc 2 kroki × 4 s < 9 s */
    const a = r[id].celAmbitny; assert.ok(a, id + ': cel ambitny');
    assert.equal(a.brakuje_s, Math.round(r[id].lukaFormaCel_s - r[id].krokiTempa * r[id].krokS), id);
    assert.match(a.komunikat, /^Cel jest ambitny: do tempa z celu brakuje \d+ s\/km więcej, niż plan zdąży dołożyć w \d+ krokach po \d s\/km\./);
    assert.ok(!/ścin|obcin/i.test(a.komunikat));
  }
  for (const id of ['E', 'F', 'D']) { assert.equal(r[id].celAmbitny, null, id); assert.equal(r[id].krokS, 0, id); assert.equal(r[id].lukaFormaCel_s, 0, id); }
});

test('(6) V2 nie dotyka początku planu: pierwsze 3 tygodnie (przed pierwszym lżejszym) mają te same dni i rodzaje co V1 (paczka 1: tylko tempa; paczka 2 zmienia lżejsze i odpuszczenie, dalej)', () => {
  for (const [id, p] of Object.entries(PROFILE)) {
    const pierwsze = (r) => pole(r).filter((t) => t.week_number <= 3).map((t) => [t.date || t.data, t.workout_type]);   /* paczka 3b zmienia km wybiegania od 1. tygodnia, więc dni i rodzaje */
    const a = pierwsze(ulozOk(p, 'v1')), b = pierwsze(ulozOk(p, 'v2'));
    assert.ok(a.length > 6, id);
    assert.equal(JSON.stringify(b), JSON.stringify(a), id);
  }
});

test('(7) stałe V2 wystawione i zgodne z decyzją: mnożniki, 20 s regeneracji, krok 4 s', () => {
  assert.equal(JSON.stringify(G.V2.MNOZNIKI), JSON.stringify({ E: [1.30, 1.37], Reg: [1.43, 1.50], T: [1.08, 1.13], I: [1.00, 1.03] }));
  assert.equal(G.V2.REG_MIN_POWYZEJ_E_S, 20); assert.equal(G.V2.KROK_MAX_S, 4);
  assert.equal(mmss(G.V2.tempo(300, 'E', 0)), mmss(300 * 1.335)); assert.equal(G.V2.tempo(300, 'M', 0), null);
  assert.ok(Math.abs(G.V2.tempo(300, 'Reg', 0) - 439.5) < 1e-9);
  assert.ok(Math.abs(G.V2.tempo(150, 'Reg', 0) - (150 * 1.37 + 20)) < 1e-9, 'przy bardzo szybkim P10 liczy się zapas 20 s');
  const pk = G.V2.planKrokow(300, 291, 14); assert.equal(JSON.stringify(pk), JSON.stringify({ ile: 3, luka: 9, krok: 3, maxPrzesuniecie: 9 }));
  assert.equal(G.V2.planKrokow(300, null, 14).krok, 0); assert.equal(G.V2.planKrokow(300, 310, 14).krok, 0, 'cel wolniejszy od formy: bez kroków'); assert.equal(G.V2.planKrokow(300, 280, 4).ile, 0, 'krótka budowa: bez kroków');
});
