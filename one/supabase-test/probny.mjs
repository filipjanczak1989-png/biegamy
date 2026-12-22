import http from 'node:http'
import {randomUUID} from 'node:crypto'
import {wydawcaProbny} from '../convergence/wydawca-probny.mjs'
import {postgres} from './postgres.mjs'

// Atrapa całego projektu Supabase na tym komputerze: zarząd, logowanie, klucze podpisu i baza (prawdziwy, pusty Postgres).
// Służy wyłącznie do sprawdzenia, że nasze narzędzia działają. Nie zastępuje odbioru na prawdziwym projekcie.
export async function supabaseProbny({zegar=Date.now,nazwa='biegamy-one-test',algorytm='ES256',przygotujBaze=''}={}){
  const ref='abcdefghijklmnopqrst',zeton='sbp_'+randomUUID().replaceAll('-',''),publiczny='sb_publishable_'+randomUUID(),tajny='sb_secret_'+randomUUID()
  const auth=wydawcaProbny([],{zegar,kluczPubliczny:publiczny,kluczTajny:tajny,algorytm}),wydawca=await auth.start(),baza=postgres(),wywolania=[]
  // Uprawnienia, z jakimi Supabase zakłada projekt. Istnieją tylko w jednorazowej bazie na tym komputerze, żeby próba wykazała, że zamkniecie.sql je odbiera.
  baza.zapytaj(`create role anon; create role authenticated; create role service_role; grant usage on schema public to anon, authenticated, service_role; -- bramka:przyklad
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role; -- bramka:przyklad
    create schema auth; create table auth.users (id uuid, email text); grant usage on schema auth to anon, authenticated; -- bramka:przyklad
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid$$;`+przygotujBaze)
  // Ustawienia nowego projektu, zanim ruszy nasze narzędzie: otwarte zakładanie kont.
  const ustawienia={disable_signup:false,external_email_enabled:true,external_phone_enabled:false,external_anonymous_users_enabled:false,mailer_autoconfirm:false,mailer_allow_unverified_email_sign_ins:false,
    mailer_secure_email_change_enabled:true,jwt_exp:3600,password_min_length:6,refresh_token_rotation_enabled:true,security_refresh_token_reuse_interval:10,security_manual_linking_enabled:false,
    mfa_totp_enroll_enabled:true,mfa_totp_verify_enabled:true,site_url:'http://localhost:3000',uri_allow_list:''}
  const klucze=new Map(algorytm==='ES256'?[[auth.kluczPodpisu(),{status:'in_use'}]]:[])
  const serwer=http.createServer(async(req,res)=>{
    const u=new URL(req.url,'http://x'),wyslij=(s,x)=>{res.writeHead(s,{'content-type':'application/json'});res.end(JSON.stringify(x))}
    let t=''
    for await(const f of req)t+=f
    const q=t?JSON.parse(t):{}
    if(u.pathname.startsWith('/auth/v1')){
      const r=await fetch(wydawca.replace('/auth/v1','')+req.url,{method:req.method,headers:Object.fromEntries(['apikey','authorization','content-type','origin'].filter(n=>req.headers[n]).map(n=>[n,req.headers[n]])),...(t?{body:t}:{})})
      res.writeHead(r.status,{'content-type':'application/json'})
      return res.end(await r.text())
    }
    if(u.pathname.startsWith('/rest/v1/')){
      if(req.headers.apikey!==publiczny)return wyslij(401,{message:'Invalid API key'})
      const z=/^Bearer (.+)$/.exec(req.headers.authorization??'')?.[1],d=z?JSON.parse(Buffer.from(z.split('.')[1],'base64url')):null,tabela=u.pathname.slice(9)
      const kol=u.searchParams.get('select')??'*'
      if(!/^\w+$/.test(tabela)||!/^[\w*,]+$/.test(kol))return wyslij(400,{})
      // Tak jak PostgREST: rola i numer osoby z żetonu, a potem zwykłe uprawnienia i RLS bazy.
      const rola=d?'authenticated':'anon'
      try{
        baza.zapytaj(`set role ${rola}; select 1 from public.${tabela} limit 0;`)
        const w=baza.zapytaj(`create temp table wynik (j json); grant all on wynik to ${rola}; set role ${rola}; select set_config('request.jwt.claim.sub','${d?.sub??''}',false) \\g /dev/null
          insert into wynik select json_agg(x) from (select ${kol} from public.${tabela}) x; do $$ begin raise exception '%', (select 'WYNIK'||coalesce(j::text,'[]') from wynik); end $$;`)
        return wyslij(200,w)
      }catch(e){
        const w=/WYNIK(.*)/.exec(e.message)
        return w?wyslij(200,JSON.parse(w[1])):wyslij(/does not exist/.test(e.message)?404:d?403:401,{message:e.message})
      }
    }
    if(req.headers.authorization!=='Bearer '+zeton)return wyslij(401,{message:'Unauthorized'})
    const s=u.pathname.replace('/v1/projects/'+ref,''),m=req.method
    wywolania.push(m+' '+s)
    if(s==='')return wyslij(200,{id:ref,name:nazwa,region:'eu-central-1',status:'ACTIVE_HEALTHY'})
    if(s==='/health')return wyslij(200,['auth','db','rest'].map(name=>({name,healthy:true,status:'ACTIVE_HEALTHY'})))
    if(s==='/api-keys')return wyslij(200,[{type:'legacy',name:'anon'},{type:'publishable',name:'default',api_key:publiczny},{type:'secret',name:'default',api_key:u.searchParams.get('reveal')==='true'?tajny:null}])
    if(s==='/config/auth'&&m==='GET')return wyslij(200,ustawienia)
    if(s==='/config/auth'&&m==='PATCH')return wyslij(200,Object.assign(ustawienia,q))
    if(s==='/config/auth/signing-keys'){
      if(m==='POST'){const id=randomUUID();klucze.set(id,{status:q.status});return wyslij(201,{id,algorithm:q.algorithm,status:q.status})}
      return wyslij(200,{keys:[...klucze].map(([id,k])=>({id,algorithm:'ES256',status:k.status}))})
    }
    const klucz=/^\/config\/auth\/signing-keys\/([^/]+)$/.exec(s)
    if(klucz&&m==='PATCH'){
      const k=klucze.get(klucz[1])
      if(q.status==='in_use'){
        for(const x of klucze.values())if(x.status==='in_use')x.status='previously_used'
        auth.nowyKlucz(klucz[1])
      }
      if(q.status==='revoked')auth.odwolajKlucz(klucz[1])
      k.status=q.status
      return wyslij(200,{id:klucz[1],status:q.status})
    }
    if(s==='/database/query')try{return wyslij(201,baza.zapytaj(q.query))}catch(e){return wyslij(400,{message:e.message})}
    wyslij(404,{message:'not found'})
  })
  await new Promise(r=>serwer.listen(0,'127.0.0.1',r))
  const adres='http://127.0.0.1:'+serwer.address().port
  auth.podAdresem(adres+'/auth/v1')
  return {ref,zeton,publiczny,tajny,adres,auth,baza,ustawienia,wywolania,async zamknij(){serwer.closeAllConnections();await new Promise(r=>serwer.close(r));await auth.zamknij();baza.zamknij()}}
}
