// Prawdziwy tydzień BiegaMy: siedem dni dwóch trenerów, pięciorga biegaczy i jednego studia, przeżyte poleceniami produktu na prawdziwym
// serwerze i prawdziwych plikach baz. Obok idzie kartka: to, co naprawdę się wydarzyło, liczone osobno i bez pytania One. Co wieczór kartka
// staje obok tego, co o tej samej osobie mówi każdy moduł. Ludzie, treningi i zegar są zmyślone.
//   node one/zywe/tydzien.mjs [--raport plik.md]
import {fileURLToPath} from 'node:url'
import {createHash,randomBytes} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'

const DOBA=86400000
const LUDZIE=[['filip','Filip',['wlasciciel','trener']],['lena','Lena Sikora',['trener']],['rita','Rita Wrona',['pracownik']],['ania','Ania Jarzębina',['zawodnik']],['bartek','Bartek Dąb',['zawodnik']],
  ['hania','Hania Lis',['zawodnik']],['zosia','Zosia Klon',['zawodnik']],['marta','Marta Wierzba',['zawodnik']],['ela','Ela Kalina',['zawodnik']]].map(([id,nazwa,role])=>({id,nazwa,role}))
const TRENERZY=['filip','lena'],TRENER={ania:'filip',bartek:'filip',hania:'filip',zosia:'lena',marta:'lena'},BIEGAJA=Object.keys(TRENER),ORG='swietlik'
const IMIE=Object.fromEntries(LUDZIE.map(o=>[o.id,o.nazwa.split(' ')[0]]))
const PON='2027-01-04',DNI=['poniedziałek','wtorek','środa','czwartek','piątek','sobota','niedziela'],dzien=n=>new Date(Date.parse(PON+'T12:00Z')+n*DOBA).toISOString().slice(0,10)
const chwila=(n,g)=>Date.parse(dzien(n)+'T'+g+':00+01:00'),id32=(...co)=>createHash('sha256').update(co.join('|')).digest('hex').slice(0,32)
const suma=(l,f)=>l.reduce((s,x)=>s+f(x),0),km=m=>(m/1000).toLocaleString('pl-PL',{maximumFractionDigits:1})
export const LIMIT_DNIA=30000

