// Konta na tym komputerze: hasło, drugi składnik i kod odzyskania. To nie jest drugi system tożsamości. Wydaje żetony w tym samym kształcie co logowanie
// BiegaMy.run (convergence/wydawca-probny.mjs), sprawdza je ten sam adapter (genesis/dostawca-biegamy.mjs), a o profilu, rolach i zgodach dalej decyduje Genesis.
//
// Na dysku leży skrót hasła (scrypt), nigdy hasło. Na komputerze w domu sesje są tylko w pamięci, więc po zatrzymaniu BiegaMy każdy loguje się od nowa.
// Na prywatnym serwerze (plikSesji) przeżywają aktualizację: inaczej każda nowa wersja wylogowałaby telefon. Zapisujemy skróty żetonów, nigdy żetony.
// Hasło chroni w aplikacji. Kto ma dostęp do plików tego konta Windows, przeczyta bazy bez niego. Mówi o tym instrukcja.
import http from 'node:http'
import {createHash,generateKeyPairSync,randomBytes,randomUUID,scrypt,sign,timingSafeEqual,verify} from 'node:crypto'
import {closeSync,existsSync,fsyncSync,openSync,readFileSync,renameSync,writeFileSync} from 'node:fs'
import {zapisSesji} from './sesje-serwera.mjs'
import {promisify} from 'node:util'
import {nowySekret,totp} from '../convergence/wydawca-probny.mjs'
import {qrSvg} from './qr.mjs'

const licz=promisify(scrypt),KOSZT={N:32768,r:8,p:1,maxmem:67108864},ZNAKI='abcdefghjkmnpqrstuvwxyz23456789',ZDARZEN=30
export const HASLO_MIN=10
export const normalizujKod=k=>String(k??'').toLowerCase().replace(/[^a-z0-9]/g,'')
export const nowyKodOdzyskania=()=>{let t='';while(t.length<20){const b=randomBytes(1)[0];if(b<ZNAKI.length*8)t+=ZNAKI[b%ZNAKI.length]}return t.replace(/(.{4})(?=.)/g,'$1-')}
async function skrot(t){const sol=randomBytes(16);return 's1$'+sol.toString('base64url')+'$'+(await licz(t.normalize('NFC'),sol,32,KOSZT)).toString('base64url')}
async function zgodny(t,zapis){
  const [,sol,ile]=zapis.split('$'),a=Buffer.from(ile,'base64url'),b=await licz(t.normalize('NFC'),Buffer.from(sol,'base64url'),32,KOSZT)
  return timingSafeEqual(a,b)
}
const b64=x=>Buffer.from(typeof x==='string'?x:JSON.stringify(x)).toString('base64url')
const rowne=(a,b)=>{const x=Buffer.from(String(a)),y=Buffer.from(String(b));return x.length===y.length&&timingSafeEqual(x,y)}
// Wpis na dysku podmieniamy gotowym plikiem. Poprzedni zostaje obok, na wypadek wyłączenia prądu w złej chwili.
function zapiszPlik(plik,tresc){
  const tmp=plik+'.nowy'
  writeFileSync(tmp,tresc,{mode:0o600})
  const f=openSync(tmp,'r+');try{fsyncSync(f)}finally{closeSync(f)}
  if(existsSync(plik))writeFileSync(plik+'.poprzedni',readFileSync(plik),{mode:0o600})
  renameSync(tmp,plik)
}
export function czytajKonta(plik){
  for(const p of [plik,plik+'.poprzedni'])if(existsSync(p))try{
    const d=JSON.parse(readFileSync(p,'utf8'))
    if(d.format==='biegamy-konta-prywatne'&&d.wersja===1&&Array.isArray(d.konta))return d
  }catch{}
  if(existsSync(plik))throw Object.assign(Error('Plik z kontami jest uszkodzony. Przywróć dane z kopii.'),{powod:'konta-uszkodzone'})
  return {format:'biegamy-konta-prywatne',wersja:1,konta:[]}
}
export const zapiszKonta=(plik,d)=>zapiszPlik(plik,JSON.stringify(d,null,1))
// Odzyskanie przy tym komputerze, gdy osoba zgubiła i hasło, i kod (Centrum, „Diagnostyka techniczna”). Kod działa dopiero po dobie, a każde wejście dobrym hasłem
// go kasuje. Druga osoba z domu nie przejmie więc konta po cichu: właściciel zobaczy ślad, zanim kod zacznie działać.
export const CZEKANIE_KODU=86400000
async function wydajKod(k,zegar){
  const kod=nowyKodOdzyskania()
  k.czeka={skrot:await skrot(normalizujKod(kod)),od:zegar()+CZEKANIE_KODU}
  k.zdarzenia=[...k.zdarzenia??[],{czas:zegar(),co:'kod-wydany-przy-komputerze'}].slice(-ZDARZEN)
  return {nazwa:k.nazwa,kod,od:k.czeka.od}
}
export async function noweOdzyskanie(plik,id,{zegar=Date.now}={}){
  const d=czytajKonta(plik),k=d.konta.find(x=>x.id===id)
  if(!k)throw Error('Nie ma takiego konta.')
  const w=await wydajKod(k,zegar)
  zapiszKonta(plik,d)
  return w
}

