import {createHash} from 'node:crypto'
import {strict as check} from 'node:assert'
const hash=b=>createHash('sha256').update(b).digest('hex')
export function compare(p,m,who){
 for(const k of ['sequence','version','sha','api'])check.ok(p[k]!=null&&p[k]===m?.[k],who+' • '+k+(m?.sequence<p.sequence?' • uruchomiono starszą aplikację':' • inna wersja'))
}
export async function inspect(p,m,html,get){
 compare(p,m,'Serwer')
 check.ok(m.api>=m.minClient&&m.api<=m.maxClient&&m.minClient===p.minClient&&m.maxClient===p.maxClient,'Zakres API')
 check.deepEqual(p.database,m.database,'Kontrakt bazy')
 check.match(m.build,/^[a-f0-9]{64}$/)
 check.ok(html.includes('data-api="'+p.api+'"'),'API przeglądarki')
 const root='/alpha/v/'+m.build
 const files=new Map(Object.entries(m.files))
 for(const f of ['/panel.mjs','/styl.css','/mobile.mjs','/mobile.css','/kontrakt.mjs'])check.ok(files.has(f),'Brak modułu '+f)
 const number=await (await get('/alpha/numer')).json()
 check.ok(number.build===m.build&&number.sequence===p.sequence,'Inny numer aktualizacji')
 const web=await (await get('/aplikacja.webmanifest')).json()
 const local=(href,base='/')=>{
   const url=new URL(href,'http://localhost'+base)
   check.equal(url.origin,'http://localhost','Zewnętrzne wejście')
   return url.pathname+url.search
 }
 check.ok(typeof web.start_url==='string'&&web.start_url.length,'Brak wejścia PWA')
 const links=new Set([local(web.start_url??'/'),...(web.icons??[]).map(x=>local(x.src))])
 for(const [,s] of html.matchAll(/<(?:a|script|link)\b[^>]*?\s(?:src|href)=["']([^"']+)["']/gi))
   if(!/^(?:#|data:|https?:|mailto:)/i.test(s))links.add(local(s))
 const pending=[...files]
 for(const [f] of pending)check.match(f,/^\/(?:[\w-]+\/)*[\w-]+\.(?:m?js|html|css)$/)
 async function worker(){
  while(pending.length){
   const [f,digest]=pending.pop(),path=root+f
   const response=await get(path)
   check.equal(response.status,200,path)
   const buf=Buffer.from(await response.arrayBuffer())
   check.equal(hash(buf),digest,'Nieaktualny plik '+f)
   if(f.endsWith('.mjs'))for(const [,ref] of buf.toString().matchAll(/^(?:import|export)\s*(?:[^'"\n]*?\bfrom\s*)?['"]([./][^'"]+)['"]/gm)){
     const dep=local(ref,path)
     if(dep.startsWith(root+'/'))check.ok(files.has(dep.slice(root.length)),f+' → '+ref)
     else links.add(dep)
   }
  }
 }
 await Promise.all(Array.from({length:4},worker))
 for(const path of links){
   const r=await get(path),type=r.headers.get('content-type')||''
   check.ok(r.ok&&!(/\.(?:css|m?js|png|svg|ico|webmanifest)\b/.test(path)&&type.includes('text/html')),'Uszkodzone wejście '+path)
   const body=await r.text()
   if(path===local(web.start_url??'/'))check.ok(body.includes(m.build)&&body.includes(p.sha),'PWA otwiera inną wersję')
 }
 return {pliki:files.size,wejscia:links.size}
}

// Obserwacje z jednej stacji, bez pobierania danych z cudzej sieci.
// Porównujemy z referencją z czystego checkoutu, nigdy z manifestem klienta.
export function station(ref,observations={}){
 const result={}
 for(const who of ['Centrum','Serwer','Przeglądarka','PWA']){
   const x=observations[who]
   if(!x){result[who]='NIE SPRAWDZONO';continue}
   try{
     compare(ref,x,who)
     if(who!=='Centrum'){
       check.ok(ref.build&&x.build===ref.build,'inna kompilacja')
       if(who==='PWA'){
         check.ok(ref.files&&Object.keys(ref.files).length,'brak manifestu')
         for(const [key,value] of Object.entries(ref.files))check.ok(value===x.files?.[key],'stara lub brakująca kopia '+key)
       }
     }
     result[who]='ZGODNE'
   }catch(e){result[who]='BLOKADA • '+e.message.split('\n')[0]}
 }
 return result
}
