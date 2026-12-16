// ─────────────────────────────────────────────────────────────────────────────
// A1: „ZAMIAST ODMOWY" W GENERALE — blizna 606.
//
// Decyzja Filipa 14.12.2026: zawodnik nigdy nie kończy z samym „nie". Cztery
// odmowy zamieniają się w plan (Pierwszy plan, start jako trening, cel realny,
// pytanie o objętość), a każda odmowa, która zostaje, niesie następny krok.
//
// !! `uloz()` NIE ZMIENIA kontraktu: warianty składa `ulozZWariantem()`. Test
//    „uloz() dalej odmawia" pilnuje, żeby ścieżki i stare ściany liczyły to samo.
// !! Wszystkie liczby (stopnie marszobiegu, tygodnie, czasy) liczy silnik —
//    testy porównują tekst z liczbami z `meta`, a nie z liczbami przepisanymi.
// ─────────────────────────────────────────────────────────────────────────────
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const G = require('../js/generator-planu.js');

const TODAY = '2026-12-14';                      // poniedziałek
const idx = G._dzienIdx;
const za = n => G._isoZIdx(idx(TODAY) + n * 7);
const zaDni = n => G._isoZIdx(idx(TODAY) + n);
function we(o) {
  return Object.assign({
    dystans: '5k', dniWTygodniu: 4, dataStartu: za(20), today: TODAY, celCzasowy: null,
    poziom: { p10sec: 330, wyniki: [], wynik: null, objetoscTygodniowa: 0 }
  }, o);
}
function zBaza(km, o) {
  const w = we(o || {});
  w.poziom = Object.assign({}, w.poziom, { objetoscTygodniowa: km });
  return w;
}

test('POLE OBJĘTOŚCI — brak liczby to pytanie, nigdy zgadywanie 20 km', async (t) => {
  for (const brak of [null, undefined, NaN, -1, 'abc']) {
    await t.test('objetoscTygodniowa = ' + String(brak), () => {
      const r = G.ulozZWariantem(zBaza(brak));
      assert.strictEqual(r.ok, false);
      assert.strictEqual(r.sciana.kod, 'BRAK_OBJETOSCI');
      assert.match(r.sciana.komunikat, /0, jeśli dopiero zaczynasz/);
      assert.ok(r.sciana.nastepnyKrok === undefined || typeof r.sciana.nastepnyKrok === 'string');
    });
  }
  await t.test('zero jest prawdziwą odpowiedzią, nie brakiem', () => {
    const r = G.ulozZWariantem(zBaza(0));
    assert.strictEqual(r.ok, true);
    assert.strictEqual(r.wariant.kod, 'PIERWSZY_PLAN');
  });
  await t.test('silnik NIE zakłada już 20 km: żaden plan z wariantu nie niesie „Zakładam 20"', () => {
    for (const km of [0, 5, 9.9, 12, 25]) {
      const r = G.ulozZWariantem(zBaza(km));
      const tekst = JSON.stringify(r.ok ? [r.wariant, r.meta.zalozenia, r.plan.ai_summary] : r.sciana);
      assert.doesNotMatch(tekst, /Zakładam 20|przyjęto 20/, 'baza ' + km);
    }
  });
});

