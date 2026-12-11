/* js/dialogi.js (blizna 593): wspólny moduł okienek zamiast natywnych alert/confirm/prompt. Klasyczny skrypt (bez modułów ES), ładowany po sb.js.
   (Nazwa nie jest „okienko.js”: ten plik to już „Zapytaj”, okienko z asystentem na Dziś.)
   API (każde zwraca Promise; okna ustawiają się w kolejce, po jednym naraz):
     okno(tekst)                                   -> Promise<undefined>   zamykane przyciskiem OK, Escape albo kliknięciem tła
     potwierdz(tekst, {tak, nie, niebezpieczne})   -> Promise<boolean>     true = „tak”; Escape/tło/„nie” = false; niebezpieczne: czerwony przycisk, fokus na „nie”
     zapytaj(tekst, wartosc)                       -> Promise<string|null> null = anulowano (Escape/tło/Anuluj); Enter w polu = OK
   Wygląd: okienko od dołu ze wzornika (css/styl-biegamy.css: .st-arkusz-tlo, .st-arkusz, .st-przycisk, .st-pole); tu tylko dodatki (kolejność, czerwony przycisk, zawijanie tekstu).
   Dostępność: role=dialog, aria-modal, aria-labelledby, fokus wchodzi do okna i wraca do poprzedniego elementu, Tab krąży w oknie, Escape zamyka.
   Tekst zawsze przez textContent (nigdy innerHTML): komunikaty błędów z serwera nie wstrzykną znaczników. */
