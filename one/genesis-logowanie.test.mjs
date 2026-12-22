import test from 'node:test'
import assert from 'node:assert/strict'
import {createHmac,createPublicKey,generateKeyPairSync,randomUUID,sign,constants} from 'node:crypto'
import {genesis,SYSTEM} from './genesis/genesis.mjs'
import {sesje,sprawdzKontrakt,poprawnyWynik,dostawcaTestowy,ROLE_WZMOCNIONE} from './genesis/uwierzytelnienie.mjs'
import {dostawcaBiegaMy,zestawKluczy,zrodloKluczy,sprawdzWydawce,pobieranieKluczy} from './genesis/dostawca-biegamy.mjs'

// Wszystkie klucze powstają w tym teście. Adres wydawcy nie istnieje.
const t0=Date.UTC(2026,11,22,8),WYDAWCA='https://logowanie.example.test/auth/v1'
const kod=k=>e=>e.kod===k
const b64=x=>Buffer.from(typeof x==='string'?x:JSON.stringify(x)).toString('base64url')
const para={
  es:generateKeyPairSync('ec',{namedCurve:'P-256'}),rs:generateKeyPairSync('rsa',{modulusLength:2048}),
  obca:generateKeyPairSync('ec',{namedCurve:'P-256'})
}
const jwk=(p,alg,kid)=>({...p.publicKey.export({format:'jwk'}),alg,kid,use:'sig',key_ops:['verify'],ext:true})
const JWKS={keys:[jwk(para.es,'ES256','es-1'),jwk(para.rs,'RS256','rs-1')]}
const OLA='11111111-2222-4333-8444-555555555555',EWA='66666666-7777-4888-8999-aaaaaaaaaaaa'
// Ten sam żeton z podpisem (r, n-s): matematycznie poprawny, a zapisany inaczej.
const N=BigInt('0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551')
function blizniak(zeton){
  const [h,t,p]=zeton.split('.'),b=Buffer.from(p,'base64url')
  return h+'.'+t+'.'+Buffer.concat([b.subarray(0,32),Buffer.from((N-BigInt('0x'+b.subarray(32).toString('hex'))).toString(16).padStart(64,'0'),'hex')]).toString('base64url')
}
function podpisz(tresc,{alg='ES256',kid='es-1',klucz=para.es.privateKey,naglowek={},der=false}={}){
  const h=b64({alg,kid,typ:'JWT',...naglowek}),t=typeof tresc==='string'?tresc:b64(tresc)
  const dane=Buffer.from(h+'.'+t)
  const s=alg==='ES256'?sign('sha256',dane,{key:klucz,dsaEncoding:der?'der':'ieee-p1363'}):sign('sha256',dane,{key:klucz,padding:constants.RSA_PKCS1_PADDING})
  return h+'.'+t+'.'+s.toString('base64url')
}
const sek=t0/1000
const tresc=(zm={})=>{
  const d={iss:WYDAWCA,sub:OLA,aud:'authenticated',exp:sek+3600,iat:sek,email:'ola@example.test',phone:'',role:'authenticated',aal:'aal1',
    amr:[{method:'password',timestamp:sek-5}],session_id:randomUUID(),is_anonymous:false,user_metadata:{full_name:'Ola Próbna'},...zm}
  for(const [k,v] of Object.entries(d))if(v===undefined)delete d[k]
  return d
}
const nowy=(o={})=>{let czas=t0;const d=dostawcaBiegaMy({wydawca:WYDAWCA,zrodlo:JWKS,zegar:()=>czas,...o});return {d,przesun:ms=>{czas+=ms},teraz:()=>czas}}

test('adapter BiegaMy.run spełnia kontrakt dostawcy dla obu algorytmów',()=>{
  for(const k of [{},{alg:'RS256',kid:'rs-1',klucz:para.rs.privateKey}]){
    const probka=()=>{
      const {d,przesun,teraz}=nowy()
      return {dostawca:d,teraz,przesun,wazny:podpisz(tresc({exp:sek+120}),k),inny:podpisz(tresc({sub:EWA}),k),wygasly:podpisz(tresc({exp:sek-1,iat:sek-100}),k),
        obcy:[podpisz(tresc(),{...k,klucz:k.alg?generateKeyPairSync('rsa',{modulusLength:2048}).privateKey:para.obca.privateKey})]}
    }
    assert.deepEqual(sprawdzKontrakt(probka),[])
  }
  const {d}=nowy(),w=d.sprawdz(podpisz(tresc({aal:'aal2'})))
  assert.deepEqual({...w,znak:0},{podmiot:OLA,wygasa:(sek+3600)*1000,poziom:'aal2',kiedy:(sek-5)*1000,znak:0})
  assert.ok(!JSON.stringify(w).includes('ola@example.test')&&!JSON.stringify(w).includes('Próbna'),'adres i nazwa z żetonu nie idą dalej')
  assert.equal(d.laboratoryjny,false)
})

