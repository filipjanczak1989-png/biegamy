import {DatabaseSync} from 'node:sqlite'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {organizator} from '../../../one/heritage/organizator.mjs'
import {portAktywnosci} from '../../../one/heritage/aktywnosci.mjs'
import {rozlicz} from '../../../one/akcje.mjs'
const data=JSON.parse(readFileSync('cup.json'))
const field=readFileSync('field.csv','utf8').trim().split('\n').slice(1).map(l=>+l.split(',')[2])
const okno={start:'2026-10-01',koniec:'2026-10-31',limitM:30000,celM:3000000,wystartowala:true,zamknieta:false}
const teams=Array.from({length:10},(_,i)=>({id:'t'+i,nazwa:'Team'+i}))
const activity=(metry,i,utc)=>({id:'r'+i,wersja:1,typ:'Spokojny',aktywna:true,metry,utc,zrodlo:'sprzet',ext:null})
const snapshots=[]
function board(name,distances,transfer=false){
 const db=new DatabaseSync(':memory:')
 const zegar=()=>Date.parse('2026-10-31T19:00Z')
 const osoby=field.map((m,i)=>({konto:'z'+i,druzyna:teams[transfer==='swap'&&i===1?2:transfer==='swap'&&i===100?0:transfer&&i===1?1:Math.floor(i/50)].id,publikacja:true,bieg:true}))
 const e={org:'bm',id:'cup',nazwa:'Cup',wersja:1,publiczna:true,zatwierdzone:true,dystansM:5000,druzyny:teams,sponsorzy:[{groszeKm:100,limitGr:900000}],uczestnicy:osoby,okno}
 const odczyt=portAktywnosci(db,{zegar,autoryzuj:u=>({org:'bm',konto:u.konto,uzytkownik:u.konto,rewizja:1,prawa:['akcja']}),
 pobierz:k=>{
  const n=+k.konto.slice(1)
  const ms=n===0?distances:n===1?[9000,11000]:[field[n]]
  return {...k,kompletna:true,wersja:1,zmiany:ms.map((m,i)=>({...activity(m,i,n===1&&i===0?Date.parse('2026-10-04T10:00Z'):Date.parse('2026-10-30T10:00Z')),org:k.org,konto:k.konto,zatwierdzona:true}))}
 }})
 const page=organizator(db,{katalog:()=>[e],odczyt,zegar}).strona(e.id)
 const totals=Array.from(page.matchAll(/Team(\d) · ([\d,]+) km/g),m=>Math.round(Number(m[2].replace(',','.'))*1000))
 const total=Number(/<progress[^>]*value="(\d+)"/.exec(page)[1])
 const sponsor=/deklaracja ([^<]+)/.exec(page)?.[1]
 console.log(name,total,totals.slice(0,2),sponsor)
 assert.equal(totals.length,10)
 snapshots.push({name,total,totals,sponsor})
 db.close()
}
for(const r of data){
 board(r.stage,r.distances)
 assert.equal(snapshots.at(-1).total,r.club)
 assert.deepEqual(snapshots.at(-1).totals,r.teams)
}
board('transfer',[10000],true)
board('transferThree',[10000,10010,10020],true)
board('split',[10000],'swap')
board('splitThree',[10000,10010,10020],'swap')
const changes=['2026-09-30T21:59Z','2026-09-30T22:00Z','2026-10-25T00:30Z','2026-10-25T01:30Z','2026-10-31T22:59Z'].map((d,i)=>activity(1000*(i+1),i,Date.parse(d)))
const end=Date.parse('2026-10-31T22:59:59Z')
const last=rozlicz(okno,changes,end),closed=rozlicz(okno,changes,end+1000)
assert.equal(last.metry,14000)
assert.equal(closed.stan,'archiwum')
writeFileSync('teams.json',JSON.stringify({snapshots,last,closed},null,2))
