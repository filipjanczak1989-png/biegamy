import test from 'node:test'
import {randomBytes} from 'node:crypto'
import assert from 'node:assert/strict'
import {genesis,SYSTEM} from './genesis/genesis.mjs'
import {sesje,dostawcaTestowy,sprawdzKontrakt,poprawnyWynik} from './genesis/uwierzytelnienie.mjs'

const t0=Date.UTC(2026,11,21,8)
const kod=k=>e=>e.kod===k
function swiat(){
  let czas=t0
  const zegar=()=>czas
  const g=genesis(':memory:',{zegar:()=>czas++})
  for(const id of ['ola','ewa'])g.utworzKonto(SYSTEM,{id,nazwa:'Konto '+id})
  g.utworzOrganizacje(SYSTEM,{id:'studio',nazwa:'Studio',wlasciciel:'ewa'})
  const d=dostawcaTestowy({zegar})
  g.powiazKonto(SYSTEM,{konto:'ola',dostawca:'test',podmiot:'sub-ola'})
  return {g,d,zegar,przesun:ms=>{czas+=ms}}
}
const probka=(zmien=d=>d)=>()=>{
  let czas=t0
  const zegar=()=>czas
  const sekret=randomBytes(32)
  const d=dostawcaTestowy({zegar,sekret}),obcy=dostawcaTestowy({zegar}),innyOdbiorca=dostawcaTestowy({zegar,odbiorca:'cos-innego'})
  return {dostawca:zmien(d,sekret),teraz:zegar,przesun:ms=>{czas+=ms},wazny:d.wystaw('sub-a'),inny:d.wystaw('sub-b'),
    wygasly:d.wystaw('sub-a',{waznosc:-1}),obcy:[obcy.wystaw('sub-a'),d.wystaw('sub-a',{dla:'cos-innego'}),innyOdbiorca.wystaw('sub-a'),d.wystaw(''),d.wystaw('x'.repeat(201))]}
}

test('kontrakt dostawcy: lokalny dostawca testowy przechodzi, wadliwi dostawcy nie',()=>{
  assert.deepEqual(sprawdzKontrakt(probka()),[])
  const wady={
    'rzuca na złym dowodzie':d=>({...d,sprawdz:x=>d.sprawdz(x)??(()=>{throw Error('zły')})()}),
    'przyjmuje wszystko':d=>({...d,sprawdz:()=>({podmiot:'ktokolwiek',wygasa:t0+1000})}),
    'bez terminu':d=>({...d,sprawdz:x=>{const w=d.sprawdz(x);return w&&{podmiot:w.podmiot}}}),
    'ignoruje termin':(d,sekret)=>{
      const zatrzymany=dostawcaTestowy({zegar:()=>t0-10,sekret})
      return {...d,sprawdz:x=>{const w=zatrzymany.sprawdz(x);return w&&{...w,wygasa:w.wygasa+86400000}}}
    },
    'wskazuje konto bez flagi':d=>({...d,sprawdz:x=>{const w=d.sprawdz(x);return w&&{konto:'ola',wygasa:w.wygasa}}}),
    'bez flagi laboratoryjny':d=>({nazwa:d.nazwa,sprawdz:d.sprawdz}),
    'zła nazwa':d=>({...d,nazwa:'Test Dostawca'}),
    'jeden podmiot dla wszystkich':d=>({...d,sprawdz:x=>{const w=d.sprawdz(x);return w&&{...w,podmiot:'stały'}}}),
    'dodatkowe pola':d=>({...d,sprawdz:x=>{const w=d.sprawdz(x);return w&&{...w,email:'x'}}})
  }
  for(const [opis,zmien] of Object.entries(wady))assert.ok(sprawdzKontrakt(probka(zmien)).length>0,opis)
  assert.ok(poprawnyWynik(null,t0)&&!poprawnyWynik({podmiot:'a',wygasa:t0},t0)&&!poprawnyWynik({podmiot:5,wygasa:t0+1},t0)&&!poprawnyWynik(undefined,t0))
})

