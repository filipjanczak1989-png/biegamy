// Budowa Flagship Studio: pięć tygodni klubu z pięciuset klientami, przeżyte prawdziwymi poleceniami serwera przy własnym zegarze procesu.
//   node one/zywe/zbuduj-flagship.mjs <katalog>
// Opowieść jest inna niż w zbuduj.mjs, a mechanizm ten sam: serwer.mjs, konta próbne, dostawca testowy tylko w tym procesie.
import {closeSync,existsSync,fsyncSync,mkdirSync,openSync,renameSync,writeFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {basename,join,resolve} from 'node:path'

const Prawdziwy=Date
let przesuniecie=0
globalThis.Date=class Date extends Prawdziwy{
  constructor(...a){a.length?super(...a):super(Prawdziwy.now()+przesuniecie)}
  static now(){return Prawdziwy.now()+przesuniecie}
}
const ustaw=ms=>{if(ms>Date.now())przesuniecie=ms-Prawdziwy.now()}
const wykonaj=DatabaseSync.prototype.exec,znane=new WeakSet()
DatabaseSync.prototype.exec=function(sql){
  if(!znane.has(this)){znane.add(this);wykonaj.call(this,'PRAGMA synchronous=OFF; PRAGMA journal_mode=MEMORY')}
  return wykonaj.call(this,sql.replaceAll('synchronous=FULL','synchronous=OFF'))
}
const F=await import('./flagship-obsada.mjs'),{bazy,kontaOsob,otworz}=await import('./serwer.mjs'),{ruchy}=await import('./ruch.mjs'),{SYSTEM}=await import('../genesis/genesis.mjs'),{BIBLIOTEKA}=await import('../studio/scenariusze.mjs'),{dodaj,dzis,dzienTygodnia,chwila}=await import('./zycie.mjs'),{MIEJSCA}=await import('../studio/wieslaw.mjs')
// Niezgodne przypięcie kończy proces błędem, ale dopiero po całej budowie. Lepiej powiedzieć to od razu.
if(process.exitCode){console.error('Budowa zatrzymana przed startem: najpierw zgodność plików (node one/przypiecia.mjs).');process.exit(1)}
const katalog=resolve(process.argv[2]??''),plik=join(katalog,'stan.json'),DNI=Number(process.env.BM_FLAGSHIP_DNI)||35,KLIENCI=F.KLIENCI.slice(0,Number(process.env.BM_FLAGSHIP_OSOB)||500)
if(existsSync(plik))process.exit(0)
const przerwane=Object.values(bazy(katalog)).flatMap(p=>[p,p+'-wal',p+'-shm']).filter(p=>existsSync(p))
if(przerwane.length){const obok=join(katalog,'przerwane-'+new Date().toISOString().replace(/\D/g,'').slice(0,14));mkdirSync(obok);for(const p of przerwane)renameSync(p,join(obok,basename(p)))}
const OSOBY=[...F.PERSONEL,...KLIENCI],konta=kontaOsob(katalog,OSOBY),teraz=Prawdziwy.now()-60000,ostatni=dzis(teraz),poczatek=dodaj(ostatni,-DNI)
// Mały generator z ziarna. Dwie budowy tego samego dnia dają ten sam klub.
let ziarno=20261231
const los=()=>(ziarno=ziarno*48271%2147483647)/2147483647,z=l=>l[Math.floor(los()*l.length)],miedzy=(a,b)=>a+Math.floor(los()*(b-a+1)),g=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
let t0=performance.now()
const lap=co=>{console.log(co,Math.round(performance.now()-t0),'ms');t0=performance.now()}
przesuniecie=chwila(dodaj(poczatek,-1),'08:00')-Prawdziwy.now()
// Budowa zapisuje też ustawienia Wiesława w klubie. Czy go widać, decyduje dopiero uruchomienie.
const L=await otworz(katalog,konta,{budowa:true,wieslaw:true}),R=ruchy({adres:L.adres,wystaw:id=>L.testowy.wystaw('sub-'+id,{waznosc:3600000}),org:F.ORG,osoby:OSOBY}),{os,toz,proba,wyslij,nr}=R
try{
  // Ludzie i firma
  for(const {id,nazwa} of OSOBY){
    L.g.utworzKonto(SYSTEM,{id,nazwa});L.g.powiazKonto(SYSTEM,{konto:id,dostawca:'test',podmiot:'sub-'+id})
    L.g.powiazKonto(SYSTEM,{konto:id,dostawca:'biegamy',podmiot:konta.find(k=>k.konto===id).id})
  }
  L.g.utworzKonto(SYSTEM,{id:'operator',nazwa:'Operator'});L.g.powiazKonto(SYSTEM,{konto:'operator',dostawca:'test',podmiot:'sub-operator'});L.g.nadajRole(SYSTEM,{org:'platforma',konto:'operator',rola:'operator'})
  await toz(F.WLASCICIEL,{typ:'zaloz',id:F.ORG,nazwa:F.STUDIO,rodzaj:'studio',klucz:'org'})
  const operator=async(typ,q)=>{const s=(await toz('operator',{typ:'wejdz',org:'platforma',rola:'operator'})).sesja,r=(await wyslij('kontekst',{},s)).j.rewizja,w=await wyslij(typ,q,s,r);if(w.s!==200)throw Error(typ+' '+q.typ+' → '+w.s+' '+w.j?.opis);return w.j}
  // Pięciuset klientów i sto urządzeń mieści dopiero największy pakiet One. W ofercie klubowej to wariant Studio Smart.
  await operator('pakiet',{org:F.ORG,pakiet:'max',wersja:(await operator('platforma',{})).organizacje.find(o=>o.id===F.ORG).wersja})
  R.odNowa()
  const polecenie=q=>toz(F.WLASCICIEL,{typ:'polecenie',org:F.ORG,rola:'wlasciciel',q})
  for(const {id,role:[rola]} of OSOBY)if(rola!=='wlasciciel'){
    await polecenie({typ:'zapros',konto:id,rola,klucz:'z'+id});await toz(id,{typ:'odpowiedz',org:F.ORG,rola,tak:true,klucz:'o'+id})
  }
  R.odNowa();lap('ludzie')
  const W=(typ,q)=>os(F.WLASCICIEL,typ,q)
  // Administrator ma rolę w organizacji, a nie funkcję w klubie, więc grafiku i lokalizacji nie dostaje.
  for(const p of await W('personel'))if(F.PERSONEL.find(o=>o.id===p.konto)?.funkcja)await W('przypiszPersonel',{konto:p.konto,funkcja:F.PERSONEL.find(o=>o.id===p.konto).funkcja,lokalizacje:['a'],wersja:p.wersja})
  await W('lokalizacja',{id:'a',nazwa:'Flagship nad jeziorem',adres:'ul. Świetlikowa 1',wersja:1,otwarte:Array(7).fill([0,1440])})
  for(const [nazwa,pojemnosc] of F.SALE)await W('sala',{lokalizacja:'a',nazwa,pojemnosc})
  let o=await W('obiekt')
  const glowna=o.sale.find(s=>s.nazwa==='Sala główna')
  if(glowna)await W('sala',{id:glowna.id,wersja:glowna.wersja,lokalizacja:'a',nazwa:glowna.nazwa,pojemnosc:glowna.pojemnosc,zamknieta:true})
  const sala=n=>o.sale.find(s=>s.nazwa===n).id
  for(const [nazwa,rodzaj,ile,s] of F.MASZYNY)for(let i=1;i<=ile;i++)await W('stanowisko',{sala:sala(s),nazwa:nazwa+' '+i,rodzaj})
  for(const nazwa of F.SILA)await W('stanowisko',{sala:sala('Siła'),nazwa,rodzaj:'sila'})
  o=await W('obiekt')
  const st=o.stanowiska,urzadzenia=[],dodajUrz=async(rola,nazwa,model,stanowisko)=>{
    const {id}=await W('dodajUrzadzenie',{rola,nazwa,lokalizacja:'a',...(stanowisko?{stanowisko}:{})}),{kod}=await W('parujUrzadzenie',{id}),{zeton}=(await R.urz({paruj:kod})).j
    urzadzenia.push({id,rola,nazwa,model,stanowisko:stanowisko??null,zeton})
  }
  for(const s of st){const m=F.MASZYNY.find(m=>m[1]===s.rodzaj);await dodajUrz(m?.[4]??'sila',s.nazwa,s.rodzaj,s.id)}
  for(const n of F.EKRANY)await dodajUrz('ekran',n,null)
  for(const n of ['Recepcja główna','Recepcja przy szatni'])await dodajUrz('recepcja',n,null)
  await dodajUrz('czytnik','Czytnik przy wejściu',null);await dodajUrz('czujnik','Czujnik sali cardio','czujnik');await dodajUrz('world','BiegaMy World',null)
  const produkty=[]
  for(const [nazwa,p,c] of F.OFERTA){const {id}=await W('produkt',{nazwa,...p});await W('zapiszCennik',{produkt:id,wersja:0,...c});produkty.push(id)}
  await W('zapiszKod',{kod:'START20',nazwa:'Na dobry początek',procent:20,od:poczatek,do:dodaj(ostatni,60),limit:80,aktywny:true,wersja:0})
  const {id:firma}=await W('zapiszFirme',{nazwa:'Fabryka Światła',nip:'5260001246'})
  await W('limitOsob',{miejsce:'a',osob:180,zaproszen:2,wersja:0})
  await W('zapiszMarke',{kolor:'#e8561e',powitanie:'Dobrze, że jesteś!',haslo:'Siłownia, która zna Twój plan',wersja:0})
  await W('zapiszWitryne',{telefon:'22 000 00 00',email:'kontakt@flagship.example.test',strona:'https://flagship.example.test',opis:'Inteligentna siłownia nad Jeziorem Świetlik. Maszyny znają Twój plan, a Wiesław zna klub.',ekran:'Miło, że jesteś',gosc:'Weź strój i buty na zmianę. Recepcja pokaże Ci maszyny.',wersja:0})
  for(const [rodzaj,tresc] of [['regulamin','Szanujemy siebie i sprzęt. Po treningu wycieramy maszynę. Klub działa całą dobę, obsługa jest od 6:00 do 22:00.'],['umowa','Karnet odnawialny można wypowiedzieć z trzydziestodniowym wyprzedzeniem. To przykładowa treść laboratorium.'],['bezpieczenstwo','Na bieżni używaj klipsa bezpieczeństwa. Zatrzymuje ją wyłącznie przycisk na maszynie, nie aplikacja.']])await W('opublikujDokument',{rodzaj,tresc,od:poczatek,nr:0})
  for(const [i,s] of (await W('wyposazenie')).sprzet.entries())await W('zapiszKarteSprzetu',{id:s.id,wersja:0,producent:z(['Pracownia Jezioro','Zakłady Świt','Warsztat Las']),model:'LAB-'+(100+i),zakup:dodaj(poczatek,-miedzy(60,700)),cena:miedzy(8000,42000)*100,gwarancja:dodaj(poczatek,miedzy(-60,600)),metryStart:miedzy(100,3000)*1000,godzinyStart:miedzy(80,1800)})
  for(const [k] of F.TRENERZY)await W('zapiszStawke',{konto:k,zaZajecia:9000,zaGodzine:0,wersja:0})
  await os('max','ulozMape',{lokalizacja:'a'}).then(p=>p?.elementy&&os('max','zapiszMape',{lokalizacja:'a',szer:p.szer,wys:p.wys,elementy:p.elementy.map(({nazwa,...e})=>e.cel?e:{...e,nazwa}),wersja:0}))
  await operator('studioOs',{typ:'przydzielPakiet',org:F.ORG,pakiet:'studio-smart',wersja:0})
  await operator('studioOs',{typ:'zapiszAbonament',org:F.ORG,stan:'proba',etap:'dzialajace',od:poczatek,do:dodaj(ostatni,30),uwaga:'Klub pokazowy',wersja:0})
  lap('obiekt')
  await W('zapiszWieslawa',{...F.WIESLAW,miejsca:Object.keys(MIEJSCA),wersja:0})
  const zaj=[]
  for(const [d,godzina,nazwa,s,limit,prowadzacy,scenariusz] of F.ZAJECIA){
    const od=dodaj(poczatek,(d-dzienTygodnia(poczatek)+7)%7),w=await W('zaplanuj',{nazwa,godzina,miejsce:'a',limit,rodzaj:'grupowe',minuty:55,od,tygodnie:10,prowadzacy,scenariusz,sala:sala(s)})
    if(w)zaj.push({wzor:w.wzor,d,min:Number(godzina.slice(0,2))*60+Number(godzina.slice(3)),limit,nazwa})
  }
  // Grafik obsługi: recepcja na dwie zmiany.
  for(let t=0;t<7;t++)for(const [k,a,b] of [[t%5,'06:00','14:00'],[(t+1)%5,'14:00','22:00'],[(t+2)%5,'10:00','18:00']])await os('max','dodajZmiane',{konto:F.RECEPCJA[k][0],lokalizacja:'a',dzien:dodaj(poczatek,t),od:a,do:b,tygodnie:Math.min(12,Math.ceil(DNI/7)+1)})
  lap('grafik')
  // Klienci: produkt, zwyczajowa pora i dni. Część zaczyna później, część przestaje przychodzić.
  const wagi=F.OFERTA.map(p=>p[3]),suma=wagi.reduce((a,b)=>a+b),losuj=()=>{let x=los()*suma;return wagi.findIndex(w=>(x-=w)<0)}
  const kl=KLIENCI.map(({id},i)=>{const p=i?losuj():0,razy=F.OFERTA[p][4]*(.5+los());return {id,p,razy,od:i?Math.floor((DNI-2)*los()**1.7):0,do:i&&los()<.09?miedzy(8,DNI-6):DNI+1,pora:p===2?miedzy(390,760):los()<.3?miedzy(380,560):los()<.25?miedzy(620,900):miedzy(960,1230),wazny:'',trener:los()<.2?z(F.TRENERZY.slice(0,10))[0]:null}})
  kl[0].trener='lena'
  // Opiekun jest od początku, bo bez niego trener nie przypisze planu.
  for(const k of kl.filter(k=>k.trener))await os('max','przypiszOpiekuna',{konto:k.id,opiekun:k.trener})
  const {id:planOli}=await os('lena','zapiszPlanSily',F.PLAN_OLI),lustra=st.filter(s=>s.rodzaj==='lustro').map(s=>s.id),sesjeSily={start:0,koniec:0}
  // Kto ćwiczy siłę: Ola z planem od Leny i dwadzieścia osób, które mają trenera. Raz w tygodniu, przed lustrem.
  const silowi=kl.filter(k=>k!==kl[0]&&k.trener&&[0,1,5].includes(k.p)&&k.do>DNI).slice(0,24)
  const przypisz=async(k,plan,trener)=>{const id=nr();if(await os(trener,'przypiszPlanSily',{klucz:id,plan,konto:k.id})){k.plan='moj-'+id;if(k===kl[0]||los()<.5)await os(k.id,'pokazSileTrenerowi',{id,tak:true})}}
  const wejscia={},zdarzenia=[],zajeteDo=new Map(),zepsute=new Set(),zapisani=new Set()
  const wolne=(l,od,ile)=>{const w=l.filter(s=>!zepsute.has(s)&&(zajeteDo.get(s)??0)<od);if(!w.length)return null;const s=z(w);zajeteDo.set(s,od+ile*60000);return s},o_=(dzien,min,fn)=>zdarzenia.push([chwila(dzien,g(Math.max(1,Math.min(1435,min)))),fn])
  const cardio=urzadzenia.filter(u=>u.stanowisko&&['bieznia','rower','orbitrek','wioslarz'].includes(u.model)).map(u=>u.stanowisko)
  const REC=['rita','magda','jacek','klara','alan'],rec=()=>z(REC)
  // Cały trening siłowy tymi samymi krokami, którymi prowadzi lustro. Godzina każdego kroku wynika z planu.
  async function silowy(k){
    const s=wolne(lustra,Date.now(),50)
    if(!s||!await os(k.id,'zacznijSesjeSily',{klucz:nr(),stanowisko:s,plan:k.plan}))return
    sesjeSily.start++
    const krok=q=>os(k.id,'krokSesjiSily',{krok:q}),potem=(sek,fn)=>zdarzenia.push([Date.now()+sek*1000,fn]),serii=los()<.12?miedzy(2,6):99
    const start=async()=>{const w=await krok({co:'gotowe'});if(w)potem(5+(w.cel.sekundy??w.cel.powt*3)+2,()=>po(w))}
    const po=async w=>{
      if(w.cel.sekundy===null&&!await krok({co:'koniecSerii'}))return
      // Tydzień po tygodniu przybywa sił: zapas rośnie, aż plan zaproponuje więcej.
      const slabo=los()<.12,r=await krok({co:'zapisz',...(w.cel.sekundy===null?{powt:Math.max(1,w.cel.powt-(slabo?miedzy(1,2):0))}:{sekundy:w.cel.sekundy}),kg:w.cel.kg,rir:slabo?0:Math.min(5,Math.max(1,(w.cel.rir??2)+miedzy(0,2)))})
      if(!r)return
      if(r.etap==='podsumowanie'){sesjeSily.koniec++;potem(20,()=>krok({co:'potwierdz'}))}
      else if(r.seria>serii){await krok({co:'zakoncz'});potem(15,()=>krok({co:'potwierdz'}))}
      else potem(Math.ceil((r.zostaloMs??0)/1000)+6,start)
    }
    potem(25,start)
  }
  // Przed treningiem osoba patrzy na propozycję i sama ją przyjmuje. Ostatnia propozycja Oli czeka na jej decyzję.
  async function przyjmij(k){
    for(const p of (await os(k.id,'mojaSila'))?.plany.find(p=>p.wybor===k.plan)?.propozycje??[])if(p.co!=='powtorz')await os(k.id,'przyjmijCiezar',{cwiczenie:p.nazwa,kg:p.kg})
  }
  async function sprzedaj(k,p){
    const dlug=los()<.05,q={klucz:nr(),konto:k.id,produkt:produkty[p],...(dlug?{}:{metoda:z(['karta','karta','online','gotowka','przelew'])}),...(los()<.12?{kod:'START20'}:{}),...(p===4&&firma?{firma}:{}),...(F.OFERTA[p][2].odnawialny&&los()<.75?{odnawialna:true}:{})}
    const w=await os(rec(),'sprzedaz',q)
    if(w&&dlug&&los()<.5)o_(dodaj(dzis(Date.now()),miedzy(2,9)),miedzy(600,1200),()=>os(rec(),'wplata',{klucz:nr(),dotyczy:w.naleznosc,kwota:w.doZaplaty,metoda:'karta'}))
    if(w)k.wazny=q.odnawialna?'9999-12-31':dodaj(dzis(Date.now()),F.OFERTA[p][1].dni-1)
    return w
  }
  // Karnet, który się skończył, część osób kupuje od nowa przy recepcji. Reszta odchodzi i to widać w analizach.
  const maKarnet=async k=>k.wazny>=dzis(Date.now())||!k.odszedl&&(los()<.6?!!await sprzedaj(k,k.p):!(k.odszedl=true))
  async function wejdz(k,min,dzien,dlugo=false){
    if(!await maKarnet(k))return false
    const p=await os(rec(),'odprawa',{miejsce:'a',konto:k.id})
    if(!p?.wolne)return false
    if(!await os('rita','wpusc',{odprawa:p.odprawa}))return false
    if(dlugo||los()<.7)o_(dzien,min+miedzy(dlugo?62:40,105),()=>os('rita','odnotujWyjscie',{konto:k.id,miejsce:'a'}))
    return true
  }
  const LEADY=['Ada','Bruno','Celia','Darek','Eliza','Fryderyk','Gosia','Henryk','Irena','Julek','Kornel','Liwia','Mikołaj','Nadia','Olgierd','Patrycja','Radek','Sonia','Teresa','Wojtek']
  for(let n=0;n<=DNI;n++){
    const d=dodaj(poczatek,n),dt=dzienTygodnia(d),zajete=new Set()
    for(const k of kl)if(k.od===n)o_(d,miedzy(361,375)-1,()=>sprzedaj(k,k.p))
    for(const [i,k] of [kl[0],...silowi].entries()){
      if(k.od+1===n)o_(d,miedzy(620,680),()=>przypisz(k,i?z(['przed-lustrem','sila-biegacza']):planOli,i?k.trener:'lena'))
      if(k.od+1<n&&n<=DNI&&(i?dt===i%5:[0,3].includes(dt))&&los()<(i?.8:2)){
        zajete.add(k.id);const min=i?miedzy(600,1240):1100
        o_(d,min,async()=>{if(k.plan&&await wejdz(k,min,d,true)){if(n%7<4)await przyjmij(k);await silowy(k)}})
      }
    }
    // Zajęcia: zapis rano, obecność przed startem. Nie każdy przychodzi.
    for(const x of zaj.filter(x=>x.d===dt)){
      const l=kl.filter(k=>k.od<n&&n<k.do&&!zajete.has(k.id)&&[0,1,3,5].includes(k.p)&&(k.p!==3||dt>4)&&Math.abs(k.pora-x.min)<200).sort(()=>los()-.5).slice(0,Math.round(x.limit*(.45+.5*los())))
      for(const k of l){zajete.add(k.id);o_(d,Math.max(362,x.min-miedzy(120,300)),async()=>{if(await maKarnet(k)&&await os('rita','rezerwujDla',{zajecia:x.wzor+'-'+d,konto:k.id,cykl:0}))zapisani.add(x.wzor+d+k.id)});if(los()<.9)o_(d,x.min-miedzy(2,12),()=>zapisani.has(x.wzor+d+k.id)&&os('rita','obecnosc',{zajecia:x.wzor+'-'+d,konto:k.id}))}
    }
    for(const k of kl)if(k.od<=n&&n<k.do&&!zajete.has(k.id)&&(k.p!==3||dt>4)&&los()<k.razy/(k.p===3?2:7)*(dt>4&&k.p!==3?.6:1.1)){
      const min=Math.min(k.p===2?830:1290,Math.max(365,k.pora+miedzy(-45,45)))
      // Czterdzieści na sto wejść ma trening prowadzony na maszynie. Z nich bierze się przebieg i popularność stanowisk.
      o_(d,min,async()=>{
        if(!await wejdz(k,min,d)||los()>.4)return
        // Trening dostaje tylko wolna i sprawna maszyna. Losowanie z całej sali dawało konflikty 409.
        const dl=miedzy(18,42),s=wolne(cardio,Date.now(),dl+4)
        if(!s)return
        const u=urzadzenia.find(u=>u.stanowisko===s)
        const id=nr(),scenariusz=u.model==='bieznia'?z(['spokojny-bieg','minutowki','progi']):'rower-start',krokow=BIBLIOTEKA.find(s=>s.id===scenariusz).kroki.length-(los()<.2?1:0),r=await os('rita','przydzielTrening',{klucz:id,stanowisko:u.stanowisko,konto:k.id,scenariusz})
        if(!r)return
        o_(d,min+2,()=>R.zdarzenie(u,'start',{trening:id}));o_(d,min+2+dl,()=>R.zdarzenie(u,'wykonanie',{trening:id,krokow,sekundy:dl*60,metry:Math.round(dl*(u.model==='rower'?430:155)*(.85+.3*los()))}))
      })
    }
    if(n%2===0&&n<DNI)o_(d,miedzy(600,1100),async()=>{
      const imie=LEADY[n/2%LEADY.length],id=nr(),r=await os(rec(),'zapiszLead',{klucz:id,nazwa:imie+' '+String.fromCharCode(65+n%20)+'.',kontakt:'zmyślony kontakt '+n,zrodlo:z(['telefon','strona','recepcja','polecenie','wydarzenie']),zgodaKontakt:true,zgodaOferty:los()<.6,nastepny:dodaj(d,2)})
      if(!r)return
      const e=miedzy(0,4);let w=1
      for(const etap of ['rozmowa','umowiony','proba','oferta'].slice(0,e)){const x=await os('max','etapLeada',{id,wersja:w,etap,...(etap==='umowiony'?{proba:dodaj(d,3)}:{})});if(!x)break;w++}
      if(e===4&&los()<.6||n<6)await os('max','etapLeada',{id,wersja:w,etap:'klient',konto:z(kl.filter(k=>k.od<=n)).id})
    })
    if([6,14,22,30].includes(n))o_(d,miedzy(700,1000),async()=>{
      const s=z(st.filter(s=>s.rodzaj!=='lustro'&&(zajeteDo.get(s.id)??0)<Date.now())),id=nr(),wylacza=los()<.5
      if(!await os('rita','zglos',{klucz:id,opis:z(['Skrzypi przy obciążeniu','Ekran przygasa','Luz na pedale','Pas schodzi na bok']),stanowisko:s.id,pilnosc:'zwykla',wylacza}))return
      if(wylacza)zepsute.add(s.id)
      if(n===30){await os('max','przydzielNaprawe',{zgloszenie:id,technik:'sewer',termin:dodaj(d,DNI>30?7:1)});return}
      await os('max','przydzielNaprawe',{zgloszenie:id,technik:'sewer'});await os('sewer','zgloszenie',{id,wersja:1,stan:'przyjete'});await os('sewer','zgloszenie',{id,wersja:2,stan:'zamkniete',wynik:'Wyregulowano i sprawdzono'})
      await os('max','dopuscSprzet',{zgloszenie:id,uwaga:'Sprawdzone pod obciążeniem'});const e=(await os('max','wyposazenie')).sprzet.find(w=>w.stanowisko===s.id);zepsute.delete(s.id);if(e)await os('max','kosztSprzetu',{id:e.id,kwota:miedzy(12,90)*1000,opis:'Części i robocizna',zgloszenie:id})
    })
  }
  // Odnowienia nalicza manager, raz dziennie. Umowy, które doszły do końca okresu, dostają kolejny karnet.
  for(let n=1;n<=DNI;n++)o_(dodaj(poczatek,n),358,async()=>{await os('max','naliczOdnowienia');for(const x of (await os('max','rozrachunki'))?.zalegle??[])if(x.konto&&x.ostatni===dodaj(poczatek,n)&&los()<.88){const w=(await os('max','rozrachunki',{konto:x.konto}))?.wpisy.find(w=>w.rodzaj==='naleznosc'&&w.dzien===x.ostatni);if(w)await os('max','wplata',{klucz:nr(),dotyczy:w.nr,kwota:w.kwota,metoda:'online'})}for(const k of kl)if(k.sprzedany&&!k.sprzedany.odnawialna&&F.OFERTA[k.p][1].dni<=30&&k.do>n&&dodaj(k.sprzedany.dzien,30)===dodaj(poczatek,n)&&los()<.85)await sprzedaj(k,k.p)})
  let i=0,ile=0,dzienTeraz=''
  zdarzenia.sort((a,b)=>a[0]-b[0])
  for(;i<zdarzenia.length;i++){
    const [kiedy,fn]=zdarzenia[i]
    if(kiedy>teraz)break
    const ilu=zdarzenia.length;ustaw(kiedy);await fn();ile++
    for(const n of zdarzenia.splice(ilu)){let a=i+1,b=zdarzenia.length;while(a<b){const c=a+b>>1;if(zdarzenia[c][0]<=n[0])a=c+1;else b=c}zdarzenia.splice(a,0,n)}
    const d=dzis(kiedy);if(d!==dzienTeraz){dzienTeraz=d;if(process.env.BM_ZYWE_POKAZ)lap(d)}
  }
  lap('życie, wydarzeń '+ile+', treningów siłowych '+sesjeSily.start+' (całych '+sesjeSily.koniec+')')
  ustaw(teraz)
  // Dzień dzisiejszy: opiekunowie, ankieta, wydarzenie, Ola z planem i zgodą, rezerwacje na jutro.
  const jutro=dodaj(ostatni,1)
  await os('borys','przypiszPlanSily',{klucz:nr(),plan:'obwod-grupowy',zajecia:zaj.find(x=>x.nazwa==='Siła dla biegaczy').wzor})
  const ankieta=nr();await W('zapiszAnkiete',{klucz:ankieta,pytanie:'Jak bardzo polecisz nas znajomym?',do:dodaj(ostatni,20)})
  for(const k of kl.filter(k=>k.do>DNI).slice(0,24))await os(k.id,'odpowiedzAnkieta',{id:ankieta,ocena:miedzy(6,10)})
  await os('max','zapiszWydarzenie',{klucz:nr(),nazwa:'Wieczór nad Jeziorem Świetlik',opis:'Wspólny bieg na dwunastu bieżniach i herbata.',lokalizacja:'a',dzien:dodaj(ostatni,9),godzina:'18:00',miejsc:40})
  await proba('g001','wlasnyTrening',{id:null,wersja:0,data:ostatni,typ:'Interwały',metry:8000})
  await os('g001','mojeWybory',{wita:true});await os('g001','akceptujDokument',{rodzaj:'regulamin',nr:1})
  const wazni=[];for(const k of kl.slice(1)){if(wazni.length>13)break;if(k.do>DNI&&[0,1,5].includes(k.p)&&(await os('max','kartoteka',{konto:k.id}))?.karnety?.some(q=>q.do>=jutro))wazni.push(k)}
  // O tym, co jutro działa i jest wolne, wie produkt: maszyna po naprawie czeka na dopuszczenie, choć nikt jej nie zgłosił jako wyłączonej.
  const jutrzejsze=(await os('max','stanowiskaDnia',{dzien:jutro})).filter(s=>!s.niedostepne&&st.slice(0,22).some(x=>x.id===s.id))
  for(const [i,k] of wazni.entries()){
    const od=960+15*(i%8),wolna=jutrzejsze.findIndex(s=>!s.zajete.some(x=>x.od<od+45&&x.do>od))
    if(wolna>=0)await os(k.id,'zarezerwujStanowisko',{klucz:nr(),stanowisko:jutrzejsze.splice(wolna,1)[0].id,dzien:jutro,od:g(od),minuty:45})
  }
  for(const [k,l] of R.odmowy)console.log(l.length+'× '+k+(process.env.BM_ZYWE_POKAZ?'\n   '+l.slice(0,3).join('\n   '):''))
  lap('dziś')
  writeFileSync(join(katalog,'urzadzenia.json'),JSON.stringify(urzadzenia),{mode:0o600})
}finally{await L.zamknij()}
for(const p of Object.values(bazy(katalog))){const f=openSync(p,'r+');fsyncSync(f);closeSync(f)}
writeFileSync(plik,JSON.stringify({wersja:1,flagship:true,poczatek,budowa:ostatni,do:teraz,ulica:null})+'\n')
