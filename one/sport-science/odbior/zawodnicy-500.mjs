// 500 zmyślonych zawodników, każdy z innym zestawem urządzeń i jednym z 20 zdarzeń. Prawdziwa bramka One i SQLite na dysku, bez podmiany modułów.
// Prawda jest znana z góry: lista wysiłków. Osoba zawsze odpowiada zgodnie z prawdą. Liczymy osobno zapisy źródłowe, wpisy w dzienniku i prawdziwe wysiłki.
// RADA: nigdy (osoba zostawia pierwszy zapis), ekran (słucha podpowiedzi One tam, gdzie nominacja ją pokazuje: zegarek i telefon) albo wszedzie.
// Uruchomienie: TZ=Europe/Warsaw ONE=<katalog one> node odbior/zawodnicy-500.mjs [plik wyniku.json]
import {existsSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {isMainThread,parentPort,Worker,workerData} from 'node:worker_threads'
const ONE=process.env.ONE??fileURLToPath(new URL('../../',import.meta.url)),z=n=>import(pathToFileURL(join(ONE,n)).href)
const E89=Date.UTC(1989,11,31),TERAZ=Date.parse('2027-01-05T12:00Z'),H=36e5,ILU=500,RADA=process.env.RADA??'ekran'
const los=s=>()=>((s=Math.imul(s^s>>>15,2246822519)+0x9e3779b9|0)>>>0)/2**32
// Zapis: [urządzenie, utc, metry, czas, {ruch,strefa}, numer wysiłku]. Urządzenia: telefon, zegarek (Intervals), fit, gpx, tcx, reczny.
// Pary „ten sam plik dwiema drogami” (zegarek i fit) mają te same liczby. Telefon i GPX mierzą po swojemu.
const W=(o,wysilki,zapisy)=>({...o,wysilki,zapisy})
const SCENY={
  'identyczny dystans':(u,r,m,s)=>W({},[m],[['zegarek',u,m,s],['fit',u,m,s],['telefon',u+4e3,m,s],['reczny',u,m,s]]),
  'różnica kilku metrów':(u,r,m,s)=>W({},[m],[['zegarek',u,m,s],['telefon',u+9e3,m+7,s+6],['gpx',u+9e3,m-5,s+4],['tcx',u+1e3,m+3,s]]),
  'różnica kilku procent':(u,r,m,s)=>W({},[m],[['zegarek',u,m,s],['telefon',u+2e4,Math.round(m*1.04),s+25],['gpx',u+2e4,Math.round(m*.96),s+25],['reczny',u+12e5,Math.round(m/500)*500,Math.round(s/60)*60]]),
  'różnica 8 procent':(u,r,m,s)=>W({},[m],[['zegarek',u,m,s],['telefon',u+2e4,Math.round(m*1.08),s+20],['tcx',u,Math.round(m*.99),s]]),
  'zegar przesunięty o godzinę':(u,r,m,s)=>W({},[m],[['zegarek',u,m,s],['telefon',u+H+2e4,m+40,s+8],['gpx',u+H+2e4,m-30,s+8]]),
  'podróż, zegarek na polskiej godzinie':(u,r,m,s)=>W({},[m],[['telefon',u,m,s,{strefa:'Asia/Tokyo'}],['zegarek',u+7*H+2e4,m+40,s+10],['fit',u+7*H+2e4,m+40,s+10]],u=Date.parse('2026-07-01T22:00Z')),
  'podróż, poprawne strefy':(u,r,m,s)=>W({},[m],[['telefon',u,m,s,{strefa:'America/New_York'}],['zegarek',u+5e3,m+30,s+5,{strefa:'America/New_York'}],['gpx',u,m-20,s]]),
  'zmiana czasu na letni':(u,r,m,s)=>(u=Date.parse('2026-03-29T00:30Z'),W({},[m],[['zegarek',u,m,s],['telefon',u+H+1e4,m+20,s+5],['fit',u,m,s]])),
  'zmiana czasu na zimowy':(u,r,m,s)=>(u=Date.parse('2026-10-25T00:10Z'),W({},[m],[['zegarek',u,m,s],['telefon',u+H,m,s],['gpx',u+H,m-12,s]])),
  'dwa treningi w ciągu dnia':(u,r,m,s)=>W({},[m,m],[['zegarek',u,m,s,{},0],['telefon',u+5e3,m+15,s+4,{},0],['zegarek',u+10*H,m,s,{},1],['telefon',u+10*H+5e3,m-15,s+4,{},1]]),
  'dwa równe treningi dwie godziny po sobie':(u,r,m,s)=>W({},[5000,5000],[['zegarek',u,5000,1500,{},0],['zegarek',u+2*H,5000,1500,{},1],['telefon',u+6e3,5010,1504,{},0],['telefon',u+2*H+6e3,5010,1504,{},1]]),
  'rozgrzewka, zawody, schłodzenie':(u,r,m,s)=>{const g=[[0,2000,720],[18e5,10000,2700],[51e5,1500,600]];return W({caly:13500},g.map(x=>x[1]),[...g.map(([o,a,b],i)=>['zegarek',u+o,a,b,{},i]),['telefon',u+18e5+3e3,10060,2704,{},1]])},
  'rozgrzewka, zawody, schłodzenie, telefon jednym ciągiem':(u,r,m,s)=>{const g=[[0,2000,720],[18e5,10000,2700],[51e5,1500,600]];return W({ciag:true},g.map(x=>x[1]),[...g.map(([o,a,b],i)=>['zegarek',u+o,a,b,{},i]),['telefon',u,13700,5700,{ruch:4100},[0,1,2]]])},
  'zgubiony fragment GPS':(u,r,m,s)=>W({},[m],[['zegarek',u,m,s],['telefon',u+4e3,Math.round(m*.78),s+3],['gpx',u+4e3,Math.round(m*.8),s+3]]),
  'postój':(u,r,m,s)=>W({},[m],[['zegarek',u,m,s+540,{ruch:s}],['telefon',u+6e3,m+30,s+545],['gpx',u+6e3,m-25,s+545],['reczny',u,m,s]]),
  'autopauza':(u,r,m,s)=>W({},[m],[['telefon',u,m+35,s+420],['zegarek',u+3e3,m,s+415,{ruch:s}],['fit',u+3e3,m,s+415,{ruch:s}]]),
  'bieżnia mechaniczna':(u,r,m,s)=>W({},[m],[['zegarek',u,Math.round(m*.92),s],['reczny',u+6e5,m,s],['fit',u,Math.round(m*.92),s]]),
  'stadion':(u,r,m,s)=>W({},[10000],[['zegarek',u,10430,s],['telefon',u+3e3,10310,s+4],['reczny',u,10000,s]]),
  'telefon padł w połowie':(u,r,m,s)=>W({},[m],[['zegarek',u,m,s],['telefon',u+3e3,Math.round(m*.5),Math.round(s*.5)]]),
  'wpis z ręki następnego dnia rano':(u,r,m,s)=>W({},[m],[['zegarek',u,m,s],['reczny',u+13*H,m,s]]),
}
const NAZWY=Object.keys(SCENY)
function kto(i){
  const r=los(i*7919+13),n=NAZWY[i%NAZWY.length],m=5000+Math.round(r()*16000),s=Math.round(m*(.27+r()*.12)),u=Date.parse('2026-06-01T04:30Z')+Math.floor(r()*120)*864e5+Math.round(r()*40)*6e4
  const sc=SCENY[n](u,r,m,s),z=sc.zapisy.map(([d,utc,metry,czas,o={},w=0])=>({d,utc,metry,czas,...o,w})),wys=sc.wysilki.length
  // Zestaw urządzeń: pierwszy zawodnik sceny ma wszystkie, następni podzbiory. Zostaje co najmniej jeden zapis każdego wysiłku.
  const maska=Math.floor(i/NAZWY.length)%(2**z.length-1),l=z.filter((_,j)=>!(maska>>j&1))
  const pelne=Array.from({length:wys},(_,w)=>w).every(w=>l.some(x=>[x.w].flat().includes(w)))
  return {i,scena:n,wysilki:sc.wysilki,zapisy:pelne?l:z,ciag:!!sc.ciag,los:r}
}
const permutacje=l=>l.length<2?[l]:l.flatMap((x,i)=>permutacje([...l.slice(0,i),...l.slice(i+1)]).map(p=>[x,...p]))
async function przebieg(zadania){
  const [{klub},{platforma},{dane,laboratoriumFit}]=await Promise.all(['klub.mjs','platforma.mjs','dane.mjs'].map(z)),kat=mkdtempSync(join(existsSync('/dev/shm')?'/dev/shm':tmpdir(),'z500-'));Date.now=()=>TERAZ
  const wyniki=[]
  try{for(const [n,{i,zapisy,kolejnosc}] of zadania.entries()){
    const plik=join(kat,n+'.db'),k=klub(plik,laboratoriumFit),p=platforma(dane,Date.now,null,null,k.korekty,k.wyniki,k.importy.odczyt),a=p.otworz('b2','bm','zawodnik'),stan=()=>p.wykonaj(a,'porownaj',{})
    const skad=new Map();let zamian=0,pytan=0,falszywych=0,blad=null,cicho=0
    try{for(const [nr,w] of zapisy.entries()){
      const wyslij=odp=>{
        const osoba=odp==='osobny'?{osobny:true}:odp==='nowy'?{zamiast:true}:{},wspolne={utc:w.utc,metry:w.metry,czas:w.czas}
        if(w.d==='telefon')return k.importy.telefon(p,a,{id:'t'+w.utc,...wspolne,strefa:w.strefa??'Europe/Warsaw',ruch:w.ruch??null},osoba)
        if(w.d==='zegarek')return k.importy.zrodlo(p,a,'intervals',[{id:'i'+w.utc,...wspolne,strefa:w.strefa??'Europe/Warsaw',ruch:w.ruch??null,zrodlo:'sprzet',...(odp?{decyzja:{wybor:odp,dziennik:stan().wersja}}:{})}])[0]
        if(w.d==='reczny')return k.importy.reczny(p,a,{...wspolne,wersja:stan().wersja,potwierdzam:true,...osoba})
        return k.importy.gpx(p,a,{lapy:[[(w.utc-E89)/1000,w.czas*1000,w.ruch?w.ruch*1000:null,w.metry*100,null,null,null,null,null]],wersja:stan().wersja,potwierdzam:true,...osoba},w.d==='gpx'?undefined:w.d)
      }
      const przed=new Set(stan().wpisy.map(x=>x.dostawca+'/'+x.id)),wys=new Set([w.w].flat())
      let kol=null;try{const r=wyslij();if(r?.stan==='kolizja')kol=r.kolizje}catch(e){if(e.kod!==409||!e.kolizje)throw e;kol=e.kolizje}
      const jest=[...skad.values()].some(s=>[...s].some(x=>wys.has(x)))
      if(kol){pytan++;const ten=kol.some(c=>[...skad.get(c.dostawca+'/'+c.wpis)??[]].some(x=>wys.has(x)));if(!ten)falszywych++;if(!ten){wyslij('osobny')}else{const rada=w.d!=='reczny'&&(RADA==='wszedzie'||RADA==='ekran'&&['zegarek','telefon'].includes(w.d))&&k.importy.podpowiedz(p,a,{id:'nowy',dostawca:w.d==='zegarek'?'intervals':w.d==='telefon'?'telefon':'gpx',zrodlo:w.d==='zegarek'?'sprzet':w.d==='telefon'?'gps':'recznie',utc:w.utc,czas:w.czas,ruch:w.ruch??null,metry:w.metry,strefa:w.strefa??'Europe/Warsaw',...(w.d==='fit'?{zrodloImportu:'fit'}:{})},kol)?.co==='nowy';if(rada){wyslij('nowy');zamian++;const c=kol[0].dostawca+'/'+kol[0].wpis;skad.set(c,new Set([...skad.get(c),...wys]))}else if(w.d==='zegarek')wyslij('duplikat')}}
      else if(jest)cicho++ // drugi zapis tego samego wysiłku wszedł bez pytania
      for(const x of stan().wpisy)if(!przed.has(x.dostawca+'/'+x.id))skad.set(x.dostawca+'/'+x.id,wys)
    }}catch(e){blad=e.message+' ('+e.kod+')'}
    const wp=stan().wpisy;wyniki.push({i,kolejnosc,wpisow:wp.length,metry:wp.reduce((s,x)=>s+x.metry,0),pytan,zamian,falszywych,cicho,...(blad?{blad}:{})})
    k.zamknij();for(const x of ['','-wal','-shm'])rmSync(plik+x,{force:true})
  }}finally{rmSync(kat,{recursive:true,force:true})}
  return wyniki
}
if(!isMainThread)parentPort.postMessage(await przebieg(workerData))
else{
  const ludzie=Array.from({length:ILU},(_,i)=>kto(i)),zad=ludzie.map(l=>({i:l.i,zapisy:l.zapisy,kolejnosc:null}))
  // Wszystkie kolejności: pierwszy zawodnik każdej sceny, czyli pełny zestaw urządzeń.
  for(const l of ludzie.slice(0,NAZWY.length))for(const p of permutacje(l.zapisy))zad.push({i:l.i,zapisy:p,kolejnosc:p.map(x=>x.d+(l.wysilki.length>1?[x.w].flat().join(''):'')).join('>')})
  const N=4,w=(await Promise.all(Array.from({length:N},(_,n)=>new Promise((ok,zle)=>{const x=new Worker(new URL(import.meta.url),{workerData:zad.filter((_,j)=>j%N===n)});x.on('message',ok);x.on('error',zle)})))).flat()
  const g=w.filter(x=>x.kolejnosc===null),ocen=x=>{const l=ludzie[x.i];return x.wpisow===l.wysilki.length||l.ciag&&x.wpisow===1}
  const sceny=Object.fromEntries(NAZWY.map(n=>{
    const a=g.filter(x=>ludzie[x.i].scena===n),per=w.filter(x=>x.kolejnosc!==null&&ludzie[x.i].scena===n),prawda=a.reduce((s,x)=>s+ludzie[x.i].wysilki.reduce((a,b)=>a+b,0),0)
    return [n,{zawodnikow:a.length,zapisow:a.reduce((s,x)=>s+ludzie[x.i].zapisy.length,0),wysilkow:a.reduce((s,x)=>s+ludzie[x.i].wysilki.length,0),wpisow:a.reduce((s,x)=>s+x.wpisow,0),zle:a.filter(x=>!ocen(x)).length,pytan:a.reduce((s,x)=>s+x.pytan,0),pytanZbednych:a.reduce((s,x)=>s+x.falszywych,0),bezPytania:a.reduce((s,x)=>s+x.cicho,0),odchylenieKmProc:Math.round((a.reduce((s,x)=>s+x.metry,0)/prawda-1)*1000)/10,bladSredniProc:Math.round(a.reduce((s,x)=>{const t=ludzie[x.i].wysilki.reduce((a,b)=>a+b,0);return s+Math.abs(x.metry/t-1)},0)/a.length*1000)/10,zamian:a.reduce((s,x)=>s+x.zamian,0),bledy:[...new Set(a.concat(per).map(x=>x.blad).filter(Boolean))],
      kolejnosci:{ile:per.length,wpisow:[...new Set(per.map(x=>x.wpisow))].sort(),metry:[Math.min(...per.map(x=>x.metry)),Math.max(...per.map(x=>x.metry))],prawda:ludzie[NAZWY.indexOf(n)].wysilki.reduce((a,b)=>a+b,0),bezPytania:per.filter(x=>x.cicho).length,przyklad:per.find(x=>x.cicho)?.kolejnosc??null}}]}))
  const s=k=>Object.values(sceny).reduce((a,x)=>a+x[k],0),razem={rada:RADA,bladSredniProc:Math.round(s('bladSredniProc')/NAZWY.length*10)/10,zawodnikow:g.length,zapisowZrodlowych:s('zapisow'),wysilkow:s('wysilkow'),wpisow:s('wpisow'),zawodnikowZeZlaLiczba:s('zle'),pytan:s('pytan'),pytanZbednych:s('pytanZbednych'),bezPytania:s('bezPytania'),kolejnosci:w.length-g.length}
  if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify({razem,sceny},null,1)+'\n')
  console.log(JSON.stringify(razem));for(const [n,x] of Object.entries(sceny))console.log(n.padEnd(58),JSON.stringify(x))
}
