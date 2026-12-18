// Adapter dema. Wyłącznie lokalny polski głos. Gdy go nie ma, zegar
// napisów symuluje długość wypowiedzi i pozwala przetestować przerwanie.
export function odtwarzacz(system, zglos) {
  const synteza = system.speechSynthesis;
  const lokalny = () => synteza?.getVoices().find((v) => v.localService === true && /^pl(?:-|$)/i.test(v.lang));
  let trwa = null;
  let blad = false;

  function anuluj() {
    const stary = trwa;
    trwa = null;
    if (!stary) return;
    system.clearTimeout(stary.zegar);
    if (stary.dzwiek) synteza.cancel();
  }

  function wykonaj(e) {
    if (e.typ === 'anuluj') {
      anuluj();
      return;
    }
    if (e.typ !== 'mowa' || trwa) throw new Error('Zajęty kanał.');
    const glos = !blad && lokalny();
    const aktywny = { dzwiek: false };
    trwa = aktywny;
    const raport = (typ) => {
      if (trwa !== aktywny) return;
      if (typ !== 'start') {
        system.clearTimeout(aktywny.zegar);
        trwa = null;
      }
      zglos({ typ, sesja: e.sesja, id: e.id });
    };
    const napisy = () => {
      aktywny.zegar = system.setTimeout(() => raport('koniec'), Math.max(1300, e.tekst.length * 65));
      raport('start');
    };
    if (!glos || !system.SpeechSynthesisUtterance) {
      napisy();
      return;
    }
    function awaria() {
      if (trwa !== aktywny || !aktywny.dzwiek) return;
      blad = true;
      aktywny.dzwiek = false;
      system.clearTimeout(aktywny.zegar);
      synteza.cancel();
      zglos({ typ: 'awaria', sesja: e.sesja, id: e.id });
      if (trwa === aktywny) napisy();
    }
    aktywny.dzwiek = true;
    try {
      const kwestia = new system.SpeechSynthesisUtterance(e.tekst);
      kwestia.lang = 'pl-PL';
      kwestia.voice = glos;
      kwestia.onstart = () => { if (aktywny.dzwiek) raport('start'); };
      kwestia.onend = () => { if (aktywny.dzwiek) raport('koniec'); };
      kwestia.onerror = awaria;
      aktywny.zegar = system.setTimeout(awaria, 10000);
      synteza.speak(kwestia);
    } catch {
      awaria();
    }
  }

  return {
    wykonaj,
    backend: () => blad ? 'Napisy po błędzie głosu' : lokalny() && system.SpeechSynthesisUtterance ?
      'Lokalny głos polski i napisy' : 'Napisy bez dźwięku',
  };
}
