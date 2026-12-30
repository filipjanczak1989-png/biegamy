import test from 'node:test'
import {scena} from '../odbior-wieslaw/scena.mjs'
import {writeFileSync,appendFileSync} from 'node:fs'
const dialogi=[
 ['Kiedy ostatnio zrobiłem coś porządnego?','Chodziło mi o najdłuższe wybieganie','A drugie co do długości?'],
 ['Co dziś klepiemy?','Przełóż mi to','Nie ten, ten drugi','Jednak nie. Zostaw jak było.'],
 ['Jak mi poszło wczoraj?','A tydzień wcześniej?','A w zeszłym roku o tej porze?'],
 ['Czy jestem szybszy niż miesiąc temu?','A gdyby pominąć dwa wolne biegi?','Jak wybrałeś te do porównania?'],
 ['Na co mnie teraz stać na dyszkę?','Jak mam pobiec, żeby złamać godzinę trzydzieści?','Chodzi mi o półmaraton, nie dychę.'],
 ['Jak mam na imię?','Jak ty się nazywasz?','Dobra, bez pierdolenia, konkretnie.'],
 ['Kiedy mój najbliższy start?','Zamiast tego powiedz ile strat do życiówki?','Ile sekund na kilometr muszę urwać?'],
 ['Czy robię za dużo?','Co z tego wynika dla niedzieli?','A jeśli zamiast długiego zrobię rower?'],
 ['Bieg z szóstego grudnia','Jakie miałem tętno w połowie?','Nie w połowie miesiąca, w połowie treningu.'],
 ['Który start dał mi najlepszy wynik?','Porównaj z drugim na takim samym dystansie','Pokaż różnicę w sekundach.'],
 ['Chyba się zagalopowałem z tym tempem','Jak mam pobiec pierwsze trzy kilometry?','A jak złapie mnie kolka?'],
 ['Ile mam jeszcze regeneracji?','Miałem na myśli przerwę między seriami','Ile zostało teraz?'],
 ['W którym bucie przebiegłem najwięcej?','A ile w drugim?','Porównaj ich zużycie od września.'],
 ['Co robiłem w poniedziałek?','A jakie miałem międzyczasy?','Zostaw, wróć do startów.'],
 ['Sprawdź zaległości','Co powinienem przenieść?','Nie chcę nadrabiać, tylko wiedzieć, czego zabrakło.'],
 ['Wiechu, co tam?','A taka luźna piątka zamiast?','I jak by to się miało do następnego startu?'],
 ['Jaki mam rekord na dychę?','A na dwa razy tyle?','Nie liczy się przeliczenie z połówki.'],
 ['Co powiem trenerowi po tym tygodniu?','Daj mi jedno zdanie bez liczb','A teraz jedno z najważniejszą liczbą.'],
 ['Jak rozłożyć żele na start?','Co jeśli będę biegł wolniej?','A gdyby to trwało dwie godziny?'],
 ['Czy warto dziś zostać w domu?','Pytam o gołoledź.','A możesz zaproponować coś na bieżni zamiast tego?']
]
test('Dodatkowa próba jakościowa bez dopasowania',async t=>{
 const {api,pytaj}=await scena(t),out=process.argv[2]
 writeFileSync(out,'')
 for(const [i,qs] of dialogi.entries()){
  await api('czeslawZapomnij',{potwierdzam:true,ostroznosc:true})
  for(const tekst of qs){
   const w=await pytaj(tekst)
   appendFileSync(out,JSON.stringify({nr:i+1,tekst,tresc:w.tresc})+'\n')
   if(w.propozycja)await api('czeslawOdrzuc',{id:w.propozycja.id})
  }
 }
})
