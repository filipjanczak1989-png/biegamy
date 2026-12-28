import {join,posix} from 'node:path'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {zatwierdzone,sprawdz,zgodne} from './kontrakt.mjs'
const hash=b=>createHash('sha256').update(b).digest('hex')
const czytaj=f=>readFileSync(new URL(f,import.meta.url),'utf8')
// Tylko lokalny kanał Director. Plik operatora wymienia się atomowo.
// Przełączamy gotowy komplet, bez restartu sesji. Zmiana API wymaga nowego serwera.
export function mobilne(plik,opcje){
  const czytajOpis=()=>zatwierdzone(JSON.parse(readFileSync(plik,'utf8')))
  let teraz=przygotuj(czytajOpis(),opcje)
  const starsze=[]
  return {
    strona:html=>teraz.strona(html),
    obsluz(req,res){
      if(req.method==='GET'&&['/alpha/release','/alpha/numer'].includes(req.url)){
        try{
          const m=czytajOpis()
          if(JSON.stringify(m)!==JSON.stringify(teraz.m)){
            if(m.sequence<=teraz.m.sequence||m.api!==teraz.m.api)throw Error('Niezgodny kanał')
            if(m.rollback&&m.sha&&!starsze.some(w=>w.m.sha===m.sha&&w.m.version===m.version))
              throw Error('Powrót poza historią operatora')
            const nowe=przygotuj(m,opcje)
            sprawdz(nowe.dane,teraz.dane)
            starsze.unshift(teraz)
            starsze.length=Math.min(2,starsze.length)
            teraz=nowe
          }
        }catch{
          res.writeHead(503,{'Cache-Control':'no-store'}).end()
          return true
        }
      }
      const wydanie=starsze.find(w=>req.url.startsWith(w.pref+'/'))??teraz
      return wydanie.obsluz(req,res)
    }
  }
}
function przygotuj(m,{pliki,skladnik,moduly,tresc,publicznie,app,katalog}){
  const raw=new Map()
  for(const [url,f] of pliki)if(/\.(css|mjs)$/.test(url))raw.set(url,tresc(f).toString())
  for(const f of ['share.mjs','signature4.css','one.css','pierwsze.css','sport.css','obszary.css','wejscie.css','motyw.mjs','/publiczne.css']){
    const url=f.startsWith('/')?f:'/design3/'+f
    raw.set(url,publicznie.plik(url).tresc.toString())
  }
  for(const f of ['/bez-internetu.mjs','/pwa.mjs','/pwa.css'])raw.set(f,app.plik(f).tresc.toString())
  for(const f of ['mobile.mjs','kontrakt.mjs','mobile.css','szkic.mjs','glos-telefon.mjs'])raw.set('/'+f,czytaj(f))
  raw.set('/katalog.js',katalog+'\nexport {BADGES as odznaki}\n')
  for(const [f,v] of raw)if(!v)throw Error('Brak pliku '+f)
  // Te trzy zasoby składa One po weryfikacji własnych sum. Przy pobraniu nadal
  // przechodzą przez ten sam moduł i jego politykę dostępu.
  for(const url of ['/postac/rysunek.css','/postac/rysunek.html','/postac/portret.mjs']){
    if(moduly.adres(url))continue
    skladnik({method:'GET',url,socket:{localPort:0},headers:{}},{
      setHeader(){},writeHead(){throw Error('Brak składnika '+url)},end(v){raw.set(url,v.toString())}
    })
  }
  for(const url of raw.keys())if(moduly.adres(url))raw.delete(url)
  // Wyłącznie lokalny katalog artefaktów operatora. Nigdy nie pobieramy kodu z URL.
  const pakiet=m.sha&&process.env.BM_ALPHA_PAKIETY?JSON.parse(readFileSync(join(process.env.BM_ALPHA_PAKIETY,m.sha+'-'+m.sequence+'.json'),'utf8')):null
  if(pakiet){
    const opis=zatwierdzone(pakiet.release)
    if(JSON.stringify(opis)!==JSON.stringify(m))throw Error('Obcy manifest')
    sprawdz(pakiet.release,pakiet.release)
    for(const f of Object.keys(pakiet.release.files))if(!raw.has(f))throw Error('Składnik poza listą')
    for(const f of raw.keys())if(!Object.hasOwn(pakiet.release.files,f)){
      if(!m.version.startsWith('1.0.')||!['/szkic.mjs','/glos-telefon.mjs'].includes(f))throw Error('Brak składnika')
      raw.delete(f)
    }
  }
  const build=pakiet?pakiet.release.build:hash(JSON.stringify([m,app.plik('/wydanie').tresc,czytaj('serwer.mjs'),[...raw]]))
  const pref='/alpha/v/'+build
  const files={},zasoby=new Map()
  for(const [f,v] of raw){
    // Nie modyfikuj literałów używanych do sprawdzania manifestu ani tekstów interfejsu.
    const wzor=f.endsWith('.css')?/((?:url\(\s*|@import\s+)["']?)(\/[\w./-]+\.css)(?=["')])/g:
      /((?:\bfrom\s*|\bimport\s*|\b(?:import|fetch)\s*\(\s*)["'\x60])((?:\.\.?\/|\/)[\w./-]+\.(?:mjs|js|css|html))(?=["'\x60])/g
    const kod=f.startsWith('/postac/')?v:pakiet?pakiet.contents[f]:v.replace(wzor,(all,q,url)=>{
      // ../js z modułu w korzeniu nie może uciec ponad /alpha/v/{build}/.
      const adres=posix.resolve(posix.dirname(f),url)
      return raw.has(adres)?q+pref+adres:all
    })
    files[f]=hash(kod)
    if(pakiet&&files[f]!==pakiet.release.files[f])throw Error('Niespójny pakiet')
    zasoby.set(pref+f,kod)
  }
  const dane=sprawdz({...m,files,build},{...m,build})
  const manifest=JSON.stringify({...JSON.parse(app.plik('/aplikacja.webmanifest').tresc),name:'BiegaMy',short_name:'BiegaMy',orientation:'any'})
  function strona(html){
    return html.toString().replace('initial-scale=1','initial-scale=1,viewport-fit=cover')
      .replace('<title>',`<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="BiegaMy">
<meta name="mobile-web-app-capable" content="yes">
<meta name="one-alpha" content="${m.version}" data-api="${m.api}" data-sequence="${m.sequence}" data-sha="${m.sha??''}" data-build="${build}">
<link rel="stylesheet" href="/mobile.css">
<script type="module" src="/mobile.mjs"></script>
<title>`).replace(/(src|href)="(\/[^"]+)"/g,(all,k,url)=>files[url]?
        k+'="'+pref+url+'" integrity="sha256-'+Buffer.from(files[url],'hex').toString('base64')+'"':all)
      .replace('<main></main>','<main><p role="status">Otwieram BiegaMy… Jeśli ekran nie znika, sprawdź sieć i <a href="/">spróbuj ponownie</a>.</p></main>')
  }
  function obsluz(req,res){
    const wyslij=(typ,b,kod=200,pamiec='no-store')=>{res.writeHead(kod,{'Content-Type':typ,'Cache-Control':pamiec}).end(b);return true}
    const u=req.url
    if(req.method==='POST'&&['/v1','/v1/foto'].includes(u)&&req.headers['x-one-api']!==undefined&&!zgodne(m,Number(req.headers['x-one-api'])))
      return wyslij('application/json','{}',426)
    if(req.method!=='GET')return false
    if(u==='/alpha/release')return wyslij('application/json',JSON.stringify(dane))
    if(u==='/alpha/numer')return wyslij('application/json',JSON.stringify({build,sequence:m.sequence}))
    if(u==='/aplikacja.webmanifest')return wyslij('application/manifest+json',manifest)
    if(u.startsWith('/alpha/v/')){
      if(zasoby.has(u)&&u.startsWith(pref+'/postac/')){req.url=u.slice(pref.length);return false}
      // Treść pod tym adresem nigdy się nie zmienia i nie zawiera danych osoby. Bez pamięci telefon pobierał półtorej setki plików przy każdym starcie.
      if(zasoby.has(u))return wyslij(u.endsWith('.css')?'text/css':'text/javascript',zasoby.get(u),200,'private, max-age=31536000, immutable')
      // Czcionki i obrazy z reguł względnych CSS wracają wyłącznie do jawnej listy.
      const f=u.slice(pref.length)
      if(u.startsWith(pref+'/')&&/\.(ttf|webp|png)$/.test(f)&&(pliki.has(f)||publicznie.plik(f)))req.url=f
      else return wyslij('text/plain','Wydanie niedostępne',410)
    }
    return false
  }
  return {strona,obsluz,pref,m,dane}
}
