// Bramka uprawnień Studio OS. Moduł ma jedno polecenie serwera i ponad dwieście własnych, więc ogólne bramki widzą tylko opakowanie.
// Tu każda rola woła każde z nich na prawdziwym serwerze. Wynik musi się zgadzać z convergence/uprawnienia-studio.json: kto przechodzi
// sprawdzenie roli i kto widzi dane klientki. Nowe polecenie bez wpisu, otwarte dla kolejnej roli albo pokazujące więcej zatrzymuje próbę.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {klub} from './klub.mjs'
import {swiat,klucz,dzien,DZIS} from './studio/swiat-testowy.mjs'

const REJESTR=JSON.parse(readFileSync(new URL('convergence/uprawnienia-studio.json',import.meta.url),'utf8'))
const NAZWY=(()=>{const u=klub(':memory:');try{return u.studioOs.nazwy}finally{u.zamknij()}})()
// Klientka K ma podłożone znaczniki. Z to inna klientka tego samego studia, X i Y to właścicielka i klientka drugiego studia.
// F prowadzi księgowość, Q kieruje jedną placówką.
const KTO={W:'wiola',M:'max',R:'rita',A:'adam',S:'serwis',T:'tomek',Z:'k2',K:'k1',F:'fela',Q:'kuba',O:'nadzor',X:'wera',Y:'obca'},ROLE='WMRASTZFQO'
const ZNAK=/ZNAK([A-Z]+)/g

export function porownaj(nazwy,zmierzone,r){
  const bledy=[],bez=(a,b)=>[...a].filter(x=>!b.includes(x)).join('')
  for(const n of nazwy)if(!Object.hasOwn(r.role,n))bledy.push('polecenie Studio OS bez wpisu: '+n+' (zmierzono „'+zmierzone.role[n]+'”)')
  for(const n of new Set([...Object.keys(r.role),...Object.keys(r.widzi)])){
    if(!nazwy.includes(n)){bledy.push('wpis dla polecenia, którego nie ma: '+n);continue}
    const [ma,wpis]=[zmierzone.role[n]??'',r.role[n]??'']
    if(bez(ma,wpis))bledy.push('polecenie otworzyło się dla roli '+bez(ma,wpis)+': '+n)
    if(bez(wpis,ma))bledy.push('wpis nieaktualny, rola '+bez(wpis,ma)+' nie ma wstępu: '+n)
  }
  for(const n of nazwy)for(const kto of Object.keys(KTO)){
    const ma=(zmierzone.widzi[n]?.[kto]??'').split(' ').filter(Boolean),wpis=(r.widzi[n]?.[kto]??'').split(' ').filter(Boolean)
    for(const x of ma)if(!wpis.includes(x))bledy.push('nowe dane klientki dla '+kto+': '+n+' pokazuje „'+x+'”')
    for(const x of wpis)if(!ma.includes(x))bledy.push('próba nie widzi danych, które powinny tam być dla '+kto+': '+n+' „'+x+'”')
  }
  return bledy
}