test('sesja tożsamości: powiązany podmiot loguje się na swoje konto, reszta dostaje jednolitą odmowę',()=>{
  const {g,d,zegar,przesun}=swiat()
  const s=sesje(g,{dostawcy:[d],zegar})
  const wejscie=s.zaloguj({dostawca:'test',dowod:d.wystaw('sub-ola')})
  assert.equal(wejscie.konto,'ola')
  assert.equal(wejscie.laboratoryjna,false)
  assert.deepEqual(s.sprawdz(wejscie.sesja),{konto:'ola',dostawca:'test',laboratoryjna:false,poziom:'aal2',wygasa:wejscie.wygasa})
  assert.ok(wejscie.wygasa<=zegar()+300000,'sesja nie żyje dłużej niż dowód')
  const komunikaty=new Set()
  for(const q of [{dostawca:'test',dowod:d.wystaw('sub-nieznany')},{dostawca:'test',dowod:'zly.dowod'},{dostawca:'brak',dowod:d.wystaw('sub-ola')},
    {dostawca:'test',dowod:d.wystaw('sub-ola',{waznosc:-5})},{dostawca:'test',dowod:d.wystaw('sub-ola',{dla:'inny'})}]){
    assert.throws(()=>s.zaloguj(q),e=>{komunikaty.add(e.kod+e.message);return e.kod===401})
  }
  assert.equal(komunikaty.size,1,'odmowa nie zdradza, czy konto istnieje')
  for(const q of [null,{},{dostawca:'test'},{dostawca:'test',dowod:''},{dostawca:'test',dowod:'a'.repeat(8193)},{dostawca:5,dowod:'x'}])assert.throws(()=>s.zaloguj(q),kod(400))
  assert.throws(()=>s.sprawdz('nie-ma'),kod(401))
  assert.throws(()=>s.sprawdz(undefined),kod(401))
  przesun(300001)
  assert.throws(()=>s.sprawdz(wejscie.sesja),kod(401),'sesja wygasa')
  const drugie=s.zaloguj({dostawca:'test',dowod:d.wystaw('sub-ola')})
  g.zawiesKonto(SYSTEM,{id:'ola',powod:'weryfikacja'})
  assert.throws(()=>s.sprawdz(drugie.sesja),kod(401),'zawieszenie konta zamyka sesję')
  assert.throws(()=>s.zaloguj({dostawca:'test',dowod:d.wystaw('sub-ola')}),kod(401))
  g.przywrocKonto(SYSTEM,{id:'ola'})
  const trzecie=s.zaloguj({dostawca:'test',dowod:d.wystaw('sub-ola')}),czwarte=s.zaloguj({dostawca:'test',dowod:d.wystaw('sub-ola')})
  assert.notEqual(trzecie.sesja,czwarte.sesja)
  assert.equal(s.wyloguj(trzecie.sesja),true)
  assert.throws(()=>s.sprawdz(trzecie.sesja),kod(401))
  assert.equal(s.wylogujKonto('ola'),1)
  assert.throws(()=>s.sprawdz(czwarte.sesja),kod(401))
})

test('rejestracja: konto powstaje dla potwierdzonego podmiotu, raz i bez przejmowania cudzych',()=>{
  const {g,d,zegar}=swiat()
  const s=sesje(g,{dostawcy:[d],zegar,laboratorium:true})
  assert.throws(()=>s.zarejestruj({dostawca:'test',dowod:'zly',id:'nowa',nazwa:'Nowa'}),kod(401))
  assert.throws(()=>g.kontekst('nowa'),kod(404))
  const w=s.zarejestruj({dostawca:'test',dowod:d.wystaw('sub-nowa'),id:'nowa',nazwa:'Nowa Osoba'})
  assert.equal(s.sprawdz(w.sesja).konto,'nowa')
  assert.deepEqual(g.kontekst('nowa').role,[],'rejestracja nie nadaje żadnej roli')
  assert.throws(()=>s.zarejestruj({dostawca:'test',dowod:d.wystaw('sub-nowa'),id:'druga',nazwa:'Druga'}),kod(409))
  assert.throws(()=>s.zarejestruj({dostawca:'test',dowod:d.wystaw('sub-x'),id:'ola',nazwa:'Ola'}),kod(409))
  assert.throws(()=>s.zarejestruj({dostawca:'test',dowod:d.wystaw('sub-x'),id:'Zła Nazwa',nazwa:'X'}),kod(400))
  assert.equal(s.zaloguj({dostawca:'test',dowod:d.wystaw('sub-nowa')}).konto,'nowa')
  assert.ok(g.sprawdz().ok)
  // Poza laboratorium numer nadaje Genesis. Nazwa wybrana przez osobę zostałaby w dzienniku na zawsze.
  const docelowe=sesje(g,{dostawcy:[d],zegar})
  assert.throws(()=>docelowe.zarejestruj({dostawca:'test',dowod:d.wystaw('sub-y'),id:'jan-kowalski',nazwa:'Jan'}),kod(400))
  const numery=['sub-y','sub-z'].map(p=>docelowe.zarejestruj({dostawca:'test',dowod:d.wystaw(p),nazwa:'Osoba'}).konto)
  assert.ok(numery.every(n=>/^k[a-z2-9]{12}$/.test(n))&&numery[0]!==numery[1],numery.join())
  assert.equal(docelowe.zaloguj({dostawca:'test',dowod:d.wystaw('sub-y')}).konto,numery[0])
})

