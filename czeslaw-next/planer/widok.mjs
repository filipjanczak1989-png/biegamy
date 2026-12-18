import { obwiednie, planuj } from './planer.mjs';

const wybierz = (k) => document.querySelector(k);
const formularz = wybierz('#dane');
const wybor = wybierz('#widok');
const nazwy = globalThis.BM_NEXT_POZA.widoki;
const metry = (n) => n.toFixed(2).replace('.', ',') + ' m';
function element(tag, tekst = '') {
  const el = document.createElement(tag);
  el.textContent = tekst;
  return el;
}

function rzut(plan, poza, szerTV, bok) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 580 300');
  svg.setAttribute('role', 'img');
  const tytul = bok ? 'Z boku' : 'Z góry';
  svg.setAttribute('aria-label', tytul + ', ' + nazwy[poza.id][0] + ', ' + metry(plan.dystans));
  function rysuj(tag, a, napis = '') {
    const el = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(a)) el.setAttribute(k, v);
    el.textContent = napis;
    svg.append(el);
  }
  const zasieg = plan.glebokosc;
  const os = bok ? plan.os : 0;
  const promien = (bok ? plan.ty : plan.tx) * zasieg;
  const tvA = bok ? plan.goraTV : szerTV / 2;
  const tvB = bok ? plan.dolTV : -szerTV / 2;
  const gora = Math.max(os + promien, tvA);
  const dol = Math.min(os - promien, tvB, 0);
  const skala = Math.min(484 / zasieg, 210 / (gora - dol));
  const x = (z) => 290 + (z - zasieg / 2) * skala;
  const y = (h) => 150 - (h - (gora + dol) / 2) * skala;
  function linia(a, b, c, d, kolor, grubosc) {
    rysuj('line', { x1: x(a), y1: y(b), x2: x(c), y2: y(d), stroke: kolor, 'stroke-width': grubosc });
  }
  rysuj('text', { x: 22, y: 29, fill: '#fff', 'font-weight': 750 }, tytul);
  rysuj('polygon', {
    points: [[0, os], [zasieg, os + promien], [zasieg, os - promien]].map(([a, b]) => x(a) + ',' + y(b)).join(' '),
    fill: '#203d61', stroke: '#71a2df',
  });
  const d = plan.dystans;
  linia(0, os, zasieg, os, '#8aabc9', 1);
  if (bok) linia(0, 0, zasieg, 0, '#ccc', 2);
  linia(0, tvA, 0, tvB, '#f7ecda', 7);
  rysuj('circle', { cx: x(0), cy: y(os), r: 5, fill: '#ff8552' });
  const pol = poza.glebokosc / 2;
  const zapas = poza.polowaZ - pol;
  const w = bok ? poza.wysokosc : poza.szerokosc;
  const h = bok ? w : w / 2;
  rysuj('rect', { x: x(d - pol), y: y(h), width: 2 * pol * skala, height: w * skala, fill: '#e8561e' });
  rysuj('rect', {
    x: x(d - poza.polowaZ), y: y(h + zapas), width: 2 * poza.polowaZ * skala,
    height: (w + 2 * zapas) * skala, fill: 'none', stroke: '#ffb697', 'stroke-width': 2,
  });
  const znacznik = bok ? 0 : -poza.polowaX;
  linia(d, znacznik, d, dol, '#fff', 1);
  linia(0, dol, d, dol, '#fff', 2);
  rysuj('text', { x: x(d / 2), y: y(dol) + 26, fill: '#fff', 'text-anchor': 'middle' }, metry(d));
  return svg;
}

const wiersze = obwiednie(1).map((p) => {
  const tr = element('tr');
  const nazwa = nazwy[p.id][0];
  const opcja = element('option', nazwa + ' · ' + p.widok);
  opcja.value = p.klucz;
  wybor.append(opcja);
  tr.append(element('td', nazwa), element('td', p.widok));
  const pola = ['szerokosc', 'glebokosc', 'wysokosc'].map((k) => {
    const td = element('td');
    const pole = element('input');
    pole.type = 'number';
    pole.min = '1';
    pole.max = '1000';
    pole.step = 'any';
    pole.setAttribute('aria-label', nazwa + ' ' + p.widok + ' ' + k + ' cm');
    td.append(pole);
    tr.append(td);
    return { pole, k };
  });
  const dystans = element('td');
  const ogranicza = element('td');
  tr.append(dystans, ogranicza);
  wybierz('tbody').append(tr);
  return { tr, pola, dystans, ogranicza };
});

function odswiez() {
  wybierz('#wynik').hidden = true;
  for (const w of wiersze) {
    w.dystans.textContent = '';
    w.ogranicza.textContent = '';
  }
  try {
    if (!formularz.checkValidity()) throw new Error('Sprawdź parametry wejściowe.');
    const dane = new FormData(formularz);
    const cm = (k) => Number(dane.get(k)) / 100;
    const pomiary = {};
    for (const [i, p] of obwiednie(cm('wzrost')).entries()) {
      pomiary[p.klucz] = wiersze[i].pola.map(({ pole, k }) => {
        if (!pole.validity.valid) throw new Error('Sprawdź wymiary w tabeli.');
        pole.placeholder = (p[k] * 100).toFixed(1);
        return pole.value ? pole.valueAsNumber / 100 : p[k];
      });
    }
    const plan = planuj({
      wzrost: cm('wzrost'), poziom: Number(dane.get('poziom')), pomiary,
      pion: dane.get('pion') ? Number(dane.get('pion')) : undefined,
      kamera: dane.get('kamera') ? cm('kamera') : undefined,
      wysokoscTV: cm('wysokoscTV'), odstep: cm('odstep'), zapas: cm('zapas'), montaz: dane.get('montaz'),
    });
    const liczby = wybierz('#liczby');
    liczby.replaceChildren();
    for (const [etykieta, n] of [
      ['Środek ruchu', plan.dystans], ['Oś kamery', plan.os], ['Dół TV', plan.dolTV],
      ['Góra TV', plan.goraTV], ['Szerokość pola', plan.szerokosc], ['Głębokość pola', plan.glebokosc],
    ]) {
      const div = element('div', etykieta);
      div.append(element('strong', metry(n)));
      liczby.append(div);
    }
    wybierz('#minima').textContent = 'Kąt pionowy ' + plan.pion.toFixed(1) +
      '°. Na dalszym brzegu pola minimalna długość w rzucie na matrycę wynosi ' +
      Math.ceil(plan.tulowMin * 100) + ' cm dla tułowia i ' + Math.ceil(plan.podudzieMin * 100) + ' cm dla podudzia.';
    for (const [i, p] of plan.widoki.entries()) {
      const w = wiersze[i];
      w.dystans.textContent = metry(p.odleglosc);
      w.ogranicza.textContent = p.ogranicza;
      w.tr.classList.toggle('wybrany', p.klucz === wybor.value);
    }
    const poza = plan.widoki[wybor.selectedIndex];
    wybierz('#rysunki').replaceChildren(...[false, true].map((bok) => rzut(plan, poza, cm('szerTV'), bok)));
    wybierz('#opis').textContent = nazwy[poza.id][1] + '. Oba rysunki pokazują wspólny dystans dla wszystkich ćwiczeń.';
    wybierz('#blad').textContent = '';
    wybierz('#wynik').hidden = false;
  } catch (blad) {
    wybierz('#blad').textContent = blad.message;
  }
}
formularz.addEventListener('submit', (e) => e.preventDefault());
document.addEventListener('input', odswiez);
odswiez();
