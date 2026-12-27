import test from 'node:test'
import assert from 'node:assert/strict'
import {radio,dostep} from './radio.mjs'
import {zrodla,pokaz} from './zrodla.mjs'
import {probka} from '../fitness.mjs'
test('Dostępność bez pytania o urządzenia',async()=>{
 assert.equal((await dostep({})).ble,false)
 assert.equal((await dostep({bluetooth:{getAvailability:async()=>false}})).stan,'niedostępny')
})
test('Wybrany GATT, wiele źródeł, brak podwajania i usunięcie słuchaczy',async()=>{
 const device=new EventTarget(),kanal=new EventTarget(),pas=new EventTarget()
 const a=zrodla('rower',500)
 let wybrano=0,koniec=0
 device.name='Prywatny sprzęt';device.id='tajny'
 device.gatt={connect:async()=>({getPrimaryService:async id=>({getCharacteristic:async c=>{
   if(id===0x1826&&c===0x2ad2)return kanal
   if(id===0x180d&&c===0x2a37)return pas
   throw Error()
 }})}),disconnect(){koniec++}}
 for(const c of [pas,kanal]){c.startNotifications=async()=>{};c.properties={notify:true}}
 const r=radio({requestDevice:async o=>{assert.equal(o.filters.length,5);wybrano++;return device}},
 (x,s)=>{if(s==='rozłączono')a.odlacz(x)},(x,p,n)=>a.dodaj(x,p,n,p.t))
 assert.equal(wybrano,0)
 await r.wybierz()
 await assert.rejects(r.wybierz(),/już/)
 for(const [c,b] of [[kanal,probka(true,18,14)],[pas,Uint8Array.of(6,123)]]){
  c.value=new DataView(b.buffer);c.dispatchEvent(new Event('characteristicvaluechanged'))
 }
 const t=performance.timeOrigin+performance.now()
 assert.deepEqual(['ms','kadencja','wat','bpm'].map(k=>a.odczyt(k,t).v),[5,82,185,123])
 assert.doesNotMatch(JSON.stringify(a.raport()),/tajny|Prywatny|123|185/)
 r.rozlacz();kanal.dispatchEvent(new Event('characteristicvaluechanged'))
 assert.equal(a.odczyt('ms',t),null);assert.equal(a.lista[0].liczba,1);assert.equal(koniec,1)
})
test('Anulowanie wyboru nie otwiera GATT',async()=>{
 let koniec,otwarto=false
 const r=radio({requestDevice:()=>new Promise(ok=>koniec=ok)},()=>{},()=>{})
 const p=r.wybierz();r.rozlacz();koniec({gatt:{connect(){otwarto=true}}});await p
 assert.equal(otwarto,false)
})
test('Świadomy wybór spośród dwóch źródeł, bez samoczynnego przełączenia',()=>{
 const a=zrodla('rower',1000),x={},y={}
 const p={sensor:'rower',t:15,ms:4,wat:130}
 a.dodaj(x,p,'A',16);a.dodaj(y,{...p,ms:5,wat:150},'B',16)
 assert.equal(a.odczyt('ms',16).v,4)
 a.wybor.set('wat',a.lista[1]);assert.equal(a.odczyt('wat',16).v,150)
 a.odlacz(x);assert.equal(a.odczyt('ms',20),null)
 assert.equal(a.odczyt('wat',1300),null)
 assert.equal(pokaz('ms',10/3.6,'bieznia'),'10,0 km/h · 6:00 min/km')
})
test('Różne okresy dla szybkiego napędu, mocy i niezależnego pasa',()=>{
 const a=zrodla('rower',100)
 a.dodaj({},{sensor:'rower',t:0,ms:4,wat:130},'A',0)
 a.dodaj({},{sensor:'pas',t:0,bpm:95},'B',0)
 assert.equal(a.odczyt('ms',145).v,4)
 assert.equal(a.odczyt('ms',146),null)
 assert.equal(a.odczyt('wat',1249).v,130)
 assert.equal(a.odczyt('wat',1251),null)
 assert.equal(a.odczyt('bpm',2000).v,95)
 assert.equal(a.odczyt('bpm',2251),null)
})
test('Zegar demonstracyjny odrzuca obce żądania i kończy pracę po zamknięciu',async()=>{
 const {rytm}=await import('./rytm.mjs')
 const {EventEmitter}=await import('node:events')
 const req={method:'GET',url:'/zero/rytm/20',headers:{accept:'text/event-stream','sec-fetch-site':'same-origin'}}
 const res=new EventEmitter()
 let liczba=0
 Object.assign(res,{writeHead(n){this.status=n;return this},end(){},write(t){
  const [nr,czas]=JSON.parse(t.slice(6))
  assert.equal(nr,++liczba);assert.ok(Number.isFinite(czas))
  return true
 }})
 for(const zmiana of [{headers:{}},{url:'/zero/rytm/200'},{method:'POST'}]){
  rytm({...req,...zmiana},res);assert.equal(res.status,403)
 }
 rytm(req,res);assert.equal(res.status,200)
 res.emit('close')
 await new Promise(ok=>setTimeout(ok,85))
 assert.equal(liczba,1)
})
test('Rozróżnienie odmowy, anulowania, zajętego radia i braku usług',async()=>{
 for(const [name,re] of [['NetworkError',/zajęte/],['NotFoundError',/Anulowano/],['SecurityError',/zgody/]]){
  const r=radio({requestDevice:async()=>{throw new DOMException('tajny',name)}},()=>{},()=>{})
  await assert.rejects(r.wybierz(),re)
 }
 const d=new EventTarget()
 d.gatt={connect:async()=>({getPrimaryService:async()=>{throw Error()}}),disconnect(){}}
 await assert.rejects(radio({requestDevice:async()=>d},()=>{},()=>{}).wybierz(),/standardowej usługi/)
})
