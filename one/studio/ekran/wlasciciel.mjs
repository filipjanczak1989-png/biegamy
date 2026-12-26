// Ekrany właściciela, menedżera, administratora i technika oraz panel platformy.
import {klucz,dzisiaj,dodaj,poniedzialek,dzien,chwila,godzina,minuty,ile,liczba,DNI,RODZAJE,nazwaZ,krotko} from './wspolny.mjs'
import {kolumny,paski,linie} from './wykresy.mjs'

const miesiac=m=>new Date(m+'-01T12:00Z').toLocaleDateString('pl-PL',{timeZone:'UTC',month:'long',year:'numeric'})
const poprzedni=(m,n)=>new Date(Date.UTC(Number(m.slice(0,4)),Number(m.slice(5))-1+n,1,12)).toISOString().slice(0,7)
const lokalizacje=n=>n.o.lokalizacje.filter(l=>!l.zamknieta).map(l=>[l.id,l.nazwa])
const gdzie=(n,id)=>n.o.lokalizacje.find(l=>l.id===id)?.nazwa??id
const filtr=(n,p)=>n.o.lokalizacje.length>1?n.wybor(p,'Lokalizacja',[['','Wszystkie'],...lokalizacje(n)],n.arg?.lokalizacja??'',v=>n.idz(n.ekran,{...n.arg,lokalizacja:v||undefined})):null

