import {dobryUklad,stronaUkladu,znakUkladu,zywyUklad} from './uklad.mjs'
import {postep,dzienTreningu} from './postep.mjs'
import {tygodnie} from './cele.mjs'
import {podsumujImporty,opisImportu,poPoprawkach,dziennik as dziennikImportow} from './dziennik.mjs'
import {randomBytes} from 'node:crypto'
import {sprzedZgody} from './dzien-polski.mjs'

const identyfikator=()=>randomBytes(24).toString('hex')
const wymagaj=(ok,kod=403)=>{
  if(!ok) throw Object.assign(Error('Operacja niedostępna.'),{kod})
}
const zdolnosci={
  zawodnik:['czekaj','nieCzekaj','zapiszMnie','wypiszMnie','mojeWizyty','historiaGry','wynikGry','seria','krok','wlasne','zgoda','gra','importuj','porownaj','rozstrzygnij','podgladKorekty','celTygodnia'],
  trener:['pulpit','raportSerii','raportBiegu','decyzjePlanu','plan','szkic','zatwierdz','odrzuc'],
  wlasciciel:['studio','cyklGrafiku','odwolajTermin','noweZajecia','usunZajecia','przyznajWejscia','branding','odwolaj','przywrocDemo','paruj','uniewaznij','rezerwuj','zwolnij','obecnosc','rozpocznij','zakoncz','rozlicz'],
  pracownik:['studio','przyznajWejscia','rezerwuj','zwolnij','obecnosc','rozpocznij','zakoncz'],
  administrator:['studio','branding','paruj','uniewaznij'],
  klub:['wydarzenia'],
  operator:['platforma','pakiet']
}
// Zanim osoba pierwszy raz zmieni cel, każdy tydzień ma cel z jej profilu.
const historiaCelu=a=>a.cele??(a.cel===null?[]:[['2000-01-03',a.cel]])
const wymaganyModul={trener:'coach',wlasciciel:'studio',pracownik:'studio',administrator:'studio'}
export const jednostki=['zawodnicy','trenerzy','lokalizacje','urzadzenia','asystent']
const zuzycie=o=>({zawodnicy:o.osoby.length,trenerzy:new Set(o.osoby.map(a=>a.trener)).size,
  lokalizacje:o.miejsca.filter(m=>!m.zamkniete).length,urzadzenia:o.sprzet.length,asystent:o.wykorzystane})
