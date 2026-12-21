// Wyłącznie dla one/proba.mjs. Oryginalny plik trafia do nowej karty w pamięci.
// Żadne żądanie z tej karty nie jest przekazywane do serwera.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {setTimeout as czekaj} from 'node:timers/promises'

const pliki=new Set(['index.html','vendor/supabase-js-2.112.4.min.js','sb.js',
  'js/potwierdzenie-maila.js','js/dialogi.js','css/mfa.css','js/mfa.mjs',
  'theme.css','css/styl-biegamy.css','logo_transparent.png'])
const typy={html:'text/html',css:'text/css',js:'text/javascript',mjs:'text/javascript',png:'image/png'}
export function oryginal(adres,polecenie,js){
  const uzyte=new Set()
  let blad=false
  async function przechwyc({requestId,request}){
    try{
      const u=new URL(request.url)
      const nazwa=u.pathname.slice(1)
      if(u.origin!==adres||request.method!=='GET'||!pliki.has(nazwa)){
        await polecenie('Fetch.failRequest',{requestId,errorReason:'BlockedByClient'})
        return
      }
      // Convergence: wskazówki preconnect otwierają połączenia poza przechwytywaniem i poza CSP.
      // W kopii podawanej próbie usuwamy je, plik produkcyjny pozostaje bez zmian.
      let tresc=readFileSync(new URL('../'+nazwa,import.meta.url))
      if(nazwa==='index.html'){
        tresc=Buffer.from(tresc.toString().replace(/<link\b[^>]*\brel=["'](?:preconnect|dns-prefetch|preload|prefetch)["'][^>]*>/gi,''))
        if(/rel=["'](?:preconnect|dns-prefetch)["']/i.test(tresc.toString()))throw Error('wskazówka połączenia w kopii próbnej')
      }
      const body=tresc.toString('base64')
      const typ=typy[nazwa.split('.').at(-1)]
      const csp="connect-src 'none'; form-action 'none'; worker-src 'none'; object-src 'none'; frame-src 'none'; base-uri 'none'; img-src 'self' data:; font-src 'self' data:; media-src 'none'; manifest-src 'none'"
      const responseHeaders=[
        {name:'Content-Type',value:typ+'; charset=utf-8'},
        {name:'Cache-Control',value:'no-store'},
        {name:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=(), bluetooth=()'},
        {name:'Content-Security-Policy',value:csp}
      ]
      uzyte.add(nazwa)
      await polecenie('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders,body})
    }catch{blad=true}
  }
  async function sprawdz(){
    await polecenie('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]})
    await polecenie('Page.navigate',{url:adres+'/index.html'})
    for(let i=0;i<100;i++){
      if(await js("typeof window.switchTab==='function' && document.readyState==='complete'"))break
      await czekaj(80)
    }
    assert.ok(uzyte.has('index.html')&&uzyte.has('sb.js')&&uzyte.has('vendor/supabase-js-2.112.4.min.js'))
    assert.equal(await js("typeof window.switchTab"),'function')
    for(let i=0;i<60;i++){
      if(await js("!document.body.classList.contains('loading')"))break
      await czekaj(80)
    }
    assert.ok(await js("document.querySelector('.hero-cta').getClientRects().length>0"))
    await js("document.querySelector('.hero-cta').click()")
    assert.ok(await js("document.querySelector('#form-login').getClientRects().length>0"))
    for(const [i,nazwa] of [[1,'register'],[0,'login']]){
      await js("document.querySelectorAll('.tab')["+i+"].click()")
      assert.ok(await js("document.querySelector('#form-"+nazwa+"').getClientRects().length>0"))
      assert.equal(await js("document.querySelector('#login-password').value.length"),0)
    }
    assert.equal(blad,false)
    console.log('Oryginalne wejście • rejestracja i powrót do logowania')
  }
  return {przechwyc,sprawdz}
}
