import test from 'node:test'
import assert from 'node:assert/strict'
import {czytajFit,proponuj,analizujLapy,przypisz,kroki,bilans,miary,limitPliku} from './lapy.mjs'
import {probaFit} from './syntetyczny-fit.mjs'
import {klub} from './klub.mjs'
import {platforma} from './platforma.mjs'
import {dane} from './dane.mjs'
import {join} from 'node:path'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'

const blok=(metry,powtorzenia=1)=>({rodzaj:'Bieg',metry,powtorzenia,tempo:null,przerwa:0})
const plan=[blok(3000),{...blok(1000,6),rodzaj:'Interwał',tempo:205,tempoDo:210,truchtSek:120},blok(2000)]
const lapy=czytajFit(probaFit()),mapa=proponuj(lapy,kroki(plan))
const q={plan:1,nr:0,lapy,mapa,hash:'a'.repeat(64)}
test('FIT • bez GPS, ręczne i automatyczne granice, przerwy poza tempem',()=>{
  assert.deepEqual(mapa,Array.from({length:13},(_,i)=>i+1))
  const w=przypisz(lapy,plan,mapa)
  assert.equal(w[0].typ,'ręczne')
  assert.equal(w[1].typ,'automatyczne')
  assert.equal(w[1].moc,310)
  assert.equal(w[1].kadencja,89)
  assert.equal(w[1].tetno,150)
  assert.equal(miary(czytajFit(probaFit({tetno:false}))[1]).tetno,null)
  assert.deepEqual(bilans(w,plan),{metry:11000,sekundy:2798,tempo:2798/11,ile:8,razem:8,zgodne:8,przerwy:600})
})
test('Brak granic, błędna jednostka, niespójny czas, uszkodzony plik i limit',()=>{
  for(const b of [new Uint8Array(limitPliku+1),probaFit().slice(1),probaFit().fill(6,23,24),new TextEncoder().encode('<gpx><trkseg/></gpx>')])assert.throws(()=>czytajFit(b))
  for(const w of [[],[...lapy,...lapy],[lapy[1].map((x,i)=>i===3?'1km':x)],[[1,100,101,null,null,null,null,null,null]],Array(41).fill(lapy[0])])assert.throws(()=>proponuj(w,kroki(plan)))
  assert.throws(()=>przypisz(lapy,plan,mapa.map(()=>1)))
})
test('Odcinki czasowe bez dystansu, przerwanie, dodatkowy lap i brak pomiaru',()=>{
  const bloki=[{sekundy:180,powtorzenia:5}]
  const krokiCzas=kroki(bloki)
  const w=[1,2].map(n=>[n*200,180000,180000,null,null,null,null,5,0])
  assert.deepEqual(proponuj(w,krokiCzas),[1,2])
  const s=bilans(przypisz(w,bloki,[1,2]),bloki)
  assert.equal(s.tempo,null)
  assert.equal(s.metry,null)
  assert.equal(s.ile,2)
  assert.equal(s.razem,5)
  assert.deepEqual(proponuj(w,kroki(plan)),[0,0])
  const x=structuredClone(lapy)
  x.splice(1,1)
  assert.deepEqual(proponuj(x,kroki(plan)),mapa.filter(i=>i!==2))
  assert.deepEqual(proponuj(lapy,kroki([blok(3000)])),[1,...Array(12).fill(0)])
})
for(const [n,m] of [[10,1000],[6,400],[3,5000],[1,10000]]){
  test(n+' × '+m+' m • szybsze i wolniejsze powtórzenia',()=>{
    const w=Array.from({length:n},(_,i)=>[1+i*4000,3000000,2000000+i*10000,m*100,null,null,null,0,0])
    assert.deepEqual(proponuj(w,kroki([blok(m,n)])),w.map((_,i)=>i+1))
  })
}
test('Jedna historia • dwie sesje, korekta, stara wersja, odmowa i ponowne otwarcie SQLite',()=>{
  const plik=join(mkdtempSync(join(tmpdir(),'one-fit-')),'klub.db')
  const p=platforma(dane)
  const c=p.otworz('demo','bm','trener'),a=p.otworz('b2','bm','zawodnik'),b=p.otworz('b2','bm','zawodnik')
  const z={cel:'b2',data:'2026-03-03',typ:'Interwały',metry:11000,id:null,wersja:0,odcinki:plan}
  let k=klub(plik)
  try{
    const importuj=(x={},s=a)=>k.terminy.importFit(p,s,{...q,...x})
    const widok=()=>k.terminy.pomiary(p,c,{plan:1,cel:'b2'})
    k.terminy.zapisz(p,c,z)
    assert.throws(()=>importuj({},c),{kod:403})
    assert.throws(()=>importuj({cel:'b2'}),{kod:400})
    assert.equal(importuj().powtorzenie,false)
    assert.equal(importuj({},b).powtorzenie,true)
    k.terminy.ocenaBiegu(p,a,{nr:13,wersja:0,plan:1,feel:'good',comment:'Po biegu',dlaTrenera:true})
    assert.equal(widok().serie[0].tempo,1248/6)
    assert.equal(widok().serie[0].wCelu,5)
    assert.equal(widok().plik.hash,undefined)
    assert.ok(widok().historia[0].czas>1e12)
    const odpowiedz={cel:'b2',plan:1,znacznik:widok().znacznik,tekst:'Sprawdzam.'}
    k.terminy.uwagaBiegu(p,c,odpowiedz)
    assert.equal(k.terminy.sygnaly(p,a),1)
    const korekta={mapa:mapa.map(x=>x===2?0:x)}
    assert.throws(()=>importuj(korekta,b),{kod:409})
    importuj({...korekta,nr:13})
    assert.equal(k.terminy.pomiary(p,a,{plan:1}).bilans.ile,7)
    assert.equal(widok().ocena,null)
    assert.throws(()=>k.terminy.uwagaBiegu(p,c,odpowiedz),{kod:403})
    assert.equal(k.terminy.sygnaly(p,a),0)
    const po=k.terminy.pomiary(p,a,{plan:1})
    assert.equal(po.ocena.comment,'Po biegu')
    assert.equal(po.ocena.dlaTrenera,false)
    assert.equal(po.uwagi[0].aktualna,false)
    assert.throws(()=>importuj(),{kod:409})
    const nowa=czytajFit(probaFit({tetno:false}))
    assert.throws(()=>importuj({nr:26,lapy:nowa}),{kod:409})
    importuj({nr:26,lapy:nowa,hash:'b'.repeat(64)})
    assert.throws(()=>importuj({nr:39,lapy:nowa}),{kod:409})
    assert.equal(k.terminy.pomiary(p,a,{plan:1}).historia.length,39)
    k.terminy.ocenaBiegu(p,a,{nr:39,wersja:2,plan:1,feel:'good',comment:'Po biegu',dlaTrenera:true})
    assert.equal(widok().wpisy[1].tetno,null)
    k.terminy.zapisz(p,c,{...z,id:1,wersja:1,data:'2026-03-10'})
    assert.throws(()=>importuj({plan:2}),{kod:409})
    assert.throws(()=>importuj(),{kod:409})
    k.zamknij()
    k=klub(plik)
    assert.equal(widok().bilans.ile,8)
    assert.equal(k.terminy.pomiary(p,a,{plan:1}).historia[1].tetno,150)
    assert.equal(k.terminy.pomiary(p,a,{plan:2}).nr,0)
    p.wykonaj(a,'zgoda',{tak:false})
    assert.throws(widok,{kod:403})
    p.wykonaj(a,'zgoda',{tak:true})
    assert.equal(widok().ocena,null)
    assert.equal(widok().znacznik,null)
  }finally{k.zamknij()}
})

