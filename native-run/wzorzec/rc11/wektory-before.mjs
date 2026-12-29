// Wektory na zamrożonym szkicu 9c5cd422: dziennik v1 ze standardowego wejścia, zdarzenia przełożone na format szkicu.
// Użycie: node native-run/kontrakt/sprawdz.mjs node native-run/wzorzec/rc11/wektory-before.mjs <katalog repo na 9c5cd422>
// Szkic nie zna kontraktu v1, więc pól, których nie liczy, w odpowiedzi nie ma.
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const {nowy,krok,odczyt}=await import(pathToFileURL(process.argv[2]+'/one/nr01/silnik.mjs'))
const zd=readFileSync(0,'utf8').split('\n').filter(Boolean).map(w=>JSON.parse(w.slice(9)))
let s=nowy()
const TYP={start:'start',polozenie:'probka',takt:'tik',pauza:'pauza',wznow:'wznow',okrazenie:'okrazenie',zakoncz:'stop'}
for(const e of zd)if(TYP[e.typ])s=krok(s,{nr:e.nr,typ:TYP[e.typ],mono:e.t,utc:e.utc,lat:e.lat,lon:e.lon,dokladnosc:e.dokl}).stan
const o=odczyt(s)
console.log(JSON.stringify({stan:{stan:({trwa:'trwa',pauza:'pauza',koniec:'zakonczona'})[o.faza],czasCalkowityMs:o.czas.uplynelo,czasAktywnyMs:o.czas.calkowity,czasRuchuMs:o.czas.ruch,metryZmierzone:o.metry,metrySzacowane:0,
  tempoSrednie:o.tempo.calkowite,tempoChwilowe:o.tempo.wygladzone,kilometry:o.kilometry.map(k=>({czasAktywnyMs:k.odcinekCzas})),okrazenia:o.okrazenia.map(k=>({czasAktywnyMs:k.czas,metry:k.m}))},komunikaty:[]}))
