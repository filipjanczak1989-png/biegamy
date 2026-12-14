/* koperta-planu.js — koperta() i sprawdz(): granice, w których wolno ułożyć tydzień planu (G1 projektu Asystenta)
 *
 * koperta(wejscie)  -> { ok:true, wersja, rezim, tygodnie:[{ nr, kmMax, jednostkaMaxKm, akcentyMax, akcentMaxKm, dniBiegoweMax,
 *                        minutBieguMax, tempoMinS:{typ:s/km} }], bol, zrodlo } | { ok:false, sciana }
 * sprawdz(propozycja, koperta) -> { zgodna, naruszenia, ostrzezenia, poprawiona }
 *
 * KOPERTA NIE MA WŁASNEJ ARYTMETYKI TRENINGOWEJ. Liczy ją ten sam silnik co przeglądarka (js/generator-planu.js, ulozZWariantem):
 * granice tygodnia to to, co silnik sam by ułożył (objętość, najdłuższa jednostka, liczba akcentów, tempa, dni, mnożnik bólu).
 * Dzięki temu nie ma drugiej kopii reguł, która mogłaby się rozjechać; zmiana reguły w silniku zmienia kopertę sama.
 * Propozycja może być LŻEJSZA niż plan Generała, nigdy cięższa: sprawdz() tnie w dół i zwraca poprawioną propozycję.
 *
 * Plik BEZ import/export: <script src>, require() w testach i `import "…/js/koperta-planu.js"` w Edge Function (Deno), jak js/riegel.js.
 * Czysta funkcja: zero DOM, zero bazy, zero Date.now(). Propozycja to dane (np. z modelu), więc nic z niej nie jest ufane. */
