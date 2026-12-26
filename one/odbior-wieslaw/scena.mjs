import {srodowisko} from '../convergence/srodowisko.mjs'
import {SYSTEM} from '../genesis/genesis.mjs'
export const dialog=['Wiesiu, co tam dzisiaj za męczarnie?','A mogę to zrobić jutro?','A jak zamienię z czwartkiem?','Dobra, pokaż jak wtedy będzie wyglądał tydzień.','Nie no, bez jaj, tyle kilometrów?','A ile robiłem przed ostatnim półmaratonem?','To porównaj mi te dwa okresy.','Dobra, przekonałeś mnie. Przygotuj zmianę.']
export async function scena(t,warsztat=false){
 const dodatkowe=warsztat?['b5','wraca','kola','sila']:[]
 t.mock.timers.enable({apis:['Date'],now:Date.parse('2026-12-23T09:00:00Z')})
 const s=srodowisko(t,{beta:'Zamknięta Beta'}),x={s}
 await s.start(g=>{
   for(const id of ['op','ewa','b2','s1',...dodatkowe,...(warsztat?['tr']:[])])g.utworzKonto(SYSTEM,{id,nazwa:'Konto '+id})
   g.nadajRole(SYSTEM,{org:'platforma',konto:'op',rola:'operator'})
   g.utworzOrganizacje('op',{id:'bm',nazwa:'Klub testowy',wlasciciel:'ewa'})
   for(const konto of ['b2','s1',...dodatkowe])g.nadajRole('ewa',{org:'bm',konto,rola:'zawodnik'})
   if(warsztat){
     g.nadajRole('ewa',{org:'bm',konto:'tr',rola:'trener'})
     for(const zawodnik of ['b2','b5']){
       g.polaczZTrenerem('ewa',{org:'bm',zawodnik,trener:'tr'})
       g.udzielZgody(zawodnik,{org:'bm',odbiorca:'tr',zakresy:['plan','treningi'],tekst:'proba-zgody'})
     }
   }
 })
 if(warsztat){
   for(const [id,typ,metry,minuty] of [['s1','Spokojny bieg',1500],['b5','Interwały',5000],['wraca','Spokojny bieg',3000],['kola','Rower',null,60],['sila','Trening siłowy',null,45]]){
     const u=await s.zaloguj(id,'bm','zawodnik')
     await s.ok('wlasnyTrening',{id:null,wersja:0,data:'2026-12-23',typ,metry,...(minuty?{minuty}:{})},u)
     if(id==='wraca')await s.ok('zapiszReczny',{utc:Date.UTC(2026,8,2,8),metry:7000,czas:2500,wersja:0,potwierdzam:true},u)
   }
 }
 const a=await s.zaloguj('b2','bm','zawodnik')
 const api=(typ,q={})=>s.ok(typ,q,a)
 let wersja=0
 for(const [d,typ,metry] of [[23,'Spokojny bieg',8000],[24,'Interwały',6000],[27,'Długi bieg',16000]])await api('wlasnyTrening',{id:null,wersja:wersja++,data:'2026-12-'+d,typ,metry})
 const id='a'.repeat(32)
 await api('zapiszStart',{id,wersja:0,nazwa:'Zimowa Połówka',dzien:'2026-12-13',metry:21098,cel:null})
 await api('zapiszWynik',{id,wersja:1,stan:'ukończony',wynik:6500})
 wersja=0;for(const [d,m] of [[6,10000],[8,8000],[11,6000],[21,7000]])await api('zapiszReczny',{utc:Date.UTC(2026,11,d,8),metry:m,czas:m*.32,wersja:wersja++,potwierdzam:true})
 return {x,api,pytaj:tekst=>api('czeslaw',{tekst,miejsce:'ogolne',powierzchnia:'one',tylkoRozmowa:true})}
}
