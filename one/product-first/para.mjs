// Wyłącznie obsada procesu syntetycznego Director II. Osobne konto i historia.
import {OSOBY,PODOPIECZNI} from '../zywe/obsada.mjs'
if(!process.argv.includes('--director'))throw Error('Wymagany profil Director')
OSOBY.splice(1,0,{id:'kasia',nazwa:'Kasia',role:['zawodnik'],opis:'Zawodniczka. Wspólny bieg z Filipem i Ulica Świetlików.'})
PODOPIECZNI.kasia={tempo:347,pewnosc:.96,cel:38000,tydzien:[
  null,{typ:'Spokojny bieg',metry:6500},null,{typ:'Bieg ciągły',metry:8000},
  null,{typ:'Długi bieg',metry:18000,opis:'Trasa nad jeziorem.'},{typ:'Mobilność',metry:null,minuty:20}
]}
