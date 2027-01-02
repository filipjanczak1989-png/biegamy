// Pliki zewnętrzne są pobierane wyłącznie na jawne żądanie.
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const lista=require('./pliki.json');

const zlib=require('node:zlib');
const wagi=plik=>/\.(bin|task|onnx)$/.test(plik);
const limit=30000000;

function odczytaj(plik,dane) {
  return wagi(plik)?zlib.gunzipSync(dane,{maxOutputLength:limit}):dane;
}
function spakuj(plik,dane) {
  if(!wagi(plik)) return dane;
  const wynik=zlib.gzipSync(dane,{level:1});
  if(!odczytaj(plik,wynik).equals(dane)) throw Error('Błąd kompresji.');
  return wynik;
}

function zasob(w,pobierz=false) {
  const adres=new URL(w.url);
  const hosty=['cdn.jsdelivr.net','storage.googleapis.com','tfhub.dev','media.githubusercontent.com'];
  if(adres.protocol!=='https:'||!hosty.includes(adres.hostname)||!/^[a-zA-Z0-9._-]+$/.test(w.plik)||
      w.plik.startsWith('.')) throw Error('Nieznany zasób.');
  const katalog=path.join(__dirname,'cache');
  const oryginal=path.join(katalog,w.plik);
  const cel=wagi(w.plik)?oryginal+'.gz':oryginal;
  const stary=cel!==oryginal && !fs.existsSync(cel) && fs.existsSync(oryginal);
  const lokalnie=fs.existsSync(cel);
  if(!lokalnie&&!stary&&!pobierz) throw Error('Brak '+w.plik);
  const dane=lokalnie?odczytaj(w.plik,fs.readFileSync(cel)):
    stary?fs.readFileSync(oryginal):execFileSync(process.platform==='win32'?'curl.exe':'curl',
    ['-q','--proto','=https','--max-time','90','--retry','1','-fsSL',w.url],{maxBuffer:30000000});
  if(crypto.createHash('sha256').update(dane).digest('hex')!==w.sha256) throw Error('Niezgodność '+w.plik);
  if(!lokalnie&&!stary) {
    fs.mkdirSync(katalog,{recursive:true});
    fs.writeFileSync(cel,spakuj(w.plik,dane),{flag:'wx'});
  }
  return dane;
}
function serwer() {
  const pliki=new Map(lista.map(w=>['/'+w.plik,w]));
  return http.createServer((req,res)=>{
    const nazwa=req.url.split('?')[0];
    const csp="default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'; worker-src 'self'; base-uri 'none'; frame-ancestors 'none'";
    res.setHeader('Content-Security-Policy',csp);
    res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');
    res.setHeader('Cache-Control','no-store');
    if(req.method!=='GET'||req.headers.host!=='127.0.0.1:'+req.socket.localPort) {
      res.writeHead(403);
      return res.end();
    }
    function odpowiedz(typ,dane) {
      res.writeHead(200,{'Content-Type':typ});
      res.end(dane);
    }
    if(nazwa==='/') return odpowiedz('text/html','<!doctype html><meta charset="utf-8"><canvas width="640" height="480"></canvas><script src="/pomiar.js"></script>');
    if(nazwa==='/pomiar.js'||nazwa==='/szybki.js') {
      return odpowiedz('text/javascript',fs.readFileSync(path.join(__dirname,nazwa==='/pomiar.js'?'pomiar.js':'../profil/szybki.js')));
    }
    try {
      if(pliki.has(nazwa)) {
        const mime=nazwa.endsWith('.wasm')?'application/wasm':/\.m?js$/.test(nazwa)?'text/javascript':
          nazwa.endsWith('.json')?'application/json':'application/octet-stream';
        return odpowiedz(mime,zasob(pliki.get(nazwa)));
      }
    } catch {console.error('Brak sprawdzonego pliku',nazwa);}
    res.writeHead(404);
    res.end();
  });
}
module.exports={zasob,serwer,spakuj,odczytaj};
if(require.main===module) {
  for(const w of lista) zasob(w,process.argv.includes('--pobierz'));
  console.log('Zweryfikowano',lista.length);
}
