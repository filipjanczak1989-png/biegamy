import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {laboratorium} from './heritage/serwer.mjs'
import {adres} from './port.mjs'
test('HTTP, jednorazowe kody, 16 równoległych powtórek, brak podszycia i odebranie sesji',async t=>{
  const {http,wydaj}=laboratorium(undefined,Date.now,{demo:true})
  http.listen(0,'127.0.0.1')
  await once(http,'listening')
  t.after(()=>http.close())
  const origin=adres(http)
  async function api(q,token='',skad=origin){
    const r=await fetch(origin+'/api',{method:'POST',headers:{origin:skad,authorization:token,
      'content-type':'application/json'},body:JSON.stringify(q)})
    return {status:r.status,...await r.json()}
  }
  const login={typ:'wejdz',kto:'demo',kod:wydaj('demo')}
  assert.equal((await api(login,'','null')).status,403)
  const {token}=await api(login)
  assert.equal((await api(login)).status,401)
  assert.equal((await api({typ:'logo',logo:true,kliki:7},token)).status,400)
  const post={typ:'post',widok:'publiczny',klucz:'w',tresc:'tekst'}
  assert.equal((await api({...post,kto:'b2',org:'obcy'},token)).status,400)
  const wyniki=await Promise.all(Array.from({length:16},()=>api(post,token)))
  assert.ok(wyniki.every(w=>w.wpisy.length===1&&w.wpisy[0].autor==='demo'))
  assert.equal((await api({typ:'medal',id:'pionier_biegamy',klucz:'m'},token)).status,400)
  const s=await api({typ:'sport'},token)
  assert.ok(s.historia.some(x=>x.id==='pierwszy_krok'))
  assert.ok(s.katalog.every(b=>!b.bez_reguly&&!b.hidden))
  await api({typ:'wyjdz'},token)
  assert.equal((await api({typ:'stan'},token)).status,401)
})
test('logo liczy czas serwera, dokładnie 5 s wypada z okna, pojedyncza historia',async t=>{
  let teraz=Date.parse('2026-10-12T10:00Z')
  const {http,wydaj}=laboratorium(':memory:',()=>teraz)
  http.listen(0,'127.0.0.1')
  await once(http,'listening')
  t.after(()=>http.close())
  const origin=adres(http)
  let authorization=''
  const api=async q=>(await fetch(origin+'/api',{method:'POST',
    headers:{origin,authorization,'content-type':'application/json'},body:JSON.stringify(q)})).json()
  authorization=(await api({typ:'wejdz',kto:'solo',kod:wydaj('solo')})).token
  const klik=()=>api({typ:'logo'})
  await klik()
  teraz+=5000
  for(let i=0;i<6;i++)assert.deepEqual(await klik(),{})
  assert.equal((await klik()).odkryto,true)
  const s=await api({typ:'sport'})
  assert.deepEqual(s.historia.map(x=>x.id),['easter_egg'])
})
async function serwer(t,opcje={},plik){
  const lab=laboratorium(plik,Date.now,opcje)
  const {http,wydaj}=lab
  http.listen(0,'127.0.0.1')
  await once(http,'listening')
  const zamknij=async()=>{if(http.listening){http.close();await once(http,'close')}}
  t.after(zamknij)
  const origin=adres(http)
  async function api(token,q){
    const r=await fetch(origin+'/api',{method:'POST',headers:{origin,authorization:token,
      'content-type':'application/json'},body:JSON.stringify(q)})
    return {status:r.status,...await r.json()}
  }
  const login=async kto=>(await api('',{typ:'wejdz',kto,kod:wydaj(kto)})).token
  return {...lab,login,api,zamknij}
}
test('bez --demo brak wbudowanych aktywności, żądanie nie wybiera właściciela ani źródła',async t=>{
  const {api,login}=await serwer(t)
  const sesja=await login('demo')
  assert.equal((await api(sesja,{typ:'stan'})).mozePisac,false)
  assert.deepEqual((await api(sesja,{typ:'sport'})).historia,[])
  for(const pole of ['org','konto','wlasciciel','kto','uprawnienia','zrodlo','zmiany','wersja','fakty']){
    assert.equal((await api(sesja,{typ:'sport',[pole]:'inne'})).status,400)
  }
})
test('unieważnienie poprzedniego tokenu, cofnięcie zakresu i cofnięcie sesji przez operatora',async t=>{
  let rewizja=1
  const {api,login,cofnij}=await serwer(t,{uprawnienia:()=>({rewizja,prawa:['spolecznosc']})})
  const stary=await login('demo'),nowy=await login('demo')
  const stan={typ:'stan'}
  assert.equal((await api(stary,stan)).status,401)
  assert.equal((await api(nowy,stan)).status,200)
  assert.equal((await api(nowy,{typ:'sport'})).status,403)
  rewizja++
  assert.equal((await api(nowy,stan)).status,401)
  const inny=await login('solo')
  cofnij('solo')
  assert.equal((await api(inny,stan)).status,401)
})
test('E2E: odczyt portu, korekta, odmowa publikacji, trwała historia i restart HTTP',async t=>{
  const {mkdtempSync}=await import('node:fs')
  const {tmpdir}=await import('node:os')
  const {join}=await import('node:path')
  const plik=join(mkdtempSync(join(tmpdir(),'h-http-')),'proba.db')
  const z={org:'proba',konto:'demo',id:'zdarzenie',wersja:1,zatwierdzona:true,typ:'Spokojny',
    zrodlo:'sprzet',metry:5000,sekundy:1600,utc:Date.now()-10000,aktywna:true}
  const zmiany=[z]
  const opcje={pobierz:k=>({...k,zmiany:k.konto==='demo'?zmiany:[],kompletna:true,wersja:zmiany.length})}
  const a=await serwer(t,opcje,plik)
  const sesja=await a.login('demo'),obcy=await a.login('b2')
  const sport={typ:'sport'},stan={typ:'stan'}
  const pierwszy=await a.api(sesja,sport)
  assert.ok(pierwszy.spelnione.includes('pierwsza_5tka'))
  assert.deepEqual((await a.api(obcy,sport)).historia,[])
  const post={typ:'post',tresc:'Próba',widok:'publiczny',klucz:'raz'}
  const id=(await a.api(sesja,post)).wpisy[0].id
  zmiany.push({...z,wersja:2,metry:500})
  const drugi=await a.api(sesja,sport)
  assert.ok(!drugi.spelnione.includes('pierwsza_5tka'))
  assert.ok(drugi.historia.some(x=>x.id==='pierwsza_5tka'))
  assert.equal((await a.api(sesja,{...post,klucz:'dwa'})).status,403)
  await a.zamknij()
  const b=await serwer(t,opcje,plik)
  assert.equal((await b.api(sesja,stan)).status,401)
  const nowa=await b.login('demo')
  assert.deepEqual((await b.api(nowa,sport)).historia,drugi.historia)
  assert.equal((await b.api(nowa,post)).wpisy[0].id,id)
  zmiany.push({...z,wersja:3,aktywna:false})
  const po=await b.api(nowa,sport)
  assert.equal(po.wersja,3)
  assert.deepEqual(po.spelnione,[])
  assert.deepEqual(po.historia,drugi.historia)
})

test('strona demonstracyjna dostaje każdy moduł, który sama importuje: brakujący plik zatrzymywał logowanie bez słowa',async t=>{
  const {http}=laboratorium(undefined,Date.now,{demo:true})
  http.listen(0,'127.0.0.1')
  await once(http,'listening')
  t.after(()=>http.close())
  const origin=adres(http),czeka=['/'],byly=new Set(czeka)
  while(czeka.length){
    const sciezka=czeka.shift(),r=await fetch(origin+sciezka),kod=await r.text()
    assert.equal(r.status,200,sciezka)
    // Wczytanie na żądanie (import w środku funkcji) ma własną obsługę błędu. Tu liczą się importy, bez których strona nie wstanie.
    for(const [,plik] of sciezka==='/'?kod.matchAll(/<script[^>]+src="([^"]+)"/g):kod.matchAll(/^import [^'\n]*'([^']+)'/gm)){
      const cel=new URL(plik,origin+sciezka).pathname
      if(!byly.has(cel)){byly.add(cel);czeka.push(cel)}
    }
  }
  assert.ok(byly.has('/design3/share.mjs'))
})
