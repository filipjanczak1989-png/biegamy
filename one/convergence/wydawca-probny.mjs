import http from 'node:http'
import {createHmac,generateKeyPairSync,randomBytes,randomUUID,sign,timingSafeEqual,verify} from 'node:crypto'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'

// Próbny wydawca logowania na tym komputerze. Odtwarza tę część publicznego API logowania BiegaMy.run
// (Supabase Auth), z której korzysta One: hasło, drugi składnik TOTP, odświeżenie, wylogowanie, klucze publiczne
// i pytanie o żeton (/user). Reguły /user, zmiany hasła i odświeżania są przepisane z otwartego kodu Supabase Auth 2.200.0.
// Klucze, hasła i konta powstają w pamięci. Z produkcją nie łączy się nic.
const b64=x=>Buffer.from(typeof x==='string'?x:JSON.stringify(x)).toString('base64url')
const ALFABET='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
export function totp(sekret,ms){
  const bity=[...sekret].map(z=>ALFABET.indexOf(z).toString(2).padStart(5,'0')).join('')
  const klucz=Buffer.from(bity.match(/.{8}/g).map(b=>parseInt(b,2))),licznik=Buffer.alloc(8)
  licznik.writeBigUInt64BE(BigInt(Math.floor(ms/30000)))
  const h=createHmac('sha1',klucz).update(licznik).digest(),i=h.at(-1)&15
  return String((h.readUInt32BE(i)&0x7fffffff)%1e6).padStart(6,'0')
}
export const nowySekret=()=>Array.from(randomBytes(32),b=>ALFABET[b%32]).join('')
const rowne=(a,b)=>{const x=Buffer.from(String(a)),y=Buffer.from(String(b));return x.length===y.length&&timingSafeEqual(x,y)}

