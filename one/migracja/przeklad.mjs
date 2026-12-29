import {createHash} from 'node:crypto'
import {isRunType} from '../../supabase/functions/_shared/reguly-treningow.mjs'
import {czasS} from '../../supabase/functions/_shared/kolizja-importu.mjs'
import {lokalnyNaChwile} from '../../supabase/functions/_shared/chwila-startu.mjs'
import {definicje} from '../heritage/reguly.mjs'
import {podpisUrzadzenia} from '../convergence/intervals.mjs'
import {porownaj,rodzaj,wyrazne} from '../ten-sam-bieg.mjs'
import {AKTYWNOSCI,zZegarka as nazwaWOne} from '../rodzaje.mjs'
import {TABELE,WYCHODZACE} from './mapa-zrodla.mjs'
import {blad} from './paczka.mjs'
import {jednostkaPlanu,rozpiska} from './plan-dawny.mjs'
import {wiadomosc} from './wiadomosc.mjs'
import {adresTreningu} from '../rozszerzony-trening.mjs'

// Przekład paczki na język One. Czysta funkcja: ta sama paczka daje ten sam wynik, niczego nie zapisuje.
// Każdy stary rekord dostaje dokładnie jeden los. Rekord bez losu zatrzymuje przejście.
//   one        działa dalej w One
//   historia   zostaje w historii osoby, tylko do odczytu
//   scalone    powtarza rekord, który już przeszedł. Treść wpisu i tak zostaje w historii
//   stare      świadomie zostaje w starej bazie
//   decyzja    potrzebna decyzja dyrektora albo osoby
export const LOSY_REKORDU=Object.freeze({
  konto:['one','konto z tym samym logowaniem'],trener:['one','rola trenera'],zgoda:['one','udokumentowana zgoda na trenera'],bieg:['one','bieg do dziennika One'],
  aktywnosc:['one','rower, siła albo inny trening w dzienniku One'],kalendarz:['one','trening w kalendarzu One'],odznaka:['one','odznaka z dawną datą'],znajomi:['one','znajomość'],zaproszenie:['one','oczekujące zaproszenie'],obserwacja:['one','obserwowanie'],
  blokada:['one','blokada osoby'],wpis:['one','wpis społeczności'],komentarz:['one','komentarz'],brawo:['one','brawo za wpis'],pojedynek:['one','zakończony pojedynek'],
  zawody:['one','zawody z kalendarza'],akcja:['one','akcja charytatywna'],
  'nie-bieg':['historia','trening bez biegania i bez czasu albo o nieznanej nazwie'],'bez-dystansu':['historia','bieg bez dystansu'],'bez-czasu':['historia','bieg bez czasu'],'czas-watpliwy':['historia','czas nie pasuje do dystansu'],
  przyszlosc:['historia','data z przyszłości'],'ze-stravy':['historia','dane ze Stravy widzi tylko osoba'],plan:['historia','plan już zrealizowany, sprzed tego tygodnia albo bez miejsca w kalendarzu One'],
  cykl:['historia','plan z generatora'],szablon:['historia','szablon trenera'],'odznaka-dawna':['historia','odznaka spoza dzisiejszego katalogu'],zapis:['historia','zapis na zawody'],
  wynik:['historia','wynik z zawodów'],start:['historia','udział w biegu akcji'],wiadomosc:['historia','rozmowa'],'komentarz-treningu':['historia','komentarz pod treningiem'],
  reakcja:['historia','reakcja albo brawo za trening'],'pojedynek-dawny':['historia','pojedynek trwający w dniu przejścia'],udzial:['historia','udział w akcji'],
  pytanie:['one','czeka na odpowiedź osoby, czy nie powtarza jej biegu z One'],
  duplikat:['scalone','ta sama aktywność z zegarka zapisana drugi raz'],'juz-w-one':['scalone','ten sam trening jest już w One z innego źródła'],'z-one':['scalone','powstał w One, wrócił do starej bazy i w One nadal jest'],powtorka:['scalone','powtórzony rekord'],'znacznik-odznaki':['scalone','dawny znacznik odznaki, którą osoba już ma'],
  'usuniete-konto':['stare','osoba usunęła konto'],'bez-profilu':['stare','logowanie bez profilu zawodnika'],'brak-osoby':['stare','druga osoba nie przechodzi'],odrzucone:['stare','odrzucone albo wycofane'],
  oczekujace:['stare','oczekująca prośba, osoba ponowi ją w One'],'zablokowana-para':['stare','relacja osób, które się zablokowały'],techniczna:['stare','próba techniczna'],
  niezatwierdzone:['stare','propozycja zawodów bez zatwierdzenia'],dziecko:['stare','dane dziecka zostają u organizatora'],puste:['stare','rekord bez treści'],
  'bez-logowania':['decyzja','profil bez logowania'],'drugi-profil':['decyzja','drugi profil tego samego logowania'],zawieszone:['decyzja','konto czasowo zablokowane'],'inna-fala':['decyzja','osoba przechodzi w innej fali']
})
export const grupaLosu=los=>LOSY_REKORDU[los][0]
// Klucz tych tabel to numer logowania. One zna go wyłącznie jako skrót.
const LOGOWANIA=['auth.users','coaches']

const DOBA=86400000,H=3600000,MIN=60000
export const skrot=x=>createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex')
const ms=t=>{const n=t==null?NaN:Date.parse(t);return Number.isFinite(n)?n:null}
const WARSZAWA=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'})
export const dzienW=x=>WARSZAWA.format(x)
const data=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}/.test(x)&&Number.isFinite(Date.parse(x.slice(0,10)))&&new Date(x.slice(0,10)).toISOString().startsWith(x.slice(0,10))?x.slice(0,10):null
const poniedzialek=d=>{const x=new Date(d+'T12:00Z');x.setUTCDate(x.getUTCDate()-(x.getUTCDay()+6)%7);return x.toISOString().slice(0,10)}
const liczba=x=>x==null||x===''||!Number.isFinite(Number(x))?null:Number(x)
const wymiar=km=>Math.round((liczba(km)??0)*1000)
const napis=x=>typeof x==='string'&&x.trim()?x.trim():null
// Puste pola nie trafiają do historii.
const zwiezle=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!==null&&v!==undefined&&v!==false&&v!==''))
const grupuj=(lista,klucz)=>{const m=new Map();for(const x of lista){const k=klucz(x);if(!m.has(k))m.set(k,[]);m.get(k).push(x)}return m}

// Treningi inne niż bieg mają w dzienniku One własne rodzaje. Nazwy, której dziennik nie zna, i odpoczynku nie zgadujemy: zostają w samej historii.
const AKTYWNOSC=new Map([...['Siłownia','Joga','Zastępczy',...Object.keys(AKTYWNOSCI)].map(n=>[n.toLowerCase(),nazwaWOne(n)]),['wzmacniający','Trening siłowy']])
const rodzajAktywnosci=typ=>AKTYWNOSC.get(String(typ??'').toLowerCase().trim())??null

