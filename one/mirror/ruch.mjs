// Pozycje MediaPipe 11–32. Metryki liczymy w pikselach obrazu źródłowego.
const bok='Bokiem',przod='Przodem'
export const cwiczenia=[
 ['Przysiad bez ciężaru',bok,[11,23,25,27],160,110,'kolano'],
 ['Pompki',bok,[11,13,15,23,27],155,103,'łokieć'],
 ['Pajacyki',przod,[11,12,15,16,23,24,27,28],0,1,'rozstaw + ręce'],
 ['Wykrok',bok,[23,24,25,26,27,28],155,112,'kolano'],
 ['Wspięcie na palce',bok,[25,27,29,31],.09,.24,'pięta / piszczel'],
 ['Uginanie ramion',bok,[11,13,15,23],150,65,'łokieć'],
 ['Unoszenie ramion',przod,[11,12,13,14,23,24],25,78,'barki'],
 ['Wyciskanie nad głowę',przod,[11,12,13,14,15,16],105,155,'łokcie'],
 ['Przyciąganie kolan',bok,[11,23,25,27],150,102,'biodro'],
 ['Deska',bok,[11,23,27],155,155,'biodro']
]
export function indeks(n){
 if(['Przysiad','Przysiad z kettlem','Przysiad z przodu'].includes(n))return 0
 return cwiczenia.findIndex(a=>a[0]===n)
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function kat(a,b,c){
 const d=dist(a,b),e=dist(b,c)
 if(Math.min(d,e)<3)return NaN
 return Math.acos(Math.max(-1,Math.min(1,((a.x-b.x)*(c.x-b.x)+(a.y-b.y)*(c.y-b.y))/(d*e))))*180/Math.PI
}
export function licznik(i){
 const [,ustaw,ids,start,koniec]=cwiczenia[i]
 let szum=false
 let faza=0,ile=0,czas=0,t0=0,last=null,kandydat='',od=0,strona=null,min=Infinity,max=-Infinity,trzyma=false
 const reset=()=>{faza=0;strona=null;kandydat='';trzyma=false}
 return function probka(p,t,kontrola=null){
  let zaKrotko=false,blisko=false
  const dt=last===null?0:t-last
  const stan=(opis,pewnosc=0,v=null)=>({ile,czas,opis,pewnosc,v,
   // Prośba o kolejny obraz, nigdy o uzupełnienie fazy z przewidywania.
   zaKrotko,sprawdz:!!pewnosc&&(blisko||od===t&&kandydat===(faza===1?'B':'A')),faza:['Ustawienie','Pozycja startowa','Powrót'][faza],zakres:min<=max?max-min:0})
  if(dt<0||!Number.isFinite(t))return stan('Sprawdź zegar')
  if(last!==null&&dt===0)return stan('Czekam na nową klatkę')
  if(kontrola?.pauza&&!p&&last!==null&&dt<=400){
   // Nie przesuwaj czasu ostatniej obserwacji. Nie potwierdzaj kandydata przez lukę.
   kandydat='';trzyma=false
   return stan(kontrola.tekst)
  }
  last=t
  const brak=tekst=>{reset();return stan(tekst)}
  if(dt>400)return brak('Przerwa w śledzeniu')
  if(!p)return brak('W kadrze powinna być jedna osoba')
  const bokiem=ustaw===bok&&i!==3
  const jakosc=s=>Math.min(...ids.map(j=>p[j+s]?.q??0))
  if(bokiem&&strona!==null&&kontrola?.strona!=null&&strona!==kontrola.strona)return brak('Zmiana śledzonej strony')
  const s=bokiem?(strona??kontrola?.strona??(jakosc(1)>jakosc(0)?1:0)):0
  const q=jakosc(s)
  if(!Number.isFinite(q)||q<.65||ids.some(j=>!Number.isFinite(p[j+s].x+p[j+s].y)))return brak('Nie widzę wszystkich potrzebnych stawów')
  strona=s
  const a=(x,y,z,k=s)=>kat(p[x+k],p[y+k],p[z+k])
  const h=(x,y)=>dist(p[x+s],p[y+s])
  let v
  switch(i){
   case 0:
    if(p[23+s].y-p[11+s].y<.38*h(11,23))return brak('Nie widzę pionowej pozycji tułowia')
    v=a(23,25,27);break
   case 1:v=Math.abs(p[11+s].y-p[27+s].y)<.55*h(11,27)?a(11,13,15):NaN;break
   case 2:{
    const d=h(11,12),r=h(27,28)/d
    if(d<5)return brak('Ustaw się przodem')
    v=r<1.2&&p[15].y>p[11].y&&p[16].y>p[12].y?0:r>1.55&&p[15].y<p[11].y&&p[16].y<p[12].y?1:.5
    break
   }
   case 3:v=Math.min(a(23,25,27),a(24,26,28));if(v<=koniec&&h(27,28)<.65*h(25,27))v=130;break
   case 4:v=(p[31+s].y-p[29+s].y)/h(25,27);break
   case 5:v=a(11,13,15);break
   case 6:case 7:{
    const u=i===6?a(23,11,13):a(11,13,15),w=i===6?a(24,12,14):a(12,14,16)
    v=Math.min(u,w)
    if(i===7&&(p[15].y>=p[11].y||p[16].y>=p[12].y))return brak('Pokaż oba nadgarstki nad barkami')
    if(Math.max(u,w)>start&&v<=start)v=Math.min(koniec-1,Math.max(u,w))
    break
   }
   default:v=a(11,23,25+(i===9?2:0))
  }
  if(!Number.isFinite(v))return brak('Sprawdź ustawienie kamery')
  const pew=Math.min(99,Math.round(q*100))
  if(i===9){
   const ok=v>=155&&Math.abs(p[11+s].y-p[27+s].y)<.28*h(11,27)
   if(ok&&trzyma)czas+=dt
   trzyma=ok;faza=ok?1:0
   return stan(ok?'Pomiar czasu':'Pomiar wstrzymany',pew,v)
  }
  min=Math.min(min,v);max=Math.max(max,v)
  const dol=start<koniec
  const cel=(dol?v<=start:v>=start)?'A':(dol?v>=koniec:v<=koniec)?'B':''
  // Zwiększ częstość obserwacji w drodze do progu. Brak interpolacji stawów.
  const prog=faza===1?koniec:start
  blisko=faza!==0&&!cel&&Math.abs(v-prog)<.55*Math.abs(start-koniec)
  // Jedno drgnięcie kąta pomiędzy dwiema rzeczywistymi obserwacjami.
  // Nie dotyczy miary liniowej ani pozy binarnej. Nie zalicza bieżącej klatki.
  if(!cel&&i!==2&&i!==4&&!szum&&kandydat&&t-od<200&&
    Math.abs(v-(kandydat==='A'?start:koniec))<=3){
   szum=true
   return stan('Sprawdzam pozycję',pew,v)
  }
  zaKrotko=faza===2&&kandydat==='A'&&cel!=='A'
  if(cel!==kandydat||szum&&t-od>320){od=t;kandydat=cel}
  szum=false
  // Dwie obserwacje końca fazy. Uwzględnij niepewność czasu przejścia
  // pomiędzy próbkami, do 25 ms. Nadal wymagamy co najmniej 60 ms.
  if(cel&&t-od+Math.min(25,dt*.4)>=85){
   if(!faza&&cel==='A'){faza=1;t0=t}
   else if(faza===1&&cel==='B'){
    if(t-t0<180)return brak('Za szybko na wiarygodny pomiar')
    faza=2
   }else if(faza===2&&cel==='A'){
    if(t-t0<490)return brak('Za szybko na wiarygodny pomiar')
    ile=Math.min(200,ile+1);faza=1;t0=t
   }
  }
  return stan(faza===0?'Wróć do pozycji startowej':faza===2?'Wróć spokojnie':'Śledzę ruch',pew,v)
 }
}
export const krawedzie=[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[27,29],[29,31],[24,26],[26,28],[28,30],[30,32]]
// Rysunek poglądowy. Osobne kończyny i kąt w każdym stawie. Żaden wynik nie pochodzi z zegara animacji.
export function pokaz(i,f){
 const p=[],r=(1-Math.cos(2*Math.PI*f))/2
 const dodaj=(n,x,y)=>p[n]={x,y,q:.94}
 const koniec=(n,k,d,a)=>dodaj(n,p[k].x+d*Math.sin(a),p[k].y+d*Math.cos(a))
 const bokiem=cwiczenia[i][1]===bok
 for(let k=0;k<2;k++){
  const b=k?1:-1,x=320+b*(bokiem?14:52)
  if(i===1||i===9){
   const y=i===9?295:245+105*r
   dodaj(11+k,170+8*b,y);dodaj(23+k,337+8*b,(y+366)/2);dodaj(27+k,539+8*b,366)
   dodaj(25+k,438+8*b,(y+3*366)/4)
   const u=i===9?1:r
   dodaj(13+k,170+8*b+83*u,(y+469)/2);dodaj(15+k,170+8*b,469)
   dodaj(29+k,555+8*b,366);dodaj(31+k,562+8*b,419)
   continue
  }
  const squat=i===0?r:0,lunge=i===3?r:0,lift=i===4?r:0
  const base=x+(i===2?78*b*r:0)+lunge*b*115
  dodaj(27+k,base,521-38*lift)
  dodaj(29+k,base-17,548-38*lift);dodaj(31+k,base+52,548)
  const y=275+100*squat+90*lunge-38*lift
  dodaj(23+k,x-51*squat,y)
  dodaj(25+k,base+62*squat+(k?0:137*lunge),398+51*squat+68*lunge*(1-k))
  if(i===8&&k===0){koniec(25,23,123,1.66*r);koniec(27,25,123,0);dodaj(29,p[27].x-17,p[27].y+27);dodaj(31,p[27].x+52,p[27].y+27)}
  dodaj(11+k,320+b*(bokiem?22:65)+13*squat,y-138+16*squat)
  const a=i===2?b*(.15+2.55*r):i===6?b*(.12+1.54*r):i===7?b*(1.55+1.53*r):i===0?1.47:i===5?.04:.2*b
  koniec(13+k,11+k,i===7?74:83,a)
  koniec(15+k,13+k,i===7?68:79,i===7?b*Math.PI:i===5?.18+2.27*r:a)
 }
 return p
}
