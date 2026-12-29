import test from 'node:test'
import assert from 'node:assert/strict'
import {station,inspect} from './assets.mjs'
import {createHash} from 'node:crypto'
const files=Object.fromEntries(['panel.mjs','styl.css','mobile.mjs','mobile.css','kontrakt.mjs'].map(x=>['/'+x,createHash('sha256').update('ok').digest('hex')]))
const m={sha:'a'.repeat(40),api:1,minClient:1,maxClient:1,sequence:12,version:'1.3.3',files,build:'b'.repeat(64)}
for(const [k,v] of Object.entries({sequence:11,version:'1.3.2',sha:'x',api:2,files:{},build:'c'}))
 test('PWA • '+k,()=>assert.match(station(m,{PWA:{...m,[k]:v}}).PWA,/BLOKADA/))
test('Nie ma pomiaru',()=>assert.equal(station(m).Centrum,'NIE SPRAWDZONO'))
test('Zgodność',()=>assert.equal(station(m,{PWA:m}).PWA,'ZGODNE'))
const get=async path=>new Response(path==='/'?m.build+m.sha:path==='/alpha/numer'?JSON.stringify(m):path.endsWith('webmanifest')?'{"start_url":"/"}':'ok')
const html='data-api="1"'
test('Spójny start',async()=>assert.equal((await inspect(m,m,html,get)).pliki,5))
test('Błędny link',()=>assert.rejects(inspect(m,m,html+'<a href="/abc">',x=>x==='/abc'?new Response('',{status:404}):get(x)),/wejście/))
test('Nieaktualne bajty',()=>assert.rejects(inspect(m,m,html,x=>x.endsWith('.css')?new Response('old'):get(x)),/Nieaktualny/))
test('Utracony kontrakt',()=>assert.rejects(inspect(m,{...m,files:{}},html,get),/Brak modułu/))
test('Centrum uruchamia poprzedni numer',()=>assert.match(station(m,{Centrum:{...m,sequence:11,sha:'f'.repeat(40)}}).Centrum,/starszą/))
test('Błędny zakres klienta',()=>assert.rejects(inspect(m,{...m,minClient:2},html,get),/Zakres API/))
test('Błędny start PWA',()=>assert.rejects(inspect(m,m,html,x=>x==='/'?new Response('stara'):get(x)),/PWA/))
test('Katalog o poprawnym SHA nie dowodzi wersji w przeglądarce',()=>assert.match(station(m,{'Przeglądarka':{...m,build:'e'.repeat(64)}})['Przeglądarka'],/BLOKADA/))
