// Wdrożenie klubu w piętnastu krokach. Stan kroku liczy się z tego, co naprawdę jest w systemie, a nie z odhaczenia.
// Trzy próby na końcu niczego nie zapisują: sprawdzają drogę i mówią, czego brakuje.
import {wymagaj,pola,tekst,zListy,kluczOk,wPolsce,dodajDni,naGodzine} from './wspolne.mjs'
import {nipOk} from './kasa.mjs'

const RODZAJE=['studio treningowe','siłownia','klub fitness','klub biegowy','studio treningu personalnego','centrum sportowe','siłownia hotelowa','sieć klubów','franczyza']
const st=(rodzaj,nazwa,n)=>Array.from({length:n},(_,i)=>[nazwa+' '+(i+1),rodzaj])
export const WZORY=Object.freeze({
  studio:{nazwa:'Małe studio',sale:[['Sala treningowa',12]],stanowiska:[...st('bieznia','Bieżnia',2),...st('rower','Rower',2),...st('lustro','Smart Mirror',1)],oferta:[['Karnet miesięczny','czasowy',30,null,'wszystko',14900,'miesieczny'],['Osiem wejść','wejsciowy',60,8,'grupowe',18000,'wejscia'],['Trening personalny','pakiet',30,1,'indywidualne',15000,'trening']]},
  klub:{nazwa:'Przykładowy klub',sale:[['Strefa cardio',40],['Strefa siłowa',40],['Sala grupowa',24]],stanowiska:[...st('bieznia','Bieżnia',8),...st('rower','Rower',6),...st('orbitrek','Orbitrek',4),...st('sila','Maszyna siłowa',10),...st('lustro','Smart Mirror',2)],oferta:[['Open miesięczny','czasowy',30,null,'wszystko',15900,'open'],['Open roczny','czasowy',365,null,'wszystko',149900,'roczny'],['Poranny','czasowy',30,null,'sala',9900,'poranny'],['Dziesięć wejść','wejsciowy',90,10,'wszystko',22000,'wejscia'],['Wejście jednorazowe','wejsciowy',1,1,'wszystko',3500,'jednorazowe'],['Trening personalny ×10','pakiet',120,10,'indywidualne',130000,'pakiet']]},
  siec:{nazwa:'Duża sieć',sale:[['Cardio',80],['Siła',80],['Sala A',30],['Sala B',20],['Arena',24]],stanowiska:[...st('bieznia','Bieżnia',12),...st('rower','Rower',10),...st('orbitrek','Orbitrek',6),...st('wioslarz','Wioślarz',4),...st('sila','Maszyna siłowa',20),...st('lustro','Smart Mirror',4)],oferta:[['Open sieć','czasowy',30,null,'wszystko',19900,'sieciowy'],['Open jeden klub','czasowy',30,null,'wszystko',14900,'open'],['Weekend','czasowy',30,null,'wszystko',8900,'weekendowy'],['Rodzinny','czasowy',30,null,'wszystko',29900,'rodzinny'],['Firmowy','czasowy',30,null,'wszystko',12900,'firmowy'],['Dzień próbny','wejsciowy',7,1,'wszystko',0,'probne']]}
})
export function wdrozenieStudia(db,{zegar,dziennik,obiekt,karnety,kasa,bramka,urzadzenia,produkt,relacje,witryna}){
  db.exec(`CREATE TABLE IF NOT EXISTS studio_firma(org TEXT PRIMARY KEY,nazwa TEXT NOT NULL,nip TEXT NOT NULL,adres TEXT NOT NULL,rodzaj TEXT NOT NULL,wersja INTEGER NOT NULL) STRICT;
  CREATE TABLE IF NOT EXISTS studio_proby(org TEXT NOT NULL,co TEXT NOT NULL,wynik INTEGER NOT NULL,czas INTEGER NOT NULL,PRIMARY KEY(org,co)) STRICT`)
  const firma=org=>db.prepare('SELECT * FROM studio_firma WHERE org=?').get(org),proba=(org,co)=>!!db.prepare('SELECT wynik FROM studio_proby WHERE org=? AND co=?').get(org,co)?.wynik
  function kroki(k){
    const l=obiekt.lokalizacje(k.org).filter(x=>!x.zamknieta),konta=k.port.konta(),u=urzadzenia.wszystkie(k.org),m=produkt.widokMarki(k),dok=witryna.obowiazujace(k.org).map(d=>d.rodzaj)
    const w=[
      ['firma','Dane firmy',!!firma(k.org),'Firma'],['organizacja','Rodzaj organizacji i pakiet',!!firma(k.org)?.rodzaj,'Firma'],['lokalizacja','Adres i godziny otwarcia',l.length>0&&l.every(x=>x.adres),'Obiekt'],['marka','Logo i kolor',m.wersja>0,'Marka'],
      ['personel','Personel z funkcjami',konta.some(x=>x.konto!==k.konto&&obiekt.personel(k.org,x.konto)),'Zespół'],['sale','Sale i strefy',obiekt.sale(k.org).some(s=>!s.zamknieta),'Obiekt'],['urzadzenia','Stanowiska i urządzenia',obiekt.stanowiska(k.org).some(s=>!s.wycofane)&&u.length>0,'Inteligentne studio'],['karnety','Oferta z cenami',karnety.produkty(k.org).some(p=>p.aktywny&&p.cena!==null),'Karnety'],
      ['grafik','Zajęcia w kalendarzu',k.port.zajecia().some(z=>z.data&&z.data>=wPolsce(zegar()).dzien),'Kalendarz'],['dokumenty','Regulamin i warunki karnetu',['regulamin','umowa'].every(r=>dok.includes(r)),'Dokumenty'],['import','Klienci próbni',k.port.klienci().length>0||db.prepare('SELECT 1 FROM studio_leady WHERE org=?').get(k.org)!==undefined,'Klienci'],
      ['proba-wejscia','Próba wejścia',proba(k.org,'wejscie'),'Wdrożenie'],['proba-rezerwacji','Próba rezerwacji',proba(k.org,'rezerwacja'),'Wdrożenie'],['proba-stanowiska','Próba stanowiska',proba(k.org,'stanowisko'),'Wdrożenie']
    ].map(([id,nazwa,gotowe,ekran])=>({id,nazwa,gotowe:!!gotowe,ekran}))
    return [...w,{id:'gotowosc',nazwa:'Lista gotowości',gotowe:w.every(x=>x.gotowe),ekran:'Wdrożenie'}]
  }
  // Każda próba zwraca punkty: co sprawdzono, czy działa i co zrobić.
  const PROBY={
    wejscie(k,lok){
      const l=[],oferta=karnety.produkty(k.org).filter(p=>p.aktywny&&['wszystko','sala'].includes(p.obejmuje)),o=k.port.klienci().find(x=>karnety.wybierz(k.org,x.id,{dzien:wPolsce(zegar()).dzien,miejsce:lok,rodzaj:'sala'},k.port.uzycieKarnetu))
      l.push(['Jest karnet, który wpuszcza na salę',oferta.length>0,'Dodaj karnet z zakresem „wszystko” albo „sala”.'])
      l.push(['Jest osoba z ważnym karnetem',!!o,'Wydaj karnet próbnej osobie.'])
      if(o)for(const p of bramka.decyzja(k,o.id,lok).powody)l.push(['Odprawa: '+p.opis,p.ok,'Sprawdź ten warunek w recepcji.'])
      return l
    },
    rezerwacja(k,lok){
      const jutro=dodajDni(wPolsce(zegar()).dzien,1),g=obiekt.otwarteW(k.org,lok,jutro)??obiekt.otwarteW(k.org,lok,dodajDni(jutro,1)),dzien=obiekt.otwarteW(k.org,lok,jutro)?jutro:dodajDni(jutro,1),s=obiekt.stanowiska(k.org).filter(x=>x.lokalizacja===lok&&!x.wycofane),l=[['Obiekt jest otwarty jutro albo pojutrze',!!g,'Ustaw godziny otwarcia.'],['Są stanowiska',s.length>0,'Dodaj stanowiska.']]
      if(g&&s.length){let wolne=null;for(let od=Math.ceil(g[0]/15)*15;od+30<=g[1]&&!wolne;od+=15)for(const x of s)if(!karnety.rezerwacjaMozliwa(k,x,dzien,{od,do:od+30})){wolne=x.nazwa+' '+dzien+' '+naGodzine(od);break}l.push(['Wolny termin: '+(wolne??'brak'),!!wolne,'Wszystko jest zajęte albo wyłączone.'])}
      l.push(['Są zajęcia, na które można się zapisać',karnety.terminyDni({...k,miejsca:[lok]},jutro,dodajDni(jutro,30)).some(({t})=>!t.odwolany&&t.wolne>0),'Zaplanuj zajęcia w kalendarzu.'])
      return l
    },
    stanowisko(k,lok){
      const s=obiekt.stanowiska(k.org).filter(x=>x.lokalizacja===lok&&!x.wycofane),u=urzadzenia.wszystkie(k.org).filter(x=>x.lokalizacja===lok&&x.stanowisko)
      return [['Są stanowiska',s.length>0,'Dodaj stanowiska.'],['Ekran stoi przy stanowisku',u.length>0,'Dodaj urządzenie i wskaż stanowisko.'],['Urządzenie jest sparowane',u.some(x=>x.zeton),'Sparuj urządzenie kodem.'],['Urządzenie odpowiada',u.some(x=>urzadzenia.stanUrzadzenia(x)),'Włącz ekran i sprawdź sieć.'],['Stanowisko nie jest wyłączone',u.some(x=>!obiekt.wylaczone(k.org).has(x.stanowisko)),'Zamknij zgłoszenie awarii.']]
    }
  }
  const polecenia={
    wdrozenie:['W',null,(k,q)=>{pola(q);const l=kroki(k),f=firma(k.org);return {kroki:l,gotowe:l.filter(x=>x.gotowe).length,rodzaje:RODZAJE,wzory:Object.entries(WZORY).map(([id,w])=>({id,nazwa:w.nazwa,sal:w.sale.length,stanowisk:w.stanowiska.length,oferta:w.oferta.map(o=>o[0])})),firma:f?{nazwa:f.nazwa,nip:f.nip,adres:f.adres,rodzaj:f.rodzaj,wersja:f.wersja}:null}}],
    zapiszFirmeKlubu:['W',null,(k,q)=>{
      pola(q,'nazwa nip adres rodzaj wersja')
      wymagaj(q.nip===''||nipOk(q.nip),400,'Sprawdź numer NIP.')
      db.prepare('INSERT OR REPLACE INTO studio_firma VALUES(?,?,?,?,?,?)').run(k.org,tekst(q.nazwa,120,2),q.nip,tekst(q.adres,160,0),zListy(q.rodzaj,RODZAJE),obiekt.wersja(firma(k.org)?.wersja??0,q))
      dziennik(k,'firma','')
      return true
    }],
    // Wzór tylko dokłada. Ceny są przykładem do zmiany, a nie propozycją dla klubu.
    wzorKlubu:['W',null,(k,q)=>{
      pola(q,'id lokalizacja')
      const w=WZORY[zListy(q.id,Object.keys(WZORY))],l=obiekt.moja(k,q.lokalizacja)
      let dodano=0
      const sale=w.sale.map(([nazwa,poj])=>{const s=obiekt.sale(k.org).find(x=>x.nazwa===nazwa&&x.lokalizacja===l.id&&!x.zamknieta);if(s)return s.id;dodano++;return obiekt.polecenia.sala[2](k,{lokalizacja:l.id,nazwa,pojemnosc:poj}).id})
      for(const [nazwa,rodzaj] of w.stanowiska)if(!obiekt.stanowiska(k.org).some(x=>x.nazwa===nazwa&&x.lokalizacja===l.id&&!x.wycofane)){obiekt.polecenia.stanowisko[2](k,{sala:rodzaj==='sila'&&sale[1]?sale[1]:sale[0],nazwa,rodzaj});dodano++}
      for(const [nazwa,typ,dni,wejscia,obejmuje,cena,kategoria] of w.oferta)if(!karnety.produkty(k.org).some(x=>x.nazwa===nazwa&&x.aktywny)){
        const {id}=karnety.polecenia.produkt[2](k,{nazwa,rodzaj:typ,dni,...(wejscia===null?{}:{wejscia}),obejmuje,cena})
        if(k.ma('kasa'))kasa.polecenia.zapiszCennik[2](k,{produkt:id,kategoria,vat:'8',wersja:0,...(kategoria==='poranny'?{od:'06:00',do:'12:00'}:{}),...(kategoria==='weekendowy'?{dni:[5,6]}:{}),...(typ==='czasowy'&&dni===30?{odnawialny:true,wypowiedzenie:30}:{}),...(kategoria==='rodzinny'?{osob:4}:kategoria==='firmowy'?{osob:20}:{})})
        dodano++
      }
      return {dodano}
    }],
    // Tylko dane zmyślone: adres musi kończyć się na example.test, bo ta domena nie istnieje. Osoby trafiają do zapytań, a konta zakładają same.
    importProbny:['W','relacje',(k,q)=>{
      pola(q,'csv','sprawdz')
      wymagaj(typeof q.csv==='string'&&q.csv.length<=200000)
      const w=q.csv.replace(/^\ufeff/,'').split(/\r?\n/).filter(x=>x.trim()).map(x=>x.split(/[;,]/).map(t=>t.trim().replace(/^"|"$/g,'')))
      wymagaj(w.length>1&&w[0].slice(0,3).join()==='klucz,nazwa,email',400,'Pierwszy wiersz to: klucz;nazwa;email')
      wymagaj(w.length<=1001,400,'Naraz najwyżej 1000 osób.')
      const bledy=[],dobre=[],widziane=new Set()
      w.slice(1).forEach(([klucz,nazwa,email],i)=>{
        try{kluczOk(klucz);tekst(nazwa,80,2);wymagaj(/^[^@\s]+@example\.test$/.test(email??''),400,'Adres musi być zmyślony i kończyć się na @example.test.');wymagaj(!widziane.has(klucz),400,'Ten klucz jest w pliku drugi raz.');widziane.add(klucz);dobre.push({klucz,nazwa,email})}
        catch(e){if(!e.kod)throw e;bledy.push({wiersz:i+2,opis:e.message})}
      })
      if(q.sprawdz!==false||bledy.length)return {sprawdzono:w.length-1,dobrych:dobre.length,bledy:bledy.slice(0,50),zapisano:0}
      const nowe=dobre.filter(o=>!db.prepare('SELECT 1 FROM studio_leady WHERE org=? AND id=?').get(k.org,o.klucz))
      obiekt.transakcja(()=>{for(const o of nowe)relacje.polecenia.zapiszLead[2](k,{klucz:o.klucz,nazwa:o.nazwa,kontakt:o.email,zrodlo:'inne',zgodaKontakt:true,zgodaOferty:false})})
      return {sprawdzono:w.length-1,dobrych:dobre.length,bledy:[],zapisano:nowe.length}
    }],
    probaWdrozenia:['W',null,(k,q)=>{
      pola(q,'co lokalizacja')
      const l=obiekt.moja(k,q.lokalizacja),p=PROBY[zListy(q.co,Object.keys(PROBY))](k,l.id).map(([co,ok,rada])=>({co,ok,rada:ok?null:rada})),wynik=p.every(x=>x.ok)
      db.prepare('INSERT OR REPLACE INTO studio_proby VALUES(?,?,?,?)').run(k.org,q.co,Number(wynik),zegar())
      return {wynik,punkty:p}
    }]
  }
  return {polecenia,kroki}
}
