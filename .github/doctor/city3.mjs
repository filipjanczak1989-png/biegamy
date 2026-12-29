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
const {licznik}=await load('licznik')
const s=scena(),who=ath('ala')
try{
 console.log(sha)
 let control
 for(const [i,src] of ['none','manual','intervals'].entries()){
  if(i)s.pg.zapytaj(`insert into public.training_logs(id,athlete_id,training_type,distance_km,duration,logged_at,created_at,source,external_source,external_id) values('${uid(990000+i)}','${who}','Tempo',4.257,'00:22:17','2026-12-18T08:00Z','2026-12-18T08:30Z','${src}','${i===2?'intervals':'app'}',${i===2?"'i990001'":'null'});select 1`)
  const {paczka}=s.eksportuj(),katalog=s.nowy(),args={paczka,katalog,zegar,wlasciciel:ath('trener')}
  await wczytaj(args)
  const {akcja,licznikKm,dopisaneKm,czekaKm}=licznik(args).raport
  assert.equal(akcja,'dla-fabianka')
  const old=paczka.wyliczenia.wklady.find(w=>w.akcja===uid(900002)&&w.zawodnik===who)?.km
  const o=otworzOne(katalog,{zegar}),db=new DatabaseSync(o.pliki.klub,{readOnly:true})
  const konto=db.prepare('select konto from dawne_osoby where zrodlo=?').get(who).konto
  const sid=o.p.otworz(konto,'biegamy','zawodnik')
  try{
   const week=(await o.uslugi.trener.analiza(o.p,sid,{})).tygodnie.find(w=>w.od==='2026-12-14')
   const info={old,licznikKm,dopisaneKm,czekaKm}
   console.log(JSON.stringify({src,week:week?.metry,...info}))
   if(i===1)control=info
   if(i===2){
    const ask=q=>o.historia.polecenie(sid,o.p.kontekst(sid).rewizja,q)
    const {lista,wersja}=await ask({typ:'pytania'})
    const item=lista.find(q=>q.zapisy.some(z=>z.metry===4257))
    assert.ok(item)
    const selected=item.zapisy.find(z=>z.klucz==='stary/'+uid(990002))
    assert.ok(selected)
    await ask({typ:'powtorzenia',wersja,odpowiedzi:[{nr:item.nr,licza:[selected.klucz]}]})
    const after=licznik(args)
    const corrected=(await o.uslugi.trener.analiza(o.p,sid,{})).tygodnie.find(w=>w.od==='2026-12-14').metry
    console.log(JSON.stringify({corrected,hiddenForReview:after.raport.doDecyzji.ukryteWOne.includes(uid(990001)),marked:after.raport.wylaczone}))
    const query="select public.akcja_km_okna(id,start,'2026-12-22'::date) km from public.akcje where slug='dla-fabianka'"
    const totals=[]
    for(let n=0;n<2;n++){
     s.pg.zapytaj(after.sql)
     totals.push(Number(s.pg.zapytaj(query)[0].km))
    }
    console.log(JSON.stringify({afterDecision:totals,excluded:after.raport.wylaczone,expected:control.licznikKm}))
    assert.deepEqual(totals,[control.licznikKm,control.licznikKm])
    assert.deepEqual(info,control)
   }
  }finally{o.p.zamknij(sid);db.close();o.zamknij()}
 }
}finally{s.zamknij()}
