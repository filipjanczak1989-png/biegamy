// Ile serwera potrzebuje Beta: 20, 50 i 100 osób naraz. Prawdziwy gospodarz w osobnym procesie, osoby zmyślone, każda z historią
// z próbnego zegarka. Sieć wyłącznie 127.0.0.1.
//   node one/hosting/pomiar.mjs [20 50 100] [--biegow=300] [--sekund=60] [--sterta=1024] [--zapisz]
// Zwykły ruch: każda osoba ma otwarte One i co 3-9 sekund otwiera inny ekran. Tłok: wszyscy w tej samej chwili otwierają ten sam ekran.
import {fork} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,readFileSync,readdirSync,rmSync,statSync,writeFileSync} from 'node:fs'
import {cpus,tmpdir} from 'node:os'
import {join} from 'node:path'
import {performance} from 'node:perf_hooks'
import {fileURLToPath} from 'node:url'

const tu=fileURLToPath(import.meta.url),ORG='klub-pomiaru'
if(process.send)await serwerPomiaru()
else await pomiar()

async function serwerPomiaru(){
  const {gospodarz}=await import('./gospodarz.mjs'),{SYSTEM}=await import('../genesis/genesis.mjs')
  const [k]=await once(process,'message')
  k.host.zegarek.klucz=Buffer.from(k.host.zegarek.klucz,'hex')
  const u=await gospodarz({...k.host,pisz(){}}),{g}=u
  for(const o of [k.szef,...k.trenerzy,...k.zawodnicy])g.zarejestruj(SYSTEM,{id:o.konto,nazwa:o.nazwa,dostawca:'biegamy',podmiot:o.id})
  // Organizację zakłada właściciel przez HTTP, bo razem z nią powstaje pakiet. Potem role, trenerzy i zgody.
  function role(){
    for(const t of k.trenerzy)g.nadajRole(SYSTEM,{org:ORG,konto:t.konto,rola:'trener'})
    for(const [i,z] of k.zawodnicy.entries()){
      const trener=k.trenerzy[i%k.trenerzy.length].konto
      g.nadajRole(SYSTEM,{org:ORG,konto:z.konto,rola:'zawodnik'})
      g.polaczZTrenerem(SYSTEM,{org:ORG,zawodnik:z.konto,trener})
      g.udzielZgody(z.konto,{org:ORG,odbiorca:trener,zakresy:['plan','treningi'],tekst:'one-zgoda-trener-v2'})
    }
    u.odswiez()
  }
  process.on('message',async co=>{
    if(co==='role'){role();process.send({gotowe:true})}
    if(co==='stan')process.send({cpu:process.cpuUsage(),pamiec:process.memoryUsage().rss})
    if(co==='kopia'){const start=performance.now();u.kopia();process.send({ms:performance.now()-start})}
    if(co==='zegarki'){await u.zegarek.gotowe();process.send({gotowe:true})}
    if(co==='koniec'){await u.stop();process.exit(0)}
  })
  process.send({port:u.port})
}

async function pomiar(){
  const liczba=(nazwa,d)=>Number(process.argv.find(a=>a.startsWith('--'+nazwa+'='))?.split('=')[1]??d)
  const ile=process.argv.slice(2).filter(a=>/^\d+$/.test(a)).map(Number),biegow=liczba('biegow',300),sekund=liczba('sekund',60),sterta=liczba('sterta',1024),wyniki=[]
  for(const n of ile.length?ile:[20,50,100]){
    const w=await jeden(n,biegow,sekund,sterta)
    wyniki.push(w)
    console.log([w.osob+' osób naraz, '+w.zadan+' żądań w '+sekund+' s','zwykły ruch: mediana '+w.ruch.p50+' ms, 95 % poniżej '+w.ruch.p95+' ms, najdłużej '+w.ruch.max+' ms','procesor: '+w.procesor+' % jednego rdzenia, pamięć: '+w.pamiecMB+' MB',
      'tłok, skrzynka: 95 % poniżej '+w.tlok.skrzynka.p95+' ms · dziennik sportowy: 95 % poniżej '+w.tlok.sport.p95+' ms','bazy: '+w.bazyMB+' MB, kopia: '+w.kopiaMB+' MB, serwer stoi podczas kopii '+w.kopiaMs+' ms'].join('\n  '))
  }
  if(process.argv.includes('--zapisz'))writeFileSync(new URL('./POMIAR.json',import.meta.url),JSON.stringify({maszyna:{procesor:cpus()[0].model,rdzeni:cpus().length},node:process.version,biegowNaOsobe:biegow,sekund,stertaMB:sterta,wyniki},null,1)+'\n')
}

