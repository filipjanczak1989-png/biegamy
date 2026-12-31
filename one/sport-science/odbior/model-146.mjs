// Czy model „jak liczy One 1.4.6” z symulatora (dzis146) zgadza się z prawdziwym, niezmienionym dziennikiem wydania. KOPIA=<czyste wydanie> node --test odbior/model-146.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {sezon} from '../symulator-sezonu.mjs'
import {dzis146} from './fair-play.mjs'
const {dziennik}=await import(process.env.KOPIA+'/one/dziennik.mjs')
test('dzis146 = dziennik.mjs: 100 osób, dwie kolejności importu',()=>{
  let osob=0,pomiarow=0;for(const kolejnosc of ['zegarek','telefon'])for(const o of sezon({ile:100,kolejnosc})){
    const d=dziennik().otworz('klub',o.osoba),port=Object.fromEntries(['sprzet','gps','recznie'].map(z=>[z,d.port(z,'probny')])),zdarzenia=o.pomiary.flatMap(p=>[{t:p.zapisano,id:p.id,p},...p.poprawki.map(z=>({t:z.zapisano,id:p.id,z}))]).sort((a,b)=>a.t-b.t||(a.id<b.id?-1:1)),wersja=new Map
    for(const {id,p,z} of zdarzenia){
      if(p){const s=port[p.zrodlo]({id,utc:p.utc,strefa:'Europe/Warsaw',metry:p.metry,czas:p.czas,ruch:p.ruch});assert.ok(['zapisano','do sprawdzenia'].includes(s),s);if(s==='do sprawdzenia')d.rozstrzygnij('probny',id,o.decyzje[id]==='osobny'?'osobny':'duplikat');if(s==='zapisano'||o.decyzje[id]==='osobny')wersja.set(id,1);pomiarow++}
      // Korekta na tę samą wartość niczego nie zmienia i One jej nie przyjmuje. Korekta czasu nie wpływa na metry, które tu porównujemy.
      else if(wersja.has(id)&&z.typ!=='czas'&&!(z.typ==='dystans'&&z.metry===d.historia('probny',id).at(-1).metry)){d.zmien('probny',id,wersja.get(id),z.typ,z.metry);wersja.set(id,wersja.get(id)+1)}
    }
    const rower=new Set(o.pomiary.filter(p=>p.dyscyplina!=='bieg').map(p=>p.id)),K=l=>l.map(p=>p.id+':'+p.metry).sort()
    assert.deepEqual(K(d.wpisy().filter(p=>!rower.has(p.id))),K(dzis146(o)),o.osoba+' '+kolejnosc);osob++}
  console.log('OSÓB',osob,'POMIARÓW',pomiarow)
})
