import {readFileSync} from 'node:fs'
import {klub} from '../klub.mjs'

// Nazwy wszystkich poleceń, które zna serwer One: z obsługi żądań, ze zdolności ról i z modułów podpiętych całym obiektem.
// Korzystają z tego próby, które pytają każdym poleceniem albo wymagają decyzji o każdym. Nowe polecenie wchodzi do nich samo.
export function poleceniaSerwera(role){
  const plik=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),slowa=t=>[...t.matchAll(/'([a-zA-Z]+)'/g)].map(m=>m[1])
  const s=plik('serwer.mjs'),obsluga=s.slice(s.indexOf('let wynik\n'),s.lastIndexOf('res.end(JSON.stringify(')),p=plik('platforma.mjs')
  const zdolnosci=[...p.slice(p.indexOf('const zdolnosci={'),p.indexOf('const historiaCelu')).matchAll(/(\w+):\[([^\]]+)\]/g)].filter(([,rola])=>!role||role.includes(rola))
  const nazwy=[...obsluga.matchAll(/typ==='([a-zA-Z]+)'/g)].map(m=>m[1])
  nazwy.push(...[...obsluga.matchAll(/\[([^\]]+)\]\.includes\(typ\)/g)].flatMap(m=>slowa(m[1])),...zdolnosci.flatMap(([,,lista])=>slowa(lista)))
  const uslugi=klub()
  try{
    for(const [,skad] of obsluga.matchAll(/hasOwn\(([^,()]+),typ\)/g)){
      const modul=uslugi[/^uslugi\.(\w+)$/.exec(skad)?.[1]]
      if(!modul)throw Error('Polecenia podpięte w nieznany sposób: '+skad)
      nazwy.push(...Object.keys(modul))
    }
  }finally{uslugi.zamknij()}
  return [...new Set(nazwy)]
}