// ustaw(ms): zegar procesu, tylko do przodu. otworz: serwer.mjs żywego laboratorium. Zwraca zapis tygodnia i listę rozbieżności.
export async function tydzien({katalog,ustaw,pisz=()=>{}}){
  ustaw(chwila(0,'06:00'))
  const {otworz,kontaOsob}=await import('./serwer.mjs'),{SYSTEM}=await import('../genesis/genesis.mjs'),{intervalsProbny}=await import('../convergence/intervals-probny.mjs'),{UJAWNIENIE}=await import('../convergence/intervals.mjs')
  const {bazy}=await import('./serwer.mjs')
  const konta=kontaOsob(katalog,LUDZIE),icu=intervalsProbny()
  await icu.start()
  icu.osoba('i7').nazwa='Bartek Dąb'
  const ulica={org:ORG,id:'ulica-swietlikow',nazwa:'Ulica Świetlików',wersja:1,okno:{start:PON,koniec:dzien(41),limitM:LIMIT_DNIA,celM:150000,wystartowala:true,zamknieta:false}}
  const zegarek={klient:icu.klient,sekret:icu.sekret,powrot:'http://127.0.0.1:1/zegarek',klucz:randomBytes(32),adresy:icu.adresy()}
  let L,wejscia=new Map()
  const wlacz=async()=>{L=await otworz(katalog,konta,{budowa:true,ulica,zegarek,wieslaw:process.env.BM_BEZ_WIESLAWA!=='1'});wejscia=new Map()}
  await wlacz()

  // --- Rozmowa z serwerem, tak jak robi to ekran.
  async function wyslij(typ,q,sesja,rewizja){
    const r=await fetch(L.adres+'/v1',{method:'POST',headers:{origin:L.adres,'content-type':'application/json'},body:JSON.stringify({typ,q,sesja,rewizja})})
    return {s:r.status,j:await r.json().catch(()=>null)}
  }
  async function wejdz(id){
    const w=wejscia.get(id)
    if(w&&Date.now()-w.od<1200000)return w
    const r=await wyslij('wejscie',{typ:'zaloguj',dostawca:'test',dowod:L.testowy.wystaw('sub-'+id)})
    if(r.s!==200)throw Object.assign(Error('logowanie '+id+' → '+r.s),{kod:r.s})
    const nowe={od:Date.now(),zeton:r.j.zeton,sesje:new Map()}
    wejscia.set(id,nowe)
    return nowe
  }
  async function toz(id,q){
    const r=await wyslij('wejscie',{...q,zeton:(await wejdz(id)).zeton})
    if(r.s!==200)throw Object.assign(Error(id+' '+q.typ+' → '+r.s+' '+JSON.stringify(r.j)),{kod:r.s})
    return r.j
  }
  async function pytaj(id,rola,typ,q={}){
    const w=await wejdz(id)
    if(!w.sesje.has(rola)){
      const {sesja}=await toz(id,{typ:'wejdz',org:ORG,rola})
      w.sesje.set(rola,{id:sesja,rewizja:(await wyslij('kontekst',{},sesja)).j.rewizja})
    }
    const s=w.sesje.get(rola),r=await wyslij(typ,q,s.id,s.rewizja)
    if(r.s===401||r.s===409){
      // Zgoda albo rola zmieniła się w międzyczasie: ekran otwiera się od nowa. Drugi raz to już odmowa.
      w.sesje.delete(rola)
      const {sesja}=await toz(id,{typ:'wejdz',org:ORG,rola}),rewizja=(await wyslij('kontekst',{},sesja)).j.rewizja
      w.sesje.set(rola,{id:sesja,rewizja})
      return wyslij(typ,q,sesja,rewizja)
    }
    return r
  }
  async function ok(id,rola,typ,q){
    const r=await pytaj(id,rola,typ,q)
    if(r.s!==200)throw Object.assign(Error(id+' ('+rola+') '+typ+' '+JSON.stringify(q??{}).slice(0,200)+' → '+r.s+' '+JSON.stringify(r.j)),{kod:r.s})
    return r.j
  }
  const Z=(id,typ,q)=>ok(id,'zawodnik',typ,q),T=(id,typ,q)=>ok(TRENER[id],'trener',typ,{cel:id,...q}),os=(id,typ,q={},rola)=>ok(id,rola??LUDZIE.find(o=>o.id===id).role[0],'studioOs',{typ,...q}),her=(id,q)=>Z(id,'heritage',q)
  const polecenie=q=>toz('filip',{typ:'polecenie',org:ORG,rola:'wlasciciel',q}),zgoda=(id,typ,zakresy,klucz)=>toz(id,{typ:'polecenie',org:ORG,rola:'zawodnik',q:{typ,odbiorca:TRENER[id],zakresy,klucz}})

  // --- Kartka: jedyne miejsce, w którym ten plik liczy. Nie zagląda do żadnej odpowiedzi One poza numerem zapisanego wpisu.
  const kartka=Object.fromEntries(BIEGAJA.map(id=>[id,{biegi:[],sila:[],plan:[]}])),dni=[],roznice=[],studio={zapisy:new Map(),wejscia:[]},swiatWirtualny=[]
  let teraz=0,zdarzenia=[]
  const biegacze=new Set(BIEGAJA),uczestnicy=new Set()
  const zapisz=t=>{zdarzenia.push(new Date(Date.now()+3600000).toISOString().slice(11,16)+' · '+t);pisz('  '+zdarzenia.at(-1))}
  const o=(n,g)=>{teraz=n;ustaw(chwila(n,g))}
  function spodziewane(id,dzis){
    const w=kartka[id],plan=w.plan.filter(j=>j.typ!=='Dzień wolny'),ile=f=>plan.filter(f).length
    return {biegow:w.biegi.length,metry:suma(w.biegi,b=>b.metry),czas:suma(w.biegi,b=>b.czas),sila:w.sila.length,jednostek:plan.length,wykonane:ile(j=>j.stan==='wykonany'),niewykonane:ile(j=>j.stan==='niewykonany'),
      brakDanych:ile(j=>!j.stan&&j.dzien<dzis),przedNami:ile(j=>!j.stan&&j.dzien>=dzis),rok:w.biegi.length+w.sila.length}
  }

  // --- Czynności ludzi.
  async function plan(id,n,typ,miara,opcje={}){
    const wersja=(await T(id,'tydzienPlanu',{})).wersje.trener,metry=typeof miara==='number'?miara:null
    const r=await T(id,'zlecBieg',{id:null,data:dzien(n),typ,metry,wersja,...(metry===null&&miara?{minuty:miara.minuty}:{}),...opcje})
    kartka[id].plan.push({id:r.id,dzien:dzien(n),typ,metry,stan:null})
  }
  const jednostka=(id,n)=>kartka[id].plan.find(j=>j.dzien===dzien(n)&&j.typ!=='Dzień wolny')
  async function biegnij(id,g,metry,czas,{feel='good',nota='',dlaTrenera=!!nota}={}){
    const start=chwila(teraz,g),r=await Z(id,'zapiszReczny',{utc:start,metry,czas,wersja:(await Z(id,'porownaj',{})).wersja,potwierdzam:true}),j=jednostka(id,teraz)
    kartka[id].biegi.push({id:r.id,dostawca:'reczny',dzien:dzien(teraz),metry,czas})
    if(j&&!j.stan)j.stan='wykonany'
    await Z(id,'ocenaTreningu',{dostawca:'reczny',id:r.id,feel,comment:nota,wersja:0,dlaTrenera})
    zapisz(IMIE[id]+' biegnie '+km(metry)+' km'+(nota?'. „'+nota+'”':''))
    return r.id
  }
  async function zZegarka(id,g,metry,ruch){
    const nr=icu.dodaj('i7',new Date(chwila(teraz,g)).toISOString(),metry,ruch,{name:'Bieg'}),j=jednostka(id,teraz)
    await Z(id,'zegarek',{typ:'synchronizuj'});await L.straznik().gotowe()
    kartka[id].biegi.push({id:nr,dostawca:'intervals',dzien:dzien(teraz),metry,czas:ruch+60})
    if(j&&!j.stan)j.stan='wykonany'
    zapisz(IMIE[id]+' biegnie '+km(metry)+' km, trening przychodzi z zegarka')
    return nr
  }
  async function sila(id,minuty){
    await Z(id,'zapiszAktywnosc',{id:id32(id,teraz,'sila'),wersja:0,rodzaj:'Trening siłowy',dzien:dzien(teraz),minuty,metry:null})
    kartka[id].sila.push({minuty});const j=jednostka(id,teraz);if(j)j.stan='wykonany'
    zapisz(IMIE[id]+' robi siłę, '+minuty+' minut')
  }
  async function odpuszcza(id,n){
    const j=jednostka(id,n),w=(await Z(id,'tydzienPlanu',{})).jednostki.find(x=>x.id===j.id)
    await Z(id,'wykonanieTreningu',{id:w.id,wersja:w.wersja,nr:w.decyzja??0,stan:'niewykonany',dostawca:null,wpis:null})
    j.stan='niewykonany';zapisz(IMIE[id]+' zaznacza, że treningu nie było')
  }
  async function odpisz(id,nr,tekst){
    const w=(await T(id,'treningi',{dostawca:'reczny',id:nr})).wpisy[0]
    await T(id,'odpowiedzTreningu',{dostawca:'reczny',id:nr,znacznik:w.znacznik,tekst})
    zapisz(IMIE[TRENER[id]]+' odpisuje pod treningiem: „'+tekst+'” ('+IMIE[id]+')')
  }
  async function zmienPlan(id,n,naDzien,typ,miara,opis){
    const j=jednostka(id,n)??kartka[id].plan.find(x=>x.dzien===dzien(n)),wersja=(await T(id,'tydzienPlanu',{})).wersje.trener,metry=typeof miara==='number'?miara:null
    await T(id,'zlecBieg',{id:j.id,data:dzien(naDzien),typ,metry,wersja,...(metry===null?{minuty:miara?.minuty??null}:{})})
    Object.assign(j,{dzien:dzien(naDzien),typ,metry});zapisz(opis)
  }
  const zajeciaDnia=async(n,nazwa)=>(await os('rita','kalendarz',{od:dzien(n),do:dzien(n)})).find(z=>z.nazwa===nazwa)
  const miejsca=z=>studio.zapisy.get(z.id)??studio.zapisy.set(z.id,{dzien:z.data,limit:z.limit,prowadzi:z.prowadzacy,osoby:[],kolejka:[]}).get(z.id)
  async function zapis(id,n,nazwa){
    const z=await zajeciaDnia(n,nazwa)
    await os('rita','rezerwujDla',{zajecia:z.id,konto:id,cykl:0})
    miejsca(z).osoby.push(id)
    zapisz(IMIE[id]+' ma miejsce na: '+nazwa+' ('+DNI[n]+')')
  }
  async function obecny(id,nazwa){
    const z=await zajeciaDnia(teraz,nazwa)
    await os('rita','obecnosc',{zajecia:z.id,konto:id})
    studio.wejscia.push({id,dzien:dzien(teraz),zajecia:z.id});zapisz(IMIE[id]+' wchodzi na zajęcia: '+nazwa)
  }

  // --- To samo pytanie do każdego modułu. Zwracają tylko to, co dany moduł naprawdę pokazuje.
  const zGrup=g=>({biegow:g.bieg.ile,metry:g.bieg.metry,czas:g.bieg.czas,sila:g.sila.ile}),zPlanu=p=>({jednostek:p.jednostek,wykonane:p.wykonane,niewykonane:p.niewykonane,brakDanych:p.brakDanych,przedNami:p.przedNami})
  const zJednostek=t=>{
    const l=t.jednostki.filter(j=>j.stan!=='odpoczynek'),ile=s=>l.filter(j=>j.stan===s).length,biegi=[...l.map(j=>j.wykonanie).filter(w=>w?.metry),...t.pozaPlanem.filter(w=>w.grupa==='bieg')]
    return {jednostek:l.length,wykonane:ile('wykonany'),niewykonane:ile('niewykonany'),brakDanych:ile('brak danych'),przedNami:ile('zaplanowany'),metry:suma(biegi,b=>b.metry)}
  }
  const zdanie=t=>({kmZdanie:/razem ([\d\s]+(?:,\d+)?) km/.exec(t.tresc)?.[1]?.replace(/\s/g,'')??'0'})
  const okres={od:PON,do:dzien(6)}
  const MODULY={
    'Dziennik, ekran zawodnika':async id=>zGrup((await Z(id,'treningi',{})).tydzien.grupy),
    'Raport tygodnia, zawodnik':async id=>{const r=await Z(id,'raportTreningow',okres);return {...zGrup(r.grupy),...zPlanu(r.plan)}},
    'Plan i wykonanie, zawodnik':async id=>zJednostek(await Z(id,'tydzienPlanu',{})),
    'Kalendarz zawodnika':async id=>{
      const l=(await Z(id,'mojKalendarz',{})).wpisy.filter(w=>w.co==='trening'&&w.nazwa!=='Dzień wolny'),ile=s=>l.filter(w=>w.stan===s).length
      return {jednostek:l.length,wykonane:ile('wykonany'),niewykonane:ile('niewykonany'),brakDanych:ile('brak danych'),przedNami:ile('zaplanowany')}
    },
    'Pomiary i importy':async id=>{const r=(await Z(id,'porownaj',{})).raport;return {biegow:r.liczba,metry:r.metry}},
    'Forma i analiza':async id=>{const t=(await Z(id,'analiza',{})).tygodnie.at(-1);return {metry:t.metry,rok:t.treningi}},
    'Statystyki roku':async id=>{const r=(await Z(id,'statystykiStartow',{})).bieganie?.teraz;return {biegow:r?.biegow??0,metry:r?.metry??0}},
    'Profil sportowy':async id=>{const r=(await Z(id,'profilSportowy',{})).rok;return {biegow:r?.biegi??0,metry:r?.metry??0}},
    'Społeczność i odznaki':async id=>{const s=await her(id,{typ:'sport'});return {biegow:s.biegi.length,metry:suma(s.biegi,b=>b.metry)}},
    'Wiesław, odprawa zawodnika':async id=>({kmZdanie:/masz już ([\d\s]+(?:,\d+)?) km/.exec((await Z(id,'czeslawStart',{miejsce:'ogolne'})).odprawa?.tresc??'')?.[1]??'0'}),
    'Wiesław, rozmowa zawodnika':async id=>zdanie(await Z(id,'czeslaw',{tekst:'Ile kilometrów w tym tygodniu?',miejsce:'ogolne'})),
    'Wiesław, podsumowanie':async id=>{
      const t=(await Z(id,'czeslaw',{tekst:'Jak idzie realizacja planu w tym tygodniu?',miejsce:'ogolne'})).tresc,liczba=w=>Number(w.exec(t)?.[1]??0)
      return {wykonane:liczba(/wykonane (\d+)/),niewykonane:liczba(/niewykonane (\d+)/),przedNami:liczba(/do niedzieli: (\d+)/)}
    }
  }
  // Te same liczby oczami trenera. Bez zgody na treningi trener nie pyta o nic.
  const TRENERA={
    'Dziennik, ekran trenera':async id=>zGrup((await T(id,'treningi',{})).tydzien.grupy),
    'Raport tygodnia, trener':async id=>{const r=await T(id,'raportTreningow',okres);return {...zGrup(r.grupy),...zPlanu(r.plan)}},
    'Plan i wykonanie, trener':async id=>zJednostek(await T(id,'tydzienPlanu',{})),
    'Zespół trenera':async id=>{const w=(await ok(TRENER[id],'trener','panelTrenera',{})).osoby.find(a=>a.id===id).tydzien;return {...zGrup(w.grupy),...zPlanu(w.plan)}},
    'Porównywarka trenera':async id=>{const inny=BIEGAJA.find(k=>k!==id&&TRENER[k]===TRENER[id]&&biegacze.has(k)&&zeZgoda.has(k));if(!inny)return {};const w=(await ok(TRENER[id],'trener','porownajOsoby',{osoby:[id,inny]})).strony[0].okresy[0];return {biegow:w.biegi,metry:w.metry??0}},
    'Analiza trenera':async id=>({metry:(await T(id,'analiza',{})).tygodnie.at(-1).metry}),
    'Wiesław, rozmowa trenera':async id=>zdanie(await ok(TRENER[id],'trener','czeslaw',{tekst:'Ile kilometrów w tym tygodniu?',miejsce:'zawodnik',cel:id}))
  }
  const zeZgoda=new Set(BIEGAJA),dzialy=q=>q.dane?.flatMap?.(d=>[d])??[]
  const oczekiwanaUlica=()=>suma([...uczestnicy],id=>{
    const dnia=new Map()
    for(const b of kartka[id].biegi)dnia.set(b.dzien,(dnia.get(b.dzien)??0)+b.metry)
    return suma([...dnia.values()],m=>Math.min(m,LIMIT_DNIA))
  })+zostawioneUlicy
  let zostawioneUlicy=0,porownan=0,ostatni=null
  const pojedynek={}

  // Wieczorem każdy moduł dostaje to samo pytanie. Różnica to pole, które moduł pokazuje inaczej niż kartka.
  async function wieczor(opis){
    const dzis=dzien(teraz),osoby={},przed=porownan
    const sprawdz=(kto,modul,ma,jest)=>{
      for(const [pole,w] of Object.entries(jest)){
        porownan++
        if(Object.is(w,ma[pole]))continue
        roznice.push({dzien:dzis,kto,modul,pole,kartka:ma[pole],modulPokazuje:w})
        pisz('    RÓŻNICA '+[kto,modul,pole,'kartka '+ma[pole],'moduł '+w].join(' · '))
      }
    }
    for(const id of biegacze){
      const ma={...spodziewane(id,dzis)}
      ma.kmZdanie=km(ma.metry)
      osoby[id]={kartka:ma,moduly:{}}
      for(const [nazwa,fn] of [...Object.entries(MODULY),...(zeZgoda.has(id)?Object.entries(TRENERA):[])]){
        const jest=await fn(id)
        osoby[id].moduly[nazwa]=jest
        sprawdz(IMIE[id],nazwa,ma,jest)
      }
    }
    // Poranny przegląd i odprawa Wiesława liczą te same osoby, które trener ma na liście.
    for(const tr of TRENERZY){
      // Ania po cofnięciu zgody na treningi nadal pokazuje plan: jest w zespole, ale przegląd i Wiesław nie mówią o jej dniu.
      const moje=[...biegacze].filter(id=>TRENER[id]===tr),widoczni=moje.filter(id=>zeZgoda.has(id)),b=await ok(tr,'trener','porannyBrief',{}),trenuje=widoczni.filter(id=>jednostka(id,teraz)).length
      const odprawa=(await ok(tr,'trener','czeslawStart',{miejsce:'panel'})).odprawa?.tresc??''
      sprawdz(IMIE[tr],'Poranny przegląd trenera',{osob:moje.length,trenuje},{osob:b.osob,trenuje:b.planDzis.filter(j=>j.typ!=='Dzień wolny').length})
      sprawdz(IMIE[tr],'Odprawa Wiesława dla trenera',{trenuje:(trenuje||'nikt')+' z '+widoczni.length,bezZgody:moje.length-widoczni.length},{trenuje:/Dziś (?:trenuj\S+ )?((?:\d+|nikt) z \d+)/.exec(odprawa)?.[1]??odprawa.slice(0,80),bezZgody:Number(/Bez pełnej zgody \S+ (\d+)/.exec(odprawa)?.[1]??0)})
    }
    const u=(await her('ania',{typ:'akcje'})).ulica
    sprawdz('ulica','Miasto Dobra',{metry:oczekiwanaUlica(),procent:Math.floor(oczekiwanaUlica()/ulica.okno.celM*1000)/10,osob:uczestnicy.size},{metry:u?.metry??null,procent:u?.procent??null,osob:u?.liczby.uczestnicy??null})
    if(pojedynek.id&&!pojedynek.koniec){
      const p=(await her('ania',{typ:'przelicz',id:pojedynek.id,klucz:'licz-'+teraz})).pojedynki.find(p=>p.id===pojedynek.id)
      sprawdz('pojedynek','Pojedynek w społeczności',{a:suma(kartka.ania.biegi,b=>b.metry)/1000,b:suma(kartka.bartek.biegi,b=>b.metry)/1000},{a:p.a,b:p.b})
    }
    for(const [zid,z] of studio.zapisy){
      const w=(await os('rita','kalendarz',{od:z.dzien,do:z.dzien})).find(x=>x.id===zid),obecni=studio.wejscia.filter(x=>x.zajecia===zid)
      sprawdz('studio','Grafik recepcji',{zapisani:z.osoby.length,wolne:z.limit-z.osoby.length,kolejka:z.kolejka.length,obecni:obecni.length},{zapisani:w.zapisani,wolne:w.wolne,kolejka:w.kolejka,obecni:w.obecni})
      if(TRENERZY.includes(z.prowadzi))sprawdz(IMIE[z.prowadzi],'Kalendarz trenera',{zapisani:z.osoby.length,limit:z.limit},(({zapisani,limit})=>({zapisani,limit}))((await ok(z.prowadzi,'trener','mojKalendarz',{})).wpisy.find(x=>x.co==='prowadze'&&x.id===zid)))
      for(const id of [...z.osoby,...z.kolejka]){
        const moj=(await Z(id,'mojKalendarz',{})).wpisy.find(x=>x.id===zid)
        sprawdz(IMIE[id],'Zajęcia we własnym kalendarzu',{stan:obecni.some(x=>x.id===id)?'obecny':z.kolejka.includes(id)?'w kolejce':z.dzien<dzis?'bez obecności':'zapisany'},{stan:moj?.stan??'nie ma'})
      }
    }
    for(const id of new Set(studio.wejscia.map(w=>w.id)))sprawdz(IMIE[id],'Moje studio',{wizyt:studio.wejscia.filter(w=>w.id===id).length},{wizyt:(await os(id,'mojeStudio',{},'zawodnik')).wizyt})
    const wejscia=(await os('rita','rejestr',{dzien:dzis})).length,raport=await os('filip','raport',{miesiac:'2027-01'})
    sprawdz('studio','Rejestr recepcji i raport właściciela',{dzis:studio.wejscia.filter(w=>w.dzien===dzis).length,miesiac:studio.wejscia.length},{dzis:wejscia,miesiac:raport.wejscia})
    const gra=await Z('ania','historiaGry',{})
    sprawdz('Ania','World, wyniki wirtualne',{ile:swiatWirtualny.length,metry:suma(swiatWirtualny,w=>w)},{ile:gra.length,metry:suma(gra,w=>w.metry)})
    ostatni={dzien:dzis,nazwa:DNI[teraz],opis,zdarzenia,osoby,ulica:u,porownan:porownan-przed}
    dni.push(ostatni)
    zdarzenia=[]
    pisz(dzis+' '+DNI[teraz]+': '+ostatni.porownan+' porównań, różnic razem '+roznice.length)
  }

  try{
    // ================= Zanim zacznie się tydzień: ludzie, role i zgody.
    for(const {id,nazwa} of LUDZIE){L.g.utworzKonto(SYSTEM,{id,nazwa});L.g.powiazKonto(SYSTEM,{konto:id,dostawca:'test',podmiot:'sub-'+id})}
    L.g.utworzKonto(SYSTEM,{id:'operator',nazwa:'Operator'});L.g.powiazKonto(SYSTEM,{konto:'operator',dostawca:'test',podmiot:'sub-operator'});L.g.nadajRole(SYSTEM,{org:'platforma',konto:'operator',rola:'operator'})
    await toz('filip',{typ:'zaloz',id:ORG,nazwa:'BiegaMy Studio',rodzaj:'studio',klucz:'org'})
    {
      const {sesja}=await toz('operator',{typ:'wejdz',org:'platforma',rola:'operator'}),r=(await wyslij('kontekst',{},sesja)).j.rewizja,org=(await wyslij('platforma',{},sesja,r)).j.organizacje.find(o=>o.id===ORG)
      const p=await wyslij('pakiet',{org:ORG,pakiet:'plus',wersja:org.wersja},sesja,r)
      if(p.s!==200)throw Error('pakiet '+p.s)
    }
    wejscia=new Map()
    await polecenie({typ:'nadaj',konto:'filip',rola:'trener',klucz:'n-filip'})
    for(const {id,role} of LUDZIE)if(id!=='filip'){
      await polecenie({typ:'zapros',konto:id,rola:role[0],klucz:'z-'+id})
      await toz(id,{typ:'odpowiedz',org:ORG,rola:role[0],tak:true,klucz:'o-'+id})
    }
    for(const id of BIEGAJA){await polecenie({typ:'polacz',zawodnik:id,trener:TRENER[id],klucz:'p-'+id});await zgoda(id,'udziel',['plan','treningi','odczucia','zywienie'],'u-'+id)}
    wejscia=new Map()
    const personel=await os('filip','personel')
    for(const [konto,funkcja] of [['rita','recepcja'],['lena','trener'],['filip','trener']])await os('filip','przypiszPersonel',{konto,funkcja,lokalizacje:['a'],wersja:personel.find(p=>p.konto===konto).wersja})
    await os('filip','produkt',{nazwa:'Miesiąc bez limitu',rodzaj:'czasowy',dni:30,obejmuje:'wszystko'})
    for(const [n,nazwa,godzina,limit,prowadzacy] of [[2,'Siła dla biegaczy','18:30',2,'lena'],[5,'Sobotnie podjazdy','10:00',6,'czeslaw']])await os('filip','zaplanuj',{miejsce:'a',rodzaj:'grupowe',minuty:60,od:dzien(n),tygodnie:1,nazwa,godzina,limit,prowadzacy})
    for(const id of BIEGAJA)await her(id,{typ:'profil',nazwa:LUDZIE.find(o=>o.id===id).nazwa,widok:'publiczny',klucz:'profil'})
    await her('ania',{typ:'zapros',id:'bartek',klucz:'zn'});await her('bartek',{typ:'akceptuj',id:'ania',klucz:'zn-tak'})

    // ================= Poniedziałek: plany dla pięciorga, ulica, pojedynek, pierwszy bieg.
    o(0,'07:00')
    for(const [id,l] of Object.entries({ania:[[0,'Spokojny bieg',8000],[2,'Interwały',9000],[4,'Rytmy',7000],[6,'Długi bieg',16000]],bartek:[[0,'Spokojny bieg',12000],[1,'Bieg ciągły',14000],[3,'Spokojny bieg',10000],[5,'Długi bieg',31000]],
      hania:[[1,'Spokojny bieg',4000],[4,'Spokojny bieg',4500],[6,'Długi bieg',6000]],zosia:[[0,'Trening siłowy',{minuty:40}],[3,'Bieg ciągły',6000],[6,'Długi bieg',12000]],marta:[[0,'Spokojny bieg',5000],[2,'Rytmy',6000],[4,'Spokojny bieg',6000]]}))for(const [n,typ,m] of l)await plan(id,n,typ,m)
    zapisz('Filip układa tydzień Ani, Bartkowi i Hani, a Lena Zosi i Marcie: 17 jednostek')
    for(const id of ['ania','bartek','zosia','marta']){await Z(id,'udzialUlica',{id:ulica.id,op:'dolacz',zgoda:true});uczestnicy.add(id)}
    zapisz('Ania, Bartek, Zosia i Marta dołączają do Ulicy Świetlików, każde ze swoją zgodą. Hania nie')
    await her('ania',{typ:'pojedynek',id:'bartek',dni:14,tryb:'km',zgoda:true,klucz:'duel'})
    pojedynek.id=(await her('bartek',{typ:'stan'})).pojedynki[0].id
    await her('bartek',{typ:'przyjmij',id:pojedynek.id,zgoda:true,klucz:'duel-tak'});zapisz('Ania wyzywa Bartka na pojedynek na kilometry, Bartek przyjmuje')
    o(0,'09:30')
    const {adres}=await Z('bartek','zegarek',{typ:'polacz',ujawnienie:UJAWNIENIE.wersja})
    await Z('bartek','zegarek',{typ:'powrot',kod:icu.wydaj('i7'),stan:new URL(adres).searchParams.get('state')});await L.straznik().gotowe()
    zapisz('Bartek łączy zegarek')
    await zZegarka('bartek','07:20',12100,3780)
    o(0,'18:00')
    const pierwszy=await biegnij('ania','17:00',8020,2700,{feel:'great',nota:'Nogi świeże, mogłam dalej.'})
    await sila('zosia',42);await biegnij('marta','16:30',5030,1920)
    o(0,'21:00');await wieczor('Plany, zgody i pierwsze treningi')

    // ================= Wtorek: odpowiedzi trenera, opuszczony trening, karnety i zapisy.
    o(1,'08:00');await odpisz('ania',pierwszy,'Tak trzymaj. Interwały w czwartek, nie w środę.')
    const zOdpowiedzia=(await Z('ania','treningi',{dostawca:'reczny',id:pierwszy})).wpisy[0].odpowiedzi
    if(zOdpowiedzia.length!==1)roznice.push({dzien:dzien(1),kto:'Ania',modul:'Rozmowa pod treningiem',pole:'odpowiedzi',kartka:1,modulPokazuje:zOdpowiedzia.length})
    await Z('ania','odczytTreningu',{dostawca:'reczny',id:pierwszy,nr:zOdpowiedzia[0].nr})
    await zmienPlan('ania',2,3,'Interwały',9000,'Filip przesuwa interwały Ani ze środy na czwartek')
    const oferta=(await os('rita','oferta'))[0].id
    for(const id of ['ania','zosia','ela'])await os('rita','wydajKarnet',{klucz:id32('karnet',id),konto:id,produkt:oferta})
    zapisz('Rita wydaje karnety Ani, Zosi i Eli')
    await zapis('ania',2,'Siła dla biegaczy');await zapis('zosia',2,'Siła dla biegaczy')
    {
      const z=await zajeciaDnia(2,'Siła dla biegaczy')
      await Z('ela','czekaj',{zajecia:z.id,cykl:0});miejsca(z).kolejka.push('ela');zapisz('Ela staje w kolejce na siłę, bo miejsca są dwa')
    }
    o(1,'19:00');await biegnij('hania','18:00',4050,1790,{feel:'mid',nota:'Wiatr w twarz przez pół trasy.'})
    o(1,'21:15');await odpuszcza('bartek',1);await wieczor('Odpowiedzi, zmiana planu i pierwszy opuszczony trening')

    // ================= Środa: regeneracja, zajęcia w studiu, World.
    o(2,'07:30')
    await Z('bartek','zapiszRegeneracje',{dzien:dzien(2),wersja:0,sen:330,hrv:null,tetno:58}).then(()=>zapisz('Bartek zapisuje słabą noc. Trener tego nie widzi, bo to jego dziennik')).catch(e=>{if(e.kod!==403&&e.kod!==400)throw e;zapisz('Pomiary snu wymagają osobnej zgody, której w laboratorium nie ma')})
    await Z('bartek','wiadomosc',{klucz:id32('w1'),tekst:'Mało spałem i nogi ciężkie. Możemy czwartek odpuścić?'});zapisz('Bartek pisze do Filipa, że potrzebuje odpoczynku')
    o(2,'08:10')
    await zmienPlan('bartek',3,3,'Dzień wolny',null,'Filip zamienia czwartkowy bieg Bartka na dzień wolny')
    await T('bartek','wiadomosc',{klucz:id32('w2'),tekst:'Jasne. Czwartek wolny, wracamy w sobotę.'})
    o(2,'12:00')
    {
      // Zosia rezygnuje, więc miejsce dostaje pierwsza osoba z kolejki.
      const z=await zajeciaDnia(2,'Siła dla biegaczy')
      await Z('zosia','wypiszMnie',{zajecia:z.id,cykl:0});zapisz('Zosia zwalnia miejsce, z kolejki wchodzi Ela')
      Object.assign(miejsca(z),{osoby:['ania','ela'],kolejka:[]})
    }
    o(2,'17:00');await biegnij('marta','16:00',6080,2280)
    o(2,'18:20');await obecny('ania','Siła dla biegaczy');await obecny('ela','Siła dla biegaczy')
    o(2,'20:00')
    for(const [nr,m] of [[1,800],[2,430]]){await Z('ania','wynikGry',{kanal:id32('world'),nr,punkty:m*2,metry:m,zrodlo:'gra'});swiatWirtualny.push(m)}
    zapisz('Ania biegnie w World 1,23 km. To wynik wirtualny, dziennik się nie zmienia')
    o(2,'21:00');await wieczor('Regeneracja, studio i World')

    // ================= Czwartek: restart serwera, przesunięte interwały, Arena.
    o(3,'05:30');await L.zamknij();await wlacz();zapisz('Serwer startuje od nowa. Dalej liczą się te same bazy')
    o(3,'19:00');await biegnij('ania','17:30',9040,2712,{feel:'good',nota:'Szósty odcinek jak pierwszy.'});await biegnij('zosia','17:00',6020,2010)
    o(3,'20:00')
    {
      const {kod}=await ok('filip','trener','arena',{op:'otworz'})
      for(const id of ['ania','bartek'])await Z(id,'arena',{op:'startuje',kod,zgoda:true})
      const start=await ok('filip','trener','arena',{op:'start',kod})
      ustaw(Date.now()+6000)
      for(const m of [6,12]){ustaw(Date.now()+2000);for(const id of ['ania','bartek'])await Z(id,'arena',{op:'ruch',kod,m:id==='ania'?m:m-2})}
      const tor=(await ok('filip','trener','arena',{op:'widok',kod})).tor.map(t=>t.m)
      if(start.tor.length!==2||tor.join()!=='12,10')roznice.push({dzien:dzien(3),kto:'Arena',modul:'Studio Arena Pro',pole:'tory',kartka:'12,10',modulPokazuje:tor.join()})
      await ok('filip','trener','arena',{op:'zamknij',kod})
      zapisz('Filip prowadzi Arenę, Ania i Bartek biegną razem. Tablica zna tylko numery torów i nic nie zostaje w dzienniku')
    }
    o(3,'21:30');await wieczor('Restart serwera, przesunięte interwały i Arena')

    // ================= Piątek: trening bez słowa, odpowiedź trenera, pisanie w społeczności.
    o(4,'18:00');await biegnij('ania','17:00',7060,2240);await biegnij('marta','17:10',6010,2290,{feel:'bad',nota:'Ciężko od początku.'})
    await her('ania',{typ:'post',tresc:'Rytmy po ciemku mają swój urok.',widok:'publiczny',klucz:'post-ania'});zapisz('Ania pisze na tablicy. Hania dziś milczy i niczego nie wpisuje')
    o(4,'21:00');await wieczor('Hania nie wpisuje treningu')

    // ================= Sobota: długi bieg dwa razy w dzienniku, który trzeba policzyć raz.
    o(5,'09:00');await zapis('ania',5,'Sobotnie podjazdy')
    o(5,'12:30')
    {
      await biegnij('bartek','07:00',31200,10300,{feel:'good'})
      zapisz('Bartek wpisał długi bieg ręcznie, zanim zegarek zdążył się odezwać')
      const nr=icu.dodaj('i7',new Date(chwila(5,'07:02')).toISOString(),31240,10260,{name:'Bieg'})
      await Z('bartek','zegarek',{typ:'synchronizuj'});await L.straznik().gotowe()
      const z=await Z('bartek','zegarek',{typ:'stan'}),czeka=z.czekaja.find(w=>w.id===nr)
      if(!czeka?.kolizje.length)throw Error('One nie zapytało o ten sam bieg: '+JSON.stringify(z.czekaja))
      await Z('bartek','zegarek',{typ:'rozstrzygnij',id:nr,wybor:'duplikat',dziennik:z.dziennik})
      zapisz('Ten sam bieg przychodzi z zegarka. One go nie dolicza i pyta, a Bartek potwierdza, że to jeden trening')
    }
    o(5,'13:00');await wieczor('Jeden bieg zapisany dwa razy')

    // ================= Niedziela: długie biegi i podsumowanie.
    o(6,'12:00');await biegnij('ania','09:00',16230,5510,{feel:'great',nota:'Szesnaście kilometrów i ani razu nie stanęłam.'});await biegnij('zosia','10:00',12040,4400);await biegnij('hania','10:30',6110,2700)
    o(6,'20:00');await wieczor('Podsumowanie tygodnia')
    const koncowe={dni:dni.slice(),osoby:ostatni.osoby}
    // Kopia danych: każdy bieg z kartki jest w pliku, który osoba może pobrać.
    for(const id of BIEGAJA){
      const plik=JSON.stringify(await toz(id,{typ:'kopiaDanych',konto:id,dostawca:'test',dowod:L.testowy.wystaw('sub-'+id)})),brakuje=kartka[id].biegi.filter(b=>!plik.includes(b.id)).length
      porownan++
      if(brakuje)roznice.push({dzien:dzien(6),kto:IMIE[id],modul:'Kopia danych',pole:'biegi, których nie ma w pliku',kartka:0,modulPokazuje:brakuje})
    }

    // ================= Cofnięcie zgody: trener traci wgląd od razu, historia zostaje u Ani.
    o(6,'20:30')
    const aniaPrzed=JSON.stringify((await Z('ania','treningi',{})).wpisy.map(w=>[w.id,w.metry,w.ocena?.comment]))
    await zgoda('ania','cofnij',['treningi','odczucia'],'cofnij-ania');zeZgoda.delete('ania');wejscia=new Map()
    zapisz('Ania cofa Filipowi zgodę na treningi i odczucia. Plan zostawia')
    const odmowy=[]
    for(const [typ,q] of [['treningi',{cel:'ania'}],['analiza',{cel:'ania'}],['odpowiedzTreningu',{cel:'ania',dostawca:'reczny',id:pierwszy,znacznik:'0'.repeat(64),tekst:'x'}]])odmowy.push([typ,(await pytaj('filip','trener',typ,q)).s])
    const uFilipa=JSON.stringify([await ok('filip','trener','panelTrenera',{}),await ok('filip','trener','porannyBrief',{}),(await pytaj('filip','trener','czeslaw',{tekst:'Ile kilometrów w tym tygodniu?',miejsce:'zawodnik',cel:'ania'})).j])
    const cofniecie={odmowy,wyciek:['16230','16,2','Nogi świeże','ani razu nie stan'].filter(t=>uFilipa.includes(t)),historiaCala:JSON.stringify((await Z('ania','treningi',{})).wpisy.map(w=>[w.id,w.metry,w.ocena?.comment]))===aniaPrzed}
    await wieczorBezTrenera()

    // ================= Usunięcie konta: Bartek znika, reszta tygodnia się nie zmienia.
    o(6,'21:30')
    const ulicaPrzed=oczekiwanaUlica()
    await wyslij('wejscie',{typ:'usunKonto',zeton:(await wejdz('bartek')).zeton,konto:'bartek',dostawca:'test',dowod:L.testowy.wystaw('sub-bartek'),potwierdzenie:'USUŃ KONTO',klucz:'usun'}).then(r=>{if(r.s!==200)throw Error('usunięcie → '+r.s+' '+JSON.stringify(r.j))})
    zapisz('Bartek usuwa konto')
    zostawioneUlicy=ulicaPrzed-(uczestnicy.delete('bartek'),oczekiwanaUlica());biegacze.delete('bartek');zeZgoda.delete('bartek');pojedynek.koniec=true;wejscia=new Map()
    const poUsunieciu=await pytaj('bartek','zawodnik','treningi',{}).then(r=>r.s,e=>e.kod),slady=[]
    for(const [nazwa,plik] of Object.entries(bazy(katalog))){
      const db=new DatabaseSync(plik,{readOnly:true})
      try{for(const {name} of db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all())for(const w of db.prepare('SELECT * FROM "'+name+'"').all())for(const [pole,v] of Object.entries(w))
        // Dystans szukany jako cała liczba: pięć cyfr trafia się też w losowym skrócie i dawało fałszywy alarm (Janusz III, ea8fa7f4).
        if(v!==null&&typeof v!=='object'&&/Bartek Dąb|(?<![\p{L}\p{N}])(?:31240|31200)(?![\p{L}\p{N}])/u.test(String(v)))slady.push(nazwa+'.'+name+'.'+pole)}finally{db.close()}
    }
    const zespol=(await ok('filip','trener','panelTrenera',{})).osoby.map(a=>a.id)
    await wieczorBezTrenera()
    const usuniecie={wejscie:poUsunieciu,slady,zespol,pojedynki:(await her('ania',{typ:'stan'})).pojedynki.filter(p=>p.stan==='trwa').length}
    // Na koniec jeszcze jeden start serwera: liczby mają zostać takie same, a zgoda zegarka znika u źródła w pierwszej turze strażnika.
    await L.zamknij();await wlacz();await L.straznik().tura();usuniecie.zetony=icu.zetony.size;await wieczorBezTrenera()
    return {dni,roznice,porownan,koncowe,cofniecie,usuniecie,kartka,ulicaPrzed,nieprzewidziane:L.bledy.stan(),studio}
  }finally{
    await L.zamknij().catch(()=>{})
    await icu.zamknij()
  }
  async function wieczorBezTrenera(){await wieczor('Po zmianie zgód albo kont')}
}

