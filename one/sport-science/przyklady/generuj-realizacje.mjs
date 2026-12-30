// Przykład kontraktu realizacji: 5 km z planowanych 8 km. Uruchomienie z katalogu one/sport-science: node przyklady/generuj-realizacje.mjs
// Wejście ma postać jednostek z One (tydzienPlanu po rozliczeniu przez wykonanie.mjs). Dane syntetyczne.
import {writeFileSync} from 'node:fs'
import {rozliczenie,rozliczJednostke,KONTRAKT_PLANU} from '../plan.mjs'
export const JEDNOSTKI=[
  {id:1000000001,data:'2026-12-21',typ:'Spokojny bieg',metry:8000,cel:{metry:8000,sekundy:null},stan:'wykonany',wykonanie:{metry:5000,sekundy:1700,procent:{metry:62.5,sekundy:null}}},
  {id:1000000002,data:'2026-12-22',typ:'Spokojny bieg',metry:10000,cel:{metry:10000,sekundy:null},stan:'wykonany',wykonanie:{metry:10000,sekundy:3300,procent:{metry:100,sekundy:null}}},
  {id:1000000003,data:'2026-12-23',typ:'Spokojny bieg',metry:6000,cel:{metry:6000,sekundy:null},stan:'zaplanowany'}]
export const przyklad=()=>JSON.parse(JSON.stringify({kontrakt:KONTRAKT_PLANU,uwaga:'5 km z planowanych 8 km: jednostka jest wykonana, a dystans zrealizowany w 62,5%. Tydzień: 2 z 2 jednostek (100%) i 15 km z 18 km (83,3%).',
  wejscie:JEDNOSTKI,jednostka:rozliczJednostke(JEDNOSTKI[0]),tydzien:rozliczenie(JEDNOSTKI,'2026-12-21','2026-12-27')}))
if(process.argv[1]?.endsWith('generuj-realizacje.mjs'))writeFileSync(new URL('./realizacja-5-z-8.json',import.meta.url),JSON.stringify(przyklad(),null,1)+'\n')
