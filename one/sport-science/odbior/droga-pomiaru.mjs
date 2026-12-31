// Przypadki z przypadki-pomiaru.mjs na prawdziwej bramce One: klub, platforma i SQLite na dysku. Kopia i odtworzenie to skopiowany plik bazy.
// Uruchomienie: TZ=Europe/Warsaw [ONE=<katalog one>] node odbior/droga-pomiaru.mjs   Kod wyjścia 1, gdy którykolwiek przypadek się nie zgadza.
import {copyFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {PRZYPADKI,STREFA_DOMYSLNA} from '../przypadki-pomiaru.mjs'
const SCIEZKA=process.env.ONE??fileURLToPath(new URL('../../',import.meta.url)),z=n=>import(pathToFileURL(join(SCIEZKA,n)).href)
const FIT=Date.UTC(1989,11,31),TERAZ=Date.parse('2027-01-05T12:00Z')
export async function drogaPomiaru(przypadki=PRZYPADKI){
  const [{klub},{platforma},{dane,laboratoriumFit},{okrazenia},tsb]=await Promise.all(['klub.mjs','platforma.mjs','dane.mjs','convergence/fit-probny.mjs','ten-sam-bieg.mjs'].map(z))
  const latka={'03':typeof tsb.przestawionyZegar==='function','04':tsb.porownaj({utc:0,czas:3000,metry:10000,ruch:null,start:'urzadzenie',strefa:'Asia/Tokyo'},{utc:8*36e5,czas:3000,metry:10000,ruch:null,start:'urzadzenie'})==='moze'},kat=mkdtempSync(join(tmpdir(),'droga-')),zegar=Date.now,wyniki=[];Date.now=()=>TERAZ
  try{for(const c of przypadki){
    const plik=join(kat,c.id+'.db');let k,p,a,pytan=0,nr=0,blad=null
    const otworz=()=>{k=klub(plik,laboratoriumFit);p=platforma(dane,Date.now,null,null,k.korekty,k.wyniki,k.importy.odczyt);a=p.otworz('b2','bm','zawodnik')},stan=()=>p.wykonaj(a,'porownaj',{})
    otworz();const poczatek=new Set(stan().historia.map(x=>x.dostawca+'/'+x.id)),moje=()=>stan().historia.filter(x=>!poczatek.has(x.dostawca+'/'+x.id))
    try{for(const [co,start,m,s,o={}] of c.kroki){
      if(co==='kopia'){k.zamknij();copyFileSync(plik,plik+'.kopia');otworz();continue}
      if(co==='odtwórz'){k.zamknij();for(const x of ['-wal','-shm'])if(existsSync(plik+x))rmSync(plik+x);copyFileSync(plik+'.kopia',plik);otworz();continue}
      if(co==='popraw'){const w=moje().at(-1);k.koryguj(p,a,{wersja:stan().wersja,dostawca:w.dostawca,id:w.id,operacja:start,...(start==='dystans'?{metry:m}:{})});continue}
      const utc=Date.parse(start),strefa=o.strefa??STREFA_DOMYSLNA,id=o.id??'x'+ ++nr,w={id,utc,strefa,metry:m,czas:s,ruch:o.ruch??null}
      const wyslij=odp=>{
        const osoba=odp==='osobny'?{osobny:true}:odp==='nowy'?{zamiast:true}:{}
        if(co==='telefon')return k.importy.telefon(p,a,w,osoba)
        if(co==='zegarek'||co==='dawne')return k.importy.zrodlo(p,a,co==='dawne'?'biegamy':'intervals',[{...w,zrodlo:co==='dawne'?'recznie':'sprzet',...(odp?{decyzja:{wybor:odp,dziennik:stan().wersja}}:{})}])[0]
        if(co==='reczny')return k.importy.reczny(p,a,{utc,metry:m,czas:s,wersja:stan().wersja,potwierdzam:true,...osoba})
        const lapy=co==='gpx'?o.odcinki.reduce((l,[sek,met])=>sek?[...l,[(utc-FIT)/1000+(l.length?l.at(-1)[0]+l.at(-1)[1]/1000-(utc-FIT)/1000:0),sek*1000,null,met*100,null,null,null,null,null]]:l,[]):
          okrazenia(utc,l=>{const x=l.map(w=>[...w.slice(0,4),null,null,null,null,null]);if(o.zmiana==='przerwa')for(const w of x.slice(4))w[0]+=600;return o.zmiana==='bez okrążeń'?[[x[0][0],(x.at(-1)[0]-x[0][0])*1000+x.at(-1)[1],(x.at(-1)[0]-x[0][0])*1000+x.at(-1)[1],x.reduce((n,w)=>n+(w[3]??0),0),null,null,null,null,null]]:x})
        if(co==='gpx'){lapy.at(-1)[3]=m*100-lapy.slice(0,-1).reduce((n,w)=>n+w[3],0)}
        return k.importy.gpx(p,a,{lapy,wersja:stan().wersja,potwierdzam:true,...osoba},co==='fit'?'fit':undefined)
      }
      let pyta=false;try{pyta=wyslij()?.stan==='kolizja'}catch(e){if(e.kod!==409||!e.kolizje)throw e;pyta=true}
      if(pyta){pytan++;if(!o.odp)throw Error('One pyta, a przypadek nie zna odpowiedzi');if(o.odp!=='duplikat'||co==='zegarek')wyslij(o.odp)}
    }}catch(e){blad=String(e.message)+(e.kod?' ('+e.kod+')':'')}
    const h=moje().map(x=>({dzien:x.dzien,...x.wersje.at(-1)})).filter(x=>x.aktywny),jest={pytan,wpisow:h.length,metry:h.reduce((n,x)=>n+x.metry,0),dni:h.map(x=>x.dzien),czas:h[0]?.czas??null,ruch:h[0]?.ruch??null}
    const ocz=latka['04']&&c.z04?c.z04:!latka['03']&&c.bez03?c.bez03:c.oczekiwane,zle=blad?[blad]:Object.keys(ocz).filter(x=>JSON.stringify(ocz[x])!==JSON.stringify(jest[x])).map(x=>x+': jest '+JSON.stringify(jest[x])+', miało być '+JSON.stringify(ocz[x]))
    wyniki.push({id:c.id,opis:c.opis,grupa:c.grupa,zgodny:!zle.length,...(zle.length?{zle}:{}),jest});k.zamknij()
  }}finally{Date.now=zegar;rmSync(kat,{recursive:true,force:true})}
  return {latka,przypadkow:wyniki.length,zgodnych:wyniki.filter(x=>x.zgodny).length,wyniki}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){const w=await drogaPomiaru();console.log(JSON.stringify({latka:w.latka,przypadkow:w.przypadkow,zgodnych:w.zgodnych}));for(const x of w.wyniki)if(!x.zgodny||process.argv.includes('--wszystko'))console.log(x.id,x.opis,JSON.stringify(x.zle??x.jest));process.exit(w.zgodnych===w.przypadkow?0:1)}
