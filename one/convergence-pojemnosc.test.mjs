import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {SYSTEM} from './genesis/genesis.mjs'
import {srodowisko} from './convergence/srodowisko.mjs'

// Setna osoba pracuje tak samo jak pierwsza. One dawał miejsce stu sesjom i dwucyfrowym numerom profili (Astra Cloud, ZG3 i ZG4).
test('ponad sto osób naraz i trzycyfrowe numery profili: wejście, import i restart',async t=>{
  const ILE=130,s=srodowisko(t,{docelowy:true}),osoby=Array.from({length:ILE},(_,i)=>'osoba'+i)
  await s.start(g=>{
    g.utworzKonto(SYSTEM,{id:'szef',nazwa:'Szef'})
    g.utworzOrganizacje(SYSTEM,{id:'las',nazwa:'Las',wlasciciel:'szef'})
    for(const id of osoby){
      g.zarejestruj(SYSTEM,{id,nazwa:id,dostawca:'test',podmiot:id})
      g.nadajRole('szef',{org:'las',konto:id,rola:'zawodnik'})
    }
  })
  const wejdz=async id=>(await s.toz(await s.zetonDla(id),{typ:'wejdz',org:'las',rola:'zawodnik'})).sesja
  const sesje=await Promise.all(osoby.map(wejdz))
  assert.deepEqual(await Promise.all(sesje.map(async x=>(await s.ok('kontekst',{},x)).konto)),osoby,'każda sesja należy do swojej osoby i nikogo nie wyparła')
  const db=new DatabaseSync(s.pliki.heritage,{readOnly:true}),numer=id=>db.prepare("SELECT nr FROM one_profile WHERE org='las' AND konto=?").get(id).nr
  const ostatnia=osoby.toSorted((a,b)=>numer(a)-numer(b)).at(-1)
  assert.ok(numer(ostatnia)>99)
  db.close()
  const importuj=async id=>{
    const x=sesje[osoby.indexOf(id)]
    await s.ok('importuj',{},x)
    await s.ok('rozstrzygnij',{wersja:1,decyzja:'duplikat'},x)
    return (await s.her(x,{typ:'sport'})).historia
  }
  const przed=await importuj(ostatnia)
  assert.ok(przed.length)
  await s.stop()
  await s.start()
  const po=await wejdz(ostatnia)
  assert.deepEqual((await s.her(po,{typ:'sport'})).historia,przed)
  // Jedno konto nie zajmie miejsc wszystkim: jedenasta sesja zamyka jego najstarszą, a cudzych nie rusza.
  const obca=await wejdz('osoba0'),zeton=await s.zetonDla('osoba1'),moje=[]
  for(let i=0;i<11;i++)moje.push((await s.toz(zeton,{typ:'wejdz',org:'las',rola:'zawodnik'})).sesja)
  const zyje=async id=>(await s.surowe('kontekst',{},id)).s===200
  assert.deepEqual([await zyje(moje[0]),await zyje(moje[1]),await zyje(moje[10]),await zyje(obca)],[false,true,true,true])
})
