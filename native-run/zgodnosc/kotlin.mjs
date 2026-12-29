// Silnik w Kotlinie wołany z Node: wiele dzienników jednym uruchomieniem, wynik w kształcie wzorca {stan, komunikaty, szczegoly}.
import {spawnSync} from 'node:child_process'
import {wiersz} from '../kontrakt/zdarzenia.mjs'
const BAZA={sesja:'00000000-0000-4000-8000-0000000000aa'},START={wlasciciel:'syntetyczny',uruchomienie:'u1',rodzaj:'Bieg',aplikacja:'zgodnosc'}
// Generatory wzorca pomijają pola, których matematyka nie czyta. Dziennik v1 ich wymaga.
export const pelne=zd=>zd.map(e=>({...BAZA,...(e.typ==='start'?START:{}),...e}))
// Dziennik v1 nie zna zdarzenia czujnika ani numeru dostarczonego drugi raz: odrzuca je czytnik, zanim zobaczy je silnik.
export const wV1=zd=>zd.every((e,i)=>e.nr===i+1&&e.typ!=='czujnik')
export function kotlin([polecenie,...arg],dzienniki){
  const wynik=[]
  for(let i=0;i<dzienniki.length;){
    const paczka=[];let bajtow=0
    while(i<dzienniki.length&&bajtow<1.5e8){const t=pelne(dzienniki[i++]).map(wiersz).join('');bajtow+=t.length;paczka.push(t)}
    const r=spawnSync(polecenie,[...arg,'strumien'],{input:paczka.join('\n'),encoding:'utf8',maxBuffer:1<<30})
    const l=(r.stdout??'').split('\n').filter(Boolean)
    if(r.status!==0||l.length!==paczka.length)throw Error('Silnik oddał '+l.length+' wyników z '+paczka.length+', kod '+r.status+'. '+(r.stderr??'').slice(0,500))
    wynik.push(...l.map(x=>JSON.parse(x)))
  }
  return wynik
}