export async function pulpit(n,m){
  n.ekran='Pulpit'
  const q=n.arg?.lokalizacja?{lokalizacja:n.arg.lokalizacja}:{},[d,start,wyg,opieka]=await Promise.all([n.os('pulpit',q),n.kim==='W'?n.os('start'):null,n.os('wygasajace'),n.ma('opieka')?n.os('opieka'):[]])
  const brak=start?.kroki.filter(x=>!x.gotowe)??[]
  if(brak.length){
    const k=n.karta(m,'Uruchomienie studia · '+(start.kroki.length-brak.length)+' z '+start.kroki.length)
    const l=n.el(k,'ul','','studio-lista')
    for(const x of brak){const w=n.el(l,'li');n.el(n.el(w,'div'),'b',x.nazwa);n.guzik(w,'Przejdź',()=>n.idz(x.ekran))}
    if(brak.some(x=>['stanowiska','oferta'].includes(x.id))&&n.o.lokalizacje.length){
      const r=n.rozwin(k,'Zacznij od gotowego zestawu')
      n.el(r,'p','Zestaw dokłada stanowiska i ofertę, których jeszcze nie masz. Niczego nie zmienia ani nie usuwa.')
      for(const s of start.szablony){const x=n.el(r,'div');n.el(x,'h3',s.nazwa);n.el(x,'p',[...s.stanowiska,...s.oferta].join(', '));n.guzik(x,'Użyj zestawu · '+s.nazwa,async()=>{const w=await n.os('szablon',{id:s.id,lokalizacja:lokalizacje(n)[0][0]});return n.odswiez('Dodano · '+w.dodano)})}
    }
  }
  filtr(n,n.el(m,'div','','studio-pasek'))
  n.miary(m,[['Wejścia dzisiaj',d.wejsciaDzis],['Aktywni w 28 dni',d.osoby28,'z '+d.klienci+' klientów'],['Kończące się karnety',d.wygasajace,'w ciągu 14 dni'],['Otwarte zgłoszenia',d.zgloszen],['Stanowiska do użycia',(d.stanowisk-d.niedostepnych)+' z '+d.stanowisk]])
  const s=n.el(m,'div','','studio-siatka')
  const dz=n.karta(s,'Dzisiaj w studiu')
  if(!d.dzis.length)n.pusto(dz,'Dziś nie ma zajęć w kalendarzu.')
  const l=n.el(dz,'ul','','studio-lista')
  for(const z of d.dzis){
    const w=n.el(l,'li'),t=n.el(w,'div');n.el(t,'b',z.godzina+' · '+z.nazwa);n.el(t,'small',(z.prowadzi??'Bez prowadzącego')+' · zapisani '+z.zapisani+' z '+z.limit)
    n.chip(w,z.odwolany?'odwołane':z.trwa?'trwa':z.obecni?'obecni '+z.obecni:'czeka',z.odwolany?'zle':z.trwa?'trwa':z.obecni?'dobrze':'')
  }
  const w=n.karta(s,'Wejścia w tygodniach')
  kolumny(w,n,{opis:'Wejścia w ostatnich ośmiu tygodniach',jednostka:'wejść',naglowek:'Tydzień',dane:d.tygodnie.map(x=>({e:dzien(x.od,{day:'numeric',month:'short'}),v:x.wejscia,o:'tydzień od '+dzien(x.od)+', osób '+x.osoby}))})
  const p=n.karta(s,'Najpełniejsze zajęcia')
  if(d.popularnosc.length)paski(p,n,{opis:'Wypełnienie zajęć',dane:d.popularnosc.map(x=>({e:DNI[x.dzien]+' '+x.godzina+' · '+x.nazwa,v:x.wypelnienie,o:'zapisanych '+x.zapisanych+' na '+x.miejsc+' miejsc'+(x.oczekujacych?', w kolejce '+x.oczekujacych:'')}))})
  else n.pusto(p,'Pojawią się po pierwszych zajęciach.')
  const st=n.karta(s,'Wykorzystanie stanowisk')
  if(d.stanowiska.length)paski(st,n,{opis:'Wykorzystanie stanowisk w 28 dni',dane:d.stanowiska.map(x=>({e:x.nazwa,v:x.procent,o:'zajęte '+(Math.round(x.minuty/6)/10).toLocaleString('pl-PL')+' h z godzin otwarcia przez 28 dni'}))})
  else n.pusto(st,'Dodaj stanowiska w zakładce Obiekt.')
  const g=n.karta(s,'O której przychodzą')
  kolumny(g,n,{opis:'Wejścia według godziny w ostatnich 28 dniach',jednostka:'wejść',naglowek:'Godzina',dane:d.godziny.map((v,i)=>({e:String(i),v,o:godzina(i*60)+'–'+godzina(i*60+60)})).slice(5,23)})
  const r=n.karta(s,'Kto wraca w następnym miesiącu')
  if(d.retencja.some(x=>x.osob))paski(r,n,{opis:'Retencja klientów',dane:d.retencja.filter(x=>x.osob).map(x=>({e:miesiac(x.miesiac),v:x.procent,o:x.procent===null?'następny miesiąc jeszcze trwa':'wróciło '+x.wrocilo+' z '+x.osob}))})
  else n.pusto(r,'Policzymy to, gdy minie pierwszy pełny miesiąc.')
  if(wyg.length){
    const k=n.karta(s,'Karnety na finiszu'),u=n.el(k,'ul','','studio-lista')
    for(const x of wyg.slice(0,8)){const e=n.el(u,'li'),t=n.el(e,'div');n.el(t,'b',x.nazwa);n.el(t,'small',x.karnet+' · do '+dzien(x.do)+(x.zostalo===null?'':' · wejść '+x.zostalo));if(x.nastepny)n.chip(e,'ma następny','dobrze');else n.guzik(e,'Kartoteka',()=>n.idz('Klienci',{konto:x.konto}))}
  }
  if(opieka.length)powroty(n,s,opieka)
}
// Wspólna karta dla pulpitu i recepcji.
export function powroty(n,s,lista){
  const k=n.karta(s,'Warto się odezwać'),u=n.el(k,'ul','','studio-lista')
  n.el(k,'p','Dłuższa przerwa niż zwykły rytm tej osoby. Nikt nie wyśle wiadomości za Ciebie.').after(u)
  if(lista.length>8)n.el(k,'p','Pierwszych 8 osób z '+lista.length+'. Po odnotowaniu rozmowy pojawi się następna.','sub')
  for(const x of lista.slice(0,8)){
    const e=n.el(u,'li'),t=n.el(e,'div');n.el(t,'b',x.nazwa);n.el(t,'small','zwykle co '+ile(x.rytm,'dzień','dni','dni')+', teraz przerwa '+ile(x.bezWizyty,'dzień','dni','dni'))
    n.guzik(e,'Rozmowa odbyta',async()=>{await n.os('odnotujKontakt',{konto:x.konto,wynik:'rozmowa'});return n.odswiez('Zapisano. Wrócimy do tej osoby najwcześniej za trzy tygodnie.')})
    n.guzik(e,'Później',async()=>{await n.os('odnotujKontakt',{konto:x.konto,wynik:'pozniej'});return n.odswiez('Odłożono na trzy tygodnie.')})
  }
}
export async function raporty(n,m){
  n.ekran='Raporty'
  const mies=n.arg?.miesiac??dzisiaj().slice(0,7),dni=n.arg?.dni??28,lok=n.arg?.lokalizacja?{lokalizacja:n.arg.lokalizacja}:{}
  const [r,akt]=await Promise.all([n.os('raport',{miesiac:mies,...lok}),n.os('aktywnosc',{dni,...lok})])
  const p=n.el(m,'div','','studio-pasek')
  n.guzik(p,'Wcześniej',()=>n.idz('Raporty',{...n.arg,miesiac:poprzedni(mies,-1)}))
  n.el(p,'strong',miesiac(mies))
  if(mies<dzisiaj().slice(0,7))n.guzik(p,'Później',()=>n.idz('Raporty',{...n.arg,miesiac:poprzedni(mies,1)}))
  filtr(n,p)
  const plik=async q=>{const w=await n.os('eksport',{...q,...lok});n.pobierz(w.nazwa,w.tresc);return 'Zapisano plik · '+w.nazwa}
  n.guzik(p,'Pobierz raport (CSV)',()=>plik({rodzaj:'miesiac',miesiac:mies}),'glowny')
  n.guzik(p,'Pobierz kończące się karnety (CSV)',()=>plik({rodzaj:'wygasajace'}))
  if(r.niepelny)n.el(m,'p','Miesiąc jeszcze trwa, więc liczby się zmienią.')
  n.miary(m,[['Wejścia',r.wejscia,'miesiąc wcześniej '+r.poprzednio],['Osoby',r.osoby,'pierwszy raz '+r.nowe],['Wizyt na osobę',liczba(r.srednioNaOsobe)],['Wypełnienie zajęć',r.wypelnienie===null?'—':r.wypelnienie+'%',r.terminow+' terminów, odwołane '+r.odwolanych],['Wydane karnety',r.karnetyWydane],['Zgłoszenia',r.zgloszenia.nowe,'zamknięte '+r.zgloszenia.zamkniete]])
  const k=n.karta(m,'Wejścia dzień po dniu')
  kolumny(k,n,{opis:'Wejścia w dniach miesiąca',jednostka:'wejść',naglowek:'Dzień',dane:r.dni.map(x=>({e:String(Number(x.dzien.slice(8))),v:x.wejscia,o:dzien(x.dzien)}))})
  const z=n.karta(m,'Zajęcia')
  if(r.popularnosc.length)n.tabela(z,['Zajęcia','Terminy','Zapisani','Obecni','W kolejce','Wypełnienie'],r.popularnosc.map(x=>[DNI[x.dzien]+' '+x.godzina+' · '+x.nazwa,x.terminow,x.zapisanych+' z '+x.miejsc,x.obecnych,x.oczekujacych,x.wypelnienie===null?'—':x.wypelnienie+'%']),'Popularność zajęć')
  else n.pusto(z,'W tym miesiącu nie było zajęć.')
  const a=n.karta(m,'Aktywność klientów'),pa=n.el(a,'div','','studio-pasek')
  for(const d of [7,28,90]){const b=n.guzik(pa,d+' dni',()=>n.idz('Raporty',{...n.arg,dni:d}));b.setAttribute('aria-pressed',String(d===dni))}
  n.tabela(a,['Klient','Wizyty w okresie','Razem','Ostatnio',''],akt.map(x=>[x.nazwa,x.wizyty,x.razem,x.ostatnio?dzien(x.ostatnio)+(x.dniTemu?', '+ile(x.dniTemu,'dzień','dni','dni')+' temu':', dziś'):'jeszcze nie był(a)',c=>n.guzik(c,'Kartoteka',()=>n.idz('Klienci',{konto:x.konto}))]),'Aktywność klientów')
  n.el(m,'p','Raport liczy wejścia i miejsca. Treningów, tętna i samopoczucia klientów właściciel nie widzi.')
}
const ETYKIETY={klienci:'Klienci na start',nowiMiesiecznie:'Nowi w miesiącu',odejsciaProcent:'Odchodzi w miesiącu, %',wizytyMiesiecznie:'Wizyt na osobę w miesiącu',cenaWejscia:'Cena wejścia, zł',cenaMiesiac:'Karnet miesięczny, zł',cenaRok:'Umowa roczna, zł za miesiąc',cenaTrening:'Trening z trenerem, zł',treningiProcent:'Dokupuje trening, %',kosztyStale:'Koszty stałe, zł za miesiąc',kosztWizyty:'Koszt jednej wizyty, zł',sezonowosc:'Wahania sezonowe, %'}
export async function modele(n,m){
  const p=await n.os('model'),zl=x=>liczba(x)+' zł'
  n.el(m,'p',p.podpis,'studio-syntetyczne')
  n.el(m,'p','Porównaj cztery sposoby sprzedaży na tych samych założeniach. Liczby startowe są wymyślone. Wpisz swoje i sprawdź, co się zmieni.')
  const w=n.karta(m,'Wynik miesięczny w ciągu dwóch lat')
  linie(w,n,{opis:'Symulowany wynik miesięczny czterech modeli',etykiety:p.modele[0].wiersze.map(x=>x.miesiac),serie:p.modele.map(x=>({nazwa:x.nazwa,v:x.wiersze.map(y=>y.wynik)})),jednostka:'zł'})
  const t=n.karta(m,'Razem po 24 miesiącach')
  n.tabela(t,['Model','Przychód','Koszty','Wynik','Zakres prognozy','Pierwszy miesiąc na plusie'],p.modele.map(x=>[x.nazwa,zl(x.razem.przychod),zl(x.razem.koszty),zl(x.razem.wynik),zl(x.zakres[0])+' do '+zl(x.zakres[1]),x.pierwszyMiesiacNaPlusie===null?'nie w tym okresie':x.pierwszyMiesiacNaPlusie+'.']),'Porównanie modeli')
  for(const x of p.modele){const d=n.el(t,'p');n.el(d,'b',x.nazwa+'. ');d.append(x.opis)}
  const f=n.karta(m,'Założenia')
  n.formularz(f,Object.entries(p.zalozenia).map(([k,v])=>({n:k,e:ETYKIETY[k],t:'liczba',v,min:0})),'Przelicz',async z=>{await n.os('model',{zalozenia:z});return n.odswiez('Przeliczono symulację.')})
  n.guzik(f,'Pobierz symulację (CSV)',async()=>{const e=await n.os('eksport',{rodzaj:'model'});n.pobierz(e.nazwa,e.tresc);return 'Zapisano plik · '+e.nazwa})
  n.el(f,'p','Nowi klienci i odejścia w każdym modelu to hipotezy: umowa roczna trzyma dłużej, ale trudniej ją zacząć. Zakres pokazuje wynik przy zapisach o jedną piątą gorszych i lepszych.')
}
export async function zespol(n,m){
  const od=n.arg?.od??poniedzialek(dzisiaj()),szef=['W','M'].includes(n.kim),[zm,os]=await Promise.all([n.os('zmiany',{od,do:dodaj(od,6)}),szef?n.os('personel'):null])
  const p=n.el(m,'div','','studio-pasek')
  n.guzik(p,'Poprzedni tydzień',()=>n.idz('Zespół',{od:dodaj(od,-7)}))
  n.el(p,'strong',dzien(od,{day:'numeric',month:'short'})+' – '+dzien(dodaj(od,6),{day:'numeric',month:'short'}))
  n.guzik(p,'Następny tydzień',()=>n.idz('Zespół',{od:dodaj(od,7)}))
  const g=n.el(m,'div','','studio-tydzien')
  for(let i=0;i<7;i++){
    const d=dodaj(od,i),l=zm.filter(z=>z.dzien===d),k=n.el(g,'div','',(d===dzisiaj()?'dzis ':'')+(l.length?'':'pusty'))
    n.el(k,'h3',dzien(d))
    for(const z of l){
      const x=n.el(k,'div','','studio-termin');n.el(x,'b',z.nazwa);n.el(x,'span',godzina(z.od)+'–'+godzina(z.do)+(z.moja?' · Twoja zmiana':''))
      if(n.o.lokalizacje.length>1)n.el(x,'span',gdzie(n,z.lokalizacja))
      if(szef&&d>=dzisiaj())n.guzik(x,'Usuń',async()=>{await n.os('usunZmiane',{id:z.id});return n.odswiez('Usunięto zmianę.')})
    }
  }
  if(!zm.length)n.pusto(m,'W tym tygodniu nikt nie ma jeszcze zmiany.')
  if(!szef)return
  const f=n.karta(m,'Dodaj zmianę')
  n.formularz(f,[{n:'konto',e:'Osoba',t:'wybor',o:os.map(x=>[x.konto,x.nazwa])},{n:'lokalizacja',e:'Miejsce',t:'wybor',o:lokalizacje(n)},{n:'dzien',e:'Dzień',t:'data',v:od>dzisiaj()?od:dzisiaj(),min:dzisiaj()},{n:'od',e:'Od',t:'godzina',v:'08:00'},{n:'do',e:'Do',t:'godzina',v:'16:00'},{n:'tygodnie',e:'Ile tygodni z rzędu',t:'liczba',v:1,min:1,max:12}],'Dodaj zmianę',async q=>{const w=await n.os('dodajZmiane',q);return n.odswiez('Dodane zmiany · '+w.dodano)})
  const k=n.karta(m,'Ludzie'),funkcje=[['manager','Menedżer'],['recepcja','Recepcja'],['technik','Technik'],['trener','Trener']]
  n.el(k,'p','Osobę zaprasza się i odwołuje w Centrum Genesis. Tutaj mówisz, czym się zajmuje i gdzie pracuje.')
  for(const x of os){
    const r=n.rozwin(k,x.nazwa+' · '+x.role.join(', ')+((x.role.includes('Pracownik')||x.role.includes('Trener'))&&!x.role.includes(nazwaZ(funkcje,x.funkcja))?' · '+nazwaZ(funkcje,x.funkcja):''))
    if(n.kim!=='W'||!x.role.some(y=>['Pracownik','Trener'].includes(y))){n.el(r,'p','Ta osoba ma dostęp do całego obiektu z racji swojej roli.');continue}
    const moge=funkcje.filter(([v])=>v==='trener'?x.role.includes('Trener'):x.role.includes('Pracownik'))
    n.formularz(r,[{n:'funkcja',e:'Czym się zajmuje',t:'wybor',v:x.funkcja,o:moge},{n:'lokalizacje',e:'Gdzie pracuje',t:'wiele',v:x.lokalizacje.length?x.lokalizacje:lokalizacje(n).slice(0,1).map(l=>l[0]),o:lokalizacje(n)}],'Zapisz · '+x.nazwa,async q=>{if(!q.lokalizacje.length)return 'Zaznacz co najmniej jedno miejsce.';await n.os('przypiszPersonel',{konto:x.konto,wersja:x.wersja,...q});return n.odswiez('Zapisano · '+x.nazwa)})
  }
}
function godzinyOtwarcia(n,f,otwarte){
  const g=document.createElement('div'),w=[]
  g.className='studio-godziny'
  DNI.forEach((d,i)=>{
    const r=n.el(g,'div'),l=n.el(r,'label','','studio-znacznik'),c=n.el(l,'input'),x=otwarte[i]
    c.type='checkbox';c.checked=!!x;l.append(d)
    const pole=(t,v)=>{const e=n.el(r,'input');e.type='time';e.step=900;e.value=v===1440?'23:59':godzina(v);e.setAttribute('aria-label',d+' '+t);e.disabled=!c.checked;return e}
    const a=pole('od',x?.[0]??480),b=pole('do',x?.[1]??1200)
    c.onchange=()=>{a.disabled=b.disabled=!c.checked}
    w.push(()=>c.checked?[minuty(a.value),b.value==='23:59'?1440:minuty(b.value)]:null)
  })
  f.lastElementChild.before(g)
  return ()=>w.map(x=>x())
}
// Kolejne dni z tymi samymi godzinami łączą się w jeden zapis.
function opisGodzin(o){
  const t=o.map(g=>g?godzina(g[0])+'–'+godzina(g[1]):'zamknięte'),l=[]
  t.forEach((g,i)=>{if(l.at(-1)?.g===g)l.at(-1).b=i;else l.push({a:i,b:i,g})})
  return l.length===1?'Codziennie '+t[0]:l.map(x=>DNI[x.a]+(x.b>x.a?'–'+DNI[x.b]:'')+' '+x.g).join(', ')
}
export async function obiekt(n,m){
  const wl=n.kim==='W'
  if(wl)n.el(m,'p','Pakiet obejmuje '+ile(n.o.limity.lokalizacje,'lokalizację','lokalizacje','lokalizacji')+' i '+ile(n.o.limity.urzadzenia,'urządzenie','urządzenia','urządzeń')+'.')
  for(const l of n.o.lokalizacje){
    const k=n.karta(m,l.nazwa+(l.zamknieta?' · zamknięta':''))
    n.el(k,'p',[l.adres||'Bez adresu',opisGodzin(l.otwarte)].join(' · '))
    if(wl){
      const r=n.rozwin(k,'Zmień adres i godziny'),godz=()=>czytaj()
      const f=n.formularz(r,[{n:'nazwa',e:'Nazwa',v:l.nazwa,max:60},{n:'adres',e:'Adres',v:l.adres,max:120,puste:true}],'Zapisz lokalizację',async q=>{await n.os('lokalizacja',{id:l.id,wersja:l.wersja,...q,otwarte:godz()});return n.odswiez('Zapisano lokalizację.')})
      const czytaj=godzinyOtwarcia(n,f,l.otwarte)
      if(n.o.lokalizacje.length>1)n.guzik(r,l.zamknieta?'Otwórz ponownie':'Zamknij lokalizację',async()=>{await n.os('zamknijLokalizacje',{id:l.id,wersja:l.wersja,zamknieta:!l.zamknieta});return n.odswiez(l.zamknieta?'Lokalizacja jest znów czynna.':'Lokalizacja zamknięta. Historia zostaje.')})
    }
    if(l.zamknieta)continue
    for(const s of n.o.sale.filter(x=>x.lokalizacja===l.id)){
      n.el(k,'h3',s.nazwa+' · do '+ile(s.pojemnosc,'osoby','osób','osób'))
      const u=n.el(k,'ul','','studio-lista')
      for(const w of n.o.stanowiska.filter(x=>x.sala===s.id)){
        const e=n.el(u,'li'),t=n.el(e,'div');n.el(t,'b',w.nazwa);n.el(t,'small',nazwaZ(RODZAJE,w.rodzaj))
        const r=n.rozwin(e,'Zmień'),sale=n.o.sale.filter(x=>x.lokalizacja===l.id).map(x=>[x.id,x.nazwa])
        n.formularz(r,[{n:'nazwa',e:'Nazwa',v:w.nazwa,max:60},{n:'rodzaj',e:'Rodzaj',t:'wybor',v:w.rodzaj,o:RODZAJE},{n:'sala',e:'Sala',t:'wybor',v:w.sala,o:sale}],'Zapisz stanowisko',async q=>{await n.os('stanowisko',{id:w.id,wersja:w.wersja,...q});return n.odswiez('Zapisano stanowisko.')})
        n.guzik(r,'Wycofaj · '+w.nazwa,async()=>{await n.os('stanowisko',{id:w.id,wersja:w.wersja,nazwa:w.nazwa,rodzaj:w.rodzaj,sala:w.sala,wycofane:true});return n.odswiez('Stanowisko wycofane. Historia zostaje.')})
      }
      const r=n.rozwin(k,'Dodaj stanowisko · '+s.nazwa)
      n.formularz(r,[{n:'nazwa',e:'Nazwa stanowiska',max:60,p:'Bieżnia 3'},{n:'rodzaj',e:'Rodzaj',t:'wybor',o:RODZAJE}],'Dodaj stanowisko',async q=>{await n.os('stanowisko',{sala:s.id,...q});return n.odswiez('Dodano stanowisko.')})
      const e=n.rozwin(k,'Zmień salę · '+s.nazwa)
      n.formularz(e,[{n:'nazwa',e:'Nazwa sali',v:s.nazwa,max:60},{n:'pojemnosc',e:'Ile osób',t:'liczba',v:s.pojemnosc,min:1,max:500}],'Zapisz salę',async q=>{await n.os('sala',{id:s.id,lokalizacja:l.id,wersja:s.wersja,...q});return n.odswiez('Zapisano salę.')})
      n.guzik(e,'Zamknij salę · '+s.nazwa,async()=>{await n.os('sala',{id:s.id,lokalizacja:l.id,wersja:s.wersja,nazwa:s.nazwa,pojemnosc:s.pojemnosc,zamknieta:true});return n.odswiez('Sala zamknięta.')})
    }
    const r=n.rozwin(k,'Dodaj salę')
    n.formularz(r,[{n:'nazwa',e:'Nazwa sali',max:60},{n:'pojemnosc',e:'Ile osób',t:'liczba',v:12,min:1,max:500}],'Dodaj salę',async q=>{await n.os('sala',{lokalizacja:l.id,...q});return n.odswiez('Dodano salę.')})
  }
  if(!wl)return
  const k=n.rozwin(m,'Dodaj lokalizację'),f=n.formularz(k,[{n:'nazwa',e:'Nazwa',max:60},{n:'adres',e:'Adres',max:120,puste:true}],'Dodaj lokalizację',async q=>{await n.os('lokalizacja',{...q,otwarte:czytaj()});return n.odswiez('Dodano lokalizację z salą główną.')})
  const czytaj=godzinyOtwarcia(n,f,Array(7).fill([360,1320]))
}
export async function wyposazenie(n,m){
  const [w,s]=await Promise.all([n.os('wyposazenie'),n.ma('opieka')&&['W','M','A'].includes(n.kim)?n.os('serwis'):null]),tech=['W','M','A','S'].includes(n.kim),czynne=w.zgloszenia.filter(z=>z.stan!=='zamkniete')
  const nazwa=id=>n.o.stanowiska.find(x=>x.id===id)?.nazwa??w.sprzet.find(x=>x.id===id)?.nazwa??'Wyposażenie'
  const z=n.karta(m,'Zgłoszenia · '+czynne.length)
  if(!czynne.length)n.pusto(z,'Wszystko działa. Nie ma otwartych zgłoszeń.')
  const u=n.el(z,'ul','','studio-lista')
  for(const x of czynne){
    const e=n.el(u,'li'),t=n.el(e,'div');n.el(t,'b',nazwa(x.stanowisko??x.sprzet)+' · '+x.opis);n.el(t,'small',(x.rodzaj==='przeglad'?'Przegląd':'Awaria')+' · '+x.zglosil+' · '+chwila(x.czas)+(x.przyjal?' · zajmuje się '+x.przyjal:''))
    if(x.pilnosc==='pilna')n.chip(e,'pilne','zle')
    if(x.wylacza)n.chip(e,'wyłączone z użytku','zle')
    if(!tech)continue
    if(x.stan==='nowe')n.guzik(e,'Zajmę się tym',async()=>{await n.os('zgloszenie',{id:x.id,wersja:x.wersja,stan:'przyjete'});return n.odswiez('Zgłoszenie przyjęte.')})
    const r=n.rozwin(e,'Zamknij zgłoszenie')
    n.formularz(r,[{n:'wynik',e:'Co zrobiono',max:300}],'Zamknij · '+krotko(nazwa(x.stanowisko??x.sprzet)),async q=>{await n.os('zgloszenie',{id:x.id,wersja:x.wersja,stan:'zamkniete',...q});return n.odswiez('Zgłoszenie zamknięte.')})
  }
  const f=n.karta(m,'Zgłoś usterkę')
  if(n.o.stanowiska.length)n.formularz(f,[{n:'stanowisko',e:'Stanowisko',t:'wybor',o:n.o.stanowiska.map(x=>[x.id,x.nazwa])},{n:'pilnosc',e:'Jak pilne',t:'wybor',v:'zwykla',o:[['niska','Może poczekać'],['zwykla','Zwykłe'],['pilna','Pilne']]},{n:'opis',e:'Co się dzieje',t:'dlugi',max:300},{n:'wylacza',e:'Wyłącz stanowisko z użytku do naprawy',t:'tak'}],'Zgłoś',async(q,klucz)=>{const r=await n.os('zglos',{klucz,...q});return n.odswiez('Zgłoszono.'+(r.ostrzezono?' Powiadomieni klienci z rezerwacją: '+r.ostrzezono+'.':''))})
  else n.pusto(f,'Najpierw dodaj stanowiska.')
  if(s){
    if(s.rotacja.length){const k=n.karta(m,'Wyrównaj zużycie');for(const x of s.rotacja)n.el(k,'p','Kieruj gości na „'+x.kieruj+'” ('+liczba(x.godziny[0])+' h) zamiast na „'+x.zamiast+'” ('+liczba(x.godziny[1])+' h).')}
    const k=n.karta(m,'Przeglądy według użycia')
    n.el(k,'p','Termin liczymy z kalendarza i z godzin pracy zapisanych w rezerwacjach, sesjach i treningach. Bliższy z nich decyduje.')
    n.tabela(k,['Urządzenie','Praca od przeglądu','Następny przegląd',''],s.sprzet.filter(x=>x.za!==null).map(x=>[x.nazwa,liczba(x.godziny)+' h'+(x.limitGodzin?' z '+x.limitGodzin:''),x.za<=0?'teraz':'za '+ile(x.za,'dzień','dni','dni')+' ('+x.powod+')',c=>x.zlecony?n.chip(c,'zlecony','trwa'):n.guzik(c,'Zleć przegląd',async()=>{await n.os('przeglad',{sprzet:x.id,klucz:klucz()});return n.odswiez('Przegląd zlecony · '+x.nazwa)})]),'Przeglądy')
  }
  const k=n.karta(m,'Spis wyposażenia'),STAN=[['sprawny','Sprawny'],['ograniczony','Działa z ograniczeniem'],['wylaczony','Wyłączony'],['wycofany','Wycofany']]
  const pola=x=>[{n:'nazwa',e:'Nazwa',v:x?.nazwa,max:60},{n:'rodzaj',e:'Rodzaj',t:'wybor',v:x?.rodzaj??'inne',o:RODZAJE},{n:'lokalizacja',e:'Miejsce',t:'wybor',v:x?.lokalizacja,o:lokalizacje(n)},{n:'stanowisko',e:'Stanowisko',t:'wybor',v:x?.stanowisko??'',o:[['','Bez stanowiska'],...n.o.stanowiska.map(s=>[s.id,s.nazwa])]},{n:'numer',e:'Numer seryjny',v:x?.numer,max:40,puste:true},{n:'stan',e:'Stan',t:'wybor',v:x?.stan??'sprawny',o:STAN},{n:'przegladDni',e:'Przegląd co ile dni',t:'liczba',v:x?.przeglad_dni,min:7,max:1500,puste:true},{n:'przegladGodzin',e:'Przegląd co ile godzin pracy',t:'liczba',v:x?.przeglad_godzin,min:10,max:20000,puste:true}]
  for(const x of w.sprzet){
    if(!tech){n.el(k,'p',x.nazwa+' · '+nazwaZ(STAN,x.stan));continue}
    const r=n.rozwin(k,x.nazwa+' · '+nazwaZ(STAN,x.stan)+' · ostatni przegląd '+dzien(x.ostatni))
    n.formularz(r,pola(x),'Zapisz · '+x.nazwa,async q=>{await n.os('sprzet',{id:x.id,wersja:x.wersja,...q});return n.odswiez('Zapisano wyposażenie.')})
  }
  if(tech){const r=n.rozwin(k,'Dodaj wyposażenie');n.formularz(r,pola(),'Dodaj do spisu',async q=>{await n.os('sprzet',q);return n.odswiez('Dodano wyposażenie.')})}
  const minione=w.zgloszenia.filter(x=>x.stan==='zamkniete')
  if(minione.length){const r=n.rozwin(m,'Zamknięte zgłoszenia · '+minione.length),l=n.el(r,'ul','','studio-lista');for(const x of minione){const e=n.el(l,'li');n.el(e,'b',nazwa(x.stanowisko??x.sprzet)+' · '+x.opis);n.el(e,'small',(x.wynik??'')+' · '+chwila(x.zamknieto))}}
}
export async function marka(n,m){
  const [b,f]=await Promise.all([n.os('marka'),n.os('funkcje')]),k=n.karta(m,'Jak widzą Was klienci'),p=n.el(k,'div','','studio-podglad')
  const rysuj=q=>{p.replaceChildren();p.style.setProperty('--podglad',q.kolor);if(q.logo){const i=n.el(p,'img');i.src=q.logo;i.alt='Logo'}n.el(p,'h2',q.powitanie);n.el(p,'span',q.haslo||b.nazwa)}
  rysuj(b)
  const c=n.karta(m,'Funkcje w Waszym pakiecie · '+f.pakiet),l=n.el(c,'div','','studio-chipy')
  for(const x of f.funkcje)n.chip(l,x.nazwa+(x.wlaczona?'':' · poza pakietem'),x.wlaczona?'dobrze':'')
  if(!f.funkcje.some(x=>x.id==='marka'&&x.wlaczona))return n.el(k,'p','Własny kolor, powitanie i logo obejmuje szerszy pakiet. Przydziela go operator platformy.')
  const w=n.formularz(k,[{n:'kolor',e:'Kolor marki',t:'kolor',v:b.kolor},{n:'powitanie',e:'Powitanie',v:b.powitanie,max:60},{n:'haslo',e:'Hasło pod powitaniem',v:b.haslo,max:80,puste:true}],'Zapisz markę',async q=>{await n.os('zapiszMarke',{...q,wersja:b.wersja});return n.odswiez('Zapisano markę. Widać ją w panelu, u klientów i na ekranach.')})
  w.addEventListener('input',()=>rysuj({...b,kolor:w.wej.kolor.value,powitanie:w.wej.powitanie.value,haslo:w.wej.haslo.value}))
  const g=n.karta(m,'Logo'),plik=n.el(n.el(g,'label','Plik PNG, najwyżej 512 na 512 pikseli i 200 kB'),'input')
  plik.type='file';plik.accept='image/png'
  n.guzik(g,'Wyślij logo',async()=>{
    const x=plik.files[0]
    if(!x)return 'Najpierw wybierz plik.'
    if(x.size>200000)return 'Logo może mieć najwyżej 200 kB.'
    let t='';for(const y of new Uint8Array(await x.arrayBuffer()))t+=String.fromCharCode(y)
    await n.os('logo',{png:btoa(t)})
    return n.odswiez('Zapisano logo. Usunęliśmy z pliku opisy i miejsce wykonania.')
  },'glowny')
  if(b.logo)n.guzik(g,'Usuń logo',async()=>{await n.os('logo',{png:null});return n.odswiez('Usunięto logo.')})
}
export async function ustawienia(n,m){
  const u=await n.os('ustawienia'),k=n.karta(m,'Zasady obiektu'),wl=n.kim==='W'
  const P=[['odprawaPrzed','Wejście najwcześniej, minut przed zajęciami'],['odprawaPo','Wejście najpóźniej, minut po końcu'],['stanowiskoMinut','Najdłuższa rezerwacja stanowiska, minut'],['rezerwacjiNaDzien','Rezerwacji stanowisk na osobę dziennie'],['horyzontDni','Rezerwacje na ile dni naprzód'],['progSpokoju','Spokojnie, gdy ruch jest poniżej, % szczytu']]
  if(!wl){for(const [i,e] of P)n.el(k,'p',e+': '+u[i]);n.el(k,'p','Zasady zmienia właściciel.');}
  else n.formularz(k,[...P.map(([i,e])=>({n:i,e,t:'liczba',v:u[i]}))],'Zapisz zasady',async q=>{await n.os('zapiszUstawienia',{...q,wersja:u.wersja});return n.odswiez('Zapisano zasady.')})
  if(!wl)return
  const d=await n.os('dziennik'),r=n.karta(m,'Dziennik zmian')
  n.tabela(r,['Kiedy','Kto','Co','Czego dotyczy'],d.slice(0,40).map(x=>[chwila(x.czas),x.kto,CZYNNOSCI[x.czynnosc]??x.czynnosc,x.cel??'']),'Dziennik zmian')
}
const CZYNNOSCI={eksport:'Pobrano raport','karnet.anulowany':'Anulowano karnet','karnet.wydany':'Wydano karnet','karnet.zawieszony':'Zmieniono przerwę w karnecie',kartoteka:'Zmieniono kartotekę','liga.dolaczono':'Dołączono do ligi','liga.opuszczona':'Opuszczono ligę','liga.zalozona':'Założono ligę',
  lokalizacja:'Zapisano lokalizację','lokalizacja.zamknieta':'Zamknięto lokalizację','lokalizacja.otwarta':'Otwarto lokalizację',marka:'Zmieniono markę',oferta:'Zmieniono ofertę','pakiet.przydzielony':'Przydzielono pakiet','pakiet.zmieniony':'Zmieniono pakiet','personel.manager':'Funkcja: menedżer','personel.recepcja':'Funkcja: recepcja','personel.technik':'Funkcja: technik','personel.trener':'Funkcja: trener',
  scenariusz:'Zapisano scenariusz',sprzet:'Zapisano wyposażenie',stanowisko:'Zapisano stanowisko','urzadzenie.dodane':'Dodano urządzenie','urzadzenie.parowanie':'Kod parowania','urzadzenie.usuniete':'Usunięto urządzenie',ustawienia:'Zmieniono zasady','wejscie.cofniete':'Cofnięto wejście','zajecia.odwolane':'Odwołano zajęcia','zajecia.start':'Rozpoczęto zajęcia','zajecia.zaplanowane':'Zaplanowano zajęcia','zgloszenie.nowe':'Nowe zgłoszenie','zgloszenie.przyjete':'Przyjęto zgłoszenie','zgloszenie.zamkniete':'Zamknięto zgłoszenie'}
