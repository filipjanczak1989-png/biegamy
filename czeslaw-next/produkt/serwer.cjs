const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
// Biblioteki i model są zawsze z tej samej zatwierdzonej wersji.
function przygotuj(pobierz=false) {
  const {zasob}=require('../lab/serwer.cjs');
  const wybrane=require('../lab/pliki.json').filter(x=>/^(tf-|tfjs-|pose-detection|model\.json|group1-shard)/.test(x.plik));
  if(wybrane.length!==13) throw Error('Niekompletny zestaw Vision.');
  return new Map(wybrane.map(w=>[w.plik,zasob(w,pobierz)]));
}

function serwer(wagi=new Map()) {
  const strony=new Map([
    ['/czeslaw-next.html',['text/html',fs.readFileSync(path.resolve(__dirname,'../../czeslaw-next.html'))]],
    ['/czeslaw-next/profil/szybki.js',['text/javascript',fs.readFileSync(path.resolve(__dirname,'../profil/szybki.js'))]],
  ]);
  for(const [adres,dane] of wagi) {
    strony.set('/wagi/'+path.basename(adres),[adres.endsWith('.json')?'application/json':adres.endsWith('.wasm')?'application/wasm':adres.endsWith('.js')?'text/javascript':'application/octet-stream',dane]);
  }
  return http.createServer((req,res)=>{
    const adres=req.url.split('?')[0];
    const dane=strony.get(adres);
    if (!dane || req.method!=='GET'||!['127.0.0.1','localhost'].some(h=>req.headers.host===h+':'+req.socket.localPort)) {
      res.writeHead(404);
      res.end();
      return;
    }
    const naglowki={'Content-Type':dane[0],'X-Content-Type-Options':'nosniff',
      'Referrer-Policy':'no-referrer','Cache-Control':'no-store','Permissions-Policy':'microphone=(), geolocation=()'};
    if (adres.endsWith('.js')) {
      naglowki['Content-Security-Policy']="default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'";
    }
    res.writeHead(200,naglowki);
    res.end(dane[1]);
  });
}
module.exports={serwer,przygotuj};
if (require.main===module) {
  if(process.argv.includes('--przygotuj')) {
    console.log('Sprawdzone pliki Vision',przygotuj(true).size);
    return;
  }
  const kamera=process.argv.includes('--kamera');
  const wagi=kamera?przygotuj():new Map();
  serwer(wagi).listen(8080,'127.0.0.1',()=>{
    console.log('http://127.0.0.1:8080/czeslaw-next.html'+(kamera?'?wagi=lokalne':''));
  });
}
