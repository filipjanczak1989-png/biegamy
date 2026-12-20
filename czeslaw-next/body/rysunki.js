// Kopia do pracy offline z 7c0aade8 js/cwiczenia-animacje.mjs
// Oryginalne sylwetki w rzucie bocznym lub ukośnym. Oś Y rośnie w dół.
// Klatka zawiera biodro, bark i pary punktów od kolana do stopy oraz od łokcia do dłoni.
(() => {
  'use strict';
  const ns = 'http://www.w3.org/2000/svg';
  const klatka = (h, b, noga, reka, tyl = noga, druga = reka, nos = null) =>
    ({ h, b, noga, reka, tyl, druga, nos });
  const petla = (opis, czas, a, b, c) => ({
    opis, czas, pozy: c ? [a, b, c, c, b, a] : [a, b, b, a], cel: c ? 2 : 1,
  });
  const stoj = klatka([150, 114], [150, 59], [150, 157, 150, 199, 171, 203], [153, 89, 161, 116],
    [137, 157, 137, 199, 158, 203], [141, 89, 144, 116]);
  const krok = klatka([150, 126], [150, 71], [182, 152, 208, 199, 229, 203], [123, 92, 149, 116],
    [121, 159, 92, 188, 106, 203], [177, 92, 155, 116]);
  const wypad = klatka([156, 151], [156, 96], [205, 154, 208, 199, 229, 203], [130, 120, 155, 139],
    [140, 193, 91, 187, 106, 203], [185, 120, 159, 139]);
  const oparcie = [115, 199, 146, 202];
  const stopy = [184, 155, 207, 199, 228, 203];
  const lezy = klatka([144, 191], [84, 191], stopy, oparcie);
  const most = klatka([136, 169], [84, 191], [182, 152, 207, 199, 228, 203], oparcie);
  const gora = [91, 148, 91, 114];
  const zgieta = [150, 145, 197, 145, 201, 130];
  const polowa = [184, 158, 232, 165, 240, 150];
  const skos = [64, 158, 39, 130];
  const robak = klatka([150, 191], [91, 191], zgieta, gora, [139, 138, 187, 138, 191, 123], [83, 148, 83, 114]);
  const podpora = [96, 199, 61, 200];
  const deska = klatka([156, 161], [96, 149], [207, 172, 256, 181, 244, 202], podpora);
  const bok = klatka([156, 161], [96, 149], [207, 172, 256, 192, 237, 202], podpora,
    [209, 168, 258, 186, 239, 196], [96, 107, 96, 65]);
  const siad = klatka([161, 190], [160, 125], [194, 150, 210, 197, 223, 202],
    [200, 145, 161, 157], [124, 150, 110, 197, 97, 202], [120, 145, 161, 157], [0, 0]);

  // Podczas pompki łokieć idzie za bark, a dłoń zostaje w punkcie podparcia.
  function pompka(kolana, diament, dol) {
    const x = diament ? 114 : 96;
    const stopa = kolana ? [203, 198, 244, 174, 255, 158] : [209, dol ? 181 : 158, 256, 182, 244, 202];
    const biodro = kolana ? [154, dol ? 183 : 158] : [156, dol ? 175 : 138];
    const bark = [dol ? 88 : 96, dol ? 170 : 111];
    const dlon = [dol ? (diament ? 133 : 132) : x + 5, dol ? (diament ? 160 : 178) : 154, x, 201];
    return klatka(biodro, bark, stopa, dlon, stopa,
      [dlon[0] - 8, dlon[1] - 5, x - (diament ? 5 : 20), 197]);
  }

  const ruchy = {
    przysiad: petla('Cofnij biodra i wróć do stania.', 3.6, stoj,
      klatka([134, 127], [153, 75], [169, 156, 150, 199, 171, 203], [177, 91, 207, 99],
        [156, 156, 137, 199, 158, 203], [173, 86, 201, 93]),
      klatka([116, 159], [145, 112], [163, 159, 150, 199, 171, 203], [176, 111, 207, 109],
        [150, 159, 137, 199, 158, 203], [172, 103, 202, 101])),
    wykrok: petla('Zrób krok i ugnij oba kolana.', 4, stoj, krok, wypad),
    wykrokRotacja: petla('Oprzyj dłoń przy stopie. Otwórz klatkę.', 5,
      klatka([145, 149], [184, 109], [205, 154, 208, 199, 229, 203], [183, 153, 182, 201],
        [106, 175, 62, 187, 77, 203], [194, 149, 197, 197]),
      klatka([145, 149], [184, 109], [205, 154, 208, 199, 229, 203], [183, 153, 182, 201],
        [106, 175, 62, 187, 77, 203], [224, 118, 263, 119]),
      klatka([145, 149], [184, 109], [205, 154, 208, 199, 229, 203], [183, 153, 182, 201],
        [106, 175, 62, 187, 77, 203], [182, 68, 179, 25])),
    mostek: petla('Unieś biodra i powoli je opuść.', 3.6, lezy, most),
    mostekJednonoz: petla('Unieś biodra z jedną nogą w górze.', 4,
      { ...lezy, tyl: [150, 143, 156, 95, 173, 92] }, { ...most, tyl: [140, 114, 146, 66, 163, 63] }),
    plank: { opis: 'Oprzyj się na przedramionach. Utrzymaj linię.', czas: 6, cel: 1,
      pozy: [{ ...deska, h: [155, 174], noga: [206, 198, 256, 182, 244, 202], tyl: [206, 198, 256, 182, 244, 202] },
        deska, deska, deska, deska, deska] },
    plankBok: { opis: 'Unieś biodra. Wyciągnij ramię w górę.', czas: 6, cel: 1,
      pozy: [{ ...bok, h: [154, 192], druga: [133, 129, 165, 104] }, bok, bok, bok, bok, bok] },
    deadBug: { opis: 'Opuszczaj przeciwną rękę i nogę.', czas: 6, cel: 2,
      pozy: [robak, { ...robak, druga: skos, noga: polowa }, { ...robak, druga: [56, 166, 22, 152], noga: [196, 180, 243, 169, 249, 154] },
        { ...robak, druga: skos, noga: polowa }, robak, { ...robak, reka: skos, tyl: polowa }, { ...robak, reka: [56, 166, 22, 152], tyl: [196, 180, 243, 169, 249, 154] }, { ...robak, reka: skos, tyl: polowa }] },
    jaskolka: petla('Pochyl tułów i wyprostuj nogę w tył.', 5, stoj,
      klatka([150, 114], [190, 75], stoj.noga, [223, 82, 253, 89], [119, 144, 89, 174, 99, 189]),
      klatka([150, 114], [205, 114], stoj.noga, [232, 133, 264, 133], [107, 114, 65, 114, 61, 130])),
    wspiecia: petla('Unieś pięty. Palce zostają na ziemi.', 3, stoj,
      klatka([157, 101], [157, 46], [157, 144, 157, 186, 171, 203], [160, 76, 168, 103],
        [144, 144, 144, 186, 158, 203], [148, 76, 151, 103])),
    pompki: petla('Opuść klatkę i wypchnij się.', 3.4, pompka(false, false, false), pompka(false, false, true)),
    pompkiKolana: petla('Kolana pozostają na podłożu.', 3.4, pompka(true, false, false), pompka(true, false, true)),
    superman: petla('Unieś jednocześnie ręce, klatkę i nogi.', 4,
      klatka([165, 190], [105, 190], [214, 193, 264, 196, 281, 198], [69, 202, 33, 202]),
      klatka([165, 190], [108, 168], [211, 171, 258, 152, 275, 145], [68, 166, 33, 155])),
    pompkiDiament: petla('Zbliż dłonie pod klatką w kształt rombu.', 3.4,
      pompka(false, true, false), pompka(false, true, true)),
    brzuszki: petla('Usiądź w stronę kolan i opuść tułów.', 4,
      { ...lezy, reka: [116, 171, 148, 158], druga: [115, 174, 145, 161] },
      klatka([144, 191], [104, 146], stopy, [136, 136, 170, 132]),
      klatka([144, 191], [153, 132], stopy, [184, 127, 218, 125])),
    russianTwist: { opis: 'Prowadź złączone dłonie na zmianę w obie strony.', czas: 4.8, cel: 1,
      pozy: [siad, { ...siad, b: [146, 129], reka: [112, 145, 85, 176], druga: [123, 162, 85, 176], nos: [-8, 2] },
        siad, { ...siad, b: [174, 129], reka: [208, 145, 235, 176], druga: [197, 162, 235, 176], nos: [8, 2] }] },
  };

  // Ścieżki mają stałą liczbę wierzchołków. Przeglądarka interpoluje je w SVG.
  function warstwy({ h, b, noga, reka, tyl, druga, nos }, naBrzuchu) {
    const kreski = [];
    function linia(kolor, grubosc, ...punkty) {
      kreski.push([kolor, grubosc, 'M' + punkty.map((p) => p.map(Math.round).join(' ')).join(' L')]);
    }
    const skora = '#ffd2aa';
    const koszulka = '#e8561e';
    const jasny = '#faf4e9';
    const spodnie = '#7181ac';
    const srodek = (p, q, t) => p.map((x, i) => x + (q[i] - x) * t);
    const dlugosc = Math.hypot(b[0] - h[0], b[1] - h[1]);
    const glowa = srodek(b, h, -26 / dlugosc);
    // W leżeniu głowa spoczywa nad linią maty, nawet gdy biodra się unoszą.
    glowa[1] = Math.min(194, glowa[1]);
    const twarz = nos || [9 * Math.sign(b[0] - h[0] || 1), 2];
    const oko = glowa.map((x, i) => x + twarz[i]);
    function nogi(p, cien) {
      const kolano = p.slice(0, 2);
      const kostka = p.slice(2, 4);
      linia(cien ? '#4c587b' : spodnie, 14, h, kolano, kostka);
      linia(cien ? '#30374e' : '#414f73', 20, h, srodek(h, kolano, 0.64));
      linia(cien ? '#a59f96' : jasny, 10, kostka, p.slice(4));
    }
    function rece(p, cien) {
      const lokiec = p.slice(0, 2);
      const dlon = p.slice(2);
      linia(cien ? '#bd805e' : skora, 11, b, lokiec, dlon);
      linia(cien ? '#ad3712' : '#ff793e', 16, b, srodek(b, lokiec, 0.43));
      linia(cien ? '#8a331c' : koszulka, 12, srodek(lokiec, dlon, 0.79), srodek(lokiec, dlon, 0.87));
    }
    nogi(tyl, true);
    rece(druga, true);
    linia(skora, 13, b, glowa);
    linia(koszulka, 28, h, b);
    linia('#ff8146', 31, srodek(b, h, 0.27), b);
    linia('#344060', 28, h, srodek(h, b, 0.08));
    nogi(noga, false);
    if (naBrzuchu) rece(reka, false);
    linia(skora, 25, glowa, glowa);
    linia('#523e49', 10, [glowa[0] - 7, glowa[1] - 8], [glowa[0] + 6, glowa[1] - 9]);
    linia('#191820', 3, oko, oko);
    if (!naBrzuchu) rece(reka, false);
    return kreski;
  }

  function element(dokument, tag, atrybuty) {
    const el = dokument.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(atrybuty)) el.setAttribute(k, v);
    return el;
  }

  function ilustracja(id, { dokument = document, ruch = !matchMedia('(prefers-reduced-motion: reduce)').matches } = {}) {
    if (!Object.hasOwn(ruchy, id)) throw new RangeError('Nieznane ćwiczenie.');
    const { opis, pozy, czas, cel } = ruchy[id];
    const nazwa = globalThis.BM_CWICZENIA_NAZWY.cwiczenia[id];
    const svg = element(dokument, 'svg', {
      xmlns: ns, viewBox: '0 0 320 230', role: 'img', 'aria-label': nazwa + '. ' + opis,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none',
    });
    const tytul = element(dokument, 'title', {});
    tytul.textContent = nazwa;
    svg.append(tytul);
    svg.append(element(dokument, 'path', { d: 'M26 209 L294 209', stroke: '#424259', 'stroke-width': 2 }));
    svg.append(element(dokument, 'ellipse', { cx: 160, cy: 210, rx: 78, ry: 5, fill: '#07070a' }));
    if (id === 'pompkiDiament') {
      // Widok z góry uzupełnia profil, w którym dłonie zasłaniają się wzajemnie.
      svg.append(element(dokument, 'path', {
        d: 'M237 66 L248 48 L261 65 L248 76 L237 66',
        stroke: '#ff8248', 'stroke-width': 5,
      }));
    }
    const klatki = [...pozy, pozy[0]].map((p) => warstwy(p, id === 'superman'));
    const czasy = klatki.map((_, i) => i / pozy.length).join(';');
    const krzywe = pozy.map(() => '0.38 0 0.62 1').join(';');
    for (const [i, [stroke, grubosc, d]] of klatki[cel].entries()) {
      const sciezka = element(dokument, 'path', { stroke, 'stroke-width': grubosc, d });
      const dane = klatki.map((k) => k[i][2]);
      if (ruch && dane.some((stan) => stan !== d)) {
        sciezka.append(element(dokument, 'animate', {
          attributeName: 'd', values: dane.join(';'), keyTimes: czasy, keySplines: krzywe,
          dur: czas + 's', repeatCount: 'indefinite', calcMode: 'spline',
        }));
      }
      svg.append(sciezka);
    }
    return svg;
  }
  globalThis.BM_CWICZENIA_ANIMACJE = {
    ilustracja, opisy: Object.fromEntries(Object.entries(ruchy).map(([id, r]) => [id, r.opis])),
  };
})();
