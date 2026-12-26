// Kreator klubu, warianty i raport wykorzystania.
import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat,klucz} from './studio/swiat-testowy.mjs'
import {FUNKCJE,PAKIETY_CHMURY} from './studio/produkt.mjs'

const G=Array(7).fill([360,1320]),Q={wzor:'studio',lokalizacje:[{nazwa:'Studio Brzeg',adres:'ul. Brzozowa 1',otwarte:G}],marka:{kolor:'#e8561e',powitanie:'Dzień dobry!',haslo:''},dokumenty:true}
test('podgląd pokazuje dokładnie to, co powstanie, i niczego nie zapisuje. Drugi raz nic się nie dubluje',async t=>{
  const x=await swiat(t,{osoby:1}),{os,odmowa}=x,ile=async()=>{const o=await os('wiola','obiekt');return [o.lokalizacje.length,o.sale.length,o.stanowiska.length,(await os('wiola','oferta')).length]}
  const przed=await ile(),p=await os('wiola','kreatorKlubu',{...Q,sprawdz:true})
  assert.equal(p.zapisano,false);assert.deepEqual(await ile(),przed);assert.ok(p.dodano.stanowiska>3&&p.dodano.dokumenty===2);assert.match(p.pominiete[0],/^Marka/)
  const z=await os('wiola','kreatorKlubu',{...Q,sprawdz:false});assert.deepEqual(z.dodano,p.dodano);assert.equal((await os('wiola','obiekt')).lokalizacje[0].nazwa,'Studio Brzeg')
  assert.deepEqual((await os('wiola','kreatorKlubu',{...Q,sprawdz:false})).dodano,{lokalizacje:0,sale:0,stanowiska:0,oferta:0,dokumenty:0})
  assert.match((await os('k1','mojeDokumenty'))[0].tresc,/PRZYKŁAD DO SPRAWDZENIA/)
  await odmowa(400,'wiola','kreatorKlubu',{...Q,lokalizacje:[{...Q.lokalizacje[0],otwarte:[[600,500],...G.slice(1)]}],sprawdz:true});await odmowa(403,'max','kreatorKlubu',{...Q,sprawdz:true})
  // Odmowa w połowie cofa wszystko.
  const stan=await ile();await odmowa(409,'wiola','kreatorKlubu',{...Q,lokalizacje:Array.from({length:20},(_,i)=>({nazwa:'Brzeg '+(i+2),adres:'ul. Leśna '+i,otwarte:G})),sprawdz:false});assert.deepEqual(await ile(),stan)
})
test('warianty: każdy następny zawiera poprzedni, nie ma ceny ani zakupu, a raport mówi, czego klub nie używa',async t=>{
  for(let i=1;i<4;i++)assert.ok(PAKIETY_CHMURY[i-1].funkcje.every(f=>PAKIETY_CHMURY[i].funkcje.includes(f)))
  assert.deepEqual([...PAKIETY_CHMURY[3].funkcje].sort(),Object.keys(FUNKCJE).sort())
  const x=await swiat(t,{osoby:1}),{os,odmowa}=x,w=await os('wiola','warianty')
  assert.equal(w.sprzedaz,false);assert.doesNotMatch(JSON.stringify(w),/\d+ ?zł|"cena"/);assert.deepEqual(w.warianty.map(v=>v.nazwa),['Studio Start','Studio Pro','Studio Smart','Studio Enterprise']);assert.ok(w.warianty.every(v=>v.miesci===true&&v.ryzyka.length&&v.sprzet))
  await odmowa(403,'max','warianty')
  await x.karnet('k1');await x.wejdz('k1')
  const l=await x.stanowisko('Smart Mirror 1','lustro');await os('k1','zacznijSesjeSily',{klucz:klucz(),stanowisko:l})
  const r=await os('wiola','raportWykorzystania');assert.deepEqual([r.wejsc,r.osob,r.szczyt],[1,1,10]);assert.equal(r.funkcje.find(f=>f.id==='sila').uzyto,1);assert.equal(r.funkcje.find(f=>f.id==='arena').uzyto,0);assert.doesNotMatch(JSON.stringify(r),/Osoba|k1/)
  // Pakiet operatora zamyka siłę i Wiesława także na urządzeniu.
  const e=await x.maszyna('lustro',l);await x.operator()
  await os('nadzor','przydzielPakiet',{org:'las',pakiet:'studio-start',wersja:0});x.odNowa()
  await odmowa(403,'wiola','kreatorKlubu',{...Q,lokalizacje:['Brzeg','Las'].map((nazwa,i)=>({nazwa:'Studio '+nazwa,adres:'ul. Leśna '+i,otwarte:G})),sprawdz:true},/Kilka lokalizacji/)
  await odmowa(403,'k1','mojaSila');assert.equal((await e.proba('sesja',{co:'gosc'})).s,403)
})