// Nazwa konta: to, co osoba wpisała, bez znaków sterujących. Adres e-mail, telefon albo link w polu nazwy nie przechodzi.
export function nazwaKonta(pelna){
  const n=[...String(pelna??'').normalize('NFC').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu,' ').replace(/\s+/g,' ').trim()].slice(0,48).join('').trim()
  return n&&!/@|\d{9,}|:\/\//.test(n)&&/[\p{L}\p{N}]/u.test(n)?n:'Zawodnik BiegaMy'
}
// Społeczność widziała dotąd samo imię. Ta sama zasada co public.spolecznosc_imie.
export function imieSpolecznosci(pelna){
  const p=nazwaKonta(pelna).split(' ')[0]
  return String(pelna??'').includes('@')||[...p].length<3?'Ktoś z BiegaMy':[...p].slice(0,30).join('')
}

// Do 1.12.2026 import z zegarka zapisywał czas lokalny jako UTC (blizna-444). Korekta dawnych wpisów mogła już być wykonana, więc
// rozstrzygają dane: trening zaimportowany zaraz po biegu nie może kończyć się po swoim zapisie w bazie.
export const POPRAWKA_GODZIN=Date.parse('2026-12-01T15:16:48Z')
// decyzja: 'przesuniete', 'poprawne' albo {stan,wpisy}, gdzie wpisy to rozstrzygnięcia pojedynczych treningów: numer → 'zapisana' albo 'miejscowa'.
export function godzinyZegarka(logi,decyzja=null){
  const {stan:wymuszone=null,wpisy={}}=typeof decyzja==='object'&&decyzja?decyzja:{stan:decyzja}
  if(Object.values(wpisy).some(x=>!['zapisana','miejscowa'].includes(x)))throw blad(409,'Decyzja o godzinie wpisu to zapisana albo miejscowa.')
  const probka=logi.filter(l=>l.source==='intervals'&&czasS(l.duration)>0).map(l=>({zapis:ms(l.created_at),start:ms(l.logged_at),czas:czasS(l.duration)*1000}))
    .filter(x=>x.zapis!==null&&x.start!==null&&Math.abs(x.zapis-x.start)<6*H).map(x=>({zapis:x.zapis,zle:x.start+x.czas>x.zapis+MIN})).sort((a,b)=>a.zapis-b.zapis)
  // Poprawka weszła między zatwierdzeniem a wdrożeniem funkcji. Granica to miejsce, które najlepiej dzieli wpisy złe i dobre.
  const okno=probka.filter(x=>x.zapis>=POPRAWKA_GODZIN&&x.zapis<POPRAWKA_GODZIN+14*DOBA)
  let granica=POPRAWKA_GODZIN,najlepszy=okno.filter(x=>x.zle).length,bledy=najlepszy
  for(const x of okno){bledy+=x.zle?-1:1;if(bledy<najlepszy){najlepszy=bledy;granica=x.zapis+1}}
  const czesc=f=>{const l=probka.filter(f);return {probka:l.length,niemozliwe:l.filter(x=>x.zle).length}}
  const przed=czesc(x=>x.zapis<granica),po=czesc(x=>x.zapis>=granica),udzial=c=>c.probka?c.niemozliwe/c.probka:0
  const dotyczy=logi.some(l=>l.source==='intervals'&&(ms(l.created_at)??Infinity)<granica)
  const wykryte=!dotyczy?'poprawne':udzial(po)>.05&&po.niemozliwe>2?'niejasne':przed.probka<20?'za mało danych':udzial(przed)>=.5?'przesuniete':udzial(przed)<=.02?'poprawne':'niejasne'
  const stan=wymuszone??wykryte
  if(!['przesuniete','poprawne'].includes(stan))throw blad(409,'Godziny treningów z zegarka: '+wykryte+' ('+przed.niemozliwe+' z '+przed.probka+' wpisów sprzed poprawki kończy się po zapisie). Podaj decyzję: przesuniete albo poprawne.')
  return {stan,wykryte,granica,przed,po,wpisy}
}
// Starty ustalone przy poprzednich wczytaniach. Granica jest odgadywana z danych, więc nowe wpisy albo poprawka godzin w starej bazie mogą ją
// przesunąć, a bieg, który już jest w dzienniku One, nie może od tego zmienić godziny ani dnia.
export const ustaloneStarty=(czytaj,org)=>new Map(czytaj('klub',"SELECT id,json_extract(dane,'$.utc') AS utc FROM dawne WHERE org=? AND rodzaj='trening'",org).map(r=>[r.id,r.utc]))
// Prawdziwy start starego wpisu. Godzinę zna tylko wpis z zegarka. Przy wpisie z ręki to chwila zapisania albo południe, więc pewny jest sam dzień.
export function zapisStary(l,godz,starty=new Map()){
  const zapis=ms(l.logged_at),metry=wymiar(l.distance_km),zegarek=l.source==='intervals',zTempa=czasS(l.duration)===null&&czasS(l.pace)&&metry?Math.round(czasS(l.pace)*metry/1000):null,czas=czasS(l.duration)??zTempa
  const zapisano=ms(l.created_at)??Infinity,przesuniete=zapis!==null&&zegarek&&godz.stan==='przesuniete'
  // Dwa możliwe odczytania tego samego zapisu z zegarka: prawdziwa chwila albo godzina miejscowa bez strefy.
  const miejscowa=zapis!==null&&zegarek?lokalnyNaChwile(new Date(zapis).toISOString().slice(0,19)):NaN,ustalony=starty.get(l.id)
  // Większość dawnych wpisów jest przesunięta, ale nie wiemy tego o każdym z osobna (R15, 29.12.2026). Dowodem jest tylko trening, który według zapisanej
  // godziny skończyłby się po swoim zapisie w bazie. Bez dowodu korekta nie może po cichu zmienić dnia, a więc i tygodnia: zostaje dzień znany ze
  // starej aplikacji, a wpis trafia na listę do rozstrzygnięcia. W obrębie tego samego dnia poprawiamy samą godzinę, jak dotąd.
  const cofany=przesuniete&&zapisano<godz.granica&&Number.isFinite(miejscowa)&&miejscowa!==zapis,dowod=cofany&&czas>0&&zapis+czas*1000>zapisano+MIN
  const wybor=cofany?godz.wpisy?.[l.id]:undefined,innyDzien=cofany&&dzienW(miejscowa)!==dzienW(zapis),niepewny=innyDzien&&!dowod&&!wybor
  const utc=zegarek&&[zapis,miejscowa].includes(ustalony)?ustalony:cofany&&(wybor?wybor==='miejscowa':!niepewny)?miejscowa:zapis
  // Chwilę wdrożenia poprawki znamy z danych, z dokładnością do kilku godzin, więc godzinie z zagranicy nie ufamy jeszcze przez dobę.
  return {utc,metry,czas,ruch:czas,zTempa:zTempa!==null,start:zegarek&&godz.stan!=='nieznane'?'urzadzenie':'dzien',bezStrefy:przesuniete&&zapisano<godz.granica+DOBA,...(niepewny&&ustalony===undefined?{dzienNiepewny:{zapisany:dzienW(zapis),miejscowy:dzienW(miejscowa)}}:{}),rodzaj:rodzaj(l.training_type)}
}

