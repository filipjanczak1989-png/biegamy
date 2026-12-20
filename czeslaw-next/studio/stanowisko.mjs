import { seria } from './seria.mjs';
import { nadajnik } from './bramka.mjs';
import { kamera } from './kamera.mjs';
import { zasoby } from './zasoby.mjs';
import { odtwarzacz } from '../core/odtwarzacz.mjs';

// Adaptery są prywatne. Widok dostaje tylko gotowy stan i dane techniczne.
// System wstrzykiwany w teście nie wymaga kamery, syntezy ani sieci.
export function stanowisko(system, wideo, rysuj) {
  let numer = 0;
  let aktualna = null;
  const recepcja = () => rysuj({ ekran: 'recepcja', poza: 'gotowy', wynik: 0 }, {
    zasoby: 0, bledy: 0, odrzucone: 0, stan: 'wyłączona',
  });

  function rozpocznij() {
    if (aktualna || system.document.hidden) return;
    const id = ++numer;
    let odrzucone = 0;
    let bledy = 0;
    let reakcja = null;
    let od = null;
    let typReakcji = null;
    let obraz = null;
    let widok;
    const blad = () => { bledy++; };
    const rejestr = zasoby(system, blad);
    const zegary = zasoby(system, blad);
    const audio = odtwarzacz({
      speechSynthesis: system.speechSynthesis,
      SpeechSynthesisUtterance: system.SpeechSynthesisUtterance,
      setTimeout: zegary.pozniej,
      clearTimeout: (anuluj) => anuluj?.(),
    }, (e) => {
      if (e.typ === 'start' && od !== null) {
        reakcja = system.performance.now() - od;
        typReakcji = audio.backend().startsWith('Lokalny') ? 'głos' : 'napisy';
      }
      sesja.audio({ typ: e.typ, id: e.id, generacja: e.sesja });
    });

    function diagnostyka() {
      const pomiar = obraz?.diagnostyka() ?? { zasoby: 0, stan: 'wyłączona' };
      return {
        ...pomiar, odrzucone, bledy, reakcja, typReakcji, glos: audio.backend(),
        zasoby: pomiar.zasoby + rejestr.ile() + zegary.ile() + Number(sesja.stan().aktywnyGlos),
      };
    }
    function pokaz(s) {
      if (aktualna !== widok) return;
      if (s.ekran === 'recepcja') {
        aktualna = null;
        recepcja();
        return;
      }
      rysuj(s, diagnostyka());
    }
    const sesja = seria(id, {
      wykonaj(e) {
        od = e.typ === 'mowa' ? system.performance.now() : null;
        audio.wykonaj(e);
      },
      pokaz,
      zwolnij(cala = true) {
        obraz?.stop();
        if (cala) {
          rejestr.stop();
          zegary.stop();
        }
      },
      wstrzymaj: (czy) => obraz?.wstrzymaj(czy),
      odrzuc() { odrzucone++; },
      blad,
    });
    const wyslij = nadajnik(id, sesja.porty.vision);
    const ukryj = () => sesja.system({ typ: 'ukrycie' });
    rejestr.sluchaj(system, 'pagehide', ukryj);
    rejestr.sluchaj(system.document, 'visibilitychange', () => {
      if (system.document.hidden) ukryj();
    });
    widok = {
      polecenie(typ) {
        if (sesja.stan().ekran === 'wynik') {
          if (typ === 'powrot') {
            aktualna = null;
            recepcja();
          }
          return;
        }
        if (!sesja.panel({ typ }) || typ !== 'kamera') return;
        obraz = kamera({
          system, wideo, wyslij, blad,
          awaria: () => sesja.system({ typ: 'koniecKamery' }),
          odswiez: () => pokaz(sesja.stan()),
        });
        obraz.start();
      },
      stan: sesja.stan,
      diagnostyka,
    };
    aktualna = widok;
    sesja.panel({ typ: 'start' });
  }

  recepcja();
  return {
    polecenie(typ) {
      if (typ === 'start') rozpocznij();
      else aktualna?.polecenie(typ);
    },
    stan: () => aktualna?.stan() ?? { ekran: 'recepcja' },
    diagnostyka: () => aktualna?.diagnostyka() ?? { zasoby: 0 },
  };
}
