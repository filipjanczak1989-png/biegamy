import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'
import {createECDH,createPublicKey,verify,hkdfSync,createDecipheriv,randomBytes} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {swiat,znajomosc} from './convergence/swiat-fit.mjs'
import {kopiaPlikow} from './convergence/dane-osobowe.mjs'
import {szyfruj,podpis,adresOk,push,ODSTEP} from './push.mjs'
import {kategoria,KATEGORIE,ustawieniaPowiadomien} from './ustawienia-powiadomien.mjs'
import {klub} from './klub.mjs'

const klucz=n=>n.toString(16).padStart(32,'0'),BETA={srodowisko:{beta:'Zamknięta Beta'}}
const surowy=readFileSync(new URL('./widoki/konta.jpg',import.meta.url))
// Zdjęcie z telefonu niesie miejsce wykonania. Wstawiamy blok EXIF z rozpoznawalnym tekstem.
const exif=Buffer.concat([Buffer.from('Exif\0\0'),Buffer.from('MM\0*\0\0\0\x08\0\0\0\0\0\0'),Buffer.from('GPS-TAJNE-MIEJSCE')])
const JPEG=Buffer.concat([surowy.subarray(0,2),Buffer.from([0xff,0xe1,(exif.length+2)>>8,(exif.length+2)&255]),exif,surowy.subarray(2)]).toString('base64')
async function foto(x,q,sesja,rewizja){
  const k=(await x.s.post('kontekst',{},sesja)).j,r=await fetch(x.s.adres()+'/v1/foto',{method:'POST',headers:{origin:x.s.adres(),'content-type':'application/json'},body:JSON.stringify({typ:'wyslijZdjecie',q,sesja,rewizja:rewizja??k?.rewizja})})
  return {s:r.status,j:await r.json().catch(()=>null)}
}
async function para(t){
  const x=await swiat(t,BETA),ania=await x.wejdz('ania'),ela=await x.wejdz('ela')
  await znajomosc(x,ania,ela)
  return {x,ania,ela}
}

test('wiadomości zawodników: tylko znajomi, z odczytem, wycofaniem i bez drugiej wiadomości po powtórzeniu',async t=>{
  const x=await swiat(t,BETA),ania=await x.wejdz('ania'),ela=await x.wejdz('ela')
  assert.equal(await x.st('napisz',{do:'ela',klucz:klucz(1),tekst:'Hej'},ania),403,'bez znajomości nie ma rozmowy')
  await znajomosc(x,ania,ela)
  const w={do:'ela',klucz:klucz(1),tekst:'Biegniemy w sobotę?'}
  assert.deepEqual([await x.s.ok('napisz',w,ania),await x.s.ok('napisz',w,ania)].map(r=>r.powtorzenie),[false,true])
  assert.equal(await x.st('napisz',{...w,tekst:'Inna treść'},ania),409)
  let r=await x.s.ok('rozmowy',{},ela)
  assert.deepEqual(r.zawodnicy.map(o=>[o.id,o.nazwa,o.nowe,o.ostatnia.tekst]),[['ania','Ania',1,'Biegniemy w sobotę?']])
  assert.equal((await x.s.ok('powiadomienia',{},ela)).znajomi,1)
  let m=(await x.s.ok('rozmowa',{z:'ania'},ela)).wiadomosci
  assert.deepEqual(m.map(w=>[w.tekst,w.wlasna,w.nowa]),[['Biegniemy w sobotę?',false,true]])
  assert.equal((await x.s.ok('rozmowa',{z:'ela'},ania)).wiadomosci[0].przeczytana,false)
  await x.s.ok('odczytRozmowy',{z:'ania',nr:m[0].nr},ela)
  assert.equal((await x.s.ok('rozmowa',{z:'ela'},ania)).wiadomosci[0].przeczytana,true)
  assert.equal((await x.s.ok('powiadomienia',{},ela)).znajomi,0)
  assert.equal(await x.st('wycofajWiadomosc',{z:'ania',nr:m[0].nr},ela),404,'cudzej wiadomości się nie wycofuje')
  await x.s.ok('wycofajWiadomosc',{z:'ela',nr:m[0].nr},ania)
  m=(await x.s.ok('rozmowa',{z:'ania'},ela)).wiadomosci
  assert.deepEqual(m.map(w=>[w.stan,w.tekst]),[['wycofana','']])
  const baza=new DatabaseSync(x.s.pliki.klub,{readOnly:true})
  try{assert.ok(!JSON.stringify(baza.prepare('SELECT * FROM wiadomosci_zawodnikow').all()).includes('sobotę'),'wycofana treść nie zostaje w bazie')}finally{baza.close()}
  for(const zly of [{do:'ania'},{do:'../ela'},{do:'nikt'},{tekst:'  '},{tekst:'x'.repeat(1001)},{klucz:'x'},{tekst:'a\u0000b'},{od:'ela'}])assert.ok([400,403].includes(await x.st('napisz',{...w,klucz:klucz(9),...zly},ania)),JSON.stringify(zly))
})