test('PIERWSZY PLAN — baza poniżej progu', async (t) => {
  const P = G.PIERWSZY_PLAN;
  await t.test('próg to 10 km/tydz i cel 30 minut', () => {
    assert.strictEqual(P.PROG_KM, 10);
    assert.strictEqual(P.CEL_MIN, 30);
    assert.strictEqual(P.TYGODNI, 10);
  });

  const r = G.ulozZWariantem(zBaza(0));
  await t.test('plan jest, 10 tygodni, wariant PIERWSZY_PLAN i uczciwy powód', () => {
    assert.strictEqual(r.ok, true);
    assert.strictEqual(r.wariant.kod, 'PIERWSZY_PLAN');
    assert.deepStrictEqual(r.wariant.zamiast.length, 1);
    assert.strictEqual(r.meta.tygodnie, 10);
    assert.strictEqual(r.plan.start_date, TODAY);
    assert.strictEqual(r.plan.end_date, zaDni(69));
    assert.strictEqual(r.plan.target_time, null);
    assert.strictEqual(r.plan.generated_by_model, null);
  });
  await t.test('3 jednostki w tygodniu: wtorek, czwartek, sobota; reszta to Odpoczynek', () => {
    const biegowe = r.treningi.filter(w => w.workout_type !== 'Odpoczynek');
    assert.strictEqual(biegowe.length, 30);
    assert.strictEqual(r.plan.total_workouts, 30);
    assert.strictEqual(r.treningi.length, 70);
    for (const w of biegowe) assert.ok([2, 4, 6].includes(w.day_of_week), w.date);
    for (let tyg = 1; tyg <= 10; tyg++) {
      assert.strictEqual(biegowe.filter(w => w.week_number === tyg).length, 3, 'tydzień ' + tyg);
    }
  });
  await t.test('typy zostają w RUN_TYPES (Bieg spokojny / Odpoczynek), bez km i bez wymyślonego tempa', () => {
    for (const w of r.treningi) {
      assert.ok(['Bieg spokojny', 'Odpoczynek'].includes(w.workout_type), w.workout_type);
      assert.strictEqual(w.target_distance_km, null);
      assert.strictEqual(w.target_pace, null);
    }
    assert.strictEqual(r.plan.total_distance_km, 0);
    assert.deepStrictEqual(r.meta.objetosciTygodni, []);
  });
  await t.test('drabina: od 1 min biegu + 2 min marszu do 30 min ciągłego biegu', () => {
    const s = G.stopnieMarszobiegu();
    assert.strictEqual(s.length, 10);
    assert.deepStrictEqual([s[0].bieg, s[0].marsz], [1, 2]);
    assert.deepStrictEqual([s[9].bieg, s[9].marsz, s[9].powtorzenia], [30, 0, 1]);
    for (let i = 1; i < s.length; i++) assert.ok(s[i].bieg > s[i - 1].bieg, 'bieg rośnie co tydzień');
    for (const x of s) {
      assert.ok(x.minutBiegu >= 10 && x.minutBiegu <= 33 && x.minutRazem >= 30 && x.minutRazem <= 50, 'tydzień ' + x.tydzien + ': ' + x.minutBiegu + ' min biegu');
    }
  });
  await t.test('opisy mówią to samo, co stopnie (liczby z meta, nie przepisane)', () => {
    const s = r.meta.stopnie;
    for (const w of r.treningi.filter(x => x.workout_type !== 'Odpoczynek')) {
      const st = s[w.week_number - 1];
      if (st.powtorzenia > 1) {
        assert.ok(w.title.includes(st.powtorzenia + ' × (' + st.bieg + ' min biegu + ' + st.marsz + ' min marszu)'), w.title);
        assert.ok(w.description.includes(st.powtorzenia + ' × (' + st.bieg + ' min biegu, ' + st.marsz + ' min marszu)'), w.description);
      } else {
        assert.ok(w.title.startsWith(st.bieg + ' min biegu bez przerwy'), w.title);
      }
    }
    const ostatnia = r.treningi.filter(x => x.week_number === 10 && x.workout_type !== 'Odpoczynek').pop();
    assert.match(ostatnia.description, /30 minut ciągłego biegu/);
  });
  await t.test('nie wymaga wyniku z zawodów: brak p10 i brak logów też daje plan', () => {
    const w = zBaza(0);
    w.poziom = { objetoscTygodniowa: 0 };
    assert.strictEqual(G.ulozZWariantem(w).ok, true);
  });
  await t.test('start daleko (≥ 8 tyg.): bez zdania o „za wcześnie"', () => {
    assert.strictEqual(r.meta.zaWczesnie, false);
    assert.doesNotMatch(r.wariant.komunikat, /za wcześnie/);
  });
  await t.test('start za mniej niż 8 tygodni: dokładne zdanie Filipa, plan NIE skrócony', () => {
    const k = G.ulozZWariantem(zBaza(0, { dataStartu: za(6) }));
    assert.strictEqual(k.ok, true);
    assert.strictEqual(k.meta.zaWczesnie, true);
    assert.ok(k.wariant.komunikat.includes(
      'Na ten start jest za wcześnie, żeby go przebiec, ale możesz przejść go marszobiegiem, to też się liczy'));
    assert.strictEqual(k.meta.tygodnie, 10);
    assert.strictEqual(k.treningi.length, 70);
    assert.strictEqual(k.plan.target_race_date, za(6));
  });
  await t.test('granica: start w 7. tygodniu = za wcześnie, w 8. = nie', () => {
    const a = G.ulozZWariantem(zBaza(0, { dataStartu: zaDni(7 * 8 - 1) }));
    const b = G.ulozZWariantem(zBaza(0, { dataStartu: zaDni(7 * 8) }));
    assert.strictEqual(a.meta.zaWczesnie, true);
    assert.strictEqual(b.meta.zaWczesnie, false);
  });
  await t.test('plan rusza w najbliższy poniedziałek, także gdy dziś środa', () => {
    const k = G.ulozZWariantem(zBaza(0, { today: '2026-12-16' }));
    assert.strictEqual(k.plan.start_date, '2026-12-21');
  });
  await t.test('baza 9,9 → Pierwszy plan, baza 10 z wynikiem → decyduje silnik (maraton: odmowa z krokiem)', () => {
    assert.strictEqual(G.ulozZWariantem(zBaza(9.9)).wariant.kod, 'PIERWSZY_PLAN');
    const m = G.ulozZWariantem(zBaza(10, { dystans: 'marathon' }));
    assert.strictEqual(m.ok, false);
    assert.strictEqual(m.sciana.kod, 'ZA_MALA_BAZA');
  });
  await t.test('twarde odmowy (data, dni, dystans) NIE są zamieniane w Pierwszy plan', () => {
    for (const [o, kod] of [[{ dniWTygodniu: 7 }, 'ZLE_DNI'], [{ dataStartu: '2020-01-01' }, 'START_W_PRZESZLOSCI'],
                            [{ dystans: 'ultra' }, 'NIEZNANY_DYSTANS'], [{ dataStartu: 'jutro' }, 'ZLA_DATA']]) {
      const x = G.ulozZWariantem(zBaza(0, o));
      assert.strictEqual(x.ok, false, kod);
      assert.strictEqual(x.sciana.kod, kod);
    }
  });
  await t.test('cel czasowy przy Pierwszym planie: plan bez celu i zdanie, dlaczego', () => {
    const x = G.ulozZWariantem(zBaza(0, { celCzasowy: 1500 }));
    assert.strictEqual(x.ok, true);
    assert.strictEqual(x.plan.target_time, null);
    assert.match(x.wariant.komunikat, /Cel czasowy zostawiamy na później/);
  });
});

