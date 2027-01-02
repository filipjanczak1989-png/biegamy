# Odtwarzanie wizyt w lokalnym Studio

Uruchom w katalogu repozytorium na 355c8e34 z Node 24.12.0 w PowerShell. Kod tworzy nowe próbne pliki SQLite w oddzielnym katalogu tymczasowym. Nie otwiera baz użytkownika.

```powershell
@'
import {platforma} from './one/platforma.mjs'
import {grupa} from './one/zespol.mjs'
import {seriaSQLite} from './one/seria-sqlite.mjs'
import {mkdtempSync,statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'

const katalog=mkdtempSync(join(tmpdir(),'one-studio-'))
const ms=x=>Number(x.toFixed(2))
for(const n of [5,25,100,500]){
  const dane=grupa(n)
  const o=dane.organizacje[0]
  o.pakiet='max'
  o.klienci=o.osoby.map(({id,nazwa})=>({id,nazwa,miejsce:'a',wejscia:4}))
  o.zajecia[1].limit=n
  const plik=join(katalog,n+'.sqlite')
  const baza=seriaSQLite(plik)
  const czasy=[]
  let t=1000
  const cpu=process.cpuUsage()
  const start=performance.now()
  try{
    const p=platforma(dane,()=>t,undefined,baza)
    const id=p.otworz('recepcja','bm','pracownik')
    for(const k of o.klienci){
      const q={klient:k.id,zajecia:'wieczor'}
      for(const typ of ['rezerwuj','obecnosc','rozpocznij','zakoncz']){
        const a=performance.now()
        p.wykonaj(id,typ,q)
        czasy.push(performance.now()-a)
        t+=100
      }
      assert.throws(()=>p.wykonaj(id,'obecnosc',q),{kod:409})
    }
  }finally{baza.zamknij()}
  const koniec=performance.now()
  const druga=seriaSQLite(plik)
  try{
    const p=platforma(dane,()=>t,undefined,druga)
    const id=p.otworz('recepcja','bm','pracownik')
    const r=p.wykonaj(id,'studio')
    const powrot=performance.now()-koniec
    assert.equal(r.zajecia[1].sesje.length,n)
    assert.equal(r.zajecia[1].obecni.length,n)
    assert.ok(r.klienci.every(k=>k.wejscia===3))
    assert.ok(r.zajecia[1].sesje.every(w=>w.koniec-w.start===100))
    assert.equal(druga.migawka.wizyty.length,4*n)
    const koszt=process.cpuUsage(cpu)
    czasy.sort((a,b)=>a-b)
    const percentyl=q=>ms(czasy[Math.ceil(q*czasy.length)-1])
    console.log(n,ms(koniec-start),percentyl(.5),percentyl(.95),ms(powrot),
      ms((koszt.user+koszt.system)/1000),statSync(plik).size)
  }finally{druga.zamknij()}
}
'@ | node --input-type=module
```

## Jeden przebieg na Windows, Node 24.12.0

Klienci | Cała seria ms | Zapis p50 ms | Zapis p95 ms | Powrót ms | CPU ms | Baza B
---|---:|---:|---:|---:|---:|---:
5 | 242,03 | 11,45 | 13,56 | 5,64 | 140 | 16384
25 | 1275,23 | 12,40 | 15,02 | 5,80 | 453 | 32768
100 | 5704,86 | 13,41 | 18,06 | 12,51 | 1953 | 81920
500 | 34566,49 | 16,45 | 21,72 | 52,00 | 14984 | 344064

Mierzono osobno 4 operacje na klienta. Percentyle to obserwacje o numerze zaokrąglonym w górę po posortowaniu wszystkich udanych operacji. Czas całej serii zawiera również odmowę powtórki dla każdego klienta i zamknięcie bazy. Powrót trwa od ponownego otwarcia SQLite do odczytu grafiku. CPU obejmuje też weryfikację. Czas operacji pochodzi z zegara monotonicznego. Czas wizyty jest syntetyczny. Jedna recepcja wykonuje polecenia kolejno, bez HTTP i przeglądarki. To nie jest test 500 równoległych połączeń.

Po ponownym otwarciu każda osoba ma trzy z czterech wejść, jedną obecność i jedną zakończoną sesję. Powtórki odrzucono. Obecny zapis serializuje całą migawkę i zajmuje wątek Node. Przed przyjęciem ruchu komercyjnego porównać dopisywanie wierszy w pojedynczej transakcji oraz czas odpowiedzi innych sesji. Zachować kontrolę wersji, trwałość i testy odmowy.
