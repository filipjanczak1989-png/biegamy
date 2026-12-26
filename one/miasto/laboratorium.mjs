import test from 'node:test'
import {srodowisko} from '../convergence/srodowisko.mjs'
import {SYSTEM} from '../genesis/genesis.mjs'
export const ulica={org:'bm',id:'nad-rzeka',nazwa:'Bulwary nad Rzeką',wersja:1,okno:{start:'2026-12-01',koniec:'2026-12-31',limitM:30000,celM:100000,wystartowala:true,zamknieta:false}}
export async function miasto(t){
 t.mock.timers.enable({apis:['Date'],now:Date.parse('2026-12-23T12:00:00Z')})
 const s=srodowisko(t,{ulica,beta:'Zamknięta Beta'})
 const osoby={b2:[5,8,10,6,12,8,9,6],s1:[10],solo:[12]}
 await s.start(g=>{
  for(const id of ['op','ewa',...Object.keys(osoby)])g.utworzKonto(SYSTEM,{id,nazwa:'Próba '+id})
  g.nadajRole(SYSTEM,{org:'platforma',konto:'op',rola:'operator'})
  g.utworzOrganizacje('op',{id:'bm',nazwa:'Klub testowy',wlasciciel:'ewa'})
  for(const konto of Object.keys(osoby))g.nadajRole('ewa',{org:'bm',konto,rola:'zawodnik'})
 })
 let ja
 for(const [id,biegi] of Object.entries(osoby)){
  const u=await s.zaloguj(id,'bm','zawodnik')
  if(id==='b2')ja=u
  for(const [i,d] of biegi.entries())await s.ok('zapiszReczny',{utc:Date.UTC(2026,11,3+i*2,8),metry:d*1000,czas:d*330,wersja:i,potwierdzam:true},u)
  await s.ok('udzialUlica',{op:'dolacz',id:ulica.id,zgoda:true},u)
 }
 return {s,ja}
}
if(process.argv[1]===import.meta.filename)test('Miasto Dobra · fikcyjne konta',async t=>{
 const {s,ja}=await miasto(t)
 const sport=await s.her(ja,{typ:'sport'}),m=await s.her(ja,{typ:'akcje'})
 console.log(s.adres()+'/')
 console.log('Zawodnik 02 → Miasto Dobra lub Odznaki · Ctrl+C kończy próbę.')
 console.log('Metry',m.ulica?.metry,'odznaki',sport.historia.length,JSON.stringify(sport.historia[0]))
 await new Promise(resolve=>process.once('SIGINT',resolve))
})
