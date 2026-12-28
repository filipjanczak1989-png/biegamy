// Pełne cykle obu nóg na sekundę. Jedna faza dla symulatora, stadionu i IK.
export function cykle(v){
 if(v<=0)return 0
 if(v<1.6)return v*.68
 return Math.min(1.95,1.088+.38*(1-Math.exp(-(v-1.6)*.92))+.057*(v-1.6))
}
export const petla=800
export const tryby=['przygoda','trening','dzieci','rower']
export const profile={Potato:[.48,0,90],Low:[.68,0,350],Medium:[1,512,600],High:[1.25,1024,900],Ultra:[1.75,2048,1300]}
const ogranicz=(x,a,b)=>Math.max(a,Math.min(x,b))
export function naped(typ,kadencja){
  if(!Number.isFinite(kadencja)||kadencja<0||kadencja>220) throw RangeError('Sprawdź kadencję.')
  if(typ==='rower') return {ms:kadencja*.077,wat:Math.round(kadencja**2*.021)}
  if(typ==='bieg') return {ms:kadencja/60*1.25,wat:null}
  throw RangeError('Nieznane źródło.')
}
// Odcinki liczone w metrach wirtualnych. Każda przeszkoda ma boczne obejście.
export function obiekt(i,tryb,bezSkokow){
  const rodzaje=['moneta','moneta','skok','moneta','unik','moneta','przysiad','brama']
  const j=i%8
  let typ=rodzaje[j]
  if(typ==='skok' && (bezSkokow||tryb==='dzieci')) typ='unik'
  if((tryb==='trening'||tryb==='rower') && typ!=='brama') typ='moneta'
  return {typ,tor:[0,0,0,1,1,-1,-1,0][j],m:25*(i+1),i}
}
export function gra(tryb='przygoda',bezSkokow=false){
  if(!tryby.includes(tryb)) throw RangeError()
  const s={tryb,m:0,t:0,tor:0,x:0,wynik:0,monety:0,bramy:0,ominiete:0,
    skok:0,nisko:0,v:0,stan:'gotowy',ruch:0}
  const naTrasie=i=>obiekt(i,tryb,bezSkokow)
  function akcja(a){
    if(s.stan==='koniec') return
    if(a==='stop'||a==='pauza'){
      s.stan=a==='stop'?'koniec':'pauza'
      s.v=s.skok=s.nisko=0
      return
    }
    if(a==='start'){s.stan='gra';return}
    if(s.stan!=='gra') return
    if(a==='lewo'||a==='prawo') s.tor=ogranicz(s.tor+(a==='lewo'?-1:1),-1,1)
    if(tryb==='rower') return
    if(a==='skok'&&!s.skok&&!s.nisko&&!bezSkokow&&tryb!=='dzieci') s.skok=.92
    if(a==='przysiad'&&!s.skok) s.nisko=1.25
  }
  function krok(dt,v){
    if(s.stan!=='gra') return
    if(!Number.isFinite(dt)||dt<0||dt>.5||!Number.isFinite(v)||v<0||v>18){
      akcja('pauza')
      return 'przerwa'
    }
    s.v=Math.min(v,tryb==='dzieci'?2.4:18)
    const i=Math.floor(s.m/25)
    const cel=naTrasie(i)
    const zdarzenie=s.v>0 && s.m+s.v*dt>=cel.m
    // Wirtualny odcinek kończy się na linii mety także przy nieregularnym odświeżaniu.
    const meta=zdarzenie&&cel.m===petla
    if(meta)dt=(petla-s.m)/s.v
    const doCelu=zdarzenie?(cel.m-s.m)/s.v:dt
    const pozycja=t=>s.tor+(s.x-s.tor)*Math.exp(-10*t)
    let wynik
    if(zdarzenie){
      const blisko=Math.abs(pozycja(doCelu)-cel.tor)<.6
      const skok=s.skok-doCelu
      if(cel.typ==='brama'){
        s.bramy++
        s.wynik+=50
        wynik='brama'
      }else if(cel.typ==='moneta'){
        if(blisko){s.monety++;s.wynik+=10;wynik='moneta'}
      }else if(!blisko||(cel.typ==='skok'&&skok>.12&&skok<.8)||(cel.typ==='przysiad'&&s.nisko>doCelu)){
        s.wynik+=25
        wynik='sukces'
      }else{
        s.ominiete++
        wynik='omin'
      }
    }
    s.t+=dt
    s.x=pozycja(dt)
    s.skok=Math.max(0,s.skok-dt)
    s.nisko=Math.max(0,s.nisko-dt)
    s.m+=dt*s.v
    s.ruch+=dt*(tryb==='rower'?s.v/.077/60:cykle(s.v))*Math.PI*2
    if(meta||s.m>=petla){s.m=petla;akcja('stop')}
    return wynik
  }
  return {s,krok,akcja,naTrasie}
}
// Adapter przyjmuje wyłącznie chwilowe cechy ruchu z lokalnego źródła.
// Kalibracja neutralnej pozycji, potem zbocza gestów i limit wieku.
export function ruch(){
  let ostatni=-Infinity, baza=0, n=0, poprzedni='stoj', kandydat='',od=0
  function reset(){
    baza=n=0
    poprzedni='stoj'
    kandydat=''
    return {stan:'utrata',ms:0}
  }
  function odczyt(p,teraz){
    if(!p||![teraz,p.t,p.jakosc,p.x,p.kadencja].every(Number.isFinite)||
       p.t<=ostatni||p.t>teraz||teraz-p.t>250||p.osoby!==1||
       p.jakosc<.85||p.jakosc>1||Math.abs(p.x)>1||p.kadencja<0||p.kadencja>220||
       !['stoj','bieg','skipA','skipC','przysiad','skok','wykrok','rownowaga'].includes(p.gest)) return reset()
    if(p.t-ostatni>250) reset()
    ostatni=p.t
    if(n<15){
      if(p.gest!=='stoj'||p.kadencja!==0||(n&&Math.abs(p.x-baza/n)>.06)) return reset()
      baza+=p.x
      n++
      return {stan:'kalibracja',ms:0}
    }
    const dx=p.x-baza/n
    const a=dx<-.18?'lewo':dx>.18?'prawo':p.gest
    if(kandydat!==a){kandydat=a;od=p.t}
    let gest=null
    if(p.t-od>=90 && poprzedni!==a){poprzedni=a;gest=a}
    const ms=['bieg','skipA','skipC'].includes(p.gest)?naped('bieg',p.kadencja).ms:0
    return {stan:'gra',ms,gest}
  }
  return {odczyt,reset,sprawdz:t=>!Number.isFinite(t)||t-ostatni>250?reset():null}
}

