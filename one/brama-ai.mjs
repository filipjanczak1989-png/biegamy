// Wspólna brama AI dla One. Jedyna droga, którą dane osoby mogą trafić do modelu: Czesław, generator planów, raporty, analizy, zdjęcia.
// Fundament. Nie jest podłączony do serwera i nie zna żadnego zewnętrznego modelu. Dostawcą może być wyłącznie lokalna atrapa.
//
// Zasady, każda z własną próbą w brama-ai.test.mjs:
//  1. Domyślna odmowa. Nieznany cel, nieznany dostawca, brak wyraźnego „tak” od uprawnień: nic nie wychodzi.
//  2. Minimalizacja. Cel ma zamkniętą listę pól. Do modelu idzie tylko to, co na niej jest, i tylko po sprawdzeniu kształtu.
//  3. Zakres przed każdym wywołaniem. Uprawnienia pytamy za każdym razem, bez pamiętania poprzedniej odpowiedzi.
//  4. Cudze dane. Wywołanie dotyczy jednej osoby. Rekord z numerem innego konta zatrzymuje całość. Model nie dostaje numeru konta ani nazwy.
//  5. Dziennik bez danych. Zapisujemy cel, dostawcę, wynik i liczby. Nigdy treść, numer konta ani odpowiedź modelu.
//  6. Cofnięcie w trakcie. Po odpowiedzi modelu pytamy o uprawnienia drugi raz. Jeśli zgoda zniknęła, odpowiedź przepada.
//  7. Oznaczenie. Wynik zawsze niesie znacznik, że to treść wygenerowana, z celem i dostawcą.
import {ZDROWIE} from './genesis/zdarzenia.mjs'

const blad=(kod,powod)=>Object.assign(new Error(powod),{kod,powod})
const tekst=max=>v=>typeof v==='string'&&v.length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v)
const liczba=(min,max)=>v=>Number.isFinite(v)&&v>=min&&v<=max
const zListy=(...l)=>v=>l.includes(v)
const dzien=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)

// Cele. kategorie: jakie dane o zdrowiu niesie cel (każda wymaga osobnego „tak”). pola: wszystko, co wolno przekazać, z kontrolą kształtu.
// Nowy cel dopisuje się tutaj i nigdzie indziej. Próba pilnuje, żeby każdy miał listę pól i żeby żadne pole nie było identyfikatorem.
export const CELE=Object.freeze({
  'analiza-treningu':{kategorie:[],rekord:{dzien,rodzaj:tekst(40),metry:liczba(0,500000),czas:liczba(0,172800)}},
  'analiza-treningu-z-odczuciami':{kategorie:['odczucia'],rekord:{dzien,rodzaj:tekst(40),metry:liczba(0,500000),czas:liczba(0,172800),feel:zListy('great','good','mid','bad'),notatka:tekst(500)}},
  'analiza-tetna':{kategorie:['tetno'],rekord:{dzien,metry:liczba(0,500000),czas:liczba(0,172800),tetno:liczba(20,260)}},
  'plan':{kategorie:[],rekord:{dzien,rodzaj:tekst(40),metry:liczba(0,500000),czas:liczba(0,172800)}},
  'raport-okresu':{kategorie:[],rekord:{dzien,rodzaj:tekst(40),metry:liczba(0,500000),czas:liczba(0,172800)}},
  'posilek-ze-zdjecia':{kategorie:['zywienie'],rekord:{dzien,obraz:v=>v instanceof Uint8Array&&v.length>0&&v.length<=4*1024*1024}}
})
// Pola, których nie wolno dopisać do żadnego celu: po nich da się wskazać człowieka.
export const ZAKAZANE_POLA=Object.freeze(['konto','org','uzytkownik','nazwa','imie','nazwisko','email','telefon','adres','id','trener','sesja','zeton'])
const LIMIT_REKORDOW=400

