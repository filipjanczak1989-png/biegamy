// Serwer do prób przeglądarkowych: katalog tymczasowy, dane syntetyczne, lokalny dostawca testowy.
// Druga linia wyjścia to dowody logowania dla kont próbnych i dwóch nowych osób. Każdy dowód działa raz.
// Z argumentem --konta działa logowanie kontem BiegaMy.run u próbnego wydawcy, w trybie docelowym, bez dostawcy testowego.
// Z argumentem --beta ekrany i dziennik zachowują się jak w Becie: bez próbnych biegów i bez słów o danych testowych.
// Z argumentem --bez-plikow operator nie dopuścił zapisu z plików do dziennika. Tak dziś startuje Beta.
// Z argumentem --regulamin wejście wymaga przyjęcia regulaminu Bety, a dokumenty są na stronach. Są też trzy osobne pytania o dane o zdrowiu.
// Z argumentem --zegarek działa próbny intervals.icu na tym komputerze, ze zmyślonymi treningami. Trzecia linia to jego adres.
import {biegZTelefonu} from './bieg-z-telefonu.mjs'
import {mkdtempSync,rmSync} from 'node:fs'
import net from 'node:net'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {tmpdir} from 'node:os'
import {randomBytes} from 'node:crypto'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {serwer} from '../serwer.mjs'
import {klub} from '../klub.mjs'
import {archiwum} from '../archiwum.mjs'
import {seriaSQLite} from '../seria-sqlite.mjs'
import {dane} from '../dane.mjs'
import {genesis,SYSTEM} from '../genesis/genesis.mjs'
import {zOne,wykonaj} from '../genesis/migracja.mjs'
import {tozsamosc} from './tozsamosc.mjs'
import {przydzialProfili} from './profile.mjs'
import {wygaszanie} from './wygaszanie.mjs'
import {pakietyOrganizacji} from './pakiety.mjs'
import {decyzjaImportu} from '../genesis/most-fit.mjs'
import {sesje,dostawcaTestowy,wydajKody} from '../genesis/uwierzytelnienie.mjs'
import {dostawcaBiegaMy,zrodloKluczy,pobieranieKluczy} from '../genesis/dostawca-biegamy.mjs'
import {wydawcaProbny,nowySekret} from './wydawca-probny.mjs'
import {daneOsobowe} from './dane-osobowe.mjs'
import {odlozOdwolanie,zegarekIntervals} from './intervals.mjs'
import {intervalsProbny,treningiProbne} from './intervals-probny.mjs'
import {dokumenty} from './dokumenty.mjs'

