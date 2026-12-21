import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {most} from './heritage/most.mjs'
import {dziennikOne} from './heritage/one.mjs'
import {spolecznosc} from './heritage/spolecznosc.mjs'

const a='anna',b='tajny_rywal'
const sesja=id=>({id,rewizja:1})
const profil=(nazwa,widok='publiczny')=>({typ:'profil',nazwa,widok})
const duel={typ:'pojedynek',id:b,dni:3,tryb:'km',zgoda:true}
function lab(t){
  const db=new DatabaseSync(':memory:')
  t.after(()=>db.close())
  let teraz=Date.parse('2026-03-29T21:59:59Z'),offline=false,n=0,proby=0,rewizja=1
  const w={id:'a',zrodlo:'gps',dostawca:'d',metry:1200,czas:400,dzien:'2026-03-29',utc:teraz}
  const m={cel:8000,wersja:1,wpisy:[w],historia:[{...w,wersje:[{wersja:1,aktywny:true,metry:1200}]}]}
  const p={kontekst:konto=>({org:'bm',konto,rewizja,wygasa:teraz+10000,rola:'zawodnik'}),
    wykonaj:()=>{if(offline){proby++;throw Error('offline')}return m}}
  const zegar=()=>teraz
  const api=()=>most(db,p,zegar,async()=>{if(offline)throw Error('offline');return []})
  let h=api()
  const z=(id,q)=>h(sesja(id),{klucz:String(++n),...q})
  const get=(id,typ='stan',q={})=>h(sesja(id),{typ,...q})
  return {db,z,get,m,port:()=>dziennikOne(db,p,zegar),restart:()=>{h=api()},
    awaria:()=>{offline=true},ile:()=>proby,cofnij:()=>rewizja++,jutro:()=>teraz+=1000}
}
async function para(t){
  const l=lab(t)
  for(const id of [a,b])await l.z(id,profil('Biegacz'))
  return l
}
test('F1 · awaria importu i ocen nie blokuje ochrony, skrzynki ani jej potwierdzeń',async t=>{
  const l=await para(t),{get,z}=l
  const id=(await z(a,{typ:'post',tresc:'test',widok:'publiczny'})).wpisy[0].id
  await z(b,{typ:'komentarz',id,tresc:'hej'})
  l.awaria()
  const nr=(await get(a,'skrzynka')).find(x=>x.typ==='Komentarz').nr
  await get(a,'przeczytano',{nr})
  assert.equal((await get(a,'skrzynka')).find(x=>x.nr===nr).nowa,false)
  await z(a,{typ:'cofnij',id})
  await z(a,{typ:'usun',id})
  await z(a,profil('Anna','prywatny'))
  await z(a,{typ:'blok',id:b})
  assert.equal(l.ile(),0)
  assert.equal((await get(b,'strona')).wpisy.length,0)
  await assert.rejects(get(a,'sport'))
  l.cofnij()
  await assert.rejects(get(a,'skrzynka'),{kod:403})
})
test('F1 · również samodzielny moduł nie odpytuje logów podczas ochrony',t=>{
  const l=lab(t),g=spolecznosc(l.db,{logi:()=>{throw Error('offline')}})
  g.zmien({org:'bm',kto:a},{...profil('Anna','prywatny'),klucz:'a'})
})
test('F2 · znany import nie znika po restarcie i skoku wersji, konieczna jawna rewizja',t=>{
  const {m,port}=lab(t),czytaj=()=>port().odczyt(sesja(a))
  czytaj()
  const w=m.historia.pop()
  m.wersja+=10
  m.wpisy=[]
  assert.throws(czytaj)
  w.wersje.push({wersja:2,aktywny:false,metry:1200})
  m.historia.push(w)
  assert.deepEqual(czytaj().zmiany,[])
})
test('F3 · pięć oczekujących, retry i ponowne otwarcie bazy',async t=>{
  const l=await para(t)
  for(let i=0;i<5;i++)await l.z(a,duel)
  l.restart()
  await l.z(a,{...duel,klucz:'3'})
  await assert.rejects(l.z(a,duel),{kod:429})
})
test('F3 · anulowanie nie odnawia limitu 10, północ Warszawy po zmianie czasu',async t=>{
  const {z,jutro}=await para(t)
  for(let i=0;i<10;i++){
    const d=(await z(a,duel)).pojedynki.find(d=>d.stan==='oczekuje')
    await z(a,{typ:'anuluj',id:d.id})
  }
  await assert.rejects(z(a,duel),{kod:429})
  jutro()
  await z(a,duel)
})
test('F4 · odczyt i zapis mają granicę, osobne kursory dla profili i komentarzy',async t=>{
  const {z,get}=await para(t)
  for(let i=0;i<20;i++)await z('k'+i,profil('Osoba'))
  assert.ok((await get(a)).osoby.length<=13)
  const r=await z(a,{typ:'post',tresc:'start',widok:'publiczny'})
  assert.ok(r.osoby.length<=13)
  const id=r.wpisy[0].id
  for(let i=0;i<13;i++)await z(b,{typ:'komentarz',id,tresc:String(i)})
  const p=(await get(a,'strona')).wpisy[0]
  assert.equal(p.komentarze.length,12)
  const q={lista:'komentarze',id,po:p.dalej}
  assert.equal((await get(b,'strona',q)).komentarze.length,1)
  await z(a,{typ:'cofnij',id})
  await assert.rejects(get(b,'strona',q))
})
test('F5 · po zmianie prywatności bez identyfikatora w relacji, pojedynku i blokadach',async t=>{
  const {z,get}=await para(t)
  await z(a,duel)
  await z(a,{typ:'obserwuj',id:b})
  await z(b,profil('Prywatny','prywatny'))
  for(const r of [await get(a),await get(a,'strona',{lista:'pojedynki'}),await z(a,{typ:'blok',id:b})])
    assert.ok(!JSON.stringify(r).includes(b))
  await assert.rejects(z(a,{typ:'zapros',id:b}),{kod:404})
})
test('F5 · nazwy międzynarodowe i niedozwolone sterowanie',async t=>{
  const {z}=lab(t)
  for(const nazwa of ['Łukasz','علي','李小龍','नमस्ते','Zoë','Ελένη','Иван','محمد‌رضا'])await z(a,profil(nazwa))
  for(const nazwa of ['A\u202eB','\u200b','X\u2066Y','\u034f','A\u0000B','A\u200dB','\u2800','\u0301'])
    await assert.rejects(z(a,profil(nazwa)))
})
test('F6 · odległość celu pochodzi wyłącznie z One',async t=>{
  const {z,get}=await para(t)
  await assert.rejects(z(a,{typ:'cele',metry:1,dni:1,sekundy:5}))
  assert.equal((await get(a,'sport')).cele[0].cele?.metry??(await get(a,'sport')).celOne,8000)
})
test('F2 · wspólna kontrola także dla portu rywala, wycofanie w jednej organizacji',t=>{
  const {m,port}=lab(t)
  port().odczyt(sesja(b))
  const puste={wersja:2,wpisy:[],historia:[]}
  port().sprawdzWynik('inna',b,puste)
  assert.throws(()=>port().sprawdzWynik('bm',b,puste))
  assert.equal(port().odczyt(sesja(b)).wersja,m.wersja)
})
test('F5 · serwer nie przesyła relacji z niedostępnym profilem nawet projekcji skrzynki',async t=>{
  const {db,z}=await para(t)
  await z(a,{typ:'obserwuj',id:b})
  await z(b,profil('Prywatny','prywatny'))
  assert.deepEqual(spolecznosc(db).czytaj({org:'bm',kto:a}).relacje,[])
})
test('F1 · cofnięcie, usunięcie, blokada i zmiana widoczności bez jednego wywołania importu',async t=>{
  const l=await para(t)
  const id=(await l.z(a,{typ:'post',tresc:'start',widok:'publiczny'})).wpisy[0].id
  l.awaria()
  await l.z(a,{typ:'cofnij',id})
  await l.z(a,{typ:'usun',id})
  await l.z(a,{typ:'blok',id:b})
  await l.z(a,profil('Anna','prywatny'))
  assert.equal(l.ile(),0)
  assert.deepEqual((await l.get(b)).wpisy,[])
})
test('F5 · identyczna odpowiedź podczas próby blokady nieznanego i ukrytego profilu',async t=>{
  const {z}=await para(t)
  await z(b,profil('Prywatny','prywatny'))
  assert.deepEqual(await z(a,{typ:'blok',id:b}),await z(a,{typ:'blok',id:'brak'}))
})
test('F3 · globalny limit przy różnych przeciwnikach',async t=>{
  const {z}=await para(t)
  for(let i=0;i<6;i++)await z('o'+i,profil('Osoba'))
  for(let i=0;i<5;i++)await z(a,{...duel,id:'o'+i})
  await assert.rejects(z(a,{...duel,id:'o5'}),{kod:429})
})
test('F5 · projekcja zdarzeń usuwa relację po ukryciu profilu',async t=>{
  const {z,db}=await para(t)
  await z(a,{typ:'obserwuj',id:b})
  await z(b,profil('Profil','prywatny'))
  assert.deepEqual(spolecznosc(db).czytaj({org:'bm',kto:a},'skrzynka').relacje,[])
})
test('F6 · most nie przesyła dystansu do zapisu nawet przy innym porcie One',t=>{
  const {db}=lab(t)
  const p={kontekst:()=>({konto:a,org:'bm',rewizja:1,rola:'zawodnik',wygasa:Date.now()+10000})}
  const api=most(db,p,Date.now,undefined,{one:{zapisz:()=>({})}})
  return assert.rejects(api(sesja(a),{typ:'cele',metry:1200,sekundy:500,dni:1,klucz:'q'}))
})
