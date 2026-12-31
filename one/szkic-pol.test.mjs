// XXV-01, XXVI-01, XXVIII-02: komu i kiedy wraca szkic po utracie sesji. Formularze w prawdziwej przeglądarce sprawdza convergence/proba-sesji.py.
import test from 'node:test'
import assert from 'node:assert/strict'
import {szkicPol,zamknij,otworz,ownerSzkicu} from './szkic-pol.mjs'
import {kluczSzkicu} from './alpha/mobile/klucz.mjs'

const osoba=(konto,rola='zawodnik')=>({org:'bm',konto,rola,rewizja:1}),form={glowne:{e:'Własna wiadomość',n:0},naglowek:'',pola:[{e:'Własna wiadomość',n:0,w:'Szafir'}]}
const rekord={ekran:'Wiadomości',osoba:null,form},chwila=()=>new Promise(ok=>setTimeout(ok,30))
function karta(){
  const m=new Map(),x={magazyn:{getItem:k=>m.get(k)??null,setItem:(k,v)=>void m.set(k,v),removeItem:k=>void m.delete(k)},m,wspolna:false,teraz:1_800_000_000_000,kto:null,widac:null}
  // Każde wczytanie strony to nowy moduł. Zostaje tylko pamięć karty.
  x.strona=()=>x.s=szkicPol({api:async()=>{if(!x.kto)throw Error('401');return kluczSzkicu(x.kto,1,undefined)},magazyn:x.magazyn,wspolne:()=>x.wspolna,pasek:r=>{x.widac=r},teraz:()=>x.teraz})
  x.wejdz=async k=>{x.kto=k;await x.s.wejscie(k)}
  x.strona()
  return x
}

test('szyfr: otwiera tylko klucz właściciela, a podmieniony zapis nie daje się odczytać',async()=>{
  const {kod,owner}=kluczSzkicu(osoba('ania'),1,undefined),z=await zamknij(kod,owner,rekord),ela=kluczSzkicu(osoba('ela'),1,undefined),trener=kluczSzkicu(osoba('ania','trener'),1,undefined)
  assert.doesNotMatch(z,/Szafir|Wiadomo|ania/)
  assert.deepEqual(await otworz(kod,owner,z),rekord)
  for(const k of [ela,trener,{kod,owner:ela.owner}])assert.equal(await otworz(k.kod,k.owner,z),null)
  assert.equal(await otworz(kod,owner,z.replace(/"t":"./,'"t":"A')===z?z.replace(/"t":"./,'"t":"B'):z.replace(/"t":"./,'"t":"A')),null)
  assert.notEqual(z,await zamknij(kod,owner,rekord),'nowy wektor za każdym razem')
})

test('sesja ginie, logowanie jest osobną stroną: ten sam człowiek dostaje szkic, a treść nie leży jawnie w karcie',async()=>{
  const x=karta()
  await x.wejdz(osoba('ania'))
  assert.equal(x.widac,null)
  await x.s.pamietaj(rekord)
  x.kto=null
  assert.equal(x.s.utrata(rekord),true)
  await chwila()
  assert.doesNotMatch([...x.m.values()].join(),/Szafir|Wiadomo/)
  x.strona()
  await x.wejdz(osoba('ania'))
  assert.deepEqual([x.widac?.ekran,x.widac?.niepewny,x.s.jest()],['Wiadomości',false,true])
  assert.equal(x.s.odzyskaj({},{ekran:'Ból i dyskomfort',osoba:null}),'inne miejsce')
  assert.equal(x.s.odzyskaj({},{ekran:'Wiadomości',osoba:'ela'}),'inne miejsce','trener otworzył inną osobę')
  assert.equal(x.s.jest(),true,'pomyłka niczego nie kasuje')
})