test('START JAKO TRENING — za mało tygodni', async (t) => {
  const bazowe = { dystans: 'half', dniWTygodniu: 4 };
  await t.test('półmaraton, 6 tygodni, baza 25: plan zamiast odmowy, cel „ukończyć zdrowo", bez celu na czas', () => {
    const o = G.uloz(zBaza(25, Object.assign({ dataStartu: za(6) }, bazowe)));
    assert.strictEqual(o.ok, false);
    assert.strictEqual(o.sciana.kod, 'ZA_MALO_TYGODNI');
    const r = G.ulozZWariantem(zBaza(25, Object.assign({ dataStartu: za(6) }, bazowe, { celCzasowy: 6000 })));
    assert.strictEqual(r.ok, true);
    assert.strictEqual(r.wariant.kod, 'START_JAKO_TRENING');
    assert.deepStrictEqual(r.wariant.zamiast, ['ZA_MALO_TYGODNI']);
    assert.strictEqual(r.plan.target_time, null);
    assert.match(r.wariant.komunikat, /ukończyć zdrowo, bez celu na czas/);
    assert.strictEqual(r.meta.tempaZCelu, false);
    assert.strictEqual(r.meta.rezim, 'start_jako_trening');
    assert.match(r.plan.ai_summary, /ukończyć zdrowo/);
  });
  await t.test('komunikat cytuje liczby z silnika: tygodnie do startu i wymagane z odmowy', () => {
    const w = zBaza(25, Object.assign({ dataStartu: za(6) }, bazowe));
    const o = G.uloz(w).sciana.szczegoly;
    const r = G.ulozZWariantem(w);
    assert.ok(r.wariant.komunikat.includes('pełne przygotowanie wymaga ' + o.tygodnieWymagane), r.wariant.komunikat);
    assert.ok(r.wariant.komunikat.includes('zostało ' + r.meta.tygodnie), r.wariant.komunikat);
  });
  await t.test('plan nie rośnie objętością: szczyt nie wyższy niż ~110% bazy', () => {
    const r = G.ulozZWariantem(zBaza(25, Object.assign({ dataStartu: za(6) }, bazowe)));
    assert.ok(Math.max.apply(null, r.meta.objetosciTygodni) <= 25 * 1.11, JSON.stringify(r.meta.objetosciTygodni));
  });
  await t.test('plan kończy się w dniu startu i nic nie jest planowane po nim', () => {
    const r = G.ulozZWariantem(zBaza(25, Object.assign({ dataStartu: za(6) }, bazowe)));
    assert.strictEqual(r.plan.end_date, za(6));
    assert.ok(r.treningi.every(w => w.date <= za(6)));
    assert.match(r.treningi[r.treningi.length - 1].description, /START/);
  });
  await t.test('KAŻDA liczba tygodni od 1 do minimum−1 daje plan (5 km, 10 km, półmaraton)', () => {
    for (const [dyst, baza] of [['5k', 12], ['10k', 15], ['half', 20]]) {
      for (let tyg = 1; tyg < G.DYSTANSE[dyst].minTygodni + 2; tyg++) {
        const w = zBaza(baza, { dystans: dyst, dataStartu: zaDni(tyg * 7 - 1) });
        const surowo = G.uloz(w);
        const r = G.ulozZWariantem(w);
        if (surowo.ok) { assert.strictEqual(r.ok, true); continue; }
        if (surowo.sciana.kod !== 'ZA_MALO_TYGODNI') continue;
        assert.strictEqual(r.ok, true, dyst + ' ' + tyg + ' tyg.: ' + (r.sciana && r.sciana.komunikat));
        assert.strictEqual(r.wariant.kod, 'START_JAKO_TRENING');
      }
    }
  });
  await t.test('MARATON wykluczony: zostaje odmowa ze ścieżką', () => {
    const r = G.ulozZWariantem(zBaza(60, { dystans: 'marathon', dataStartu: za(8) }));
    assert.strictEqual(r.ok, false);
    assert.strictEqual(r.sciana.kod, 'ZA_MALO_TYGODNI');
    assert.ok(r.sciana.nastepnyKrok.length > 10);
  });
  await t.test('warunek: baza co najmniej POŁOWY progu dystansu (minSzczyt/2)', () => {
    for (const dyst of ['5k', '10k', 'half']) {
      const polowa = G.DYSTANSE[dyst].minSzczyt / 2;
      const w = km => zBaza(km, { dystans: dyst, dataStartu: za(2) });
      assert.strictEqual(G.ulozZWariantem(w(polowa)).ok, true, dyst + ' przy połowie progu');
      const pod = G.ulozZWariantem(w(polowa - 0.5));
      if (polowa - 0.5 >= G.PIERWSZY_PLAN.PROG_KM) {
        assert.strictEqual(pod.ok, false, dyst + ' tuż pod połową');
        assert.strictEqual(pod.sciana.kod, 'ZA_MALO_TYGODNI');
        assert.ok(pod.sciana.nastepnyKrok);
      }
    }
  });
  await t.test('start za kilka dni (przed najbliższym poniedziałkiem) = odmowa z krokiem, nie plan na 0 tygodni', () => {
    const r = G.ulozZWariantem(zBaza(25, { dystans: 'half', today: '2026-12-16', dataStartu: '2026-12-19' }));
    assert.strictEqual(r.ok, false);
    assert.ok(r.sciana.nastepnyKrok);
  });
});