test('podrobione i niepasujące żetony dają null bez wyjątku',()=>{
  const {d}=nowy()
  const pem=para.rs.publicKey.export({type:'spki',format:'pem'})
  const hs=(naglowek,sekret)=>{const x=b64(naglowek)+'.'+b64(tresc());return x+'.'+createHmac('sha256',sekret).update(x).digest('base64url')}
  const dobry=podpisz(tresc()),[h,t,p]=dobry.split('.')
  assert.equal(d.sprawdz(blizniak(dobry)).znak,d.sprawdz(dobry).znak)
  const ABC='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
  // Pełna, poprawna treść z jednym bajtem spoza UTF-8 w polu, którego nie czytamy.
  const bajty=Buffer.from(JSON.stringify(tresc({nazwa:'#'})))
  bajty[bajty.indexOf('"#"')+1]=0xff
  const zle={
    'alg none':b64({alg:'none',kid:'es-1'})+'.'+t+'.','alg none z podpisem':b64({alg:'none',kid:'es-1'})+'.'+t+'.'+p,
    'HS256 kluczem publicznym':hs({alg:'HS256',kid:'rs-1',typ:'JWT'},pem),'HS256 numerem klucza':hs({alg:'HS256',kid:'es-1'},'es-1'),
    'poprawny podpis przy zadeklarowanym none':podpisz(tresc(),{naglowek:{alg:'none'}}),
    'poprawny podpis przy zadeklarowanym innym algorytmie':podpisz(tresc(),{naglowek:{alg:'RS256'}}),
    'poprawny podpis przy zadeklarowanym HS256':podpisz(tresc(),{naglowek:{alg:'HS256'}}),
    'niekanoniczny zapis podpisu':h+'.'+t+'.'+p.slice(0,-1)+ABC[ABC.indexOf(p.at(-1))^1],
    'algorytm innego klucza':podpisz(tresc(),{alg:'RS256',kid:'es-1',klucz:para.rs.privateKey}),
    'nieznany numer klucza':podpisz(tresc(),{kid:'es-2'}),'numer z prototypu':podpisz(tresc(),{kid:'__proto__'}),'bez numeru klucza':podpisz(tresc(),{naglowek:{kid:undefined}}),
    'obcy podpis':podpisz(tresc(),{klucz:para.obca.privateKey}),
    'klucz w nagłówku':podpisz(tresc(),{klucz:para.obca.privateKey,naglowek:{jwk:para.obca.publicKey.export({format:'jwk'})}}),
    'adres kluczy w nagłówku':podpisz(tresc(),{klucz:para.obca.privateKey,kid:'obcy',naglowek:{jku:'https://zly.example.test/jwks.json'}}),
    'nieznane rozszerzenie krytyczne':podpisz(tresc(),{naglowek:{crit:['exp']}}),
    'podpis w formacie DER':podpisz(tresc(),{der:true}),'podpis zerowy':h+'.'+t+'.'+Buffer.alloc(64).toString('base64url'),
    'podmieniona treść':h+'.'+b64(tresc({sub:EWA}))+'.'+p,'cztery części':dobry+'.x','dwie części':h+'.'+t,
    'inny projekt':podpisz(tresc({iss:'https://inny.example.test/auth/v1'})),'wydawca z ukośnikiem':podpisz(tresc({iss:WYDAWCA+'/'})),'bez wydawcy':podpisz(tresc({iss:undefined})),
    'klucz serwisowy':podpisz(tresc({iss:'supabase',role:'service_role',sub:undefined,aud:undefined})),'rola serwisowa':podpisz(tresc({role:'service_role'})),
    'rola anon':podpisz(tresc({role:'anon'})),'inny odbiorca':podpisz(tresc({aud:'storage'})),'lista odbiorców':podpisz(tresc({aud:['authenticated','inny']})),
    'konto anonimowe':podpisz(tresc({is_anonymous:true})),'anonimowość tekstem':podpisz(tresc({is_anonymous:'false'})),
    'bez osoby':podpisz(tresc({sub:undefined})),'osoba nie UUID':podpisz(tresc({sub:'ola'})),'osoba wielkimi literami':podpisz(tresc({sub:EWA.toUpperCase()})),
    'bez poziomu':podpisz(tresc({aal:undefined})),'nieznany poziom':podpisz(tresc({aal:'aal9'})),
    'wygasły':podpisz(tresc({exp:sek})),'bez terminu':podpisz(tresc({exp:undefined})),'termin tekstem':podpisz(tresc({exp:String(sek+3600)})),'termin ułamkowy':podpisz(tresc({exp:sek+60.5})),
    'bez wydania':podpisz(tresc({iat:undefined})),'wydany w przyszłości':podpisz(tresc({iat:sek+31})),'wydany dawno':podpisz(tresc({iat:sek-301,exp:sek+600})),
    'ważny dłużej niż godzinę':podpisz(tresc({exp:sek+3601})),'jeszcze nieważny':podpisz(tresc({nbf:sek+31})),
    'treść nie jest obiektem':podpisz(b64([1])),'treść nie jest JSON':podpisz(b64('{')),'zły UTF-8':podpisz(bajty.toString('base64url')),
    'za długi':podpisz(tresc({user_metadata:{x:'a'.repeat(9000)}}))
  }
  for(const [opis,zeton] of Object.entries(zle))assert.equal(d.sprawdz(zeton),null,opis)
  assert.ok(d.sprawdz(podpisz(tresc({nbf:sek,iat:sek+29}))),'drobna różnica zegarów jest dozwolona')
  assert.ok(d.sprawdz(podpisz(tresc({is_anonymous:undefined}))))
})

