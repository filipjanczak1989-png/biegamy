// Przejście z BiegaMy.run do One: node one/migracja/polecenie.mjs <polecenie> ...
// Połączenie ze starą bazą podają zmienne PGHOST, PGPORT, PGUSER, PGPASSWORD, PGDATABASE i PGSSLMODE. Hasło nigdy nie jest argumentem.
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {plikiW,przedStartem,zrobKopie} from '../hosting/kopie.mjs'
import {kluczKopii} from '../hosting/usuniecia.mjs'
import {licznik} from './licznik.mjs'
import {KUBELKI,otworzObrazy,spakujObrazy} from './obrazy.mjs'
import {czytajPaczke,eksport,rolaEksportu,sprawdzPaczke,sprawdzZrodlo} from './paczka.mjs'
import {powrot} from './powrot.mjs'
import {opis,rozlicz} from './rozliczenie.mjs'
import {wczytaj} from './wczytaj.mjs'

const UUID=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/,argumenty=process.argv.slice(2),opcje={}
for(let i;(i=argumenty.findIndex(a=>/^--(wlasciciel|fala|osob|akcja|obrazy|godziny|wpisy|powtorzenia)$/.test(a)))>=0;){const [n,v]=argumenty.splice(i,2);opcje[n.slice(2)]=v??''}
const klucz=process.env.BIEGAMY_ONE_KLUCZ_KOPII?kluczKopii(process.env.BIEGAMY_ONE_KLUCZ_KOPII):null
const polaczenie=()=>{
  const p=Object.fromEntries(Object.entries(process.env).filter(([k])=>/^PG[A-Z]+$/.test(k)))
  if(!p.PGHOST)throw Error('Brak adresu starej bazy w zmiennej PGHOST')
  return p
}
const profil=x=>{if(!UUID.test(x))throw Error('Profil to numer z tabeli athletes: '+x);return x}
// Plik fali: jeden numer profilu w wierszu. Tak wchodzi najwyżej 20 zaproszonych testerów Bety.
const fala=()=>opcje.fala===undefined?null:readFileSync(opcje.fala,'utf8').split('\n').map(w=>w.trim()).filter(Boolean).map(profil)
const ludzie=bazy=>{const p=plikiW(bazy).genesis;if(!existsSync(p))return 0;const db=new DatabaseSync(p,{readOnly:true});try{return db.prepare('SELECT count(*) n FROM g_konta').get().n}finally{db.close()}}
// Rozstrzygnięcie dyrektora, gdy z danych nie wynika, czy dawne godziny z zegarka są przesunięte. Bez niego wczytanie samo o nie prosi.
const godziny=()=>{if(![undefined,'przesuniete','poprawne'].includes(opcje.godziny))throw Error('--godziny to przesuniete albo poprawne');return opcje.godziny??null}
// Rozstrzygnięcia pojedynczych treningów, których dzień jest niepewny: w wierszu numer treningu i słowo zapisana albo miejscowa.
const godzinyWpisow=()=>{
  const plik=opcje['wpisy']
  if(plik===undefined)return godziny()
  const wpisy=Object.fromEntries(readFileSync(plik,'utf8').split('\n').map(w=>w.trim()).filter(Boolean).map(w=>{const [id,co]=w.split(/\s+/);if(!UUID.test(id)||!['zapisana','miejscowa'].includes(co))throw Error('Zły wiersz: '+w);return [id,co]}))
  return {stan:godziny(),wpisy}
}
const wynik=(ok,tekst)=>{if(!ok)process.exitCode=1;return tekst}
const polecenia={
  rola:{uzycie:'',opis:'wypisuje SQL roli, która umie tylko czytać kolumny z mapy',fn:()=>rolaEksportu()},
  sprawdz:{uzycie:'',opis:'schemat i liczby starej bazy, bez jednego wiersza danych',fn(){
    const {roznice,liczby,syntetyczna}=sprawdzZrodlo(polaczenie())
    return wynik(!roznice.length,(syntetyczna?'Baza syntetyczna':'PRAWDZIWA baza')+'\n'+Object.entries(liczby).filter(([,n])=>Number(n)).map(([t,n])=>t+' '+n).join('\n')+
      '\n'+(roznice.length?'Mapa nie zna całej bazy, eksport się nie uda:\n'+roznice.map(r=>'  '+r.tabela+(r.kolumna?'.'+r.kolumna:'')+' '+r.problem).join('\n'):'Mapa zna każdą tabelę i kolumnę'))
  }},
  eksport:{uzycie:'<pusty katalog>',opis:'paczka z jednej migawki starej bazy, tylko do odczytu',fn(katalog){const m=eksport({polaczenie:polaczenie(),katalog});return 'Paczka gotowa, suma '+m.suma}},
  paczka:{uzycie:'<paczka>',opis:'kontrola sum paczki',fn(katalog){const w=sprawdzPaczke(katalog);return wynik(w.ok,w.ok?'Paczka cała, suma '+w.suma+(w.manifest.syntetyczna?', dane syntetyczne':', PRAWDZIWE dane'):'Paczka uszkodzona: '+w.powod)}},
  obrazy:{uzycie:'<paczka> <katalog z pobranymi plikami> <nowy katalog>',opis:'wybiera zatwierdzone zdjęcia przy wpisach i awatary osób z paczki',fn(skad,pobrane,cel){
    for(const k of Object.values(KUBELKI))if(!existsSync(join(pobrane,k)))throw Error('Brak katalogu '+k+' w '+pobrane)
    const w=spakujObrazy({paczka:czytajPaczke(skad),pobrane,cel})
    return wynik(!w.brakZdjec,'Zdjęcia przy wpisach '+w.zdjecia+', awatary '+w.awatary+(w.odrzucone?', nieużyte pliki (nie JPEG albo ponad 1 MiB) '+w.odrzucone:'')+(w.brakZdjec?'\nBrakuje plików zatwierdzonych zdjęć: '+w.brakZdjec+'. Pobierz je jeszcze raz.':''))
  }},
  wczytaj:{uzycie:'<paczka> <bazy One> <kopie> [--wlasciciel <profil>] [--fala <plik>] [--obrazy <katalog>] [--godziny przesuniete|poprawne] [--wpisy <plik>]',opis:'dopisuje do One tylko różnice i od razu je rozlicza',async fn(skad,bazy,kopie){
    const paczka=czytajPaczke(skad),lista=fala()
    // Najpierw rejestr usunięć, potem kopia tego, co już jest. Kto usunął konto w One, nie wraca z paczki.
    przedStartem({katalog:bazy,kopie,klucz})
    const kopia=ludzie(bazy)?zrobKopie({pliki:plikiW(bazy),cel:kopie,powod:'przed-przejsciem',klucz}).nazwa:null
    const w=await wczytaj({paczka,katalog:bazy,wlasciciel:opcje.wlasciciel===undefined?null:profil(opcje.wlasciciel),fala:lista,godziny:godzinyWpisow(),odczytajMedia:opcje.obrazy===undefined?undefined:otworzObrazy(opcje.obrazy),zglos:t=>console.error(t)})
    const r=rozlicz({paczka,katalog:bazy,fala:lista&&new Set(lista)})
    return wynik(r.ok,(kopia?'Kopia sprzed wczytania: '+kopia+'\n':'')+'Nowe osoby '+w.osoby.nowe+', biegi w dziennikach '+w.dziennik.zapisane+', czeka na decyzję o trenerze '+w.osoby.czekaNaDecyzje+
      (w.uwagi.pytania.pytan?'\nPytania „czy to ten sam trening”: '+w.uwagi.pytania.pytan+' u osób '+w.uwagi.pytania.osob+'. Zobaczą je w Moim koncie.':'')+
      (w.uwagi.niepewneDni.length?'\nDzień niepewny: '+w.uwagi.niepewneDni.length+' treningów z zegarka tuż po północy. Zostały przy dniu ze starej aplikacji. Aby zmienić, wczytaj do pustych baz z --wpisy:'+w.uwagi.niepewneDni.map(x=>'\n  '+x.id+' '+x.zapisany+' albo '+x.miejscowy+(x.innyTydzien?', inny tydzień':'')).join(''):'')+
      w.uwagi.zmienioneWyniki.map(x=>'\nW starej bazie zmieniła się suma zakończonej akcji '+x.akcja+': było '+x.bylo/1000+' km, jest '+x.jest/1000+' km. One zostaje przy wyniku z końca akcji.').join('')+
      (opcje.obrazy===undefined?'':'\nZdjęcia przy wpisach '+w.uwagi.obrazy.zdjecia+', awatary do oceny moderatora '+w.uwagi.obrazy.awatary+(w.uwagi.obrazy.brakZdjecia+w.uwagi.obrazy.pominiete?', bez pliku albo nieczytelne '+(w.uwagi.obrazy.brakZdjecia+w.uwagi.obrazy.pominiete):''))+
      (w.ksiega.zniknely.length?'\nW starej aplikacji skasowano od poprzedniego razu: '+w.ksiega.zniknely.length+'. W One nic nie znika samo.':'')+'\n'+opis(r))
  }},
  rozlicz:{uzycie:'<paczka> <bazy One>',opis:'porównuje paczkę z One, niczego nie zapisuje',fn(skad,bazy){const lista=fala(),r=rozlicz({paczka:czytajPaczke(skad),katalog:bazy,fala:lista&&new Set(lista)});return wynik(r.ok,opis(r))}},
  powrot:{uzycie:'<świeża paczka> <bazy One> <nowy plik.sql> [--godziny przesuniete|poprawne]',opis:'pisze plik SQL dla starej bazy, niczego nie wykonuje',fn(skad,bazy,plik){
    if(existsSync(plik))throw Error('Plik już istnieje: '+plik)
    const {sql,raport}=powrot({paczka:czytajPaczke(skad),katalog:bazy,godziny:godziny()})
    writeFileSync(plik,sql,{mode:0o600})
    return 'Zapisano '+plik+'. Nic nie zostało wykonane.\nDo dopisania: '+Object.entries(raport.dopisane).filter(([,n])=>n).map(([t,n])=>t+' '+n).join(', ')+'\nPoprawione rekordy: '+raport.poprawione+
      '\nDo decyzji: '+Object.entries(raport.doDecyzji).map(([k,v])=>[k,Array.isArray(v)?v.length:v]).filter(([,n])=>n).map(([k,n])=>k+' '+n).join(', ')+
      '\nTego stara aplikacja nie zna, więc zostaje w One (ilu osób dotyczy): '+(Object.entries(raport.zostajeWOne).map(([k,n])=>k+' '+n).join(', ')||'nic')
  }},
  licznik:{uzycie:'<świeża paczka> <bazy One albo ich kopia> <nowy plik.sql> [--akcja <skrót>] [--powtorzenia wylacz] [--godziny przesuniete|poprawne]',opis:'biegi i marsze do trwającej akcji, których stara baza nie zna. Niczego nie wykonuje',fn(skad,bazy,plik){
    if(existsSync(plik))throw Error('Plik już istnieje: '+plik)
    const {sql,raport:r}=licznik({paczka:czytajPaczke(skad),katalog:bazy,akcja:opcje.akcja??null,powtorzenia:opcje.powtorzenia??'zostaw',godziny:godziny()}),liczba=x=>x.toLocaleString('pl-PL',{maximumFractionDigits:3}),decyzje=Object.values(r.doDecyzji).reduce((a,l)=>a+l.length,0)
    const {podobne,...reszta}=r.doDecyzji,opisy={zmienioneWObuMiejscach:'zmienione w obu miejscach',innaSuma:'jeden bieg w kilku rekordach o innej sumie',ukryteWOne:'w One się nie liczą, a stara baza je liczy',zakonczonaAkcja:'z dni akcji, która już się skończyła'}
    const tekst='Akcja '+r.akcja+', licznik w starej bazie: '+liczba(r.licznikKm)+' km\nTylko w One: treningów '+r.dopisane+', osób '+r.osoby+', razem '+liczba(r.dopisaneKm)+' km. Poprawki dystansu: '+r.poprawione+
      '. Już policzone z innego źródła: '+r.juzLiczone+(r.wylaczone?'\nDopisane wcześniej, a teraz do wyłączenia, bo stara baza ma ten trening od siebie, czeka on na odpowiedź albo osoba go schowała: '+r.wylaczone+'.':'')+(r.wlaczone?'\nWyłączone wcześniej, a teraz znowu do policzenia: '+r.wlaczone+'.':'')+(podobne.length?'\nCzeka na odpowiedź zawodników, czy to nie powtórzenie: treningów '+podobne.length+' u osób '+r.czekaOsob+', najwyżej '+liczba(r.czekaKm)+' km.'+(r.bezPytania?' Jeszcze o to nie zapytano: '+r.bezPytania+'. Pytania zada następne wczytanie.':' Pytanie czeka na nich w Moim koncie.'):'')+
      (decyzje>podobne.length?'\nDo decyzji, bez wpływu na licznik: '+Object.entries(reszta).filter(([,l])=>l.length).map(([n,l])=>opisy[n]+' '+l.length).join(', '):'')
    const n=r.nadwyzka,nadwyzka=n.potwierdzone>n.juzWylaczone||n.czekaja?'\nUWAGA: stara baza liczy te same biegi więcej niż raz. Potwierdzone przez zawodników: '+n.potwierdzone+', do '+liczba(n.potwierdzoneKm)+' km'+(n.juzWylaczone?', z tego już wyłączone: '+n.juzWylaczone:'')+'. Czekają na odpowiedź: '+n.czekaja+', do '+liczba(n.czekajaKm)+' km.'+(n.wylaczana?' Ten plik przestaje liczyć potwierdzone.':' Ten plik ich nie zmienia. O korekcie publicznego licznika decyduje dyrektor (--powtorzenia wylacz).'):''
    const reka=r.spaceryZReki,spacery=reka.ile?'\nSpacery wpisane w One z ręki: '+reka.ile+' u osób '+reka.osob+', razem '+liczba(reka.km)+' km. Ten plik ich nie dopisuje, bo tylko osoba wie, czy stara aplikacja już je ma. Do akcji wpisuje je tam sama.':''
    if(!r.dopisane&&!r.poprawione&&!r.wylaczone&&!r.wlaczone)return tekst+nadwyzka+spacery+'\nNie ma czego dopisać.'+(podobne.length||reka.ile||nadwyzka?'':' Licznik ma już wszystko.')
    writeFileSync(plik,sql,{mode:0o600})
    return tekst+nadwyzka+spacery+'\nZapisano '+plik+'. Nic nie zostało wykonane.'
  }},
  proba:{uzycie:'[--osob <liczba>]',opis:'całe przejście tam i z powrotem na wymyślonych danych',async fn(){const {proba}=await import('./proba.mjs');const r=await proba({osob:Number(opcje.osob??20),pisz:t=>console.log(t)});return wynik(r.ok,r.podsumowanie)}}
}
const [nazwa,...reszta]=argumenty,p=Object.hasOwn(polecenia,nazwa??'')?polecenia[nazwa]:null
try{
  const ile=p&&(p.uzycie.match(/(?<!\[--\w+ )<[^>]+>/g)??[]).length
  if(!p||reszta.length!==ile)throw Error('Użycie:\n'+Object.entries(polecenia).map(([n,x])=>'  '+(n+' '+x.uzycie).trim()+'\n      '+x.opis).join('\n'))
  console.log(await p.fn(...reszta))
}catch(e){console.error(e.message);process.exitCode=1}