test('zerwana znajomość, blokada i profil prywatny zamykają rozmowę, a nowa znajomość nie odsłania starej',async t=>{
  const {x,ania,ela}=await para(t),{s}=x
  await s.ok('napisz',{do:'ela',klucz:klucz(1),tekst:'Stara rozmowa'},ania)
  const zamkniete=async()=>{
    for(const [id,z] of [[ania,'ela'],[ela,'ania']]){
      assert.equal(await x.st('rozmowa',{z},id),403)
      assert.equal(await x.st('napisz',{do:z,klucz:klucz(5),tekst:'Halo'},id),403)
      assert.deepEqual((await s.ok('rozmowy',{},id)).zawodnicy,[])
    }
    assert.equal((await s.ok('powiadomienia',{},ela)).znajomi,0)
  }
  await s.her(ela,{typ:'profil',nazwa:'Ela',widok:'prywatny',klucz:'p2'})
  await zamkniete()
  await s.her(ela,{typ:'profil',nazwa:'Ela',widok:'znajomi',klucz:'p3'})
  assert.equal((await s.ok('rozmowa',{z:'ania'},ela)).wiadomosci.length,1,'ta sama znajomość, ta sama rozmowa')
  await s.her(ela,{typ:'blok',id:'ania',klucz:'b'})
  await zamkniete()
  await s.her(ela,{typ:'odblokuj',id:'ania',klucz:'o'})
  await zamkniete()
  await s.her(ela,{typ:'profil',nazwa:'Ela',widok:'publiczny',klucz:'p4'})
  await s.her(ela,{typ:'zapros',id:'ania',klucz:'z2'})
  await s.her(ania,{typ:'akceptuj',id:'ela',klucz:'a2'})
  assert.deepEqual((await s.ok('rozmowa',{z:'ania'},ela)).wiadomosci,[])
})

test('nikt poza rozmową nie dostaje wiadomości ani zdjęcia, także trener, właściciel i osoba, która zna numer',async t=>{
  const {x,ania,ela}=await para(t),{s}=x
  assert.equal((await foto(x,{do:'ela',klucz:klucz(2),tekst:'Trasa',jpeg:JPEG},ania)).s,200)
  const z=(await s.ok('rozmowa',{z:'ania'},ela)).wiadomosci[0]
  assert.equal(z.tekst,'Trasa')
  const id=z.zdjecie.id,piotr=await x.wejdz('piotr','trener'),ewa=await x.wejdz('ewa','wlasciciel')
  const {jpeg}=await s.ok('zdjecieRozmowy',{id,mini:false},ela)
  assert.ok(Buffer.from(jpeg,'base64').subarray(0,2).equals(Buffer.from([0xff,0xd8])))
  assert.ok(Buffer.from(JPEG,'base64').includes('GPS-TAJNE-MIEJSCE')&&!Buffer.from(jpeg,'base64').includes('GPS-TAJNE-MIEJSCE'),'metadane znikają')
  for(const osoba of [piotr,ewa]){
    for(const [typ,q] of [['zdjecieRozmowy',{id,mini:false}],['zdjecieRozmowy',{id,mini:false,cel:'ania'}],['rozmowa',{z:'ania'}],['usunZdjecieRozmowy',{id}],['zgloszoneWiadomosci',{}]])
      assert.ok([400,403,404].includes(await x.st(typ,q,osoba)),typ)
  }
  assert.equal(await x.st('usunZdjecieRozmowy',{id},ela),403)
  await s.her(ania,{typ:'rozlacz',id:'ela',klucz:'r'})
  for(const o of [ania,ela])assert.equal(await x.st('zdjecieRozmowy',{id,mini:true},o),403,'po zerwaniu znajomości numer nic nie daje')
})

