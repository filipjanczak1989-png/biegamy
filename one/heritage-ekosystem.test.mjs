import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {platforma} from './platforma.mjs'
import {klub} from './klub.mjs'
import {dane} from './dane.mjs'
import {probaMigracji} from './heritage/proba-migracji.mjs'
import {spolecznosc} from './heritage/spolecznosc.mjs'
import {most} from './heritage/most.mjs'
import {punkty,paraWynikow} from './heritage/pojedynek.mjs'
import {centrum} from './heritage/starty.mjs'
import {strona} from './heritage/strony.mjs'
import {ulica} from './heritage/wydarzenia.mjs'
import {historia} from './heritage/historia.mjs'
import {polityka} from './heritage/polityka.mjs'
import {magazyn} from './heritage/zdjecia.mjs'
import {zatwierdzImport} from './heritage/przekazanie.mjs'

const k={org:'bm',konto:'b2'},t=Date.parse('2026-01-01T07:00:00Z')
function proba(ctx){
  let czas=t
  const zegar=()=>czas
  const db=new DatabaseSync(':memory:'),u=klub()
  ctx.after(()=>{db.close();u.zamknij()})
  const p=platforma(dane,zegar,null,null,u.korekty,u.wyniki)
  const sesje=new Map()
  function login(konto,org='bm'){
    const s={id:p.otworz(konto,org,'zawodnik'),rewizja:0}
    sesje.set(konto,s)
    return s
  }
  // Na gałęzi Cloud Lab obie strony czytają własne importy w teście kontraktu.
  // W izolowanym połączeniu wykonywana jest bezpośrednio metoda platformy One.
  const porty={pojedynek:(s,d,t)=>p.wynikiPojedynku?p.wynikiPojedynku(s,d,t,punkty):
    [d.od,d.do].map(konto=>({id:d.id,org:d.org,konto,dostep:true,
      ...punkty(p.wykonaj(sesje.get(konto).id,'porownaj'),d,t)}))}
  const api=most(db,p,zegar,undefined,porty)
  return {api,p,u,login,czas:v=>{czas=v},porty}
}

test('One · pojedynek wymaga dwóch zgód, nie ujawnia logów, zachowuje poprawkę i wynik końcowy',async ctx=>{
  const {p,api,u,login,czas}=proba(ctx)
  let a=login('b2'),b=login('demo')
  const obcy=login('s1','klub')
  for(const s of [a,b,obcy]){
    await api(s,{typ:'profil',klucz:'p',nazwa:'Start',widok:'publiczny'})
    p.wykonaj(s.id,'importuj')
    p.wykonaj(s.id,'rozstrzygnij',{wersja:1,decyzja:'duplikat'})
  }
  const zapros={typ:'pojedynek',klucz:'z',id:'demo',dni:3,tryb:'km'}
  await assert.rejects(api(a,zapros))
  const id=(await api(a,{...zapros,zgoda:true})).pojedynki[0].id
  const przyjmij={typ:'przyjmij',klucz:'a',id}
  await assert.rejects(api(b,przyjmij))
  await api(b,{...przyjmij,zgoda:true})
  const q={typ:'przelicz',klucz:'1',id}
  await assert.rejects(api(obcy,q))
  await assert.rejects(api(b,{...q,od:'b2'}))
  const pierwszy=(await api(a,q)).pojedynki[0]
  assert.equal(pierwszy.a,5)
  assert.equal(pierwszy.b,5)
  assert.deepEqual(Object.keys(pierwszy).sort(),['a','b','dni','do','id','koniec','od','stan','start','tryb'])
  await u.koryguj(p,b.id,{wersja:2,dostawca:'telefon',operacja:'dystans',metry:3500})
  assert.deepEqual((await api(a,q)).pojedynki[0],pierwszy)
  assert.equal((await api(a,{...q,klucz:'2'})).pojedynki[0].b,3.5)
  czas(t+3*86400000)
  a=login('b2')
  b=login('demo')
  const koniec=(await api(a,{...q,klucz:'3'})).pojedynki[0]
  assert.equal(koniec.wygrana,'autor')
  await u.koryguj(p,b.id,{wersja:3,dostawca:'telefon',operacja:'dystans',metry:6000})
  await assert.rejects(api(b,{...q,klucz:'4'}))
  assert.deepEqual((await api(b,{typ:'stan'})).pojedynki[0],koniec)
  await api(b,{typ:'blok',klucz:'b',id:'b2'})
  assert.deepEqual((await api(a,{typ:'stan'})).pojedynki,[])
})

