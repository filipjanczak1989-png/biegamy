import {join} from 'node:path'
import {readFileSync,lstatSync} from 'node:fs'

// Janusz 0.1. Do przeglądarki trafiają wyłącznie liczniki, nigdy tekst ekranu ani zapytania.
export function raportJanusza(profil,sha){
  if(typeof sha!=='string'||!/^[a-f0-9]{40}$/.test(sha))return {stan:'błędny SHA'}
  const plik=join(profil,'BiegaMy-Delivery','janusz',sha,'trace.json')
  try{
    const stat=lstatSync(plik)
    if(!stat.isFile()||stat.size>2_000_000)return {stan:'nieprawidłowy plik'}
    const r=JSON.parse(readFileSync(plik,'utf8'))
    if(r.sha!==sha)return {stan:'inne wydanie'}
    if(!Number.isFinite(r.finish)||!Number.isFinite(r.start)||r.start<=0||r.finish<r.start||r.finish*1000>Date.now()+60000||
       !Array.isArray(r.issues)||!Array.isArray(r.render)||!r.render.length||
       !r.issues.every(x=>Array.isArray(x)&&/^P[0-5]$/.test(x[0])))return {stan:'niepełny raport'}
    const ile=p=>r.issues.filter(([k])=>k===p).length
    return {stan:'odczyt',czas:r.finish*1000,ile:r.issues.length,p0:ile('P0'),p1:ile('P1')}
  }catch(e){return {stan:e.code==='ENOENT'?'brak dla tej wersji':'błąd odczytu'}}
}
