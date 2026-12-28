// Życie laboratorium: dzień po dniu, tymi samymi poleceniami, które wysyła ekran. Nic nie trafia do baz obok One, więc każdy moduł widzi
// spójną historię. Przypadek jest z ziarna dnia i osoby: ten sam dzień wygląda zawsze tak samo.
import {createHash} from 'node:crypto'
import {fala,kobieta,NOTATKI,ODPOWIEDZI,ORG,OSOBY,PODOPIECZNI,STUDIO,TRENER,ZAJECIA} from './obsada.mjs'

const DOBA=86400000
export const dodaj=(d,n)=>new Date(Date.parse(d+'T12:00Z')+n*DOBA).toISOString().slice(0,10)
export const dzienTygodnia=d=>(new Date(d+'T12:00Z').getUTCDay()+6)%7
export const poniedzialek=d=>dodaj(d,-dzienTygodnia(d))
const format=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw',dateStyle:'short',timeStyle:'short'})
export const dzis=ms=>format.format(ms).slice(0,10)
// Chwila w Polsce, także w dniu zmiany czasu.
export function chwila(d,g){
  const cel=d+' '+g
  for(const przesuniecie of ['+01:00','+02:00']){const ms=Date.parse(d+'T'+g+':00'+przesuniecie);if(format.format(ms)===cel)return ms}
  return Date.parse(d+'T'+g+':00+01:00')
}
const los=(...co)=>createHash('sha256').update(co.join('|')).digest().readUInt32BE(0)/2**32
const id32=(...co)=>createHash('sha256').update(co.join('|')).digest('hex').slice(0,32)
const role=Object.fromEntries(OSOBY.map(o=>[o.id,o.role]))
const numer=od=>Math.floor(Date.parse(od+'T12:00Z')/DOBA/7)
// Dystans i czas biegu tego dnia: plan i odrobina życia. Ten sam dzień wypada zawsze tak samo, także w próbnym zegarku (zegarek.mjs).
export function przebieg(id,d,ostatni){
  const o=PODOPIECZNI[id],w=o.tydzien[dzienTygodnia(d)]
  if(!w||w.metry===null)return null
  const metry=Math.round((w.odcinki?w.metry:Math.round(w.metry*fala(numer(poniedzialek(d)))/500)*500)*(.99+.045*los(id,d,'m'))/10)*10
  const szybkosc=({'Interwały':.93,'Bieg ciągły':.91,'Rytmy':.98,'Podbiegi':1.08,'Długi bieg':1.03})[w.typ]??1
  // Dziesięć tygodni pracy skraca czas o kilka procent.
  const forma=1-.0006*Math.max(0,60-Math.round((Date.parse(ostatni)-Date.parse(d))/DOBA))
  return {metry,czas:Math.round(metry/1000*o.tempo*szybkosc*forma*(.985+.03*los(id,d,'t')))}
}

