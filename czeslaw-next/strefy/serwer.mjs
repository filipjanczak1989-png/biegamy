import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
import os from 'node:os';
import {execFile} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {isIP} from 'node:net';
import {centrala,role} from './centrala.mjs';
import lokalny from '../produkt/serwer.cjs';

export const prywatny=ip=>isIP(ip)===4 && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip);
function zasoby() {
  let cpu=null,gpu=null,ostatni=null,czas=0;
  return ()=>{
    const teraz=performance.now();
    const stany=os.cpus().map(x=>x.times);
    const suma=stany.reduce((s,t)=>s+Object.values(t).reduce((a,b)=>a+b,0),0);
    const spoczynek=stany.reduce((s,t)=>s+t.idle,0);
    if(ostatni && suma>ostatni.suma) cpu=Math.round(100*(1-(spoczynek-ostatni.spoczynek)/(suma-ostatni.suma)));
    ostatni={suma,spoczynek};
    // Najbardziej obciążony licznik silnika GPU, bez nazw procesów i identyfikatorów.
    if(process.platform==='win32' && teraz-czas>30000) {
      czas=teraz;
      execFile('powershell.exe',['-NoProfile','-NonInteractive','-Command',
        '(Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUEngine -ErrorAction Stop | Measure-Object UtilizationPercentage -Maximum).Maximum'],
        {windowsHide:true,timeout:6000},(e,w)=>{gpu=!e && /^\d+$/.test(w.trim())?Number(w):null;});
    }
    return {cpu,gpu,ram:Math.round(100*(1-os.freemem()/os.totalmem())),proces:Math.round(process.memoryUsage().rss/1048576)};
  };
}

export function serwer(s,{ip='127.0.0.1',tls,vision=false}={}) {
  const lan=ip!=='127.0.0.1';
  if(lan && (!prywatny(ip)||!tls||vision)) throw Error('Wymagany prywatny adres i TLS.');
  const html=fs.readFileSync(fileURLToPath(new URL('../../czeslaw-next.html',import.meta.url)),'utf8')
    .replace("default-src 'none';","default-src 'none'; connect-src 'self';");
  const pliki=vision?lokalny.serwer(lokalny.przygotuj()):null;
  async function obsluz(req,res) {
    const port=req.socket.localPort;
    const host=!lan && req.headers.host==='localhost:'+port ? 'localhost:'+port : ip+':'+port;
    const adres=(lan?'https':'http')+'://'+host;
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('X-Frame-Options','DENY');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Permissions-Policy','microphone=(), geolocation=(), camera='+(vision?'(self)':'()'));
    const blad=()=>{res.writeHead(403);res.end();};
    if(req.headers.host!==host || (lan && !prywatny(req.socket.remoteAddress))) return blad();
    if(req.method==='GET') {
      if(req.url==='/ekrany'||(vision&&req.url==='/ekrany?wagi=lokalne')) {
        res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
        return res.end(html);
      }
      if(vision && (req.url.startsWith('/wagi/')||req.url==='/czeslaw-next/profil/szybki.js')) {
        return pliki.emit('request',req,res);
      }
      return blad();
    }
    if(req.method!=='POST'||req.headers.origin!==adres||req.headers['content-type']!=='application/json'||
       !(Number(req.headers['content-length'])<=512)) return blad();
    try {
      let tekst='';
      for await(const fragment of req) {
        tekst+=fragment;
        if(tekst.length>512) return blad();
      }
      const o=JSON.parse(tekst);
      let wynik;
      if(req.url==='/paruj') wynik=s.polacz(o,lan);
      else if(req.url==='/stan') wynik=s.odbierz(req.headers['x-studio'],o,lan);
      else return blad();
      res.writeHead(200,{'Content-Type':'application/json'});
      res.end(JSON.stringify(wynik));
    } catch {blad();}
  }
  const opts={requestTimeout:5000,headersTimeout:5000,maxHeaderSize:4096};
  const serwer=lan?https.createServer({...opts,...tls},obsluz):http.createServer(opts,obsluz);
  serwer.maxConnections=32;
  return serwer;
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const s=centrala(undefined,zasoby());
  const vision=process.argv.includes('--vision');
  serwer(s,{vision}).listen(8177,'127.0.0.1',()=>console.log('http://127.0.0.1:8177/ekrany'+(vision?'?wagi=lokalne':'')));
  const ip=process.env.BM_SIEC;
  if(ip) {
    if(!prywatny(ip)) throw Error('Nieprawidłowy adres sieci studia.');
    const tls={cert:fs.readFileSync(process.env.BM_CERT),key:fs.readFileSync(process.env.BM_KLUCZ)};
    serwer(s,{ip,tls}).listen(8178,ip,()=>console.log('https://'+ip+':8178/ekrany'));
  }
  function wydaj(r) {
    if(role.includes(r)) console.log(r,s.kod(r));
  }
  role.forEach(wydaj);
  console.log('Kody ważne 5 minut. Wpisz nazwę roli i Enter, aby odłączyć ekran i wydać nowy kod.');
  process.stdin.on('data',w=>wydaj(w.toString().trim()));
  setInterval(s.kontrola,500);
}