test('inne konto, inna rola, wylogowanie, upływ czasu i podłożony zapis kasują szkic bez czytania',async()=>{
  const uzbrojona=async()=>{const x=karta();await x.wejdz(osoba('ania'));await x.s.pamietaj(rekord);x.kto=null;x.s.utrata(rekord);await chwila();return x}
  for(const nowa of [true,false])for(const k of [osoba('ela'),osoba('ania','trener'),osoba('ewa','wlasciciel'),{...osoba('ania'),org:'inny'}]){
    const x=await uzbrojona()
    if(nowa)x.strona()
    await x.wejdz(k)
    assert.deepEqual([x.widac,x.m.size,x.s.jest()],[null,0,false],k.konto+'/'+k.rola)
  }
  let x=await uzbrojona()
  x.s.zapomnij()
  assert.equal(x.m.size,0,'wylogowanie')
  x=await uzbrojona()
  x.teraz+=43200001
  x.strona()
  await x.wejdz(osoba('ania'))
  assert.deepEqual([x.widac,x.m.size],[null,0],'po dwunastu godzinach')
  x=karta()
  x.m.set('one-szkic-pol','{"v":1,"iv":"AAAA","t":"AAAA"}')
  await x.wejdz(osoba('ania'))
  assert.deepEqual([x.widac,x.m.size],[null,0],'śmieci')
})

test('urządzenie wspólne: kopii nie ma wcale, a pamięć otwartej karty trwa pięć minut',async()=>{
  const x=karta()
  x.wspolna=true
  await x.wejdz(osoba('ania'))
  await x.s.pamietaj(rekord)
  x.kto=null
  assert.equal(x.s.utrata(rekord),true)
  await chwila()
  assert.equal(x.m.size,0)
  await x.wejdz(osoba('ania'))
  assert.equal(x.widac?.ekran,'Wiadomości')
  x.kto=null
  x.s.utrata(null)
  x.teraz+=300001
  await x.wejdz(osoba('ania'))
  assert.equal(x.widac,null)
  const w=karta()
  await w.wejdz(osoba('ania'))
  await w.s.pamietaj(rekord)
  w.wspolna=true
  await w.s.pamietaj(rekord)
  assert.equal(w.m.size,0,'przy następnej literze')
  // Ktoś oznaczył urządzenie jako wspólne dopiero teraz: stara kopia znika.
  const y=karta()
  await y.wejdz(osoba('ania'))
  await y.s.pamietaj(rekord)
  assert.equal(y.m.size,1)
  y.wspolna=true
  y.strona()
  await y.wejdz(osoba('ania'))
  assert.equal(y.m.size,0)
})

test('zapisany formularz nie zostawia szkicu, a niepewny zapis pamięta numer do ponowienia',async()=>{
  const x=karta()
  await x.wejdz(osoba('ania'))
  await x.s.pamietaj(rekord)
  assert.equal(x.m.size,1)
  await x.s.pamietaj(null)
  assert.deepEqual([x.m.size,x.s.utrata(null)],[0,false])
  const zapis={podpis:'p',numer:'a'.repeat(32)}
  await x.s.pamietaj(rekord)
  x.kto=null
  x.s.utrata(rekord,true,zapis)
  // Zaraz po sygnale o zmianie dostępu przychodzi jeszcze odpowiedź 401, już bez pól na ekranie.
  assert.equal(x.s.utrata(null),true)
  assert.deepEqual([x.s.jest(),x.s.odzyskaj===undefined],[true,false])
  await chwila()
  x.strona()
  await x.wejdz(osoba('ania'))
  assert.deepEqual([x.widac.niepewny,x.widac.zapis],[true,zapis])
  // To samo bez przeładowania strony: druga utrata nie zapomina, że zapis był niepewny.
  const y=karta()
  await y.wejdz(osoba('ania'))
  await y.s.pamietaj(rekord)
  y.s.utrata(rekord,true,zapis)
  y.s.utrata(null)
  await y.wejdz(osoba('ania'))
  assert.deepEqual([y.widac.niepewny,y.widac.zapis],[true,zapis])
  assert.equal(ownerSzkicu(osoba('ania')),kluczSzkicu(osoba('ania'),1,undefined).owner)
})
