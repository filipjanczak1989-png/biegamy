// Składa jeden plik dla One: przyjęte rozpoznanie.mjs bez zmian w regułach, a po nim dokładka v8. One nie dostaje nowego pliku ani importu.
//   node propozycja-8/zloz.mjs <one/czeslaw/rozpoznanie.mjs> > nowy-plik
// BM_ROZPOZNANIE=bez wyłącza wszystko jak dotąd, BM_ROZPOZNANIE=7 zostawia same przyjęte reguły.
import {readFileSync} from 'node:fs'
const przyjete=readFileSync(process.argv[2],'utf8'),v8=readFileSync(new URL('../propozycja-alarmy/rozpoznanie-8.mjs',import.meta.url),'utf8')
const KONIEC=/^export const \{dodatkowy,zwykle,popraw\}=(.*)$/m
if((przyjete.match(/^export /gm)??[]).length!==1||!KONIEC.test(przyjete))throw Error('inny plik niż oczekiwany')
const cialo=v8.replace(/^import .*\n/m,'').replace(/^export \{naCyfry as liczby\}\n/m,'').replace(/^export const \{bezBrakow\}=przyjete\n?/m,'').replace(/^export /gm,'')
if(/^(?:import|export) /m.test(cialo))throw Error('został import albo eksport')
process.stdout.write(przyjete.replace(KONIEC,(_,x)=>'const przyjete='+x).trimEnd()+`\n\n// ── Dokładka Wiesława VIII (Cloud III). BM_ROZPOZNANIE=7 zostawia same reguły powyżej. ──\nconst v8=(()=>{\n${cialo.trimEnd()}\nreturn {dodatkowy,zwykle,popraw}\n})()\nexport const {dodatkowy,zwykle,popraw}=BEZ||globalThis.process?.env?.BM_ROZPOZNANIE==='7'?przyjete:v8\n`)
