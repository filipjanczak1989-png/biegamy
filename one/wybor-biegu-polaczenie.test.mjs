import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash,randomBytes} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {srodowisko} from './convergence/srodowisko.mjs'
import {intervalsProbny} from './convergence/intervals-probny.mjs'
import {UJAWNIENIE} from './convergence/intervals.mjs'
import {swiat} from './convergence/swiat-fit.mjs'
import {okrazenia,plik,zatwierdzenie} from './convergence/fit-probny.mjs'
import {treningiZOne} from './migracja/biegi.mjs'

// Wybór biegu dla jednostki planu (Astra, 2792ae53) w połączeniu z Heritage i zegarkiem. Przypisanie mówi o planie, a nie o pomiarze:
// nie może zatrzymać kilometrów w społeczności ani poprawek ze źródła, także gdy zmieni się zgoda albo trener.
const data='2026-12-14',ZGODA={org:'bm',odbiorca:'piotr',zakresy:['plan']}
const wybierz=(s,w,plan,id)=>s.post('koryguj',{operacja:'przypisz',dostawca:w.dostawca,id:w.id,wersja:w.wersja,plan,stan:w.stan},id).then(r=>r.s)
const historia=(s,id)=>s.ok('historiaSerii',{},id)
async function dwaBiegi(x){
  const s=x.s,tr=await x.wejdz('piotr','trener'),a=await x.wejdz('ania')
  for(const [i,opis] of ['Rano','Wieczór'].entries())await s.ok('zlecBieg',{cel:'ania',id:null,wersja:i,data,metry:5000,typ:'Spokojny bieg',opis},tr)
  for(const [i,g] of ['08','16'].entries())await s.ok('zapiszReczny',{utc:Date.parse(data+'T'+g+':00Z'),metry:5000,czas:1500,wersja:i,potwierdzam:true},a)
  return a
}
const sport=async(x,id)=>{const r=await x.s.post('heritage',{typ:'sport'},id);return r.s===200?[r.j.biegi.map(w=>w.metry),r.j.historia.map(b=>[b.id,b.stan])]:r.s}

test('kilometry i odznaki w społeczności nie zależą od przypisania, zgody na plan ani zmiany trenera',async t=>{
  const x=await swiat(t),s=x.s
  try{
    let a=await dwaBiegi(x)
    const przed=await sport(x,a)
    assert.deepEqual(przed[0],[5000,5000])
    assert.equal(await wybierz(s,(await historia(s,a)).wybory[0],2,a),200)
    assert.deepEqual(await sport(x,a),przed,'po przypisaniu')
    x.g.cofnijZgody('ania',ZGODA)
    a=await x.wejdz('ania')
    assert.deepEqual(await sport(x,a),przed,'po cofnięciu zgody na plan')
    x.g.udzielZgody('ania',{...ZGODA,tekst:'proba-zgody'})
    a=await x.wejdz('ania')
    assert.deepEqual(await sport(x,a),przed,'po ponowieniu zgody')
    assert.deepEqual((await historia(s,a)).realizacja.map(r=>r.wykonanie),[null,null],'nowy okres zgody zaczyna od nowego wyboru')
    x.g.zmienTrenera('ewa',{org:'bm',zawodnik:'ania',z:'piotr',na:'tola'})
    a=await x.wejdz('ania')
    assert.deepEqual(await sport(x,a),przed,'po zmianie trenera')
    await x.restart()
    a=await x.wejdz('ania')
    assert.deepEqual(await sport(x,a),przed,'po restarcie')
  }finally{await s.stop()}
})

