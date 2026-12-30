import {DatabaseSync} from 'node:sqlite'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const sha=process.argv[2]
assert.match(sha,/^[a-f0-9]{40}$/)
assert.equal(git('rev-parse','HEAD'),sha)
assert.equal(git('status','--porcelain'),'')
const load=x=>import(pathToFileURL(resolve('one/migracja/'+x+'.mjs')))
const {scena,ath,TERAZ}=await load('swiat-probny'),{uid}=await load('stara-probna')
const {wczytaj,otworzOne}=await load('wczytaj'),{rozlicz}=await load('rozliczenie')
const zegar=()=>TERAZ+600000
import {reconcile} from './periods5.mjs'
const people=['ala','henryk','bartek','trenerka']
const day=t=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(t)
const expected=people.map((_,p)=>Array.from({length:49},(_,i)=>{
 const t=Date.UTC(2022,11+i,1,7+p)
 return ['i'+(870000+p*100+i),day(t),t,4257+i+p,1550,'intervals']
}))
const s=scena()
let bad=0
try{
 const values=expected.flatMap((rows,p)=>rows.map(([id,,t,m])=>
  `('${uid(Number(id.slice(1)))}','${ath(people[p])}','Tempo',${m/1000},'00:25:50','${new Date(t).toISOString()}','2026-12-19T13:00Z','intervals','intervals','${id}','Run')`))
 s.pg.zapytaj('insert into public.training_logs(id,athlete_id,training_type,distance_km,duration,logged_at,created_at,source,external_source,external_id,external_type) values '+values.join(','))
 const {paczka}=s.eksportuj(),katalog=s.nowy(),args={paczka,katalog,zegar,wlasciciel:ath('trener')}
 console.log(JSON.stringify({sha,from:expected[0][0][1],to:expected[0].at(-1)[1]}))
 async function check(stage,path,rows,edit=false){
  const o=otworzOne(path,{zegar}),db=new DatabaseSync(o.pliki.klub,{readOnly:true})
  try{
   for(const [p,person] of people.entries()){
    const k=db.prepare('select konto from dawne_osoby where zrodlo=?').get(ath(person)).konto
    const sid=o.p.otworz(k,'biegamy','zawodnik')
    try{
     const read=()=>o.p.wykonaj(sid,'porownaj',{})
     if(edit&&p===1)await o.uslugi.koryguj(o.p,sid,{id:rows[p][0][0],dostawca:'intervals',wersja:read().wersja,operacja:'dystans',metry:5021})
     if(stage==="import") console.log(JSON.stringify({p,ids:read().wpisy.slice(-2).map(x=>[x.id,x.dostawca]),state:db.prepare("select stan from dawne where konto=? and id=?").get(k,uid(Number(rows[p][0][0].slice(1))))}))
     const actual=read().wpisy.filter(x=>/^i870/.test(x.id)).map(x=>[x.id,x.dzien,x.utc,x.metry,x.czas,x.dostawca])
     const state=db.prepare('select stan from dawne_osoby where konto=?').get(k).stan
     if(person==='bartek'){
      assert.equal(state,'czeka')
      assert.equal(actual.length,0)
      const pending=db.prepare("select id,dane from dawne where rodzaj='trening' and konto=? and stan='czeka'").all(k)
      for(const [id,d,t,m] of rows[p]){
       const {bieg}=JSON.parse(pending.find(x=>x.id===uid(Number(id.slice(1)))).dane)
       assert.deepEqual([bieg.id,day(bieg.utc),bieg.utc,bieg.metry,bieg.czas,bieg.dostawca],[id,d,t,m,1550,'intervals'])
      }
      console.log(JSON.stringify({stage,p,state,verifiedPending:rows[p].length,visible:actual.length}))
      continue
     }
     const result=reconcile(rows[p],actual)
     const keys=db.prepare("select id from dawne where rodzaj='trening' and konto=?").all(k).map(x=>x.id)
     const missing=rows[p].filter(([id])=>!keys.includes(uid(Number(id.slice(1))))).length
     const ok=!missing&&!result.delta&&!result.differences.length&&!result.mismatch.length
     console.log(JSON.stringify({stage,p,count:actual.length,missing,...result,ok}))
     if(!ok)bad++
    }finally{o.p.zamknij(sid)}
   }
  }finally{db.close();o.zamknij()}
 }
 await wczytaj(args)
 await check('import',katalog,expected)
 await wczytaj(args)
 await check('repeat',katalog,expected)
 const backup=s.kopia(katalog),changed=structuredClone(expected)
 changed[1][0][3]=5021
 await check('edit',katalog,changed,true)
 await wczytaj(args)
 await check('again',katalog,changed)
 const after=s.kopia(katalog)
 await check('restore',s.kopia(after),changed)
 await check('rollback',s.kopia(backup),expected)
 console.log(JSON.stringify({bad}))
 if(bad)process.exitCode=1
}finally{s.zamknij()}