// Bez karty graficznej obraz liczy procesor. Przeglądarka mówi o tym sama (odmowa kontekstu bez zastrzeżeń) albo nazwą renderera.
export function rysujeProcesor(kontekst){
  let gl=null
  try{gl=kontekst()}catch{}
  if(!gl)return true
  const d=gl.getExtension('WEBGL_debug_renderer_info')
  const nazwa=String(gl.getParameter(d?d.UNMASKED_RENDERER_WEBGL:gl.RENDERER)??'')
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(nazwa)
}
// Jeden znacznik po rysowaniu. Bez synchronicznego oczekiwania na GPU.
// Przy zajętym GPU pomijamy żądanie animacji, nie przesuwamy zegara gry.
export function kolejkaObrazu(gl){
  let znacznik=null
  function zwolnij(){
    if(znacznik!==null&&!gl.isContextLost())gl.deleteSync(znacznik)
    znacznik=null
  }
  function wyslano(){
    zwolnij()
    if(!gl.isContextLost())znacznik=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
  }
  function gotowa(){
    if(gl.isContextLost()){
      znacznik=null
      return false
    }
    if(znacznik===null)return true
    const stan=gl.clientWaitSync(znacznik,0,0)
    if(stan===gl.TIMEOUT_EXPIRED)return false
    zwolnij()
    return stan===gl.ALREADY_SIGNALED||stan===gl.CONDITION_SATISFIED
  }
  return {wyslano,gotowa,zwolnij}
}