test('baza z wydania 2792ae53, w którym podpis obejmował przypisanie, otwiera się bez utraty odznak',async t=>{
  const x=await swiat(t),s=x.s,hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
  try{
    let a=await dwaBiegi(x)
    const przed=await sport(x,a)
    assert.equal(await wybierz(s,(await historia(s,a)).wybory[0],2,a),200)
    await sport(x,a)
    const m=await s.ok('porownaj',{},a),db=new DatabaseSync(s.pliki.heritage)
    try{
      assert.equal(db.prepare('UPDATE heritage_stan SET h=? WHERE konto=?').run(hash([m.wpisy,m.historia]),'ania').changes,1)
      for(const w of m.historia)assert.equal(db.prepare('UPDATE heritage_import SET podpis=? WHERE konto=? AND para=?').run(hash([w.zrodlo,w.wersje[0].dzien??w.dzien,w.wersje]),'ania',JSON.stringify([w.dostawca,w.id])).changes,1)
      const podpisy=()=>db.prepare('SELECT podpis FROM heritage_import ORDER BY nr').all().map(w=>w.podpis),stare=podpisy()
      // Najgorszy przypadek: zgoda cofnięta, zanim nowe wydanie pierwszy raz odczytało dziennik.
      x.g.cofnijZgody('ania',ZGODA)
      a=await x.wejdz('ania')
      assert.deepEqual(await sport(x,a),przed)
      assert.notDeepEqual(podpisy(),stare,'nowy podpis jest już bez planu')
      assert.deepEqual(await sport(x,a),przed)
      // Podmieniony pomiar nadal jest odmową, z dawnym podpisem i z nowym.
      db.prepare('UPDATE heritage_import SET podpis=? WHERE nr=1').run(hash('podmieniony'))
      assert.equal(await sport(x,a),400)
    }finally{db.close()}
  }finally{await s.stop()}
})

for(const odwrotnie of [false,true])test('przywrócony bieg nie odbiera jednostki planu, którą zawodnik oddał w międzyczasie innemu biegowi, '+(odwrotnie?'późniejszy':'wcześniejszy')+' w dzienniku',async t=>{
  const x=await swiat(t),s=x.s
  try{
    const a=await dwaBiegi(x),ids=(await historia(s,a)).wybory.map(w=>w.id),[stary,nowy]=odwrotnie?ids.toReversed():ids
    const wybor=async(id,plan)=>wybierz(s,(await historia(s,a)).wybory.find(w=>w.id===id),plan,a)
    const popraw=async(id,operacja)=>s.ok('koryguj',{operacja,dostawca:'reczny',id,wersja:(await x.dziennik(a)).wersja},a)
    const wykonania=async()=>(await historia(s,a)).realizacja.map(r=>r.wykonanie?.id)
    assert.equal(await wybor(stary,2),200)
    await popraw(stary,'wycofaj')
    assert.equal(await wybor(nowy,2),200)
    await popraw(stary,'przywroc')
    assert.deepEqual(await wykonania(),[undefined,nowy],'późniejsza decyzja wygrywa')
    assert.equal(await wybor(stary,1),200,'przywrócony bieg można przypisać do wolnej jednostki')
    // Wolna jednostka wraca razem z biegiem.
    await popraw(stary,'wycofaj')
    await popraw(stary,'przywroc')
    assert.deepEqual(await wykonania(),[stary,nowy])
  }finally{await s.stop()}
})