const konta=process.argv.includes('--konta')
// Z kontami rejestracja jest zamknięta, jak w Becie: opis niesie cztery zaproszenia, po jednym dla każdej próbnej osoby.
let miejsca=null
const dir=mkdtempSync(join(tmpdir(),'centrum-'))
const g=genesis(join(dir,'genesis.sqlite'))
wykonaj(g,{...zOne(dane,{wlasciciele:{klub:'solo'}}),syntetyczne:true})
g.nadajRole('demo',{org:'bm',konto:'solo',rola:'trener'})
// Dopuszczona jest tylko organizacja bm. Panel musi pokazać oba stany.
if(!process.argv.includes('--bez-plikow'))g.dopusc(SYSTEM,{org:'bm',bramka:'import-fit',tryb:'syntetyczny',powod:'próba panelu'})
const znane=['demo','b2','solo','f1','operator']
const pliki=Object.fromEntries(['klub','heritage','proba','serie'].map(n=>[n,join(dir,n+'.sqlite')]))
let dostawca,opis,wydawca=null
if(konta){
  // Osoby, które mają już konto BiegaMy.run. Hasła i sekret drugiego składnika powstają tutaj i giną z procesem.
  const osoby=[['ania@example.test','Ania Zawodniczka','zawodnik'],['ela@example.test','Ela Zawodniczka','zawodnik'],['piotr@example.test','Piotr Trener','trener'],['wiola@example.test','Wiola Właścicielka','trener']]
    .map(([email,nazwa,rola])=>({email,nazwa,rola,haslo:'proba-'+randomBytes(9).toString('base64url'),...(rola==='trener'?{totp:nowySekret()}:{})}))
  wydawca=wydawcaProbny(osoby,{dozwolone:o=>o==='http://127.0.0.1:'+http?.address()?.port})
  const adres=await wydawca.start(),zrodlo=zrodloKluczy({pobierz:pobieranieKluczy(adres,{laboratorium:true})})
  await zrodlo.odswiez()
  dostawca=dostawcaBiegaMy({wydawca:adres,zrodlo,laboratorium:true,kluczPubliczny:wydawca.kluczPubliczny})
  miejsca=g.wstepy(SYSTEM).zajete+osoby.length
  opis={wydawca:adres,konta:osoby,zaproszenia:wydajKody(g,osoby.length,miejsca)}
}else{
  dostawca=dostawcaTestowy()
  for(const konto of znane)g.powiazKonto(SYSTEM,{konto,dostawca:'test',podmiot:'sub-'+konto})
  opis=Object.fromEntries([...znane,'nowa','druga'].map(k=>[k,Array.from({length:6},()=>dostawca.wystaw('sub-'+k,{waznosc:3600000}))]))
}
let icu=null,ustawienia=null,port=0,straznik=null
if(process.argv.includes('--zegarek')){
  icu=intervalsProbny()
  const wolny=net.createServer().listen(0,'127.0.0.1')
  await once(wolny,'listening')
  port=wolny.address().port
  wolny.close()
  await icu.start()
  treningiProbne(icu)
  ustawienia={klient:icu.klient,sekret:icu.sekret,powrot:'http://127.0.0.1:'+port+'/zegarek',klucz:randomBytes(32),adresy:icu.adresy()}
}
const heritage=new DatabaseSync(pliki.heritage)
var http=serwer(archiwum(pliki.proba),seriaSQLite(pliki.serie),undefined,undefined,klub(pliki.klub,{...(process.argv.includes('--telefon')?{biegZTelefonu:biegZTelefonu({laczenie:false})}:{}),dopuszczona:k=>decyzjaImportu(g,k).ok,...(ustawienia?{zegarek:h=>straznik=zegarekIntervals(ustawienia,{laboratorium:true})(h)}:{})}),null,heritage,
  tozsamosc(g,dane,{demo:true,beta:process.argv.includes('--beta')?'Zamknięta Beta':null,dokumenty:process.argv.includes('--regulamin')?dokumenty():null,numer:przydzialProfili(heritage),wygaszanie:wygaszanie(),pakiety:pakietyOrganizacji(heritage,dane.katalog),osobowe:daneOsobowe(g,{pliki,przedUsunieciem:k=>ustawienia&&odlozOdwolanie(pliki.klub,ustawienia.klucz,k)}),
    uwierzytelnienie:sesje(g,{dostawcy:[dostawca],laboratorium:!konta,miejsca})}),null,{wieslaw:process.env.BM_BEZ_WIESLAWA!=='1'&&!process.argv.includes('--bez-wieslawa')})
http.listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+http.address().port+'\n'+JSON.stringify(opis)+(icu?'\n'+icu.adresy().zgoda.replace('/oauth/authorize',''):'')))
process.stdin.once('end',async()=>{await straznik?.zatrzymaj();http.closeAllConnections();http.close(async()=>{await wydawca?.zamknij();await icu?.zamknij();rmSync(dir,{recursive:true,force:true});process.exit(0)})})
// Polecenia dla próby kont: zmiana hasła i blokada u próbnego wydawcy, tak jakby zrobiła je osoba albo obsługa w BiegaMy.run.
if(wydawca)createInterface({input:process.stdin}).on('line',t=>{
  const [co,email,...reszta]=t.split(' ')
  if(co==='haslo')wydawca.zmienHaslo(email,reszta.join(' '))
  if(co==='sesje')console.log(wydawca.otwarteSesje())
})
// Próba zegarka: ktoś przesuwa o trzy godziny albo usuwa n-ty od końca bieg w swoim intervals.icu.
else if(icu)createInterface({input:process.stdin}).on('line',t=>{
  const [co,atleta,n]=t.split(' '),w=[...icu.osoba(atleta).aktywnosci.values()].filter(a=>a.type==='Run').sort((a,b)=>b.start_date.localeCompare(a.start_date))[n]
  if(co==='usun')icu.usun(atleta,w.id)
  if(co==='przesun'){const ms=Date.parse(w.start_date)-3*3600000;icu.zmien(atleta,w.id,{start_date:new Date(ms).toISOString(),start_date_local:new Date(ms).toLocaleString('sv-SE',{timeZone:w.timezone}).replace(' ','T')})}
  console.log(w.id)
})
else process.stdin.resume()
