const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { przygotuj } = require('../studio/proba.cjs');

function serwer(wagi=new Map()) {
  const strony=new Map([
    ['/czeslaw-next.html',['text/html',fs.readFileSync(path.resolve(__dirname,'../../czeslaw-next.html'))]],
    ['/czeslaw-next/profil/szybki.js',['text/javascript',fs.readFileSync(path.resolve(__dirname,'../profil/szybki.js'))]],
  ]);
  for(const [adres,dane] of wagi) {
    strony.set('/wagi/'+path.basename(adres),[adres.endsWith('.json')?'application/json':'application/octet-stream',dane]);
  }
  return http.createServer((req,res)=>{
    const adres=req.url.split('?')[0];
    const dane=strony.get(adres);
    if (!dane || req.method!=='GET'||req.headers.host!=='127.0.0.1:'+req.socket.localPort) {
      res.writeHead(404);
      res.end();
      return;
    }
    const naglowki={'Content-Type':dane[0],'X-Content-Type-Options':'nosniff',
      'Referrer-Policy':'no-referrer','Cache-Control':'no-store','Permissions-Policy':'microphone=(), geolocation=()'};
    if (adres.endsWith('.js')) {
      naglowki['Content-Security-Policy']="default-src 'none'; script-src 'self' https://cdn.jsdelivr.net 'wasm-unsafe-eval'; connect-src 'self' https://cdn.jsdelivr.net";
    }
    res.writeHead(200,naglowki);
    res.end(dane[1]);
  });
}
module.exports={serwer};
if (require.main===module) {
  const kamera=process.argv.includes('--kamera');
  const wagi=kamera?przygotuj():new Map();
  serwer(wagi).listen(8080,'127.0.0.1',()=>{
    console.log('http://127.0.0.1:8080/czeslaw-next.html'+(kamera?'?wagi=lokalne':''));
  });
}
