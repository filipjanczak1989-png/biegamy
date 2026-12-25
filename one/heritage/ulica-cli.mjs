// Obsługa wyłącznie we własnym katalogu lokalnego operatora, poza HTTP.
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {rejestrUlic} from './organizator.mjs'
const [plik,opis,potwierdzenie]=process.argv.slice(2)
if(!plik||!opis||potwierdzenie!=='--zatwierdz')throw Error('Podaj bazę rejestru, plik JSON i --zatwierdz')
const dane=JSON.parse(readFileSync(opis,'utf8'))
const db=new DatabaseSync(plik)
try{
  rejestrUlic(db,{}).zapisz(dane)
  console.log('Zapisano',dane.id,dane.wersja)
}finally{db.close()}