test('poprawka ze źródła dochodzi także po przypisaniu biegu do planu, a przypisanie zostaje',async t=>{
  const icu=intervalsProbny()
  await icu.start()
  t.after(()=>icu.zamknij())
  const s=srodowisko(t,{docelowy:true,zegarek:{ustawienia:{klient:icu.klient,sekret:icu.sekret,sekretWebhooka:'sekret-powiadomien',powrot:'http://127.0.0.1:1/zegarek',klucz:randomBytes(32),adresy:icu.adresy()},zegar:Date.now}})
  await s.start()
  try{
    const z={}
    for(const id of ['aga','tom','ola'])z[id]=await s.zarejestruj(id,id)
    await s.toz(z.aga,{typ:'zaloz',id:'studio',nazwa:'Studio',rodzaj:'studio',klucz:'o'})
    for(const [konto,rola] of [['tom','trener'],['ola','zawodnik']]){
      await s.cmd(z.aga,'studio','wlasciciel',{typ:'zapros',konto,rola,klucz:'z'+konto})
      await s.toz(z[konto],{typ:'odpowiedz',org:'studio',rola,tak:true,klucz:'o'+konto})
    }
    await s.cmd(z.aga,'studio','wlasciciel',{typ:'polacz',zawodnik:'ola',trener:'tom',klucz:'rel'})
    await s.cmd(z.ola,'studio','zawodnik',{typ:'udziel',odbiorca:'tom',zakresy:['plan','treningi'],klucz:'zg'})
    const wejdz=async(id,rola)=>(await s.toz(z[id],{typ:'wejdz',org:'studio',rola})).sesja,ola=await wejdz('ola','zawodnik'),tom=await wejdz('tom','trener')
    const wczoraj=godz=>{const d=new Date(Date.now()-86400000);d.setUTCHours(godz,0,0,0);return d.getTime()},dzien=new Date(wczoraj(12)).toISOString().slice(0,10)
    for(const wersja of [0,1])await s.ok('zlecBieg',{cel:'ola',id:null,wersja,data:dzien,metry:10000,typ:'Spokojny bieg',opis:'Jednostka '+(wersja+1)},tom)
    const [rano,wieczor]=[6,16].map(g=>icu.dodaj('i7',wczoraj(g),10000,3000))
    const stan=new URL((await s.ok('zegarek',{typ:'polacz',ujawnienie:UJAWNIENIE.wersja},ola)).adres).searchParams.get('state')
    await s.ok('zegarek',{typ:'powrot',kod:icu.wydaj('i7'),stan},ola)
    await s.zegarek().gotowe()
    const wpis=async id=>(await s.ok('porownaj',{},ola)).historia.find(w=>w.id===id).wersje.at(-1)
    assert.equal(await wybierz(s,(await historia(s,ola)).wybory.find(w=>w.id===rano),2,ola),200)
    icu.zmien('i7',rano,{distance:12000})
    icu.zmien('i7',wieczor,{distance:11000})
    await s.ok('zegarek',{typ:'synchronizuj'},ola)
    await s.zegarek().gotowe()
    assert.equal((await wpis(wieczor)).metry,11000,'bieg bez przypisania')
    assert.equal((await wpis(rano)).metry,12000,'przypisanie to nie poprawka pomiaru')
    assert.deepEqual((await s.ok('zegarek',{typ:'stan'},ola)).uwagi,[])
    const h=await historia(s,ola)
    assert.deepEqual(h.realizacja.map(r=>[r.id,r.wykonanie?.id??null,r.wykonanie?.metry??null]),[[1,null,null],[2,rano,12000]])
    assert.deepEqual((await s.ok('heritage',{typ:'sport'},ola)).biegi.map(w=>w.metry).sort(),[11000,12000])
    // Prawdziwa poprawka człowieka nadal wygrywa ze źródłem, także po przypisaniu.
    await s.ok('koryguj',{operacja:'dystans',metry:11900,id:rano,dostawca:'intervals',wersja:(await s.ok('porownaj',{},ola)).wersja},ola)
    icu.zmien('i7',rano,{distance:13000})
    await s.ok('zegarek',{typ:'synchronizuj'},ola)
    await s.zegarek().gotowe()
    assert.equal((await wpis(rano)).metry,11900)
  }finally{await s.stop()}
})

test('zatwierdzony FIT ma pierwszeństwo przed wyborem zawodnika, a po wycofaniu oddaje jednostkę',async t=>{
  const x=await swiat(t),s=x.s
  try{
    let a=await x.wejdz('ania'),tr=await x.wejdz('piotr','trener')
    const start=Date.parse(data+'T16:00Z'),fit=await x.bieg('ania',a,start,{data})
    await s.ok('zapiszReczny',{utc:Date.parse(data+'T06:00Z'),metry:5000,czas:1500,wersja:0,potwierdzam:true},a)
    assert.deepEqual((await historia(s,a)).wybory??[],[],'przy jednej jednostce dnia nie ma czego wybierać')
    await s.ok('zlecBieg',{cel:'ania',id:null,wersja:1,data,metry:5000,typ:'Spokojny bieg'},tr)
    const reczny=async()=>(await historia(s,a)).wybory.find(w=>w.dostawca==='reczny')
    const obie=async oczekiwane=>{for(const h of [await historia(s,a),await s.ok('historiaSerii',{cel:'ania'},tr)])assert.deepEqual(h.realizacja.map(r=>r.wykonanie?.dostawca??null),oczekiwane)}
    assert.equal(await wybierz(s,await reczny(),1,a),200)
    await obie(['reczny',null])
    await s.her(a,zatwierdzenie(fit,'k1'))
    await obie(['fit',null])
    assert.deepEqual((await reczny()).plany,[2])
    assert.equal(await wybierz(s,await reczny(),1,a),409,'jednostki FIT nie da się odebrać')
    assert.equal(await wybierz(s,await reczny(),2,a),200)
    await x.restart()
    a=await x.wejdz('ania')
    tr=await x.wejdz('piotr','trener')
    await obie(['fit','reczny'])
    await s.ok('importFit',plik(okrazenia(start),{nr:13,id:fit.id,wycofaj:true}),a)
    await obie([null,'reczny'])
    assert.deepEqual((await sport(x,a))[0],[5000])
  }finally{await s.stop()}
})

