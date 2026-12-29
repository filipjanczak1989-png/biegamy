// Diagnostyka wyłącznie do odczytu. Nie definiuje oczekiwanego progu ani zwycięzcy.
import {dystans} from '../rekordy.mjs'
import {zDziennika} from '../forma.mjs'
console.log('metry;rekordy.mjs;forma.mjs;dystans(metry,1) w teczce')
for(const metry of [21096,21097,21097.5,21098,41995,42195,42501,43038,43039]){
  const forma=zDziennika([{metry,czas:metry>30000?12900:5700,grupa:'bieg',dzien:'2026-03-15'}])
  console.log([String(metry).replace('.',','),dystans(metry)?.[1]??'—',Object.keys(forma)[0]??'—',dystans(metry,1)?.[1]??'—'].join(';'))
}
