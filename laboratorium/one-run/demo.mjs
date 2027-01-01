import { jeden } from '../../one/jeden.mjs'
import { doFit, doTcx, doGpx } from '../../one/swiat-przebieg.mjs'
import { trasaProbna, sciezka } from '../../one/mapy/trasy-probne.mjs'
const $ = (s) => document.querySelector(s)
const run = jeden($('#run'))
const labels = [
  'Bieg z pomiarami',
  'Bez tętna',
  'Bez kadencji',
  'Bieżnia mechaniczna',
  'Wpis ręczny',
  'Bez GPS',
  'Utrata GPS',
  'Różne dystanse',
  'Dwa zegarki',
  'Pierwszy trening',
  'Maraton',
  'Ultra',
  'Przerwany odczyt',
  'Powtórzony import',
  'Bez zapisu położenia',
]
const sample = $('#sample')
labels.forEach((v, i) => sample.add(new Option(v, i + 1)))
function file(n, second = false) {
  const long = n === 11 || n === 12
  const duration = n === 10 ? 480 : n === 11 ? 14400 : n === 12 ? 24000 : 1800
  const shape = sciezka([
    [0, 0],
    [180, 140],
    [400, 225],
    [550, 500],
    [860, 550],
    [1020, 870],
    [1590, 940],
    [1580, 680],
    [1940, 480],
    [1860, 280],
    [1360, 350],
    [1100, 150],
    [970, -130],
    [720, -380],
    [580, -250],
    [390, -280],
    [300, -180],
    [220, -120],
    [125, -165],
  ])
  const options = {
    ksztalt: shape,
    utc: Date.UTC(2026, 11, 31, 8),
    gps: ![4, 6].includes(n),
    tetno: n !== 2,
    kadencja: n !== 3,
    gora: (d) => 120 + 8 * Math.sin(d / 450) + 3 * Math.cos(d / 180),
    szumTempa: long ? 0 : 0.03,
  }
  const steps =
    long || n === 10
      ? [{ s: duration, v: n === 10 ? 1.7 : n === 11 ? 42195 / duration : 2.5 }]
      : [
          { s: 600, v: 2.7, vDo: 3.1 },
          { s: 30, stop: true },
          { s: 350, v: 3.3, bezGps: n === 7 },
          { s: 450, v: 3.55 },
          { s: 370, v: 2.95, vDo: 2.5 },
        ]
  const t = trasaProbna(steps, options)
  if (n === 8 || second) for (const x of t.probki) x.d *= second ? 1.02 : 1.45
  const bytes =
    n === 6 ? doTcx(t) : n === 10 ? doGpx(t) : doFit([{ ...t, sport: 1, podsport: n === 4 ? 1 : 0 }])
  return new File(
    [new Uint8Array(bytes)],
    (second ? 'Zegarek B' : n === 9 ? 'Zegarek A' : labels[n - 1]) +
      '.' +
      (n === 6 ? 'tcx' : n === 10 ? 'gpx' : 'fit'),
  )
}
sample.onchange = async () => {
  const n = +sample.value
  $('#other').hidden = n !== 9
  if (!n) return run.clear()
  if (n === 5) return run.manual()
  run.clear()
  const f = file(n)
  const op = run.open(
    f,
    n === 4 ? 'Bieżnia mechaniczna' : n === 15 ? 'Bieg · lokalizacja tylko w podglądzie' : '',
  )
  if (n === 13) $('#run .jr-state button').click()
  await op
  if (n === 14) await run.open(f)
}
$('#other').onclick = async () => {
  const first = $('.jr-intro .jr-stats strong')?.textContent
  if (!first || !$('.jr-name')?.textContent.startsWith('Zegarek A')) return
  await run.open(file(9, true), 'Bieg · zegarek B')
  $('.jr-quality').textContent =
    'Dwa pomiary tego samego treningu. Zegarek A · ' +
    first +
    '. Zegarek B · ' +
    $('.jr-intro .jr-stats strong').textContent +
    '. Nie sumuj wyników. Wybór źródła należy do Ciebie w dzienniku.'
  $('#other').hidden = true
}
$('#layout').onchange = (e) => run.layout(e.target.value)
$('#theme').onclick = () => {
  const l = document.documentElement.classList.toggle('light')
  window.dispatchEvent(new Event('jr-theme'))
  $('#theme').textContent = l ? 'Ciemny motyw' : 'Jasny motyw'
}
