import {statSync as statPliku} from 'node:fs'
import {zapas,odczytOkna} from './dowody.mjs'
import {potwierdzSerwer} from './kontrola-wydania.mjs'
import {info,sprawdzBiezace} from './rejestr.mjs'
import archiwum from './archiwum-one.json' with {type:'json'}
export {archiwum}
import {lokalnyVosk} from './vosk-one.mjs'
import {finalizacja} from './finalizacja.mjs'
import {glosAlpha} from './glos-alpha.mjs'
import {konfiguracja} from './glos-pf.mjs'
import {spawn,execFile} from 'node:child_process'
import {createInterface} from 'node:readline'
import {basename,join} from 'node:path'
import {existsSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {promisify} from 'node:util'
import {setTimeout as wait} from 'node:timers/promises'

export const sha='a6ebcaa7bc4d451ff2f3b6e4f1a1883d41b1f4da'
export const worldSha='c00d8326e68544cc50f4811eabca2ad1615c21a9'
// Wspólne wydania One: bieżące i poprzednie, zamrożone do odbioru. Katalog i profil Chrome mają w nazwie początek SHA, więc każde ma własne
// studio, własnych ludzi i własne okno. Można je mieć otwarte naraz, a nowe nie dotyka danych poprzedniego.
import {createHash} from 'node:crypto'
const oryginal=process.env.BM_PF_ORIGINAL==='1'
export const personal=!oryginal&&process.env.BM_PF_DZIEN!=='1'
export const katalogProduktu=personal?folder(info?.sha):oryginal?'pf-'+archiwum.director.slice(0,8):'pf-dzien'
export const produktSha=personal?info?.sha??'':!oryginal?archiwum.dzien:archiwum.director
export function zgodnyPF(m,cel=produktSha){
  const k=m?.skladniki
  return m?.wydanie===cel&&m.czyste===true&&m.node===process.versions.node&&m.three==='0.180.0'&&k?.razem===42&&k.rozbieznosci===0&&[k.brak,k.zmienione].every(x=>Array.isArray(x)&&!x.length)
}
export const kandydatSha='4e89195bc96ae61a6f89d89837ddc7d1c3727181'
export const wspolneSha='ffaa4a8f127fcf67caa9add7e4b688ebece015dc'
export const poprzednieSha='53731dd56ee90b3c89309cd3be11bf143a3f4ece'
export const historyczneSha='11ab4418bb6c7429456e1543bd84a3d40f18633d'
export const wspolneFolder='wspolne-'+wspolneSha.slice(0,8)
export const poprzednieFolder='wspolne-'+poprzednieSha.slice(0,8)
export const rc3Sha='30755e3e196acd20b1cb3954a8e95dbf554c2ff0'
export const wyborSha='2792ae535ddd858514b2d6165668df8f2da09552'
export const tydzienSha='827e8972903b868a3112d0ba1c2743fa49c2d5d1'
export const atleta3Sha='f93149603160838ddf00e5c086bc0d44db98e6d4'
export const atleta2Sha='f25ef11e8588801380e1c3efa0e6d0565962db58'
export const atletaSha='3b90f72d9741fa2834be507c5e201a9394cc826c'
function kopia(folder){
  const repo=fileURLToPath(new URL('../.odbior/'+folder+'/',import.meta.url))
  return existsSync(join(repo,'.git'))?repo:fileURLToPath(new URL('../../../'+folder+'/',import.meta.url))
}
const katalog=kopia('rc2-a6ebcaa7')
// Oba wspólne wydania dla kontroli gotowości: gdzie leżą, jaki mają mieć numer i jak to sprawdzić.
export const wydanieOne=(ktore='wspolne')=>{const [numer,folder]=ktore==='archiwum'?[historyczneSha,'wspolne-11ab4418']:ktore==='poprzednie'?[poprzednieSha,poprzednieFolder]:[wspolneSha,wspolneFolder],dir=kopia(folder);return {dir,folder,sha:numer,sprawdz:()=>sprawdz(dir,numer)}}
import net from 'node:net'
import {DatabaseSync} from 'node:sqlite'
export const wolny=()=>new Promise(ok=>{const s=net.createServer();s.once('error',()=>ok(false));s.listen(8191,'127.0.0.1',()=>s.close(()=>ok(true)))})
export async function sprawdz(dir=katalog,oczekiwany=sha){
  if(oczekiwany===shaII&&!existsSync(join(dir,'assets/fonty/BebasNeue-Regular.ttf')))throw Error('Niepełny katalog zasobów One')
  if([wspolneSha,poprzednieSha].includes(oczekiwany)&&!existsSync(join(dir,'one/zywe/start.mjs')))
    throw Object.assign(Error('Brak plików wspólnego wydania'),{code:'NIEPELNE'})
  const git=async(...args)=>(await promisify(execFile)('git',args,{cwd:dir,windowsHide:true,timeout:20000})).stdout.trim()
  if(await git('rev-parse','HEAD')!==oczekiwany||await git('status','--porcelain','--untracked-files=all'))throw Error('Zmieniona kopia RC2')
}
export function przegladarka(profil,test,adres,oknoOne=false){
  const program=join(process.env.ProgramFiles,'Google/Chrome/Application/chrome.exe')
  const chrome=spawn(program,[...(test?['--headless=new','--window-size=1280,920']:[]),
    '--no-first-run','--disable-sync','--disable-background-networking','--disable-extensions',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--remote-debugging-pipe',
    '--user-data-dir='+profil,...(oknoOne?['--new-window',adres]:['--app='+adres])],{stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:test})
  const zapytania=new Map(),skrypty=new Map()
  let nr=0,buf='',sesja,dzwiek,klatka
  chrome.on('error',()=>{})
  chrome.stdio[3].on('error',()=>{})
  chrome.stdio[4].setEncoding('utf8').on('data',d=>{
    buf+=d
    let i
    while((i=buf.indexOf('\0'))>=0){
      const r=JSON.parse(buf.slice(0,i))
      buf=buf.slice(i+1)
      if(r.method==='Page.screencastFrame'&&r.sessionId===sesja)klatka?.(r.params)
      if(r.method==='Runtime.bindingCalled'&&r.sessionId===sesja)dzwiek?.(r.params)
      if(r.method==='Debugger.scriptParsed'&&r.sessionId===sesja)skrypty.set(r.params.url,r.params.scriptId)
      zapytania.get(r.id)?.(r)
    }
  })
  function cdp(method,params={},sessionId=sesja){
    return new Promise((ok,fail)=>{
      const id=++nr
      const koniec=setTimeout(()=>{zapytania.delete(id);fail(Error(method))},30000)
      zapytania.set(id,r=>{
        clearTimeout(koniec)
        zapytania.delete(id)
        r.error?fail(Error(method)):ok(r.result)
      })
      chrome.stdio[3].write(JSON.stringify({id,method,params,sessionId:sessionId??undefined})+'\0')
    })
  }
  async function js(expression){
    const r=await cdp('Runtime.evaluate',{expression,returnByValue:true})
    if(r.exceptionDetails)throw Error('Formularz RC2')
    return r.result.value
  }
  async function czekaj(fn){
    for(let i=0;i<100;i++){if(await fn())return;await wait(150)}
    throw Error('RC2 nie wyświetlił oczekiwanego ekranu')
  }
  async function wejdz(kod){
    await czekaj(async()=>{
      const strona=(await cdp('Target.getTargets')).targetInfos.find(t=>t.type==='page'&&t.url===adres)
      if(!strona)return false
      sesja=(await cdp('Target.attachToTarget',{targetId:strona.targetId,flatten:true})).sessionId
      return true
    })
    await czekaj(()=>js("!!document.querySelector('form.logowanie input[type=password]')"))
    // Kod z procesu laboratoryjnego trafia wyłącznie do jego własnego formularza.
    if(!await js(`(()=>{
      if(location.href!==${JSON.stringify(adres)})return false
      const f=document.querySelector('form.logowanie')
      f.elements.konto.value='demo'
      f.elements.konto.dispatchEvent(new Event('change'))
      if(f.elements.konto.value!=='demo')return false
      f.querySelector('input[type=password]').value='${kod}'
      f.requestSubmit()
      return true
    })()`))throw Error('Nieznane konto')
    await czekaj(()=>js("!document.querySelector('form.logowanie')&&!!document.querySelector('header select')&&!!document.querySelector('main h1,main h2')"))
  }
  // Wspólne wydanie zaczyna się od pytania „Kim dziś jesteś?”. Kodu i hasła nie ma: konta są zmyślone i działają tylko na tym komputerze.
  async function wejscie(czat=false){
    await czekaj(async()=>{
      const strona=(await cdp('Target.getTargets',{},null)).targetInfos.find(t=>t.type==='page'&&t.url.startsWith(czat==='mirror'?adres.split('#')[0]:adres))
      if(!strona)return false
      sesja=(await cdp('Target.attachToTarget',{targetId:strona.targetId,flatten:true},null)).sessionId
      return true
    })
    if(czat==='mirror')return czekaj(()=>js("!!document.querySelector('#tryb')?.textContent && !!document.querySelector('#kamera')"))
    await czekaj(()=>js(czat?"!!document.querySelector('.konta button')":"!!document.querySelector('.osoby article button')"))
  }
  async function osoba(nazwa,jako,pierwszyOdczyt=false){
    if(!await js(`(()=>{
      if(location.origin+'/'!==${JSON.stringify(adres)})return false
      const a=[...document.querySelectorAll('.osoby article')].find(a=>a.querySelector('h3').textContent===${JSON.stringify(nazwa)})
      const b=[...a?.querySelectorAll('button')??[]].find(b=>b.textContent===${JSON.stringify(jako)})
      b?.click()
      return !!b
    })()`))throw Error('Brak osoby próbnej')
    // Tylko pierwsze otwarcie syntetycznego konta, przed edycją. Odśwież raz widok, nigdy zapis.
    let ponowiono=false
    await czekaj(async()=>{
      if(pierwszyOdczyt&&!ponowiono&&await js(`(()=>{
        const m=document.querySelector('main')
        if(!m||m.inert||m.querySelector('input,textarea,form')||!m.innerText.includes('Sprawdź połączenie')||!document.body.innerText.includes('Dane się zmieniły'))return false
        const b=[...m.querySelectorAll('button')].find(x=>x.textContent.trim()==='Odśwież')
        if(!b)return false
        b.click()
        return true
      })()`)){ponowiono=true;return false}
      return js("!!document.querySelector('header select')&&!document.querySelector('header select').closest('[inert]')&&!!document.querySelector('main h1,main h2')&&!document.querySelector('main').inert")
    })
    return ponowiono
  }
  async function trasa(){
    const gotowy="!document.querySelector('nav').inert&&!document.querySelector('main').inert"
    await czekaj(()=>js(gotowy))
    if(!await js(`(()=>{
      const e=document.querySelector('header select')
      const profil=[...e.options].find(o=>o.textContent.endsWith('/ Zawodnik'))
      if(!profil)return false
      if(e.selectedIndex!==profil.index){
        e.selectedIndex=profil.index
        e.dispatchEvent(new Event('change'))
      }
      return true
    })()`))throw Error('Brak profilu zawodnika')
    await czekaj(()=>js(gotowy+"&&[...document.querySelectorAll('main button')].some(b=>b.textContent==='World')"))
    await js("[...document.querySelectorAll('main button')].find(b=>b.textContent==='World').click()")
    await czekaj(()=>js(gotowy+"&&!!document.querySelector('iframe[title=World][src]')"))
    await js("document.querySelector('iframe[title=World]').scrollIntoView({block:'center'})")
  }
  async function studio(cel,stare=false){
    const imie=stare?'Czesław':'Wiesław'
    const zawodnik=cel==='next'||cel==='lustro'
    const rola=zawodnik?'Zawodnik':'Właściciel'
    const gotowy="document.querySelector('nav:not([inert])')&&document.querySelector('main:not([inert])')&&!document.querySelector('header select')?.closest('[inert]')"
    await czekaj(()=>js('!!('+gotowy+')'))
    if(!await js(`(()=>{
      if(location.href!==${JSON.stringify(adres)})return false
      const e=document.querySelector('header select')
      const opcja=[...e.options].find(o=>o.textContent==='BiegaMy Studio / ${rola}')
      if(!opcja||opcja.disabled)return false
      e.selectedIndex=opcja.index
      e.dispatchEvent(new Event('change',{bubbles:true}))
      return true
    })()`))throw Error('Brak roli próbnej')
    const nazwa=zawodnik?imie+' Next':{recepcja:'Oprowadź gościa',podcast:'Podcast Studio',stanowiska:'Stanowiska'}[cel]
    const guzik=`[...document.querySelectorAll('main button,main a')].find(b=>b.textContent.trim()==='${nazwa}'&&!b.disabled)`
    await czekaj(()=>js(`!!(${gotowy}&&${guzik})`))
    await js(`(${guzik}).click()`)
    const wynik=zawodnik?'iframe[title="'+imie+' Next"][src]':cel==='stanowiska'?'h2[id^=studio-]:target':null
    if(wynik){
      await czekaj(()=>js(`!!document.querySelector('${wynik}')`))
      await js(`document.querySelector('${wynik}').scrollIntoView({block:'center'})`)
      if(zawodnik){
        // Sprawdź widoczny przycisk zamiast uznawać pustą ramkę za gotowy ekran.
        let ramka
        await czekaj(async()=>{
          ramka=(await cdp('Target.getTargets')).targetInfos.find(t=>t.type==='iframe'&&t.url===adres+'next.html')
          return !!ramka
        })
        const {sessionId:id}=await cdp('Target.attachToTarget',{targetId:ramka.targetId,flatten:true})
        try{
          const znajdz=async nazwa=>(await cdp('Accessibility.getFullAXTree',{},id)).nodes
            .find(n=>n.role.value==='button'&&n.name.value===nazwa)
          let b
          await czekaj(async()=>!!(b=await znajdz('Smart Mirror')))
          if(cel==='lustro'){
            const {object}=await cdp('DOM.resolveNode',{backendNodeId:b.backendDOMNodeId},id)
            const klik=await cdp('Runtime.callFunctionOn',{objectId:object.objectId,
              functionDeclaration:"function(){if(this.tagName!=='BUTTON'||this.textContent.trim()!=='Smart Mirror'||this.disabled)return false;this.click();return true}"},id)
            if(!klik.result.value)throw Error('Smart Mirror niedostępny')
            await czekaj(()=>znajdz('Uruchom bez kamery'))
          }
        }finally{await cdp('Target.detachFromTarget',{sessionId:id})}
      }
    }else await czekaj(()=>js(`document.querySelector('main').innerText.includes('${cel==='podcast'?'Otwórz okno OBS':'Rozpocznij pokaz'}')`))
  }
  return {chrome,klatka:fn=>{klatka=fn},naDzwiek:fn=>{dzwiek=fn},cdp,js,czekaj,skrypty,wejdz,wejscie,osoba,trasa,studio}
}
function folder(sha=''){return (sha===archiwum.pa?'pa-':'pa2-')+sha.slice(0,8)}
export const shaII=info?.kandydat??''
export const folderII=folder(shaII)
export const daneAlpha=druga=>{
  const sha=druga?shaII:produktSha
  return (sha===archiwum.pa?'Personal-':'PersonalII-')+sha.slice(0,8)
}
export function laboratorium(profil,test=false,atleta=false,world=false,cofnij=false,drugaAlpha=false,oknoApp=false,vosk=false,probaSerwera=null,nagranie=null){
  if(vosk&&!drugaAlpha)throw Error('Vosk tylko w próbie PA II')
  if(drugaAlpha&&(!personal||atleta!=='produkt'||cofnij))throw Error('Nieprawidłowy wariant Personal Alpha II')
  if(typeof world!=='boolean'||world&&atleta)throw Error('Wybierz jedno wydanie')
  if(![false,true,'atleta2','atleta3','tydzien','rc3','wybor','wspolne','poprzednie','archiwum','flagship','produkt','kandydat'].includes(atleta))throw Error('Nieznane wydanie')
  const alpha=!cofnij&&personal&&atleta==='produkt'
  const domAlpha=join(profil,'BiegaMy-Delivery',daneAlpha(drugaAlpha))
  const bazaPF=atleta==='produkt'&&!oryginal?join(profil,'BiegaMy-Delivery','DzienLab'):profil
  const rc3=atleta==='rc3',wybor=atleta==='wybor',wspolne=['wspolne','poprzednie','archiwum','flagship','produkt','kandydat'].includes(atleta)
  // Duże studio to to samo wydanie z inną obsadą: własna baza, własny profil Chrome i własna blokada, więc może stać otwarte obok żywego.
  const flagship=atleta==='flagship'
  const [shaOne,folderOne]=atleta==='produkt'?(drugaAlpha?[shaII,folderII]:cofnij?[archiwum.dzien,'pf-dzien']:[produktSha,katalogProduktu]):atleta==='kandydat'?[kandydatSha,'wspolne-'+kandydatSha.slice(0,8)]:atleta==='archiwum'?[historyczneSha,'wspolne-11ab4418']:flagship||atleta==='poprzednie'?[poprzednieSha,poprzednieFolder]:[wspolneSha,wspolneFolder]
  const tydzien=atleta==='tydzien'
  const trzecia=atleta==='atleta3'
  const druga=atleta==='atleta2'
  const dir=wspolne?kopia(folderOne):wybor?kopia('rc3-2792ae53'):rc3?kopia('rc3-oryginal'):tydzien?kopia('ra3-tydzien'):world?kopia('world2'):trzecia?kopia('real-athlete-iii'):druga?kopia('real-athlete-ii'):atleta?kopia('astra-rc2'):katalog
  let dziecko,okno,zegarek=false
  async function otworz(cel){
    if(cel!==undefined&&(!wspolne||flagship||!(atleta==='produkt'?['kasia']:['jezioro','silownia','rozmowa','next','lustro','recepcja','podcast','stanowiska']).includes(cel)))throw Error('Nieznany cel')
    if(alpha&&!okno){
      if(!shaOne||!existsSync(join(domAlpha,'rejestr.json')))throw Object.assign(Error('Brak przygotowanego wydania'),{code:'NIEPELNE'})
      sprawdzBiezace(JSON.parse(readFileSync(join(domAlpha,'rejestr.json'),'utf8')),drugaAlpha)
    }
    if(okno){await okno.cdp('Page.bringToFront');return okno}
    if(dziecko?.stdin.writableEnded)await zamkniete()
    if(dziecko)throw Error('Trwa uruchamianie lub zamykanie RC2')
    await sprawdz(dir,wspolne?shaOne:wybor?wyborSha:rc3?rc3Sha:tydzien?tydzienSha:world?worldSha:trzecia?atleta3Sha:druga?atleta2Sha:atleta?atletaSha:sha)
    if(atleta==='produkt'){
      const stan=JSON.parse(readFileSync(alpha?join(domAlpha,'studio','stan.json'):join(bazaPF,'BiegaMy','Product-First-Director-II','studio','stan.json'),'utf8'))
      if(stan.ulica?.identity!==true||stan.ulica.soul!==true||!stan.ulica.siec?.some(x=>x.id==='fabianka'))throw Error('Konfiguracja PF')
      const {stdout}=await promisify(execFile)(process.execPath,['one/convergence/manifest.mjs','--json'],{cwd:dir,windowsHide:true,timeout:45000,env:{...process.env,NODE_OPTIONS:'',NODE_PATH:''}})
      const m=JSON.parse(stdout)
      if(!zgodnyPF(m,shaOne))throw Error('Manifest Product First')
    }
    const klub=join(dir,'one/zywe-lokalne-flagship-odbior')
    const daneKlubu=flagship&&existsSync(join(klub,'stan.json'))?klub:undefined
    if(flagship&&!daneKlubu&&!existsSync(join(dir,'one/zywe-lokalne-flagship/stan.json')))throw Object.assign(Error('Trwa przygotowanie Flagship'),{code:'NIEPELNE'})
    const sciezka=join(dir,'one/convergence/centrum-'+(flagship?'flagship':'lokalne')+'.sqlite')
    const blokada=new DatabaseSync(sciezka)
    try{blokada.exec('BEGIN EXCLUSIVE')}catch{blokada.close();throw Error('Inne okno prowadzi RC2')}
    zegarek=atleta!=='produkt'&&atleta!=='kandydat'&&!flagship&&!wybor&&!rc3&&!tydzien&&!world&&!druga&&!trzecia&&await wolny()
    // Wspólne wydanie to żywe studio. Za pierwszym razem buduje swoją historię, a potem dogania dni, w których było wyłączone.
    const node=spawn(process.execPath,[...(alpha?['--import=./one/product-first/para.mjs','--import=./one/product-first/obsada.mjs','one/zywe/start.mjs','--director']:wspolne?[atleta==='produkt'?'one/product-first/director.mjs':'one/zywe/start.mjs',...(flagship?['--flagship']:[])]:['one/convergence/start.mjs','--demo']),...(zegarek?['--zegarek','--port-8191']:[])],{
      cwd:dir,windowsHide:true,stdio:['pipe','pipe','pipe'],env:{...process.env,BM_POSTAC:'',...(!test||atleta==='produkt'||atleta==='kandydat'||flagship||atleta==='poprzednie'?{BM_DIRECTOR_OPEN:'',BM_DIRECTOR_HOME:bazaPF,BM_ZYWE:atleta==='produkt'?join(bazaPF,'BiegaMy','Product-First-Director-II','studio'):daneKlubu}:{}),...(alpha?{BM_WIESLAW_WARSZTAT:shaOne!==archiwum.pa?'1':'',BM_ZYWE:join(domAlpha,'studio'),BM_ONE_ALPHA:join(domAlpha,'rejestr.json'),BM_ALPHA_PAKIETY:'',BM_DIRECTOR_OPEN:''}:{}),TZ:'Europe/Warsaw',NODE_OPTIONS:'',NODE_PATH:''}})
    dziecko=node
    node.stderr.resume()
    node.stdin.on('error',()=>{})
    node.once('close',()=>{dziecko=null;blokada.close()})
    try{
      const {adres,kod}=await new Promise((ok,fail)=>{
        const timer=setTimeout(()=>fail(Error('Limit startu')),wspolne?1200000:35000)
        const blad=()=>{clearTimeout(timer);fail(Error('Sprawdź port 8191 i składniki RC2'))}
        node.once('error',blad)
        node.once('close',blad)
        const rl=createInterface({input:node.stdout})
        let adres
        rl.on('line',l=>{
          const hit=l.match(/^(http:\/\/127\.0\.0\.1:\d+) • wspólna sesja/)
          if(hit&&!adres){
            adres=hit[1]+'/'
            if(wspolne){clearTimeout(timer);return ok({adres})}
            node.stdin.write('demo\n')
          }
          const m=l.match(/^Kod jednorazowy ([a-f0-9]{24})$/)
          if(adres&&m){clearTimeout(timer);ok({adres,kod:m[1]})}
        })
      })
      const kontrola=alpha?potwierdzSerwer({port:new URL(adres).port,sha:shaOne}):null
      if(test&&alpha&&probaSerwera){
        try{
          const m=await (await fetch(new URL('/alpha/release',adres),{redirect:'error',signal:AbortSignal.timeout(10000)})).json()
          sprawdzBiezace(m,drugaAlpha)
          await probaSerwera(kontrola)
        }finally{node.stdin.end()}
        return
      }
      const profilOne=alpha?folderOne+'-chrome':'pf-'+archiwum.director.slice(0,8)+'-chrome'
      const w=przegladarka(join(profil,'BiegaMy-Delivery',atleta==='produkt'?profilOne:wspolne?folderOne+(flagship?'-flagship':'')+'-chrome':wybor?'rc3-2792ae53-chrome':rc3?'rc3-30755e3e-chrome':tydzien?'ra3-tydzien-chrome':world?'world2-chrome':trzecia?'atleta3-chrome':druga?'atleta2-chrome':atleta?'atleta-chrome':'rc2-chrome'),test,adres,alpha&&!oknoApp)
      okno=w
      w.chrome.once('close',()=>{okno=null;node.stdin.end()})
      if(wspolne){
        await w.wejscie()
        if(alpha){
          const m=await (await fetch(new URL('/alpha/release',adres),{redirect:'error',signal:AbortSignal.timeout(10000)})).json()
          const meta=await w.js("({...document.querySelector('meta[name=one-alpha]')?.dataset})")
          sprawdzBiezace(m,drugaAlpha)
          if(m.sha!==shaOne||m.database?.migration!=='none'||m.database.read!=='director-iii'||m.database.write!==m.database.read||m.api!==1||m.channel!=='personal-alpha'||!m.approved||!/^[a-f0-9]{64}$/.test(m.build)||meta?.build!==m.build||meta.sha!==shaOne||Number(meta.api)!==m.api)throw Error('Manifest Alpha')
          const pref='/alpha/v/'+m.build
          await w.cdp('Debugger.enable')
          try{
            const key=new URL(pref+'/genesis.mjs',adres).href
            const id=[...w.skrypty].find(([url])=>url.split('?')[0]===key)?.[1]
            if(!id||createHash('sha256').update((await w.cdp('Debugger.getScriptSource',{scriptId:id})).scriptSource).digest('hex')!==m.files['/genesis.mjs'])throw Error('Zasoby logowania Alpha')
          }finally{await w.cdp('Debugger.disable')}
          w.alpha={m,pref}
          w.weryfikacja={kontrola,przygotowano:statPliku(join(domAlpha,'rejestr.json')).mtimeMs,klient:meta.sha,sha:shaOne,serwer:m.sha,build:m.build,api:m.api,version:m.version,czas:Date.now(),sw:await w.js("navigator.serviceWorker?.controller?.scriptURL===location.origin+'/one-sw.js'")}
        }else{
        const lokalny=readFileSync(join(dir,'one/convergence/centrum.mjs'))
        const plik=new URL('/genesis.mjs',adres)
        const r=await fetch(plik,{redirect:'error',signal:AbortSignal.timeout(10000)})
        if(!r.ok||!lokalny.equals(Buffer.from(await r.arrayBuffer())))throw Error('Inny serwer One')
        await w.cdp('Debugger.enable')
        const id=[...w.skrypty].find(([url])=>url.split('?')[0]===plik.href)?.[1]
        const zrodlo=id&&(await w.cdp('Debugger.getScriptSource',{scriptId:id})).scriptSource
        await w.cdp('Debugger.disable')
        if(!zrodlo||zrodlo!==lokalny.toString().replace(/^\uFEFF/,''))throw Error('Niezgodny klient One')
        w.weryfikacja={sha:shaOne,serwer:shaOne,modul:createHash('sha256').update(lokalny).digest('hex'),czas:Date.now(),sw:await w.js('!!navigator.serviceWorker?.controller')}
        }
        const tytul=(drugaAlpha?'BiegaMy · Personal Alpha '+w.alpha.m.version+' · dane syntetyczne · ':alpha?'BiegaMy · Personal Alpha · dane syntetyczne · ':atleta==='produkt'?'BiegaMy · Director II · dane syntetyczne · ':'BiegaMy One · ')+shaOne.slice(0,8)+' | '
        const tytuly='(()=>{const t='+JSON.stringify(tytul)+';const start=()=>{let obecny;const opis=()=>{const v=document.querySelector("main h1,main h2")?.textContent?.trim();const tekst=t+(document.querySelector("iframe[title=World]")?"World":document.querySelector(".cz-pisz")?"Wiesław":document.querySelector("header select")?.selectedOptions[0]?.textContent?.split(" / ").at(-1)??"Laboratorium");if(obecny!==tekst){obecny=tekst;document.title=tekst}};opis();new MutationObserver(opis).observe(document.body,{childList:true,subtree:true})};if(document.readyState==="loading")addEventListener("DOMContentLoaded",start,{once:true});else start()})()'
        await w.cdp('Page.addScriptToEvaluateOnNewDocument',{source:tytuly})
        await w.js(tytuly)
        await w.js('document.title='+JSON.stringify(tytul+'Wybór profilu'))
      }
      else await w.wejdz(kod)
      if(atleta==='produkt'){
        await w.cdp('Page.enable')
        const source=vosk?await lokalnyVosk(w,new URL(adres).origin):alpha&&shaOne!==archiwum.pa?finalizacja(new URL(adres).origin):alpha?glosAlpha(new URL(adres).origin):konfiguracja(new URL(adres).origin)
        await w.cdp('Page.addScriptToEvaluateOnNewDocument',{source})
        await w.js(source)
        if(test&&alpha&&nagranie)await nagranie(w)
        try{
          const ponowiono=await w.osoba(cel==='kasia'?'Kasia':'Filip',cel==='kasia'?'Wejdź':'Zawodnik',alpha)
          if(alpha)w.weryfikacja.ponowiono=ponowiono
        }catch(e){
          if(test&&nagranie)console.log('HTTP',await w.js('window.bledy'))
          if(await w.js("document.body.innerText.includes('Konflikt zmian')").catch(()=>false))throw Object.assign(Error('One zgłasza konflikt zmian po wyborze profilu. Zakończ próbę i sprawdź stan sesji.'),{code:'REJESTR'})
          throw e
        }
        if(alpha)await w.czekaj(()=>w.js("!!document.querySelector('.pf-view')&&!document.querySelector('main').inert&&document.documentElement.hasAttribute('data-identity')&&document.documentElement.hasAttribute('data-soul')"))
        else await w.czekaj(()=>w.js("(document.querySelector('.pf-nav [aria-current=page]')?.textContent.includes('Dzisiaj')||[...document.querySelectorAll('header button')].some(b=>b.textContent==='Układ dnia'))&&!document.querySelector('main').inert&&!!document.documentElement.dataset.director&&document.documentElement.hasAttribute('data-identity')&&document.documentElement.hasAttribute('data-soul')"))
        await w.cdp('Debugger.enable')
        try{
          if(alpha){
            const {pref,m}=w.alpha
            const voice=pref+'/mowa.mjs'
            const mod=await w.cdp('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:"import("+JSON.stringify(voice)+").then(v=>typeof v.zamontuj==='function'&&typeof v.stanProby==='function')"})
            if(!mod.result.value)throw Error('Brak wspólnej mowy')
            for(const path of ['/panel.mjs','/mowa.mjs','/wymowa.mjs','/pierwsze.mjs']){
              const url=new URL(pref+path,adres)
              const scriptId=[...w.skrypty].find(([u])=>u.split('?')[0]===url.href)?.[1]
              if(!scriptId)throw Error('Nie załadowano '+path)
              const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(10000)})
              const b=Buffer.from(await r.arrayBuffer())
              if(!r.ok||createHash('sha256').update(b).digest('hex')!==m.files[path]||(await w.cdp('Debugger.getScriptSource',{scriptId})).scriptSource!==b.toString().replace(/^\uFEFF/,''))throw Error('Błąd składnika '+path)
            }
            const sw=(await w.cdp('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:"navigator.serviceWorker.getRegistration().then(r=>[r?.active?.scriptURL===location.origin+'/one-sw.js',navigator.serviceWorker.controller?.scriptURL===location.origin+'/one-sw.js'])"})).result.value
            w.weryfikacja.zapas=(await w.cdp("Runtime.evaluate",{expression:"("+zapas.toString()+")()",awaitPromise:true,returnByValue:true})).result.value
            const lokalnyGlos=await w.js("!globalThis.BM_GLOS_LOKALNY")
            Object.assign(w.weryfikacja,{glos:lokalnyGlos,voice:shaOne,modul:m.files['/panel.mjs'],dzien:true,sw:!!sw?.[1],worker:!!sw?.[0]})
          }else{
          w.weryfikacja.dzien=await w.js("!!document.querySelector('main.pf')")
          for(const nazwa of w.weryfikacja.dzien?['panel.mjs','pierwsze.mjs']:['panel.mjs']){
          const plik=new URL('/'+nazwa,adres)
          const skrypt=[...w.skrypty].find(([url])=>url.split('?')[0]===plik.href)?.[1]
          const kod=readFileSync(join(dir,'one',nazwa))
          const r=await fetch(plik,{redirect:'error',signal:AbortSignal.timeout(10000)})
          if(!skrypt||!r.ok||!kod.equals(Buffer.from(await r.arrayBuffer()))||(await w.cdp('Debugger.getScriptSource',{scriptId:skrypt})).scriptSource!==kod.toString().replace(/^\uFEFF/,''))throw Error('Niezgodny układ dnia')
          }
          await w.js(source)
          w.weryfikacja.glos=await w.js("typeof globalThis.BM_GLOS_LOKALNY?.zamontuj==='function'")
          }
          // Chrome udostępnia głosy asynchronicznie. Nie próbujemy uruchamiać mikrofonu.
          // Chrome potrafi zwrócić downloadable mimo obecnego pakietu po restarcie.
          // Rejestruj ponownie tylko już zainstalowany pakiet w izolowanym profilu Director II.
          const katalogPL=join(profil,'BiegaMy-Delivery',profilOne)
          const zainstalowany=existsSync(join(katalogPL,'SODA'))&&existsSync(join(katalogPL,'SODALanguagePacks','pl-PL'))
          const audio=await w.cdp('Runtime.evaluate',{awaitPromise:true,userGesture:true,returnByValue:true,expression:`(async()=>{
            const S=window.SpeechRecognition||window.webkitSpeechRecognition
            const glosy=()=>window.speechSynthesis?.getVoices().filter(v=>v.localService&&/^pl(-PL)?$/i.test(v.lang))??[]
            for(let i=0;i<20&&!glosy().length;i++)await new Promise(r=>setTimeout(r,150))
            let pakiet='unavailable'
            if(S?.available&&'processLocally' in S.prototype)try{
              const pl={langs:['pl-PL'],processLocally:true}
              const sprawdz=()=>Promise.race([S.available(pl),new Promise(r=>setTimeout(()=>r('unknown'),2000))])
              pakiet=await sprawdz()
              if(${zainstalowany}&&pakiet==='downloadable'&&S.install&&location.origin===${JSON.stringify(new URL(adres).origin)}){
                await Promise.race([S.install(pl),new Promise(r=>setTimeout(r,5000))])
                pakiet=await sprawdz()
              }
            }catch{}
            return {pl:!!glosy().length,pakiet}
          })()`})
          if(vosk&&!await w.js("(window.SpeechRecognition||window.webkitSpeechRecognition)?.prototype.start.bmVosk===true"))throw Error("Brak Vosk w One")
          Object.assign(w.weryfikacja,audio.result.value,{vosk})
          if(!alpha)w.weryfikacja.voice=await w.js('globalThis.BM_GLOS_LOKALNY?.wersja')
          w.weryfikacja.port=new URL(adres).port
          if(alpha)w.weryfikacja.nawigacja=await w.js('performance.timeOrigin')
          w.weryfikacja.polityka=await w.js("document.featurePolicy?.allowsFeature('microphone')")
          w.weryfikacja.zgoda=(await w.cdp('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:"navigator.permissions.query({name:'microphone'}).then(p=>p.state).catch(()=>'unknown')"})).result.value
          if(!w.weryfikacja.glos||!alpha&&w.weryfikacja.voice!=='3970ef402273b609bfc28e0f3e7e16aab5786ff3')throw Error('Niezgodny adapter')
        }finally{await w.cdp('Debugger.disable')}
      }else if(cel==='jezioro'||cel==='silownia'){
        await w.osoba('Filip',cel==='jezioro'?'Zawodnik':'Właściciel')
        const etykieta=cel==='jezioro'?'World':'Studio OS'
        const znaleziono=await w.js("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.trim().split('\\n')[0]==="+JSON.stringify(etykieta)+");b?.click();return !!b})()")
        if(!znaleziono)throw Error('Brak wejścia '+etykieta)
        await w.czekaj(()=>w.js(cel==='jezioro'?"!!document.querySelector('iframe[title=World][src]')":"!document.querySelector('main').inert&&document.querySelector('main').innerText.includes('Stanowiska')"))
      }else if(cel==='rozmowa'){
        await w.osoba('Filip','Zawodnik')
        if(!await w.js("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Wiesław');b?.click();return !!b})()"))throw Error('Brak rozmowy')
        await w.czekaj(()=>w.js("!!document.querySelector('.cz-pisz input,.cz-pisz textarea')"))
      }else if(cel){
        await w.osoba('Filip','Trener')
        await w.studio(cel,atleta==='archiwum')
      }
      if(wspolne&&cel&&atleta!=='produkt')await w.js("document.title="+JSON.stringify('BiegaMy One · '+shaOne.slice(0,8)+' | '+({rozmowa:'Wiesław',silownia:'Studio OS',jezioro:'World'}[cel]??'Studio')))
      if(world)await w.trasa()
      return w
    }catch(e){
      if(okno)await okno.cdp('Browser.close',{},null).catch(()=>{})
      // Tylko uchwyt własnego, nieudanego startu. Najpierw daj serwerowi
      // czas na zamknięcie przez EOF. Nie szukaj procesów po nazwie ani porcie.
      node.stdin.end()
      if(node.exitCode===null&&node.signalCode===null&&node.pid){
        const limit=setTimeout(()=>{
          if(dziecko===node&&node.exitCode===null&&node.signalCode===null)node.kill()
        },5000)
        limit.unref()
        node.once('close',()=>clearTimeout(limit))
      }
      throw e
    }
  }
  async function zamkniete(){
    const proces=dziecko
    for(let i=0;proces&&proces===dziecko&&i<400;i++)await wait(100)
    if(proces&&proces===dziecko)throw Error('Serwer nadal zamyka sesję')
  }
  // Paczka z błędami serwera dla kogoś, kto naprawia. Robi ją samo wydanie, także przy otwartym oknie. Nie ma w niej danych osób.
  async function paczka(){
    await sprawdz(dir,shaOne)
    if(!wspolne||!existsSync(join(dir,'one/diagnostyka.mjs')))throw Object.assign(Error('To wydanie nie ma dziennika błędów'),{code:'BRAK_DZIENNIKA'})
    const {stdout}=await promisify(execFile)(process.execPath,['--no-warnings','one/zywe/start.mjs','--diagnostyka'],
      {cwd:dir,windowsHide:true,timeout:60000,env:{...process.env,TZ:'Europe/Warsaw',NODE_OPTIONS:'',NODE_PATH:''}})
    const plik=stdout.match(/^Paczka: (.+?)\r?$/m)?.[1]
    if(!plik)throw Error('Paczka nie powstała')
    const tresc=readFileSync(plik,'utf8'),{bledy}=JSON.parse(tresc)
    return {nazwa:basename(plik),tresc,rodzajow:bledy.length,razem:bledy.reduce((n,b)=>n+b.ile,0)}
  }
  async function zatrzymaj(){
    if(okno)await okno.cdp('Browser.close',{},null).catch(()=>{})
    await zamkniete()
  }
  async function glos(){
    if(!okno||atleta!=='produkt')return null
    try{
      const wynik=alpha?(await okno.cdp('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:"import("+JSON.stringify(okno.alpha.pref+'/mowa.mjs')+").then(m=>m.stanProby())"})).result.value:await okno.js('globalThis.BM_GLOS_LOKALNY?.stanProby?.()')
      if(!wynik||!Number.isFinite(wynik.czas))return null
      const pola='mikrofon zgoda sygnal pakiet start audio mowa fragment transkrypcja koniec zwolniono final klik pytanie odpowiedz wyswietlono wyborPL wymowa zleconoTTS synteza koniecTTS bladOne'.split(' ')
      const czasy=Object.fromEntries(pola.filter(k=>Number.isFinite(wynik[k])).map(k=>[k,wynik[k]]))
      const bledy='polityka limit brak utrata stt-not-allowed stt-no-speech stt-service-not-allowed stt-audio-capture stt-language-not-supported stt-network stt-aborted stt-inne tts-not-allowed tts-failed tts-network tts-timeout brak-wyniku wejscie-NotAllowedError wejscie-NotFoundError wejscie-NotReadableError wejscie-inne wejscie pakiet start'.split(' ')
      return {id:dziecko.pid+'-'+wynik.czas,czasy,blad:bledy.includes(wynik.blad)?wynik.blad:null}
    }catch{return null}
  }
  return {glos,odczytaj:()=>okno?odczytOkna(okno):null,wersja:()=>okno?.weryfikacja??null,otworz,zamkniete,paczka,zatrzymaj,zajete:()=>!!dziecko,zegarek:()=>zegarek,dziala:()=>!!okno&&!!dziecko}
}