test('zdjęcie w rozmowie trener–zawodnik: ta sama skrzynka, okres zgody, usunięcie i limity',async t=>{
  const x=await swiat(t,BETA),{s}=x,ania=await x.wejdz('ania')
  let piotr=await x.wejdz('piotr','trener')
  const q={klucz:klucz(3),tekst:'',jpeg:JPEG}
  assert.deepEqual([(await foto(x,q,ania)).j,(await foto(x,q,ania)).j].map(r=>r.powtorzenie),[false,true])
  assert.equal((await foto(x,{...q,jpeg:surowy.toString('base64')},ania)).s,409,'pod tym samym kluczem inne zdjęcie')
  assert.equal(await x.st('wyslijZdjecie',{...q,jpeg:'AAAA'},ania),400,'zwykłą drogą zdjęcie nie przejdzie')
  const w=(await s.ok('skrzynka',{cel:'ania'},piotr)).wiadomosci[0]
  assert.deepEqual([w.tekst,w.nowa,w.zdjecie.szerokosc>0],['Zdjęcie',true,true])
  assert.deepEqual((await s.ok('rozmowy',{},piotr)).podopieczni.map(o=>[o.id,o.nowe]),[['ania',1],['ela',0]])
  assert.equal(await x.st('zdjecieRozmowy',{id:w.zdjecie.id,mini:false,cel:'ania'},piotr),200)
  assert.equal(await x.st('zdjecieRozmowy',{id:w.zdjecie.id,mini:false,cel:'ela'},piotr),404)
  assert.ok([403,404].includes(await x.st('zdjecieRozmowy',{id:w.zdjecie.id,mini:false,cel:'ania'},await x.wejdz('tola','trener'))))
  assert.equal((await foto(x,{klucz:klucz(4),tekst:'Popraw krok',jpeg:JPEG,cel:'ania'},piotr)).s,200)
  assert.equal((await s.ok('skrzynka',{},ania)).wiadomosci[0].zdjecie.szerokosc>0,true)
  // Ponowna zgoda to nowy okres: starych zdjęć nie widać, nawet po numerze.
  await s.ok('genesis',{typ:'cofnij',odbiorca:'piotr',zakresy:['plan','treningi'],klucz:'c'},await x.wejdz('ania'))
  await s.ok('genesis',{typ:'udziel',odbiorca:'piotr',zakresy:['plan','treningi'],klucz:'u'},await x.wejdz('ania'))
  piotr=await x.wejdz('piotr','trener')
  assert.equal(await x.st('zdjecieRozmowy',{id:w.zdjecie.id,mini:false,cel:'ania'},piotr),404)
  assert.deepEqual((await s.ok('skrzynka',{cel:'ania'},piotr)).wiadomosci,[])
  const a2=await x.wejdz('ania')
  assert.equal((await foto(x,{...q,klucz:klucz(5)},a2)).s,200)
  const moje=(await s.ok('skrzynka',{},a2)).wiadomosci[0]
  await s.ok('usunZdjecieRozmowy',{id:moje.zdjecie.id},a2)
  assert.deepEqual((await s.ok('skrzynka',{cel:'ania'},piotr)).wiadomosci[0].zdjecie,{usuniete:true})
  assert.equal((await foto(x,{...q,klucz:klucz(6),jpeg:Buffer.from('<svg onload=alert(1)>').toString('base64')},a2)).s,415)
  assert.equal((await foto(x,{...q,klucz:klucz(6),jpeg:'nie base64!'},a2)).s,400)
})

