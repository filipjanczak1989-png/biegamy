// One po przejściu z syntetycznej bazy BiegaMy.run, z prawdziwym gospodarzem i próbnym wydawcą logowania. Do prób w przeglądarce i do obejrzenia.
// Pierwsza linia to adres, druga: wydawca i konta. Kończy się razem z wejściem standardowym, a dane znikają.
import {randomBytes} from 'node:crypto'
import {join} from 'node:path'
import {wydawcaProbny,nowySekret} from '../convergence/wydawca-probny.mjs'
import {gospodarz} from '../hosting/gospodarz.mjs'
import {przedStartem} from '../hosting/kopie.mjs'
import {OSOBY,uid} from './stara-probna.mjs'
import {ath,scena} from './swiat-probny.mjs'
import {wczytaj} from './wczytaj.mjs'

const teraz=Date.now()-3600000,s=scena({teraz}),katalog=s.nowy(),kopie=join(s.dir,'kopie')
let usluga=null,wydawca=null
try{
  przedStartem({katalog,kopie})
  await wczytaj({paczka:s.eksportuj(teraz).paczka,katalog,wlasciciel:ath('trener')})
  const nowe=[['ala',OSOBY.ala],['bartek',OSOBY.bartek],['celina',OSOBY.celina],['trener',OSOBY.trener],['zwykla',22]]
  const konta=Object.fromEntries(nowe.map(([n,nr])=>[n,{id:uid(100000+nr),email:n+'@example.test',haslo:'proba-'+randomBytes(9).toString('base64url'),nazwa:n,rola:'zawodnik',...(n==='trener'?{totp:nowySekret()}:{})}]))
  wydawca=wydawcaProbny(Object.values(konta),{dozwolone:o=>o==='http://127.0.0.1:'+usluga?.port})
  const adres=await wydawca.start()
  usluga=await gospodarz({tryb:'proba',katalog,kopie,logowanie:{wydawca:adres,klucz:wydawca.kluczPubliczny},pisz:()=>{}})
  console.log('http://127.0.0.1:'+usluga.port)
  console.log(JSON.stringify({wydawca:adres,konta}))
}catch(e){s.zamknij();throw e}
process.stdin.once('end',async()=>{await usluga.stop();await wydawca.zamknij();s.zamknij();process.exit(0)})
process.stdin.resume()
