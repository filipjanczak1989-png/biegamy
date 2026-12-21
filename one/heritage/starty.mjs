import {wymagaj} from './reguly.mjs'

const tekst=x=>typeof x==='string'&&x.trim().length>0
const data=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().startsWith(x)
const statusy=['rezygnacja','uczestnictwo','ukończenie','DNF','DNS']
// Id wydarzenia nie wynika z nazwy, daty ani dystansu. Zgłoszenie i cel to niezależne fakty.
export function centrum(k,m){
  if(!m)return {dostepne:false,starty:[],cele:[]}
  wymagaj(m.org===k.org&&m.konto===k.konto&&m.kompletna===true&&Number.isSafeInteger(m.wersja)&&m.wersja>=0)
  const mapa=new Map()
  for(const r of m.races){
    if(r.status!=='approved')continue
    wymagaj(tekst(r.id)&&tekst(r.name)&&data(r.date)&&!mapa.has(r.id))
    mapa.set(r.id,{id:r.id,nazwa:r.name,data:r.date,plan:false,zgloszenie:false,stan:null,wynikMs:null,rekord:false})
  }
  const cele=[]
  for(const g of m.race_goals){
    wymagaj(tekst(g.name)&&data(g.date)&&
      (!Object.hasOwn(g,'org')||g.org===k.org)&&(!Object.hasOwn(g,'konto')||g.konto===k.konto))
    if(mapa.has(g.race_id))mapa.get(g.race_id).plan=true
    else cele.push({nazwa:g.name,data:g.date,...(tekst(g.race_id)?{id:g.race_id}:{})})
  }
  for(const r of m.race_signups){
    wymagaj(r.org===k.org&&r.konto===k.konto&&mapa.has(r.race_id))
    mapa.get(r.race_id).zgloszenie=true
  }
  for(const r of m.wyniki){
    const w=mapa.get(r.race_id)
    wymagaj(w&&w.stan===null&&r.org===k.org&&r.konto===k.konto&&r.zatwierdzony===true&&
      ['F6','organizator'].includes(r.zrodlo)&&statusy.includes(r.stan))
    w.stan=r.stan
    if(r.wynikMs!=null){
      wymagaj(r.stan==='ukończenie'&&Number.isSafeInteger(r.wynikMs)&&r.wynikMs>0)
      w.wynikMs=r.wynikMs
    }
    if(r.rekord===true){
      wymagaj(w.wynikMs!==null&&tekst(r.decyzjaPB))
      w.rekord=true
    }
  }
  return {dostepne:true,wersja:m.wersja,cele,starty:[...mapa.values()].sort((a,b)=>a.data.localeCompare(b.data))}
}
