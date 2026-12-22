import assert from 'node:assert/strict'
import {createHmac,randomBytes,randomUUID} from 'node:crypto'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {MIEJSCA} from '../hosting/decyzje.mjs'
import {gospodarz} from '../hosting/gospodarz.mjs'
import {glowa,pusty} from '../hosting/usuniecia.mjs'
import {totp} from '../convergence/wydawca-probny.mjs'
import {porownaj,ZAMKNIECIE} from './ustawienia.mjs'

// Odbiór prawdziwego projektu logowania: One startuje na tym komputerze, a konta są syntetyczne i znikają na końcu.
// Żaden krok nie wysyła wiadomości e-mail. Nieudany krok nie przerywa pozostałych, ale cały odbiór jest wtedy nieudany.
const b64=x=>Buffer.from(typeof x==='string'?x:JSON.stringify(x)).toString('base64url')
const tresc=z=>JSON.parse(Buffer.from(z.split('.')[1],'base64url')),naglowek=z=>JSON.parse(Buffer.from(z.split('.')[0],'base64url'))
export async function odbior(k,{strona,tryb='test',zegar=Date.now,czekaj=ms=>new Promise(r=>setTimeout(r,ms)),pisz=()=>{}}={}){
  const kroki=[],proba=randomBytes(3).toString('hex'),konta=new Set(),dir=mkdtempSync(join(tmpdir(),'odbior-'))
  const krok=async(nazwa,fn)=>{
    let blad=null
    try{await fn()}catch(e){blad=e instanceof assert.AssertionError?e.message.split('\n').slice(0,12).join(' ').slice(0,400):String(e.message).slice(0,400)}
    kroki.push({nazwa,wynik:blad?'niezaliczony':'zaliczony',...(blad?{powod:blad}:{})})
    pisz((blad?'NIE  ':'ok   ')+nazwa+(blad?' · '+blad:''))
  }
  const {publiczny}=await k.klucze()
  // One jest tu puste i znika po odbiorze, więc nie ma kogo przywrócić ze starej kopii. Potwierdzenie drugiej lokalizacji zapisuje sam odbiór.
  const lustro=join(dir,'stan.json'),rozruch='odbior'
  writeFileSync(lustro,JSON.stringify({start:{rozruch,wynik:'zgodny',...glowa(pusty()),czas:zegar()}}))
  const u=await gospodarz({tryb,katalog:join(dir,'bazy'),kopie:join(dir,'kopie'),lustro,rozruch,kluczKopii:randomBytes(32).toString('hex'),logowanie:{wydawca:k.wydawca,klucz:publiczny},miejsca:MIEJSCA,zegar,commit:'odbior',pisz(){}})
  const o='http://127.0.0.1:'+u.port
  const one=async(typ,q={},sesja,rewizja)=>{
    const r=await fetch(o+'/v1',{method:'POST',headers:{origin:o,'content-type':'application/json'},body:JSON.stringify({typ,q,sesja,rewizja})})
    return {s:r.status,j:await r.json().catch(()=>null)}
  }
  const wejscie=q=>one('wejscie',{dostawca:'biegamy',...q}),nazwy={}
  async function osoba(imie,dodatek={}){
    const haslo='P'+randomBytes(9).toString('hex')+'!a1',email=imie+'-'+proba+'@example.test'
    const r=await k.admin('/users',{email,password:haslo,email_confirm:true,...dodatek})
    assert.equal(r.s,200,'założenie konta: '+r.s+' '+(r.j?.msg??r.j?.error_code??''))
    konta.add(r.j.id)
    return nazwy[imie]={id:r.j.id,email,haslo}
  }
  const zaloguj=async x=>{const r=await k.auth('/token?grant_type=password',{email:x.email,password:x.haslo});return r.s===200?r.j:null}
  const odswiez=async s=>{const r=await k.auth('/token?grant_type=refresh_token',{refresh_token:s.refresh_token});return r.s===200?r.j:null}
  // Dwa żetony z tej samej sekundy mają identyczną treść, a One przyjmuje każdy tylko raz.
  const swiezo=async()=>czekaj(1100)
  // Zwraca odpowiedź One (s, j) i sesję w projekcie logowania (auth).
  async function wejdz(x,co='zaloguj'){
    await swiezo()
    const auth=await zaloguj(x)
    assert.ok(auth,'logowanie w projekcie')
    return {auth,...await wejscie({typ:co,dowod:auth.access_token,...(co==='zarejestruj'?{nazwa:'Osoba próbna',kod:u.zaproszenie()}:{})})}
  }

  try{
    await krok('Projekt: ustawienia logowania takie, jak zapisane w repozytorium',async()=>assert.deepEqual(await porownaj(k,strona),[]))
    await krok('Zakładanie kont z zewnątrz jest zamknięte, także anonimowe',async()=>{
      const a=await k.auth('/signup',{email:'obcy-'+proba+'@example.test',password:'Obce-haslo-123'}),b=await k.auth('/signup',{data:{}})
      assert.deepEqual([a.s,a.j?.error_code,b.s>=400],[422,'signup_disabled',true])
    })
    await krok('Baza projektu jest zamknięta dla przeglądarki, a nowa tabela dostaje RLS sama',async()=>{
      await k.sql('create table public.one_proba_straz (x integer); insert into public.one_proba_straz values (1);')
      try{
        const [w]=await k.sql("select relrowsecurity as rls, has_table_privilege('anon','public.one_proba_straz','select') or has_table_privilege('authenticated','public.one_proba_straz','select') as dostep from pg_class where oid = 'public.one_proba_straz'::regclass",true)
        assert.deepEqual([w.rls,w.dostep],[true,false])
        const r=await k.tabela('one_proba_straz?select=*')
        assert.ok(r.s>=400,'API oddało tabelę: '+r.s)
      }finally{await k.sql('drop table if exists public.one_proba_straz')}
    })

    let ania,konto
    await krok('Istniejące konto zachowuje swój numer i wchodzi do One bez ponownej rejestracji',async()=>{
      const id=randomUUID()
      ania=await osoba('ania',{id,user_metadata:{full_name:'Ania Próbna',role:'admin'}})
      assert.equal(ania.id,id,'projekt przyjął numer z zewnątrz')
      await swiezo()
      assert.equal((await wejscie({typ:'zarejestruj',dowod:(await zaloguj(ania)).access_token,nazwa:'Bez zaproszenia'})).s,403,'samo konto BiegaMy.run nie wystarcza do Bety')
      const r=await wejdz(ania,'zarejestruj')
      assert.equal(r.s,200)
      konto=r.j.konto
      const t=tresc(r.auth.access_token),h=naglowek(r.auth.access_token)
      assert.ok(['ES256','RS256','HS256'].includes(h.alg))
      assert.deepEqual([t.iss,t.aud,t.role,t.aal,t.sub,t.exp-t.iat<=3600,typeof t.session_id],[k.wydawca,'authenticated','authenticated','aal1',id,true,'string'])
      assert.equal((await wejdz(ania)).j.konto,konto,'drugie logowanie to samo konto One')
      const ja=(await one('wejscie',{typ:'ja',zeton:r.j.zeton})).j
      assert.ok(!JSON.stringify(ja).includes(ania.email)&&!ja.role?.length,'rola z metadanych konta nic nie daje')
    })
    await krok('Podrobione żetony nie otwierają One',async()=>{
      await swiezo()
      const s=await zaloguj(ania),[h,t,p]=s.access_token.split('.'),d=tresc(s.access_token),inny=b64({...d,sub:randomUUID()})
      const hs=dane=>{const x=b64({alg:'HS256',typ:'JWT'})+'.'+b64(dane);return x+'.'+createHmac('sha256',publiczny).update(x).digest('base64url')}
      for(const [nazwa,z] of Object.entries({'inna osoba':h+'.'+inny+'.'+p,'podniesiony poziom':h+'.'+b64({...d,aal:'aal2'})+'.'+p,'podpis kluczem publicznym':hs(d),'bez podpisu':b64({alg:'none',typ:'JWT'})+'.'+t+'.','ucięty podpis':h+'.'+t+'.'+p.slice(0,-4)}))
        assert.equal((await wejscie({typ:'zaloguj',dowod:z})).s,401,nazwa)
      assert.equal((await wejscie({typ:'zaloguj',dowod:s.access_token})).s,200)
      assert.equal((await wejscie({typ:'zaloguj',dowod:s.access_token})).s,401,'ten sam żeton drugi raz')
    })
    await krok('Odnowienie sesji działa, a użyty żeton odświeżania zamyka sesję',async()=>{
      const r=await wejdz(ania),odnow=s=>wejscie({typ:'odnow',zeton:r.j.zeton,dowod:s.access_token})
      await swiezo()
      const drugi=await odswiez(r.auth)
      assert.ok(drugi)
      assert.equal((await odnow(drugi)).s,200)
      await czekaj(11000)
      assert.equal(await odswiez(r.auth),null,'stary żeton odświeżania po 11 sekundach')
      assert.equal(await odswiez(drugi),null,'po podejrzeniu kradzieży przepada cała sesja')
      await swiezo()
      assert.equal((await odnow(drugi)).s,401)
    })
    await krok('Wylogowanie w BiegaMy.run zamyka drogę do One od razu',async()=>{
      await swiezo()
      const s=await zaloguj(ania)
      assert.ok([200,204].includes((await k.auth('/logout',{}, {zeton:s.access_token})).s))
      assert.equal((await wejscie({typ:'zaloguj',dowod:s.access_token})).s,401)
    })
    await krok('Zmiana hasła zamyka pozostałe sesje, konto One zostaje to samo',async()=>{
      await swiezo()
      const tu=await zaloguj(ania),telefon=await zaloguj(ania),nowe='Nowe-'+randomBytes(8).toString('hex')
      const r=await k.auth('/user',{password:nowe},{metoda:'PUT',zeton:tu.access_token})
      assert.equal(r.s,200,r.j?.msg??'')
      ania.haslo=nowe
      assert.equal(await odswiez(telefon),null)
      assert.equal((await wejscie({typ:'zaloguj',dowod:telefon.access_token})).s,401)
      assert.equal((await wejdz(ania)).j.konto,konto)
    })
    await krok('Reset hasła linkiem: stare sesje i stare hasło przepadają, konto One zostaje',async()=>{
      await swiezo()
      const przed=await zaloguj(ania),stare={...ania},link=await k.admin('/generate_link',{type:'recovery',email:ania.email})
      assert.equal(link.s,200)
      const w=await k.auth('/verify',{type:'recovery',token_hash:link.j.hashed_token})
      assert.equal(w.s,200)
      assert.ok((await k.auth('/verify',{type:'recovery',token_hash:link.j.hashed_token})).s>=400,'link działa raz')
      ania.haslo='Reset-'+randomBytes(8).toString('hex')
      assert.equal((await k.auth('/user',{password:ania.haslo},{metoda:'PUT',zeton:w.j.access_token})).s,200)
      assert.equal(await zaloguj(stare),null)
      assert.equal(await odswiez(przed),null)
      assert.equal((await wejdz(ania)).j.konto,konto)
    })
    await krok('Zablokowane konto nie wejdzie do One, odblokowane wraca',async()=>{
      await swiezo()
      const s=await zaloguj(ania)
      assert.equal((await k.admin('/users/'+ania.id,{ban_duration:'24h'},'PUT')).s,200)
      assert.equal((await wejscie({typ:'zaloguj',dowod:s.access_token})).s,401)
      assert.equal(await zaloguj(ania),null)
      assert.equal((await k.admin('/users/'+ania.id,{ban_duration:'none'},'PUT')).s,200)
      assert.equal((await wejdz(ania)).j.konto,konto)
    })
    await krok('Zmiana adresu nie zmienia konta One, a zajętego adresu nie da się przejąć',async()=>{
      const ewa=await osoba('ewa'),nowy='ania2-'+proba+'@example.test'
      assert.equal((await k.admin('/users/'+ania.id,{email:nowy,email_confirm:true},'PUT')).s,200)
      ania.email=nowy
      const r=await wejdz(ania)
      assert.equal(r.j.konto,konto)
      assert.equal((await k.auth('/user',{email:ewa.email},{metoda:'PUT',zeton:r.auth.access_token})).s,422)
      assert.notEqual((await wejdz(ewa,'zarejestruj')).j.konto,konto)
    })

    const wlasciciel=async(imie,org)=>{
      const x=await osoba(imie)
      await swiezo()
      const s=await zaloguj(x),f=await k.auth('/factors',{factor_type:'totp',friendly_name:'odbior'},{zeton:s.access_token})
      assert.equal(f.s,200,f.j?.msg??'')
      const c=await k.auth('/factors/'+f.j.id+'/challenge',{}, {zeton:s.access_token})
      const mocny=await k.auth('/factors/'+f.j.id+'/verify',{challenge_id:c.j.id,code:totp(f.j.totp.secret,zegar())},{zeton:s.access_token})
      assert.deepEqual([mocny.s,tresc(mocny.j.access_token).aal],[200,'aal2'])
      const w=await wejscie({typ:'zarejestruj',dowod:mocny.j.access_token,nazwa:'Właściciel '+org,kod:u.zaproszenie()})
      assert.equal(w.s,200)
      assert.equal((await one('wejscie',{typ:'zaloz',zeton:w.j.zeton,id:org,nazwa:org,rodzaj:'studio',klucz:'o'})).s,200)
      return {...x,...w.j}
    }
    await krok('Drugi składnik otwiera rolę właściciela, a organizacje są rozdzielone',async()=>{
      const las=await wlasciciel('las','las-'+proba),rzeka=await wlasciciel('rzeka','rzeka-'+proba)
      const do_=(w,org)=>one('wejscie',{typ:'wejdz',zeton:w.zeton,org,rola:'wlasciciel'})
      assert.deepEqual([(await do_(las,'las-'+proba)).s,(await do_(rzeka,'rzeka-'+proba)).s],[200,200])
      assert.deepEqual([(await do_(las,'rzeka-'+proba)).s,(await do_(rzeka,'las-'+proba)).s],[403,403])
      assert.ok(!JSON.stringify((await one('wejscie',{typ:'ja',zeton:las.zeton})).j).includes('rzeka-'))
      // Ta sama osoba po samym haśle: konto to samo, ale rola właściciela zostaje zamknięta.
      const slabe=await wejdz(las)
      assert.equal(slabe.j.konto,las.konto)
      assert.equal((await do_({zeton:slabe.j.zeton},'las-'+proba)).s,403)
    })
    await krok('RLS rozdziela dwie organizacje także w bazie projektu, a po próbie baza jest zamknięta',async()=>{
      const {ania:a,ewa:e}=nazwy
      await k.sql(readFileSync(new URL('proba-izolacji.sql',import.meta.url),'utf8').replace('%A%',a.id).replace('%B%',e.id))
      try{
        await swiezo()
        const [sa,se]=[await zaloguj(a),await zaloguj(e)]
        let r
        for(let i=0;i<15;i++){r=await k.tabela('one_proba_notatki?select=tresc',sa.access_token);if(r.s===200)break;await czekaj(1000)}
        assert.deepEqual([r.s,r.j],[200,[{tresc:'notatka lasu'}]])
        assert.deepEqual((await k.tabela('one_proba_notatki?select=tresc',se.access_token)).j,[{tresc:'notatka rzeki'}])
        assert.ok((await k.tabela('one_proba_notatki?select=tresc')).s>=400,'bez logowania nic')
      }finally{
        await k.sql('drop table if exists public.one_proba_notatki, public.one_proba_czlonkowie')
        await k.sql(ZAMKNIECIE.replace(/do \$pusty\$[\s\S]*?end \$pusty\$;/,''))
      }
      const [w]=await k.sql("select has_schema_privilege('anon','public','usage') or has_schema_privilege('authenticated','public','usage') as otwarty",true)
      assert.equal(w.otwarty,false)
    })
    await krok('Usunięte konto nie wraca pod tym samym adresem do cudzego profilu One',async()=>{
      const stare={...ania}
      await swiezo()
      const s=await zaloguj(ania)
      assert.equal((await k.admin('/users/'+ania.id,undefined,'DELETE')).s,200)
      konta.delete(ania.id)
      assert.equal((await wejscie({typ:'zaloguj',dowod:s.access_token})).s,401)
      const r=await k.admin('/users',{email:stare.email,password:stare.haslo,email_confirm:true})
      assert.equal(r.s,200)
      konta.add(r.j.id)
      assert.notEqual(r.j.id,stare.id)
      assert.equal((await wejdz(stare)).s,401,'nowe konto nie ma jeszcze profilu One')
      assert.notEqual((await wejdz(stare,'zarejestruj')).j.konto,konto)
      Object.assign(ania,stare,{id:r.j.id})
    })
    await krok('Zmiana klucza podpisu: nikt nie traci dostępu, a żeton odwołanego klucza nie działa',async()=>{
      await swiezo()
      const przed=await zaloguj(ania),{keys:poczatek}=await k.zarzadzaj('/config/auth/signing-keys'),dotad=poczatek.find(x=>x.status==='in_use')
      const nowy=await k.zarzadzaj('/config/auth/signing-keys',{metoda:'POST',tresc:{algorithm:'ES256',status:'standby'}})
      const stan=(id,status)=>k.zarzadzaj('/config/auth/signing-keys/'+id,{metoda:'PATCH',tresc:{status}})
      await stan(nowy.id,'in_use')
      let po
      for(let i=0;i<20;i++){await swiezo();po=await zaloguj(ania);if(po&&naglowek(po.access_token).kid===nowy.id)break;await czekaj(3000)}
      assert.equal(naglowek(po.access_token).kid,nowy.id,'nowe żetony podpisuje nowy klucz')
      assert.equal((await wejscie({typ:'zaloguj',dowod:przed.access_token})).s,200,'żeton sprzed zmiany działa do końca')
      assert.equal((await wejscie({typ:'zaloguj',dowod:po.access_token})).s,200)
      // Odwołanie ostatniego klucza sprawdzamy na kluczu utworzonym w tej próbie. Klucza, z którym projekt przyszedł, nie ruszamy.
      const trzeci=await k.zarzadzaj('/config/auth/signing-keys',{metoda:'POST',tresc:{algorithm:'ES256',status:'standby'}})
      await stan(trzeci.id,'in_use')
      let wyciekly=null
      for(let i=0;i<20;i++){await swiezo();const x=await zaloguj(ania);if(naglowek(x.access_token).kid===trzeci.id)break;wyciekly=x;await czekaj(3000)}
      await stan(nowy.id,'revoked')
      if(wyciekly){
        for(let i=0;i<20&&(await wejscie({typ:'zaloguj',dowod:wyciekly.access_token})).s!==401;i++)await czekaj(3000)
        assert.equal((await wejscie({typ:'zaloguj',dowod:wyciekly.access_token})).s,401)
      }
      assert.ok((await wejdz(ania)).j.konto)
      assert.ok(dotad?(await k.zarzadzaj('/config/auth/signing-keys')).keys.some(x=>x.id===dotad.id&&x.status!=='revoked'):true)
    })
    await krok('One nie zapisuje adresów, haseł ani żetonów',async()=>{
      const wszystko=['genesis','klub','proba','serie','heritage'].map(n=>readFileSync(join(dir,'bazy',n+'.sqlite')))
      for(const x of Object.values(nazwy))for(const co of [x.email,x.haslo,x.id])assert.ok(!wszystko.some(b=>b.includes(co)),'ślad w bazie One')
    })
  }finally{
    await u.stop()
    rmSync(dir,{recursive:true,force:true})
    for(const id of konta)await k.admin('/users/'+id,undefined,'DELETE').catch(()=>{})
    const {j}=await k.admin('/users?per_page=1000')
    const zostalo=(j?.users??[]).filter(x=>x.email?.includes('-'+proba+'@')).length
    kroki.push({nazwa:'Sprzątanie: konta próbne usunięte',wynik:zostalo?'niezaliczony':'zaliczony',...(zostalo?{powod:'zostało '+zostalo}:{})})
    pisz((zostalo?'NIE  ':'ok   ')+'Sprzątanie: konta próbne usunięte')
  }
  const zaliczone=kroki.filter(x=>x.wynik==='zaliczony').length
  return {projekt:k.projekt,kiedy:new Date().toISOString(),zaliczone,wszystkie:kroki.length,ok:zaliczone===kroki.length,kroki}
}
