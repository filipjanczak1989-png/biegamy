import http from 'node:http'
import {createHmac,generateKeyPairSync,randomBytes,randomUUID,sign,timingSafeEqual} from 'node:crypto'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'

// Próbny wydawca logowania na tym komputerze. Odtwarza tę część publicznego API logowania BiegaMy.run
// (Supabase Auth), z której korzysta One: hasło, drugi składnik TOTP, odświeżenie, wylogowanie i klucze
// publiczne. Klucz podpisu, hasła i konta powstają w pamięci. Z produkcją nie łączy się nic.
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
export function wydawcaProbny(konta,{zegar=Date.now,zycie=3600,dozwolone=()=>true,kluczPubliczny='publiczny-klucz-probny'}={}){
  const lista=konta.map(k=>({id:randomUUID(),...k}))
  let para=generateKeyPairSync('ec',{namedCurve:'P-256'}),kid=randomUUID()
  const sesje=new Map(),odswiezenia=new Map(),wyzwania=new Map(),dziennik=[]
  let wydawca=null
  function zeton(s){
    const teraz=Math.floor(zegar()/1000),k=s.konto
    const t=b64({alg:'ES256',kid,typ:'JWT'})+'.'+b64({iss:wydawca,sub:k.id,aud:'authenticated',exp:teraz+zycie,iat:teraz,email:k.email,phone:'',
      app_metadata:{provider:'email',providers:['email']},user_metadata:{full_name:k.nazwa,role:k.rola},role:'authenticated',aal:s.aal,amr:s.amr,session_id:s.id,is_anonymous:false})
    return t+'.'+sign('sha256',Buffer.from(t),{key:para.privateKey,dsaEncoding:'ieee-p1363'}).toString('base64url')
  }
  function odpowiedz(s){
    const odswiez=randomBytes(16).toString('hex')
    odswiezenia.set(odswiez,s.id)
    const k=s.konto,access_token=zeton(s)
    s.zetony.add(access_token)
    return {access_token,token_type:'bearer',expires_in:zycie,expires_at:Math.floor(zegar()/1000)+zycie,refresh_token:odswiez,
      user:{id:k.id,aud:'authenticated',role:'authenticated',email:k.email,user_metadata:{full_name:k.nazwa,role:k.rola},
        factors:k.totp?[{id:'czynnik-'+k.id,factor_type:'totp',status:'verified',friendly_name:'telefon'}]:[]}}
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
      res.setHeader('access-control-allow-methods','GET,POST,OPTIONS')
      res.setHeader('vary','origin')
    }
    if(req.method==='OPTIONS')return res.writeHead(204).end()
    dziennik.push(req.method+' '+sciezka+adres.search)
    if(sciezka==='/.well-known/jwks.json')return wyslij(200,{keys:[{...para.publicKey.export({format:'jwk'}),alg:'ES256',kid,use:'sig',key_ops:['verify'],ext:true}]})
    if(req.method!=='POST'||req.headers.apikey!==kluczPubliczny)return blad(401,'no_authorization','No API key found in request')
    let q={}
    try{
      let t=''
      for await(const f of req)t+=f
      q=t?JSON.parse(t):{}
    }catch{return blad(400,'bad_json','Could not parse request body as JSON')}
    const teraz=()=>Math.floor(zegar()/1000)
    if(sciezka==='/token'&&adres.searchParams.get('grant_type')==='password'){
      const k=lista.find(x=>x.email===String(q.email??'').trim().toLowerCase())
      if(!k||!rowne(k.haslo,q.password))return blad(400,'invalid_credentials','Invalid login credentials')
      const s={id:randomUUID(),konto:k,aal:'aal1',amr:[{method:'password',timestamp:teraz()}],zetony:new Set()}
      sesje.set(s.id,s)
      return wyslij(200,odpowiedz(s))
    }
    if(sciezka==='/token'&&adres.searchParams.get('grant_type')==='refresh_token'){
      const s=sesje.get(odswiezenia.get(q.refresh_token))
      if(!s)return blad(400,'refresh_token_not_found','Invalid Refresh Token: Refresh Token Not Found')
      odswiezenia.delete(q.refresh_token)
      s.amr=[...s.amr.filter(a=>a.method!=='token_refresh'),{method:'token_refresh',timestamp:teraz()}]
      return wyslij(200,odpowiedz(s))
    }
    const s=sesjaZadania(req)
    if(!s)return blad(401,'bad_jwt','invalid JWT')
    const czynnik=/^\/factors\/([^/]+)\/(challenge|verify)$/.exec(sciezka)
    if(czynnik&&czynnik[1]==='czynnik-'+s.konto.id){
      if(czynnik[2]==='challenge'){
        const id=randomUUID()
        wyzwania.set(id,s.id)
        return wyslij(200,{id,type:'totp',expires_at:teraz()+300})
      }
      if(wyzwania.get(q.challenge_id)!==s.id||![0,-30000,30000].some(d=>rowne(totp(s.konto.totp,zegar()+d),q.code)))return blad(422,'mfa_verification_failed','Invalid TOTP code entered')
      wyzwania.delete(q.challenge_id)
      s.aal='aal2'
      s.amr=[...s.amr,{method:'totp',timestamp:teraz()}]
      return wyslij(200,odpowiedz(s))
    }
    if(sciezka==='/logout'){
      sesje.delete(s.id)
      return res.writeHead(204).end()
    }
    blad(404,'not_found','not found')
  })
  return {
    kluczPubliczny,dziennik,
    konta:()=>lista.map(k=>({...k})),
    otwarteSesje:()=>sesje.size,
    // Rotacja klucza podpisu, tak jak w panelu dostawcy.
    nowyKlucz(){para=generateKeyPairSync('ec',{namedCurve:'P-256'});kid=randomUUID()},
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
