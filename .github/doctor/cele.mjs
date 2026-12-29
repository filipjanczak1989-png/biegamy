// Uruchomić z czystego katalogu głównego produktu. Oczekiwany czerwony test na 2e62810f.
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const sha=git('rev-parse','HEAD')
assert.equal(sha,process.argv[2]||'2e62810f67c4f9eda99bddf24d446ed650d0fc73')
assert.equal(git('status','--porcelain'),'')
const root=pathToFileURL(process.cwd()+'/one/migracja/')
const {przeklad}=await import(new URL('przeklad.mjs',root))
const {daneProbne,uid,OSOBY}=await import(new URL('stara-probna.mjs',root))
const a={name:'Bieg Parkowy',date:'2027-05-01',race_id:null,miejscowosc:'Poznań',impreza_klucz:'test-a'}
const b={...a,miejscowosc:'Opole',impreza_klucz:'test-b'}
function cele(...lista){
  const dane=daneProbne(),id=uid(OSOBY.ala)
  dane.athletes.find(o=>o.id===id).race_goals=JSON.stringify(lista)
  return przeklad({dane,manifest:{wykonano:'2026-12-22T12:00:00Z'},wyliczenia:{akcje:[],wklady:[]}}).historia.get(id).filter(e=>e.rodzaj==='cel')
}
console.log(sha)
test('Dwie różne daty',()=>assert.equal(cele(a,{...b,date:'2027-05-02'}).length,2))
test('Dwukrotnie podany ten sam cel',()=>assert.equal(cele(a,a).length,1))
test('S28 • różne miasta i klucze imprezy przy tej samej nazwie i dacie',()=>{
  const para=cele(a,b)
  console.log(para.map(x=>x.dane))
  assert.equal(para.length,2)
})
test('S28 • eksport PostgreSQL → paczka → dwukrotny import do One → rozliczenie',async()=>{
  const {scena,ath,TERAZ}=await import(new URL('swiat-probny.mjs',root))
  const {wczytaj}=await import(new URL('wczytaj.mjs',root))
  const {rozlicz,opis}=await import(new URL('rozliczenie.mjs',root))
  const {plikiW}=await import(new URL('../hosting/kopie.mjs',root))
  const {DatabaseSync}=await import('node:sqlite')
  const s=scena()
  try{
    s.pg.zapytaj(`UPDATE public.athletes SET race_goals='[${JSON.stringify(a)},${JSON.stringify(b)}]' WHERE id='${ath('ala')}'`)
    const {paczka}=s.eksportuj(),katalog=s.nowy()
    const zapis=paczka.dane.athletes.find(x=>x.id===ath('ala')).race_goals
    assert.deepEqual(typeof zapis==='string'?JSON.parse(zapis):zapis,[a,b])
    for(let i=1;i<=2;i++){
      await wczytaj({paczka,katalog,wlasciciel:ath('trener'),zegar:()=>TERAZ+600000})
      const db=new DatabaseSync(plikiW(katalog).klub,{readOnly:true})
      try{
        const ile=db.prepare("SELECT count(*) n FROM dawne WHERE rodzaj='cel' AND konto=(SELECT konto FROM dawne_osoby WHERE zrodlo=?)").get(ath('ala')).n
        console.log('Import',i,'paczka 2, cele w One',ile,opis(rozlicz({paczka,katalog})).split('\n')[0])
        if(i===2)assert.equal(ile,2)
      }finally{db.close()}
    }
  }finally{s.zamknij()}
})
