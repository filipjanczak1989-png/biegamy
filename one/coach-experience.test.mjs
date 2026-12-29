import test from 'node:test'
import assert from 'node:assert/strict'
import {opisJednostki} from './widok-kalendarza-zespolu.mjs'
import {opisKopii,podstawaPrognozy,planRaportu} from './widok-planu.mjs'
import {skaluj} from './warsztat.mjs'

test('Plan i wykonanie mają oddzielne jednostki i znaki różnic',()=>{
  const j={typ:'Bieg',stan:'wykonany',metry:8000,sekundy:2700}
  assert.deepEqual(opisJednostki({...j,zrobione:{metry:5000,sekundy:1800}}),['Plan · 8 km · 45:00','Wykonano częściowo · 5 km · 30:00','Dystans −3 km','Czas −15:00'])
  assert.deepEqual(opisJednostki({...j,zrobione:{metry:9250,sekundy:2800}}).slice(2),['Dystans +1,25 km','Czas +1:40'])
  assert.equal(opisJednostki({...j,zrobione:{sekundy:2700}}).at(-1),'Dystans · brak danych')
  assert.equal(opisJednostki(j).at(-1),'Wykonano · brak pomiaru')
  assert.equal(opisJednostki({...j,stan:'brak danych'}).at(-1),'Brak danych')
  assert.equal(opisJednostki({...j,stan:'poza planem'})[0],'Poza planem')
})
test('Objętość kopii pochodzi z funkcji zapisu, rozpiska nie zmienia dystansu',()=>{
  const jednostki=[{metry:8000},{metry:4000,odcinki:[{}]}]
  assert.equal(skaluj(jednostki[1],150).metry,4000)
  assert.match(opisKopii(jednostki,150),/12 km → Kopia · 16 km/)
  assert.match(opisKopii([{minuty:35}],150),/53 min/)
  assert.equal(jednostki[0].metry,8000)
})
test('Jednostki, dystans i czas mają własne mianowniki',()=>{
  const t=[]
  planRaportu({}, {jednostek:1,wykonane:1,niewykonane:0,brakDanych:0,przedNami:0,dystans:{jednostek:1,plan:8000,wykonano:5000},czas:{jednostek:1,plan:3000,wykonano:3300}}, {el:(p,n,v)=>t.push(v)})
  for(const s of ['1 z 1','62,5%','110%'])assert.ok(t.includes(s))
})
test('Prognoza podaje rodzaj źródła i datę, nie domyśla się pochodzenia',()=>{
  for(const [skad,nazwa] of [['zawody','zawody'],['dziennik','dziennik treningów'],['wpisany','wpis ręczny'],[null,'źródło nieoznaczone']]){
    const tekst=podstawaPrognozy({skad,dystans:'5 km',czas:1350,dzien:'2026-03-05'})
    assert.ok(tekst.includes(nazwa)&&tekst.includes('2026')&&tekst.includes('22:30'))
  }
})
