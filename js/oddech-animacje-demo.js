(() => {
  'use strict';
  const { ids, opis, ilustracja } = globalThis.BM_ODDECH_ANIMACJE;
  const mniej = matchMedia('(prefers-reduced-motion: reduce)');
  let aktywny = null;
  const karty = ids.map((id) => {
    const karta = document.createElement('article');
    const tytul = document.createElement('h2');
    const opisFaz = document.createElement('p');
    const przycisk = document.createElement('button');
    const { nazwa, legenda } = opis(id);
    tytul.textContent = nazwa;
    opisFaz.textContent = legenda;
    przycisk.type = 'button';
    przycisk.addEventListener('click', () => pokaz(aktywny === id ? null : id));
    karta.append(tytul, opisFaz, przycisk);
    document.querySelector('#rytmy').append(karta);
    return { karta, id, przycisk, tytul };
  });

  function pokaz(wybor) {
    aktywny = mniej.matches ? null : wybor;
    for (const { karta, id, przycisk, tytul } of karty) {
      const ruch = aktywny === id;
      karta.classList.toggle('aktywne', ruch);
      karta.querySelector('svg')?.remove();
      tytul.after(ilustracja(id, { ruch }));
      przycisk.disabled = mniej.matches;
      przycisk.textContent = mniej.matches ? 'Ograniczony ruch' : ruch ? 'Zatrzymaj' : 'Pokaż w pętli';
      przycisk.setAttribute('aria-label', przycisk.textContent + ' · ' + opis(id).nazwa);
    }
  }
  mniej.addEventListener('change', () => pokaz(null));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pokaz(null);
  });
  pokaz(null);
})();
