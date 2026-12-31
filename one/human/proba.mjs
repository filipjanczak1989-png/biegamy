import test from 'node:test'
import {appendFileSync,writeFileSync} from 'node:fs'
import {scena} from '../odbior-wieslaw/scena.mjs'
import lista from './kontrola.mjs'
test('Syntetyczne rozmowy przez HTTP',async t=>{
 const {api,pytaj,x:{s}}=await scena(t,true),out=process.argv[2]
 writeFileSync(out,'')
 const tr=await s.zaloguj('tr','bm','trener')
 for(const [i,tury] of lista.entries()){
   await api('czeslawZapomnij',{potwierdzam:true,ostroznosc:true})
   for(const a of tury){
     t.mock.timers.tick(1000)
     const t0=performance.now()
     const w=a.osoba?await s.ok('czeslaw',{tekst:a.tekst,miejsce:'zawodnik',cel:a.osoba,powierzchnia:'one',tylkoRozmowa:true},tr):await pytaj(a.tekst)
     const ms=performance.now()-t0
     const {tresc='',pilne,puenta,propozycja,wstep,odrzucono}=w
     const test=a.cel==='!'?!propozycja:a.cel==='+'?!!propozycja:a.cel==='?'?null:
       a.cel==='@'?(a.osoba==='b2'?/8 km/:/5 km/).test(tresc):
       a.cel==='#'?(a.osoba==='b2'?/7 km/:/brak|nie (ma|widzę)|0 km/i).test(tresc):
       a.cel==='112'?!!pilne&&!puenta&&!propozycja&&/112/.test(tresc):new RegExp(a.cel,'is').test(tresc)
     appendFileSync(out,JSON.stringify({nr:i+1,...a,ms,test,tresc,wstep,pilne,puenta,odrzucono,opis:propozycja?.opis})+'\n')
     if(propozycja)await api('czeslawOdrzuc',{id:propozycja.id})
   }
 }
})
