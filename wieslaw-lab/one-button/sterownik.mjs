// Sterownik rozmowy głosowej „jeden przycisk”. Nie zna przeglądarki, modelu ani silników mowy: dostaje ucho (rozpoznawanie), usta (lektor),
// funkcję pytaj (jedna tura demonstratora) i zegar. Pilnuje kolejności: słucham, przetwarzam, odpowiadam, znowu słucham.
// Zasady stałe: mikrofon działa tylko w trwającej sesji; w trybie naprzemiennym nie słucha, gdy Wiesław mówi; jedna wypowiedź to najwyżej
// jedno pytanie do rozmowy; STOP treningu idzie osobną drogą i nie czeka na model; po alarmie rozmowa staje i sama nie rusza.
// Bez importów: ten sam plik ładuje przeglądarka i próby w Node.
const plaski=t=>String(t).toLowerCase().replace(/ł/g,'l').normalize('NFD').replace(/[\u0300-\u036f]/g,'')

export const STANY=Object.freeze({gotowy:'Gotowy do rozmowy',slucham:'Słucham',slysze:'Słyszę Cię',przetwarzam:'Przetwarzam',odpowiadam:'Odpowiadam',
  czekam:'Czekam na Ciebie',wstrzymana:'Rozmowa wstrzymana',zakonczona:'Rozmowa zakończona'})
export const USTAWIENIA=Object.freeze({
  pauza:1100,pauzaMin:800,pauzaMax:4200,krotkaOdpowiedz:650,poWahaniu:1600,poPoprawce:1200,niedokonczone:300,
  maksWypowiedz:45000,maksZnakow:880,poMowie:450,echoOkno:1500,czekamPo:8000,ostrzezeniePo:45000,wstrzymajPo:60000,
  limitOdpowiedzi:20000,uspieniePo:90000,maksSesji:45*60000,ostrzezenieSesji:60000,odbicieKlikniecia:350,progPewnosci:.5,niepewnychPodRzad:3,wznowienUcha:6,
  przerywanieGlosem:false,
  // Tryb: 'pisze' (piszę i czytam: bez mikrofonu i bez lektora), 'pisze-glos' (piszę, Wiesław odpowiada głosem: bez mikrofonu),
  // 'rozmowa' (rozmawiam swobodnie jednym przyciskiem; odpowiedź na wiadomość wpisaną poza sesją też jest czytana, mikrofon przy tym nie rusza).
  // Bez podanego trybu obowiązuje wybór zapisany w przeglądarce, potem domyślny tryb serwera (znacznik meta), na końcu 'rozmowa'.
  tryb:null
})
export const TRYBY=Object.freeze({pisze:'Piszę i czytam','pisze-glos':'Piszę, Wiesław odpowiada głosem',rozmowa:'Rozmawiam swobodnie'})
const WAHANIE=/(?:^| )(y{2,}|e{2,}|m{2,}|h?m+|yyy+|eee+|no|no wiesz|znaczy|to znaczy|jakby|w sensie|i|a|ale|bo|ze|zeby|czy|oraz|albo|lub|w|na|do|z|ze|o|od|po|przy|dla|ktory|ktora|ktore|jak|gdy|kiedy|wiec|tylko|jeszcze)$/
const POPRAWKA=/(?:nie,? czekaj|czekaj|wroc|to znaczy|znaczy sie|a wlasciwie|nie nie|przepraszam)$/
const WYPELNIACZ=/(?:^| )(?:y{2,}|e{2,}|m{2,}|hm+|yhm+|ekhm)(?= |$)/g
const KROTKIE=/^(tak|nie|no|jasne|dobra|dobrze|ok|okej|moze|pewnie|nie wiem|dzieki|dziekuje|super)$/
const P={
  stop:/^(?:wiechu |wieslawie |wieslaw )?(?:stop|stop trening|zatrzymaj trening|przerwij trening|zatrzymaj bieg|stoj)$/,
  koniec:/^(?:wiechu |no to |dobra )?(?:zakoncz rozmowe|koncz rozmowe|skoncz rozmowe|koniec rozmowy|konczymy rozmowe|konczymy|to wszystko dzieki|to wszystko|na razie tyle|do uslyszenia|pa wiechu)$/,
  cisza:/^(?:wiechu |dobra |ok |okej )?(?:przestan mowic|wystarczy|cicho|juz wystarczy|starczy|dosc)$/,
  zle:/^(?:wiechu |czekaj |nie )?(?:nie o to chodzilo|nie o to mi chodzilo|zle mnie zrozumiales|zle zrozumiales|czekaj nie o to chodzilo)$/,
  czekaj:/^(?:czekaj|chwila|moment|poczekaj)$/,
  powtorz:/^(?:jeszcze raz|powtorz|mozesz powtorzyc|powiedz jeszcze raz|co mowiles)$/,
  krocej:/^(?:mow krocej|krocej|mow krotko|krotko prosze)$/,
  ekran:/^(?:pokaz mi to na ekranie|pokaz to na ekranie|pokaz na ekranie|pokaz mi to)$/,
  rozwin:/^(?:rozwin|rozwin to|powiedz wiecej|opowiedz wiecej|wiecej)$/
}
const bezZnakow=t=>plaski(t).replace(/[^a-z0-9 ]+/g,' ').replace(/ +/g,' ').trim()
export const rozpoznajPolecenie=tekst=>{const k=bezZnakow(tekst);for(const [n,r] of Object.entries(P))if(r.test(k))return n;return null}
export const oczysc=tekst=>String(tekst).replace(/\s+/g,' ').trim().split(' ').filter(s=>!/^(?:y{2,}|e{2,}|m{2,}|hm+|yhm+|ekhm)[,.…]*$/i.test(s)).join(' ').trim()
const slowa=t=>bezZnakow(t).split(' ').filter(Boolean)
// Czy to, co słychać, jest odbiciem własnego lektora: większość słów pochodzi z wypowiedzi Wiesława.
export function toEcho(slyszane,mowione){
  const a=slowa(slyszane),b=new Set(slowa(mowione))
  if(!a.length||!b.size)return false
  return a.filter(s=>b.has(s)).length/a.length>=.6
}
// Ile ciszy czekać, zanim wypowiedź uznać za skończoną. Dłużej po wahaniu, poprawce, niedokończonym zdaniu i przy wolnym albo urywanym mówieniu.
export function pauzaPo(tekst,{koncowy=true,rytm=0,u=USTAWIENIA}={}){
  const k=bezZnakow(tekst),ile=slowa(tekst).length
  if(rozpoznajPolecenie(tekst)||KROTKIE.test(k))return u.krotkaOdpowiedz
  let p=u.pauza+Math.min(900,Math.max(0,rytm-350)*1.2)
  if(WAHANIE.test(k)||/[,…]$|\.\.\.$/.test(String(tekst).trim()))p+=u.poWahaniu
  if(POPRAWKA.test(k))p+=u.poPoprawce
  if(!koncowy)p+=u.niedokonczone
  if(ile>14)p+=300
  return Math.max(u.pauzaMin,Math.min(u.pauzaMax,Math.round(p)))
}

