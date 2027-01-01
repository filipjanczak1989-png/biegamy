import test from 'node:test'
import assert from 'node:assert/strict'
import {totp,nowySekret,wydawcaProbny} from './convergence/wydawca-probny.mjs'

// Moduł logowania z przeglądarki uruchomiony na próbnym wydawcy. Pamięć karty i urządzenia są zastępcze.
const magazyn=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>void m.set(k,String(v)),removeItem:k=>void m.delete(k),klucze:()=>[...m.keys()]}}
// Object.keys na prawdziwej pamięci przeglądarki oddaje zapisane klucze.
const przegladarka=m=>new Proxy(m,{ownKeys:()=>m.klucze(),getOwnPropertyDescriptor:()=>({enumerable:true,configurable:true})})
globalThis.sessionStorage=przegladarka(magazyn())
globalThis.localStorage=przegladarka(magazyn())
const {dowodBiegaMy,drugiSkladnik,pamiec,swiezyDowod,zakonczSesje}=await import('./convergence/logowanie.mjs')
async function swiat(t,osoby){
  const czas={skok:0},w=wydawcaProbny(osoby,{zegar:()=>Date.now()+czas.skok}),wydawca=await w.start()
  t.after(()=>w.zamknij())
  return {w,czas,d:{wydawca,klucz:w.kluczPubliczny}}
}
const poziom=z=>z&&JSON.parse(Buffer.from(z.split('.')[1],'base64url')).aal

test('trener z dwoma urządzeniami loguje się kodem z każdego z nich',async t=>{
  // BiegaMy.run prosi trenerów o dwa urządzenia właśnie po to, żeby zgubienie jednego nie zamknęło konta.
  const telefon=nowySekret(),zapasowy=nowySekret(),{w,d}=await swiat(t,[{email:'aga@example.test',haslo:'haslo-agi',nazwa:'Aga',rola:'trener',totp:[telefon,zapasowy]}]),q={email:'aga@example.test',haslo:'haslo-agi'}
  for(const [nazwa,sekret] of [['pierwsze',telefon],['drugie',zapasowy]])assert.equal(poziom((await dowodBiegaMy(d,{...q,kod:totp(sekret,Date.now())})).dowod),'aal2',nazwa)
  const otwarte=w.otwarteSesje(),zly=['000000','111111','222222'].find(k=>![telefon,zapasowy].some(s=>[-30000,0,30000].some(o=>totp(s,Date.now()+o)===k)))
  await assert.rejects(dowodBiegaMy(d,{...q,kod:zly}),{message:'Nieprawidłowy kod z aplikacji.'})
  await assert.rejects(dowodBiegaMy(d,q),{message:'To konto ma drugi składnik. Podaj kod z aplikacji.',kodPotrzebny:true})
  assert.equal(w.otwarteSesje(),otwarte,'nieudana próba nie zostawia otwartej sesji')
})

