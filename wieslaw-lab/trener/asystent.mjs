// Wiesław jako asystent rzeczywistego trenera. Ta sama osobowość i ten sam silnik rozmowy: to jest dodatkowa warstwa poleceń,
// dostępna wyłącznie dla konta, któremu port danych przyznaje rolę trenera. Wiesław niczego tu nie liczy: liczby wykonania, interwałów
// i tygodnia przychodzą gotowe z One i z Cloud II przez port (kontrakt wieslaw-port-trenera-v1) razem z nazwą źródła.
// Zasady stałe:
//   - każde wskazanie ma uzasadnienie, zakres dat i źródło;
//   - widać tylko zawodników, którzy dali temu trenerowi zakres w One; osoba spoza listy „nie istnieje”, także w odmowie;
//   - polecenia grupowe w ogóle nie czytają danych o zdrowiu: port trenera nie ma takiej metody, więc nie da się ich ujawnić ani wprost,
//     ani pośrednio (kolejnością, wagą, „wpisem do sprawdzenia”). Zdrowie zawodnika to osobny widok One, poza tym modułem;
//   - raport jest szkicem, a plan propozycją: wysyła i zmienia wyłącznie trener przyciskiem. Wiesław nie ma metody „wyślij”.
import {plaski as plaskiOne} from '../../one/czeslaw/lokalne.mjs'
import {przesun,opisDnia} from '../rdzen/czas.mjs'
import {km,naKm,odmiana} from '../rdzen/sport.mjs'

export const KONTRAKT_PORTU='wieslaw-port-trenera-v1',KONTRAKT_SZKICU='wieslaw-szkic-raportu-v1',KONTRAKT_WSKAZANIA='wieslaw-wskazanie-v1'
export const METODY_PORTU=Object.freeze(['rola','podopieczni','plan','zmiany','wiadomosci','synchronizacja','tydzien','interwaly','podsumowanieGrupy'])
export const sprawdzPort=p=>METODY_PORTU.filter(m=>typeof p?.[m]!=='function').map(m=>'brak '+m)
export const PROGI=Object.freeze({planKonczySieDni:7,zmianyGodzin:48,bezSynchronizacjiDni:3,opuszczone:2,mowionych:5})
const czysty=t=>plaskiOne(String(t)).replace(/[^a-z0-9 ]/g,' ').replace(/ +/g,' ').trim()
const osob=n=>n+' '+odmiana(n,'osoba','osoby','osób')
const POLECENIA=[
  ['uwaga',/\bkto (?:dzis|dzisiaj|teraz)? ?wymaga (?:mojej )?uwagi|\bkim (?:sie )?(?:dzis |dzisiaj )?zajac|\bna kogo (?:dzis |dzisiaj )?(?:spojrzec|zwrocic uwage)|\bodprawa (?:grupy|trenerska)|\bco (?:slychac )?w grupie/],
  ['koniec-planu',/\bkomu (?:sie )?konczy (?:sie )?plan|\bkto(?:remu)? (?:nie ma|zostaje bez|konczy) plan\w*|\bczyj plan (?:sie )?konczy|\bplany (?:do przedluzenia|sie koncza)/],
  ['zmiany',/\bkto zmienil\w* (?:cos w )?(?:trening\w*|plan\w*)|\bzmian\w* (?:w )?(?:trening\w*|plan\w*)\b.*\b(?:48|godzin|ostatni\w*|wczoraj)|\bco (?:sie )?zmienilo w planach/],
  ['wiadomosci',/\b(?:ktorych|jakich|jakie|ile) wiadomosci\b.*\bnie (?:prze)?czytal\w*|\bnieprzeczytan\w* wiadomosci|\bkto (?:do mnie )?(?:pisal|napisal)|\bwiadomosci (?:bez odpowiedzi|do przeczytania)/],
  ['synchronizacja',/\bkto nie (?:z)?synchronizowal\w*|\b(?:brak|bez) synchronizacji|\bkto nie (?:wgral|przeslal|zgral) (?:trening\w*|dan\w*)|\bczyj zegarek (?:milczy|nie)/],
  ['interwaly',/\bporownaj\w* (?:wykonanie )?interwal\w*|\binterwal\w*\b.*\bporowna\w*|\bjak (?:im )?poszly interwaly/],
  ['tydzien',/\bpodsumowani\w* tygodnia (?:grupy|druzyny|zawodnikow)|\bpodsumuj (?:mi )?tydzien (?:grupy|druzyny)|\btydzien grupy\b|\bjak (?:grupa|druzyna) (?:prze)?pracowala/],
  ['szkic',/\b(?:szkic|projekt|wersj\w* robocz\w*) raportu|\bprzygotuj\w* raport (?:dla|o)\b|\bnapisz raport (?:dla|o)\b/],
  ['wyslij',/\bwyslij\w* (?:ten |to |mu |jej |im )?(?:raport|szkic|wiadomosc)|\b(?:zmien|przestaw|skroc|wydluz|usun|dopisz)\w* (?:\w+ )?(?:plan|trening)\w* (?:zawodni\w*|[a-z]+(?:owi|ce|ie|i)\b)/]]
