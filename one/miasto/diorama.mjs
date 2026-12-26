export const pory=['Poranek','Południe','Zachód','Wieczór','Noc']
export const sezony=['Wiosna','Lato','Jesień','Zima']
export const miejsca=[
 [2.4,6.8,'Park Wytrwałości'],[4.4,2.4,'Aleja Dobrych Serc'],[9.6,6.8,'Plac Wiesława'],
 [4.72,11.4,'Dolina Rowerowa'],[11,2.3,'Akademia Młodych'],[2.44,2.5,'Dzielnica Siły'],
 [12.1,7,'Stadion Marzeń'],[10.9,11.6,'Plac Mistrzów']]
export const punkt=(x,y,z=0)=>[640+42*(x-y),73+21*(x+y)-z]
const tau=Math.PI*2
export const faza=(p,i)=>p===null?null:Math.min(1,Math.max(0,Math.round((8*p-i)*1e9)/1e9))
export const etap=v=>v===null?'Suma chroniona':v>=1?'Gotowe':v>=.75?'Wykończenie':v>=.5?'Konstrukcja':v>=.25?'Fundamenty':v>=.1?'Przygotowanie':'Teren'
const barwy=[['#fbeac9','#9bcac3','#ffdf9a22'],['#cff3ff','#81c9cc','#ffffff00'],['#ffb075','#c57684','#ff642137'],['#735489','#21365d','#20185a80'],['#1a2c54','#06162b','#04143ca8']]
const drzewa=[['#75b76a','#f7a8b7','#599867'],['#098565','#6cba42','#259759'],['#ed692c','#e3a534','#ad4031'],['#f7ffff','#d2eef4','#9ac6db']]
export function rysuj(c,{p,pora,sezon,szlak,styl='B',lekki=false},ruch=false,t=0){
 let seed=531
 const los=()=>((seed=seed*16807%2147483647)/2147483647)
 const [niebo,horyzont,cien]=barwy[pora],noc=pora>=3,zima=sezon===3,sport=styl==='C',model=styl==='A'
 const trawa=zima?'#def1ff':sport?'#62bf92':sezon===2?'#b9b66d':'#94ca72',beton=zima?'#fff':'#fff0d6',woda=zima?'#7fcadf':'#27adbf',grafit='#253f50',pom='#ff682a'
 const P=punkt
 function sciezka(a){c.beginPath();for(const q of a)c.lineTo(...q)}
 function figura(k,a){sciezka(a);c.closePath();c.fillStyle=k;c.fill()}
 function linia(k,w,...a){sciezka(a);c.lineWidth=w;c.strokeStyle=k;c.stroke()}
 function kolo(k,[x,y],r,h=r){c.beginPath();c.ellipse(x,y,r,h,0,0,tau);c.fillStyle=k;c.fill()}
 const prost=(k,x,y,w,d,z=0)=>figura(k,[P(x,y,z),P(x+w,y,z),P(x+w,y+d,z),P(x,y+d,z)])
 const bok=(k,x,y,w,d,z,h)=>figura(k,[P(x,y,z),P(x+w,y+d,z),P(x+w,y+d,z+h),P(x,y,z+h)])
 function blok(x,y,w,d,h,k=beton,l='#e5c4a0',r='#ab8770',z=0){
  bok(l,x,y+d,w,0,z,h);bok(r,x+w,y,0,d,z,h)
  prost(k,x,y,w,d,z+h)
 }
 const cienPod=(x,y,w,d,h)=>figura('#0a354639',[P(x,y+d),P(x+w,y+d),P(x+w,y),P(x+w+h,y+h*.34),P(x+w+h,y+d+h*.34),P(x+h,y+d+h*.34)])
 function drzewo(x,y,h,b){
  const [u,v]=P(x,y),kol=drzewa[sezon][b]
  kolo('#113e403a',[u+6,v],h*.45,h*.17)
  linia('#684936',h*.09,[u,v],[u,v-h*.66])
  const grad=c.createLinearGradient(u-h*.35,v-h,u+h*.3,v)
  grad.addColorStop(0,zima?'#fff':sezon===2?'#ffcd58':'#c6eb86');grad.addColorStop(.42,kol);grad.addColorStop(1,'#145253')
  kolo(grad,[u,v-h*.66],h*.33,h*.51)
  if(!lekki)kolo(grad,[u-h*.2,v-h*.5],h*.21,h*.27)
 }
 function dom(x,y,w,d,h,kol,i){
  cienPod(x,y,w,d,h/88)
  blok(x,y,w,d,h,beton,'#faf1d8','#ceab90')
  const pietra=Math.max(1,Math.floor(h/23))
  for(let f=0;f<pietra;f++){
   const z=f*h/pietra+4
   for(let j=0;j<4;j++){
    const szklo=noc&&((j+i+f)%3)?'#ffe079':sport?'#196179':'#325261'
    bok(szklo,x+(.05+j*.24)*w,y+d,w*.155,0,z,12)
    bok(szklo,x+w,y+(.055+j*.24)*d,0,d*.155,z,12)
    bok('#ffffff80',x+(.05+j*.24)*w,y+d,w*.155,0,z+9,2)
   }
   if(sport||pietra>1)blok(x-.04,y-.04,w+.08,d+.08,3,beton,'#e1d9c6',grafit,z+13)
  }
  bok(grafit,x+w*.4,y+d,w*.2,0,0,17)
  if(i===2||i===6){
   for(let j=0;j<10;j++)prost(j%2?beton:pom,x+j*w/10,y+d,w/10,.33,19)
   for(let j=0;j<3;j++){const a=P(x+.15+j*.48,y+d+.58);kolo('#af5443',a,9,5);kolo(beton,[a[0],a[1]-3],8,4)}
  }
  if(!sport&&[1,2,6].includes(i)){
   const a=P(x-.08,y+d/2,h+23),b=P(x+w+.08,y+d/2,h+23),e=P(x+w+.08,y+d+.08,h)
   figura('#883e36',[P(x+w+.08,y-.08,h),e,b])
   figura(zima?'white':kol,[P(x-.08,y+d+.08,h),e,b,a])
   linia('#ffd898',3,a,b)
   blok(x+.28,y+.45,.15,.15,28,beton,'#9b6352','#603937',h)
  }else{
   blok(x-.09,y-.09,w+.18,d+.18,6,zima?'white':kol,kol,grafit,h)
   blok(x+.2,y+.2,w*.5,d*.45,6,grafit,'#6d8990','#435969',h+6)
   for(let l=0;l<4;l++)linia('#829fae',1,P(x+.2+w*l/8,y+.2,h+12),P(x+.2+w*l/8,y+.2+d*.45,h+12))
  }
 }
 function pomnik(x,y){
  blok(x-.35,y-.35,.7,.7,9,beton,grafit,grafit)
  const [a,b]=P(x,y,30)
  kolo('#db4823',[a,b],20);kolo('#fff3cd',[a,b],16)
  linia(grafit,3,[a,b-11],[a,b],[a+9,b+3])
  linia(pom,7,[a-5,b-23],[a+5,b-23])
 }
 function plac(i){
  const [x,y]=miejsca[i],v=faza(p,i),a=x-.9,b=y-.9
  if(v<1){
   prost(v>=.25?'#b7bebe':v>=.1?'#ddac79':'#ffffff21',a,b,1.8,1.8)
   c.setLineDash([6,4]);linia(beton,2,P(a,b),P(a+1.8,b),P(a+1.8,b+1.8),P(a,b+1.8),P(a,b));c.setLineDash([])
   if(v<.1)return
   for(let j=0;j<3;j++)blok(a+.1,b+.1+j*.21,.65,.16,6,pom,'#ce7931',grafit)
   if(v<.25)return
   blok(a,b,1.8,1.8,6,'#eddfc7','#c89671',grafit)
   if(v<.5)return
   if(v<.75){
    for(let j=0;j<3;j++)for(let k=0;k<3;k++)blok(a+j*.83,b+k*.83,.1,.1,52,beton,'#ffd44a','#9d512d')
    for(let j=1;j<=2;j++)blok(a,b,1.8,1.8,4,'#e3ccae','#c89671',grafit,j*20)
    return
   }
  }
  switch(i){
   case 0:
    for(let j=0;j<8;j++)drzewo(x+1.16*Math.sin(j*tau/8),y+1.16*Math.cos(j*tau/8),30+j*2,j%3)
    kolo('#e7c991',P(x,y),29,15);kolo(woda,P(x,y,3),24,12)
    for(const j of [-1,1])blok(x+.81*j-.32,y+.26,.64,.14,7,'#994b28',grafit,grafit)
    break
   case 3:
    for(let l=0;l<2;l++){
     const d=a+l*.85
     blok(d,b,.12,1,44,pom,pom,grafit)
     linia('#f5da5c',6,P(d,b,41),P(d+.68,b,15));linia('#2583a3',6,P(d+.68,b,15),P(d+1,b,4))
    }
    break
   case 5:dom(a-.4,b-.45,1.4,1.45,79,'#2d7e87',i);dom(x,y-.4,1.32,1.44,68,pom,i);break
   case 4:dom(a-.4,b,2.65,1.25,44,pom,i);prost('#478f82',a,y+.48,1.9,.78);linia(beton,2,P(x,y+.48),P(x,y+1.26));break
   case 7:
    for(let j=-1;j<2;j++)dom(x+j*1.22-.55,y-1.42,1.06,1.04,j?33:61,j?'#457484':pom,i)
    for(const j of [-1,1])blok(x+.89*j-.35,y+.65,.7,.14,9,'#984721',grafit,grafit)
    pomnik(x,y+.39);break
   default:dom(a+.15,b+.15,1.5,1.38,29,pom,i)
    if(i===2)pomnik(x-.98,y+.37)
  }
  if(v<1)for(let j=0;j<4;j++)linia('#ffb537',3,P(a+j*.6,b+1.86),P(a+j*.6,b+1.86,49))
 }
 const pietro=([x,y])=>P(x,y)
 const trasa=(r,h)=>Array.from({length:73},(_,j)=>P(2.42+r*Math.cos(j*tau/72),11.8+h*Math.sin(j*tau/72)))
 const droga=[[.7,4.6],[13.3,4.6],[13.3,9.35],[.7,9.35],[.7,4.6]]
 if(!ruch){
  const gradient=c.createLinearGradient(0,0,0,750)
  gradient.addColorStop(0,niebo);gradient.addColorStop(1,horyzont)
  c.fillStyle=gradient;c.fillRect(-2500,-2500,6000,6000)
  for(let i=0;i<24;i++)kolo('#ffffff24',[los()*1280,los()*360],40+los()*160,4+los()*8)
  for(let j=0;j<16;j++)kolo('#12354909',[644,406],470+j*4,223+j*2)
  blok(0,0,14,14,39,trawa,'#aa7854','#7b5448',-39)
  blok(0,0,14,14,10,trawa,'#619b57','#387659',-10)
  for(let j=0;j<(lekki?150:920);j++)kolo(j%4?'#fff6b42e':'#14362416',P(los()*14,los()*14),1+los()*4,1)
  for(let j=0;j<(model?24:78);j++){
   const x=los()*14,y=los()*.92
   if(x>5.5&&x<8)continue
   if(!model&&j<13)kolo(zima?'#c5dfea':'#529964',P(x,y),44,25)
   drzewo(x,y,24+los()*52,j%3)
  }
  prost('#edd4a1',5.81,0,2.24,14)
  prost(woda,6,0,1.9,14)
  bok('#2f8698',6,14,1.9,0,-38,38)
  for(let i=0;i<110;i++){
   const x=6+los()*1.7,y=los()*14
   linia(i%3?'#ffffff65':'#037d9833',1.8,P(x,y),P(x,y+.16))
  }
  for(const x of [5.47,8.35]){
   linia(beton,15,P(x,0),P(x,14));linia('#198e8f',10,P(x,0),P(x,14))
   for(let j=0;j<15;j++)if(j%5!==0)drzewo(x-.34,j*.98,19+los()*16,j%3)
  }
  for(let j=0;j<4;j++)prost('#da8851',5.65,10.7+j*.13,1.22,.11,3)
  linia(beton,30,...droga.map(pietro));linia('#d67850',21,...droga.map(pietro))
  if(szlak){
   linia('#254453',20,...droga.map(pietro))
   if(p>0){
    c.setLineDash([p*34.7*Math.hypot(42,21),2000])
    linia(szlak,16,...droga.map(pietro));c.setLineDash([])
   }
  }
  c.setLineDash([6,6]);linia('#ffebc4',1.5,...droga.map(pietro));c.setLineDash([])
  for(const y of [4.6,9.35]){
   blok(5.77,y-.38,2.36,.76,9,beton,grafit,'#92543a',-7)
   for(const dy of [-.35,.35]){
    for(let i=0;i<10;i++)linia(grafit,2,P(5.8+i*.25,y+dy),P(5.8+i*.25,y+dy,12))
    linia(pom,4,P(5.8,y+dy,12),P(8.05,y+dy,12))
   }
  }
  for(const [x,y,a,b] of [[2.3,1.3,2.3,4.6],[2.46,4.6,2.46,9.35],[9.6,4.6,9.6,9.35],[11.3,3.2,11.3,4.6],[11.05,9.35,11.05,13.4],[2.44,9.35,2.44,10.6],[4.4,3.2,4.4,4.6],[12,7.77,12,9.35]]){
   linia('#ffefc2',10,P(x,y),P(a,b))
  }
  for(const i of [5,1,4,0,2,6])plac(i)
  for(let i=0;i<26;i++)if(i<11||i>15)drzewo(0.19+i*.515,13.7,18+los()*26,i%3)
  figura('#4caa75',trasa(1.7,1.38));linia(beton,25,...trasa(1.63,1.25))
  linia('#d45835',21,...trasa(1.63,1.25))
  for(const i of [-.1,0,.1])linia('#fff2d6',1,...trasa(1.63+i,1.25+i))
  for(let i=0;i<4;i++)blok(.77+i*.15,11.05,.14,1.58,29-i*6,i%2?pom:beton,grafit,grafit)
  bok(grafit,2,10.2,1.25,0,10,26)
  linia('#ffc650',4,P(2.2,10.2,24),P(3.05,10.2,24))
  for(const j of [3,7])plac(j)
  for(let j=0;j<16;j++){
   const x=los()*13+.5,y=j%2?5.25:8.7
   if(x>5&&x<8.6)continue
   drzewo(x,y,22+los()*16,j%3)
  }
  // Świetlna brama nad promenadą. Kolejne przęsła rosną wraz z ulicą.
  if(szlak&&p>=.25){
   const h=p>=.5?54:24
   for(const x of [6,8]){
    linia(grafit,6,P(x,12.9),P(x,12.9,h))
    kolo('#fff5b4',P(x,12.9,h),5)
   }
   if(p>=.75){
    linia(grafit,9,P(6,12.9,h),P(8,12.9,h))
    linia(szlak,4,P(6,12.9,h),P(8,12.9,h))
    const [x,y]=P(7,12.9,h)
    kolo(grafit,[x,y],17)
    kolo(p>=1?'#fff5b4':szlak,[x,y],14)
    figura(grafit,[[-9,-3],[-6,-7],[-3,-7],[0,-4],[3,-7],[6,-7],[9,-3],[8,0],[0,9],[-8,0]].map(([a,b])=>[x+a,y+b]))
   }
  }
  c.fillStyle=cien;c.fillRect(-2500,-2500,6000,6000)
  for(const [x,y] of [[1,11],[3,13],[4,4],[12,4],[1,9],[8,9],[12,9],[6,9],[6,4],[8,4]]){
   const h=y>=11?65:33,q=P(x,y,h)
   linia(grafit,3,P(x,y),q);kolo(noc?'#ffffbc':beton,q,y>=11?8:4)
   if(noc){
    const glow=c.createRadialGradient(...q,0,...q,h)
    glow.addColorStop(0,'#ffec93ca');glow.addColorStop(1,'#ffb83200');kolo(glow,q,h)
   }
  }
  return
 }
 const ruchomy=(pred,offset)=>(t*pred+offset)%1
 function osoba(x,y,dx,dy,i,rower=false){
  const [a,b]=P(x,y,2),s=dx-dy>=0?1:-1,r=Math.sin(t*(8+i%6)+i)*3
  kolo('#12354242',[a+3,b],7,2)
  if(rower)for(const d of [-5,5]){kolo(grafit,[a+d,b-3],4);kolo('#a3ced1',[a+d,b-3],2)}
  linia(grafit,2,[a-r,b],[a,b-7],[a+r,b-1])
  linia([pom,beton,'#124ca7','#ef4257','#ffcf32'][i%5],5,[a,b-7],[a+s*2,b-12])
  kolo('#673923',[a+s*2,b-16],3)
  linia('#ffca87',2,[a-r,b-8],[a,b-12],[a+r,b-10])
 }
 for(let i=0;i<(lekki?5:13);i++){
  const d=ruchomy(i%4?.025+i*.0006:.011,i*.381)*34.7
  if(d<12.6)osoba(.7+d,4.6,1,0,i)
  else if(d<17.35)osoba(13.3,4.6+d-12.6,0,1,i)
  else if(d<29.95)osoba(13.3-d+17.35,9.35,-1,0,i)
  else osoba(.7,9.35-d+29.95,0,-1,i)
 }
 for(let i=0;i<(lekki?2:5);i++){
  const a=tau*ruchomy(.086+i*.002,i*.234)
  osoba(2.42+1.63*Math.cos(a),11.8+1.25*Math.sin(a),-Math.sin(a),Math.cos(a),i)
  osoba(i%2?5.47:8.35,14*ruchomy(.12+i*.005,i*.3),0,1,i,true)
 }
 if(p>=.125)for(let i=0;i<10;i++){
  const a=ruchomy(1,i*.1)
  kolo('#e3ffff',P(2.4+.3*a,6.8+.4*a*Math.sin(i),8+75*a*(1-a)),2)
 }
 for(let i=0;i<22;i++){
  const q=P(6.32+i%4*.33,(i*.61+t*.18)%14)
  linia('#edfcff9c',1.8,q,[q[0]+7,q[1]])
 }
 if(!lekki){
  for(let i=0;i<4;i++){
   const x=1350*ruchomy(.029,i*.014),y=100+i*11+23*Math.sin(t*.8+i),s=5*Math.cos(t*5+i)
   linia(grafit,2,[x-9,y-s],[x,y],[x+9,y-s])
  }
  if(zima)for(let i=0;i<70;i++)kolo('#fff9',[los()*1280,740*ruchomy(.069,los())],2)
  for(let j=0;j<9;j++)drzewo(1+j*.54+Math.sin(j+t*2)*.018,13.87,28,j%3)
 }
 for(const [i,[x,y]] of miejsca.entries()){
  const v=faza(p,i)
  if(v>=.1&&v<1){
   const h=57+10*Math.sin(t*2)
   linia('#e98b11',4,P(x-.7,y),P(x-.7,y,93),P(x+.9,y,93))
   linia(grafit,1,P(x+.6,y,93),P(x+.6,y,h));kolo(pom,P(x+.6,y,h),5)
  }
  if(noc&&v===1&&i===5)kolo('#ffe790',P(x+.9,y+1.04,34),3+Math.sin(t))
 }
}