// uprawnienia({konto,org,rola,podmiot,cel,kategoria}) → true albo cokolwiek innego. kategoria null oznacza samą zgodę na ten cel.
// dostawcy: {nazwa:{lokalny:true,model,wywolaj(cel,rekordy)}}. Dostawca bez lokalny:true nie zostanie przyjęty.
export function bramaAI({uprawnienia,dostawcy={},zegar=Date.now,dziennik=[]}){
  if(typeof uprawnienia!=='function')throw blad(500,'Brama bez uprawnień nie powstaje')
  const znani=new Map()
  for(const [nazwa,d] of Object.entries(dostawcy)){
    if(d?.lokalny!==true||typeof d.wywolaj!=='function'||typeof d.model!=='string')throw blad(500,'Dostawca '+nazwa+' nie jest lokalną atrapą')
    znani.set(nazwa,d)
  }
  const zapisz=(cel,dostawca,wynik,dodatek={})=>{dziennik.push(Object.freeze({czas:zegar(),cel:Object.hasOwn(CELE,cel)?cel:'nieznany',dostawca:znani.has(dostawca)?dostawca:'nieznany',wynik,...dodatek}))}
  const odmow=(cel,dostawca,kod,powod)=>{zapisz(cel,dostawca,'odmowa:'+powod);return blad(kod,powod)}
  // Osobne pytanie o cel i o każdą kategorię zdrowia. Tylko dosłowne true przechodzi: undefined, 1 i obietnica to odmowa.
  const wolno=(kto,podmiot,cel)=>[null,...CELE[cel].kategorie].every(kategoria=>uprawnienia({konto:kto.konto,org:kto.org,rola:kto.rola,podmiot,cel,kategoria})===true)
  function oczysc(cel,podmiot,dane){
    const wzor=CELE[cel].rekord,pola=Object.keys(wzor),wynik=[]
    let odrzucone=0
    for(const r of dane){
      if(!r||typeof r!=='object'||Array.isArray(r))throw blad(400,'zly-rekord')
      // Rekord innej osoby nie jest wycinany po cichu. To błąd wywołującego i całość się zatrzymuje.
      if(Object.hasOwn(r,'konto')&&r.konto!==podmiot)throw blad(403,'cudze-dane')
      const czysty={}
      for(const [k,v] of Object.entries(r)){
        if(k==='konto')continue
        if(!pola.includes(k)||v===null||v===undefined){odrzucone++;continue}
        if(!wzor[k](v))throw blad(400,'zly-ksztalt')
        czysty[k]=v
      }
      wynik.push(Object.freeze(czysty))
    }
    return {rekordy:Object.freeze(wynik),odrzucone}
  }
  async function wywolaj({kto,podmiot,cel,dostawca,dane}){
    if(!Object.hasOwn(CELE,cel))throw odmow(cel,dostawca,400,'nieznany-cel')
    if(!znani.has(dostawca))throw odmow(cel,dostawca,403,'nieznany-dostawca')
    if(!kto||![kto.konto,kto.org,kto.rola,podmiot].every(v=>typeof v==='string'&&v))throw odmow(cel,dostawca,400,'brak-tozsamosci')
    if(!Array.isArray(dane)||dane.length>LIMIT_REKORDOW)throw odmow(cel,dostawca,400,'zle-dane')
    if(!wolno(kto,podmiot,cel))throw odmow(cel,dostawca,403,'brak-zgody')
    let czyste
    try{czyste=oczysc(cel,podmiot,dane)}catch(e){throw odmow(cel,dostawca,e.kod??400,e.powod??'zle-dane')}
    const d=znani.get(dostawca)
    let odpowiedz
    try{odpowiedz=await d.wywolaj(cel,czyste.rekordy)}catch{throw odmow(cel,dostawca,502,'blad-dostawcy')}
    if(typeof odpowiedz!=='string'||!odpowiedz||odpowiedz.length>20000)throw odmow(cel,dostawca,502,'zla-odpowiedz')
    // Zgoda mogła zniknąć, kiedy model pracował. Odpowiedź z danych, na które już nie ma zgody, nie może nigdzie trafić.
    if(!wolno(kto,podmiot,cel))throw odmow(cel,dostawca,409,'zgoda-cofnieta-w-trakcie')
    zapisz(cel,dostawca,'ok',{rekordow:czyste.rekordy.length,odrzuconychPol:czyste.odrzucone,znakow:odpowiedz.length})
    return Object.freeze({tresc:odpowiedz,ai:Object.freeze({wygenerowane:true,cel,dostawca,model:d.model,czas:zegar()})})
  }
  return {wywolaj,dziennik:()=>dziennik.slice()}
}

// Uprawnienia z Genesis, bez drugiego systemu zgód. Trzy warunki naraz:
//  a) osoba zgodziła się, żeby jej dane w tym celu trafiły do modelu (zgodaAI). W Genesis takiej zgody jeszcze nie ma, bo nie ma jej
//     zatwierdzonego tekstu, więc domyślnie odpowiedź brzmi nie i brama niczego nie przepuści,
//  b) osoba ma ważną zgodę na przechowywanie danej kategorii zdrowia,
//  c) jeśli pyta trener, ma od tej osoby zakres na tę kategorię. Zawodnik pyta wyłącznie o siebie.
export function uprawnieniaZGenesis({g,zdrowie,zgodaAI=()=>false}){
  return ({konto,org,rola,podmiot,cel,kategoria})=>{
    if(rola==='zawodnik'){if(konto!==podmiot)return false}
    else if(rola==='trener'){
      const zakres=kategoria??'treningi'
      if(g.moze({konto,org,rola:'trener',akcja:'podopieczny.czytaj',cel:podmiot,zakres}).ok!==true)return false
    }else return false
    if(kategoria!==null&&(!ZDROWIE.includes(kategoria)||zdrowie.wazna(podmiot,kategoria)!==true||zdrowie.wlaczone!==true))return false
    return zgodaAI(podmiot,cel)===true
  }
}
