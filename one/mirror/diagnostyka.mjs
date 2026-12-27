// Jedna seria, wyłącznie lokalnie. Eksport ma zamknięty zestaw pól liczbowych i etykiet.
export function rejestr(i,demo=false){
 let pierwsza=null,ostatnia=null,probki=0,braki=0,przerwy=0,niepewne=0,ile=0,czas=0
 let faza='',kat=null,q=0,powod='',czeka=false,ponownie=0,od=null,rytm=false
 const przebieg=[],okno=[],przyczyny={}
 let zaniki=0,brak=false
 let straty=null,startStrat=null,poprzedniCykl=null
 const przyczyna=t=>{
  if(!t)return ''
  for(const [w,k] of [[/więcej/,'osoby'],[/kadrze/,'sylwetka'],[/klatek|przerwa|Przerwa/,'czas'],[/kolano/,'kolano'],[/stóp/,'stopy'],[/stron/,'strona'],[/bokiem|przodem/,'orientacja'],[/oświetlenie/,'swiatlo'],[/chwilę/,'kalibracja'],[/staw/,'stawy'],[/szybko/,'tempo']])if(w.test(t))return k
  return 'jakosc'
 }
 function zmierz(t,z,blad='',reset=false,odrzucone=null){
  if(Number.isInteger(odrzucone)){startStrat??=odrzucone;straty=Math.max(0,odrzucone-startStrat)}
  if(!Number.isFinite(t)||ostatnia!==null&&t<=ostatnia)return
  pierwsza??=t
  if(ostatnia!==null&&t-ostatnia>400)przerwy++
  ostatnia=t;probki++
  okno.push(t)
  while(okno.length>1&&t-okno[0]>3000)okno.shift()
  q=z?.pewnosc||0
  powod=blad||(!q?z?.opis||'Brak odczytu':'')
  kat=q&&i!==2&&i!==4&&Number.isFinite(z.v)?Math.round(z.v):null
  if(powod){
   braki++
   if(!brak)zaniki++
   brak=true
   const kod=przyczyna(powod)
   przyczyny[kod]=(przyczyny[kod]||0)+1
   if(reset)od??=t
   if(reset&&czeka){niepewne++;czeka=false}
  }else{
   brak=false
   if(od!==null){ponownie+=t-od;od=null}
   if(z.ile>ile){
    if(probki-(poprzedniCykl??0)<8)rytm=true
    poprzedniCykl=probki;czeka=false
   }
   if(z.faza==='Powrót')czeka=true
   if(z.faza==='Pozycja startowa'&&faza==='Powrót'&&z.ile===ile)niepewne++
   ile=z.ile;czas=z.czas
  }
  faza=z?.faza||'Brak'
  const hz=(okno.length-1)*1000/(t-okno[0]||1)
  if(z?.zaKrotko){rytm=true;niepewne++;czeka=false}
  if(t-pierwsza>=1200&&hz<6||przerwy||powod.includes('Za szybko'))rytm=true
  // Zapis zdarzeń zamiast trajektorii lub surowych punktów.
  const kod=powod?(reset?'reset/':'luka/')+przyczyna(powod):faza
  if(przebieg.at(-1)?.stan!==kod||przebieg.at(-1)?.ile!==ile){
   przebieg.push({ms:Math.round(t-pierwsza),stan:kod,ile})
   if(przebieg.length>250)przebieg.shift()
  }
 }
 function wynik(){
  return {wersja:1,zaniki,przyczyny:{...przyczyny},zrodlo:demo?'demo':'wideo',cwiczenie:i,probki,
   hz:!probki?0:Math.round(10000*(okno.length-1)/((ostatnia-okno[0])||1))/10||0,
   stabilne:probki?Math.round(100*(probki-braki)/probki):0,odrzucone:braki,utraconeKlatki:straty,przerwy,
   niepotwierdzone:niepewne+Number(czeka),ponownaKalibracjaMs:Math.round(ponownie+(od===null?0:ostatnia-od)),
   automat:i===9?Math.floor(czas/1000):ile,przebieg:przebieg.slice()}
 }
 return {zmierz,wynik,get sygnal(){
  const ms=ostatnia-pierwsza
  const hz=(okno.length-1)*1000/(ostatnia-okno[0]||1)
  return wiarygodnosc({i,ms,hz,pewnosc:q,zaniki,przerwy,tempo:rytm,demo})
 },get tempo(){return rytm},get ostrzez(){return rytm||braki>0},
  opis(){
   const a=wynik()
   return [a.hz+' Hz',a.stabilne+'% stabilnych',faza,kat===null?'—':kat+'°','pewność '+q+'%',
    'utracone klatki '+(straty??'—'),'odrzucone '+braki,'luki >400 ms '+przerwy,'niepotwierdzone '+a.niepotwierdzone,
    'automat '+a.automat,powod].filter(Boolean).join(' · ')
  }}
}

// Dane obserwatora pozostają w tej karcie. Tylko lokalny test, nigdy protokół One.
export function porownaj(nr,obserwator,zatwierdzono,d){
 const max=nr===6?3600:200
 if(!Number.isInteger(nr)||nr<1||nr>11||![obserwator,zatwierdzono].every(x=>Number.isInteger(x)&&x>=0&&x<=max))throw RangeError('Sprawdź liczby')
 const automat=d?.probki?d.automat:null
 return {nr,jednostka:nr===6?'s':'powt',obserwator,automat,zatwierdzono,
  roznica:automat===null?null:automat-obserwator,zrodlo:d?.zrodlo??'ręcznie',
  hz:d?.hz??null,stabilne:d?.stabilne??null,przerwy:d?.zaniki??null,
  lukiCzasu:d?.przerwy??null,powody:d?.przyczyny??{},odrzucone:d?.odrzucone??null}
}

// Jakość wejścia do licznika. Nie ocenia techniki ani zdrowia.
export function wiarygodnosc({i,ms,hz,pewnosc,zaniki,przerwy,tempo,demo}){
 if(demo||!pewnosc||ms>=1200&&hz<6)return 'NIEDOSTĘPNY'
 if(ms<2000||hz<9||pewnosc<65||zaniki||przerwy||tempo||i===4)return 'OGRANICZONY'
 return 'WIARYGODNY'
}
