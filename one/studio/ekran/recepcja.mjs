// Ekrany codziennej pracy: recepcja, kalendarz, klienci, karnety, stanowiska i prowadzenie zajęć.
import {dzisiaj,dodaj,poniedzialek,dzien,chwila,ile,liczba,zegar,OBEJMUJE,nazwaZ} from './wspolny.mjs'
import {powroty} from './wlasciciel.mjs'
import {rezerwacjeStanowisk} from './klient.mjs'

const otwarte=n=>n.o.lokalizacje.filter(l=>!l.zamknieta).map(l=>[l.id,l.nazwa])
const opisKarnetu=k=>k.nazwa+' · do '+dzien(k.do,{day:'numeric',month:'short',year:'numeric'})+(k.wejscia===null?'':' · zostało '+k.zostalo+' z '+k.wejscia)
export const STAN_KARNETU={czynny:['czynny','dobrze'],przyszly:['od przyszłego dnia','trwa'],zawieszony:['zawieszony','uwaga'],wykorzystany:['wykorzystany',''],zakonczony:['zakończony',''],anulowany:['anulowany','']}

export async function recepcja(n,m){
  const miejsce=n.arg?.miejsce??n.o.lokalizacje.find(l=>!l.zamknieta)?.id,d=dzisiaj()
  if(!miejsce)return n.pusto(m,'Brak czynnej lokalizacji.')
  const [klienci,rejestr,kal,opieka]=await Promise.all([n.os('klienci'),n.os('rejestr',{dzien:d}),n.os('kalendarz',{od:d,do:d}),n.ma('opieka')?n.os('opieka'):[]])
  const p=n.el(m,'div','','studio-pasek')
  if(n.o.lokalizacje.length>1)n.wybor(p,'Recepcja w',otwarte(n),miejsce,v=>n.idz('Recepcja',{miejsce:v}))
  const s=n.el(m,'div','','studio-siatka'),k=n.karta(s,'Wejście'),wynik=document.createElement('div')
  const odprawa=async q=>{
    const o=n.o.silownia&&n.ma('bramka')?await n.os('sprawdzWejscie',{miejsce,...q}):await n.os('odprawa',{miejsce,...q}),wpusc=async cel=>{const w=await n.os('wpusc',{odprawa:o.odprawa,...cel});return n.odswiez(o.nazwa+' · '+(w.rodzaj==='zajecia'?'obecność na zajęciach: '+w.nazwa:'wejście zapisane'))}
    wynik.replaceChildren()
    n.el(wynik,'h3',o.nazwa)
    if(o.decyzja)(await import('./relacje.mjs')).decyzja(n,wynik,o)
    n.el(wynik,'p',o.karnet?opisKarnetu(o.karnet):o.wejscia?'Pojedyncze wejścia: '+o.wejscia:'Brak karnetu na wejście na salę.')
    if(o.bylJuz)n.chip(wynik,'dziś już było wejście','uwaga')
    for(const z of o.zajecia){if(z.obecny)n.el(wynik,'p',z.godzina+' · '+z.nazwa+': obecność już potwierdzona.');else if(z.teraz)n.guzik(wynik,'Wpuść na zajęcia · '+z.godzina+' '+z.nazwa,()=>wpusc({zajecia:z.id}),'glowny');else n.el(wynik,'p',z.godzina+' · '+z.nazwa+': odprawa otworzy się później.')}
    for(const r of o.rezerwacje){if(r.teraz)n.guzik(wynik,'Wpuść na stanowisko · '+r.od+' '+r.stanowisko,()=>wpusc({rezerwacja:r.id}),'glowny');else n.el(wynik,'p',r.od+' · '+r.stanowisko+': jeszcze za wcześnie.')}
    if(o.wolne)n.guzik(wynik,'Wpuść na salę',()=>wpusc({}),o.zajecia.some(z=>z.teraz)||o.rezerwacje.some(r=>r.teraz)?'':'glowny')
    else if(!o.zajecia.some(z=>z.teraz))n.guzik(wynik,'Wydaj karnet',()=>n.idz('Klienci',{konto:o.konto??klienci.find(x=>x.nazwa===o.nazwa)?.konto}))
    return 'Sprawdź, na co wpuścić tę osobę.'
  }
  const f=n.formularz(k,[{n:'kod',e:'Kod z telefonu klienta',p:'Zeskanuj albo wpisz 8 cyfr',max:13}],'Sprawdź kod',q=>odprawa({kod:q.kod.toUpperCase()}))
  f.wej.kod.autocomplete='off'
  // Czytnik kodów działa jak klawiatura i kończy klawiszem Enter.
  f.wej.kod.addEventListener('keydown',e=>{if(e.key==='Enter')f.querySelector('button').click()})
  if(klienci.length){
    n.formularz(k,[{n:'konto',e:'Albo wybierz klienta',t:'wybor',v:n.arg?.konto,o:klienci.map(x=>[x.konto,x.nazwa+(x.karnet?' · '+x.karnet.nazwa:'')])}],'Sprawdź klienta',q=>odprawa(q),{klasa:''})
  }
  k.append(wynik)
  const z=n.karta(s,'Zajęcia dzisiaj'),l=n.el(z,'ul','','studio-lista'),dzis=kal.filter(x=>x.miejsce===miejsce)
  if(!dzis.length)n.pusto(z,'Dziś nie ma tu zajęć.')
  for(const x of dzis){const e=n.el(l,'li'),t=n.el(e,'div');n.el(t,'b',x.godzina+' · '+x.nazwa);n.el(t,'small',(x.prowadzi??'Bez prowadzącego')+' · zapisani '+x.zapisani+' z '+x.limit+', obecni '+x.obecni);if(x.odwolany)n.chip(e,'odwołane','zle');else n.guzik(e,'Lista',()=>n.idz('Kalendarz',{termin:x.id,od:poniedzialek(d)}))}
  const r=n.karta(s,'Weszli dzisiaj · '+rejestr.length),u=n.el(r,'ul','','studio-lista')
  if(!rejestr.length)n.pusto(r,'Jeszcze nikogo dziś nie było.')
  for(const x of rejestr.slice(0,40)){
    const e=n.el(u,'li'),t=n.el(e,'div');n.el(t,'b',x.nazwa);n.el(t,'small',chwila(x.czas)+' · '+x.opis+(x.sposob==='qr'?' · kod QR':x.sposob==='urzadzenie'?' · kiosk':''))
    if(x.nr)n.guzik(e,'Cofnij',async()=>{await n.os('cofnijWejscie',{nr:x.nr});return n.odswiez('Cofnięto wejście · '+x.nazwa)})
  }
  if(n.o.silownia&&n.ma('bramka')){
    const f2=n.formularz(k,[{n:'numer',e:'Karta, opaska albo kod kreskowy',p:'Przyłóż do czytnika',max:64}],'Sprawdź numer',q=>odprawa(q),{klasa:''})
    f2.wej.numer.addEventListener('keydown',e=>{if(e.key==='Enter')f2.querySelector('button').click()})
    k.append(wynik)
    const plus=await import('./relacje.mjs')
    await plus.wejscia(n,s,miejsce,klienci)
    await plus.nieobecni(n,m)
  }
  if(opieka.length&&n.kim==='R')powroty(n,s,opieka)
}
export async function kalendarz(n,m){
  const od=n.arg?.od??poniedzialek(dzisiaj()),lista=await n.os('kalendarz',{od,do:dodaj(od,6)}),szef=['W','M'].includes(n.kim),wyb=lista.find(x=>x.id===n.arg?.termin)
  const p=n.el(m,'div','','studio-pasek')
  n.guzik(p,'Poprzedni tydzień',()=>n.idz('Kalendarz',{od:dodaj(od,-7)}))
  n.el(p,'strong',dzien(od,{day:'numeric',month:'short'})+' – '+dzien(dodaj(od,6),{day:'numeric',month:'short'}))
  n.guzik(p,'Następny tydzień',()=>n.idz('Kalendarz',{od:dodaj(od,7)}))
  if(wyb)await szczegoly(n,m,wyb,szef,od)
  const g=n.el(m,'div','','studio-tydzien')
  for(let i=0;i<7;i++){
    const d=dodaj(od,i),l=lista.filter(z=>z.data===d),k=n.el(g,'div','',(d===dzisiaj()?'dzis ':'')+(l.length?'':'pusty'))
    n.el(k,'h3',dzien(d))
    for(const z of l){
      const b=n.guzik(k,'',()=>n.idz('Kalendarz',{od,termin:z.id}),'studio-termin'+(z.odwolany?' odwolany':z.wolne<1?' pelne':''))
      n.el(b,'b',z.godzina+' '+z.nazwa)
      n.el(b,'span',(z.moje?'Prowadzisz Ty':z.prowadzi??'Bez prowadzącego')+(z.zastepstwo?' (zastępstwo)':''))
      n.el(b,'span',z.odwolany?'Odwołane':z.zapisani+' z '+z.limit+(z.kolejka?' · czeka '+z.kolejka:''))
    }
  }
  if(!lista.length)n.pusto(m,'W tym tygodniu nie ma jeszcze zajęć.')
  if(!szef)return
  const [os,sc]=await Promise.all([n.os('personel'),n.os('scenariusze')]),r=n.rozwin(m,'Zaplanuj zajęcia',!lista.length)
  n.formularz(r,[{n:'nazwa',e:'Nazwa zajęć',max:60},{n:'rodzaj',e:'Rodzaj',t:'wybor',o:[['grupowe','Grupowe'],['indywidualne','Indywidualne']]},{n:'miejsce',e:'Miejsce',t:'wybor',o:otwarte(n)},{n:'sala',e:'Sala',t:'wybor',v:'',o:[['','Bez sali'],...n.o.sale.map(s=>[s.id,s.nazwa])]},{n:'od',e:'Pierwszy termin',t:'data',v:od>dzisiaj()?od:dzisiaj(),min:dzisiaj()},{n:'godzina',e:'Godzina',t:'godzina',v:'18:00'},{n:'minuty',e:'Ile minut',t:'liczba',v:60,min:15,max:240},{n:'limit',e:'Ile miejsc',t:'liczba',v:10,min:1,max:100},{n:'tygodnie',e:'Ile tygodni',t:'liczba',v:4,min:1,max:12},...prowadzenie(os,sc),{n:'opis',e:'Opis dla klientów',t:'dlugi',max:200,puste:true}],'Zapisz w kalendarzu',async q=>{const w=await n.os('zaplanuj',q);return n.odswiez('Zaplanowane terminy · '+w.dodano)})
}
// Bez opcjonalnego Wiesława ten sam scenariusz idzie z ekranu, bez imienia i postaci.
const zEkranu=()=>['czeslaw',(document.documentElement.dataset.zamkniete??'').split('|').includes('Wiesław')?'Prowadzenie z ekranu':'Wiesław']
const prowadzenie=(os,sc,z)=>[{n:'prowadzacy',e:'Prowadzi',t:'wybor',v:z?.prowadzacy??'',o:[['','Jeszcze nie wiadomo'],zEkranu(),...os.map(x=>[x.konto,x.nazwa])]},{n:'scenariusz',e:'Scenariusz treningu',t:'wybor',v:z?.scenariusz??'',o:[['','Bez scenariusza'],...sc.map(s=>[s.id,s.nazwa+' · '+s.minuty+' min'])]}]
async function szczegoly(n,m,z,szef,od){
  const k=n.karta(m,z.nazwa+' · '+dzien(z.data)+' '+z.godzina),moge=n.kim!=='T'||z.moje
  n.el(k,'p',[z.rodzaj==='indywidualne'?'Trening indywidualny':'Zajęcia grupowe',z.minuty+' min',z.prowadzi??'bez prowadzącego',n.o.sale.find(s=>s.id===z.sala)?.nazwa,n.o.lokalizacje.length>1?n.o.lokalizacje.find(l=>l.id===z.miejsce)?.nazwa:null].filter(Boolean).join(' · '))
  if(z.opis)n.el(k,'p',z.opis)
  if(z.odwolany){n.chip(k,'odwołane','zle');return}
  if(!moge){n.pusto(k,'Listę uczestników widzi osoba prowadząca.');return}
  const [u,klienci]=await Promise.all([n.os('uczestnicy',{zajecia:z.id}),n.kim==='T'?[]:n.os('klienci')]),dz=dzisiaj(),l=n.el(k,'ul','','studio-lista')
  if(!u.lista.length)n.pusto(k,'Nikt się jeszcze nie zapisał.')
  for(const x of u.lista){
    const e=n.el(l,'li'),t=n.el(e,'div');n.el(t,'b',x.nazwa)
    if(x.pierwszyRaz)n.chip(e,'pierwszy raz tutaj','trwa')
    if(x.obecny){n.chip(e,'obecność potwierdzona','dobrze');continue}
    if(z.data===dz)n.guzik(e,'Potwierdź obecność',async()=>{await n.os('obecnosc',{zajecia:z.id,konto:x.konto});return n.odswiez('Obecność potwierdzona · '+x.nazwa)})
    if(n.kim!=='T'&&z.data>=dz)n.guzik(e,'Zwolnij miejsce',async()=>{await n.os('zwolnijDla',{zajecia:z.id,konto:x.konto,cykl:x.cykl});return n.odswiez('Zwolniono miejsce · '+x.nazwa)})
  }
  if(u.oczekujacy.length)n.el(k,'p','Czekają w kolejce: '+u.oczekujacy.map((x,i)=>(i+1)+'. '+x.nazwa).join(', '))
  if(z.data<dz)return
  const wolni=klienci.filter(x=>!u.lista.some(y=>y.konto===x.konto))
  if(z.wolne>0&&wolni.length)n.formularz(k,[{n:'konto',e:'Zapisz klienta',t:'wybor',o:wolni.map(x=>[x.konto,x.nazwa])}],'Zapisz na zajęcia',async q=>{const c=u.cykle[q.konto]??0;await n.os('rezerwujDla',{zajecia:z.id,cykl:c,...q});return n.odswiez('Zapisano na zajęcia.')},{klasa:''})
  if(z.data===dz&&n.ma('zywe')&&n.kim!=='R')await start(n,k,z)
  if(!szef)return
  const r=n.rozwin(k,'Zastępstwo, sala albo scenariusz tego terminu'),[os,sc]=await Promise.all([n.os('personel'),n.os('scenariusze')])
  n.formularz(r,[...prowadzenie(os,sc,z),{n:'sala',e:'Sala',t:'wybor',v:z.sala??'',o:[['','Bez sali'],...n.o.sale.filter(s=>s.lokalizacja===z.miejsce).map(s=>[s.id,s.nazwa])]},{n:'minuty',e:'Ile minut',t:'liczba',v:z.minuty,min:15,max:240},{n:'opis',e:'Opis dla klientów',v:z.opis,max:200,puste:true}],'Zapisz ten termin',async q=>{await n.os('opisZajec',{zajecia:z.id,rodzaj:z.rodzaj,wersja:z.wersja,...q});return n.odswiez('Zapisano. Zapisani klienci dowiedzą się o zmianie prowadzącego.')})
  const o=n.rozwin(k,'Odwołaj ten termin')
  n.formularz(o,[{n:'powod',e:'Powód, który zobaczą klienci',max:160}],'Odwołaj zajęcia',async q=>{const w=await n.os('odwolajZajecia',{zajecia:z.id,...q});return n.odswiez('Zajęcia odwołane. Powiadomionych osób: '+w.powiadomiono)},{klasa:''})
}
async function start(n,k,z){
  const sc=await n.os('scenariusze'),r=n.rozwin(k,'Poprowadź na żywo, z ekranem i odliczaniem')
  n.formularz(r,[{n:'scenariusz',e:'Scenariusz',t:'wybor',v:z.scenariusz,o:sc.map(s=>[s.id,s.nazwa+' · '+s.minuty+' min'])},{n:'prowadzi',e:'Kto mówi',t:'wybor',v:z.prowadzacy==='czeslaw'?'czeslaw':'trener',o:[['trener','Trener'],zEkranu()]},{n:'tryb',e:'Gdzie są uczestnicy',t:'wybor',o:[['sala','W sali'],['mieszany','W sali i zdalnie'],['wirtualny','Tylko zdalnie, w World']]}],'Zacznij zajęcia',async(q,id)=>{await n.os('zacznijZajecia',{klucz:id,zajecia:z.id,...q});await n.idz('Na żywo');return 'Zajęcia trwają.'})
}
export async function klienci(n,m){
  const konto=n.arg?.konto,lista=await n.os('klienci')
  if(konto)return kartoteka(n,m,konto)
  if(!lista.length)return n.pusto(m,'Nie ma jeszcze klientów. Zaproś ich w Centrum Genesis, z rolą zawodnika.')
  const f=n.el(n.el(m,'label','Szukaj po imieniu, nazwisku albo etykiecie'),'input'),g=n.el(m,'div')
  f.type='search'
  const rysuj=()=>{
    const s=f.value.trim().toLocaleLowerCase('pl')
    g.replaceChildren()
    n.tabela(g,['Klient','Karnet','Ostatnia wizyta','Etykiety',''],lista.filter(x=>!s||(x.nazwa+' '+x.etykiety.join(' ')).toLocaleLowerCase('pl').includes(s)).map(x=>[x.nazwa,x.karnet?x.karnet.nazwa+', do '+dzien(x.karnet.do)+(x.karnet.zostalo===null?'':', zostało '+x.karnet.zostalo):x.wejscia?'wejścia: '+x.wejscia:'brak',x.ostatnio?dzien(x.ostatnio):'jeszcze bez wizyty',x.etykiety.join(', ')||'—',c=>n.guzik(c,'Kartoteka',()=>n.idz('Klienci',{konto:x.konto}))]),'Klienci')
  }
  f.oninput=rysuj
  f.parentElement.after(n.el(m,'br'))
  rysuj()
}
async function kartoteka(n,m,konto){
  const [x,oferta]=await Promise.all([n.os('kartoteka',{konto}),n.os('oferta')]),p=n.el(m,'div','','studio-pasek')
  n.guzik(p,'Wszyscy klienci',()=>n.idz('Klienci'))
  n.guzik(p,'Wpuść teraz',()=>n.idz('Recepcja',{konto}),'glowny')
  n.miary(m,[['Klient',x.nazwa],['Wizyty',x.wizyt],['Pojedyncze wejścia',x.wejscia]])
  const s=n.el(m,'div','','studio-siatka'),k=n.karta(s,'Karnety'),l=n.el(k,'ul','','studio-lista')
  if(!x.karnety.length)n.pusto(k,'Bez karnetu.')
  for(const c of x.karnety){
    const e=n.el(l,'li'),t=n.el(e,'div');n.el(t,'b',opisKarnetu(c));n.el(t,'small',nazwaZ(OBEJMUJE,c.obejmuje)+(c.czeka?' · zarezerwowane '+c.czeka:''))
    n.chip(e,...STAN_KARNETU[c.stan])
    if(!['czynny','przyszly'].includes(c.stan))continue
    if(!c.pauza){const r=n.rozwin(e,'Zawieś');n.formularz(r,[{n:'od',e:'Od',t:'data',v:dzisiaj()>c.od?dzisiaj():c.od,min:dzisiaj()},{n:'do',e:'Do',t:'data',v:dodaj(dzisiaj()>c.od?dzisiaj():c.od,13),min:dzisiaj()}],'Zawieś karnet',async q=>{await n.os('zawiesKarnet',{id:c.id,wersja:c.wersja,...q});return n.odswiez('Karnet zawieszony. Koniec przesunął się o tyle samo dni.')},{klasa:''})}
    if(n.o.silownia&&n.ma('kasa'))(await import('./kasa.mjs')).zmianyKarnetu(n,e,c,x,oferta)
    if(n.kim!=='R'){const r=n.rozwin(e,'Anuluj');n.guzik(r,'Potwierdź anulowanie · '+c.nazwa,async()=>{await n.os('anulujKarnet',{id:c.id,wersja:c.wersja});return n.odswiez('Karnet anulowany.')})}
  }
  const of=oferta.filter(o=>o.aktywny)
  if(of.length)n.formularz(k,[{n:'produkt',e:'Nowy karnet',t:'wybor',o:of.map(o=>[o.id,o.nazwa])},{n:'od',e:'Ważny od',t:'data',v:dzisiaj()}],n.o.silownia?'Wydaj bez sprzedaży':'Wydaj karnet',async(q,id)=>{await n.os('wydajKarnet',{klucz:id,konto,...q});return n.odswiez('Wydano karnet. Klient zobaczy go w aplikacji.')})
  else n.el(k,'p','Oferta jest pusta. Dodaj karnet w zakładce Karnety.')
  const u=n.karta(s,'Kartoteka')
  n.el(u,'p','Klient widzi wszystko, co tu wpiszesz. Danych o zdrowiu nie zapisuj.')
  n.formularz(u,[{n:'lokalizacja',e:'Zwykle chodzi do',t:'wybor',v:x.lokalizacja,o:otwarte(n)},{n:'etykiety',e:'Etykiety, po przecinku',v:x.etykiety.join(', '),max:200,puste:true},{n:'uwaga',e:'Uwaga organizacyjna',t:'dlugi',v:x.uwaga,max:240,puste:true}],'Zapisz kartotekę',async q=>{await n.os('zapiszKartoteke',{konto,wersja:x.wersja,...q,etykiety:[...new Set(q.etykiety.split(',').map(e=>e.trim()).filter(Boolean))]});return n.odswiez('Zapisano kartotekę.')})
  const r=n.karta(s,'Zapisy na zajęcia'),ul=n.el(r,'ul','','studio-lista')
  if(!x.przyszle.length)n.pusto(r,'Brak zapisów.')
  for(const z of x.przyszle){const e=n.el(ul,'li');n.el(e,'b',dzien(z.data)+' '+z.godzina+' · '+z.nazwa);n.guzik(e,'Pokaż',()=>n.idz('Kalendarz',{od:poniedzialek(z.data),termin:z.id}))}
  if(n.o.silownia)await (await import('./relacje.mjs')).kartaKlienta(n,s,konto)
  const h=n.karta(s,'Historia wizyt'),hl=n.el(h,'ul','','studio-lista')
  if(!x.historia.length)n.pusto(h,'Jeszcze bez wizyt.')
  for(const w of x.historia.slice(0,20)){const e=n.el(hl,'li');n.el(e,'b',chwila(w.czas));n.el(e,'small',w.opis)}
}
export async function karnety(n,m){
  const [o,w]=await Promise.all([n.os('oferta'),n.os('wygasajace')]),TYPY=[['czasowy','Na czas'],['wejsciowy','Na wejścia'],['pakiet','Pakiet treningów']]
  n.el(m,'p','Cena jest opisem w ofercie. System niczego nie nalicza i nie przyjmuje płatności.')
  const k=n.karta(m,'Oferta')
  if(!o.length)n.pusto(k,'Dodaj pierwszy karnet. Potem wydasz go z kartoteki klienta.')
  const pola=x=>[{n:'nazwa',e:'Nazwa',v:x?.nazwa,max:60},{n:'rodzaj',e:'Rodzaj',t:'wybor',v:x?.typ,o:TYPY},{n:'dni',e:'Ważny dni',t:'liczba',v:x?.dni??30,min:1,max:1100},{n:'wejscia',e:'Ile wejść albo treningów',t:'liczba',v:x?.wejscia,min:1,max:1000,puste:true},{n:'obejmuje',e:'Obejmuje',t:'wybor',v:x?.obejmuje,o:OBEJMUJE},{n:'cena',e:'Cena w zł, tylko opis',t:'liczba',v:x?.cena===null||x===undefined?'':x.cena/100,min:0,max:100000,puste:true},{n:'opis',e:'Opis',v:x?.opis,max:200,puste:true}]
  const zapis=(q,x)=>{
    if(q.rodzaj!=='czasowy'&&!q.wejscia)throw Object.assign(Error('400'),{opis:'Podaj liczbę wejść.'})
    const {wejscia,cena,...r}=q
    return n.os('produkt',{...r,...(q.rodzaj==='czasowy'?{}:{wejscia}),...(cena===undefined?{}:{cena:Math.round(cena*100)}),...(x?{id:x.id,wersja:x.wersja,lokalizacje:x.lokalizacje}:{})})
  }
  for(const x of o){
    const r=n.rozwin(k,x.nazwa+' · '+nazwaZ(TYPY,x.typ)+' · '+(x.wejscia?ile(x.wejscia,'wejście','wejścia','wejść')+' w ':'')+ile(x.dni,'dzień','dni','dni')+' · '+nazwaZ(OBEJMUJE,x.obejmuje)+(x.cena===null?'':' · '+liczba(x.cena/100)+' zł')+(x.aktywny?'':' · wycofany'))
    n.formularz(r,pola(x),'Zapisz · '+x.nazwa,async q=>{await zapis({...q,aktywny:x.aktywny},x);return n.odswiez('Zapisano ofertę. Wydane karnety się nie zmieniły.')})
    n.guzik(r,(x.aktywny?'Wycofaj z oferty':'Przywróć do oferty')+' · '+x.nazwa,async()=>{await n.os('produkt',{id:x.id,wersja:x.wersja,nazwa:x.nazwa,rodzaj:x.typ,dni:x.dni,...(x.wejscia?{wejscia:x.wejscia}:{}),obejmuje:x.obejmuje,lokalizacje:x.lokalizacje,cena:x.cena,opis:x.opis,aktywny:!x.aktywny});return n.odswiez(x.aktywny?'Wycofano z oferty.':'Przywrócono do oferty.')})
  }
  const r=n.rozwin(k,'Dodaj do oferty',!o.length)
  n.formularz(r,pola(),'Dodaj karnet do oferty',async q=>{await zapis(q);return n.odswiez('Dodano do oferty.')})
  const z=n.karta(m,'Kończą się w ciągu 14 dni')
  if(!w.length)return n.pusto(z,'Żaden karnet nie kończy się w tym czasie.')
  n.tabela(z,['Klient','Karnet','Do','Wejść zostało','Następny',''],w.map(x=>[x.nazwa,x.karnet,dzien(x.do),x.zostalo===null?'bez limitu':x.zostalo,x.nastepny?'jest':'brak',c=>n.guzik(c,'Kartoteka',()=>n.idz('Klienci',{konto:x.konto}))]),'Kończące się karnety')
}
const STANY={wolne:'wolne',trwa:'trening trwa',czeka:'trening czeka',zajecia:'zajęcia w sali',rezerwacja:'zarezerwowane',zajete:'ktoś jest przy maszynie',nieczynne:'nieczynne',sprawdz:'sprawdź urządzenie'}
const KOLOR={wolne:'dobrze',trwa:'trwa',zajecia:'trwa',nieczynne:'zle',sprawdz:'zle'}
export async function stanowiska(n,m){
  const mozeTrening=['W','M','R'].includes(n.kim),mozeUrz=['W','M','A'].includes(n.kim)
  let [d,kontrakt,sc,kl]=await Promise.all([n.os('stanObiektu'),n.os('kontrakt'),mozeTrening?n.os('scenariusze'):[],mozeTrening?n.os('klienci'):[]])
  const podsum=n.el(m,'p',''),g=n.el(m,'div','','studio-siatka waska'),dol=n.el(m,'div')
  const urzadzenie=(p,u,sam=false)=>n.chip(p,(sam?'':u.nazwa+' · ')+(u.online?u.stan==='gotowe'?'działa':u.stan:u.sparowane?'nie odpowiada':'niesparowane'),u.online?u.stan==='blad'||u.stan==='serwis'?'zle':'dobrze':'uwaga')
  const rysuj=()=>{
    podsum.textContent='Stan z '+d.czas+'. Wolne '+d.stanowiska.filter(s=>s.stan==='wolne').length+' z '+d.stanowiska.length+'. Odświeża się samo.'
    g.replaceChildren()
    if(!d.stanowiska.length)n.pusto(g,'Dodaj stanowiska w zakładce Obiekt.')
    for(const s of d.stanowiska){
      const k=n.karta(g,s.nazwa,'studio-stanowisko '+s.stan);n.chip(k,STANY[s.stan],KOLOR[s.stan]??'uwaga')
      if(s.powod)n.el(k,'p',s.powod)
      if(s.kto)n.el(k,'p',s.kto+(s.trening?' · '+s.trening.nazwa:''))
      if(s.nastepna)n.el(k,'p','Następna rezerwacja '+s.nastepna)
      const c=n.el(k,'div','','studio-chipy');for(const u of s.urzadzenia)urzadzenie(c,u)
      if(s.trening&&mozeTrening)n.guzik(k,'Zakończ trening · '+s.nazwa,async()=>{await n.os('odwolajTrening',{id:s.trening.id});return n.odswiez('Trening zdjęty ze stanowiska.')})
    }
  }
  rysuj()
  n.co(5000,g,async()=>{d=await n.os('stanObiektu');rysuj()})
  if(mozeTrening&&d.stanowiska.length&&kl.length){
    const k=n.karta(dol,'Przypisz trening do stanowiska')
    n.el(k,'p','Osoba musi mieć dziś potwierdzone wejście. Prędkość i opór ustawia sama.')
    n.formularz(k,[{n:'konto',e:'Kto trenuje',t:'wybor',o:kl.map(x=>[x.konto,x.nazwa])},{n:'stanowisko',e:'Stanowisko',t:'wybor',o:d.stanowiska.map(s=>[s.id,s.nazwa])},{n:'scenariusz',e:'Trening',t:'wybor',o:sc.map(s=>[s.id,s.nazwa+' · '+s.minuty+' min'])}],'Przypisz trening',async(q,id)=>{await n.os('przydzielTrening',{klucz:id,...q});return n.odswiez('Trening czeka przy stanowisku.')})
  }
  if(mozeTrening&&kl.length)await rezerwacjeStanowisk(n,n.karta(dol,'Rezerwacje stanowisk'),{klienci:kl})
  const wsz=[...d.stanowiska.flatMap(s=>s.urzadzenia.map(u=>({...u,przy:s.nazwa}))),...d.urzadzenia],k=n.karta(dol,'Urządzenia'),l=n.el(k,'ul','','studio-lista')
  if(!wsz.length)n.pusto(k,'Nie ma jeszcze urządzeń. Dodaj ekran, tablet albo kiosk i otwórz na nim adres /stanowisko.')
  for(const u of wsz){
    const e=n.el(l,'li'),t=n.el(e,'div');n.el(t,'b',u.nazwa);n.el(t,'small',u.opis+(u.przy?' · '+u.przy:''));urzadzenie(e,u,true)
    if(u.online&&u.polecenia.includes('powitaj')){const r=n.rozwin(e,'Powitaj');n.formularz(r,[{n:'tekst',e:'Co powiedzieć',max:120,v:'Dzień dobry! Dobrze Cię widzieć.'}],'Wyślij powitanie',async q=>{await n.os('polecenieUrzadzenia',{id:u.id,polecenie:'powitaj',...q});return 'Wysłano. Urządzenie ma na to 10 sekund.'},{klasa:''})}
    if(u.online&&u.polecenia.includes('gest')){const r=n.rozwin(e,'Gest');n.formularz(r,[{n:'gest',e:'Gest',t:'wybor',o:kontrakt.gesty.map(x=>[x,x])}],'Wykonaj gest',async q=>{await n.os('polecenieUrzadzenia',{id:u.id,polecenie:'gest',...q});return 'Wysłano gest.'},{klasa:''})}
    if(u.online)n.guzik(e,'Stop',async()=>{await n.os('polecenieUrzadzenia',{id:u.id,polecenie:'stop'});return 'Wysłano stop · '+u.nazwa+'. To kończy zapis, a nie ruch maszyny.'})
    if(mozeUrz){
      n.guzik(e,u.sparowane?'Sparuj ponownie':'Sparuj',async()=>{const w=await n.os('parujUrzadzenie',{id:u.id});kod.replaceChildren();n.el(kod,'p','Kod dla „'+u.nazwa+'”. Otwórz na tym urządzeniu adres '+location.origin+'/stanowisko i wpisz:');n.el(kod,'strong',w.kod);n.el(kod,'p','Kod działa 5 minut i tylko raz.');kod.scrollIntoView({block:'center'});return 'Kod parowania jest gotowy.'})
      n.guzik(e,'Usuń',async()=>{await n.os('usunUrzadzenie',{id:u.id});return n.odswiez('Usunięto urządzenie · '+u.nazwa)})
    }
  }
  const kod=n.el(k,'div','','studio-kod')
  kod.dataset.kod=''
  if(!mozeUrz)return
  const ROLE=Object.entries(kontrakt.role),r=n.rozwin(k,'Dodaj urządzenie',!wsz.length)
  n.formularz(r,[{n:'rola',e:'Co to jest',t:'wybor',o:ROLE.map(([i,x])=>[i,x.nazwa+(x.stanowisko?' (przy stanowisku)':'')])},{n:'nazwa',e:'Nazwa',max:60},{n:'lokalizacja',e:'Miejsce',t:'wybor',o:otwarte(n)},{n:'stanowisko',e:'Stanowisko',t:'wybor',v:'',o:[['','Bez stanowiska'],...d.stanowiska.map(s=>[s.id,s.nazwa])]}],'Dodaj urządzenie',async q=>{await n.os('dodajUrzadzenie',q);return n.odswiez('Dodano. Teraz je sparuj.')})
}
export function tablicaZajec(n,p,t){
  if(!t.wiersze.length)return n.pusto(p,'Nikt jeszcze nie dołączył do ekranu zajęć.')
  n.el(p,'p',ile(t.osob,'osoba','osoby','osób')+(t.zdalnie?', w tym zdalnie '+t.zdalnie:'')+' · wspólnie potwierdzone '+t.wspolnie+'%'+(t.metry?' · '+liczba(t.metry)+' m':''))
  n.tabela(p,['Kto','Kroki',...(t.metry?['Metry']:[])],t.wiersze.map(u=>[u.kto+(u.zdalnie?' (zdalnie)':''),u.kroki,...(t.metry?[u.metry]:[])]),'Wyniki zajęć')
}
export function krokZajec(n,p,z){
  const k=n.el(p,'div','','studio-krok')
  n.el(k,'small',z.krok?'Krok '+(z.krok.nr+1)+' z '+z.krokow+' · wysiłek '+z.krok.wysilek+' na 10':'Koniec scenariusza')
  n.el(k,'strong',z.krok?.nazwa??'Dziękujemy!')
  if(z.krok)n.el(k,'span',zegar(z.krok.zostaloMs/1000),'czas')
  n.el(k,'p',z.kwestia)
  if(z.nastepny)n.el(k,'small','Potem: '+z.nastepny.nazwa+' · '+zegar(z.nastepny.sekundy))
}
export async function zywe(n,m){
  const moze=['W','M','T'].includes(n.kim)&&n.ma('zywe'),g=n.el(m,'div')
  let lista=await n.os('zywe')
  const steruj=(z,akcja,t)=>async()=>{const w=await n.os('sterujZajeciami',{id:z.id,akcja});lista=await n.os('zywe');rysuj();if(akcja==='koniec'){await n.odswiez();return w.tekst}return t}
  const rysuj=()=>{
    g.replaceChildren()
    if(!lista.length)n.pusto(g,'Teraz nie trwają zajęcia na żywo. Zaczniesz je z kalendarza, w dniu terminu.')
    for(const z of lista){
      const s=n.el(g,'div','','studio-siatka'),k=n.karta(s,z.nazwa)
      if(z.stan==='pauza')n.chip(k,'przerwa','uwaga')
      krokZajec(n,k,z)
      if(moze&&z.steruje){
        const p=n.el(k,'div','','studio-pasek')
        if(z.stan==='trwa'){n.guzik(p,'Przerwa',steruj(z,'pauza','Przerwa.'));if(z.krok)n.guzik(p,'Następny krok',steruj(z,'nastepny','Następny krok.'))}
        else n.guzik(p,'Wracamy',steruj(z,'wznow','Zajęcia trwają.'),'glowny')
        n.guzik(p,'Zakończ zajęcia',steruj(z,'koniec'))
      }
      tablicaZajec(n,n.karta(s,'Grupa'),z.tablica)
    }
  }
  rysuj()
  n.co(1500,g,async()=>{const l=await n.os('zywe');if(lista.length&&!l.length)return n.odswiez();lista=l;rysuj()})
  if(n.kim!=='R'){
    const l=await n.os('minioneZajecia'),k=n.karta(m,'Podsumowania'),u=n.el(k,'ul','','studio-lista')
    if(!l.length)n.pusto(k,'Pojawią się po pierwszych zajęciach na żywo.')
    for(const z of l.slice(0,15)){const e=n.el(u,'li'),t=n.el(e,'div');n.el(t,'b',dzien(z.kiedy)+' '+z.godzina+' · '+z.nazwa);n.el(t,'small',z.tekst)}
  }
  await biblioteka(n,m,moze)
}
async function biblioteka(n,m,moze){
  const l=await n.os('scenariusze'),k=n.karta(m,'Biblioteka scenariuszy'),R=[['bieg','Bieg'],['rower','Rower'],['sila','Siła'],['mobilnosc','Mobilność'],['mieszany','Mieszany']],P=[['start','Na początek'],['sredni','Średni'],['mocny','Mocny']]
  for(const s of l){
    const r=n.rozwin(k,s.nazwa+' · '+s.minuty+' min · '+nazwaZ(R,s.rodzaj)+' · '+nazwaZ(P,s.poziom)+(s.wlasny?' · własny':''))
    if(s.opis)n.el(r,'p',s.opis)
    n.tabela(r,['Krok','Czas','Wysiłek'],s.kroki.map(x=>[x.nazwa,zegar(x.sekundy),x.wysilek+' na 10']),s.nazwa)
    if(s.wlasny&&moze)edytor(n,r,R,P,s)
  }
  if(moze)edytor(n,n.rozwin(k,'Dodaj własny scenariusz'),R,P)
}
// Jeden krok w linii: nazwa; minuty; wysiłek; wskazówka. Szybciej niż dwadzieścia pól, a serwer i tak sprawdza każdy krok.
function edytor(n,p,R,P,s){
  const tekst=s?.kroki.map(x=>[x.nazwa,String(Math.round(x.sekundy/6)/10).replace('.',','),x.wysilek,x.wskazowka].join('; ')).join('\n')??'Rozgrzewka; 5; 3; Zacznij spokojnie\nBieg; 20; 4; Tempo rozmowy\nWyciszenie; 5; 2; Zwalniaj'
  n.formularz(p,[{n:'nazwa',e:'Nazwa',v:s?.nazwa,max:60},{n:'rodzaj',e:'Rodzaj',t:'wybor',v:s?.rodzaj,o:R},{n:'poziom',e:'Poziom',t:'wybor',v:s?.poziom,o:P},{n:'opis',e:'Opis',v:s?.opis,max:200,puste:true},{n:'kroki',e:'Kroki, każdy w osobnej linii: nazwa; minuty; wysiłek 1–10; wskazówka',t:'dlugi',v:tekst,max:9000}],s?'Zapisz · '+s.nazwa:'Dodaj scenariusz',async q=>{
    const kroki=q.kroki.split('\n').filter(x=>x.trim()).map(x=>{const [nazwa,min,wys,...w]=x.split(';').map(y=>y.trim());return {nazwa:nazwa??'',sekundy:Math.round(Number((min??'').replace(',','.'))*60),wysilek:Number(wys),wskazowka:w.join('; ')}}),zly=kroki.findIndex(x=>!x.nazwa||!(x.sekundy>=10)||!(x.wysilek>=1&&x.wysilek<=10))
    if(zly>=0)return 'Popraw krok '+(zly+1)+': nazwa; minuty; wysiłek od 1 do 10; wskazówka.'
    await n.os('zapiszScenariusz',{...(s?{id:s.id,wersja:s.wersja}:{}),...q,kroki})
    return n.odswiez('Zapisano scenariusz.')
  })
  if(s)n.guzik(p,'Usuń z biblioteki · '+s.nazwa,async()=>{await n.os('zapiszScenariusz',{id:s.id,wersja:s.wersja,nazwa:s.nazwa,rodzaj:s.rodzaj,poziom:s.poziom,opis:s.opis,kroki:s.kroki,aktywny:false});return n.odswiez('Usunięto z biblioteki. Dawne zajęcia zostają.')})
}
export function tabelaLigi(n,k,l){
  n.el(k,'p',l.miara+' · '+dzien(l.od)+' – '+dzien(l.do))
  n.tabela(k,['Studio','Wynik'],l.studia.map((s,i)=>[(i+1)+'. '+s.nazwa+(s.my?' (Wy)':''),s.za_malo?'za mało osób':liczba(s.wynik)]),l.nazwa)
}
export async function razem(n,m){
  const [w,l]=await Promise.all([n.os('wyzwania'),n.os('ligi')]),s=n.el(m,'div','','studio-siatka'),d=dzisiaj()
  const k=n.karta(s,'Wspólne wyzwania')
  if(!w.length)n.pusto(k,'Nie ma teraz wyzwania. Liczą się wejścia osób, które same dołączyły.')
  for(const x of w){n.el(k,'h3',x.nazwa);const p=n.el(k,'progress');p.max=100;p.value=x.procent;p.setAttribute('aria-label',x.nazwa);n.el(k,'p',x.wynik+' z '+x.cel+' wejść · '+ile(x.osob,'osoba','osoby','osób')+' · do '+dzien(x.do));if(n.ma('zywe'))n.guzik(k,'Zakończ · '+x.nazwa,async()=>{await n.os('zakonczWyzwanie',{id:x.id});return n.odswiez('Wyzwanie zakończone.')})}
  if(n.ma('zywe')){const r=n.rozwin(k,'Dodaj wyzwanie',!w.length);n.formularz(r,[{n:'nazwa',e:'Nazwa',max:60,p:'Sto wejść w styczniu'},{n:'cel',e:'Ile wejść razem',t:'liczba',v:100,min:1,max:100000},{n:'od',e:'Od',t:'data',v:d},{n:'do',e:'Do',t:'data',v:dodaj(d,29),min:d}],'Dodaj wyzwanie',async(q,klucz)=>{await n.os('dodajWyzwanie',{klucz,...q});return n.odswiez('Dodano wyzwanie. Klienci dołączą sami.')})}
  const g=n.karta(s,'Liga studiów')
  n.el(g,'p','Studia widzą tylko swoje nazwy i jedną liczbę. Przy mniej niż pięciu osobach wynik się nie pokazuje.')
  for(const x of l){n.el(g,'h3',x.nazwa);tabelaLigi(n,g,x);if(n.kim!=='W')continue;if(x.kod)n.el(g,'p','Kod zaproszenia dla innego studia: '+x.kod);n.guzik(g,'Opuść ligę · '+x.nazwa,async()=>{await n.os('opuscLige',{id:x.id});return n.odswiez('Studio opuściło ligę.')})}
  if(n.kim!=='W'||!n.ma('zywe'))return
  const a=n.rozwin(g,'Załóż ligę'),b=n.rozwin(g,'Dołącz kodem')
  n.formularz(a,[{n:'nazwa',e:'Nazwa',max:60},{n:'miara',e:'Co porównujemy',t:'wybor',o:[['wizyty','Wizyty na osobę'],['osoby','Liczbę osób, które przyszły']]},{n:'od',e:'Od',t:'data',v:d},{n:'do',e:'Do',t:'data',v:dodaj(d,27),min:d}],'Załóż ligę',async(q,klucz)=>{await n.os('zalozLige',{klucz,...q});return n.odswiez('Liga gotowa. Przekaż kod drugiemu studiu.')})
  n.formularz(b,[{n:'kod',e:'Kod od drugiego studia',max:20}],'Dołącz do ligi',async q=>{await n.os('dolaczDoLigi',q);return n.odswiez('Studio dołączyło do ligi.')})
}
