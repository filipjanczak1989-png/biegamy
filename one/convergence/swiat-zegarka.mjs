import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {srodowisko} from './srodowisko.mjs'
import {intervalsProbny} from './intervals-probny.mjs'
import {UJAWNIENIE} from './intervals.mjs'

// Scena prób z zegarkiem: prawdziwy serwer One i Genesis, próbny intervals.icu na tym komputerze, zmyślone osoby.
// Aga prowadzi studio, Tom jest trenerem, Ola i Ewa biegają.
export async function swiat(t,opcje={}){
  const icu=intervalsProbny(),czas={skok:0}
  await icu.start()
  t.after(()=>icu.zamknij())
  const ustawienia={klient:icu.klient,sekret:icu.sekret,sekretWebhooka:'sekret-powiadomien',powrot:'http://127.0.0.1:1/zegarek',klucz:randomBytes(32),adresy:icu.adresy(),...opcje}
  const zegarek={ustawienia,zegar:()=>Date.now()+czas.skok}
  const s=srodowisko(t,{docelowy:true,zegarek})
  const x={icu,czas,s,ustawienia,zegarek,zetony:{},g:await s.start()}
  for(const id of ['aga','tom','ola','ewa'])x.zetony[id]=await s.zarejestruj(id,id[0].toUpperCase()+id.slice(1))
  await s.toz(x.zetony.aga,{typ:'zaloz',id:'studio',nazwa:'Studio',rodzaj:'studio',klucz:'o'})
  x.dolacz=async(org,zarzadca,konto,rola)=>{
    await s.cmd(x.zetony[zarzadca],org,'wlasciciel',{typ:'zapros',konto,rola,klucz:'z'+org+konto+rola})
    await s.toz(x.zetony[konto],{typ:'odpowiedz',org,rola,tak:true,klucz:'o'+org+konto+rola})
  }
  await x.dolacz('studio','aga','tom','trener')
  for(const id of ['ola','ewa'])await x.dolacz('studio','aga',id,'zawodnik')
  x.wejdz=async(id,rola='zawodnik',org='studio')=>(await s.toz(x.zetony[id],{typ:'wejdz',org,rola})).sesja
  x.zeg=(sesja,q)=>s.ok('zegarek',q,sesja)
  x.kod=async(sesja,q)=>(await s.post('zegarek',q,sesja)).s
  x.znak=async sesja=>new URL((await x.zeg(sesja,{typ:'polacz',ujawnienie:UJAWNIENIE.wersja})).adres).searchParams.get('state')
  x.polacz=async(sesja,atleta)=>{
    const stan=await x.znak(sesja)
    assert.deepEqual(await x.zeg(sesja,{typ:'powrot',kod:icu.wydaj(atleta),stan}),{polaczone:true})
    await s.zegarek().gotowe()
  }
  x.pobierz=async sesja=>{await x.zeg(sesja,{typ:'synchronizuj'});await s.zegarek().gotowe();return x.zeg(sesja,{typ:'stan'})}
  x.dziennik=async sesja=>s.ok('porownaj',{},sesja)
  x.restart=async()=>{await s.stop();x.g=await s.start();for(const id of Object.keys(x.zetony))if(!x.g.usuniete(id))x.zetony[id]=await s.zetonDla('sub-'+id)}
  x.baza=fn=>{const db=new DatabaseSync(s.pliki.klub,{readOnly:true});try{return fn(db)}finally{db.close()}}
  x.zgoda=async()=>{
    await s.cmd(x.zetony.aga,'studio','wlasciciel',{typ:'polacz',zawodnik:'ola',trener:'tom',klucz:'rel'})
    await s.cmd(x.zetony.ola,'studio','zawodnik',{typ:'udziel',odbiorca:'tom',zakresy:['plan','treningi'],klucz:'zg'})
  }
  return x
}
