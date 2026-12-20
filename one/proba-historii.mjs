// Wyłącznie baza w pamięci na potrzeby testu Chrome. Brak kont i usług zewnętrznych.
import {platforma} from './platforma.mjs'
import {klub} from './klub.mjs'
import {dane} from './dane.mjs'
import assert from 'node:assert/strict'

export async function archiwumDoProby(){
  const k=klub()
  try{
    let czas=Date.parse('2024-01-02T12:00Z')
    const p=platforma(dane,()=>czas)
    for(let i=0;i<31;i++){
      const s=p.otworz('b2','bm','zawodnik')
      const {tydzien,wersja}=p.wykonaj(s,'seria')
      for(let j=0;j<16;j++)p.wykonaj(s,'krok',{tydzien,dzien:1,plan:wersja,wersja:j})
      const r=await k.sesje(p,s,'zapisSerii',{tydzien,dzien:1,wersja},czas)
      assert.ok(r.nowy)
      p.zamknij(s)
      czas+=7*86400000
    }
    return k
  }catch(e){
    k.zamknij()
    throw e
  }
}