// wlasne: numery rekordów, które do starej bazy dopisał powrót z One. wOne: treningi, które osoba ma w One z innego źródła, a stara baza dostała osobno.
// pyta: treningi, które mogą powtarzać bieg z One. Wejdą do dziennika dopiero po odpowiedzi osoby. starty: ustaloneStarty poprzednich wczytań.
// Co z treningami ze źródłem Strava. Decyzja dyrektora, nie narzędzia:
//   historia   zostają w historii osoby i nie liczą się do kilometrów, formy, rekordów ani odznak
//   prywatnie  wchodzą do dziennika osoby i liczą się tak jak wpis z ręki, ale nie mają odbiorcy: trener ich nie zobaczy, także po zgodzie
export const STRAVA='historia'
export function przeklad(paczka,{strava=STRAVA,teraz=Date.parse(paczka.manifest.wykonano),godziny=null,fala=null,starty=new Map(),wlasne=new Set(),wOne=new Set(),pyta=new Set()}={}){
  if(!['historia','prywatnie'].includes(strava))throw blad(422,'Strava: historia albo prywatnie')
  const d=paczka.dane,dzis=dzienW(teraz),biezacy=poniedzialek(dzis)
  // Trener idzie razem ze swoim zawodnikiem. Inaczej relacja nie miałaby drugiej strony.
  if(fala){
    const wgLogowania=new Map(),porzadek=(x,y)=>(ms(x.created_at)??0)-(ms(y.created_at)??0)||x.id.localeCompare(y.id)
    for(const a of [...d.athletes].sort(porzadek))if(a.user_id&&!wgLogowania.has(a.user_id))wgLogowania.set(a.user_id,a.id)
    fala=new Set(fala)
    for(const a of d.athletes)if(fala.has(a.id)&&wgLogowania.has(a.coach_id))fala.add(wgLogowania.get(a.coach_id))
  }
  const los=[],znane=new Set()
  function zapisz(tabela,wiersz,jaki,osoba=null){
    if(!Object.hasOwn(LOSY_REKORDU,jaki))throw blad(500,'Nieznany los '+jaki)
    const surowy=TABELE[tabela].klucz.map(k=>wiersz[k]).join('/'),klucz=LOGOWANIA.includes(tabela)?skrot(surowy):surowy,z=tabela+'\n'+klucz
    if(znane.has(z))throw blad(500,'Rekord ma już los: '+tabela+' '+klucz)
    znane.add(z)
    los.push({tabela,klucz,los:jaki,osoba,odcisk:skrot(wiersz)})
    return {tabela,klucz}
  }
  // --- osoby ---
  const logowania=new Map(d['auth.users'].map(u=>[u.id,u]))
  const usuniete=u=>u.deleted_at!=null||u.banned_until==='infinity'||(ms(u.banned_until)??0)>Date.UTC(3000,0,1)
  const profile=[...d.athletes].sort((a,b)=>(ms(a.created_at)??0)-(ms(b.created_at)??0)||a.id.localeCompare(b.id))
  const losOsoby=new Map(),poLogowaniu=new Map(),osoby=new Map()
  for(const a of profile){
    const u=logowania.get(a.user_id)
    let l='konto'
    if(!u)l='bez-logowania'
    else if(usuniete(u))l='usuniete-konto'
    else if((ms(u.banned_until)??0)>teraz)l='zawieszone'
    // Stara aplikacja też bierze najstarszy profil.
    else if(poLogowaniu.has(a.user_id))l='drugi-profil'
    else if(fala&&!fala.has(a.id))l='inna-fala'
    if(l==='konto'||l==='inna-fala')poLogowaniu.set(a.user_id,a.id)
    losOsoby.set(a.id,l)
    zapisz('athletes',a,l,l==='konto'?a.id:null)
    if(l==='konto')osoby.set(a.id,{ath:a.id,sub:a.user_id,nazwa:nazwaKonta(a.full_name),imie:imieSpolecznosci(a.full_name),widok:a.is_public===true?'publiczny':'prywatny',
      trener:null,zgoda:null,jestTrenerem:false,zegarek:a.intervals_connected_at!=null,wiersz:a})
  }
  for(const u of d['auth.users']){
    const a=poLogowaniu.get(u.id)
    zapisz('auth.users',u,usuniete(u)?'usuniete-konto':a?losOsoby.get(a):(ms(u.banned_until)??0)>teraz?'zawieszone':'bez-profilu',osoby.has(a)?a:null)
  }
  const kim=sub=>osoby.get(poLogowaniu.get(sub))
  const brak=ath=>{const l=losOsoby.get(ath);return !l||l==='konto'?'brak-osoby':l}
  for(const c of d.coaches){
    const o=kim(c.id)
    if(o)o.jestTrenerem=true
    zapisz('coaches',c,o?'trener':logowania.has(c.id)&&usuniete(logowania.get(c.id))?'usuniete-konto':poLogowaniu.has(c.id)?losOsoby.get(poLogowaniu.get(c.id)):'bez-profilu',o?.ath??null)
  }
  const uwagi={trenerSam:0,trenerNieobecny:[],uszkodzoneCele:[],wpisyZeZdjeciem:0,treningiZeStravy:0,planBezMiejsca:{},skroconeOpisy:0,niepewneDni:[]},pary=[]
  for(const o of osoby.values()){
    const t=kim(o.wiersz.coach_id)
    if(o.wiersz.coach_id&&!t?.jestTrenerem)uwagi.trenerNieobecny.push(o.ath)
    else if(t===o)uwagi.trenerSam++
    else if(t)o.trener=t.ath
  }
  // Jedyny ślad woli zawodnika to jego własna, przyjęta prośba do trenera, którego ma dziś.
  for(const p of d.prosby_trenera){
    const o=osoby.get(p.athlete_id),t=kim(p.coach_id)
    const obecna=o&&t&&o.trener===t.ath&&p.status==='przyjeta'
    if(obecna&&(!o.zgoda||ms(p.rozpatrzono)>o.zgoda))o.zgoda=ms(p.rozpatrzono)??ms(p.utworzono)
    zapisz('prosby_trenera',p,!o?brak(p.athlete_id):obecna?'zgoda':p.status==='oczekuje'?'oczekujace':'odrzucone',o?.ath??null)
  }

  // --- historia osoby ---
  const historia=new Map([...osoby.keys()].map(k=>[k,[]]))
  const dopisz=(ath,rodzaj,id,dz,dane,{stan='historia',inny=null,...reszta}={})=>historia.get(ath).push({rodzaj,id:String(id),dzien:dz??dzis,inny,stan,dane:zwiezle(dane),...reszta})
  const brawaZa=grupuj(d.spolecznosc_brawa.filter(b=>b.klucz.startsWith('t:')&&osoby.has(b.kto)),b=>b.klucz.slice(2))
  const reakcjeZa=grupuj(d.log_reactions.filter(r=>osoby.has(r.athlete_id)),r=>r.log_id)
  const godz=godzinyZegarka(d.training_logs,godziny)
  const ZNACZNIK='__badge__',zZegarka=l=>l.source==='intervals'||l.external_source==='intervals',zeStravy=l=>/strava/i.test((l.source??'')+' '+(l.external_source??''))
  const skad=l=>zeStravy(l)?'Strava':zZegarka(l)?'zegarek':l.source==='circuit'?'obwód':'wpis ręczny'
  const treningi=grupuj(d.training_logs,l=>l.athlete_id),wlascicielTreningu=new Map(),biegi=new Map()
  const znaneOdznaki=new Set(definicje.map(b=>b.id)),odznaki=new Map([...osoby.keys()].map(k=>[k,new Map()]))
  const posiadane=grupuj(d.achievements,a=>a.athlete_id)
  for(const [ath,wszystkie] of treningi){
    if(!osoby.has(ath)){for(const l of wszystkie)zapisz('training_logs',l,brak(ath));continue}
    const lista=[],numery=new Set()
    for(const l of [...wszystkie].sort((a,b)=>(ms(a.created_at)??0)-(ms(b.created_at)??0)||a.id.localeCompare(b.id))){
      if(wlasne.has(l.id)){zapisz('training_logs',l,'z-one',ath);continue}
      if(String(l.training_type??'').startsWith(ZNACZNIK)){
        const id=l.training_type.slice(ZNACZNIK.length),ma=(posiadane.get(ath)??[]).some(a=>a.badge_id===id)
        if(ma)zapisz('training_logs',l,'znacznik-odznaki',ath)
        else if(znaneOdznaki.has(id)){zapisz('training_logs',l,odznaki.get(ath).has(id)?'powtorka':'odznaka',ath);if(!odznaki.get(ath).has(id))odznaki.get(ath).set(id,ms(l.logged_at))}
        else{zapisz('training_logs',l,'odznaka-dawna',ath);dopisz(ath,'odznaka',l.id,dzienW(ms(l.logged_at)??teraz),{odznaka:id})}
        continue
      }
      const {dzienNiepewny,...zapis}=zapisStary(l,godz,starty)
      if(dzienNiepewny)uwagi.niepewneDni.push({id:l.id,...dzienNiepewny,innyTydzien:poniedzialek(dzienNiepewny.zapisany)!==poniedzialek(dzienNiepewny.miejscowy)})
      lista.push({l,...zapis,dz:dzienW(zapis.utc??ms(l.created_at)??teraz)})
      wlascicielTreningu.set(l.id,ath)
    }
    // Bez pytania łączy wyłącznie numer aktywności z zegarka. Równy dystans i czas tego samego dnia to bywają dwa prawdziwe treningi.
    const dubel=new Map()
    for(const x of lista)if(x.l.external_source==='intervals'&&x.l.external_id){
      if(numery.has(x.l.external_id))dubel.set(x.l.id,lista.find(y=>y!==x&&y.l.external_id===x.l.external_id).l.id)
      else numery.add(x.l.external_id)
    }
    // Zegarek i zapis z innego źródła (ręka, prywatna Strava), zgodne co do metra i sekundy, z tego samego dnia albo wpisane tuż po północy.
    // Do odpowiedzi bieg liczy się raz, z zegarka, a kopia czeka przy pytaniu, najwyżej po jednej z każdego źródła
    // (RC1-DUP z odbioru Janusza V: 4257 m policzone dwa razy). Słabsze podobieństwo nadal niczego nie wstrzymuje.
    const kopia=new Map(),liczony=x=>isRunType(x.l.training_type)&&x.metry>0&&x.czas>0&&x.utc!==null&&x.utc<=teraz&&!wOne.has(x.l.id)&&!dubel.has(x.l.id)&&!pyta.has(x.l.id)&&!(zeStravy(x.l)&&strava==='historia')
    const szukaj=(z,obce)=>{
      const k=lista.find(x=>x.start==='dzien'&&!zZegarka(x.l)&&zeStravy(x.l)===obce&&!kopia.has(x.l.id)&&liczony(x)&&porownaj(x,z)!=='inny'&&Math.abs(x.metry-z.metry)<=10&&Math.abs(x.czas-z.czas)<=2)
      if(k){kopia.set(k.l.id,z.l.id);pary.push({osoba:ath,treningi:[z.l.id,k.l.id]})}
    }
    for(const z of lista)if(z.start==='urzadzenie'&&liczony(z))for(const obce of [false,true])szukaj(z,obce)
    // Bez zegarka zostaje wpis człowieka, a czeka zapis ze Stravy, którego trener i tak nie widzi.
    for(const z of lista)if(z.start==='dzien'&&!zZegarka(z.l)&&!zeStravy(z.l)&&!kopia.has(z.l.id)&&liczony(z))szukaj(z,true)
    const doDziennika=[]
    for(const x of lista){
      const {l,utc,dz,metry,czas,zTempa}=x,naKm=czas&&metry?czas*1000/metry:null
      const inna=!isRunType(l.training_type)&&czas>0&&czas<=2*DOBA/1000&&utc!==null&&utc<=teraz?rodzajAktywnosci(l.training_type):null
      const wynik=wOne.has(l.id)?'juz-w-one':dubel.has(l.id)?'duplikat':zeStravy(l)&&strava==='historia'?'ze-stravy':!isRunType(l.training_type)?inna?'aktywnosc':'nie-bieg':!metry?'bez-dystansu':!czas?'bez-czasu':naKm<90||naKm>3600?'czas-watpliwy':
        utc===null||utc>teraz?'przyszlosc':pyta.has(l.id)||kopia.has(l.id)?'pytanie':'bieg'
      if(zeStravy(l))uwagi.treningiZeStravy++
      zapisz('training_logs',l,wynik,ath)
      const urzadzenie=l.icu_zrodlo||l.icu_urzadzenie?podpisUrzadzenia({zrodlo:l.icu_zrodlo,urzadzenie:l.icu_urzadzenie})||null:null
      const zNumerem=l.external_source==='intervals'&&/^[a-z0-9_-]{1,48}$/.test(l.external_id??'')
      const bieg=['bieg','pytanie'].includes(wynik)?{dostawca:zNumerem?'intervals':'biegamy',id:zNumerem?l.external_id:l.id,utc,metry,czas,zrodlo:zZegarka(l)?'sprzet':'recznie',...(urzadzenie?{urzadzenie}:{}),...(zNumerem&&x.start==='dzien'?{start:'dzien'}:{}),...(zeStravy(l)?{prywatny:true}:{})}:null
      // Klucz mówi, że to ten sam trening, także gdy przyśle go później zegarek połączony z One.
      const aktywnosc=wynik==='aktywnosc'?{klucz:zNumerem?l.external_id:'stara/'+l.id,rodzaj:inna,dzien:dz,czas,metry:AKTYWNOSCI[inna].metry&&metry>0&&metry<=1000000?metry:null,...(zeStravy(l)?{prywatny:true}:{})}:null
      if(wynik==='bieg')doDziennika.push({...bieg,start:x.start,ruch:x.ruch,rodzaj:x.rodzaj,trening:l.id,dz})
      const reakcje={}
      for(const r of reakcjeZa.get(l.id)??[])reakcje[r.reaction_type]=(reakcje[r.reaction_type]??0)+1
      dopisz(ath,'trening',l.id,dz,{typ:napis(l.training_type),metry:metry||null,czas:czas||null,czasZTempa:zTempa,zapisanyCzas:czas?null:napis(l.duration),tempo:napis(l.pace),
        wznios:liczba(l.elevation_gain),luzno:l.casual_effort===true,link:adresTreningu(l.strava_link),skad:skad(l),urzadzenie,utc,powod:['bieg','aktywnosc'].includes(wynik)?null:wynik,duplikat:wynik==='duplikat'?dubel.get(l.id):null,
        brawa:brawaZa.get(l.id)?.length??null,reakcje:Object.keys(reakcje).length?reakcje:null,bieg,aktywnosc},{stan:wynik==='pytanie'?wynik:bieg?'czeka':aktywnosc?'aktywnosc-czeka':'historia'})
    }
    // Historia przechodzi co do kilometra taka, jaka była w starej aplikacji. O zapisy, które wyglądają na powtórzenie, pytamy osobę.
    doDziennika.sort((a,b)=>a.utc-b.utc)
    for(let i=0;i<doDziennika.length;i++)for(let j=i+1;j<doDziennika.length&&doDziennika[j].utc-doDziennika[i].utc<=2*DOBA+doDziennika[i].czas*1000;j++){
      const [a,b]=[doDziennika[i],doDziennika[j]],zReki=[a,b].filter(x=>x.start==='dzien').length
      if(porownaj(a,b)!=='inny'&&(!zReki||(zReki===1?wyrazne(a,b):Math.abs(a.metry-b.metry)<=50&&Math.abs(a.czas-b.czas)<=5)))pary.push({osoba:ath,treningi:[a.trening,b.trening]})
    }
    biegi.set(ath,doDziennika)
  }

  // --- plany ---
  const plan=new Map([...osoby.keys()].map(k=>[k,[]]))
  for(const t of d.trainings){
    const o=osoby.get(t.athlete_id)
    if(!o){zapisz('trainings',t,brak(t.athlete_id));continue}
    if(wlasne.has(t.id)){zapisz('trainings',t,'z-one',o.ath);continue}
    const dz=data(t.date),autor=kim(t.coach_id)??(t.plan_source==='coach'&&!t.coach_id?osoby.get(o.trener):null)
    const nasz=autor?.jestTrenerem&&autor!==o,wlasna=!nasz&&(autor===o||!t.coach_id&&t.plan_source!=='coach')
    // Plan trenera wchodzi do kalendarza trenera, a własny do własnego. Plan od trenera, którego w One nie ma, zostaje w historii.
    const w=dz&&dz>=biezacy&&t.status==='planned'&&(nasz||wlasna)?jednostkaPlanu(t,{wlasna}):null
    plan.get(o.ath).push({t,dz,nasz,wlasna,trener:nasz?autor.ath:null,...w})
  }
  for(const [ath,lista] of plan){
    // Dzień wolny stoi w kalendarzu sam, a mobilność jest jedna. Trening ma pierwszeństwo przed odpoczynkiem, wcześniejszy zapis przed późniejszym.
    const dni=grupuj(lista.filter(x=>x.jednostka),x=>x.trener+'\n'+x.dz)
    for(const l of dni.values()){
      const jeden=typ=>l.filter(x=>x.jednostka?.typ===typ).sort((a,b)=>(ms(a.t.created_at)??0)-(ms(b.t.created_at)??0)||a.t.id.localeCompare(b.t.id))
      const wolne=jeden('Dzień wolny'),zbedne=[...(wolne.length<l.length?wolne:wolne.slice(1)),...jeden('Mobilność').slice(1)]
      for(const x of zbedne){delete x.jednostka;x.powod='zajety-dzien'}
    }
    for(const {t,dz,nasz,wlasna,trener,jednostka,powod,skrocony} of lista){
      if(powod)uwagi.planBezMiejsca[powod]=(uwagi.planBezMiejsca[powod]??0)+1
      if(jednostka&&skrocony)uwagi.skroconeOpisy++
      zapisz('trainings',t,jednostka?'kalendarz':'plan',ath)
      dopisz(ath,'plan',t.id,dz,{typ:napis(t.type),metry:wymiar(t.distance_km)||null,minuty:liczba(t.duration_min),tempo:napis(t.pace),tetno:napis(t.heart_rate),opis:napis(t.description),notatki:napis(t.notes),
        kroki:t.steps??null,rozpiska:rozpiska(t.steps),stan:napis(t.status),autor:nasz?'trener':t.plan_source==='generator'?'generator':'własny',powod,
        kalendarz:jednostka&&{data:dz,...jednostka,czas:ms(t.created_at)??teraz}},{stan:jednostka?wlasna?'plan-czeka':'czeka':'historia',trener})
    }
  }
  const jednostki=grupuj(d.training_plan_workouts,w=>w.plan_id),cykle=new Map(d.training_plans.map(p=>[p.id,p]))
  for(const p of d.training_plans){
    const o=osoby.get(p.athlete_id)
    zapisz('training_plans',p,o?'cykl':brak(p.athlete_id),o?.ath??null)
    if(o)dopisz(o.ath,'cykl',p.id,data(p.start_date)??data(p.created_at),{rodzaj:napis(p.plan_type),od:data(p.start_date),do:data(p.end_date),tygodni:liczba(p.weeks_count),stan:napis(p.status),
      cel:napis(p.target_race_type),czas:napis(p.target_time),metry:wymiar(p.total_distance_km)||null,
      dni:(jednostki.get(p.id)??[]).sort((a,b)=>String(a.date).localeCompare(String(b.date))||a.id.localeCompare(b.id)).map(w=>zwiezle({data:data(w.date),typ:napis(w.workout_type),tytul:napis(w.title),
        opis:napis(w.description),metry:wymiar(w.target_distance_km)||null,minuty:liczba(w.target_duration_min),tempo:napis(w.target_pace)}))})
  }
  for(const w of d.training_plan_workouts){
    const p=cykle.get(w.plan_id),o=p&&osoby.get(p.athlete_id)
    zapisz('training_plan_workouts',w,o?'cykl':p?brak(p.athlete_id):'puste',o?.ath??null)
  }
  for(const w of d.coach_workout_templates){
    const o=kim(w.coach_id)
    zapisz('coach_workout_templates',w,o?'szablon':'brak-osoby',o?.ath??null)
    if(o)dopisz(o.ath,'szablon',w.id,dzienW(ms(w.created_at)??teraz),{nazwa:napis(w.name),typ:napis(w.training_type),metry:wymiar(w.distance_km)||null,tempo:napis(w.target_pace),opis:napis(w.description)})
  }
  const dniSzablonu=grupuj(d.coach_week_template_workouts,w=>w.week_template_id),tygodnie=new Map(d.coach_week_templates.map(t=>[t.id,t]))
  for(const t of d.coach_week_templates){
    const o=kim(t.coach_id)
    zapisz('coach_week_templates',t,o?'szablon':'brak-osoby',o?.ath??null)
    if(o)dopisz(o.ath,'szablon',t.id,dzienW(ms(t.created_at)??teraz),{nazwa:napis(t.name),opis:napis(t.description),metry:wymiar(t.total_distance_km)||null,
      dni:(dniSzablonu.get(t.id)??[]).sort((a,b)=>a.day_of_week-b.day_of_week||a.id.localeCompare(b.id)).map(w=>zwiezle({dzien:w.day_of_week,tytul:napis(w.title),typ:napis(w.training_type),
        metry:wymiar(w.distance_km)||null,tempo:napis(w.target_pace),opis:napis(w.description)}))})
  }
  for(const w of d.coach_week_template_workouts){
    const o=kim(tygodnie.get(w.week_template_id)?.coach_id)
    zapisz('coach_week_template_workouts',w,o?'szablon':'brak-osoby',o?.ath??null)
  }

  // --- odznaki, zawody, wyniki, rekordy ---
  for(const a of [...d.achievements].sort((x,y)=>(ms(x.earned_at)??0)-(ms(y.earned_at)??0)||x.id.localeCompare(y.id))){
    const moje=odznaki.get(a.athlete_id),czas=ms(a.earned_at)
    if(!moje){zapisz('achievements',a,brak(a.athlete_id));continue}
    if(znaneOdznaki.has(a.badge_id)&&czas!==null){
      zapisz('achievements',a,moje.has(a.badge_id)?'powtorka':'odznaka',a.athlete_id)
      if(!moje.has(a.badge_id))moje.set(a.badge_id,czas)
    }else{
      zapisz('achievements',a,'odznaka-dawna',a.athlete_id)
      dopisz(a.athlete_id,'odznaka',a.id,dzienW(czas??teraz),{odznaka:a.badge_id})
    }
  }
  const wydarzenia=[],zawody=new Map()
  // Zapis i cel na zawody, które dopiero będą, wchodzą do jedynej listy startów One. Stara aplikacja zna dystans tylko z kalendarza zawodów.
  // Z nazwy go nie zgadujemy: taki cel One pokazuje przy startach i pyta osobę.
  const start=(ath,rekord,nazwa,dzien,r,stan,klucz=null)=>{
    const m=wymiar(r?.distance_km),metry=m>=100&&m<=1000000?m:null,n=napis(nazwa)?.replace(/[\s\u0000-\u001f\u007f]+/g,' ').slice(0,120).trim()
    return n&&dzien>=dzis?[{...rekord,start:zwiezle({id:skrot(['start',ath,r?.id??[n.toLowerCase(),dzien,...(klucz?[klucz]:[])]]).slice(0,32),zawody:r?'dawne/'+r.id:null,nazwa:n,dzien,metry,stan})},metry?{stan:'start-czeka'}:{}]:[rekord]
  }
  for(const r of d.races){
    const dz=data(r.date),ok=r.status==='approved'&&dz&&napis(r.name)
    zapisz('races',r,ok?'zawody':'niezatwierdzone')
    if(!ok)continue
    zawody.set(r.id,r)
    wydarzenia.push({rodzaj:'zawody',id:r.id,dzien:dz,dane:zwiezle({nazwa:napis(r.name),metry:wymiar(r.distance_km)||null,miejsce:napis(r.city)??napis(r.place),strona:/^https:\/\//.test(r.url_organizer??'')?r.url_organizer:null})})
  }
  for(const s of d.race_signups){
    const o=osoby.get(s.athlete_id),r=zawody.get(s.race_id)
    zapisz('race_signups',s,!o?brak(s.athlete_id):r?'zapis':'niezatwierdzone',o?.ath??null)
    if(o&&r)dopisz(o.ath,'zapis',s.id,data(r.date),...start(o.ath,{nazwa:napis(r.name),zawody:r.id,metry:wymiar(r.distance_km)||null},r.name,data(r.date),r,'zapisany'))
  }
  for(const w of d.wyniki_zgloszone){
    const o=osoby.get(w.athlete_id)
    zapisz('wyniki_zgloszone',w,o?'wynik':brak(w.athlete_id),o?.ath??null)
    if(o)dopisz(o.ath,'wynik',w.id,data(w.data),{nazwa:napis(w.nazwa_imprezy),miejsce:napis(w.miejscowosc),metry:wymiar(w.dystans_km)||null,czas:liczba(w.czas_s),oficjalny:liczba(w.oficjalny_czas_s),
      zawody:zawody.has(w.race_id)?w.race_id:null,stan:napis(w.stan)})
  }
  for(const o of osoby.values()){
    const a=o.wiersz
    for(const [k,nazwa] of [['pb_5k','5 km'],['pb_10k','10 km'],['pb_half','półmaraton'],['pb_marathon','maraton']]){
      const rok=liczba(a[k+'_year'])
      if(napis(a[k]))dopisz(o.ath,'rekord',k,rok>=1950&&rok<=2100?rok+'-01-01':dzienW(ms(a.created_at)??teraz),{dystans:nazwa,wynik:napis(a[k]),rok})
    }
    let cele=null
    try{cele=typeof a.race_goals==='string'?a.race_goals.trim()?JSON.parse(a.race_goals):null:a.race_goals??null}catch{uwagi.uszkodzoneCele.push(o.ath)}
    const lista=Array.isArray(cele)?cele.filter(c=>napis(c?.name)):[]
    if(!lista.length&&(napis(a.goal)||napis(a.target_race)))lista.push({name:napis(a.target_race)??napis(a.goal),date:a.target_date})
    const byly=new Set()
    for(const c of lista){
      // Ta sama nazwa i ten sam dzień w dwóch miastach to dwa biegi (S28). Zapis bez miejsca zachowuje dotychczasowy numer.
      const miejsce=napis(c.miejscowosc),klucz=napis(c.race_id)??napis(c.impreza_klucz)??miejsce
      const id=skrot([napis(c.name),data(c.date),...(klucz?[klucz]:[])]).slice(0,24)
      if(byly.has(id))continue
      byly.add(id)
      const r=zawody.get(c.race_id)
      dopisz(o.ath,'cel',id,data(c.date),...start(o.ath,{nazwa:napis(c.name),data:data(c.date),miejsce,zawody:r?r.id:null},r?.name??c.name,data(r?.date??c.date),r,'plan',klucz))
    }
    if(o.zegarek)dopisz(o.ath,'zegarek','intervals',dzienW(ms(a.intervals_connected_at)??teraz),{od:ms(a.intervals_connected_at)})
  }

  // --- społeczność ---
  const relacje=[],wpisy=[],komentarze=[],brawa=[],pojedynki=[],para=(a,b)=>[a,b].sort().join('/')
  const zablokowane=new Set()
  for(const b of d.blokady){
    const oba=osoby.has(b.blokujacy_id)&&osoby.has(b.zablokowany_id)
    const z=zapisz('blokady',b,oba?'blokada':brak(osoby.has(b.blokujacy_id)?b.zablokowany_id:b.blokujacy_id),oba?b.blokujacy_id:null)
    zablokowane.add(para(b.blokujacy_id,b.zablokowany_id))
    if(oba)relacje.push({z,id:'blok-'+skrot(z.klucz).slice(0,32),od:b.blokujacy_id,do:b.zablokowany_id,typ:'blok',kiedy:ms(b.created_at)??teraz})
  }
  const polaczone=new Set()
  for(const f of [...d.friendships].sort((a,b)=>Number(b.status==='accepted')-Number(a.status==='accepted')||(ms(a.created_at)??0)-(ms(b.created_at)??0)||a.id.localeCompare(b.id))){
    const [od,doKogo]=[f.requester_id,f.addressee_id],p=para(od,doKogo),oba=osoby.has(od)&&osoby.has(doKogo)
    const l=!oba?brak(osoby.has(od)?doKogo:od):!['accepted','pending'].includes(f.status)||od===doKogo?'odrzucone':zablokowane.has(p)?'zablokowana-para':polaczone.has(p)?'powtorka':f.status==='accepted'?'znajomi':'zaproszenie'
    const z=zapisz('friendships',f,l,oba?od:null)
    if(!['znajomi','zaproszenie'].includes(l))continue
    polaczone.add(p)
    relacje.push({z,id:f.id,od,do:doKogo,typ:l==='znajomi'?'znajomi':'zapros',kiedy:ms(f.created_at)??teraz})
  }
  const obserwowane=new Set()
  for(const f of d.follows){
    const [od,doKogo]=[f.follower_id,f.following_id],oba=osoby.has(od)&&osoby.has(doKogo),k=od+'/'+doKogo
    const l=!oba?brak(osoby.has(od)?doKogo:od):od===doKogo||obserwowane.has(k)?'powtorka':zablokowane.has(para(od,doKogo))?'zablokowana-para':'obserwacja'
    const z=zapisz('follows',f,l,oba?od:null)
    if(l!=='obserwacja')continue
    obserwowane.add(k)
    relacje.push({z,id:f.id,od,do:doKogo,typ:'obserwuj',kiedy:ms(f.created_at)??teraz})
  }
  // Czego dotyczy komentarz albo brawo, gdy wpisu tu nie ma: decyduje los osoby, do której wpis należy.
  const autorWpisu=new Map(d.wpisy.map(w=>[w.id,w.athlete_id])),czyjTrening=new Map(d.training_logs.map(l=>[l.id,l.athlete_id]))
  const brakCelu=ath=>ath===undefined?'brak-osoby':osoby.has(ath)?'puste':brak(ath)
  const wpisyPrzeniesione=new Map()
  for(const w of [...d.wpisy].sort((a,b)=>(ms(a.created_at)??0)-(ms(b.created_at)??0)||a.id.localeCompare(b.id))){
    const o=osoby.get(w.athlete_id),l=!o?brak(w.athlete_id):napis(w.tresc)?'wpis':'puste',z=zapisz('wpisy',w,l,o?.ath??null)
    if(l!=='wpis')continue
    if(w.zdjecie_sciezka)uwagi.wpisyZeZdjeciem++
    wpisyPrzeniesione.set(w.id,o.ath)
    // Wpis osoby z profilem prywatnym widziała dotąd tylko ona i jej trener. Nie pokazujemy go nikomu więcej.
    wpisy.push({z,id:w.id,autor:o.ath,kiedy:ms(w.created_at)??teraz,tresc:napis(w.tresc),widok:o.widok,ukryty:w.ukryty_at!=null})
  }
  for(const k of [...d.wpisy_komentarze].sort((a,b)=>(ms(a.created_at)??0)-(ms(b.created_at)??0)||a.id.localeCompare(b.id))){
    const o=osoby.get(k.athlete_id),l=!o?brak(k.athlete_id):!wpisyPrzeniesione.has(k.wpis_id)?brakCelu(autorWpisu.get(k.wpis_id)):napis(k.tresc)?'komentarz':'puste',z=zapisz('wpisy_komentarze',k,l,o?.ath??null)
    if(l==='komentarz')komentarze.push({z,id:k.id,wpis:k.wpis_id,autor:o.ath,kiedy:ms(k.created_at)??teraz,tresc:napis(k.tresc),ukryty:k.ukryty_at!=null})
  }
  const inneBrawa=new Map(),daneBrawa=new Set()
  for(const b of d.spolecznosc_brawa){
    const o=osoby.get(b.kto),komu=osoby.get(b.komu),cel=b.klucz.slice(2),k=b.kto+'/'+b.klucz
    const l=!o?brak(b.kto):!komu?brak(b.komu):daneBrawa.has(k)?'powtorka':b.klucz.startsWith('p:')?wpisyPrzeniesione.has(cel)?wpisyPrzeniesione.get(cel)!==o.ath?'brawo':'puste':brakCelu(autorWpisu.get(cel)):'reakcja'
    const z=zapisz('spolecznosc_brawa',b,l,l==='reakcja'?komu.ath:o?.ath??null)
    daneBrawa.add(k)
    if(l==='brawo')brawa.push({z,wpis:cel,kto:o.ath,kiedy:ms(b.utworzono)??teraz})
    if(l==='reakcja'&&!b.klucz.startsWith('t:'))inneBrawa.set(komu.ath,(inneBrawa.get(komu.ath)??0)+1)
  }
  for(const [ath,ile] of inneBrawa)dopisz(ath,'brawa','suma',dzis,{ile})
  for(const r of d.log_reactions){
    const kogo=wlascicielTreningu.get(r.log_id)
    zapisz('log_reactions',r,!osoby.has(r.athlete_id)?brak(r.athlete_id):kogo?'reakcja':brakCelu(czyjTrening.get(r.log_id)),kogo??null)
  }
  for(const p of d.duels){
    const [a,b]=[osoby.get(p.challenger_id),osoby.get(p.opponent_id)],start=ms(p.start_at),koniec=ms(p.end_at),znany=['km','count','pace_5k'].includes(p.type)&&a!==b
    const l=!a||!b?brak(a?p.opponent_id:p.challenger_id):p.status==='finished'&&znany&&start&&koniec?'pojedynek':p.status==='accepted'&&znany?'pojedynek-dawny':p.status==='pending'?'oczekujace':'odrzucone'
    const z=zapisz('duels',p,l,a?.ath??null)
    if(l==='pojedynek')pojedynki.push({z,id:p.id,od:a.ath,do:b.ath,tryb:p.type,dni:liczba(p.duration_days)??Math.max(1,Math.round((koniec-start)/DOBA)),start,koniec,a:liczba(p.challenger_score),b:liczba(p.opponent_score),
      wygrana:p.winner_id===a.ath?'autor':p.winner_id===b.ath?'adresat':null,kiedy:ms(p.created_at)??start})
    if(l==='pojedynek-dawny')for(const [ja,druga] of [[a,b],[b,a]])dopisz(ja.ath,'pojedynek',p.id,dzienW(start??teraz),{z:druga.imie,tryb:p.type,do:koniec&&dzienW(koniec)},{inny:druga.ath})
  }
  // --- rozmowy ---
  for(const m of d.messages){
    const o=osoby.get(m.athlete_id),tresc=wiadomosc(m.body)
    zapisz('messages',m,!o?brak(m.athlete_id):tresc?'wiadomosc':'puste',o?.ath??null)
    if(o&&tresc)dopisz(o.ath,'wiadomosc',m.id,dzienW(ms(m.sent_at)??teraz),{od:m.sender==='athlete'?'ja':'trener',...tresc,kiedy:ms(m.sent_at)})
  }
  for(const m of d.peer_messages){
    const [a,b]=[osoby.get(m.from_id),osoby.get(m.to_id)],tresc=wiadomosc(m.body)
    zapisz('peer_messages',m,!a||!b?brak(a?m.to_id:m.from_id):tresc?'wiadomosc':'puste',a?.ath??null)
    if(a&&b&&tresc)for(const [ja,druga] of a===b?[[a,b]]:[[a,b],[b,a]])dopisz(ja.ath,'rozmowa',m.id,dzienW(ms(m.sent_at)??teraz),{od:ja===a?'ja':druga.imie,z:druga.imie,...tresc,kiedy:ms(m.sent_at)},{inny:druga.ath})
  }
  for(const k of d.log_comments){
    const o=osoby.get(k.athlete_id),kogo=wlascicielTreningu.get(k.log_id),tresc=wiadomosc(k.body)
    zapisz('log_comments',k,!o?brak(k.athlete_id):!kogo?brakCelu(czyjTrening.get(k.log_id)):tresc?'komentarz-treningu':'puste',kogo??null)
    if(o&&kogo&&tresc)dopisz(kogo,'komentarz',k.id,dzienW(ms(k.created_at)??teraz),{od:o.ath===kogo?'ja':o.ath===osoby.get(kogo).trener?'trener':o.imie,...tresc,kiedy:ms(k.created_at),trening:k.log_id},{inny:o.ath===kogo?null:o.ath})
  }

  // --- akcje charytatywne: sumy liczyła stara baza, własną funkcją, w tej samej migawce ---
  const sumy=new Map(paczka.wyliczenia.akcje.map(a=>[a.akcja,a.km])),progi=grupuj(d.akcja_progi,p=>p.akcja_id),biegiAkcji=grupuj(d.akcja_biegi,b=>b.akcja_slug)
  const akcje=new Map(),bieg=new Map(d.akcja_biegi.map(b=>[b.id,b]))
  for(const a of d.akcje){
    const ok=a.testowa!==true&&a.wystartowala_at&&data(a.start)
    zapisz('akcje',a,ok?'akcja':'techniczna')
    if(!ok)continue
    akcje.set(a.id,a)
    const koniec=data(a.koniec)
    wydarzenia.push({rodzaj:'akcja',id:a.id,dzien:data(a.start),dane:zwiezle({nazwa:napis(a.nazwa),skrot:napis(a.slug),od:data(a.start),do:koniec,metry:wymiar(sumy.get(a.id)),cel:wymiar(a.cel_km)||null,stan:koniec&&koniec<dzis?'zakończona':data(a.start)>dzis?'przed startem':'trwa',
      naDzien:dzis,wyprawa:napis(a.wyprawa_cel_nazwa),progi:(progi.get(a.id)??[]).filter(p=>ms(p.przekroczony_at)).map(p=>({metry:wymiar(p.prog_km),kiedy:ms(p.przekroczony_at)})).sort((x,y)=>x.metry-y.metry),
      biegi:(biegiAkcji.get(a.slug)??[]).map(b=>zwiezle({nazwa:napis(b.nazwa),od:data(b.dzien_od),do:data(b.dzien_do),dystanse:b.dystanse_km??null,stan:napis(b.status)}))})})
  }
  const poSlug=new Map([...akcje.values()].map(a=>[a.slug,a]))
  for(const b of d.akcja_biegi)zapisz('akcja_biegi',b,poSlug.has(b.akcja_slug)?'akcja':'techniczna')
  for(const p of d.akcja_progi)zapisz('akcja_progi',p,akcje.has(p.akcja_id)?'akcja':'techniczna')
  for(const u of d.akcja_bieg_uczestnicy){
    const o=osoby.get(u.konto_id),b=bieg.get(u.bieg_id)
    zapisz('akcja_bieg_uczestnicy',u,u.rodzaj!=='ja'?'dziecko':!o?brak(u.konto_id):u.wycofany_at!=null?'odrzucone':b?'start':'techniczna',o?.ath??null)
    if(u.rodzaj==='ja'&&o&&b&&u.wycofany_at==null)dopisz(o.ath,'start',u.id,data(b.dzien_od),{nazwa:napis(b.nazwa),numer:liczba(u.numer),metry:wymiar(u.dystans_km??u.dystans_wlasny_km)||null,czas:liczba(u.wynik_s),
      przebiegnieto:wymiar(u.wynik_dystans_km)||null,ukonczono:ms(u.ukonczony_at),stan:napis(u.weryfikacja)})
  }
  const udzialy=new Map(),udzial=(ath,akcja)=>{const k=ath+'/'+akcja;if(!udzialy.has(k))udzialy.set(k,{ath,akcja,metry:0,start:false,stawka:null});return udzialy.get(k)}
  for(const [t,f] of [['akcja_startujacy',u=>{u.start=true}],['akcja_sponsorzy',(u,w)=>{u.stawka=liczba(w.stawka_gr)}]])for(const w of d[t]){
    const o=osoby.get(w.athlete_id),a=akcje.has(w.akcja_id)
    zapisz(t,w,!o?brak(w.athlete_id):a?'udzial':'techniczna',o?.ath??null)
    if(o&&a)f(udzial(o.ath,w.akcja_id),w)
  }
  for(const w of paczka.wyliczenia.wklady)if(osoby.has(w.zawodnik)&&akcje.has(w.akcja))udzial(w.zawodnik,w.akcja).metry=wymiar(w.km)
  for(const u of udzialy.values()){
    const a=akcje.get(u.akcja)
    dopisz(u.ath,'akcja',a.id,data(a.start),{nazwa:napis(a.nazwa),metry:u.metry||null,start:u.start,stawka:u.stawka})
  }

  const ile=WYCHODZACE.reduce((s,t)=>s+d[t].length,0)
  if(los.length!==ile)throw blad(500,'Bez losu zostało rekordów: '+(ile-los.length))
  return {teraz,dzis,godziny:godz,osoby:[...osoby.values()].map(({wiersz,...o})=>o),losOsoby,historia,biegi,
    odznaki:new Map([...odznaki].map(([k,m])=>[k,[...m].map(([id,czas])=>({id,czas})).sort((a,b)=>a.czas-b.czas||a.id.localeCompare(b.id))])),
    relacje,wpisy,komentarze,brawa,pojedynki,wydarzenia,los,uwagi,pary}
}
export function zestawienie(p){
  const wynik={}
  for(const l of p.los)((wynik[l.tabela]??={})[l.los]=(wynik[l.tabela][l.los]??0)+1)
  return wynik
}
