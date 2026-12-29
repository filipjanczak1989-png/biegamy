// Every Second Counts: 93 dni historii dwóch syntetycznych kont na prawdziwym serwerze One (HTTP, SQLite, sterowany zegar).
// „Filip” to konto ania, „Kasia” to konto ela ze świata testowego: żadnych prawdziwych osób ani danych. Historia powstaje z generatora o stałym ziarnie.
// Obok serwera rośnie lista „prawdy”. Na końcu każda liczba z dziennika, analizy, trendów, raportu okresu i danych Wiesława
// jest porównana z niezależnym kalkulatorem policzonym na tej liście.
import {swiat} from '../convergence/swiat-fit.mjs'
import * as K from './kalkulator.mjs'
import {los} from './egzamin.mjs'
// Na bazie (BEFORE) kontraktu jeszcze nie ma: wiersz dostaje wtedy wynik „brak funkcji”.
const {daneOTempie}=await import('../kontrakt-wieslawa.mjs').catch(()=>({}))
export const TERAZ=Date.parse('2027-01-13T17:00:00Z'),DZIS='2027-01-13',START='2026-10-12',DNI=93
const J=x=>JSON.stringify(x)
const dzienWarszawy=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw',year:'numeric',month:'2-digit',day:'2-digit'})
const dzienZ=utc=>dzienWarszawy.format(utc),plus=(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*86400000).toISOString().slice(0,10)
const pon=d=>plus(d,-((new Date(d+'T12:00:00Z').getUTCDay()+6)%7)),zegar=s=>{s=Math.round(s);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
const GRUPA={Rower:'rower','Trening siłowy':'sila',Spacer:'inne','Joga i mobilność':'inne','Pływanie':'inne'}
// Poziom sportowy: Filip biega 5 razy w tygodniu około 4:45/km, Kasia 3 razy około 6:30/km i więcej chodzi.
const OSOBY={Filip:{konto:'ania',ziarno:1989,tempo:285,plan:['Spokojny','Interwały',null,'Spokojny','Tempo',null,'Długi'],km:[9,8,0,10,8,0,19]},
  Kasia:{konto:'ela',ziarno:1991,tempo:390,plan:[null,'Spokojny',null,'Spokojny',null,'Spokojny','Długi'],km:[0,5,0,6,0,5,9]}}
export function historia(o){
  const r=los(o.ziarno),cal=(a,b)=>a+Math.floor(r()*(b-a+1)),l=[]
  for(let i=0;i<DNI;i++){
    const d=plus(START,i),nr=i%7,rodzaj=o.plan[nr],choroba=i>=40&&i<45
    if(rodzaj&&!choroba){
      const metry=o.km[nr]*1000+cal(-8,8)*50,szybciej={Spokojny:1,'Długi':1.04,Tempo:.9,'Interwały':.86}[rodzaj],czas=Math.round(metry/1000*o.tempo*szybciej*(1+(r()-.5)*.06)),tryb=r()
      // Pomiar ruchu: zwykle z postojami, czasem równy całości, czasem zero (zegarek bez stopera) albo brak.
      const ruch=tryb<.55?czas-cal(5,240):tryb<.65?czas:tryb<.75?0:tryb<.9?null:undefined
      l.push({co:'bieg',utc:Date.parse(d+'T06:00:00Z')+cal(0,90)*60000,metry,czas,ruch,rodzaj})
      // Dwa treningi w ciągu dnia: krótkie rozbieganie wieczorem.
      if(r()<.12)l.push({co:'bieg',utc:Date.parse(d+'T16:30:00Z'),metry:3000+cal(0,20)*100,czas:cal(900,1300),ruch:null,rodzaj:'Regeneracja'})
    }
    if(r()<(o.konto==='ela'?.3:.15)){const rodz=['Rower','Trening siłowy','Spacer','Joga i mobilność','Pływanie'][cal(0,4)];l.push({co:'aktywnosc',dzien:d,rodzaj:rodz,minuty:cal(20,95),metry:{Rower:cal(8,40)*1000,Spacer:cal(2,9)*1000,'Pływanie':cal(4,20)*100}[rodz]??null})}
  }
  // Biegi na granicach doby: noc zmiany czasu na zimowy (25.10.2026), północ sylwestrowa, ostatni dzień miesiąca.
  l.push({co:'bieg',utc:Date.parse('2026-10-24T22:30:00Z'),metry:6000,czas:Math.round(6*o.tempo),ruch:null,rodzaj:'Spokojny'},{co:'bieg',utc:Date.parse('2026-10-25T00:30:00Z'),metry:4000,czas:Math.round(4*o.tempo)+30,ruch:Math.round(4*o.tempo),rodzaj:'Spokojny'},
    {co:'bieg',utc:Date.parse('2026-10-25T23:30:00Z'),metry:5000,czas:Math.round(5*o.tempo),ruch:0,rodzaj:'Spokojny'},{co:'bieg',utc:Date.parse('2026-11-30T22:59:00Z'),metry:5000,czas:Math.round(5*o.tempo)+61,ruch:Math.round(5*o.tempo),rodzaj:'Spokojny'},
    {co:'bieg',utc:Date.parse('2026-12-31T22:45:00Z'),metry:5000,czas:Math.round(5*o.tempo),ruch:null,rodzaj:'Start'},{co:'bieg',utc:Date.parse('2026-12-31T23:30:00Z'),metry:2027,czas:Math.round(2.027*o.tempo)+15,ruch:Math.round(2.027*o.tempo),rodzaj:'Spokojny'})
  return l.sort((a,b)=>(a.utc??Date.parse(a.dzien+'T12:00:00Z'))-(b.utc??Date.parse(b.dzien+'T12:00:00Z')))
}
const wPrawdzie=w=>w.co==='bieg'?{grupa:'bieg',rodzaj:w.rodzaj,dzien:dzienZ(w.utc),metry:w.metry,czas:w.czas,ruch:w.ruch??null}:{grupa:GRUPA[w.rodzaj],rodzaj:w.rodzaj,dzien:w.dzien,metry:w.metry,czas:w.minuty*60,ruch:null}
// Wzorzec danych Wiesława: te same okresy policzone tutaj z listy prawdy.
function wzorzecWieslawa(l){
  const okres=(od,ko)=>{const x=l.filter(w=>w.dzien>=od&&w.dzien<=ko);return {od,do:ko,treningow:x.length,...K.zbior(x)}},t=pon(DZIS)
  return {ostatnie7dni:okres(plus(DZIS,-6),DZIS),biezacyTydzien:okres(t,DZIS),poprzedniTydzien:okres(plus(t,-7),plus(t,-1)),ostatnie30dni:okres(plus(DZIS,-29),DZIS),poprzednie30dni:okres(plus(DZIS,-59),plus(DZIS,-30))}
}
export async function symulacja(t){
  const x=await swiat(t,{teraz:TERAZ,srodowisko:{beta:'Zamknięta Beta'}}),{s}=x,w=[],zdarzenia={}
  const dodaj=(osoba,obszar,miara,oczekiwane,wynik)=>w.push({nr:w.length+1,warstwa:'Symulacja 90 dni',nazwa:osoba+' · '+obszar,miara,oczekiwane:J(oczekiwane),wynik:J(wynik),zgodne:J(oczekiwane)===J(wynik)})
  const licz=(o,k)=>{zdarzenia[o]??={};zdarzenia[o][k]=(zdarzenia[o][k]??0)+1}
  const stan={}
  for(const [imie,o] of Object.entries(OSOBY)){
    let sesja=await x.wejdz(o.konto);const prawda=[],r=los(o.ziarno+7),wersja=async()=>(await s.ok('porownaj',{},sesja)).wersja
    const zapisz=async z=>z.co==='bieg'?s.post('zapiszReczny',{utc:z.utc,metry:z.metry,czas:z.czas,rodzaj:z.rodzaj,...(z.ruch===undefined?{}:{ruch:z.ruch}),wersja:await wersja(),potwierdzam:true},sesja)
      :s.post('zapiszAktywnosc',{id:z.id,wersja:0,rodzaj:z.rodzaj,dzien:z.dzien,minuty:z.minuty,metry:z.metry},sesja)
    const koryguj=async(id,operacja,dane={})=>s.post('koryguj',{id,dostawca:'reczny',wersja:await wersja(),operacja,...dane},sesja)
    let nr=0
    for(const z of historia(o)){
      if(z.co==='aktywnosc')z.id=(o.konto==='ania'?'a':'e')+String(++nr).padStart(31,'0')
      const odp=await zapisz(z);if(odp.s!==200)throw Error(imie+': zapis odrzucony '+odp.s+' '+J(z))
      const p={...wPrawdzie(z),id:odp.j.id,aktywny:true,zrodlo:z};prawda.push(p);licz(imie,z.co==='bieg'?'biegi zapisane':'aktywności poza biegiem')
      if(z.co!=='bieg')continue
      const los1=r()
      if(los1<.05){const metry=z.metry+500;if((await koryguj(p.id,'dystans',{metry})).s===200){p.metry=metry;licz(imie,'korekty dystansu')}else licz(imie,'korekty dystansu odrzucone')}
      else if(los1<.10){const czas=z.czas+120,ruch=z.czas-30;if((await koryguj(p.id,'opis',{opis:{nazwa:'',czas,ruch}})).s===200){p.czas=czas;p.ruch=ruch;licz(imie,'korekty czasu')}else licz(imie,'korekty czasu odrzucone')}
      else if(los1<.14){if((await koryguj(p.id,'wycofaj')).s===200){p.aktywny=false;licz(imie,'wycofania')}}
      else if(los1<.17){if((await koryguj(p.id,'wycofaj')).s===200&&(await koryguj(p.id,'przywroc')).s===200)licz(imie,'wycofania z przywróceniem');else throw Error('przywrócenie odrzucone')}
      // Ponowny zapis tego samego biegu (drugi import, podwójne dotknięcie): serwer ma rozpoznać powtórzenie.
      else if(los1<.24){const drugi=await zapisz(z);if(drugi.s===200&&drugi.j.powtorzenie===true&&drugi.j.id===p.id)licz(imie,'powtórzenia rozpoznane');else{licz(imie,'powtórzenia NIEROZPOZNANE');prawda.push({...p,id:drugi.j?.id})}}
      // Restart serwera w połowie historii.
      if(prawda.length===40){await x.restart();sesja=await x.wejdz(o.konto);licz(imie,'restarty serwera')}
    }
    stan[imie]={o,prawda,sesja:()=>sesja,ustaw:v=>sesja=v}
  }
  const obraz=async(imie,sesja,cel)=>{
    const q=cel?{cel}:{},strony=[];let od=0
    while(od!==undefined){const tr=await s.ok('treningi',{...q,...(od?{od}:{})},sesja);strony.push(...tr.wpisy);od=tr.dalej}
    return {wpisy:strony,analiza:await s.ok('analiza',q,sesja),tyg:(await s.ok('trendy',{...q,skala:'tydzien',ile:14},sesja)).okresy,mies:(await s.ok('trendy',{...q,skala:'miesiac',ile:4},sesja)).okresy,lata:(await s.ok('trendy',{...q,skala:'rok',ile:2},sesja)).okresy,
      raporty:await Promise.all(['2026-10-15','2026-11-15','2026-12-15','2027-01-05'].map(dzien=>s.ok('raportOkresu',{...q,rodzaj:'miesiac',dzien},sesja))),zakres:await s.ok('raportOkresu',{...q,rodzaj:'zakres',od:START,do:DZIS},sesja)}
  }
  // Restart w trakcie historii drugiej osoby unieważnia sesję pierwszej, więc każdy loguje się od nowa.
  const przed={};for(const imie of Object.keys(OSOBY)){stan[imie].ustaw(await x.wejdz(stan[imie].o.konto));przed[imie]=await obraz(imie,stan[imie].sesja())}
  await x.restart()
  for(const [imie,{o,prawda,ustaw}] of Object.entries(stan)){
    const sesja=await x.wejdz(o.konto);ustaw(sesja)
    const ob=await obraz(imie,sesja),l=prawda.filter(p=>p.aktywny).map(({id,aktywny,zrodlo,...p})=>p),wOkresie=(od,ko)=>l.filter(p=>p.dzien>=od&&p.dzien<=ko),d=(a,m,o2,wy)=>dodaj(imie,a,m,o2,wy)
    d('restart','po ponownym uruchomieniu serwera te same liczby w dzienniku, analizie, trendach i raportach',J(przed[imie]),J(ob))
    // Dziennik.
    const klucz=p=>[p.dzien,p.grupa,p.rodzaj,p.metry,p.czas,p.ruch??null].join('|')
    d('dziennik','lista aktywnych wpisów (dzień, grupa, rodzaj, dystans, czas, czas ruchu)',l.map(klucz).sort(),ob.wpisy.map(klucz).sort())
    d('dziennik','wycofane biegi nie są na liście aktywnych',[],prawda.filter(p=>!p.aktywny).map(p=>p.id).filter(id=>ob.wpisy.some(e=>e.id===id)))
    const biegi=l.filter(p=>p.grupa==='bieg')
    d('dziennik','suma kilometrów i czasu biegów',[K.sumyBiegow(l).metry,biegi.reduce((n,p)=>n+p.czas,0)],[ob.wpisy.filter(e=>e.grupa==='bieg').reduce((n,e)=>n+e.metry,0),ob.wpisy.filter(e=>e.grupa==='bieg').reduce((n,e)=>n+e.czas,0)])
    // Trendy: tygodnie, miesiące (zmiana miesiąca i roku), lata.
    for(const [nazwa,okresy] of [['tydzień',ob.tyg],['miesiąc',ob.mies],['rok',ob.lata]])for(const p of okresy){const podst=K.podstawaSerii(okresy.map(q=>wOkresie(q.od,q.do)))
      const x2=wOkresie(p.od,p.do),sp=x2.filter(e=>e.grupa==='bieg'&&e.rodzaj==='Spokojny'),inne=x2.filter(e=>e.grupa!=='bieg')
      d('trendy · '+nazwa+' '+p.od,'biegi, tempo spokojne, obciążenie, inne aktywności, kontrakt tempa',[K.sumyBiegow(x2),K.tempoSpokojne(x2,podst),K.obciazenie(x2),{ile:inne.length,czas:inne.reduce((n,e)=>n+e.czas,0)},K.zbior(sp)],[p.bieg,p.tempoSpokojne,p.obciazenie,p.inne,p.pomiarSpokojnych])
    }
    // Raport okresu: cztery miesiące i cały zakres.
    for(const rap of [...ob.raporty,ob.zakres]){
      const p=rap.okres,x2=wOkresie(p.od,p.do),z=K.zbior(x2),g=p.grupy
      d('raport okresu '+p.od+' – '+p.do,'tempo okresu, kontrakt tempa, obciążenie, sumy grup',[{biegow:z.calkowite.biegow,metry:z.calkowite.metry,czas:z.calkowite.sekundy,wRuchu:{biegow:z.wRuchu.biegow,metry:z.wRuchu.metry,czas:z.wRuchu.sekundyCalkowite,sekundy:z.wRuchu.sekundy}},z,K.obciazenie(x2),
        ['bieg','rower','sila','inne'].map(k=>{const y=x2.filter(e=>e.grupa===k);return [y.length,y.reduce((n,e)=>n+e.czas,0),y.reduce((n,e)=>n+(e.metry??0),0)]})],[p.tempo,p.pomiar,p.obciazenie,['bieg','rower','sila','inne'].map(k=>[g[k].ile,g[k].czas,g[k].metry])])
    }
    // Profil: ostatnie 12 pełnych tygodni przed bieżącym.
    const ko=plus(pon(DZIS),-1),od=plus(ko,1-84),okno=wOkresie(od,ko),ob12=okno.filter(e=>e.grupa==='bieg'),pr=ob.analiza.profil
    d('profil','okno, liczba biegów, kilometry na tydzień, tempo spokojne, kontrakt tempa',[od,ko,ob12.length,Math.round(K.sumyBiegow(okno).metry/12),K.tempoSpokojne(okno),K.zbior(ob12.filter(e=>e.rodzaj==='Spokojny'))],[pr.od,pr.do,pr.biegow,pr.metryTygodnia,pr.tempoSpokojne,pr.pomiarSpokojnych])
    d('analiza','12 tygodni: punkty, treningi i kilometry',ob.analiza.tygodnie.map(tg=>{const y=wOkresie(tg.od,tg.do);return [tg.od,K.obciazenie(y).punkty,y.length,K.sumyBiegow(y).metry]}),ob.analiza.tygodnie.map(tg=>[tg.od,tg.punkty,tg.treningi,tg.metry]))
    // Dane Wiesława: kontrakt policzony z dziennika serwera wobec wzorca z listy prawdy.
    const dane=daneOTempie?daneOTempie({wpisy:ob.wpisy,dzis:DZIS}):{okresy:'!brak funkcji'},wz=wzorzecWieslawa(l)
    d('dane Wiesława','pięć okresów kontraktu',wz,dane.okresy)
    const m=wz.ostatnie30dni,p0=wz.poprzednie30dni,kier=(a,b)=>{const u=K.ulamek(BigInt(Math.round(a.sekundy*100))*BigInt(Math.round(b.metry*1000)),1n),v=K.ulamek(BigInt(Math.round(b.sekundy*100))*BigInt(Math.round(a.metry*1000)),1n);return u[0]<v[0]?'szybciej':u[0]>v[0]?'wolniej':'bez zmiany'}
    d('dane Wiesława','czy szybciej niż miesiąc temu: tempo całkowite i w ruchu',[[m.calkowite.tempo,p0.calkowite.tempo,kier(m.calkowite,p0.calkowite)],[m.wRuchu.tempo,p0.wRuchu.tempo,kier(m.wRuchu,p0.wRuchu),m.kompletnosc.pelna&&p0.kompletnosc.pelna]],
      (c=>c?[[c.calkowite.teraz,c.calkowite.wczesniej,c.calkowite.kierunek],[c.wRuchu.teraz,c.wRuchu.wczesniej,c.wRuchu.kierunek,c.wRuchu.pelnyPomiar]]:'!brak funkcji')(dane.miesiacDoMiesiaca))
    // Odpowiedź Wiesława (warstwa RC8-01, bez modelu): liczby w zdaniu muszą być tymi z kalkulatora.
    const gr=K.zbior(wOkresie('2026-12-01','2026-12-31')),tresc=(await s.ok('czeslaw',{tekst:'Jakie miałem średnie tempo w grudniu?',miejsce:'ogolne',powierzchnia:'one',tylkoRozmowa:true},sesja)).tresc
    d('odpowiedź Wiesława','grudzień: tempo całkowite, tempo w ruchu i liczba biegów z pomiarem w zdaniu',[zegar(gr.calkowite.tempo)+'/km',zegar(gr.wRuchu.tempo)+'/km',gr.calkowite.biegow+' bieg',gr.wRuchu.biegow+' z '+gr.calkowite.biegow],[zegar(gr.calkowite.tempo)+'/km',zegar(gr.wRuchu.tempo)+'/km',gr.calkowite.biegow+' bieg',gr.wRuchu.biegow+' z '+gr.calkowite.biegow].map(f=>tresc.includes(f)?f:'brak „'+f+'” w: '+tresc))
    const post=(await s.ok('czeslaw',{tekst:'Ile czasu straciłem na postojach w grudniu?',miejsce:'ogolne',powierzchnia:'one',tylkoRozmowa:true},sesja)).tresc,hms=sek=>sek>=3600?Math.floor(sek/3600)+':'+String(Math.floor(sek%3600/60)).padStart(2,'0')+':'+String(sek%60).padStart(2,'0'):zegar(sek)
    d('odpowiedź Wiesława','grudzień: czas postojów w zdaniu','postoje '+hms(gr.postoje.sekundy),post.includes('postoje '+hms(gr.postoje.sekundy))?'postoje '+hms(gr.postoje.sekundy):post)
    stan[imie].ob=ob;stan[imie].aktywne=l
  }
  // Rozdzielność kont i widok trenera.
  const [f,k]=[stan.Filip,stan.Kasia]
  dodaj('Filip i Kasia','rozdzielność','żaden wpis jednej osoby nie jest w dzienniku drugiej',[0,0],[f.ob.wpisy.filter(e=>k.prawda.some(p=>p.id===e.id)).length,k.ob.wpisy.filter(e=>f.prawda.some(p=>p.id===e.id)).length])
  dodaj('Filip i Kasia','rozdzielność','sumy kilometrów są różne i każda zgadza się z własną historią',[K.sumyBiegow(f.aktywne).metry,K.sumyBiegow(k.aktywne).metry,true],[f.ob.zakres.okres.tempo.metry+0,k.ob.zakres.okres.tempo.metry+0,f.ob.zakres.okres.tempo.metry!==k.ob.zakres.okres.tempo.metry])
  const trener=await x.wejdz('piotr','trener')
  for(const [imie,st] of Object.entries(stan)){
    const a=await s.ok('analiza',{cel:st.o.konto},trener),r=await s.ok('raportOkresu',{cel:st.o.konto,rodzaj:'zakres',od:START,do:DZIS},trener)
    dodaj(imie,'widok trenera','trener widzi te same liczby profilu i raportu co zawodnik',J([st.ob.analiza.profil,st.ob.zakres.okres.tempo,st.ob.zakres.okres.pomiar,st.ob.zakres.okres.obciazenie]),J([a.profil,r.okres.tempo,r.okres.pomiar,r.okres.obciazenie]))
  }
  return {wiersze:w,zdarzenia,liczby:Object.fromEntries(Object.entries(stan).map(([imie,st])=>[imie,{wpisow:st.prawda.length,aktywnych:st.aktywne.length,biegow:st.aktywne.filter(p=>p.grupa==='bieg').length,km:K.sumyBiegow(st.aktywne).metry/1000,zakres:K.zbior(st.aktywne)}]))}
}
