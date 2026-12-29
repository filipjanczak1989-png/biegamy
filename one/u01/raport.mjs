// Zapisuje tabelę egzaminu: ETAP=before albo ETAP=after. Uruchamiane jako test, bo serwer próbny potrzebuje sterowanego zegara.
import test from 'node:test'
import {writeFileSync,mkdirSync} from 'node:fs'
import {obliczenia,serwer} from './egzamin.mjs'
test('tabela U-01',async t=>{
  const l=[...obliczenia(),...await serwer(t)],plik=new URL('./wyniki/'+(process.env.ETAP??'after')+'.json',import.meta.url)
  mkdirSync(new URL('./wyniki/',import.meta.url),{recursive:true})
  writeFileSync(plik,JSON.stringify(l,null,1)+'\n')
  const przyp=new Set(l.map(w=>w.nr)),zle=new Set(l.filter(w=>!w.zgodne).map(w=>w.nr))
  console.log('wierszy '+l.length+', zgodnych '+l.filter(w=>w.zgodne).length+', przypadków '+przyp.size+', przypadków z niezgodnością '+zle.size)
})