async function jeden(n,biegow,sekund,sterta){
  const {wydawcaProbny,nowySekret,totp}=await import('../convergence/wydawca-probny.mjs'),{intervalsProbny}=await import('../convergence/intervals-probny.mjs')
  const {UJAWNIENIE}=await import('../convergence/intervals.mjs'),{nowyNumer}=await import('../genesis/uwierzytelnienie.mjs'),{randomBytes,randomUUID}=await import('node:crypto')
  const osoba=(imie,trener)=>({id:randomUUID(),konto:nowyNumer(),nazwa:imie,email:imie.toLowerCase().replace(/\W+/g,'-')+'@example.test',haslo:randomBytes(9).toString('hex'),rola:trener?'trener':'zawodnik',...(trener?{totp:nowySekret()}:{})})
  const lista=(ile,imie,trener)=>Array.from({length:ile},(_,i)=>osoba(imie+' '+(i+1),trener))
  const szef=osoba('Szef',true),trenerzy=lista(Math.max(1,Math.round(n/10)),'Trener',true),zawodnicy=lista(n-trenerzy.length,'Zawodnik',false)
  const wydawca=wydawcaProbny([szef,...trenerzy,...zawodnicy]),adres=await wydawca.start(),icu=intervalsProbny(),dir=mkdtempSync(join(tmpdir(),'pomiar-'))
  await icu.start()
  const D=86400000
  for(const [i] of zawodnicy.entries())for(let b=0;b<biegow;b++)icu.dodaj('i'+(i+1),Date.now()-(b*2+1)*D-(i%12)*3600000,5000+(b*137+i*911)%16000,1500+(b*41)%4000)
  const serwer=fork(tu,{execArgv:['--no-warnings','--max-old-space-size='+sterta],env:{...process.env,TZ:'Europe/Warsaw'}})
  const zapytaj=async co=>{const w=once(serwer,'message');serwer.send(co);return (await w)[0]}
  try{
    const {port}=await zapytaj({szef,trenerzy,zawodnicy,host:{tryb:'proba',katalog:join(dir,'bazy'),kopie:join(dir,'kopie'),logowanie:{wydawca:adres,klucz:wydawca.kluczPubliczny},
      zegarek:{klient:icu.klient,sekret:icu.sekret,powrot:'http://127.0.0.1:1/zegarek',klucz:randomBytes(32).toString('hex'),adresy:icu.adresy()}}})
    const o='http://127.0.0.1:'+port,czasy=[]
    async function one(typ,q={},s=null,licz=false){
      const start=performance.now(),r=await fetch(o+'/v1',{method:'POST',headers:{origin:o,'content-type':'application/json'},body:JSON.stringify({typ,q,...(s?{sesja:s.sesja,rewizja:s.rewizja}:{})})}),j=await r.json().catch(()=>null)
      if(licz)czasy.push(performance.now()-start)
      if(r.status!==200)throw Error(typ+' '+JSON.stringify(q)+' → '+r.status)
      return j
    }
    const konto=async(sciezka,tresc,zeton)=>(await fetch(adres+sciezka,{method:'POST',headers:{apikey:wydawca.kluczPubliczny,'content-type':'application/json',...(zeton?{authorization:'Bearer '+zeton}:{})},body:JSON.stringify(tresc)})).json()
    async function zaloguj(x){
      let s=await konto('/token?grant_type=password',{email:x.email,password:x.haslo})
      if(x.totp){
        const [f]=s.user.factors,c=await konto('/factors/'+f.id+'/challenge',{},s.access_token)
        s=await konto('/factors/'+f.id+'/verify',{challenge_id:c.id,code:totp(x.totp,Date.now())},s.access_token)
      }
      return (await one('wejscie',{typ:'zaloguj',dostawca:'biegamy',dowod:s.access_token})).zeton
    }
    async function wejdz(x){
      const {sesja}=await one('wejscie',{typ:'wejdz',zeton:await zaloguj(x),org:ORG,rola:x.rola})
      return {sesja,rewizja:(await one('kontekst',{}, {sesja})).rewizja}
    }
    await one('wejscie',{typ:'zaloz',zeton:await zaloguj(szef),id:ORG,nazwa:'Klub pomiaru',rodzaj:'klub',klucz:'o'})
    await zapytaj('role')
    const sesje=[]
    for(const x of [...trenerzy,...zawodnicy])sesje.push({x,s:await wejdz(x)})
    for(const {x,s} of sesje.filter(y=>y.x.rola==='zawodnik')){
      const {adres:zgoda}=await one('zegarek',{typ:'polacz',ujawnienie:UJAWNIENIE.wersja},s)
      await one('zegarek',{typ:'powrot',kod:icu.wydaj('i'+(zawodnicy.indexOf(x)+1)),stan:new URL(zgoda).searchParams.get('state')},s)
    }
    await zapytaj('zegarki')
    const ekrany={zawodnik:()=>[[['wlasne',{tydzien:true}],['porownaj']],[['historiaSerii']],[['skrzynka']],[['heritage',{typ:'stan'}]],[['heritage',{typ:'sport'}]],[['zegarek',{typ:'stan'}]],[['genesis',{typ:'zgody'}]]],
      trener:x=>{const cel=zawodnicy[trenerzy.indexOf(x)].konto;return [[['pulpit']],[['plan']],[['raportBiegu',{cel}]],[['raportSerii',{cel}]]]}}
    const los=(()=>{let z=12345;return()=>(z=(z*1103515245+12345)%2147483648)/2147483648})()
    const przed=await zapytaj('stan'),koniec=performance.now()+sekund*1000,start=performance.now()
    let pamiec=przed.pamiec
    await Promise.all(sesje.map(async({x,s})=>{
      const moje=ekrany[x.rola](x)
      await new Promise(r=>setTimeout(r,los()*6000))
      while(performance.now()<koniec){
        for(const [typ,q] of moje[Math.floor(los()*moje.length)])await one(typ,q,s,true)
        await new Promise(r=>setTimeout(r,3000+los()*6000))
      }
    }))
    const minelo=performance.now()-start,po=await zapytaj('stan')
    pamiec=Math.max(pamiec,po.pamiec)
    const rozklad=t=>{const s=t.toSorted((a,b)=>a-b),p=q=>Math.round(s[Math.min(s.length-1,Math.floor(s.length*q))]*10)/10;return {p50:p(.5),p95:p(.95),max:Math.round(s.at(-1))}}
    const ruch=rozklad(czasy),zadan=czasy.length
    async function tlok(typ,q){
      czasy.length=0
      await Promise.all(sesje.filter(y=>y.x.rola==='zawodnik').map(({s})=>one(typ,q,s,true)))
      return rozklad(czasy)
    }
    const wTloku={skrzynka:await tlok('skrzynka'),sport:await tlok('heritage',{typ:'sport'})}
    pamiec=Math.max(pamiec,(await zapytaj('stan')).pamiec)
    const kopia=await zapytaj('kopia'),MB=x=>Math.round(x/1048576*10)/10,rozmiar=kat=>readdirSync(kat,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).reduce((s,f)=>s+statSync(join(f.parentPath,f.name)).size,0)
    const kopie=readdirSync(join(dir,'kopie')).filter(k=>k.startsWith('kopia-')).sort()
    const cpu=(po.cpu.user+po.cpu.system-przed.cpu.user-przed.cpu.system)/1000
    return {osob:n,zadan,ruch,procesor:Math.round(cpu/minelo*1000)/10,pamiecMB:Math.round(pamiec/1048576),tlok:wTloku,bazyMB:MB(rozmiar(join(dir,'bazy'))),kopiaMB:MB(rozmiar(join(dir,'kopie',kopie.at(-1)))),kopiaMs:Math.round(kopia.ms)}
  }finally{
    if(serwer.exitCode===null){const k=once(serwer,'exit');serwer.send('koniec');await Promise.race([k,new Promise(r=>setTimeout(r,8000))]);serwer.kill('SIGKILL')}
    await wydawca.zamknij()
    await icu.zamknij()
    rmSync(dir,{recursive:true,force:true})
  }
}
