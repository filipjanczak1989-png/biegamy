import {readFileSync} from 'node:fs'
// Jedna zależność wiodąca dla każdej pozycji. Nie zmieniamy klasyfikacji źródłowej.
const grupy=[
 ['Tożsamość, członkostwo i zgody','Usunięcie dostępu zamyka widok i blokuje zapis w drugiej karcie.','ONE:4,7 ORG:1-7,14-15 APP:7,16 BIZ:12 QA:1-5 DEV:2 NEXT:4 JOIN:5'],
 ['Pochodzenie, wersja, trwałość i czas','Odtworzyć zapis po awarii, ponowić i przeliczyć po korekcie bez podwojenia.','DATA:1-10 APP:2-3,8-10 HER:1-3 ORG:16 JOIN:3-4'],
 ['Kalendarz i obliczenia','Porównać obie role przed decyzją, po akceptacji i po korekcie. Brak danych nie jest zerem.','APP:1,4-6,17 BIZ:1-8 DATA:11-14 NEXT:19-22 JOIN:1,2,6'],
 ['Społeczność i archiwa','Sprawdzić zakres widoczności i daty. Odrzucić powtórzenie i wynik gry. Zachować wycofanie Biegusia.','APP:11-15 HER:4-12'],
 ['Stanowiska, oferta i personel','Próba w dwóch organizacjach. Konflikt rezerwacji i utrata uprawnień nie mogą rozszerzać dostępu.','BIZ:9-11,13-18 ORG:8-13 NEXT:14-18,24-25'],
 ['Sesja i Wiesław','Przerwać na każdym etapie. Zbadać ciszę, utratę widoku, brak zgody i zwolnienie zasobów.','NEXT:1-3,5-13,23,26 QA:7'],
 ['World i wejścia','Pauza po utracie sygnału, historia prywatna, brak wpływu na sport i zbiórki.','WORLD:1-18'],
 ['Dystrybucja, kontrakty i integracje','Przetestować czystą instalację, aktualizację, odmowę i wycofanie bez utraty danych.','ONE:1-3,5-6,8-10 APP:18 DEV:1,3-11 QA:6'],
 ['Odbiór przekrojowy','Powtórzyć na tej samej wersji z błędem, dwiema sesjami, restartem i interfejsem.','QA:8-20 FLOW:1-10']
]
function mapa(){
 const indeks=new Map()
 for(const [grupa,,zakres] of grupy){
   for(const czesc of zakres.split(' ')){
     const [kod,numery]=czesc.split(':')
     for(const fragment of numery.split(',')){
       const [od,doNr=od]=fragment.split('-').map(Number)
       for(let n=od;n<=doNr;n++){
         const id=kod+'-'+String(n).padStart(3,'0')
         if(indeks.has(id))throw Error(id)
         indeks.set(id,grupa)
       }
     }
   }
 }
 return indeks
}
export function porownaj(tekst,baza){
 const przypisanie=mapa()
 const obecne=new Map()
 for(const w of tekst.split(/\r?\n/).filter(w=>/^[A-Z]+-\d+ /.test(w))){
   const [id,nazwa,priorytet,,,stan,,,otwarte]=w.split(' | ')
   if(obecne.has(id)||!baza[id]||!przypisanie.has(id)||!otwarte)throw Error(id)
   obecne.set(id,{nazwa,priorytet,stan:stan.split(' • ')[0],otwarte})
 }
 if(obecne.size!==179||Object.keys(baza).length!==179||przypisanie.size!==179)throw Error('Niepełny zakres')
 const wynik=['# Alpha IX • przegląd zależności','', 'Punkt początkowy 6153e820. Kolumna bieżąca pochodzi z BIEGAMY_MASTER_REQUIREMENTS.md. Grupa wskazuje wspólny mechanizm wymagający sprawdzenia. Przypisanie nie potwierdza spełnienia kryteriów. Szczegóły i dowody w [macierzy](MACIERZ.md). [Innowacje](INNOWACJE.md) mają osobny zakres.']
 for(const [grupa,opis] of grupy){
   wynik.push('','## '+grupa,'',opis,'','ID | Priorytet | Funkcja | Początek | Teraz | Brak do odbioru','---|---|---|---|---|---')
   for(const [id,p] of obecne)if(przypisanie.get(id)===grupa)wynik.push([id,p.priorytet,p.nazwa,baza[id],p.stan,p.otwarte].join(' | '))
 }
 return wynik.join('\n')+'\n'
}
export function zestawienie(){
 const czytaj=n=>readFileSync(new URL(n,import.meta.url),'utf8')
 return porownaj(czytaj('BIEGAMY_MASTER_REQUIREMENTS.md'),JSON.parse(czytaj('stan-6153e820.json')))
}