// plikSesji: gdzie serwer pamięta otwarte logowania. gdzie: jak nazywać to miejsce w zdaniach dla człowieka.
// plik: konta na dysku. miejsca: ile osób może mieć tu konto. dozwolone(origin): strona One, która może się logować.
export function wydawcaPrywatny(plik,{zegar=Date.now,zycie=3600,miejsca=2,demonstracja=false,dozwolone=()=>false,kluczPubliczny='ten-komputer',plikSesji=null,gdzie='Na tym komputerze'}={}){
  const dane=czytajKonta(plik),zapisz=()=>zapiszKonta(plik,dane),para=generateKeyPairSync('ec',{namedCurve:'P-256'}),kid=randomUUID()
  const sesje=new Map(),odswiezenia=new Map(),wyzwania=new Map(),proby=new Map(),skrotZ=z=>createHash('sha256').update(String(z)).digest('hex')
  const pamiec=plikSesji?zapisSesji(plikSesji,{zegar,sesje,odswiezenia,konto:id=>dane.konta.find(k=>k.id===id)}):null
  let wydawca=null,gospodarz=null,kolejka=Promise.resolve()
  const sekundy=()=>Math.floor(zegar()/1000),poczta=k=>k.id+'@ten.komputer',znajdz=x=>dane.konta.find(k=>k.id===x||poczta(k)===x)
  const zdarzenie=(k,co)=>{k.zdarzenia=[...k.zdarzenia??[],{czas:zegar(),co}].slice(-ZDARZEN)}
  const czynniki=k=>(k.czynniki??[]).map(({id,nazwa,stan,od})=>({id,friendly_name:nazwa,status:stan,factor_type:'totp',created_at:new Date(od).toISOString()}))
  const osoba=k=>({id:k.id,aud:'authenticated',role:'authenticated',email:poczta(k),is_anonymous:false,user_metadata:{full_name:k.nazwa},factors:czynniki(k)})
  const zamknijSesje=(k,poza)=>{for(const [id,s] of sesje)if(s.konto===k&&id!==poza)sesje.delete(id)}
  // Pięć pomyłek, a potem coraz dłuższa przerwa: od 30 sekund do 15 minut. Dobre hasło zeruje licznik.
  function wolno(id){const p=proby.get(id);return !p||p.do<=zegar()?0:Math.ceil((p.do-zegar())/1000)}
  function pomylka(id){const p=proby.get(id)??{ile:0,do:0};p.ile++;if(p.ile>=5)p.do=zegar()+Math.min(900000,30000*2**(p.ile-5));proby.set(id,p)}
  function zeton(s){
    const t=b64({alg:'ES256',kid,typ:'JWT'})+'.'+b64({iss:wydawca,sub:s.konto.id,aud:'authenticated',exp:sekundy()+zycie,iat:sekundy(),role:'authenticated',aal:s.aal,amr:s.amr,session_id:s.id,is_anonymous:false,nr:randomBytes(6).toString('base64url')})
    return t+'.'+sign('sha256',Buffer.from(t),{key:para.privateKey,dsaEncoding:'ieee-p1363'}).toString('base64url')
  }
  const sesjaZ=z=>{
    try{
      const [h,t,p]=z.split('.')
      if(JSON.parse(Buffer.from(h,'base64url')).alg!=='ES256'||!verify('sha256',Buffer.from(h+'.'+t),{key:para.publicKey,dsaEncoding:'ieee-p1363'},Buffer.from(p,'base64url')))return null
      const d=JSON.parse(Buffer.from(t,'base64url')),s=sesje.get(d.session_id)
      return s&&s.konto.id===d.sub&&d.exp*1000>zegar()?s:null
    }catch{return null}
  }
  function oddaj(s){
    const odswiez=randomBytes(24).toString('base64url')
    odswiezenia.set(skrotZ(odswiez),{sesja:s.id,uzyty:null,nastepny:null})
    s.ruch=zegar()
    return {access_token:zeton(s),token_type:'bearer',expires_in:zycie,expires_at:sekundy()+zycie,refresh_token:odswiez,user:osoba(s.konto)}
  }
  function otworz(k,trwala=false){
    for(const [t,o] of odswiezenia)if(!sesje.has(o.sesja))odswiezenia.delete(t)
    const s={id:randomUUID(),konto:k,trwala,aal:'aal1',amr:[{method:'password',timestamp:sekundy()}]}
    sesje.set(s.id,s)
    return oddaj(s)
  }
  const nazwaOk=n=>typeof n==='string'&&n.trim().length>=2&&n.trim().length<=40&&!/[\p{C}<>]/u.test(n)
  const hasloOk=h=>typeof h==='string'&&[...h].length>=HASLO_MIN&&h.length<=200
  async function zadanie(metoda,sciezka,szukaj,q,sesja,odmow){
    if(metoda==='GET'&&sciezka==='/health')return {name:'konta-prywatne'}
    // Ekran wyboru osoby: same imiona. Nic o tym, kto jest trenerem, kiedy był ostatnio ani czy ma drugi składnik.
    if(metoda==='GET'&&sciezka==='/konta')return {konta:dane.konta.map(k=>({id:k.id,nazwa:k.nazwa,login:poczta(k)})),miejsca:Math.max(0,miejsca-dane.konta.length),haslo:HASLO_MIN}
    // Osoby zmyślone: ekran sam podaje hasło i kod, żeby demonstrację dało się obejrzeć bez telefonu. Plik prawdziwych kont nie ma tego pola.
    if(metoda==='GET'&&sciezka==='/przyklady')return demonstracja&&dane.przyklady?{osoby:dane.przyklady.map(({login,nazwa,opis,haslo,sekret})=>({login,nazwa,opis,haslo,kod:sekret?totp(sekret,zegar()+(Math.floor(zegar()/30000)<=(znajdz(login)?.czynniki[0]?.ostatni??0)?30000:0)):''}))}:{osoby:null}
    if(metoda==='POST'&&sciezka==='/konta'){
      if(dane.konta.length>=miejsca)throw odmow(409,'brak-miejsc',gdzie+' są już wszystkie konta.')
      if(!nazwaOk(q.nazwa))throw odmow(400,'nazwa','Podaj imię, od 2 do 40 znaków.')
      if(!hasloOk(q.haslo))throw odmow(400,'haslo','Hasło musi mieć co najmniej '+HASLO_MIN+' znaków.')
      const nazwa=q.nazwa.trim()
      if(dane.konta.some(k=>k.nazwa.toLocaleLowerCase('pl')===nazwa.toLocaleLowerCase('pl')))throw odmow(409,'nazwa-zajeta','Jest już konto o tej nazwie. Wybierz inną, żeby nikt się nie pomylił.')
      const kod=nowyKodOdzyskania(),k={id:randomUUID(),nazwa,haslo:await skrot(q.haslo),odzyskanie:await skrot(normalizujKod(kod)),od:zegar(),czynniki:[],zdarzenia:[{czas:zegar(),co:'konto-zalozone'}]}
      dane.konta.push(k)
      try{zapisz()}catch(e){dane.konta.pop();throw e}
      return {id:k.id,login:poczta(k),kod}
    }
    if(metoda==='POST'&&sciezka==='/odzyskaj'){
      const k=znajdz(q.konto),id='o:'+q.konto,czekaj=wolno(id)
      if(czekaj)throw odmow(429,'czekaj','Za dużo prób. Spróbuj za '+czekaj+' s.')
      if(!hasloOk(q.haslo))throw odmow(400,'haslo','Hasło musi mieć co najmniej '+HASLO_MIN+' znaków.')
      const podany=normalizujKod(q.kod),swoj=!!k&&await zgodny(podany,k.odzyskanie),zCentrum=!!k?.czeka&&!swoj&&await zgodny(podany,k.czeka.skrot)
      if(!swoj&&!zCentrum){pomylka(id);throw odmow(403,'kod','Ten kod odzyskania nie pasuje do tego konta.')}
      if(zCentrum&&k.czeka.od>zegar())throw odmow(403,'za-wczesnie','Ten kod zacznie działać '+new Date(k.czeka.od).toLocaleString('pl-PL',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})+'. Doba przerwy chroni właściciela konta.')
      const kod=nowyKodOdzyskania(),przed=structuredClone(k)
      // Kod działa raz. Aplikacja z kodami też przestaje być potrzebna, bo mogła zginąć razem z telefonem. Role trenera wrócą po jej ponownym włączeniu.
      Object.assign(k,{haslo:await skrot(q.haslo),odzyskanie:await skrot(normalizujKod(kod)),czynniki:[]})
      delete k.czeka
      zdarzenie(k,'odzyskano-kodem')
      try{zapisz()}catch(e){Object.assign(k,przed);throw e}
      zamknijSesje(k);proby.delete(k.id);proby.delete(id)
      return {kod}
    }
    if(metoda==='POST'&&sciezka==='/token'&&szukaj.get('grant_type')==='password'){
      const login=String(q.email??'').trim().toLowerCase(),k=znajdz(login),id=k?.id??'?',czekaj=wolno(id)
      if(czekaj)throw odmow(429,'czekaj','Za dużo prób. Spróbuj za '+czekaj+' s.')
      // Nieistniejące konto kosztuje tyle samo czasu co złe hasło.
      const ok=await zgodny(String(q.password??''),k?.haslo??PUSTE)
      if(!k||!ok){pomylka(id);if(k&&proby.get(id).ile===5){zdarzenie(k,'piec-nieudanych-prob');zapisz()};throw odmow(400,'invalid_credentials','Nieprawidłowe hasło.')}
      proby.delete(id)
      // Właściciel zna hasło, więc kod wydany w Centrum nie jest mu potrzebny.
      if(k.czeka){delete k.czeka;zdarzenie(k,'kod-z-centrum-skasowany');zapisz()}
      return otworz(k,q.zapamietaj===true)
    }
    if(metoda==='POST'&&sciezka==='/token'&&szukaj.get('grant_type')==='refresh_token'){
      const o=odswiezenia.get(skrotZ(q.refresh_token)),s=sesje.get(o?.sesja)
      if(!s||pamiec?.przeterminowana(s))throw odmow(400,'refresh_token_not_found','Sesja się skończyła.')
      // Telefon zgubił zasięg, zanim doszła odpowiedź: ma stary żeton, a następnego nikt jeszcze nie użył. To nie jest kradzież, więc go wymieniamy.
      const zgubiony=pamiec&&o.nastepny&&odswiezenia.get(o.nastepny)?.uzyty===null
      if(o.uzyty!==null&&zegar()-o.uzyty>10000&&!zgubiony){sesje.delete(s.id);throw odmow(400,'refresh_token_already_used','Sesja się skończyła.')}
      if(zgubiony&&zegar()-o.uzyty>10000)odswiezenia.delete(o.nastepny)
      o.uzyty??=zegar()
      const w=oddaj(s)
      o.nastepny=skrotZ(w.refresh_token)
      return w
    }
    const s=sesja()
    if(!s)throw odmow(403,'session_not_found','Sesja się skończyła. Zaloguj się ponownie.')
    const k=s.konto
    if(metoda==='GET'&&sciezka==='/user')return osoba(k)
    if(metoda==='GET'&&sciezka==='/zdarzenia')return {zdarzenia:k.zdarzenia??[]}
    if(metoda==='PUT'&&sciezka==='/user'){
      const czekaj=wolno(k.id)
      if(czekaj)throw odmow(429,'czekaj','Za dużo prób. Spróbuj za '+czekaj+' s.')
      // Otwarta strona nie wystarcza. Kto podszedł do komputera pod nieobecność właściciela, hasła nie zmieni.
      if(!await zgodny(String(q.obecne??''),k.haslo)){pomylka(k.id);throw odmow(403,'obecne','Obecne hasło się nie zgadza.')}
      if(!hasloOk(q.password))throw odmow(400,'haslo','Hasło musi mieć co najmniej '+HASLO_MIN+' znaków.')
      if(q.password===q.obecne)throw odmow(422,'same_password','Nowe hasło jest takie samo jak obecne.')
      const przed=k.haslo
      k.haslo=await skrot(q.password);zdarzenie(k,'haslo-zmienione')
      try{zapisz()}catch(e){k.haslo=przed;throw e}
      zamknijSesje(k,s.id)
      return osoba(k)
    }
    // Konto w One już usunięte. Zwalnia się miejsce, a hasło i kody znikają z pliku.
    if(metoda==='DELETE'&&sciezka==='/user'){
      if(!await zgodny(String(q.obecne??''),k.haslo)){pomylka(k.id);throw odmow(403,'obecne','Hasło się nie zgadza.')}
      dane.konta=dane.konta.filter(x=>x!==k)
      try{zapisz()}catch(e){dane.konta.push(k);throw e}
      writeFileSync(plik+'.poprzedni',readFileSync(plik),{mode:0o600})
      zamknijSesje(k)
      return null
    }
    if(metoda==='POST'&&sciezka==='/nowy-kod'){
      if(!await zgodny(String(q.obecne??''),k.haslo)){pomylka(k.id);throw odmow(403,'obecne','Hasło się nie zgadza.')}
      const kod=nowyKodOdzyskania()
      k.odzyskanie=await skrot(normalizujKod(kod));zdarzenie(k,'nowy-kod-odzyskania');zapisz()
      return {kod}
    }
    if(metoda==='POST'&&sciezka==='/logout'){
      const zakres=szukaj.get('scope')??'global'
      if(zakres!=='local')zamknijSesje(k,zakres==='others'?s.id:undefined)
      if(zakres!=='others')sesje.delete(s.id)
      return null
    }
    const f=/^\/factors(?:\/([^/]+)(?:\/(challenge|verify))?)?$/.exec(sciezka)
    if(f&&metoda==='POST'&&!f[1]&&q.factor_type==='totp'){
      if(k.czynniki.some(u=>u.stan==='verified')&&s.aal!=='aal2')throw odmow(403,'insufficient_aal','Najpierw podaj kod z aplikacji, którą już masz.')
      const nazwa=String(q.friendly_name||'Aplikacja z kodami').slice(0,60)
      k.czynniki=k.czynniki.filter(u=>u.stan==='verified')
      if(k.czynniki.some(u=>u.nazwa===nazwa))throw odmow(422,'mfa_factor_name_conflict','Urządzenie o tej nazwie jest już dodane.')
      const u={id:randomUUID(),nazwa,sekret:nowySekret(),stan:'unverified',od:zegar()},adres='otpauth://totp/BiegaMy:'+encodeURIComponent(k.nazwa)+'?secret='+u.sekret+'&issuer=BiegaMy'
      k.czynniki.push(u)
      return {id:u.id,type:'totp',friendly_name:nazwa,totp:{qr_code:qrSvg(adres),secret:u.sekret,uri:adres}}
    }
    const u=f?.[1]&&k.czynniki.find(u=>u.id===f[1])
    if(!u)throw odmow(404,'not_found','Nie ma takiej funkcji.')
    if(metoda==='DELETE'&&!f[2]){
      if(u.stan==='verified'&&s.aal!=='aal2')throw odmow(422,'insufficient_aal','Najpierw podaj kod z aplikacji.')
      k.czynniki=k.czynniki.filter(x=>x!==u)
      if(u.stan==='verified'){zdarzenie(k,'kody-wylaczone');zapisz()}
      for(const x of sesje.values())if(x.konto===k&&x.czynnik===u.id)Object.assign(x,{aal:'aal1',czynnik:null})
      return {id:u.id}
    }
    if(metoda==='POST'&&f[2]==='challenge'){
      const id=randomUUID()
      wyzwania.set(id,s.id+'/'+u.id)
      return {id,type:'totp',expires_at:sekundy()+300}
    }
    if(metoda==='POST'&&f[2]==='verify'){
      const id='k:'+k.id,czekaj=wolno(id)
      if(czekaj)throw odmow(429,'czekaj','Za dużo prób. Spróbuj za '+czekaj+' s.')
      const krok=[0,-1,1].map(d=>Math.floor(zegar()/30000)+d).find(n=>rowne(totp(u.sekret,n*30000),String(q.code??'').trim()))
      // Ten sam kod nie działa drugi raz, nawet w swoich 30 sekundach.
      if(wyzwania.get(q.challenge_id)!==s.id+'/'+u.id||krok===undefined||krok<=(u.ostatni??0)){pomylka(id);throw odmow(422,'mfa_verification_failed','Nieprawidłowy kod z aplikacji.')}
      proby.delete(id);wyzwania.delete(q.challenge_id);u.ostatni=krok
      if(u.stan!=='verified'){u.stan='verified';zdarzenie(k,'kody-wlaczone');zapisz();for(const [x,y] of sesje)if(y.konto===k&&y!==s&&y.aal==='aal1')sesje.delete(x)}
      for(const o of odswiezenia.values())if(o.sesja===s.id)o.uzyty??=zegar()
      Object.assign(s,{aal:'aal2',czynnik:u.id,amr:[...s.amr.filter(a=>a.method!=='totp'),{method:'totp',timestamp:sekundy()}]})
      return oddaj(s)
    }
    throw odmow(404,'not_found','Nie ma takiej funkcji.')
  }
  let PUSTE=null
  const serwer=http.createServer(async(req,res)=>{
    const adres=new URL(req.url,'http://127.0.0.1'),wyslij=(kod,t)=>{res.writeHead(kod,{'content-type':'application/json;charset=utf-8','cache-control':'no-store'});res.end(t===undefined||t===null?'':JSON.stringify(t))},odmow=(kod,error_code,msg)=>Object.assign(Error(msg),{http:kod,error_code})
    // Obca strona otwarta w tej samej przeglądarce nie porozmawia z tym portem: ani pod własnym adresem, ani udając nazwę, która wskazuje na ten komputer.
    if(req.headers.host!==gospodarz)return wyslij(421)
    const origin=req.headers.origin
    if(origin!==undefined){
      if(!dozwolone(origin))return wyslij(403)
      res.setHeader('access-control-allow-origin',origin);res.setHeader('vary','origin')
      res.setHeader('access-control-allow-headers','authorization,apikey,content-type');res.setHeader('access-control-allow-methods','GET,POST,PUT,DELETE,OPTIONS')
    }
    if(req.method==='OPTIONS')return res.writeHead(204).end()
    try{
      if(req.headers.apikey!==kluczPubliczny)throw odmow(401,'no_authorization','Brak dostępu.')
      let t=''
      for await(const f of req){t+=f;if(t.length>20000)throw odmow(413,'za-duze','Za dużo danych.')}
      let q={}
      try{if(t)q=JSON.parse(t)}catch{throw odmow(400,'bad_json','Nieczytelne zapytanie.')}
      if(!q||typeof q!=='object'||Array.isArray(q))throw odmow(400,'bad_json','Nieczytelne zapytanie.')
      const z=/^Bearer (.+)$/.exec(req.headers.authorization??'')?.[1]
      // Zmiany kont idą po kolei, więc dwa kliknięcia naraz nie założą trzeciego konta ani nie użyją kodu dwa razy.
      const wynik=kolejka.then(()=>zadanie(req.method,adres.pathname.replace('/auth/v1',''),adres.searchParams,q,()=>z&&sesjaZ(z),odmow))
      kolejka=wynik.catch(()=>{})
      const w=await wynik
      pamiec?.zapisz()
      wyslij(w===null?204:200,w)
    }catch(e){
      if(e.http)pamiec?.zapisz()
      if(e.http)return wyslij(e.http,{code:e.http,error_code:e.error_code,msg:e.message})
      wyslij(500,{code:500,error_code:'zapis',msg:'Nie udało się zapisać zmiany na dysku. Nic się nie zmieniło.'})
    }
  })
  return {
    kluczPubliczny,ile:()=>dane.konta.length,lista:()=>dane.konta.map(k=>({id:k.id,nazwa:k.nazwa})),
    nowyKod:id=>{const w=kolejka.then(async()=>{const k=znajdz(id);if(!k)throw Error('Nie ma takiego konta.');const w=await wydajKod(k,zegar);zapisz();return w});kolejka=w.catch(()=>{});return w},otwarteSesje:()=>sesje.size,
    async start(port=0){
      PUSTE??=await skrot(randomBytes(12).toString('hex'))
      await new Promise((ok,nie)=>{serwer.once('error',nie);serwer.listen(port,'127.0.0.1',ok)})
      gospodarz='127.0.0.1:'+serwer.address().port
      return wydawca='http://'+gospodarz+'/auth/v1'
    },
    zamknij:()=>new Promise(r=>{serwer.closeAllConnections();serwer.close(r)})
  }
}
