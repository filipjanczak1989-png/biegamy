import test,{after,before} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {jestPostgres} from './supabase-test/postgres.mjs'
import {otworzOne,wczytaj} from './migracja/wczytaj.mjs'
import {rozlicz} from './migracja/rozliczenie.mjs'
import {godzinyZegarka,zapisStary} from './migracja/przeklad.mjs'
import {uid} from './migracja/stara-probna.mjs'
import {TERAZ,ath,scena} from './migracja/swiat-probny.mjs'

// R15 z odbioru Astry I (HISTORIA3.md): w próbce, w której prawie wszystkie dawne godziny są przesunięte, prawidłowy bieg z poniedziałku 00:15 trafiał
// po cichu na niedzielę 23:15, do innego tygodnia. Kryteria dla kolejnych odbiorów: koordynacja/RC4.md.
const MIN=60000,H=60*MIN,iso=x=>new Date(x).toISOString()
const GODZ={stan:'przesuniete',granica:Date.parse('2026-12-01T15:00Z'),wpisy:{}}
const wpis=(start,{czas='0:16:00',poBiegu=MIN,id='a'}={})=>({id,source:'intervals',distance_km:3.2,duration:czas,training_type:'Tempo',logged_at:iso(start),created_at:iso(Date.parse(start)+16*MIN+poBiegu)})
const dzienPo=(l,godz=GODZ,starty)=>{const z=zapisStary(l,godz,starty);return [iso(z.utc),z.dzienNiepewny??null]}

test('godzinę cofa dowód z samego wpisu; bez dowodu dzień zostaje, a wpis czeka na decyzję',()=>{
  const poniedzialek='2026-10-25T23:15:00.000Z',niepewny={zapisany:'2026-10-26',miejscowy:'2026-10-25'}
  assert.deepEqual(dzienPo(wpis(poniedzialek)),[poniedzialek,niepewny])
  assert.deepEqual(dzienPo(wpis(poniedzialek,{poBiegu:10*24*H})),[poniedzialek,niepewny],'import po wielu dniach też niczego nie dowodzi')
  assert.deepEqual(dzienPo(wpis(poniedzialek,{poBiegu:-H})),['2026-10-25T22:15:00.000Z',null],'trening skończony godzinę po własnym zapisie to dowód')
  assert.deepEqual(dzienPo(wpis('2026-11-10T07:00:00.000Z')),['2026-11-10T06:00:00.000Z',null],'w obrębie dnia poprawia się tylko godzina')
  assert.deepEqual(dzienPo(wpis(poniedzialek),{...GODZ,wpisy:{a:'miejscowa'}}),['2026-10-25T22:15:00.000Z',null])
  assert.deepEqual(dzienPo(wpis(poniedzialek,{poBiegu:-H}),{...GODZ,wpisy:{a:'zapisana'}}),[poniedzialek,null],'decyzja jest ważniejsza niż domysł')
  assert.deepEqual(dzienPo(wpis(poniedzialek),{...GODZ,stan:'poprawne'}),[poniedzialek,null])
  assert.deepEqual(dzienPo(wpis(poniedzialek),GODZ,new Map([['a',Date.parse(poniedzialek)]])),[poniedzialek,null],'bieg, który już jest w dzienniku, nie wraca na listę')
  assert.throws(()=>godzinyZegarka([],{stan:'poprawne',wpisy:{a:'inna'}}),e=>e.kod===409)
  assert.deepEqual(godzinyZegarka([],{stan:'przesuniete',wpisy:{a:'miejscowa'}}).wpisy,{a:'miejscowa'})
})

const pomin=jestPostgres?false:'brak Postgresa na tym komputerze'
let s
before(()=>{if(!pomin)s=scena()},{timeout:120000})
after(()=>s?.zamknij())
test('całe przejście: poniedziałkowy bieg po północy zostaje w swoim tygodniu, jest na liście, a decyzja przenosi go jawnie',{skip:pomin,timeout:180000},async()=>{
  const nr=uid(950002),zegar=()=>TERAZ+10*MIN
  for(const [i,start,km,czas] of [[0,'2026-10-25T00:15:00Z',3,'00:15:00'],[1,'2026-10-25T01:15:00Z',3,'00:15:00'],[2,'2026-10-25T23:15:00Z',3.2,'00:16:00']])
    s.pg.zapytaj(`insert into public.training_logs(id,athlete_id,training_type,distance_km,duration,logged_at,created_at,source,external_source,external_id,external_type)
      values('${uid(950000+i)}','${ath('henryk')}','Tempo',${km},'${czas}','${start}','${iso(Date.parse(start)+H)}','intervals','intervals','i${950000+i}','Run');select 1`)
  const {paczka}=s.eksportuj()
  const tygodnie=async(katalog,godziny)=>{
    const w=await wczytaj({paczka,katalog,zegar,wlasciciel:ath('trener'),godziny}),o=otworzOne(katalog,{zegar}),db=new DatabaseSync(o.pliki.klub,{readOnly:true})
    const id=o.p.otworz(db.prepare('SELECT konto FROM dawne_osoby WHERE zrodlo=?').get(ath('henryk')).konto,'biegamy','zawodnik')
    try{const t=(await o.uslugi.trener.analiza(o.p,id,{})).tygodnie;return {w,km:['2026-10-19','2026-10-26'].map(d=>t.find(x=>x.od===d)?.metry??0)}}finally{o.p.zamknij(id);db.close();o.zamknij()}
  }
  const katalog=s.nowy(),a=await tygodnie(katalog)
  assert.equal(a.w.godziny.stan,'przesuniete','kontrola dodatnia: próbka mówi, że dawne godziny są przesunięte')
  assert.deepEqual(a.km,[6000,3200])
  assert.deepEqual(a.w.uwagi.niepewneDni.filter(x=>x.id===nr),[{id:nr,zapisany:'2026-10-26',miejscowy:'2026-10-25',innyTydzien:true}])
  assert.ok(rozlicz({paczka,katalog}).ok)
  const b=await tygodnie(katalog)
  assert.deepEqual([b.km,b.w.uwagi.niepewneDni.length],[[6000,3200],0],'ponowne wczytanie niczego nie zmienia')
  const inny=s.nowy(),c=await tygodnie(inny,{wpisy:{[nr]:'miejscowa'}})
  assert.deepEqual([c.km,c.w.uwagi.niepewneDni.some(x=>x.id===nr)],[[9200,0],false],'decyzja dyrektora')
  assert.ok(rozlicz({paczka,katalog:inny}).ok)
})
