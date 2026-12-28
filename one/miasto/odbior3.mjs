// Wyłącznie lokalny scenariusz testowy, osobna baza dla każdego rozmiaru.
import test from 'node:test'
import {join} from 'node:path'
import {homedir} from 'node:os'
import {mkdirSync} from 'node:fs'
import {createInterface} from 'node:readline'
import {miasto} from './fabianka.mjs'
test('Siedem dni · syntetyczne konta',async t=>{
  const osob=Number(process.argv[2]||5)
  if(![1,5,10,20,30,50,100].includes(osob))throw Error('Podaj 1, 5, 10, 20, 30, 50 lub 100')
  const dir=join(homedir(),'.biegamy-lab','odbior4-'+osob)
  mkdirSync(dir,{recursive:true,mode:0o700})
  const start=Date.UTC(2026,11,21,12)
  const {s}=await miasto(t,5,dir,null,true,0,true,true,{start,osob})
  for(const [id,nazwa] of [['id7','Ola'],['id11','Kasia']]){
    const u=await s.zaloguj(id,'bm','zawodnik')
    await s.her(u,{typ:'profil',klucz:'profil',nazwa,widok:'publiczny'})
  }
  console.log(s.adres()+'/')
  console.log('Dane testowe. Pierwszy bieg = puste konto, Siła = Ola z trenerem, Południe = Kasia. Wpisz kolejny numer dnia (2–7).')
  let dzien=1
  const wejscie=createInterface({input:process.stdin})
  wejscie.on('line',x=>{
    if(Number(x)===dzien+1&&dzien<7){
      t.mock.timers.setTime(start+dzien++*86400000)
      console.log('Dzień',dzien,new Date().toISOString())
    }
  })
  await new Promise(resolve=>process.once('SIGINT',resolve))
  wejscie.close()
})
