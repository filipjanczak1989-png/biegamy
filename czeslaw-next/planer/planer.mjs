// Obwiednie ruchu do wstępnej przymiarki, w wielokrotnościach wzrostu.
// Szerokość obrazu, głębokość wzdłuż osi kamery, wysokość od podłogi.
// Ustawienie ukośne opisuje już obrócony prostokąt. Wymiary można zastąpić pomiarami.
const pozy = [
  ['przysiad', 'Bokiem', 0.78, 0.55, 1.03],
  ['przysiad', 'Przodem', 0.62, 0.78, 1.03],
  ['wykrok', 'Ukośnie', 1.05, 0.80, 1.03],
  ['deska', 'Bokiem', 1.15, 0.45, 0.48],
  ['plankBok', 'Klatką do kamery', 1.15, 0.50, 0.84],
  ['wspiecia', 'Przodem', 0.58, 0.42, 1.10],
  ['jaskolka', 'Przodem', 1.10, 0.66, 1.04],
  ['mostek', 'Bokiem', 1.03, 0.52, 0.56],
  ['birdDog', 'Ukośnie', 1.38, 0.95, 0.65],
  ['deadBug', 'Ukośnie', 1.38, 0.95, 0.76],
  ['pompki', 'Bokiem', 1.17, 0.52, 0.57],
  ['wspinaczka', 'Ukośnie', 1.16, 0.86, 0.60],
];

const dodatnia = (x) => Number.isFinite(x) && x > 0;
const wGore = (x) => Math.ceil(x * 100) / 100;
const polowa = (kat) => Math.tan(kat * Math.PI / 360);

export function obwiednie(wzrost, pomiary = {}) {
  if (!dodatnia(wzrost)) throw new RangeError('Sprawdź wzrost.');
  const wynik = pozy.map(([id, widok, x, z, y]) => {
    const klucz = id + '/' + widok;
    const rozmiar = pomiary[klucz] ?? [x * wzrost, z * wzrost, y * wzrost];
    if (!Array.isArray(rozmiar) || rozmiar.length !== 3 || !Array.from(rozmiar).every(dodatnia)) {
      throw new RangeError('Podaj trzy dodatnie wymiary w metrach.');
    }
    const [szerokosc, glebokosc, wysokosc] = rozmiar;
    return { id, widok, klucz, szerokosc, glebokosc, wysokosc };
  });
  for (const k of Object.keys(pomiary)) {
    if (!wynik.some((p) => p.klucz === k)) throw new RangeError('Nieznany widok pomiaru.');
  }
  return wynik;
}

// Model prostoliniowy, obiektyw wypoziomowany, uczestnik na osi optycznej.
// Kąty pełne w stopniach, długości w metrach. Obraz Vision ma 640 na 480 pikseli.
export function planuj({
  wzrost, poziom, pion, pomiary, zapas = 0.15, wysokoscTV = 0.72,
  odstep = 0.06, montaz = 'nad', kamera, klucz,
}) {
  if (![wzrost, wysokoscTV, poziom].every(dodatnia) || poziom >= 180 ||
      (pion !== undefined && (!dodatnia(pion) || pion >= 180)) ||
      ![odstep, zapas].every((x) => Number.isFinite(x) && x >= 0) ||
      !['nad', 'pod'].includes(montaz)) throw new RangeError('Sprawdź wymiary i kąty.');
  const tx = polowa(poziom);
  const ty = pion === undefined ? tx * 480 / 640 : polowa(pion);
  const wszystkie = obwiednie(wzrost, pomiary);
  const lista = klucz === undefined ? wszystkie : wszystkie.filter((p) => p.klucz === klucz);
  if (!lista.length) throw new RangeError('Nieznany widok.');
  // Najbliższa ściana bryły ogranicza widok. Zapas obejmuje również ruch do kamery.
  const pola = lista.map((p) => ({
    ...p,
    polowaX: p.szerokosc / 2 + zapas,
    polowaZ: p.glebokosc / 2 + zapas,
    gora: p.wysokosc + zapas,
  }));
  const najblizej = Math.max(...pola.map((p) => p.polowaZ));
  const sufit = Math.max(...pola.map((p) => p.gora + ty * p.polowaZ));
  // Minimum maksimum dwóch funkcji liniowych jest w ich przecięciu.
  // Dolny brzeg kadru ma sięgać o zapas poniżej podłogi.
  const optimum = (sufit - ty * najblizej - zapas) / 2;
  const minimum = montaz === 'nad' ? wysokoscTV + odstep : 0;
  const os = kamera ?? wGore(Math.max(optimum, minimum));
  if (!dodatnia(os) || os < minimum) throw new RangeError('Kamera za nisko dla wybranego montażu TV.');
  const dolTV = montaz === 'nad' ? os - minimum : os + odstep;
  const widoki = pola.map((p) => {
    const bok = p.polowaX / tx;
    const dol = (os + zapas) / ty;
    const gora = (p.gora - os) / ty;
    const odleglosc = wGore(p.polowaZ + Math.max(bok, dol, gora));
    return { ...p, odleglosc, ogranicza: bok >= Math.max(dol, gora) ? 'szerokość' : dol >= gora ? 'podłoga' : 'góra' };
  });
  const dystans = Math.max(...widoki.map((p) => p.odleglosc));
  if (!Number.isFinite(dystans)) throw new RangeError('Nie można wyznaczyć kadru.');
  const glebokosc = wGore(dystans + najblizej);
  const szerokosc = wGore(2 * Math.max(...pola.map((p) => p.polowaX)));
  return {
    os, dolTV, goraTV: dolTV + wysokoscTV, dystans, szerokosc, glebokosc, widoki,
    tx, ty, pion: 360 * Math.atan(ty) / Math.PI,
    // Na dalszej ścianie bryły, dla odcinków równoległych do matrycy.
    // Progi z poza.js. Skrót perspektywy może dalej uniemożliwić pomiar.
    tulowMin: 32 * glebokosc * 2 * ty / 480,
    podudzieMin: 12 * glebokosc * 2 * ty / 480,
  };
}