test('drugi składnik: moduł z BiegaMy.run włącza go w One, sesja dostaje wyższy poziom, a urządzenia można usuwać',async t=>{
  await import('../js/mfa.mjs')
  const M=globalThis.BM_MFA,{w,czas,d}=await swiat(t,[{email:'ola@example.test',haslo:'haslo-oli',nazwa:'Ola',rola:'zawodnik'}]),kod=s=>totp(s,Date.now()+czas.skok)
  // Dwie sesje tej samej osoby: na innym urządzeniu i ta, którą pamięta karta.
  w.samoHaslo('ola@example.test')
  const s=await dowodBiegaMy(d,{email:'ola@example.test',haslo:'haslo-oli'})
  pamiec.zapisz(s.odswiezenie,false)
  await swiezyDowod(d)
  const nowe=[],sb=drugiSkladnik(d,{poKodzie:x=>void nowe.push(x)})
  assert.deepEqual(await M.stan(sb),{obecny:'aal1',nastepny:'aal1',czynniki:[]})
  await assert.rejects(sb.potwierdz('123456'),{message:'To konto nie ma jeszcze aplikacji z kodami.'})
  const z=await M.rozpocznijZapis(sb,'')
  assert.ok(z.ok,z.blad)
  assert.match(z.qr,/^data:image\/svg\+xml;charset=utf-8,%3Csvg/)
  assert.deepEqual(await M.zweryfikuj(sb,z.id,'000000'),{ok:false,blad:'Zły kod. Sprawdź, czy godzina w telefonie ustawia się automatycznie, i wpisz najnowszy kod.'})
  // Porzucone, niepotwierdzone urządzenie nie zamyka drogi osobie, która go nie dokończyła.
  const bezKodu=await dowodBiegaMy(d,{email:'ola@example.test',haslo:'haslo-oli'})
  assert.equal(poziom(bezKodu.dowod),'aal1')
  await bezKodu.zakoncz()
  assert.deepEqual([(await M.zweryfikuj(sb,z.id,kod(z.sekret))).ok,nowe.map(poziom)],[true,['aal2']])
  assert.equal((await M.stan(sb)).obecny,'aal2')
  assert.equal(w.otwarteSesje(),1,'sesje bez kodu kończą się razem z włączeniem')
  czas.skok+=60000
  assert.equal(poziom((await swiezyDowod(d))?.dowod??''),'aal2','po minucie odświeżanie działa dalej i zachowuje poziom')
  const drugie=await M.rozpocznijZapis(sb,'')
  // Wolna sieć: między potwierdzeniem kodu a odświeżeniem mija kilkanaście sekund. Poprzedni żeton jest już wtedy nieważny.
  const zwykly=globalThis.fetch
  globalThis.fetch=async(adres,o)=>{const r=await zwykly(adres,o);if(String(adres).endsWith('/verify'))czas.skok+=15000;return r}
  try{assert.ok((await M.zweryfikuj(sb,drugie.id,kod(drugie.sekret))).ok)}finally{globalThis.fetch=zwykly}
  assert.ok(pamiec.jest(),'sesja trwa dalej')
  // Dwa potwierdzenia na początku tej samej sekundy.
  await new Promise(r=>setTimeout(r,1000-(Date.now()+czas.skok)%1000))
  await sb.potwierdz(kod(drugie.sekret))
  await sb.potwierdz(kod(drugie.sekret))
  assert.equal(new Set(nowe.map(x=>x.split('.')[1])).size,4,'One przyjmuje każdy dowód raz, także z tej samej sekundy')
  assert.deepEqual((await M.stan(sb)).czynniki.map(c=>[c.nazwa,c.zweryfikowany]),[['Urządzenie 1',true],['Urządzenie 2',true]])
  // Sesja z samego hasła: urządzeń nie zmieni, dopóki nie poda kodu. Kod z drugiego urządzenia też wystarcza.
  pamiec.zapisz(w.samoHaslo('ola@example.test'),false)
  await swiezyDowod(d)
  assert.equal((await M.stan(sb)).obecny,'aal1')
  assert.match((await M.usunCzynnik(sb,z.id)).blad,/wymaga zalogowania kodem/)
  await sb.potwierdz(kod(drugie.sekret))
  assert.deepEqual([(await M.stan(sb)).obecny,(await M.usunCzynnik(sb,z.id)).ok,(await M.stan(sb)).czynniki.length],['aal2',true,1])
  await assert.rejects(sb.potwierdz('000000'),{message:'Nieprawidłowy kod z aplikacji.'})
})

test('ponowne potwierdzenie osoby nie gubi jej sesji: wylogowanie zamyka właściwą',async t=>{
  const {w,d}=await swiat(t,[{email:'ola@example.test',haslo:'haslo-oli',nazwa:'Ola',rola:'zawodnik'}]),q={email:'ola@example.test',haslo:'haslo-oli'}
  const s=await dowodBiegaMy(d,q)
  pamiec.zapisz(s.odswiezenie,true)
  await (await dowodBiegaMy(d,q)).zakoncz()
  assert.equal(w.otwarteSesje(),1)
  await zakonczSesje(d)
  assert.deepEqual([w.otwarteSesje(),pamiec.jest()],[0,false])
})