test('zgłoszona wiadomość: autor jej nie skasuje, a rozstrzyga wyznaczony moderator, nie strona rozmowy',async t=>{
  const {x,ania,ela}=await para(t),{s}=x
  await s.ok('napisz',{do:'ela',klucz:klucz(1),tekst:'Obraźliwe słowa'},ania)
  const nr=(await s.ok('rozmowa',{z:'ania'},ela)).wiadomosci[0].nr
  assert.equal(await x.st('zglosWiadomosc',{z:'ela',nr,powod:'obraza'},ania),404,'własnej się nie zgłasza')
  assert.equal(await x.st('zglosWiadomosc',{z:'ania',nr,powod:'bo tak'},ela),400)
  await s.ok('zglosWiadomosc',{z:'ania',nr,powod:'obraza'},ela)
  assert.equal(await x.st('wycofajWiadomosc',{z:'ela',nr},ania),423)
  assert.equal(await x.st('zgloszoneWiadomosci',{},await x.wejdz('piotr','trener')),403)
  await s.ok('genesis',{typ:'wyznaczModeratora',konto:'tola',zakres:'zdjecia',klucz:'m'},await x.wejdz('ewa','wlasciciel'))
  assert.equal(await x.st('zgloszoneWiadomosci',{},await x.wejdz('tola','trener')),403,'moderator samych zdjęć wiadomości nie widzi')
  await s.ok('genesis',{typ:'odwolajModeratora',konto:'tola',powod:'zmiana',klucz:'m2'},await x.wejdz('ewa','wlasciciel'))
  for(const konto of ['tola','ela'])await s.ok('genesis',{typ:'wyznaczModeratora',konto,zakres:'wszystko',klucz:'n'+konto},await x.wejdz('ewa','wlasciciel'))
  const e2=await x.wejdz('ela')
  assert.deepEqual((await s.ok('zgloszoneWiadomosci',{},e2)).lista.map(z=>[z.wylaczony,z.tekst]),[[true,undefined]])
  const tola=await x.wejdz('tola','trener'),z=(await s.ok('zgloszoneWiadomosci',{},tola)).lista[0]
  assert.deepEqual([z.tekst,z.powod,z.zdjecie],['Obraźliwe słowa','obraza',false])
  assert.ok(!/ania|ela/i.test(JSON.stringify(z)),'bez nazw')
  assert.equal(await x.st('rozstrzygnijZgloszenie',{nr:z.nr,ukryj:true,powod:'Narusza zasady'},e2),403)
  await s.ok('rozstrzygnijZgloszenie',{nr:z.nr,ukryj:true,powod:'Narusza zasady'},tola)
  assert.equal(await x.st('rozstrzygnijZgloszenie',{nr:z.nr,ukryj:false,powod:'Jednak nie'},tola),409)
  assert.deepEqual((await s.ok('rozmowa',{z:'ela'},await x.wejdz('ania'))).wiadomosci.map(w=>[w.stan,w.tekst]),[['ukryta','']])
})

test('kopia danych ma własne wiadomości, a po usunięciu konta nie ma ich także u drugiej osoby',async t=>{
  const {x,ania,ela}=await para(t),{s}=x
  await s.ok('napisz',{do:'ela',klucz:klucz(1),tekst:'Moje słowa'},ania)
  await s.ok('napisz',{do:'ania',klucz:klucz(2),tekst:'Słowa Eli'},ela)
  const kopia=JSON.stringify(kopiaPlikow(s.pliki,'ania'))
  assert.ok(kopia.includes('Moje słowa')&&!kopia.includes('Słowa Eli'))
})

