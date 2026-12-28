import {zbierz} from './album.mjs'
import {miasto} from './fabianka.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {kopiaPlikow} from '../convergence/dane-osobowe.mjs'
test('7 dni • 6 osób • ponowne otwarcie SQLite po każdym dniu',async t=>{
 const start=Date.UTC(2026,11,21,12)
 const {s}=await miasto(t,5,null,null,true,0,true,true,{start,osob:1})
 const ids=[0,1,7,10,11],numery=new Map()
 const login=i=>s.zaloguj('id'+i,'bm','zawodnik'),trener=()=>s.zaloguj('trener','bm','trener')
 let g
 for(let d=0;d<7;d++){
  const now=start+d*86400000,data=new Date(now).toISOString().slice(0,10)
  t.mock.timers.setTime(now)
  const coach=await trener()
  for(const i of ids){
   const u=await login(i),metry=i>=10?20000:2000+i*100
   const plan={wersja:d,id:null,data,typ:'Spokojny bieg',metry}
   if(i===1)await s.ok('wlasnyTrening',plan,u)
   if(i===7)await s.ok('zlecBieg',{...plan,cel:'id7'},coach)
   const {wpisy}=await s.ok('treningi',{},u)
   assert.equal(wpisy.length,(i===0||i===7?0:1)+(i>=10?Math.min(d,1):d))
   if(i<10||!d)await s.ok('zapiszReczny',{utc:now-14400000,metry,czas:metry*.33,wersja:wpisy.length,potwierdzam:true},u)
   const a=await s.ok('udzialUlica',{op:'id-czytaj'},u)
   if(!d)numery.set(i,a.nr)
   assert.equal(a.nr,numery.get(i))
   assert.equal(a.archiwum.length,0)
   if(!d&&i>=10)await s.ok('udzialUlica',{op:'id-razem',wersja:a.wersja,tak:true},u)
  }
  await s.stop();g=await s.start()
  for(const i of ids){
   const u=await login(i),get=typ=>s.ok(typ,{},u)
   const {wpisy}=await get('treningi'),a=await s.ok('udzialUlica',{op:'id-czytaj'},u)
   assert.equal((await get('celTygodnia')).metry,null)
   const sport=await s.her(u,{typ:'sport'}),plan=await get('tydzienPlanu'),k=await get('mojKalendarz'),p=await get('powiadomienia')
   const w=await s.ok('czeslawStart',{miejsce:'ogolne'},u)
   assert.equal(plan.dzis,data)
   assert.equal(k.dzis,data)
   assert.ok(plan.jednostki.every(x=>x.stan==='wykonany'))
   assert.ok(w.powitanie)
   if(d===6){
    const album=zbierz(a,sport,await get('rekordyOsoby'))
    assert.equal(album.lista.length,wpisy.length)
    console.log('Porównanie',i,{one:wpisy.length,identity:album.total.ile,os:album.os.length,rekordy:album.rekordy.length,medale:album.medale.length,metry:album.total.m,eksport:kopiaPlikow(s.pliki,'id'+i).map(x=>[x.sekcja,x.wiersze.length])})
   }
   assert.equal(a.nr,numery.get(i))
   assert.equal(wpisy.length,sport.biegi.length)
   assert.equal(plan.jednostki.length,[1,7].includes(i)?d+1:0)
   const m=wpisy.filter(x=>x.utc>=start-43200000).reduce((n,x)=>n+x.metry,0)
   assert.equal(m,i>=10?20000:(d+1)*(2000+i*100))
   console.log(data,i,wpisy.length,m,plan.jednostki.map(x=>x.stan).join(','),k.wpisy.length,Object.keys(p).length,w.propozycje.length,a.razem?.length)
  }
  const c=await trener()
  assert.equal((await s.ok('tydzienPlanu',{cel:'id7'},c)).jednostki.length,d+1)
  assert.equal((await s.post('tydzienPlanu',{cel:'id1'},c)).s,403)
  await s.ok('porannyBrief',{},c)
  console.log(data,'trener OK')
 }
 assert.equal(new Set(numery.values()).size,5)
 const c=await trener()
 g.rozlaczZTrenerem('id7',{org:'bm',zawodnik:'id7',trener:'trener',powod:'Koniec próby'})
 assert.equal((await s.post('tydzienPlanu',{cel:'id7'},c)).s,401)
 assert.equal((await s.post('tydzienPlanu',{cel:'id7'},await trener())).s,403)
})
