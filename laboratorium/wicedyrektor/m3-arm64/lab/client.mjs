import http from 'node:http'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const host='one.test.ts.net'
function fetch(url,opts){
 return new Promise((ok,no)=>{
 const req=http.request({socketPath:'/run/one/one.sock',path:url,method:opts.method,headers:{...opts.headers,origin:'https://'+host,host,'tailscale-user-login':'test'}},res=>{
 let data='';res.on('data',x=>data+=x);res.on('end',()=>ok({status:res.statusCode,json:async()=>JSON.parse(data)}))
 });req.on('error',no);req.end(opts.body)
 })
}
export function osoba(s,w){
  const k={klucz:w.kluczPubliczny},o={
    async konto(sciezka,{metoda='POST',tresc,zeton,naglowki={}}={}){const r=await fetch(s.adresLogowania+sciezka,{method:metoda,headers:{apikey:k.klucz,'content-type':'application/json',origin:s.adres,...(zeton?{authorization:'Bearer '+zeton}:{}),...naglowki},...(tresc?{body:JSON.stringify(tresc)}:{})});return {s:r.status,j:await r.json().catch(()=>null)}},
    async v1(typ,q={},sesja){const r=await fetch(s.adres+'/v1',{method:'POST',headers:{origin:s.adres,'content-type':'application/json'},body:JSON.stringify({typ,q,...(sesja??{})})});return {s:r.status,j:await r.json().catch(()=>null)}},
    async zaloz(nazwa,haslo){const r=await o.konto('/konta',{tresc:{nazwa,haslo}});assert.equal(r.s,200,JSON.stringify(r.j));Object.assign(o,{login:r.j.login,haslo,odzyskanie:r.j.kod,nazwa});return o.wejdz(true)},
    async zeton(){
      const r=await o.konto('/token?grant_type=password',{tresc:{email:o.login,password:o.haslo}})
      assert.equal(r.s,200,JSON.stringify(r.j))
      let j=r.j
      if(o.sekret){const c=await o.konto('/factors/'+j.user.factors[0].id+'/challenge',{tresc:{},zeton:j.access_token}),v=await o.konto('/factors/'+j.user.factors[0].id+'/verify',{tresc:{challenge_id:c.j.id,code:totp(o.sekret,s.zegar())},zeton:j.access_token});assert.equal(v.s,200,JSON.stringify(v.j));j=v.j}
      return j.access_token
    },
    async wejdz(nowa=false,rola='zawodnik'){
      const dowod=o.ostatni=await o.zeton(),w=await o.v1('wejscie',nowa?{typ:'zarejestruj',dostawca:'biegamy',dowod,nazwa:o.nazwa}:{typ:'zaloguj',dostawca:'biegamy',dowod})
      assert.equal(w.s,200);Object.assign(o,{id:w.j.konto,tozsamosc:w.j.zeton})
      return o.rola(rola)
    },
    async rola(rola){const r=await o.v1('wejscie',{typ:'wejdz',zeton:o.tozsamosc,org:'dom',rola});assert.equal(r.s,200,rola);o.sesja={sesja:r.j.sesja};return o},
    async surowo(typ,q={}){const k=await o.v1('kontekst',{},o.sesja);return o.v1(typ,q,{...o.sesja,rewizja:k.j?.rewizja})},
    async ok(typ,q={}){const r=await o.surowo(typ,q);assert.equal(r.s,200,o.nazwa+' '+typ+' '+JSON.stringify(r.j));return r.j},
    gen:q=>o.v1('wejscie',{typ:'polecenie',zeton:o.tozsamosc,org:'dom',rola:o.jakoTrener?'trener':'zawodnik',q}),
    dom:async q=>{const r=await o.v1('wejscie',{zeton:o.tozsamosc,...q});assert.equal(r.s,200,JSON.stringify(q));return r.j},
    async telefon(){const z=await o.zeton(),f=(await o.konto('/factors',{tresc:{factor_type:'totp',friendly_name:'Telefon'},zeton:z})).j,c=(await o.konto('/factors/'+f.id+'/challenge',{tresc:{},zeton:z})).j,v=await o.konto('/factors/'+f.id+'/verify',{tresc:{challenge_id:c.id,code:totp(f.totp.secret,s.zegar())},zeton:z});assert.equal(v.s,200);o.sekret=f.totp.secret}
  }
  return o
}
export const wpis=(o,utc,metry,czas,wersja=0)=>o.ok('zapiszReczny',{utc,metry,czas,wersja,potwierdzam:true})
const users=['Ala','Jan'].map(()=>osoba({adres:'',adresLogowania:'/konto-one'},{kluczPubliczny:'ten-komputer'}))
const file='/state/test-login'
if(!fs.existsSync(file)){
 await Promise.all(users.map((u,i)=>u.zaloz(['Ala','Jan'][i],crypto.randomUUID())))
 console.log('2 accounts OK')
 fs.writeFileSync(file,JSON.stringify(users.map(({login,haslo})=>({login,haslo}))))
 for(let i=0;i<3;i++)await Promise.all(users.map(async (u,j)=>wpis(u,Date.now()-(i+1)*86400000,5000+j*300,1800,(await u.ok('porownaj')).wersja)))
}else{
 const a=JSON.parse(fs.readFileSync(file))
 await Promise.all(users.map((u,i)=>Object.assign(u,a[i]).wejdz()))
}
for(let j=0;j<2;j++){
 const t=(await users[j].ok('treningi')).wpisy
 assert.equal(t.length,3);assert.ok(t.every(x=>x.metry===5000+300*j))
}
console.log('6 runs OK')
const release=await (await fetch('/wersja-live',{method:'GET'})).json()
assert.equal(release.sha,'c93432821928fc604b80aa902c8b082ca67629ef')
assert.equal(release.wieslaw,true)
for(const name of ['wiechu','tempo','lokalne','okresy','jezyk','rozpoznanie'])
 assert.equal((await fetch('/wiechu/'+name+'.mjs',{method:'GET'})).status,200)
const {zdanieOTempie}=await import('/app/one/czeslaw/tempo.mjs')
const w=(await users[0].ok('treningi')).wpisy[0]
const answer=zdanieOTempie(w)
assert.match(answer,/6:00/)
console.log(answer)
if(process.argv.includes('--finish')){
 const end=Date.now()+36000
 let i=0
 fs.writeFileSync('/state/active','1')
 while(Date.now()<end){
  await Promise.all(users.map(async(u,j)=>wpis(u,Date.now()-(i+4)*86400000,5000+j*300,1800,(await u.ok('porownaj')).wersja)))
  i++
 }
 for(const [j,u] of users.entries()){
  const ids=new Set()
  let od=0
  do{
   const page=await u.ok('treningi',{od})
   assert.equal(page.ile,3+i)
   assert.ok(page.wpisy.every(w=>w.metry===5000+300*j))
   for(const w of page.wpisy)ids.add(w.id)
   od=page.dalej
  }while(od!==undefined)
  assert.equal(ids.size,3+i)
 }
 console.log('additional runs verified',i*2)
}
