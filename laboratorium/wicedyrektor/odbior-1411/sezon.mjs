import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {domowy,miejsce,wpis,DZIEN} from '../../../one/prywatne/swiat-domu.mjs'
import {pelnaKopia,przywrocDom,sprawdzKopieDomu} from '../../../one/prywatne/kopie-domu.mjs'
async function treningi(o,cel){
 const list=[]
 for(let od=0;;){
  const r=await o.ok('treningi',{...(cel?{cel}:{}),...(od?{od}:{})})
  list.push(...r.wpisy)
  if(!r.dalej){assert.equal(list.length,r.ile);return list}
  assert.ok(r.dalej>od);od=r.dalej
 }
}
const start=Date.parse('2026-09-10T18:00Z')
async function para(t,opts={}){
 const s=await domowy(t,{start,...opts}), a=await s.osoba().zaloz('Ala',randomUUID()), b=await s.osoba().zaloz('Jan',randomUUID())
 await b.dom({typ:'domPopros',kogo:a.id}); await a.dom({typ:'domOdpowiedz',od:b.id,tak:true});await a.telefon()
 const login=async(o,r='zawodnik')=>{s.minelo(61000);await o.wejdz(false,r)}
 const zgoda=async typ=>{await login(b);assert.equal((await b.gen({typ,odbiorca:a.id,zakresy:['treningi'],klucz:randomUUID()})).s,200);await b.rola('zawodnik')}
 const widok=async()=>{await login(a,'trener');return a.surowo('treningi',{cel:b.id})}
 return {s,a,b,login,zgoda,widok}
}
const dodaj=async(o,utc,m)=>wpis(o,utc,m,1800,(await o.ok('porownaj')).wersja)
const metry=l=>l.map(w=>w.metry).sort((a,b)=>a-b)
for(const przedZgoda of ['prywatne','widoczne'])test(przedZgoda,async t=>{
 const {s,a,b,login,zgoda,widok}=await para(t,{przedZgoda})
 await zgoda('udziel')
 s.minelo(DZIEN);await login(b);await dodaj(b,start-DZIEN,4123);await dodaj(b,start+3600000,5234)
 const expected=przedZgoda==='prywatne'?[5234]:[4123,5234]
 assert.deepEqual(metry((await widok()).j.wpisy),expected)
 assert.deepEqual(metry((await treningi(b)).filter(x=>!x.tylkoMoj)),expected)
 await zgoda('cofnij');assert.equal((await widok()).s,403)
 await zgoda('udziel');assert.deepEqual((await widok()).j.wpisy,[])
})
test('90 dni, dwa konta, powtórzona godzina i starsza kopia',async t=>{
 const {s,a,b,login,zgoda,widok}=await para(t)
 const pen=miejsce(t),sum=[[],[]];let kopia
 for(let i=0;i<90;i++){
  const now=start+i*DZIEN;s.na(now)
  if(i===5||i===70)await zgoda('udziel')
  if(i===50)await zgoda('cofnij')
  if(i%15===14){await s.stop();await s.wstan()}
  for(const [j,o] of [a,b].entries()){
   await login(o)
   const m=4000+j*3000+i
   await dodaj(o,now-10*3600000,m);sum[j].push(m)
   if(i===45)for(const h of ['00','01']){
    const z=5000+j*3000+Number(h)
    await dodaj(o,Date.parse('2026-10-25T'+h+':30Z'),z);sum[j].push(z)
   }
   assert.deepEqual(metry(await treningi(o)),sum[j].slice().sort((x,y)=>x-y))
  }
  if(i===35){kopia=pelnaKopia(s.dom,pen,{obraz:s.s.kopia('przycisk').nazwa,wersja:'1.4.11'});assert.equal(sprawdzKopieDomu(kopia.katalog).osob,2)}
  if(i===65){await s.stop();const w=przywrocDom(s.dom,kopia.katalog);assert.ok(w.pewne);await s.wstan();assert.equal((await widok()).s,403)
   for(const [j,o] of [a,b].entries()){await login(o);assert.deepEqual(metry(await treningi(o)),sum[j].slice().sort((x,y)=>x-y))}}
 }
 await login(a,'trener');assert.deepEqual(metry(await treningi(a,b.id)),Array.from({length:19},(_,i)=>7071+i))
 t.diagnostic(JSON.stringify(sum.map(l=>[l.length,l.reduce((x,y)=>x+y)])))
})
