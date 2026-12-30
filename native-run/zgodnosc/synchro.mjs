// Synchronizacja od końca do końca: prawdziwa kolejka telefonu (Kotlin, osobny proces, prawdziwe pliki) i prawdziwy serwer One, a między nimi zawodna sieć.
//   node native-run/zgodnosc/synchro.mjs <silnik.jar> [ziarna=3] [wynik.json]
// Sieć gubi żądania i odpowiedzi, dostarcza je podwójnie i spóźnione, ucina, podmienia na stronę operatora. Telefon jest zabijany w dowolnej chwili, One restartowane.
// Na końcu dziennik One musi mieć dokładnie to, na co człowiek się zgodził: każdy bieg raz, co do metra, i ani jednego więcej.
import http from 'node:http'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdtempSync,writeFileSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {wiersz} from '../kontrakt/zdarzenia.mjs'
import {srodowisko} from '../../one/convergence/srodowisko.mjs'
import {UJAWNIENIE} from '../../one/convergence/bieg-z-telefonu.mjs'

const [jar,ileZiaren='3',plikWyniku]=process.argv.slice(2),wyniki=[]
if(!jar)throw Error('Podaj plik jar silnika.')
const los=z=>()=>{z=z+0x6D2B79F5|0;let t=Math.imul(z^z>>>15,1|z);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const sesja=(z,i)=>[z,i].map(x=>x.toString(16).padStart(8,'0')).join('-0000-4000-8000-0000').slice(0,36)
const jvm=(...a)=>new Promise(ok=>{
  const p=spawn('java',['-Xmx256m','-Dfile.encoding=UTF-8','-Dstdout.encoding=UTF-8','-cp',jar,'SynchroKt',...a],{stdio:['ignore','pipe','pipe']});let o='',e=''
  p.stdout.on('data',x=>o+=x);p.stderr.on('data',x=>e+=x);p.on('close',kod=>ok({kod,o:o.trim(),e}))
})
const dobrze=async(...a)=>{const r=await jvm(...a);assert.equal(r.kod,0,r.e);return r.o}
function dziennik(s,utc,sekund,krok){
  const w=[{v:1,sesja:s,nr:1,t:0,typ:'start',utc,wlasciciel:'lokalny',uruchomienie:'u1',rodzaj:'Bieg',plan:null,aplikacja:'0.3-lab'}]
  for(let i=1;i<=sekund;i++)w.push({v:1,sesja:s,nr:i+1,t:i*1000,typ:'polozenie',lat:+(52+i*krok/111195).toFixed(7),lon:17,dokl:5})
  return [...w,{v:1,sesja:s,nr:sekund+2,t:(sekund+1)*1000,typ:'zakoncz',utc:utc+(sekund+1)*1000}].map(wiersz).join('')
}
async function przebieg(ziarno){
  const r=los(ziarno),sprzatanie=[],s=srodowisko({after:f=>sprzatanie.unshift(f)},{docelowy:true,telefonBiegu:{}}),k=mkdtempSync(join(tmpdir(),'telefon-'))
  sprzatanie.push(()=>rmSync(k,{recursive:true,force:true}))
  const licz={zadan:0,przed:0,po:0,zajete:0,podwojnie:0,uciete:0,obca:0,spoznione:0,zabitych:0,restartow:0}
  let burza=true;const stare=[],nieprzewidziane=[]
  const doOne=(naglowki,tresc)=>new Promise((ok,zle)=>{
    const u=new URL(s.adres()),q=http.request({host:u.hostname,port:u.port,path:'/v1/bieg-z-telefonu',method:'POST',agent:false,headers:{'content-type':'application/json','content-length':tresc.length,...(naglowki.authorization?{authorization:naglowki.authorization}:{})}},o=>{const b=[];o.on('data',x=>b.push(x));o.on('end',()=>ok({kod:o.statusCode,b:Buffer.concat(b)}));o.on('error',zle)})
    q.on('error',zle);q.end(tresc)
  })
  const siec=http.createServer((req,res)=>{
    const b=[];req.on('error',()=>{});res.on('error',()=>{})
    req.on('data',x=>b.push(x)).on('end',async()=>{
      const tresc=Buffer.concat(b),x=burza?r():1,zerwij=()=>req.socket.destroy();licz.zadan++
      if(tresc.length!==+req.headers['content-length'])return zerwij()
      stare.push([req.headers,tresc])
      try{
        if(x<.15){licz.przed++;return zerwij()}
        if(x<.22){licz.zajete++;return res.writeHead(503).end()}
        if(x<.27){licz.obca++;return res.writeHead(200,{'content-type':'text/html'}).end('<html>Zaloguj się do sieci hotelu</html>')}
        const o=await doOne(req.headers,tresc)
        if(o.kod>=500)nieprzewidziane.push(o.kod)
        if(x<.45){licz.po++;return zerwij()}
        if(x<.55){licz.podwojnie++;await doOne(req.headers,tresc)}
        if(x<.62){licz.uciete++;res.writeHead(200,{'content-length':o.b.length});res.write(o.b.subarray(0,o.b.length>>1));return setTimeout(zerwij,5)}
        // Dawne żądanie dociera jeszcze raz, już po następnych.
        if(x<.75){licz.spoznione++;await doOne(...stare[Math.floor(r()*stare.length)])}
        res.writeHead(o.kod,{'content-type':'application/json'}).end(o.b)
      }catch{zerwij()}
    })
  })
  await new Promise(ok=>siec.listen(0,'127.0.0.1',ok))
  sprzatanie.unshift(()=>new Promise(ok=>{siec.close(ok);siec.closeAllConnections()}))
  try{
    await s.start()
    const zetony={};for(const id of ['aga','ola'])zetony[id]=await s.zarejestruj(id,id==='aga'?'Aga':'Ola')
    await s.toz(zetony.aga,{typ:'zaloz',id:'studio',nazwa:'Studio',rodzaj:'studio',klucz:'o'})
    await s.cmd(zetony.aga,'studio','wlasciciel',{typ:'zapros',konto:'ola',rola:'zawodnik',klucz:'z'})
    await s.toz(zetony.ola,{typ:'odpowiedz',org:'studio',rola:'zawodnik',tak:true,klucz:'oo'})
    const wejdz=async()=>(await s.toz(await s.zetonDla('sub-ola'),{typ:'wejdz',org:'studio',rola:'zawodnik'})).sesja
    const adres='http://127.0.0.1:'+siec.address().port,biegi=[]
    for(let i=0;i<14;i++){
      const b={sesja:sesja(ziarno,i),sekund:120+Math.floor(r()*400),krok:2+r()*2}
      writeFileSync(join(k,b.sesja+'.dziennik'),dziennik(b.sesja,Date.now()-(i+2)*86400000,b.sekund,b.krok));biegi.push(b)
    }
    // Kod działa raz, więc po zgubionej odpowiedzi człowiek tworzy nowy. Tak samo jest w życiu.
    let polaczen=0
    for(;;){const kod=(await s.ok('telefonBiegu',{typ:'kod',ujawnienie:UJAWNIENIE.wersja},await wejdz())).kod;polaczen++;assert.ok(polaczen<=5);if((await jvm(k,'polacz',adres,kod)).kod===0)break}
    const wyslane=biegi.slice(0,11),lokalne=biegi.slice(11),wycofane=[],ids=l=>l.map(b=>b.sesja)
    await dobrze(k,'zgoda',...ids(wyslane))
    for(let tura=0;tura<9;tura++){
      const zabij=r()<.7,w=await jvm(k,'tury','3',...(zabij?[String(150+Math.floor(r()*1100))]:[]))
      if(w.kod===137)licz.zabitych++;else assert.equal(w.kod,0,w.e)
      if(tura%3===1){const b=wyslane.find(b=>!wycofane.includes(b)&&r()<.35);if(b){wycofane.push(b);await dobrze(k,'wycofaj',b.sesja)}}
      if(tura%4===2){await s.stop();await s.start();licz.restartow++}
    }
    burza=false
    const stany=new Map(JSON.parse(await dobrze(k,'tury','30')).map(x=>[x.sesja,x]))
    // Najgorszy przypadek na koniec: wszystkie dawne żądania dochodzą jeszcze raz, w przypadkowej kolejności.
    for(const q of stare.filter(q=>q[0].authorization).sort(()=>r()-.5).slice(0,100)){const o=await doOne(...q);if(o.kod>=500)nieprzewidziane.push(o.kod)}
    const maja=wyslane.filter(b=>!wycofane.includes(b)),d=await s.ok('porownaj',{},await wejdz())
    assert.deepEqual(d.wpisy.map(w=>w.id).sort(),ids(maja).sort(),'dokładnie biegi ze zgodą, każdy raz')
    for(const b of maja)assert.equal(stany.get(b.sesja)?.stan,'potwierdzony',JSON.stringify(stany.get(b.sesja)))
    for(const b of wycofane)assert.equal(stany.get(b.sesja)?.stan,'wycofany',JSON.stringify(stany.get(b.sesja)))
    for(const b of lokalne)assert.equal(stany.get(b.sesja),undefined,'bieg bez zgody nie trafia nawet do kolejki')
    // Suma liczona niezależnie od Kotlina: metry z położeń, zaokrąglone jak w kontrakcie, z tolerancją filtra na sam początek i koniec.
    const suma=d.wpisy.reduce((a,w)=>a+w.metry,0);assert.equal(d.raport.metry,suma)
    for(const b of maja){const w=d.wpisy.find(w=>w.id===b.sesja),oczek=b.sekund*b.krok;assert.ok(Math.abs(w.metry-oczek)<=Math.max(15,oczek*.02),w.metry+' zamiast '+oczek)}
    const wSieci=Buffer.concat(stare.map(x=>x[1])).toString()
    for(const x of ['"lat"','polozenie','lokalny',...ids(lokalne)])assert.ok(!wSieci.includes(x),'w sieci widać '+x)
    assert.deepEqual(nieprzewidziane,[]);assert.deepEqual(s.nieprzewidziane,[])
    for(const b of maja)assert.ok(readFileSync(join(k,b.sesja+'.dziennik')).length>1000,'dziennik zostaje po potwierdzeniu')
    return {ziarno,ok:true,wOne:maja.length,wycofanych:wycofane.length,bezZgody:lokalne.length,metry:suma,...licz}
  }catch(e){return {ziarno,ok:false,blad:String(e.message).slice(0,600),...licz}}
  finally{for(const f of sprzatanie)await f()}
}
for(let z=1;z<=+ileZiaren;z++){const w=await przebieg(z);wyniki.push(w);console.log(JSON.stringify(w))}
const dobrych=wyniki.filter(w=>w.ok).length
if(plikWyniku)writeFileSync(plikWyniku,JSON.stringify({dobrych,razem:wyniki.length,wyniki},null,1))
console.log(dobrych+'/'+wyniki.length)
process.exit(dobrych===wyniki.length?0:1)