// konta: [{email, haslo, nazwa, rola, id?, totp?}]. dozwolone(origin) mówi, która strona może się logować.
// totp: sekret jednego urządzenia albo lista. BiegaMy.run prosi trenerów o dwa urządzenia.
// algorytm HS256: wspólny sekret, jak w projektach sprzed kluczy podpisu. Lista kluczy publicznych jest wtedy pusta.
// kluczTajny włącza część administracyjną (/admin), potrzebną tylko do prób narzędzi projektu testowego.
const urzadzenia=k=>k.czynniki??=[k.totp??[]].flat().map((sekret,i)=>({id:'czynnik-'+k.id+(i?'-'+(i+1):''),sekret,friendly_name:'Urządzenie '+(i+1),status:'verified'}))
const opisCzynnikow=k=>urzadzenia(k).map(({id,friendly_name,status})=>({id,friendly_name,status,factor_type:'totp',created_at:'2026-12-01T10:00:00Z'}))
export function wydawcaProbny(konta,{zegar=Date.now,zycie=3600,dozwolone=()=>true,kluczPubliczny='publiczny-klucz-probny',kluczTajny=null,algorytm='ES256'}={}){
  const lista=konta.map(k=>({id:randomUUID(),...k})),sekret=randomBytes(40).toString('base64url')
  const klucze=new Map()
  let czynny=null,sekretOdwolany=false
  function zmienKlucz(kid=randomUUID()){
    if(czynny)klucze.get(czynny).stan='previously_used'
    czynny=kid
    klucze.set(czynny,{stan:'in_use',para:generateKeyPairSync('ec',{namedCurve:'P-256'})})
    return czynny
  }
  if(algorytm==='ES256')zmienKlucz()
  const sesje=new Map(),odswiezenia=new Map(),wyzwania=new Map(),odzyskiwanie=new Map(),dziennik=[]
  let wydawca=null
  function zeton(s){
    const teraz=Math.floor(zegar()/1000),k=s.konto
    const t=b64(czynny?{alg:'ES256',kid:czynny,typ:'JWT'}:{alg:'HS256',typ:'JWT'})+'.'+b64({iss:wydawca,sub:k.id,aud:'authenticated',exp:teraz+zycie,iat:teraz,email:k.email,phone:'',
      app_metadata:{provider:'email',providers:['email']},user_metadata:{full_name:k.nazwa,role:k.rola},role:'authenticated',aal:s.aal,amr:s.amr,session_id:s.id,is_anonymous:false})
    return t+'.'+(czynny?sign('sha256',Buffer.from(t),{key:klucze.get(czynny).para.privateKey,dsaEncoding:'ieee-p1363'}):createHmac('sha256',sekret).update(t).digest()).toString('base64url')
  }
  // Podpis według numeru klucza, a dla HS256 bez znanego numeru według wspólnego sekretu.
  function prawdziwy(z){
    try{
      const [h,t,p]=z.split('.'),n=JSON.parse(Buffer.from(h,'base64url')),k=klucze.get(n.kid)
      if(k)return k.stan!=='revoked'&&n.alg==='ES256'&&verify('sha256',Buffer.from(h+'.'+t),{key:k.para.publicKey,dsaEncoding:'ieee-p1363'},Buffer.from(p,'base64url'))
      return n.alg==='HS256'&&!sekretOdwolany&&rowne(createHmac('sha256',sekret).update(h+'.'+t).digest('base64url'),p)
    }catch{return false}
  }
  const zamknijSesje=(k,poza)=>{for(const [id,s] of sesje)if(s.konto===k&&id!==poza)sesje.delete(id)}
  function odpowiedz(s){
    const odswiez=randomBytes(16).toString('hex')
    odswiezenia.set(odswiez,{sesja:s.id,uzyty:null})
    const k=s.konto,access_token=zeton(s)
    s.zetony.add(access_token)
    return {access_token,token_type:'bearer',expires_in:zycie,expires_at:Math.floor(zegar()/1000)+zycie,refresh_token:odswiez,
      user:{id:k.id,aud:'authenticated',role:'authenticated',email:k.email,user_metadata:{full_name:k.nazwa,role:k.rola},
        factors:opisCzynnikow(k)}}
  }
  const sesjaZadania=req=>{
    const z=/^Bearer (.+)$/.exec(req.headers.authorization??'')?.[1]
    return z?[...sesje.values()].find(s=>s.zetony.has(z)):undefined
  }
  const serwer=http.createServer(async(req,res)=>{
    const adres=new URL(req.url,'http://x'),sciezka=adres.pathname.replace('/auth/v1','')
    const wyslij=(kod,tresc)=>{res.writeHead(kod,{'content-type':'application/json'});res.end(tresc===undefined?'':JSON.stringify(tresc))}
    const blad=(kod,error_code,msg)=>wyslij(kod,{code:kod,error_code,msg})
    const origin=req.headers.origin
    if(origin&&dozwolone(origin)){
      res.setHeader('access-control-allow-origin',origin)
      res.setHeader('access-control-allow-headers','authorization,apikey,content-type')
      res.setHeader('access-control-allow-methods','GET,POST,PUT,DELETE,OPTIONS')
      res.setHeader('vary','origin')
    }
    if(req.method==='OPTIONS')return res.writeHead(204).end()
    dziennik.push(req.method+' '+sciezka+adres.search)
    if(sciezka==='/.well-known/jwks.json')return wyslij(200,{keys:[...klucze].filter(([,k])=>k.stan!=='revoked').map(([kid,k])=>({...k.para.publicKey.export({format:'jwk'}),alg:'ES256',kid,use:'sig',key_ops:['verify'],ext:true}))})
    const tajny=kluczTajny!==null&&req.headers.apikey===kluczTajny
    if(req.headers.apikey!==kluczPubliczny&&!tajny)return blad(401,'no_authorization','No API key found in request')
    if(req.method==='GET'&&sciezka==='/health')return wyslij(200,{name:'GoTrue',version:'proba'})
    if(req.method==='GET'&&sciezka==='/user'){
      const z=/^Bearer (.+)$/.exec(req.headers.authorization??'')?.[1]
      if(!z||!prawdziwy(z))return blad(403,'bad_jwt','invalid JWT: unable to parse or verify signature')
      const d=JSON.parse(Buffer.from(z.split('.')[1],'base64url')),k=lista.find(x=>x.id===d.sub)
      if(d.exp*1000<=zegar())return blad(403,'bad_jwt','invalid JWT: token is expired')
      if(!k)return blad(403,'user_not_found','User from sub claim in JWT does not exist')
      if(!sesje.has(d.session_id))return blad(403,'session_not_found','Session from session_id claim in JWT does not exist')
      if(k.blokada)return blad(403,'user_banned','User is banned')
      return wyslij(200,{id:k.id,aud:'authenticated',role:'authenticated',email:k.email,is_anonymous:false,user_metadata:{full_name:k.nazwa,role:k.rola},factors:opisCzynnikow(k)})
    }
    let q={}
    try{
      let t=''
      for await(const f of req)t+=f
      q=t?JSON.parse(t):{}
    }catch{return blad(400,'bad_json','Could not parse request body as JSON')}
    const teraz=()=>Math.floor(zegar()/1000)
    const otworz=(k,metoda)=>{
      const s={id:randomUUID(),konto:k,aal:'aal1',amr:[{method:metoda,timestamp:teraz()}],zetony:new Set()}
      sesje.set(s.id,s)
      return odpowiedz(s)
    }
    const zajety=k=>!!q.email&&lista.some(x=>x!==k&&x.email===q.email),odmowaAdresu=()=>blad(422,'email_exists','A user with this email address has already been registered')
    if(sciezka.startsWith('/admin/')){
      if(!tajny)return blad(403,'not_admin','User not allowed')
      const [,id]=/^\/admin\/users\/([^/]+)$/.exec(sciezka)??[],k=lista.find(x=>x.id===id),opis=k=>({id:k.id,email:k.email,banned_until:k.blokada?'9999-12-31T00:00:00Z':null})
      if(req.method==='GET'&&sciezka==='/admin/users')return wyslij(200,{users:lista.map(opis),aud:'authenticated'})
      if(req.method==='POST'&&sciezka==='/admin/users'){
        if(zajety(null))return odmowaAdresu()
        const nowe={id:q.id??randomUUID(),email:q.email,haslo:q.password,nazwa:q.user_metadata?.full_name??'',rola:q.user_metadata?.role}
        lista.push(nowe)
        return wyslij(200,opis(nowe))
      }
      if(req.method==='POST'&&sciezka==='/admin/generate_link'&&q.type==='recovery'){
        const kto=lista.find(x=>x.email===q.email),hashed_token=randomBytes(28).toString('hex')
        if(!kto)return blad(404,'user_not_found','User with this email not found')
        odzyskiwanie.set(hashed_token,kto)
        return wyslij(200,{...opis(kto),hashed_token,verification_type:'recovery'})
      }
      if(!k)return blad(404,'user_not_found','User not found')
      if(req.method==='DELETE'){
        zamknijSesje(k)
        lista.splice(lista.indexOf(k),1)
        return wyslij(200,{})
      }
      if(req.method!=='PUT')return blad(405,'method_not_allowed','method not allowed')
      if(zajety(k))return odmowaAdresu()
      if(q.ban_duration!==undefined)k.blokada=q.ban_duration!=='none'
      if(q.email)k.email=q.email
      if(q.user_metadata)k.rola=q.user_metadata.role??k.rola
      return wyslij(200,opis(k))
    }
    if(req.method==='PUT'&&sciezka==='/user'){
      const s=sesjaZadania(req)
      if(!s)return blad(403,'session_not_found','Session from session_id claim in JWT does not exist')
      if(zajety(s.konto))return odmowaAdresu()
      if(q.password){
        if(rowne(q.password,s.konto.haslo))return blad(422,'same_password','New password should be different from the old password.')
        s.konto.haslo=q.password
        zamknijSesje(s.konto,s.id)
      }
      return wyslij(200,{id:s.konto.id,email:s.konto.email})
    }
    const doUsuniecia=req.method==='DELETE'&&/^\/factors\/([^/]+)$/.exec(sciezka)
    if(doUsuniecia){
      const s=sesjaZadania(req),u=s&&urzadzenia(s.konto).find(u=>u.id===doUsuniecia[1])
      if(!u)return blad(404,'mfa_factor_not_found','Factor not found')
      if(u.status==='verified'&&s.aal!=='aal2')return blad(422,'insufficient_aal','AAL2 required to unenroll verified factor')
      s.konto.czynniki=urzadzenia(s.konto).filter(x=>x!==u)
      // Sesje potwierdzone tym urządzeniem wracają do poziomu samego hasła.
      for(const x of sesje.values())if(x.konto===s.konto&&x.czynnik===u.id)Object.assign(x,{aal:'aal1',czynnik:null,amr:x.amr.filter(a=>a.method!=='totp')})
      return wyslij(200,{id:u.id})
    }
    if(req.method!=='POST')return blad(404,'not_found','not found')
    if(sciezka==='/signup')return q.email?blad(422,'signup_disabled','Signups not allowed for this instance'):blad(422,'anonymous_provider_disabled','Anonymous sign-ins are disabled')
    if(sciezka==='/verify'){
      const k=q.type==='recovery'?odzyskiwanie.get(q.token_hash):null
      if(!k)return blad(403,'otp_expired','Email link is invalid or has expired')
      odzyskiwanie.delete(q.token_hash)
      return wyslij(200,otworz(k,'otp'))
    }
    if(sciezka==='/token'&&adres.searchParams.get('grant_type')==='password'){
      const k=lista.find(x=>x.email===String(q.email??'').trim().toLowerCase())
      if(!k||!rowne(k.haslo,q.password))return blad(400,'invalid_credentials','Invalid login credentials')
      if(k.blokada)return blad(400,'user_banned','User is banned')
      return wyslij(200,otworz(k,'password'))
    }
    if(sciezka==='/token'&&adres.searchParams.get('grant_type')==='refresh_token'){
      const o=odswiezenia.get(q.refresh_token),s=sesje.get(o?.sesja)
      if(!s)return blad(400,'refresh_token_not_found','Invalid Refresh Token: Refresh Token Not Found')
      // Drugie użycie po dziesięciu sekundach wygląda na kradzież: cała sesja przepada.
      if(o.uzyty!==null&&zegar()-o.uzyty>10000){
        sesje.delete(s.id)
        return blad(400,'refresh_token_already_used','Invalid Refresh Token: Already Used')
      }
      o.uzyty??=zegar()
      s.amr=[...s.amr.filter(a=>a.method!=='token_refresh'),{method:'token_refresh',timestamp:teraz()}]
      return wyslij(200,odpowiedz(s))
    }
    const s=sesjaZadania(req)
    if(!s)return blad(401,'bad_jwt','invalid JWT')
    if(sciezka==='/factors'&&q.factor_type==='totp'){
      const lista=urzadzenia(s.konto),nazwa=q.friendly_name??''
      if(lista.some(u=>u.status==='verified')&&s.aal!=='aal2')return blad(403,'insufficient_aal','AAL2 required to enroll a new factor')
      if(nazwa&&lista.some(u=>u.friendly_name===nazwa))return blad(422,'mfa_factor_name_conflict','A factor with the friendly name "'+nazwa+'" for this user already exists')
      const u={id:lista.some(u=>u.id==='czynnik-'+s.konto.id)?randomUUID():'czynnik-'+s.konto.id,sekret:nowySekret(),friendly_name:nazwa,status:'unverified'}
      lista.push(u)
      return wyslij(200,{id:u.id,type:'totp',friendly_name:nazwa,totp:{qr_code:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 21 21"><rect x="0" y="0" width="7" height="7"/><rect x="14" y="0" width="7" height="7"/><rect x="0" y="14" width="7" height="7"/></svg>',secret:u.sekret,uri:'otpauth://totp/proba?secret='+u.sekret}})
    }
    const czynnik=/^\/factors\/([^/]+)\/(challenge|verify)$/.exec(sciezka),u=czynnik&&urzadzenia(s.konto).find(u=>u.id===czynnik[1])
    if(u){
      if(czynnik[2]==='challenge'){
        const id=randomUUID()
        wyzwania.set(id,s.id+'/'+u.id)
        return wyslij(200,{id,type:'totp',expires_at:teraz()+300})
      }
      if(wyzwania.get(q.challenge_id)!==s.id+'/'+u.id||![0,-30000,30000].some(d=>rowne(totp(u.sekret,zegar()+d),q.code)))return blad(422,'mfa_verification_failed','Invalid TOTP code entered')
      wyzwania.delete(q.challenge_id)
      u.status='verified'
      // Drugi składnik włączony na jednym urządzeniu zamyka sesje bez niego.
      for(const [id,x] of sesje)if(x.konto===s.konto&&x!==s&&x.aal==='aal1')sesje.delete(id)
      // Potwierdzenie wymienia też żeton odświeżania. Poprzedni liczy się od tej chwili jako użyty.
      for(const o of odswiezenia.values())if(o.sesja===s.id)o.uzyty??=zegar()
      Object.assign(s,{aal:'aal2',czynnik:u.id,amr:[...s.amr.filter(a=>a.method!=='totp'),{method:'totp',timestamp:teraz()}]})
      return wyslij(200,odpowiedz(s))
    }
    if(sciezka==='/logout'){
      // Domyślnie wylogowanie zamyka wszystkie sesje osoby, tak jak u dostawcy.
      const zakres=adres.searchParams.get('scope')??'global'
      if(zakres!=='local')zamknijSesje(s.konto,zakres==='others'?s.id:undefined)
      if(zakres!=='others')sesje.delete(s.id)
      return res.writeHead(204).end()
    }
    blad(404,'not_found','not found')
  })
  return {
    kluczPubliczny,dziennik,
    konta:()=>lista.map(k=>({...k})),
    otwarteSesje:()=>sesje.size,
    // Tak jak w panelu dostawcy: nowy klucz podpisuje, poprzedni jeszcze sprawdza, a odwołany już nie.
    nowyKlucz:zmienKlucz,
    odwolajSekret(){sekretOdwolany=true},
    odwolajKlucz(kid){klucze.get(kid).stan='revoked'},
    kluczPodpisu:()=>czynny,
    // Gdy przed wydawcą stoi pośrednik, żetony muszą nosić adres, który widzi One.
    podAdresem(adres){wydawca=adres},
    // Zmiana hasła, na przykład po resecie, zamyka wszystkie pozostałe sesje osoby.
    zmienHaslo(email,haslo){const k=lista.find(x=>x.email===email);k.haslo=haslo;zamknijSesje(k)},
    // Sesja otwarta samym hasłem na innym urządzeniu. Zwraca żeton odświeżania.
    samoHaslo(email){const k=lista.find(x=>x.email===email),s={id:randomUUID(),konto:k,aal:'aal1',amr:[{method:'password',timestamp:Math.floor(zegar()/1000)}],zetony:new Set()};sesje.set(s.id,s);return odpowiedz(s).refresh_token},
    zablokuj(email,tak=true){lista.find(x=>x.email===email).blokada=tak},
    usunKonto(email){const i=lista.findIndex(x=>x.email===email);zamknijSesje(lista[i]);lista.splice(i,1)},
    async start(){
      await new Promise(r=>serwer.listen(0,'127.0.0.1',r))
      return wydawca='http://127.0.0.1:'+serwer.address().port+'/auth/v1'
    },
    zamknij:()=>new Promise(r=>{serwer.closeAllConnections();serwer.close(r)})
  }
}
// Konta do próby lokalnej. Hasła powstają na tym komputerze i zostają w pliku poza repozytorium,
// dzięki czemu po ponownym starcie to są te same osoby.
export function kontaLokalne(plik){
  if(!existsSync(plik)){
    const osoby=[['ania@example.test','Ania Zawodniczka','zawodnik'],['ela@example.test','Ela Zawodniczka','zawodnik'],['piotr@example.test','Piotr Trener','trener'],['wiola@example.test','Wiola Właścicielka','trener']]
    writeFileSync(plik,JSON.stringify(osoby.map(([email,nazwa,rola])=>({id:randomUUID(),email,nazwa,rola,haslo:'proba-'+randomBytes(6).toString('base64url'),...(rola==='trener'?{totp:nowySekret()}:{})})),null,1),{mode:0o600})
  }
  return JSON.parse(readFileSync(plik,'utf8'))
}
