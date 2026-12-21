import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {definicje} from './reguly.mjs'

// Metadane ścieżek z lokalnego spisu biegamy-assets c25861e. Bez odczytu
// prywatnych grafik i bez żądania sieciowego. Stan magazynu online nieznany.
const brak=new Set(['gadula','pionier_biegamy'])
const linie=readFileSync(new URL('../../zawodnik.html',import.meta.url),'utf8').replaceAll('\r','').split('\n')
export function manifest(){
  return definicje.map(b=>{
    const plik=b.plik
    const sha256=plik?createHash('sha256').update(readFileSync(new URL('../../'+plik,import.meta.url))).digest('hex'):null
    return {id:b.id,nazwa:b.name,kategoria:b.cat,opis:b.desc,regula:b.regula,
      wywolanie:b.linia&&b.regula!=='brak'&&b.regula!=='baza'?{wiersz:b.linia,kod:linie[b.linia-1].trim()}:null,
      zrodlo:b.src,plik,sha256,
      stan:b.lokalna?'katalog':plik?'miniatura BiegaMy':brak.has(b.id)?'brak w obu spisach':'wyłącznie spis archiwalny',
      wSpisieAssetsC25861e:b.lokalna?null:!brak.has(b.id),
      magazynOnline:'nie weryfikowano',licencja:'brak potwierdzonej odrębnej licencji'}
  })
}
