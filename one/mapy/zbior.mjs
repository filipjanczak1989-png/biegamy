import {tor,uprosc,metrow} from './geometria.mjs'
import {wybierz,historia} from './historia.mjs'

// Prywatny indeks widoku, również zawiera położenie. Nigdy do odpowiedzi publicznej.
export function indeks(model){
  const r=tor(model.p,model.gaps)
  return r.odcinki.filter(([a,b])=>b>a).map(([a,b])=>
    uprosc(r.x,r.y,a,b,5/metrow(r.szerokosc)).map(i=>[r.x[i],r.y[i]]))
}
export function zbior(host,lista,{dostep,signal,osoba}){
  if(!osoba||lista.some(x=>x.osoba!==osoba)||!signal||signal.aborted||dostep?.()!==true)throw Error('Tylko właściciel')
  const dodaj=(p,t,n='')=>p.appendChild(Object.assign(document.createElement(t),{textContent:n}))
  const box=dodaj(host,'section'),bar=dodaj(box,'div'),filtry={}
  bar.className='bm-pasek'
  dodaj(bar,'strong','Moje trasy · prywatne')
  for(const [k,n] of Object.entries({rok:'Rok',typ:'Aktywność',urzadzenie:'Urządzenie',start:'Rodzaj'})){
    const s=filtry[k]=dodaj(dodaj(bar,'label',n+' '),'select')
    s.add(new Option('Wszystkie',''))
    if(k==='start'){s.add(new Option('Zawody','1'));s.add(new Option('Trening','0'))}
    else for(const v of [...new Set(wybierz(lista).map(r=>k==='rok'?r.dzien?.slice(0,4):r[k]).filter(Boolean))].sort())s.add(new Option(v,v))
  }
  for(const [k,n,t] of [['miesiac','Miesiąc','month'],['od','Od','date'],['do','Do','date'],['min','Min m','number'],['max','Maks m','number']]){
    filtry[k]=dodaj(dodaj(bar,'label',n+' '),'input');filtry[k].type=t
  }
  const heat=dodaj(dodaj(bar,'label','Częstość odwiedzin '),'input')
  heat.type='checkbox'
  const msg=dodaj(box,'p'),c=dodaj(box,'canvas'),g=c.getContext('2d')
  msg.role='status';c.width=640;c.height=480;c.style.width='100%'
  c.setAttribute('aria-label','Wybrane trasy na wspólnej siatce')
  function usun(){c.width=0;box.remove();lista=[];bar.onchange=null}
  function rysuj(){
    if(signal.aborted||dostep()!==true)return usun()
    const f=Object.fromEntries(Object.entries(filtry).map(([k,i])=>[k,i.value]))
    f.start=f.start===''?undefined:f.start==='1'
    for(const k of ['min','max'])f[k]=filtry[k].valueAsNumber
    const a=wybierz(lista,f),h=historia(a),z=a.filter(r=>r.linie?.length)
    g.clearRect(0,0,640,480)
    msg.textContent='Tras z GPS: '+z.length+' / '+a.length+' aktywności. '+(h.pierwszy?'Pierwszy bieg w wyborze: '+h.pierwszy.dzien+'. Najdłuższy: '+h.najdluzszy.metry+' m. ':'')+(heat.checked?'Ciemniejsze pola oznaczają więcej różnych aktywności.':'')
    let l=Infinity,r=-Infinity,b=-Infinity,t=Infinity
    for(const row of z)for(const line of row.linie)for(const [x,y] of line){
      l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
    }
    const scale=Math.min(612/(r-l||1e-10),452/(b-t||1e-10)),hits=new Map()
    g.strokeStyle='#e65d11';g.lineWidth=2;g.globalAlpha=.72
    for(const row of z){
      const seen=new Set()
      for(const line of row.linie){
        g.beginPath()
        let prev
        for(const [x,y] of line){
          const u=320+(x-(r+l)/2)*scale,v=240+(y-(b+t)/2)*scale
          if(!heat.checked)g.lineTo(u,v)
          else if(prev){
            const [a,b]=prev,n=Math.ceil(Math.hypot(u-a,v-b)/3)||1
            for(let i=0;i<=n;i++)seen.add(Math.floor((a+(u-a)*i/n)/8)+80*Math.floor((b+(v-b)*i/n)/8))
          }
          prev=[u,v]
        }
        if(!heat.checked)g.stroke()
      }
      for(const k of seen)hits.set(k,(hits.get(k)||0)+1)
    }
    const max=Math.max(1,...hits.values())
    g.globalAlpha=1
    for(const [k,n] of hits){g.fillStyle='hsl(21 90% '+(85-54*n/max)+'%)';g.fillRect(k%80*8,Math.floor(k/80)*8,8,8)}
  }
  bar.onchange=rysuj
  signal.addEventListener('abort',usun,{once:true})
  rysuj()
  return usun
}