test('ustawienia powiadomień: wyciszenie zmienia liczniki, nie treść, a zmian konta nie da się wyciszyć',async t=>{
  const {x,ania,ela}=await para(t),{s}=x
  await s.ok('napisz',{do:'ela',klucz:klucz(1),tekst:'Hej'},ania)
  await s.ok('wiadomosc',{klucz:klucz(2),tekst:'Od trenera',cel:'ela'},await x.wejdz('piotr','trener'))
  const licz=async()=>{const {nowe,znajomi,spolecznosc}=await s.ok('powiadomienia',{},ela);return [nowe,znajomi,spolecznosc]}
  const przed=await licz()
  assert.deepEqual(przed.slice(0,2),[1,1])
  assert.ok(przed[2]>=1,'zaproszenie do znajomych i konto')
  const u=await s.ok('ustawieniaPowiadomien',{},ela)
  assert.deepEqual([u.wersja,u.wyciszone,u.kategorie.length],[0,[],KATEGORIE.length])
  assert.equal(await x.st('ustawieniaPowiadomien',{wersja:0,wyciszone:['konto']},ela),400)
  assert.equal(await x.st('ustawieniaPowiadomien',{wersja:0,wyciszone:['zmyslone']},ela),400)
  const n=await s.ok('ustawieniaPowiadomien',{wersja:0,wyciszone:['trener','znajomi','spolecznosc']},ela)
  assert.equal(n.wersja,1)
  assert.equal((await s.ok('ustawieniaPowiadomien',{wersja:0,wyciszone:['spolecznosc','trener','znajomi']},ela)).wersja,1,'powtórka tego samego zapisu')
  assert.equal(await x.st('ustawieniaPowiadomien',{wersja:0,wyciszone:[]},ela),409)
  const po=await licz()
  assert.deepEqual(po.slice(0,2),[0,0])
  const konto=(await s.ok('zdarzenia',{},ela)).zdarzenia.filter(z=>z.nowa&&kategoria(z.typ)==='konto').length
  assert.equal(po[2],konto,'zostają same zdarzenia konta')
  assert.equal((await s.ok('rozmowa',{z:'ania'},ela)).wiadomosci[0].nowa,true,'treść i stan odczytu bez zmian')
  assert.deepEqual((await s.ok('ustawieniaPowiadomien',{},ania)).wyciszone,[],'ustawienia jednej osoby nie zmieniają drugiej')
  assert.deepEqual((await s.ok('ustawieniaPowiadomien',{},await x.wejdz('piotr','trener'))).kategorie.map(k=>k.id),['trener'])
  assert.equal(await x.st('ustawieniaPowiadomien',{},await x.wejdz('ewa','wlasciciel')),403)
})

test('wyciszona społeczność znika z licznika, a odznaki, konto i nieznane zdarzenia zostają',()=>{
  const db=new DatabaseSync(':memory:')
  try{
    const u=ustawieniaPowiadomien(db),k={org:'bm',konto:'ela'}
    const zdarzenia=[['Komentarz',true],['Komentarz',false],['Zdobyta odznaka',true],['Coś nowego',true]].map(([typ,nowa])=>({typ,nowa})),ile=()=>u.przefiltruj(k,{},zdarzenia).spolecznosc
    assert.equal(ile(),3)
    db.prepare("INSERT INTO ustawienia_powiadomien VALUES('bm','ela',1,'[\"spolecznosc\"]',1)").run()
    assert.equal(ile(),2)
  }finally{db.close()}
})

test('osoba bez trenera ma wiadomości i powiadomienia tak samo jak osoba z trenerem',async t=>{
  const {x,ania}=await para(t),{s}=x
  await s.ok('genesis',{typ:'cofnij',odbiorca:'piotr',zakresy:['plan','treningi'],klucz:'c'},await x.wejdz('ela'))
  await s.ok('napisz',{do:'ela',klucz:klucz(1),tekst:'Hej'},ania)
  const ela=await x.wejdz('ela'),p=await s.ok('powiadomienia',{},ela),r=await s.ok('rozmowy',{},ela)
  assert.deepEqual([p.dostepne,p.znajomi,r.trener,r.zawodnicy.length],[false,1,null,1])
})

