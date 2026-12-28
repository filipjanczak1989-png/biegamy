import {readFileSync,statSync} from 'node:fs'
import {join} from 'node:path'

// Wyłącznie odczyt. Nawet zgodny raport nie nadaje uprawnień do instalacji.
export function opisRaportu(r,sha,teraz=Date.now()){
 const pelny=s=>typeof s==='string'&&/^[a-f0-9]{40}$/.test(s)
 if(!pelny(r?.sha)||!pelny(r.tool)||r.product?.sha!==r.sha||!['QUICK','DAILY','FULL','NIGHT','RELEASE'].includes(r.mode)||
 !['PASS','FAIL','FLAKY','BLOCK','NOT TESTED','INCOMPLETE','SKIPPED','CANCELLED','INFRA ERROR','NOT APPLICABLE'].includes(r.result)||
 !Number.isFinite(Date.parse(r.started))||Date.parse(r.started)>teraz)return 'Raport niekompletny lub niespójny'
 const kiedy=new Date(r.started).toLocaleString('pl-PL',{hour12:false})
 return (r.sha!==sha?'Inne wydanie · ':teraz-Date.parse(r.started)>86400000?'Historyczny · ':'')+r.mode+' · '+r.result+' · '+kiedy+' · One '+r.sha+' · narzędzie '+r.tool+' · odczyt informacyjny'
}
export function raport(profil,sha){
 try{
  const p=join(profil,'BiegaMy-Delivery','centrum-ii','doctor','report.json')
  if(statSync(p).size>2097152)return 'Raport przekracza limit podglądu'
  return opisRaportu(JSON.parse(readFileSync(p,'utf8')),sha)
 }catch(e){return e.code==='ENOENT'?'Brak raportu':'Nie można odczytać raportu'}
}

// Działa w kontekście strony. Bez usuwania danych i bez aktywowania oczekującej aktualizacji.
export async function zapas(){
 try{
  const r=await navigator.serviceWorker.getRegistration()
  if(!r?.active||r.waiting||r.installing||navigator.serviceWorker.controller!==r.active||
    r.active.scriptURL!==location.origin+'/one-sw.js')return false
  const kod=await (await fetch('/one-sw.js',{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6000)})).text()
  const m=/WYDANIE='([a-f0-9]{16})',PLIKI=(\{[^}]+\})/.exec(kod)
  if(!m)return false
  const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('')
  if((await hash(new TextEncoder().encode(m[2]))).slice(0,16)!==m[1])return false
  const nazwa='one-bez-internetu-'+m[1], pliki=Object.entries(JSON.parse(m[2]))
  if(!pliki.length||!(await caches.has(nazwa)))return false
  for(const [a,s] of pliki){
    const x=await caches.match(a,{cacheName:nazwa})
    if(!x?.ok||await hash(await x.arrayBuffer())!==s)return false
  }
  return pliki.length
 }catch{return false}
}
