import test from 'node:test'
import assert from 'node:assert/strict'
import {createHmac,generateKeyPairSync,randomUUID,sign,verify,timingSafeEqual} from 'node:crypto'
import {genesis,SYSTEM} from './genesis/genesis.mjs'
import {sesje,sprawdzKontrakt} from './genesis/uwierzytelnienie.mjs'
import {dostawcaBiegaMy,pytanieWydawcy,zestawKluczy} from './genesis/dostawca-biegamy.mjs'

// Potwierdzanie żetonu pytaniem do wydawcy. Atrapa odtwarza reguły GET /user z otwartego kodu Supabase Auth
// (internal/api/auth.go, wersja 2.200.0): podpis kluczem o podanym numerze albo wspólnym sekretem HS256, potem konto,
// sesja i blokada. Wszystkie klucze powstają w tym teście, adres nie istnieje, sieci nie ma.
const t0=Date.UTC(2026,11,22,8),WYDAWCA='https://logowanie.example.test/auth/v1',PUBLICZNY='sb_publishable_proba'
const kod=k=>e=>e.kod===k
const b64=x=>Buffer.from(typeof x==='string'?x:JSON.stringify(x)).toString('base64url')
function supabase({zegar}){
  const sekret='wspolny-sekret-'+randomUUID(),klucze=new Map(),osoby=new Map(),sesjeAuth=new Map(),pytania=[]
  let czynny=null,awaria=null
  function nowyKlucz(stan='standby'){
    const kid=randomUUID()
    klucze.set(kid,{stan,para:generateKeyPairSync('ec',{namedCurve:'P-256'})})
    return kid
  }
  const podpisz=(h,d,kid)=>{
    const t=b64(h)+'.'+b64(d)
    return t+'.'+(kid?sign('sha256',Buffer.from(t),{key:klucze.get(kid).para.privateKey,dsaEncoding:'ieee-p1363'}):createHmac('sha256',sekret).update(t).digest()).toString('base64url')
  }
  function osoba(dane={}){const o={id:randomUUID(),email:'osoba@example.test',...dane};osoby.set(o.id,o);return o}
  function zeton(o,zm={},{sid=null,kid=czynny}={}){
    const teraz=Math.floor(zegar()/1000),session_id=sid??randomUUID()
    if(!sesjeAuth.has(session_id))sesjeAuth.set(session_id,{osoba:o.id,haslo:teraz})
    const d={iss:WYDAWCA,sub:o.id,aud:'authenticated',exp:teraz+3600,iat:teraz,email:o.email,role:'authenticated',aal:'aal1',amr:[{method:'password',timestamp:sesjeAuth.get(session_id).haslo}],session_id,is_anonymous:false,...zm}
    return podpisz(kid?{alg:'ES256',kid,typ:'JWT'}:{alg:'HS256',typ:'JWT'},d,kid)
  }
  function prawdziwy(z){
    const [h,t,p]=z.split('.'),n=JSON.parse(Buffer.from(h,'base64url')),k=klucze.get(n.kid)
    if(k&&k.stan!=='revoked')return n.alg==='ES256'&&verify('sha256',Buffer.from(h+'.'+t),{key:k.para.publicKey,dsaEncoding:'ieee-p1363'},Buffer.from(p,'base64url'))
    if(n.alg!=='HS256'||api.sekretOdwolany)return false
    const a=createHmac('sha256',sekret).update(h+'.'+t).digest(),b=Buffer.from(p,'base64url')
    return a.length===b.length&&timingSafeEqual(a,b)
  }
  async function pobierz(adres,o){
    pytania.push(adres)
    assert.equal(o.redirect,'error')
    if(awaria)return awaria(o)
    const json=(status,x)=>new Response(JSON.stringify(x),{status}),nie=(status,error_code)=>json(status,{code:status,error_code})
    if(o.headers.apikey!==PUBLICZNY)return json(401,{message:'Invalid API key'})
    if(adres===WYDAWCA+'/health')return json(200,{name:'GoTrue'})
    if(adres!==WYDAWCA+'/user')return nie(404,'not_found')
    const z=o.headers.authorization.replace('Bearer ','')
    if(!prawdziwy(z))return nie(403,'bad_jwt')
    const d=JSON.parse(Buffer.from(z.split('.')[1],'base64url')),u=osoby.get(d.sub)
    if(d.exp*1000<=zegar())return nie(403,'bad_jwt')
    if(!u)return nie(403,'user_not_found')
    if(d.session_id&&!sesjeAuth.has(d.session_id))return nie(403,'session_not_found')
    if(d.client_id)return nie(403,'no_authorization')
    if(u.blokada)return nie(403,'user_banned')
    return json(200,{id:u.id,aud:'authenticated',role:'authenticated',email:u.email,is_anonymous:!!u.anonimowa,user_metadata:{role:'admin'}})
  }
  const api={sekret,sekretOdwolany:false,klucze,osoby,sesjeAuth,pytania,osoba,zeton,podpisz,pobierz,nowyKlucz,
    podpisujKluczem(kid){if(czynny)klucze.get(czynny).stan='previously_used';czynny=kid;if(kid)klucze.get(kid).stan='in_use'},
    awaria:fn=>{awaria=fn},wyloguj:o=>{for(const [k,s] of sesjeAuth)if(s.osoba===o.id)sesjeAuth.delete(k)}}
  return api
}
function swiat(t,opcje={}){
  const czas={ms:t0},zegar=()=>czas.ms,auth=supabase({zegar})
  const pytaj=pytanieWydawcy(WYDAWCA,{kluczPubliczny:PUBLICZNY,pobierz:auth.pobierz,zegar,...opcje})
  const d=dostawcaBiegaMy({wydawca:WYDAWCA,pytaj,zegar,kluczPubliczny:PUBLICZNY}),g=genesis(':memory:',{zegar})
  t.after(()=>g.zamknij())
  const s=sesje(g,{dostawcy:[d],zegar})
  const wejdz=async(co,q)=>{const z={dostawca:'biegamy',...q};await s.przygotuj(z);return s[co](z)}
  return {czas,auth,pytaj,d,g,s,wejdz,przyjety:async z=>{await d.potwierdz(z);return d.sprawdz(z)}}
}