test('port punktów wykrywa zamianę konta, organizacji, brak dostępu i wyścig wersji',()=>{
  const d={od:'a',do:'b',id:'z',stan:'trwa',zgodaAutora:true,zgodaAdresata:true}
  const p={org:'bm',kto:'a',sprawdz(){}}
  const dane=['a','b'].map(konto=>({org:'bm',id:'z',konto,dostep:true,wynik:0,wersja:1}))
  for(const z of [{konto:'a'},{org:'inna'},{id:'obcy'},{dostep:false},{wynik:-1}]){
    assert.throws(()=>paraWynikow(()=>[dane[0],{...dane[1],...z}],{},p,d,t))
  }
  assert.deepEqual(paraWynikow(()=>dane,{},p,d,t),[0,0])
  dane[1].wersja++
  assert.throws(p.sprawdz,{kod:409})
})

test('decyzja o duplikacie nie blokuje wycofania zgody i przerwania rozgrywki',async ctx=>{
  const {login,p,api}=proba(ctx),a=login('b2'),b=login('demo')
  for(const s of [a,b])await api(s,{typ:'profil',klucz:'p',nazwa:'Start',widok:'publiczny'})
  const {id}=(await api(a,{typ:'pojedynek',klucz:'d',id:'demo',tryb:'km',dni:4,zgoda:true})).pojedynki[0]
  await api(b,{typ:'przyjmij',id,klucz:'a',zgoda:true})
  await api(b,{typ:'przelicz',id,klucz:'z'})
  p.wykonaj(a.id,'importuj')
  const d=(await api(a,{typ:'wycofajZgode',id,klucz:'c'})).pojedynki[0]
  assert.equal(d.stan,'anulowany')
  assert.ok(!('a' in d))
  await assert.rejects(api(b,{typ:'przelicz',id,klucz:'z2'}))
})

test('odbiór Astry · żadnej publikacji z niepowiązanego pomiaru, ponowienie zwraca kanoniczny wpis',async()=>{
  const ref={id:'fit/01',plan:1,wersja:2,klucz:'x'}
  const s={id:'s',rewizja:1}
  await assert.rejects(zatwierdzImport(null,s,ref),{kod:501})
  const w={id:'a/1',dostawca:'telefon',zrodlo:'gps',metry:3210}
  const m={wpisy:[w],historia:[{...w,wersje:[{aktywny:true,metry:3210}]}],wersja:3}
  const port={kontekst:()=>({...k,rola:'zawodnik',rewizja:1}),wykonaj:()=>m,zatwierdz:(id,q,sprawdz)=>{
    sprawdz()
    return {...ref,wpis:w.id,dostawca:w.dostawca,dziennik:3,stan:'duplikat'}
  }}
  for(const z of [{konto:'x'},{metry:1},{plan:2},{wersja:3}])await assert.rejects(zatwierdzImport(port,s,{...ref,...z}))
  const wynik=await zatwierdzImport(port,s,ref)
  assert.deepEqual(wynik,await zatwierdzImport(port,s,ref))
  m.wpisy.push(w)
  await assert.rejects(zatwierdzImport(port,s,ref))
})

