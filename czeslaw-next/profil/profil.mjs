import { stanowisko as studio } from '../studio/stanowisko.mjs';

// Okno 120 wyników, wyłącznie liczby. Bez referencji do bitmap lub punktów.
export function statystyki() {
  const okno = [];
  let odrzucone = 0;
  let blad = '';
  return {
    blad(kod) {
      blad = kod;
    },
    dodaj(inferencja, wiek, t) {
      if (![inferencja, wiek, t].every(Number.isFinite) || inferencja < 0 ||
          wiek < 0 || t <= (okno.at(-1)?.t ?? -Infinity)) return false;
      if (wiek > 250) odrzucone++;
      okno.push({ inferencja, wiek, t });
      if (okno.length > 120) okno.shift();
      return true;
    },
    odczyt() {
      const n = okno.length;
      const czasy = okno.map(x => x.inferencja).sort((a,b) => a-b);
      const q = (p) => czasy[Math.ceil(p*n)-1] ?? null;
      return {
        n, p50: q(.5), p95: q(.95), wiek: okno.at(-1)?.wiek ?? null, odrzucone, blad,
        fps: n < 2 ? null : (n-1)*1000/(okno.at(-1).t-okno[0].t),
      };
    },
  };
}

export function stanowisko(okno, wideo, rysuj) {
  let dane = statystyki();
  let start, wyslano;
  const zegar = () => okno.performance.now();
  const lekki = new URL(okno.location.href).searchParams.get('profil') === 'lekki';
  const tekst = document.createElement('p');
  document.getElementById('diag').append(tekst);
  const ms = x => x == null ? '?' : x.toFixed(1);
  function pokaz() {
    const s = dane.odczyt();
    tekst.textContent = [
      lekki ? 'Oszczędny' : 'Standard', 'Inferencja p50 / p95 ' + ms(s.p50) + ' / ' + ms(s.p95) + ' ms',
      'Wynik ' + ms(s.wiek) + ' ms', 'Przepustowość ' + ms(s.fps) + ' kl./s',
      'Spóźnione ' + s.odrzucone, s.blad,
    ].join(' · ');
  }
  class Watek extends okno.Worker {
    constructor() {
      super('./szybki.js');
      this.addEventListener('message', ({data}) => {
        if (data.blad) dane.blad('Błąd wątku');
        if (data.pomiar) {
          const t = zegar();
          dane.dodaj(data.pomiar.inferencja, t-start, t);
        }
        wyslano = null;
      });
    }
    postMessage(d, transfer) {
      if (d.klatka) {
        wyslano = zegar();
        return super.postMessage({ ...d, wyslano: performance.timeOrigin + wyslano }, transfer);
      }
      const szer = lekki && d.backend !== 'webgl' ? 160 : 640;
      super.postMessage({ ...d, profil: { szer, watki: lekki ? 1 : 0 } });
    }
    terminate() {
      if (wyslano != null && zegar() - start >= 4000) dane.blad('Limit klatki 4 s');
      wyslano = null;
      super.terminate();
    }
  }
  const system = {
    Worker: Watek, navigator: okno.navigator, performance: okno.performance,
    document: okno.document, location: okno.location, speechSynthesis: okno.speechSynthesis,
    SpeechSynthesisUtterance: okno.SpeechSynthesisUtterance,
    createImageBitmap(v) {
      start = zegar();
      return okno.createImageBitmap(v);
    },
  };
  for (const k of ['setTimeout','clearTimeout','addEventListener','removeEventListener']) {
    system[k] = okno[k].bind(okno);
  }
  return studio(system, wideo, (s,d) => {
    if (s.ekran === 'recepcja') dane = statystyki();
    rysuj(s,d);
    pokaz();
  });
}
