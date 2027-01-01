import {medal} from '../miasto/medal.mjs'
import {skrot} from './strony.mjs'
import {createServer} from 'node:http'
import {randomBytes} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {createInterface} from 'node:readline'
import {DatabaseSync} from 'node:sqlite'
import {bilety} from '../bilety.mjs'
import {adres} from '../port.mjs'
import {polecenie,bramaSpolecznosci} from './polecenia.mjs'
import {portAktywnosci} from './aktywnosci.mjs'
import {probki} from './probki.mjs'
import {spolecznosc} from './spolecznosc.mjs'
import {isRunType} from '../../supabase/functions/_shared/reguly-treningow.mjs'
import {definicje,aktywnosci} from './reguly.mjs'
import {dziedzictwo} from './wydarzenia.mjs'
import {postep} from './postep.mjs'
import {historia} from './historia.mjs'
import {wymagajNode} from '../srodowisko.mjs'

const pliki=new Map([['/polski.mjs','../polski.mjs'],['/galeria.mjs','galeria.mjs'],['/design3/share.mjs','../design3/share.mjs'],['/','index.html'],['/panel.js','panel.js'],['/styl.css','styl.css']])
pliki.set('/polskie-pola.mjs','../polskie-pola.mjs')
for(const f of ['medal.mjs','pracownia.mjs','gablota.mjs','one.css'])pliki.set('/miasto/'+f,'../miasto/'+f)
const stemple=new Map([...definicje,...['puchar','seria','szczyt','tempo','flaga'].map(id=>({id,poziom:3}))].flatMap(b=>
  [false,true].map(tyl=>['/stempel/'+b.id+(tyl?'-r':'')+'.svg',{b,tyl}])))
