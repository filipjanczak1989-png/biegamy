import {csv,pobierz,NAGLOWKI,wierszePlanu} from './eksport.mjs'
import {klucz,km,czas,dodaj,dzienPl,dzienZRokiem,opis,ile} from './widok-planu.mjs'
import {POZABIEGOWE} from './rodzaje.mjs'
import {ics} from './wymiana.mjs'
import {siatka} from './widok-siatki.mjs'
import {osSezonu,ukladSezonu} from './widok-sezonu.mjs'

// Miesiąc, sezon, blok i droga do startu w jednym miejscu, razem ze zmianą wielu treningów naraz. Tydzień z pełnymi kartami zostaje wyżej.
// Układ i kolory należą do Astry II: ten plik daje strukturę, słowa i atrybuty data-*.
export const pole=(r,el)=>(nazwa,typ,o={})=>Object.assign(el(el(r,'label',nazwa),'input'),{type:typ,...o})
const pierwszy=d=>d.slice(0,8)+'01',ostatni=d=>new Date(Date.UTC(+d.slice(0,4),+d.slice(5,7),0)).toISOString().slice(0,10)
const miesiac=(d,n)=>new Date(Date.UTC(+d.slice(0,4),+d.slice(5,7)-1+n,1)).toISOString().slice(0,10)
const poniedzialek=d=>dodaj(d,-((new Date(d+'T00:00:00Z').getUTCDay()+6)%7))
const SKROT={wykonany:'zrobiony',niewykonany:'niezrobiony',zaplanowany:'w planie','brak danych':'bez danych',odpoczynek:'odpoczynek'}
const OPERACJE=[['przesun','Przesuń o dni'],['kopiuj','Skopiuj'],['objetosc','Zmień objętość'],['tempo','Zmień zadane tempo'],['zamien','Zamień rodzaj'],['usun','Usuń z planu']]
export const okresy=(t,o={})=>[['dzien','Dzień',t,t],['tydzien','Tydzień',poniedzialek(t),dodaj(poniedzialek(t),6)],['dwa','Dwa tygodnie',poniedzialek(t),dodaj(poniedzialek(t),13)],['miesiac','Miesiąc',pierwszy(t),ostatni(t)],['mezocykl','Cztery tygodnie',poniedzialek(t),dodaj(poniedzialek(t),27)],['kwartal','Trzy miesiące',pierwszy(t),ostatni(miesiac(t,2))],['sezon','Cały sezon',dodaj(poniedzialek(t),-84),dodaj(poniedzialek(t),279)],['rok','Rok',t.slice(0,4)+'-01-01',t.slice(0,4)+'-12-31'],
  ...(o.bloki??[]).map(b=>['blok:'+b.id,'Blok · '+b.nazwa,b.od,b.do]),...(o.starty??[]).filter(s=>s.dzien>=t).map(s=>['start:'+s.id,'Do startu · '+s.nazwa,poniedzialek(t),s.dzien])]
const krotko=j=>[j.typ+(j.odmiana?' ('+j.odmiana.toLowerCase()+')':''),j.metry?km(j.metry):j.sekundy?czas(j.sekundy):''].filter(Boolean).join(' ')

