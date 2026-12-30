// Serwer laboratorium map offline. Tylko odczyt. Polityka nie zna żadnego dostawcy map: connect-src 'self', więc strona nie ma dokąd wyjść.
// Uruchomienie: node one/mapy/offline/demo/serwer.mjs [port]
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {normalize,join,sep} from 'node:path'
const ONE=fileURLToPath(new URL('../../../',import.meta.url)),NR=fileURLToPath(new URL('../../../../native-run/wzorzec/',import.meta.url)),MAPY=fileURLToPath(new URL('../../',import.meta.url))
// Biblioteki z npm (one/mapy/package.json): MapLibre GL 5.24.0 (BSD-3-Clause) i PMTiles 4.5.0 (BSD-3-Clause).
const BIBLIOTEKA={'maplibre-gl.js':'maplibre-gl/dist/maplibre-gl-csp.js','maplibre-gl-worker.js':'maplibre-gl/dist/maplibre-gl-csp-worker.js','maplibre-gl.css':'maplibre-gl/dist/maplibre-gl.css','pmtiles.js':'pmtiles/dist/pmtiles.js'}
const TYPY={'.js':'text/javascript; charset=utf-8','.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.ttf':'font/ttf','.png':'image/png','.svg':'image/svg+xml','.pmtiles':'application/octet-stream','.pbf':'application/x-protobuf'}
const POLITYKA="default-src 'self'; img-src 'self' data: blob:; connect-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
export function serwer(){
  return createServer(async (z,o)=>{
    const u=new URL(z.url,'http://127.0.0.1'),glowy={'cache-control':'no-store','content-security-policy':POLITYKA,'x-content-type-options':'nosniff','referrer-policy':'no-referrer'}
    try{
      if(z.method!=='GET')throw Object.assign(Error(),{kod:405})
      if(u.pathname==='/'){o.writeHead(302,{...glowy,location:'/mapy/offline/demo/index.html'});return o.end()}
      const sciezka=decodeURIComponent(u.pathname),bib=sciezka.match(/^\/mapy\/biblioteka\/([a-z.-]+)$/)
      if(bib){
        if(!BIBLIOTEKA[bib[1]])throw Object.assign(Error(),{kod:404})
        o.writeHead(200,{...glowy,'content-type':TYPY[bib[1].endsWith('.css')?'.css':'.js']});return o.end(await readFile(join(MAPY,'node_modules',BIBLIOTEKA[bib[1]])))
      }
      const rozsz=sciezka.slice(sciezka.lastIndexOf('.'))
      if(!TYPY[rozsz]||rozsz==='.js'||/(^|\/)\./.test(sciezka))throw Object.assign(Error(),{kod:404})
      const [baza,reszta]=sciezka.startsWith('/native-run/wzorzec/')?[NR,sciezka.slice(20)]:[ONE,sciezka.slice(1)],plik=normalize(join(baza,reszta))
      if(!plik.startsWith(baza)||plik.includes(sep+'node_modules'+sep))throw Object.assign(Error(),{kod:404})
      // Archiwa regionów i czcionki leżą w repozytorium spakowane (.gz); przeglądarka dostaje je z nagłówkiem content-encoding i rozpakowuje sama.
      const spakowany=rozsz==='.pmtiles'||rozsz==='.pbf',tresc=await readFile(spakowany?plik+'.gz':plik)
      o.writeHead(200,{...glowy,'content-type':TYPY[rozsz],'content-length':tresc.length,...(spakowany?{'content-encoding':'gzip'}:{})});o.end(tresc)
    }catch(e){
      o.writeHead(e.kod??404,{...glowy,'content-type':'text/plain; charset=utf-8'});o.end(e.kod===405?'Tylko odczyt.':'Nie ma takiego pliku.')
    }
  })
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const port=Number(process.argv[2])||4795
  serwer().listen(port,'127.0.0.1',()=>console.log('Mapy offline: http://127.0.0.1:'+port+'/'))
}
