// Uruchomić z katalogu głównego kopii Convergence. Tylko dane syntetyczne.
import test from 'node:test'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const modul=n=>import(pathToFileURL(process.cwd()+'/one/'+n+'.mjs'))
const {srodowisko}=await modul('convergence/srodowisko')
const {wykonaj,zOne}=await modul('genesis/migracja')
const {dane}=await modul('dane')
async function start(t){
  const s=srodowisko(t)
  await s.start(g=>wykonaj(g,{...zOne(dane,{wlasciciele:{klub:'solo'}}),syntetyczne:true}))
  t.after(()=>s.stop())
  const a=await s.zaloguj('b2','bm','zawodnik')
  await s.ok('importuj',{},a)
  await s.ok('rozstrzygnij',{wersja:1,decyzja:'duplikat'},a)
  return {s,a}
}
test('Tablice • brak automatycznego poszerzenia odbiorców i wycofanie w Heritage',async t=>{
  const {s,a}=await start(t),b=await s.zaloguj('demo','bm','zawodnik')
  const h=(id,q)=>s.her(id,q)
  for(const id of [a,b])await h(id,{typ:'profil',nazwa:'Biegacz',widok:'publiczny',klucz:'p'})
  const przed=await s.ok('tablica',{},b)
  const q={typ:'post',tresc:'Park',widok:'publiczny',klucz:'p1'}
  const w=(await h(a,q)).wpisy[0]
  await h(a,q)
  assert.equal((await h(b,{typ:'stan'})).wpisy.length,1)
  assert.deepEqual(await s.ok('tablica',{},b),przed)
  await h(a,{typ:'cofnij',id:w.id,klucz:'c'})
  assert.equal((await h(b,{typ:'stan'})).wpisy.length,0)
})
test('Medale • wspólny import, osobne pokrycie historii',async t=>{
  const {s,a}=await start(t)
  const sport=await s.her(a,{typ:'sport'}),one=await s.ok('medale',{},a)
  assert.ok(sport.historia.some(x=>x.id==='pierwsza_5tka'))
  console.log('Historia One',one.historia.length,'Heritage',sport.historia.length)
  for(const z of one.zmiany.filter(z=>z.zrodlo==='import'))assert.ok(sport.historia.some(x=>x.id===z.id))
})
test('Wyzwania • identyfikatory, okres i progi archiwalne zgodne',async t=>{
  const {s,a}=await start(t)
  const w=await s.ok('wyzwania',{},a),r=await s.her(a,{typ:'sport'})
  assert.ok(w.wyzwania.length)
  assert.deepEqual(r.post.archiwum.map(({metry,...x})=>x),w.wyzwania)
  console.log('Cel wspólny One',w.celKm,'wynik',w.wynik)
})
test('Dobroczynność • brak źródła, symulacja nie staje się wynikiem',async t=>{
  const {s,a}=await start(t)
  assert.equal((await s.ok('probaAkcji',{},a)).stan,'brak')
  await s.ok('wynikGry',{kanal:'a'.repeat(32),nr:1,zrodlo:'symulacja',metry:120,punkty:20},a)
  assert.equal((await s.ok('probaAkcji',{},a)).zaliczono,false)
  assert.equal((await s.her(a,{typ:'akcje'})).ulica,null)
})
test('Dystans • Heritage nie nadpisuje celu One',async t=>{
  const {s,a}=await start(t)
  const przed=(await s.ok('wlasne',{},a)).cel
  assert.equal((await s.post('heritage',{typ:'cele',metry:przed+5000,dni:2,sekundy:500,klucz:'km'},a)).s,400)
  assert.equal((await s.her(a,{typ:'sport'})).celOne,przed)
})
test('Pulpit • pierwsze żądanie z panel.mjs przy obu zgodach',async t=>{
  const {s}=await start(t),trener=await s.zaloguj('demo','bm','trener')
  assert.equal((await s.post('pulpit',{cel:null,tekst:'',strona:0},trener)).s,200)
})
test('Pulpit • po cofnięciu planu nie pokazuj go również przy wyborze domyślnym',async t=>{
  const {s,a}=await start(t)
  await s.ok('genesis',{typ:'cofnij',odbiorca:'demo',zakresy:['plan'],klucz:'c1'},a)
  const trener=await s.zaloguj('demo','bm','trener')
  assert.equal((await s.post('pulpit',{cel:'b2'},trener)).s,403)
  const r=await s.post('pulpit',{tekst:'Zawodnik 02',strona:0},trener)
  console.log('Domyślny wybór po cofnięciu',r.s,Object.keys(r.j?.profil??{}))
  assert.ok(r.s===403||r.s===200&&!r.j?.profil?.plan)
})
