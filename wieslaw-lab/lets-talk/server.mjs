import {createServer} from 'node:http'
import {readFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {homedir} from 'node:os'
import {randomUUID} from 'node:crypto'
import {lab} from './lab.mjs'
import {haiku,simulator} from './model.mjs'

// extra: dodatkowe pliki widoku (ścieżka → zawartość), index: która strona jest stroną główną.
// routes: dodatkowe adresy POST (ścieżka → funkcja(dane, app)). Mają ten sam token, origin i limit treści co /turn.
// limit: po tylu ms serwer sam unieważnia turę, na którą nikt już nie czeka. Liczy się zegar serwera, nie strony.
export function serve(app,{extra=new Map(),index='/index.html',routes=new Map(),limit=25000}={}){
 const kolejne=new Map()
 const files=new Map(['index.html','ui.mjs','lab.css','mowa.mjs','glos.mjs','wymowa.mjs'].map((name,i)=>
   ['/'+name,readFileSync(new URL((i<3?'./':'../../one/')+name,import.meta.url))]))
 for(const [k,v] of extra)files.set(k,v)
 const secret=randomUUID()
 return createServer(async(req,res)=>{
   const host='127.0.0.1:'+req.socket.localPort
   res.setHeader('cache-control','no-store')
   res.setHeader('content-security-policy',"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'")
   res.setHeader('x-content-type-options','nosniff')
   try{
     if(req.headers.host!==host||!['same-origin','none',undefined].includes(req.headers['sec-fetch-site']))throw Error()
     if(req.method==='GET'){
       const path=req.url==='/'?index:req.url
       if(!files.has(path))throw Error()
       res.setHeader('content-type',(path.endsWith('.html')?'text/html':path.endsWith('.css')?'text/css':'text/javascript')+';charset=utf-8')
       return res.end(path.endsWith('.html')?files.get(path).toString().replace('LAB_TOKEN',secret):files.get(path))
     }
     if(req.method!=='POST'||req.url!=='/turn'&&!routes.has(req.url)||req.headers.origin!=='http://'+host||req.headers['x-lab']!==secret||req.headers['content-type']!=='application/json')throw Error()
     let raw=''
     req.setEncoding('utf8')
     for await(const part of req){raw+=part;if(raw.length>4096)throw Error()}
     const dane=JSON.parse(raw),{account,action,text,consent,voice,offline,id,detail,brief,nr,powod,potwierdzam,ack,receipts}=dane
     const room=app.open(account)
     // Klient potwierdza, że poprzednią odpowiedź pokazał albo odczytał. Bez potwierdzenia tamta wymiana wygaśnie przy następnej turze.
     if(Number.isInteger(ack))room.ack?.(ack)
     if(req.url!=='/turn'){
       const wynik=await routes.get(req.url)(dane,app)
       res.setHeader('content-type','application/json')
       return res.end(JSON.stringify({wynik,state:room.state()}))
     }
     let answer
     switch(action){
       case 'state':break
       case 'stop':answer=room.stop();break
       case 'revoke':room.revoke();break
       case 'interrupt':room.cancel();break
       case 'forget':room.forget();answer={text:'Usunięto rozmowę. Ochrona i ustawienia pozostają.',source:'lokalna'};break
       case 'confirm':answer=await room.confirm(id);break
       // Zamknięcie alarmu: tylko z przycisku, z numerem alarmu i pełnym potwierdzeniem. Tekst rozmowy tu nie trafia.
       case 'resolve':answer=await room.resolve({nr,powod,potwierdzam});break
       case 'ask':{
         // Tura, której klient nie odbierze (zerwane połączenie) albo która trwa dłużej niż limit serwera, przepada: nie trafia do historii ani do modelu.
         // Dotyczy tylko najnowszej tury tego konta; nowsza tura i inne konta zostają nietknięte.
         const nr=(kolejne.get(account)??0)+1;kolejne.set(account,nr)
         let trwa=true
         const porzuc=()=>{if(trwa&&kolejne.get(account)===nr){trwa=false;room.cancel()}}
         const zegar=setTimeout(porzuc,limit),zerwane=()=>{if(!res.writableEnded)porzuc()}
         res.on('close',zerwane)
         try{answer=await room.run({text,consent:consent===true,voice:voice===true,offline:offline===true,detail:detail===true,brief:brief===true,receipts:receipts===true})}
         finally{trwa=false;clearTimeout(zegar);res.off('close',zerwane)}
         break
       }
       default:throw Error()
     }
     res.setHeader('content-type','application/json')
     res.end(JSON.stringify({answer,state:room.state()}))
   }catch(e){res.writeHead(e?.status===409?409:400);res.end(JSON.stringify(e?.status?{blad:e.message}:{}))}
 })
}
if(import.meta.main){
 const dir=join(process.env.LOCALAPPDATA||homedir(),'.WiechuLab')
 mkdirSync(dir,{recursive:true,mode:0o700})
 const engine=process.argv.includes('--live')?haiku():simulator
 delete process.env.ANTHROPIC_API_KEY
 const app=lab({path:join(dir,'synthetic.db'),engine})
 const server=serve(app)
 server.listen(0,'127.0.0.1',async()=>{
   const address='http://127.0.0.1:'+server.address().port
   console.log(address,engine.model)
   if(process.platform==='win32'&&process.argv.includes('--open')){
     const {spawn}=await import('node:child_process')
     spawn('explorer.exe',[address],{stdio:'ignore'}).unref()
   }
 })
}
