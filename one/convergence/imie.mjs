// Nowe imię trenera w całym One. Polecenie da się powtórzyć na nowszym kodzie: zamienia tylko to, co znowu ma dawne imię.
//   node one/convergence/imie.mjs             pokazuje, gdzie dawne imię jeszcze stoi (kod 1, gdy gdziekolwiek)
//   node one/convergence/imie.mjs --zapisz    zamienia i przelicza sumy przypiętych plików World
// Nazwy techniczne bez polskich znaków (katalog, polecenia, tabele, adresy, klucze modułów) zostają: czeslaw/JEDEN-WIESLAW.md, część 3.
import {IMIE} from '../czeslaw/tozsamosc.mjs'
import {readdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'

const TU=fileURLToPath(new URL('../',import.meta.url))
export const DAWNE=/Czesław|CZESŁAW|czesław/
export const zamien=t=>t.replaceAll('Czesław',IMIE).replaceAll('CZESŁAW',IMIE.toUpperCase()).replaceAll('czesław',IMIE.toLowerCase())
const historia='raport z dnia, w którym trener miał dawne imię'
// Każdy wyjątek ma powód. Plik, w którym dawnego imienia już nie ma, nie może tu zostać (one/imie.test.mjs).
export const WYJATKI=Object.freeze({
  'convergence/imie.mjs':'samo polecenie','imie.test.mjs':'próba tego polecenia','koordynacja/ZASADY.md':'nazwa zasady nadana przez Dyrektora','czeslaw/JEDEN-WIESLAW.md':'opis zmiany imienia','dokumenty/PRZEKAZANIE-ATHLETE-COACH.md':'opis testów, które szukały dawnego imienia',
  ...Object.fromEntries(['convergence/RC3.md','convergence/ODBIOR-RC3.md','convergence/GRAND-CONVERGENCE.md','convergence/ODBIOR-PRYWATNOSC.md','WEEKEND_REPORT.md','POROWNANIE_IX.md','POROWNANIE_XII.md',
    'INTEGRATION_MAP.md','FEATURE_PARITY.md','FEATURE_INVENTORY.md','VOICE_LAB.md','MACIERZ.md','INNOWACJE.md','DECISIONS.md','BIEGAMY_MASTER_REQUIREMENTS.md','dokumenty/OPERATION-ONE.md'].map(f=>[f,historia]))
})
const TEKST=/\.(m?js|cjs|html|css|json|md|py|txt|sh|ps1|webmanifest|svg)$/
// Składniki przypięte z historii (next-lokalny) nie są zmieniane na dysku. Imię podmienia serwer przy wydawaniu (skladniki.mjs).
export function pliki(katalog=TU){
  return readdirSync(katalog,{recursive:true,withFileTypes:true}).filter(w=>w.isFile()&&TEKST.test(w.name)).map(w=>join(w.parentPath,w.name).slice(katalog.length).replaceAll('\\','/').replace(/^\//,''))
    .filter(f=>!/(^|\/)(node_modules|next-lokalny|\.cache|__pycache__)\//.test(f)).sort()
}
export const zDawnym=(katalog=TU)=>pliki(katalog).filter(f=>DAWNE.test(readFileSync(join(katalog,f),'utf8')))
export const doZmiany=(katalog=TU)=>zDawnym(katalog).filter(f=>!Object.hasOwn(WYJATKI,f))
export function zapisz(katalog=TU){
  const zmienione=doZmiany(katalog)
  for(const f of zmienione)writeFileSync(join(katalog,f),zamien(readFileSync(join(katalog,f),'utf8')))
  const p=join(katalog,'wersje.json'),wersje=JSON.parse(readFileSync(p,'utf8'))
  let sumy=readFileSync(p,'utf8')
  for(const f of zmienione){
    const klucz=[f,'one/'+f].find(k=>Object.hasOwn(wersje,k))
    if(klucz)sumy=sumy.replace(wersje[klucz],createHash('sha256').update(readFileSync(join(katalog,f),'utf8').replaceAll('\r','')).digest('hex'))
  }
  writeFileSync(p,sumy)
  return zmienione
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const l=process.argv.includes('--zapisz')?zapisz():doZmiany()
  for(const f of l)console.log(f)
  console.log(process.argv.includes('--zapisz')?'Zmieniono plików: '+l.length:l.length?'Dawne imię stoi jeszcze w plikach: '+l.length:'Dawnego imienia nie ma nigdzie poza wyjątkami.')
  if(l.length&&!process.argv.includes('--zapisz'))process.exitCode=1
}