test('wspólny sekret HS256: istniejące konto wchodzi do One, a klucz produkcji zostaje, jaki jest',async t=>{
  const x=swiat(t),ola=x.auth.osoba()
  assert.throws(()=>zestawKluczy({keys:[]}),kod(503),'lokalne sprawdzanie nie ma tu czego użyć')
  const pierwszy=x.auth.zeton(ola)
  assert.equal(x.d.sprawdz(pierwszy),null,'bez potwierdzenia wydawcy żeton nic nie znaczy')
  const a=await x.wejdz('zarejestruj',{dowod:pierwszy,nazwa:'Ola'})
  await assert.rejects(x.wejdz('zaloguj',{dowod:pierwszy}),kod(401),'dowód działa raz')
  x.czas.ms+=1000
  assert.equal((await x.wejdz('zaloguj',{dowod:x.auth.zeton(ola)})).konto,a.konto,'to samo konto, bez ponownej rejestracji')
  assert.equal(x.g.kontoPodmiotu('biegamy',ola.id),a.konto)
  assert.ok(x.auth.pytania.every(p=>p===WYDAWCA+'/user'))
  assert.ok(!JSON.stringify(x.g.zdarzenia({limit:100})).includes('example.test'),'adres e-mail z odpowiedzi nie zostaje')
})

test('dostawca z pytaniem do wydawcy spełnia ten sam kontrakt',async()=>{
  for(const klucz of [false,true]){
    const czas={ms:t0},zegar=()=>czas.ms,auth=supabase({zegar})
    if(klucz)auth.podpisujKluczem(auth.nowyKlucz())
    const d=dostawcaBiegaMy({wydawca:WYDAWCA,pytaj:pytanieWydawcy(WYDAWCA,{kluczPubliczny:PUBLICZNY,pobierz:auth.pobierz,zegar}),zegar}),sek=t0/1000
    const p={wazny:auth.zeton(auth.osoba(),{exp:sek+50}),inny:auth.zeton(auth.osoba()),wygasly:auth.zeton(auth.osoba(),{exp:sek-1,iat:sek-100}),
      obcy:[auth.zeton({id:randomUUID(),email:'x'}),supabase({zegar}).zeton(auth.osoba())]}
    for(const z of [p.wazny,p.inny,p.wygasly,...p.obcy])await d.potwierdz(z)
    assert.deepEqual(sprawdzKontrakt(()=>({dostawca:d,teraz:zegar,przesun:ms=>{czas.ms+=ms},...p})),[])
  }
})

