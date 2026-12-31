import {createServer} from 'node:http'
import {readFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {homedir} from 'node:os'
import {randomUUID,createHash} from 'node:crypto'
import {lab} from './lab.mjs'
import {haiku,simulator} from './model.mjs'

// extra: dodatkowe pliki widoku (ścieżka → zawartość), index: która strona jest stroną główną.
// routes: dodatkowe adresy POST (ścieżka → funkcja(dane, app)). Mają ten sam token, origin i limit treści co /turn.
// limit: po tylu ms serwer sam unieważnia turę, na którą nikt już nie czeka. Liczy się zegar serwera, nie strony.
// obecnosc: 'kanal' (domyślnie) pyta o obecność strony z tego serwera (nagłówek x-karta albo dawny kanał z ciasteczka); 'wymagana' nie woła modelu dla klienta bez kanału.
// tryb: domyślny tryb rozmowy dla stron (pisze, pisze-glos, rozmowa); strona może go zmienić.
// czekaj: najdłuższe oczekiwanie na potwierdzenie obecności. Odpowiedź klienta zwalnia turę od razu.
export function serve(app,{extra=new Map(),index='/index.html',routes=new Map(),limit=25000,obecnosc='kanal',czekaj=500,tryb=null}={}){
 const kolejne=new Map()
 // Kanały obecności: id z ciasteczka → otwarte strumienie i pytania bez odpowiedzi. Pytanie trafia też do strumienia otwartego w trakcie oczekiwania.
 // Strona z numerem karty (x-karta) ma kanał tylko dla siebie: inna karta tego samego profilu nie potwierdzi jej tury.
 const kanaly=new Map(),wToku=new Map(),pomiar={odmow:0,pytan:0,potwierdzen:0,brakow:0,msLacznie:0,msNajdluzej:0}
 const ciastko=req=>{const m=('; '+(req.headers.cookie??'')).match(new RegExp('; lab-kanal-'+req.socket.localPort+'=([0-9a-f-]{36})'));return m?m[1]:null}
 const ramka=tekst=>{const b=Buffer.from(tekst);return Buffer.concat([Buffer.from([0x81,b.length]),b])}
 const UUID=/^[0-9a-f]{8}-[0-9a-f-]{27}$/
 const kanalKarty=karta=>{const k='karta:'+karta;if(!kanaly.has(k))kanaly.set(k,{strumienie:new Set(),pytania:new Map(),karta:true});return kanaly.get(k)}
 const sprzatnij=()=>{for(const [n,k] of kanaly)if(k.karta&&!k.strumienie.size&&!k.pytania.size)kanaly.delete(n)}
 function zapytaj(k,tura=null){
   const nr=randomUUID()+(tura?' '+tura:''),od=performance.now()
   pomiar.pytan++
   return new Promise(gotowe=>{
     const koniec=(jest,odmowa=false)=>{if(!k.pytania.delete(nr))return;if(odmowa)pomiar.odmow++;clearTimeout(zegar);const ms=performance.now()-od;if(jest){pomiar.potwierdzen++;pomiar.msLacznie+=ms;pomiar.msNajdluzej=Math.max(pomiar.msNajdluzej,ms)}else pomiar.brakow++;gotowe(jest)}
     const zegar=setTimeout(()=>koniec(false),czekaj)
     k.pytania.set(nr,koniec)
     for(const s of k.strumienie)s.write(ramka(nr))
   })
 }
 const files=new Map(['index.html','ui.mjs','lab.css','mowa.mjs','glos.mjs','wymowa.mjs'].map((name,i)=>
   ['/'+name,readFileSync(new URL((i<3?'./':'../../one/')+name,import.meta.url))]))
 for(const [k,v] of extra)files.set(k,v)
 const secret=randomUUID(),skrypt=readFileSync(new URL('./obecnosc.mjs',import.meta.url))
 const serwer=createServer(async(req,res)=>{
   const host='127.0.0.1:'+req.socket.localPort
   res.setHeader('cache-control','no-store')
   res.setHeader('content-security-policy',"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'")
   res.setHeader('x-content-type-options','nosniff')
   try{
     if(req.headers.host!==host||!['same-origin','none',undefined].includes(req.headers['sec-fetch-site']))throw Error()
     if(req.method==='GET'){
       const path=req.url==='/'?index:req.url
       if(path==='/obecnosc.mjs'){res.setHeader('content-type','text/javascript;charset=utf-8');return res.end(skrypt)}
       if(!files.has(path))throw Error()
       res.setHeader('content-type',(path.endsWith('.html')?'text/html':path.endsWith('.css')?'text/css':'text/javascript')+';charset=utf-8')
       return res.end(path.endsWith('.html')?files.get(path).toString().replace('LAB_TOKEN',secret).replace(/(<meta name="lab" content="[^"]*">)/,'$1'+(tryb?'<meta name="wieslaw-tryb" content="'+tryb+'">':'')+'<script type="module" src="/obecnosc.mjs"></script>'):files.get(path))
     }
     if(req.method!=='POST'||req.url!=='/turn'&&!routes.has(req.url)||req.headers.origin!=='http://'+host||req.headers['x-lab']!==secret||req.headers['content-type']!=='application/json')throw Error()
     let raw=''
     req.setEncoding('utf8')
     for await(const part of req){raw+=part;if(raw.length>4096)throw Error()}
     const dane=JSON.parse(raw),{account,action,text,consent,voice,offline,id,detail,brief,nr,powod,potwierdzam,ack,receipts,zgodaNr,zgodaOchrony,poziom}=dane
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
       // Operacja IX: wynik drugiego czytnika dla tury o tym numerze, poziom rozpoznany w karcie bez serwera i cofnięcie samej zgody na sprawdzanie.
       case 'odczyt':answer=await room.odczyt(nr);break
       case 'ochrona':answer=room.przyjmijOchrone(String(poziom));break
       case 'revoke-ochrona':room.cofnijZgodeOchrony();break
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
         const karta=req.headers['x-karta'],tura=req.headers['x-tura'],zKarty=UUID.test(karta??'')&&UUID.test(tura??'')
         const profil=kanaly.get(ciastko(req)),kanal=zKarty?kanalKarty(karta):profil?.strumienie.size?profil:null
         // Przeglądarka, która ma otwarte karty, ale nie podała, z której pyta: nie ma kogo spytać o obecność, więc tura zostaje bez modelu.
         const bezKarty=!zKarty&&!kanal&&Boolean(profil?.karty)
         let porzucona=false
         const porzuc=()=>{if(trwa&&!porzucona){porzucona=true;if(kolejne.get(account)===nr)room.cancel()}}
         if(zKarty)wToku.set(karta+' '+tura,porzuc)
         const zegar=setTimeout(porzuc,limit),zerwane=()=>{if(!res.writableEnded)porzuc()}
         res.on('close',zerwane)
         try{answer=await room.run({text,consent:consent===true,voice:voice===true,offline:offline===true,detail:detail===true,brief:brief===true,receipts:receipts===true,...(zgodaOchrony===true?{zgodaOchrony}:{}),...(zgodaNr===undefined?{}:{zgodaNr}),...(kanal?{present:async()=>!porzucona&&await zapytaj(kanal,zKarty?tura:null)&&!porzucona}:obecnosc==='wymagana'||bezKarty?{present:false}:{})})}
         finally{trwa=false;if(zKarty)wToku.delete(karta+' '+tura);sprzatnij();clearTimeout(zegar);res.off('close',zerwane)}
         break
       }
       default:throw Error()
     }
     res.setHeader('content-type','application/json')
     res.end(JSON.stringify({answer,state:room.state()}))
   }catch(e){res.writeHead(e?.status===409?409:400);res.end(JSON.stringify(e?.status?{blad:e.message}:{}))}
 })
 // Kanał obecności: najprostsze połączenie WebSocket (ramki tekstowe do 125 bajtów). Wchodzi tylko strona z tego serwera i z jego tokenem.
 // Id kanału dostaje ciasteczko na ten port, więc żądania /turn tej przeglądarki niosą je same.
 serwer.on('upgrade',(req,gniazdo)=>{
   const host='127.0.0.1:'+req.socket.localPort,klucz=req.headers['sec-websocket-key']
   if(req.headers.host!==host||req.headers.origin!=='http://'+host||!req.url.startsWith('/obecnosc?t=')||decodeURIComponent(req.url.slice(12).split('&k=')[0])!==secret||!klucz||String(req.headers.upgrade).toLowerCase()!=='websocket')return gniazdo.destroy()
   let id=ciastko(req)
   if(!kanaly.has(id)){id=randomUUID();kanaly.set(id,{strumienie:new Set(),pytania:new Map()})}
   const karta=req.url.split('&k=')[1]??null
   if(karta!==null&&!UUID.test(karta))return gniazdo.destroy()
   if(karta)kanaly.get(id).karty=true
   const k=karta?kanalKarty(karta):kanaly.get(id)
   gniazdo.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+createHash('sha1').update(klucz+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')+
     '\r\nSet-Cookie: lab-kanal-'+req.socket.localPort+'='+id+'; HttpOnly; SameSite=Strict; Path=/\r\n\r\n')
   k.strumienie.add(gniazdo)
   for(const nr of k.pytania.keys())gniazdo.write(ramka(nr))
   let bufor=Buffer.alloc(0)
   gniazdo.on('data',d=>{
     bufor=Buffer.concat([bufor,d])
     while(bufor.length>=6){
       const kod=bufor[0]&15,dl=bufor[1]&127
       if(!(bufor[1]&128)||dl>125)return gniazdo.destroy()
       if(bufor.length<6+dl)return
       const tresc=Buffer.from(bufor.subarray(6,6+dl).map((b,i)=>b^bufor[2+i%4]))
       bufor=bufor.subarray(6+dl)
       if(kod===8)return gniazdo.destroy()
       if(kod===9)gniazdo.write(Buffer.concat([Buffer.from([0x8a,tresc.length]),tresc]))
       if(kod===1){
         const t=tresc.toString()
         if(t.startsWith('nie '))k.pytania.get(t.slice(4))?.(false,true)
         else if(karta&&t.startsWith('anuluj '))wToku.get(karta+' '+t.slice(7))?.()
         else k.pytania.get(t)?.(true)
       }
     }
   })
   const koniec=()=>{k.strumienie.delete(gniazdo);sprzatnij()}
   gniazdo.on('close',koniec);gniazdo.on('error',koniec)
 })
 // Pomiar potwierdzeń obecności: ile pytań, ile odpowiedzi, ile braków i ile trwało oczekiwanie.
 serwer.obecnosc=()=>({...pomiar,kanalow:kanaly.size})
 return serwer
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