test('ponowne podanie hasła: liczy się czas hasła, a nie odświeżenia żetonu',()=>{
  const {d}=nowy()
  const kiedy=amr=>d.sprawdz(podpisz(tresc({amr})))?.kiedy
  assert.equal(kiedy([{method:'password',timestamp:sek-7200},{method:'token_refresh',timestamp:sek}]),(sek-7200)*1000)
  assert.equal(kiedy([{method:'password',timestamp:sek-600},{method:'totp',timestamp:sek-1},{method:'password',timestamp:sek-900}]),(sek-600)*1000)
  for(const amr of [undefined,[],'password',[{method:'otp',timestamp:sek}],[{method:'password'}],[{method:'password',timestamp:String(sek)}],[{method:'password',timestamp:sek+900}],[null,5]])assert.equal(kiedy(amr),undefined,JSON.stringify(amr))
})

test('zestaw kluczy: tylko publiczne i asymetryczne, inaczej start się zatrzymuje',()=>{
  const es=JWKS.keys[0],rs=JWKS.keys[1]
  assert.deepEqual([...zestawKluczy(JWKS).keys()],['es-1','rs-1'])
  assert.deepEqual([...zestawKluczy({keys:[es,{...es,kid:'szyfr',use:'enc'},{kty:'OKP',crv:'Ed25519',alg:'EdDSA',kid:'ed',x:'AA'}]}).keys()],['es-1'],'nieobsługiwane klucze są pomijane')
  const slaby=generateKeyPairSync('rsa',{modulusLength:1024}),p384=generateKeyPairSync('ec',{namedCurve:'P-384'})
  for(const [opis,z] of Object.entries({'wspólny sekret':{keys:[es,{kty:'oct',alg:'HS256',kid:'h',k:'AAAA'}]},'klucz prywatny':{keys:[{...para.es.privateKey.export({format:'jwk'}),alg:'ES256',kid:'x'}]},
    'pusty zestaw':{keys:[]},'sam nieobsługiwany':{keys:[{...es,alg:'ES384'}]},'powtórzony numer':{keys:[es,{...rs,kid:'es-1'}]},'bez numeru':{keys:[{...es,kid:undefined}]},
    'zły typ':{keys:[{...es,alg:'RS256'}]},'inna krzywa':{keys:[jwk(p384,'ES256','p')]},'zepsuty punkt':{keys:[{...es,x:es.y}]},'słaby RSA':{keys:[jwk(slaby,'RS256','s')]},'nie zestaw':[],'brak':null,'za dużo':{keys:Array(21).fill(es)}}))assert.throws(()=>zestawKluczy(z),kod(503),opis)
  assert.throws(()=>dostawcaBiegaMy({wydawca:WYDAWCA,zrodlo:{keys:[]}}),kod(503))
})