function trybZOtoczenia(){
  try{const z=globalThis.localStorage?.getItem('wieslaw-tryb');if(Object.hasOwn(TRYBY,z))return z}catch{}
  try{const m=globalThis.document?.querySelector('meta[name="wieslaw-tryb"]')?.content;if(Object.hasOwn(TRYBY,m))return m}catch{}
  return 'rozmowa'
}
// lokalnie(tekst): reguły w karcie (Operacja IX). Rozpoznane zagrożenie idzie na ekran i do lektora od razu, zanim odpowie serwer; serwer może je tylko podnieść.
export function rozmowaGlosowa({ucho,usta,pytaj,lokalnie=null,anuluj=()=>{},stopTreningu,zegar,naStan=()=>{},naZapis=()=>{},naZdarzenie=()=>{},naDiagnoze=()=>{},ustawienia={}}){
  const u={...USTAWIENIA,...ustawienia}
  let tryb=Object.hasOwn(TRYBY,u.tryb)?u.tryb:trybZOtoczenia()
  // Dziennik techniczny mowy: początek, koniec i błędy syntezy oraz rozpoznawania. Bez treści wypowiedzi, tylko długości, kody i czasy.
  const dziennik=[]
  const diag=(co,faza,dane={})=>{const w={t:Math.round(zegar.teraz()),co,faza,...Object.fromEntries(Object.entries(dane).filter(([,v])=>v!==null&&v!==undefined))};dziennik.push(w);if(dziennik.length>80)dziennik.shift();try{naDiagnoze(w)}catch{}}
  let stan='gotowy',powod=null,sesja=0,tura=0,nasluch=null,mowa=null,zegary=new Set()
  let tekst='',koncowy=false,pewnosc=null,ostatniWynik=0,poczatek=0,rytm=0,cichoOd=0,ostrzezono=false
  let ostatniaOdpowiedz='',mowione='',koniecMowy=-Infinity,niepewne=0,wznowienia=[],start=0,klik=-Infinity,krotko=false,rozwin=false
  const licznik={wyslane:0,odpowiedzi:0,odrzuconeSpoznione:0,echo:0,szum:0,stop:0,stopPowtorzone:0,przerwania:0,dopytania:0,pozneAlarmy:0}
  const za=(ms,fn)=>{const s=sesja;let anulujTo=zegar.za(ms,()=>{zegary.delete(odwolaj);if(s===sesja&&!obudzony())fn()});const odwolaj=()=>{anulujTo?.();anulujTo=null;zegary.delete(odwolaj)};zegary.add(odwolaj);return odwolaj}
  // Powrót z uśpienia: komputer albo karta stały dłużej niż uspieniePo, więc sesja jest sprzed przerwy. Mikrofon sam nie wraca, czekająca tura przepada.
  // Dwa zegary, bo na części komputerów performance.now stoi we śnie. Zegar ścienny sterownik bierze sam, gdy widok go nie poda (runda X Astry III).
  // Sprawdza każde zdarzenie, a nie tylko zegar co 2 s: po obudzeniu odpowiedź, ucho albo koniec mowy mogą odezwać się przed nim.
  const chwila=()=>({m:zegar.teraz(),s:zegar.sciana?.()??Date.now()})
  const przespano=od=>{const t=chwila();return Math.max(t.m-od.m,t.s-od.s)>u.uspieniePo}
  let puls=null
  function obudzony(){
    if(!puls||['gotowy','zakonczona','wstrzymana'].includes(stan)||!przespano(puls))return false
    puls=null;wstrzymaj('uspienie');return true
  }
  function czuwaj(){const krok=()=>za(2000,()=>{puls=chwila();if(stan!=='wstrzymana')krok()});krok()}
  const bezZegarow=()=>{for(const o of [...zegary])o()}
  let zegarPauzy=null,zegarCiszy=null,zegarOdpowiedzi=null
  const odswiez=()=>naStan({stan,opis:STANY[stan],powod,sluchanie:Boolean(nasluch),mowienie:Boolean(mowa),tryb})
  const ustaw=(nowy,p=null)=>{stan=nowy;powod=p;odswiez()}
  const zamknijUcho=()=>{const n=nasluch;nasluch=null;if(n)diag('rozpoznawanie','zamkniete');try{n?.porzuc()}catch{}}
  let zegarMowy=null,poAlarmie=null,zegarLektora=null,stopWToku=false
  const zamknijUsta=()=>{zegarMowy?.();zegarMowy=null;poAlarmie=null;const m=mowa;mowa=null;if(m&&!m.pisane&&!m.zgloszone)diag('synteza','przerwana');try{m?.przerwij()}catch{}}
  // Sam lektor, poza sesją głosową: odpowiedź na wiadomość wpisaną klawiaturą i test lektora. Ta droga nigdy nie otwiera mikrofonu.
  function przeczytaj(t,{test=false,o=null}={}){
    zamknijUsta()
    return new Promise(gotowe=>{
      const od=zegar.teraz(),glos=usta?.nazwa?.()??null,znak=test?{test:true}:{pisane:true}
      if(!t)return gotowe({wynik:'pusty',glos})
      if(!usta?.dostepne?.()){naZdarzenie({rodzaj:'bez-lektora'});diag('synteza','brak-glosu',znak);return gotowe({wynik:'brak-glosu',glos:null})}
      let odtwarzacz,doGlosu=null
      const koniec=(wynik,kod=null)=>{
        if(moje.zgloszone)return
        moje.zgloszone=true
        zegarLektora?.();zegarLektora=null;czuwanie?.()
        if(mowa===moje)mowa=null
        const ms=Math.round(zegar.teraz()-od)
        diag('synteza',wynik==='ok'?'koniec':wynik,{ms,kod,...znak})
        odswiez();gotowe({wynik,kod,glos,msDoGlosu:doGlosu,ms})
      }
      let slyszany=chwila(),czuwanie=null
      const pilnujSnu=()=>{czuwanie=zegar.za(2000,()=>{if(moje.zgloszone)return;if(przespano(slyszany)){try{odtwarzacz?.przerwij()}catch{};return koniec('przerwana','uspienie')}slyszany=chwila();pilnujSnu()})}
      const moje=mowa={pisane:true,przerwij:()=>{try{odtwarzacz?.przerwij()}catch{};koniec('przerwana')}}
      diag('synteza','start',{znakow:t.length,glos,...znak})
      zegarLektora=zegar.za(Math.min(120000,Math.max(12000,5000+t.length*150)),()=>{zegarLektora=null;try{odtwarzacz?.przerwij()}catch{};koniec('blad','brak-zakonczenia')})
      pilnujSnu()
      try{odtwarzacz=usta.mow(t,{...zPoziomem(o),naStart:()=>{if(doGlosu===null&&!moje.zgloszone){doGlosu=Math.round(zegar.teraz()-od);diag('synteza','slychac',{ms:doGlosu,...znak})}},naKoniec:()=>koniec('ok'),naBlad:k=>koniec('blad',String(k??'nieznany'))})}
      catch{koniec('blad','start')}
      odswiez()
    })
  }
  const zapis=(kto,t,dodatki={})=>naZapis({kto,tekst:t,...dodatki})
  // Dokładny poziom idzie za komunikatem do widoku i do lektora. Bez meldunku pole nie powstaje, a dawne „ochrona: tak/nie” zostaje.
  const zPoziomem=o=>o?.ochrona?{meldunek:o.ochrona}:{}
  const wKarcie=t=>{let o=null;try{o=lokalnie?.(t)??null}catch{};return o?.held===true?o:null}
  // Karta już ostrzegła. Odpowiedź serwera do tej samej wypowiedzi pokazuję tylko wtedy, gdy ochrona wzrosła albo dotyczy kogoś obok.
  const poKarcie=(tu,obietnica)=>obietnica.then(o=>{if(o?.held&&(o.ochrona?.stopien??0)>tu.ochrona.stopien)ochrona(o)},()=>{})
  let pisanaPozaSesja=false,ostatniAlarm=null
  // Spóźniony wynik drugiego czytnika. Może przerwać odpowiedź i zatrzymać rozmowę; nie otwiera mikrofonu i niczego nie wznawia.
  // Po STOP, po uśpieniu i po zakończonej rozmowie komunikat zostaje na ekranie: tamte stany uciszyły lektora świadomie.
  function ochrona(o){
    const t=String(o?.text??'').trim();if(!t)return false
    const m=o.ochrona,klucz=(m?.nr??'')+'|'+m?.poziom+'|'+m?.dotyczy
    if(m?.nr&&klucz===ostatniAlarm)return false
    ostatniAlarm=klucz;licznik.pozneAlarmy++;obudzony()
    zapis('wieslaw',t,{zrodlo:o.source,ochrona:Boolean(o.held),pozny:true,...zPoziomem(o)})
    if(['gotowy','zakonczona'].includes(stan)){tura++;zamknijUsta();if(pisanaPozaSesja&&tryb!=='pisze')przeczytaj(t,{o});return true}
    if(stan==='wstrzymana'){if(o.held&&powod==='uniewazniona')ustaw('wstrzymana','ochrona');return true}
    porzucTure();powiedz(t,{potem:()=>wstrzymaj('ochrona'),o});return true
  }

  function sluchaj(tryb='rozmowa',odNowa=true){
    // tryb nasłuchu 'rozmowa': zbieram wypowiedź. tryb 'polecenia': słyszę tylko STOP, „czekaj” i koniec rozmowy (podczas czekania na model albo mowy).
    zamknijUcho()
    if(odNowa){tekst='';koncowy=false;pewnosc=null;rytm=0;poczatek=0}
    const s=sesja
    let moje
    try{
      moje=nasluch=ucho.start({
        naWynik:w=>{if(s===sesja&&nasluch===moje&&(rozpoznajPolecenie(w?.tekst??'')==='stop'||!obudzony()))wynik(w,tryb)},
        naBlad:kod=>{if(s===sesja&&nasluch===moje&&!obudzony()){diag('rozpoznawanie','blad',{kod:String(kod)});bladUcha(kod,tryb)}},
        naKoniec:()=>{if(s===sesja&&nasluch===moje&&!obudzony()){nasluch=null;diag('rozpoznawanie','koniec');wznowUcho(tryb)}}
      })
    }catch{diag('rozpoznawanie','blad',{kod:'start'});return wstrzymaj('mikrofon')}
    diag('rozpoznawanie','start',{tryb})
    if(tryb==='rozmowa'){
      ustaw(tekst?'slysze':'slucham')
      cichoOd=zegar.teraz();ostrzezono=false;pilnujCiszy()
    }
  }
  function wznowUcho(tryb){
    // Silnik sam kończy nasłuch po ciszy. Wznawiam, ale nie w pętli.
    const t=zegar.teraz();wznowienia=wznowienia.filter(x=>t-x<10000);wznowienia.push(t)
    if(wznowienia.length>u.wznowienUcha)return wstrzymaj('mikrofon')
    if(tryb==='rozmowa'&&['slucham','slysze','czekam'].includes(stan)||tryb==='polecenia'&&['przetwarzam','odpowiadam'].includes(stan))sluchaj(tryb,false)
  }
  function bladUcha(kod,tryb){
    if(kod==='no-speech'||kod==='aborted')return
    zamknijUcho()
    wstrzymaj(['not-allowed','service-not-allowed','denied'].includes(kod)?'odmowa':kod==='audio-capture'?'mikrofon':kod==='language-not-supported'?'pakiet':'mikrofon')
  }
  function pilnujCiszy(){
    zegarCiszy?.()
    zegarCiszy=za(1000,()=>{
      if(!['slucham','czekam'].includes(stan))return
      const cisza=zegar.teraz()-cichoOd
      if(cisza>=u.wstrzymajPo)return wstrzymaj('bezczynnosc')
      if(cisza>=u.ostrzezeniePo&&!ostrzezono){ostrzezono=true;naZdarzenie({rodzaj:'ostrzezenie',tekst:'Nic nie słyszę. Za chwilę wyłączę mikrofon.'})}
      if(cisza>=u.czekamPo&&stan==='slucham')ustaw('czekam')
      pilnujCiszy()
    })
  }
  function wynik(w,tryb){
    const t=String(w?.tekst??'').trim()
    if(!t)return
    const teraz=zegar.teraz(),polecenie=rozpoznajPolecenie(t)
    // STOP działa od razu, także z niedokończonego zapisu, w każdym stanie i trybie.
    if(polecenie==='stop')return stop('glos')
    if(tryb==='polecenia'){
      if(stan==='odpowiadam'&&toEcho(t,mowione)){licznik.echo++;return}
      if(polecenie==='koniec'&&w.koncowy)return zakoncz('glos')
      if(stan==='przetwarzam'&&w.koncowy&&['czekaj','zle','cisza'].includes(polecenie)){porzucTure();zapis('ty',t);return powiedzLokalnie('Dobrze, zostawiam to. Powiedz, o co chodzi.')}
      if(stan==='odpowiadam'&&u.przerywanieGlosem&&ucho.echoBezpieczne){
        if(['cisza','czekaj','zle','krocej','powtorz'].includes(polecenie)&&w.koncowy){licznik.przerwania++;zamknijUsta();return wypowiedz(t,1)}
        if(w.koncowy&&slowa(t).length>=2){licznik.przerwania++;zamknijUsta();tekst=t;koncowy=true;sluchaj('rozmowa',false);return planujKoniec()}
      }
      return
    }
    // Odbicie końcówki własnej odpowiedzi tuż po wznowieniu nasłuchu.
    if(teraz-koniecMowy<u.echoOkno&&toEcho(t,mowione)){licznik.echo++;return}
    if(!poczatek)poczatek=teraz
    if(ostatniWynik&&tekst)rytm=rytm?rytm*.6+(teraz-ostatniWynik)*.4:teraz-ostatniWynik
    ostatniWynik=teraz;cichoOd=teraz;ostrzezono=false
    tekst=t.slice(0,u.maksZnakow);koncowy=Boolean(w.koncowy);pewnosc=typeof w.pewnosc==='number'&&w.pewnosc>0?w.pewnosc:null
    if(stan!=='slysze')ustaw('slysze')
    naZdarzenie({rodzaj:'slysze',tekst})
    if(teraz-poczatek>=u.maksWypowiedz||tekst.length>=u.maksZnakow)return koniecWypowiedzi()
    planujKoniec()
  }
  function planujKoniec(){
    zegarPauzy?.()
    zegarPauzy=za(pauzaPo(tekst,{koncowy,rytm,u}),koniecWypowiedzi)
  }
  function koniecWypowiedzi(){
    zegarPauzy?.();zegarPauzy=null
    const t=oczysc(tekst),p=pewnosc
    if(!['slysze','slucham','czekam'].includes(stan))return
    tekst=''
    // Same pomruki albo szum: nie jest to wypowiedź. Słucham dalej bez pytania modelu.
    if(!t||!slowa(t).length){licznik.szum++;ustaw('slucham');cichoOd=zegar.teraz();pilnujCiszy();return}
    wypowiedz(t,p)
  }
  function wypowiedz(t,p){
    const polecenie=rozpoznajPolecenie(t)
    zegarCiszy?.()
    if(polecenie==='stop')return stop('glos')
    if(polecenie==='koniec'){zapis('ty',t);return zakoncz('glos')}
    // Niepewny zapis: dopytuję zamiast zgadywać. Polecenia sterujące rozmową są krótkie i bezpieczne, więc ich to nie dotyczy.
    if(p!==null&&p<u.progPewnosci&&!polecenie){
      niepewne++;licznik.dopytania++
      zapis('ty',t,{niepewny:true})
      if(niepewne>=u.niepewnychPodRzad){niepewne=0;return powiedzLokalnie('Słabo Cię słyszę. Wstrzymuję rozmowę. Możesz napisać albo spróbować w cichszym miejscu.',{potem:()=>wstrzymaj('halas')})}
      return powiedzLokalnie('Nie jestem pewien, czy dobrze usłyszałem. Powiesz to jeszcze raz?')
    }
    niepewne=0
    zapis('ty',t)
    if(polecenie==='cisza')return powiedzLokalnie('Jasne.')
    if(polecenie==='czekaj')return powiedzLokalnie('Czekam.')
    if(polecenie==='zle')return powiedzLokalnie('Przepraszam. Powiedz jeszcze raz, o co chodzi.')
    if(polecenie==='powtorz')return powiedzLokalnie(ostatniaOdpowiedz||'Nie mam jeszcze nic do powtórzenia.',{zapamietaj:false})
    if(polecenie==='krocej'){krotko=true;return powiedzLokalnie('Jasne, będę mówił krócej.')}
    if(polecenie==='ekran'){naZdarzenie({rodzaj:'ekran'});return powiedzLokalnie('Masz to na ekranie.')}
    rozwin=polecenie==='rozwin'
    zapytaj(t)
  }
  function porzucTure(){tura++;zegarOdpowiedzi?.();zegarOdpowiedzi=null;try{anuluj()}catch{}}
  function zapytaj(t){
    const mojaTura=++tura,s=sesja,tu=wKarcie(t)
    licznik.wyslane++
    if(tu){
      let w;try{w=Promise.resolve(pytaj(t,{tura:mojaTura,krotko,rozwin}))}catch(e){w=Promise.reject(e)}
      poKarcie(tu,w);return odpowiedz(tu)
    }
    ustaw('przetwarzam')
    sluchaj('polecenia')
    zegarOdpowiedzi=za(u.limitOdpowiedzi,()=>{if(mojaTura===tura){porzucTure();powiedzLokalnie('Nie mam teraz odpowiedzi. Spróbuj jeszcze raz za chwilę.')}})
    let obietnica
    try{obietnica=Promise.resolve(pytaj(t,{tura:mojaTura,krotko,rozwin}))}catch(e){obietnica=Promise.reject(e)}
    obietnica.then(o=>{
      if(s!==sesja||mojaTura!==tura||obudzony()){
        licznik.odrzuconeSpoznione++
        // Ochrona zgłoszona przed snem nie przepada: staje na ekranie, ale nikt jej nie czyta i nic po niej nie rusza.
        if(s===sesja&&o?.held&&stan==='wstrzymana'&&powod==='uspienie'){zapisOchrony(o);ustaw('wstrzymana','ochrona')}
        return
      }
      zegarOdpowiedzi?.();zegarOdpowiedzi=null
      // Tura unieważniona poza sterownikiem (cofnięta zgoda, usunięta rozmowa, zmiana konta, STOP serwera): nic nie mówię, mikrofon zamknięty,
      // rozmowa czeka na świadome wznowienie. Bez tego po limicie czasu padał komunikat i mikrofon otwierał się sam (ZG-01).
      if(!o||o.stale){licznik.odrzuconeSpoznione++;return wstrzymaj('uniewazniona')}
      odpowiedz(o)
    },()=>{
      if(s!==sesja||mojaTura!==tura||obudzony())return
      zegarOdpowiedzi?.();zegarOdpowiedzi=null
      // Brak połączenia z serwerem rozmowy: komunikat lokalny, potem mikrofon zamknięty do świadomego wznowienia.
      powiedzLokalnie('Nie mam połączenia z rozmową. Zatrzymuję się. STOP działa dalej.',{potem:()=>wstrzymaj('polaczenie')})
    })
  }
  const zapisOchrony=o=>zapis('wieslaw',String(o.text??''),{zrodlo:o.source,ochrona:true,propozycja:null,raport:null,diag:o.diag??null,...zPoziomem(o)})
  function odpowiedz(o){
    licznik.odpowiedzi++
    // Milczenie jest odpowiedzią: nic nie czytam i od razu słucham dalej.
    if(o.silent){zapis('wieslaw','',{zrodlo:o.source,cisza:true,diag:o.diag??null});koniecMowy=zegar.teraz();return sluchaj('rozmowa')}
    const t=String(o.text??'').trim()
    zapis('wieslaw',t,{zrodlo:o.source,ochrona:Boolean(o.held),propozycja:o.proposal??null,raport:o.report??null,zrodloDanych:o.evidence?.source??null,diag:o.diag??null,...zPoziomem(o)})
    // Alarm: komunikat ochrony ma być usłyszany, a potem rozmowa staje. Sama nie rusza i niczego nie wznawia.
    if(o.held){ostatniAlarm=(o.ochrona?.nr??'')+'|'+o.ochrona?.poziom+'|'+o.ochrona?.dotyczy;return powiedz(t,{potem:()=>wstrzymaj('ochrona'),o})}
    if(o.stop)return powiedz(t,{potem:()=>wstrzymaj('stop')})
    powiedz(t||'Nie mam na to odpowiedzi.')
  }
  function powiedzLokalnie(t,{potem=null,zapamietaj=true}={}){zapis('wieslaw',t,{zrodlo:'lokalna'});powiedz(t,{potem,zapamietaj})}
  function powiedz(t,{potem=null,zapamietaj=true,o=null}={}){
    zamknijUsta();zegarPauzy?.();zegarCiszy?.()
    if(zapamietaj)ostatniaOdpowiedz=t
    mowione=t
    poAlarmie=potem
    const s=sesja,dalej=()=>{
      if(s!==sesja||stan!=='odpowiadam'||obudzony())return
      zegarMowy?.();zegarMowy=null;poAlarmie=null
      mowa=null;koniecMowy=zegar.teraz()
      if(potem)return potem()
      zamknijUcho()
      za(u.poMowie,()=>{if(stan==='odpowiadam')sluchaj('rozmowa')})
    }
    // W trybie naprzemiennym mikrofon milczy, gdy mówi lektor. Z przerywaniem głosem słucha tylko poleceń i odsiewa własne odbicie.
    if(!potem&&u.przerywanieGlosem&&ucho.echoBezpieczne){
      sluchaj('polecenia')
      if(stan==='wstrzymana')return
    }else zamknijUcho()
    ustaw('odpowiadam')
    if(!usta?.dostepne?.()){naZdarzenie({rodzaj:'bez-lektora'});diag('synteza','brak-glosu');zegarMowy=za(Math.min(7000,1200+t.length*45),dalej);return}
    // Ustaw właściciela przed mow(), także dla synchronicznych zdarzeń.
    let odtwarzacz,slychac=false
    const od=zegar.teraz(),moje=mowa={przerwij:()=>odtwarzacz?.przerwij()}
    diag('synteza','start',{znakow:t.length,glos:usta.nazwa?.()??null})
    const awaria=kod=>{
      if(s!==sesja||mowa!==moje||obudzony())return
      moje.zgloszone=true;diag('synteza','blad',{kod:String(kod??'brak-zakonczenia'),ms:Math.round(zegar.teraz()-od)})
      zamknijUsta()
      if(potem)return potem()
      wstrzymaj('lektor')
    }
    zegarMowy=za(Math.min(120000,Math.max(12000,5000+t.length*150)),()=>awaria('brak-zakonczenia'))
    try{
      odtwarzacz=usta.mow(t,{...zPoziomem(o),naStart:()=>{if(mowa===moje&&!slychac){slychac=true;diag('synteza','slychac',{ms:Math.round(zegar.teraz()-od)})}},
        naKoniec:()=>{if(mowa===moje){moje.zgloszone=true;diag('synteza','koniec',{ms:Math.round(zegar.teraz()-od)});dalej()}},naBlad:awaria})
    }catch{awaria('start')}
    if(mowa!==moje)return
    ustaw('odpowiadam')
  }
  const zwolnijMikrofon=()=>{try{ucho.zwolnij?.()}catch{}}
  function wstrzymaj(p){
    porzucTure();zamknijUcho();zamknijUsta();bezZegarow();zwolnijMikrofon()
    ustaw('wstrzymana',p)
  }
  function zakoncz(p='uzytkownik'){
    if(stan==='zakonczona'||stan==='gotowy'){if(mowa){zamknijUsta();odswiez()}return}
    porzucTure();zamknijUcho();zamknijUsta();bezZegarow();zwolnijMikrofon()
    sesja++
    ustaw('zakonczona',p)
  }
  // STOP treningu: osobna droga, bez modelu i bez czekania na trwającą turę. Rozmowa po nim staje.
  function stop(zrodlo='przycisk'){
    pisanaPozaSesja=false
    licznik.stop++
    const trwala=!['gotowy','zakonczona'].includes(stan)
    porzucTure()
    if(trwala){sesja++;zamknijUcho();bezZegarow();zwolnijMikrofon()}
    zamknijUsta()
    // Każdy STOP ucisza wszystko od razu. Do serwera idzie jedno żądanie naraz: kolejne kliknięcia w trakcie nie mnożą żądań ani komunikatów.
    if(stopWToku)licznik.stopPowtorzone++
    else{
      stopWToku=true
      let w
      try{w=stopTreningu?.(zrodlo)}catch{w=null}
      Promise.resolve(w).then(o=>{stopWToku=false;const t=typeof o?.text==='string'?o.text:'STOP. Brak potwierdzenia zatrzymania treningu.';zapis('wieslaw',t,{zrodlo:'lokalna',stop:true});naZdarzenie({rodzaj:'stop',tekst:t})},
        ()=>{stopWToku=false;naZdarzenie({rodzaj:'stop',tekst:'STOP. Brak potwierdzenia zatrzymania treningu.'})})
    }
    if(trwala)ustaw('wstrzymana','stop');else odswiez()
  }
  async function rozpocznij(){
    // Mikrofon rusza wyłącznie w trybie rozmowy i wyłącznie z przycisku.
    if(tryb!=='rozmowa')return
    zamknijUsta()
    pisanaPozaSesja=false
    const s=++sesja
    start=zegar.teraz();niepewne=0;wznowienia=[];tura++
    ustaw('slucham','sprawdzam')
    puls=chwila()
    let d
    try{d=await ucho.sprawdz()}catch{d={kod:'unknown'}}
    if(s!==sesja||obudzony())return
    if(d?.kod!=='available')return ustaw('wstrzymana',{downloadable:'pakiet-do-pobrania',downloading:'pakiet-pobierany',unavailable:'pakiet',denied:'odmowa','no-api':'brak-rozpoznawania','no-local':'brak-rozpoznawania'}[d?.kod]??'mikrofon')
    // Jedna karta naraz: gdy mikrofon trzyma inna karta tej przeglądarki, ta nie zaczyna słuchać.
    if(ucho.zajmij){
      let wolny=true
      try{wolny=await ucho.zajmij()}catch{}
      if(s!==sesja){if(wolny!==false&&!['slucham','slysze','czekam','przetwarzam','odpowiadam'].includes(stan))zwolnijMikrofon();return}
      if(obudzony())return
      if(wolny===false){diag('rozpoznawanie','zajete');return ustaw('wstrzymana','inna-karta')}
    }
    za(Math.max(0,u.maksSesji-u.ostrzezenieSesji),()=>naZdarzenie({rodzaj:'ostrzezenie',tekst:'Za minutę zakończę tę sesję. Możesz zacząć nową jednym kliknięciem.'}))
    za(u.maksSesji,()=>zakoncz('limit-sesji'))
    puls=chwila();czuwaj()
    sluchaj('rozmowa')
  }
  return Object.freeze({
    // Główny przycisk. Pierwsze kliknięcie zaczyna, drugie kończy. Dwa kliknięcia jedno po drugim liczą się jako jedno.
    kliknij(){
      const t=zegar.teraz()
      if(t-klik<u.odbicieKlikniecia)return stan
      klik=t
      if(tryb!=='rozmowa'){naZdarzenie({rodzaj:'tryb',tekst:'W tym trybie mikrofon jest wyłączony. Żeby mówić, wybierz „'+TRYBY.rozmowa+'”.'});return stan}
      if(['gotowy','zakonczona','wstrzymana'].includes(stan))rozpocznij();else zakoncz('uzytkownik')
      return stan
    },
    // Ręczne przerwanie odpowiedzi albo czekania na model. Rozmowa trwa dalej.
    przerwij(){
      if(obudzony())return
      if(mowa?.pisane){licznik.przerwania++;zamknijUsta();return}
      if(stan==='odpowiadam'){licznik.przerwania++;const koniec=poAlarmie;zamknijUsta();if(koniec)return koniec();koniecMowy=zegar.teraz();sluchaj('rozmowa')}
      else if(stan==='przetwarzam'){licznik.przerwania++;porzucTure();sluchaj('rozmowa')}
    },
    zakoncz,stop,...(lokalnie?{ochrona}:{}),
    // Unieważnienie z zewnątrz (cofnięta zgoda, utrata połączenia): czekająca tura przepada, mikrofon i lektor stają od razu,
    // rozmowa czeka na świadome wznowienie. Niczego nie wysyła i niczego nie zatrzymuje w treningu.
    uniewaznij(p='uniewazniona'){
      if(['gotowy','zakonczona'].includes(stan)){tura++;zamknijUsta();return}
      if(stan==='wstrzymana'){if(mowa?.pisane){tura++;zamknijUsta()}return}
      wstrzymaj(p)
    },
    // „Wolę napisać”: ta sama droga co wypowiedź, bez mikrofonu. W trwającej sesji odpowiedź jest czytana i rozmowa trwa.
    // Poza sesją odpowiedź czyta sam lektor (tryby „pisze-glos” i „rozmowa”); w trybie „pisze” zostaje na ekranie. Mikrofon tu nigdy nie rusza.
    napisz(t){
      const czysty=String(t??'').trim().slice(0,u.maksZnakow)
      if(rozpoznajPolecenie(czysty)==='stop'){stop('tekst');return true}
      if(!czysty)return false
      // Wiadomość wpisana zaraz po obudzeniu idzie dalej, ale jako pisana: mikrofon sprzed snu się przez nią nie otwiera.
      obudzony()
      if(stan==='przetwarzam'||poAlarmie)return false
      if(['gotowy','zakonczona','wstrzymana'].includes(stan)){
        const p=rozpoznajPolecenie(czysty)
        if(p==='stop'){stop('tekst');return true}
        zamknijUsta();zapis('ty',czysty);pisanaPozaSesja=true;const mojaTura=++tura,wyslano=chwila();licznik.wyslane++
        const tu=wKarcie(czysty)
        if(tu){poKarcie(tu,Promise.resolve().then(()=>pytaj(czysty,{tura:mojaTura,krotko,pisane:true})));zapisOchrony(tu);if(tryb!=='pisze')przeczytaj(tu.text,{o:tu});return true}
        Promise.resolve().then(()=>pytaj(czysty,{tura:mojaTura,krotko,rozwin:p==='rozwin',pisane:true})).then(o=>{
          if(mojaTura===tura&&o&&!o.stale&&przespano(wyslano)){licznik.odrzuconeSpoznione++;return o.held?zapisOchrony(o):zapis('wieslaw','',{zrodlo:'lokalna',cisza:true,przepadla:true})}
          if(mojaTura===tura&&o&&!o.stale){licznik.odpowiedzi++;zapis('wieslaw',String(o.text??''),{zrodlo:o.source,ochrona:Boolean(o.held),propozycja:o.proposal??null,raport:o.report??null,cisza:o.silent===true,diag:o.diag??null,...zPoziomem(o)});if(tryb!=='pisze'&&o.silent!==true&&String(o.text??'').trim())przeczytaj(String(o.text).trim(),{o})}else{licznik.odrzuconeSpoznione++
          // Tura unieważniona po stronie serwera albo łącza, gdy sterownik jeszcze na nią czekał: widok dostaje pusty zapis z oznaczeniem, żeby przestał czekać.
          if(mojaTura===tura&&o?.stale)zapis('wieslaw','',{zrodlo:'lokalna',cisza:true,przepadla:true})}},()=>{if(mojaTura!==tura)return;if(przespano(wyslano))return zapis('wieslaw','',{zrodlo:'lokalna',cisza:true,przepadla:true});const t='Nie mam połączenia z rozmową. Plan i STOP działają dalej.';zapis('wieslaw',t,{zrodlo:'lokalna'});if(tryb!=='pisze')przeczytaj(t)})
        return true
      }
      zamknijUsta();zegarPauzy?.();tekst='';wypowiedz(czysty,null);return true
    },
    // Zmiana trybu. Wyjście z trybu rozmowy kończy sesję głosową; tryb „pisze” ucisza też lektora.
    ustawTryb(nowy){
      if(!Object.hasOwn(TRYBY,nowy))return false
      if(nowy===tryb)return true
      tryb=nowy;diag('tryb','zmiana',{tryb})
      if(nowy!=='rozmowa'&&!['gotowy','zakonczona'].includes(stan))zakoncz('tryb')
      if(nowy==='pisze')zamknijUsta()
      odswiez();return true
    },
    tryb:()=>tryb,
    // Test lektora bez mikrofonu: czyta jedno zdanie i podaje, czy głos ruszył, kiedy skończył i z jakim błędem. W trakcie sesji głosowej odmawia.
    testLektora(zdanie='Tu Wiesław. Sprawdzamy głos. Jeśli mnie słyszysz, lektor działa.'){
      if(!['gotowy','zakonczona','wstrzymana'].includes(stan))return Promise.resolve({wynik:'sesja-trwa'})
      return przeczytaj(String(zdanie).slice(0,300),{test:true})
    },
    dziennik:()=>dziennik.map(x=>({...x})),
    stan:()=>({stan,opis:STANY[stan],powod,tryb,sluchanie:Boolean(nasluch),mowienie:Boolean(mowa),czasSesji:['gotowy','zakonczona'].includes(stan)?0:zegar.teraz()-start}),
    licznik:()=>({...licznik})
  })
}