export async function platforma(n,m){
  const d=await n.os('platforma'),F=Object.entries(d.funkcje)
  n.el(m,'p','Tu widać organizacje i ich zużycie, bez nazwisk klientów. Pakiet włącza funkcje, nie uruchamia sprzedaży ani opłat.')
  const k=n.karta(m,'Organizacje')
  n.tabela(k,['Organizacja','Studio OS','Pakiet One','Pakiet funkcji'],d.organizacje.map(o=>[o.nazwa,o.uzywa?'używa':o.modulStudio?'może zacząć':'poza pakietem One',o.pakietOne,c=>{
    const w=n.wybor(c,'Pakiet · '+o.nazwa,d.pakiety.map(p=>[p.id,p.nazwa]),o.pakiet)
    n.guzik(c,'Zastosuj',async()=>{await n.os('przydzielPakiet',{org:o.id,pakiet:w.value,wersja:o.wersja});return n.odswiez('Zmieniono pakiet · '+o.nazwa)})
  }]),'Organizacje')
  for(const p of [...d.pakiety,null]){
    const r=n.karta(m,p?.nazwa??'Nowy pakiet')
    n.formularz(r,[{n:'nazwa',e:'Nazwa pakietu',v:p?.nazwa,max:40},{n:'funkcje',e:'Funkcje',t:'wiele',v:p?.funkcje??[],o:F}],p?'Zapisz · '+p.nazwa:'Utwórz pakiet',async q=>{await n.os('pakietFunkcji',{...(p?{id:p.id,wersja:p.wersja}:{}),...q});return n.odswiez('Zapisano pakiet.')},{klasa:p?'':'glowny'})
  }
  const l=await n.os('dziennik'),r=n.karta(m,'Dziennik platformy')
  n.tabela(r,['Kiedy','Co','Czego dotyczy'],l.slice(0,30).map(x=>[chwila(x.czas),x.czynnosc,x.cel??'']),'Dziennik platformy')
}
