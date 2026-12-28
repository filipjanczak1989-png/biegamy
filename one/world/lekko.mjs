import {cykle} from './gra.mjs'
import {prowadz} from './atlas.mjs'
import {odsun,konkurencja,przesun,punkt} from './bieznia.mjs'
export const dystans=[100,200,400,800,1000,1500,1609.344,3000,5000,10000,0]
export const tryby=['Swobodny trening','Interwały','Plan One','Sprawdzian','Partner','Mój rekord','Grupa','Zawody']
export const serie=[[10,100],[10,200],[12,400],[8,600],[6,800],[5,1000],[4,1200],[3,2000],[3,5,400],[200,400,600,800,600,400,200],[10,400]]
export const programy=serie.map((v,i)=>i===9?'Piramida 200–800–200':i===10?'Odbiór · 9800 m':i===8?'3 × (5 × 400 m)':v.join(' × ')+' m')
export const domyslne={typ:0,tor:1,d:400,zestaw:10,cieplo:2000,koniec:2000,przerwa:200,odp:0,tempo:240,przyspiesz:0,lampa:1,cel:96,partner:250}
export const wyscig=c=>[3,5,7].includes(c.typ)
export function trening(c,one){
  if(c.typ===2)return one
  if(c.typ!==1)return []
  const v=serie[c.zestaw],lista=[],odbior=c.zestaw===10
  const krok=(rodzaj,metry,tempo)=>{if(metry)lista.push({rodzaj,metry,tempo})}
  krok('Rozgrzewka',odbior?2000:c.cieplo,360)
  const grupy=c.zestaw===8?3:1
  const odcinki=c.zestaw===9?v:Array(v.at(-2)).fill(v.at(-1))
  let nr=0
  for(let j=1;j<=grupy;j++)for(const [i,m] of odcinki.entries()){
    if(nr){
      const p=odbior?200:c.przerwa
      if(i===0)lista.push({rodzaj:'Między seriami',sekundy:180,tempo:420})
      else if(odbior||c.odp===0)krok('Trucht',p,390)
      else if(p)lista.push({rodzaj:['','Trucht','Marsz','Postój'][c.odp],sekundy:p,tempo:[0,390,720,0][c.odp]})
    }
    krok('Odcinek '+(grupy>1?j+'.'+(i+1):nr+1),m,Math.max(100,c.tempo-nr*c.przyspiesz))
    nr++
  }
  krok('Schłodzenie',odbior?2000:c.koniec,360)
  return lista
}
export function wskaznik(c,k){
  if(c.lampa===0)return 0
  if(c.lampa===2)return 400/c.cel
  if(c.lampa===3&&c.d)return c.d/c.cel
  if(c.lampa===4&&k?.nazwa==='Postój')return 0
  return 1000/(c.lampa===4&&k?.tempo||c.tempo)
}
export function bieg(c,one=[],z){
  const lista=trening(c,one),plan=prowadz(lista)
  const kroki=plan.kroki,wersja=plan.stan().wersja
  if(c.typ===2&&!kroki.length||z&&z.wersja!==wersja)throw Error('Sprawdź plan One. Brak lub zmiana odcinków.')
  const start=wyscig(c),cooper=start&&!c.d,f=start&&!cooper?konkurencja(c.d,c.tor):null
  const s=z?structuredClone(z):{c,wersja,m:0,t:0,x:odsun(c.tor),tor:c.tor,u:0,nr:0,skret:0,lamp:0,ruch:0,v:0,etapy:[],kola:[],splity:[],meta:false}
  let pauza=false
  const limit=40000
  const pozycja=()=>{
    if(f)return f(s.m)
    const p=punkt(s.u,s.x)
    p.kat+=s.skret
    return p
  }
  const granica=()=>s.etapy.at(-1)??[0,0]
  // Harmonogram lampy jest niezależny od spóźnienia zawodnika.
  let indeks=0,poczatek=0,metry=0
  function swiatlo(t){
    if(c.lampa!==4||!kroki.length)return wskaznik(c)*t
    while(indeks<kroki.length){
      const k=kroki[indeks],v=wskaznik(c,k),czas=k.t||k.m/v
      if(t<=poczatek+czas)return metry+v*(t-poczatek)
      poczatek+=czas;metry+=v*czas;indeks++
    }
    return metry
  }
  function krok(dt,v,auto=false){
    if(s.meta||pauza)return
    if(!Number.isFinite(dt)||dt>.5||dt<0||!Number.isFinite(v)||v<0||v>18){pauza=true;return}
    while(dt>1e-10&&!s.meta){
      const k=kroki[s.nr],a=granica()
      const m0=s.m,t0=s.t,u0=s.u
      const pred=k?.nazwa==='Postój'?0:auto&&k?1000/(k.tempo||c.tempo):v
      const ileM=Math.min(limit-m0,k?.m?k.m+a[0]-m0:f?c.d-m0:Infinity)
      const ileT=Math.min(86400-t0,k?.t?k.t+a[1]-t0:cooper?720-t0:Infinity)
      const czas=Math.max(0,Math.min(dt,pred?ileM/pred:Infinity,ileT))
      const dm=czas*pred
      s.v=pred;s.m+=dm;s.t+=czas;s.ruch+=czas*cykle(pred)*Math.PI*2
      s.lamp=swiatlo(s.t)
      const gran=(s.kola.length+1)*400
      const doMety=f?gran-u0:przesun(s,dm,gran)
      if(f)s.u=s.m
      if(s.u>=gran-1e-8&&s.u>u0)s.kola.push(t0+Math.min(czas,(doMety??dm)/pred))
      const split=(s.splity.length+1)*100
      if(s.m>=split-1e-8&&pred)s.splity.push(t0+(split-m0)/pred)
      if((s.m>=limit-1e-8||s.t>=86400-1e-8)&&k&&!(k.m&&s.m>=a[0]+k.m-1e-8||k.t&&s.t>=a[1]+k.t-1e-8)){
        pauza=true;return
      }
      if(dm>=ileM-1e-8||czas>=ileT-1e-8){
        if(k){s.etapy.push([s.m,s.t]);s.nr++}
        if(!k||s.nr===kroki.length)s.meta=true
      }
      if(!k&&(s.m>=limit||s.t>=86400))s.meta=true
      dt-=czas
    }
  }
  return {s,kroki,krok,pozycja,granica,zmien(i){if(!start&&Number.isInteger(i)&&i>=1&&i<=8)s.tor=i},
    pauza(){pauza=true},wznow(){pauza=false},stoi:()=>pauza}
}
