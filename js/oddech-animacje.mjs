(() => {
  'use strict';
  // Jawna lista. Fazy, czasy i proporcje koła z zawodnik.html, pole phases.
  const rytmy = new Map([
    ['478', [['Wdech', 4, 1], ['Wstrzymaj', 7, 1], ['Wydech', 8, 0.55]]],
    ['box', [['Wdech', 4, 1], ['Wstrzymaj', 4, 1], ['Wydech', 4, 0.55], ['Wstrzymaj', 4, 0.55]]],
  ]);
  const lista = globalThis.BM_CWICZENIA_NAZWY.oddech;
  const ids = [...rytmy.keys()].filter((id) => Object.hasOwn(lista, id));

  function opis(id) {
    if (!ids.includes(id)) throw new RangeError('Niedostępny rytm.');
    const fazy = rytmy.get(id);
    return {
      nazwa: lista[id],
      legenda: fazy.map(([etykieta, s]) => etykieta + ' ' + s + ' s').join(' · '),
      sekundy: fazy.reduce((suma, f) => suma + f[1], 0),
    };
  }

  function ilustracja(id, { dokument = document, ruch = !matchMedia('(prefers-reduced-motion: reduce)').matches } = {}) {
    const { nazwa, legenda, sekundy } = opis(id);
    const fazy = rytmy.get(id);
    function element(tag, dane, napis) {
      const el = dokument.createElementNS('http://www.w3.org/2000/svg', tag);
      for (const [k, v] of Object.entries(dane)) el.setAttribute(k, v);
      if (napis) el.textContent = napis;
      return el;
    }
    const svg = element('svg', {
      viewBox: '0 0 360 360', role: 'img', 'aria-label': nazwa + '. ' + legenda,
      'text-anchor': 'middle', 'font-family': 'system-ui, sans-serif',
    });
    svg.append(element('title', {}, nazwa));
    const srodek = { cx: 180, cy: 180 };
    const chwile = [0];
    let t = 0;
    for (const [, czas] of fazy) {
      t += czas;
      chwile.push(t / sekundy);
    }
    const petla = { dur: sekundy + 's', repeatCount: 'indefinite' };
    const promien = 146;
    const minimum = 0.55 * promien;
    const okrag = element('circle', {
      ...srodek, r: ruch ? minimum : promien, stroke: '#e8561e', 'stroke-width': 4, fill: '#3e211c',
    });
    svg.append(element('circle', { ...srodek, r: promien, fill: '#1e1719' }), okrag);
    if (ruch) {
      okrag.append(element('animate', {
        ...petla, attributeName: 'r', calcMode: 'spline', keyTimes: chwile.join(';'),
        keySplines: fazy.map(() => '0.37 0 0.63 1').join(';'),
        values: [minimum, ...fazy.map((f) => promien * f[2])].join(';'),
      }));
    }
    // Zewnętrzny łuk odmierza także czas, gdy promień się nie zmienia.
    svg.append(element('circle', { ...srodek, r: 164, stroke: '#383541', 'stroke-width': 6, fill: 'none' }));
    if (ruch) {
      const luk = element('circle', {
        ...srodek, r: 164, pathLength: 100, 'stroke-dasharray': '100 100',
        transform: 'rotate(-90 180 180)', fill: 'none', stroke: '#ffac79', 'stroke-width': 6,
      });
      luk.append(element('animate', { ...petla, attributeName: 'stroke-dashoffset', from: 100, to: 0 }));
      svg.append(luk);
    }
    for (const chwila of chwile.slice(0, -1)) {
      const kat = 2 * Math.PI * chwila;
      svg.append(element('circle', {
        cx: 180 + 164 * Math.sin(kat), cy: 180 - 164 * Math.cos(kat), r: 5, fill: '#faf4e9',
      }));
    }
    const etykiety = ruch ? fazy : [[nazwa, sekundy]];
    for (const [i, [napis, czas]] of etykiety.entries()) {
      const grupa = element('g', { opacity: i === 0 ? 1 : 0 });
      grupa.append(element('text', { x: 180, y: 179, fill: '#fff5ee', 'font-size': 24, 'font-weight': 750 }, napis));
      grupa.append(element('text', { x: 180, y: 208, fill: '#ffad82', 'font-size': 19 }, czas + ' s'));
      if (ruch) {
        grupa.append(element('animate', {
          ...petla, attributeName: 'opacity', calcMode: 'discrete', keyTimes: chwile.join(';'),
          values: chwile.map((_, j) => Number(j % fazy.length === i)).join(';'),
        }));
      }
      svg.append(grupa);
    }
    return svg;
  }
  globalThis.BM_ODDECH_ANIMACJE = { ids: Object.freeze(ids), opis, ilustracja };
})();