test('adres wydawcy: poza laboratorium wyłącznie HTTPS, w laboratorium wyłącznie ten komputer',async()=>{
  assert.equal(sprawdzWydawce(WYDAWCA),WYDAWCA)
  assert.equal(sprawdzWydawce('http://127.0.0.1:5000/auth/v1',{laboratorium:true}),'http://127.0.0.1:5000/auth/v1')
  for(const zly of ['http://logowanie.example.test/auth/v1',WYDAWCA+'/','https://a:b@x.test/auth/v1',WYDAWCA+'?x=1',WYDAWCA+'#x','https://x.test/inne','','nie adres',null,'http://127.0.0.1:5000/auth/v1'])assert.throws(()=>sprawdzWydawce(zly),kod(503),String(zly))
  for(const zly of [WYDAWCA,'http://localhost:5000/auth/v1','http://10.0.0.1/auth/v1','https://127.0.0.1/auth/v1','http://127.0.0.1.example.test/auth/v1'])assert.throws(()=>sprawdzWydawce(zly,{laboratorium:true}),kod(503),zly)
  const wolania=[]
  const siec=odpowiedz=>async(adres,opcje)=>{wolania.push([adres,opcje.redirect]);return odpowiedz}
  assert.deepEqual(await pobieranieKluczy(WYDAWCA,{pobierz:siec({status:200,text:async()=>JSON.stringify(JWKS)})})(),JWKS)
  assert.deepEqual(wolania,[[WYDAWCA+'/.well-known/jwks.json','error']])
  await assert.rejects(pobieranieKluczy(WYDAWCA,{pobierz:siec({status:404,text:async()=>''})})(),kod(503))
  await assert.rejects(pobieranieKluczy(WYDAWCA,{pobierz:siec({status:200,text:async()=>'x'.repeat(65537)})})(),kod(503))
})

test('źródło kluczy: rotacja bez przerwy, awaria nie kasuje dobrego zestawu, ale nie trwa wiecznie',async()=>{
  let czas=t0,odpowiedz=JWKS,ile=0
  const zgloszenia=[]
  const z=zrodloKluczy({pobierz:async()=>{ile++;if(odpowiedz instanceof Error)throw odpowiedz;return odpowiedz},zegar:()=>czas,zglos:x=>zgloszenia.push(x)})
  const d=dostawcaBiegaMy({wydawca:WYDAWCA,zrodlo:z,zegar:()=>czas})
  const wez=(o={})=>podpisz(tresc({iat:czas/1000,exp:czas/1000+600}),o)
  assert.equal(d.sprawdz(wez()),null,'bez kluczy logowanie nie działa')
  await z.odswiez()
  const poStarcie=ile
  assert.deepEqual(z.stan(),{kluczy:2,udane:t0,proba:t0})
  assert.ok(d.sprawdz(wez()))
  assert.equal(ile,poStarcie,'świeży zestaw nie powoduje ruchu w sieci')
  // Nowy klucz: pierwszy nieznany żeton uruchamia odświeżenie, następny przechodzi. Zalew nieznanych numerów nie zalewa wydawcy.
  const nowa=generateKeyPairSync('ec',{namedCurve:'P-256'})
  odpowiedz={keys:[...JWKS.keys,jwk(nowa,'ES256','es-2')]}
  czas+=31000
  for(let i=0;i<50;i++)assert.equal(d.sprawdz(wez({kid:'es-2',klucz:nowa.privateKey})),null)
  await new Promise(setImmediate)
  assert.equal(ile,poStarcie+1,'odświeżenie uruchomił sam nieznany numer klucza')
  assert.ok(d.sprawdz(wez({kid:'es-2',klucz:nowa.privateKey})))
  // Wycofany klucz przestaje działać po najbliższym odświeżeniu.
  odpowiedz={keys:[jwk(nowa,'ES256','es-2')]}
  czas+=600000
  d.sprawdz(wez())
  await z.odswiez()
  assert.equal(d.sprawdz(wez()),null)
  // Awaria wydawcy: dotychczasowy zestaw działa najwyżej dobę.
  odpowiedz=Error('brak sieci')
  czas+=3600000
  await z.odswiez()
  assert.ok(d.sprawdz(wez({kid:'es-2',klucz:nowa.privateKey})))
  odpowiedz={keys:[{kty:'oct',k:'AAAA',alg:'HS256',kid:'es-2'}]}
  assert.equal(await z.odswiez(),false,'zestaw ze wspólnym sekretem jest odrzucany w całości')
  assert.ok(d.sprawdz(wez({kid:'es-2',klucz:nowa.privateKey})))
  czas+=86400000
  assert.equal(d.sprawdz(wez({kid:'es-2',klucz:nowa.privateKey})),null)
  assert.ok(zgloszenia.length>=2&&zgloszenia.every(x=>typeof x==='string'))
})

