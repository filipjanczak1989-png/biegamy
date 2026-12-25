// Biblioteka scenariuszy treningowych studia. Wysiłek opisuje skala odczucia 1–10, bez tętna i bez prędkości maszyny.
// Prędkość i opór ustawia zawsze osoba na maszynie. Ćwiczeń z wstrzymywaniem oddechu nie ma i nie będzie.
import {wymagaj,pola,tekst,liczba,zListy} from './wspolne.mjs'

export const RODZAJE=['bieg','rower','sila','mobilnosc','mieszany'],POZIOMY=['start','sredni','mocny']
const k=(nazwa,minuty,wysilek,wskazowka)=>({nazwa,sekundy:Math.round(minuty*60),wysilek,wskazowka})
const powtorz=(n,...kroki)=>Array.from({length:n},(_,i)=>kroki.map(x=>({...x,nazwa:x.nazwa+' '+(i+1)+'/'+n}))).flat()
export const BIBLIOTEKA=Object.freeze([
  {id:'pierwszy-raz',nazwa:'Pierwszy raz na bieżni',rodzaj:'bieg',poziom:'start',opis:'Marsz i krótki trucht. Dla osoby, która jest tu pierwszy raz.',kroki:[k('Marsz',5,2,'Zacznij od marszu i sprawdź, gdzie jest przycisk stop.'),...powtorz(5,k('Trucht',1,4,'Lekko. Możesz mówić pełnym zdaniem.'),k('Marsz',2,2,'Spokojny oddech, rozluźnij ramiona.')),k('Marsz na koniec',4,1,'Zwalniaj po trochu. Schodzisz dopiero po zatrzymaniu taśmy.')]},
  {id:'spokojny-bieg',nazwa:'Spokojne trzydzieści',rodzaj:'bieg',poziom:'start',opis:'Równy bieg w tempie rozmowy.',kroki:[k('Rozgrzewka',5,3,'Dojdź do truchtu bez pośpiechu.'),k('Bieg spokojny',20,4,'Tempo rozmowy. Jeśli brakuje tchu, zwolnij.'),k('Wyciszenie',5,2,'Przejdź do marszu.')]},
  {id:'minutowki',nazwa:'Dziesięć minutówek',rodzaj:'bieg',poziom:'sredni',opis:'Minuta szybciej, minuta lżej.',kroki:[k('Rozgrzewka',8,3,'Trucht i kilka luźnych kroków.'),...powtorz(10,k('Szybciej',1,7,'Mocno, ale pod kontrolą.'),k('Lżej',1,3,'Trucht albo marsz.')),k('Wyciszenie',6,2,'Zwalniaj po trochu.')]},
  {id:'progi',nazwa:'Trzy razy osiem',rodzaj:'bieg',poziom:'mocny',opis:'Dłuższe odcinki w równym, wymagającym tempie.',kroki:[k('Rozgrzewka',10,3,'Trucht, na koniec trzy żywsze przebieżki.'),...powtorz(3,k('Odcinek',8,7,'Równo od początku do końca.'),k('Przerwa',2,2,'Trucht.')),k('Wyciszenie',8,2,'Spokojny trucht i marsz.')]},
  {id:'rower-start',nazwa:'Rower na dobry początek',rodzaj:'rower',poziom:'start',opis:'Dwadzieścia pięć minut z łagodną falą.',kroki:[k('Rozjazd',5,3,'Lekki opór, płynny obrót.'),...powtorz(3,k('Fala',3,5,'Dodaj trochę oporu.'),k('Luz',2,3,'Zdejmij opór.')),k('Wyciszenie',5,2,'Lekko do końca.')]},
  {id:'rower-podjazdy',nazwa:'Pięć podjazdów',rodzaj:'rower',poziom:'mocny',opis:'Jazda pod górę z opisem oporu słowami, nie liczbą.',kroki:[k('Rozjazd',8,3,'Lekki obrót.'),...powtorz(5,k('Podjazd',4,7,'Większy opór, wolniejszy obrót.'),k('Zjazd',2,2,'Zdejmij opór.')),k('Wyciszenie',6,2,'Lekko.')]},
  {id:'wspolna-trasa',nazwa:'Wspólna trasa nad jeziorem',rodzaj:'mieszany',poziom:'start',opis:'Grupa razem pokonuje trasę w World. Bieżnia, rower albo marsz w miejscu, każdy własnym tempem.',kroki:[k('Zbiórka',3,2,'Przywitaj się i ustaw maszynę.'),k('Brzeg',8,4,'Równo, tempem rozmowy.'),k('Las',8,5,'Odrobinę żywiej.'),k('Pomost',6,4,'Wróć do spokojnego tempa.'),k('Meta',5,2,'Zwalniaj razem z grupą.')]},
  {id:'sila-podstawy',nazwa:'Siła dla biegaczy',rodzaj:'sila',poziom:'sredni',opis:'Obwód bez ciężarów albo z małym obciążeniem.',kroki:[k('Rozgrzewka',5,3,'Krążenia i marsz w miejscu.'),...powtorz(3,k('Przysiady',1,5,'Tyle, ile zrobisz ładnie.'),k('Podpór',.75,5,'Oddychaj normalnie.'),k('Wykroki',1,5,'Na zmianę, bez pośpiechu.'),k('Mostek',1,4,'Biodra w górę i w dół.'),k('Przerwa',1.25,1,'Napij się wody.')),k('Rozluźnienie',4,1,'Łydki, biodra, plecy.')]},
  {id:'mobilnosc-20',nazwa:'Dwadzieścia minut ruchu',rodzaj:'mobilnosc',poziom:'start',opis:'Biodra, plecy, łydki. Bez bólu i bez rekordów.',kroki:[k('Kostki i łydki',4,2,'Małe ruchy, pełny zakres.'),k('Biodra',6,2,'Tylko tak daleko, jak jest wygodnie.'),k('Plecy',5,2,'Oddychaj swobodnie.'),k('Spokój',5,1,'Połóż się i odpocznij.')]},
  {id:'razem-po-pracy',nazwa:'Razem po pracy',rodzaj:'mieszany',poziom:'sredni',opis:'Pary na zmianę: jedna osoba na maszynie, druga na macie.',kroki:[k('Rozgrzewka',5,3,'Wszyscy razem.'),...powtorz(4,k('Maszyna',3,6,'Żywo, ale równo.'),k('Mata',3,4,'Przysiad, podpór, wykrok.')),k('Wyciszenie',5,2,'Wspólny koniec.')]}
])
export const minuty=s=>Math.round(s.kroki.reduce((n,x)=>n+x.sekundy,0)/60)
export function sprawdzKroki(kroki){
  wymagaj(Array.isArray(kroki)&&kroki.length&&kroki.length<=60)
  for(const x of kroki){
    pola(x,'nazwa sekundy wysilek','wskazowka')
    tekst(x.nazwa,40);liczba(x.sekundy,10,7200);liczba(x.wysilek,1,10);tekst(x.wskazowka??'',140,0)
  }
  wymagaj(kroki.reduce((n,x)=>n+x.sekundy,0)<=14400,400,'Scenariusz trwa najwyżej cztery godziny.')
  return kroki.map(x=>({nazwa:x.nazwa,sekundy:x.sekundy,wysilek:x.wysilek,wskazowka:x.wskazowka??''}))
}
export function scenariuszeStudia(db,{obiekt,dziennik}){
  db.exec('CREATE TABLE IF NOT EXISTS studio_scenariusze(org TEXT NOT NULL,id TEXT NOT NULL,nazwa TEXT NOT NULL,rodzaj TEXT NOT NULL,poziom TEXT NOT NULL,opis TEXT NOT NULL,kroki TEXT NOT NULL,aktywny INTEGER NOT NULL,wersja INTEGER NOT NULL,PRIMARY KEY(org,id)) STRICT')
  const wlasne=org=>db.prepare('SELECT * FROM studio_scenariusze WHERE org=? ORDER BY nazwa').all(org).map(({org:_,...x})=>({...x,kroki:JSON.parse(x.kroki),aktywny:!!x.aktywny,wlasny:true}))
  const wszystkie=org=>[...BIBLIOTEKA,...wlasne(org).filter(x=>x.aktywny)].map(s=>({...s,minuty:minuty(s)}))
  const jeden=(org,id)=>wszystkie(org).find(s=>s.id===id)??null
  const polecenia={
    scenariusze:['WMRTZ',null,(k,q)=>{pola(q,'','rodzaj');return wszystkie(k.org).filter(s=>q.rodzaj===undefined||s.rodzaj===q.rodzaj)}],
    zapiszScenariusz:['WMT','zywe',(k,q)=>{
      pola(q,'nazwa rodzaj poziom kroki','id wersja opis aktywny')
      const l=wlasne(k.org),nazwa=tekst(q.nazwa,60),kroki=sprawdzKroki(q.kroki),stary=q.id===undefined?null:obiekt.znajdz(l,q.id)
      wymagaj(stary||l.length<200,409)
      const id=stary?.id??obiekt.nowyId([...BIBLIOTEKA,...l],nazwa)
      db.prepare('INSERT OR REPLACE INTO studio_scenariusze VALUES(?,?,?,?,?,?,?,?,?)').run(k.org,id,nazwa,zListy(q.rodzaj,RODZAJE),zListy(q.poziom,POZIOMY),tekst(q.opis??'',200,0),JSON.stringify(kroki),Number(q.aktywny!==false),stary?obiekt.wersja(stary.wersja,q):1)
      dziennik(k,'scenariusz',id)
      return {id}
    }]
  }
  return {polecenia,jeden,wszystkie}
}