test('CEL ZA AMBITNY — plan pod realny cel z uczciwym komunikatem', async (t) => {
  const bazowe = { dystans: 'half', dniWTygodniu: 5, dataStartu: za(14) };
  const w0 = zBaza(40, bazowe);
  w0.poziom.p10sec = 300;
  const prog = G._prognozaCzasu(300, G.DYSTANSE.half.km);
  await t.test('cel 1:20 przy prognozie ~1:45: uloz() odmawia, wariant układa plan', () => {
    const w = Object.assign({}, w0, { celCzasowy: 4800 });
    assert.strictEqual(G.uloz(w).sciana.kod, 'CEL_ZA_AMBITNY');
    const r = G.ulozZWariantem(w);
    assert.strictEqual(r.ok, true, r.sciana && r.sciana.komunikat);
    assert.strictEqual(r.wariant.kod, 'CEL_REALNY');
    assert.deepStrictEqual(r.wariant.zamiast, ['CEL_ZA_AMBITNY']);
    const realny = G.uloz(w).sciana.szczegoly.celRealny_s;
    assert.ok(r.plan.target_time && r.plan.target_time !== G._fmtCzas(4800));
    assert.ok(r.wariant.komunikat.includes(G._fmtCzas(4800)), 'komunikat nazywa cel zawodnika');
    assert.ok(r.wariant.komunikat.includes(r.plan.target_time), 'komunikat nazywa cel planu');
    assert.ok(Math.abs(r.plan.target_time.split(':').reduce((a, x) => a * 60 + Number(x), 0) - realny) <= 2);
    assert.strictEqual(r.meta.tempaZCelu, true);
  });
  await t.test('żaden cel ze skali 60–99% prognozy nie kończy odmową „za ambitny"', () => {
    for (let p = 60; p <= 99; p += 3) {
      const cel = Math.round(prog * p / 100);
      const r = G.ulozZWariantem(Object.assign({}, w0, { celCzasowy: cel }));
      if (!r.ok) assert.notStrictEqual(r.sciana.kod, 'CEL_ZA_AMBITNY', 'cel ' + cel + ' (' + p + '%)');
    }
  });
  await t.test('cel realny (osiągalny) przechodzi bez wariantu — nic nie zmieniamy za człowieka', () => {
    const r = G.ulozZWariantem(Object.assign({}, w0, { celCzasowy: Math.round(prog * 0.98) }));
    assert.strictEqual(r.ok, true);
    assert.strictEqual(r.wariant, undefined);
  });
  await t.test('cel na brzegu (kilkadziesiąt sekund): ten sam wariant, komunikat nie mówi o „dużym skoku"', () => {
    const o = G.uloz(Object.assign({}, w0, { celCzasowy: 4800 })).sciana.szczegoly;
    const brzeg = Math.round(o.celRealny_s) - 20;
    const surowo = G.uloz(Object.assign({}, w0, { celCzasowy: brzeg }));
    if (!surowo.ok && surowo.sciana.kod === 'CEL_ZA_AMBITNY') {
      const r = G.ulozZWariantem(Object.assign({}, w0, { celCzasowy: brzeg }));
      assert.strictEqual(r.ok, true);
      assert.strictEqual(r.wariant.kod, 'CEL_REALNY');
    }
  });
  await t.test('cel za ambitny + za mało tygodni: start jako trening, a o celu mówi jedno zdanie', () => {
    const w = Object.assign({}, w0, { dataStartu: za(6), celCzasowy: 4800 });
    const r = G.ulozZWariantem(w);
    assert.strictEqual(r.ok, true, r.sciana && r.sciana.komunikat);
    assert.strictEqual(r.plan.target_time, null);
    assert.ok(r.wariant.kody.includes('START_JAKO_TRENING'));
  });
});