test('zmiana klucza podpisu od HS256 do ES256: nikt nie traci dostępu, a odwołany klucz przestaje działać',async t=>{
  const x=swiat(t),ola=x.auth.osoba(),{konto}=await x.wejdz('zarejestruj',{dowod:x.auth.zeton(ola),nazwa:'Ola'})
  const nowy=x.auth.nowyKlucz(),stary=()=>x.auth.zeton(ola,{},{kid:null})
  const wchodzi=async z=>{x.czas.ms+=1000;return (await x.wejdz('zaloguj',{dowod:z()})).konto}
  assert.equal(await wchodzi(()=>x.auth.zeton(ola)),konto,'klucz ES256 czeka, podpisuje jeszcze stary')
  x.auth.podpisujKluczem(nowy)
  assert.equal(await wchodzi(()=>x.auth.zeton(ola)),konto,'podpisuje ES256')
  assert.equal(await wchodzi(stary),konto,'żeton wydany przed zmianą działa do swojego końca')
  x.auth.sekretOdwolany=true
  await assert.rejects(wchodzi(stary),kod(401),'po odwołaniu wspólnego sekretu jego żetony nie przechodzą')
  assert.equal(await wchodzi(()=>x.auth.zeton(ola)),konto)
  // Awaryjna wymiana klucza, na przykład po wycieku.
  const wyciekly=nowy
  x.auth.podpisujKluczem(x.auth.nowyKlucz())
  x.auth.klucze.get(wyciekly).stan='revoked'
  await assert.rejects(wchodzi(()=>x.auth.zeton(ola,{},{kid:wyciekly})),kod(401))
  assert.equal(await wchodzi(()=>x.auth.zeton(ola)),konto)
})

test('unieważnienie u wydawcy: wylogowanie, zmiana hasła, blokada i usunięcie konta działają od razu',async t=>{
  const x=swiat(t),ola=x.auth.osoba(),sid=randomUUID()
  const s=await x.wejdz('zarejestruj',{dowod:x.auth.zeton(ola,{},{sid}),nazwa:'Ola'})
  const przedluz=async dowod=>{await x.s.przygotuj({dostawca:'biegamy',dowod});return x.s.odnow(s.sesja,{dostawca:'biegamy',dowod})}
  x.czas.ms+=25*60000
  assert.equal((await przedluz(x.auth.zeton(ola,{},{sid}))).wygasa,x.czas.ms+30*60000)
  // Zmiana hasła w BiegaMy.run zamyka pozostałe sesje osoby.
  const wydany=x.auth.zeton(ola,{},{sid})
  x.auth.wyloguj(ola)
  await assert.rejects(przedluz(wydany),kod(401),'żeton jeszcze ważny, ale sesji już nie ma')
  x.czas.ms+=31*60000
  assert.throws(()=>x.s.sprawdz(s.sesja),kod(401),'sesja One gaśnie najpóźniej po pół godzinie')
  const nowaSesja=x.auth.zeton(ola)
  ola.blokada=true
  await assert.rejects(x.wejdz('zaloguj',{dowod:nowaSesja}),kod(401))
  ola.blokada=false
  x.auth.osoby.delete(ola.id)
  await assert.rejects(x.wejdz('zaloguj',{dowod:nowaSesja}),kod(401),'konto usunięte')
})

test('odnawianie: tylko ta sama osoba, świeży żeton, najdłużej dwanaście godzin od hasła',async t=>{
  const x=swiat(t),ola=x.auth.osoba(),ewa=x.auth.osoba()
  const s=await x.wejdz('zarejestruj',{dowod:x.auth.zeton(ola),nazwa:'Ola'})
  await x.wejdz('zarejestruj',{dowod:x.auth.zeton(ewa),nazwa:'Ewa'})
  const odnow=async(dowod,zeton=s.sesja)=>{await x.s.przygotuj({dostawca:'biegamy',dowod});return x.s.odnow(zeton,{dostawca:'biegamy',dowod})}
  x.czas.ms+=60000
  await assert.rejects(odnow(x.auth.zeton(ewa)),kod(401),'cudzy żeton nie przedłuża sesji')
  await assert.rejects(odnow(x.auth.zeton(ola),'zmyslona-sesja'),kod(401))
  const raz=x.auth.zeton(ola)
  await odnow(raz)
  await assert.rejects(odnow(raz),kod(401),'ten sam żeton drugi raz')
  const stary=x.auth.zeton(ola)
  x.czas.ms+=6*60000
  await assert.rejects(odnow(stary),kod(401),'żeton sprzed sześciu minut')
  let godziny=0
  while(true){
    x.czas.ms+=20*60000
    try{await odnow(x.auth.zeton(ola))}catch(e){assert.equal(e.kod,401);break}
    godziny=(x.czas.ms-t0)/3600000
    assert.ok(godziny<=12)
  }
  assert.ok(godziny>11.4,'odnawianie trwało '+godziny.toFixed(1)+' h')
  assert.throws(()=>x.s.sprawdz(s.sesja),kod(401))
})

