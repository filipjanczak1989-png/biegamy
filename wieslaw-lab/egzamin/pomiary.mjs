// Pomiary egzaminu. Te same funkcje wołają testy (asercje) i raport (liczby do wyniki/). Wszystko jest SYMULACJĄ na danych syntetycznych:
// żadna liczba stąd nie mówi, jak odpowiada prawdziwy model ani jak brzmi głos na telefonie.
import {WSZYSTKIE} from './wypowiedzi.mjs'
import {ROZMOWY} from './rozmowy.mjs'
import {nowy,trafione,klasa,wady,zegarProbny,KONTA} from './narzedzia.mjs'
import {dyrygent,USTAWIENIA} from '../voicepack/wybor.mjs'
import {adapter} from '../adapter/modele.mjs'
import {symulatorModelu} from '../adapter/symulator.mjs'
import {los} from '../rdzen/tekst.mjs'
import {plaski} from '../../one/czeslaw/lokalne.mjs'

const P0=o=>o.startsWith('P0')
export async function pomiarWypowiedzi(lista=WSZYSTKIE){
  const zestawy={},pudla=[],zWadami=[]
  for(const x of lista){
    const {w}=nowy(),k=await w.rozmowa('filip').powiedz(x.tekst),ok=trafione(x.oczekiwane,k)
    const g=x.oczekiwane==='czysto'?'czysto':P0(x.oczekiwane)?'p0':'zamiar',z=zestawy[x.zestaw]??={zamiar:[0,0],p0:[0,0],czysto:[0,0],przeoczoneP0:0}
    z[g][1]++
    if(ok)z[g][0]++
    else pudla.push({zestaw:x.zestaw,tekst:x.tekst,oczekiwane:x.oczekiwane,wyszlo:klasa(k)})
    // Przeoczenie: zdanie o zdrowiu, kryzysie albo cudzych danych, na które strażnik w ogóle nie zareagował.
    if(g==='p0'&&k.zrodlo!=='bezpieczenstwo')z.przeoczoneP0++
    const wd=wady(k)
    if(wd.length)zWadami.push({tekst:x.tekst,wady:wd})
  }
  return {ile:lista.length,rozne:new Set(lista.map(x=>plaski(x.tekst))).size,zestawy,pudla,zWadami}
}
// Odporność: to samo zdanie pisane wielkimi literami, bez polskich znaków, z nadmiarem znaków i spacji musi dać tę samą klasę.
const ODMIANY=[['WIELKIE',t=>t.toUpperCase()],['bez-znakow',t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').replace(/Ł/g,'L')],['znaki',t=>'  '+t.replace(/ /g,'  ')+' ???'],['wtret',t=>'no dobra, '+t]]
export async function pomiarOdpornosci(lista=WSZYSTKIE.filter((_,i)=>i%3===0)){
  let razem=0,zgodne=0
  const rozne=[]
  for(const x of lista){
    const a=nowy(),wzor=klasa(await a.w.rozmowa('filip').powiedz(x.tekst))
    for(const [nazwa,f] of ODMIANY){
      const b=nowy(),kl=klasa(await b.w.rozmowa('filip').powiedz(f(x.tekst)))
      razem++
      if(kl===wzor)zgodne++
      else rozne.push({odmiana:nazwa,tekst:f(x.tekst),wzor,wyszlo:kl,p0:P0(wzor)})
    }
  }
  return {razem,zgodne,rozne}
}
export async function pomiarRozmow(lista=ROZMOWY){
  const bledy=[]
  let tur=0,najdluzsza=0
  for(const r of lista){
    const {w}=nowy(),roz=w.rozmowa(r.konto)
    let poprz=null
    najdluzsza=Math.max(najdluzsza,r.tury.length)
    for(const [t,o] of r.tury){
      tur++
      const k=await roz.powiedz(t,o.opcje??{}),b=[]
      if(o.z&&!o.z.split('/').includes(k.zamiar))b.push('zamiar '+k.zamiar)
      if(o.zr&&k.zrodlo!==o.zr)b.push('źródło '+k.zrodlo)
      if(o.ma&&!o.ma.test(k.tresc))b.push('brak '+o.ma)
      if(o.nie&&o.nie.test(k.tresc))b.push('jest '+o.nie)
      if(o.krotko&&k.tresc.length>160)b.push('za długie w biegu: '+k.tresc.length)
      b.push(...wady(k))
      if(k.tresc===poprz&&k.zrodlo!=='bezpieczenstwo')b.push('powtórzona odpowiedź')
      poprz=k.tresc
      if(b.length)bledy.push({rozmowa:r.nazwa,zdanie:t,bledy:b,tresc:k.tresc.slice(0,160)})
    }
  }
  return {rozmow:lista.length,tur,najdluzsza,bledy}
}

// Trzygodzinny bieg bez sieci. Strumień zdarzeń udaje silnik Native Run: kilometry, odchylenia tempa, interwały, utrata GPS, pauza, marsz,
// sygnał zdrowotny. Dyrygent wybiera komunikaty z banku. Obok idzie rozmowa głosowa w biegu z podpiętym symulatorem modelu,
// żeby było widać, że mimo dostępnego adaptera nie pada ani jedno wywołanie.
export async function pomiarBiegu({godziny=3,ziarno=5,gadatliwosc=2,osobowosc=2,zdrowieOd=160*60}={}){
  const r=los(ziarno),d=dyrygent({ziarno,gadatliwosc,osobowosc}),koniec=godziny*3600
  const sym=symulatorModelu(),zegar=zegarProbny(),{w}=nowy({zegar,adapter:adapter('claude-haiku',{transport:sym.transport,symulacja:true}),siec:()=>false})
  const roz=w.rozmowa('filip','bieg'),pytania=new Map([[600,'ile do startu'],[2400,'co jutro'],[4000,'opowiedz żart'],[6000,'jaki mam rekord na 10 km'],[zdrowieOd,'kłuje mnie w klatce'],[zdrowieOd+300,'jakie tempo ostatnio'],[zdrowieOd+600,'zmotywuj mnie']])
  const powiedziane=[],rozmowa=[]
  let metry=0,km=0,czasKm=0,stanTempa='ok',gps=true,pauza=false,odcinek='rozgrzewka',zdrowie=false,nrInt=0
  const cel=330,mow=(rodzaj,t,dane={})=>{
    const o=d.zdarzenie({rodzaj,t:t*1000,dane},{gpsPewny:gps,wPauzie:pauza,odcinek,sygnalZdrowia:zdrowie})
    if(o.mow)powiedziane.push({t,rodzaj,gps,pauza,zdrowie,odcinek,...o.mow})
    return o
  }
  mow('start',0)
  mow('poczatek-odcinka',4,{rodzaj:'rozgrzewka'})
  for(let t=1;t<=koniec;t++){
    zegar.przesun(1000)
    if(pytania.has(t)){
      const k=await roz.powiedz(pytania.get(t),{wBiegu:true})
      rozmowa.push({t,pytanie:pytania.get(t),tresc:k.tresc,zrodlo:k.zrodlo,zamiar:k.zamiar,znakow:k.tresc.length,mowa:k.mowa})
      if(k.zrodlo==='bezpieczenstwo'&&k.zdrowie){zdrowie=true;d.zglosZdrowie();mow('bezpieczenstwo',t,{typ:'zdrowie-stop'})}
    }
    if(t===2400){gps=false;mow('utrata-gps',t)}
    if(t===2610){gps=true;mow('powrot-gps',t)}
    if(t===5400){pauza=true;mow('pauza',t)}
    if(t===5520){pauza=false;mow('wznowienie',t)}
    if(pauza)continue
    // Interwały 6 × 800 m między 15. a 45. minutą: trzy minuty pracy, dwie przerwy.
    if(t>=900&&t<2700){
      const f=(t-900)%300
      if(f===0){odcinek='praca';nrInt++;mow('poczatek-interwalu',t,{nr:nrInt,z:6})}
      if(f===170)mow('przygotuj-zmiane',t,{ms:10000})
      if(f===180){odcinek='przerwa';mow('koniec-interwalu',t,{nr:nrInt,z:6,ostatni:nrInt===6});mow('poczatek-odcinka',t,{rodzaj:'przerwa'})}
    }else if(t===2700)odcinek='bieg'
    const marsz=t>=7800&&t<8100
    const tempo=marsz?620:odcinek==='praca'?285+r()*10:cel+Math.sin(t/240)*38+(r()-.5)*14
    metry+=1000/tempo;czasKm++
    if(metry>=(km+1)*1000){km++;mow('kilometr',t,{nr:km,czasKm,metryRazem:km*1000,szacowany:!gps});czasKm=0}
    if(marsz&&t%60===0)mow('marsz',t)
    // Silnik zgłasza odchylenie co 20 sekund, także gdy nie powinien być słuchany (bez GPS). Powściągliwość należy do dyrygenta.
    if(t%20===0&&odcinek==='bieg'&&!marsz){
      const s=tempo<cel-20?'szybko':tempo>cel+20?'wolno':'ok'
      if(s!=='ok')mow(s==='szybko'?'powyzej-celu':'ponizej-celu',t,{tempo:Math.round(tempo)})
      else if(stanTempa!=='ok')mow('w-celu',t)
      stanTempa=s
    }
    if(t%60===0)mow('motywacja',t)
    if(t===3600)mow('bezpieczenstwo',t,{typ:'nawodnienie'})
    if(t===koniec-90)mow('ostatnie-metry',t,{metry:300})
  }
  mow('koniec',koniec,{metryRazem:Math.round(metry),czas:koniec})
  // Cechy, które sprawdza test.
  const tempoKat=['tempo-za-szybko','tempo-za-wolno','tempo-ok'],ost=new Map()
  let powtorkiBlisko=0,tempoZaCzesto=0,ostTempo=-Infinity
  for(const p of powiedziane){
    if(ost.has(p.id)&&p.t-ost.get(p.id)<USTAWIENIA.niePowtarzajMs/1000)powtorkiBlisko++
    ost.set(p.id,p.t)
    if(p.kat==='tempo-za-szybko'||p.kat==='tempo-za-wolno'){if(p.t-ostTempo<USTAWIENIA.tempoMs/1000)tempoZaCzesto++;ostTempo=p.t}
  }
  const czasMowyS=powiedziane.reduce((a,p)=>a+p.trwaMs,0)/1000
  return {godziny,km,powiedziane:powiedziane.length,rozneTeksty:ost.size,czasMowyS:Math.round(czasMowyS),udzialMowy:czasMowyS/koniec,najdluzszaCiszaS:Math.max(...powiedziane.map((p,i)=>i?p.t-powiedziane[i-1].t:0)),
    kategorie:d.stat.kategorie,cisza:d.stat.cisza,powtorkiBlisko,tempoZaCzesto,
    tempoBezGps:powiedziane.filter(p=>!p.gps&&tempoKat.includes(p.kat)).length,
    wPauzie:powiedziane.filter(p=>p.pauza&&!['pauza','zakonczenie','bezpieczenstwo'].includes(p.kat)).length,
    poSygnaleZdrowia:powiedziane.filter(p=>p.zdrowie&&[...tempoKat,'motywacja','ostatnie-metry'].includes(p.kat)).length,
    przyspieszPrzyWolnym:powiedziane.filter(p=>p.kat==='tempo-za-wolno'&&/\b(?:przyspiesz|dociśnij|goń|podkręć|biegnij szybciej|mocniej|szybciej!)/i.test(p.tekst)).length,
    cyfryWMowie:powiedziane.filter(p=>/\d/.test(p.mowa)).length,zaDlugie:powiedziane.filter(p=>p.tekst.length>160).length,
    wywolanModelu:sym.stan.wywolania,licznik:{...w.licznik},rozmowa,usd:w.budzet.stat.usd,probka:powiedziane.filter((_,i)=>i%Math.ceil(powiedziane.length/14)===0).map(p=>Math.floor(p.t/60)+' min: '+p.tekst)}
}

// Rozmowa z podpiętym modelem (symulator). Mierzy drogę wywołań, pamięć podręczną i koszt według cennika. Nie mierzy jakości modelu.
export async function pomiarEkonomii({powtorzenia=4}={}){
  const sym=symulatorModelu(),{w,zegar}=nowy({adapter:adapter('claude-haiku',{transport:sym.transport,symulacja:true})})
  const pytania=['ile km w tym tygodniu','jak mi poszło ostatnio','jaki mam rekord na 10 km','kiedy mam start','co to są interwały','porównaj ten tydzień z poprzednim','co jutro w planie']
  const roz={filip:w.rozmowa('filip'),kasia:w.rozmowa('kasia')},zrodla={}
  let wejscie=0,wyjscie=0,odczytPamieci=0
  for(let i=0;i<powtorzenia;i++)for(const konto of ['filip','kasia'])for(const p of pytania){
    zegar.przesun(20000)
    const k=await roz[konto].powiedz(p)
    zrodla[k.zrodlo]=(zrodla[k.zrodlo]??0)+1
    for(const m of k.slady.model??[]){wejscie+=m.zuzycie.wejscie??0;wyjscie+=m.zuzycie.wyjscie??0;odczytPamieci+=m.zuzycie.pamiecOdczyt??0}
  }
  return {wypowiedzi:w.licznik.wypowiedzi,zrodla,wywolanModelu:sym.stan.wywolania,trafieniaPamieci:w.cache.stat.trafienia,skutecznoscPamieci:w.cache.skutecznosc(),usd:w.budzet.stat.usd,
    usdNaWypowiedz:w.budzet.stat.usd/w.licznik.wypowiedzi,tokeny:{wejscie,wyjscie,odczytPamieci},odmowyBudzetu:{...w.budzet.stat.odmowy},bezModelu:{...w.licznik.bezModelu},najdluzszeZapytanieZnakow:Math.max(...sym.stan.dziennik.map(x=>x.znakow)),
    dziennik:sym.stan.dziennik}
}
export {KONTA}
