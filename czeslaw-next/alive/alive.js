(() => {
  'use strict';
  // Nazwa stanu, podpis oraz jeden z pięciu kształtów ust z rysunku stanowiska.
  const pozy = {
    gotowy: ['Gotowość', 0], witaj: ['Powitanie', 2], macha: ['Machanie', 0],
    slucha: ['Słuchanie', 0], mysli: ['Namysł', 1], mowi: ['Mówienie', 2],
    smiech: ['Śmiech', 4], zdziwienie: ['Zaskoczenie', 3], skupienie: ['Skupienie', 0],
    ziewa: ['Ziewanie', 3], czapka: ['Poprawianie czapki', 0], zegarek: ['Zegarek', 0],
    gwizdek: ['Gwizdek', 1], liczy: ['Powtórzenia', 0], brawo: ['Gratulacje', 4],
    taniec: ['Taniec', 2], gazeta: ['Gazeta', 0], zegnaj: ['Pożegnanie', 0],
  };

  function ustaw(scena, stan, liczba = 1) {
    if (!Object.hasOwn(pozy, stan)) throw new RangeError('Nieznany stan.');
    if (!Number.isInteger(liczba) || liczba < 1 || liczba > 99) throw new RangeError('Sprawdź licznik.');
    const [podpis, usta] = pozy[stan];
    scena.dataset.stan = stan;
    scena.querySelector('.cz-postac').dataset.usta = String(usta);
    scena.querySelector('.wynik text').textContent = String(liczba);
    scena.querySelector('#podpis').textContent = stan === 'liczy' ? podpis + ' · ' + liczba : podpis;
  }

  globalThis.BM_NEXT_ALIVE = { stany: Object.keys(pozy), ustaw };
  const scena = globalThis.document?.querySelector('#scena');
  if (!scena) return;
  const wybor = document.querySelector('#wybor');
  const licznik = document.querySelector('#liczba');
  const oszczedny = document.querySelector('#oszczedny');
  function wybierz(stan) {
    if (!licznik.value || !licznik.validity.valid) licznik.value = '1';
    ustaw(scena, stan, licznik.valueAsNumber);
    for (const b of wybor.children) b.setAttribute('aria-pressed', String(b.dataset.stan === stan));
  }
  for (const [stan, [podpis]] of Object.entries(pozy)) {
    const b = document.createElement('button');
    b.dataset.stan = stan;
    b.textContent = podpis;
    b.addEventListener('click', () => wybierz(stan));
    wybor.append(b);
  }
  licznik.addEventListener('change', () => wybierz('liczy'));
  const tryb = () => scena.classList.toggle('oszczedny', oszczedny.checked);
  oszczedny.addEventListener('change', tryb);
  tryb();
  wybierz('gotowy');
})();
