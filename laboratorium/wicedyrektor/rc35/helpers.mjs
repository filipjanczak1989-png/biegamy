import {swiat} from '../../../one/convergence/swiat-fit.mjs'
import {now} from './team.mjs'
export const org='bm',scope=['plan','treningi','odczucia','bol'],data='2026-07-06'
export const setup=t=>swiat(t,{teraz:now,zakresy:scope,srodowisko:{beta:'Zamknięta Beta'}})
export const plan=(cel,metry=8000,wersja=0,id=null,typ='Interwały')=>({cel,id,data,typ,metry,wersja})
export const rest=cel=>({...plan(cel,null,0,null,'Dzień wolny'),minuty:null})
export const grant=(g,id,tr)=>g.udzielZgody(id,{org,odbiorca:tr,zakresy:scope,tekst:'proba-zgody'})
