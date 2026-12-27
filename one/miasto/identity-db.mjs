import {dziennikOne} from '../heritage/one.mjs'
import {randomUUID} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
// Wyłącznie konta próbne launchera. Archiwum kończy się przed wpisami One.
export const osoby=[
 ['Start','Bieg',0],['Maja','Bieg',0],['Igor','Bieg',64],['Leon','Bieg',410],
 ['Róża','Bieg',1200],['Iga','Triathlon',370],['Adam','Rower',188],['Ola','Siła',210],
 ['Witek','Bieg',86],['Trener Jan','Bieg',316],['Filip','Bieg',12],['Kasia','Bieg',15],['Jutrzenka','Bieg',5000]]
const miejsca=['Poznań','Warszawa','Kraków','Berlin','Praga','Lizbona','Tokio','Boston']
export function archiwum(i,n=osoby[i][2]){
 const lata=i===12?20:Math.max(1,Math.ceil(n/152)),koniec=Date.UTC(2026,i===8?4:10,29)
 const od=Date.UTC(2027-lata,0,1)
 return Array.from({length:n},(_,j)=>{
  const typ=osoby[i][1]==='Triathlon'?['Rower','Bieg','Pływanie'][j%3]:osoby[i][1]
  const start=typ==='Bieg'&&j>0&&j%57===0
  const metry=typ==='Siła'?null:typ==='Rower'?24000+j%15*2400:typ==='Pływanie'?1200+j%5*200:start?(i===4?51000:i===3?42195:10000):(4+j*7%11)*1000
  const utc=od+Math.floor((koniec-od)*j/n/3600000)*3600000
  return {utc,typ,metry,sekundy:metry?Math.round(metry*(typ==='Rower'?.15:typ==='Pływanie'?1.5:.315+j%31/1000)):3000,
   ...(start?{miejsce:miejsca[Math.floor(j/57)%8],start:true}:{}),demo:true}
 })
}
const publiczne=['alias','motto','dyscyplina','klub','cel']
const wolne=[...publiczne,'nazwisko','miasto','opis','wyzwanie','duma','ulubione','trener','rekord','akcent','okladka','styl','sciana','uklad','mapa']
export function identity(db,{wymagaj,p,rodzaje,demo=false,organizacja,obsada,spotkanie}){
 const dz=dziennikOne(db,p,Date.now,rodzaje)
 const paraKont=obsada?['filip','kasia']:['id10','id11']
 const dzien=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'})
 function dystanse(org){
  return p.zUczestnikami(org,paraKont,sesje=>{
   const wyniki=[]
   for(const {konto,sesja} of sesje){
    try{
     const z=dz.odczyt({id:sesja,rewizja:p.kontekst(sesja).rewizja})
     const b=[...new Map(z.zmiany.map(a=>[a.id,a])).values()].filter(a=>a.aktywna&&(obsada?dzien.format(a.utc)===spotkanie:a.utc===Date.UTC(2026,11,3,8)))
     if(b.length!==1||b[0].metry!==20000)return null
     wyniki.push({nazwa:obsada?.get(konto)??osoby[konto==='id10'?10:11][0],metry:b[0].metry})
    }catch{return null}
   }
   return wyniki.length===2?wyniki:null
  })
 }
 db.exec('CREATE TABLE IF NOT EXISTS heritage_identity(org TEXT,konto TEXT,wersja INTEGER,dane TEXT,PRIMARY KEY(org,konto))')
 const get=(org,konto)=>db.prepare('SELECT * FROM heritage_identity WHERE org=? AND konto=?').get(org,konto)
 const put=db.prepare('INSERT OR REPLACE INTO heritage_identity VALUES(?,?,?,?)')
 const buf=new Map()
 return (k,q)=>{
  wymagaj(typeof organizacja==='string'&&organizacja.length>0&&k.org===organizacja&&k.rola==='zawodnik'&&!k.zablokowane,403)
  const {org,konto}=k,i=obsada?-1:osoby.findIndex((_,j)=>konto==='id'+j)
  // Brak potwierdzonego dorosłego profilu demonstracyjnego zamyka publikację.
  const dorosly=i>0,para=paraKont.includes(konto)
  const tekst=(s,max=96)=>typeof s==='string'&&s.length<=max&&!/[<>@\p{Cc}]|https?:/iu.test(s)
  const w=get(org,konto),v=w?.wersja??0
  const d=w?JSON.parse(w.dane):{nr:randomUUID().slice(0,8).toUpperCase(),profil:{alias:obsada?.get(konto)??osoby[i]?.[0]??'Biegacz',dyscyplina:osoby[i]?.[1]??'Bieg'},wpisy:[],foto:{},widoczne:[]}
  const zapisz=()=>put.run(org,konto,v+1,JSON.stringify(d))
  const partner=paraKont.find(id=>id!==konto)
  if(q.op==='id-widok'){
   const obcy=q.kod?db.prepare("SELECT dane FROM heritage_identity WHERE org=? AND json_extract(dane,'$.kod')=?").get(org,q.kod):null
   wymagaj(!q.kod||obcy,404)
   const z=obcy?JSON.parse(obcy.dane):d
   return Object.fromEntries(z.widoczne.filter(a=>publiczne.includes(a)).map(a=>[a,z.profil[a]]))
  }
  if(q.op==='id-foto'){
   wymagaj(Object.hasOwn(d.foto,q.slot),404)
   return {jpeg:d.foto[q.slot]}
  }
  if(q.op==='id-czytaj'){
   if(!w)zapisz()
   const razem=para&&d.zgoda&&JSON.parse(get(org,partner)?.dane??'{}').zgoda===true
   return {...d,foto:Object.keys(d.foto),wersja:w?v:1,dorosly,para,...(para?{spotkanie:spotkanie??'2026-12-03'}:{}),razem:razem?dystanse(org):null,
    archiwum:!demo||i<0?[]:archiwum(i)}
  }
  wymagaj(w&&q.wersja===v,409)
  if(q.op==='id-zapisz'){
   wymagaj(q.profil&&Object.keys(q.profil).every(a=>wolne.includes(a)&&tekst(q.profil[a],a==='sciana'?800:120)))
   d.profil=q.profil
   // Zmiana tekstu nigdy nie aktualizuje milcząco udostępnionej karty.
   d.widoczne=[];delete d.kod
  }else if(q.op==='id-pokaz'){
   wymagaj(dorosly&&Array.isArray(q.pola)&&q.pola.length<=5&&q.pola.every(a=>publiczne.includes(a)&&d.profil[a]),403)
   d.widoczne=q.pola
   if(q.pola.length)d.kod=randomUUID()
   else delete d.kod
  }else if(q.op==='id-razem'){
   wymagaj(para&&typeof q.tak==='boolean',403)
   d.zgoda=q.tak
   if(!q.tak){
    const p=get(org,partner)
    if(p){const a=JSON.parse(p.dane);delete a.zgoda;put.run(org,partner,p.wersja+1,JSON.stringify(a))}
   }
  }else if(q.op==='id-dodaj'){
   const {data,nazwa,typ,opis,miejsce,sport}=q
   wymagaj(d.wpisy.length<250&&[nazwa,typ,opis,miejsce,sport].every(x=>tekst(x,180))&&nazwa.trim()&&
    /^\d{4}-\d\d-\d\d$/.test(data)&&Date.parse(data)<=Date.now()&&new Date(data).toISOString().slice(0,10)===data)
   d.wpisy.push({id:randomUUID(),data,nazwa,typ,opis,miejsce,sport})
  }else if(q.op==='id-usun'){
   d.wpisy=d.wpisy.filter(e=>e.id!==q.id);delete d.foto[q.id]
  }else if(q.op==='id-obraz'){
   wymagaj(['portret','tlo',...d.wpisy.map(e=>e.id)].includes(q.slot))
   const key=org+'/'+konto
   if(q.usun){delete d.foto[q.slot];buf.delete(key)}
   else{
    wymagaj(Object.keys(d.foto).length<10||Object.hasOwn(d.foto,q.slot))
    wymagaj(typeof q.czesc==='string'&&/^[A-Za-z0-9+/=]{1,2900}$/.test(q.czesc))
    const b=q.nr===0?{nr:0,slot:q.slot,v,id:randomUUID(),s:''}:buf.get(key)
    wymagaj(b&&b.nr===q.nr&&b.v===v&&b.slot===q.slot&&(!q.nr||q.id===b.id)&&q.nr<32,409)
    b.nr++;b.s+=q.czesc
    if(!q.koniec){
     buf.set(key,b)
     if(!q.nr)setTimeout(()=>{if(buf.get(key)===b)buf.delete(key)},120000).unref()
     return {id:b.id}
    }
    buf.delete(key)
    try{
     const raw=execFileSync(process.platform==='win32'?'python.exe':'python3',['-I',fileURLToPath(new URL('../heritage/jpeg.py',import.meta.url))],{input:Buffer.from(b.s,'base64'),timeout:3500,stdio:['pipe','pipe','ignore']})
     const a=JSON.parse(raw);wymagaj(a.width<=720&&a.height<=720&&a.data.length<160000)
     d.foto[q.slot]=a.data
    }catch{wymagaj(false,415)}
   }
  }else wymagaj(false)
  zapisz()
  return {wersja:v+1}
 }
}