test('Studio OS: każde polecenie wpuszcza dokładnie role z rejestru, a dane klientki widzi tylko ten, kto ma je widzieć',async t=>{
  const x=await swiat(t,{osoby:2,drugie:true,nazwy:{k1:'Ola ZNAKNAZWISKO'}}),{os,s}=x
  x.z.adam=await s.zarejestruj('adam','Osoba ADAM')
  await s.cmd(x.z.wiola,'las','wlasciciel',{typ:'zapros',konto:'adam',rola:'administrator',klucz:'z-adam'})
  await s.toz(x.z.adam,{typ:'odpowiedz',org:'las',rola:'administrator',tak:true,klucz:'z-adam'})
  for(const o of ['fela','kuba']){
    x.z[o]=await s.zarejestruj(o,'Osoba '+o.toUpperCase())
    await s.cmd(x.z.wiola,'las','wlasciciel',{typ:'zapros',konto:o,rola:'pracownik',klucz:'z-'+o})
    await s.toz(x.z[o],{typ:'odpowiedz',org:'las',rola:'pracownik',tak:true,klucz:'z-'+o})
  }
  for(const [konto,funkcja] of [['fela','ksiegowosc'],['kuba','kierownik']])await os('wiola','przypiszPersonel',{konto,funkcja,lokalizacje:['a'],wersja:0})
  await x.operator()
  const kto=o=>o==='adam'?x.sesja('adam','las','administrator'):['fela','kuba'].includes(o)?x.sesja(o,'las','pracownik'):x.sesja(o)
  // Klientka z karnetem, kartoteką, rezerwacją, zapisem, zajęciami na żywo, treningiem na stanowisku, zgłoszeniem i wiadomością od studia.
  const stanowisko=(await os('wiola','stanowisko',{sala:'a-1',nazwa:'Bieżnia 1',rodzaj:'bieznia'})).id,zywa=klucz()
  for(const k of ['k1','k2'])await x.karnet(k)
  await os('rita','zapiszKartoteke',{konto:'k1',wersja:(await os('rita','kartoteka',{konto:'k1'})).wersja,etykiety:['ZNAKETYKIETA'],uwaga:'ZNAKUWAGA'})
  const zajecia=await x.zajecia({godzina:'10:30',limit:10,prowadzacy:'tomek'}),q={klucz:klucz(),stanowisko,dzien:DZIS,od:'12:00',minuty:60}
  await x.zapisz('k1',zajecia)
  await os('k1','zarezerwujStanowisko',q)
  await os('k1','zglos',{klucz:klucz(),opis:'ZNAKZGLOSZENIE',stanowisko})
  await os('rita','wpusc',{odprawa:(await os('rita','odprawa',{miejsce:'a',konto:'k1'})).odprawa,zajecia})
  await os('max','przydzielTrening',{klucz:klucz(),stanowisko,konto:'k1',scenariusz:'mobilnosc-20'})
  await os('tomek','zacznijZajecia',{klucz:zywa,zajecia,scenariusz:'mobilnosc-20',prowadzi:'trener',tryb:'mieszany'})
  await os('k1','dolaczDoZajec',{id:zywa,zdalnie:false,pseudonim:'ZNAKPSEUDONIM'})
  // Inteligentna siłownia: rozrachunek, identyfikator, zapytanie, arena, ankieta, opiekun, wyjście i bilet do platformy.
  const produkt=(await os('wiola','oferta'))[0].id,ank=klucz(),ar=klucz(),bieznia=(await os('wiola','stanowisko',{sala:'a-1',nazwa:'Bieżnia 2',rodzaj:'bieznia'})).id
  await os('rita','sprzedaz',{klucz:klucz(),konto:'k1',produkt,od:dzien(40)})
  await os('rita','dodajIdentyfikator',{konto:'k1',rodzaj:'rfid',numer:'04A1B2C3'})
  await os('rita','zapiszLead',{klucz:klucz(),nazwa:'ZNAKZAPYTANIE',kontakt:'ZNAKKONTAKT@example.test',zrodlo:'telefon',zgodaKontakt:true,zgodaOferty:false})
  await os('wiola','zapiszAnkiete',{klucz:ank,pytanie:'Czy polecisz studio?',do:dzien(10)})
  await os('k1','odpowiedzAnkieta',{id:ank,ocena:3,uwaga:'ZNAKANKIETA'})
  await os('wiola','przypiszOpiekuna',{konto:'k1',opiekun:'tomek'})
  await os('tomek','otworzArene',{klucz:ar,nazwa:'Jezioro',rodzaj:'wspolna',minuty:20,lokalizacja:'a'})
  await os('k1','dolaczDoAreny',{id:ar,stanowisko:bieznia,cel:3000,pseudonim:'ZNAKPSEUDONIM'})
  const db=new DatabaseSync(s.pliki.klub)
  db.prepare("UPDATE studio_ksiega SET opis='ZNAKROZRACHUNEK' WHERE konto='k1'").run()
  db.prepare("UPDATE studio_karnety SET nazwa='ZNAKKARNET' WHERE konto='k1'").run()
  db.prepare("UPDATE studio_przydzialy SET nazwa='ZNAKTRENING' WHERE konto='k1'").run()
  db.prepare("INSERT INTO studio_komunikaty(org,konto,rodzaj,tekst,cel,czas) VALUES('las','k1','karnet','ZNAKKOMUNIKAT',NULL,1)").run()
  db.close()

  const role={},widzi={},bledy=[],ksztalty=[{},{konto:'k1'},{zajecia},{id:zywa},{lokalizacja:'a'},{miejsce:'a',konto:'k1'},{od:DZIS,do:dzien(7)},{od:dzien(-7),do:dzien(7)},{dzien:DZIS},{id:ar},{temat:'dzien'},{od:DZIS,do:dzien(7),co:'klienci'},{miesiac:'2027-01'},{dni:28},{org:'las'},
    ...['miesiac','wejscia','klienci','karnety','zajecia'].map(rodzaj=>({rodzaj,miesiac:'2027-01'}))]
  for(const typ of NAZWY)for(const [litera,osoba] of Object.entries(KTO)){
    const sesja=await kto(osoba)
    for(const [i,k] of ksztalty.entries()){
      const r=await s.post('studioOs',{typ,...k},sesja)
      if(r.s>=500)bledy.push(typ+' '+litera+' '+JSON.stringify(k)+' → '+r.s)
      if(!i&&ROLE.includes(litera)&&r.s!==403)role[typ]=(role[typ]??'')+litera
      // Rolę sprawdza się przed polami. Kto odbił się od niej bez pól, z polami odbije się tak samo.
      if(!i&&r.s===403&&!r.j?.opis?.includes('pakiet'))break
      const z=[...JSON.stringify(r.j??null).matchAll(ZNAK)].map(m=>m[1].toLowerCase())
      if(z.length){const w=widzi[typ]??={};w[litera]=[...new Set([...(w[litera]??'').split(' ').filter(Boolean),...z])].sort().join(' ')}
    }
  }
  if(process.env.BM_ZAPISZ_REJESTR)(await import('node:fs')).writeFileSync(new URL('convergence/uprawnienia-studio.json',import.meta.url),JSON.stringify({role,widzi},null,1)+'\n')
  assert.deepEqual(bledy,[])
  assert.deepEqual(porownaj(NAZWY,{role,widzi},REJESTR),[])
  for(const n of ['X','Y','O','Z','S'])assert.ok(!Object.entries(REJESTR.widzi).some(([typ,w])=>w[n]&&!(n==='S'&&['wyposazenie','naprawy'].includes(typ))&&!(n==='Z'&&w[n]==='pseudonim')),'rejestr nie może otworzyć danych klientki dla '+n)
})

