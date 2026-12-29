import {DatabaseSync} from 'node:sqlite'
import {writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
const [root,out]=process.argv.slice(2),lib=n=>import(resolve(root,'one',n+'.mjs'))
const {scena,TERAZ,ath}=await lib('migracja/swiat-probny'),{uid}=await lib('migracja/stara-probna')
const {otworzOne,wczytaj}=await lib('migracja/wczytaj'),{rozlicz}=await lib('migracja/rozliczenie'),{licznik}=await lib('migracja/licznik')
mkdirSync(out)
const save=(name,data)=>writeFileSync(resolve(out,name+'.json'),JSON.stringify(data,null,2))
const zegar=()=>TERAZ+600000,sha=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim()
const s=scena(),q=x=>s.pg.zapytaj(x),katalog=s.nowy()
try{
 const cases=[]
 for(const [a,who] of ['ala','bartek'].entries()){
  const account=ath(who)
  for(const [i,[src,day,h,km,sec]] of [
    ['manual',12,6,7.313,2597],['strava',13,8,5,1487],['intervals',14,7,10,3481],
    ['manual',15,6,5.001,1700],['manual',15,19,5.001,1700],
    ['strava',16,9,6.42,2100],['intervals',16,9,6.42,2100],
    ['manual',17,12,1.005,299],['manual',18,8,4.257,1337],['intervals',18,8,4.257,1337]].entries()){
   if(i===9&&process.argv[4]==='single')continue
   const id=uid(810000+a*100+i),ext=src==='manual'?null:src==='intervals'?'i'+(8500000+a*100+i):String(760000+a*100+i)
   const stamp='2026-12-'+day+'T'+String(h).padStart(2,'0')+':00:00Z'
   const item={id,athlete_id:account,source:src,external_source:src==='manual'?'app':src,external_id:ext,external_type:ext?'Run':null,training_type:i===7?'Start':'Tempo',logged_at:stamp,created_at:new Date(Date.parse(stamp)+4000000).toISOString(),distance_km:km,duration:new Date(sec*1000).toISOString().slice(11,19),comment:'J5-note-'+id,coach_comment:'J5-coach-'+id,attachment_url:'https://synthetic.invalid/'+id+'.png',calories:523,feel:'good',heart_rate:144,casual_effort:i===7?'true':null,splits:JSON.stringify([{meters:500,seconds:148},{meters:Math.round(km*1000)-500,seconds:sec-148}]),icu_load:src==='intervals'?'47':null}
   if(src==='intervals')Object.assign(item,{icu_zrodlo:'GARMIN_CONNECT',icu_urzadzenie:'Test 5'})
   q("insert into training_logs select * from json_populate_record(null::training_logs,$d$"+JSON.stringify(item)+"$d$);")
   cases.push({who,i,id,src,ext,meters:Math.round(km*1000),sec,day:stamp.slice(0,10)})
  }
 }
 const before=q("select id,athlete_id,logged_at,distance_km,duration,source,external_id,training_type,comment,coach_comment,attachment_url,feel,casual_effort,calories,heart_rate,splits,icu_load from training_logs where id in ("+cases.map(x=>"'"+x.id+"'").join(',')+") order by id")
 save('source',{sha,before,cases})
 const {paczka}=s.eksportuj(),args={paczka,katalog,wlasciciel:ath('trener'),zegar}
 save('export',paczka.dane.training_logs.filter(x=>cases.some(t=>t.id===x.id)))
 save('oldCounters',paczka.wyliczenia)
 for(const phase of ['first','decision','repeat']){
  if(phase==='decision'){const service=otworzOne(katalog,{zegar}),db=new DatabaseSync(service.pliki.klub,{readOnly:true});try{const k=db.prepare('select konto from dawne_osoby where zrodlo=?').get(ath('bartek')).konto;const id=service.p.otworz(k,'biegamy','zawodnik');await service.historia.polecenie(id,service.p.kontekst(id).rewizja,{typ:'decyzja',trener:false});service.p.zamknij(id)}finally{db.close();service.zamknij()}}
  const report=phase==='decision'?{}:await wczytaj(args)
  const audit=rozlicz({paczka,katalog})
  save(phase+'-audit',{ok:audit.ok,liczby:audit.liczby,problemy:audit.problemy,db:report.dziennik})
  try{save(phase+'-campaign',licznik(args).raport)}catch(e){save(phase+'-campaign',{error:e.message})}
  const o=otworzOne(katalog,{zegar}),db=new DatabaseSync(o.pliki.klub,{readOnly:true})
  try{
   for(const who of ['ala','bartek']){
    const k=db.prepare('select konto from dawne_osoby where zrodlo=?').get(ath(who)).konto
    const list=sql=>db.prepare(sql+' where konto=?').all(k)
    const ledger=list('select id,dzien,stan,dane from dawne').map(x=>({...x,dane:JSON.parse(x.dane)})).filter(x=>x.dane.skad&&x.dane.metry).map(x=>({id:x.id,dzien:x.dzien,status:x.stan,meters:x.dane.metry,reason:x.dane.powod,source:x.dane.skad,type:x.dane.typ}))
    const old=list('select id,dzien,stan,dane from dawne').filter(x=>cases.some(t=>t.id===x.id)).map(x=>({...x,dane:JSON.parse(x.dane)}))
    const journal=list('select id,dostawca,zapis from przyjete_importy').map(x=>JSON.parse(x.zapis))
    const sid=o.p.otworz(k,'biegamy','zawodnik')
    const result={old,ledger,journal,city:await o.historia.akcje({org:'biegamy',konto:k})}
    try{
     for(const name of ['analiza','rekordyOsoby','treningi']){
      try{result[name]=await (name==='treningi'?o.uslugi.rozmowy:o.uslugi.trener)[name](o.p,sid,{})}catch(e){result[name]={error:e.message}}
     }
    }finally{o.p.zamknij(sid)}
    save(phase+'-'+who,result)
   }
  }finally{db.close();o.zamknij()}
 }
}finally{s.zamknij()}