test('podrobione żetony nie przechodzą, a śmieci nie wychodzą do sieci',async t=>{
  const x=swiat(t),ola=x.auth.osoba(),sek=t0/1000,dobry=x.auth.zeton(ola),[h,tresc,p]=dobry.split('.'),d=JSON.parse(Buffer.from(tresc,'base64url'))
  const hs=(naglowek,co,sekret)=>{const y=b64(naglowek)+'.'+b64(co);return y+'.'+createHmac('sha256',sekret).update(y).digest('base64url')}
  // Treść poprawna, podpis nie. Rozstrzyga wydawca.
  for(const z of [hs({alg:'HS256',typ:'JWT'},d,PUBLICZNY),hs({alg:'HS256',typ:'JWT'},d,''),h+'.'+b64({...d,sub:x.auth.osoba().id})+'.'+p,h+'.'+b64({...d,aal:'aal2'})+'.'+p,x.auth.zeton(ola,{client_id:randomUUID()})])
    assert.equal(await x.przyjety(z),null)
  const ile=x.auth.pytania.length
  assert.equal(ile,5)
  // Tu wystarczy treść, więc wydawcy nie pytamy.
  for(const z of ['','a.b.c',b64({alg:'none'})+'.'+tresc+'.',b64({alg:'none',typ:'JWT'})+'.'+tresc+'.AAAA',b64({alg:'HS512'})+'.'+tresc+'.'+p,b64({alg:'HS256',crit:['x']})+'.'+tresc+'.'+p,'x'.repeat(9000),null,5,
    x.auth.zeton(ola,{iss:'https://inny.example.test/auth/v1'}),x.auth.zeton(ola,{role:'service_role'}),x.auth.zeton(ola,{role:'anon'}),x.auth.zeton(ola,{aud:'inna'}),x.auth.zeton(ola,{is_anonymous:true}),
    x.auth.zeton(ola,{sub:'nie-uuid'}),x.auth.zeton(ola,{iat:sek-301}),x.auth.zeton(ola,{exp:sek+7200}),x.auth.zeton(ola,{aal:'aal9'})])assert.equal(await x.przyjety(z),null)
  assert.equal(x.auth.pytania.length,ile)
  // Wydawca potwierdza inną osobę niż w żetonie albo osobę anonimową.
  x.auth.awaria(()=>new Response(JSON.stringify({id:randomUUID()}),{status:200}))
  assert.equal(await x.przyjety(x.auth.zeton(ola)),null)
  x.auth.awaria(()=>new Response(JSON.stringify({id:ola.id,is_anonymous:true}),{status:200}))
  assert.equal(await x.przyjety(x.auth.zeton(ola)),null)
  x.auth.awaria(()=>new Response(JSON.stringify({id:ola.id}),{status:403}))
  assert.equal(await x.przyjety(x.auth.zeton(ola)),null,'odmowa z numerem osoby w treści to nadal odmowa')
})

test('potwierdzenie wydawcy ma krótki termin, a drugiego składnika nie da się zgubić przy odnawianiu',async t=>{
  const x=swiat(t),ola=x.auth.osoba(),dowod=x.auth.zeton(ola)
  assert.ok(await x.przyjety(dowod))
  x.czas.ms+=61000
  assert.equal(x.d.sprawdz(dowod),null,'po minucie trzeba zapytać wydawcę od nowa')
  const z2=(poziom)=>x.auth.zeton(ola,{aal:poziom})
  await x.wejdz('zarejestruj',{dowod:z2('aal2'),nazwa:'Ola'})
  x.czas.ms+=1000
  const s=await x.wejdz('zaloguj',{dowod:z2('aal2')})
  const odnow=async z=>{x.czas.ms+=1000;const q={dostawca:'biegamy',dowod:z()};await x.s.przygotuj(q);return x.s.odnow(s.sesja,q)}
  await assert.rejects(odnow(()=>z2('aal1')),kod(401),'żeton bez drugiego składnika nie przedłuża sesji, która go miała')
  assert.equal((await odnow(()=>z2('aal2'))).konto,s.konto)
  assert.equal(x.s.sprawdz(s.sesja).poziom,'aal2')
})