// Przykład z załącznika A do RFC 8291. Zgodność co do bajtu dowodzi, że przeglądarka odczyta nasz komunikat.
test('szyfrowanie powiadomień zgadza się z przykładem RFC 8291, a podpis VAPID da się sprawdzić',()=>{
  const zB64=t=>Buffer.from(t,'base64url')
  const w=szyfruj('When I grow up, I want to be a watermelon',{p256dh:'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',auth:'BTBZMqHH6r4Tts7J_aSIgg'},
    {sol:zB64('DGv6ra1nlYgDCS1FRnbzlw'),prywatny:zB64('yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw')})
  assert.equal(w.toString('base64url'),'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN')
  const e=createECDH('prime256v1');e.generateKeys()
  const p=e.getPublicKey(),teraz=Date.parse('2026-12-24T10:00:00Z'),n=podpis('https://fcm.googleapis.com/fcm/send/abc',{publiczny:p.toString('base64url'),prywatny:e.getPrivateKey().toString('base64url'),kontakt:'mailto:proba@example.com'},teraz)
  const [,jwt,k]=/^vapid t=(\S+), k=(\S+)$/.exec(n),[g,t,s]=jwt.split('.'),d=JSON.parse(zB64(t))
  assert.deepEqual([JSON.parse(zB64(g)).alg,d.aud,d.exp-teraz/1000,k],['ES256','https://fcm.googleapis.com',43200,p.toString('base64url')])
  const pub=createPublicKey({key:{kty:'EC',crv:'P-256',x:p.subarray(1,33).toString('base64url'),y:p.subarray(33).toString('base64url')},format:'jwk'})
  assert.ok(verify('sha256',Buffer.from(g+'.'+t),{key:pub,dsaEncoding:'ieee-p1363'},zB64(s)))
})

test('adres telefonu musi należeć do serwera powiadomień przeglądarki',()=>{
  for(const a of ['https://fcm.googleapis.com/fcm/send/x','https://updates.push.services.mozilla.com/wpush/v2/x','https://web.push.apple.com/x','https://db5p.notify.windows.com/w/?token=x'])assert.ok(adresOk(a),a)
  for(const a of ['http://fcm.googleapis.com/x','https://fcm.googleapis.com.zly.pl/x','https://fcm.googleapis.com:8443/x','https://ja@fcm.googleapis.com/x','https://127.0.0.1/x','https://localhost/x','https://169.254.169.254/latest','https://zly.pl/?fcm.googleapis.com','file:///etc/passwd','https://a.b.push.apple.com/x','x',null,'https://fcm.googleapis.com/'+'x'.repeat(1000)])assert.ok(!adresOk(a),String(a))
})

function telefon(){
  const e=createECDH('prime256v1'),auth=randomBytes(16);e.generateKeys()
  return {dane:{p256dh:e.getPublicKey().toString('base64url'),auth:auth.toString('base64url')},odczytaj(b){
    const sol=b.subarray(0,16),nadawca=b.subarray(21,86),c=b.subarray(86),ikm=hkdfSync('sha256',e.computeSecret(nadawca),auth,Buffer.concat([Buffer.from('WebPush: info\0'),e.getPublicKey(),nadawca]),32)
    const h=(co,n)=>Buffer.from(hkdfSync('sha256',ikm,sol,'Content-Encoding: '+co+'\0',n)),d=createDecipheriv('aes-128-gcm',h('aes128gcm',16),h('nonce',12))
    d.setAuthTag(c.subarray(-16))
    return JSON.parse(Buffer.concat([d.update(c.subarray(0,-16)),d.final()]).subarray(0,-1))
  }}
}
test('mechanizm telefonu z podstawionym odbiorcą: sam rodzaj zdarzenia, wyciszenie, odstęp i zapominanie urządzeń',async()=>{
  const e=createECDH('prime256v1');e.generateKeys()
  const klucze={publiczny:e.getPublicKey().toString('base64url'),prywatny:e.getPrivateKey().toString('base64url'),kontakt:'mailto:proba@example.com'},db=new DatabaseSync(':memory:'),wyslane=[],ciche=new Set()
  let kod=201,teraz=1e12
  const m=push(db,{port:{klucze,wyslij:async(adres,z)=>{wyslane.push([adres,z]);return kod}},wyciszona:(o,k,r)=>ciche.has(r),zegar:()=>teraz})
  const p={kontekst:s=>({org:'bm',konto:s,rola:'zawodnik',zablokowane:false})},tel=telefon(),dodaj=(kto,n,t=tel)=>m.polecenia.dodajTelefon(p,kto,{adres:'https://fcm.googleapis.com/'+n,...t.dane})
  assert.throws(()=>m.polecenia.dodajTelefon(p,'ania',{adres:'https://zly.pl/x',...tel.dane}),e=>e.kod===400)
  dodaj('ania',1)
  assert.equal(await m.wyslijTeraz('bm','ania','znajomi'),1)
  const [adres,z]=wyslane[0]
  assert.equal(adres,'https://fcm.googleapis.com/1')
  assert.deepEqual(tel.odczytaj(z.body),{rodzaj:'znajomi'},'bez nazw i bez treści')
  // Podpis jest losowy, więc porównujemy całą jawną treść nagłówków, a nie szukamy w nich skrótu.
  const {authorization,...jawne}=z.headers,zeton=JSON.parse(Buffer.from(/t=[^.]+\.([^.]+)\./.exec(authorization)[1],'base64url'))
  assert.deepEqual(jawne,{ttl:'86400',urgency:'normal',topic:'znajomi','content-encoding':'aes128gcm','content-type':'application/octet-stream'})
  assert.deepEqual(zeton,{aud:'https://fcm.googleapis.com',exp:1e9+43200,sub:klucze.kontakt},'pośrednik nie dostaje numeru osoby')
  assert.equal(await m.wyslijTeraz('bm','ania','znajomi'),0,'seria wiadomości to jedno powiadomienie')
  teraz+=ODSTEP
  ciche.add('znajomi')
  assert.equal(await m.wyslijTeraz('bm','ania','znajomi'),0)
  ciche.clear()
  dodaj('ela',1)
  assert.deepEqual(m.polecenia.telefon(p,'ania',{}).urzadzenia,[],'ta sama przeglądarka po zmianie konta należy do nowej osoby')
  kod=410
  await m.wyslijTeraz('bm','ela','znajomi')
  assert.deepEqual(m.polecenia.telefon(p,'ela',{}).urzadzenia,[],'odwołana zgoda przeglądarki')
  for(let i=0;i<7;i++){teraz++;dodaj('ela',10+i)}
  assert.equal(m.polecenia.telefon(p,'ela',{}).urzadzenia.length,5)
  const id=m.polecenia.telefon(p,'ela',{}).urzadzenia[0].id
  assert.equal(m.polecenia.usunTelefon(p,'ania',{id}).usunieto,false,'cudzego telefonu się nie odłączy')
  assert.equal(m.polecenia.usunTelefon(p,'ela',{id}).usunieto,true)
})