(function (g) {
  'use strict';
  var CSS_ID = 'bm-dialogi-css';
  var licznik = 0;
  var kolejka = Promise.resolve();

  var CSS =
    '.bmd-tlo{position:fixed;inset:0;z-index:10000;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,0.62);}' +
    '.bmd-arkusz{width:100%;max-width:520px;max-height:88vh;overflow:auto;box-sizing:border-box;padding:12px 16px calc(24px + env(safe-area-inset-bottom,0px));background:var(--st-karta,var(--card,#0f0f14));border:1px solid var(--st-linia2,rgba(255,255,255,0.13));border-bottom:0;border-radius:22px 22px 0 0;box-shadow:0 20px 50px rgba(0,0,0,0.7);color:var(--st-tekst,var(--fg,#f0ede8));font-family:var(--st-font-tekst,"DM Sans",sans-serif);}' +
    '.bmd-arkusz::before{content:"";display:block;width:40px;height:4px;margin:0 auto 12px;border-radius:2px;background:var(--st-linia2,rgba(255,255,255,0.13));}' +
    '.bmd-tekst{margin:0 0 16px;font-size:15px;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--st-tekst,var(--fg,#f0ede8));}' +
    '.bmd-pole{display:block;width:100%;box-sizing:border-box;margin:0 0 16px;}' +
    '.bmd-przyciski{display:flex;flex-direction:column;gap:8px;}' +
    '.bmd-przyciski .st-przycisk{display:flex;width:100%;}' +
    '.bmd-niebezp{background:var(--st-blad,var(--red,#e05050));border-color:transparent;box-shadow:none;color:#fff;}';

  function wstrzyknijStyl() {
    var d = g.document;
    if (!d || d.getElementById(CSS_ID)) return;
    var s = d.createElement('style');
    s.id = CSS_ID;
    s.textContent = CSS;
    d.head.appendChild(s);
  }

  function element(tag, klasa) {
    var e = g.document.createElement(tag);
    if (klasa) e.className = klasa;
    return e;
  }

  /* opis: { tekst, pole: null | { wartosc }, przyciski: [{ etykieta, klasa, wynik: function(poleEl) }], anuluj: function(), fokus: indeks przycisku, enter: indeks przycisku } */
  function pokaz(opis) {
    return new Promise(function (resolve) {
      wstrzyknijStyl();
      var d = g.document;
      var poprzedni = d.activeElement || null;
      var id = 'bmd-' + (++licznik);
      var tlo = element('div', 'st-arkusz-tlo bmd-tlo');
      var ark = element('div', 'st-arkusz bmd-arkusz');
      ark.setAttribute('role', 'dialog');
      ark.setAttribute('aria-modal', 'true');
      ark.setAttribute('aria-labelledby', id + '-t');
      var p = element('p', 'st-tekst bmd-tekst');
      p.id = id + '-t';
      p.textContent = String(opis.tekst == null ? '' : opis.tekst);
      ark.appendChild(p);
      var pole = null;
      if (opis.pole) {
        pole = element('input', 'st-pole bmd-pole');
        pole.type = 'text';
        pole.value = String(opis.pole.wartosc == null ? '' : opis.pole.wartosc);
        pole.setAttribute('aria-labelledby', id + '-t');
        ark.appendChild(pole);
      }
      var wiersz = element('div', 'bmd-przyciski');
      var przyciski = opis.przyciski.map(function (b) {
        var el = element('button', b.klasa);
        el.type = 'button';
        el.textContent = b.etykieta;
        wiersz.appendChild(el);
        return el;
      });
      ark.appendChild(wiersz);
      tlo.appendChild(ark);

      var zamkniete = false;
      function zamknij(wynik) {
        if (zamkniete) return;
        zamkniete = true;
        tlo.removeEventListener('keydown', naKlawisz);
        if (tlo.parentNode) tlo.parentNode.removeChild(tlo);
        if (poprzedni && typeof poprzedni.focus === 'function') { try { poprzedni.focus(); } catch (e) { /* element mógł zniknąć */ } }
        resolve(wynik);
      }
      var fokusowalne = (pole ? [pole] : []).concat(przyciski);
      function naKlawisz(ev) {
        if (ev.key === 'Escape') {
          ev.preventDefault(); ev.stopPropagation();
          zamknij(opis.anuluj());
        } else if (ev.key === 'Enter' && pole && ev.target === pole) {
          ev.preventDefault(); ev.stopPropagation();
          zamknij(opis.przyciski[opis.enter].wynik(pole));
        } else if (ev.key === 'Tab') {
          var i = fokusowalne.indexOf(d.activeElement);
          var nastepny = ev.shiftKey ? (i <= 0 ? fokusowalne.length - 1 : i - 1) : (i < 0 || i >= fokusowalne.length - 1 ? 0 : i + 1);
          ev.preventDefault();
          fokusowalne[nastepny].focus();
        }
      }
      tlo.addEventListener('keydown', naKlawisz);
      tlo.addEventListener('click', function (ev) { if (ev.target === tlo) zamknij(opis.anuluj()); });
      przyciski.forEach(function (el, i) {
        el.addEventListener('click', function () { zamknij(opis.przyciski[i].wynik(pole)); });
      });
      d.body.appendChild(tlo);
      var cel = pole || przyciski[opis.fokus];
      if (cel && typeof cel.focus === 'function') cel.focus();
      if (pole && typeof pole.select === 'function') pole.select();
    });
  }

  function wKolejce(opis) {
    var wynik = kolejka.then(function () { return pokaz(opis); });
    kolejka = wynik.then(function () {}, function () {});
    return wynik;
  }

  function okno(tekst) {
    return wKolejce({
      tekst: tekst,
      przyciski: [{ etykieta: 'OK', klasa: 'st-przycisk', wynik: function () { return undefined; } }],
      anuluj: function () { return undefined; }, fokus: 0, enter: 0
    });
  }

  function potwierdz(tekst, opcje) {
    var o = opcje || {};
    return wKolejce({
      tekst: tekst,
      przyciski: [
        { etykieta: o.tak || 'Tak', klasa: 'st-przycisk' + (o.niebezpieczne ? ' bmd-niebezp' : ''), wynik: function () { return true; } },
        { etykieta: o.nie || 'Anuluj', klasa: 'st-przycisk st-przycisk--drugi', wynik: function () { return false; } }
      ],
      anuluj: function () { return false; },
      fokus: o.niebezpieczne ? 1 : 0, enter: 0
    });
  }

  function zapytaj(tekst, wartosc) {
    return wKolejce({
      tekst: tekst,
      pole: { wartosc: wartosc },
      przyciski: [
        { etykieta: 'OK', klasa: 'st-przycisk', wynik: function (pole) { return pole.value; } },
        { etykieta: 'Anuluj', klasa: 'st-przycisk st-przycisk--drugi', wynik: function () { return null; } }
      ],
      anuluj: function () { return null; }, fokus: 0, enter: 0
    });
  }

  var API = { okno: okno, potwierdz: potwierdz, zapytaj: zapytaj };
  g.BM_DIALOGI = API;
  if (typeof g.okno === 'undefined') g.okno = okno;
  if (typeof g.potwierdz === 'undefined') g.potwierdz = potwierdz;
  if (typeof g.zapytaj === 'undefined') g.zapytaj = zapytaj;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