// Każde wznowienie ma własny callback. Stara klatka nie może wznowić gry.
export function petlaKlatek(rysuj,zamow=f=>requestAnimationFrame(f),anuluj=id=>cancelAnimationFrame(id)){
  let aktywna=null,id=null
  function start(){
    if(aktywna)return
    function krok(t){
      if(aktywna!==krok)return
      id=null
      rysuj(t)
      if(aktywna===krok)id=zamow(krok)
    }
    aktywna=krok
    id=zamow(krok)
  }
  function stop(){
    aktywna=null
    if(id!==null)anuluj(id)
    id=null
  }
  return {start,stop}
}

// Zegar RAF i wejście do callbacku mają wspólne źródło czasu, ale mogą się różnić.
// Logika i render dotyczą poprzedniej narysowanej klatki. Nie mierzą czasu GPU.
export function sladKlatek(){
  const slad=[]
  let raf=null,wejscie=null,wzorzec=null
  function wznow(){raf=wejscie=wzorzec=null}
  function krok(t,teraz,ostatni,pominiete,logika,render,m){
    const dt=ostatni?t-ostatni:0
    const przerwa=wejscie===null?0:teraz-wejscie
    if(raf!==null&&(t-raf>150||teraz-wejscie>150||dt>500)){
      // Wzorzec zegarów podczas pauzy. Bez wnioskowania o sterowniku lub GPU.
      if(dt>500){
        wzorzec=pominiete>0&&t-raf<=150&&teraz-wejscie<=150?'pominięcia renderera':
          t-raf>500&&wejscie-raf>500&&teraz-wejscie<=150?'opóźnione wejście poprzedniej klatki':
          teraz-wejscie>500?'przerwa między wywołaniami':'mieszany'
      }
      if(slad.length===5)slad.shift()
      slad.push({m:Math.floor(m),raf:t-raf,krok:dt,realnie:teraz-wejscie,
        zwloka:teraz-t,pominiete,logika,render})
    }
    raf=t
    wejscie=teraz
    return przerwa
  }
  return {krok,wznow,wzorzec:()=>wzorzec,odczyt:()=>slad.slice()}
}

// RAF może zwrócić czas sprzed synchronicznego przygotowania sceny.
// Symulacja rusza od pierwszego wejścia po starcie lub wznowieniu.
// Potem liczymy cały odstęp od ostatniego kroku, także po pominięciu renderu.
export function czasKlatki(t,teraz,ostatni){
  const baza=ostatni||Math.max(t,teraz)
  return {baza,dt:Math.max(0,t-baza)/1000}
}

// Wyłącznie lokalna symulacja klawiatury i przycisku ekranowego.
// Stan w km/h. Całkowanie trapezem z uwzględnieniem chwili osiągnięcia celu.
export function regulator(tryb){
  if(!tryby.includes(tryb))throw RangeError('Nieznany tryb')
  const [max,start,gaz,hamulec]={
    przygoda:[22,12,4,6],trening:[30,10,3.5,6],dzieci:[8.5,6,2.5,4],rower:[54,24,5,8]
  }[tryb]
  let cel=start,v=0
  return {
    max,get cel(){return cel},get predkosc(){return v},
    ustaw(kmh){
      if(!Number.isFinite(kmh))throw RangeError('Nieprawidłowa prędkość')
      cel=ogranicz(Math.round(kmh*2)/2,1,max)
    },
    reset(){v=0},
    krok(dt,aktywny){
      if(!Number.isFinite(dt)||dt<=0||dt>.5){v=0;return 0}
      const docelowa=aktywny?cel:0
      const przed=v,a=docelowa>v?gaz:hamulec
      const zmiana=Math.abs(docelowa-v)
      const czas=Math.min(dt,zmiana/a)
      v=zmiana<=a*dt?docelowa:v+Math.sign(docelowa-v)*a*dt
      return ((przed+v)*czas*.5+v*(dt-czas))/(3.6*dt)
    }
  }
}

// Jednokierunkowa granica renderera. Brak sterowania, sesji i referencji do stanu gry.
// ujecie: lokalny numer odcinka gry. Kadry tego samego ujęcia łączy płynny ruch kamery, nowy numer to cięcie. Niczego nie mówi o osobie.
export function kadr({s,duch,partner,naTrasie},stroj,ujecie){
  return Object.freeze({s:Object.freeze({...s}),stroj,ujecie,duch,partner,naTrasie:i=>({...naTrasie(i)})})
}
