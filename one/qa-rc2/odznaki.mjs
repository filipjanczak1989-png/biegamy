import {DatabaseSync} from 'node:sqlite'
import test from 'node:test'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const modul=n=>import(pathToFileURL(process.cwd()+'/one/heritage/'+n+'.mjs'))
const {dziennikOne}=await modul('one')
const {historia}=await modul('historia')
const {punkty}=await modul('pojedynek')
const {tydzienImportu}=await modul('most')
const teraz=Date.UTC(2026,1,7,17)
const k={org:'bm',konto:'ola',rola:'zawodnik',rewizja:0,wygasa:Infinity}
function migawka(typTreningu,n){
  const wpisy=Array.from({length:n},(_,i)=>{
    const utc=teraz-(i+1)*86400000
    return {dostawca:'fit',id:'f'+i,zrodlo:'sprzet',utc,strefa:'Europe/Warsaw',
      dzien:new Date(utc).toISOString().slice(0,10),metry:12000,czas:3600,ruch:null,nazwa:'',
      ...(typTreningu===undefined?{}:{typTreningu})}
  })
  return {wersja:n,cel:30000,wpisy,historia:wpisy.map(w=>({...w,wersje:[{...w,typ:'import',aktywny:true,wersja:1}]}))}
}
for(const [typ,n] of [['Interwały',20],['Interwały',4],['Spokojny bieg',20],[undefined,20]]){
  test('B8 · dziennik, pojedynek i decyzja odznak · '+typ+' × '+n,async t=>{
    const db=new DatabaseSync(':memory:')
    t.after(()=>db.close())
    const m=migawka(typ,n)
    const port=dziennikOne(db,{kontekst:()=>k,wykonaj:()=>structuredClone(m)},()=>teraz)
    const odczyt=()=>port.odczyt({id:'s',rewizja:0})
    const h=historia(db,k)
    for(let i=0;i<2;i++){
      const wynik=await h.ocenMigawke(odczyt(),teraz,{})
      const ma=id=>wynik.spelnione.includes(id)
      assert.equal(ma('interwalowiec'),typ==='Interwały'&&n>=5,'próg interwałów')
      assert.equal(ma('easy_rider'),typ==='Spokojny bieg'&&n>=20,'próg biegów spokojnych')
      assert.equal(ma('dwucyfrowy'),true)
      assert.equal(new Set(wynik.lista.map(z=>z.id)).size,wynik.lista.length)
    }
    assert.equal(punkty(m,{tryb:'km',start:teraz-n*86400000,koniec:teraz},teraz).wynik,12*n)
    m.wpisy[0].typTreningu='Tempo'
    m.wersja++
    assert.throws(odczyt,'podmiana typu bez rewizji')
  })
}
test('B5 · niedziela i poniedziałek po zmianie czasu w Polsce',()=>{
  const dni=['2026-03-29T21:59:59Z','2026-03-29T22:00:00Z','2026-04-05T21:59:59Z'].map(z=>({utc:Date.parse(z)}))
  assert.deepEqual(tydzienImportu(dni),dni.slice(1))
  assert.deepEqual(tydzienImportu([]),[])
})