export async function widokOkresu(root,cel,{el,przycisk,lista,api},poZmianie=()=>{}){
  const zakres=cel?{cel}:{},dzis=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
  const miejsce=el(root,'section')
  miejsce.dataset.blok='okres'
  let wybor='miesiac',kotwica=dzis,zrodla={},zaznaczone=new Set()
  async function pokaz(co){
    if(!zrodla.bloki){
      const x=await api('kalendarzOkresu',{...zakres,od:dzis,do:dodaj(dzis,365)})
      zrodla={bloki:x.bloki,starty:x.starty}
    }
    const wszystkie=okresy(kotwica,zrodla),[,nazwa,od,koniec]=wszystkie.find(x=>x[0]===wybor)??wszystkie[0]
    const o=await api('kalendarzOkresu',{...zakres,od,do:dodaj(od,370)<koniec?dodaj(od,370):koniec})
    if(!miejsce.isConnected)return
    miejsce.replaceChildren()
    const belka=el(miejsce,'div','','wiersz'),w=lista(belka,'Okres kalendarza',okresy(kotwica,zrodla).map(x=>x.slice(0,2)),wybor)
    w.onchange=()=>przycisk.wykonaj(()=>{wybor=w.value;zaznaczone.clear();return pokaz()})
    if(!wybor.includes(':')){
      const krok={miesiac:n=>miesiac(kotwica,n),kwartal:n=>miesiac(kotwica,3*n),rok:n=>miesiac(kotwica,12*n),mezocykl:n=>dodaj(kotwica,28*n),sezon:n=>dodaj(kotwica,182*n),dzien:n=>dodaj(kotwica,n),tydzien:n=>dodaj(kotwica,7*n),dwa:n=>dodaj(kotwica,14*n)}[wybor]
      przycisk(belka,'Wcześniej',()=>{kotwica=krok(-1);zaznaczone.clear();return pokaz()})
      przycisk(belka,'Dziś',()=>{kotwica=dzis;zaznaczone.clear();return pokaz()})
      przycisk(belka,'Później',()=>{kotwica=krok(1);zaznaczone.clear();return pokaz()})
    }
    przycisk(belka,'Pobierz plan (CSV)',()=>{
      const l=wierszePlanu(o.dni)
      if(!l.length)return 'W tym okresie nie ma planu.'
      pobierz('plan-'+o.od+'.csv',csv(NAGLOWKI.plan,l))
      return 'Pobrano plan · '+l.length+'.'
    })
    przycisk(belka,'Pobierz do kalendarza (ICS)',()=>{
      const l=[...Object.entries(o.dni).flatMap(([d,x])=>x.plan.filter(j=>j.stan!=='odpoczynek').map(j=>({id:'plan-'+j.id,dzien:d,tytul:krotko(j),opis:[j.pora,SKROT[j.stan]].filter(Boolean).join(', ')}))),...o.starty.map(v=>({id:'start-'+v.id,dzien:v.dzien,tytul:'Start: '+v.nazwa,opis:km(v.metry)}))]
      if(!l.length)return 'W tym okresie nie ma planu.'
      pobierz('plan-'+o.od+'.ics',ics(l),'text/calendar;charset=utf-8')
      return 'Pobrano plik kalendarza · '+l.length+'. Późniejsze zmiany planu nie trafią do niego same.'
    })
    el(miejsce,'h3',nazwa+' · '+dzienZRokiem(o.od)+' – '+dzienZRokiem(o.do))
    const zmienialne=[]
    const mozna=(d,j)=>d>=o.dzis&&j.stan==='zaplanowany'||d>=o.dzis&&j.stan==='odpoczynek'
    const moja=j=>cel?!j.wlasny:!!j.wlasny
    if(o.tygodnie.length>9)osSezonu(miejsce,o,{el})
    else if(o.od!==o.do)siatka(miejsce,o,{el,przycisk,lista},{mozna,moja,upusc:(b,x,n,co)=>przenies(b,o,x,n,co)})
    if(cel&&o.tygodnie.length>9)ukladSezonu(miejsce,cel,{...o,starty:zrodla.starty},{el,przycisk,lista,api},async t=>{zrodla={};return pokaz(t)})
    for(const t of o.tygodnie){
      const r=el(miejsce,'details','','zapis'),s=el(r,'summary'),koniecT=dodaj(t.od,6)
      Object.assign(r.dataset,{tydzien:t.od,plan:t.bieg.planMetry,wykonano:t.bieg.metry})
      r.open=o.tygodnie.length<6||t.od<=o.dzis&&koniecT>=o.dzis
      s.textContent=dzienPl(t.od)+' – '+dzienPl(koniecT)+' · '+(t.plan.jednostek?'plan '+ile(t.plan.jednostek,'trening','treningi','treningów')+(t.bieg.planMetry?', '+km(t.bieg.planMetry)+' biegu':''):'bez planu')+(t.bieg.metry?' · zrobione '+km(t.bieg.metry)+' biegu':t.od<=o.dzis&&t.plan.jednostek?' · zrobione '+t.plan.wykonane+' z '+t.plan.jednostek:'')
      const wTyg=[]
      let dni=0
      for(let i=0;i<7;i++){
        const d=dodaj(t.od,i)
        if(d<o.od||d>o.do)continue
        const x=o.dni[d],starty=o.starty.filter(v=>v.dzien===d),dawne=o.dawne.filter(v=>v.data===d),przerwa=o.przerwy.filter(v=>v.od<=d&&v.do>=d)
        if(!x&&!starty.length&&!przerwa.length&&!dawne.length)continue
        const l=el(r,'div','','linia')
        l.dataset.dzien=d
        dni++
        el(l,'b',dzienPl(d))
        for(const v of starty)el(l,'span','Start · '+v.nazwa+' · '+km(v.metry)).dataset.start=''
        for(const v of przerwa)el(l,'span',v.rodzaj+(v.nazwa?' · '+v.nazwa:'')).dataset.przerwa=v.rodzaj
        for(const j of x?.plan??[]){
          const tresc=[krotko(j),j.pora,j.struktura?'ze strukturą':'',SKROT[j.stan],moja(j)?'':cel?'własny zawodnika':'od trenera'].filter(Boolean).join(' · ')
          if(!moja(j)||!mozna(d,j)){Object.assign(el(l,'span',tresc).dataset,{stan:j.stan});continue}
          const e=el(l,'label'),z=Object.assign(el(e,'input'),{type:'checkbox',checked:zaznaczone.has(j.id)})
          e.append(' '+tresc)
          e.dataset.stan=j.stan
          z.dataset.trening=j.id
          z.onchange=()=>{zaznaczone[z.checked?'add':'delete'](j.id);licz()}
          wTyg.push(z)
          zmienialne.push(z)
        }
        for(const v of dawne)el(l,'span','Z wcześniejszej współpracy · '+v.typ+(v.metry?' '+km(v.metry):v.minuty?' '+v.minuty+' min':'')).dataset.dawne=''
        for(const v of x?.poza??[])el(l,'span','Poza planem · '+(v.rodzaj??'bieg')+(v.metry?' · '+km(v.metry):' · '+czas(v.sekundy)))
      }
      if(!dni&&o.tygodnie.length>9&&!t.plan.jednostek&&!t.bieg.ile){r.remove();continue}
      if(!dni)r.open=false
      if(wTyg.length>1){
        const b=el(r,'button','Zaznacz cały tydzień')
        b.type='button'
        b.onclick=()=>{const pelny=wTyg.every(z=>z.checked);for(const z of wTyg){z.checked=!pelny;zaznaczone[pelny?'delete':'add'](+z.dataset.trening)}licz()}
      }
    }
    zaznaczone=new Set([...zaznaczone].filter(id=>zmienialne.some(z=>+z.dataset.trening===id)))
    const panel=el(miejsce,'section','','zapis'),stan=el(panel,'b')
    panel.dataset.blok='zmiana-wielu'
    const licz=()=>{stan.textContent=zaznaczone.size?'Zaznaczone treningi · '+zaznaczone.size:'Zaznacz treningi, żeby zmienić je razem'}
    licz()
    if(zmienialne.length)operacja(panel,o)
    else if(!o.sam)el(panel,'p','W tym okresie nie ma przyszłych treningów z '+(cel?'Twojego':'własnego')+' planu.','sub')
    if(o.zmiany.length){
      const h=el(miejsce,'details')
      el(h,'summary','Ostatnie wspólne zmiany · '+o.zmiany.length)
      for(const z of o.zmiany){
        const l=el(h,'div','','linia')
        el(l,'span',new Date(z.czas).toLocaleString('pl-PL',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Warsaw'})+' · '+(z.usuniecie?'usunięte ':'zmienione ')+ile(z.ile,'trening','treningi','treningów')+' · '+dzienPl(z.od)+(z.od===z.do?'':' – '+dzienPl(z.do)))
        if(z.mozna)przycisk(l,'Cofnij tę zmianę',async()=>{
          let c
          try{c=await api('cofnijZmiany',{...zakres,czas:z.czas,wersja:wersja(o)})}catch(e){if(e.message!=='409')throw e;await pokaz();return 'Nic nie cofnięto. Te treningi minęły albo ktoś je potem zmienił.'}
          await pokaz()
          await poZmianie()
          return 'Cofnięto · '+c.cofnieto+(c.zostalo?'. Bez zmian zostało · '+c.zostalo+', bo minęły albo ktoś je potem zmienił':'')+'.'
        })
      }
    }
    przerwy(o)
    return co
  }
  const wersja=o=>cel?o.wersje.trener:o.wersje.wlasny
  // Upuszczenie na siatce nic nie zapisuje. Pokazuje skutek i czeka na zatwierdzenie.
  async function przenies(b,o,{j,d},n,co='przesun'){
    const q={...zakres,wersja:wersja(o),id:[j.id],co,dni:n,...(co==='kopiuj'?{razy:1}:{})}
    let x
    try{x=await api('podgladZmian',q)}catch(e){if(e.message==='400')return 'Tego treningu nie da się tu położyć.';if(e.message!=='409')throw e;await pokaz();return 'Plan zmienił się w innym oknie. Spróbuj jeszcze raz.'}
    b.replaceChildren()
    if(!x.ile)return 'Nic się nie zmieni · '+(x.pominiete[0]?.powod??'')+'.'
    el(b,'b',krotko(j)+' · '+dzienPl(d)+(co==='kopiuj'?' · kopia na ':' → ')+dzienPl(dodaj(d,n)))
    const r=el(b,'div','','wiersz')
    przycisk(r,co==='kopiuj'?'Zatwierdź kopię':'Zatwierdź przeniesienie',async()=>{
      try{await api('zmienWiele',{...q,podpis:x.podpis})}catch(e){if(e.message!=='409')throw e;await pokaz();return 'Plan zmienił się po sprawdzeniu. Nic nie zapisano.'}
      await pokaz()
      await poZmianie()
      return co==='kopiuj'?'Skopiowano trening.':'Przeniesiono trening.'
    },'glowny').focus()
    przycisk(r,'Zostaw bez zmian',()=>{b.replaceChildren();return 'Nic nie zmieniono.'})
    return ''
  }
  function operacja(panel,o){
    const r=el(panel,'div','','wiersz'),p=pole(r,el),co=lista(r,'Co zrobić',OPERACJE,'przesun')
    const dni=p('Liczba dni (minus cofa)','number',{min:-366,max:366,step:1,value:1,required:true}),razy=p('Ile razy','number',{min:1,max:52,step:1,value:1,required:true})
    const procent=p('Nowa objętość w %','number',{min:30,max:200,step:1,value:90,required:true}),sekundy=p('Sekundy na km (minus przyspiesza)','number',{min:-120,max:120,step:1,value:-5,required:true})
    const typ=lista(r,'Nowy rodzaj',['Spokojny bieg','Długi bieg','Bieg ciągły','Regeneracja','Rower','Spacer','Trening siłowy','Joga i mobilność'].map(x=>[x,x]),'Spokojny bieg')
    const POLA={przesun:[dni],kopiuj:[dni,razy],objetosc:[procent],tempo:[sekundy],zamien:[typ],usun:[]}
    const ustaw=()=>{
      for(const x of [dni,razy,procent,sekundy,typ])x.closest('label').hidden=!POLA[co.value].includes(x)
      if(co.value==='kopiuj'&&dni.valueAsNumber<1)dni.value=7
      wynik.replaceChildren()
    }
    const akcje=el(panel,'div','','wiersz'),wynik=el(panel,'div')
    wynik.dataset.podglad=''
    wynik.setAttribute('aria-live','polite')
    co.onchange=()=>{if(co.value==='kopiuj')dni.value=7;ustaw()}
    ustaw()
    przycisk(akcje,'Sprawdź zmianę',async()=>{
      if(!zaznaczone.size)return 'Zaznacz co najmniej jeden trening.'
      if(!POLA[co.value].every(x=>x.reportValidity()))return 'Uzupełnij pola zmiany.'
      const n=x=>x.valueAsNumber,q={...zakres,wersja:wersja(o),id:[...zaznaczone],co:co.value,...{przesun:{dni:n(dni)},kopiuj:{dni:n(dni),razy:n(razy)},objetosc:{procent:n(procent)},tempo:{sekundy:n(sekundy)},zamien:{typ:typ.value},usun:{}}[co.value]}
      let x
      try{x=await api('podgladZmian',q)}catch(e){
        if(e.message==='400')return 'Ta zmiana nic nie zmienia albo wychodzi poza dozwolony zakres.'
        if(e.message!=='409')throw e
        await pokaz()
        return 'Plan zmienił się w innym oknie. Zaznacz treningi jeszcze raz.'
      }
      wynik.replaceChildren()
      el(wynik,'b','Zmieni się · '+x.ile+(x.pominietych?' · bez zmian zostanie · '+x.pominietych:''))
      for(const z of x.zmiany.slice(0,20))el(wynik,'p',z.decyzja==='odwołano'?'Usunięty · '+dzienPl(z.data)+' · '+opis(z):!z.przed?'Nowy · '+dzienPl(z.data)+' · '+opis(z):z.przed.data!==z.data?dzienPl(z.przed.data)+' → '+dzienPl(z.data)+' · '+opis(z):dzienPl(z.data)+' · '+opis(z.przed)+' → '+opis(z)).style.overflowWrap='anywhere'
      if(x.ile>20)el(wynik,'p','Pozostałych · '+(x.ile-20))
      for(const z of x.pominiete.slice(0,10))el(wynik,'p','Bez zmian · '+dzienPl(z.data)+' · '+z.typ+' · '+z.powod,'sub')
      if(x.ile)przycisk(wynik,'Zatwierdź zmianę',async()=>{
        try{x=await api('zmienWiele',{...q,podpis:x.podpis})}catch(e){if(e.message!=='409')throw e;await pokaz();return 'Plan zmienił się po sprawdzeniu. Nic nie zapisano.'}
        zaznaczone.clear()
        await pokaz()
        await poZmianie()
        return 'Zapisano · '+ile(x.ile,'trening','treningi','treningów')+'. Możesz to cofnąć niżej.'
      },'glowny')
      return ''
    })
  }
  function przerwy(o){
    const d=el(miejsce,'details','','reczny')
    d.dataset.blok='przerwy'
    el(d,'summary','Niedostępność, wyjazdy i obozy'+(o.przerwy.length?' · '+o.przerwy.length:''))
    for(const x of o.przerwy){
      const l=el(d,'div','','linia'),kolizje=Object.entries(o.dni).filter(([k,v])=>k>=x.od&&k<=x.do&&v.plan.some(j=>j.stan==='zaplanowany')).length
      el(l,'b',x.rodzaj+(x.nazwa?' · '+x.nazwa:'')).style.overflowWrap='anywhere'
      el(l,'span',dzienPl(x.od)+(x.od===x.do?'':' – '+dzienPl(x.do))+(kolizje?' · dni z treningiem w planie: '+kolizje:''))
      if(!cel)przycisk(l,'Usuń',async()=>{await api('zapiszTeczke',{rodzaj:'przerwa',id:x.id,wersja:x.wersja,dane:null});return pokaz('Usunięto.')}).setAttribute('aria-label','Usuń · '+x.rodzaj+' '+x.nazwa)
    }
    if(cel)return o.przerwy.length||el(d,'p','Zawodnik nie zapisał nic w tym okresie. Zobaczysz tu wpisy zrobione przy Twojej zgodzie na plan.','sub')
    const r=el(d,'div','','wiersz'),p=pole(r,el),rodzaj=lista(r,'Co planujesz',['Niedostępność','Wyjazd','Obóz'].map(x=>[x,x]),'Niedostępność')
    const od=p('Od dnia','date',{required:true,value:o.dzis}),doDnia=p('Do dnia','date',{required:true,value:o.dzis}),nazwa=p('Nazwa (opcjonalnie)','text',{maxLength:60}),id=klucz()
    el(d,'p','Plan się sam nie zmieni. Trener ze zgodą na plan zobaczy te dni. Nie wpisuj tu informacji o zdrowiu.','sub')
    przycisk(d,'Zapisz te dni',async()=>{
      if(![od,doDnia].every(x=>x.reportValidity())||od.value>doDnia.value)return 'Podaj poprawny okres.'
      await api('zapiszTeczke',{rodzaj:'przerwa',id,wersja:0,dane:{rodzaj:rodzaj.value,od:od.value,do:doDnia.value,nazwa:nazwa.value.trim()}})
      return pokaz('Zapisano.')
    },'glowny')
  }
  await pokaz()
}