test('Progresja i podbieg • tempo z sum, granica tolerancji, częściowy pomiar',()=>{
  const bloki=[blok(1000),blok(500)]
  const w=[[1,300000,240000,100000,null,null,null,0,0],[301,120000,100000,50000,null,null,null,0,0]]
  assert.equal(bilans(przypisz(w,bloki,[1,2]),bloki).tempo,340/1.5)
  w[1][3]=42500
  assert.deepEqual(proponuj(w,kroki(bloki)),[1,2])
  w[1][3]--
  assert.deepEqual(proponuj(w,kroki(bloki)),[1,0])
  w[1][2]=null
  assert.equal(bilans(przypisz(w,bloki,[1,2]),bloki).tempo,null)
})

test('Nieudostępniony FIT, ponowienie współpracy i prywatna historia korekt',()=>{
  const p=platforma(dane)
  const c=p.otworz('demo','bm','trener'),a=p.otworz('b2','bm','zawodnik')
  const k=klub(join(mkdtempSync(join(tmpdir(),'zgoda-fit-')),'klub.db'))
  const m=k.terminy
  const widok=()=>m.pomiary(p,c,{plan:1,cel:'b2'})
  const udostepnij=(wersja,nr)=>m.ocenaBiegu(p,a,{nr,wersja,plan:1,feel:'good',comment:'Po biegu',dlaTrenera:true})
  try{
    m.zapisz(p,c,{cel:'b2',data:'2026-03-03',typ:'Interwały',metry:11000,id:null,wersja:0,odcinki:plan})
    const brak=widok()
    m.importFit(p,a,q)
    assert.deepEqual(widok(),brak)
    udostepnij(0,13)
    assert.equal(widok().wpisy[1].tetno,150)
    p.wykonaj(a,'zgoda',{tak:false})
    assert.throws(widok,{kod:403})
    p.wykonaj(a,'zgoda',{tak:true})
    assert.deepEqual(widok(),brak)
    udostepnij(1,13)
    m.importFit(p,a,{...q,nr:13,lapy:czytajFit(probaFit({tetno:false})),hash:'f'.repeat(64)})
    assert.deepEqual(widok(),brak)
    udostepnij(3,26)
    assert.equal(widok().historia.length,13)
    assert.equal(widok().historia[1].tetno,null)
    assert.equal(m.pomiary(p,a,{plan:1}).historia[1].tetno,150)
  }finally{k.zamknij()}
})