(function (g) {
  'use strict';

  var WERSJA = 1;
  var KROK_KM = 0.5;          // jak w silniku: kilometry zaokrąglamy do 0,5
  var TOLERANCJA_TEMPA_S = 5; // o tyle s/km szybciej niż plan jeszcze nie jest naruszeniem (zaokrąglenia tempa)
  var ZA_LEKKO = 0.6;         // poniżej tej części objętości planu: ostrzeżenie (nie naruszenie)

  var BIEGOWE = { 'Bieg spokojny': 'E', 'Wybieganie': 'E', 'Regeneracja': 'Reg', 'Tempo': 'T', 'Interwały': 'I' };
  var AKCENTY = { 'Tempo': true, 'Interwały': true };
  var ODPOCZYNEK = 'Odpoczynek';

  function silnik() {
    var s = (typeof module !== 'undefined' && module.exports && typeof require === 'function') ? require('./generator-planu.js') : g.GeneratorPlanu;
    if (!s || typeof s.ulozZWariantem !== 'function') throw new Error('koperta-planu: brak silnika GeneratorPlanu (załaduj js/generator-planu.js wcześniej)');
    return s;
  }

  function liczba(x) { return typeof x === 'number' && isFinite(x) ? x : null; }
  function wDol(km) { return Math.floor(km / KROK_KM + 1e-9) * KROK_KM; }
  function wGore(km) { return Math.ceil(km / KROK_KM - 1e-9) * KROK_KM; }
  function r1(x) { return Math.round(x * 10) / 10; }

  /* "5:32/km" albo "5:32" -> 332; cokolwiek innego -> null */
  function tempoNaSek(t) {
    var m = /^\s*(\d{1,2}):(\d{2})/.exec(String(t == null ? '' : t));
    return m ? (+m[1]) * 60 + (+m[2]) : null;
  }

  function koperta(wejscie) {
    var r = silnik().ulozZWariantem(wejscie);
    if (!r || !r.ok) return { ok: false, sciana: r && r.sciana ? r.sciana : null };

    var meta = r.meta || {};
    var tempaMeta = meta.tempa || null;
    var obj = meta.objetosciTygodni || [];
    var stopnie = meta.stopnie || null;
    var tyg = {};
    (r.treningi || []).forEach(function (t) {
      var nr = t.week_number;
      var w = tyg[nr] || (tyg[nr] = { nr: nr, jednostki: [] });
      if (t.workout_type !== ODPOCZYNEK) w.jednostki.push(t);
    });

    var nry = Object.keys(tyg).map(Number).sort(function (a, b) { return a - b; });
    var tygodnie = nry.map(function (nr) {
      var j = tyg[nr].jednostki;
      var sumaKm = 0, maxJ = 0, akc = 0, akcMax = 0, tempoMin = {};
      j.forEach(function (t) {
        var km = liczba(t.target_distance_km) || 0;
        sumaKm += km;
        if (km > maxJ) maxJ = km;
        if (AKCENTY[t.workout_type]) { akc++; if (km > akcMax) akcMax = km; }
        var s = tempoNaSek(t.target_pace);
        if (s != null && BIEGOWE[t.workout_type]) {
          if (tempoMin[t.workout_type] == null || s < tempoMin[t.workout_type]) tempoMin[t.workout_type] = s;
        }
      });
      Object.keys(BIEGOWE).forEach(function (typ) {
        if (tempoMin[typ] == null && tempaMeta && tempaMeta[BIEGOWE[typ]]) {
          var sm = tempoNaSek(tempaMeta[BIEGOWE[typ]]);
          if (sm != null) tempoMin[typ] = sm;
        }
      });
      var tempoMinS = {};
      Object.keys(tempoMin).forEach(function (typ) { tempoMinS[typ] = tempoMin[typ] - TOLERANCJA_TEMPA_S; });

      var kmPlan = Math.max(sumaKm, liczba(obj[nr - 1]) || 0);
      var st = stopnie && stopnie.filter(function (s) { return s.tydzien === nr; })[0];
      return {
        nr: nr,
        kmMax: kmPlan > 0 ? wGore(kmPlan) : (sumaKm === 0 && obj.length ? 0 : null),
        jednostkaMaxKm: maxJ > 0 ? maxJ : (obj.length ? 0 : null),
        akcentyMax: akc,
        akcentMaxKm: akcMax,
        dniBiegoweMax: j.length,
        minutBieguMax: st ? st.minutBiegu : null,
        tempoMinS: tempoMinS
      };
    });

    return {
      ok: true, wersja: WERSJA, rezim: meta.rezim || null, dystans: wejscie.dystans,
      bol: wejscie.bol && wejscie.bol.poziom ? { poziom: wejscie.bol.poziom } : null,
      zrodlo: 'GeneratorPlanu.ulozZWariantem', tygodnie: tygodnie
    };
  }

  function tydzienKoperty(kop, nr) {
    if (!kop || !kop.ok) return null;
    for (var i = 0; i < kop.tygodnie.length; i++) if (kop.tygodnie[i].nr === nr) return kop.tygodnie[i];
    return null;
  }

  /* propozycja = { tydzien: nr, jednostki: [{ typ, km?, minutBiegu?, tempo_s_km? , ...reszta bez zmian }] } */
  function sprawdz(propozycja, kop) {
    var nar = [], ost = [];
    function N(kod, i, pole, wartosc, limit, obcieta) { nar.push({ kod: kod, jednostka: i, pole: pole, wartosc: wartosc, limit: limit, obcieta: obcieta }); }
    function O(kod, i, pole, wartosc, limit) { ost.push({ kod: kod, jednostka: i, pole: pole, wartosc: wartosc, limit: limit }); }

    var tydzien = propozycja && liczba(propozycja.tydzien);
    var w = tydzienKoperty(kop, tydzien);
    if (!w) {
      return { zgodna: false, naruszenia: [{ kod: 'TYDZIEN_POZA_KOPERTA', jednostka: null, pole: 'tydzien', wartosc: tydzien, limit: null, obcieta: null }],
               ostrzezenia: [], poprawiona: null };
    }
    var wejscie = propozycja && Array.isArray(propozycja.jednostki) ? propozycja.jednostki : [];
    var j = wejscie.map(function (u, i) {
      var o = {}; Object.keys(u && typeof u === 'object' ? u : {}).forEach(function (k) { o[k] = u[k]; });
      o._i = i; return o;
    });

    /* 1. typy i wartości liczbowe */
    j.forEach(function (u) {
      if (u.typ !== ODPOCZYNEK && !BIEGOWE[u.typ]) { N('TYP_NIEZNANY', u._i, 'typ', u.typ, null, ODPOCZYNEK); u.typ = ODPOCZYNEK; }
      ['km', 'minutBiegu', 'tempo_s_km'].forEach(function (pole) {
        if (u[pole] == null) return;
        var x = liczba(u[pole]);
        if (x == null || x < 0) { N('WARTOSC_NIEPOPRAWNA', u._i, pole, u[pole], null, pole === 'tempo_s_km' ? null : 0); u[pole] = pole === 'tempo_s_km' ? null : 0; }
      });
      if (u.typ === ODPOCZYNEK) { u.km = 0; u.minutBiegu = 0; }
    });

    /* 3. najdłuższa jednostka i czas biegu jednostki */
    j.forEach(function (u) {
      if (w.jednostkaMaxKm != null && liczba(u.km) != null && u.km > w.jednostkaMaxKm) {
        var o = wDol(w.jednostkaMaxKm);
        N('JEDNOSTKA_ZA_DLUGA', u._i, 'km', u.km, w.jednostkaMaxKm, o); u.km = o;
      }
      if (w.minutBieguMax != null && liczba(u.minutBiegu) != null && u.minutBiegu > w.minutBieguMax) {
        N('MINUTY_BIEGU', u._i, 'minutBiegu', u.minutBiegu, w.minutBieguMax, w.minutBieguMax); u.minutBiegu = w.minutBieguMax;
      }
    });

    /* 4. akcenty: nadmiarowe (od końca tygodnia) stają się spokojnym biegiem */
    var akcenty = j.filter(function (u) { return AKCENTY[u.typ]; });
    while (akcenty.length > w.akcentyMax) {
      var ua = akcenty.pop();
      N('AKCENTY_LICZBA', ua._i, 'typ', ua.typ, w.akcentyMax, 'Bieg spokojny');
      ua.typ = 'Bieg spokojny';
    }
    j.forEach(function (u) {
      if (AKCENTY[u.typ] && liczba(u.km) != null && u.km > w.akcentMaxKm) {
        var o = wDol(w.akcentMaxKm);
        N('AKCENT_ZA_DLUGI', u._i, 'km', u.km, w.akcentMaxKm, o); u.km = o;
      }
    });

    /* 5. liczba dni biegowych: nadmiar to najkrótsze jednostki, zamieniane na odpoczynek */
    var biegowe = j.filter(function (u) { return u.typ !== ODPOCZYNEK; });
    if (biegowe.length > w.dniBiegoweMax) {
      var krotkie = biegowe.slice().sort(function (x, y) { return (liczba(x.km) || 0) - (liczba(y.km) || 0) || y._i - x._i; });
      for (var d = 0; d < biegowe.length - w.dniBiegoweMax; d++) {
        N('LICZBA_DNI', krotkie[d]._i, 'typ', krotkie[d].typ, w.dniBiegoweMax, ODPOCZYNEK);
        krotkie[d].typ = ODPOCZYNEK; krotkie[d].km = 0; krotkie[d].minutBiegu = 0;
      }
    }

    /* 5b. tempo (po zmianach typu: akcent zamieniony na spokojny dostaje granicę spokojnego) nie szybsze niż granica silnika */
    j.forEach(function (u) {
      var lim = w.tempoMinS[u.typ];
      if (lim != null && liczba(u.tempo_s_km) != null && u.tempo_s_km < lim) {
        N('TEMPO_ZA_SZYBKIE', u._i, 'tempo_s_km', u.tempo_s_km, lim, lim);
        u.tempo_s_km = lim;
      }
    });

    /* 6. suma kilometrów tygodnia: tniemy proporcjonalnie w dół, do 0,5 km */
    var suma = j.reduce(function (s, u) { return s + (u.typ === ODPOCZYNEK ? 0 : (liczba(u.km) || 0)); }, 0);
    if (w.kmMax != null && suma > w.kmMax + 1e-9) {
      var wsp = w.kmMax / suma;
      j.forEach(function (u) { if (u.typ !== ODPOCZYNEK && liczba(u.km) != null) u.km = wDol(u.km * wsp); });
      var po = j.reduce(function (s, u) { return s + (u.typ === ODPOCZYNEK ? 0 : (liczba(u.km) || 0)); }, 0);
      N('SUMA_KM', null, 'km', r1(suma), w.kmMax, r1(po));
      suma = po;
    }
    /* ostrzeżenia (nie naruszenia): za krótko, za lekko */
    var MIN_KM = silnik().MIN_JEDNOSTKI_KM;
    j.forEach(function (u) {
      if (u.typ !== ODPOCZYNEK && liczba(u.km) != null && u.km > 0 && u.km < MIN_KM) O('JEDNOSTKA_KROTKA', u._i, 'km', u.km, MIN_KM);
    });
    if (w.kmMax > 0 && suma < w.kmMax * ZA_LEKKO) O('TYDZIEN_LEKKI', null, 'km', r1(suma), r1(w.kmMax * ZA_LEKKO));

    var poprawiona = {
      tydzien: tydzien,
      jednostki: j.map(function (u) { var o = {}; Object.keys(u).forEach(function (k) { if (k !== '_i') o[k] = u[k]; }); return o; })
    };
    return { zgodna: nar.length === 0, naruszenia: nar, ostrzezenia: ost, poprawiona: poprawiona };
  }

  var API = { WERSJA: WERSJA, koperta: koperta, sprawdz: sprawdz, tydzienKoperty: tydzienKoperty, TOLERANCJA_TEMPA_S: TOLERANCJA_TEMPA_S, ZA_LEKKO: ZA_LEKKO };
  g.BM_KOPERTA = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
