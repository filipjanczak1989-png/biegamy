import http from 'node:http'
import {once} from 'node:events'
import {randomBytes} from 'node:crypto'

// Próbny intervals.icu na tym komputerze. Odtwarza tylko to, z czego korzysta One: stronę zgody, wymianę kodu na token,
// listę aktywności, odwołanie dostępu, limit zapytań i zaślepki. Aktywności są zmyślone. Z prawdziwym intervals.icu nie łączy się nic.
// Zestaw do oglądania: zwykły tydzień, para z dwóch urządzeń, rower, siłownia i zaślepka Garmina.
export function treningiProbne(icu,atleta='i77',teraz=Date.now()){
  const o=(dni,godz)=>new Date(new Date(teraz-dni*86400000).setUTCHours(godz,12,0,0)).toISOString()
  icu.dodaj(atleta,o(1,6),8240,2580)
  icu.dodaj(atleta,o(3,6),12030,3900)
  icu.dodaj(atleta,o(3,6),11980,3905,{source:'COROS',device_name:'COROS PACE 3'})
  icu.dodaj(atleta,o(4,17),31200,4100,{type:'Ride',device_name:'Garmin Edge 540'})
  icu.dodaj(atleta,o(5,18),0,2700,{type:'WeightTraining',stream_types:[]})
  icu.dodaj(atleta,o(6,7),21110,6900,{device_name:'Garmin fenix 7'})
  icu.dodaj(atleta,o(8,6),0,0,{elapsed_time:0,icu_training_load:null,device_name:'Garmin fenix 7'})
  for(let i=2;i<60;i++)icu.dodaj(atleta,o(5*i,6),7000+37*i,2300+11*i)
}
const czysc=t=>String(t).replace(/[&<>"']/g,z=>'&#'+z.charCodeAt(0)+';')
export function intervalsProbny({klient='probny-klient',sekret='probny-sekret-aplikacji'}={}){
  const atleci=new Map(),kody=new Map(),zetony=new Map(),dziennik=[],awarie=[],wstrzymane=[]
  let http1=null,adres=null,nr=1000
  const osoba=id=>{
    if(!atleci.has(id))atleci.set(id,{id,nazwa:'Osoba '+id,aktywnosci:new Map(),kalendarz:new Map()})
    return atleci.get(id)
  }
  function wydaj(atleta,zakres='ACTIVITY:READ'){
    const kod=randomBytes(12).toString('hex')
    kody.set(kod,{atleta:osoba(atleta).id,zakres})
    return kod
  }
  const wzor={type:'Run',source:'GARMIN_CONNECT',device_name:'Garmin Forerunner 965',timezone:'Europe/Warsaw',stream_types:['time','distance','latlng'],trainer:false,icu_training_load:50,name:'Trening'}
  // start: chwila ISO w UTC. Czas lokalny liczymy jak intervals.icu: napis bez strefy.
  function dodaj(atleta,start,metry,sekundy,reszta={}){
    const id=reszta.id??'i'+(++nr),lokalny=new Date(start).toLocaleString('sv-SE',{timeZone:reszta.timezone??wzor.timezone}).replace(' ','T')
    osoba(atleta).aktywnosci.set(id,{...wzor,id,start_date:new Date(start).toISOString().replace('.000Z','Z'),start_date_local:lokalny,distance:metry,moving_time:sekundy,elapsed_time:sekundy+60,...reszta})
    return id
  }
  const zmien=(atleta,id,pola)=>Object.assign(osoba(atleta).aktywnosci.get(id),pola)
  const usun=(atleta,id)=>osoba(atleta).aktywnosci.delete(id)
  async function obsluz(req,res){
    let urwana=false,bezNumerow=false
    const a=new URL(req.url,'http://x'),wyslij=(kod,tresc,naglowki={})=>urwana?res.destroy():res.writeHead(kod,{'content-type':'application/json',connection:'close',...naglowki}).end(tresc===undefined?'':JSON.stringify(tresc))
    dziennik.push({metoda:req.method,sciezka:a.pathname,pytanie:a.search})
    const awaria=awarie.shift()
    if(awaria==='urwana')urwana=true
    else if(awaria==='bez numerów')bezNumerow=true
    else if(awaria)return awaria(req,res,wyslij)
    if(req.method==='GET'&&a.pathname==='/oauth/authorize'){
      const q=Object.fromEntries(a.searchParams)
      if(q.client_id!==klient)return wyslij(400,{error:'client_id'})
      const przyciski=[...atleci.values()].map(o=>{
        const cel=new URL(q.redirect_uri)
        cel.search=new URLSearchParams({code:wydaj(o.id,q.scope),state:q.state})
        return `<p><a href="${czysc(cel.href)}">Zezwól jako ${czysc(o.nazwa)}</a></p>`
      }).join('')
      return res.writeHead(200,{'content-type':'text/html;charset=utf-8'}).end(`<!doctype html><html lang="pl"><title>Próbny intervals.icu</title><h1>Próbny intervals.icu</h1><p>Aplikacja prosi o: ${czysc(q.scope)}</p>${przyciski}`)
    }
    if(req.method==='POST'&&a.pathname==='/api/oauth/token'){
      let t=''
      for await(const c of req)t+=c
      const q=new URLSearchParams(t),k=kody.get(q.get('code'))
      kody.delete(q.get('code'))
      if(q.get('client_id')!==klient||q.get('client_secret')!==sekret||!k)return wyslij(400,{error:'invalid_grant'})
      const zeton='zt-'+randomBytes(16).toString('hex')
      zetony.set(zeton,k)
      return wyslij(200,{token_type:'Bearer',access_token:zeton,scope:k.zakres,athlete:{id:k.atleta,name:osoba(k.atleta).nazwa}})
    }
    const z=zetony.get(/^Bearer (.+)$/.exec(req.headers.authorization??'')?.[1])
    if(!z)return wyslij(401,{error:'Unauthorized'})
    if(req.method==='DELETE'&&a.pathname==='/api/v1/disconnect-app'){
      // Odwołanie dotyczy całej aplikacji: gasną wszystkie tokeny tej osoby.
      for(const [k,x] of zetony)if(x.atleta===z.atleta)zetony.delete(k)
      return wyslij(200,{})
    }
    if(req.method==='GET'&&a.pathname==='/api/v1/athlete/0/activities'){
      if(!/ACTIVITY/.test(z.zakres))return wyslij(403,{error:'Forbidden'})
      const od=a.searchParams.get('oldest'),doDnia=a.searchParams.get('newest')
      const lista=[...osoba(z.atleta).aktywnosci.values()].filter(x=>{const d=x.start_date_local.slice(0,10);return d>=od&&d<=doDnia}).sort((x,y)=>y.start_date.localeCompare(x.start_date))
      await wstrzymane.shift()
      return wyslij(200,lista)
    }
    // Kalendarz. Własny numer (external_id) działa tylko w obrębie jednej aplikacji, numer zdarzenia u każdego. Nieznanych przy usuwaniu nie zgłasza.
    if(a.pathname.startsWith('/api/v1/athlete/0/events')){
      if(!z.zakres.includes('CALENDAR:WRITE'))return wyslij(403,{error:'Forbidden'})
      const kalendarz=osoba(z.atleta).kalendarz
      if(req.method==='GET'){
        const od=a.searchParams.get('oldest'),doDnia=a.searchParams.get('newest')
        return wyslij(200,[...kalendarz.values()].filter(e=>e.start_date_local.slice(0,10)>=od&&e.start_date_local.slice(0,10)<=doDnia))
      }
      let t=''
      for await(const c of req)t+=c
      await wstrzymane.shift()
      const lista=JSON.parse(t),moje=numer=>[...kalendarz.values()].find(e=>e.external_id===numer&&e.oauth_client_id===klient)
      if(req.method==='POST'&&a.pathname.endsWith('/bulk')&&a.searchParams.get('upsert')==='true')return wyslij(200,lista.map(e=>{
        const stare=moje(e.external_id),w={...stare,...e,id:stare?.id??++nr,oauth_client_id:klient}
        kalendarz.set(w.id,w)
        return bezNumerow?{id:w.id}:w
      }))
      if(req.method==='PUT'&&a.pathname.endsWith('/bulk-delete')){
        let ile=0
        for(const x of lista){const e=x.id?kalendarz.get(x.id):moje(x.external_id);if(e&&kalendarz.delete(e.id))ile++}
        return wyslij(200,{eventsDeleted:ile})
      }
    }
    wyslij(404,{error:'Not found'})
  }
  return {
    klient,sekret,dziennik,zetony,osoba,wydaj,dodaj,zmien,usun,
    // Wpis, który w kalendarzu osoby zostawił ktoś inny: ona sama albo inna aplikacja.
    zaplanuj(atleta,o){const e={id:++nr,category:'WORKOUT',type:'Run',oauth_client_id:null,external_id:null,...o};osoba(atleta).kalendarz.set(e.id,e);return e.id},
    kalendarz:atleta=>[...osoba(atleta).kalendarz.values()].sort((x,y)=>x.start_date_local<y.start_date_local?-1:x.start_date_local>y.start_date_local?1:x.id-y.id),
    // Kolejne żądania dostaną podane odpowiedzi zamiast właściwych. null przepuszcza, 'cisza' zrywa połączenie od razu, a 'urwana' dopiero
    // po wykonaniu żądania: zmiana jest, odpowiedzi nie ma.
    awaria:(...lista)=>awarie.push(...lista.map(x=>x===null||['urwana','bez numerów'].includes(x)?x:x==='cisza'?(q,r)=>r.destroy():(q,r,wyslij)=>wyslij(x.kod,x.tresc??{},x.naglowki))),
    // Następna lista aktywności, już przygotowana, albo następna zmiana w kalendarzu, jeszcze niewykonana, czeka na zwróconą funkcję.
    wstrzymaj(){
      let pusc
      const brama=new Promise(ok=>{pusc=ok})
      wstrzymane.push(brama)
      return pusc
    },
    odbierz:atleta=>{for(const [k,x] of zetony)if(x.atleta===atleta)zetony.delete(k)},
    async start(){
      http1=http.createServer((q,r)=>void obsluz(q,r).catch(()=>r.destroy()))
      http1.listen(0,'127.0.0.1')
      await once(http1,'listening')
      adres='http://127.0.0.1:'+http1.address().port
      return adres
    },
    adresy:()=>({zgoda:adres+'/oauth/authorize',zeton:adres+'/api/oauth/token',api:adres+'/api/v1'}),
    ile:(metoda='GET')=>dziennik.filter(x=>x.metoda===metoda&&x.sciezka.startsWith('/api')).length,
    async zamknij(){http1.closeAllConnections();http1.close();await once(http1,'close')}
  }
}
