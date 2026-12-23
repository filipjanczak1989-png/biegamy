import {dane} from './dane.mjs'
export function grupa(n){
  const d=structuredClone(dane)
  const osoby=d.organizacje[0].osoby
  for(let i=3;i<=n;i++){
    osoby.push({...structuredClone(osoby[1]),id:'test'+i,nazwa:'Zawodnik '+String(i).padStart(2,'0')})
  }
  return d
}
