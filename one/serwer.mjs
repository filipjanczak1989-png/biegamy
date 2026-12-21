import {dziennikOne} from './heritage/one.mjs'
import {punkty} from './heritage/pojedynek.mjs'
import {most} from './heritage/most.mjs'
import {kalendarzBiegow} from './terminy.mjs'
import {podgladImportu,realizacjaBiegow} from './plan-importu.mjs'
import {odbior} from './odbior.mjs'
import {nazwaKonta} from './bilety.mjs'
import {klub} from './klub.mjs'
import {skladnik} from './skladniki.mjs'
import http from 'node:http'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {platforma} from './platforma.mjs'
import {dane as domyslne} from './dane.mjs'
import {adapter} from './piper.mjs'
const pliki=new Map([['/lapy.mjs','lapy.mjs'],['/widok-fit.mjs','widok-fit.mjs'],['/pokaz.mjs','pokaz.mjs'],['/widok-pomiaru.mjs','widok-pomiaru.mjs'],['/odcinki.mjs','odcinki.mjs'],['/okres.mjs','okres.mjs'],['/glos.mjs','glos.mjs'],['/odcinek.mjs','odcinek.mjs'],['/podcast.mjs','podcast.mjs'],['/posilki.mjs','posilki.mjs'],['/js/przepisy-szukaj.mjs','../js/przepisy-szukaj.mjs'],['/odczucia.mjs','odczucia.mjs'],['/lista-tygodnia.mjs','lista-tygodnia.mjs'],['/jadlo.mjs','jadlo.mjs'],['/cele.mjs','cele.mjs'],['/widok.mjs','widok.mjs'],['/','index.html'],['/styl.css','styl.css'],['/panel.mjs','panel.mjs'],['/znak.png','../logo_transparent.png']])
for(const f of ['galeria.mjs','wspolny.mjs','ciaglosc.mjs'])pliki.set('/heritage/'+f,'heritage/'+f)
pliki.set('/assets/ulica/koparka.webp','../assets/ulica/koparka.webp')
for(const f of ['swiat-miasto','swiat-kosmos','swiat-dinozaury','swiat-pilka','swiat-zwierzeta','tlo-mapy','brama-start-meta','szkola','domek-urodzinowy','ulica-zbudowana']){
  pliki.set('/assets/miasto/'+f+'.webp','../assets/miasto/'+f+'.webp')
}
// Wyłącznie lokalny wybór fikcyjnych kont. Proces nie ma połączenia z Supabase.
export function serwer(archiwum,bazaSerii,dane=domyslne,bilety,uslugi=klub(),kalendarz=null,bazaHeritage=null){
  const p=platforma(dane,Date.now,archiwum,bazaSerii,uslugi.korekty,uslugi.wyniki)
  const kontrola=bazaHeritage&&dziennikOne(bazaHeritage,p)
  const heritage=bazaHeritage&&most(bazaHeritage,p,Date.now,async s=>(await uslugi.medale(p,s,{})).zmiany,{pojedynek:(s,d,t)=>p.wynikiPojedynku(s,d,t,punkty,kontrola.sprawdzWynik)})
  // Oczekujący POST bez identyfikatora w adresie. Jeden odbiorca na sesję.
  const piper=adapter(process.env.BM_PIPER)
  const czuwanie=new Map()
  function obserwuj(id,wersja,res){
    const k=p.kontekst(id)
    if(k.rewizja!==wersja)return res.end('true')
    czuwanie.get(id)?.(true)
    function zakoncz(zmiana){
      if(czuwanie.get(id)!==sprawdz)return
      czuwanie.delete(id)
      clearTimeout(timer)
      if(!res.destroyed)res.end(JSON.stringify(zmiana))
    }
    function sprawdz(zastap=false){
      if(zastap)return zakoncz(false)
      try{
        if(p.kontekst(id).rewizja!==wersja)return zakoncz(true)
      }catch{return zakoncz(true)}
    }
    czuwanie.set(id,sprawdz)
    const timer=setTimeout(()=>{
      sprawdz()
      zakoncz(false)
    },Math.max(1,Math.min(25000,k.wygasa-Date.now())))
    res.once('close',()=>zakoncz(false))
    res.flushHeaders()
  }
  const lokalny=http.createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
    const host='127.0.0.1:'+req.socket.localPort
    if(req.headers.host!==host) return res.writeHead(403).end()
    if(req.method==='GET'&&req.url==='/katalog.js'){
      res.setHeader('Content-Type','text/javascript;charset=utf-8')
      try{
        const {katalog}=await import('./odznaki.mjs')
        res.end(katalog+'\nexport {BADGES as odznaki}\n')
      }catch{res.writeHead(503).end()}
      return
    }
    if(req.method==='GET'&&/^\/assets\/(?:ui\/odznaki|odznaki(?:\/male)?)\/[a-zA-Z0-9_-]+\.webp$/.test(req.url)){
      try{
        const obraz=readFileSync(new URL('..'+req.url,import.meta.url))
        res.writeHead(200,{'Content-Type':'image/webp'}).end(obraz)
      }catch{res.writeHead(404).end()}
      return
    }
    try{if(odbior(req,res))return}
    catch{return res.writeHead(503).end()}
    if(skladnik(req,res))return
    if(req.method==='GET'&&pliki.has(req.url)){
      const f=pliki.get(req.url)
      const typ={html:'text/html',mjs:'text/javascript',css:'text/css',png:'image/png',webp:'image/webp'}[f.split('.').at(-1)]
      try{
        const plik=readFileSync(new URL(f,import.meta.url))
        const wynik=heritage&&f==='index.html'?plik.toString().replace('<html lang="pl">','<html lang="pl" data-heritage>'):plik
        return res.writeHead(200,{'Content-Type':typ}).end(wynik)
      }
      catch{return res.destroy()}
    }
    if(req.method!=='POST'||!['/v1','/v1/foto'].includes(req.url)||req.headers.origin!=='http://'+host||
       req.headers['content-type']!=='application/json') return res.writeHead(403).end()
    res.setHeader('Content-Type','application/json')
    try{
      let tekst=''
      req.setEncoding('utf8')
      for await(const fragment of req){
        tekst+=fragment
        if(tekst.length>(req.url==='/v1/foto'?1400000:4096)) return res.writeHead(413).end()
      }
      const {typ,q={},sesja,rewizja}=JSON.parse(tekst)
      if(req.url==='/v1/foto'&&(typ!=='heritage'||q?.typ!=='dodajFoto'))return res.writeHead(400).end('{}')
      if(typ==='obserwuj')return obserwuj(sesja,rewizja,res)
      // Wysłany przed cofnięciem dostęp nie odżywa po kolejnej zgodzie.
      if(['czekaj','nieCzekaj','rejestrFit','importFit','sygnaly','otworzUwage','uwagaBiegu','ocenaBiegu','pomiar','pomiary','odcinek','treningWizyty','grupaBiegow','kopiujBiegi','cofnijKopie','historiaBiegow','odczytBiegow','decyzjaBiegu','zlecBieg','zapiszMnie','wypiszMnie','ocenaSerii','sezon','raportBiegu','decyzjePlanu','historiaSerii','komentuj','wiadomosc','przeczytano','skrzynka','powiadomienia'].includes(typ)||(typ==='zgoda'&&q.tak===true)){
        if(p.kontekst(sesja).rewizja!==rewizja)return res.writeHead(409).end('{}')
      }
      let wynik
      const uchwyt={id:sesja,rewizja}
      if(typ==='heritage'&&heritage){
        wynik=await heritage(uchwyt,q)
        if(p.kontekst(sesja).rewizja!==rewizja)return res.writeHead(409).end('{}')
      }
      else if(typ==='glos'){
        const odczyt=()=>{
          if(p.kontekst(sesja).rewizja!==rewizja)throw Object.assign(Error(),{kod:409})
          return uslugi.wykonaj(p,sesja,'odcinek',{})
        }
        const sprawdz=()=>{
          const k=p.kontekst(sesja)
          if(k.rewizja!==rewizja||!['wlasciciel','zawodnik'].includes(k.rola))throw Object.assign(Error(),{kod:403})
        }
        sprawdz()
        wynik=await piper(q,odczyt)
        sprawdz()
      }
      else if(typ==='czyKod')wynik=!!bilety
      else if(typ==='konta') wynik=p.dostepne().map(k=>k.id)
      else if(typ==='demo'){
        const konto=nazwaKonta(q?.konto)
        if(bilety&&!bilety.sprawdz(konto,q?.kod))return res.writeHead(401).end('{}')
        const k=p.dostepne().find(x=>x.id===konto)
        if(!k) return res.writeHead(403).end()
        const {org,rola}=k
        if(sesja) p.zamknij(sesja)
        wynik=p.otworz(k.id,org,rola)
      }else if(typ==='zmien') wynik=p.przelacz(sesja,q.org,q.rola)
      else if(typ==='wyjdz') {p.zamknij(sesja);wynik=true}
      else if(typ==='kontekst') wynik=p.kontekst(sesja)
      else if(typ==='wyzwania'){
        p.wykonaj(sesja,'wlasne')
        if(!q||Object.keys(q).length)return res.writeHead(400).end('{}')
        const {wyzwania}=await import('./odznaki.mjs')
        p.wykonaj(sesja,'wlasne')
        wynik={wyzwania,celKm:12500,wynik:null}
      }
      else if(typ==='historiaBiegow')wynik=uslugi.terminy.historiaBiegow(p,sesja,q)
      else if(typ==='odczytBiegow')wynik=uslugi.terminy.odczytano(p,sesja,q)
      else if(typ==='decyzjaBiegu')wynik=uslugi.terminy.decyzjaBiegu(p,sesja,q)
      else if(typ==='grupaBiegow')wynik=uslugi.terminy.grupa(p,sesja,q)
      else if(typ==='kopiujBiegi')wynik=uslugi.terminy.kopiuj(p,sesja,q)
      else if(typ==='cofnijKopie')wynik=uslugi.terminy.cofnij(p,sesja,q)
      else if(typ==='rejestrFit'||typ==='importFit'||typ==='sygnaly'||typ==='otworzUwage'||typ==='pomiar'||typ==='pomiary'||typ==='ocenaBiegu'||typ==='uwagaBiegu')wynik=uslugi.terminy[typ](p,sesja,q)
      else if(typ==='zlecBieg')wynik=uslugi.terminy.zapisz(p,sesja,q)
      else if(typ==='historiaSerii'){
        wynik=await uslugi.sesje(p,sesja,typ,q)
        if(p.kontekst(sesja).rewizja!==rewizja)return res.writeHead(409).end('{}')
        if(!Object.hasOwn(q,'przed')){
          const stan=uslugi.terminy.czytaj(p,sesja,q.cel)
          wynik.biegi=stan
          if(stan&&!q.cel)wynik.odczytBiegow=uslugi.terminy.powiadomienie(p,sesja)
          if(q.cel)wynik.podopieczny=p.wykonaj(sesja,'decyzjePlanu',{cel:q.cel}).nazwa
          wynik.importy=await podgladImportu(p,sesja,kalendarz??kalendarzBiegow(stan),q.cel)
          if(!kalendarz)wynik.realizacja=realizacjaBiegow(stan,wynik.importy)
          if(uslugi.terminy.ostatniaWersja(p,sesja,q.cel)!==stan?.wersja)return res.writeHead(409).end('{}')
        }
        if(p.kontekst(sesja).rewizja!==rewizja)return res.writeHead(409).end('{}')
      }
      else if(['ocenaSerii','sezon','komentuj','zapisSerii','ocenSerie'].includes(typ))wynik=await uslugi.sesje(p,sesja,typ,q)
      else if(typ==='koryguj')wynik=await uslugi.koryguj(p,sesja,q)
      else if(typ==='podgladKorekty')return res.writeHead(403).end('{}')
      else if(typ==='medale')wynik=await uslugi.medale(p,sesja,q)
      else if(typ==='symuluj'){
        const para=p.wykonaj(sesja,'paruj',q)
        wynik=p.polacz(para.kod)
      }else if(['odcinek','treningWizyty','dzien','kuchnia','tydzienPosilkow','posilkiDnia','posilek','porcja','probaAkcji','zamknijProbe','skrzynka','wiadomosc','powiadomienia','przeczytano','publikacja','wycofaj','tablica','wpisyGrupy','reakcja','wsparcie'].includes(typ)){
        wynik=uslugi.wykonaj(p,sesja,typ,q)
        if(heritage&&['skrzynka','powiadomienia'].includes(typ)&&p.kontekst(sesja).rola==='zawodnik'){
          try{
            const lista=await heritage(uchwyt,{typ:'skrzynka'})
            if(typ==='skrzynka')wynik.zdarzenia=lista
            else wynik.spolecznosc=lista.filter(w=>w.nowa).length
          }catch(e){
            if(e.kod!==409)throw e
            wynik.wstrzymane=true
          }
          if(p.kontekst(sesja).rewizja!==rewizja)return res.writeHead(409).end('{}')
        }
        if(typ==='odcinek')p.odcinekWKarcie(sesja,q.akcja==='profil'||(q.akcja==='zgoda'&&!q.tak))
      }else wynik=p.wykonaj(sesja,typ,q)
      if(heritage&&['importuj','rozstrzygnij','koryguj'].includes(typ))heritage.uniewaznij(p.kontekst(sesja))
      res.end(JSON.stringify(wynik))
    }catch(e){res.writeHead(e.kod??400).end('{}')}
    finally{for(const sprawdz of czuwanie.values())sprawdz()}
  })
  lokalny.once('close',uslugi.zamknij)
  return lokalny
}
if(process.argv[1]===fileURLToPath(import.meta.url)) serwer().listen(8191,'127.0.0.1',()=>console.log('http://127.0.0.1:8191'))
