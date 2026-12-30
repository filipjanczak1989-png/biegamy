// Serwer demonstratora map. Oddaje tylko pliki do odczytu z katalogu One i wzorcowy silnik Native Run, z tą samą polityką co One: default-src 'self'.
// Uruchomienie: node one/mapy/demo/serwer.mjs [port]. Kafle próbne (/kafle/z/x/y.svg) są rysowane tutaj i nie pochodzą od żadnego dostawcy map.
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {normalize,join,sep} from 'node:path'

const ONE=fileURLToPath(new URL('../../',import.meta.url)),NR=fileURLToPath(new URL('../../../native-run/wzorzec/',import.meta.url))
const MAPY=fileURLToPath(new URL('../',import.meta.url)),DOSTAWCA=JSON.parse(readFileSync(MAPY+'podklad/openfreemap.json'))
// Biblioteka podkładu jest zależnością z npm (one/mapy/package.json), nie częścią repozytorium. Serwer oddaje z niej dokładnie trzy pliki.
const BIBLIOTEKA={'maplibre-gl.js':'maplibre-gl-csp.js','maplibre-gl-worker.js':'maplibre-gl-csp-worker.js','maplibre-gl.css':'maplibre-gl.css'}
const TYPY={'.js':'text/javascript; charset=utf-8','.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.ttf':'font/ttf','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'}
// Polityka One plus to, czego wymaga podkład online: połączenia tylko z dostawcą kafli i robotnik z własnego serwera.
const POLITYKA="default-src 'self'; img-src 'self' data: blob:; connect-src 'self' https://"+DOSTAWCA.host+"; worker-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
export function serwer(){
  return createServer(async (z,o)=>{
    const u=new URL(z.url,'http://127.0.0.1'),glowy={'cache-control':'no-store','content-security-policy':POLITYKA,'x-content-type-options':'nosniff','referrer-policy':'no-referrer'}
    try{
      if(z.method!=='GET')throw Object.assign(Error(),{kod:405})
      if(u.pathname==='/'){o.writeHead(302,{...glowy,location:'/mapy/demo/index.html'});return o.end()}
      const kafel=u.pathname.match(/^\/kafle\/(\d+)\/(\d+)\/(\d+)\.svg$/)
      if(kafel){
        const [,zoom,x,y]=kafel,ciemny=u.searchParams.has('ciemny')
        o.writeHead(200,{...glowy,'content-type':TYPY['.svg']})
        return o.end('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="'+(ciemny?'#1b1d22':'#ece7dc')+'"/><path d="M0 .5H256M.5 0V256" stroke="'+(ciemny?'#3a3d45':'#bdb6a6')+'"/><text x="8" y="20" font-family="Arial" font-size="12" fill="'+(ciemny?'#8b8e97':'#6d675c')+'">kafel próbny '+zoom+'/'+x+'/'+y+'</text></svg>')
      }
      const bib=u.pathname.match(/^\/mapy\/biblioteka\/([a-z.-]+)$/)
      if(bib){
        if(!BIBLIOTEKA[bib[1]])throw Object.assign(Error(),{kod:404})
        const tresc=await readFile(join(MAPY,'node_modules','maplibre-gl','dist',BIBLIOTEKA[bib[1]]))
        o.writeHead(200,{...glowy,'content-type':TYPY[bib[1].endsWith('.css')?'.css':'.js']})
        return o.end(tresc)
      }
      if(u.pathname==='/mapy/podklad/openfreemap.json'){o.writeHead(200,{...glowy,'content-type':'application/json; charset=utf-8'});return o.end(JSON.stringify(DOSTAWCA))}
      const rozsz=u.pathname.slice(u.pathname.lastIndexOf('.'))
      if(!TYPY[rozsz]||rozsz==='.js'||/(^|\/)\./.test(u.pathname))throw Object.assign(Error(),{kod:404})
      const [baza,sciezka]=u.pathname.startsWith('/native-run/wzorzec/')?[NR,u.pathname.slice(20)]:[ONE,u.pathname.slice(1)],plik=normalize(join(baza,sciezka))
      if(!plik.startsWith(baza)||plik.includes(sep+'node_modules'+sep))throw Object.assign(Error(),{kod:404})
      const tresc=await readFile(plik)
      o.writeHead(200,{...glowy,'content-type':TYPY[rozsz]})
      o.end(tresc)
    }catch(e){
      o.writeHead(e.kod??404,{...glowy,'content-type':'text/plain; charset=utf-8'})
      o.end(e.kod===405?'Tylko odczyt.':'Nie ma takiego pliku.')
    }
  })
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const port=Number(process.argv[2])||4780
  serwer().listen(port,'127.0.0.1',()=>console.log('Demonstrator map: http://127.0.0.1:'+port+'/'))
}
