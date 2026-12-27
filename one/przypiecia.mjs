import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

export const wersje=Object.freeze(JSON.parse(readFileSync(new URL('wersje.json',import.meta.url))))
export const produkcja=Object.freeze([
  'css/styl-biegamy.css','js/odznaki-katalog.js','kalendarz.html','logo_transparent.png','one/czeslaw/lokalne.mjs','one/studio/fitness.mjs','one/studio/dekodery.mjs',
  'supabase/functions/_shared/domknij-plan.mjs','supabase/functions/_shared/reguly-treningow.mjs','zawodnik.html'
])
const czytaj=f=>readFileSync(new URL('../'+f,import.meta.url))
const skrot=(f,b)=>createHash('sha256').update(f.endsWith('.png')?b:b.toString().replaceAll('\r','')).digest('hex')
export function kontrola(sumy=wersje,odczyt=czytaj){
  const bledy=[]
  for(const plik of produkcja){
    let nowa=null
    try{nowa=skrot(plik,odczyt(plik))}catch{/* brak pliku także blokuje kwalifikację */}
    if(!nowa||nowa!==sumy[plik])bledy.push({plik,stara:sumy[plik]??null,nowa})
  }
  return bledy
}
export function poPrzegladzie(sumy,odczyt,{plik,stara,nowa,decyzja}){
  const blad=kontrola(sumy,odczyt).find(w=>w.plik===plik)
  if(decyzja!=='sprawdzono-reguly'||!blad||!blad.stara||!blad.nowa||blad.nowa!==nowa||blad.stara!==stara)
    throw Error('Sprawdź wpływ zmiany oraz obie sumy dla pliku '+plik)
  return {...sumy,[plik]:nowa}
}
if(import.meta.main){
  const [decyzja,plik,stara,nowa,...reszta]=process.argv.slice(2)
  if(decyzja){
    if(reszta.length)throw Error('Sprawdzaj jeden plik naraz.')
    // Wyłącznie propozycja. Nie zapisuj ani nie wykonuj zmienionych plików.
    const wynik=poPrzegladzie(wersje,czytaj,{plik,stara,nowa,decyzja})
    console.log(JSON.stringify({[plik]:wynik[plik]}))
  }else{
    const bledy=kontrola()
    for(const blad of bledy)console.error('Wymagany przegląd reguł',JSON.stringify(blad))
    if(bledy.length)process.exitCode=1
    else console.log('Zgodne przypięcia produkcji',produkcja.length)
  }
}
