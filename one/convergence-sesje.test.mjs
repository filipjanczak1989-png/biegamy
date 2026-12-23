import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {gospodarz} from './hosting/gospodarz.mjs'
import {totp,wydawcaProbny,nowySekret} from './convergence/wydawca-probny.mjs'

// Droga osoby z kontem BiegaMy.run: logowanie, odnawianie, wylogowanie i unieważnienie, na prawdziwym serwerze One
// i próbnym wydawcy. Domyślnie wydawca podpisuje wspólnym sekretem HS256, tak jak starsze projekty Supabase.
const MIN=60000
async function swiat(t,opcje={}){
  const osoby=[{email:'ola@example.test',haslo:'haslo-oli',nazwa:'Ola',rola:'zawodnik'},{email:'ewa@example.test',haslo:'haslo-ewy',nazwa:'Ewa',rola:'zawodnik'},{email:'aga@example.test',haslo:'haslo-agi',nazwa:'Aga',rola:'trener',totp:nowySekret()}]
  const czas={skok:0},zegar=()=>Date.now()+czas.skok
  const w=wydawcaProbny(osoby,{algorytm:'HS256',zegar,...opcje}),adres=await w.start(),dir=mkdtempSync(join(tmpdir(),'sesje-'))
  let u
  t.after(async()=>{
    try{await u?.stop()}finally{await w.zamknij();rmSync(dir,{recursive:true,force:true})}
  })
  u=await gospodarz({tryb:'proba',katalog:join(dir,'bazy'),kopie:join(dir,'kopie'),logowanie:{wydawca:adres,klucz:w.kluczPubliczny,zmianaHasla:'https://biegamy.example.test/login.html'},zegar,pisz(){}})
  const auth=async(sciezka,tresc,zeton)=>{const r=await fetch(adres+sciezka,{method:'POST',headers:{apikey:w.kluczPubliczny,'content-type':'application/json',...(zeton?{authorization:'Bearer '+zeton}:{})},body:JSON.stringify(tresc)});return {s:r.status,j:await r.json().catch(()=>null)}}
  const o='http://127.0.0.1:'+u.port
  const post=async(typ,q={},sesja,rewizja)=>{const r=await fetch(o+'/v1',{method:'POST',headers:{origin:o,'content-type':'application/json'},body:JSON.stringify({typ,q,sesja,rewizja})});return {s:r.status,j:await r.json().catch(()=>null)}}
  const wejscie=q=>post('wejscie',q)
  const haslo=async(email,h)=>{const r=await auth('/token?grant_type=password',{email,password:h});assert.equal(r.s,200);return r.j}
  const odswiez=async s=>{const r=await auth('/token?grant_type=refresh_token',{refresh_token:s.refresh_token});return r.s===200?r.j:null}
  return {w,u,czas,auth,post,wejscie,haslo,odswiez,adres}
}
test('sesja One przedłuża się świeżym żetonem, a kończy razem z sesją BiegaMy.run',async t=>{
  const x=await swiat(t),s=await x.haslo('ola@example.test','haslo-oli')
  const l=await x.wejscie({typ:'zarejestruj',dostawca:'biegamy',dowod:s.access_token,nazwa:'Ola'})
  assert.equal(l.s,200)
  const {zeton,konto}=l.j
  x.u.g.zalozOrganizacje(konto,{id:'las',nazwa:'Las',trener:true})
  x.u.g.nadajRole(konto,{org:'las',konto,rola:'zawodnik'})
  x.u.odswiez()
  const sesja=(await x.wejscie({typ:'wejdz',zeton,org:'las',rola:'zawodnik'})).j.sesja
  const kres=async()=>(await x.post('kontekst',{},sesja)).j.wygasa
  const pierwszy=await kres()
  x.czas.skok+=20*MIN
  const drugi=await x.odswiez(s),odn=q=>x.wejscie({typ:'odnow',zeton,dostawca:'biegamy',...q})
  const w=await odn({dowod:drugi.access_token})
  assert.equal(w.s,200)
  assert.ok(await kres()>=pierwszy+19*MIN,'otwarta strona One żyje dalej')
  assert.equal((await odn({dowod:drugi.access_token})).s,401,'ten sam żeton drugi raz')
  const ewa=await x.haslo('ewa@example.test','haslo-ewy')
  assert.equal((await odn({dowod:ewa.access_token})).s,401,'żeton innej osoby')
  assert.equal((await x.wejscie({typ:'odnow',zeton,dostawca:'biegamy'})).s,400)
  // Zmiana hasła w BiegaMy.run: ani nowego żetonu, ani użycia starego.
  const jeszczeWazny=(await x.odswiez(drugi)).access_token
  x.w.zmienHaslo('ola@example.test','nowe-haslo')
  assert.equal(await x.odswiez(drugi),null)
  assert.equal((await odn({dowod:jeszczeWazny})).s,401)
  assert.equal((await x.wejscie({typ:'ja',zeton})).s,200,'otwarta sesja dobiega końca')
  x.czas.skok+=31*MIN
  assert.equal((await x.wejscie({typ:'ja',zeton})).s,401)
  const nowa=await x.haslo('ola@example.test','nowe-haslo')
  assert.equal((await x.wejscie({typ:'zaloguj',dostawca:'biegamy',dowod:nowa.access_token})).j.konto,konto,'po zmianie hasła to samo konto One')
})

