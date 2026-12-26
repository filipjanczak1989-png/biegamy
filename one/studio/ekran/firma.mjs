// Strona klubu, dokumenty, wydarzenia, analizy, sieć, wsparcie i wdrożenie.
import {dzisiaj,dodaj,dzien,chwila,liczba,ile,nazwaZ,DNI} from './wspolny.mjs'
import {kolumny,paski,linie} from './wykresy.mjs'
import {zl,symulacja} from './kasa.mjs'

const DOK=[['regulamin','Regulamin obiektu'],['umowa','Warunki karnetu'],['prywatnosc','Informacja o danych'],['bezpieczenstwo','Zasady bezpieczeństwa']]
async function png(plik,max=640){
  const b=await createImageBitmap(plik),s=Math.min(1,max/Math.max(b.width,b.height)),c=document.createElement('canvas')
  for(let k=s;k>.05;k*=.8){c.width=Math.max(1,Math.round(b.width*k));c.height=Math.max(1,Math.round(b.height*k));c.getContext('2d').drawImage(b,0,0,c.width,c.height);const d=c.toDataURL('image/png').split(',')[1];if(d.length<=260000)return d}
}
// Wizytówka klubu wygląda tak samo u właściciela i u klienta.
export function wizytowka(n,p,w){
  if(w.opis)n.el(p,'p',w.opis,'duze')
  if(w.zdjecia.length){const g=n.el(p,'div','','studio-galeria');for(const z of w.zdjecia){const f=n.el(g,'figure'),i=n.el(f,'img');i.src=z.obraz;i.alt=z.podpis;n.el(f,'figcaption',z.podpis)}}
  for(const l of w.lokalizacje){n.el(p,'h3',l.nazwa);n.el(p,'p',[l.adres,l.otwarte.every(g=>g&&g[0]===0&&g[1]===1440)?'czynne całą dobę':l.otwarte.map((g,i)=>g?DNI[i]+' '+[g[0],g[1]].map(m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')).join('–'):null).filter(Boolean).join(', ')].filter(Boolean).join(' · '))}
  if(w.telefon||w.email||w.strona)n.el(p,'p',[w.telefon,w.email,w.strona].filter(Boolean).join(' · '))
}
export async function klub(n,m){
  const w=await n.os('witryna'),pisze='WA'.includes(n.kim),W=n.kim==='W',s=n.el(m,'div','','studio-siatka'),k=n.karta(s,w.marka.nazwa)
  wizytowka(n,k,w)
  if(!w.opis&&!w.zdjecia.length)n.pusto(k,'Dodaj opis i zdjęcia, a klienci zobaczą je w zakładce O mnie.')
  if(pisze){
    n.formularz(n.rozwin(k,'Zmień dane klubu',!w.wersja),[{n:'opis',e:'O klubie',t:'dlugi',v:w.opis,max:600,puste:true},{n:'telefon',e:'Telefon',v:w.telefon,max:40,puste:true},{n:'email',e:'E-mail',v:w.email,max:120,puste:true},{n:'strona',e:'Strona, https',v:w.strona,max:200,puste:true},{n:'ekran',e:'Tekst na ekranie powitalnym',v:w.ekran,max:80,puste:true},{n:'gosc',e:'Wiadomość dla gościa z zaproszeniem',v:w.gosc,max:200,puste:true},{n:'domena',e:'Własna domena (zamówienie, podłącza ją operator)',v:w.domena??'',max:100,puste:true}],'Zapisz dane klubu',async({domena,...q})=>{await n.os('zapiszWitryne',{...q,...(domena?{domena}:{}),wersja:w.wersja});return n.odswiez('Zapisano. Klienci widzą to od razu.')})
    const z=n.rozwin(k,'Zdjęcia · '+w.zdjecia.length+' z 6')
    for(const x of w.zdjecia)n.guzik(z,'Usuń zdjęcie · '+x.podpis,async()=>{await n.os('usunZdjecie',{id:x.id});return n.odswiez('Usunięto zdjęcie.')})
    if(w.zdjecia.length<6){const f=n.formularz(z,[{n:'podpis',e:'Co jest na zdjęciu',max:80}],'Dodaj zdjęcie',async(q,id)=>{const p=i.files[0];if(!p)return 'Najpierw wybierz plik.';await n.os('dodajZdjecie',{klucz:id,podpis:q.podpis,png:await png(p)});return n.odswiez('Dodano zdjęcie. Dane o miejscu i aparacie zostały usunięte.')},{klasa:''}),l=n.el(f,'label','Plik ze zdjęciem bez rozpoznawalnych osób'),i=n.el(l,'input');i.type='file';i.accept='image/png,image/jpeg,image/webp';f.prepend(l)}
  }
  const d=n.karta(s,'Dokumenty')
  n.el(d,'p','Opublikowanej wersji nie da się zmienić. Nowa treść dostaje nowy numer i prosi klientów o nową zgodę. Treść sprawdza prawnik klubu, nie system.')
  for(const [id,nazwa] of DOK){
    const x=w.dokumenty.find(y=>y.rodzaj===id),r=n.rozwin(d,nazwa+' · '+(x?'wersja '+x.nr+' od '+dzien(x.od):'brak'))
    r.ontoggle=async()=>{if(!r.open||r.dataset.jest)return;r.dataset.jest='1';const t=x?(await n.os('dokumentStudia',{rodzaj:id})).tresc:'';if(t)n.el(r,'p',t,'studio-tresc');if(W)n.formularz(r,[{n:'tresc',e:'Nowa treść',t:'dlugi',v:t,max:20000},{n:'od',e:'Obowiązuje od',t:'data',v:dzisiaj(),min:dzisiaj()}],'Opublikuj · '+nazwa,async q=>{await n.os('opublikujDokument',{rodzaj:id,...q,nr:x?.nr??0});return n.odswiez('Opublikowano nową wersję.')},{klasa:''})}
  }
  const e=n.karta(s,'Wydarzenia i wyzwania klubu')
  if(!w.wydarzenia.length)n.pusto(e,'Nic nie jest zaplanowane.')
  for(const x of w.wydarzenia){n.el(e,'h3',dzien(x.dzien)+' '+x.godzina+' · '+x.nazwa+(x.odwolane?' (odwołane)':''));n.el(e,'p',[x.opis,'zapisanych '+x.zapisanych+(x.miejsc?' z '+x.miejsc:'')].filter(Boolean).join(' · '));if('WM'.includes(n.kim)&&!x.odwolane)n.guzik(e,'Odwołaj · '+x.nazwa,async()=>{await n.os('zapiszWydarzenie',{klucz:x.id,nazwa:x.nazwa,opis:x.opis,lokalizacja:x.lokalizacja,dzien:x.dzien,godzina:x.godzina,...(x.miejsc?{miejsc:x.miejsc}:{}),odwolane:true});return n.odswiez('Odwołano wydarzenie.')})}
  const lok=n.o.lokalizacje.filter(l=>!l.zamknieta).map(l=>[l.id,l.nazwa])
  if('WM'.includes(n.kim)&&lok.length)n.formularz(n.rozwin(e,'Dodaj wydarzenie'),[{n:'nazwa',e:'Nazwa',max:80},{n:'opis',e:'Opis',t:'dlugi',max:600,puste:true},{n:'lokalizacja',e:'Miejsce',t:'wybor',o:lok},{n:'dzien',e:'Dzień',t:'data',v:dodaj(dzisiaj(),7),min:dzisiaj()},{n:'godzina',e:'Godzina',t:'godzina',v:'10:00'},{n:'miejsc',e:'Ile miejsc, puste: bez limitu',t:'liczba',min:1,puste:true}],'Dodaj wydarzenie',async({miejsc,...q},id)=>{await n.os('zapiszWydarzenie',{klucz:id,...q,...(miejsc?{miejsc}:{})});return n.odswiez('Dodano wydarzenie.')},{klasa:''})
}
const CZESCI=[['finanse','Finanse'],['klienci','Klienci'],['obiekt','Obiekt'],['personel','Personel'],['trenerzy','Rozliczenie prowadzących']]
export async function analizy(n,m){
  const d=dzisiaj(),a={co:'finanse',od:dodaj(d,-29),do:d,...n.arg},cz=CZESCI.filter(([c])=>n.kim==='W'||(n.kim==='K'?['finanse','trenerzy'].includes(c):c!=='trenerzy')),lok=n.o.lokalizacje.filter(l=>!l.zamknieta),p=n.el(m,'div','','studio-pasek nie-druk'),q={od:a.od,do:a.do,...(a.lokalizacja?{lokalizacja:a.lokalizacja}:{})}
  n.wybor(p,'Co',cz,a.co,co=>n.idz('Analizy',{...a,co}))
  n.wybor(p,'Okres',[[6,'7 dni'],[29,'30 dni'],[89,'90 dni'],[364,'rok']],String(Math.round((new Date(a.do)-new Date(a.od))/864e5)),x=>n.idz('Analizy',{...a,od:dodaj(d,-x),do:d}))
  if(lok.length>1)n.wybor(p,'Miejsce',[['','Wszystkie'],...lok.map(l=>[l.id,l.nazwa])],a.lokalizacja??'',l=>n.idz('Analizy',{...a,lokalizacja:l||undefined}))
  n.guzik(p,'Pobierz CSV',async()=>{const x=await n.os('eksportAnalizy',{co:a.co,...q});n.pobierz(x.nazwa,x.tresc);return 'Pobrano plik. Eksport jest zapisany w dzienniku.'})
  n.guzik(p,'Drukuj albo zapisz PDF',async()=>{document.body.dataset.druk='raport';try{print()}finally{delete document.body.dataset.druk}})
  const r=n.el(m,'article','','studio-raport');n.el(r,'p',n.o.nazwa+' · '+nazwaZ(cz,a.co)+' · '+dzien(a.od,{day:'numeric',month:'long',year:'numeric'})+' – '+dzien(a.do,{day:'numeric',month:'long',year:'numeric'}),'studio-okres')
  await ({finanse,klienci:klienciA,obiekt:obiektA,personel:personelA,trenerzy})[a.co](n,r,q)
  const met=n.rozwin(m,'Jak to liczymy');n.tabela(met,['Miara','Metoda'],(await n.os('metody')).map(x=>[x.nazwa,x.opis]),'Metody')
}
async function finanse(n,m,q){
  const x=await n.os('analizaFinansow',q),z=x.zrealizowane;symulacja(n,m,'Wszystkie kwoty pochodzą z symulowanej sprzedaży.')
  const a=n.karta(m,'Zrealizowane w okresie');n.miary(a,[['Należności brutto',zl(z.naleznosciBrutto),'to, co sprzedano'],['Należności netto',zl(z.naleznosciNetto),'bez VAT'],['Wpłaty po zwrotach',zl(z.wplywy),'to, co wpłynęło'],['Zwroty',zl(z.zwroty)],['Na osobę, netto',zl(x.arpu),ile(x.osob,'osoba','osoby','osób')],['Koszty serwisu',zl(z.kosztySerwisu)],['Prowadzący',zl(z.kosztProwadzacych),z.bezStawki?'bez stawki: '+z.bezStawki:'według stawek']])
  const s=n.el(m,'div','','studio-siatka'),b=n.karta(s,'Na dziś');n.miary(b,[['Zaległości',zl(x.naDzis.zaleglosci),ile(x.naDzis.dluznikow,'osoba','osoby','osób')],['Powtarzalny, 30 dni',zl(x.naDzis.powtarzalny),'umów: '+x.naDzis.umow]])
  const c=n.karta(s,'Prognoza na 30 dni','studio-prognoza');n.miary(c,[['Odnowienia umów',zl(x.prognoza.odnowienia),'umów: '+x.prognoza.umow]]);n.el(c,'p','To przewidywanie, nie przychód. Zakłada, że nikt nie zrezygnuje i nikt nowy nie przyjdzie.')
  if(x.miesiace.length>1){const k=n.karta(m,'Należności i wpłaty miesiąc po miesiącu');linie(k,n,{opis:'Należności i wpłaty w złotych',etykiety:x.miesiace.map(w=>w.miesiac.slice(5)+'.'+w.miesiac.slice(2,4)),serie:[{nazwa:'Należności',v:x.miesiace.map(w=>Math.round(w.naleznosci/100))},{nazwa:'Wpłaty',v:x.miesiace.map(w=>Math.round(w.wplaty/100))}],jednostka:'zł'})}
  const t=n.el(m,'div','','studio-siatka'),k=n.karta(t,'Co się sprzedaje');n.tabela(k,['Pozycja','Sztuk','Brutto','Netto'],x.produkty.map(w=>[w.nazwa,w.sztuk,zl(w.brutto),zl(w.netto)]),'Sprzedaż')
  if(x.lokalizacje.length>1){const l=n.karta(t,'Lokalizacje');n.tabela(l,['Miejsce','Należności'],x.lokalizacje.map(w=>[w.nazwa,zl(w.naleznosci)]),'Lokalizacje')}
  if(x.zajecia.length){const w=n.karta(m,'Wynik zajęć');n.tabela(w,['Zajęcia','Terminy','Osoby','Przychód netto','Koszt','Wynik'],x.zajecia.map(y=>[y.nazwa+' '+y.godzina,y.terminow,y.osob,zl(y.przychod),y.bezStawki?'brak stawki':zl(y.koszt),y.wynik===null?'—':zl(y.wynik)]),'Wynik zajęć')}
}
async function klienciA(n,m,q){
  const x=await n.os('analizaKlientow',q);n.miary(m,[['Aktywni',x.aktywni,'z '+x.wszyscy],['Nowi',x.nowi],['Odejścia',x.odejscia],['Wizyty na osobę',x.naTydzien===null?'—':liczba(x.naTydzien),'w tygodniu'],['Średnia wizyta',x.czasWizyty===null?'—':x.czasWizyty+' min','z '+x.zWyjsciem+' wizyt z wyjściem'],['Niewykorzystane pakiety',x.niewykorzystane]])
  const s=n.el(m,'div','','studio-siatka'),r=n.karta(s,'Retencja'),l=x.retencja.filter(w=>w.procent!==null);if(l.length)kolumny(r,n,{opis:'Część osób, która wróciła w następnym miesiącu',dane:l.map(w=>({e:w.miesiac.slice(5)+'.'+w.miesiac.slice(2,4),v:w.procent})),jednostka:'%',naglowek:'Miesiąc'});else n.pusto(r,'Potrzebne są co najmniej dwa miesiące wizyt.')
  const k=n.karta(s,'Od zapytania do klienta');n.miary(k,[['Zapytania',x.lejek.zapytan],['Pierwsze wizyty',x.lejek.prob],['Konwersja',x.lejek.konwersja===null?'—':x.lejek.konwersja+'%']]);if(x.lejek.zrodla.length)n.tabela(k,['Źródło','Zapytania','Klienci'],x.lejek.zrodla.map(w=>[w.nazwa,w.ile,w.klientow]),'Źródła')
}
async function obiektA(n,m,q){
  const x=await n.os('analizaObiektu',q),k=n.karta(m,'Kiedy przychodzą'),od=5,do_=23,max=Math.max(.1,...x.oblozenie.flat())
  n.tabela(k,['Dzień',...Array.from({length:do_-od},(_,i)=>String(i+od))],x.oblozenie.map((r,i)=>[DNI[i],...r.slice(od,do_).map(v=>c=>{c.textContent=v?liczba(v):'';c.className='s'+Math.round(5*v/max)})]),'Średnia liczba wejść w godzinie');k.querySelector('table')?.classList.add('studio-cieplo')
  n.el(k,'p','Średnia liczba wejść w danej godzinie. Ciemniejsze pole to większy ruch.')
  const s=n.el(m,'div','','studio-siatka'),p=n.karta(s,'Najczęściej używane stanowiska'),l=x.stanowiska.filter(w=>w.minuty).slice(0,12);if(l.length)paski(p,n,{opis:'Wykorzystanie stanowisk',dane:l.map(w=>({e:w.nazwa,v:w.procent}))});else n.pusto(p,'W tym okresie nikt nie używał stanowisk z zapisem.')
  const z=n.karta(s,'Przestoje i kolejki');if(x.przestoje.length)n.tabela(z,['Stanowisko','Godziny'],x.przestoje.map(w=>[w.nazwa,w.godzin]),'Przestoje');else n.pusto(z,'Bez przestojów.');if(x.kolejki.length)n.tabela(z,['Zajęcia','Czekało'],x.kolejki.slice(0,10).map(w=>[w.nazwa+' '+w.godzina,w.osob]),'Kolejki')
  const u=n.karta(s,'Zużycie sprzętu');n.tabela(u,['Urządzenie','Godziny','Kilometry'],x.zuzycie.slice(0,20).map(w=>[w.nazwa,liczba(w.godziny),liczba(Math.round(w.metry/1000))]),'Zużycie')
  const o=n.karta(s,'Sale');n.tabela(o,['Sala','Zajęta przez zajęcia'],x.sale.map(w=>[w.nazwa,w.zajete===null?'—':w.zajete+'%']),'Sale')
}
async function personelA(n,m,q){const x=await n.os('analizaPersonelu',q),k=n.karta(m,'Praca zespołu');if(!x.osoby.length)return n.pusto(k,'W tym okresie nie ma zmian ani zajęć.');n.tabela(k,['Osoba','Grafik, h','Zajęcia','Indywidualne','Zajęcia w grafiku','Wypełnienie'],x.osoby.map(o=>[o.nazwa,liczba(o.godzinGrafiku),o.zajec,o.indywidualnych,o.naZajeciach===null?'—':o.naZajeciach+'%',o.wypelnienie===null?'—':o.wypelnienie+'%']),'Personel')}
async function trenerzy(n,m,q){
  const l=await n.os('rozliczenieTrenerow',q),k=n.karta(m,'Do sprawdzenia przed rozliczeniem');n.el(k,'p','To podstawa do rozmowy z księgowością, a nie lista płac.')
  if(!l.length)return n.pusto(k,'W tym okresie nikt nie prowadził zajęć.')
  n.tabela(k,['Osoba','Zajęcia','Godziny','Za zajęcia','Za godzinę','Razem'],l.map(o=>[o.nazwa,o.zajec,liczba(o.godzin),zl(o.zaZajecia),zl(o.zaGodzine),zl(o.doRozliczenia)]),'Rozliczenie')
  if(n.kim!=='W')return
  for(const o of l)n.formularz(n.rozwin(k,'Stawka · '+o.nazwa,o.zaZajecia===null),[{n:'zaZajecia',e:'Za zajęcia, zł',t:'liczba',v:(o.zaZajecia??0)/100,min:0,max:10000},{n:'zaGodzine',e:'Za godzinę, zł',t:'liczba',v:(o.zaGodzine??0)/100,min:0,max:10000}],'Zapisz stawkę · '+o.nazwa,async w=>{await n.os('zapiszStawke',{konto:o.konto,zaZajecia:Math.round(w.zaZajecia*100),zaGodzine:Math.round(w.zaGodzine*100),wersja:o.wersja});return n.odswiez('Zapisano stawkę.')},{klasa:''})
}
export async function siec(n,m){
  const l=await n.os('sieci');n.el(m,'p','Każdy klub zostaje osobną organizacją i sam odpowiada za swoje dane. Sieć widzi tylko liczby, i to od pięciu osób.')
  for(const s of l){
    const k=n.karta(m,s.nazwa);n.chip(k,s.prowadze?'prowadzisz tę sieć':'jesteś w tej sieci','dobrze')
    n.tabela(k,['Klub','Lokalizacje','Stanowiska','Awarie','Wizyty 28 dni','Osoby','Wypełnienie','Należności netto'],s.kluby.map(x=>[x.nazwa+(x.my?' (Ty)':''),x.lokalizacji??'—',x.stanowisk??'—',x.awarii??'—',x.wizyt??'—',x.osob??'—',x.wypelnienie==null?'—':x.wypelnienie+'%',x.naleznosciNetto===undefined?'nie udostępnia':zl(x.naleznosciNetto)]),'Kluby w sieci')
    if(s.kod){const r=n.rozwin(k,'Kod dla kolejnego klubu');n.el(r,'code',s.kod);n.el(r,'p','Przekaż go właścicielowi klubu. Dołącza sam i sam decyduje, czy pokazać finanse.')}
    n.guzik(k,s.prowadze?'Zakończ sieć':'Opuść sieć',async()=>{await n.os('opuscSiec',{id:s.id});return n.odswiez(s.prowadze?'Sieć zakończona. Kluby działają dalej osobno.':'Klub opuścił sieć.')})
  }
  const g=n.el(m,'div','','studio-siatka');n.formularz(n.karta(g,'Dołącz do sieci'),[{n:'kod',e:'Kod sieci',max:20},{n:'finanse',e:'Pokaż sieci sumę należności',t:'tak'}],'Dołącz',async q=>{const w=await n.os('dolaczDoSieci',q);return n.odswiez('Klub jest w sieci '+w.nazwa+'.')})
  if(n.ma('multi'))n.formularz(n.karta(g,'Załóż sieć'),[{n:'nazwa',e:'Nazwa sieci albo franczyzy',max:60}],'Załóż sieć',async(q,id)=>{await n.os('zalozSiec',{klucz:id,...q});return n.odswiez('Sieć gotowa. Kod dla klubów jest na karcie.')})
}
const BILET={nowy:'nowe','w toku':'w toku','czeka na klub':'czeka na Ciebie',zamkniety:'zamknięte'}
export async function wsparcie(n,m){
  const [b,d]=await Promise.all([n.os('mojeBilety'),n.kim==='W'?n.os('dostepWsparcia'):[]])
  if(n.kim==='W'){
    const k=n.karta(m,'Dostęp wsparcia do ustawień');n.el(k,'p','Operator może tylko poprosić. Bez Twojej zgody nie zobaczy nic, a ze zgodą zobaczy ustawienia, stanowiska i ofertę. Nigdy klientów. Dostęp gaśnie sam.')
    if(!d.length)n.pusto(k,'Nikt nie prosił o dostęp.')
    for(const x of d){const e=n.el(k,'div','','studio-wiersz');n.el(e,'b',x.powod+' · '+x.minuty+' min');n.chip(e,({czeka:'czeka na decyzję',otwarty:'otwarty do '+chwila(x.do),odmowa:'odmowa',cofniety:'cofnięty',zakonczony:'zakończony'})[x.stan]??x.stan,x.stan==='otwarty'?'uwaga':'');n.el(e,'small',x.slad.length?'Odczyty: '+x.slad.map(s=>chwila(s.czas??s)).join(', '):'Bez odczytów');if(x.stan==='czeka')n.guzik(e,'Zgadzam się na '+x.minuty+' min',async()=>{await n.os('decyzjaODostepie',{id:x.id,zgoda:true});return n.odswiez('Dostęp otwarty. Możesz go cofnąć w każdej chwili.')},'glowny');if(['czeka','otwarty'].includes(x.stan))n.guzik(e,x.stan==='czeka'?'Nie zgadzam się':'Cofnij dostęp',async()=>{await n.os('decyzjaODostepie',{id:x.id,zgoda:false});return n.odswiez('Dostęp zamknięty.')})}
  }
  const k=n.karta(m,'Zgłoszenia do operatora Studio OS')
  for(const x of b){const r=n.rozwin(k,x.tytul+' · '+BILET[x.stan]);for(const w of x.wpisy)n.el(r,'p',(w.strona==='klub'?'Klub':'Operator')+', '+chwila(w.czas)+': '+w.tekst)}
  n.formularz(n.rozwin(k,'Nowe zgłoszenie',!b.length),[{n:'tytul',e:'Temat',max:80},{n:'tekst',e:'Co się dzieje, bez nazwisk klientów',t:'dlugi',max:1000},{n:'pilnosc',e:'Pilność',t:'wybor',o:[['zwykla','Zwykła'],['pilna','Pilna: klub nie może pracować']]}],'Wyślij do operatora',async(q,id)=>{await n.os('zglosDoPlatformy',{klucz:id,...q});return n.odswiez('Zgłoszenie jest u operatora.')},{klasa:''})
}
const DOKAD={Firma:'Wdrożenie','Inteligentne studio':'Stanowiska',Dokumenty:'Klub'}
export async function wdrozenie(n,m){
  const x=await n.os('wdrozenie'),lok=n.o.lokalizacje.filter(l=>!l.zamknieta).map(l=>[l.id,l.nazwa]),k=n.karta(m,x.gotowe===x.kroki.length?'Klub gotowy do otwarcia próbnego':'Gotowe '+x.gotowe+' z '+x.kroki.length),p=n.el(k,'progress');p.max=x.kroki.length;p.value=x.gotowe;p.setAttribute('aria-label','Postęp wdrożenia')
  const u=n.el(k,'ol','','studio-kroki');for(const c of x.kroki){const e=n.el(u,'li','',c.gotowe?'gotowe':'');n.el(e,'span',(c.gotowe?'✓ ':'')+c.nazwa);const cel=DOKAD[c.ekran]??c.ekran;if(!c.gotowe&&cel!=='Wdrożenie')n.guzik(e,'Otwórz · '+c.nazwa,()=>n.idz(cel))}
  n.el(k,'p','Krok zalicza się sam, gdy w systemie naprawdę jest to, czego wymaga.')
  const s=n.el(m,'div','','studio-siatka'),f=x.firma
  n.formularz(n.karta(s,'Dane firmy'),[{n:'nazwa',e:'Nazwa firmy',v:f?.nazwa??'',max:120},{n:'nip',e:'NIP, 10 cyfr',v:f?.nip??'',max:10,puste:true},{n:'adres',e:'Adres',v:f?.adres??'',max:160,puste:true},{n:'rodzaj',e:'Rodzaj',t:'wybor',v:f?.rodzaj,o:x.rodzaje.map(r=>[r,r])}],'Zapisz firmę',async q=>{await n.os('zapiszFirmeKlubu',{...q,wersja:f?.wersja??0});return n.odswiez('Zapisano dane firmy.')})
  if(!lok.length){n.el(k,'p','Zacznij od lokalizacji w zakładce Obiekt.');return}
  const w=n.karta(s,'Zacznij od wzoru');n.el(w,'p','Wzór dokłada sale, stanowiska i przykładową ofertę. Niczego nie usuwa. Ceny są przykładem do zmiany.')
  n.formularz(w,[{n:'id',e:'Wzór',t:'wybor',o:x.wzory.map(y=>[y.id,y.nazwa+' · '+y.stanowisk+' stanowisk, '+ile(y.sal,'sala','sale','sal')])},{n:'lokalizacja',e:'Gdzie',t:'wybor',o:lok}],'Zastosuj wzór',async q=>{const r=await n.os('wzorKlubu',q);return n.odswiez('Dodano elementów: '+r.dodano+'.')})
  const i=n.karta(s,'Klienci próbni');n.el(i,'p','Tylko zmyślone osoby, adresy kończą się na @example.test. Trafiają do Zapytań, a konta zakładają same.')
  const wyn=n.el(i,'div');n.formularz(i,[{n:'csv',e:'Wklej plik CSV',t:'dlugi',max:200000,v:'klucz;nazwa;email\nproba-0001;Ola Próbna;ola@example.test'},{n:'zapisz',e:'Sprawdzone, zapisz',t:'tak'}],'Sprawdź plik',async q=>{const r=await n.os('importProbny',{csv:q.csv,...(q.zapisz?{sprawdz:false}:{})});wyn.replaceChildren();for(const b of r.bledy)n.el(wyn,'p','Wiersz '+b.wiersz+': '+b.opis);return r.zapisano?'Zapisano osób: '+r.zapisano:'Sprawdzono '+r.sprawdzono+', dobrych '+r.dobrych+', błędnych '+r.bledy.length+'.'})
  const t=n.karta(m,'Trzy próby przed otwarciem');n.el(t,'p','Próba niczego nie zapisuje w kalendarzu ani w karnetach.')
  const res=n.el(t,'div');n.formularz(t,[{n:'co',e:'Co sprawdzić',t:'wybor',o:[['wejscie','Wejście klienta'],['rezerwacja','Rezerwację'],['stanowisko','Inteligentne stanowisko']]},{n:'lokalizacja',e:'Gdzie',t:'wybor',o:lok}],'Zrób próbę',async q=>{const r=await n.os('probaWdrozenia',q);res.replaceChildren();const l=n.el(res,'ul','','studio-lista');for(const y of r.punkty)n.el(l,'li',(y.ok?'✓ ':'✕ ')+y.co+(y.rada?' — '+y.rada:''));return r.wynik?'Próba udana.':'Próba pokazała, czego brakuje.'})
}