test('Studio OS, samokontrola: bramka łapie polecenie bez wpisu, otwarte dla nowej roli, martwy wpis i dane pokazane komuś nowemu',()=>{
  const {role,widzi}=REJESTR,zmien=(r={},w={},nazwy=NAZWY)=>porownaj(nazwy,{role:{...role,...r},widzi:{...widzi,...w}},REJESTR).join()
  assert.equal(zmien(),'')
  assert.match(zmien({noweTajne:'WZ'},{},[...NAZWY,'noweTajne']),/bez wpisu: noweTajne \(zmierzono „WZ”\)/)
  assert.match(zmien({kartoteka:'WMRZ'}),/otworzyło się dla roli Z: kartoteka/)
  assert.match(zmien({kartoteka:'WM'}),/rola RQ nie ma wstępu: kartoteka/)
  assert.match(zmien({},{},NAZWY.filter(n=>n!=='kartoteka')),/którego nie ma: kartoteka/)
  assert.match(zmien({},{klienci:{...widzi.klienci,Z:'nazwisko'}}),/nowe dane klientki dla Z: klienci pokazuje „nazwisko”/)
  assert.match(zmien({},{kartoteka:{...widzi.kartoteka,R:'nazwisko'}}),/próba nie widzi danych.*kartoteka „uwaga”/)
})