test('KAŻDA ODMOWA, KTÓRA ZOSTAJE, MA NASTĘPNY KROK', async (t) => {
  const przypadki = {
    ZLE_DNI: zBaza(30, { dniWTygodniu: 2 }),
    ZLA_DATA: zBaza(30, { dataStartu: null }),
    START_W_PRZESZLOSCI: zBaza(30, { dataStartu: '2026-12-01' }),
    NIEZNANY_DYSTANS: zBaza(30, { dystans: 'x' }),
    MARATON_PRZY_3_DNIACH: zBaza(60, { dystans: 'marathon', dniWTygodniu: 3, dataStartu: za(30) }),
    ZA_MALA_BAZA: zBaza(12, { dystans: 'marathon', dataStartu: za(30) }),
    SKOK_OBJETOSCI: zBaza(25, { dystans: 'half', dataStartu: za(10) }),
    ZA_MALO_TYGODNI: zBaza(60, { dystans: 'marathon', dataStartu: za(5) }),
    BRAK_POZIOMU: (() => { const w = zBaza(30, { dataStartu: za(12) }); w.poziom = { objetoscTygodniowa: 30 }; return w; })(),
    POZIOM_POZA_SKALA: zBaza(30, { dataStartu: za(12), poziom: { p10sec: 50, objetoscTygodniowa: 30 } }),
    ZLY_CEL: zBaza(30, { dataStartu: za(12), celCzasowy: -5 }),
    CZAS_POZA_SKALA: zBaza(30, { dataStartu: za(12), celCzasowy: 5 * 3600 })
  };
  for (const kod of Object.keys(przypadki)) {
    await t.test(kod, () => {
      const w = przypadki[kod];
      w.poziom = Object.assign({ objetoscTygodniowa: 30 }, w.poziom);
      const r = G.ulozZWariantem(w);
      if (r.ok) return;                      // zamieniona w plan — to też jest „następny krok"
      assert.strictEqual(typeof r.sciana.nastepnyKrok, 'string', kod + ' → ' + r.sciana.kod);
      assert.ok(r.sciana.nastepnyKrok.length > 15);
      assert.doesNotMatch(r.sciana.nastepnyKrok, /\bAI\b/);
    });
  }
  await t.test('kody odmów, które pozostają, są w mapie kroków (żaden nie wpada w domyślny)', () => {
    const ogl = fs.readFileSync(path.join(__dirname, '..', 'js', 'generator-planu.js'), 'utf8');
    const kody = new Set((ogl.match(/odmowa\('([A-Z_0-9]+)'/g) || []).map(s => s.slice(8, -1)));
    kody.delete('BRAK_OBJETOSCI');
    (ogl.match(/kod: '([A-Z_]+POZA_SKALA)'/g) || []).forEach(x => kody.add(x.slice(6, -1)));   // kody z sanityCzasu
    const bez = [...kody].filter(k => !new RegExp('\\b' + k + ':').test(ogl.slice(ogl.indexOf('var NASTEPNY_KROK'), ogl.indexOf('var NASTEPNY_KROK_DOMYSLNY'))));
    // kody celu (sanity) zbiera reguła /CEL/ — nie muszą stać w mapie osobno
    const naprawde = bez.filter(k => !/CEL/.test(k));
    assert.deepStrictEqual(naprawde, [], 'brakuje kroku dla: ' + naprawde.join(', '));
  });
  await t.test('uloz() surowe NIE dostaje kroku (kontrakt ścian bez zmian)', () => {
    const r = G.uloz(zBaza(5, { dystans: 'marathon', dataStartu: za(30) }));
    assert.strictEqual(r.ok, false);
    assert.strictEqual(r.sciana.nastepnyKrok, undefined);
    assert.strictEqual(r.sciana.kod, 'ZA_MALA_BAZA');
  });
});

test('ADAPTACJA — plan bez kilometrów nie gada o „0 km/tydz"', () => {
  const L = G.LIMITY_ADAPTACJI;
  const r = G.oceniAdaptacje({ today: '2026-12-30', ostatniLog: '2026-12-' + String(30 - L.PRZERWA_BEZ_REAKCJI).padStart(2, '0'),
    bazaPlanu: 0, tygodnie: [] });
  assert.strictEqual(r.akcja, 'brak');
  assert.strictEqual(r.powod, 'plan_bez_km');
});

test('TEKSTY — bez „AI" i bez nazwy „plan startowy"', () => {
  const sceny = [zBaza(0), zBaza(0, { dataStartu: za(6) }), zBaza(25, { dystans: 'half', dataStartu: za(6) }),
                 zBaza(0, { celCzasowy: 1500 })];
  for (const w of sceny) {
    const r = G.ulozZWariantem(w);
    const tekst = JSON.stringify([r.wariant, r.plan && r.plan.ai_summary, r.sciana]);
    assert.doesNotMatch(tekst, /\bAI\b/);
    assert.doesNotMatch(tekst, /plan startowy/i);
  }
  const r = G.ulozZWariantem(zBaza(0));
  assert.match(r.wariant.komunikat, /Pierwszego planu/);
});

// ── EKRAN: zawodnik.html woła wariant, pyta o objętość i pokazuje wynik ────────
const vm = require('node:vm');
const STRONA = fs.readFileSync(path.join(__dirname, '..', 'zawodnik.html'), 'utf8');
const wytnij = (od, doo) => {
  const a = STRONA.indexOf(od), b = STRONA.indexOf(doo, a + od.length);
  assert.ok(a >= 0 && b > a, 'brak fragmentu: ' + od);
  return STRONA.slice(a, b);
};

test('EKRAN — skrypty strony i sb.js się parsują', () => {
  const re = /<script(?![^>]*\bsrc)[^>]*>([\s\S]*?)<\/script>/g;
  let m, n = 0;
  while ((m = re.exec(STRONA))) { n++; assert.doesNotThrow(() => new vm.Script(m[1]), 'skrypt nr ' + n); }
  assert.ok(n > 0);
  assert.doesNotThrow(() => new vm.Script(fs.readFileSync(path.join(__dirname, '..', 'sb.js'), 'utf8')));
});

test('EKRAN — pole objętości: jedno pytanie z podpowiedzią „0, jeśli dopiero zaczynasz”', () => {
  const blok = wytnij('<div id="gen-objetosc"', '<div id="gen-minuty"');   /* 606g: pytanie o objętość stoi w bloku „Twój poziom” */
  assert.match(blok, /placeholder="0, jeśli dopiero zaczynasz"/);
  assert.match(blok, /<label for="gen-ob-km"[^>]*>Ile km tygodniowo biegasz\?/);
  assert.match(blok, /data-km="0"[^>]*>0, dopiero zaczynam</);
  assert.equal((blok.match(/<input /g) || []).length, 1, 'jedno pole');
  assert.equal(STRONA.split('id="gen-ob-km"').length - 1, 1);
  assert.equal(STRONA.split('id="gen-objetosc"').length - 1, 1);
});

test('EKRAN — genUlozPlan: pyta o objętość PRZED silnikiem, woła wariant, nie zgaduje 20 km', () => {
  const f = wytnij('async function genUlozPlan() {', 'window.genUlozPlan = genUlozPlan;');
  assert.match(f, /typeof poziom\.objetoscTygodniowa !== 'number'/);
  assert.ok(f.indexOf("typeof poziom.objetoscTygodniowa !== 'number'") < f.indexOf('GeneratorPlanu.ulozZWariantem('));
  assert.doesNotMatch(f, /GeneratorPlanu\.uloz\(/, 'ekran nie woła już surowego uloz()');
  assert.match(f, /wynik\.sciana\.kod === 'BRAK_OBJETOSCI'/);
  assert.match(f, /0, jeśli dopiero zaczynasz/);
  assert.ok(f.indexOf("'BRAK_OBJETOSCI'") < f.indexOf('_genZalogujProbe(wynik, poziom, data);'), 'pytanie o objętość nie wchodzi do telemetrii jako odmowa');
});

test('EKRAN — _genFbReset czyści pole objętości; od 606g jest JEDNO pole objętości, więc nie ma czego przepisywać między pytaniami', () => {
  assert.match(wytnij('function _genFbReset() {', 'function genPoprawKotwice'), /if \(ob\) \{ ob\.style\.display = 'none'; const obp = document\.getElementById\('gen-ob-km'\); if \(obp\) obp\.value = '';/);
  const f = wytnij('async function genUlozPlan() {', 'window.genUlozPlan = genUlozPlan;');
  assert.doesNotMatch(STRONA, /id="gen-fb-km"/, 'drugie pole objętości usunięte');
  assert.match(f, /const n = _genBazaKm\(null, obPole \? obPole\.value : ''\);/);
});

test('EKRAN — telemetria: wariant to wynik=plan z kod_odmowy NULL i opisem w szczegoly', () => {
  const f = wytnij('function _genZalogujProbe(', 'window._genZrodlo = null;');
  assert.match(f, /wynik: w\.ok \? 'plan' : 'odmowa'/);
  assert.match(f, /kod_odmowy: w\.ok \? null/);
  assert.match(f, /wariant: w\.wariant\.kod, wariant_kody: w\.wariant\.kody, zamiast: w\.wariant\.zamiast/);
  assert.match(f, /Object\.keys\(o\)\.length \? o : null/, 'zwykły plan nadal zapisuje szczegoly = null');
});

function ekran() {
  const el = () => ({ style: {}, innerHTML: '' });
  const e = { 'gen-form': el(), 'gen-wynik': el() };
  const poczatek = STRONA.indexOf('function _genPokazWynik(w) {');
  const koniec = STRONA.indexOf('/* ── ZAPIS PLANU', poczatek);
  const ctx = {
    window: { escapeHtml: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
      GeneratorPlanu: G, PLANVIEW: null },
    document: { getElementById: id => e[id] || null }, Date, Math, String, Number, Object, Array, JSON
  };
  const pomocnicze = wytnij('function _genWszystkieTreningi', 'async function genZapiszPlan') + '\n' +
    wytnij('function _genKluczDaty', 'async function genUlozPlan');
  vm.runInNewContext(pomocnicze + '\n' + STRONA.slice(poczatek, koniec) + '\n;globalThis.POKAZ = _genPokazWynik;', ctx);
  return { pokaz: w => { ctx.POKAZ(w); return e['gen-wynik'].innerHTML; } };
}

test('EKRAN — Pierwszy plan: baner z wyjaśnieniem, bez „Twoje tempa”, bez zer kilometrów', () => {
  const html = ekran().pokaz(G.ulozZWariantem(zBaza(0, { dataStartu: za(6) })));
  assert.match(html, /data-wariant="PIERWSZY_PLAN"/);
  assert.match(html, />Pierwszy plan</);
  assert.match(html, /Na ten start jest za wcześnie, żeby go przebiec, ale możesz przejść go marszobiegiem, to też się liczy/);
  assert.match(html, /Marsz to część planu, nie porażka/);
  assert.doesNotMatch(html, /Twoje tempa/);
  assert.doesNotMatch(html, /\bNaN\b|undefined|null/);
  assert.ok(html.indexOf('gen-wariant') < html.indexOf('Plan gotowy'), 'wyjaśnienie stoi nad „Plan gotowy”');
  assert.match(html, /<b>10<\/b><span>tygodni<\/span>/);
  const kom = html.split('Zaczynamy od Pierwszego planu').length - 1;
  assert.strictEqual(kom, 1, 'opis planu stoi na ekranie raz, nie dwa razy (baner albo podsumowanie)');
});

test('EKRAN — start jako trening i cel realny: baner z komunikatem z silnika, tempa zostają', () => {
  const t = G.ulozZWariantem(zBaza(25, { dystans: 'half', dniWTygodniu: 4, dataStartu: za(6) }));
  const ht = ekran().pokaz(t);
  assert.match(ht, />Start jako trening</);
  assert.ok(ht.includes('ukończyć zdrowo, bez celu na czas'));
  assert.strictEqual(ht.split('ukończyć zdrowo, bez celu na czas').length - 1, 1, 'komunikat nie jest powtórzony w podsumowaniu');
  assert.match(ht, /Twoje tempa/);
  const w = zBaza(40, { dystans: 'half', dniWTygodniu: 5, dataStartu: za(14), celCzasowy: 4800 });
  w.poziom.p10sec = 300;
  const c = G.ulozZWariantem(w);
  const hc = ekran().pokaz(c);
  assert.match(hc, />Plan pod realny cel</);
  assert.ok(hc.includes('jest za ambitny'));
  assert.ok(hc.includes(c.plan.ai_summary.slice(0, 20)), 'podsumowanie planu zostaje, bo wariant go nie przejmuje');
});

test('EKRAN — odmowa, która zostaje, pokazuje „Co teraz” z krokiem z silnika', () => {
  const r = G.ulozZWariantem(zBaza(12, { dystans: 'marathon', dataStartu: za(30) }));
  assert.strictEqual(r.ok, false);
  const html = ekran().pokaz(r);
  assert.match(html, /Jeszcze nie ten plan/);
  assert.ok(html.includes('Co teraz: ' + r.sciana.nastepnyKrok));
  assert.doesNotMatch(html, /Nie ułożę tego planu/);
});

test('PLANVIEW — plan bez kilometrów nie pokazuje „0 km”', () => {
  const SB = fs.readFileSync(path.join(__dirname, '..', 'sb.js'), 'utf8');
  assert.match(SB, /var bezKm = !\(Number\(plan\.total_distance_km\) > 0\);/);
  assert.match(SB, /\$\{bezKm \? '' : `<div><div style="font-size:9px;[^`]*Łącznie/);
  assert.match(SB, /\$\{bezKm \? '' : `<span style="font-family:'DM Sans',sans-serif;font-size:11px;color:#22c55e;letter-spacing:0\.05em;">\$\{weekKm\.toFixed\(1\)\} km<\/span>`\}/);
});

// ── PYTANIE „ILE MINUT BIEGNIESZ BEZ ZATRZYMANIA” — stopień startowy drabiny ───
test('STOPIEŃ STARTOWY — opanowane stopnie odpadają z początku drabiny, liczy silnik', async (t) => {
  const wejscie = min => zBaza(0, { minutCiaglego: min });
  const oczekiwane = [[0, 1, 10], [2, 3, 8], [5, 5, 6], [10, 8, 3], [20, 9, 2], [60, 9, 2]];
  for (const [min, stopien, tygodni] of oczekiwane) {
    await t.test(min + ' min ciągłego → start od stopnia ' + stopien + ', ' + tygodni + ' tyg.', () => {
      const r = G.ulozZWariantem(wejscie(min));
      assert.strictEqual(r.ok, true);
      assert.strictEqual(r.meta.stopienStartowy, stopien);
      assert.strictEqual(r.meta.minutCiaglego, min);
      assert.strictEqual(r.meta.tygodnie, tygodni);
      assert.strictEqual(r.plan.end_date, zaDni(tygodni * 7 - 1));
      assert.strictEqual(r.treningi.length, tygodni * 7);
      const s = r.meta.stopnie;
      assert.strictEqual(s[s.length - 1].bieg, 30, 'zawsze kończy się 30 minutami ciągłego biegu');
      assert.strictEqual(s[0].tydzienDrabiny, stopien);
      s.forEach((x, i) => assert.strictEqual(x.tydzien, i + 1));
      for (const w of r.treningi.filter(x => x.workout_type !== 'Odpoczynek')) assert.ok(w.week_number <= tygodni);
    });
  }
  await t.test('stopnie opanowane to te, których blok biegu mieści się w odpowiedzi (bieg ≤ minuty)', () => {
    const r = G.ulozZWariantem(wejscie(5));
    assert.ok(r.meta.stopnie[0].bieg > 5);
    assert.ok(G.stopnieMarszobiegu()[r.meta.stopienStartowy - 2].bieg <= 5);
  });
  await t.test('brak odpowiedzi = od początku; komunikat mówi, że pominięto opanowane stopnie tylko gdy pominięto', () => {
    assert.strictEqual(G.ulozZWariantem(zBaza(0)).meta.stopienStartowy, 1);
    assert.doesNotMatch(G.ulozZWariantem(wejscie(0)).wariant.komunikat, /opanowane/);
    assert.match(G.ulozZWariantem(wejscie(10)).wariant.komunikat, /biegniesz 10 min bez zatrzymania/);
  });
  await t.test('start za wcześnie liczy się od długości skróconego planu', () => {
    const a = G.ulozZWariantem(zBaza(0, { minutCiaglego: 5, dataStartu: zaDni(7 * 4 - 1) }));
    const b = G.ulozZWariantem(zBaza(0, { minutCiaglego: 5, dataStartu: zaDni(7 * 4) }));
    assert.strictEqual(a.meta.zaWczesnie, true);
    assert.strictEqual(b.meta.zaWczesnie, false);
  });
  await t.test('opis pierwszego tygodnia po skróceniu: 15 min + 1 min marszu', () => {
    const r = G.ulozZWariantem(wejscie(10));
    assert.match(r.treningi.find(x => x.workout_type !== 'Odpoczynek').title, /2 × \(15 min biegu \+ 1 min marszu\)/);
  });
});

test('EKRAN — pytanie o ciągły bieg: pigułki, bramka przed silnikiem, telemetria ze stopniem', () => {
  const blok = wytnij('<div id="gen-minuty"', '<div id="gen-zrodlo-temp"');   /* 606g: w bloku „Twój poziom” */
  assert.match(blok, />Ile minut biegniesz bez zatrzymania\?</);
  assert.deepStrictEqual([...blok.matchAll(/data-min="(\d+)"[^>]*>([^<]+)</g)].map(m => m[2]), ['0', 'do 5', '5–10', '10–20', '20+']);
  const f = wytnij('async function genUlozPlan() {', 'window.genUlozPlan = genUlozPlan;');
  assert.match(f, /poziom\.objetoscTygodniowa < window\.GeneratorPlanu\.PIERWSZY_PLAN\.PROG_KM && window\._genMinuty == null/);
  assert.ok(f.indexOf('window._genMinuty == null') < f.indexOf('GeneratorPlanu.ulozZWariantem('));
  assert.match(f, /minutCiaglego: window\._genMinuty/);
  assert.match(wytnij('function _genFbReset() {', 'function genPoprawKotwice'), /window\._genMinuty = null/);
  const tel = wytnij('function _genZalogujProbe(', 'window._genZrodlo = null;');
  assert.match(tel, /stopien_startowy: w\.meta\.stopienStartowy/);
  assert.match(tel, /minut_ciaglego: w\.meta\.minutCiaglego/);
});
