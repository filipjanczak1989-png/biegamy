import test from 'node:test'
import assert from 'node:assert/strict'
import {tetno,pulsometr,pozycja} from './czujniki.mjs'
import {nextRun} from './live-pakiet.mjs'
const {bieg,symulator}=await import('data:text/javascript;base64,'+nextRun().toString('base64'))

test('RUN • pełny kilometr, średnie tempo, interwał i brak skoku po odtworzeniu',()=>{
  const plan=[{metry:1000},{sekundy:30}]
  const a=bieg({plan})
  for(let i=0;i<=331;i++)a.krok(i*1000,symulator(i))
  const w=a.wynik()
  assert.equal(w.etap,1)
  assert.ok(Math.abs(w.kilometry[0].odcinek-330000)<0.001)
  assert.ok(Math.abs(w.srednie-330)<0.001)
  assert.ok(Math.abs(w.chwilowe-330)<0.001)
  const b=bieg({plan,wznow:a.zapis()})
  assert.equal(b.krok(50000,symulator(900)).ms,331000)
  b.wznow(60000)
  assert.equal(b.krok(60001,symulator(901)).m,w.m)
  assert.equal(b.krok(76000).brakGPS,true)
  assert.equal(b.krok(77000,symulator(1000)).m,w.m)
  assert.equal(b.krok(90000).zakonczony,true)
})

test('RUN • odrzuca złą dokładność, stare, przyszłe i powtórzone próbki',()=>{
  const fix=(timestamp,accuracy=30)=>pozycja({timestamp,coords:{latitude:51,longitude:19,accuracy}},20000,1000)
  assert.equal(fix(20000).lat,51)
  for(const t of [NaN,9999,1000,22000])assert.equal(fix(t),null)
  for(const d of [31,-1,Infinity,null])assert.equal(fix(20000,d),null)
})

const bajty=(...v)=>new DataView(Uint8Array.from(v).buffer)
test('BLE • kontakt, 8 i 16 bitów, RR, błędna długość',()=>{
  assert.equal(tetno(bajty(0,122)),122)
  assert.equal(tetno(bajty(7,150,0)),150)
  assert.equal(tetno(bajty(16,123,12,1)),123)
  for(const d of [[4,150],[0,0],[1,1,1],[1,125],[16,158],[16,160,1],[8,120],[128,120]])assert.equal(tetno(bajty(...d)),null)
})

test('BLE • utrata, ponowne połączenie i Stop podczas wyboru',async()=>{
  const d=new EventTarget(),x=new EventTarget(),pomiary=[]
  let stan,wybrano
  const p=pulsometr(v=>pomiary.push(v),s=>{stan=s})
  d.gatt={connect:async()=>{d.gatt.connected=true;return d.gatt},disconnect(){this.connected=false},
    getPrimaryService:async s=>{assert.equal(s,'heart_rate');return {getCharacteristic:async c=>{assert.equal(c,'heart_rate_measurement');return x}}}}
  x.startNotifications=async()=>{}
  const pomiar=()=>{x.value=bajty(0,155);x.dispatchEvent(new Event('characteristicvaluechanged'))}
  await p.polacz({requestDevice:async()=>d})
  pomiar()
  d.dispatchEvent(new Event('gattserverdisconnected'))
  pomiar()
  assert.match(stan,/rozłączony/)
  await p.polacz({requestDevice:async()=>d})
  pomiar()
  p.odlacz()
  pomiar()
  const pozno=p.polacz({requestDevice:()=>new Promise(ok=>{wybrano=ok})})
  p.odlacz()
  wybrano(d)
  await pozno
  assert.equal(d.gatt.connected,false)
  assert.deepEqual(pomiary,[155,null,155])
})
