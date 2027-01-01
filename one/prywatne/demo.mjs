// Dane przykładowe: zawodniczka Ola i trener Tomasz, oboje zmyśleni. Pięć tygodni treningów kończy się dziś, więc ekrany nigdy nie są z innego miesiąca.
// Wszystko powstaje tymi samymi poleceniami, którymi posługuje się człowiek. Osobny katalog, żadnego związku z prawdziwymi kontami.
import {existsSync,mkdirSync,renameSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {bezCzekania} from '../convergence/bez-czekania.mjs'
import {totp} from '../convergence/wydawca-probny.mjs'
bezCzekania()
const Prawdziwy=Date,DZIEN=86400000;let przesun=0
globalThis.Date=class Date extends Prawdziwy{constructor(...a){super(...(a.length?a:[Prawdziwy.now()+przesun]))}static now(){return Prawdziwy.now()+przesun}}
const {uruchom,uklad}=await import('./start.mjs'),{czytajKonta,zapiszKonta}=await import('./konta.mjs')
const cel=process.argv[2];if(!cel)process.exit(2)
const praca=join(cel,'.w-budowie');rmSync(praca,{recursive:true,force:true});mkdirSync(praca,{recursive:true})
const HASLO='przyklad-biegamy',dzis=Prawdziwy.now(),na=ms=>{przesun=ms-Prawdziwy.now()}
const dzien=ms=>new Prawdziwy(ms).toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'}),osmaRano=d=>Prawdziwy.parse(d+'T06:10:00Z')
na(dzis-36*DZIEN)
const s=await uruchom(praca,{port:0,portLogowania:0,commit:'demonstracja'}),origin=s.adres
const poslij=async(adres,metoda,tresc,n={})=>{const r=await fetch(adres,{method:metoda,headers:{origin,'content-type':'application/json',...n},...(tresc?{body:JSON.stringify(tresc)}:{})}),j=await r.json().catch(()=>null);if(!r.ok)throw Error(adres.split('/').at(-1)+' '+r.status+' '+JSON.stringify(tresc)+' '+JSON.stringify(j));return j}
const konto=(sciezka,metoda='POST',tresc={},z)=>poslij(s.adresLogowania+sciezka,metoda,tresc,{apikey:s.wydawca.kluczPubliczny,...(z?{authorization:'Bearer '+z}:{})})
const v1=(typ,q,r={})=>poslij(origin+'/v1','POST',{typ,q,...r})
function osoba(nazwa){
  const o={nazwa,async zaloz(){Object.assign(o,await konto('/konta','POST',{nazwa,haslo:HASLO}));return o.wejdz(true)},
    async zeton(){let j=await konto('/token?grant_type=password','POST',{email:o.login,password:HASLO});if(o.sekret){przesun+=31000;const f=j.user.factors[0].id,c=await konto('/factors/'+f+'/challenge','POST',{},j.access_token);j=await konto('/factors/'+f+'/verify','POST',{challenge_id:c.id,code:totp(o.sekret,Date.now())},j.access_token)}return j.access_token},
    async wejdz(nowa=false,rola='zawodnik'){const dowod=await o.zeton(),w=await v1('wejscie',nowa?{typ:'zarejestruj',dostawca:'biegamy',dowod,nazwa}:{typ:'zaloguj',dostawca:'biegamy',dowod});Object.assign(o,{numer:w.konto,tozsamosc:w.zeton});return o.rola(rola)},
    async rola(rola){o.sesja=(await v1('wejscie',{typ:'wejdz',zeton:o.tozsamosc,org:'dom',rola})).sesja;return o},
    async ok(typ,q={}){const {rewizja}=await v1('kontekst',{},{sesja:o.sesja});return v1(typ,q,{sesja:o.sesja,rewizja})},
    wejscie:q=>v1('wejscie',{zeton:o.tozsamosc,...q}),gen:q=>v1('wejscie',{typ:'polecenie',zeton:o.tozsamosc,org:'dom',rola:'zawodnik',q})}
  return o
}
const bieg=async(o,d,metry,tempo,rodzaj)=>o.ok('zapiszReczny',{utc:osmaRano(d),metry,czas:Math.round(metry/1000*tempo),wersja:(await o.ok('porownaj')).wersja,potwierdzam:true,...(rodzaj?{rodzaj}:{})})
const ola=await osoba('Ola').zaloz(),tomasz=await osoba('Tomasz').zaloz()
for(const o of [ola,tomasz])await o.ok('heritage',{typ:'profil',nazwa:o.nazwa,widok:'prywatny',klucz:'demo'}).catch(()=>{})
await ola.wejscie({typ:'domPopros',kogo:tomasz.numer});await tomasz.wejscie({typ:'domOdpowiedz',od:ola.numer,tak:true})
{const z=await tomasz.zeton(),f=await konto('/factors','POST',{factor_type:'totp',friendly_name:'Telefon'},z),c=await konto('/factors/'+f.id+'/challenge','POST',{},z);await konto('/factors/'+f.id+'/verify','POST',{challenge_id:c.id,code:totp(f.totp.secret,Date.now())},z);tomasz.sekret=f.totp.secret}
await ola.wejdz();await ola.gen({typ:'udziel',odbiorca:tomasz.numer,zakresy:['plan','treningi'],klucz:'demo-zgoda'});await ola.rola('zawodnik')
// Tydzień od poniedziałku: wtorek, czwartek, sobota, niedziela.
const TYDZIEN={2:['Spokojny bieg',6000,352],4:['Bieg ciągły',7000,318],6:['Spokojny bieg',5000,360],0:['Długi bieg',12000,368]}
let wersja=0
for(let n=35;n>=-6;n--){
  const ms=dzis-n*DZIEN,d=dzien(ms),dt=new Prawdziwy(d+'T12:00:00Z').getUTCDay(),t=TYDZIEN[dt]??(n===0?TYDZIEN[2]:undefined),fala=[1,1.08,1.15,.8,1.05][Math.floor((35-n)/7)%5]
  if(n>=0)na(n?Prawdziwy.parse(d+'T17:30:00Z'):dzis)
  if(!t)continue
  const metry=Math.round(t[1]*fala/100)*100
  await tomasz.wejdz(false,'trener')
  const w=await tomasz.ok('zlecBieg',{cel:ola.numer,id:null,wersja,data:d,typ:t[0],metry,...(dt===0?{opis:'Równo, tempo rozmowy.'}:{})}).catch(async()=>tomasz.ok('zlecBieg',{cel:ola.numer,id:null,wersja,data:d,typ:t[0],metry}));wersja++;void w
  // Co siódmy trening wypada, jak w życiu. Dzisiejszy czeka, żeby było co wpisać.
  if(n>0&&n%7!==3){await ola.wejdz();await bieg(ola,d,Math.round(metry*(.97+(n%5)*.015)),t[2]+(n%4)*3,t[0]==='Długi bieg'?'Długi':undefined).catch(()=>bieg(ola,d,metry,t[2]))}
  if(n>0&&dt!==6){await tomasz.wejdz();await bieg(tomasz,d,8000+(n%5)*700,305+(n%3)*4)}
}
na(dzis)
await ola.wejdz();const r=await ola.ok('rozmowy',{}).catch(()=>null);void r
await s.stop()
const plik=uklad(praca).konta,k=czytajKonta(plik)
k.przyklady=[{login:ola.login,nazwa:'Ola',opis:'Zawodniczka. Pięć tygodni treningów, plan od Tomasza i dzisiejszy dzień do uzupełnienia.',haslo:HASLO},{login:tomasz.login,nazwa:'Tomasz',opis:'Trener Oli i zawodnik. Żeby zobaczyć rolę trenera, wejdź w „Moje konto” i wybierz „Przełącz”.',haslo:HASLO,sekret:tomasz.sekret}]
zapiszKonta(plik,k);rmSync(plik+'.poprzedni',{force:true})
for(const n of ['dane','kopie','kopie.klucz'])if(existsSync(join(praca,n))){rmSync(join(cel,n),{recursive:true,force:true});renameSync(join(praca,n),join(cel,n))}
rmSync(praca,{recursive:true,force:true})
console.log('Gotowe. Treningów: '+wersja)
process.exit(0)
