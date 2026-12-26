// Krótka wersja próby niezawodności (hosting/proba-niezawodnosci.mjs): pięć przerw w pracy serwera przy ruchu dwojga trenerów, recepcji i zawodników.
// Pełna, z dziesięcioma, idzie w bramce kandydata.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {swiat,klucz,dzien,DZIS,START} from './studio/swiat-testowy.mjs'

test('zabity serwer, urwane połączenia i praca na kilku urządzeniach: nic się nie gubi i nic nie liczy się dwa razy',()=>{
  const p=spawnSync(process.execPath,['--no-warnings',fileURLToPath(new URL('hosting/proba-niezawodnosci.mjs',import.meta.url)),'--smierci-5','--ziarno-3'],{encoding:'utf8',timeout:240000,windowsHide:true})
  assert.equal(p.status,0,(p.stdout+p.stderr).slice(-3000))
  const kroki=[...p.stdout.matchAll(/^ok  (.+?)(?: · |$)/gm)].map(m=>m[1])
  assert.deepEqual(kroki,['studio gotowe','ruch z awariami','każda potwierdzona rzecz jest zapisana dokładnie raz','miejsca wydane raz','punkty i odznaki jak na serwerze bez awarii','kopia po ruchu odtwarza ten sam stan'])
  const n=/Niezawodność: (\d+) czynności, (\d+) przerw, (\d+) urwanych połączeń/.exec(p.stdout).slice(1).map(Number)
  assert.ok(n[0]>=200&&n[1]===5&&n[2]>=20,'próba była zbyt spokojna: '+n)
})

// W próbie powyżej o tym, która odpowiedź zginie, decyduje los i szybkość komputera. Tu ginie każda: serwer zapisał, a urządzenie pyta drugi raz dokładnie tym samym.
test('zginęła odpowiedź i urządzenie pyta drugi raz: jedna wiadomość, jeden trening, jeden bieg, jedna rezerwacja, a ostatnie miejsce ma jedna osoba',async t=>{
  const x=await swiat(t,{osoby:2}),{s,os}=x
  await s.cmd(x.z.wiola,'las','wlasciciel',{typ:'polacz',zawodnik:'k1',trener:'tomek',klucz:'para'})
  await s.cmd(x.z.k1,'las','zawodnik',{typ:'udziel',odbiorca:'tomek',zakresy:['plan'],klucz:'zgoda'})
  x.odNowa()
  for(const k of ['k1','k2'])await x.karnet(k)
  const ja=await x.sesja('k1'),dwa=async(typ,q)=>[await s.ok(typ,q,ja),await s.ok(typ,q,ja)]
  assert.deepEqual((await dwa('wiadomosc',{klucz:klucz(),tekst:'Jak poszło?'})).map(w=>w.powtorzenie),[false,true])
  assert.equal((await s.ok('skrzynka',{},ja)).wiadomosci.length,1)
  assert.deepEqual((await dwa('zapiszAktywnosc',{id:klucz(),wersja:0,rodzaj:'Trening siłowy',dzien:dzien(-1),minuty:40,metry:null})).map(w=>w.nowy),[true,false])
  // Przed drugą próbą telefon czyta dziennik od nowa, więc wysyła ten sam bieg z nowszą wersją.
  const bieg=async()=>(await s.ok('zapiszReczny',{utc:START-86400000,metry:8000,czas:2700,wersja:(await s.ok('porownaj',{},ja)).wersja,potwierdzam:true},ja)).powtorzenie
  assert.deepEqual([await bieg(),await bieg()],[false,true])
  const q={klucz:klucz(),stanowisko:await x.stanowisko(),dzien:dzien(1),od:'12:00',minuty:60}
  assert.equal((await os('k1','zarezerwujStanowisko',q)).id,(await os('k1','zarezerwujStanowisko',q)).id)
  const ostatnie=await x.zajecia({limit:1})
  await x.zapisz('k1',ostatnie)
  await assert.rejects(x.zapisz('k2',ostatnie),/409/)
  const {wpisy}=await s.ok('mojKalendarz',{},ja)
  assert.deepEqual(wpisy.map(w=>[w.dzien,w.co]),[[DZIS,'zajecia'],[dzien(1),'stanowisko']])
})
