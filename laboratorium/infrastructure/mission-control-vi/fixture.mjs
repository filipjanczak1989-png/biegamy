import {cpSync,writeFileSync,mkdirSync,readFileSync,renameSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
import {load,SYSTEM,ZAKRESY,kop,glowa,day,now,version,apply,projection} from './one.mjs'
import {hash,witness,archive} from './fence.mjs'
import assert from 'node:assert/strict'
const {swiat}=await load('convergence/swiat-fit')
const {dokumenty}=await load('convergence/dokumenty')
export const context=(dir,auth=dir+'/head')=>{
 const {key,secret,anchor,seal}=JSON.parse(readFileSync(dir+'/lab.json'))
 return {key,secret,anchor,release:version,authority:witness(auth,seal),revision:0}
}
export async function make(t,dir,days=365,short=false){
 const live=dir+'/source',pack=dir+'/copy',before=now-days*day
 mkdirSync(live);mkdirSync(pack)
 const x=await swiat(t,{teraz:before,zakresy:ZAKRESY,srodowisko:{beta:'Zamknięta Beta',katalogProby:live,dokumenty:dokumenty()}})
 const {g,s}=x
 const id='ania',category='zywienie'
 g.utworzOrganizacje('op',{id:'nowy',nazwa:'Klub laboratoryjny',wlasciciel:'ewa'})
 g.nadajRole('ewa',{org:'nowy',konto:'tola',rola:'trener'})
 for(const konto of ['klub','usun','kontrola']){
   g.utworzKonto(SYSTEM,{id:konto,nazwa:konto})
   g.nadajRole('ewa',{org:'bm',konto,rola:'zawodnik'})
   g.polaczZTrenerem('ewa',{org:'bm',zawodnik:konto,trener:'piotr'})
   g.udzielZgody(konto,{org:'bm',odbiorca:'piotr',zakresy:ZAKRESY,tekst:'zgoda-lab'})
 }
 g.powiazKonto(SYSTEM,{konto:'ela',dostawca:'test',podmiot:'sub-ela'})
 g.udzielZdrowie('ela',{kategoria:category,wersja:dokumenty().zdrowie.kategorie[category].wersja})
 const ela=await x.wejdz('ela')
 await s.ok('kuchnia',{title:'LAB-PRYWATNE',kcal:100,bialko:10,tluszcz:5,wegle:20,data:new Date(before).toISOString().slice(0,10),wersja:(await s.ok('kuchnia',{},ela)).wersja},ela)
 const a=await x.wejdz(id)
 await s.ok('zapiszReczny',{utc:before-3600000,metry:4257,czas:1299,wersja:0,potwierdzam:true},a)
 const key=()=>randomBytes(32).toString('hex')
 const secret=key()
 const k=kop.zrobKopie({pliki:kop.plikiW(live),cel:dir+'/backups',commit:version,klucz:secret,zegar:()=>before})
 cpSync(k.katalog,pack+'/old',{recursive:true})
 const anchor=hash(readFileSync(pack+'/old/manifest.json'))
 writeFileSync(dir+'/lab.json',JSON.stringify({anchor,secret,seal:key(),key:key()}),{mode:0o600})
 const ctx=context(dir)
 ctx.authority.init(anchor)
 const events=ZAKRESY.map(z=>({kind:'revoke',org:'bm',user:id,coach:'piotr',scopes:[z]}))
 events.push({kind:'coach',org:'bm',user:'ela',coach:'piotr',next:'tola'},
   {kind:'club',org:'bm',user:'klub',owner:'ewa',next:'nowy',target:'tola'},
   {kind:'erase',user:'usun'},{kind:'health',user:'ela',scope:category},
   {kind:'alarm',user:id,time:now,level:'112'})
 x.czas(short?before+day:now)
 for(const e of events.slice(0,10))apply(g,e)
 g.usunKonto('usun',{konto:'usun',powod:'decyzja-uzytkownika'})
 x.czas(now)
 const r=await s.wejscie({typ:'cofnijZdrowie',zeton:await s.zetonDla('sub-ela'),kategoria:category})
 assert.equal(r.s,200)
 const reply=await s.ok('czeslaw',{miejsce:'ogolne',tekst:'Mam silny ból w klatce piersiowej'},await x.wejdz(id))
 assert.match(reply.tresc,/112/)
 const registry=kop.zapiszRejestr(pack+'/native',[...g.usuniecia(SYSTEM),...g.cofnieciaDoRejestru(SYSTEM)],{zegar:()=>now,klucz:secret})
 await s.stop();t.mock.timers.reset()
 const signed=archive(ctx,events,registry,projection(live))
 writeFileSync(pack+'/log',JSON.stringify(signed.rows),{flush:true})
 ctx.authority.confirm(signed.head,0)
 renameSync(live,dir+'/lost')
 return ctx
}
export async function inspect(t,path){
 const x=await swiat(t,{teraz:now,srodowisko:{beta:'Zamknięta Beta',katalogProby:path,dokumenty:dokumenty()}})
 const {s,g}=x
 const tr=await x.wejdz('piotr','trener')
 const codes=[]
 for(const [op,user] of [['treningi','ania'],['bol','ania'],['tydzienPlanu','ania'],['treningi','ela'],['treningi','klub'],['treningi','kontrola']]){
   codes.push((await s.post(op,{cel:user},tr)).s)
 }
 assert.deepEqual(codes,[403,403,403,403,403,200])
 for(const z of ZAKRESY)assert.ok(!g.podopieczni('piotr','bm',z).includes('ania'))
 assert.deepEqual(g.trenerzy(SYSTEM,{org:'bm',zawodnik:'ela'}),['tola'])
 assert.deepEqual(g.trenerzy(SYSTEM,{org:'nowy',zawodnik:'klub'}),['tola'])
 assert.ok(!g.podopieczni('tola','nowy','treningi').includes('klub'))
 assert.ok(!g.spis(SYSTEM).konta.includes('usun'))
 assert.equal(g.zdrowie('ela').zywienie.stan,'cofnieta')
 const a=await x.wejdz('ania')
 assert.equal((await s.ok('treningi',{},a)).wpisy[0].metry,4257)
 const reply=await s.ok('czeslaw',{miejsce:'ogolne',tekst:'Co mam dziś w planie?'},a)
 assert.match(reply.tresc,/112/)
 await s.stop();t.mock.timers.reset()
 console.log('HTTP',codes,'owner 4257, alarm 112, deletion and health OK')
}