export function raport(w){
  const linie=['# Prawdziwy tydzień BiegaMy','','Siedem dni od 4 do 10 stycznia 2027 na prawdziwym serwerze One i prawdziwych plikach baz. Ludzie, treningi i zegar są zmyślone.',
    'Każda czynność to polecenie, które wysyła ekran. Obok idzie kartka, czyli to, co się wydarzyło, policzone osobno. Co wieczór kartka staje obok każdego modułu.','',
    '**Porównań: '+w.porownan+'. Rozbieżności: '+w.roznice.length+'.**','','Powtórzenie: `node one/zywe/tydzien.mjs --raport one/zywe/TYDZIEN.md`, a w testach `one/zywe-tydzien.test.mjs`.','']
  for(const d of w.dni.slice(0,7)){linie.push('## '+d.nazwa[0].toUpperCase()+d.nazwa.slice(1)+' · '+d.opis,'',...d.zdarzenia.map(z=>'- '+z),'','Wieczorem '+d.porownan+' porównań.','')}
  const o=w.koncowe.osoby,n=w.koncowe.dni.at(-1)
  linie.push('## Podsumowanie tygodnia','','| Osoba | Biegi | Kilometry | Siła | Plan | Zrobione | Opuszczone | Bez wpisu |','| --- | --- | --- | --- | --- | --- | --- | --- |',
    ...Object.entries(o).map(([id,{kartka:k}])=>'| '+[IMIE[id],k.biegow,km(k.metry),k.sila,k.jednostek,k.wykonane,k.niewykonane,k.brakDanych].join(' | ')+' |'),'',
    'Ulica Świetlików: '+km(n.ulica.metry)+' km od czworga uczestników. Bieg ponad 30 km dziennie liczy się do 30 km.','',
    '## Te same kilometry w każdym module','','| Moduł | '+Object.keys(o).map(id=>IMIE[id]).join(' | ')+' |','| --- |'+' --- |'.repeat(Object.keys(o).length),
    ...Object.keys(Object.values(o)[0].moduly).filter(m=>Object.values(o)[0].moduly[m].metry!==undefined||Object.values(o)[0].moduly[m].kmZdanie!==undefined).map(m=>'| '+m+' | '+Object.values(o).map(x=>{const v=x.moduly[m];return v?.metry!==undefined?km(v.metry):v?.kmZdanie??'—'}).join(' | ')+' |'),'',
    '## Cofnięcie zgody','','Ania cofnęła Filipowi treningi i odczucia. Odpowiedzi serwera na pytania Filipa: '+w.cofniecie.odmowy.map(([t,s])=>t+' '+s).join(', ')+'.',
    'Śladów jej treningów w zespole, porannym przeglądzie i odpowiedzi Wiesława: '+w.cofniecie.wyciek.length+'. Własna historia Ani bez zmian: '+(w.cofniecie.historiaCala?'tak':'NIE')+'.','',
    '## Usunięcie konta','','Bartek usunął konto. Logowanie: '+w.usuniecie.wejscie+'. Tabele, w których zostało jego nazwisko albo ostatni bieg: '+w.usuniecie.slady.length+'. Zgody zegarka, które zostały u źródła: '+w.usuniecie.zetony+'.',
    'Suma ulicy została taka sama ('+km(w.ulicaPrzed)+' km), liczby pozostałych osób też. Po jeszcze jednym starcie serwera nic się nie zmieniło.','')
  if(w.roznice.length)linie.push('## Rozbieżności','','| Dzień | Kto | Moduł | Pole | Kartka | Moduł pokazuje |','| --- | --- | --- | --- | --- | --- |',...w.roznice.map(r=>'| '+[r.dzien,r.kto,r.modul,r.pole,r.kartka,r.modulPokazuje].join(' | ')+' |'),'')
  return linie.join('\n')
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const {mkdtempSync,rmSync,writeFileSync}=await import('node:fs'),{join}=await import('node:path'),{tmpdir}=await import('node:os')
  const Prawdziwy=Date
  let przesuniecie=0
  globalThis.Date=class Date extends Prawdziwy{
    constructor(...a){a.length?super(...a):super(Prawdziwy.now()+przesuniecie)}
    static now(){return Prawdziwy.now()+przesuniecie}
  }
  const katalog=mkdtempSync(join(tmpdir(),'biegamy-tydzien-')),i=process.argv.indexOf('--raport')
  try{
    const w=await tydzien({katalog,ustaw:ms=>{przesuniecie=ms-Prawdziwy.now()},pisz:t=>console.log(t)})
    if(i>0)writeFileSync(process.argv[i+1],raport(w))
    console.log('Porównań '+w.porownan+' · rozbieżności '+w.roznice.length)
    process.exitCode=w.roznice.length?1:0
  }finally{rmSync(katalog,{recursive:true,force:true,maxRetries:5,retryDelay:200})}
}
