import {WEKTORY} from './native-run/kontrakt/wektory.mjs'
import {licz} from './native-run/wzorzec/silnik.mjs'
import {odczytaj,wiersz} from './native-run/kontrakt/zdarzenia.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
for(const code of ['N06','N07'])test('plik '+code,async t=>{
 const x=await swiat(t,{laczenie:false}),{s}=x
 const source=WEKTORY.find(w=>w.nazwa.startsWith(code)).zdarzenia
 const events=odczytaj(source.map(wiersz).join('')).zdarzenia
 assert.deepEqual(events,source)
 const result=licz(events),start=events[0],state={...result.stan,sesja:start.sesja,szczegoly:result.szczegoly},sec=ms=>Math.round(ms/1000)
 const trening={sesja:state.sesja,utc:start.utc,strefa:'Europe/Warsaw',rodzaj:start.rodzaj,metry:Math.round(state.metryZmierzone)+Math.round(state.metrySzacowane),szacowaneM:Math.round(state.metrySzacowane),czas:sec(state.czasCalkowityMs),aktywny:sec(state.czasAktywnyMs),ruch:sec(state.czasRuchuMs)||null,przerw:state.przerwy.length,przerwyS:sec(state.przerwy.reduce((s,p)=>s+p.ms,0)),jakosc:state.szczegoly?.jakosc?.ocena??'brak',aplikacja:start.aplikacja}
 const path=process.env.d+'/'+code+'.json'
 writeFileSync(path,JSON.stringify({v:1,typ:'biegamy-podsumowanie',trening}))
 const upload=u=>x.one(u,{typ:'plik',tekst:readFileSync(path,'utf8')})
 const u=await x.wejdz('ola')
 await upload(u)
 const b=await x.wejdz('ola')
 for(let i=0;i<4;i++)assert.equal((await upload(b)).powtorzenie,true)
 const w=await x.dziennik(b)
 assert.deepEqual(w.wpisy.map(e=>[e.id,e.metry,e.czas]),[[trening.sesja,trening.metry,trening.czas]])
 await s.ok('koryguj',{operacja:'dystans',id:trening.sesja,dostawca:'telefon',wersja:w.wersja,metry:1807},b)
 await upload(u)
 await s.stop()
 const copy=process.env.d+'/restore-'+randomUUID()
 cpSync(s.katalog,copy,{recursive:true})
 const r=srodowisko(t,{docelowy:true,katalogProby:copy,swiadekProby:copy+'/swiadek-one',telefonBiegu:{laczenie:false,zegar:Date.now}})
 await r.start()
 const fresh=(await r.toz(await r.zetonDla('sub-ola'),{typ:'wejdz',org:'studio',rola:'zawodnik'})).sesja
 const ack=await r.ok('telefonBiegu',{typ:'plik',tekst:readFileSync(path,'utf8')},fresh)
 const j=await r.ok('porownaj',{},fresh)
 console.log('FILE',JSON.stringify({code,trening,ack,meters:j.wpisy.map(e=>e.metry),version:j.wersja}))
 assert.deepEqual(j.wpisy.map(e=>e.metry),[1807]);assert.equal(j.wersja,2)
})
