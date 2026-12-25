// One po przejściu z syntetycznej bazy BiegaMy.run, z prawdziwym gospodarzem i próbnym wydawcą logowania. Do prób w przeglądarce i do obejrzenia.
// Dane są zakotwiczone w chwili startu, a ona zależy od zegara procesu. Próba podaje go sama: BM_TERAZ i „--import” convergence/zegar-proby.mjs.
// Pierwsza linia to adres, druga: wydawca, konta i dzień, od którego liczą się dane (ten sam, w którym rusza próba). Kończy się razem z wejściem standardowym, a dane znikają.
import {readFile} from 'node:fs/promises'
import {randomBytes} from 'node:crypto'
import {join} from 'node:path'
import {wydawcaProbny,nowySekret} from '../convergence/wydawca-probny.mjs'
import {gospodarz} from '../hosting/gospodarz.mjs'
import {przedStartem} from '../hosting/kopie.mjs'
import {OSOBY,dzienOd,uid} from './stara-probna.mjs'
import {ath,scena} from './swiat-probny.mjs'
import {wczytaj} from './wczytaj.mjs'

// Paczka sprzed godziny, ale z tego samego dnia: po północy plan „na jutro” wypadałby dla próby dzisiaj.
const [godz,min,sek]=new Date().toLocaleTimeString('sv-SE',{timeZone:'Europe/Warsaw'}).split(':').map(Number)
const teraz=Date.now()-Math.min(3600,godz*3600+min*60+sek)*1000,s=scena({teraz}),katalog=s.nowy(),kopie=join(s.dir,'kopie')
let usluga=null,wydawca=null
try{
  przedStartem({katalog,kopie})
  const {paczka}=s.eksportuj(teraz)
  const wpis=paczka.dane.wpisy.find(w=>w.zdjecie_sciezka)
  const odczytajMedia=({magazyn,autor,sciezka})=>magazyn==='wpisy-zdjecia'&&autor===wpis.athlete_id&&sciezka===wpis.zdjecie_sciezka
    ?readFile(new URL('../widoki/konta.jpg',import.meta.url)):null
  await wczytaj({paczka,katalog,wlasciciel:ath('trener'),odczytajMedia})
  const nowe=[['ala',OSOBY.ala],['bartek',OSOBY.bartek],['celina',OSOBY.celina],['trener',OSOBY.trener],['zwykla',22]]
  const konta=Object.fromEntries(nowe.map(([n,nr])=>[n,{id:uid(100000+nr),email:n+'@example.test',haslo:'proba-'+randomBytes(9).toString('base64url'),nazwa:n,rola:'zawodnik',...(n==='trener'?{totp:nowySekret()}:{})}]))
  wydawca=wydawcaProbny(Object.values(konta),{dozwolone:o=>o==='http://127.0.0.1:'+usluga?.port})
  const adres=await wydawca.start()
  usluga=await gospodarz({tryb:'proba',beta:'Zamknięta Beta',zDokumentami:true,katalog,kopie,logowanie:{wydawca:adres,klucz:wydawca.kluczPubliczny},pisz:()=>{}})
  console.log('http://127.0.0.1:'+usluga.port)
  console.log(JSON.stringify({wydawca:adres,konta,dzienDanych:dzienOd(teraz,0)}))
}catch(e){s.zamknij();throw e}
process.stdin.once('end',async()=>{await usluga.stop();await wydawca.zamknij();s.zamknij();process.exit(0)})
process.stdin.resume()
