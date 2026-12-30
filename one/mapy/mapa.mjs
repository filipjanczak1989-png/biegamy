// Interaktywna mapa jednego treningu. Rysuje na płótnie, bez bibliotek i bez połączeń: działa pod polityką default-src 'self' i bez sieci.
// Podkład (kafle) jest opcjonalny i przychodzi z zewnątrz. Bez niego mapa pokazuje siatkę metryczną i podziałkę, czyli nikt nie dowiaduje się, gdzie biegasz.
// Mapa nie liczy niczego o treningu: dostaje przebieg i analizę (zrodla.mjs, analiza.mjs) i tylko je pokazuje.
import {luki,polozenieW} from './analiza.mjs'
import {merkator,metrow,tor,uprosc,znaczniki,klasy,najblizszy,BARWIENIE} from './geometria.mjs'

// Jedna barwa od jasnej do ciemnej na każdą miarę; nachylenie ma dwa bieguny i szary środek. W ciemnym motywie kolejność jest odwrócona,
// żeby mocniejsza wartość zawsze bardziej odstawała od tła.
const SKALE={
  tempo:['#9dc8f7','#6aabf1','#338ced','#1b64be','#0e3d7e'],
  tetno:['#fbd0b5','#f7a777','#ee7a3c','#c6501a','#8a3209'],
  wysokosc:['#bfe6d8','#86cdb6','#45ab8d','#1f7f66','#0f5444'],
  nachylenie:['#1b64be','#84b9f3','#a9a9ae','#f08a7a','#b3261e']
}
const skala=(co,jasny)=>co==='nachylenie'||jasny?SKALE[co]:[...SKALE[co]].reverse()
const el=(p,t,tekst='',cechy={})=>{const x=document.createElement(t);if(tekst)x.textContent=tekst;for(const [k,v] of Object.entries(cechy))x.setAttribute(k,v);p.append(x);return x}
export const zegar=s=>{s=Math.round(s);const g=Math.floor(s/3600),m=Math.floor(s%3600/60);return (g?g+':'+String(m).padStart(2,'0'):m)+':'+String(s%60).padStart(2,'0')}
const ile=(x,n=0)=>x.toLocaleString('pl-PL',{minimumFractionDigits:n,maximumFractionDigits:n})
export const wartosc=(co,v)=>co==='tempo'?zegar(v)+'/km':co==='nachylenie'?ile(v,1)+'%':ile(v)+(co==='tetno'?'':' m')
const KROKI=[5,10,20,50,100,200,500,1000,2000,5000,10000,20000,50000]

