// Interaktywna mapa jednego treningu. Trasę rysuje na płótnie, bez bibliotek i bez połączeń: działa pod polityką default-src 'self' i bez sieci.
// Tryb prywatny (domyślny) pokazuje siatkę metryczną i podziałkę, czyli nikt nie dowiaduje się, gdzie biegasz.
// Podkład online (podklad.mjs) wchodzi pod płótno dopiero po zgodzie osoby i dostaje od mapy samą kamerę: środek i przybliżenie.
// Mapa nie liczy niczego o treningu: dostaje przebieg i analizę (zrodla.mjs, analiza.mjs) i tylko je pokazuje.
import {luki,polozenieW} from './analiza.mjs'
import {merkator,zMerkatora,metrow,tor,uprosc,znaczniki,klasy,najblizszy,BARWIENIE} from './geometria.mjs'

// Jedna barwa na każdą miarę, od słabej do mocnej wartości; nachylenie ma dwa bieguny i szary środek. Każdy motyw ma własne stopnie:
// mocniejsza wartość zawsze bardziej odstaje od tła, a każdy stopień ma co najmniej 3:1 kontrastu z tłem mapy albo z obrysem trasy.
// Barwy są ciepłe i ziemiste, bo woda, zieleń i drogi podkładu są chłodne i szare.
export const SKALE={
  jasny:{tempo:['#f4b65a','#ee8a2c','#dd5a17','#b0340f','#701708'],tetno:['#ee9cc6','#dd67a6','#c13a88','#8f1f66','#560f3e'],wysokosc:['#d9bd85','#bf9556','#9c7036','#734d1f','#45290c'],nachylenie:['#1857a8','#6aa6ea','#8e8e95','#ea7a69','#a81f18']},
  ciemny:{tempo:['#b4471a','#dd6a22','#f6923a','#ffbf6b','#ffe7b0'],tetno:['#a03a7c','#c9589c','#e680b9','#f5acd2','#fddcec'],wysokosc:['#8a6535','#ab854c','#c9a66f','#e2c898','#f5e8cb'],nachylenie:['#3d86e0','#9cc6f5','#9a9aa2','#f59a8b','#e0483d']}
}
const skala=(co,jasny)=>SKALE[jasny?'jasny':'ciemny'][({predkosc:'tempo',kadencja:'tetno'})[co]??co]
const el=(p,t,tekst='',cechy={})=>{const x=document.createElement(t);if(tekst)x.textContent=tekst;for(const [k,v] of Object.entries(cechy))x.setAttribute(k,v);p.append(x);return x}
export const zegar=s=>{s=Math.round(s);const g=Math.floor(s/3600),m=Math.floor(s%3600/60);return (g?g+':'+String(m).padStart(2,'0'):m)+':'+String(s%60).padStart(2,'0')}
const ile=(x,n=0)=>x.toLocaleString('pl-PL',{minimumFractionDigits:n,maximumFractionDigits:n})
export const wartosc=(co,v)=>co==='predkosc'?ile(v,1):co==='kadencja'?ile(v):co==='tempo'?zegar(v)+' min/km':co==='nachylenie'?ile(v,1)+'%':ile(v)+(co==='tetno'?'':' m')
const KROKI=[5,10,20,50,100,200,500,1000,2000,5000,10000,20000,50000]

