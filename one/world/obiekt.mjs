import {zawodnik} from './postac.mjs'
import * as T from './three.module.js'
import {punkt,linia,odsun,konkurencja,nic,B,L,W,R} from './bieznia.mjs'

// Wszystkie pozycje są w metrach, względem poziomu tartanu.
export function stadion3D({partia,inst,scena,teren,opcje,los}){
 const y=1.84,biel=0xfaf9e9,stal=0x20364d,miedzy=0x75b9c9,akcent=0xff5523
 const kostka=new T.BoxGeometry()
 const part=n=>partia(kostka,n)
 const konstrukcja=part(2100),detale=part(4000),lampy=part(720),linie=part(1650)
 const widz=partia(new T.IcosahedronGeometry(1,0),3200)
 const pal=partia(new T.CylinderGeometry(.8,1,1,8),120)
 const zielone=partia(new T.IcosahedronGeometry(1,0),300)
 const led=part(48),owale=partia(new T.SphereGeometry(1,7,5),512),konczyny=partia(new T.CylinderGeometry(.94,1,1,8),320)
 const wzor=zawodnik('klub',false)
 let koszule
 wzor.baza.traverse(m=>{if(!koszule&&m.geometry?.type==='LatheGeometry')koszule=partia(m.geometry,16)})
 const partie=[led,owale,konczyny,koszule]
 const v=new T.Vector3(),kolor=new T.Color()
 const box=(x,z,h,w,a,d,c,p=konstrukcja,kat=0)=>{
   if(p.count>=p.instanceMatrix.count)throw Error('Pojemność partii '+p.instanceMatrix.count)
   inst(p,v.set(x,y+h,z),w,a,d,c,kat)
 }
 const przy=(u,x,h,w,a,d,c,p)=>{const q=punkt(u,x);box(q.x,q.z,h,w,a,d,c,p,q.kat)}
 const jasny=(p,c)=>{p.material.emissive.set(c);p.material.emissiveIntensity=.9}
 jasny(lampy,0xfff1cf);jasny(led,0x29ffe6);jasny(linie,0x484645)
 // Drobne ziarno nawierzchni w przestrzeni świata. Bez tekstur sieciowych.
 teren.material.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 posAt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nposAt=position;')
   s.fragmentShader='varying vec3 posAt;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 p=posAt.xz;
    float dist=length(vec2(p.x,max(0.,abs(p.y)-${L/2})));
    float edge=abs(fract((dist-${R-.30}+.025)/${W}+.5)-.5)*${W};
    float px=max(.001,fwidth(dist));
    if(dist>36.45 && dist<46.26) {
      float line=clamp((.025+px*.5-edge)/px,0.,min(1.,.05/px));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),line);
    }
    vec3 n=fract(vec3(floor(p*95.).xyx)*.1031);
    n+=dot(n,n.yzx+33.33);
    diffuseColor.rgb*=1.+(fract((n.x+n.y)*n.z)-.5)*.24*(1.-smoothstep(3.,21.,distance(cameraPosition,posAt)));
    if(dist<36.45) diffuseColor.rgb*=.88+.12*step(.5,fract(p.y/12.));
   `)
 }
 function tekst(w,h){
   const c=document.createElement('canvas');c.width=w;c.height=h
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
   const material=new T.MeshBasicMaterial({map,side:T.DoubleSide,transparent:true,alphaTest:.1})
   return {g:c.getContext('2d'),material,map}
 }
 function tablica(t,x,z,h,w,a,kat,ziemia=false){
   const p=new T.Mesh(new T.PlaneGeometry(w,a),t.material)
   p.position.set(x,y+h,z);p.rotation.order='YXZ';p.rotation.y=kat
   if(ziemia)p.rotation.x=-Math.PI/2
   scena.add(p)
 }
 const marka=tekst(1024,96)
 const b=marka.g
 b.fillStyle='#102236';b.fillRect(0,0,1024,96)
 b.font='italic 900 60px sans-serif';b.fillStyle='white';b.fillText('Biega',40,70)
 b.fillStyle='#ff681f';b.fillText('My',230,70)
 b.font='700 36px sans-serif';b.fillStyle='#99e7df';b.fillText('A T H L E T I C S     /     4 0 0   M',440,62)
 // Trybuny, przejścia, daszki i obręcz lamp.
 for(let u=0;u<400;u+=5){
   if(u>=295&&u<=305)continue // wylot bieżni prostej i miejsce dla kamery
   const wejscie=u%50===25,prosta=u%200>B
   const dl=prosta?5.15:7.95
   for(let j=0;j<9;j++){
     if(wejscie&&j<5)continue
     przy(u,14+j,j*.62+.08,1.14,.86,dl,j===4||j===8?0xedece0:j<4?0x13597b:0x193b62)
     if(!wejscie)for(let k=-2;k<=2;k++)przy(u+k*.85,14+j,.65+j*.62,.58,.47,.74,(j+u)%5?0x147695:0xe65734,detale)
   }
   if(wejscie){
     przy(u,17,1.5,1,3.8,dl,0x0d1524)
     przy(u,13.4,2.95,.25,.13,dl,biel,lampy)
   }
   przy(u,12.9,.61,.32,1.3,dl,stal)
   przy(u,23,5.1,.42,11,dl,stal)
   if(prosta||u%50<35){
     if(u%10===0){
       przy(u,21.6,7.5,.36,5.9,.38,stal)
       przy(u,16.3,9.97,10.8,.4,.23,stal)
     }
     przy(u,17.4,10.45,12.4,.34,dl,0xdbe6ee)
     przy(u,11.3,10.22,.3,.44,dl,stal)
     przy(u,11.1,10.09,.18,.11,dl-.1,biel,lampy)
     przy(u,18,10,12,.54,.17,stal,detale)
   }
   if(u%20===0){
     const q=punkt(u,12.65)
     tablica(marka,q.x,q.z,.78,10,.94,q.kat-Math.PI/2)
     przy(u,23,12,.09,5,.09,biel)
     przy(u,23,13.9,.13,.98,2.2,u%40?akcent:miedzy)
   }
   for(let i=0;i<3;i++)przy(u+los()*4,31+los()*15,4,4,6+los()*10,5,i%2?0x306450:0x3f7851,zielone)
 }
 for(let i=0;i<3200;i++){
   const j=Math.floor(los()*9),u=los()*400
   if(Math.abs(u%50-25)<3&&j<5||u>=293&&u<=307)continue
   przy(u,13.85+j,1+j*.62,.25,.49,.25,[akcent,0xffce81,0xf5ebdf,0x3278b1,0x11223a][i%5],widz)
 }
 const ile=widz.count
 for(const u of [36,91,157,236,291,357]){
   przy(u,24,12,.42,25,.42,stal,pal)
   przy(u,24,24,1.2,3.2,7,stal)
   for(let a=-3;a<=3;a++)for(let j=0;j<3;j++)przy(u+a*.64,23.18,23+j,.5,.75,.68,biel,lampy)
 }
 // Krawężnik ma wysokość i szerokość 5 cm, zewnętrzna krawędź przy 36,50.
 for(let u=0,n;u<400;u+=n){
   n=u%200>=B+.25?Math.min(8,200-u%200):.5
   przy(u+(n-.5)/2,-.325,.025,.05,.05,n+.005,0xf2eee1,linie)
 }
 // Prostą sprintu przedłużamy za łuk. Linie obu konkurencji pozostają widoczne.
 for(let j=0;j<44;j++){
   const z=j*.5+.25,x=Math.sqrt((R+9.46)**2-z*z)
   box((x+R+9.46)/2,L/2+z,.001,R+9.46-x,.004,.51,0xc04432)
 }
 for(let i=0;i<=8;i++)box(R-.30+i*W-.025,L/2+11,.008,.05,.004,22,biel,linie)
 box(R+4.58,100-L/2-.025,.01,9.76,.006,.05,biel,linie)
 box(R+4.58,-L/2-.025,.012,9.76,.006,.05,biel,linie)
 // Czarne przecięcia do odczytu fotofiniszu, wyłącznie w polu linii.
 for(let i=1;i<=8;i++)box(R-.30+i*W-.025,-L/2-.025,.022,.05,.002,.05,0x151822)
 const numery=tekst(2048,256)
 numery.g.font='italic 900 160px sans-serif';numery.g.textAlign='center';numery.g.fillStyle='#fff'
 for(let i=1;i<=8;i++){
   numery.g.fillText(i,(i-.5)*256,190)
   const x=(i-.5)*W-.30
   for(const d of [200,400,800]){
     const q=konkurencja(d,i)(0),a=q.kat+.025/(R+odsun(i)),r=R+x
     const cx=(r-.025)*Math.cos(a),cz=(d===200?1:-1)*L/2-(r-.025)*Math.sin(a)
     box(cx,cz,.013,W-.05,.004,.05,biel,linie,a)
     if(d===800)box(cx,cz,.023,.40,.003,.05,0x00c777,linie,a)
   }
   // Bloki odstawione poza linią ruchu, przy rozgrzewce na murawie.
   box(21+i*.84,40,.08,.14,.12,.75,stal)
   for(const k of [-1,1])box(21+i*.84+k*.1,40+k*.16,.16,.22,.21,.17,akcent)
 }
 tablica(numery,R+4.58,-L/2+1.18,.023,9.76,1.56,0,true)
 tablica(numery,R+4.58,100-L/2+1.1,.023,9.76,1.55,0,true)
 // Łuk startu długiego i zielona linia zejścia 800 m.
 for(let j=1;j<8;j++){
   const q=nic(B,j*W-.325)
   box(q.x,q.z-.075,.06,.05,.12,.05,akcent)
 }
 for(const u of [B,0,100,200,400-9.344]){
   const x0=u===B?W-.30:-.30
   let p=nic(u,x0)
   for(let j=1;j<=96;j++){
     const q=nic(u,x0+(8*W-.3-x0)*j/96),dx=q.x-p.x,dz=q.z-p.z
     const a=Math.atan2(-dz,dx)
     // Odległość mierzymy od krawędzi farby. Wektor normalny wskazuje kierunek biegu.
     box((q.x+p.x)/2-.025*Math.sin(a),(q.z+p.z)/2-.025*Math.cos(a),.016,Math.hypot(dx,dz)+.001,.003,.05,u===B?0x00db86:biel,linie,a)
     p=q
   }
 }
 // Murawa i konkurencje techniczne. Układ z dala od aktywnych torów.
 for(let i=-5;i<=5;i++)box(0,i*8,-.012,58,.028,8,i%2?0x338354:0x388d5a)
 box(-27,5,.02,2.4,.04,48,0xb34734)
 box(-27,-23,.05,3.2,.06,8,0xf2ce8b)
 box(-27,-17,.048,2,.014,.22,biel)
 box(12,-32,.43,6,.86,4,0x1e69a9)
 for(const x of [9,15])box(x,-29.8,1.1,.1,2.2,.1,biel)
 box(12,-29.8,1.68,6,.04,.05,akcent)
 for(let j=-1;j<=1;j++){
   box(-6+j*4,24,.02,1.08,.04,1.08,biel,pal)
   for(let i=0;i<9;i++)box(-6+j*4+1.65*Math.cos(i*.39),24+1.65*Math.sin(i*.39),2,.046,4,.046,stal)
 }
 for(const i of [-1,1])box(-6+i*7,4,.021,.05,.01,42,biel,linie,i*-.34)
 for(let j=0;j<6;j++){
   box(22,4*j-10,.5,1.27,.1,.22,biel)
   for(const x of [21.45,22.55])box(x,4*j-10,.27,.055,.55,.055,akcent)
 }
 for(let j=0;j<5;j++){
   box(32,j*12-24,.45,.65,.16,5.1,0x98603f)
   box(31.7,j*12-24,.76,.14,.6,5.1,0xb57555)
   for(const k of [-2,2])box(32,j*12-24+k,.24,.14,.5,.14,stal)
 }
 // Stanowisko pomiarowe oraz wolne miejsce na zatwierdzoną postać trenera.
 box(32,-L/2,.84,2,.18,1.2,stal)
 for(const x of [31.2,32.8])box(x,-L/2,.42,.12,.84,.83,biel)
 box(32,-L/2,1.34,1.1,.75,.15,0x142032)
 const ekran=tekst(1024,352),g=ekran.g
 for(const u of [51,251]){
   const p=punkt(u,12.2)
   tablica(ekran,p.x,p.z,6,16,5.5,p.kat-Math.PI/2)
   for(const k of [-4,4])przy(u+k,12.4,2,.24,4,.24,stal)
 }
 let od=-1
 function wyniki(s,a){
   const nr=a?.wynik?-2:Math.floor(s.t*4)
   if(nr===od)return
   od=nr
   g.fillStyle='#071823';g.fillRect(0,0,1024,352)
   g.fillStyle='#ff6c26';g.fillRect(0,0,16,352)
   g.font='italic 900 52px sans-serif';g.fillText((a?.nazwa??'BIEGAMY')+'    /    ATHLETICS',55,68)
   g.fillStyle='#f8fcff';g.font='bold 124px monospace';g.fillText(a?.czas??Math.floor(s.t)+' s',51,215)
   g.fillStyle='#84f6d5';g.font='bold 44px monospace'
   g.fillText((a?.wynik?'META ':'OKR ')+(a?.nr??1)+'  '+(a?.etap?'ODC '+a.etap:'POZ '+(a?.miejsce??1))+'  SPLIT '+(a?.split??'—'),54,309)
   ekran.map.needsUpdate=true
 }
 // Jedna animowana poza wzorcowa. Trzy partie zamiast osobnych wywołań dla każdego stawu.
 const macierz=new T.Matrix4(),poza={tryb:'trening',stan:'gra',skok:0,nisko:0,m:0}
 let barwa
 function instancja(m){
   if(!m.isMesh)return
   const geo=m.geometry
   const part=geo===koszule.geometry?koszule:geo.type==='SphereGeometry'?owale:geo.type==='CylinderGeometry'?konczyny:null
   if(!part||part===owale&&Math.max(m.scale.x,m.scale.y,m.scale.z)<.045)return
   const k=geo.parameters
   const promien=(k.radiusBottom+k.radiusTop)*.53
   if(part===konczyny)macierz.makeScale(promien,k.height,promien).premultiply(m.matrixWorld)
   else macierz.copy(m.matrixWorld)
   part.setMatrixAt(part.count,macierz)
   const c=m.material.color
   part.setColorAt(part.count++,c.getHex()===0xff501d?kolor.set(barwa):c)
 }
 function biegacz(p,t,i,c,v){
   const cel=opcje.at.p
   if((p.x-cel.x)**2+(p.z-cel.z)**2>85**2)return
   barwa=c
   poza.t=t;poza.ruch=t*Math.min(1.7,v/2.5)*Math.PI*2+i;poza.v=v
   wzor.baza.position.set(p.x,y,p.z)
   wzor.baza.rotation.set(0,p.kat,0,'YXZ')
   wzor.poza(poza)
   wzor.baza.updateMatrixWorld(true)
   wzor.baza.traverseVisible(instancja)
 }
 return (s,noc,profil)=>{
   const a=opcje.at,tani=profil==='Potato',low=tani||profil==='Low',pusto=opcje.arena==='Spokojnie'
   widz.count=Math.min(ile,pusto?0:opcje.arena==='Klub'?82:tani?210:low?740:ile)
   widz.position.y=opcje.stabilna?0:.05*Math.sin(s.t*5)
   detale.visible=!low
   zielone.visible=!tani
   lampy.material.emissiveIntensity=noc?2:.55
   for(const p of partie)p.count=0
   if(a?.lampa!=null)for(let i=0;i<36;i++){
     const ma=i<5
     const u=a.lampa-i*.19,c=ma?0xfcffff:0x00ecc4
     if(a.sprint)box(R-.325,100-u-L/2,.084,.11,.11,.185,c,led)
     else przy(u,-.325,.084,ma?.14:.093,ma?.125:.065,.185,c,led)
   }
   if(a){
     a.inni.forEach(({p,v},i)=>biegacz(p,s.t,i,[0x09d6bb,0xffcf40,0x1686dc,0xfa4464][i%4],v))
     if(a.duch&&Math.hypot(a.duch.x-a.p.x,a.duch.z-a.p.z)>.65)biegacz(a.duch,s.t,1,0x9deffd,4)
     if(opcje.arena==='Klub'){
       biegacz({x:33,z:-16,kat:-1.55},s.t,0,0x2659a3,0)
       for(let i=0;i<3;i++)biegacz({x:28+i*1.35,z:-16-4*Math.sin(s.t*.5),kat:Math.cos(s.t*.5)>0?0:Math.PI},s.t,i,0x47cf88,2*Math.abs(Math.cos(s.t*.5)))
     }
     if(!a.inni.length&&!a.duch&&!a.konkurencja)for(let i=0;i<(pusto?1:tani?3:7);i++){
       const tor=5+i%4
       if(Math.abs(a.p.bok-odsun(tor))<.75)continue
       biegacz(linia(12+Math.floor(i/3)*86+i*3+s.t*(2.2+i*.14),tor),s.t,i,i%2?0x2a88f0:0xffc526,2.2+i*.14)
     }
   }
   for(const p of partie){
     p.frustumCulled=false;p.visible=p.count>0
     if(p.visible)p.instanceMatrix.needsUpdate=p.instanceColor.needsUpdate=true
   }
   wyniki(s,a??opcje.wynikAt)
 }
}