test('starty · cel i powtórne zgłoszenie bez wyniku, DNS, DNF, PB tylko z decyzją',()=>{
  const r={...k,race_id:'a'}
  const m={...k,wersja:1,kompletna:true,races:[{id:'a',name:'Bieg',date:'2026-01-01',status:'approved'}],
    race_goals:[{name:'Bieg',date:'2026-01-01',race_id:'a'}],race_signups:[r,r],wyniki:[]}
  const odczyt=()=>centrum(k,m).starty[0]
  assert.equal(odczyt().stan,null)
  assert.equal(odczyt().zgloszenie,true)
  for(const stan of ['DNS','DNF','rezygnacja','uczestnictwo']){
    m.wyniki=[{...r,stan,zrodlo:'F6',zatwierdzony:true}]
    assert.equal(odczyt().wynikMs,null)
    m.wyniki[0].wynikMs=10000
    assert.throws(odczyt)
  }
  Object.assign(m.wyniki[0],{stan:'ukończenie',rekord:true})
  assert.throws(odczyt)
  m.wyniki[0].decyzjaPB='protokół'
  assert.equal(odczyt().rekord,true)
  m.wyniki[0].zrodlo='wyniki_zgloszone'
  assert.throws(odczyt)
  m.wyniki[0].zrodlo='F6'
  m.wyniki[0].konto='inny'
  assert.throws(odczyt)
})

test('archiwum medali, odwołanie, potwierdzone nadużycie i utrata odczytu',async ctx=>{
  const db=new DatabaseSync(':memory:')
  ctx.after(()=>db.close())
  const h=historia(db,k)
  await h.ocen({nr:1,teraz:t,zmiany:[],fakty:{wyslane:1}})
  const b=h.odczyt().lista[0]
  assert.equal(polityka(b,{dostep:false}).teraz,null)
  assert.match(polityka(b,{spelniona:false,zamkniete:true}).opis,/zamknięte/)
  h.decyzja(()=>'audyt',{id:b.id,czas:t,poprzednia:0,powod:'Dowód',stan:'unieważniona',podstawa:'nadużycie'})
  assert.match(polityka(h.odczyt().lista[0],{spelniona:true}).opis,/nadużycie/)
  h.decyzja(()=>'audyt',{id:b.id,czas:t,poprzednia:1,powod:'Odwołanie',stan:'ważna',podstawa:'odwołanie'})
  assert.equal(h.odczyt().lista[0].decyzje.length,2)
})

test('zdjęcie · zmiana widoczności podczas odczytu i odmowa dla obcej ścieżki',async()=>{
  const autor='abcd1234-abcd-1234-aaaa-123456789012'
  let w={...k,id:'p',rewizja:1,autor,zdjecie_status:'zatwierdzone',zdjecie_sciezka:autor+'/'+autor+'.jpg'}
  const s={rewizja:1}
  const plik=magazyn({widoczny:()=>w,zweryfikuj:()=>true,odczytaj:()=>new Uint8Array([1])})
  assert.equal((await plik(s,'p')).cache,'private, no-store')
  const odczyt=plik(s,'p')
  w={...w,zdjecie_status:'odrzucone'}
  await assert.rejects(odczyt)
  w={...w,zdjecie_status:'zatwierdzone',autor:'obcy'}
  await assert.rejects(plik(s,'p'))
})

test('Miasto · źródła, limity, drużyny i brak potwierdzenia wpłaty',()=>{
  const d={org:k.org,zatwierdzone:true,nazwa:'Próba',celM:10000,statystyki:{sponsorzy:2,druzyny:1,deklaracje:4},
    raport:{stan:'otwarte',metry:1000,brutto:{gps:800,recznie:500,sprzet:0}}}
  const u=ulica(k,d).ulica
  assert.equal(u.poziom,3)
  assert.equal(u.liczby.potwierdzoneWplaty,null)
  assert.equal(u.zrodla.ponadLimity,300)
  assert.equal(u.procent,10)
  assert.throws(()=>ulica(k,{...d,org:'inna'}))
  assert.equal(ulica(k,{...d,raport:{stan:'archiwum',metry:null}}).ulica.metry,null)
})

