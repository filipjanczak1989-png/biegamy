// Serwer demonstratora treningu na nagraniu. Tylko odczyt z katalogu One, polityka One (default-src 'self') i odpowiedzi na zakresy bajtów,
// bez których przeglądarka nie przewinie filmu. Uruchomienie: node one/world-reality/demo/serwer.mjs [port]
import {createServer} from 'node:http'
import {open,stat} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {normalize,join,sep} from 'node:path'
const ONE=fileURLToPath(new URL('../../',import.meta.url))
const TYPY={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.webm':'video/webm','.ttf':'font/ttf','.png':'image/png','.svg':'image/svg+xml'}
const POLITYKA="default-src 'self'; img-src 'self' data: blob:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
export function serwer(){
  return createServer(async (z,o)=>{
    const u=new URL(z.url,'http://127.0.0.1'),glowy={'cache-control':'no-store','content-security-policy':POLITYKA,'x-content-type-options':'nosniff','referrer-policy':'no-referrer'}
    let uchwyt
    try{
      if(z.method!=='GET')throw Object.assign(Error(),{kod:405})
      if(u.pathname==='/'){o.writeHead(302,{...glowy,location:'/world-reality/demo/index.html'});return o.end()}
      const sciezka=decodeURIComponent(u.pathname),rozsz=sciezka.slice(sciezka.lastIndexOf('.')),plik=normalize(join(ONE,sciezka.slice(1)))
      if(!TYPY[rozsz]||/(^|\/)\./.test(sciezka)||!plik.startsWith(ONE)||plik.includes(sep+'node_modules'+sep))throw Object.assign(Error(),{kod:404})
      const rozmiar=(await stat(plik)).size,zakres=/^bytes=(\d*)-(\d*)$/.exec(z.headers.range??'')
      let od=0,ko=rozmiar-1
      if(zakres){od=zakres[1]?Number(zakres[1]):rozmiar-Number(zakres[2]);ko=zakres[1]&&zakres[2]?Math.min(Number(zakres[2]),rozmiar-1):rozmiar-1
        if(!(od>=0&&od<=ko)){o.writeHead(416,{...glowy,'content-range':'bytes */'+rozmiar});return o.end()}}
      o.writeHead(zakres?206:200,{...glowy,'content-type':TYPY[rozsz],'accept-ranges':'bytes','content-length':ko-od+1,...(zakres?{'content-range':'bytes '+od+'-'+ko+'/'+rozmiar}:{})})
      uchwyt=await open(plik)
      uchwyt.createReadStream({start:od,end:ko}).pipe(o)
    }catch(e){
      await uchwyt?.close()
      o.writeHead(e.kod??404,{...glowy,'content-type':'text/plain; charset=utf-8'})
      o.end(e.kod===405?'Tylko odczyt.':'Nie ma takiego pliku.')
    }
  })
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const port=Number(process.argv[2])||4790
  serwer().listen(port,'127.0.0.1',()=>console.log('Trening na nagraniu: http://127.0.0.1:'+port+'/'))
}