for(const plik of ['assets/ui/logo-b-ring.webp','assets/ui/spolecznosc/pas-zmierzch-780.webp',
  'assets/ui/spolecznosc/pusty-obserwowani.webp','assets/miasto/brama-start-meta.webp',
  'assets/miasto/szkola.webp','assets/miasto/domek-urodzinowy.webp','assets/miasto/ulica-zbudowana.webp',
  'assets/fonty/BebasNeue-Regular.ttf',...definicje.filter(b=>b.plik).map(b=>b.plik)]){
  pliki.set('/'+plik,'../../'+plik)
}
const mime={mjs:'text/javascript',html:'text/html; charset=utf-8',js:'text/javascript',css:'text/css',webp:'image/webp',ttf:'font/ttf'}
const odmowa=kod=>{throw Object.assign(Error(),{kod})}
const konta=['demo','b2','solo','b3','b4']
export function laboratorium(plik=':memory:',zegar=Date.now,opcje={}){
  const db=new DatabaseSync(plik)
  const kody=bilety(zegar),sesje=new Map()
  const org='proba'
  const pobierz=opcje.pobierz??(opcje.demo===true?probki(db,zegar):
    ({org,konto,zakres})=>({org,konto,zakres,kompletna:true,wersja:0,zmiany:[]}))
  const uprawnienia=opcje.uprawnienia??(()=>({rewizja:0,prawa:['sport','pisanie','pojedynek','akcja','spolecznosc']}))
  function cofnij(kto){
    for(const [token,p] of sesje)if(p.kto===kto)sesje.delete(token)
  }
  function sprawdzSesje(p){
    const dostep=uprawnienia(org,p.kto)
    if(sesje.get(p.token)!==p||p.do<=zegar()||p.rewizja!==dostep?.rewizja){
      sesje.delete(p.token)
      odmowa(401)
    }
    if(!dostep?.prawa?.includes('spolecznosc'))odmowa(403)
    return dostep
  }
  const port=portAktywnosci(db,{pobierz,zegar,autoryzuj:({p,konto})=>{
    const dostep=sprawdzSesje(p)
    if(konto!==p.kto){
      // Druga strona tylko po sprawdzeniu obu uczestników w zapisanym pojedynku.
      const rywal=uprawnienia(org,konto)
      if(!rywal?.prawa?.includes('pojedynek'))odmowa(403)
      return {org,konto,uzytkownik:p.kto,rewizja:dostep.rewizja,
        prawa:dostep.prawa.filter(x=>x==='pojedynek')}
    }
    return {org,konto,uzytkownik:p.kto,rewizja:dostep.rewizja,prawa:dostep.prawa}
  }})
  const grupa=spolecznosc(db,{zegar,logi:(organizacja,konto,zakres,podmiot)=>{
    const p=podmiot.sesja
    if(!p)return [] // wyłącznie inicjalizacja lokalnych profili
    if(organizacja!==org)odmowa(403)
    if(zakres==='pisanie'&&!sprawdzSesje(p).prawa.includes('pisanie'))return []
    return port({p,konto},zakres).zmiany
  }})
  for(const kto of konta)grupa.zmien({org,kto},{klucz:'start',typ:'profil',nazwa:'Zawodnik '+kto,widok:'publiczny'})
  const tablica=bramaSpolecznosci(grupa,p=>({...sprawdzSesje(p),org,konto:p.kto,
    uzytkownik:p.kto,rewizjaSesji:p.rewizja}))
  async function sport(p,logo=false){
    const m=port({p,konto:p.kto},'sport')
    const t=zegar(),stan=grupa.czytaj({org,kto:p.kto,sesja:p,sprawdz:()=>sprawdzSesje(p)},'sport',false)
    const znajomi=stan.relacje.filter(r=>r.typ==='znajomi')
    const fakty={logo,wyslane:stan.pojedynki.filter(d=>d.od===p.kto).length,
      wygrane:stan.pojedynki.filter(d=>d.stan==='koniec'&&d.wygrana===(d.od===p.kto?'autor':'adresat')).length,
      znajomi:znajomi.length,zaakceptowane:znajomi.filter(r=>r.do===p.kto).length,
      dawne:znajomi.filter(r=>r.kiedy<t-365*86400000).length,
      obserwowani:stan.relacje.filter(r=>r.typ==='obserwuj'&&r.od===p.kto).length}
    const h=historia(db,{org,konto:p.kto}),zmiany=m.zmiany
    const wynik=await h.ocenMigawke(m,t,fakty)
    const ids=new Set(wynik.lista.map(x=>x.id))
    const maksimum=aktywnosci(zmiany,t).reduce((m,z)=>isRunType(z.typ)?Math.max(m,z.metry):m,0)
    return {maksimum,historia:wynik.lista,spelnione:wynik.spelnione,wersja:m.wersja,katalog:definicje.filter(b=>!b.bez_reguly&&(!b.hidden||ids.has(b.id))),
      cele:postep(zmiany,t,stan.cele)}
  }
  let kolejka=Promise.resolve()
  const http=createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
    res.setHeader('X-Content-Type-Options','nosniff')
    try{
      const origin=adres(http)
      if('http://'+req.headers.host!==origin)odmowa(403)
      if(req.method==='GET'&&stemple.has(req.url)){
        const {b,tyl}=stemple.get(req.url)
        res.setHeader('Content-Type','image/svg+xml')
        return res.end(medal(b,'C',tyl))
      }
      if(req.method==='GET'&&pliki.has(req.url)){
        const plik=pliki.get(req.url)
        res.setHeader('Content-Type',mime[plik.split('.').at(-1)])
        return res.end(readFileSync(new URL(plik,import.meta.url)))
      }
      if(req.method!=='POST'||req.url!=='/api')odmowa(404)
      if(req.headers.origin!==origin||req.headers['content-type']!=='application/json')odmowa(403)
      let n=0
      const czesci=[]
      for await(const b of req){n+=b.length;if(n>8192)odmowa(413);czesci.push(b)}
      const q=JSON.parse(Buffer.concat(czesci).toString())
      polecenie(q)
      res.setHeader('Content-Type','application/json')
      if(q.typ==='wejdz'){
        if(!konta.includes(q.kto)||!kody.sprawdz(q.kto,q.kod))odmowa(401)
        const token=randomBytes(32).toString('hex')
        const dostep=uprawnienia(org,q.kto)
        if(!dostep?.prawa?.includes('spolecznosc'))odmowa(403)
        cofnij(q.kto)
        sesje.set(token,{token,kto:q.kto,org,rewizja:dostep.rewizja,kliki:[],do:zegar()+3600000})
        return res.end(JSON.stringify({token}))
      }
      const token=req.headers.authorization,p=sesje.get(token)
      if(!p)odmowa(401)
      sprawdzSesje(p)
      if(q.typ==='wyjdz'){sesje.delete(token);return res.end('{}')}
      if(q.typ==='akcje')return res.end(JSON.stringify(dziedzictwo()))
      if(q.typ==='logo'){
        const t=zegar()
        p.kliki=p.kliki.filter(x=>t-x<5000)
        p.kliki.push(t)
        if(p.kliki.length<7)return res.end('{}')
        p.kliki=[]
        const zapis=kolejka.then(()=>sport(p,true))
        kolejka=zapis.catch(()=>{})
        await zapis
        sprawdzSesje(p)
        return res.end('{"odkryto":true}')
      }
      if(q.typ==='sport'){
        const odczyt=kolejka.then(()=>sport(p))
        kolejka=odczyt.catch(()=>{})
        const dane=await odczyt
        sprawdzSesje(p)
        return res.end(JSON.stringify(dane))
      }
      res.end(JSON.stringify(skrot(tablica(p,q))))
    }catch(e){
      res.statusCode=e.kod??(e instanceof SyntaxError?400:500)
      res.end('{}')
    }
  })
  http.once('close',()=>db.close())
  return {http,wydaj:kody.wydaj,cofnij}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  wymagajNode()
  if(!process.argv.includes('--demo'))throw Error('Sesje laboratoryjne wymagają --demo')
  const {http,wydaj}=laboratorium(process.argv.slice(2).find(x=>x!=='--demo'),Date.now,{demo:process.argv.includes('--demo')})
  http.listen(8193,'127.0.0.1',()=>console.log(adres(http),'• wpisz demo, b2, b3, b4 lub solo'))
  const rl=createInterface({input:process.stdin})
  rl.on('line',k=>{if(konta.includes(k))console.log('Kod na dwie minuty',wydaj(k))})
  rl.once('close',()=>http.close())
}