test('stronicowanie · niedostępna kotwica po cofnięciu, filtr bez utraty autora',()=>{
  const stan={kto:'ja',osoby:[{id:'x',nazwa:'Łukasz'}],wpisy:Array.from({length:13},(_,i)=>({id:String(i),tresc:'Bieg',autor:'x',komentarze:[]})),pojedynki:[]}
  const a=strona(stan,{szukaj:'łuk'})
  assert.equal(a.wpisy.length,12)
  assert.equal(strona(stan,{po:a.nastepna}).wpisy[0].nazwa,'Łukasz')
  stan.wpisy.splice(11,1)
  assert.throws(()=>strona(stan,{po:a.nastepna}),{kod:409})
})

test('próba przeniesienia · dwa zakresy, identyfikatory źródeł, zgoda wycofana i rollback',()=>{
  const a={org:'a',uid:'user',athlete:'z',proba:true},b={...a,org:'b',uid:'inny'}
  const medal={...a,rodzaj:'odznaka',id:'zdarzenie/1',dane:{id:'pionier_biegamy',zrodlo:'baza'}}
  const zgoda={...a,rodzaj:'zgoda',id:'1',dane:{nr:1,czas:1,cofnieto:2,wersja:'v1'}}
  const aktywna={...zgoda,id:'2',dane:{...zgoda.dane,czas:3,cofnieto:null}}
  const historia=[medal,medal,{...medal,...b},zgoda,aktywna,
    {...a,id:'a/1',rodzaj:'aktywność',dane:{wersja:1,metry:1234}},
    {...a,id:'d/1',rodzaj:'decyzja',dane:{id:medal.id,stan:'zakwestionowana'}}]
  const raport=probaMigracji([a,b],historia)
  assert.equal(raport.przed,raport.po)
  assert.equal(raport.pozostalo,0)
  assert.equal(raport.unikalne,6)
  assert.equal(raport.powtorzenia,1)
  for(const z of [{...medal,uid:'inny'},{...medal,proba:false},{...aktywna,id:'3'},
    {...medal,dane:{...medal.dane,id:'pierwszy_krok'}}])assert.throws(()=>probaMigracji([a,b],[...historia,z]))
  console.log('Próba migracji',raport)
})

test('moderator nie odtwarza widoczności poza zgodą i nie ujawnia danych zgłaszającego',ctx=>{
  const db=new DatabaseSync(':memory:')
  ctx.after(()=>db.close())
  const g=spolecznosc(db,{logi:()=>[{typ:'Spokojny',id:'a',metry:1200,utc:1,aktywna:true,wersja:1,zrodlo:'gps'}]})
  const a={org:'a',kto:'a'},b={org:'a',kto:'b'}
  for(const p of [a,b])g.zmien(p,{typ:'profil',klucz:'p',nazwa:'Profil',widok:'publiczny'})
  const {id}=g.zmien(a,{typ:'post',tresc:'Treść',klucz:'w',widok:'publiczny'}).wpisy[0]
  g.zmien(b,{typ:'zglos',klucz:'z',id,powod:'spam'})
  const decyzja={org:'a',id,nr:0,powod:'Audyt',ukryty:true}
  assert.throws(()=>g.moderuj(()=>null,decyzja),{kod:403})
  g.moderuj(()=>'mod',decyzja)
  assert.equal(g.czytaj(b).wpisy.length,0)
  assert.throws(()=>g.moderuj(()=>'mod',decyzja),{kod:409})
  g.zmien(a,{typ:'cofnij',id,klucz:'c'})
  g.moderuj(()=>'mod',{...decyzja,nr:1,ukryty:false})
  assert.equal(g.czytaj(b).wpisy.length,0)
  assert.ok(!JSON.stringify(g.czytaj(a)).includes('spam'))
})
