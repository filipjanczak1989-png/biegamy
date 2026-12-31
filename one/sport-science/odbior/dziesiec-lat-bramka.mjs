// Czy szybki dziennik z pamięci robi to samo co prawdziwa bramka One (SQLite, klub, platforma). Te same pomiary, te same odpowiedzi osoby, porównanie wpis po wpisie i wersja po wersji.
// Uruchomienie: TZ=Europe/Warsaw ONE=<katalog one> node odbior/dziesiec-lat-bramka.mjs [osoby] [pomiarów na osobę]
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {biegacz,TERAZ} from './dziesiec-lat-dane.mjs'
import {dziennikOsoby,SCIEZKA} from './dziesiec-lat-one.mjs'
export async function zPrawdziwaBramka(nry,ile,{zegar=false}={}){
  const z=n=>import(pathToFileURL(join(SCIEZKA,n)).href),[{klub},{platforma},{dane,laboratoriumFit}]=await Promise.all(['klub.mjs','platforma.mjs','dane.mjs'].map(z))
  const teraz=Date.now,wynik={osob:0,pomiarow:0,pytan:0,poprawek:0,wpisow:0,roznice:[]};Date.now=()=>TERAZ
  const kat=mkdtempSync(join(tmpdir(),'sb7-'))
  try{for(const nr of nry){
    const k=klub(join(kat,nr+'.db'),laboratoriumFit),p=platforma(dane,Date.now,null,null,k.korekty,k.wyniki,k.importy.odczyt),a=p.otworz('b2','bm','zawodnik'),stan=()=>p.wykonaj(a,'porownaj',{})
    // Pomiary z krótkiego okresu z podróżą, żeby próba objęła kolizje, strefy i poprawki. Ułamek sekundy bramka odrzuca w pliku ręcznym, więc start jest w pełnych sekundach.
    const o=biegacz(nr),od=o.podroze[1]?.od??0,wybrane=o.pomiary.filter(x=>x.rodzaj!=='Rower'&&x.utc>=od-20*864e5).slice(0,ile),polecenia=[],d=dziennikOsoby(wybrane,{zegar,polecenia}),odp=new Map(d.pytania.map(x=>[x.id,x.odpowiedz])),numery=new Map()
    const zd=[];for(const x of wybrane){zd.push([x.zapisano,0,x]);for(const q of x.poprawki)zd.push([q.zapisano,1,x,q])}zd.sort((x,y)=>x[0]-y[0]||x[1]-y[1])
    for(const [,co,x,q] of zd){
      if(!co){
        wynik.pomiarow++;const w={id:x.id,utc:x.utc,strefa:x.strefa,metry:x.metry,czas:x.czas,ruch:x.ruch},wysylka=opcje=>x.dostawca==='telefon'?k.importy.telefon(p,a,w,opcje):x.dostawca==='reczny'?numery.set(x.id,k.importy.reczny(p,a,{utc:x.utc,metry:x.metry,czas:x.czas,wersja:stan().wersja,potwierdzam:true,...(opcje?.osobny?{osobny:true}:{})}).id):k.importy.zrodlo(p,a,'intervals',[{...w,zrodlo:'sprzet',urzadzenie:x.urzadzenie,...(opcje?{decyzja:{wybor:opcje.osobny?'osobny':opcje.zamiast?'nowy':'duplikat',dziennik:stan().wersja}}:{})}])[0]
        let pyta=false;try{pyta=wysylka()?.stan==='kolizja'}catch(e){if(e.kod!==409)throw e;pyta=true}
        const ma=odp.has(x.id);if(pyta!==ma)wynik.roznice.push({nr,id:x.id,co:'pytanie',bramka:pyta,szybki:ma})
        if(pyta){wynik.pytan++;const co=odp.get(x.id);if(co==='osobny')wysylka({osobny:true});else if(co==='nowy')wysylka({zamiast:true})}
      }else{
        const id=numery.get(x.id)??x.id,jest=stan().historia.find(y=>y.dostawca===x.dostawca&&y.id===id);if(!jest)continue
        const w=jest.wersje.at(-1),baza={wersja:stan().wersja,dostawca:x.dostawca,id};wynik.poprawek++
        try{if(q.operacja==='dystans'){if(q.metry!==w.metry)k.koryguj(p,a,{...baza,operacja:'dystans',metry:q.metry})}
          else if(q.operacja==='czas'){if(q.czas!==w.czas)k.koryguj(p,a,{...baza,operacja:'opis',opis:{nazwa:'',czas:q.czas,ruch:w.ruch!==null&&w.ruch>q.czas?null:w.ruch}})}
          else k.koryguj(p,a,{...baza,operacja:q.operacja})}catch(e){if(e.kod!==409&&e.kod!==400)throw e}
      }
    }
    const s=stan(),obraz=l=>l.map(x=>[x.dostawca,x.dostawca==='reczny'?'':x.id,x.dzien,x.wersje.map(v=>[v.wersja,v.typ,v.metry,v.czas,v.ruch,v.aktywny,v.pomiarZ?.id??null])]).map(x=>JSON.stringify(x)).sort(),A=obraz(s.historia.filter(x=>x.id!=='proba')),B=obraz(d.wszystkie)
    wynik.wpisow+=A.length;for(const x of A)if(!B.includes(x))wynik.roznice.push({nr,bramka:x});for(const x of B)if(!A.includes(x))wynik.roznice.push({nr,szybki:x})
    wynik.osob++;k.zamknij()
  }}finally{Date.now=teraz;rmSync(kat,{recursive:true,force:true})}
  return wynik
}
if(process.argv[1]===fileURLToPath(import.meta.url)){const nry=(process.argv[2]??'1,2,3,4').split(',').map(Number),w=await zPrawdziwaBramka(nry,+(process.argv[3]??120));console.log(JSON.stringify({...w,roznice:w.roznice.length,przyklady:w.roznice.slice(0,6)},null,1));process.exit(w.roznice.length?1:0)}
