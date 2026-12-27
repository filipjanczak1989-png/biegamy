// Strony publiczne BiegaMy: strona główna, podstrony i wybór drogi na start. Renderuje je serwer, bez skryptów, więc działają od razu i widzi je
// wyszukiwarka. Treść stoi w plikach one/tresci/*.json i to ją zmienia administrator (one/tresci/TRESCI.md). Katalog z treścią może leżeć
// poza wydaniem: plik niepoprawny nie trafia na stronę, zostaje ostatnia dobra wersja.
import {readFileSync,readdirSync,statSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'

const TU=fileURLToPath(new URL('./',import.meta.url)),WZORZEC=join(TU,'tresci')
export const STRONY=['start','o-biegamy','dla-zawodnikow','dla-trenerow','dla-klubow','trenerzy','wieslaw','world','miasto-dobra','aktualnosci','pomoc','kontakt','zacznij','powitanie']
const adresStrony=n=>'/'+(n==='start'?'witaj':n)
// Publiczna wizytówka trenera, klubu lub studia. To treść redakcyjna za zgodą tej osoby lub miejsca, a nie konto ani profil z aplikacji.
const RODZAJE={trener:'Trenerzy',klub:'Kluby',studio:'Studia'},NAZWA_PROFILU=/^[a-z0-9]+(-[a-z0-9]+)*$/
const MENU=['dla-zawodnikow','dla-trenerow','dla-klubow','miasto-dobra','o-biegamy','pomoc'],STOPKA=[['BiegaMy',['o-biegamy','trenerzy','aktualnosci','kontakt','pomoc']],['Dla kogo',['dla-zawodnikow','dla-trenerow','dla-klubow','powitanie']],['Świat BiegaMy',['miasto-dobra','wieslaw','world']]]
const OBRAZY={
  'filip-kasia':[750,1000,'media/filip-kasia.webp','media/filip-kasia-480.webp',480],
  'ekran-dzis':[640,1247],'ekran-plan':[640,1247],'ekran-forma':[640,1247],'ekran-zywienie':[640,1247],'ekran-trener':[1280,800],'ekran-forma-duzy':[1280,800],
  'miasto-ulica':[567,320,'../assets/miasto/ulica-zbudowana.webp'],'miasto-mapa':[776,1280,'../assets/miasto/tlo-mapy.webp']
}
const TYPY={
  karty:{tytul:1,wstep:0,karty:[{tytul:1,tekst:1,link:0,adres:0}]},
  kroki:{tytul:1,wstep:0,kroki:[{tytul:1,tekst:1}]},
  tekst:{tytul:1,akapity:['']},
  obraz:{tytul:1,akapity:[''],punkty:0,plik:1,alt:1,podpis:0},
  osoby:{tytul:1,osoby:[{imie:1,podpis:1,cytat:0,tekst:1}]},
  cytat:{tekst:1,podpis:1},
  pytania:{tytul:1,pytania:[{pytanie:1,odpowiedz:1}]},
  wpisy:{tytul:1,wpisy:[{data:1,tytul:1,tekst:1}],pusto:1},
  wybor:{tytul:1,wstep:0,id:0,opcje:[{tytul:1,tekst:1,adres:1}]},
  wezwanie:{tytul:1,tekst:1,akcje:[{tekst:1,adres:1}]},
  miary:{tytul:1,miary:[{wartosc:1,nazwa:1}]},
  profile:{tytul:1,pusto:1},
  miejsce:{co:1,wskazowka:0}
}
const e=t=>String(t).replace(/[&<>"]/g,z=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[z])
// Tyle wyróżnień, ile potrzebuje redakcja: **pogrubienie** i [link](/adres).
const t=x=>e(x).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\[([^\]]+)\]\(((?:https:\/\/|\/(?!\/))[^\s)"]*)\)/g,'<a href="$2">$1</a>')
const adresOk=a=>typeof a==='string'&&(/^\/(?!\/)[a-z0-9/#=-]*$/.test(a)||/^https:\/\/[^\s"<>]+$/.test(a)||/^mailto:[^\s"<>]+$/.test(a)||/^tel:\+?[0-9 ]+$/.test(a))
const napis=(x,max=1200)=>typeof x==='string'&&x.trim()!==''&&x.length<=max

// Sprawdza stronę i podaje pierwszy błąd zdaniem, które zrozumie osoba redagująca treść.
export function sprawdz(s,profil=false){
  const zle=x=>{throw Error(x)}
  if(!s||typeof s!=='object'||Array.isArray(s))zle('Plik nie jest obiektem.')
  for(const n of ['tytul','opis','naglowek','wstep'])if(!napis(s[n]))zle('Brakuje pola „'+n+'”.')
  if(s.opis.length>170)zle('„opis” ma więcej niż 170 znaków, a wyszukiwarka utnie resztę.')
  for(const k of Object.keys(s))if(!['menu','tytul','opis','nadtytul','naglowek','wstep','akcje','obraz','bloki',...(profil?['rodzaj']:[])].includes(k))zle('Nieznane pole „'+k+'”.')
  for(const a of s.akcje??[])if(!napis(a.tekst,60)||!adresOk(a.adres))zle('Przycisk potrzebuje tekstu i poprawnego adresu.')
  if(s.obraz&&(!Object.hasOwn(OBRAZY,s.obraz.plik)||!napis(s.obraz.alt)))zle('Obraz na górze potrzebuje znanego pliku i opisu „alt”.')
  if(profil&&!Object.hasOwn(RODZAJE,s.rodzaj))zle('„rodzaj” to trener, klub albo studio.')
  if(!Array.isArray(s.bloki))zle('Brakuje listy „bloki”.')
  s.bloki.forEach((b,i)=>{
    const wzor=TYPY[b?.blok],gdzie='Blok '+(i+1)+' ('+b?.blok+'): '
    if(!wzor)zle(gdzie+'nieznany typ.')
    for(const k of Object.keys(b))if(k!=='blok'&&!Object.hasOwn(wzor,k))zle(gdzie+'nieznane pole „'+k+'”.')
    for(const [k,w] of Object.entries(wzor)){
      if(!Array.isArray(w)){
        if(b[k]===undefined&&!w)continue
        if(k==='punkty'?!Array.isArray(b[k])||!b[k].every(x=>napis(x)):!napis(b[k]))zle(gdzie+'popraw pole „'+k+'”.')
        continue
      }
      if(!Array.isArray(b[k])||!b[k].length&&k!=='wpisy')zle(gdzie+'lista „'+k+'” jest pusta.')
      for(const x of b[k])for(const [n,trzeba] of w[0]===''?[['',1]]:Object.entries(w[0])){
        const v=n?x?.[n]:x
        if(v===undefined&&!trzeba)continue
        if(!napis(v)||n==='adres'&&!adresOk(v)||n==='data'&&!/^\d{4}-\d{2}-\d{2}$/.test(v))zle(gdzie+'popraw „'+(n||k)+'” na liście „'+k+'”.')
      }
    }
    if(b.id!==undefined&&!/^[a-z-]+$/.test(b.id))zle(gdzie+'„id” to małe litery bez spacji.')
    if(b.blok==='obraz'&&!Object.hasOwn(OBRAZY,b.plik))zle(gdzie+'nieznany plik „'+b.plik+'”.')
  })
  return s
}
const foto=(o,klasa='',pierwsze=false)=>{
  const [w,h,,maly,mw]=OBRAZY[o.plik]
  return `<figure class="${klasa}${o.plik.startsWith('ekran')?' ekran':''}"><img src="/media/${o.plik}.webp"${maly?` srcset="/media/${o.plik}-${mw}.webp ${mw}w, /media/${o.plik}.webp ${w}w" sizes="(max-width:800px) 92vw, 460px"`:''}${w?` width="${w}" height="${h}"`:''} alt="${e(o.alt)}" ${pierwsze?'fetchpriority="high"':'loading="lazy"'} decoding="async">${o.podpis?`<figcaption>${t(o.podpis)}</figcaption>`:''}</figure>`
}
const akcje=l=>l?.length?`<p class="akcje">${l.map((a,i)=>`<a class="guzik${i?'':' glowny'}" href="${e(a.adres)}">${e(a.tekst)}</a>`).join('')}</p>`:''
const naglowek=b=>`<h2>${t(b.tytul)}</h2>${b.wstep?`<p class="lid">${t(b.wstep)}</p>`:''}`
const dataPl=d=>new Date(d+'T12:00:00Z').toLocaleDateString('pl-PL',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})
const BLOKI={
  karty:b=>naglowek(b)+`<div class="siatka">${b.karty.map(k=>`<article><h3>${t(k.tytul)}</h3><p>${t(k.tekst)}</p>${k.adres?`<p><a href="${e(k.adres)}">${e(k.link??'Zobacz')}</a></p>`:''}</article>`).join('')}</div>`,
  kroki:b=>naglowek(b)+`<ol class="lista-krokow">${b.kroki.map(k=>`<li><h3>${t(k.tytul)}</h3><p>${t(k.tekst)}</p></li>`).join('')}</ol>`,
  tekst:b=>naglowek(b)+b.akapity.map(a=>`<p>${t(a)}</p>`).join(''),
  obraz:b=>`<div class="tresc">${naglowek(b)}${b.akapity.map(a=>`<p>${t(a)}</p>`).join('')}${b.punkty?`<ul>${b.punkty.map(p=>`<li>${t(p)}</li>`).join('')}</ul>`:''}</div>`+foto(b),
  osoby:b=>naglowek(b)+`<div class="siatka ludzie">${b.osoby.map(o=>`<article><h3>${t(o.imie)}</h3><p class="podpis">${t(o.podpis)}</p>${o.cytat?`<blockquote>${t(o.cytat)}</blockquote>`:''}<p>${t(o.tekst)}</p></article>`).join('')}</div>`,
  cytat:b=>`<blockquote><p>${t(b.tekst)}</p><footer>${t(b.podpis)}</footer></blockquote>`,
  pytania:b=>naglowek(b)+b.pytania.map(p=>`<details><summary>${t(p.pytanie)}</summary><p>${t(p.odpowiedz)}</p></details>`).join(''),
  wpisy:b=>naglowek(b)+(b.wpisy.length?[...b.wpisy].sort((x,y)=>x.data<y.data?1:-1).map(w=>`<article><p class="podpis"><time datetime="${w.data}">${dataPl(w.data)}</time></p><h3>${t(w.tytul)}</h3><p>${t(w.tekst)}</p></article>`).join(''):`<p class="lid">${t(b.pusto)}</p>`),
  wybor:b=>naglowek(b)+`<ul class="siatka opcje">${b.opcje.map(o=>`<li><a href="${e(o.adres)}"><b>${t(o.tytul)}</b><span>${t(o.tekst)}</span></a></li>`).join('')}</ul>`,
  wezwanie:b=>`<h2>${t(b.tytul)}</h2><p class="lid">${t(b.tekst)}</p>${akcje(b.akcje)}`,
  miary:b=>naglowek(b)+`<dl class="miary">${b.miary.map(m=>`<div><dt>${t(m.nazwa)}</dt><dd>${t(m.wartosc)}</dd></div>`).join('')}</dl>`,
  profile:(b,lista)=>Object.entries(RODZAJE).map(([r,nazwa])=>[nazwa,lista.filter(p=>p.rodzaj===r)]).filter(([,l])=>l.length).map(([nazwa,l])=>`<h2>${nazwa}</h2><ul class="siatka opcje">${l.map(p=>`<li><a href="/trenerzy/${p.id}"><b>${t(p.naglowek)}</b><span>${t(p.nadtytul??p.opis)}</span></a></li>`).join('')}</ul>`).join('')||naglowek(b)+`<p class="lid">${t(b.pusto)}</p>`,
  miejsce:b=>`<p><b>Miejsce na materiał</b></p><p>${t(b.co)}</p>${b.wskazowka?`<p class="podpis">${t(b.wskazowka)}</p>`:''}`
}
const ARKUSZ=/\.(css|mjs)$/
const TYP={mjs:'text/javascript;charset=utf-8',webp:'image/webp',png:'image/png',css:'text/css;charset=utf-8',ttf:'font/ttf',jpg:'image/jpeg',txt:'text/plain;charset=utf-8',xml:'application/xml;charset=utf-8'}

// podglad: pokazuje oznaczone miejsca na materiały. adres: publiczny adres serwisu, potrzebny do danych udostępniania. indeksuj: zgoda na wyszukiwarki.
// zasady: regulamin i polityka prywatności (convergence/dokumenty.mjs). Bez nich stopka ich nie obiecuje, bo odnośnik prowadziłby donikąd.
export function publiczne({podglad=true,adres='',indeksuj=false,katalog=WZORZEC,zasady=null}={}){
  if(adres&&!/^https:\/\/[a-z0-9.-]+$/.test(adres))throw Error('Adres serwisu to samo https:// i domena, bez ukośnika na końcu.')
  const pamiec=new Map(),pliki=new Map([['/publiczne.css','publiczne.css'],['/media/logo.webp','media/logo.webp'],['/media/ikona.png','../favicon-32.png'],['/media/udostepnianie.jpg','../og-image.jpg']])
  // Wyłącznie wskazane zasoby warstwy prezentacji. Brak odczytu dowolnych ścieżek.
  for(const f of ['share.mjs','signature4.css','one.css','pierwsze.css','sport.css','obszary.css','wejscie.css','motyw.mjs','media/stride.ttf','media/tor.webp','media/ruch.webp','media/day.webp','media/stol.webp','media/world.webp']){
    pliki.set('/design3/'+f,'design3/'+f)
  }
  for(const [n,[,,f,maly,mw]] of Object.entries(OBRAZY)){
    pliki.set('/media/'+n+'.webp',f??'media/'+n+'.webp')
    if(maly)pliki.set('/media/'+n+'-'+mw+'.webp',maly)
  }
  // Kto dopisze plik w profile, od razu ma stronę i miejsce na liście. Własny katalog profile zastępuje wzorcowy w całości, więc usunięcie pliku
  // naprawdę zdejmuje wizytówkę.
  function profile(){
    for(const k of new Set([katalog,WZORZEC]))try{return readdirSync(join(k,'profile')).filter(f=>f.endsWith('.json')&&NAZWA_PROFILU.test(f.slice(0,-5))).map(f=>f.slice(0,-5)).sort()}catch(b){if(b.code!=='ENOENT')throw b}
    return []
  }
  function wczytaj(n){
    const z=pamiec.get(n)
    for(const k of [katalog,...(z||katalog===WZORZEC?[]:[WZORZEC])])try{
      const p=join(k,n+'.json'),czas=statSync(p).mtimeMs
      if(z&&(z.czas===czas||z.zla===czas))return z.s
      try{
        const s=sprawdz(JSON.parse(readFileSync(p,'utf8')),n.startsWith('profile/'))
        pamiec.set(n,{czas,s})
        return s
      }catch(b){
        if(z)z.zla=czas
        else if(k===WZORZEC)throw Error('Strona '+n+': '+b.message)
        console.error('Treść strony '+n+' jest niepoprawna, zostaje poprzednia: '+b.message)
      }
    }catch(b){if(b.code!=='ENOENT')throw b}
    if(z)return z.s
    throw Error('Brakuje treści strony '+n)
  }
  const wizytowki=()=>profile().flatMap(id=>{try{return [{id,...wczytaj('profile/'+id)}]}catch(b){console.error(b.message);return []}})
  const nazwaMenu=n=>wczytaj(n).menu??wczytaj(n).tytul,link=(n,tu)=>`<a href="${adresStrony(n)}"${n===tu?' aria-current="page"':''}>${e(nazwaMenu(n))}</a>`
  function strona(n){
    const s=wczytaj(n),pelny=n==='start'?s.tytul:s.tytul+' · BiegaMy',profil=n.startsWith('profile/'),url=adres+(profil?'/trenerzy/'+n.slice(8):adresStrony(n)),widoczne=s.bloki.filter(b=>podglad||b.blok!=='miejsce')
    const pytania=s.bloki.filter(b=>b.blok==='pytania').flatMap(b=>b.pytania),czysty=x=>x.replace(/\*\*(.+?)\*\*/g,'$1').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1')
    const dane=[{'@context':'https://schema.org','@type':'WebPage',name:pelny,description:s.opis,inLanguage:'pl',...(adres?{url}:{}),isPartOf:{'@type':'WebSite',name:'BiegaMy',...(adres?{url:adres+'/witaj'}:{})}},
      ...(pytania.length?[{'@context':'https://schema.org','@type':'FAQPage',mainEntity:pytania.map(p=>({'@type':'Question',name:czysty(p.pytanie),acceptedAnswer:{'@type':'Answer',text:czysty(p.odpowiedz)}}))}]:[])]
    return `<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${e(pelny)}</title>
<meta name="description" content="${e(s.opis)}">
<meta name="theme-color" content="#07070a">
<meta name="robots" content="${indeksuj?'index,follow':'noindex,nofollow'}">
${adres?`<link rel="canonical" href="${url}">\n<meta property="og:url" content="${url}">\n<meta property="og:image" content="${adres}/media/udostepnianie.jpg">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n`:''}<meta property="og:type" content="website">
<meta property="og:site_name" content="BiegaMy">
<meta property="og:locale" content="pl_PL">
<meta property="og:title" content="${e(pelny)}">
<meta property="og:description" content="${e(s.opis)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/media/ikona.png">
<link rel="preload" href="/fonty/bebas-neue.ttf" as="font" type="font/ttf" crossorigin>
<link rel="stylesheet" href="/publiczne.css">
<link rel="stylesheet" href="/design3/one.css">
<script type="application/ld+json">${JSON.stringify(dane).replaceAll('<','\\u003c')}</script>
</head>
<body data-strona="${e(n)}">
<a class="przeskocz" href="#tresc">Przejdź do treści</a>
<header>
<a class="logo" href="/witaj"><img src="/media/logo.webp" width="360" height="107" alt="BiegaMy, strona główna"></a>
<nav class="szeroka" aria-label="Główna">${MENU.map(x=>link(x,n)).join('')}</nav>
<div class="wejscie"><a class="cicha" href="/genesis">Zaloguj się</a><a class="guzik glowny" href="/zacznij">Zacznij</a></div>
<label class="ds-motyw" title="Light Editorial"><input type="checkbox" id="ds-jasny" aria-label="Jasny motyw"><span aria-hidden="true"></span></label><details class="waska"><summary><span>Menu</span></summary><nav aria-label="Menu na telefonie">${[...new Set([...MENU,'wieslaw','world','aktualnosci','kontakt','powitanie'])].map(x=>link(x,n)).join('')}<a href="/genesis">Zaloguj się</a></nav></details>
</header>
<main id="tresc" tabindex="-1">
<section class="gora${s.obraz?' z-obrazem':''}"><div>${s.nadtytul?`<p class="nad">${t(s.nadtytul)}</p>`:''}<h1>${t(s.naglowek)}</h1><p class="lid">${t(s.wstep)}</p>${akcje(s.akcje)}</div>${s.obraz?foto(s.obraz,'',true):''}</section>
${widoczne.map(b=>`<section class="blok ${b.blok}"${b.id?` id="${e(b.id)}"`:''}>${BLOKI[b.blok](b,b.blok==='profile'?wizytowki():null)}</section>`).join('\n')}
</main>
<footer class="stopka"><div>${STOPKA.map(([nazwa,l])=>`<nav aria-label="${nazwa}"><b>${nazwa}</b>${l.map(x=>link(x,n)).join('')}</nav>`).join('')}
<nav aria-label="Zasady"><b>Zasady</b>${zasady?'<a href="/regulamin">Regulamin</a><a href="/prywatnosc">Polityka prywatności</a>':''}<a href="/ograniczenia">Co działa w Becie</a></nav></div>
<p>BiegaMy. Biegamy razem.</p></footer>
</body>
</html>
`
  }
  const adresy=new Map(STRONY.map(n=>[adresStrony(n),n]))
  // Zła treść w wydaniu ma zatrzymać start, a nie pierwszą osobę, która wejdzie na stronę.
  for(const n of STRONY)wczytaj(n)
  if(katalog===WZORZEC)for(const id of profile())wczytaj('profile/'+id)
  return {
    // Miejsca na materiały, których jeszcze nie ma. Przed otwarciem dla wszystkich lista powinna być pusta.
    miejsca:()=>[...STRONY,...wizytowki().map(p=>'profile/'+p.id)].flatMap(n=>wczytaj(n).bloki.filter(b=>b.blok==='miejsce').map(b=>n+': '+b.co)),
    plik(url){
      if(adresy.has(url))return {typ:'text/html;charset=utf-8',tresc:strona(adresy.get(url))}
      const zasada=zasady?.strona(url)
      if(zasada)return {typ:'text/html;charset=utf-8',tresc:zasada}
      const id=/^\/trenerzy\/([a-z0-9-]+)$/.exec(url)?.[1]
      if(id)return wizytowki().some(p=>p.id===id)?{typ:'text/html;charset=utf-8',tresc:strona('profile/'+id)}:null
      if(url==='/robots.txt')return {typ:TYP.txt,tresc:indeksuj?'User-agent: *\n'+STRONY.map(n=>'Allow: '+adresStrony(n)+'$').join('\n')+'\nAllow: /trenerzy/\nAllow: /media/\nAllow: /publiczne.css\nAllow: /fonty/\nDisallow: /\n'+(adres?'Sitemap: '+adres+'/sitemap.xml\n':''):'User-agent: *\nDisallow: /\n'}
      if(url==='/sitemap.xml'&&adres&&indeksuj)return {typ:TYP.xml,tresc:'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+[...STRONY.map(adresStrony),...wizytowki().map(p=>'/trenerzy/'+p.id)].map(a=>'<url><loc>'+adres+a+'</loc></url>').join('\n')+'\n</urlset>\n'}
      const f=pliki.get(url)
      // Obrazy i kroje pisma zostają w przeglądarce na dobę. Arkusz i skrypt zmieniają się z wydaniem, więc idą zawsze z serwera, jak ekrany One.
      return f?{typ:TYP[f.split('.').at(-1)],tresc:readFileSync(join(TU,f)),trwale:!ARKUSZ.test(f)}:null
    },
    // Do numeru wydania: arkusze i skrypty, które stąd idą do przeglądarki. Bez nich nowy wygląd nie zmieniałby numeru.
    arkusze:()=>[...pliki.values()].filter(f=>ARKUSZ.test(f)).sort().map(f=>readFileSync(join(TU,f)))
  }
}

// node one/publiczne.mjs [katalog] · sprawdza treści przed publikacją i wypisuje miejsca, które czekają na materiał.
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const katalog=process.argv[2]??WZORZEC
  let zle=0
  for(const f of readdirSync(katalog,{recursive:true}).filter(f=>f.endsWith('.json'))){
    try{
      const profil=/^profile[\\/]([^\\/]+)\.json$/.exec(f)?.[1]
      if(profil?!NAZWA_PROFILU.test(profil):!STRONY.includes(f.slice(0,-5)))throw Error('Nie ma takiej strony.')
      sprawdz(JSON.parse(readFileSync(join(katalog,f),'utf8')),!!profil)
    }catch(b){zle++;console.log('ŹLE  '+f+' · '+b.message)}
  }
  const m=zle?[]:publiczne({katalog}).miejsca()
  console.log(zle?'Stron do poprawy: '+zle:'Treści poprawne. Miejsca, które czekają na materiał: '+m.length)
  for(const x of m)console.log('  '+x)
  process.exitCode=zle?1:0
}