export const polecenieTrenera=tekst=>{const p=czysty(tekst);return POLECENIA.find(([,wz])=>wz.test(p))?.[0]??null}

export function asystentTrenera({port,zegar=Date.now,dzis}){
  const braki=sprawdzPort(port)
  if(braki.length)throw Error('Port trenera niezgodny z kontraktem: '+braki.join(', '))
  const szkice=new Map
  let nr=0
  const teraz=()=>dzis??new Date(zegar()).toISOString().slice(0,10)
  const wsk=(z,powod,zakres,zrodlo,dodatki={})=>Object.freeze({kontrakt:KONTRAKT_WSKAZANIA,zawodnik:z.id,nazwa:z.nazwa,uzasadnienie:powod,zakres,zrodlo,...dodatki})
  const lista=(w,opis)=>{const pierwsze=w.slice(0,PROGI.mowionych).map(opis);return pierwsze.join(' ')+(w.length>PROGI.mowionych?' Na ekranie jeszcze: '+osob(w.length-PROGI.mowionych)+'.':'')}
  const wynik=(polecenie,tresc,wskazania=[],zakres=null,dodatki={})=>({polecenie,tresc,wskazania,zakres,zrodla:[...new Set(wskazania.map(w=>w.zrodlo))],...dodatki})
  // Zawodnik po imieniu, tylko spośród podopiecznych tego trenera. Brak trafienia nie zdradza, czy taka osoba w ogóle istnieje.
  const znajdz=(grupa,p)=>grupa.filter(z=>{const n=czysty(z.nazwa).split(' ');return n.some(c=>c.length>=3&&new RegExp('\\b'+c.slice(0,Math.max(3,c.length-2))+'\\w*').test(p))})

  function obsluz(trener,tekst){
    if(port.rola(trener)!=='trener')return wynik('odmowa','Te polecenia są dla trenera. Widzę tylko Twoje dane.')
    const pol=polecenieTrenera(tekst)
    if(!pol)return null
    const grupa=port.podopieczni(trener),d=teraz(),p=czysty(tekst)
    if(!grupa.length)return wynik(pol,'Nie masz teraz podopiecznych, którzy udostępnili Ci treningi.')
    if(pol==='wyslij')return wynik('odmowa','Tego nie robię sam. Raport mogę przygotować jako szkic, a zmianę planu jako propozycję: wysyłasz i zatwierdzasz Ty, przyciskiem na ekranie.')
    if(pol==='koniec-planu'){
      const od=przesun(d,1),doDnia=przesun(d,PROGI.planKonczySieDni+7),w=[]
      const przyszly=/\bprzyszl\w* tygodni\w*/.test(p),okno=przyszly?[przesun(d,7-((new Date(d+'T12:00:00Z').getUTCDay()+6)%7)),przesun(d,13-((new Date(d+'T12:00:00Z').getUTCDay()+6)%7))]:[od,przesun(d,PROGI.planKonczySieDni)]
      for(const z of grupa){const pl=port.plan(trener,z.id);if(pl?.koniec&&pl.koniec>=okno[0]&&pl.koniec<=okno[1])w.push(wsk(z,'plan kończy się '+opisDnia(pl.koniec,d)+' i nie ma jeszcze kolejnego',{od:okno[0],do:okno[1]},pl.zrodlo,{koniec:pl.koniec}))}
      w.sort((a,b)=>a.koniec<b.koniec?-1:1)
      return wynik(pol,w.length?(przyszly?'Plan kończy się w przyszłym tygodniu: ':'Plan kończy się w ciągu tygodnia: ')+osob(w.length)+'. '+lista(w,x=>x.nazwa+': '+x.uzasadnienie+'.'):'W tym oknie nikomu plan się nie kończy.',w,{od:okno[0],do:okno[1]})
    }
    if(pol==='zmiany'){
      const od=zegar()-PROGI.zmianyGodzin*3600000,w=[]
      for(const z of grupa)for(const zm of port.zmiany(trener,z.id,{od}))w.push(wsk(z,(zm.kto==='zawodnik'?'sam(a) zmienił(a) trening':'zmiana wprowadzona przez trenera')+' na '+opisDnia(zm.dzien,d)+': '+zm.opis,{od:new Date(od).toISOString(),do:new Date(zegar()).toISOString()},zm.zrodlo,{czas:zm.czas}))
      w.sort((a,b)=>b.czas-a.czas)
      return wynik(pol,w.length?'Zmiany treningów w ostatnich '+PROGI.zmianyGodzin+' godzinach: '+w.length+'. '+lista(w,x=>x.nazwa+': '+x.uzasadnienie+'.'):'W ostatnich '+PROGI.zmianyGodzin+' godzinach nikt nie zmienił treningu.',w,{od:new Date(od).toISOString(),do:new Date(zegar()).toISOString()})
    }
    if(pol==='wiadomosci'){
      const znani=new Map(grupa.map(z=>[z.id,z])),m=port.wiadomosci(trener).filter(x=>!x.przeczytana&&znani.has(x.od)).sort((a,b)=>a.czas-b.czas)
      // Treści wiadomości Wiesław nie czyta na głos w odprawie: mówi, od kogo i od kiedy czekają.
      const w=m.map(x=>wsk(znani.get(x.od),'nieprzeczytana wiadomość z '+opisDnia(new Date(x.czas).toISOString().slice(0,10),d),{od:new Date(x.czas).toISOString(),do:new Date(zegar()).toISOString()},x.zrodlo,{wiadomosc:x.id,czas:x.czas}))
      return wynik(pol,w.length?'Masz '+w.length+' '+odmiana(w.length,'nieprzeczytaną wiadomość','nieprzeczytane wiadomości','nieprzeczytanych wiadomości')+'. Najdłużej czeka: '+lista(w,x=>x.nazwa+' ('+x.uzasadnienie.replace('nieprzeczytana wiadomość z ','')+').'):'Wszystkie wiadomości od podopiecznych masz przeczytane.',w,w.length?{od:w[0].zakres.od,do:w[0].zakres.do}:null)
    }
    if(pol==='synchronizacja'){
      const w=[]
      for(const z of grupa){const s=port.synchronizacja(trener,z.id),dni=s?.ostatnia?Math.floor((zegar()-s.ostatnia)/86400000):null
        if(dni===null||dni>=PROGI.bezSynchronizacjiDni)w.push(wsk(z,dni===null?'zegarek nie został jeszcze ani razu zsynchronizowany':'ostatnia synchronizacja '+dni+' dni temu'+(s.zaplanowaneOdTamtejPory?', a w planie było od tego czasu '+s.zaplanowaneOdTamtejPory+' '+odmiana(s.zaplanowaneOdTamtejPory,'trening','treningi','treningów'):''),{od:s?.ostatnia?new Date(s.ostatnia).toISOString():null,do:new Date(zegar()).toISOString()},s?.zrodlo??'one/synchronizacja',{dni:dni??Infinity}))}
      w.sort((a,b)=>b.dni-a.dni)
      return wynik(pol,w.length?'Bez synchronizacji zegarka od co najmniej '+PROGI.bezSynchronizacjiDni+' dni: '+osob(w.length)+'. '+lista(w,x=>x.nazwa+': '+x.uzasadnienie+'.'):'Wszyscy synchronizowali zegarek w ostatnich '+PROGI.bezSynchronizacjiDni+' dniach.',w,{od:przesun(d,-PROGI.bezSynchronizacjiDni),do:d})
    }
    if(pol==='interwaly'){
      const wybrani=znajdz(grupa,p),kto=wybrani.length?wybrani:grupa,zakres={od:przesun(d,-7),do:d},w=[],bez=[]
      for(const z of kto){const i=port.interwaly(trener,z.id,zakres);if(i)w.push(wsk(z,i.powtorzen+' powtórzeń, średnio '+naKm(i.tempoSrednie)+(i.cel?', cel '+naKm(i.cel.od)+' do '+naKm(i.cel.do)+', w celu '+i.wCelu+' z '+i.powtorzen:', bez zapisanego celu')+(i.kompletnosc<1?', pomiar z '+Math.round(i.kompletnosc*100)+'% treningu':''),{od:i.dzien,do:i.dzien},i.zrodlo,{dane:i}));else bez.push(z.nazwa)}
      // Kolejność według gotowej liczby z Cloud II (ile powtórzeń w celu), bez własnej oceny formy.
      w.sort((a,b)=>(b.dane.cel?b.dane.wCelu/b.dane.powtorzen:-1)-(a.dane.cel?a.dane.wCelu/a.dane.powtorzen:-1))
      return wynik(pol,w.length?'Interwały z ostatnich 7 dni: '+osob(w.length)+'. '+lista(w,x=>x.nazwa+': '+x.uzasadnienie+'.')+(bez.length?' Bez interwałów w tym czasie: '+(bez.length<=3?bez.join(', '):osob(bez.length))+'.':'')+' To zestawienie pomiarów, nie ocena formy.':'W ostatnich 7 dniach nie widzę u nich interwałów z pomiarem.',w,zakres,{bezDanych:bez})
    }
    if(pol==='tydzien'){
      const pon=przesun(d,-((new Date(d+'T12:00:00Z').getUTCDay()+6)%7)),zakres={od:pon,do:d},g=port.podsumowanieGrupy(trener,zakres),w=[]
      for(const z of grupa){const t=port.tydzien(trener,z.id,zakres);if(t&&t.zaplanowane-t.wykonane>=PROGI.opuszczone)w.push(wsk(z,'wykonane '+t.wykonane+' z '+t.zaplanowane+' zaplanowanych treningów',zakres,t.zrodlo,{brak:t.zaplanowane-t.wykonane}))}
      w.sort((a,b)=>b.brak-a.brak)
      return wynik(pol,'Tydzień grupy ('+pon+' do '+d+'): '+osob(g.osob)+', wykonane '+g.wykonane+' z '+g.zaplanowane+' zaplanowanych treningów, razem '+km(g.metry)+'. '+(w.length?'Najwięcej zaległości: '+lista(w,x=>x.nazwa+' ('+x.uzasadnienie+').'):'Nikt nie ma dwóch lub więcej opuszczonych treningów.')+' Liczby pochodzą z dziennika One.',w,zakres,{grupa:g})
    }
    if(pol==='szkic'){
      const kto=znajdz(grupa,p)
      if(kto.length!==1)return wynik(pol,kto.length?'To imię pasuje do kilku osób: '+kto.slice(0,5).map(z=>z.nazwa).join(', ')+'. Dla kogo ma być raport?':'Nie mam takiej osoby wśród Twoich podopiecznych. Podaj imię i nazwisko zawodnika, który udostępnił Ci treningi.')
      const z=kto[0],pon=przesun(d,-((new Date(d+'T12:00:00Z').getUTCDay()+6)%7)),zakres={od:pon,do:d},t=port.tydzien(trener,z.id,zakres),i=port.interwaly(trener,z.id,{od:przesun(d,-7),do:d}),pl=port.plan(trener,z.id)
      const akapity=['Cześć '+z.nazwa.split(' ')[0]+', krótkie podsumowanie tygodnia ('+pon+' do '+d+').']
      if(t)akapity.push('Wykonane treningi: '+t.wykonane+' z '+t.zaplanowane+', razem '+km(t.metry)+'.')
      if(i)akapity.push('Interwały ('+opisDnia(i.dzien,d)+'): '+i.powtorzen+' powtórzeń, średnio '+naKm(i.tempoSrednie)+(i.cel?', w celu '+i.wCelu+' z '+i.powtorzen:'')+'.')
      if(pl?.koniec)akapity.push('Obecny plan kończy się '+opisDnia(pl.koniec,d)+'.')
      akapity.push('[Miejsce na Twoją ocenę i zalecenia: tego nie piszę za trenera.]')
      const id='szkic-'+(++nr),szkic={kontrakt:KONTRAKT_SZKICU,id,trener,zawodnik:z.id,nazwa:z.nazwa,stan:'szkic',wymagaZatwierdzenia:true,wyslany:false,zakres,tresc:akapity.join('\n\n'),zrodla:[t?.zrodlo,i?.zrodlo,pl?.zrodlo].filter(Boolean),zakresTresci:'treningi',utworzony:zegar()}
      szkice.set(id,szkic)
      return wynik(pol,'Szkic raportu dla: '+z.nazwa+' jest gotowy na ekranie. Zawiera liczby z tego tygodnia i puste miejsce na Twoją ocenę. Nic nie zostało wysłane: wyślesz go sam, przyciskiem, po przeczytaniu.',[wsk(z,'szkic raportu tygodniowego',zakres,szkic.zrodla.join(', ')||'one/dziennik')],zakres,{szkic:{...szkic}})
    }
    // „Kto dziś wymaga mojej uwagi?”: zebrane powody organizacyjne, od najpilniejszych. Żadnych danych o zdrowiu.
    const zakres={od:przesun(d,-7),do:przesun(d,PROGI.planKonczySieDni)},nieprz=new Map
    for(const m of port.wiadomosci(trener))if(!m.przeczytana)nieprz.set(m.od,(nieprz.get(m.od)??0)+1)
    const w=[]
    for(const z of grupa){
      const powody=[],zr=new Set,dodaj=(waga,t,z0)=>{powody.push([waga,t]);zr.add(z0)}
      if(nieprz.has(z.id))dodaj(4,nieprz.get(z.id)+' '+odmiana(nieprz.get(z.id),'nieprzeczytana wiadomość','nieprzeczytane wiadomości','nieprzeczytanych wiadomości'),'one/wiadomosci')
      const t=port.tydzien(trener,z.id,{od:przesun(d,-7),do:d});if(t&&t.zaplanowane-t.wykonane>=PROGI.opuszczone)dodaj(3,'w 7 dni wykonane '+t.wykonane+' z '+t.zaplanowane+' treningów',t.zrodlo)
      const zm=port.zmiany(trener,z.id,{od:zegar()-PROGI.zmianyGodzin*3600000}).filter(x=>x.kto==='zawodnik');if(zm.length)dodaj(2,'zmiana treningu przez zawodnika w ostatnich '+PROGI.zmianyGodzin+' godzinach',zm[0].zrodlo)
      const pl=port.plan(trener,z.id);if(pl?.koniec&&pl.koniec>=d&&pl.koniec<=przesun(d,PROGI.planKonczySieDni))dodaj(2,'plan kończy się '+opisDnia(pl.koniec,d),pl.zrodlo)
      const sy=port.synchronizacja(trener,z.id),dni=sy?.ostatnia?Math.floor((zegar()-sy.ostatnia)/86400000):null;if(dni===null||dni>=PROGI.bezSynchronizacjiDni)dodaj(1,dni===null?'brak synchronizacji zegarka':'zegarek bez synchronizacji od '+dni+' dni',sy?.zrodlo??'one/synchronizacja')
      if(powody.length){powody.sort((a,b)=>b[0]-a[0]);w.push(wsk(z,powody.map(x=>x[1]).join('; '),zakres,[...zr].join(', '),{waga:powody.reduce((a,x)=>a+x[0],0),powodow:powody.length}))}
    }
    w.sort((a,b)=>b.waga-a.waga||a.nazwa.localeCompare(b.nazwa,'pl'))
    return wynik('uwaga',w.length?'Dziś uwagi wymaga '+osob(w.length)+' z '+grupa.length+'. '+lista(w,x=>x.nazwa+': '+x.uzasadnienie+'.'):'Dziś nikt z '+grupa.length+' podopiecznych nie wymaga szczególnej uwagi.',w,zakres)
  }
  return Object.freeze({obsluz,
    szkice:trener=>[...szkice.values()].filter(s=>s.trener===trener).map(s=>({...s})),
    // Zatwierdzenie szkicu: tylko autor i tylko z przycisku. Zwraca zlecenie dla gospodarza; samą wysyłkę wykonuje One.
    zatwierdzSzkic(id,{trener,przycisk,tresc}={}){
      const s=szkice.get(id)
      if(!s||s.trener!==trener||przycisk!==true||s.stan!=='szkic')return null
      s.stan='zatwierdzony';s.zatwierdzony=zegar();if(typeof tresc==='string'&&tresc.trim())s.tresc=tresc.slice(0,4000)
      return Object.freeze({kontrakt:KONTRAKT_SZKICU,id,zawodnik:s.zawodnik,tresc:s.tresc,zatwierdzony:s.zatwierdzony,wyslijPrzez:'one'})
    }})
}