// api: adres serwera, dowód logowania i zegar. ustaw(ms) przestawia zegar procesu, wyłącznie do przodu.
export function zycie({adres,wystaw,g,SYSTEM,konta,ulica=null,ustaw,pisz=()=>{}}){
  const wejscia=new Map(),odmowy=new Map(),wersje=new Map()
  async function wyslij(typ,q,sesja,rewizja){
    const r=await fetch(adres+'/v1',{method:'POST',headers:{origin:adres,'content-type':'application/json'},body:JSON.stringify({typ,q,sesja,rewizja})})
    return {s:r.status,j:await r.json().catch(()=>null)}
  }
  async function wejdz(id){
    const w=wejscia.get(id)
    if(w&&Date.now()-w.od<1200000)return w
    const r=await wyslij('wejscie',{typ:'zaloguj',dostawca:'test',dowod:wystaw(id)})
    if(r.s!==200)throw Error('logowanie '+id+' → '+r.s)
    const nowe={od:Date.now(),zeton:r.j.zeton,sesje:new Map()}
    wejscia.set(id,nowe)
    return nowe
  }
  const toz=async(id,q)=>{const r=await wyslij('wejscie',{...q,zeton:(await wejdz(id)).zeton});if(r.s!==200)throw Error(id+' '+q.typ+' '+JSON.stringify(q).slice(0,160)+' → '+r.s);return r.j}
  async function sesja(id,rola=role[id][0]){
    const w=await wejdz(id)
    if(!w.sesje.has(rola)){
      const {sesja:s}=await toz(id,{typ:'wejdz',org:ORG,rola})
      w.sesje.set(rola,{id:s,rewizja:(await wyslij('kontekst',{},s)).j.rewizja})
    }
    return w.sesje.get(rola)
  }
  // Zmiana ról albo zgód unieważnia otwarte sesje. Następne polecenie wchodzi od nowa.
  const odNowa=()=>wejscia.clear()
  // Odmowa nie zatrzymuje historii: ktoś mógł w tym laboratorium zmienić plan albo odebrać rolę. Liczymy ją i idziemy dalej.
  async function proba(id,typ,q={},rola){
    for(let i=0;i<2;i++){
      const s=await sesja(id,rola),r=await wyslij(typ,q,s.id,s.rewizja)
      if(r.s===200)return r.j
      if(r.s!==401&&r.s!==409||i){
        const k=typ+(typ==='studioOs'||typ==='heritage'?' '+q.typ:'')+' → '+r.s
        odmowy.set(k,[...odmowy.get(k)??[],id+' '+JSON.stringify(q).slice(0,200)+(r.j?.opis?' · '+r.j.opis:'')])
        return null
      }
      wejscia.get(id)?.sesje.delete(rola??role[id][0])
    }
  }
  const zawodnik=(id,typ,q)=>proba(id,typ,q,'zawodnik'),trener=(typ,q,id=TRENER)=>proba(id,typ,q,'trener'),wlasciciel=(typ,q)=>proba(TRENER,typ,q,'wlasciciel')
  const os=(id,typ,q={},rola)=>proba(id,'studioOs',{typ,...q},rola)
  const her=(id,q)=>proba(id,'heritage',q,'zawodnik')

  // --- Otwarcie: ludzie, role, zgody, studio. Raz, na samym początku historii.
  async function otworzStudio(d){
    ustaw(chwila(d,'08:00'))
    for(const {id,nazwa} of OSOBY){
      g.utworzKonto(SYSTEM,{id,nazwa})
      g.powiazKonto(SYSTEM,{konto:id,dostawca:'test',podmiot:'sub-'+id})
      g.powiazKonto(SYSTEM,{konto:id,dostawca:'biegamy',podmiot:konta.find(k=>k.konto===id).id})
    }
    g.utworzKonto(SYSTEM,{id:'operator',nazwa:'Operator'})
    g.powiazKonto(SYSTEM,{konto:'operator',dostawca:'test',podmiot:'sub-operator'})
    g.nadajRole(SYSTEM,{org:'platforma',konto:'operator',rola:'operator'})
    await toz(TRENER,{typ:'zaloz',id:ORG,nazwa:STUDIO,rodzaj:'studio',klucz:'org'})
    g.dopusc('operator',{org:ORG,bramka:'import-fit',tryb:'syntetyczny',powod:'żywe laboratorium'})
    const w=(await toz('operator',{typ:'wejdz',org:'platforma',rola:'operator'})).sesja,rew=(await wyslij('kontekst',{},w)).j.rewizja
    const o=(await wyslij('platforma',{},w,rew)).j.organizacje.find(o=>o.id===ORG)
    const p=await wyslij('pakiet',{org:ORG,pakiet:'plus',wersja:o.wersja},w,rew)
    if(p.s!==200)throw Error('pakiet → '+p.s)
    odNowa()
    const polecenie=q=>toz(TRENER,{typ:'polecenie',org:ORG,rola:'wlasciciel',q})
    for(const {id,role} of OSOBY)for(const rola of role)if(rola!=='wlasciciel'){
      if(id===TRENER)await polecenie({typ:'nadaj',konto:id,rola,klucz:'n'+rola})
      else if(!PODOPIECZNI[id]?.nowy)await przyjmijOsobe(id,rola,polecenie)
    }
    odNowa()
    const pola=Object.keys(PODOPIECZNI).filter(id=>!PODOPIECZNI[id].nowy)
    for(const id of pola)await polacz(id,polecenie)
    odNowa()
    await urzadzStudio(d)
    for(const id of pola)await profil(id)
    for(const id of pola)await spolecznosc(id)
    for(const id of pola)for(const inny of pola)if(id<inny)await znajomi(id,inny)
  }
  async function przyjmijOsobe(id,rola,polecenie){
    await polecenie({typ:'zapros',konto:id,rola,klucz:'z'+id+rola})
    await toz(id,{typ:'odpowiedz',org:ORG,rola,tak:true,klucz:'o'+id+rola})
  }
  async function polacz(id,polecenie){
    await polecenie({typ:'polacz',zawodnik:id,trener:TRENER,klucz:'p'+id})
    await toz(id,{typ:'polecenie',org:ORG,rola:'zawodnik',q:{typ:'udziel',odbiorca:TRENER,zakresy:['plan','treningi','odczucia','zywienie'],klucz:'u'+id}})
  }
  async function profil(id){
    const o=PODOPIECZNI[id]
    if(o.cel)await zawodnik(id,'celTygodnia',{metry:o.cel,wersja:0})
    const dni=o.tydzien.flatMap((w,i)=>w&&w.typ!=='Dzień wolny'?[i]:[]),p=o.profil??{}
    await zawodnik(id,'zapiszProfilSportowy',{wersja:0,cel:p.cel??(id==='hania'?'Pierwszy start':id==='bartek'?'Dłuższy dystans':'Zdrowie i regularność'),opisCelu:p.opisCelu??'',dystans:p.dystans??null,odRoku:p.odRoku??null,
      dni,dlugiBieg:dni.includes(6)?6:dni.at(-1)??null,pora:'Rano',nawierzchnie:['Asfalt','Ścieżki i las'],sprzet:'',uwagi:''})
  }
  const spolecznosc=id=>her(id,{typ:'profil',nazwa:OSOBY.find(o=>o.id===id).nazwa,widok:'publiczny',klucz:'profil'})
  async function znajomi(a,b){
    await her(a,{typ:'zapros',id:b,klucz:'z'+b})
    await her(b,{typ:'akceptuj',id:a,klucz:'a'+a})
  }
  async function urzadzStudio(d){
    const personel=await os(TRENER,'personel',{},'wlasciciel')
    for(const [konto,funkcja] of [['maks','manager'],['rita','recepcja'],['sewer','technik'],['lena','trener'],['filip','trener']]){
      const p=personel?.find(o=>o.konto===konto)
      if(p)await os(TRENER,'przypiszPersonel',{konto,funkcja,lokalizacje:['a'],wersja:p.wersja},'wlasciciel')
    }
    await os(TRENER,'lokalizacja',{id:'a',nazwa:STUDIO,adres:'ul. Świetlikowa 7',wersja:1,otwarte:Array(7).fill([360,1320])},'wlasciciel')
    const sala=(await os(TRENER,'obiekt',{},'wlasciciel'))?.sale[0].id
    for(const [nazwa,rodzaj] of [['Bieżnia 1','bieznia'],['Bieżnia 2','bieznia'],['Rower 1','rower'],['Rower 2','rower'],['Smart Mirror','lustro']])await os(TRENER,'stanowisko',{sala,nazwa,rodzaj},'wlasciciel')
    for(const q of [{nazwa:'Miesiąc bez limitu',rodzaj:'czasowy',dni:30},{nazwa:'Kwartał bez limitu',rodzaj:'czasowy',dni:90},{nazwa:'12 wejść',rodzaj:'wejsciowy',dni:60,wejscia:12}])await os(TRENER,'produkt',{obejmuje:'wszystko',...q},'wlasciciel')
    for(const [i,z] of ZAJECIA.entries())await os(TRENER,'zaplanuj',{miejsce:'a',rodzaj:'grupowe',minuty:60,od:dodaj(poniedzialek(d),7+i),tygodnie:12,...z},'wlasciciel')
    const wybory=await os(TRENER,'oferta',{},'wlasciciel')
    pisz('studio: '+(wybory?.length??0)+' karnety')
  }

  // --- Zwykły dzień.
  const razem=[TRENER,'kasia']
  const wspolny=(id,d)=>!!PODOPIECZNI.kasia&&razem.includes(id)&&d===dodaj(ulica.okno.start,19)
  const wersjaPlanu=async cel=>(await trener('tydzienPlanu',{cel}))?.wersje?.trener??0
  // Trener układa plan dwa tygodnie naprzód. Marcie tylko tydzień, więc jej plan zaraz się skończy i poranny przegląd ma to powiedzieć.
  async function zaplanujTydzien(cel,od){
    const o=PODOPIECZNI[cel]
    if(!o||o.tydzien.every(x=>!x))return
    let wersja=await wersjaPlanu(cel)
    const k=fala(numer(od))
    for(const [i,w] of o.tydzien.entries())if(w){
      const metry=wspolny(cel,dodaj(od,i))?20000:w.odcinki||w.metry===null?w.metry:Math.round(w.metry*k/500)*500
      const r=await trener('zlecBieg',{cel,id:null,data:dodaj(od,i),typ:w.typ,metry,wersja,...(w.minuty?{minuty:w.minuty}:{}),...(w.odcinki?{odcinki:w.odcinki}:{}),...(w.opis?{opis:w.opis}:{})})
      if(r)wersja=r.wersja
    }
  }
  const zaniedbuje=(id,d,ostatni)=>!!PODOPIECZNI[id].zanik&&d>dodaj(ostatni,-PODOPIECZNI[id].zanik)
  function wykonanie(id,d,ostatni){
    const o=PODOPIECZNI[id],w=o?.tydzien[dzienTygodnia(d)]
    if(wspolny(id,d))return w
    if(!w||w.typ==='Dzień wolny')return null
    return los(id,d,'idzie')<(zaniedbuje(id,d,ostatni)?.25:o.pewnosc)?w:null
  }
  async function trenuj(id,d,ostatni){
    const w=wykonanie(id,d,ostatni)
    if(!w)return null
    if(w.metry===null){
      const minuty=Math.round(w.minuty*(.92+.16*los(id,d,'min')))
      await zawodnik(id,'zapiszAktywnosc',{id:id32(id,d,'akt'),wersja:0,rodzaj:w.typ==='Mobilność'?'Joga i mobilność':w.typ,dzien:d,minuty,metry:w.typ==='Rower'?Math.round(minuty*430):null})
      return {co:'aktywnosc'}
    }
    const {metry,czas}=wspolny(id,d)?{metry:20000,czas:7000}:przebieg(id,d,ostatni)
    const r=await zawodnik(id,'zapiszReczny',{utc:Date.now()-czas*1000-600000,metry,czas,wersja:(await zawodnik(id,'porownaj',{}))?.wersja??0,potwierdzam:true})
    return r&&{co:'bieg',id:r.id,metry,czas,typ:w.typ}
  }
  // Nieodbyty trening zawodnik odhacza wieczorem. Kto zaniedbuje dziennik, zostawia puste miejsce i o tym też mówi przegląd trenera.
  async function odhacz(id,d){
    const j=(await zawodnik(id,'tydzienPlanu',{od:poniedzialek(d)}))?.jednostki?.filter(j=>j.data===d&&['brak danych','zaplanowany'].includes(j.stan))??[]
    for(const w of j)await zawodnik(id,'wykonanieTreningu',{id:w.id,wersja:w.wersja,nr:w.decyzja??0,stan:'niewykonany',dostawca:null,wpis:null})
  }
  // Notatka idzie do trenera, sama ocena zostaje u zawodnika. Filip jest swoim trenerem, więc sam do siebie nie pisze.
  async function ocen(id,d,wpis){
    const n=NOTATKI[Math.floor(los(id,d,'nota')*NOTATKI.length)],pisze=los(id,d,'pisze')<.45
    await zawodnik(id,'ocenaTreningu',{dostawca:'reczny',id:wpis,feel:n[0],comment:pisze?n[kobieta(id)?1:2]:'',wersja:0,dlaTrenera:pisze&&id!==TRENER})
    if(pisze&&id!==TRENER)czekajace.push({cel:id,id:wpis,dzien:d})
  }
  const dlaUlicy=id=>zawodnik(id,'udzialUlica',{id:ulica.id,op:'dolacz',zgoda:true,...(ulica.siec?{wersja:ulica.wersja}:{})})
  const biegacze=Object.keys(PODOPIECZNI),klienci=['ania','zosia','marta','hania','ela','piotr','jan','ola','olek']
  const minuty=(g,m)=>{const [h,x]=g.split(':').map(Number),w=h*60+x+m;return String(Math.floor(w/60)).padStart(2,'0')+':'+String(w%60).padStart(2,'0')}
  const wybierz=(lista,...co)=>lista[Math.floor(los(...co)*lista.length)]
  // Trener odpisuje pod treningiem najpóźniej następnego dnia. Dwa ostatnie wpisy czekają na tego, kto usiądzie przed ekranem.
  let czekajace=[]
  async function odpisz(d,ostatni){
    const zostaw=czekajace.filter(w=>['ania','zosia'].includes(w.cel)&&w.dzien>=dodaj(ostatni,-3)).slice(-2),teraz=czekajace.filter(w=>!zostaw.includes(w))
    czekajace=zostaw
    for(const {cel,id} of teraz){
      const w=(await trener('treningi',{cel,dostawca:'reczny',id}))?.wpisy?.[0]
      if(w?.znacznik)await trener('odpowiedzTreningu',{cel,dostawca:'reczny',id,znacznik:w.znacznik,tekst:wybierz(ODPOWIEDZI,cel,d,'odp')})
      const nr=(await zawodnik(cel,'treningi',{dostawca:'reczny',id}))?.wpisy?.[0]?.odpowiedzi?.[0]?.nr
      if(nr)await zawodnik(cel,'odczytTreningu',{dostawca:'reczny',id,nr})
    }
  }
  const terminy=new Map()
  // Termin zajęć ma numer wzoru i datę. Wzory bierzemy z kalendarza studia, bo właściciel mógł je zmienić.
  async function zajeciaDnia(d){
    if(!terminy.has(d))for(const z of await os('rita','kalendarz',{od:d,do:dodaj(d,7)})??[]){
      if(!terminy.has(z.data))terminy.set(z.data,[])
      if(!terminy.get(z.data).some(x=>x.id===z.id))terminy.get(z.data).push(z)
    }
    if(!terminy.has(d))terminy.set(d,[])
    return terminy.get(d)
  }
  // Kto kiedy kupił karnet. Liczba dodatnia to dni od początku historii, ujemna: przed jej końcem. Karnet Oli zaraz się skończy, a Jan nie przedłużył swojego.
  const KARNETY=[...['ania','zosia','marta','ela','piotr','bartek','filip'].map(k=>[k,0,'Kwartał bez limitu']),...[0,30,60].map(n=>['hania',n,'Miesiąc bez limitu']),['jan',0,'Miesiąc bez limitu'],['jan',30,'Miesiąc bez limitu'],
    ['ola',-56,'Miesiąc bez limitu'],['ola',-26,'Miesiąc bez limitu'],['olek',0,'12 wejść']]
  async function karnety(d,{poczatek,ostatni,budowa=ostatni}){
    for(const [konto,kiedy,nazwa] of KARNETY)if(d===(kiedy<0?dodaj(budowa,kiedy):dodaj(poczatek,kiedy))){
      const p=(await os('rita','oferta')??[]).find(o=>o.nazwa===nazwa)
      if(p)await os('rita','wydajKarnet',{klucz:id32('karnet',konto,d),konto,produkt:p.id})
    }
  }
  // kupiony: do którego dnia karnet musi już być w ręku. Zapis z wyprzedzeniem na dzień po końcu karnetu studio słusznie odrzuca,
  // nawet gdy osoba kupi następny jutro, więc nikt tu o taki zapis nie prosi.
  const maKarnet=(k,d,{poczatek,ostatni,budowa=ostatni},kupiony=d)=>KARNETY.some(([kto,kiedy,nazwa])=>{const od=kiedy<0?dodaj(budowa,kiedy):dodaj(poczatek,kiedy);return kto===k&&od<=kupiony&&d>=od&&d<dodaj(od,nazwa==='Miesiąc bez limitu'?30:nazwa==='12 wejść'?60:90)})
  const ktoIdzie=(z,d,h,kupiony=d)=>klienci.filter(k=>maKarnet(k,d,h,kupiony)&&los(k,d,'zajecia')<(k==='olek'?.2:.66)).slice(0,z.limit-1)
  const naIle=(k,d)=>[1,1,2,4][Math.floor(los(k,d,'kiedy')*4)]
  async function zapisyNaZajecia(d,h){
    for(const n of [1,2,4])for(const z of await zajeciaDnia(dodaj(d,n)))for(const konto of ktoIdzie(z,z.data,h,d))if(naIle(konto,z.data)===n)await os('rita','rezerwujDla',{zajecia:z.id,konto,cykl:0})
  }
  async function obecnosci(d,h){
    // Recepcja potwierdza tylko tych, którzy są na liście. Lista jest na serwerze, więc przerwa w budowie niczego nie gubi.
    for(const z of await zajeciaDnia(d)){
      const lista=new Set((await os('rita','uczestnicy',{zajecia:z.id}))?.lista.filter(x=>!x.obecny).map(x=>x.konto)??[])
      for(const konto of ktoIdzie(z,d,h))if(lista.has(konto)&&los(konto,d,'jest')<.93)await os('rita','obecnosc',{zajecia:z.id,konto})
    }
  }
  // Wejście własne: rezerwacja stanowiska, odprawa w recepcji i godzina ruchu.
  let stanowiska=null
  async function samodzielnie(d,g,nr,h){
    stanowiska??=((await os('rita','obiekt'))?.stanowiska??[]).filter(s=>s.rodzaj!=='lustro')
    const konto=wybierz(klienci.filter(k=>k!=='olek'&&maKarnet(k,d,h)),d,nr,'sam'),st=stanowiska[Math.floor(los(d,nr,'st')*stanowiska.length)]
    if(!konto||!st)return
    const klucz=id32('rez',d,nr),od=g.slice(0,2)+':00'
    if(!await os('rita','zarezerwujStanowisko',{klucz,konto,stanowisko:st.id,dzien:d,od:minuty(od,60),minuty:60}))return
    const p=await os('rita','odprawa',{miejsce:'a',konto})
    if(p?.odprawa)await os('rita','wpusc',{odprawa:p.odprawa,rezerwacja:klucz})
  }
  async function pochwal(id,d){
    const w=(await her(id,{typ:'sport'})),b=w?.biegi?.[0]
    if(!b)return
    const r=await her(id,{typ:'udostepnij',id:b.id,wersja:w.wersja,widok:'znajomi',pola:'dystans-czas',zgoda:true,klucz:'u-'+d})
    await reaguj(d,r?.wpisy?.[0]?.id,id,.4)
  }
  const WPISY={ania:['Szesnaście kilometrów i ani razu nie stanęłam. Pierwszy raz w życiu!','Rytmy po ciemku mają swój urok.','Kto jeszcze lubi biegać w deszczu?'],bartek:['Dwadzieścia osiem w błocie po kostki. Polecam każdemu.','Kto jutro o siódmej nad jeziorem?','Nowe kijki, stare łydki.'],
    zosia:['Siła w środę robi robotę w niedzielę.','Po pracy na zajęcia, bo umówiłam się z grupą. Działa.'],marta:['Trzeci tydzień z rzędu bez odpuszczania.','Pierwsza dycha od wakacji. Uśmiech do wieczora.'],hania:['Sześć kilometrów! Marsz był, ale krótki.','Dziś pierwszy raz w studiu. Wiesław pilnował tempa.']}
  const BRAWA=['Ale moc!','Pięknie!','Zazdroszczę pogody.','To kiedy razem?','Brawo za regularność!','Duma!']
  const uzyte=new Set()
  async function tablica(d){
    const kto=wybierz(['ania','bartek','zosia','marta','hania','bartek','ania'],d,'pisze'),tresc=WPISY[kto].find(t=>!uzyte.has(t))
    if(!tresc)return
    uzyte.add(tresc)
    const w=await her(kto,{typ:'post',tresc,widok:'publiczny',klucz:'post-'+d})
    await reaguj(d,w?.wpisy?.[0]?.id,kto,.6)
  }
  // Klucz ma numer wpisu: ta sama osoba potrafi jednego dnia pochwalić się biegiem i napisać na tablicy.
  async function reaguj(d,id,autor,ile){
    if(!id)return
    const reszta=biegacze.filter(k=>k!==autor&&!PODOPIECZNI[k].nowy&&los(k,d,autor,'brawo')<ile)
    for(const k of reszta)await her(k,{typ:'reakcja',id,brawo:true,klucz:'b-'+d+autor+id})
    const mowi=reszta.find(k=>k!==TRENER&&los(k,d,autor,'mowi')<.45)
    if(mowi)await her(mowi,{typ:'komentarz',id,tresc:wybierz(BRAWA,d,autor,mowi),klucz:'k-'+d+autor+id})
  }
  // Filip prowadzi dziennik żywienia w ostatnich dniach, żeby kuchnia i kafelek na ekranie Dziś miały treść.
  const POSILKI=[['Owsianka z bananem i orzechami',520,0],['Makaron z kurczakiem i szpinakiem',780,2],['Skyr z jagodami',210,1],['Kanapki z twarogiem i pomidorem',430,3]]
  const zjedz=(d,nr)=>zawodnik(TRENER,'wpisPosilku',{data:d,klucz:id32('posilek',d,nr),wersja:null,pora:POSILKI[nr][2],nazwa:POSILKI[nr][0],kcal:Math.round(POSILKI[nr][1]*(.92+.16*los(d,nr,'kcal'))/10)*10,etykieta:null,mikro:null})
  const napisz=(id,tekst,d)=>zawodnik(id,'wiadomosc',{klucz:id32('w',id,d,tekst),tekst})
  const odpiszTrener=(cel,tekst,d)=>trener('wiadomosc',{cel,klucz:id32('t',cel,d,tekst),tekst})
  // Wydarzenia dnia z godziną. poczatek: pierwszy dzień historii, ostatni: dzień, na którym dziś się kończy. sceny: raz, przy budowie.
  function plan(d,h,zeScenami){
    const {poczatek,ostatni}=h,l=[],o=(g,fn)=>l.push([chwila(d,g),fn]),doKonca=Math.round((Date.parse(ostatni)-Date.parse(d))/DOBA),dt=dzienTygodnia(d),stali=biegacze.filter(id=>!PODOPIECZNI[id].nowy)
    if(d===poczatek)o('08:30',async()=>{for(const id of stali)for(const n of PODOPIECZNI[id].doNiedzieli?[0]:[0,7])await zaplanujTydzien(id,dodaj(d,n))})
    o('06:30',()=>karnety(d,h))
    if(ulica&&d===ulica.okno.start)o('06:35',async()=>{for(const id of stali)await dlaUlicy(id)})
    for(const [i,id] of stali.entries()){
      // Jedno zdarzenie zamiast dwóch zwykłych wpisów dnia. Liczy istniejąca ulica.
      if(wspolny(id,d)){
        if(id===TRENER)o('11:00',async()=>{
          const przed=await sumaUlicy()
          for(const kto of razem){
            const t=await trenuj(kto,d,ostatni)
            if(t?.metry!==20000)throw Error('Nie zapisano wspólnego treningu')
            await pochwal(kto,d)
          }
          const po=await sumaUlicy()
          if(po-przed!==40000||await sumaUlicy()!==po)throw Error('Niespójny wkład: '+przed+' → '+po)
          const post=await her(TRENER,{typ:'post',tresc:'Nad jeziorem z Kasią. Po 20 km, razem 40 km dla Ulicy Świetlików.',widok:'znajomi',klucz:'razem-'+d})
          await her('kasia',{typ:'komentarz',id:post.wpisy[0].id,tresc:'Dzięki za wspólne tempo! Następnym razem wybieram trasę.',klucz:'razem-k-'+d})
          pisz('Director III '+d+' · 20 + 20 km · licznik ulicy '+przed+' → '+po+' m')
        })
        continue
      }
      // Dzisiejszy trening Filipa czeka na tego, kto usiądzie przed ekranem.
      if(id===TRENER&&doKonca===0)continue
      o(minuty('06:40',i*17+Math.floor(los(id,d,'g')*12)),async()=>{
        if(id===TRENER&&!zeScenami&&(await zawodnik(id,'treningi',{}))?.wpisy?.some(w=>w.dzien===d))return
        const t=await trenuj(id,d,ostatni)
        if(t?.co!=='bieg')return
        await ocen(id,d,t.id)
        if(doKonca<9&&los(id,d,'chwali')<.3)await pochwal(id,d)
      })
      if(!zaniedbuje(id,d,ostatni)&&!wykonanie(id,d,ostatni)&&PODOPIECZNI[id].tydzien[dt])o('21:15',()=>odhacz(id,d))
      if(id===TRENER&&!zeScenami)o('21:30',()=>domknij(d,ostatni))
    }
    // Jedne zawody mają już za sobą. Bez wyniku na krótszym dystansie One nie ma z czego policzyć prognozy przed najbliższym startem.
    const piatka=dodaj(poniedzialek(ostatni),-29)
    if(zeScenami&&d===dodaj(piatka,-10))o('12:30',()=>zapisyNaPiatke(piatka))
    if(zeScenami&&d===piatka)o('13:00',wynikiPiatki)
    if(!zeScenami&&dt===0)o('09:15',()=>nowyTydzien(d))
    if(!zeScenami&&doKonca>0)o('19:30',()=>wynikiStartow(d))
    if(doKonca>0)o('12:10',()=>odpisz(d,ostatni))
    if(doKonca<18&&doKonca%2===0)o('17:30',()=>tablica(d))
    o(minuty(ZAJECIA[dt].godzina,-8),()=>obecnosci(d,h))
    o('07:40',()=>samodzielnie(d,'07:40',1,h))
    if(los(d,'popoludnie')<.8)o('15:50',()=>samodzielnie(d,'15:50',2,h))
    o('19:45',()=>zapisyNaZajecia(d,h))
    if(doKonca<8)for(const [nr,g] of [[0,'08:10'],[1,'11:00'],[2,'14:20'],[3,'19:10']])o(g,()=>zjedz(d,nr))
    // Odznaki liczą się przy odczycie sportu, więc co tydzień każdy zagląda do swojej kolekcji.
    if(dt===6)o('20:40',async()=>{for(const id of stali)await her(id,{typ:'sport'})})
    if(dt===6)o('20:15',async()=>{for(const id of stali)await zaplanujTydzien(id,dodaj(d,PODOPIECZNI[id].doNiedzieli?1:8))})
    if(zeScenami)for(const [ile,g,fn] of sceny)if(ile===doKonca)o(g,()=>fn(d,ostatni))
    return l.sort((a,b)=>a[0]-b[0])
  }
  // Sceny z ostatnich dni, liczone od końca historii.
  const sceny=[
    [30,'10:00',d=>trener('zapiszNotatke',{cel:'ania',id:id32('n','ania'),wersja:0,dzien:d,tekst:'Lepiej znosi objętość niż szybkość. W tygodniu startowym nie dokładać.'})],
    [18,'18:10',d=>odpiszTrener('ania','W tym bloku pilnujemy długich biegów. Tempo przyjdzie samo.',d)],
    [18,'19:05',d=>napisz('ania','Jasne. Wolę długie niż tor!',d)],
    [9,'18:00',d=>her(TRENER,{typ:'pojedynek',id:'bartek',dni:14,tryb:'km',zgoda:true,klucz:'duel'})],
    [9,'19:00',async()=>{const p=(await her('bartek',{typ:'stan'}))?.pojedynki?.find(x=>x.od===TRENER&&x.stan==='oczekuje');if(p)await her('bartek',{typ:'przyjmij',id:p.id,zgoda:true,klucz:'duel-tak'})}],
    [5,'16:00',d=>odpiszTrener('hania','Brawo za regularność. W tym tygodniu dokładamy jedną minutę biegu.',d)],
    [4,'09:30',d=>dolacz('igor',d)],
    [3,'20:00',d=>zawodnik('bartek','napisz',{do:TRENER,klucz:id32('b1',d),tekst:'Sobota, siódma, nad jeziorem? Biorę kijki.'})],
    [2,'19:20',d=>napisz('olek','Przepraszam, praca mnie zjadła. Od poniedziałku wracam na serio.',d)],
    [1,'20:10',d=>napisz('zosia','Mogę zamienić piątek z sobotą? Wyjeżdżam po południu.',d)],
    [1,'21:00',d=>napisz('ania','Rytmy zrobione, łydki całe. Kiedy mocniejszy akcent?',d)]
  ]
  async function dolacz(id,d){
    const polecenie=q=>toz(TRENER,{typ:'polecenie',org:ORG,rola:'wlasciciel',q})
    await przyjmijOsobe(id,'zawodnik',polecenie)
    odNowa()
    await polacz(id,polecenie)
    odNowa()
    await spolecznosc(id)
    ustaw(chwila(d,'11:30'))
    await zawodnik(id,'zapiszReczny',{utc:Date.now()-2400000,metry:5200,czas:1790,wersja:0,potwierdzam:true})
    await napisz(id,'Cześć! Biegam od roku po swojemu. Chciałbym w końcu mieć plan.',d)
  }
  // Grafik sięga dwunastu tygodni od początku historii, czyli niewiele poza dzisiaj. Druga seria pozwala wracać do studia przez całą zimę.
  async function dalszeZajecia(poczatek){
    for(const [i,z] of ZAJECIA.entries())await os(TRENER,'zaplanuj',{miejsce:'a',rodzaj:'grupowe',minuty:60,od:dodaj(poczatek,12*7+i),tygodnie:12,...z},'wlasciciel')
  }
  // Studio zamknięte w środku dnia: trening Filipa, którego nikt nie wpisał, dopisuje się wieczorem. Bez tego jego forma stałaby w miejscu.
  async function domknij(d,ostatni){
    const j=(await zawodnik(TRENER,'tydzienPlanu',{od:poniedzialek(d)}))?.jednostki?.filter(j=>j.data===d&&['brak danych','zaplanowany'].includes(j.stan))
    if(!j?.length)return
    if(!(await zawodnik(TRENER,'treningi',{}))?.wpisy?.some(w=>w.dzien===d))await trenuj(TRENER,d,ostatni)
    await odhacz(TRENER,d)
  }
  // Po powrocie do studia zawsze jest coś przed nami: najbliższy start i zapis na siłę w tym tygodniu.
  async function nowyTydzien(d){
    const {zawody=[]}=await trener('kalendarzZawodow',{})??{}
    if(!zawody.some(z=>z.stan==='ogłoszone'&&z.dzien>d&&z.dzien<=dodaj(d,40))){
      const id=id32('zawody',d)
      await trener('zapiszZawody',{id,wersja:0,nazwa:['Bieg Świetlików','Dycha dookoła jeziora','Bieg na dziesiątkę'][numer(d)%3],dzien:dodaj(d,19),miejsce:'Jezioro Świetlik',strona:null,dystanse:[5000,10000],stan:'ogłoszone'})
      for(const [kto,metry,cel] of [[TRENER,10000,2460],['hania',5000,null]])await zawodnik(kto,'zapiszSie',{id:id32('start',d,kto),zawody:id,metry,cel})
    }
    await naSile(d,0)
  }
  async function wynikiStartow(d){
    for(const id of [TRENER,'ania','hania'])for(const w of (await zawodnik(id,'mojeStarty',{}))?.starty??[])if(w.dzien===d&&w.stan==='zapisany')
      await zawodnik(id,'zapiszWynik',{id:w.id,wersja:w.wersja,stan:'ukończony',wynik:Math.round(w.cel?w.cel*(.99+.03*los(id,d,'start')):w.metry/1000*PODOPIECZNI[id].tempo*.93)})
  }
  async function naSile(d,od){
    for(let n=od;n<od+7;n++){
      const z=(await zajeciaDnia(dodaj(d,n))).find(z=>z.nazwa==='Siła dla biegaczy')
      if(!z)continue
      // Pierwsze siedem dni od budowy i poniedziałkowy plan mogą obejmować tę samą środę.
      const zapis=await os('rita','uczestnicy',{zajecia:z.id})
      if(zapis&&!zapis.lista.some(x=>x.konto===TRENER))await os('rita','rezerwujDla',{zajecia:z.id,konto:TRENER,cykl:0})
    }
  }
  const PIATKA=[...(PODOPIECZNI.kasia?[['kasia',1493]]:[]),[TRENER,1185],['ania',1395],['bartek',1262],['zosia',1548]]
  async function zapisyNaPiatke(dzien){
    await trener('zapiszZawody',{id:id32('zawody','piatka'),wersja:0,nazwa:'Piątka nad jeziorem',dzien,miejsce:'Jezioro Świetlik',strona:null,dystanse:[5000],stan:'ogłoszone'})
    for(const [id] of PIATKA)await zawodnik(id,'zapiszSie',{id:id32('start','piatka',id),zawody:id32('zawody','piatka'),metry:5000,cel:null})
  }
  async function wynikiPiatki(){
    for(const [id,wynik] of PIATKA)await zawodnik(id,'zapiszWynik',{id:id32('start','piatka',id),wersja:1,stan:'ukończony',wynik})
  }
  // To, co ma datę względem dzisiaj: starty, rezerwacja i zapis Filipa, zmiany w zespole, usterka do naprawy i odczytane powiadomienia.
  async function przyszlosc(d){
    const sylwester=d.slice(0,4)+'-12-31',bliski=sylwester>=dodaj(d,3)&&sylwester<=dodaj(d,16)?[sylwester,'Bieg Sylwestrowy']:[dodaj(poniedzialek(d),12),'Zimowa dycha nad jeziorem']
    const wiosna=dodaj(poniedzialek(d),7*14+6)
    // Zawody ogłasza trener, a biegacze zapisują się sami.
    for(const [nr,nazwa,dzien,dystanse] of [['zima',bliski[1],bliski[0],[5000,10000]],['wiosna','Półmaraton wiosenny',wiosna,[10000,21097]]])await trener('zapiszZawody',{id:id32('zawody',nr),wersja:0,nazwa,dzien,miejsce:'Jezioro Świetlik',strona:null,dystanse,stan:'ogłoszone'})
    for(const [id,nr,metry,cel] of [[TRENER,'zima',10000,2460],[TRENER,'wiosna',21097,5390],['ania','wiosna',21097,6900],['hania','zima',5000,null]])await zawodnik(id,'zapiszSie',{id:id32('start',nr,id),zawody:id32('zawody',nr),metry,cel})
    // Igor czeka na plan. Szkic leży już w warsztacie, brakuje tylko decyzji trenera.
    await trener('generujSzkic',{id:id32('szkic','igor'),nazwa:'Plan dla Igora: pierwsza dycha',dystans:'10k',dataStartu:dodaj(poniedzialek(d),8*7+6),dniWTygodniu:4,tempo:350,km:18,czas:null})
    await naSile(d,1)
    const st=(await os('rita','obiekt'))?.stanowiska?.find(s=>s.nazwa==='Bieżnia 1')
    if(st)await os('rita','zarezerwujStanowisko',{klucz:id32('rez','filip'),konto:TRENER,stanowisko:st.id,dzien:dodaj(d,1),od:'12:00',minuty:60})
    for(const [konto,od,do_] of [['rita','14:00','21:00'],['maks','07:00','15:00'],['lena','17:00','20:30']])await os(TRENER,'dodajZmiane',{konto,lokalizacja:'a',dzien:d,od,do:do_},'wlasciciel')
    // Dziesięć tygodni powiadomień jest już przeczytane. Zostają dwie ostatnie odznaki, jak po wczorajszym bieganiu.
    // Odznaki liczą się przy odczycie sportu, więc najpierw odczyt, potem lista zdarzeń.
    for(const id of biegacze){
      await her(id,{typ:'sport'})
      const nowe=((await zawodnik(id,'zdarzenia',{}))?.zdarzenia??[]).filter(w=>w.nowa),odznaki=nowe.filter(w=>w.typ==='Zdobyta odznaka').slice(-2)
      for(const w of nowe)if(!odznaki.includes(w))await zawodnik(id,'zdarzenia',{nr:w.nr})
      const wersja=(await zawodnik(id,'historiaSerii',{}))?.odczytBiegow?.wersja
      if(wersja)await zawodnik(id,'odczytBiegow',{wersja})
    }
    const pojedynek=(await her(TRENER,{typ:'stan'}))?.pojedynki?.find(p=>p.stan==='trwa')
    if(pojedynek)await her(TRENER,{typ:'przelicz',id:pojedynek.id,klucz:'duel-wynik'})
    const zeStudia=(await os(TRENER,'mojeStudio',{},'zawodnik'))?.komunikaty?.find(w=>!w.odczyt)
    if(zeStudia)await os(TRENER,'przeczytane',{nr:zeStudia.nr},'zawodnik')
  }
  // budowa: dzień, w którym powstała historia. Karnety mają daty względem niego, a reszta życia toczy się względem dzisiaj.
  async function zyj({od,do:koniec,poczatek,ostatni,budowa=ostatni,sceny:zeScenami=false}){
    let ile=0
    // Studio zamknięte po 21:30 nie doczekało się już wieczornego domknięcia dnia. Nadrabiamy je, zanim ruszą następne dni.
    if(!zeScenami&&dzis(od)<ostatni&&od>=chwila(dzis(od),'21:30')){ustaw(od+1000);await domknij(dzis(od),ostatni);ile++}
    for(let d=dzis(od);d<=ostatni;d=dodaj(d,1))for(const [t,fn] of plan(d,{poczatek,ostatni,budowa},zeScenami))if(t>od&&t<=koniec){
      ustaw(t)
      try{await fn();ile++}catch(e){odmowy.set('wyjątek: '+e.message.slice(0,120),[...(odmowy.get('wyjątek: '+e.message.slice(0,120))??[]),d])}
    }
    ustaw(koniec)
    return ile
  }
  // Suma ulicy, którą widzi Filip. Z niej budowa dobiera cel, żeby następne miejsce stanęło po jego najbliższym biegu.
  const sumaUlicy=async()=>(await her(TRENER,{typ:'akcje'}))?.ulica?.metry??null
  return {otworzStudio,przyszlosc,dalszeZajecia,sumaUlicy,zyj,odmowy}
}