test('istniejące konto wchodzi do One bez ponownej rejestracji, a dowód działa raz',()=>{
  let czas=t0
  const zegar=()=>czas,g=genesis(':memory:',{zegar:()=>czas++})
  g.utworzKonto(SYSTEM,{id:'k-przeniesione',nazwa:'Ola Próbna'})
  g.powiazKonto(SYSTEM,{konto:'k-przeniesione',dostawca:'biegamy',podmiot:OLA})
  const s=sesje(g,{dostawcy:[dostawcaBiegaMy({wydawca:WYDAWCA,zrodlo:JWKS,zegar,kluczPubliczny:'publiczny'})],zegar})
  assert.deepEqual(s.dostawcy(),[{nazwa:'biegamy',laboratoryjny:false,publiczne:{wydawca:WYDAWCA,klucz:'publiczny'}}])
  const dowod=podpisz(tresc()),wejscie=s.zaloguj({dostawca:'biegamy',dowod})
  assert.equal(wejscie.konto,'k-przeniesione')
  assert.throws(()=>s.zaloguj({dostawca:'biegamy',dowod}),kod(401),'ten sam żeton nie otwiera drugiej sesji')
  assert.throws(()=>s.zaloguj({dostawca:'biegamy',dowod:blizniak(dowod)}),kod(401),'ani z tym samym podpisem zapisanym inaczej')
  // Osoba bez powiązania: to samo logowanie, jednorazowe założenie profilu w One i dalej już zawsze to samo konto.
  const pierwszy=podpisz(tresc({sub:EWA}))
  assert.throws(()=>s.zaloguj({dostawca:'biegamy',dowod:pierwszy}),kod(401))
  const przed=czas,nowe=s.zarejestruj({dostawca:'biegamy',dowod:pierwszy,nazwa:'Ewa Próbna'})
  czas+=1000
  assert.equal(s.zaloguj({dostawca:'biegamy',dowod:podpisz(tresc({sub:EWA}))}).konto,nowe.konto)
  assert.ok(!JSON.stringify(g.zdarzenia({limit:5000})).includes(EWA),'numer osoby od dostawcy nie trafia do dziennika')
  // Sesja kończy się po pół godzinie, a wcześniej, jeśli wcześniej kończy się żeton.
  assert.ok(nowe.wygasa>=przed+1800000&&nowe.wygasa<przed+1800010)
  assert.equal(s.zaloguj({dostawca:'biegamy',dowod:podpisz(tresc({exp:sek+120}))}).wygasa,t0+120000)
})

test('role z dostępem do cudzych danych wymagają drugiego składnika',()=>{
  let czas=t0
  const zegar=()=>czas,g=genesis(':memory:',{zegar:()=>czas++})
  g.utworzKonto(SYSTEM,{id:'ola',nazwa:'Ola'})
  g.powiazKonto(SYSTEM,{konto:'ola',dostawca:'biegamy',podmiot:OLA})
  const s=sesje(g,{dostawcy:[dostawcaBiegaMy({wydawca:WYDAWCA,zrodlo:JWKS,zegar})],zegar})
  const haslo=s.zaloguj({dostawca:'biegamy',dowod:podpisz(tresc())}).sesja,kodem=s.zaloguj({dostawca:'biegamy',dowod:podpisz(tresc({aal:'aal2'}))}).sesja
  for(const rola of ROLE_WZMOCNIONE)assert.deepEqual([s.dopuszczaRole(haslo,rola),s.dopuszczaRole(kodem,rola)],[false,true],rola)
  assert.deepEqual([...ROLE_WZMOCNIONE],['trener','wlasciciel','administrator','operator'])
  assert.equal(s.dopuszczaRole(haslo,'zawodnik'),true)
  assert.throws(()=>s.dopuszczaRole('obca','zawodnik'),kod(401))
  // Dostawca, który nie podaje poziomu, otwiera te role wyłącznie w laboratorium.
  const niemy={nazwa:'niemy',laboratoryjny:false,sprawdz:x=>x.startsWith('ola')?{podmiot:OLA,wygasa:zegar()+60000}:null}
  g.powiazKonto(SYSTEM,{konto:'ola',dostawca:'niemy',podmiot:OLA})
  for(const laboratorium of [false,true]){
    const n=sesje(g,{dostawcy:[niemy],zegar,laboratorium})
    assert.equal(n.dopuszczaRole(n.zaloguj({dostawca:'niemy',dowod:'ola'}).sesja,'trener'),laboratorium)
  }
})

