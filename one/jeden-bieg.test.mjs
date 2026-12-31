// ONE RUN, ONE STORY (31.12.2026): ten sam bieg z zegarem przestawionym o równe godziny. Decyduje zawodnik, a do jego decyzji nic nie liczy się dwa razy:
// ani w dzienniku, ani w statystykach, rekordach, odznakach, akcjach, ani w raportach trenera. Reguły pojedynczej pary pilnuje ten-sam-bieg.test.mjs.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {klub} from './klub.mjs'
import {platforma} from './platforma.mjs'
import {dane,laboratoriumFit} from './dane.mjs'
import {swiat} from './convergence/swiat-zegarka.mjs'
import {swiat as swiatFit} from './convergence/swiat-fit.mjs'
import {zatwierdzenie} from './convergence/fit-probny.mjs'
const H=3600000,wPolsce=t=>new Date(t).toLocaleTimeString('pl-PL',{timeZone:'Europe/Warsaw',hour:'2-digit',minute:'2-digit'})
// Obie chwile jesienią zegar pokazuje jako 02:10. Wiosną godzina 02:30 nie istnieje, więc obok 01:30 stoi 03:30.
const JESIEN=Date.parse('2026-10-25T00:10:00Z'),WIOSNA=Date.parse('2026-03-29T00:30:00Z'),ZWYKLY=Date.parse('2026-06-10T05:00:00Z')

test('jesień i wiosna: chwile z prób naprawdę leżą na zmianie czasu',()=>{
  assert.deepEqual([JESIEN,JESIEN+H].map(wPolsce),['02:10','02:10'])
  assert.deepEqual([WIOSNA,WIOSNA+H].map(wPolsce),['01:30','03:30'])
})

test('każda para dróg importu, na zmianie czasu i poza nią: drugi zapis czeka na odpowiedź, a w dzienniku jest jeden bieg',async t=>{
  const segment=(utc,metry,czas)=>[(utc-Date.UTC(1989,11,31))/1000,czas*1000,null,metry*100,null,null,null,null,null]
  const DROGI={
    telefon:(x,utc,id)=>x.k.importy.telefon(x.p,x.a,{id,utc,strefa:'Europe/Warsaw',metry:12000,czas:3600,ruch:3600}),
    plik:(x,utc)=>x.k.importy.gpx(x.p,x.a,{lapy:[segment(utc,12000,3600)],wersja:x.p.wykonaj(x.a,'porownaj').wersja,potwierdzam:true}),
    zegarek:(x,utc,id)=>x.k.importy.zrodlo(x.p,x.a,'intervals',[{id,utc,strefa:'Europe/Warsaw',metry:12000,czas:3600,ruch:3600,zrodlo:'sprzet'}])[0]}
  for(const [pora,utc,skok] of [['jesień',JESIEN,1],['wiosna',WIOSNA,1],['zła strefa o dwie godziny',ZWYKLY,2],['zła strefa o trzy godziny wstecz',ZWYKLY,-3]])
    for(const a of Object.keys(DROGI))for(const b of Object.keys(DROGI))if(a!=='telefon'||b!=='telefon'){
      const k=klub(join(mkdtempSync(join(tmpdir(),'jeden-')),'klub.db'),laboratoriumFit),p=platforma(dane,Date.now,null,null,k.korekty,k.wyniki,k.importy.odczyt),x={k,p,a:p.otworz('b2','bm','zawodnik')}
      try{
        DROGI[a](x,utc,'pierwszy')
        let kolizje
        try{const w=DROGI[b](x,utc+skok*H,'drugi');assert.equal(w?.stan,'kolizja',pora+' '+a+' → '+b);kolizje=w.kolizje}catch(e){if(e.kod!==409)throw e;kolizje=e.kolizje}
        assert.deepEqual([kolizje.length,kolizje[0].zegar],[1,Math.abs(skok)],pora+' '+a+' → '+b+': pytanie mówi, o ile godzin różni się start')
        assert.deepEqual(p.wykonaj(x.a,'porownaj').wpisy.map(w=>w.metry),[12000],pora+' '+a+' → '+b)
      }finally{k.zamknij()}
    }
})

test('dwa pliki FIT do planu na 02:10: jeden bieg do decyzji, a decyzja powtórzona pięć razy niczego nie zmienia',async t=>{
  for(const [wybor,ile] of [['duplikat',1],['osobny',2]])await t.test(wybor,async t=>{
    const x=await swiatFit(t,{teraz:JESIEN+24*H,srodowisko:{beta:'Zamknięta Beta'}}),a=await x.wejdz('ania'),metry=async()=>(await x.s.ok('treningi',{},a)).wpisy.map(w=>w.metry)
    const w1=await x.bieg('ania',a,JESIEN,{wersja:0,plan:1})
    assert.equal((await x.s.post('heritage',zatwierdzenie(w1,'fit0'),a)).s,200)
    const w2=await x.bieg('ania',a,JESIEN+H,{wersja:1,plan:2}),[jeden]=await metry()
    assert.equal((await x.s.post('heritage',zatwierdzenie(w2,'fit1'),a)).s,409)
    assert.deepEqual(await metry(),[jeden])
    const {typ,...ref}=zatwierdzenie(w2,'decyzja'),q={...ref,wybor,dostawca:'fit',wpis:(await x.s.ok('treningi',{},a)).wpisy[0].id,dziennik:1},r=await x.s.ok('rozstrzygnijFit',q,a)
    for(let i=0;i<5;i++)assert.deepEqual(await x.s.ok('rozstrzygnijFit',q,a),r)
    assert.equal((await metry()).length,ile)
  })
})