test('pod dawnym adresem One używa sesji starej aplikacji, a stara aplikacja po powrocie dalej ją zna',async t=>{
  const {w,czas,d}=await swiat(t,[{email:'ola@example.test',haslo:'haslo-oli',nazwa:'Ola',rola:'zawodnik'}]),K='sb-127-auth-token'
  const popros=async(typ,q)=>(await fetch(d.wydawca+'/token?grant_type='+typ,{method:'POST',headers:{apikey:d.klucz,'content-type':'application/json'},body:JSON.stringify(q)})).json()
  const dawna=await popros('password',{email:'ola@example.test',password:'haslo-oli'}),stara=()=>JSON.parse(localStorage.getItem(K))
  pamiec.usun()
  assert.equal(pamiec.jest(),false)
  localStorage.setItem(K,JSON.stringify(dawna))
  // Hasło mogło być podane dawno temu. Nic innego na telefonie nie mówi, kim jest ta osoba.
  czas.skok+=90*86400000
  assert.ok(pamiec.jest())
  const swieza=await swiezyDowod(d)
  assert.ok(swieza.dowod&&swieza.nazwa==='Ola')
  assert.deepEqual([stara().user.id,stara().access_token===swieza.dowod,stara().refresh_token===dawna.refresh_token,localStorage.getItem('one-konto')],[dawna.user.id,true,false,null],'ten sam zapis w tym samym miejscu, tylko nowszy')
  // Stara aplikacja po powrocie odnawia tę samą sesję.
  czas.skok+=3600000
  const poPowrocie=await popros('refresh_token',{refresh_token:stara().refresh_token})
  assert.equal(poPowrocie.user.id,dawna.user.id)
  localStorage.setItem(K,JSON.stringify(poPowrocie))
  // Cudzy projekt Supabase i uszkodzony zapis niczego nie zmieniają.
  assert.equal(await swiezyDowod({...d,wydawca:d.wydawca.replace('127.0.0.1','localhost')}),null)
  await zakonczSesje(d)
  assert.deepEqual([localStorage.getItem(K),w.otwarteSesje()],[null,0],'wylogowanie w One kończy też sesję starej aplikacji')
  localStorage.setItem(K,'{uszkodzone')
  assert.deepEqual([pamiec.jest(),await swiezyDowod(d)],[false,null])
  pamiec.usun()
})

test('sesja z One ma pierwszeństwo przed dawną, a odmowa dostawcy czyści telefon',async t=>{
  const {w,d}=await swiat(t,[{email:'ola@example.test',haslo:'haslo-oli',nazwa:'Ola',rola:'zawodnik'},{email:'ewa@example.test',haslo:'haslo-ewy',nazwa:'Ewa',rola:'zawodnik'}]),K='sb-127-auth-token'
  localStorage.setItem(K,JSON.stringify({refresh_token:w.samoHaslo('ola@example.test')}))
  // Na wspólnym telefonie loguje się ktoś inny. Dawna sesja poprzedniej osoby znika razem z tym logowaniem.
  const ewa=await dowodBiegaMy(d,{email:'ewa@example.test',haslo:'haslo-ewy'})
  pamiec.zapisz(ewa.odswiezenie,false)
  assert.deepEqual([localStorage.getItem(K),(await swiezyDowod(d)).nazwa],[null,'Ewa'])
  pamiec.usun()
  localStorage.setItem(K,JSON.stringify({refresh_token:'niewazny'}))
  assert.equal(await swiezyDowod(d),null)
  assert.equal(localStorage.getItem(K),null)
})

test('PA2 • HTTPS nigdy nie przekierowuje hasła do One, a połączony telefon hasła nie wysyła wcale',async t=>{
  const poprzednia=Object.getOwnPropertyDescriptor(globalThis,'location')
  t.after(()=>{if(poprzednia)Object.defineProperty(globalThis,'location',poprzednia)
    else delete globalThis.location})
  globalThis.location={protocol:'https:'}
  const adres='http://127.0.0.1:8123/auth/v1',sciezka='/token?grant_type=password'
  const zadania=[]
  t.mock.method(globalThis,'fetch',async(url,o)=>{
    zadania.push([url,o.credentials,o.redirect])
    return new Response('{}',{status:401})
  })
  for(const wydawca of [adres,'https://login.example.test/auth/v1'])for(const bramaParowania of [undefined,false,true]){
    await assert.rejects(dowodBiegaMy({wydawca,bramaParowania},{email:'a@example.test',haslo:'syntetyczne'}))
    assert.deepEqual(zadania.splice(0),[[wydawca+sciezka,'omit','error']])
  }
  await assert.rejects(dowodBiegaMy({parowanie:true}),/nie jest już połączony/)
  assert.deepEqual(zadania.splice(0).map(([url,,przekierowanie])=>[url,przekierowanie]),[['/para/dowod','error']])
})
