import {scena} from '../odbior-wieslaw/scena.mjs'
import test from 'node:test'
import {writeFileSync,appendFileSync} from 'node:fs'
test('Próbki tonu odpowiedzi na własnym ekranie',async t=>{
 const {pytaj,api}=await scena(t)
 writeFileSync(process.argv[2],'')
 for(const tekst of ['Cześć Wiechu','Co tam u ciebie?','Dziękuję','Dobra, dzięki za pomoc','Dobranoc','Jak się masz?','Brawo!','Ale to było dobre','Ha ha ha','Dzięki!','Do jutra','Jak leci','Hej','Kto cię tu zatrudnił?','Ty też biegasz?','A ty ile masz lat?','Dzięki za radę','Znasz się na bieganiu?','Jak się masz Wiesiu?','Śpisz?','Jesteś tam?','Maraton czy kanapa?','Kiedy odpocznę?','Możesz żartować częściej','Co dziś w planie?','Jaki trening na jutro?','Czy mam dzień wolny w piątek?']){
  const w=await pytaj(tekst)
  appendFileSync(process.argv[2],JSON.stringify({tekst,tresc:w.tresc,puenta:w.puenta})+'\n')
  if(w.propozycja)await api('czeslawOdrzuc',{id:w.propozycja.id})
 }
})
