import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {przesunDate,znajdzBieg} from '../pierwsze.mjs'
import {spolecznosc} from '../heritage/spolecznosc.mjs'

test('Ten sam dzień kolejnego i poprzedniego tygodnia, także po zmianie czasu',()=>{
 for(const [od,doDnia] of [
  ['2024-02-22','2024-02-29'],['2024-02-29','2024-03-07'],
  ['2026-03-27','2026-04-03'],['2026-10-24','2026-10-31'],
  ['2026-12-27','2027-01-03'],['2026-12-31','2027-01-07']
 ]){
   assert.equal(przesunDate(od,7),doDnia)
   assert.equal(przesunDate(doDnia,-7),od)
 }
})

for(const [ile,bieg] of [[0,-1],[1,-1],[7,1],[58,43],[1001,1000],[1001,-1]]){
 test('Wpisy '+ile+', pozycja biegu '+bieg,async()=>{
   const odczyty=[]
   const strona=od=>({od,ile,wpisy:Array.from({length:Math.min(10,ile-od)},(_,i)=>
     ({id:i+od,grupa:i+od===bieg?'bieg':'rower'})),dalej:od+10<ile?od+10:null})
   const wynik=await znajdzBieg(strona(0),strona,()=>false,od=>odczyty.push(od))
   assert.equal(wynik?.wpis.id,bieg<0?undefined:bieg)
   assert.equal(odczyty.length,Math.max(0,Math.floor((bieg<0?ile-1:bieg)/10)))
 })
}

test('Przerwanie, utrata sieci oraz zmiana liczby treningów nie dają fałszywego wyniku',async()=>{
 const p={od:0,wpisy:[],dalej:10,ile:11}
 const nic=()=>false
 let zakoncz=false
 assert.equal(await znajdzBieg(p,()=>{zakoncz=true;return {od:10,ile:11,wpisy:[{grupa:'bieg'}]}},()=>zakoncz,nic),undefined)
 await assert.rejects(znajdzBieg(p,async()=>{throw Error('offline')},nic,nic),/offline/)
 await assert.rejects(znajdzBieg(p,()=>({od:10,ile:10,wpisy:[]}),nic,nic),/Zmiana/)
})

test('0, 1, 5, 20 i 100 znajomych, odrzucenie zaproszenia i cofnięcie publikacji',()=>{
 const db=new DatabaseSync(':memory:')
 try{
   const s=spolecznosc(db,{logi:()=>[{id:'t',wersja:1,typ:'Spokojny',metry:1000,utc:1,zrodlo:'gps',aktywna:true}]})
   const osoba=kto=>({kto,org:'test'})
   let n=0
   const z=(kto,typ,id,dane={})=>s.zmien(osoba(kto),{typ,id,klucz:String(++n),...dane})
   const profil=k=>z(k,'profil',null,{nazwa:k,widok:'publiczny'})
   profil('autor')
   profil('obcy')
   z('obcy','zapros','autor')
   z('autor','rozlacz','obcy')
   const id=z('autor','post',null,{tresc:'Dziś pierwszy kilometr',widok:'znajomi'}).wpisy[0].id
   for(let i=0;i<=100;i++){
     if(i){
       const k='osoba'+i
       profil(k)
       z(k,'zapros','autor')
       z('autor','akceptuj',k)
     }
     if([0,1,5,20,100].includes(i)){
       const znajomi=new Set()
       let po=null
       do{
         const strona=s.czytaj(osoba('autor'),{lista:'osoby',po})
         for(const o of strona.osoby)if(o.znajomy)znajomi.add(o.id)
         po=strona.nastepna
       }while(po)
       assert.equal(znajomi.size,i)
       if(i)assert.ok(s.czytaj(osoba('autor'),{lista:'osoby',szukaj:'osoba'+i}).osoby.some(o=>o.id==='osoba'+i))
       assert.equal(s.czytaj(osoba('obcy')).wpisy.length,0)
       if(i)assert.equal(s.czytaj(osoba('osoba'+i)).wpisy[0].id,id)
     }
   }
   z('osoba100','komentarz',id,{tresc:'Brawo'})
   z('autor','cofnij',id)
   assert.equal(s.czytaj(osoba('osoba100')).wpisy.length,0)
   z('autor','usun',id)
   assert.equal(s.czytaj(osoba('autor')).wpisy.length,0)
 }finally{db.close()}
})
