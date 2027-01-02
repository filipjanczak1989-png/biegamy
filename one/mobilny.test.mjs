import test from 'node:test'
import assert from 'node:assert/strict'
import {dzienTreningu} from './postep.mjs'
import {tydzienProfilu,wpisyTygodnia} from './tygodnie.mjs'
import {sprawdzPosilek,przelicz} from './posilki.mjs'
import {dane} from './dane.mjs'

const profil=dane.organizacje[0].osoby[0]
const tydzien='2025-12-29'
const przed=Date.parse('2026-01-04T22:59:59Z')
const po=przed+1000
test('czas Warszawy na przełomie roku i w obu zmianach czasu',()=>{
  for(const [utc,data,pon] of [
    ['2026-01-04T22:59:59Z','2026-01-04','2025-12-29'],
    ['2026-01-04T23:00:00Z','2026-01-05','2026-01-05'],
    ['2026-03-29T22:00:00Z','2026-03-30','2026-03-30'],
    ['2026-10-25T22:30:00Z','2026-10-25','2026-10-19']
  ]){
    const d=dzienTreningu(Date.parse(utc))
    assert.equal(d.data,data)
    assert.equal(d.tydzien,pon)
  }
})
test('historia czyta stary klucz, ponowienie i granicę tygodnia, odrzuca zły stan',()=>{
  const kroki=new Map([['1/2025-12-29/1',15]])
  let zapisy=0
  const p=tydzienProfilu(profil,tydzien,kroki,()=>zapisy++)
  const q={tydzien,dzien:1,wersja:15,plan:1}
  assert.equal(wpisyTygodnia(profil,tydzien,kroki)[0].ukonczona,false)
  for(let i=0;i<2;i++)assert.equal(p.potwierdz(1,profil,przed,q),16)
  assert.equal(zapisy,1)
  assert.throws(()=>p.potwierdz(1,profil,po,q),{kod:409})
  assert.deepEqual(wpisyTygodnia(profil,tydzien,structuredClone(kroki)),[
    {tydzien,dataPlanu:'2025-12-30',liczba:16,nazwa:'Mobilność',ukonczona:true}
  ])
  assert.throws(()=>wpisyTygodnia(profil,'2026-01-01',kroki))
  kroki.set('1/2025-12-29/1',17)
  assert.throws(()=>wpisyTygodnia(profil,tydzien,kroki))
})
test('te same porcje dla klubu i urządzenia, bez domyślnych zer w makro',()=>{
  const data='2025-12-31'
  const q={data,klucz:'a'.repeat(32),pora:0,kcal:200}
  const a=sprawdzPosilek('posilek',q,data)
  assert.equal(przelicz([a]).makro,null)
  const b=sprawdzPosilek('porcja',{...q,gramy:150,bialko:6,tluszcz:8,wegle:26},data)
  assert.deepEqual(przelicz([a,b]).makro,[9,12,39])
  assert.equal(przelicz([a,b]).kcal,500)
  assert.throws(()=>sprawdzPosilek('posilek',q,'2026-01-01'),{kod:409})
  assert.throws(()=>sprawdzPosilek('porcja',{...q,gramy:1,bialko:55,tluszcz:50,wegle:0},data))
})

test('Uszkodzona etykieta nie staje się wynikiem',()=>{
  for(const etykieta of [[-1,200,6,8,26],[150,202,6,8,26],[150,200,66,8,36],[150,200,-6,8,26],null]){
    assert.throws(()=>przelicz([{pora:'Obiad',kcal:300,etykieta}]),{kod:503})
  }
})

test('Niedozwolona masa porcji mimo zgodnej energii',()=>{
  for(const gramy of [0,5001]){
    assert.throws(()=>przelicz([{pora:'Obiad',kcal:gramy,etykieta:[gramy,100,1,1,1]}]),{kod:503})
  }
})
