import {copyFileSync,constants,existsSync,mkdirSync,readFileSync} from 'node:fs'
import {join,dirname} from 'node:path'

// Nowa kopia zawiera tylko jawnie przypięte pliki. Nigdy nie zastępuj pliku odbiorcy.
export function kopiujZaleznosci(zrodlo,cel){
  const wersje=JSON.parse(readFileSync(join(cel,'one','wersje.json')))
  const pliki=Object.keys(wersje).filter(p=>/^(next-lokalny|world\/node_modules)\//.test(p))
  pliki.push('world/node_modules/three/package.json','world/node_modules/three/LICENSE')
  for(const plik of pliki){
    if(plik.split('/').some(s=>!/^[-a-z0-9_][a-z0-9._-]*$/i.test(s)))throw Error('Sprawdź ścieżkę zasobu.')
    const doPliku=join(cel,'one',plik)
    // Ponowienie po przerwanym kopiowaniu: gotowy plik zostaje, a jego treść i tak sprawdza manifest wydania.
    if(existsSync(doPliku)&&readFileSync(doPliku).equals(readFileSync(join(zrodlo,'one',plik))))continue
    mkdirSync(dirname(doPliku),{recursive:true})
    copyFileSync(join(zrodlo,'one',plik),doPliku,constants.COPYFILE_EXCL)
  }
}