test('wybór z poprzedniej współpracy widzi tylko zawodnik i nie ożywa przy nowym planie',async t=>{
  const x=await swiat(t),s=x.s
  try{
    let a=await dwaBiegi(x)
    assert.equal(await wybierz(s,(await historia(s,a)).wybory[0],2,a),200)
    const slad=j=>/"przypisanie":\{|"wybrano"/.test(JSON.stringify(j)),piotr=await x.wejdz('piotr','trener')
    const widzi=async id=>{const l=[];for(const typ of ['historiaSerii','raportBiegu']){const r=await s.post(typ,{cel:'ania'},id);l.push(r.s===200?slad(r.j):r.s)}return l}
    assert.deepEqual(await widzi(piotr),[true,true])
    const zmien=async(z,na)=>{
      x.g.zmienTrenera('ewa',{org:'bm',zawodnik:'ania',z,na})
      const przed=await widzi(await x.wejdz(na,'trener'))
      x.g.udzielZgody('ania',{org:'bm',odbiorca:na,zakresy:['plan','treningi'],tekst:'proba-zgody'})
      a=await x.wejdz('ania')
      return [przed,await x.wejdz(na,'trener')]
    }
    const [bezZgody,tola]=await zmien('piotr','tola')
    assert.deepEqual([await widzi(piotr),await widzi(await x.wejdz('piotr','trener')),bezZgody],[[401,401],[403,403],[403,403]])
    assert.deepEqual(await widzi(tola),[false,false])
    assert.equal(slad(await x.dziennik(a)),true,'własna historia zostaje')
    // Ten sam dzień, te same numery i wersje jednostek, inna współpraca.
    for(let i=0;i<2;i++)await s.ok('zlecBieg',{cel:'ania',id:null,wersja:(await historia(s,a)).biegi.wersja,data,metry:5000,typ:'Spokojny bieg'},tola)
    assert.deepEqual((await historia(s,a)).realizacja.map(r=>r.wykonanie),[null,null])
    assert.deepEqual((await historia(s,a)).wybory??[],[],'biegu z poprzedniej współpracy nie da się podpiąć pod nowy plan')
    assert.deepEqual(await widzi(tola),[false,false])
    // Nowy bieg może wybrać każdą jednostkę: dawny wybór niczego nie zajmuje.
    await s.ok('zapiszReczny',{utc:Date.parse(data+'T19:00Z'),metry:5000,czas:1500,wersja:(await x.dziennik(a)).wersja,potwierdzam:true},a)
    assert.deepEqual((await historia(s,a)).wybory.map(w=>w.plany),[[1,2]])
    assert.deepEqual(await widzi((await zmien('tola','piotr'))[1]),[false,false],'powrót do trenera to nowa współpraca')
  }finally{await s.stop()}
})

test('powrót do starej aplikacji: przypisanie do planu nie przepisuje tam treningu, poprawka człowieka tak',()=>{
  const U=Date.parse('2026-12-20T07:00:00Z'),v=(wersja,typ,metry,dodatek)=>({wersja,typ,dostawca:'intervals',id:'i1',utc:U,metry,czas:3000,ruch:3000,start:'urzadzenie',aktywny:true,...dodatek})
  const stary={id:'s1',athlete_id:'a1',training_type:'Spokojny',distance_km:10,duration:'50:00',logged_at:new Date(U).toISOString(),external_source:'intervals',external_id:'i1',source:'intervals'}
  const zmiany=wersje=>treningiZOne({d:{training_logs:[stary]},org:'biegamy',teraz:U+86400000,osoby:new Map([['k1',{ath:'a1'}]]),
    czytaj:(n,sql)=>sql.includes('FROM przyjete_importy')?wersje.map(w=>({konto:'k1',dostawca:'intervals',id:'i1',zapis:JSON.stringify(w)})):[]}).zmiany.map(z=>[z.id,z.pola.distance_km])
  const zrodlo=[v(1,'import',10000),v(2,'dystans',9000,{poprawkaZrodla:2})],przypisanie={id:2,wersja:1,okres:1}
  assert.deepEqual(zmiany(zrodlo),[])
  assert.deepEqual(zmiany([...zrodlo,v(3,'przypisanie',9000,{poprawkaZrodla:2,przypisanie})]),[],'wybór jednostki planu to nie poprawka dystansu')
  assert.deepEqual(zmiany([...zrodlo,v(3,'przypisanie',9000,{poprawkaZrodla:2,przypisanie}),v(4,'dystans',9100,{poprawkaZrodla:2,przypisanie})]),[['s1',9.1]])
})