const dni=['Pon','Wt','Śr','Czw','Pt','Sob','Ndz']
export const biblioteka=['Spokojny bieg','Rytmy','Mobilność','Bieg ciągły','Długi bieg','Odpoczynek']
import {pamiec} from './decyzje.mjs'
// Stałe numery stanowisk próby. Nowe konta nie dziedziczą wpisów po zmianie kolejności.
const stale=new Map([['bm/demo',1],['bm/b2',2],['klub/s1',3],['fit/f1',4]])
// Convergence: tożsamość dostarczana z zewnątrz (dane.tozsamosc) może przydzielić numery
// kolejnym profilom. Stałe numery prób pozostają nienaruszone i nie dają się przemapować.
function numeryProfili(dodatkowe=[]){
  const mapa=new Map(stale),zajete=new Set(stale.values())
  wymagaj(Array.isArray(dodatkowe),503)
  for(const [klucz,nr] of dodatkowe){
    wymagaj(typeof klucz==='string'&&/^[a-z0-9_-]{1,48}\/[a-z0-9_-]{1,48}$/.test(klucz)&&Number.isSafeInteger(nr)&&nr>0,503)
    if(mapa.get(klucz)===nr)continue
    wymagaj(!mapa.has(klucz)&&!zajete.has(nr),503)
    mapa.set(klucz,nr)
    zajete.add(nr)
  }
  return mapa
}
export function platforma(dane,zegar=Date.now,archiwum,bazaSerii,korekty=()=>[],wyniki,przyjete=()=>[],zgodyTrenera,siatka=null,pokrycie=()=>null,poOdejsciu=()=>{},zasady={}){
  const zewnetrzna=dane.tozsamosc===true,probki=dane.probki!==false
  const zakresy=numeryProfili(zewnetrzna?dane.zakresy:[])
  // Przy prawdziwych kontach plan jest jeden: kalendarz trenera. Tydzień liczymy z niego przy każdym odczycie, a stara siatka nie przyjmuje zmian.
  const jedenPlan=zewnetrzna&&!probki
  const zKalendarza=(o,a)=>jedenPlan?{...a,szkic:null,historia:[],...(siatka&&a.zgoda&&a.trener?siatka(o.id,a.id,a.trener,dzienTreningu(zegar()).tydzien):
    {plan:Array(7).fill(''),zlecenia:Array(7).fill(0),wersja:0})}:a
  const trening=postep(bazaSerii)
  const importy=archiwum??pamiec()
  const {organizacje,katalog,konta}=structuredClone(dane)
  const profile=[],zakresOsoby=new WeakMap()
  function ulozProfile(){
    profile.length=0
    for(const o of organizacje)for(const a of o.osoby){
      const zakres=zakresy.get(o.id+'/'+a.id)
      if(!zakres)continue
      profile.push({zakres,a})
      zakresOsoby.set(a,zakres)
    }
  }
  ulozProfile()
  // Odmowy są ograniczone do zakresu organizacji. Przywrócenie korzysta
  // tylko z ról zdefiniowanych w konfiguracji syntetycznej.
  const wzorce=structuredClone(konta)
  const odwolane=new Map()
  // Kolejność wpisów zastępuje niezależny licznik wizyt i salda karnetu.
  // Każda rezygnacja zamyka cykl. Brak numeru oznacza wyłącznie pierwszą rezerwację.
  const wizyty=[],wizytyOrg=new Map()
  function dolozWizyty(nowe){
    for(const w of nowe){
      wizyty.push(w)
      if(!wizytyOrg.has(w.org))wizytyOrg.set(w.org,[])
      wizytyOrg.get(w.org).push(w)
    }
  }
  function wolne(o,id){
    return !o.zajecia.some(z=>z.sesje?.some(w=>w.stanowisko===id&&w.koniec===null))
  }
  const warszawa=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'})
  // Archiwum jest widokiem dziennika. Przy odtwarzaniu liczy się dzień operacji.
  const miniony=(z,dzis)=>Boolean(z.data&&z.data<dzis&&!z.sesje?.some(w=>w.koniec===null))
  const zajete=(o,dzis)=>o.zajecia.filter(z=>!miniony(z,dzis)).length
  function przygotujGrafik(o,typ,q,czas,miejsca,historyczny){
    wymagaj(Number.isSafeInteger(czas)&&czas>=0,503)
    const dzis=warszawa.format(czas)
    const klucze=Object.keys(q).sort().join()
    if(typ==='odwolajTermin'){
      wymagaj(klucze==='zajecia'&&!historyczny,400)
      const z=znajdz(o.zajecia,q.zajecia)
      wymagaj(z.data&&(!miejsca||miejsca.includes(z.miejsce)))
      if(z.odwolany)return null
      wymagaj(z.data>=dzis&&!z.lista.length&&!z.kolejka?.length,409)
      return {dodano:0,zastosuj:()=>{z.odwolany=true}}
    }
    wymagaj(klucze==='od,tygodnie,wyjatki,wzor',400)
    const {wzor,od,tygodnie,wyjatki}=q
    const z=miejsca?znajdz(o.zajecia,wzor):historyczny
    wymagaj(z&&!z.data&&z.id===wzor&&(!miejsca||miejsca.includes(z.miejsce)))
    wymagaj(o.miejsca.some(x=>x.id===z.miejsce)&&typeof z.nazwa==='string'&&z.nazwa.length&&
      /^([01]\d|2[0-3]):[0-5]\d$/.test(z.godzina)&&Number.isSafeInteger(z.limit)&&z.limit>0,503)
    const zapis={id:wzor,nazwa:z.nazwa,godzina:z.godzina,miejsce:z.miejsce,limit:z.limit}
    wymagaj(typeof od==='string'&&/^20\d{2}-\d{2}-\d{2}$/.test(od)&&
      Number.isInteger(tygodnie)&&tygodnie>=1&&tygodnie<=12&&Array.isArray(wyjatki)&&wyjatki.length<tygodnie,400)
    const poczatek=Date.parse(od+'T12:00Z')
    wymagaj(Number.isFinite(poczatek)&&warszawa.format(poczatek)===od,400)
    const dni=Array.from({length:tygodnie},(_,i)=>warszawa.format(poczatek+i*7*86400000))
    wymagaj(dni.at(-1)<'2100'&&new Set(wyjatki).size===wyjatki.length&&wyjatki.every(x=>dni.includes(x)),400)
    const daty=dni.filter(x=>!wyjatki.includes(x))
    const klucz=JSON.stringify([wzor,daty])
    if(o.zajecia.some(x=>x.klucz===klucz))return null
    wymagaj(od>=dzis&&zajete(o,dzis)+daty.length<=250,409)
    const nowe=daty.map(data=>{
      const id=wzor+'-'+data
      wymagaj(!o.zajecia.some(x=>x.id===id||x.data===data&&x.miejsce===z.miejsce&&x.godzina===z.godzina),409)
      return {id,data,klucz,nazwa:z.nazwa,godzina:z.godzina,miejsce:z.miejsce,limit:z.limit,lista:[],obecni:[]}
    })
    return {dodano:nowe.length,zapis,zastosuj:()=>o.zajecia.push(...nowe)}
  }
  // Próba kontraktu w Convergence, do przyjęcia przez właściciela One: własne zajęcia i wejścia studia. Leżą w dzienniku wizyt,
  // więc po restarcie liczą się w tej samej kolejności. Własne zajęcia są wzorem cyklu: rezerwuje się dopiero termin z datą.
  function przygotujZajecia(o,z,czas){
    wymagaj(Number.isSafeInteger(czas)&&czas>=0,503)
    wymagaj(z&&Object.keys(z).sort().join()==='godzina,id,limit,miejsce,nazwa'&&/^z[a-f0-9]{8}$/.test(z.id)&&
      typeof z.nazwa==='string'&&/^[\p{L}\p{N}][\p{L}\p{N} .,()+/-]{0,59}$/u.test(z.nazwa)&&z.nazwa.trim()===z.nazwa&&
      typeof z.godzina==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(z.godzina)&&Number.isSafeInteger(z.limit)&&z.limit>0&&z.limit<=200&&
      o.miejsca.some(m=>m.id===z.miejsce),400)
    wymagaj(zajete(o,warszawa.format(czas))<250&&!o.zajecia.some(x=>x.id===z.id||!x.data&&x.nazwa===z.nazwa&&x.godzina===z.godzina&&x.miejsce===z.miejsce),409)
    return ()=>o.zajecia.push({...z,wzor:true,lista:[],obecni:[]})
  }
  function przygotujUsuniecie(o,id){
    const z=o.zajecia.find(x=>x.id===id)
    wymagaj(z?.wzor)
    return ()=>o.zajecia.splice(o.zajecia.indexOf(z),1)
  }
  function przygotujWejscia(k,ile){
    wymagaj(Number.isSafeInteger(ile)&&ile!==0&&Math.abs(ile)<=100,400)
    wymagaj(k.wejscia+ile>=0&&k.wejscia+ile<=1000,409)
    return ()=>{k.wejscia+=ile}
  }
  // Studio OS: kto ma wizyty w kilku lokalizacjach, nosi ich listę. Bez niej liczy się jedna, jak dotąd.
  const wLokalizacji=(k,z)=>k.miejsce===z.miejsce||Boolean(k.miejsca?.includes(z.miejsce))
  // karnet: numer karnetu Studio OS, który pokrywa wizytę. Taka wizyta nie zużywa wejść przyznanych w recepcji.
  function przygotujWizyte(o,k,z,typ,teraz,stanowisko,karnet){
    wymagaj(!z.wzor,409)
    wymagaj(karnet===undefined||/^[a-f0-9]{32}$/.test(karnet)&&['rezerwuj','czekaj','obecnosc'].includes(typ),503)
    const pokryte=karnet!==undefined||k.wejscia>0
    if(z.data){
      wymagaj(!z.odwolany,409)
      const dzis=warszawa.format(teraz)
      if(['obecnosc','rozpocznij'].includes(typ))wymagaj(z.data===dzis,409)
      if(['rezerwuj','czekaj'].includes(typ))wymagaj(z.data>=dzis,409)
    }
    if(stanowisko!==undefined){
      wymagaj(typ==='rozpocznij'&&typeof stanowisko==='string',400)
      wymagaj(o.stanowiska?.some(w=>w.id===stanowisko&&w.miejsce===z.miejsce))
      wymagaj(wolne(o,stanowisko),409)
    }
    wymagaj(wLokalizacji(k,z))
    wymagaj(Number.isSafeInteger(teraz)&&teraz>=0,503)
    if(typ==='czekaj'){
      wymagaj(pokryte&&z.lista.length===z.limit&&!z.lista.includes(k.id)&&!z.kolejka?.includes(k.id),409)
      return ()=>{z.kolejka??=[];z.kolejka.push(k.id)}
    }
    if(typ==='nieCzekaj'){
      wymagaj(z.kolejka?.includes(k.id),409)
      return ()=>{
        z.kolejka=z.kolejka.filter(id=>id!==k.id)
        z.cykle??=new Map()
        z.cykle.set(k.id,(z.cykle.get(k.id)??0)+1)
      }
    }
    if(typ==='rezerwuj'){
      wymagaj(pokryte&&z.lista.length<z.limit&&!z.lista.includes(k.id),409)
      wymagaj(!z.kolejka?.length||z.kolejka[0]===k.id,409)
      return ()=>{
        if(z.kolejka?.length){
          z.kolejka.shift()
          // Żądanie wycofania wysłane przed awansem nie może anulować nowej wizyty.
          z.cykle??=new Map()
          z.cykle.set(k.id,(z.cykle.get(k.id)??0)+1)
        }
        z.lista.push(k.id)
        zaznaczKarnet(z,k.id,karnet)
      }
    }
    wymagaj(z.lista.includes(k.id),409)
    if(typ==='zwolnij'){
      wymagaj(!z.obecni.includes(k.id),409)
      return ()=>{
        z.lista=z.lista.filter(id=>id!==k.id)
        z.cykle??=new Map()
        z.cykle.set(k.id,(z.cykle.get(k.id)??0)+1)
      }
    }
    if(typ==='obecnosc'){
      wymagaj(pokryte&&!z.obecni.includes(k.id),409)
      return ()=>{
        z.obecni.push(k.id)
        zaznaczKarnet(z,k.id,karnet)
        if(karnet===undefined)k.wejscia--
      }
    }
    wymagaj(z.obecni.includes(k.id),409)
    const sesja=z.sesje?.find(w=>w.klient===k.id)
    if(typ==='rozpocznij'){
      wymagaj(!sesja&&!o.zajecia.some(x=>x.sesje?.some(w=>w.klient===k.id&&w.koniec===null)),409)
      return ()=>{
        z.sesje??=[]
        z.sesje.push({klient:k.id,start:teraz,koniec:null,...(stanowisko?{stanowisko}:{})})
      }
    }
    wymagaj(typ==='zakoncz'&&sesja&&sesja.koniec===null&&teraz>=sesja.start,409)
    return ()=>{sesja.koniec=teraz}
  }
  function zaznaczKarnet(z,klient,karnet){
    if(karnet===undefined&&!z.karnety)return
    z.karnety??=new Map()
    if(karnet===undefined)z.karnety.delete(klient)
    else z.karnety.set(klient,karnet)
  }
  // Ile razy karnet już pokrył obecność i ile rezerwacji czeka. Liczy to wyłącznie dziennik wizyt.
  function uzycieKarnetu(o,karnet,poza=null){
    const dzis=warszawa.format(zegar())
    let obecnosci=0,rezerwacje=0
    for(const z of o.zajecia){
      if(z===poza||z.id===poza?.id||!z.karnety)continue
      for(const [klient,nr] of z.karnety){
        if(nr!==karnet)continue
        if(z.obecni.includes(klient))obecnosci++
        else if(z.lista.includes(klient)&&!z.odwolany&&(!z.data||z.data>=dzis))rezerwacje++
      }
    }
    return {obecnosci,rezerwacje}
  }
  function karnetNa(o,k,z,typ){
    if(!['rezerwuj','czekaj','obecnosc'].includes(typ))return undefined
    return pokrycie({org:o.id,konto:k.id,typ,godzina:z.godzina,data:z.data??warszawa.format(zegar()),miejsce:z.miejsce,wzor:z.data?z.id.slice(0,-11):z.id,zarezerwowany:z.karnety?.get(k.id)},nr=>uzycieKarnetu(o,nr,z))??undefined
  }
  // Klient spoza bieżącego członkostwa. Historia wizyt jest dziennikiem, więc odtworzenie musi przyjąć także jego wpisy.
  const bylyKlient=(id,z)=>({id,miejsce:z.miejsce,wejscia:Number.MAX_SAFE_INTEGER})
  // Kto odszedł, oddaje przyszłe miejsca, kolejkę i zajęte stanowisko. Obecności zostają jako fakty.
  function zwolnijMiejsca(o){
    const dzis=warszawa.format(zegar()),byly=id=>!o.klienci.some(k=>k.id===id)
    for(const z of o.zajecia){
      const zapisz=(id,typ)=>zapiszWizyte(o,bylyKlient(id,z),z,typ,{cykl:z.cykle?.get(id)??0})
      for(const w of [...z.sesje??[]])if(w.koniec===null&&w.start<=zegar()&&byly(w.klient))zapisz(w.klient,'zakoncz')
      if(z.odwolany||z.data&&z.data<dzis)continue
      for(const id of [...z.kolejka??[]])if(byly(id))zapisz(id,'nieCzekaj')
      for(const id of [...z.lista])if(byly(id)&&!z.obecni.includes(id))zapisz(id,'zwolnij')
    }
    // Rezerwacje stanowisk prowadzi Studio OS. Zwalnia je ta sama chwila, a nie następne wejście obsługi na ekran.
    poOdejsciu(o.id,o.klienci.map(k=>k.id))
  }
  function zapiszWizyte(o,k,z,typ,q){
    const cykl=Object.hasOwn(q,'cykl')?q.cykl:0
    wymagaj(Number.isSafeInteger(cykl)&&cykl>=0,400)
    wymagaj(cykl===(z.cykle?.get(k.id)??0),409)
    const czas=zegar()
    if(typ==='zwolnij'&&z.kolejka?.length){
      // Przygotuj komplet zdarzeń na kopii. Odtworzenie nie zależy od późniejszych zmian ról.
      const kopia=structuredClone(z)
      const zmiany=[]
      function dodaj(klient,operacja,karnet){
        przygotujWizyte(o,klient,kopia,operacja,czas,undefined,karnet)()
        zmiany.push({org:o.id,klient:klient.id,zajecia:z.id,typ:operacja,czas,...(karnet?{karnet}:{})})
      }
      wymagaj(q.stanowisko===undefined,400)
      dodaj(k,typ)
      while(kopia.kolejka.length){
        const id=kopia.kolejka[0]
        const klient=o.klienci.find(x=>x.id===id)??bylyKlient(id,z)
        const aktywny=(!z.data||z.data>=warszawa.format(czas))&&konta.find(x=>x.id===id)?.role.some(r=>
          r.org===o.id&&r.rola==='zawodnik'&&r.miejsca.includes(z.miejsce))
        const karnet=aktywny?karnetNa(o,klient,kopia,'rezerwuj'):undefined
        if(aktywny&&(karnet||klient.wejscia>0)){
          dodaj(klient,'rezerwuj',karnet)
          break
        }
        dodaj(klient,'nieCzekaj')
      }
      dopiszWizyty(zmiany)
      Object.assign(z,kopia)
      return
    }
    const karnet=karnetNa(o,k,z,typ)
    const zastosuj=przygotujWizyte(o,k,z,typ,czas,q.stanowisko,karnet)
    const wpis={org:o.id,klient:k.id,zajecia:z.id,typ,czas,...(q.stanowisko?{stanowisko:q.stanowisko}:{}),...(karnet?{karnet}:{})}
    dopiszWizyty([wpis])
    zastosuj()
  }
  function odtworzWizyty(wpisy){
    wymagaj(Array.isArray(wpisy),503)
    for(const wpis of wpisy){
      try{
        const {org,klient,zajecia,typ,czas}=wpis
        const o=organizacje.find(x=>x.id===org)
        if(['noweZajecia','usunZajecia','wejscia'].includes(typ)){
          wymagaj(Object.keys(wpis).sort().join()===(typ==='wejscia'?'czas,ile,klient,org,typ':'czas,org,typ,zajecia'),503)
          // Wejścia osoby, która odeszła, zostają w dzienniku i wracają razem z nią.
          const k=typ==='wejscia'&&o.klienci.find(x=>x.id===klient)
          if(typ==='noweZajecia')przygotujZajecia(o,zajecia,czas)()
          else if(typ==='usunZajecia')przygotujUsuniecie(o,zajecia)()
          else if(k)przygotujWejscia(k,wpis.ile)()
          else wymagaj(zewnetrzna&&typeof klient==='string'&&Number.isSafeInteger(wpis.ile),503)
          dolozWizyty([wpis])
          continue
        }
        if(typ==='cyklGrafiku'||typ==='odwolajTermin'){
          wymagaj(Object.keys(wpis).sort().join()===(typ==='cyklGrafiku'?'czas,org,q,typ,wzor':'czas,org,q,typ'),503)
          przygotujGrafik(o,typ,wpis.q,czas,null,wpis.wzor).zastosuj()
          dolozWizyty([wpis])
          continue
        }
        const z=o.zajecia.find(x=>x.id===zajecia)
        const k=o.klienci.find(x=>x.id===klient)??(zewnetrzna&&z&&typeof klient==='string'?bylyKlient(klient,z):undefined)
        const pola=Object.keys(wpis).sort().join()
        wymagaj(k&&z&&['czas,klient,org,typ,zajecia','czas,klient,org,stanowisko,typ,zajecia','czas,karnet,klient,org,typ,zajecia'].includes(pola),503)
        przygotujWizyte(o,k,z,typ,czas,wpis.stanowisko,wpis.karnet)()
        dolozWizyty([wpis])
      }catch{
        wymagaj(false,503)
      }
    }
  }
  const uspione=new Map()
  // Po zimnym starcie tylko Convergence zna numery dawnych profili.
  // Jego synchroniczne czyszczenie następuje PO zapomnij, bez zmiany nr migawki.
  let sprawdzPoUsunieciu=false
  function uzgodnijUspione(){
    if(!sprawdzPoUsunieciu)return
    if(uspione.size){
      const zachowane=bazaSerii.zakresy()
      for(const nr of uspione.keys())if(!zachowane.has(nr))uspione.delete(nr)
    }
    sprawdzPoUsunieciu=false
  }
  // Okres zgody to numer ostatniej decyzji zawodnika wobec bieżącego trenera, z Genesis. Flaga One nie widzi cofnięcia
  // i ponownego udzielenia jednego zakresu, gdy drugi pozostaje w mocy, ani zmian przy wyłączonym One.
  // Migawka bez numeru: najwyżej 1 to zgoda nigdy niecofnięta, więc okres trwa. Większy jest niejednoznaczny, więc zaczyna się nowy.
  const tenSamOkres=(zapisany,a,z)=>zapisany===undefined?(a.okresy?.[z]??0)<=1:zapisany===(a.okresy?.[z]??0)
  const nowyOkres=a=>{a.okresZgody=++a.wersja}
  let okresyDoZapisu=false
  function odtworzProfil(a,w){
    const zgodaZewnetrzna=a.zgoda
    wymagaj(w&&typeof w.zgoda==='boolean'&&Number.isSafeInteger(w.wersja)&&w.wersja>0,503)
    wymagaj(Array.isArray(w.plan)&&w.plan.length===7&&w.plan.every(x=>biblioteka.includes(x)),503)
    wymagaj(Array.isArray(w.zlecenia)&&w.zlecenia.length===7&&w.zlecenia.every(x=>Number.isSafeInteger(x)&&x>=0&&x<=w.wersja),503)
    // Starsze migawki nie przechowywały decyzji. Nie rekonstruujemy ich z planu.
    const poprawny=lista=>Array.isArray(lista)&&lista.length===7&&lista.every(t=>biblioteka.includes(t))
    const decyzje=w.historia===undefined?[]:w.historia
    wymagaj(Array.isArray(decyzje),503)
    let ostatnia=0
    for(const h of decyzje){
      wymagaj(h&&['zatwierdz','odrzuc'].includes(h.typ)&&typeof h.autor==='string'&&
        Number.isSafeInteger(h.wersja)&&h.wersja>ostatnia&&h.wersja<w.wersja&&
        Number.isSafeInteger(h.kiedy)&&Number.isFinite(new Date(h.kiedy).getTime())&&
        poprawny(h.przed)&&poprawny(h.propozycja),503)
      ostatnia=h.wersja
    }
    a.historia=decyzje.map(({typ,wersja,autor,kiedy,przed,propozycja})=>
      ({typ,wersja,autor,kiedy,przed,propozycja}))
    if(w.cele!==undefined){
      wymagaj(Array.isArray(w.cele)&&w.cele.length&&Number.isSafeInteger(w.celNr)&&w.celNr>0&&
        w.cele.every(([od,m],i)=>/^\d{4}-\d\d-\d\d$/.test(od)&&(!i||od>w.cele[i-1][0])&&(m===null||Number.isSafeInteger(m)&&m>0)),503)
      Object.assign(a,{cele:w.cele,celNr:w.celNr,cel:w.cele.at(-1)[1]})
    }
    const szkic=w.szkic??null
    if(szkic!==null){
      wymagaj(w.zgoda&&poprawny(szkic.plan)&&typeof szkic.autor==='string'&&
        typeof szkic.z==='string'&&Number.isSafeInteger(szkic.wersjaZ)&&szkic.wersjaZ>0,503)
      if(szkic.autor===a.trener&&(!zewnetrzna||tenSamOkres(w.okresPlanu,a,'plan'))){
        const {plan,autor,z,wersjaZ}=szkic
        a.szkic={plan,autor,z,wersjaZ}
      }
    }
    const okres=w.okresZgody===undefined?0:w.okresZgody
    wymagaj(Number.isSafeInteger(okres)&&okres>=0&&okres<=w.wersja,503)
    a.okresZgody=okres
    a.zgoda=zewnetrzna?zgodaZewnetrzna:w.zgoda
    a.plan=w.plan.slice()
    a.zlecenia=w.zlecenia.slice()
    a.wersja=w.wersja
    if(zewnetrzna&&!tenSamOkres(w.okresTreningow,a,'treningi'))nowyOkres(a)
  }
  if(bazaSerii){
    const migawka=bazaSerii.migawka
    const poprzedniFormat=migawka===null||Array.isArray(migawka)
    if(!poprzedniFormat){
      wymagaj([2,3].includes(migawka.format)&&Array.isArray(migawka.odmowy)&&Array.isArray(migawka.profile)&&
        (zewnetrzna||migawka.profile.length===profile.length),503)
      if(migawka.format===3)odtworzWizyty(migawka.wizyty)
      // Przy zewnętrznej tożsamości role pochodzą z Genesis. Dawne odmowy One są tylko historią.
      for(const {org,konto} of zewnetrzna?[]:migawka.odmowy){
        const k=konta.find(x=>x.id===konto)
        wymagaj(k&&organizacje.some(o=>o.id===org)&&k.role.some(r=>r.org===org)&&
          !k.role.some(r=>r.org===org&&r.rola==='wlasciciel'),503)
        odwolane.set(JSON.stringify([org,konto]),{org,konto})
        k.role=k.role.filter(r=>r.org!==org)
      }
    }
    const zapis=poprzedniFormat?migawka:migawka.profile
    if(zapis!==null){
      wymagaj(Array.isArray(zapis)&&(zapis.length===0||zewnetrzna||zapis.length===profile.length),503)
      const poNumerze=new Map(zapis.map(w=>[w?.zakres,w])),osobyOrg=new Map(),znane=new Set(profile.map(x=>x.zakres))
      for(const {a,zakres} of profile){
        if(!zapis.length){
          if(!zewnetrzna)a.zgoda=false
          continue
        }
        const w=poNumerze.get(zakres)
        // Profile przychodzą i odchodzą razem z członkostwem w Genesis. Nowy zaczyna od stanu wzorca.
        if(!w&&zewnetrzna)continue
        odtworzProfil(a,w)
      }
      // Zgoda na plan mogła zmienić się, gdy One nie działał. Szkic oparty na planie takiej osoby traci podstawę.
      if(zewnetrzna)for(const o of organizacje)for(const a of o.osoby){
        if(!a.szkic)continue
        if(!osobyOrg.has(o.id))osobyOrg.set(o.id,new Map(o.osoby.map(b=>[b.id,b])))
        const zrodlo=osobyOrg.get(o.id).get(a.szkic.z),w=zrodlo&&poNumerze.get(zakresOsoby.get(zrodlo))
        if(!w||zrodlo.trener!==a.szkic.autor||!tenSamOkres(w.okresPlanu,zrodlo,'plan'))a.szkic=null
      }
      // Zapis profilu, którego właściciel odszedł, czeka nietknięty na jego powrót.
      if(zewnetrzna)for(const w of zapis){
        wymagaj(w&&Number.isSafeInteger(w.zakres)&&w.zakres>0,503)
        if(!znane.has(w.zakres))uspione.set(w.zakres,w)
      }
    }
    const poNumerze=new Map((zapis??[]).map(w=>[w?.zakres,w]))
    if(zewnetrzna)for(const {a,zakres} of profile){
      // Brak zapisu profilu traktujemy jak migawkę sprzed numerów okresów: rozmowy mogły powstać, zanim One zapisał migawkę.
      const w=poNumerze.get(zakres)
      if(!w&&!tenSamOkres(undefined,a,'treningi'))nowyOkres(a)
      if(w?.okresPlanu!==(a.okresy?.plan??0)||w.okresTreningow!==(a.okresy?.treningi??0))okresyDoZapisu=true
    }
  }
  const zapisProfilu=(zakres,w)=>({zakres,wersja:w.wersja,plan:w.plan,zgoda:w.zgoda,okresZgody:w.okresZgody??0,
    zlecenia:w.zlecenia??Array(7).fill(0),szkic:w.zgoda?w.szkic:null,historia:w.historia,...(w.cele?{cele:w.cele,celNr:w.celNr}:{}),
    // Szkic należy do okresu zgody na plan, a rozmowa o biegu i importy do okresu zgody na treningi.
    ...(zewnetrzna?{okresPlanu:w.okresy?.plan??0,okresTreningow:w.okresy?.treningi??0}:{})})
  // Projektujemy zapis przed zmianą obiektów w pamięci. Przy błędzie pozostają bez zmian.
  // same: tylko te profile się zmieniły (razem ze zmiany). Bez tego wskazania zapisujemy wszystkie.
  function utrwal(zmiany,odmowy=odwolane,historiaWizyt=wizyty,same=null){
    if(!bazaSerii)return
    uzgodnijUspione()
    const zapis=(lista,dawne)=>({format:3,wizyty:historiaWizyt,odmowy:[...odmowy.values()],profile:lista.map(([zakres,a])=>zapisProfilu(zakres,{...a,...zmiany.get(a)})).concat(dawne)})
    if(same&&bazaSerii.zakresy){
      const nry=[...new Set([...same,...zmiany.keys()])].map(a=>[zakresOsoby.get(a),a])
      if(nry.every(([nr])=>nr)&&bazaSerii.utrwal(zapis(nry,same.dawne??[]),{czesc:true}))return
    }
    bazaSerii.utrwal(zapis(profile.map(({zakres,a})=>[zakres,a]),[...uspione.values()]))
  }
  // Wizyta nie zmienia żadnego profilu, więc zapisujemy tylko ją. Zapis idzie przed zmianą w pamięci.
  function dopiszWizyty(nowe){
    if(bazaSerii&&(sprawdzPoUsunieciu||!bazaSerii.dopiszWizyty?.(nowe)))utrwal(new Map(),odwolane,[...wizyty,...nowe])
    dolozWizyty(nowe)
  }
  // Bieżące okresy zapisujemy przy starcie. Inaczej kolejna zmiana przy wyłączonym One nie miałaby się z czym porównać.
  if(okresyDoZapisu)utrwal(new Map())
  if(zewnetrzna)organizacje.forEach(zwolnijMiejsca)
  // Szkic z cudzego tygodnia traci podstawę przy wycofaniu zgody źródła.
  function zgody(o,osoby,tak,odmowy){
    const zmiany=new Map(osoby.map(a=>[a,{zgoda:tak,okresZgody:a.wersja+1,szkic:null,wersja:a.wersja+1}]))
    if(!tak){
      const ids=new Set(osoby.map(a=>a.id))
      for(const a of o.osoby){
        if(!zmiany.has(a)&&a.szkic&&ids.has(a.szkic.z)){
          zmiany.set(a,{szkic:null,wersja:a.wersja+1})
        }
      }
    }
    utrwal(zmiany,odmowy,wizyty,[])
    for(const [a,zmiana] of zmiany){
      Object.assign(a,zmiana)
      odswiezRelacje(o.id,a.trener,a.id)
    }
  }
  function indeks(lista){
    const mapa=new Map(lista.map(x=>[x.id,x]))
    wymagaj(mapa.size===lista.length,400)
    return mapa
  }
  // Indeks profilu ma zakres organizacji. Identyfikator nie stanowi autoryzacji.
  const poKoncie=indeks(konta)
  const poOrganizacji=indeks(organizacje)
  const poOsobie=new Map(organizacje.map(o=>[o.id,indeks(o.osoby)]))
  const gry=new Map()
  const sesje=new Map(), pary=new Map(), dziennik=[]
  function znajdz(lista,id){
    const x=lista instanceof Map?lista.get(id):lista.find(w=>w.id===id)
    wymagaj(x)
    return x
  }
  function zapisz(s,typ){
    // Czyta to wyłącznie operator platformy, dwanaście ostatnich czynności operatorów. Wpisy pozostałych tylko zajmowałyby pamięć serwera.
    if(s.rola!=='operator')return
    dziennik.push({kiedy:zegar(),konto:s.konto,org:s.org,rola:s.rola,typ})
    if(dziennik.length>100)dziennik.splice(0,80)
  }
  // Wersja odczytu trenera jest prywatna dla jego sesji. Cofnięcie
  // nie powinno ujawniać aktywności zawodnika innym pracownikom.
  function odswiezRelacje(org,konto,zawodnik){
    for(const s of sesje.values()){
      if(s.org!==org)continue
      if(s.rola==='trener'&&s.konto===konto)s.rewizja++
      if(s.rola==='zawodnik'&&s.konto===zawodnik)s.rewizja++
    }
  }
  function dostep(s){
    bazaSerii?.aktualna()
    wymagaj(s && s.do>zegar(),401)
    const konto=znajdz(poKoncie,s.konto)
    const przydzial=konto.role.find(r=>r.org===s.org && r.rola===s.rola)
    wymagaj(przydzial)
    if(s.rola==='operator'){
      wymagaj(s.org==='platforma')
      return {}
    }
    const o=znajdz(poOrganizacji,s.org)
    const p=znajdz(katalog,o.pakiet)
    const modul=wymaganyModul[s.rola]
    wymagaj(!modul||p.moduly.includes(modul))
    return {o,p,przydzial}
  }
  function zamknij(id){
    sesje.delete(id)
    for(const [kod,w] of pary) if(w.id===id) pary.delete(kod)
  }
  function otworz(konto,org,rola){
    return nowaSesja(konto,org,rola)
  }
  function nowaSesja(konto,org,rola,zastepowana){
    const s={konto,org,rola,rewizja:0,do:zegar()+1800000}
    dostep(s)
    for(const [id,x] of sesje) if(x.do<=zegar()) zamknij(id)
    // Limit laboratoryjny na konto, łącznie dla wszystkich jego klubów i ról.
    let liczba=0
    for(const [id,x] of sesje)if(x.konto===konto&&id!==zastepowana)liczba++
    wymagaj(liczba<100,429)
    const id=identyfikator()
    sesje.set(id,s)
    zapisz(s,'otwarcie')
    return id
  }
  // Próba kontraktu w Convergence: sesja żyje dalej, dopóki osoba odnawia logowanie. Nie ożywia zamkniętej i nie skraca.
  function przedluz(id,doKiedy){
    const s=sesje.get(id)
    dostep(s)
    wymagaj(Number.isSafeInteger(doKiedy),400)
    s.do=Math.max(s.do,doKiedy)
  }
  function przelacz(id,org,rola){
    const s=sesje.get(id)
    dostep(s)
    const nastepna=nowaSesja(s.konto,org,rola,id)
    zamknij(id)
    return nastepna
  }
  function obrazImportu(o,a,stan,poprawki,typ,q,idSesjiImportu=null,zdarzenia=przyjete(o.id,a.id)){
      const d=dziennikImportow().otworz(o.id,a.id)
      if(stan.nr){
        const pierwsza={id:'proba',utc:Date.parse('2026-01-01T07:00:00Z'),
          strefa:'Europe/Warsaw',metry:5000,czas:1670,ruch:1500}
        d.port('gps','telefon')(pierwsza)
        d.port('sprzet','zegarek')({...pierwsza,metry:4990,utc:pierwsza.utc+20000})
        if(['duplikat','osobny'].includes(stan.decyzja)){
          d.rozstrzygnij('zegarek','proba',stan.decyzja)
        }
      }
      // Pierwotne próbki nie zmieniają się. Decyzja o duplikacie ma pierwszeństwo.
      const historia=[]
      // Komendy sprzed wprowadzenia id mogły dotyczyć tylko wpisu „proba”.
      const pasuje=(x,w)=>x.dostawca===w.dostawca&&(Object.hasOwn(x,'id')?x.id:'proba')===w.id
      const wpisy=d.wpisy()
      if(typ==='podgladKorekty')wymagaj(wpisy.some(w=>pasuje(q,w)),400)
      for(const w of wpisy){
        let numer=1
        for(const z of poprawki.filter(x=>pasuje(x,w))){
          try{d.zmien(w.dostawca,w.id,numer++,z.operacja,z.metry,z.opis)}
          catch{wymagaj(false,typ==='podgladKorekty'?409:503)}
        }
        historia.push({id:w.id,dzien:w.dzien,dostawca:w.dostawca,zrodlo:w.zrodlo,wersje:d.historia(w.dostawca,w.id)})
      }
      const para=d.porownaj().at(0)
      if(para){
        try{para.wpis.stan=poPoprawkach(para.wpis,poprawki.filter(x=>pasuje(x,para.wpis)))}
        catch{wymagaj(false,503)}
      }
      const aktywne=d.wpisy()
      const grupy=new Map()
      for(const zapis of zdarzenia){
        // Plan i pomiary mają niezależne okresy zgód. Własna historia pozostaje
        // pełna, trener nie dostaje dawnych przypisań nawet w surowym raporcie.
        const z=idSesjiImportu&&zapis.przypisanie&&zapis.przypisanie.okres!==(a.okresy?.plan??0)
          ?{...zapis,przypisanie:null}:zapis
        const klucz=JSON.stringify([z.dostawca,z.id])
        if(!grupy.has(klucz))grupy.set(klucz,[])
        const lista=grupy.get(klucz)
        wymagaj(z.wersja===lista.length+1,503)
        lista.push(z)
      }
      let widoczne=0
      const odbiorca=idSesjiImportu&&grupy.size?odbiorcaOceny(idSesjiImportu,a.id):null
      for(const lista of grupy.values()){
        // "typ" zdarzenia opisuje rewizję (import, korekta FIT), nie rodzaj treningu. Zostaje w historii.
        // Na aktywnym wpisie konsument czytałby go jako rodzaj biegu, jak pojedynki Heritage.
        const {id,dostawca,zrodlo,dzien,aktywny,typ:rewizja,...reszta}=lista.at(-1)
        if(idSesjiImportu&&lista.some(z=>z.odbiorca!==odbiorca))continue
        widoczne+=lista.length
        // Każda rewizja One niesie czas, ruch i nazwę. Bramka FIT i adapter telefonu zapisują pierwszą
        // rewizję bez nazwy, więc projekcja uzupełnia ją pustą. Zapis w dzienniku pozostaje bez zmian.
        historia.push({id,dostawca,zrodlo,dzien,wersje:lista.map(z=>({...z,nazwa:z.nazwa??''}))})
        if(reszta.przypisanie&&reszta.przypisanie.okres!==(a.okresy?.plan??0))reszta.przypisanie=null
        if(aktywny)aktywne.push({id,dostawca,zrodlo,dzien,...reszta})
      }
      const raport=d.raport('2026-01-01')
      if(widoczne)Object.assign(raport,podsumujImporty(aktywne))
      return {wpisy:aktywne,historia,cel:a.cel,raport,para,
        wersja:stan.nr+poprawki.length+widoczne,trwale:!!archiwum}
  }
  // Tylko dla serwera po sprawdzeniu obu zgód i blokad pod blokadą grupy.
  function wynikiPojedynku(s,d,teraz,punkty,sprawdzWynik){
    const k=kontekst(s.id)
    wymagaj(k.rola==='zawodnik'&&k.rewizja===s.rewizja&&k.org===d.org&&[d.od,d.do].includes(k.konto))
    const o=znajdz(poOrganizacji,k.org),zawodnicy=poOsobie.get(k.org)
    return [d.od,d.do].map(konto=>{
      wymagaj(znajdz(poKoncie,konto).role.some(r=>r.org===o.id&&r.rola==='zawodnik'))
      const a=znajdz(zawodnicy,konto)
      const zakres=zakresy.get(o.id+'/'+a.id)
      wymagaj(zakres)
      const stan=importy.stan(zakres),poprawki=korekty(o.id,a.id)
      wymagaj(!poprawki.length||stan.nr>0,503)
      const m=obrazImportu(o,a,stan,poprawki,'porownaj',{})
      wymagaj(!m.para,409)
      sprawdzWynik?.(k.org,konto,m)
      return {org:k.org,konto,id:d.id,dostep:true,...punkty(m,d,teraz)}
    })
  }
  // Dziennik osoby, której dostęp jest już zamknięty, a zapisy jeszcze istnieją: usunięte konto albo odebrana rola. Wyłącznie dla serwera, w chwili
  // usuwania danych (heritage/ulica-one.mjs). Czyta zapisy z bazy, a nie z sesji, bo sesji już nie da się otworzyć. Żadne polecenie tu nie prowadzi.
  function dziennikOdchodzacego(org,konto){
    const zakres=zakresy.get(org+'/'+konto)
    return obrazImportu({id:org},{id:konto,cel:null},zakres?importy.stan(zakres):{nr:0},korekty(org,konto),'porownaj',{})
  }
  // Dla porównywarki, po sprawdzeniu decyzji obu stron. Wychodzi tylko dzień, dystans i czas biegu, bez nazw, tętna i źródeł.
  function biegiDoPorownania(id,konto){
    const s=sesje.get(id),{o}=dostep(s)
    wymagaj(s.rola==='zawodnik')
    const a=znajdz(poOsobie.get(o.id),konto),zakres=zakresy.get(o.id+'/'+konto)
    wymagaj(zakres&&znajdz(poKoncie,konto).role.some(r=>r.org===o.id&&r.rola==='zawodnik'))
    return obrazImportu(o,a,importy.stan(zakres),korekty(o.id,a.id),'porownaj',{}).wpisy.map(({dzien,metry,czas})=>({dzien,metry,czas}))
  }
  // W laboratorium obowiązuje jedna zgoda. Przy zewnętrznej tożsamości brak zakresu oznacza odmowę.
  function zakresyRaportu(id,cel){
    const s=sesje.get(id)
    dostep(s)
    // Zawodnik pyta o to samo wyłącznie we własnej sprawie: co jego trener może dziś zobaczyć.
    const trener=s.rola==='trener'?s.konto:rozmowa(id,cel)
    if(!trener)return {}
    return zewnetrzna?(zgodyTrenera?.({org:s.org,konto:trener},cel)??{}):{plan:true,tetno:true}
  }
  // Jedna droga zmiany grafiku: z poleceń One i z portu Studio OS.
  function zmienGrafik(o,miejsca,typ,q){
    const lokalne=x=>miejsca.includes(x.miejsce)
    if(typ==='cyklGrafiku'||typ==='odwolajTermin'){
      const czas=zegar()
      const zmiana=przygotujGrafik(o,typ,q,czas,miejsca)
      if(!zmiana)return {dodano:0}
      const wpis={org:o.id,typ,czas,q:structuredClone(q),...(zmiana.zapis?{wzor:zmiana.zapis}:{})}
      dopiszWizyty([wpis])
      zmiana.zastosuj()
      return {dodano:zmiana.dodano}
    }
    if(['noweZajecia','usunZajecia','przyznajWejscia'].includes(typ)){
      const pola={noweZajecia:'godzina,limit,miejsce,nazwa',usunZajecia:'zajecia',przyznajWejscia:'ile,klient,wejscia'}
      wymagaj(Object.keys(q).sort().join()===pola[typ],400)
      const k=typ==='przyznajWejscia'&&znajdz(o.klienci.filter(k=>lokalne(k)||k.miejsca?.some(m=>miejsca.includes(m))),q.klient)
      const czas=zegar()
      let zastosuj,tresc
      if(k){
        // wejscia: stan, który obsługa widziała na ekranie. Podwójne kliknięcie nie doda karnetu dwa razy.
        wymagaj(q.wejscia===k.wejscia,409)
        zastosuj=przygotujWejscia(k,q.ile)
        tresc={klient:k.id,ile:q.ile}
      }else if(typ==='noweZajecia'){
        tresc={zajecia:{id:'z'+identyfikator().slice(0,8),...q}}
        wymagaj(miejsca.includes(q.miejsce))
        wymagaj(!o.miejsca.find(m=>m.id===q.miejsce)?.zamkniete,409)
        zastosuj=przygotujZajecia(o,tresc.zajecia,czas)
      }else{
        znajdz(o.zajecia.filter(lokalne),q.zajecia)
        zastosuj=przygotujUsuniecie(o,q.zajecia)
        tresc={zajecia:q.zajecia}
      }
      const wpis={org:o.id,typ:k?'wejscia':typ,czas,...tresc}
      dopiszWizyty([wpis])
      zastosuj()
      return k?{wejscia:k.wejscia}:{zajecia:tresc.zajecia.id??tresc.zajecia}
    }
  }
  function wykonaj(id,typ,q={}){
    const s=sesje.get(id)
    const {o,p,przydzial}=dostep(s)
    wymagaj(zdolnosci[s.rola].includes(typ)&&(!przydzial?.bezObslugi||typ==='studio'))
    wymagaj(q && Object.getPrototypeOf(q)===Object.prototype,400)
    const audyt=()=>zapisz(s,typ)
    if(typ==='platforma') return structuredClone({
      organizacje:organizacje.map(x=>({id:x.id,nazwa:x.nazwa,pakiet:x.pakiet,wersja:x.wersja,zuzycie:zuzycie(x)})),
      katalog,dziennik:dziennik.filter(x=>x.rola==='operator').slice(-12)
    })
    if(typ==='pakiet'){
      const cel=znajdz(poOrganizacji,q.org)
      const nowy=znajdz(katalog,q.pakiet)
      wymagaj(cel.wersja===q.wersja,409)
      const stan=zuzycie(cel)
      wymagaj(jednostki.every(k=>Number.isSafeInteger(nowy.limity[k])&&stan[k]<=nowy.limity[k]),409)
      cel.pakiet=nowy.id
      cel.wersja++
      for(const [klucz,x] of sesje) if(x.org===cel.id) zamknij(klucz)
      zapisz(s,'pakiet '+cel.id+' '+nowy.id)
      return true
    }
    wymagaj(!Object.hasOwn(q,'org')||q.org===o.id)
    const wlasny=()=>znajdz(poOsobie.get(o.id),s.konto)
    // Kilometry liczy dziennik. Przykładowe wpisy mają tylko profile próbne. Trener dostaje wpisy z bieżącego okresu zgody.
    const zDziennika=(a,trener)=>{
      const zakres=zakresy.get(o.id+'/'+a.id)
      return zakres?tygodnie(historiaCelu(a),obrazImportu(o,a,importy.stan(zakres),korekty(o.id,a.id),'porownaj',{},trener?id:null).wpisy):[]
    }
    const biegiTygodnia=(a,trener)=>a.metry.length?a.metry:zDziennika(a,trener).find(w=>w.od===dzienTreningu(zegar()).tydzien)?.metry??[]
    const przypisani=()=>o.osoby.filter(a=>a.trener===s.konto&&a.zgoda)
    if(['seria','krok','raportSerii'].includes(typ)){
      const a=zKalendarza(o,typ==='raportSerii'?znajdz(przypisani(),q.cel):wlasny())
      const zakres=zakresy.get(o.id+'/'+a.id)
      wymagaj(zakres)
      if(typ==='krok')return trening.potwierdz(zakres,a,zegar(),q)
      const raport={...trening.stan(zakres,a,zegar()),wersja:a.wersja}
      if(typ==='raportSerii'&&!zakresyRaportu(id,a.id).plan)raport.zlecenia=null
      return raport
    }
    const dostepDoWizyt=k=>Boolean(k&&(przydzial.miejsca.includes(k.miejsce)||k.miejsca?.some(m=>przydzial.miejsca.includes(m)))&&p.moduly.includes('studio'))
    if(['zapiszMnie','wypiszMnie','czekaj','nieCzekaj'].includes(typ)){
      wymagaj(Object.keys(q).sort().join(',')==='cykl,zajecia',400)
      const k=znajdz(o.klienci,wlasny().id)
      wymagaj(dostepDoWizyt(k))
      const z=znajdz(o.zajecia,q.zajecia)
      // Terminu, który minął, nie da się odwołać po fakcie: zniknąłby z listy nieobecności studia.
      wymagaj(typ!=='wypiszMnie'||!z.data||z.data>=warszawa.format(zegar()),409)
      zapiszWizyte(o,k,z,typ==='zapiszMnie'?'rezerwuj':typ==='wypiszMnie'?'zwolnij':typ,q)
      audyt()
      return true
    }
    if(typ==='mojeWizyty'){
      const grafik=Object.hasOwn(q,'grafik')&&q.grafik===true
      wymagaj(Object.keys(q).length===(grafik?1:0),400)
      const {id}=wlasny()
      const k=znajdz(o.klienci,id)
      wymagaj(dostepDoWizyt(k))
      const wpisy=[]
      for(const z of o.zajecia){
        if(!wLokalizacji(k,z)||!z.lista.includes(id))continue
        const sesja=z.sesje?.find(x=>x.klient===id)
        wpisy.push({...(z.data?{data:z.data}:{}),...(grafik?{zajecia:z.id,...(z.karnety?.has(id)?{karnet:true}:{})}:{}),nazwa:z.nazwa,godzina:z.godzina,obecny:z.obecni.includes(id),
          ...(sesja?.stanowisko?{stanowisko:o.stanowiska.find(x=>x.id===sesja.stanowisko).nazwa}:{}),
          start:sesja?.start??null,koniec:sesja?.koniec??null})
      }
      if(grafik){
        const terminy=o.zajecia.filter(z=>!z.wzor&&wLokalizacji(k,z)&&!z.obecni.includes(id)&&!z.odwolany&&(!z.data||z.data>=warszawa.format(zegar())||z.lista.includes(id)||z.kolejka?.includes(id))).map(z=>({
          ...(z.data?{data:z.data}:{}),
          zajecia:z.id,nazwa:z.nazwa,godzina:z.godzina,cykl:z.cykle?.get(id)??0,
          zapisany:z.lista.includes(id),wolne:z.limit-z.lista.length,
          ...(z.kolejka?.includes(id)?{pozycja:z.kolejka.indexOf(id)+1}:{})
        }))
        // Karnet Studio OS otwiera rezerwację tak samo jak wejścia z recepcji. Ekran wizyt pyta o jedno i drugie.
        for(const t of terminy)if(karnetNa(o,k,znajdz(o.zajecia,t.zajecia),'rezerwuj'))t.karnet=true
        return {wejscia:k.wejscia,wpisy,terminy}
      }
      return {wejscia:k.wejscia,wpisy}
    }
    if(typ==='wlasne'){
      const a=wlasny(),{id,nazwa,tempo,zgoda,cel,tetno,celNr=0}=a,{plan}=zKalendarza(o,a)
      const studio=dostepDoWizyt(o.klienci.find(x=>x.id===id))
      // Kilometry z dziennika liczy tylko ekran główny. Inne usługi pytają o profil przy każdym żądaniu.
      return structuredClone({id,nazwa,tempo,plan,zgoda,cel,metry:q.tydzien===true?biegiTygodnia(a):a.metry,tetno,studio,wersjaCelu:celNr,maTrenera:Boolean(a.trener),...(jedenPlan?{jedenPlan}:{})})
    }
    // Próba kontraktu w Convergence, do przyjęcia przez właściciela One.
    // Cel ustala właściciel profilu. Zmiana obowiązuje od bieżącego tygodnia w Polsce, a wcześniejsze tygodnie zachowują swój cel.
    if(typ==='celTygodnia'){
      const a=wlasny(),{tydzien}=dzienTreningu(zegar()),nr=a.celNr??0,dawne=historiaCelu(a)
      const widok=()=>({metry:a.cel,wersja:a.celNr??0,historia:structuredClone(historiaCelu(a)),tygodnie:zDziennika(a)})
      if(!Object.keys(q).length)return widok()
      wymagaj(Object.keys(q).sort().join()==='metry,wersja'&&Number.isSafeInteger(q.wersja)&&q.wersja>=0&&
        (q.metry===null||Number.isSafeInteger(q.metry)&&q.metry>=1000&&q.metry<=500000),400)
      // To samo żądanie po utraconej odpowiedzi.
      if(nr&&q.wersja===nr-1&&q.metry===a.cel&&dawne.at(-1)[0]===tydzien)return widok()
      wymagaj(q.wersja===nr&&(dawne.at(-1)?.[0]??'')<=tydzien,409)
      const zmiana={cele:[...dawne.filter(([od])=>od<tydzien),[tydzien,q.metry]],celNr:nr+1,cel:q.metry}
      utrwal(new Map([[a,zmiana]]),odwolane,wizyty,[])
      Object.assign(a,zmiana)
      audyt()
      return widok()
    }
    if(typ==='zgoda'){
      wymagaj(typeof q.tak==='boolean',400)
      const a=wlasny()
      if(a.zgoda===q.tak) return true
      zgody(o,[a],q.tak)
      audyt()
      return true
    }
    if(['importuj','porownaj','rozstrzygnij','podgladKorekty','raportBiegu'].includes(typ)){
      const trener=typ==='raportBiegu'
      const a=trener?znajdz(przypisani(),q.cel):wlasny()
      const zakres=trener?zakresy.get(o.id+'/'+a.id):zakresy.get(o.id+'/'+s.konto)
      wymagaj(zakres)
      const poprawki=korekty(o.id,a.id)
      let stan=importy.stan(zakres)
      const zdarzenia=przyjete(o.id,a.id)
      const wersja=stan.nr+poprawki.length+zdarzenia.length
      wymagaj(!poprawki.length||stan.nr>0,503)
      if(typ==='rozstrzygnij'){
        wymagaj(Object.keys(q).length===2&&Number.isSafeInteger(q.wersja)&&
          ['osobny','duplikat','cofnij'].includes(q.decyzja),400)
        wymagaj(q.wersja===wersja,409)
        stan=importy.operacja(zakres,stan.nr,q.decyzja)
        audyt()
      }else{
        if(typ==='podgladKorekty'){
          wymagaj(q.wersja===wersja&&['duplikat','osobny'].includes(stan.decyzja),409)
          wymagaj(['dystans','wycofaj','przywroc','opis'].includes(q.operacja)&&
            ['telefon','zegarek'].includes(q.dostawca)&&
            (q.dostawca==='telefon'||stan.decyzja==='osobny')&&
            (!Object.hasOwn(q,'id')||typeof q.id==='string'&&q.id.length>0)&&
            (q.operacja!=='opis'||Object.hasOwn(q,'id')&&opisImportu(q.opis))&&
            Object.keys(q).length===(['dystans','opis'].includes(q.operacja)?4:3)+Number(Object.hasOwn(q,'id'))&&
            (q.operacja!=='dystans'||Number.isSafeInteger(q.metry)&&q.metry>0),400)
          poprawki.push(q)
        }else wymagaj(Object.keys(q).length===(trener?1:0),400)
        // Próba kontraktu w Convergence: zmyślone biegi istnieją tylko w laboratorium. Poza nim dałyby kilometry i odznaki, których nikt nie zdobył.
        wymagaj(probki||typ!=='importuj')
        if(typ==='importuj'&&stan.nr===0){
          wymagaj(!zdarzenia.length,409)
          stan=importy.operacja(zakres,0,'wczytaj')
          audyt()
        }
      }
      const raport=obrazImportu(o,a,stan,poprawki,typ,q,trener?id:null,zdarzenia)
      if(typ==='raportBiegu'&&!zakresyRaportu(id,a.id).plan)return {...raport,cel:null}
      return raport
    }
    if(typ==='wynikGry'||typ==='historiaGry'){
      const a=wlasny()
      const wpisy=gry.get(a)??[]
      if(typ==='historiaGry')return wyniki?wyniki.ostatnie(o.id,a.id):wpisy.slice(-30).map(({zrodlo,punkty,metry})=>({zrodlo,punkty,metry}))
      const {kanal,nr,zrodlo,punkty,metry}=q
      wymagaj(Object.keys(q).length===5&&typeof kanal==='string'&&/^[a-f0-9]{32}$/.test(kanal)&&
        Number.isSafeInteger(nr)&&nr>0&&Number.isSafeInteger(metry)&&metry>0&&metry<=800&&
        Number.isSafeInteger(punkty)&&punkty>=0&&punkty<=100000&&['gra','symulacja'].includes(zrodlo),400)
      const wynik={zrodlo,punkty,metry,doSportu:false,doAkcji:false}
      if(wyniki){
        wyniki.zapisz(o.id,a.id,q)
        return wynik
      }
      const stary=wpisy.find(x=>x.kanal===kanal&&x.nr===nr)
      if(stary)wymagaj(stary.zrodlo===zrodlo&&stary.punkty===punkty&&stary.metry===metry,409)
      else{
        wymagaj(nr===(wpisy.findLast(x=>x.kanal===kanal)?.nr??0)+1,409)
        wpisy.push({kanal,nr,zrodlo,punkty,metry})
        gry.set(a,wpisy)
      }
      return wynik
    }
    if(typ==='gra'){
      wymagaj(Object.keys(q).length===2 && ['gra','symulacja'].includes(q.zrodlo) &&
        Number.isSafeInteger(q.punkty)&&q.punkty>=0,400)
      return {wersja:1,zrodlo:q.zrodlo,punkty:q.punkty,doSportu:false,doAkcji:false}
    }
    if(typ==='wydarzenia') return structuredClone(o.wydarzenia)
    const widokPlanu=osoba=>{
      const a=zKalendarza(o,osoba),szkic=a.szkic
      const dostepny=szkic&&szkic.autor===s.konto&&przypisani().some(x=>x.id===szkic.z)
      // Trener widzi bieżący cel. Kiedy i jak osoba go zmieniała, wie tylko ona.
      const {cele,celNr,...reszta}=a
      return {...reszta,szkic:dostepny?szkic:null,historia:a.historia.filter(h=>h.autor===s.konto)}
    }
    if(typ==='decyzjePlanu'){
      wymagaj(Object.keys(q).length===1,400)
      const a=zKalendarza(o,znajdz(przypisani(),q.cel))
      return {nazwa:a.nazwa,plan:a.plan.slice(),wersja:a.wersja,szkic:!!a.szkic,
        decyzje:structuredClone(widokPlanu(a).historia)}
    }
    if(typ==='pulpit'){
      const {tekst='',strona=0,cel=null}=q
      wymagaj(typeof tekst==='string'&&tekst.length<=60&&Number.isInteger(strona)&&strona>=0&&
        (cel===null||typeof cel==='string')&&Object.keys(q).every(k=>['tekst','strona','cel','uklad'].includes(k))&&dobryUklad(q.uklad??null),400)
      const szukaj=tekst.trim().toLocaleLowerCase('pl')
      const wszyscy=przypisani(),lista=wszyscy.filter(a=>a.nazwa.toLocaleLowerCase('pl').includes(szukaj)),uklad=zywyUklad('pulpit/'+o.id+'/'+s.konto,q.uklad??null,lista,strona>0||cel!==null,12,wszyscy)
      // Wskazana osoba rozstrzyga o stronie. Gdy lista się skróciła, trener nie może dostać po cichu planu kogoś innego.
      const wskazana=cel===null?null:lista.find(x=>x.id===cel)??null,miejsca=stronaUkladu(lista,uklad,0,12).uklad
      const {stron,strona:indeks,osoby:wiersze}=stronaUkladu(lista,uklad,wskazana?Math.floor(miejsca.indexOf(cel)/12):uklad||(q.uklad??null)===null?strona:0,12)
      // Wskazana osoba zostaje na ekranie, ale jej strona w nowej kolejności nie jest dalszym ciągiem poprzedniego przeglądu.
      const utracona=!uklad&&(q.uklad??null)!==null&&(wskazana?stron>1:strona>0)?{odNowa:true}:{}
      const osoby=wiersze.map(({id,nazwa,wersja})=>({id,nazwa,wersja})),brakWskazanej=cel!==null&&!wskazana?{brakWskazanej:true}:{}
      const a=wskazana??wiersze[0],dalej=znakUkladu('pulpit/'+o.id+'/'+s.konto,miejsca,stron,indeks,12,wszyscy)
      if(!a)return {osoby,stron:lista.length?stron:0,strona:indeks,liczba:lista.length,uklad:dalej,...utracona,...brakWskazanej}
      const zakres=zakresy.get(o.id+'/'+a.id)
      const raport=zakres?trening.stan(zakres,zKalendarza(o,a),zegar()):null
      const profil=widokPlanu(a)
      profil.historia=profil.historia.slice(-4)
      profil.metry=biegiTygodnia(a,true)
      return structuredClone({osoby,uklad:dalej,...utracona,...brakWskazanej,profil,stron,strona:indeks,liczba:lista.length,biblioteka,dni,raport,...(jedenPlan?{jedenPlan:dzienTreningu(zegar()).tydzien}:{})})
    }
    if(typ==='plan') return structuredClone({osoby:przypisani().map(widokPlanu),biblioteka,dni})
    if(['szkic','zatwierdz','odrzuc'].includes(typ)){
      wymagaj(!jedenPlan)
      const oryginal=znajdz(przypisani(),q.cel)
      const cel=structuredClone(oryginal)
      wymagaj(q.wersja===cel.wersja,409)
      if(typ==='szkic'){
        const z=znajdz(przypisani(),q.z)
        wymagaj(!cel.szkic && q.wersjaZ===z.wersja,409)
        const nowy=cel.plan.slice()
        if(q.przywroc!==undefined){
          wymagaj(z===oryginal&&Object.keys(q).length===5,400)
          const h=cel.historia.find(x=>x.wersja===q.przywroc&&x.typ==='zatwierdz'&&x.autor===s.konto)
          wymagaj(h&&h.przed.some((t,i)=>t!==cel.plan[i]),409)
          nowy.splice(0,7,...h.przed)
        }else if(q.przenies!==undefined){
          const {dzien,przenies}=q
          wymagaj(z===oryginal&&[dzien,przenies].every(n=>Number.isInteger(n)&&n>=0&&n<7)&&
            dzien!==przenies&&q.caly===undefined&&q.trening===undefined,400)
          wymagaj(nowy[dzien]!==nowy[przenies],409)
          nowy[dzien]=cel.plan[przenies]
          nowy[przenies]=cel.plan[dzien]
        }else if(q.caly===true){
          wymagaj(z!==oryginal,400)
          nowy.splice(0,7,...z.plan)
        }else{
          wymagaj(Number.isInteger(q.dzien)&&q.dzien>=0&&q.dzien<7&&biblioteka.includes(q.trening),400)
          nowy[q.dzien]=q.trening
        }
        // Tylko typy jednostek, nigdy indywidualne cele, parametry lub notatki.
        cel.szkic={plan:nowy,autor:s.konto,z:z.id,wersjaZ:z.wersja}
      }else{
        wymagaj(cel.szkic && cel.szkic.autor===s.konto,409)
        const przed=cel.plan.slice()
        if(typ==='zatwierdz'){
          const z=znajdz(przypisani(),cel.szkic.z)
          wymagaj(z===oryginal || z.wersja===cel.szkic.wersjaZ,409)
          cel.zlecenia=przed.map((typ,i)=>typ===cel.szkic.plan[i]?(cel.zlecenia?.[i]??0):cel.wersja+1)
          cel.plan=cel.szkic.plan.slice()
        }
        cel.historia.push({typ,wersja:cel.wersja,autor:s.konto,kiedy:zegar(),
          przed,propozycja:cel.szkic.plan.slice()})
        cel.szkic=null
      }
      cel.wersja++
      utrwal(new Map([[oryginal,cel]]),odwolane,wizyty,[])
      Object.assign(oryginal,cel)
      audyt()
      return true
    }
    const lokalne=x=>przydzial.miejsca.includes(x.miejsce)
    const sprzet=o.sprzet.filter(lokalne)
    const zajecia=o.zajecia.filter(lokalne)
    const klient=o.klienci.filter(k=>lokalne(k)||k.miejsca?.some(m=>przydzial.miejsca.includes(m)))
    const obsluga=zdolnosci[s.rola].includes('rezerwuj')&&!przydzial.bezObslugi
    if(['cyklGrafiku','odwolajTermin','noweZajecia','usunZajecia','przyznajWejscia'].includes(typ)){
      const wynik=zmienGrafik(o,przydzial.miejsca,typ,q)
      audyt()
      return wynik
    }
    const dzis=warszawa.format(zegar())
    if(typ==='studio') return structuredClone({zajecia:obsluga?zajecia.map(({cykle,klucz,karnety,...z})=>({...z,...(z.data?{dzis}:{}),...(miniony(z,dzis)?{archiwalny:true}:{}),cykle:Object.fromEntries(cykle??[])})):[],klienci:obsluga?klient:[],sprzet,
      obsluga,
      stanowiska:obsluga?(o.stanowiska??[]).filter(lokalne).map(w=>({...w,wolne:wolne(o,w.id)})):[],
      miejsca:o.miejsca.filter(m=>przydzial.miejsca.includes(m.id)),pakiet:p.nazwa,
      personalizacja:p.moduly.includes('marka'),marka:o.marka,wersja:o.wersja,
      trwale:!!bazaSerii,
      wstrzymane:s.rola==='wlasciciel'?[...odwolane.values()].filter(x=>x.org===o.id).map(x=>x.konto):[],
      czlonkowie:s.rola==='wlasciciel'?konta.filter(k=>k.id!==s.konto&&k.role.some(r=>r.org===o.id)).map(k=>k.id):[]})
    if(typ==='przywrocDemo'){
      wymagaj(Object.keys(q).length===1&&typeof q.konto==='string',400)
      const klucz=JSON.stringify([o.id,q.konto])
      wymagaj(odwolane.has(klucz))
      const k=znajdz(poKoncie,q.konto)
      const role=znajdz(wzorce,k.id).role.filter(r=>r.org===o.id)
      wymagaj(role.length&&!k.role.some(r=>r.org===o.id))
      const kopia=new Map(odwolane)
      kopia.delete(klucz)
      utrwal(new Map(),kopia,wizyty,[])
      odwolane.delete(klucz)
      k.role.push(...structuredClone(role))
      audyt()
      return true
    }
    if(typ==='odwolaj'){
      wymagaj(q.konto!==s.konto)
      const k=znajdz(poKoncie,q.konto)
      wymagaj(k.role.some(r=>r.org===o.id))
      wymagaj(!k.role.some(r=>r.org===o.id&&r.rola==='wlasciciel'))
      const klucz=JSON.stringify([o.id,k.id])
      const odmowa={org:o.id,konto:k.id}
      const kopia=new Map(odwolane).set(klucz,odmowa)
      zgody(o,o.osoby.filter(a=>a.id===k.id||a.trener===k.id),false,kopia)
      odwolane.set(klucz,odmowa)
      k.role=k.role.filter(r=>r.org!==o.id)
      for(const [klucz,x] of sesje) if(x.org===o.id&&x.konto===k.id) zamknij(klucz)
    }else if(typ==='branding'){
      wymagaj(p.moduly.includes('marka'))
      wymagaj(q.wersja===o.wersja,409)
      wymagaj(/^#[a-f0-9]{6}$/i.test(q.kolor)&&typeof q.kolor==='string'&&
        typeof q.powitanie==='string'&&/^[\p{L}0-9 .,!?]{1,60}$/u.test(q.powitanie),400)
      o.marka.kolor=q.kolor
      o.marka.powitanie=q.powitanie
      o.wersja++
    }else if(typ==='paruj'||typ==='uniewaznij'){
      const d=znajdz(sprzet,q.id)
      d.generacja++
      d.online=false
      for(const [kod,x] of pary) if(x.do<=zegar()||(x.org===o.id&&x.sprzet===d.id)) pary.delete(kod)
      if(typ==='paruj'){
        const kod=identyfikator()
        pary.set(kod,{id,org:o.id,sprzet:d.id,do:zegar()+60000,generacja:d.generacja})
        audyt()
        return {kod}
      }
    }else if(['rezerwuj','zwolnij','obecnosc','rozpocznij','zakoncz'].includes(typ)){
      wymagaj(Object.keys(q).every(pole=>['klient','zajecia','cykl'].includes(pole)||(typ==='rozpocznij'&&pole==='stanowisko')),400)
      const k=znajdz(klient,q.klient)
      const z=znajdz(zajecia,q.zajecia)
      zapiszWizyte(o,k,z,typ,q)
    }else if(typ==='rozlicz'){
      return {symulacja:true,pakiet:p.nazwa,wykorzystanie:zuzycie(o),limity:structuredClone(p.limity)}
    }else wymagaj(false)
    audyt()
    return true
  }
  // Studio OS: port do grafiku i dziennika wizyt jednej organizacji. Kto może wykonać operację, rozstrzyga Studio OS po roli z tej sesji.
  // Reguły wizyt, kolejki i wejść zostają tutaj, więc drugiego dziennika nie ma.
  function obiekt(id){
    const s=sesje.get(id),{o,p,przydzial}=dostep(s)
    if(s.rola==='operator')return {org:s.org,rola:s.rola,konto:s.konto,
      organizacje:()=>organizacje.map(x=>({id:x.id,nazwa:x.nazwa,pakiet:x.pakiet,moduly:znajdz(katalog,x.pakiet).moduly.slice(),zuzycie:zuzycie(x),limity:structuredClone(znajdz(katalog,x.pakiet).limity)}))}
    return portObiektu(o,p,s,przydzial.miejsca)
  }
  // Urządzenie w obiekcie nie ma sesji osoby. Studio OS sprawdza jego żeton i podaje lokalizację, w której stoi.
  function obiektUrzadzenia(org,miejsca){
    const o=znajdz(poOrganizacji,org)
    return portObiektu(o,znajdz(katalog,o.pakiet),{konto:'',org,rola:'urzadzenie'},miejsca)
  }
  function portObiektu(o,p,s,miejsca){
    const przydzial={miejsca}
    wymagaj(p.moduly.includes('studio'))
    const klient=k=>znajdz(o.klienci,k)
    const wizyta=(typ,konto,zajecia,q={})=>{
      const k=klient(konto),z=znajdz(o.zajecia,zajecia)
      wymagaj(przydzial.miejsca.includes(z.miejsce))
      zapiszWizyte(o,k,z,typ,{...q,cykl:q.cykl??z.cykle?.get(konto)??0})
      zapisz(s,typ)
      return true
    }
    return {org:o.id,nazwa:o.nazwa,rola:s.rola,konto:s.konto,miejsca:przydzial.miejsca.slice(),limity:structuredClone(p.limity),moduly:p.moduly.slice(),pakiet:p.nazwa,marka:structuredClone(o.marka),trwale:!!bazaSerii,
      lokalizacje:()=>structuredClone(o.miejsca),stanowiska:()=>structuredClone(o.stanowiska??[]),sprzet:()=>structuredClone(o.sprzet),
      klienci:()=>structuredClone(o.klienci),
      konta:()=>konta.filter(k=>k.role.some(r=>r.org===o.id)).map(k=>({konto:k.id,role:k.role.filter(r=>r.org===o.id).map(r=>r.rola)})),
      zajecia:()=>o.zajecia.map(({cykle,klucz,karnety,...z})=>({...structuredClone(z),karnety:Object.fromEntries(karnety??[]),cykle:Object.fromEntries(cykle??[])})),
      wizyty:()=>(wizytyOrg.get(o.id)??[]).map(w=>({...w})),
      uzycieKarnetu:nr=>uzycieKarnetu(o,nr),
      wizyta,grafik:(typ,q)=>zmienGrafik(o,przydzial.miejsca,typ,q),
      // Odwołanie z uczestnikami: jeden zapis. Najpierw kolejka, żeby nikt nie awansował na zajęcia, których nie będzie.
      odwolaj(zajecia){
        const z=znajdz(o.zajecia,zajecia),czas=zegar()
        wymagaj(z.data&&przydzial.miejsca.includes(z.miejsce))
        wymagaj(!z.odwolany&&!z.obecni.length&&z.data>=warszawa.format(czas),409)
        const kopia=structuredClone(z),zmiany=[],zapisani=z.lista.slice(),oczekujacy=z.kolejka?.slice()??[]
        for(const [lista,typ] of [[oczekujacy,'nieCzekaj'],[zapisani,'zwolnij']])for(const konto of lista){
          przygotujWizyte(o,o.klienci.find(k=>k.id===konto)??bylyKlient(konto,z),kopia,typ,czas)()
          zmiany.push({org:o.id,klient:konto,zajecia:z.id,typ,czas})
        }
        zmiany.push({org:o.id,typ:'odwolajTermin',czas,q:{zajecia:z.id}})
        dopiszWizyty(zmiany)
        Object.assign(z,kopia,{odwolany:true})
        zapisz(s,'odwolajTermin')
        return {zapisani,oczekujacy}
      }}
  }
  function polacz(kod){
    const x=pary.get(kod)
    pary.delete(kod)
    wymagaj(x&&x.do>zegar())
    const {o,przydzial}=dostep(sesje.get(x.id))
    const d=znajdz(o.sprzet,x.sprzet)
    wymagaj(x.org===o.id&&przydzial.miejsca.includes(d.miejsce)&&x.generacja===d.generacja)
    d.online=true
    return {symulacja:true,typ:d.typ,sterowanie:false}
  }
  function kontekst(id){
    const s=sesje.get(id)
    const {o}=dostep(s)
    return {wygasa:s.do,rewizja:s.rewizja,rola:s.rola,org:s.org,konto:s.konto,nazwa:o?.nazwa??'Panel operatora',...(o&&znajdz(katalog,o.pakiet).moduly.includes('studio')?{studio:true}:{}),
      marka:structuredClone(o?.marka),role:znajdz(poKoncie,s.konto).role.map(({org,rola})=>({
        org,rola,nazwa:org==='platforma'?'Platforma':znajdz(poOrganizacji,org).nazwa
      }))}
  }
  function dostepne(){
    bazaSerii?.aktualna()
    return konta.filter(k=>k.role.length).map(k=>({id:k.id,org:k.role[0].org,rola:k.role[0].rola}))
  }
  // Klucze służą wyłącznie lokalnemu filtrowaniu dobrowolnie udostępnionych serii.
  function potwierdzone(id){
    const s=sesje.get(id)
    const {o}=dostep(s)
    wymagaj(s.rola==='zawodnik')
    const widoczne=new Set()
    for(const osoba of o.osoby){
      const a=zKalendarza(o,osoba),zakres=zakresy.get(o.id+'/'+a.id)
      if(!zakres||!poKoncie.get(a.id)?.role.some(r=>r.org===o.id&&r.rola==='zawodnik'))continue
      const stan=trening.stan(zakres,a,zegar())
      stan.serie.forEach((n,i)=>{
        if(n===16&&a.plan[i]==='Mobilność')widoczne.add('seria-'+stan.tydzien+'-'+i+'-'+stan.zlecenia[i]+'|'+a.id)
      })
    }
    return widoczne
  }
  // Cele kolejnych tygodni dla Heritage. Tylko własne, z sesji zawodnika.
  function celeTygodni(id){
    const s=sesje.get(id)
    dostep(s)
    wymagaj(s.rola==='zawodnik')
    return structuredClone(historiaCelu(znajdz(poOsobie.get(s.org),s.konto)))
  }
  // Wątek prywatny wymaga dwóch aktywnych ról, także gdy czyta zawodnik.
  function rozmowa(id,konto){
    const s=sesje.get(id)
    const {o,p}=dostep(s)
    wymagaj(s.rola==='trener'||(s.rola==='zawodnik'&&s.konto===konto))
    const a=znajdz(poOsobie.get(o.id),konto)
    if(s.rola==='trener')wymagaj(a.trener===s.konto)
    const ma=(k,rola)=>poKoncie.get(k)?.role.some(r=>r.org===o.id&&r.rola===rola)
    if(!a.zgoda||!p.moduly.includes('coach')||!ma(a.id,'zawodnik')||!ma(a.trener,'trener'))return null
    return a.trener
  }
  // Zakres odczytu jest ustalany wyłącznie w usłudze, nigdy z treści żądania.
  // Trener pyta wyłącznie o podopiecznego, z którym ma czynną relację.
  function okresPlanu(id,cel){
    const s=sesje.get(id)
    const {o}=dostep(s)
    wymagaj(s.rola==='zawodnik'||rozmowa(id,cel)===s.konto)
    return znajdz(poOsobie.get(o.id),s.rola==='zawodnik'?s.konto:cel).okresy?.plan??0
  }
  // w: zapisywany trening. Gdy treningi sprzed zgody zostają prywatne, taki wpis nie ma odbiorcy, choćby zapisał się już po zgodzie.
  function odbiorcaOceny(id,konto,w=null){
    const trener=rozmowa(id,konto)
    if(!trener||w&&zasady.przedZgoda==='prywatne'&&sprzedZgody(w,chwilaZgody(id,konto)))return null
    const a=znajdz(poOsobie.get(sesje.get(id).org),konto)
    return JSON.stringify([trener,a.okresZgody??0])
  }
  // Od kiedy trener osoby może czytać dane danego zakresu zdrowotnego: chwila nadania tego zakresu obecnemu trenerowi.
  // Źródłem jest Genesis (most-one, poczatki). Trener dostaje dane, których czas zapisu jest większy od tej liczby. Wcześniejszych nie dostaje,
  // dopóki zawodnik nie zapisze ich ponownie. Pyta o to trener i sam zawodnik, żeby jego ekran mówił to samo, co zobaczy trener.
  // W laboratorium bez Genesis zgoda jest jedna i nie ma okresów: zero.
  function poczatekZakresu(id,konto,zakres){
    if(!zewnetrzna||!rozmowa(id,konto))return 0
    const z=znajdz(poOsobie.get(sesje.get(id).org),konto).poczatki
    return z?.[zakres]??0
  }
  // Chwila obecnej zgody na treningi, tylko do informacji dla zawodnika. O dostępie rozstrzyga odbiorca zapisany przy wpisie.
  function chwilaZgody(id,konto){
    return zewnetrzna&&rozmowa(id,konto)?znajdz(poOsobie.get(sesje.get(id).org),konto).zgodaOd??0:0
  }
  function zmienionoOcene(id){
    const s=sesje.get(id)
    if(s?.rola!=='zawodnik')return
    const trener=poOsobie.get(s.org)?.get(s.konto)?.trener
    if(trener)odswiezRelacje(s.org,trener,undefined)
  }
  // Lista zespołu bez profili: kto dał temu trenerowi choć jeden zakres i ile przypisanych osób nie dało żadnego. Bez zgody nie podajemy nazwy.
  function podopieczni(id){
    const s=sesje.get(id),{o}=dostep(s)
    wymagaj(s.rola==='trener')
    const moi=o.osoby.filter(a=>a.trener===s.konto)
    return {osoby:moi.filter(a=>a.zgoda).map(({id,nazwa})=>({id,nazwa})),bezZgody:moi.filter(a=>!a.zgoda).length}
  }
  // Co spoza bazy klubu zmienia dziennik i serie osoby: próbny import oraz ukończona mobilność. Znacznik dla pamięci wyników panelu.
  function sladDziennika(id,konto){
    const s=sesje.get(id)
    wymagaj(s?.rola==='trener'&&rozmowa(id,konto)===s.konto,403)
    const o=znajdz(poOrganizacji,s.org),zakres=zakresy.get(o.id+'/'+konto)
    wymagaj(zakres)
    const {nr,decyzja}=importy.stan(zakres),{tydzien,serie}=trening.stan(zakres,zKalendarza(o,znajdz(poOsobie.get(o.id),konto)),zegar())
    return JSON.stringify([nr,decyzja,tydzien,serie])
  }
  // Nazwę zwracamy tylko aktualnemu trenerowi po sprawdzeniu relacji.
  function nazwaPodopiecznego(id,konto){
    const s=sesje.get(id)
    wymagaj(s?.rola==='trener'&&rozmowa(id,konto)===s.konto,403)
    return znajdz(poOsobie.get(s.org),konto).nazwa
  }
  // Wyłącznie po udanym odczycie lub zapisie odcinka. Brak wejścia z API ról.
  function odcinekWKarcie(id,wycofano){
    const autor=sesje.get(id)
    if(autor?.rola!=='wlasciciel')return
    autor.podcast=true
    if(!wycofano)return
    for(const s of sesje.values()){
      if(s!==autor&&s.podcast&&s.org===autor.org&&s.konto===autor.konto&&s.rola==='wlasciciel'){
        s.rewizja++
        s.podcast=false
      }
    }
  }
  // Convergence: przyjęcie bieżącej tożsamości bez restartu. Konta, role, organizacje, osoby,
  // przypisany trener i flaga zgody przychodzą z zewnątrz. Plan, zlecenia i historia zostają w One.
  // Kto odchodzi, zostawia uśpiony zapis profilu. Kto wraca, dostaje go z powrotem.
  // czesc: nadeszły wyłącznie organizacje i konta, których dotyczy zmiana. Pozostałe zostają, jakie są.
  function przyjmij(nowe){
    wymagaj(zewnetrzna&&nowe?.tozsamosc===true&&Array.isArray(nowe.konta)&&Array.isArray(nowe.organizacje),503)
    uzgodnijUspione()
    const n=structuredClone(nowe),czesc=n.czesc===true,nadeszly=new Set(n.organizacje.map(o=>o.id)),ruszone=[],zasypiaja=[]
    const numery=numeryProfili(n.zakresy)
    for(const [klucz,nr] of zakresy)wymagaj(!numery.has(klucz)||numery.get(klucz)===nr,503)
    for(const [klucz,nr] of numery)zakresy.set(klucz,nr)
    wymagaj(new Set(zakresy.values()).size===zakresy.size,503)
    wymagaj(n.organizacje.every(o=>katalog.some(x=>x.id===o.pakiet))&&(czesc||organizacje.every(o=>nadeszly.has(o.id))),503)
    indeks(n.konta)
    indeks(n.organizacje)
    for(const k of n.konta){
      const jest=poKoncie.get(k.id)
      if(jest)jest.role=k.role
      else if(!czesc||k.role.length){konta.push(k);poKoncie.set(k.id,k)}
    }
    if(!czesc){
      const sa=new Set(n.konta.map(k=>k.id))
      for(const k of konta)if(!sa.has(k.id))k.role=[]
    }
    const flagi=[],planowe=[]
    for(const no of n.organizacje){
      const przychodzace=no.osoby,klienci=no.klienci
      let o=poOrganizacji.get(no.id)
      if(!o){
        o=no
        o.osoby=[]
        o.klienci=[]
        organizacje.push(o)
        poOrganizacji.set(o.id,o)
      }
      ruszone.push(o)
      o.nazwa=no.nazwa
      o.pakiet=no.pakiet
      if(no.obiekt){
        // Studio OS prowadzi lokalizacje, stanowiska i markę. Zamknięte i wycofane zostają na liście, bo wskazuje je dziennik wizyt.
        wymagaj(o.miejsca.every(m=>no.miejsca.some(x=>x.id===m.id))&&(o.stanowiska??[]).every(w=>no.stanowiska.some(x=>x.id===w.id&&x.miejsce===w.miejsce)),503)
        o.miejsca=no.miejsca
        o.stanowiska=no.stanowiska
        o.marka=no.marka
      }
      const stare=indeks(o.osoby),lista=[]
      for(const na of przychodzace){
        let a=stare.get(na.id)
        if(!a){
          a=na
          const zakres=zakresy.get(o.id+'/'+a.id),w=uspione.get(zakres)
          if(w){
            odtworzProfil(a,w)
            uspione.delete(zakres)
          }
        }else{
          const {trener,okresy}=a
          a.nazwa=na.nazwa
          if(a.trener!==na.trener){
            odswiezRelacje(o.id,a.trener,a.id)
            a.trener=na.trener
            if(a.szkic&&a.szkic.autor!==a.trener)a.szkic=null
          }
          if(trener!==a.trener||okresy?.plan!==na.okresy?.plan)planowe.push([o,a])
          // Zmiana flagi sama zaczyna nowy okres. Numer zapisuje się razem z nią, w tym samym COMMIT.
          if(a.zgoda!==na.zgoda)flagi.push([o,a,na])
          else{
            a.zgodaOd=na.zgodaOd
            a.okresy=na.okresy
            a.poczatki=na.poczatki
            if(okresy?.treningi!==a.okresy?.treningi){
              nowyOkres(a)
              odswiezRelacje(o.id,a.trener,a.id)
            }
          }
        }
        lista.push(a)
      }
      const zostaja=new Set(lista)
      for(const a of o.osoby){
        if(zostaja.has(a))continue
        const zakres=zakresy.get(o.id+'/'+a.id)
        if(zakres){
          const w=zapisProfilu(zakres,{...a,zgoda:false,szkic:null})
          uspione.set(zakres,w)
          zasypiaja.push(w)
        }
        odswiezRelacje(o.id,a.trener,a.id)
        for(const [klucz,x] of sesje)if(x.org===o.id&&x.konto===a.id&&x.rola==='zawodnik')zamknij(klucz)
      }
      o.osoby=lista
      // Kto wraca, ma tyle wejść, ile wynika z historii wizyt. Tak samo liczy je start serwera.
      const dziennik=wizytyOrg.get(o.id)??[],dotad=new Map(o.klienci.map(k=>[k.id,k])),przyszli=new Map(klienci.map(k=>[k.id,k])),osoby=indeks(lista)
      const zHistorii=k=>({...k,wejscia:dziennik.reduce((n,w)=>w.klient!==k.id?n:w.typ==='obecnosc'&&!w.karnet?n-1:w.typ==='wejscia'?n+w.ile:n,k.wejscia)})
      o.klienci=lista.map(a=>dotad.get(a.id)??zHistorii(przyszli.get(a.id)))
      for(const k of o.klienci){
        k.nazwa=osoby.get(k.id).nazwa
        const nk=przyszli.get(k.id)
        if(nk?.miejsca)Object.assign(k,{miejsce:nk.miejsce,miejsca:nk.miejsca})
      }
      poOsobie.set(o.id,osoby)
    }
    ulozProfile()
    utrwal(new Map(),odwolane,wizyty,Object.assign(ruszone.flatMap(o=>o.osoby),{dawne:zasypiaja}))
    ruszone.forEach(zwolnijMiejsca)
    for(const [o,a,na] of flagi){
      a.zgodaOd=na.zgodaOd
      a.okresy=na.okresy
      a.poczatki=na.poczatki
      zgody(o,[a],na.zgoda,odwolane)
    }
    // Zmiana zgody na sam plan nie zmienia flagi, ale zamyka szkic tej osoby i szkice z jej planu.
    for(const [o,a] of planowe){
      const zmiany=new Map(o.osoby.filter(b=>b.szkic&&(b===a||b.szkic.z===a.id)).map(b=>[b,{szkic:null,wersja:b.wersja+1}]))
      if(!zmiany.size)continue
      utrwal(zmiany,odwolane,wizyty,[])
      for(const [b,zmiana] of zmiany){
        Object.assign(b,zmiana)
        odswiezRelacje(o.id,b.trener,b.id)
      }
    }
  }
  // Usunięte konto: numer osoby znika z pamięci i z migawki. Liczby zajęć zostają pod losowym znakiem,
  // którego nic nie wiąże z osobą. Kto ma jeszcze rolę, nie może zostać zapomniany.
  function zapomnij(konto){
    wymagaj(zewnetrzna&&typeof konto==='string'&&!organizacje.some(o=>o.osoby.some(a=>a.id===konto))&&!poKoncie.get(konto)?.role.length,409)
    uzgodnijUspione()
    const znaki=new Map(),znak=org=>{if(!znaki.has(org))znaki.set(org,'byly-'+crypto.randomUUID());return znaki.get(org)}
    const historia=wizyty.map(w=>w.klient===konto?{...w,klient:znak(w.org)}:w)
    const odmowy=new Map([...odwolane].filter(([,x])=>x.konto!==konto))
    const dawne=[...zakresy].filter(([k])=>k.endsWith('/'+konto)).map(([k,nr])=>[k,nr,uspione.get(nr)])
    for(const [,nr] of dawne)uspione.delete(nr)
    try{utrwal(new Map(),odmowy,historia)}
    catch(e){
      for(const [,nr,w] of dawne)if(w)uspione.set(nr,w)
      throw e
    }
    sprawdzPoUsunieciu=Boolean(bazaSerii)
    wizyty.length=0
    wizytyOrg.clear()
    dolozWizyty(historia)
    for(const k of [...odwolane.keys()])if(!odmowy.has(k))odwolane.delete(k)
    for(const [k] of dawne)zakresy.delete(k)
    for(const o of organizacje)for(const z of o.zajecia){
      const inny=id=>id===konto?znak(o.id):id
      z.lista=z.lista.map(inny)
      z.obecni=z.obecni.map(inny)
      if(z.kolejka)z.kolejka=z.kolejka.map(inny)
      if(z.cykle)z.cykle=new Map([...z.cykle].map(([id,n])=>[inny(id),n]))
      if(z.karnety)z.karnety=new Map([...z.karnety].map(([id,nr])=>[inny(id),nr]))
      for(const w of z.sesje??[])w.klient=inny(w.klient)
    }
    for(const [id,x] of [...sesje])if(x.konto===konto)zamknij(id)
    const i=konta.findIndex(k=>k.id===konto)
    if(i>=0)konta.splice(i,1)
    poKoncie.delete(konto)
  }
  return {zasady,organizacjeKonta:id=>(poKoncie.get(id)?.role??[]).map(r=>r.org),podopieczni,sladDziennika,biegiDoPorownania,dziennikOdchodzacego,okresPlanu,zakresyRaportu,poczatekZakresu,chwilaZgody,przedluz,zapomnij,przyjmij,wynikiPojedynku,obiekt,obiektUrzadzenia,odcinekWKarcie,nazwaPodopiecznego,odbiorcaOceny,zmienionoOcene,otworz,zamknij,przelacz,wykonaj,polacz,kontekst,dostepne,potwierdzone,celeTygodni,rozmowa}
}
