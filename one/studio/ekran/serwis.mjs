// Serwis urządzeń, centrala adapterów, czujniki sali i naklejki QR.
import {dzisiaj,dodaj,dzien,chwila,liczba,RODZAJE,nazwaZ,ile} from './wspolny.mjs'
import {rysujQr} from './qr.mjs'
import {linie} from './wykresy.mjs'
import {lokalizacja,MIARY} from './mapa.mjs'
import {zl} from './kasa.mjs'

export async function serwis(n,m){
  if(n.arg?.sprzet)return karta(n,m,n.arg.sprzet)
  const zlecam='WMA'.includes(n.kim),szef='WM'.includes(n.kim),[l,kal,zesp]=await Promise.all([n.os('naprawy'),n.os('kalendarzSerwisu'),szef?n.os('personel'):[]]),d=dzisiaj()
  const otw=l.filter(x=>!['zamkniete','odrzucone'].includes(x.stan)||x.czekaNaDopuszczenie)
  n.miary(m,[['Otwarte sprawy',otw.length],['Czeka na dopuszczenie',l.filter(x=>x.czekaNaDopuszczenie).length],['Przegląd w 30 dni',kal.filter(x=>x.za!==null&&x.za<=30).length],['Po terminie',kal.filter(x=>x.za!==null&&x.za<0).length]])
  const k=n.karta(m,'Naprawy'),g=n.el(k,'div','','studio-siatka waska')
  if(!otw.length)n.pusto(k,'Nic nie czeka na naprawę.')
  const tech=zesp.filter(o=>o.funkcja==='technik'||o.funkcja==='manager'||o.funkcja==='kierownik')
  for(const x of otw){
    const e=n.karta(g,n.o.stanowiska.find(s=>s.id===x.stanowisko)?.nazwa??'Sprzęt','studio-stanowisko '+(x.czekaNaDopuszczenie?'czeka':'nieczynne'))
    n.el(e,'p',x.opis);n.el(e,'small',chwila(x.czas)+(x.pilnosc==='pilna'?' · pilne':''))
    n.chip(e,x.czekaNaDopuszczenie?'naprawione, czeka na dopuszczenie':x.technik?(x.moja?'Twoje zadanie':'technik: '+x.technik):'bez technika',x.czekaNaDopuszczenie?'trwa':x.technik?'dobrze':'uwaga')
    if(x.termin)n.el(e,'p','Termin: '+dzien(x.termin))
    if(!x.czekaNaDopuszczenie){
      if(zlecam&&tech.length)n.formularz(n.rozwin(e,x.technik?'Zmień technika':'Przydziel technika'),[{n:'technik',e:'Kto naprawia',t:'wybor',o:tech.map(o=>[o.konto,o.nazwa])},{n:'termin',e:'Do kiedy',t:'data',v:dodaj(d,2),min:d}],'Przydziel',async q=>{await n.os('przydzielNaprawe',{zgloszenie:x.id,...q});return n.odswiez('Przydzielono naprawę.')},{klasa:''})
      if('WMAS'.includes(n.kim))n.formularz(n.rozwin(e,'Zakończ naprawę'),[{n:'wynik',e:'Co zrobiono',max:300}],'Zamknij naprawę',async q=>{await n.os('zgloszenie',{id:x.id,wersja:x.wersja,stan:'zamkniete',...q});return n.odswiez('Naprawa zamknięta. Urządzenie czeka na dopuszczenie przez kierownictwo.')},{klasa:''})
    }else if(szef)n.formularz(n.rozwin(e,'Dopuść do użytku',true),[{n:'uwaga',e:'Co sprawdzono',max:200,v:'Próba 10 minut bez uwag'}],'Dopuszczam do użytku',async q=>{await n.os('dopuscSprzet',{zgloszenie:x.id,...q});return n.odswiez('Urządzenie wraca do użytku.')})
  }
  const c=n.karta(m,'Kalendarz przeglądów')
  n.el(c,'p','Data wynika z odstępu w dniach albo z godzin pracy, zależnie co przyjdzie wcześniej. To prognoza z historii, nie gwarancja. Zalecenia producenta są ważniejsze.')
  if(!kal.length)n.pusto(c,'Nie ma sprzętu z planem przeglądów.')
  else n.tabela(c,['Urządzenie','Przegląd','Za ile','Skąd termin','Gwarancja',''],kal.slice(0,120).map(x=>[x.nazwa,x.dzien?dzien(x.dzien,{day:'numeric',month:'short',year:'numeric'}):'—',e=>n.chip(e,x.za<0?'po terminie '+ile(-x.za,'dzień','dni','dni'):ile(x.za,'dzień','dni','dni'),x.za<0?'zle':x.za<=30?'uwaga':'dobrze'),x.podstawa,x.gwarancja?dzien(x.gwarancja):'—',e=>n.guzik(e,'Karta · '+x.nazwa,()=>n.idz('Serwis',{sprzet:x.id}))]),'Przeglądy')
  const q=n.karta(m,'Naklejki na urządzenia');n.el(q,'p','Kod otwiera w aplikacji mapę z tym stanowiskiem i formularzem usterki. Nie zawiera żadnych danych osoby.')
  n.guzik(q,'Pokaż naklejki do druku',async()=>{const p=q.querySelector('.studio-naklejki')??n.el(q,'div','','studio-naklejki');p.replaceChildren();for(const s of n.o.stanowiska){const e=n.el(p,'figure');e.append(rysujQr(location.origin+'/#usterka-'+s.id,'Kod usterki '+s.nazwa));n.el(e,'figcaption',s.nazwa+' · coś nie działa?')}n.guzik(p,'Drukuj',async()=>{document.body.dataset.druk='naklejki';try{print()}finally{delete document.body.dataset.druk}},'glowny');return 'Naklejki są gotowe.'})
}
async function karta(n,m,id){
  const x=await n.os('kartaSprzetu',{id}),pisze='WMA'.includes(n.kim)
  n.guzik(n.el(m,'div','','studio-pasek'),'Wszystkie urządzenia',()=>n.idz('Serwis'))
  n.miary(m,[['Urządzenie',x.nazwa],['Przebieg',x.przebieg.metry>=1000?liczba(Math.round(x.przebieg.metry/1000))+' km':liczba(x.przebieg.metry)+' m'],['Godziny pracy',liczba(x.przebieg.godziny),x.przebieg.godzinTygodniowo?'ok. '+liczba(x.przebieg.godzinTygodniowo)+' na tydzień':''],['Koszty razem',zl(x.kosztRazem),x.kosztNaGodzine?zl(x.kosztNaGodzine)+' na godzinę':''],['Następny przegląd',x.przeglad?dzien(x.przeglad.dzien):'—',x.przeglad?.podstawa]])
  const s=n.el(m,'div','','studio-siatka'),k=n.karta(s,'Karta urządzenia')
  n.el(k,'p',[x.producent,x.model,x.numer?'nr '+x.numer:null,nazwaZ(RODZAJE,x.rodzaj)].filter(Boolean).join(' · ')||'Uzupełnij producenta i model.')
  if(x.gwarancja)n.chip(k,(x.naGwarancji?'na gwarancji do ':'gwarancja minęła ')+dzien(x.gwarancja,{day:'numeric',month:'short',year:'numeric'}),x.naGwarancji?'dobrze':'uwaga')
  for(const d of x.dokumenty){const a=n.el(n.el(k,'p'),'a',d.nazwa);a.href=/^https:\/\//.test(d.adres)?d.adres:'#';a.rel='noopener noreferrer';a.target='_blank'}
  if(pisze)n.formularz(n.rozwin(k,'Zmień kartę',!x.wersja),[{n:'producent',e:'Producent',v:x.producent,max:60,puste:true},{n:'model',e:'Model',v:x.model,max:60,puste:true},{n:'zakup',e:'Data zakupu',t:'data',v:x.zakup??'',puste:true},{n:'cena',e:'Cena w zł',t:'liczba',v:x.cena===null?'':x.cena/100,min:0,puste:true},{n:'gwarancja',e:'Gwarancja do',t:'data',v:x.gwarancja??'',puste:true},{n:'dostawca',e:'Dostawca',v:x.dostawca,max:80,puste:true},{n:'serwisant',e:'Serwis',v:x.serwisant,max:80,puste:true},{n:'metryStart',e:'Przebieg przed Studio OS, m',t:'liczba',v:x.metryStart,min:0},{n:'godzinyStart',e:'Godziny przed Studio OS',t:'liczba',v:x.godzinyStart,min:0},{n:'dokument',e:'Adres instrukcji, https',v:x.dokumenty[0]?.adres??'',max:300,puste:true}],'Zapisz kartę',async({dokument,...q})=>{const w=Object.fromEntries(Object.entries(q).filter(([,v])=>v!==''));await n.os('zapiszKarteSprzetu',{id,wersja:x.wersja,producent:'',model:'',...w,...(q.cena===undefined?{}:{cena:Math.round(q.cena*100)}),dokumenty:dokument?[{nazwa:'Instrukcja',adres:dokument}]:[]});return n.odswiez('Zapisano kartę.')})
  const c=n.karta(s,'Koszty');for(const w of x.koszty.slice(0,20))n.el(c,'p',dzien(w.dzien)+' · '+w.opis+' · '+zl(w.kwota));if(!x.koszty.length)n.pusto(c,'Bez kosztów.')
  n.formularz(n.rozwin(c,'Dodaj koszt'),[{n:'opis',e:'Za co',max:120},{n:'kwota',e:'Kwota w zł',t:'liczba',min:.01,max:1000000}],'Dodaj koszt',async q=>{await n.os('kosztSprzetu',{id,opis:q.opis,kwota:Math.round(q.kwota*100)});return n.odswiez('Dodano koszt.')},{klasa:''})
  const h=n.karta(s,'Historia napraw');if(!x.historia.length)n.pusto(h,'Bez napraw.')
  for(const w of x.historia.slice(0,30)){n.el(h,'h3',chwila(w.czas)+' · '+(w.opis??''));n.el(h,'p',[w.wynik,w.zamknieto?'zamknięto '+chwila(w.zamknieto):null].filter(Boolean).join(' · ')||'w toku')}
  if(x.sredniaNaprawa!==null)n.el(h,'p','Średnio do naprawy: '+liczba(x.sredniaNaprawa)+' h')
}
const OCENA={dobrze:['w normie','dobrze'],uwaga:['warto przewietrzyć albo sprawdzić','uwaga'],zle:['poza zakresem','zle']}
const CZUJNIK={co2:'CO₂',temperatura:'Temperatura',wilgotnosc:'Wilgotność',pm25:'Pył PM2,5',osoby:'Osoby w sali',energia:'Energia',oswietlenie:'Oświetlenie',wentylacja:'Wentylacja',szafki:'Zajęte szafki'}
export async function urzadzenia(n,m){
  const lok=lokalizacja(n,m,'Urządzenia');let [d,s]=await Promise.all([n.os('centralaUrzadzen'),n.ma('srodowisko')&&lok?n.os('srodowisko',{lokalizacja:lok}):null])
  n.el(m,'p','Tylko odczyt. Studio OS nie zmienia prędkości, oporu, wentylacji ani drzwi, a wyłącznik bezpieczeństwa zawsze jest w urządzeniu.')
  const g=n.el(m,'div')
  const rysuj=()=>{
    g.replaceChildren()
    if(s){
      const k=n.karta(g,'Powietrze i sala')
      if(!s.teraz.length)n.pusto(k,'Żaden czujnik nie wysyła teraz pomiarów.')
      const w=n.el(k,'div','','studio-miary');for(const x of s.teraz){const e=n.el(w,'div');n.el(e,'span',CZUJNIK[x.miara]??x.miara);n.el(e,'strong',liczba(x.wartosc)+' '+x.jednostka);if(x.ocena)n.chip(e,...OCENA[x.ocena])}
      for(const miara of ['co2','temperatura']){const l=s.przebieg.filter(x=>x.miara===miara);if(l.length>2){n.el(k,'h3',CZUJNIK[miara]+', ostatnia doba');linie(k,n,{opis:CZUJNIK[miara]+' godzina po godzinie',etykiety:l.map(x=>new Date(x.godzina).toLocaleTimeString('pl-PL',{hour:'2-digit',minute:'2-digit'})),serie:[{nazwa:CZUJNIK[miara],v:l.map(x=>x.srednia)}],jednostka:miara==='co2'?'ppm':'°C'})}}
    }
    const k=n.karta(g,'Urządzenia · '+d.urzadzenia.filter(u=>u.polaczenie==='polaczone').length+' z '+d.urzadzenia.length+' na linii')
    if(!d.urzadzenia.length)n.pusto(k,'Dodaj urządzenie w zakładce Stanowiska.')
    else n.tabela(k,['Urządzenie','Połączenie','Sygnał','Adapter','Ostatni pomiar','Potrafi'],d.urzadzenia.map(u=>[c=>{n.el(c,'b',u.nazwa);n.el(c,'small',u.opis+(u.przy?' · '+u.przy:''))},c=>n.chip(c,u.blad??({polaczone:'połączone','brak sygnalu':'brak sygnału','nie sparowane':'niesparowane','nie odezwalo sie':'jeszcze milczy'}[u.polaczenie]??u.polaczenie),u.blad?'zle':u.polaczenie==='polaczone'?'dobrze':'uwaga'),u.sygnal===null?'—':u.sygnal+'%',u.adapter??'nie zgłosił się',u.wartosci.length?u.wartosci.map(w=>(MIARY[w.miara]?.[0]??CZUJNIK[w.miara]??w.miara)+' '+liczba(w.wartosc)+' '+w.jednostka).join(', ')+(u.ostatni?' · '+chwila(u.ostatni):''):'—',u.zdolnosci.map(z=>(MIARY[z]?.[0]??CZUJNIK[z]??z).toLowerCase()).join(', ')||'—']),'Urządzenia')
  }
  rysuj();n.co(5000,g,async()=>{if(g.querySelector('details[open]'))return;d=await n.os('centralaUrzadzen');if(s)s=await n.os('srodowisko',{lokalizacja:lok});rysuj()})
  const a=n.rozwin(m,'Jakie urządzenia da się podłączyć');n.tabela(a,['Adapter','Stan'],d.adaptery.map(x=>[x.nazwa,x.stan]),'Adaptery')
}
