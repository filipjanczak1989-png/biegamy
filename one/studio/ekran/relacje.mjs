// Zapytania i opieka nad klientami. Studio OS niczego nie wysyła: podpowiada powód i słowa, a rozmawia człowiek.
import {rozrachunek,sprzedaz} from './kasa.mjs'
import {dzisiaj,dodaj,dzien,chwila,ile,nazwaZ} from './wspolny.mjs'

const ETAPY=[['nowy','Nowe zapytanie'],['rozmowa','Po rozmowie'],['umowiony','Umówiona próba'],['proba','Po próbie'],['oferta','Dostał ofertę'],['klient','Został klientem'],['nie','Nie teraz']]
const ZRODLA=[['telefon','Telefon'],['strona','Strona'],['recepcja','Wizyta w klubie'],['polecenie','Polecenie'],['wydarzenie','Wydarzenie'],['firma','Firma'],['inne','Inne']]
const KONTAKTY=[['telefon','Telefon'],['wiadomosc','Wiadomość'],['spotkanie','Spotkanie'],['oferta','Oferta'],['notatka','Notatka']]
export async function zapytania(n,m){
  if(n.arg?.id)return karta(n,m,n.arg.id)
  const szef='WM'.includes(n.kim)&&!n.o.kierownik,d=dzisiaj(),[l,lj]=await Promise.all([n.os('leady'),szef?n.os('lejek',{od:dodaj(d,-89),do:d}):null])
  if(lj)n.miary(m,[['Zapytania, 90 dni',lj.zapytan],['Zostali klientami',lj.konwersja===null?'—':lj.konwersja+'%'],['Po próbie',lj.poProbie===null?'—':lj.poProbie+'%'],['Pierwsze wizyty',lj.prob]])
  const g=n.el(m,'div','','studio-lejek')
  for(const [id,nazwa] of ETAPY.slice(0,5)){
    const w=l.filter(x=>x.etap===id),k=n.el(g,'section');n.el(k,'h2',nazwa+' · '+w.length)
    for(const x of w.slice(0,40)){const b=n.guzik(k,'',()=>n.idz('Zapytania',{id:x.id}),'studio-termin'+(x.nastepny&&x.nastepny<=d?' pelne':''));n.el(b,'b',x.nazwa);n.el(b,'span',nazwaZ(ZRODLA,x.zrodlo)+(x.opiekun?' · '+x.opiekun:''));n.el(b,'span',x.nastepny?(x.nastepny<d?'zaległy kontakt ':'kontakt ')+dzien(x.nastepny):'bez terminu')}
    if(!w.length)n.pusto(k,'Pusto')
  }
  const kon=l.filter(x=>['klient','nie'].includes(x.etap))
  if(kon.length)n.tabela(n.rozwin(m,'Zakończone · '+kon.length),['Osoba','Wynik','Kiedy',''],kon.slice(0,80).map(x=>[x.nazwa,nazwaZ(ETAPY,x.etap)+(x.powod?': '+x.powod:''),chwila(x.zmieniono),c=>n.guzik(c,'Otwórz · '+x.nazwa,()=>n.idz('Zapytania',{id:x.id}))]),'Zakończone zapytania')
  const k=n.karta(m,'Nowe zapytanie')
  n.el(k,'p','Zapisz tylko to, co osoba podała, i tylko za jej zgodą na kontakt. Zdrowia tu nie zapisujemy. Po roku bez ruchu zapytanie znika samo.')
  n.formularz(k,[{n:'nazwa',e:'Imię, może być samo',max:80},{n:'kontakt',e:'Telefon albo e-mail',max:120},{n:'zrodlo',e:'Skąd',t:'wybor',o:ZRODLA},{n:'nastepny',e:'Następny kontakt',t:'data',v:dodaj(d,1),min:d},{n:'kod',e:'Kod polecenia',max:12,puste:true},{n:'zgodaKontakt',e:'Osoba zgodziła się na kontakt w sprawie tego zapytania',t:'tak'},{n:'zgodaOferty',e:'Osoba zgodziła się też na oferty (osobna zgoda)',t:'tak'}],'Zapisz zapytanie',async(q,id)=>{const {kod,...r}=q;await n.os('zapiszLead',{klucz:id,...r,...(kod?{kod:kod.toUpperCase()}:{})});return n.odswiez('Zapisano zapytanie.')})
}
async function karta(n,m,id){
  const [x,kl]=await Promise.all([n.os('lead',{id}),n.os('klienci')]),d=dzisiaj()
  n.guzik(n.el(m,'div','','studio-pasek'),'Wszystkie zapytania',()=>n.idz('Zapytania'))
  n.miary(m,[['Osoba',x.nazwa],['Etap',nazwaZ(ETAPY,x.etap)],['Kontakt',x.kontakt],['Oferty',x.zgodaOferty?'zgoda jest':'bez zgody']])
  const s=n.el(m,'div','','studio-siatka'),h=n.karta(s,'Historia'),u=n.el(h,'ul','','studio-lista')
  if(!x.wpisy.length)n.pusto(h,'Jeszcze bez kontaktu.')
  for(const w of x.wpisy){const e=n.el(u,'li'),t=n.el(e,'div');n.el(t,'b',nazwaZ(KONTAKTY,w.rodzaj)+' · '+w.tekst);n.el(t,'small',chwila(w.czas)+' · '+(w.kto??'dawna osoba'))}
  const oferty=KONTAKTY.filter(([r])=>r!=='oferta'||x.zgodaOferty)
  n.formularz(h,[{n:'rodzaj',e:'Rodzaj',t:'wybor',o:oferty},{n:'tekst',e:'O czym',max:400},{n:'nastepny',e:'Następny kontakt',t:'data',min:d,puste:true}],'Dopisz kontakt',async q=>{const {nastepny,...r}=q;await n.os('wpisLeada',{id,...r,...(nastepny?{nastepny}:{})});return n.odswiez('Dopisano.')})
  const k=n.karta(s,'Co dalej')
  const f=n.formularz(k,[{n:'etap',e:'Etap',t:'wybor',v:x.etap,o:ETAPY},{n:'proba',e:'Dzień próby',t:'data',v:x.proba??'',puste:true},{n:'konto',e:'Konto klienta, gdy już jest',t:'wybor',v:x.konto??'',o:[['','Bez konta'],...kl.map(o=>[o.konto,o.nazwa])]},{n:'powod',e:'Powód, gdy „nie teraz”',max:120,puste:true}],'Zmień etap',async q=>{await n.os('etapLeada',{id,wersja:x.wersja,etap:q.etap,...(q.powod?{powod:q.powod}:{}),...(q.konto?{konto:q.konto}:{}),...(q.proba?{proba:q.proba}:{})});return n.odswiez('Zmieniono etap.')})
  const r=n.rozwin(k,'Usuń to zapytanie');n.el(r,'p','Znika razem z całą historią kontaktu.');n.guzik(r,'Usuń na stałe',async()=>{await n.os('usunLead',{id});await n.idz('Zapytania');return 'Usunięto zapytanie.'})
}
export async function opieka(n,m){
  const szef='WM'.includes(n.kim),calosc=szef&&!n.o.kierownik,T=n.kim==='T',[pod,pd,l,an,zesp,kl]=await Promise.all([n.os('podopieczniStudia'),T?[]:n.os('pierwszeDni'),T?{lista:[]}:n.os('podpowiedziKontaktu'),szef?n.os('ankiety'):[],szef?n.os('personel'):[],szef?n.os('klienci'):[]])
  if(!T){
    const k=n.karta(m,'Warto się odezwać · '+l.lista.length);n.el(k,'p','Podpowiedzi biorą się z wizyt i karnetów. Nic nie wysyła się samo. Osoby, które nie chcą takiego kontaktu, tu się nie pojawiają.')
    if(!l.lista.length)n.pusto(k,'Dziś nikt nie czeka na kontakt.')
    const u=n.el(k,'ul','','studio-lista')
    for(const o of l.lista.slice(0,20)){
      const e=n.el(u,'li'),t=n.el(e,'div');n.el(t,'b',o.nazwa);n.el(t,'small',o.powod)
      const r=n.rozwin(e,'Szkic wiadomości');n.el(r,'p','„'+o.szkic+'”')
      n.guzik(r,'Kopiuj · '+o.nazwa,async()=>{await navigator.clipboard.writeText(o.szkic);return 'Skopiowano. Popraw i wyślij własnym kanałem.'})
      if(n.ma('opieka'))n.guzik(e,'Rozmowa odbyta · '+o.nazwa,async()=>{await n.os('odnotujKontakt',{konto:o.konto,wynik:'rozmowa'});return n.odswiez('Odnotowano. Przez dwa tygodnie nie przypomnę.')})
    }
    const p=n.karta(m,'Pierwsze 30 dni · '+pd.length)
    if(!pd.length)n.pusto(p,'Nie ma teraz nowych klientów.')
    else n.tabela(p,['Klient','Dzień','Wizyty','Kroki'],pd.slice(0,60).map(o=>[c=>{c.append(o.nazwa);if(o.uwaga)n.chip(c,'bez wizyty','uwaga')},o.dzien,o.wizyt,c=>{const w=n.el(c,'span','','studio-chipy');for(const x of o.kroki)n.chip(w,x.nazwa,x.gotowe?'dobrze':'')}]),'Pierwsze dni')
  }
  const k=n.karta(m,T?'Twoi podopieczni w studiu':'Opiekunowie')
  if(!pod.length)n.pusto(k,T?'Kierownictwo nie przypisało Ci jeszcze nikogo.':'Nikt nie ma jeszcze opiekuna.')
  else n.tabela(k,['Klient','Opiekun','Wizyty w 28 dni','Ostatnio'],pod.slice(0,200).map(o=>[o.nazwa,o.opiekun??'—',o.wizyt28,o.ostatnio?dzien(o.ostatnio):'jeszcze nie']),'Opiekunowie')
  if(!szef)return
  const op=zesp.filter(o=>o.role.includes('trener')||['trener','recepcja','manager'].includes(o.funkcja)&&o.funkcja!=='instruktor')
  if(kl.length&&op.length)n.formularz(n.rozwin(k,'Przypisz opiekuna'),[{n:'konto',e:'Klient',t:'wybor',o:kl.map(o=>[o.konto,o.nazwa])},{n:'opiekun',e:'Opiekun',t:'wybor',o:[...op.map(o=>[o.konto,o.nazwa]),['','Bez opiekuna']]}],'Przypisz opiekuna',async q=>{await n.os('przypiszOpiekuna',q);return n.odswiez('Zapisano opiekuna.')},{klasa:''})
  const a=n.karta(m,'Ankiety');n.el(a,'p','Wyniki widać od pięciu odpowiedzi. Kto co napisał, nie widać wcale.')
  for(const x of an){const r=n.rozwin(a,x.pytanie+' · '+ile(x.odpowiedzi,'odpowiedź','odpowiedzi','odpowiedzi')+(x.srednia===null?'':' · średnio '+String(x.srednia).replace('.',',')+' na 10'));if(x.poleca!==null)n.el(r,'p','Poleca bez wahania (9–10): '+x.poleca+'%');for(const w of x.uwagi)n.el(r,'p','„'+w+'”');if(x.srednia===null)n.pusto(r,'Za mało odpowiedzi, żeby coś pokazać.')}
  if(calosc)n.formularz(n.rozwin(a,'Zapytaj klientów',!an.length),[{n:'pytanie',e:'Pytanie, odpowiedź od 0 do 10',max:160,v:'Na ile polecisz nasze studio komuś bliskiemu?'},{n:'do',e:'Zbieramy do',t:'data',v:dodaj(dzisiaj(),14),min:dzisiaj()}],'Dodaj ankietę',async(q,id)=>{await n.os('zapiszAnkiete',{klucz:id,...q});return n.odswiez('Ankieta czeka w aplikacji klientów.')})
}
// Recepcja: identyfikatory, liczba osób, goście i tryb awaryjny. Doklejane do ekranu wejścia.
export async function wejscia(n,s,miejsce,klienci){
  const szef='WM'.includes(n.kim),[w,lim]=await Promise.all([n.os('obecniTeraz',{miejsce}),szef?n.os('limitOsob',{miejsce}):null]),k=n.karta(s,'Teraz w obiekcie · '+w.razem+(w.limit?' z '+w.limit:''))
  if(w.limit){const p=n.el(k,'progress');p.max=w.limit;p.value=w.razem;p.setAttribute('aria-label','Zajęte miejsca w obiekcie')}
  if(w.goscie)n.el(k,'p','W tym goście: '+w.goscie)
  const u=n.el(k,'ul','','studio-lista')
  for(const o of w.osoby.slice(0,30)){const e=n.el(u,'li'),t=n.el(e,'div');n.el(t,'b',o.nazwa);n.el(t,'small','od '+chwila(o.od));n.guzik(e,'Wyszedł albo wyszła · '+o.nazwa,async()=>{await n.os('odnotujWyjscie',{konto:o.konto,miejsce});return n.odswiez('Zapisano wyjście · '+o.nazwa)})}
  if(!w.osoby.length)n.pusto(k,'Nikogo nie ma na liście obecnych.')
  if(szef&&!n.o.kierownik)n.formularz(n.rozwin(k,'Limit osób i zaproszenia'),[{n:'osob',e:'Najwięcej osób naraz, puste: bez limitu',t:'liczba',v:w.limit??'',min:1,puste:true},{n:'zaproszen',e:'Ile gości może zaprosić klient w miesiącu',t:'liczba',v:lim.zaproszen,min:0,max:10}],'Zapisz limit',async q=>{await n.os('limitOsob',{miejsce,osob:q.osob||null,zaproszen:q.zaproszen,wersja:lim.wersja});return n.odswiez('Zapisano limit.')},{klasa:''})
  n.formularz(n.rozwin(k,'Gość z zaproszeniem'),[{n:'kod',e:'Kod gościa',max:16}],'Wpuść gościa',async q=>{await n.os('wpuscGoscia',{kod:q.kod.toUpperCase(),miejsce});return n.odswiez('Gość wpuszczony. Kod już nie zadziała.')},{klasa:''})
  if(klienci.length){
    const r=n.rozwin(k,'Karta, opaska albo telefon klienta'),lista=n.el(r,'div')
    const f=n.formularz(r,[{n:'konto',e:'Klient',t:'wybor',o:klienci.map(o=>[o.konto,o.nazwa])},{n:'rodzaj',e:'Rodzaj',t:'wybor',o:[['rfid','Karta albo opaska RFID'],['nfc','Telefon albo tag NFC'],['kreskowy','Kod kreskowy']]},{n:'numer',e:'Przyłóż do czytnika albo wpisz numer',max:64}],'Przypisz identyfikator',async q=>{await n.os('dodajIdentyfikator',q);await pokaz();return 'Przypisano. W systemie zostaje tylko skrót numeru.'},{klasa:''})
    const pokaz=async()=>{const l=await n.os('identyfikatory',{konto:f.wej.konto.value});lista.replaceChildren();for(const i of l){const e=n.el(lista,'p',nazwaZ([['rfid','RFID'],['nfc','NFC'],['kreskowy','Kod kreskowy']],i.rodzaj)+' …'+i.koncowka+' ');n.guzik(e,'Unieważnij …'+i.koncowka,async()=>{await n.os('usunIdentyfikator',{id:i.id});await pokaz();return 'Ten identyfikator już nie otworzy wejścia.'})}}
    f.wej.konto.onchange=pokaz;r.ontoggle=()=>r.open&&pokaz()
  }
  const a=n.rozwin(k,'Gdy nie ma internetu')
  n.el(a,'p','Rano pobierz listę. Podczas awarii wpuszczaj z listy i zapisuj godziny, a po powrocie sieci dopisz wejścia tutaj.')
  n.guzik(a,'Pobierz listę na dziś',async()=>{const l=await n.os('listaAwaryjna',{miejsce}),c=t=>'"'+String(t??'').replace(/^[=+@\-]/,"'$&").replaceAll('"','""')+'"';n.pobierz('lista-awaryjna-'+l.dzien+'.csv','\ufeff'+[['Klient','Karnet do','Zajęcia dziś'],...l.osoby.map(o=>[o.nazwa,o.karnet,o.zajecia.join(', ')])].map(r=>r.map(c).join(';')).join('\r\n'));return 'Lista pobrana. Usuń ją po dyżurze.'})
  if(klienci.length)n.formularz(a,[{n:'konto',e:'Kto wszedł podczas awarii',t:'wybor',o:klienci.map(o=>[o.konto,o.nazwa])},{n:'godzina',e:'O której',t:'godzina',v:'12:00'}],'Dopisz wejście',async(q,id)=>{const d=new Date();d.setHours(...q.godzina.split(':').map(Number),0,0);const [w]=await n.os('dopiszWejscia',{miejsce,wejscia:[{klucz:id,konto:q.konto,czas:d.getTime()}]});return n.odswiez(w.zapisano?'Dopisano wejście.':'Nie dopisano: '+(w.powod??'to wejście już było zapisane')+'.')},{klasa:''})
}
export function decyzja(n,p,o){
  const d=o.decyzja;if(!d)return
  const k=n.el(p,'div','','studio-decyzja '+(d.wolno?'tak':'nie'));n.el(k,'strong',d.wolno?'✓ Może wejść':d.naZajecia?'✓ Tylko na zajęcia':'✕ Nie teraz')
  const u=n.el(k,'ul');for(const w of d.powody)n.el(u,'li',(w.ok?'✓ ':'✕ ')+w.opis,w.ok?'':'nie')
  if(d.doZaplaty>0)n.el(k,'p','Do zapłaty: '+(d.doZaplaty/100).toLocaleString('pl-PL',{minimumFractionDigits:2})+' zł. To informacja, nie blokada.')
}
// Część kartoteki, którą dokłada inteligentna siłownia: opiekun, dokumenty i pieniądze jednej osoby.
export async function kartaKlienta(n,s,konto){
  const [dok,pod,c]=await Promise.all([n.os('dokumentyKlienta',{konto}),n.ma('relacje')?n.os('podopieczniStudia'):[],n.ma('kasa')?n.os('cennik'):null]),po=t=>n.idz('Klienci',{konto}).then(()=>t)
  const k=n.karta(s,'Zgody i opieka');if(!dok.length)n.pusto(k,'Klub nie opublikował jeszcze dokumentów.')
  for(const d of dok){const e=n.el(k,'p',d.nazwa+' · wersja '+d.nr+' ');n.chip(e,d.zaakceptowano?'zaakceptowane '+chwila(d.zaakceptowano):'czeka na klienta',d.zaakceptowano?'dobrze':'uwaga')}
  if(n.ma('relacje'))n.el(k,'p','Opiekun: '+(pod.find(o=>o.konto===konto)?.opiekun??'nie przypisano'))
  if(!c)return
  const r=n.karta(s,'Rozrachunek');if(n.o.kierownik)n.pusto(r,'Pieniądze widzi właściciel i księgowość.');else await rozrachunek(n,r,konto,{po})
  sprzedaz(n,n.rozwin(r,'Sprzedaj tej osobie (próba)'),{konto,klienci:[],cennik:c,po})
}
export async function nieobecni(n,m){
  const d=dzisiaj(),l=await n.os('nieobecnosci',{od:dodaj(d,-29),do:d}),r=n.rozwin(m,'Nieobecności z 30 dni · '+l.length)
  n.el(r,'p','Zapis bez wizyty. To powód do rozmowy, a nie do kary: system niczego nie nalicza i nie blokuje.')
  n.guzik(r,'Zwolnij teraz spóźnione rezerwacje',async()=>{const w=await n.os('zwolnijSpoznione');return n.odswiez('Zwolniono rezerwacji: '+(w?.zwolniono??Number(w))+'.')})
  if(l.length)n.tabela(r,['Klient','Kiedy','Co'],l.slice(0,60).map(x=>[x.nazwa,dzien(x.dzien)+' '+x.godzina,x.co]),'Nieobecności');else n.pusto(r,'Wszyscy zapisani przyszli.')
}
