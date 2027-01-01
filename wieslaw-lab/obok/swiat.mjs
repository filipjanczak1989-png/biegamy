// Przygotowanie prób: prawdziwe One 1.4.7 bez łatki, przez HTTP, i Wiesław obok niego. ONE_147: katalog z kopią One (probne-one.mjs).
import {existsSync,mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {probneOne} from './probne-one.mjs'
import {drzwi} from './drzwi.mjs'
import {obokOne,zrodloZeSladem} from './most.mjs'
import {zbudujPomocnika} from '../pomocnik/silnik.mjs'
export const KATALOG=process.env.ONE_147??'',BEZ_ONE=existsSync(join(KATALOG,'one/serwer.mjs'))?false:'brak kopii One: node obok/probne-one.mjs <katalog>, potem ONE_147=<katalog>'
export {modelProbny,az,czekaj} from '../pomocnik/swiat.mjs'
export async function obok(t,{model,osoby=['ania'],wlacz=true,dane=true,pobierz,opcje={},katalog=null,one=null,...reszta}={}){
  const o=one??await probneOne(KATALOG),dir=katalog??mkdtempSync(join(tmpdir(),'obok-')),sesje={}
  for(const n of osoby)sesje[n]=await o.wejdz(n)
  const w={one:o,dir,sesje,pokoj:n=>w.app.open(n??osoby[0]),pyta:(text,q={})=>w.pokoj(q.kto).run({text,consent:true,...q})}
  w.start=async()=>{w.p=zbudujPomocnika({katalog:join(dir,'dane'),engine:model,owin:zrodloZeSladem,zegar:()=>Date.now(),...opcje});w.drzwi=Object.fromEntries(osoby.map(n=>[n,drzwi({adres:o.adres,sesja:sesje[n],...(pobierz?{pobierz}:{}),...reszta.drzwi})]))
    w.app=await obokOne({osoby:w.drzwi,p:w.p,plik:join(dir,'wybor.sqlite'),ponawiajMs:150});return w}
  w.stop=()=>{w.app?.close();w.app=null}
  await w.start();if(wlacz)for(const n of osoby){await w.app.open(n).obok.wlacz();if(dane)w.app.open(n).obok.ustawDane(true)}
  w.ochrona=async(n=osoby[0])=>o.s.ok('ochrona',{},await o.wejdz(n))
  w.wyjasnij=async(n=osoby[0])=>{const s=await o.wejdz(n),{wyjasnienie:x}=await o.s.ok('ochrona',{},s);return o.s.ok('ochronaWyjasnij',{nr:x.nr,powod:x.opcje[0].powod,potwierdzam:true},s)}
  t.after(async()=>{w.stop();if(!one)await o.zamknij();if(!katalog)rmSync(dir,{recursive:true,force:true})})
  return w
}