export function mapaTrasy(host,{przebieg:p,analiza:a,podklad=null,barwa='jednolita',strefy=[],opis='Mapa trasy'}){
  host.classList.add('mapa-trasy')
  host.replaceChildren()
  const rama=el(host,'div','',{class:'mapa-rama'}),plotno=el(rama,'canvas','',{tabindex:'0',role:'img'}),g=plotno.getContext('2d')
  const przyciski=el(rama,'div','',{class:'mapa-przyciski',role:'group','aria-label':'Sterowanie mapą'})
  const podpowiedz=el(rama,'p','',{class:'mapa-podpowiedz',hidden:''})
  const legenda=el(host,'div','',{class:'mapa-legenda'})
  const zL=luki(p),T=tor(p,zL),km=znaczniki(p,1000,zL),s={barwa,zaznaczenie:null,wskaz:null,strefy,W:0,H:0,dpr:1,sx:.5,sy:.5,k:1,klasy:null,czeka:false}
  const stopy=a.postoje.filter(x=>x.miejsce).map(x=>({...x,m:merkator(x.miejsce.lat,x.miejsce.lon)}))
  const granice=a.okrazenia.slice(0,-1).map(x=>({nr:x.nr,q:polozenieW(p,x.do,zL)})).filter(x=>x.q).map(x=>({...x,m:merkator(x.q.lat,x.q.lon)}))
  const kmM=km.filter(x=>x.miejsce).map(x=>({...x,m:merkator(x.miejsce.lat,x.miejsce.lon)}))
  const mNaJ=T.n?metrow(T.szerokosc):1,uproszczone=new Map,kafle=new Map
  plotno.setAttribute('aria-label',opis+(T.n?'. '+ile((p.metry??0)/1000,2)+' km, '+T.odcinki.length+(T.odcinki.length===1?' odcinek ciągły':' odcinki ciągłe')+(zL.length?', luki położenia: '+zL.length:'')+'. Strzałki przesuwają, plus i minus przybliżają, zero pokazuje całość.':'. Ten trening nie ma śladu GPS.'))

  const X=x=>(x-s.sx)*s.k+s.W/2,Y=y=>(y-s.sy)*s.k+s.H/2
  const granicaK=()=>T.ramka?[Math.min(s.W/Math.max(T.ramka.x1-T.ramka.x0,1e-9),s.H/Math.max(T.ramka.y1-T.ramka.y0,1e-9))*.12,mNaJ/.15]:[1,1]
  function dopasuj(){
    if(!T.ramka||!s.W)return
    const r=T.ramka,zapas=Math.min(56,s.W*.12)
    s.sx=(r.x0+r.x1)/2;s.sy=(r.y0+r.y1)/2
    s.k=Math.min((s.W-2*zapas)/Math.max(r.x1-r.x0,30/mNaJ),(s.H-2*zapas)/Math.max(r.y1-r.y0,30/mNaJ))
    rysuj()
  }
  function przybliz(razy,px=s.W/2,py=s.H/2){
    const [min,max]=granicaK(),k=Math.max(min,Math.min(max,s.k*razy)),mx=s.sx+(px-s.W/2)/s.k,my=s.sy+(py-s.H/2)/s.k
    s.sx=mx-(px-s.W/2)/k;s.sy=my-(py-s.H/2)/k;s.k=k
    rysuj()
  }
  const przesun=(dx,dy)=>{s.sx-=dx/s.k;s.sy-=dy/s.k;rysuj()}
  function linie(){
    const klucz=Math.round(Math.log2(s.k)*2)+'/'+s.barwa
    if(uproszczone.has(klucz))return uproszczone.get(klucz)
    const tol=.6/2**(Math.round(Math.log2(s.k)*2)/2),w=[],kl=s.klasy?.klasa
    for(const [od,koniec] of T.odcinki){
      // Każdy kawałek o jednej klasie barwy upraszczamy osobno, więc granica koloru nigdy nie wędruje.
      for(let i=od;i<=koniec;){
        let j=i
        while(j<koniec&&(!kl||kl[j+1]===kl[i]))j++
        const b=Math.min(koniec,j+1)
        w.push({klasa:kl?kl[i]:0,pkt:uprosc(T.x,T.y,i,b,tol)})
        if(b===koniec)break
        i=b
      }
    }
    if(uproszczone.size>24)uproszczone.clear()
    uproszczone.set(klucz,w)
    return w
  }
  const barwy=()=>{
    const c=getComputedStyle(host),v=n=>c.getPropertyValue(n).trim(),jasny=getComputedStyle(document.documentElement).colorScheme.includes('light')
    return {jasny,tlo:v('--papier2')||'#212226',karta:v('--papier')||'#151619',linia:v('--linia')||'#35353a',tekst:v('--ds-ink')||'#fcf9f1',cichy:v('--cichy')||'#bcbcc3',znak:v('--ds-mark')||'#e8561e',
      brak:jasny?'#8d8d94':'#77777f',obrys:jasny?'#ffffff':'#07070a'}
  }
  function rysuj(){
    if(s.czeka)return
    s.czeka=true
    requestAnimationFrame(()=>{s.czeka=false;maluj()})
  }
  function maluj(){
    if(!s.W)return
    const B=barwy(),d=s.dpr
    g.setTransform(d,0,0,d,0,0)
    g.fillStyle=B.tlo;g.fillRect(0,0,s.W,s.H)
    g.lineJoin='round';g.lineCap='round';g.font='600 12px Arial,"Segoe UI",sans-serif';g.textBaseline='middle'
    if(!T.n){g.fillStyle=B.cichy;g.textAlign='center';g.fillText('Ten trening nie ma śladu GPS.',s.W/2,s.H/2-9);g.fillText('Liczby i wykresy poniżej powstały z pozostałych pomiarów.',s.W/2,s.H/2+11);return}
    // Podkład albo siatka.
    const mNaPx=mNaJ/s.k
    if(podklad){
      const z=Math.max(podklad.min??0,Math.min(podklad.maks??19,Math.round(Math.log2(s.k/256)))),n=2**z,bok=s.k/n
      for(let kx=Math.floor((s.sx-s.W/2/s.k)*n);kx<=Math.floor((s.sx+s.W/2/s.k)*n);kx++)for(let ky=Math.floor((s.sy-s.H/2/s.k)*n);ky<=Math.floor((s.sy+s.H/2/s.k)*n);ky++){
        if(kx<0||ky<0||kx>=n||ky>=n)continue
        const adres=podklad.adres(z,kx,ky,B.jasny)
        let o=kafle.get(adres)
        if(!o){o=new Image;o.onload=rysuj;o.onerror=()=>{o.blad=true};o.src=adres;if(kafle.size>400)kafle.clear();kafle.set(adres,o)}
        if(o.complete&&o.naturalWidth&&!o.blad)g.drawImage(o,X(kx/n),Y(ky/n),bok+.5,bok+.5)
      }
    }else{
      const krok=KROKI.find(k=>k/mNaPx>=64)??KROKI.at(-1),j=krok/mNaJ
      g.strokeStyle=B.linia;g.lineWidth=1;g.globalAlpha=.55;g.beginPath()
      for(let x=Math.floor((s.sx-s.W/2/s.k)/j)*j;X(x)<s.W;x+=j){g.moveTo(Math.round(X(x))+.5,0);g.lineTo(Math.round(X(x))+.5,s.H)}
      for(let y=Math.floor((s.sy-s.H/2/s.k)/j)*j;Y(y)<s.H;y+=j){g.moveTo(0,Math.round(Y(y))+.5);g.lineTo(s.W,Math.round(Y(y))+.5)}
      g.stroke();g.globalAlpha=1
    }
    // Strefy prywatne: widzi je tylko właściciel, na swoim urządzeniu.
    for(const z of s.strefy){
      const [zx,zy]=merkator(z.lat,z.lon),r=z.promien/mNaPx
      g.beginPath();g.arc(X(zx),Y(zy),r,0,7);g.fillStyle=B.cichy;g.globalAlpha=.14;g.fill();g.globalAlpha=1
      g.setLineDash([6,5]);g.strokeStyle=B.cichy;g.lineWidth=1.5;g.stroke();g.setLineDash([])
      if(r>=56){g.fillStyle=B.tekst;g.textAlign='center';g.fillText('Strefa prywatna',X(zx),Y(zy)+r*.55)}
    }
    // Luki: tu nie znamy drogi. Linia przerywana łączy ostatnie i pierwsze znane miejsce. Strefy ukrytej nie łączymy niczym.
    g.setLineDash([3,7]);g.strokeStyle=B.brak;g.lineWidth=2.5
    for(const q of T.luki)if(q.a&&q.b&&q.rodzaj!=='ukryte'){g.beginPath();g.moveTo(X(q.a[0]),Y(q.a[1]));g.lineTo(X(q.b[0]),Y(q.b[1]));g.stroke()}
    g.setLineDash([])
    // Trasa.
    const L=linie(),kolory=s.klasy?skala(s.barwa,B.jasny):[B.znak],wyb=s.zaznaczenie
    const sciezka=(pkt,od=-Infinity,koniec=Infinity)=>{
      let rys=false
      g.beginPath()
      for(const i of pkt){
        if(T.t[i]<od||T.t[i]>koniec){rys=false;continue}
        if(rys)g.lineTo(X(T.x[i]),Y(T.y[i]));else g.moveTo(X(T.x[i]),Y(T.y[i]))
        rys=true
      }
    }
    const warstwa=(grubosc,od,koniec)=>{
      g.strokeStyle=B.obrys;g.lineWidth=grubosc+3
      for(const o of L){sciezka(o.pkt,od,koniec);g.stroke()}
      g.lineWidth=grubosc
      for(const o of L){g.strokeStyle=o.klasa<0?B.brak:kolory[o.klasa]??kolory[0];sciezka(o.pkt,od,koniec);g.stroke()}
    }
    if(wyb){g.globalAlpha=.3;warstwa(4);g.globalAlpha=1;warstwa(6,wyb[0],wyb[1])}
    else warstwa(4.5)
    // Znaczniki. Kolejność ważności: start i meta, postoje, pełne dziesiątki, piątki, reszta kilometrów. Znacznik, który zasłoniłby ważniejszy, znika.
    const zajete=[]
    const wolne=(x,y,r)=>x>-20&&y>-20&&x<s.W+20&&y<s.H+20&&zajete.every(([a,b,c])=>Math.hypot(a-x,b-y)>=r+c+3)&&(zajete.push([x,y,r]),true)
    const kolo=(x,y,r,tlo,obrys,napis,kolorNapisu)=>{
      g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=tlo;g.fill();g.lineWidth=2;g.strokeStyle=obrys;g.stroke()
      if(napis){g.fillStyle=kolorNapisu;g.textAlign='center';g.fillText(napis,x,y+.5)}
    }
    const a0=[X(T.x[0]),Y(T.y[0])],a1=[X(T.x[T.n-1]),Y(T.y[T.n-1])],razem=Math.hypot(a0[0]-a1[0],a0[1]-a1[1])<24
    const pozniej=[]
    // Gdy początek albo koniec trasy jest ukryty, znacznika startu albo mety nie ma: pierwszy widoczny punkt nie jest startem.
    const ukrytyStart=p.ukryte?.some(q=>q.od<=p.probki[0].t+1),ukrytaMeta=p.ukryte?.some(q=>q.do>=p.czas-1)
    if(!ukrytyStart){wolne(a0[0]-(razem?13:0),a0[1],12);pozniej.push(()=>kolo(a0[0]-(razem?13:0),a0[1],12,B.znak,B.obrys,'S','#fff'))}
    if(!ukrytaMeta){wolne(a1[0]+(razem?13:0),a1[1],12);pozniej.push(()=>kolo(a1[0]+(razem?13:0),a1[1],12,B.tekst,B.obrys,'M',B.karta))}
    for(const q of stopy){
      const x=X(q.m[0]),y=Y(q.m[1])
      if(wolne(x,y,9))pozniej.push(()=>{g.fillStyle=B.karta;g.strokeStyle=B.tekst;g.lineWidth=2;g.beginPath();g.roundRect(x-9,y-9,18,18,4);g.fill();g.stroke();g.fillStyle=B.tekst;g.fillRect(x-4,y-4.5,2.6,9);g.fillRect(x+1.4,y-4.5,2.6,9)})
    }
    for(const krok of [10,5,2,1])for(const q of kmM){
      const nr=Math.round(q.metry/1000)
      if(nr%krok||krok<10&&nr%(krok===5?10:krok===2?5:2)===0&&krok!==1)continue
      const x=X(q.m[0]),y=Y(q.m[1]),r=nr>99?13:10.5
      if(!q.rys&&wolne(x,y,r)){q.rys=true;pozniej.push(()=>kolo(x,y,r,B.karta,B.tekst,String(nr),B.tekst))}
    }
    for(const q of kmM)q.rys=false
    for(const q of granice){const x=X(q.m[0]),y=Y(q.m[1]);if(wolne(x,y,4))pozniej.push(()=>kolo(x,y,4,B.tekst,B.obrys))}
    for(const f of pozniej.reverse())f()
    // Wskazany punkt.
    if(s.wskaz!==null){
      const q=polozenieW(p,s.wskaz,zL)
      if(q){const [x,y]=merkator(q.lat,q.lon);kolo(X(x),Y(y),8,B.znak,'#fff')}
    }
    // Podziałka.
    const krok=KROKI.find(k=>k/mNaPx>=70)??KROKI.at(-1),dl=krok/mNaPx
    g.fillStyle=B.karta;g.globalAlpha=.86;g.beginPath();g.roundRect(10,s.H-34,dl+62,24,6);g.fill();g.globalAlpha=1
    g.strokeStyle=B.tekst;g.lineWidth=2;g.beginPath();g.moveTo(18,s.H-26);g.lineTo(18,s.H-19);g.lineTo(18+dl,s.H-19);g.lineTo(18+dl,s.H-26);g.stroke()
    g.fillStyle=B.tekst;g.textAlign='left';g.fillText(krok>=1000?krok/1000+' km':krok+' m',26+dl,s.H-22)
    if(podklad?.opis){g.font='11px Arial,sans-serif';const w=g.measureText(podklad.opis).width;g.fillStyle=B.karta;g.globalAlpha=.86;g.fillRect(s.W-w-12,s.H-20,w+12,20);g.globalAlpha=1;g.fillStyle=B.tekst;g.fillText(podklad.opis,s.W-w-6,s.H-10)}
  }
  function opiszLegende(){
    legenda.replaceChildren()
    if(!T.n)return
    const B=barwy(),pozycja=(kolor,napis,styl='')=>{const x=el(legenda,'span','',{class:'mapa-pozycja'});el(x,'i').style.cssText='background:'+kolor+';'+styl;el(x,'span',napis)}
    if(s.klasy){
      const k=skala(s.barwa,B.jasny),gr=s.klasy.granice
      el(legenda,'b',s.klasy.opis)
      for(let i=0;i<k.length;i++)pozycja(k[i],wartosc(s.barwa,gr[i])+' – '+wartosc(s.barwa,gr[i+1]))
      if(s.klasy.pokrycie<.999)pozycja(B.brak,'brak pomiaru ('+ile((1-s.klasy.pokrycie)*100)+'% trasy)')
    }else if(s.barwa!=='jednolita')el(legenda,'b',BARWIENIE[s.barwa].opis+': ten trening nie ma tego pomiaru, więc trasa ma jeden kolor.')
    if(zL.some(q=>q.rodzaj!=='ukryte'))pozycja('none','luka: droga nieznana','border-top:3px dotted '+B.brak+';height:0;border-radius:0')
    if(stopy.length)pozycja(B.karta,'postój','border:2px solid '+B.tekst+';border-radius:4px')
    if(p.ukryte?.length)pozycja('none','część trasy ukryta (strefa prywatna)')
  }
  function ustaw(z={}){
    if('barwa' in z&&z.barwa!==s.barwa||!('klasyGotowe' in s)){
      s.barwa=z.barwa??s.barwa;s.klasyGotowe=true
      const k=s.barwa==='jednolita'||!T.n?null:klasy(p,s.barwa)
      s.klasy=k?.stan==='policzone'?k:null
      opiszLegende()
    }
    if('zaznaczenie' in z)s.zaznaczenie=z.zaznaczenie
    if('wskaz' in z)s.wskaz=z.wskaz
    if('strefy' in z)s.strefy=z.strefy
    rysuj()
  }
  // ── Sterowanie ──
  for(const [znak,nazwa,f] of [['+','Przybliż',()=>przybliz(1.6)],['−','Oddal',()=>przybliz(1/1.6)],['⤢','Pokaż całą trasę',dopasuj]]){const b=el(przyciski,'button',znak,{type:'button','aria-label':nazwa,title:nazwa});b.addEventListener('click',f)}
  const palce=new Map
  let ruszone=0,rozstaw=null
  const miejsce=e=>{const r=plotno.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
  const wskazPrzy=(e,stale)=>{
    if(!T.n)return
    const [x,y]=miejsce(e),n=najblizszy(T,s.sx+(x-s.W/2)/s.k,s.sy+(y-s.H/2)/s.k),blisko=n.odleglosc*s.k<=(e.pointerType==='touch'?30:18)
    host.dispatchEvent(new CustomEvent('mapa-wskaz',{detail:{t:blisko?T.t[n.i]:null,stale}}))
  }
  plotno.addEventListener('pointerdown',e=>{plotno.setPointerCapture(e.pointerId);palce.set(e.pointerId,miejsce(e));ruszone=0;rozstaw=null})
  plotno.addEventListener('pointermove',e=>{
    if(!palce.has(e.pointerId)){if(e.pointerType==='mouse')wskazPrzy(e,false);return}
    const [x,y]=miejsce(e),[px,py]=palce.get(e.pointerId)
    palce.set(e.pointerId,[x,y])
    if(palce.size===1){ruszone+=Math.abs(x-px)+Math.abs(y-py);przesun(x-px,y-py)}
    else if(palce.size===2){
      const [a,b]=[...palce.values()],r=Math.hypot(a[0]-b[0],a[1]-b[1]),sx=(a[0]+b[0])/2,sy=(a[1]+b[1])/2
      if(rozstaw){przesun((x-px)/2,(y-py)/2);przybliz(r/rozstaw,sx,sy)}
      rozstaw=r;ruszone=99
    }
  })
  const pusc=e=>{if(palce.delete(e.pointerId)&&ruszone<6&&e.type==='pointerup')wskazPrzy(e,true);rozstaw=null}
  plotno.addEventListener('pointerup',pusc);plotno.addEventListener('pointercancel',pusc)
  plotno.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&!palce.size)host.dispatchEvent(new CustomEvent('mapa-wskaz',{detail:{t:null,stale:false}}))})
  plotno.addEventListener('dblclick',e=>przybliz(1.8,...miejsce(e)))
  // Kółko przybliża dopiero z klawiszem Ctrl albo gdy mapa ma fokus. Inaczej przewijanie strony utykałoby na mapie.
  let gasnie
  plotno.addEventListener('wheel',e=>{
    if(!e.ctrlKey&&!e.metaKey&&document.activeElement!==plotno){podpowiedz.textContent='Przytrzymaj Ctrl i kręć kółkiem albo kliknij mapę, żeby przybliżać.';podpowiedz.hidden=false;clearTimeout(gasnie);gasnie=setTimeout(()=>{podpowiedz.hidden=true},1600);return}
    e.preventDefault();przybliz(Math.exp(-e.deltaY*(e.ctrlKey?.01:.0018)),...miejsce(e))
  },{passive:false})
  plotno.addEventListener('keydown',e=>{
    const f={ArrowLeft:()=>przesun(60,0),ArrowRight:()=>przesun(-60,0),ArrowUp:()=>przesun(0,60),ArrowDown:()=>przesun(0,-60),'+':()=>przybliz(1.5),'=':()=>przybliz(1.5),'-':()=>przybliz(1/1.5),'0':dopasuj}[e.key]
    if(f){e.preventDefault();f()}
  })
  const obserwator=new ResizeObserver(()=>{
    const r=plotno.getBoundingClientRect(),pierwszy=!s.W
    if(!r.width||!r.height)return
    s.dpr=Math.min(3,window.devicePixelRatio||1)
    const skalaStara=s.W?Math.min(r.width/s.W,r.height/s.H):1
    s.W=r.width;s.H=r.height;plotno.width=Math.round(r.width*s.dpr);plotno.height=Math.round(r.height*s.dpr)
    if(pierwszy)dopasuj();else{s.k*=skalaStara;rysuj()}
  })
  obserwator.observe(plotno)
  const motyw=()=>{opiszLegende();rysuj()}
  document.addEventListener('change',motyw)
  ustaw({})
  return {ustaw,dopasuj,przybliz,stan:()=>({srodek:[s.sx,s.sy],skala:s.k,metrowNaPiksel:mNaJ/s.k,barwa:s.barwa,punktow:T.n,rysowanych:linie().reduce((n,o)=>n+o.pkt.length,0),odcinkow:T.odcinki.length,luk:T.luki.length}),
    zniszcz(){obserwator.disconnect();document.removeEventListener('change',motyw);host.replaceChildren()}}
}
