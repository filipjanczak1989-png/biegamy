/* KATALOG SCEN — JEDYNA lista (blizna-491, 3.12.2026, paczka SCENY, decyzja Filipa 3.12 15:45).
   Sceny w nagłówku ekranu dnia (kalendarz.html #ds-hero) zastępują zdjęcia AI pory roku z biegamy-assets (_heroUrl). Pliki leżą w
   assets/ui/sceny/<nazwa>.webp (714×458) i <nazwa>-480.webp (480×308); nazwa zaczyna się od pory roku. Lista jest TU i tylko tu — strony
   dołączają ten plik klasycznym <script> (window.BM_SCENY); tests/blizna-491 pilnuje, że każda pozycja ma oba pliki, a na dysku nie ma
   scen spoza listy.
   Wybór (deterministyczny, bez Math.random i bez strefy czasowej — liczony z samego „RRRR-MM-DD”):
   · pora roku z daty treningu: XII–II zima, III–V wiosna, VI–VIII lato, IX–XI jesień;
   · zimą typ z własną sceną bierze ją (easy, long, race, speed); pozostałe przypadki: scena z puli pory roku (zimą bez scen typów),
     indeks = numer dnia × 7 mod długość puli — ten sam dzień daje tę samą scenę, sąsiednie dni różne (7 względnie pierwsze z 12 i 16). */
(function (w) {
  'use strict';
  var KAT = 'assets/ui/sceny/', SZER = 714, WYS = 458, SZER_MALA = 480, KROK = 7;
  var SCENY = {
    zima: ['zima-easy', 'zima-long', 'zima-race', 'zima-speed', 'zima-grupa-alejka', 'zima-grupa-las', 'zima-jezioro', 'zima-odpoczynek-szczyt', 'zima-pies-sznurowki',
      'zima-po-starcie-folia', 'zima-rozciaganie-lawka', 'zima-rozciaganie-stadion', 'zima-schody', 'zima-szczyt-radosc', 'zima-szlak-gorski', 'zima-trojka-przyjaciol'],
    wiosna: ['wiosna-bulwar-miasto', 'wiosna-grupa-alejka', 'wiosna-grupa-las', 'wiosna-jezioro', 'wiosna-laka', 'wiosna-lawka-sprzet', 'wiosna-odpoczynek-szczyt', 'wiosna-piatka',
      'wiosna-podbieg-szczyt', 'wiosna-rozciaganie-lawka', 'wiosna-rozciaganie-roller', 'wiosna-schody', 'wiosna-stadion', 'wiosna-szlak-gorski', 'wiosna-szlak-las', 'wiosna-trojka-przyjaciol'],
    lato: ['lato-czworka', 'lato-drzemka', 'lato-grupa-jezioro', 'lato-grupa-sloneczniki', 'lato-hamak', 'lato-jezioro', 'lato-laka-maki', 'lato-namiot', 'lato-picie-jezioro',
      'lato-polewanie', 'lato-szlak-gorski', 'lato-trener-laptop', 'lato-trojka-przyjaciol', 'lato-widok-odpoczynek', 'lato-wybrzeze', 'lato-zrodelko'],
    jesien: ['jesien-czworka', 'jesien-jezioro', 'jesien-kubek-zegarek', 'jesien-las-swiatlo', 'jesien-lawka-medal', 'jesien-lawka-sprzet', 'jesien-notes-plan', 'jesien-oddech',
      'jesien-radosc', 'jesien-rozciaganie-plot', 'jesien-szczyt-zmeczenie', 'jesien-szlak', 'jesien-trojka-las', 'jesien-widok-mgla', 'jesien-widok-odpoczynek', 'jesien-zolwik']
  };
  /* sceny zimowe przypisane typom treningu (nie wchodzą do zimowej puli) */
  var ZIMA_TYP = { easy: 'zima-easy', long: 'zima-long', race: 'zima-race', speed: 'zima-speed' };
  var TYPY = [[/^(start|wyści|zawody|parkrun)/, 'race'], [/^(interwa|tempo|progres|fartlek|sprint|szybk)/, 'speed'], [/^(wybiega|długi|dlugi)/, 'long'],
    [/^(spokojny|bieg spokojny|rozbiegan|regenera|easy)/, 'easy']];

  function dataOk(ds) { return typeof ds === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(ds) && +ds.slice(5, 7) >= 1 && +ds.slice(5, 7) <= 12; }
  /** Pora roku z „RRRR-MM-DD” (miesiąc z napisu, bez Date i bez strefy czasowej). */
  function pora(ds) {
    if (!dataOk(ds)) return null;
    var m = +ds.slice(5, 7);
    return m >= 3 && m <= 5 ? 'wiosna' : m >= 6 && m <= 8 ? 'lato' : m >= 9 && m <= 11 ? 'jesien' : 'zima';
  }
  /** Typ treningu → klucz sceny typu (easy, long, race, speed) albo null. */
  function typSceny(typ) {
    var t = String(typ == null ? '' : typ).trim().toLowerCase();
    if (!t) return null;
    try { if (typeof w.jestStartem === 'function' && w.jestStartem(typ)) return 'race'; } catch (e) {}
    for (var i = 0; i < TYPY.length; i++) if (TYPY[i][0].test(t)) return TYPY[i][1];
    return null;
  }
  function pula(p) {
    var l = SCENY[p] || [];
    if (p !== 'zima') return l;
    return l.filter(function (n) { for (var k in ZIMA_TYP) if (ZIMA_TYP[k] === n) return false; return true; });
  }
  function numerDnia(ds) { return Math.floor(Date.UTC(+ds.slice(0, 4), +ds.slice(5, 7) - 1, +ds.slice(8, 10)) / 864e5); }
  function obraz(n) {
    var a = KAT + n;
    return { nazwa: n, src: a + '.webp', srcset: a + '-480.webp ' + SZER_MALA + 'w, ' + a + '.webp ' + SZER + 'w', szer: SZER, wys: WYS };
  }
  /** Scena dla dnia „RRRR-MM-DD” i typu treningu (może być pusty). Zły dzień: null (nagłówek zostaje na tle zapasowym). */
  function wybierz(ds, typ) {
    var p = pora(ds); if (!p) return null;
    var k = p === 'zima' ? typSceny(typ) : null;
    if (k && ZIMA_TYP[k]) return obraz(ZIMA_TYP[k]);
    var l = pula(p), n = numerDnia(ds), i = ((n * KROK) % l.length + l.length) % l.length;
    return obraz(l[i]);
  }
  function lista() { var o = []; for (var p in SCENY) o = o.concat(SCENY[p]); return o; }
  w.BM_SCENY = { KAT: KAT, SZER: SZER, WYS: WYS, SZER_MALA: SZER_MALA, SCENY: SCENY, ZIMA_TYP: ZIMA_TYP, pora: pora, typSceny: typSceny, pula: pula, wybierz: wybierz, lista: lista };
})(window);