test('kod operatora jest oddzielony: dostawca laboratoryjny działa tylko w laboratorium',()=>{
  const {g,d,zegar}=swiat()
  const operator={nazwa:'operator',laboratoryjny:true,sprawdz:x=>['ewa:123456','ewa:654321'].includes(x)?{konto:'ewa',wygasa:zegar()+120000}:null}
  assert.throws(()=>sesje(g,{dostawcy:[d,operator],zegar}),kod(503),'tryb docelowy nie startuje z dostawcą laboratoryjnym')
  const lab=sesje(g,{dostawcy:[d,operator],zegar,laboratorium:true})
  const w=lab.zaloguj({dostawca:'operator',dowod:'ewa:123456'})
  assert.deepEqual([w.konto,w.laboratoryjna],['ewa',true])
  assert.equal(lab.zaloguj({dostawca:'test',dowod:d.wystaw('sub-ola')}).laboratoryjna,false)
  assert.throws(()=>lab.zaloguj({dostawca:'operator',dowod:'ewa:000000'}),kod(401))
  assert.throws(()=>lab.zaloguj({dostawca:'operator',dowod:'ewa:123456'}),kod(401),'kod działa raz')
  assert.throws(()=>lab.zarejestruj({dostawca:'operator',dowod:'ewa:654321',id:'x',nazwa:'X'}),kod(403))
  // Dostawca docelowy nie może wskazać konta wprost, nawet jeśli spróbuje.
  const podszyty={nazwa:'zly',laboratoryjny:false,sprawdz:()=>({konto:'ewa',wygasa:zegar()+1000})}
  assert.throws(()=>sesje(g,{dostawcy:[podszyty],zegar}).zaloguj({dostawca:'zly',dowod:'x'}),kod(401))
  const rzuca={nazwa:'rzuca',laboratoryjny:false,sprawdz:()=>{throw Error('awaria')}}
  assert.throws(()=>sesje(g,{dostawcy:[rzuca],zegar}).zaloguj({dostawca:'rzuca',dowod:'x'}),kod(401))
  for(const wynik of [{podmiot:'sub-ola'},{podmiot:'sub-ola',wygasa:zegar()-1},{podmiot:'sub-ola',wygasa:zegar()+1000,rola:'operator'},{podmiot:'',wygasa:zegar()+1000},'sub-ola',true]){
    const niezgodny={nazwa:'niezgodny',laboratoryjny:false,sprawdz:()=>wynik}
    assert.throws(()=>sesje(g,{dostawcy:[niezgodny],zegar}).zaloguj({dostawca:'niezgodny',dowod:'x'}),kod(401),JSON.stringify(wynik))
  }
  const wskazuje=konto=>sesje(g,{dostawcy:[{nazwa:'lab',laboratoryjny:true,sprawdz:()=>({konto,wygasa:zegar()+1000})}],zegar,laboratorium:true})
  assert.throws(()=>wskazuje('nikt').zaloguj({dostawca:'lab',dowod:'x'}),kod(401),'konto spoza Genesis')
  g.zawiesKonto(SYSTEM,{id:'ewa',powod:'weryfikacja'})
  assert.throws(()=>wskazuje('ewa').zaloguj({dostawca:'lab',dowod:'x'}),kod(401),'zawieszone konto')
  g.przywrocKonto(SYSTEM,{id:'ewa'})
  for(const zly of [[],[{nazwa:'x'}],[d,d],'test'])assert.throws(()=>sesje(g,{dostawcy:zly,zegar}),kod(503))
  assert.deepEqual(lab.dostawcy(),[{nazwa:'test',laboratoryjny:false},{nazwa:'operator',laboratoryjny:true}])
})