test('nierozstrzygnięty bieg nie zmienia niczego poza pytaniem: statystyki, rekordy, odznaki, społeczność i oczy trenera, także po restarcie',async t=>{
  t.mock.timers.enable({apis:['Date'],now:JESIEN+30*H})
  const x=await swiat(t),{icu,s}=x
  await x.zgoda()
  const ola=()=>x.wejdz('ola'),tom=()=>x.wejdz('tom','trener')
  icu.dodaj('i7',new Date(JESIEN).toISOString(),12000,3600)
  await x.polacz(await ola(),'i7')
  // Wszystko, co z tego biegu liczy ktokolwiek. Numer dziennika i godziny odczytu nie są wynikiem.
  const bezZmiennych=v=>JSON.stringify(v,(k,w)=>['rewizja','odczytano','teraz','kiedy','sesja'].includes(k)?undefined:w)
  const widok=async()=>{
    const o=await ola(),tr=await tom(),w={}
    for(const typ of ['porownaj','analiza','profilSportowy','treningi','medale','mojeStarty'])w[typ]=bezZmiennych((await s.ok(typ,{},o)))
    w.sport=bezZmiennych(await s.her(o,{typ:'sport'}));w.akcje=bezZmiennych(await s.her(o,{typ:'akcje'}))
    for(const [typ,q] of [['treningi',{cel:'ola'}],['analiza',{cel:'ola'}],['panelTrenera',{}],['porannyBrief',{}],['zestawienieZespolu',{od:'2026-10-19',do:'2026-10-25'}]])w['trener '+typ]=bezZmiennych(await s.ok(typ,q,tr))
    return w
  }
  const rozne=(a,b)=>Object.keys(a).filter(k=>a[k]!==b[k])
  await widok()
  const przed=await widok()
  assert.match(przed.porownaj,/12000/)
  assert.match(przed['trener treningi'],/12000/,'kontrola: trener widzi ten bieg')
  const drugi=icu.dodaj('i7',new Date(JESIEN+H).toISOString(),12000,3600),st=await x.pobierz(await ola())
  assert.deepEqual(st.czekaja.map(w=>[w.id,w.kolizje.map(k=>k.zegar)]),[[drugi,[1]]])
  // „treningi” zawodnika mówią, że coś czeka na jego decyzję. Trener tego nie widzi, bo to nie jest trening.
  assert.deepEqual(rozne(przed,await widok()),['treningi'])
  await x.restart()
  assert.deepEqual(rozne(przed,await widok()),['treningi'],'po restarcie tak samo')
  assert.equal((await x.pobierz(await ola())).czekaja.length,1,'ponowne pobranie nie dokłada drugiego pytania')
  const z=await x.zeg(await ola(),{typ:'stan'})
  await x.zeg(await ola(),{typ:'rozstrzygnij',id:drugi,wybor:'osobny',dziennik:z.dziennik})
  const po=rozne(przed,await widok())
  for(const k of ['porownaj','analiza','sport','trener treningi'])assert.ok(po.includes(k),'kontrola: po odpowiedzi „osobny” zmienia się '+k)
  assert.equal((await x.dziennik(await ola())).wpisy.length,2)
  assert.equal((await x.pobierz(await ola())).czekaja.length,0,'o tę parę nikt już nie pyta')
})

test('telefon kończy pierwszy, zegarek synchronizuje później, a na końcu plik FIT: trzy pomiary jednego biegu to jeden wpis, a drugi bieg tego dnia wchodzi osobno',t=>{
  const segment=(utc,metry,czas)=>[(utc-Date.UTC(1989,11,31))/1000,czas*1000,null,metry*100,null,null,null,null,null]
  for(const wybor of ['ten sam','nowy pomiar z pliku']){
    const k=klub(join(mkdtempSync(join(tmpdir(),'trzy-')),'klub.db'),laboratoriumFit),p=platforma(dane,Date.now,null,null,k.korekty,k.wyniki,k.importy.odczyt),a=p.otworz('b2','bm','zawodnik'),stan=()=>p.wykonaj(a,'porownaj'),metry=()=>stan().wpisy.map(w=>w.metry).sort((x,y)=>x-y)
    try{
      k.importy.telefon(p,a,{id:'spacer',utc:ZWYKLY,strefa:'Europe/Warsaw',metry:10000,czas:3300,ruch:3290})
      const [z]=k.importy.zrodlo(p,a,'intervals',[{id:'i1',utc:ZWYKLY+20000,strefa:'Europe/Warsaw',metry:10120,czas:3340,ruch:3300,zrodlo:'sprzet'}])
      // Zegarek i telefon ruszyły razem i zmierzyły to samo: One rozpoznaje albo pyta, ale drugiego biegu nie dopisuje.
      assert.ok(['kolizja','duplikat'].includes(z.stan),z.stan);assert.deepEqual(metry(),[10000])
      const plik=o=>k.importy.gpx(p,a,{lapy:[segment(ZWYKLY+20000,10120,3340)],wersja:stan().wersja,potwierdzam:true,...o},'fit')
      assert.throws(()=>plik({}),e=>e.kod===409&&e.kolizje.length===1&&e.kolizje[0].dostawca==='telefon')
      assert.deepEqual(metry(),[10000])
      if(wybor!=='ten sam'){plik({zamiast:true});assert.deepEqual(metry(),[10120],'nowy pomiar w tym samym wpisie')}
      // Prawdziwy drugi bieg wieczorem: bez pytania.
      k.importy.telefon(p,a,{id:'wieczor',utc:ZWYKLY+12*H,strefa:'Europe/Warsaw',metry:5000,czas:1700,ruch:1700})
      assert.equal(metry().length,2)
    }finally{k.zamknij()}
  }
})
