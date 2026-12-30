import {now} from './team.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const load=f=>import(pathToFileURL(process.env.NR+'/native-run/'+f+'.mjs'))
const {licz}=await load('wzorzec/silnik'),{przygotuj}=await load('wzorzec/scenariusze'),{odczytaj,wiersz}=await load('kontrakt/zdarzenia')
const part=Number(process.argv[2]),rows=[]
for(let i=part;i<500;i+=4){
 const j=i%50,kind=j<5?'watchFirst':j<10?'phoneFirst':j<15?'battery':j<20?'dnf':j<25?'late':j<30?'shortGPS':j<40?'tunnel':'clean'
 const tempo=265+i%91,metry=kind==='battery'?35000:kind==='dnf'?23000:42195
 const op={ziarno:i+1,cisza:kind==='tunnel'?[{od:3000,do:3120}]:kind==='shortGPS'?[{od:3000,do:3660}]:[]}
 const {zd}=przygotuj({dane:{odc:[{metry,tempo}],op}})
 let events=zd
 if(kind==='battery'){
   const log=zd.slice(0,-1).map(wiersz).join('')+wiersz(zd.at(-1)).slice(0,8)
   const rec=odczytaj(log)
   assert.equal(rec.zdarzenia.length,zd.length-1)
   events=[...rec.zdarzenia,zd.at(-1)]
 }
 const w=licz(events),s=w.stan
 const t={sesja:'00000000-0000-4000-8000-'+String(i+1).padStart(12,'0'),utc:now,strefa:'Europe/Warsaw',rodzaj:'Bieg',metry:Math.round(s.metryZmierzone+s.metrySzacowane),szacowaneM:Math.round(s.metrySzacowane),czas:Math.round(s.czasCalkowityMs/1000),aktywny:Math.round(s.czasAktywnyMs/1000),ruch:Math.round(s.czasRuchuMs/1000),przerw:0,przerwyS:0,jakosc:w.szczegoly.jakosc.ocena,aplikacja:'RC27'}
 rows.push({i,kind,metry,tempo,t,lost:w.komunikaty.includes('brak-sygnalu'),back:w.komunikaty.includes('sygnal-wrocil'),events:events.length})
 if(rows.length%25===1)console.log(i,t.metry,t.jakosc)
}
writeFileSync('gps'+part+'.json',JSON.stringify(rows))
