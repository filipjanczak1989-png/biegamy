import {swiat} from '../../../one/convergence/swiat-fit.mjs'
import {SYSTEM} from '../../../one/genesis/genesis.mjs'
import {ids,trainers,coach,now} from './team.mjs'
export const org='bm',scope=['plan','treningi','odczucia','bol'],data='2026-07-06'
export const setup=t=>swiat(t,{teraz:now,zakresy:scope,srodowisko:{beta:'Zamknięta Beta'}})
export const plan=(cel,metry=8000,wersja=0,id=null,typ='Interwały')=>({cel,id,data,typ,metry,wersja})
export const own={id:null,data,typ:'Spokojny bieg',metry:5000,wersja:0}
export const rest=cel=>({...plan(cel,null,0,null,'Dzień wolny'),minuty:null})
export const pain=i=>({id:(i+555).toString(16).padStart(32,'0'),wersja:0,dzien:data,miejsce:'Kolano',strona:'lewa',nasilenie:'Silny',wplyw:'Trenuję mniej',opis:'RC34-'+i,stan:'trwa',koniec:null,dlaTrenera:true})
export const grant=(g,id,tr)=>g.udzielZgody(id,{org,odbiorca:tr,zakresy:scope,tekst:'proba-zgody'})
export function seed(g){
 const add=(konto,rola)=>{g.utworzKonto(SYSTEM,{id:konto,nazwa:'Test '+konto});g.nadajRole('ewa',{org,konto,rola})}
 for(const tr of trainers.slice(2))add(tr,'trener')
 for(const [i,id] of ids.entries())if(i>=2){
  add(id,'zawodnik')
  g.polaczZTrenerem('ewa',{org,zawodnik:id,trener:coach(i)})
  grant(g,id,coach(i))
 }
}
export const off=['czeslaw-rozmowa','wieslaw-rekomendacje','czeslaw-next','czeslaw-prowadzenie']