test('czynność wrażliwa: ta sama osoba, świeżo podane hasło, dowód zużyty',()=>{
  let czas=t0
  const zegar=()=>czas,g=genesis(':memory:',{zegar:()=>czas++})
  for(const [id,sub] of [['ola',OLA],['ewa',EWA]]){g.utworzKonto(SYSTEM,{id,nazwa:id});g.powiazKonto(SYSTEM,{konto:id,dostawca:'biegamy',podmiot:sub})}
  const s=sesje(g,{dostawcy:[dostawcaBiegaMy({wydawca:WYDAWCA,zrodlo:JWKS,zegar})],zegar})
  const z=s.zaloguj({dostawca:'biegamy',dowod:podpisz(tresc())}).sesja
  const q=zm=>({dostawca:'biegamy',dowod:podpisz(tresc(zm))})
  assert.throws(()=>s.potwierdzPonownie(z,q({sub:EWA})),kod(401),'cudze hasło')
  assert.throws(()=>s.potwierdzPonownie(z,q({amr:[{method:'password',timestamp:sek-301}]})),kod(401),'hasło podane dawno, żeton tylko odświeżony')
  assert.throws(()=>s.potwierdzPonownie(z,q({amr:undefined})),kod(401),'brak wiedzy o haśle')
  assert.throws(()=>s.potwierdzPonownie('obca',q()),kod(401))
  const dobry=q()
  assert.equal(s.potwierdzPonownie(z,dobry),'ola')
  assert.throws(()=>s.potwierdzPonownie(z,dobry),kod(401),'jeden dowód, jedno potwierdzenie')
  assert.throws(()=>s.zaloguj(dobry),kod(401))
})

test('jedno konto nie zajmie wszystkich miejsc: najstarsza sesja ustępuje nowej',()=>{
  let czas=t0
  const zegar=()=>czas,g=genesis(':memory:',{zegar:()=>czas++})
  for(const [id,sub] of [['ola',OLA],['ewa',EWA]]){g.utworzKonto(SYSTEM,{id,nazwa:id});g.powiazKonto(SYSTEM,{konto:id,dostawca:'biegamy',podmiot:sub})}
  const s=sesje(g,{dostawcy:[dostawcaBiegaMy({wydawca:WYDAWCA,zrodlo:JWKS,zegar})],zegar,limit:12})
  const wejdz=sub=>s.zaloguj({dostawca:'biegamy',dowod:podpisz(tresc({sub}))}).sesja
  const ewa=wejdz(EWA),oli=Array.from({length:30},()=>wejdz(OLA))
  assert.deepEqual(oli.map(z=>{try{s.sprawdz(z);return 1}catch{return 0}}).reduce((a,b)=>a+b),10)
  assert.equal(s.sprawdz(ewa).konto,'ewa')
  assert.equal(s.sprawdz(oli.at(-1)).konto,'ola')
  assert.equal(wejdz(EWA)!==null,true,'dla innych zostaje miejsce')
})

test('kształt wyniku: pola dodatkowe tylko z listy i tylko w dozwolonej postaci',()=>{
  const w={podmiot:'x',wygasa:t0+1000}
  for(const dobry of [{poziom:'aal1'},{poziom:'aal2',kiedy:t0},{znak:'a'.repeat(64)}])assert.ok(poprawnyWynik({...w,...dobry},t0),JSON.stringify(dobry))
  for(const zly of [{poziom:'aal3'},{poziom:null},{kiedy:t0+1},{kiedy:0},{kiedy:'x'},{znak:'x'},{email:'x'},{konto:'ola'}])assert.ok(!poprawnyWynik({...w,...zly},t0),JSON.stringify(zly))
  const d=dostawcaTestowy({zegar:()=>t0})
  assert.notEqual(d.wystaw('a'),d.wystaw('a'),'żetony testowe są jednorazowe tak jak prawdziwe')
})
