import {przeglad} from './rules.mjs'
import assert from 'node:assert/strict'
const utc=Date.parse('2026-01-10T05:15Z')
for(const [id,slad] of [['noGPS',null],['F16',0],['F20',10000]]){
 const z={id,zapisano:utc+9000000,utc,czas:1620,ruch:1500,metry:5000,zrodlo:'sprzet',dyscyplina:'bieg',miejsce:'teren',luki:0,slad,poprawki:[]}
 for(const mode of ['solo','person','organizer','2%','over']){
  const l=[z],opts={}
  if(mode==='person')opts.potwierdzone=new Set([id])
  if(mode==='organizer')opts.zgodaOrganizatora=new Set([id])
  if(['2%','over'].includes(mode))l.push({...z,id:'phone',zrodlo:'gps',slad:5100,metry:mode==='2%'?5100:5101})
  const r=przeglad(l,opts)[0],rec=r.czesci[0].rekord.stan,rank=r.doKlasyfikacji[0].klasyfikacja.stan
  console.log(id,mode,rec,rank)
  for(const [status,exception] of [[rec,'person'],[rank,'organizer']])assert.equal(status,slad===null||mode===exception||mode==='2%'?'dopuszczony':'do wyjaśnienia')
 }
}
