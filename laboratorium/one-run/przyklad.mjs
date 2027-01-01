import { trasaProbna, sciezka } from '../../one/mapy/trasy-probne.mjs'
import { doFit } from '../../one/swiat-przebieg.mjs'
import { writeFileSync } from 'node:fs'
const ksztalt = sciezka([
  [0, 0],
  [90, 200],
  [550, 400],
  [700, 810],
  [1300, 910],
  [1290, 430],
  [1450, 220],
  [1670, 275],
  [1790, -100],
  [1580, -315],
  [740, -100],
  [510, -195],
  [180, -130],
])
const b = trasaProbna(
  [
    { s: 610, v: 2.79 },
    { s: 410, v: 3.34 },
    { s: 603, v: (4859 - 610 * 2.79 - 410 * 3.34) / 603 },
  ],
  { ksztalt, szumTempa: 0, utc: Date.UTC(2026, 11, 31, 9), gora: (d) => 120 + 18 * Math.sin(d / 321) },
)
writeFileSync(new URL('Poranek.fit', import.meta.url), new Uint8Array(doFit(b)))