test('Niepewność dotyczy całej kolejności, a nie samej zgodności dystansu',()=>{
  const tysiac=i=>[1+i*300,210000,210000,100000,null,null,null,5,0]
  const etapy=kroki([blok(1000,3)])
  const x=[0,1,2].map(tysiac)
  assert.deepEqual(analizujLapy(x,etapy).warianty,[[1],[2],[3]])
  assert.deepEqual(analizujLapy(x.slice(1),etapy).warianty,[[1,2],[2,3]])
  const wiecej=analizujLapy([...x,tysiac(3)],etapy)
  assert.deepEqual(wiecej.warianty,[[0,1],[0,1,2],[0,2,3],[0,3]])
  assert.deepEqual(analizujLapy(x,kroki([blok(3000)])).warianty,[[0],[0],[0]])
  assert.deepEqual(analizujLapy(lapy,kroki(plan)).warianty,mapa.map(x=>[x]))
})

test('Raport FIT nie liczy zmiany tętna przez lukę pomiarową ani pominięte powtórzenie',async()=>{
  const {raportFit}=await import('./widok-fit.mjs')
  const wpisy=przypisz(lapy,plan,mapa)
  const seria=wpisy.filter(x=>x.etap===2)
  seria[1].tetno=null
  const r={wpisy:wpisy.filter(x=>x!==seria[3]),plik:{},bilans:bilans(wpisy,plan)}
  const opis=raportFit(null,r,{odcinki:plan},()=>{})
  const tekst=w=>opis.get(w)??''
  for(const i of [0,1,2,4])assert.doesNotMatch(tekst(seria[i]),/Δ tętna/)
  assert.match(tekst(seria[5]),/Δ tętna \+2 ud/)
  assert.match(tekst(seria[5]),/\+2 s\/km/)
  assert.equal(seria.some(x=>'odchylenie' in x||'zmiana' in x),false)
})

test('Raport rozróżnia czas zmierzonych przerw, brakujące przerwy i rozrzut tempa serii',async()=>{
  const {raportFit}=await import('./widok-fit.mjs')
  function raport(wpisy,odcinki=plan){
    const linie=[]
    raportFit(null,{wpisy,plik:{},bilans:bilans(wpisy,odcinki)},{odcinki},(_,tag,tekst)=>linie.push(tekst))
    return linie.join(' ')
  }
  const w=przypisz(lapy,plan,mapa)
  const caly=raport(w)
  assert.match(caly,/Przerwy 600 s · zmierzono 5 z 5/)
  assert.match(caly,/Rozstęp tempa 7 s\/km · 6 z 6/)
  const brak=raport(w.filter((_,i)=>i!==2&&i!==11))
  assert.match(brak,/Przerwy 480 s · zmierzono 4 z 5/)
  assert.match(brak,/Rozstęp tempa 5 s\/km · 5 z 6/)
  assert.match(raport(w.slice(0,2)),/Brak pomiaru przerw · zmierzono 0 z 5/)
  assert.doesNotMatch(raport(w.slice(0,2)),/Rozstęp/)
  assert.doesNotMatch(raport(w.slice(0,1),[plan[0]]),/przerw · zmierzono|Brak pomiaru przerw/)
})

test('FIT lap 17 i 80 • pełne kroki tylko dla potwierdzonych cykli biegowych',async()=>{
  const {opisKadencji}=await import('./widok-fit.mjs')
  const opis=(kadencja,ulamek)=>opisKadencji(miary(czytajFit(probaFit({kadencja,ulamek}))[1]),'bieg','cykle/min')
  assert.equal(opis(74),'74 cykli/min · 148 kroków/min')
  assert.equal(opis(74,64),'74,5 cykli/min · 149 kroków/min')
  assert.equal(opis(0,0),'0 cykli/min · 0 kroków/min')
  assert.equal(opis(255,255),'')
  assert.equal(opisKadencji({kadencja:74},'rower','cykle/min'),'74 obr./min')
  assert.equal(opisKadencji({kadencja:74},null,'cykle/min'),'74 cykli/min')
  assert.equal(opisKadencji({kadencja:148},'bieg','kroki/min'),'148 kroków/min')
  assert.equal(opisKadencji({kadencja:74},'bieg',null),'')
  assert.throws(()=>czytajFit(probaFit({sport:2})))
  assert.throws(()=>czytajFit(probaFit({ulamek:128})))
})