test('wylogowanie zamyka też otwarte strony One, a jedno konto nie zajmie wszystkich miejsc',async t=>{
  const x=await swiat(t),s=await x.haslo('ola@example.test','haslo-oli')
  const {zeton,konto}=(await x.wejscie({typ:'zarejestruj',dostawca:'biegamy',dowod:s.access_token,nazwa:'Ola'})).j
  x.u.g.zalozOrganizacje(konto,{id:'las',nazwa:'Las',trener:true})
  x.u.g.nadajRole(konto,{org:'las',konto,rola:'zawodnik'})
  x.u.odswiez()
  const otworz=async()=>(await x.wejscie({typ:'wejdz',zeton,org:'las',rola:'zawodnik'})).j.sesja,zyje=async id=>(await x.post('kontekst',{},id)).s===200
  const sesje=[]
  for(let i=0;i<11;i++)sesje.push(await otworz())
  assert.deepEqual([await zyje(sesje[0]),await zyje(sesje[1]),await zyje(sesje[10])],[false,true,true],'najstarsza z jedenastu ustępuje')
  const druga=(await x.wejscie({typ:'zaloguj',dostawca:'biegamy',dowod:(await x.haslo('ola@example.test','haslo-oli')).access_token})).j.zeton
  const obok=(await x.wejscie({typ:'wejdz',zeton:druga,org:'las',rola:'zawodnik'})).j.sesja
  assert.equal((await x.wejscie({typ:'wyloguj',zeton})).s,200)
  assert.deepEqual([await zyje(sesje[10]),await zyje(obok)],[false,true],'drugie urządzenie pracuje dalej')
})

test('drugi składnik: odnowienie nie obniża poziomu, a ES256 i HS256 działają tak samo',async t=>{
  for(const algorytm of ['HS256','ES256']){
    const x=await swiat(t,{algorytm}),s=await x.haslo('aga@example.test','haslo-agi'),aga=x.w.konta().find(k=>k.email==='aga@example.test')
    const c=await x.auth('/factors/czynnik-'+aga.id+'/challenge',{},s.access_token)
    const mocny=(await x.auth('/factors/czynnik-'+aga.id+'/verify',{challenge_id:c.j.id,code:totp(aga.totp,Date.now())},s.access_token)).j
    const {zeton}=(await x.wejscie({typ:'zarejestruj',dostawca:'biegamy',dowod:mocny.access_token,nazwa:'Aga'})).j
    assert.equal((await x.wejscie({typ:'ja',zeton})).j.wzmocnione,true)
    const samoHaslo=await x.haslo('aga@example.test','haslo-agi')
    assert.equal((await x.wejscie({typ:'odnow',zeton,dostawca:'biegamy',dowod:samoHaslo.access_token})).s,401)
    const swiezy=await x.odswiez(mocny)
    assert.equal((await x.wejscie({typ:'odnow',zeton,dostawca:'biegamy',dowod:swiezy.access_token})).s,200)
    assert.equal((await x.wejscie({typ:'ja',zeton})).j.wzmocnione,true)
  }
})

test('wydawca nie odpowiada: czytelny błąd zamiast złego hasła, nadzór to widzi, otwarte sesje działają',async t=>{
  const x=await swiat(t),s=await x.haslo('ola@example.test','haslo-oli')
  const {zeton}=(await x.wejscie({typ:'zarejestruj',dostawca:'biegamy',dowod:s.access_token,nazwa:'Ola'})).j,ewa=await x.haslo('ewa@example.test','haslo-ewy')
  assert.deepEqual((await x.wejscie({typ:'dostawcy'})).j.dostawcy[0].publiczne,{wydawca:x.adres,klucz:x.w.kluczPubliczny,zmianaHasla:'https://biegamy.example.test/login.html'})
  await x.w.zamknij()
  assert.equal((await x.wejscie({typ:'zarejestruj',dostawca:'biegamy',dowod:ewa.access_token,nazwa:'Ewa'})).s,503)
  assert.equal((await x.wejscie({typ:'ja',zeton})).s,200)
  assert.equal((await x.wejscie({typ:'zaloguj',dostawca:'biegamy',dowod:'smiec'})).s,401,'zły kształt nie pyta wydawcy')
  x.czas.skok+=61*MIN
  assert.ok(x.u.sprawdz().uwagi.includes('logowanie nie odpowiada'))
})