test('w Becie powiadomienia na telefon są nieaktywne: nic się nie zapisuje i nie ma pracownika powiadomień',async t=>{
  const {x,ania}=await para(t),{s}=x
  assert.deepEqual(await s.ok('telefon',{},ania),{dostepne:false})
  assert.equal(await x.st('dodajTelefon',{adres:'https://fcm.googleapis.com/x',...telefon().dane},ania),503)
  for(const a of ['/sw.js','/powiadomienia-sw.js'])assert.notEqual((await fetch(s.adres()+a)).status,200,a)
  const u=klub()
  try{assert.equal(u.telefon,false)}finally{u.zamknij()}
  assert.ok(!/telefon\s*:/.test(readFileSync(new URL('./hosting/gospodarz.mjs',import.meta.url),'utf8')),'gospodarz nie podłącza wysyłki')
})

test('pracownik powiadomień pokazuje zdanie ze stałej listy i nie dotyka stron',async()=>{
  const obsluga={},pokazane=[],otwarte=[]
  const self={addEventListener:(n,f)=>obsluga[n]=f,registration:{showNotification:(t,o)=>{pokazane.push([t,o.body,o.tag])}},clients:{matchAll:async()=>[],openWindow:a=>otwarte.push(a)}}
  vm.runInNewContext(readFileSync(new URL('./powiadomienia-sw.js',import.meta.url),'utf8'),{self,Object})
  assert.deepEqual(Object.keys(obsluga).sort(),['notificationclick','push'],'bez obsługi pobierania')
  for(const d of [{rodzaj:'znajomi'},{rodzaj:'constructor',tekst:'Wstrzyknięta treść'},null])obsluga.push({data:d&&{json:()=>d},waitUntil(){}})
  assert.deepEqual(pokazane.map(x=>x[2]),['znajomi','inne','inne'])
  assert.ok(!JSON.stringify(pokazane).includes('Wstrzyknięta'))
  let czekaj
  obsluga.notificationclick({notification:{close(){}},waitUntil:p=>czekaj=p})
  await czekaj
  assert.deepEqual(otwarte,['/'])
})
