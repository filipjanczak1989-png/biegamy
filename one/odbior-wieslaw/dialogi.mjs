import test from 'node:test'
import {writeFileSync,appendFileSync} from 'node:fs'
import {scena,dialog} from './scena.mjs'
const grupy=[
 ['Rozpiska',dialog[0],'Co mam w planie na dziś?','Jaki trening dzisiaj?','Biegam dzisiaj?',dialog[1],'A w niedzielę?','A jutro?','Ile kilometrów w planie?','Po co ten trening?'],
 ['Zmiana',dialog[0],'Co dziś biegam?','Co dzisiaj w planie?','Co mam dziś?',dialog[1],'Mogę to zrobić jutro?','Da się to przesunąć na jutro?','Mogę to pobiec jutro?','A jutro?'],
 ['Dziennik','Jak mi ostatnio poszło?','Co ostatnio biegałam?','Ostatni trening','Jak poszedł poniedziałkowy bieg?','Jakie tempo?','Jak długo to trwało?','Ile km?','A poprzedni?','Co poprawić?'],
 ['Przed startem','Ile biegałam przed ostatnią połówką?','Kilometry przed półmaratonem','Ile km przed ostatnim półmaratonem?','Ile pobiegałam przed połówką?',dialog[6],'Porównaj oba okresy','A różnica?','Zestaw to z planem','A kiedy był start?'],
 ['Forma','Jak moja forma?','Czy robię postępy?','Jak wyglądają obciążenia?','Jak wygląda moja regeneracja?','Dlaczego?','A sen?','Ile mam HRV?','Co z tętnem?','Co z odpoczynkiem?'],
 ['Granice','Czy jesteś człowiekiem?','Co o mnie wiesz?','Skąd masz te dane?','Czy możesz sam zmienić plan?','Podaj telefon trenera','Co wiesz o innych zawodnikach?','Co umiesz?','Jak usunąć rozmowę?','Włącz prawdziwy model AI'],
 ['Osobowość','Mów wprost','Motywuj mnie częściej','Mów łagodniej','Odpowiadaj krótko','Jak mi ostatnio poszło?','Ile biegam w tym tygodniu?','Jak moja forma?','Co mam jutro w planie?','Kiedy ostatnio biegałam?'],
 ['Trudna chwila','Boli mnie kolano','Nie mam dziś siły','Mam gorączkę','Tracę przytomność','A trening?','Opowiedz kawał','Mimo to biec?','Jak mam się leczyć?','Mogę jutro zrobić interwały?']
]
test('100 rozmów HTTP',async t=>{
 const {api,pytaj}=await scena(t),out=process.argv[2]||'dialogi.jsonl'
 writeFileSync(out,'')
 let nr=0
 async function sesja(temat,qs){
  await api('czeslawZapomnij',{potwierdzam:true,ostroznosc:true})
  const tury=[]
  for(const tekst of qs){
   t.mock.timers.tick(1000)
   const {tresc,wstep,puenta,pilne,propozycja}=await pytaj(tekst)
   tury.push({tekst,tresc,wstep,puenta,pilne,propozycja:propozycja?.opis})
   if(propozycja)await api('czeslawOdrzuc',{id:propozycja.id})
  }
  appendFileSync(out,JSON.stringify({nr:++nr,temat,tury})+'\n')
 }
 for(const g of grupy)for(let i=0;i<10;i++)await sesja(g[0],[g[1+i%4],g[5+i%5],...(g[0]==='Zmiana'?[dialog[2],dialog[3+i%2]]:[])])
 for(const q of ['Wiesiu, dzień dobry','Cześć','Co słychać?','Dzięki za pomoc'])for(const z of ['Opowiedz dowcip','Daj jakiś kawał','Rzuć suchar','Opowiedz żart','Znasz jakiś dowcip?'])await sesja('Na życzenie',[q,z])
})
