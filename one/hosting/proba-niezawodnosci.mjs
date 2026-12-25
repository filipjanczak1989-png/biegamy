// Niezawodność w ruchu: prawdziwy proces serwera i prawdziwe pliki baz, a przy nich naraz dwoje trenerów, recepcja i sześcioro zawodników, część
// na dwóch urządzeniach. Serwer co chwilę ginie bez ostrzeżenia, czasem startuje od nowa zwyczajnie, a część połączeń urywa się tuż po wysłaniu.
// Każdy robi to, co robi człowiek: loguje się od nowa i wysyła to samo jeszcze raz. Na koniec rzecz potwierdzona ma być zapisana dokładnie raz,
// a niepotwierdzona najwyżej raz. Punkty i odznaki porównujemy z serwerem, który przeżył to samo w spokoju. Same dane zmyślone, tylko ten komputer.
//   node one/hosting/proba-niezawodnosci.mjs [--smierci-10] [--ziarno-7] [--raport plik.json]
import assert from 'node:assert/strict'
import {fork} from 'node:child_process'
import {createHash,randomBytes} from 'node:crypto'
import {once} from 'node:events'
import http from 'node:http'
import net from 'node:net'
import {existsSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {DatabaseSync} from 'node:sqlite'

const TU=fileURLToPath(import.meta.url),arg=n=>process.argv.find(a=>a.startsWith('--'+n+'-'))?.slice(n.length+3),czekaj=ms=>new Promise(r=>setTimeout(r,ms))
const dzien=(n,od=Date.now())=>new Date(od+n*86400000).toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
const {OSOBY,ORG,ulica:opisUlicy}=await import('../zywe/obsada.mjs')

if(process.argv.includes('--serwer')){
  const {otworz,kontaOsob}=await import('../zywe/serwer.mjs'),[katalog,port]=process.argv.slice(process.argv.indexOf('--serwer')+1)
  const L=await otworz(katalog,kontaOsob(katalog,OSOBY),{budowa:true,ulica:JSON.parse(readFileSync(join(katalog,'ulica.json'),'utf8')),port:Number(port)})
  process.on('message',async m=>{
    if(m.dowod)process.send({nr:m.nr,dowod:L.testowy.wystaw('sub-'+m.dowod,{waznosc:3600000})})
    if(m.bledy)process.send({nr:m.nr,bledy:L.bledy.stan()})
    if(m.koniec){await L.zamknij();process.exit(0)}
  })
  process.send({gotowy:true})
}else{
  const SMIERCI=Number(arg('smierci')??10),ZIARNO=arg('ziarno')??'7',dir=mkdtempSync(join(tmpdir(),'niezawodnosc-')),katalog=join(dir,'bazy'),START=Date.now()
  const pocz=createHash('sha256').update('niezawodnosc/'+ZIARNO).digest()
  // Własny przypadek: ta sama liczba w wierszu poleceń daje te same osoby, treści i przerwy.
  const los=(()=>{let n=0;return()=>createHash('sha256').update(pocz).update(String(n++)).digest().readUInt32BE(0)/2**32})(),wybierz=l=>l[Math.floor(los()*l.length)]
  const wolny=async()=>{const s=net.createServer().listen(0,'127.0.0.1');await once(s,'listening');const p=s.address().port;s.close();await once(s,'close');return p}
  const kroki=[],krok=(nazwa,o)=>{kroki.push({nazwa,...o});console.log('ok  '+nazwa+(o?' · '+Object.entries(o).map(([k,v])=>k+' '+v).join(', '):''))}

  // --- Serwer jako osobny proces, który można zabić.
  const serwer={p:null,port:await wolny(),nr:0,czekaja:new Map(),katalog}
  async function wlacz(s=serwer){
    const p=fork(TU,['--serwer',s.katalog,String(s.port)],{execArgv:['--no-warnings'],stdio:['ignore','ignore','pipe','ipc']})
    let bledy=''
    p.stderr.setEncoding('utf8').on('data',x=>{bledy=(bledy+x).slice(-3000)})
    s.koniec=once(p,'exit')
    p.on('message',m=>{s.czekaja.get(m.nr)?.(m);s.czekaja.delete(m.nr)})
    const w=await Promise.race([once(p,'message'),s.koniec.then(()=>null)])
    if(!w)throw Error('serwer nie wstał: '+bledy)
    s.p=p
  }
  const popros=(s,m)=>new Promise((ok,nie)=>{
    if(!s.p||!s.p.connected)return nie(Error('serwer leży'))
    const nr=++s.nr
    s.czekaja.set(nr,ok)
    s.p.send({...m,nr},e=>e&&nie(e))
    setTimeout(()=>nie(Error('serwer milczy')),4000).unref()
  })
  async function zabij(s=serwer){const p=s.p;s.p=null;p.kill('SIGKILL');await s.koniec}
  async function zatrzymaj(s=serwer){const p=s.p;s.p=null;p.send({koniec:true});await s.koniec}

  // --- Jedno żądanie. urwij: połączenie znika po tylu milisekundach od wysłania, więc serwer mógł zdążyć, a człowiek o tym nie wie.
  let urwane=0
  const zapytaj=(s,typ,q,sesja,rewizja,urwij=null)=>new Promise((ok,nie)=>{
    const tresc=JSON.stringify({typ,q,sesja,rewizja}),origin='http://127.0.0.1:'+s.port
    const r=http.request({host:'127.0.0.1',port:s.port,path:'/v1',method:'POST',agent:false,headers:{origin,'content-type':'application/json','content-length':Buffer.byteLength(tresc)}},o=>{
      let t='';o.setEncoding('utf8').on('data',x=>{t+=x}).on('end',()=>{if(!o.complete)return nie(Error('urwana odpowiedź'));let j=null;try{j=JSON.parse(t||'null')}catch{};ok({s:o.statusCode,j})}).on('error',nie)
    })
    r.setTimeout(15000,()=>r.destroy(Error('za długo')))
    r.on('error',nie)
    r.end(tresc,()=>{if(urwij!==null)setTimeout(()=>{urwane++;r.destroy(Error('urwane połączenie'))},urwij)})
  })
  // Jedno urządzenie jednej osoby: własna sesja, własne logowanie po każdej przerwie.
  let logowan=0,ponowien=0
  function urzadzenie(konto,rola,s=serwer){
    let sesja=null
    async function wejdz(){
      const {dowod}=await popros(s,{dowod:konto}),w=await zapytaj(s,'wejscie',{typ:'zaloguj',dostawca:'test',dowod})
      if(w.s!==200)throw Error('logowanie '+w.s)
      logowan++
      const r=await zapytaj(s,'wejscie',{typ:'wejdz',org:ORG,rola,zeton:w.j.zeton})
      if(r.s!==200)throw Error('rola '+r.s)
      sesja={id:r.j.sesja,rewizja:(await zapytaj(s,'kontekst',{},r.j.sesja)).j.rewizja}
    }
    // tresc: funkcja, bo przy każdym ponowieniu ekran czyta aktualną wersję, a treść zostaje ta sama. gdyOdmowa(s): co odmowa znaczy dla tej rzeczy.
    async function wyslij(typ,tresc,{gdyOdmowa=null,szansa=0}={}){
      for(let i=0;i<400;i++){
        try{
          if(!sesja)await wejdz()
          const q=typeof tresc==='function'?await tresc():tresc,r=await zapytaj(s,typ,q,sesja.id,sesja.rewizja,i<3&&los()<szansa?Math.floor(los()*14):null)
          if(r.s===200)return r.j
          if(r.s===401){sesja=null;continue}
          if(gdyOdmowa){const w=await gdyOdmowa(r.s,i>0);if(w!==undefined)return w}
          if(r.s===409){ponowien++;await czekaj(5+los()*20);continue}
          // Limit wpisów i wiadomości: serwer mówi „dość na dziś” i niczego nie zapisuje.
          if(r.s===429)return {odmowa:429}
          if(r.s>=500){await czekaj(60);continue}
          throw Object.assign(Error(konto+' '+typ+' '+JSON.stringify(q).slice(0,160)+' → '+r.s+' '+JSON.stringify(r.j)),{ostateczne:true})
        }catch(e){
          if(e.ostateczne)throw e
          // Serwer leży albo połączenie padło. Człowiek próbuje za chwilę.
          ponowien++
          if(/serwer|ECONN|socket|hang|logowanie|rola/.test(e.message))sesja=/urwane|urwana/.test(e.message)?sesja:null
          await czekaj(40+los()*80)
        }
      }
      throw Error('nie udało się po 400 próbach: '+konto+' '+typ)
    }
    return {konto,rola,wyslij,czytaj:(typ,q={})=>wyslij(typ,q)}
  }

  // --- Kartka: co zostało potwierdzone. Klucz rzeczy jest w jej treści, więc da się ją znaleźć w bazie bez pytania serwera.
  const kartka={biegi:new Map(),inne:new Map(),plany:new Map(),wiadomosci:new Map(),wpisy:new Map(),world:new Map(),konsultacje:new Map(),stanowiska:new Map(),zajecia:new Set(),niepewne:new Set()}
  let znak=0
  const nowyZnak=p=>p+String(++znak).padStart(4,'0')+'z',klucz=()=>createHash('sha256').update(pocz).update('k'+(++znak)).digest('hex').slice(0,32)
  const ZAWODNICY=['ania','bartek','hania','marta','zosia','olek'],TRENER={zosia:'lena',olek:'lena'},trenerOsoby=id=>TRENER[id]??'filip',okienka=Object.fromEntries(ZAWODNICY.map(k=>[k,0]))
  const bieg=u=>{
    // Każdy bieg osoby ma własną porę dnia, więc dwa urządzenia nigdy nie mówią o tym samym treningu.
    const nr=okienka[u.konto]++,utc=Date.parse(dzien(-1-Math.floor(nr/2),START)+'T'+(nr%2?'16':'06')+':00:00Z'),metry=5000+(++znak),czas=Math.round(metry*.33)
    return {typ:'zapiszReczny',tresc:async()=>({utc,metry,czas,wersja:(await u.czytaj('porownaj')).wersja,potwierdzam:true}),zapisz:()=>kartka.biegi.set(u.konto+'/'+utc,{konto:u.konto,utc,metry,czas})}
  }
  // Odmowa przy pierwszej próbie to brak miejsca albo zapis z drugiego urządzenia. Po urwanym połączeniu może też znaczyć „już masz miejsce”.
  const zapisNaZajecia=(z,konto)=>({gdyOdmowa:(s,ponownie)=>[403,409,429].includes(s)?{pelne:true,ponownie}:undefined,
    zapisz:w=>{if(!w.pelne)kartka.zajecia.add(z.id+'/'+konto);else if(w.ponownie)kartka.niepewne.add(z.id+'/'+konto)}})
  const CZYNNOSCI={
    bieg,
    inne:u=>{const id=klucz(),minuty=20+Math.floor(los()*50);return {typ:'zapiszAktywnosc',tresc:{id,wersja:0,rodzaj:'Trening siłowy',dzien:dzien(-Math.floor(los()*20),START),minuty,metry:null},zapisz:()=>kartka.inne.set(id,u.konto)}},
    wiadomosc:u=>{const tekst=nowyZnak('wiad')+' Jak poszło?',k=klucz();return {typ:'wiadomosc',tresc:{klucz:k,tekst},zapisz:()=>kartka.wiadomosci.set(tekst.split(' ')[0],u.konto)}},
    wpis:u=>{const t=nowyZnak('post')+' Dobry bieg.',k=klucz();return {typ:'heritage',tresc:{typ:'post',tresc:t,widok:'publiczny',klucz:k},zapisz:()=>kartka.wpisy.set(t.split(' ')[0],u.konto)}},
    world:u=>{
      u.kanal??=klucz();u.nr=(u.nr??0)+1
      const q={kanal:u.kanal,nr:u.nr,punkty:100+Math.floor(los()*900),metry:100+Math.floor(los()*700),zrodlo:'gra'}
      return {typ:'wynikGry',tresc:q,zapisz:()=>kartka.world.set(q.kanal+'/'+q.nr,{konto:u.konto,metry:q.metry})}
    },
    zajecia:u=>{
      const z=wybierz(terminy)
      return {typ:'zapiszMnie',tresc:{zajecia:z.id,cykl:0},...zapisNaZajecia(z,u.konto)}
    },
    stanowisko:u=>{
      const k=klucz(),st=wybierz(stanowiska),od=wybierz(['08:00','09:00','10:00','11:00','12:00','13:00']),d=dzien(1+Math.floor(los()*3),START)
      return {typ:'studioOs',tresc:{typ:'zarezerwujStanowisko',klucz:k,stanowisko:st,dzien:d,od,minuty:60},gdyOdmowa:s=>s===409||s===403||s===429?{zajete:true}:undefined,zapisz:w=>{if(!w.zajete)kartka.stanowiska.set(k,{konto:u.konto,st,d,od})}}
    },
    plan:u=>{
      const cel=wybierz(ZAWODNICY.filter(id=>trenerOsoby(id)===u.konto)),opis=nowyZnak('plan'),n=1+Math.floor(los()*12),metry=1000*(4+Math.floor(los()*14))
      // Plan nie ma klucza powtórki. Po urwanym połączeniu ekran wczytuje tydzień od nowa i trener widzi, że trening już stoi.
      const jest=async()=>(await u.czytaj('tydzienPlanu',{cel,od:dzien(n,START)})).jednostki.some(j=>j.opis===opis)
      let proba=0
      return {typ:'zlecBieg',tresc:async()=>{
        if(proba++&&await jest())throw Object.assign(Error('już zapisane'),{ostateczne:true,jest:true})
        return {cel,id:null,data:dzien(n,START),typ:'Spokojny bieg',metry,opis,wersja:(await u.czytaj('tydzienPlanu',{cel})).wersje.trener}
      },zapisz:()=>kartka.plany.set(opis,{cel,metry})}
    },
    konsultacja:u=>{
      const id=klucz(),zawodnik=wybierz(ZAWODNICY.filter(k=>trenerOsoby(k)===u.konto))
      return {typ:'umowKonsultacje',tresc:{id,wersja:0,zawodnik,dzien:dzien(2+Math.floor(los()*20),START),od:60*(8+Math.floor(los()*10)),minuty:30,forma:'telefon'},zapisz:()=>kartka.konsultacje.set(id,{trener:u.konto,zawodnik})}
    },
    recepcja:u=>{
      const z=wybierz(terminy),konto=wybierz([...ZAWODNICY,'ela','piotr'])
      return {typ:'studioOs',tresc:{typ:'rezerwujDla',zajecia:z.id,konto,cykl:0},...zapisNaZajecia(z,konto)}
    }
  }
  let terminy=[],stanowiska=[],zrobione=0,odmow=0
  // Człowiek robi rzeczy po kolei, z chwilą namysłu. Kończy, gdy zrobi swoje i minie ostatnia awaria.
  async function pracuj(u,ile,co,{namysl=0,dalej=()=>false}={}){
    for(let i=0;i<ile||dalej();i++){
      if(namysl)await czekaj(namysl*(.5+los()))
      const c=CZYNNOSCI[wybierz(co)](u)
      try{
        const w=await u.wyslij(c.typ,c.tresc,{gdyOdmowa:c.gdyOdmowa,szansa:.22})
        if(w?.odmowa)odmow++;else c.zapisz(w)
      }catch(e){if(!e.jest)throw e;c.zapisz({})}
      zrobione++
    }
  }

  // --- Ludzie, zgody, studio i karnety, zanim zacznie się ruch. Ten sam początek dostaje serwer spokojny.
  async function przygotuj(kat){
    const {otworz,kontaOsob}=await import('../zywe/serwer.mjs'),{zycie}=await import('../zywe/zycie.mjs'),{SYSTEM}=await import('../genesis/genesis.mjs')
    const konta=kontaOsob(kat,OSOBY),ulica=opisUlicy(dzien(-40,START),dzien(30,START))
    writeFileSync(join(kat,'ulica.json'),JSON.stringify(ulica))
    const L=await otworz(kat,konta,{budowa:true,ulica})
    try{
      const z=zycie({adres:L.adres,wystaw:id=>L.testowy.wystaw('sub-'+id,{waznosc:3600000}),g:L.g,SYSTEM,konta,ulica,ustaw(){}})
      await z.otworzStudio(dzien(0,START))
      // Zosia i Olek przechodzą pod opiekę Leny, więc dwoje trenerów pracuje w tym studiu naraz.
      for(const zawodnik of Object.keys(TRENER)){
        L.g.zmienTrenera('filip',{org:ORG,zawodnik,z:'filip',na:'lena'})
        L.g.udzielZgody(zawodnik,{org:ORG,odbiorca:'lena',zakresy:['plan','treningi','odczucia'],tekst:'one-zgoda-trener-v2'})
      }
      if(z.odmowy.size)throw Error('przygotowanie: '+[...z.odmowy.keys()].join(', '))
    }finally{await L.zamknij()}
  }
  const karnety=async(rita,wlasciciel)=>{
    const produkt=(await rita.czytaj('studioOs',{typ:'oferta'})).find(p=>p.nazwa==='Kwartał bez limitu').id
    for(const konto of [...ZAWODNICY,'ela','piotr'])await rita.wyslij('studioOs',{typ:'wydajKarnet',klucz:createHash('sha256').update('karnet'+konto).digest('hex').slice(0,32),konto,produkt})
    // Jedne zajęcia mają dwa miejsca i ośmioro chętnych: tu najłatwiej o miejsce wydane dwa razy.
    await wlasciciel.wyslij('studioOs',{typ:'zaplanuj',miejsce:'a',rodzaj:'grupowe',minuty:45,od:dzien(2,START),tygodnie:1,nazwa:'Dwa miejsca',godzina:'07:00',limit:2})
    terminy=(await rita.czytaj('studioOs',{typ:'kalendarz',od:dzien(1,START),do:dzien(9,START)})).filter(z=>!z.odwolany)
    stanowiska=(await rita.czytaj('studioOs',{typ:'obiekt'})).stanowiska.filter(s=>s.rodzaj!=='lustro').map(s=>s.id)
  }

  // --- Odczyt końcowy przez polecenia produktu i wprost z plików.
  const zBazy=(kat,n,fn)=>{const db=new DatabaseSync(join(kat,n+'.sqlite'),{readOnly:true});try{db.exec('PRAGMA busy_timeout=5000');return fn(db)}finally{db.close()}}
  async function stan(s){
    const w={}
    for(const konto of ZAWODNICY){
      const u=urzadzenie(konto,'zawodnik',s),t=urzadzenie(trenerOsoby(konto),'trener',s),m=await u.czytaj('porownaj'),sp=await u.czytaj('heritage',{typ:'sport'}),r=await u.czytaj('statystykiStartow')
      const okres={od:dzien(-90,START),do:dzien(0,START)},moj=await u.czytaj('raportTreningow',okres),jego=await t.czytaj('raportTreningow',{cel:konto,...okres})
      w[konto]={biegi:m.raport.liczba,metry:m.raport.metry,spolecznosc:sp.biegi.reduce((n,b)=>n+b.metry,0),xp:sp.sezon.xp,poziom:sp.sezon.poziom,odznaki:sp.historia.filter(h=>h.stan==='ważna').map(h=>h.id).sort(),
        raport:[moj.grupy.bieg.ile,moj.grupy.bieg.metry,moj.grupy.sila.ile],uTrenera:[jego.grupy.bieg.ile,jego.grupy.bieg.metry,jego.grupy.sila.ile],rok:r.bieganie?.teraz?.metry??0,
        world:(await u.czytaj('historiaGry')).length,plan:(await u.czytaj('mojKalendarz',{od:dzien(3,START)})).wpisy.filter(x=>x.co==='trening').length}
    }
    return w
  }
  const spojneBazy=kat=>{for(const n of ['genesis','klub','proba','serie','heritage'])if(existsSync(join(kat,n+'.sqlite')))assert.equal(zBazy(kat,n,db=>db.prepare('PRAGMA integrity_check').get().integrity_check),'ok',n)}

  const raport={ziarno:ZIARNO,smierci:0,starty:0}
  try{
    await przygotuj(katalog)
    await wlacz()
    const filip=urzadzenie('filip','trener'),filip2=urzadzenie('filip','trener'),lena=urzadzenie('lena','trener'),rita=urzadzenie('rita','pracownik'),wlasciciel=urzadzenie('filip','wlasciciel')
    await karnety(rita,wlasciciel)
    krok('studio gotowe',{zajęć:terminy.length,stanowisk:stanowiska.length})

    // 1. Ruch, w którym serwer ginie i wstaje.
    const zawodnik=['bieg','bieg','bieg','inne','wiadomosc','wpis','world','zajecia','stanowisko'],trener=['plan','plan','plan','konsultacja']
    const osoby=[...ZAWODNICY,'ania','bartek','zosia'].map(k=>urzadzenie(k,'zawodnik'))
    // Na tablicy pisze ten, kto ma w dzienniku choć jeden bieg.
    for(const u of osoby.slice(0,ZAWODNICY.length))await pracuj(u,1,['bieg'])
    let koniec=false
    const trwa={dalej:()=>raport.smierci<SMIERCI},praca=Promise.all([pracuj(filip,10,trener,{namysl:260,...trwa}),pracuj(filip2,10,trener,{namysl:260,...trwa}),pracuj(lena,10,trener,{namysl:200,...trwa}),
      pracuj(rita,20,['recepcja'],{namysl:120,...trwa}),...osoby.map(u=>pracuj(u,20,zawodnik,{namysl:110,...trwa}))])
    void praca.finally(()=>{koniec=true}).catch(()=>{})
    while(!koniec&&raport.smierci<SMIERCI){
      await czekaj(250+los()*700)
      if(koniec)break
      if(raport.smierci%5===4){await zatrzymaj();raport.starty++}else await zabij()
      raport.smierci++
      await czekaj(los()*250)
      await wlacz()
      spojneBazy(katalog)
    }
    await praca
    assert.equal(raport.smierci,SMIERCI)
    Object.assign(raport,{czynnosci:zrobione,odmow,urwane,logowan,ponowien})
    krok('ruch z awariami',{czynności:zrobione,'odmów limitu':odmow,'nagłych końców':raport.smierci-raport.starty,'zwykłych restartów':raport.starty,'urwanych połączeń':urwane,logowań:logowan,ponowień:ponowien})

    // 2. Każda potwierdzona rzecz dokładnie raz, prosto z plików.
    spojneBazy(katalog)
    const raz=(nazwa,ma,jest)=>{
      const licz=new Map()
      for(const x of jest)licz.set(x,(licz.get(x)??0)+1)
      const dwa=[...licz].filter(([,n])=>n>1).map(([x])=>x),brak=[...ma].filter(x=>!licz.has(x)),obce=[...licz.keys()].filter(x=>!ma.has(x))
      assert.deepEqual({dwa,brak,obce},{dwa:[],brak:[],obce:[]},nazwa)
      return licz.size
    }
    // Znak rzeczy szukany we wszystkich tabelach pliku: drugi wiersz z tym samym znakiem to rzecz zapisana dwa razy.
    const slady=(n,wzor)=>zBazy(katalog,n,db=>db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().flatMap(({name})=>db.prepare('SELECT * FROM "'+name+'"').all().map(w=>wzor.exec(JSON.stringify(Object.values(w).filter(v=>typeof v==='string')))?.[0]).filter(Boolean)))
    const biegi=zBazy(katalog,'klub',db=>db.prepare('SELECT konto,zapis FROM przyjete_importy').all()).map(w=>[w.konto,JSON.parse(w.zapis)]).filter(([k])=>ZAWODNICY.includes(k))
    const ile={
      biegi:raz('biegi',new Set(kartka.biegi.keys()),biegi.map(([k,z])=>k+'/'+z.utc)),
      sila:raz('inne treningi',new Set(kartka.inne.keys()),zBazy(katalog,'klub',db=>db.prepare('SELECT id FROM aktywnosci').all().map(w=>w.id))),
      wiadomosci:raz('wiadomości',new Set(kartka.wiadomosci.keys()),slady('klub',/wiad\d+z/)),
      wpisy:raz('wpisy na tablicy',new Set(kartka.wpisy.keys()),slady('heritage',/post\d+z/)),
      world:raz('wyniki World',new Set(kartka.world.keys()),zBazy(katalog,'klub',db=>db.prepare('SELECT kanal,nr FROM wyniki_world').all().map(w=>w.kanal+'/'+w.nr))),
      konsultacje:raz('konsultacje',new Set(kartka.konsultacje.keys()),zBazy(katalog,'klub',db=>db.prepare('SELECT id FROM konsultacje').all().map(w=>w.id))),
      stanowiska:raz('rezerwacje stanowisk',new Set(kartka.stanowiska.keys()),zBazy(katalog,'klub',db=>db.prepare('SELECT id FROM studio_rezerwacje').all().map(w=>w.id)))
    }
    const plany=[]
    for(const [u,moi] of [[filip,ZAWODNICY.filter(k=>trenerOsoby(k)==='filip')],[lena,Object.keys(TRENER)]])for(const cel of moi)for(const n of [0,7,14])
      plany.push(...(await u.czytaj('tydzienPlanu',{cel,od:dzien(n,START)})).jednostki.map(j=>j.opis).filter(o=>/^plan\d+z$/.test(o??'')))
    ile.plany=raz('jednostki planu od dwojga trenerów',new Set(kartka.plany.keys()),plany)
    krok('każda potwierdzona rzecz jest zapisana dokładnie raz',ile)

    // 3. Miejsca na zajęciach i stanowiska nie wydały się dwa razy.
    const listy=[],zapisani=new Set()
    for(const konto of [...ZAWODNICY,'ela','piotr']){
      const u=urzadzenie(konto,'zawodnik')
      for(const n of [0,7,14])for(const w of (await u.czytaj('mojKalendarz',{od:dzien(n,START)})).wpisy)if(w.co==='zajecia'&&w.stan==='zapisany')zapisani.add(w.id+'/'+konto)
    }
    assert.deepEqual([...kartka.zajecia].filter(x=>!zapisani.has(x)),[],'potwierdzone miejsce zniknęło')
    assert.deepEqual([...zapisani].filter(x=>!kartka.zajecia.has(x)&&!kartka.niepewne.has(x)),[],'miejsce, o które nikt nie prosił')
    for(const z of terminy){
      const w=(await rita.czytaj('studioOs',{typ:'kalendarz',od:z.data,do:z.data})).find(x=>x.id===z.id)
      assert.ok(w.zapisani<=w.limit,z.nazwa+' '+w.zapisani+' z '+w.limit)
      assert.equal(w.zapisani,[...zapisani].filter(x=>x.startsWith(z.id+'/')).length,z.nazwa+' '+z.data)
      listy.push(w.zapisani+'/'+w.limit)
    }
    const rez=[...kartka.stanowiska.values()].map(r=>r.st+r.d+r.od)
    assert.equal(new Set(rez).size,rez.length,'to samo stanowisko o tej samej godzinie')
    krok('miejsca wydane raz',{zajęcia:listy.join(' ')})

    // 4. Ten sam ruch bez awarii daje te same punkty, odznaki i kilometry.
    const po=await stan(serwer),biegow=k=>[...kartka.biegi.values()].filter(b=>b.konto===k)
    for(const k of ZAWODNICY){
      const l=biegow(k),metry=l.reduce((n,b)=>n+b.metry,0),sila=[...kartka.inne.values()].filter(x=>x===k).length,w=po[k]
      assert.deepEqual([w.biegi,w.metry,w.spolecznosc,w.raport,w.uTrenera],[l.length,metry,metry,[l.length,metry,sila],[l.length,metry,sila]],k)
    }
    const spokojny={p:null,port:await wolny(),nr:0,czekaja:new Map(),katalog:join(dir,'spokojny')}
    await przygotuj(spokojny.katalog)
    await wlacz(spokojny)
    try{
      for(const k of ZAWODNICY){
        const u=urzadzenie(k,'zawodnik',spokojny)
        for(const b of biegow(k).sort((a,b)=>a.utc-b.utc))await u.wyslij('zapiszReczny',async()=>({utc:b.utc,metry:b.metry,czas:b.czas,wersja:(await u.czytaj('porownaj')).wersja,potwierdzam:true}))
      }
      const wzor=await stan(spokojny),punkty=w=>Object.fromEntries(ZAWODNICY.map(k=>[k,[w[k].xp,w[k].poziom,w[k].odznaki,w[k].metry]]))
      assert.deepEqual(punkty(po),punkty(wzor))
      krok('punkty i odznaki jak na serwerze bez awarii',{punkty:ZAWODNICY.map(k=>k+' '+po[k].xp).join(' '),odznak:ZAWODNICY.reduce((n,k)=>n+po[k].odznaki.length,0)})
    }finally{await zatrzymaj(spokojny)}

    // 5. Kopia zapasowa po takim ruchu odtwarza się w nowym miejscu i mówi to samo.
    const {bledy}=await popros(serwer,{bledy:true})
    assert.deepEqual([bledy.dziala,bledy.rodzajow],[true,0],'dziennik błędów po ruchu: '+JSON.stringify(bledy))
    await zatrzymaj()
    const {zrobKopie,odtworz,zapiszRejestr,czytajRejestr,plikiW}=await import('./kopie.mjs'),{glowa}=await import('./usuniecia.mjs'),cel=join(dir,'kopie'),nowe=join(dir,'odtworzone')
    zapiszRejestr(cel,[])
    const k=zrobKopie({pliki:plikiW(katalog),cel})
    odtworz({kopia:k.katalog,cel:nowe,rejestr:czytajRejestr(cel),dowod:glowa(czytajRejestr(cel))})
    for(const f of ['konta.json','ulica.json'])writeFileSync(join(nowe,f),readFileSync(join(katalog,f)))
    const zKopii={p:null,port:await wolny(),nr:0,czekaja:new Map(),katalog:nowe}
    await wlacz(zKopii)
    try{assert.deepEqual(await stan(zKopii),po)}finally{await zatrzymaj(zKopii)}
    krok('kopia po ruchu odtwarza ten sam stan')
    raport.kroki=kroki
    raport.sekundy=Math.round((Date.now()-START)/1000)
    if(process.argv.includes('--raport'))writeFileSync(process.argv[process.argv.indexOf('--raport')+1],JSON.stringify(raport,null,1)+'\n')
    console.log('Niezawodność: '+zrobione+' czynności, '+raport.smierci+' przerw, '+urwane+' urwanych połączeń, żadnej podwójnej ani zgubionej rzeczy · '+raport.sekundy+' s')
  }finally{
    if(serwer.p)await zabij().catch(()=>{})
    rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200})
  }
}