export function mapaTrasy(host,{przebieg:p,analiza:a,podklad=null,barwa='jednolita',strefy=[],opis='Mapa trasy',pamiec=null,klucz=null}){
  host.classList.add('mapa-trasy')
  host.replaceChildren()
  const rama=el(host,'div','',{class:'mapa-rama'}),warstwaTla=el(rama,'div','',{class:'mapa-tlo','aria-hidden':'true'}),plotno=el(rama,'canvas','',{tabindex:'0',role:'img'}),g=plotno.getContext('2d')
  const przyciski=el(rama,'div','',{class:'mapa-przyciski',role:'group','aria-label':'Sterowanie mapą'})
  const podpowiedz=el(rama,'p','',{class:'mapa-podpowiedz',hidden:''})
  const legenda=el(host,'div','',{class:'mapa-legenda'})
  const zL=luki(p),T=tor(p,zL),km=znaczniki(p,1000,zL),s={barwa,zaznaczenie:null,wskaz:null,przejscie:null,strefy,tlo:null,warstwy:{kilometry:true,okrazenia:true,postoje:true,kierunek:true},W:0,H:0,dpr:1,sx:.5,sy:.5,k:1,klasy:null,czeka:false,ruch:0}
  const stopy=a.postoje.filter(x=>x.miejsce).map(x=>({...x,m:merkator(x.miejsce.lat,x.miejsce.lon)}))
  const granice=a.okrazenia.slice(0,-1).map(x=>({nr:x.nr,q:polozenieW(p,x.do,zL)})).filter(x=>x.q).map(x=>({...x,m:merkator(x.q.lat,x.q.lon)}))
  const kmM=km.filter(x=>x.miejsce).map(x=>({...x,m:merkator(x.miejsce.lat,x.miejsce.lon)}))
  const mNaJ=T.n?metrow(T.szerokosc):1,uproszczone=new Map,kafle=new Map
  plotno.setAttribute('aria-label',opis+(T.n?'. '+ile((p.metry??0)/1000,2)+' km, '+T.odcinki.length+(T.odcinki.length===1?' odcinek ciągły':' odcinki ciągłe')+(zL.length?', luki położenia: '+zL.length:'')+'. Strzałki przesuwają, plus i minus przybliżają, zero pokazuje całość.':'. Ten trening nie ma śladu GPS.'))

  const X=x=>(x-s.sx)*s.k+s.W/2,Y=y=>(y-s.sy)*s.k+s.H/2
  const granicaK=()=>T.ramka?[Math.min(s.W/Math.max(T.ramka.x1-T.ramka.x0,1e-9),s.H/Math.max(T.ramka.y1-T.ramka.y0,1e-9))*.12,mNaJ/.15]:[1,1]
  // Płynne przejście kamery: przyciski, klawisze, podwójne dotknięcie i dopasowanie. Gesty ciągłe (palec, kółko) ustawiają kamerę od razu.
  const spokojnie=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
  function lec(sx,sy,k,ms=240){
    const nr=++s.ruch,a={sx:s.sx,sy:s.sy,k:s.k},od=performance.now()
    if(spokojnie||!ms){s.cel=null;s.sx=sx;s.sy=sy;s.k=k;rysuj();return}
    // Kolejne polecenie w trakcie przejścia liczy się od celu poprzedniego, więc szybkie „w prawo, minus” daje oba ruchy, a nie tylko ostatni.
    s.cel={sx,sy,k}
    const krok=teraz=>{
      if(nr!==s.ruch)return
      const u=Math.min(1,(teraz-od)/ms),e=1-(1-u)**3
      s.k=a.k*(k/a.k)**e
      // Środek jedzie tak, żeby punkt zaczepienia stał w miejscu przez całe przejście, a nie tylko na jego końcu.
      const w=k===a.k?e:(1/a.k-1/s.k)/(1/a.k-1/k)
      s.sx=a.sx+(sx-a.sx)*w;s.sy=a.sy+(sy-a.sy)*w
      rysuj()
      if(u<1)requestAnimationFrame(krok);else s.cel=null
    }
    requestAnimationFrame(krok)
  }
  function dopasuj(zakres,ms=240){
    if(!T.ramka||!s.W)return
    let r=T.ramka
    if(Array.isArray(zakres)){
      let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity
      for(let i=0;i<T.n;i++)if(T.t[i]>=zakres[0]&&T.t[i]<=zakres[1]){x0=Math.min(x0,T.x[i]);x1=Math.max(x1,T.x[i]);y0=Math.min(y0,T.y[i]);y1=Math.max(y1,T.y[i])}
      if(x0<=x1)r={x0,x1,y0,y1}
    }
    const zapas=Math.min(56,s.W*.12),min=(Array.isArray(zakres)?120:30)/mNaJ
    lec((r.x0+r.x1)/2,(r.y0+r.y1)/2,Math.min((s.W-2*zapas)/Math.max(r.x1-r.x0,min),(s.H-2*zapas)/Math.max(r.y1-r.y0,min)),ms)
  }
  function przybliz(razy,px=s.W/2,py=s.H/2,ms=0){
    const b=s.cel??s,[min,max]=granicaK(),k=Math.max(min,Math.min(max,b.k*razy)),mx=b.sx+(px-s.W/2)/b.k,my=b.sy+(py-s.H/2)/b.k
    lec(mx-(px-s.W/2)/k,my-(py-s.H/2)/k,k,ms)
  }
  const przesun=(dx,dy,ms=0)=>{const b=s.cel??s;lec(b.sx-dx/b.k,b.sy-dy/b.k,b.k,ms)}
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
        const pkt=uprosc(T.x,T.y,i,b,tol)
        // Granice są zmierzonymi próbkami, nawet gdy znikają po uproszczeniu prostej.
        if(s.zaznaczenie){
          for(const t of s.zaznaczenie){
            let l=i,r=b
            while(l<r){const mid=(l+r)>>>1;if(T.t[mid]<t)l=mid+1;else r=mid}
            if(T.t[l]===t&&!pkt.includes(l))pkt.push(l)
          }
          pkt.sort((a,b)=>a-b)
        }
        w.push({klasa:kl?kl[i]:0,pkt})
        if(b===koniec)break
        i=b
      }
    }
    if(uproszczone.size>24)uproszczone.clear()
    uproszczone.set(klucz,w)
    return w
  }
  const barwy=()=>{
    // Dwie jasności: motyw aplikacji (ramki, znaczniki, napisy) i jasność samej mapy (barwy i rant trasy). Night jest ciemny także w jasnej aplikacji.
    const c=getComputedStyle(host),v=n=>c.getPropertyValue(n).trim(),motyw=getComputedStyle(document.documentElement).colorScheme.includes('light'),jasny=s.tlo?s.tlo.jasny(motyw):motyw
    return {jasny,motyw,tlo:v('--papier2')||'#212226',karta:v('--papier')||'#151619',linia:v('--linia')||'#35353a',tekst:v('--ds-ink')||'#fcf9f1',cichy:v('--cichy')||'#bcbcc3',znak:v('--ds-mark')||'#e8561e',
      brak:jasny?'#6f7078':'#9a9ba3',obrys:jasny?'#ffffff':'#07070a',rant:jasny?'#1b1c20':'#000000'}
  }
  function rysuj(){
    if(s.czeka)return
    s.czeka=true
    requestAnimationFrame(()=>{s.czeka=false;maluj()})
  }
  function maluj(){
    if(!s.W)return
    if(klucz&&T.n)pamiec?.set('widok:'+klucz,{sx:s.sx,sy:s.sy,k:s.k})
    const B=barwy(),d=s.dpr
    g.setTransform(d,0,0,d,0,0)
    // Podkład online leży pod płótnem. Dopóki nie ma na nim ani jednego kafla, zostaje widok prywatny.
    const zTlem=!!T.n&&!!s.tlo?.kamera(zMerkatora(s.sx,s.sy),Math.log2(s.k/512),B.motyw)
    if(zTlem)g.clearRect(0,0,s.W,s.H);else{g.fillStyle=B.tlo;g.fillRect(0,0,s.W,s.H)}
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
    }else if(!zTlem){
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
    // Nie rysuj nawet linii przerywanej przez brak pomiaru.
    // Trasa.
    // Przy barwieniu odcinkami praca idzie na wierzch, żeby na okrążeniach nie ginęła pod przerwami.
    const L=s.klasy?.odcinki?[...linie()].sort((x,y)=>y.klasa-x.klasa):linie(),kolory=s.klasy?.odcinki?[B.znak,B.brak]:s.klasy?skala(s.barwa,B.jasny):[B.znak],wyb=s.zaznaczenie
    const sciezka=(pkt,od=-Infinity,koniec=Infinity)=>{
      let rys=false
      g.beginPath()
      for(const i of pkt){
        if(T.t[i]<od||T.t[i]>koniec){rys=false;continue}
        if(rys)g.lineTo(X(T.x[i]),Y(T.y[i]));else g.moveTo(X(T.x[i]),Y(T.y[i]))
        rys=true
      }
    }
    // Trzy przejścia: jasna poświata oddziela trasę od podkładu, ciemny rant od poświaty, a na wierzchu idzie kolor.
    const warstwa=(grubosc,od,koniec)=>{
      g.strokeStyle=B.obrys;g.lineWidth=grubosc+(zTlem?6:4);g.globalAlpha*=zTlem?.9:.55
      for(const o of L){sciezka(o.pkt,od,koniec);g.stroke()}
      g.globalAlpha/=zTlem?.9:.55
      g.strokeStyle=B.rant;g.lineWidth=grubosc+2
      for(const o of L){sciezka(o.pkt,od,koniec);g.stroke()}
      g.lineWidth=grubosc
      for(const o of L){g.strokeStyle=o.klasa<0?B.brak:kolory[o.klasa]??kolory[0];sciezka(o.pkt,od,koniec);g.stroke()}
    }
    // Grubość idzie za przybliżeniem: cienka przy całym maratonie, gruba przy jednym zakręcie.
    const gr=Math.max(3.4,Math.min(7,3.4+(Math.log2(s.k/512)-12)*.62))
    if(wyb){g.globalAlpha=.38;warstwa(gr-.8);g.globalAlpha=1;warstwa(gr+2,wyb[0],wyb[1])}
    else warstwa(gr)
    // Strzałki kierunku co około 150 pikseli: na pętlach i nawrotach widać, w którą stronę szedł bieg.
    g.strokeStyle=B.jasny?'#ffffff':'#000000';g.lineWidth=1.6;g.globalAlpha=.9
    // Na okrążeniach strzałki z kolejnych przejść trafiałyby obok siebie. Jedna na 70 pikseli w każdą stronę wystarczy.
    let doStrzalki=75
    const strzalki=[]
    if(s.warstwy.kierunek)for(const o of L){
      for(let j=1;j<o.pkt.length;j++){
        const ax=X(T.x[o.pkt[j-1]]),ay=Y(T.y[o.pkt[j-1]]),bx=X(T.x[o.pkt[j]]),by=Y(T.y[o.pkt[j]]),dl=Math.hypot(bx-ax,by-ay)
        if(dl<1e-6)continue
        if(wyb&&(T.t[o.pkt[j]]<wyb[0]||T.t[o.pkt[j-1]]>wyb[1])){doStrzalki=75;continue}
        for(;doStrzalki<=dl;doStrzalki+=150){
          const u=doStrzalki/dl,x=ax+(bx-ax)*u,y=ay+(by-ay)*u,kx=(bx-ax)/dl,ky=(by-ay)/dl
          if(x<-8||y<-8||x>s.W+8||y>s.H+8||strzalki.some(([a,b])=>Math.abs(a-x)<70&&Math.abs(b-y)<70))continue
          strzalki.push([x,y])
          g.beginPath();g.moveTo(x-kx*2.2-ky*2.6,y-ky*2.2+kx*2.6);g.lineTo(x+kx*1.8,y+ky*1.8);g.lineTo(x-kx*2.2+ky*2.6,y-ky*2.2-kx*2.6);g.stroke()
        }
        doStrzalki-=dl
      }
    }
    g.globalAlpha=1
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
    const ukrytyStart=T.t[0]>0||p.ukryte?.some(q=>q.od<=p.probki[0].t+1),ukrytaMeta=T.t[T.n-1]<p.czas||p.ukryte?.some(q=>q.do>=p.czas-1)
    if(!ukrytyStart){wolne(a0[0]-(razem?13:0),a0[1],12);pozniej.push(()=>kolo(a0[0]-(razem?13:0),a0[1],12,B.znak,B.obrys,'S','#fff'))}
    if(!ukrytaMeta){wolne(a1[0]+(razem?13:0),a1[1],12);pozniej.push(()=>kolo(a1[0]+(razem?13:0),a1[1],12,B.tekst,B.obrys,'M',B.karta))}
    if(s.warstwy.postoje)for(const q of stopy){
      const x=X(q.m[0]),y=Y(q.m[1])
      if(wolne(x,y,9))pozniej.push(()=>{g.fillStyle=B.karta;g.strokeStyle=B.tekst;g.lineWidth=2;g.beginPath();g.roundRect(x-9,y-9,18,18,4);g.fill();g.stroke();g.fillStyle=B.tekst;g.fillRect(x-4,y-4.5,2.6,9);g.fillRect(x+1.4,y-4.5,2.6,9)})
    }
    if(s.warstwy.kilometry)for(const krok of [10,5,2,1])for(const q of kmM){
      const nr=Math.round(q.metry/1000)
      if(nr%krok||krok<10&&nr%(krok===5?10:krok===2?5:2)===0&&krok!==1)continue
      const x=X(q.m[0]),y=Y(q.m[1]),r=nr>99?13:10.5
      if(!q.rys&&wolne(x,y,r)){q.rys=true;pozniej.push(()=>kolo(x,y,r,B.karta,B.tekst,String(nr),B.tekst))}
    }
    for(const q of kmM)q.rys=false
    if(s.warstwy.okrazenia)for(const q of granice){const x=X(q.m[0]),y=Y(q.m[1]);if(wolne(x,y,4))pozniej.push(()=>kolo(x,y,4,B.tekst,B.obrys))}
    for(const f of pozniej.reverse())f()
    if(wyb)for(const [i,t] of wyb.entries()){
      const q=polozenieW(p,t,zL)
      if(!q)continue
      const [x,y]=merkator(q.lat,q.lon)
      kolo(X(x),Y(y),10,i?'#096660':'#aa3606','#fff')
      g.fillStyle='#fff';g.font='bold 12px sans-serif';g.textAlign='center'
      g.fillText(i?'B':'A',X(x),Y(y)+4)
      g.textAlign='start'
    }
    if(s.drugiPunkt){
      const [x,y]=merkator(s.drugiPunkt.lat,s.drugiPunkt.lon)
      kolo(X(x),Y(y),7,'#128d82','#fff')
    }
    // Wskazany punkt.
    if(s.wskaz!==null){
      const q=polozenieW(p,s.wskaz,zL)
      if(q){
        const [x,y]=merkator(q.lat,q.lon),px=X(x),py=Y(y),wiersze=odczyt(s.wskaz)
        if(s.przejscie&&Math.abs(s.przejscie.t-s.wskaz)<1)wiersze.push('przejście '+s.przejscie.nr+' z '+s.przejscie.z+' w tym miejscu')
        kolo(px,py,8,B.znak,'#fff')
        // Dymek z odczytem: po tej stronie punktu, po której jest miejsce.
        g.font='600 12px Arial,"Segoe UI",sans-serif'
        const w=Math.max(...wiersze.map(t=>g.measureText(t).width))+16,h=wiersze.length*17+9,bx=px+14+w>s.W-6?px-14-w:px+14,by=Math.max(6,Math.min(s.H-h-40,py-h/2))
        g.fillStyle=B.karta;g.globalAlpha=.94;g.beginPath();g.roundRect(bx,by,w,h,7);g.fill();g.globalAlpha=1;g.strokeStyle=B.linia;g.lineWidth=1;g.stroke()
        g.textAlign='left'
        for(const [i,t] of wiersze.entries()){g.fillStyle=i?B.cichy:B.tekst;g.fillText(t,bx+8,by+13+i*17)}
      }
    }
    // Podziałka.
    const krok=KROKI.find(k=>k/mNaPx>=70)??KROKI.at(-1),dl=krok/mNaPx
    g.fillStyle=B.karta;g.globalAlpha=.86;g.beginPath();g.roundRect(10,s.H-34,dl+62,24,6);g.fill();g.globalAlpha=1
    g.strokeStyle=B.tekst;g.lineWidth=2;g.beginPath();g.moveTo(18,s.H-26);g.lineTo(18,s.H-19);g.lineTo(18+dl,s.H-19);g.lineTo(18+dl,s.H-26);g.stroke()
    g.fillStyle=B.tekst;g.textAlign='left';g.fillText(krok>=1000?krok/1000+' km':krok+' m',26+dl,s.H-22)
    if(podklad?.opis){g.font='11px Arial,sans-serif';const w=g.measureText(podklad.opis).width;g.fillStyle=B.karta;g.globalAlpha=.86;g.fillRect(s.W-w-12,s.H-20,w+12,20);g.globalAlpha=1;g.fillStyle=B.tekst;g.fillText(podklad.opis,s.W-w-6,s.H-10)}
  }
  // Odczyt w chwili t: czas i dystans, a pod spodem to, co urządzenie zmierzyło. Tempo to wartość z okna One, nie pojedyncza próbka.
  function odczyt(t){
    const q=p.probki
    let a=0,b=q.length-1
    while(a<b){const c=(a+b)>>1;if(q[c].t<t)a=c+1;else b=c}
    const x=q[a>0&&q[a].t>t?a-1:a],w=[zegar(t)+(x.d===undefined?'':' · '+ile(x.d/1000,2)+' km')]
    const reszta=[]
    if(x.v>.8&&!p.przerwy.some(z=>z.od<=t&&t<z.do))reszta.push(zegar(1000/x.v)+' min/km')
    if(x.tetno!==undefined)reszta.push('tętno '+ile(x.tetno)+' ud./min')
    if(x.wys!==undefined)reszta.push(ile(x.wys)+' m n.p.m.')
    if(reszta.length)w.push(reszta.join(' · '))
    return w
  }
  // Barwienie odcinkami: praca w kolorze marki, przerwy i reszta szare. Podział przychodzi z analizy (interwaly.mjs albo plan natywny).
  function odcinkiPracy(){
    const praca=a.interwaly?.powtorzenia?.length?a.interwaly.powtorzenia:(a.plan??[]).filter(x=>x.wykonano&&x.plan?.rodzaj==='praca')
    if(!praca.length)return null
    const klasa=new Int8Array(T.n).fill(1)
    for(let i=0,j=0;i<T.n;i++){while(j<praca.length&&praca[j].do<=T.t[i])j++;if(j<praca.length&&praca[j].od<=T.t[i])klasa[i]=0}
    return {stan:'policzone',klasa,odcinki:true,opis:'Odcinki',pokrycie:1,ile:praca.length}
  }
  function opiszLegende(){
    legenda.replaceChildren()
    if(!T.n)return
    const B=barwy(),pozycja=(kolor,napis,styl='')=>{const x=el(legenda,'span','',{class:'mapa-pozycja'});el(x,'i').style.cssText='background:'+kolor+';'+styl;el(x,'span',napis)}
    if(s.klasy){
      if(s.klasy.odcinki){el(legenda,'b','Odcinki');pozycja(B.znak,'praca ('+s.klasy.ile+')');pozycja(B.brak,'poza oznaczoną pracą')}
      else{
        const k=skala(s.barwa,B.jasny),gr=s.klasy.granice
        el(legenda,'b',s.klasy.opis+' ('+({predkosc:'km/h',kadencja:'kroków/min',tempo:'min/km',tetno:'ud./min',wysokosc:'m n.p.m.',nachylenie:'%'})[s.barwa]+')')
        for(let i=0;i<k.length;i++)pozycja(k[i],wartosc(s.barwa,gr[i])+' – '+wartosc(s.barwa,gr[i+1]))
      }
      if(s.klasy.pokrycie<.999)pozycja(B.brak,'brak pomiaru ('+ile((1-s.klasy.pokrycie)*100)+'% trasy)')
    }else if(s.barwa!=='jednolita')el(legenda,'b',(BARWIENIE[s.barwa]?.opis??'Odcinki')+': ten trening nie ma tego pomiaru, więc trasa ma jeden kolor.')
    if(zL.some(q=>q.rodzaj!=='ukryte'))pozycja('none','luka: droga nieznana','border-top:3px dotted '+B.brak+';height:0;border-radius:0')
    if(stopy.length)pozycja(B.karta,'postój','border:2px solid '+B.tekst+';border-radius:4px')
    if(p.ukryte?.length)pozycja('none','część trasy ukryta (strefa prywatna)')
  }
  function ustaw(z={}){
    if('barwa' in z&&z.barwa!==s.barwa||!('klasyGotowe' in s)){
      s.barwa=z.barwa??s.barwa;s.klasyGotowe=true
      const k=s.barwa==='jednolita'||!T.n?null:s.barwa==='odcinki'?odcinkiPracy():klasy(p,s.barwa)
      s.klasy=k?.stan==='policzone'?k:null
      opiszLegende()
    }
    if('zaznaczenie' in z){
      if(z.zaznaczenie!==s.zaznaczenie)uproszczone.clear()
      s.zaznaczenie=z.zaznaczenie
    }
    if('drugiPunkt' in z)s.drugiPunkt=z.drugiPunkt
    if('wskaz' in z)s.wskaz=z.wskaz
    if('strefy' in z)s.strefy=z.strefy
    if('tlo' in z){s.tlo=z.tlo;rama.classList.toggle('mapa-z-podkladem',!!z.tlo)}
    if('warstwy' in z){Object.assign(s.warstwy,z.warstwy);for(const [n,pole] of pola)pole.checked=s.warstwy[n]}
    if('tlo' in z||!Object.keys(z).length)opiszLegende()
    rysuj()
  }
  // ── Sterowanie ──
  for(const [znak,nazwa,f] of [['+','Przybliż',()=>przybliz(1.6,undefined,undefined,240)],['−','Oddal',()=>przybliz(1/1.6,undefined,undefined,240)],['⤢','Pokaż całą trasę',()=>dopasuj()]]){const b=el(przyciski,'button',znak,{type:'button','aria-label':nazwa,title:nazwa});b.addEventListener('click',f)}
  // Warstwy i pełny ekran. Pełny ekran to klasa na elemencie mapy, więc działa także w aplikacji zainstalowanej i w ramce.
  const pola=new Map,panel=el(rama,'div','',{class:'mapa-warstwy',hidden:''}),bW=el(przyciski,'button','☰',{type:'button','aria-label':'Warstwy mapy',title:'Warstwy mapy','aria-expanded':'false'}),bE=el(przyciski,'button','⛶',{type:'button','aria-label':'Pełny ekran',title:'Pełny ekran','aria-pressed':'false'})
  el(panel,'b','Warstwy')
  for(const [n,napis] of [['kilometry','Kilometry'],['okrazenia','Okrążenia'],['postoje','Postoje'],['kierunek','Kierunek biegu']]){const l=el(panel,'label'),pole=el(l,'input','',{type:'checkbox'});pole.checked=true;l.append(' '+napis);pola.set(n,pole);pole.onchange=()=>{s.warstwy[n]=pole.checked;rysuj()}}
  bW.onclick=()=>{panel.hidden=!panel.hidden;bW.setAttribute('aria-expanded',!panel.hidden)}
  const pelny=tak=>{host.classList.toggle('mapa-pelny',tak);bE.setAttribute('aria-pressed',tak);bE.setAttribute('aria-label',tak?'Zamknij pełny ekran':'Pełny ekran');document.documentElement.classList.toggle('mapa-bez-przewijania',tak)}
  bE.onclick=()=>pelny(!host.classList.contains('mapa-pelny'))
  const palce=new Map,slad=[]
  let ruszone=0,rozstaw=null,stuk=null,dotyk=false
  const miejsce=e=>{const r=plotno.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
  const wskazPrzy=(e,stale)=>{
    if(!T.n)return
    const [x,y]=miejsce(e),mx=s.sx+(x-s.W/2)/s.k,my=s.sy+(y-s.H/2)/s.k,n=najblizszy(T,mx,my),prog=(e.pointerType==='touch'?30:18)/s.k,blisko=n.odleglosc<=prog
    // Trasa bywa w tym miejscu kilka razy (okrążenia, powrót tą samą drogą). Zbieramy wszystkie przejścia; kolejne dotknięcie pokazuje następne.
    let i=n.i,przejscia=[]
    if(blisko&&stale){
      let grupa=null
      for(let j=0;j<T.n;j++){
        const o=Math.hypot(T.x[j]-mx,T.y[j]-my)
        if(o>prog){grupa=null;continue}
        if(!grupa||T.t[j]-T.t[grupa.ost]>20){grupa={i:j,o,ost:j};przejscia.push(grupa)}else{grupa.ost=j;if(o<grupa.o){grupa.i=j;grupa.o=o}}
      }
      if(przejscia.length>1){
        const byl=przejscia.findIndex(q=>s.przejscie&&Math.abs(T.t[q.i]-s.przejscie.t)<1),nr=byl<0?przejscia.findIndex(q=>q.i===n.i||Math.abs(q.i-n.i)<3):(byl+1)%przejscia.length,ktory=Math.max(0,nr)
        i=przejscia[ktory].i;s.przejscie={t:T.t[i],nr:ktory+1,z:przejscia.length}
      }else s.przejscie=null
    }
    host.dispatchEvent(new CustomEvent('mapa-wskaz',{detail:{t:blisko?T.t[i]:null,stale,przejscia:przejscia.map(q=>T.t[q.i])}}))
  }
  plotno.addEventListener('pointerdown',e=>{plotno.setPointerCapture(e.pointerId);palce.set(e.pointerId,miejsce(e));if(palce.size===1)ruszone=0;slad.length=0;s.ruch++;s.cel=null;dotyk=e.pointerType==='touch'
    // Rozstaw palców liczymy od chwili dotknięcia drugim palcem, żeby pierwszy ruch nie przepadał.
    rozstaw=null
    if(palce.size===2){const [a,b]=[...palce.values()];rozstaw=Math.hypot(a[0]-b[0],a[1]-b[1]);ruszone=99}
  })
  plotno.addEventListener('pointermove',e=>{
    if(!palce.has(e.pointerId)){if(e.pointerType==='mouse')wskazPrzy(e,false);return}
    const [x,y]=miejsce(e),[px,py]=palce.get(e.pointerId)
    palce.set(e.pointerId,[x,y])
    if(palce.size===1){ruszone+=Math.abs(x-px)+Math.abs(y-py);przesun(x-px,y-py);slad.push([e.timeStamp,x,y]);if(slad.length>6)slad.shift()}
    else if(palce.size===2){
      // Dwa palce: środek między nimi zostaje pod palcami, a rozstaw ustala przybliżenie. Punkt pod środkiem nie ucieka.
      const [a,b]=[...palce.values()],r=Math.hypot(a[0]-b[0],a[1]-b[1]),sx=(a[0]+b[0])/2,sy=(a[1]+b[1])/2
      if(rozstaw){przesun((x-px)/2,(y-py)/2);if(r>24&&rozstaw>24)przybliz(r/rozstaw,sx,sy)}
      rozstaw=r;ruszone=99
    }
  })
  const pusc=e=>{
    if(!palce.delete(e.pointerId))return
    rozstaw=null
    if(e.type!=='pointerup'){slad.length=0;return}
    if(ruszone<6){
      // Dwa szybkie dotknięcia w tym samym miejscu przybliżają; pojedyncze wskazuje punkt trasy.
      const [x,y]=miejsce(e),drugi=stuk&&e.timeStamp-stuk[0]<320&&Math.hypot(x-stuk[1],y-stuk[2])<32
      stuk=drugi?null:[e.timeStamp,x,y]
      if(drugi&&e.pointerType!=='mouse')przybliz(2,x,y,240);else wskazPrzy(e,true)
    }else if(e.pointerType==='touch'&&!palce.size&&slad.length>=3){
      // Rozpęd po puszczeniu palca: mapa dojeżdża jeszcze kawałek w stronę ruchu.
      const [t0,x0,y0]=slad[0],[t1,x1,y1]=slad.at(-1),dt=t1-t0
      if(dt>0&&e.timeStamp-t1<60){const vx=(x1-x0)/dt,vy=(y1-y0)/dt;if(Math.hypot(vx,vy)>.35)przesun(vx*180,vy*180,420)}
    }
    slad.length=0
  }
  plotno.addEventListener('pointerup',pusc);plotno.addEventListener('pointercancel',pusc)
  plotno.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&!palce.size)host.dispatchEvent(new CustomEvent('mapa-wskaz',{detail:{t:null,stale:false}}))})
  plotno.addEventListener('dblclick',e=>{if(!dotyk)przybliz(1.8,...miejsce(e),240)})
  // Kółko przybliża dopiero z klawiszem Ctrl albo gdy mapa ma fokus. Inaczej przewijanie strony utykałoby na mapie.
  let gasnie
  plotno.addEventListener('wheel',e=>{
    if(!e.ctrlKey&&!e.metaKey&&document.activeElement!==plotno){podpowiedz.textContent='Przytrzymaj Ctrl i kręć kółkiem albo kliknij mapę, żeby przybliżać.';podpowiedz.hidden=false;clearTimeout(gasnie);gasnie=setTimeout(()=>{podpowiedz.hidden=true},1600);return}
    e.preventDefault();przybliz(Math.exp(-e.deltaY*(e.ctrlKey?.01:.0018)),...miejsce(e))
  },{passive:false})
  plotno.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&host.classList.contains('mapa-pelny')){pelny(false);return}
    const f={f:()=>pelny(!host.classList.contains('mapa-pelny')),ArrowLeft:()=>przesun(60,0,160),ArrowRight:()=>przesun(-60,0,160),ArrowUp:()=>przesun(0,60,160),ArrowDown:()=>przesun(0,-60,160),'+':()=>przybliz(1.5,undefined,undefined,200),'=':()=>przybliz(1.5,undefined,undefined,200),'-':()=>przybliz(1/1.5,undefined,undefined,200),'0':()=>dopasuj()}[e.key]
    if(f){e.preventDefault();f()}
  })
  const obserwator=new ResizeObserver(()=>{
    const r=plotno.getBoundingClientRect(),pierwszy=!s.W
    if(!r.width||!r.height)return
    s.dpr=Math.min(3,window.devicePixelRatio||1)
    const skalaStara=s.W?Math.min(r.width/s.W,r.height/s.H):1
    s.W=r.width;s.H=r.height;plotno.width=Math.round(r.width*s.dpr);plotno.height=Math.round(r.height*s.dpr)
    s.tlo?.wymiar()
    const dawny=pierwszy&&klucz?pamiec?.get('widok:'+klucz):null
    if(dawny&&T.n){s.sx=dawny.sx;s.sy=dawny.sy;s.k=dawny.k;rysuj()}
    else if(pierwszy)dopasuj(null,0);else{s.k*=skalaStara;rysuj()}
  })
  obserwator.observe(plotno)
  const motyw=()=>{opiszLegende();rysuj()}
  document.addEventListener('change',motyw)
  ustaw({})
  return {host,rama,tlo:warstwaTla,ustaw,dopasuj,przybliz,naEkranie:(lat,lon)=>{const [x,y]=merkator(lat,lon);return [X(x),Y(y)]},stan:()=>({srodek:[s.sx,s.sy],skala:s.k,metrowNaPiksel:mNaJ/s.k,jasny:barwy().jasny,motywJasny:barwy().motyw,podklad:s.tlo?'online':'prywatna',warstwy:{...s.warstwy},pelnyEkran:host.classList.contains('mapa-pelny'),grubosc:Math.max(3.4,Math.min(7,3.4+(Math.log2(s.k/512)-12)*.62)),barwa:s.barwa,punktow:T.n,rysowanych:linie().reduce((n,o)=>n+o.pkt.length,0),odcinkow:T.odcinki.length,luk:T.luki.length}),
    zniszcz(){s.ruch++;s.tlo=null;pelny(false);obserwator.disconnect();document.removeEventListener('change',motyw);host.replaceChildren()}}
}
