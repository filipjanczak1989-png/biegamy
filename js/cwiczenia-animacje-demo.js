(() => {
  'use strict';
  const { ilustracja, opisy } = globalThis.BM_CWICZENIA_ANIMACJE;
  const lista = globalThis.BM_CWICZENIA_NAZWY.cwiczenia;
  const mniej = matchMedia('(prefers-reduced-motion: reduce)');
  const przycisk = document.querySelector('#ruch');
  const galeria = document.querySelector('#galeria');
  const okno = document.querySelector('dialog');
  const kadr = document.querySelector('#kadr');
  const kafle = new Map();
  let wybrane;
  let pauza = false;

  function odswiez() {
    const ruch = !mniej.matches && !pauza;
    przycisk.disabled = mniej.matches;
    przycisk.textContent = mniej.matches ? 'Ograniczony ruch' : pauza ? 'Włącz ruch' : 'Zatrzymaj ruch';
    for (const [id, kafel] of kafle) {
      kafel.replaceChildren(ilustracja(id, { ruch: ruch && !okno.open }));
    }
    kadr.replaceChildren();
    if (okno.open) kadr.append(ilustracja(wybrane, { ruch }));
  }

  for (const [id, nazwa] of Object.entries(lista)) {
    const kafel = document.createElement('button');
    const obraz = document.createElement('span');
    const podpis = document.createElement('strong');
    kafel.type = 'button';
    kafel.setAttribute('aria-haspopup', 'dialog');
    obraz.setAttribute('aria-hidden', 'true');
    podpis.textContent = nazwa;
    kafel.append(obraz, podpis);
    kafle.set(id, obraz);
    galeria.append(kafel);
    kafel.addEventListener('click', () => {
      wybrane = id;
      document.querySelector('#nazwa').textContent = nazwa;
      document.querySelector('#opis').textContent = opisy[id];
      okno.showModal();
      odswiez();
    });
  }
  przycisk.addEventListener('click', () => {
    pauza = !pauza;
    odswiez();
  });
  okno.addEventListener('close', odswiez);
  mniej.addEventListener('change', odswiez);
  odswiez();
})();