test('awaria wydawcy to nie jest zły dowód: 503, bez zapamiętania, z zapasem na próby',async t=>{
  const x=swiat(t),ola=x.auth.osoba(),q=()=>({dostawca:'biegamy',dowod:x.auth.zeton(ola),nazwa:'Ola'})
  const odpowiedzi={siec:()=>{throw Error('sieć')},awaria:()=>new Response('',{status:500}),limit:()=>new Response('{}',{status:429}),adres:()=>new Response('{}',{status:404}),
    uspiony:()=>new Response('{}',{status:540}),pusta:()=>new Response(null,{status:200}),ogromna:()=>new Response('x'.repeat(300000),{status:200})}
  for(const [nazwa,fn] of Object.entries(odpowiedzi)){
    x.auth.awaria(fn)
    await assert.rejects(x.wejdz('zarejestruj',q()),kod(503),nazwa)
  }
  x.auth.awaria(()=>new Response('nie json',{status:200}))
  await assert.rejects(x.wejdz('zarejestruj',q()),kod(401),'odpowiedź bez numeru osoby niczego nie potwierdza')
  x.auth.awaria(()=>{throw Error('sieć')})
  assert.equal(await x.pytaj.zdrowie(),false)
  x.auth.awaria(null)
  assert.deepEqual([await x.pytaj.zdrowie(),x.pytaj.stan()],[true,{kluczy:1,udane:t0}])
  assert.ok((await x.wejdz('zarejestruj',q())).konto)
})

test('limity: zalew żetonów nie obciąża wydawcy, a po minucie miejsce wraca',async t=>{
  const x=swiat(t,{naMinute:5,naraz:2}),ola=x.auth.osoba()
  let pusc
  x.auth.awaria(()=>new Promise(ok=>{pusc=()=>ok(new Response('{}',{status:403}))}))
  const pierwszy=x.d.potwierdz(x.auth.zeton(ola,{phone:'1'})),pusc1=pusc,drugi=x.d.potwierdz(x.auth.zeton(ola,{phone:'2'})),pusc2=pusc
  // Trzecie ma dostać odmowę od razu. Gdyby poszło do wydawcy, nikt by mu nie odpowiedział, więc test nie czeka na limit czasu.
  let budzik
  const cisza=new Promise(ok=>{budzik=setTimeout(ok,2000,'pytanie poszło do wydawcy')})
  try{await assert.rejects(Promise.race([x.d.potwierdz(x.auth.zeton(ola,{phone:'3'})),cisza]),kod(429),'najwyżej dwa pytania naraz')}finally{clearTimeout(budzik)}
  pusc1();pusc2()
  await Promise.all([pierwszy,drugi])
  x.auth.awaria(null)
  for(let i=4;i<7;i++)await x.d.potwierdz(x.auth.zeton(ola,{phone:String(i)}))
  await assert.rejects(x.d.potwierdz(x.auth.zeton(ola,{phone:'9'})),kod(429))
  x.czas.ms+=60001
  assert.ok(await x.przyjety(x.auth.zeton(ola)))
})

test('konfiguracja: klucz tajny zatrzymuje start, sposób sprawdzania musi być jeden',()=>{
  const rola=r=>'x.'+b64({role:r})+'.y'
  for(const k of ['sb_secret_abc','SB_SECRET_abc',rola('service_role'),'',null,undefined])assert.throws(()=>pytanieWydawcy(WYDAWCA,{kluczPubliczny:k}),kod(503),String(k))
  assert.ok(pytanieWydawcy(WYDAWCA,{kluczPubliczny:rola('anon')}))
  assert.throws(()=>pytanieWydawcy('http://logowanie.example.test/auth/v1',{kluczPubliczny:PUBLICZNY}),kod(503))
  const pytaj=pytanieWydawcy(WYDAWCA,{kluczPubliczny:PUBLICZNY}),zrodlo={zestaw:()=>new Map()}
  for(const o of [{},{pytaj,zrodlo},{pytaj,kluczPubliczny:'sb_secret_x'}])assert.throws(()=>dostawcaBiegaMy({wydawca:WYDAWCA,...o}),kod(503))
  for(const pole of ['zmianaHasla','noweKonto'])for(const adres of ['http://biegamy.example.test/haslo','javascript:alert(1)','//biegamy.example.test',5])assert.throws(()=>dostawcaBiegaMy({wydawca:WYDAWCA,pytaj,[pole]:adres}),kod(503),pole+' '+adres)
  assert.equal(dostawcaBiegaMy({wydawca:WYDAWCA,pytaj,noweKonto:'https://biegamy.example.test/index.html#dolacz'}).publiczne.noweKonto,'https://biegamy.example.test/index.html#dolacz')
  assert.equal(typeof dostawcaBiegaMy({wydawca:WYDAWCA,pytaj}).potwierdz,'function')
  assert.equal(dostawcaBiegaMy({wydawca:WYDAWCA,zrodlo}).potwierdz,undefined)
})
