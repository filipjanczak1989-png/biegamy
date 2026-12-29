import {resolve} from 'node:path'
import {writeFileSync,readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
const lib=n=>import(resolve(process.env.ONE,'one',n+'.mjs'))
const {scena,ath,TERAZ}=await lib('migracja/swiat-probny'),{uid}=await lib('migracja/stara-probna')
const {otworzOne,wczytaj}=await lib('migracja/wczytaj')
const source=readFileSync(resolve(process.env.OLD,'zawodnik.html'),'utf8')
const line=source.split('\n').find(x=>x.includes('const body =')&&x.includes('voice-msg'))
const body=line.split('`')[1].replace('${path}','syntetyczne/wiadomosc-7.webm').replace('${duration}','11')
const s=scena(),zegar=()=>TERAZ+600000
try{
 s.pg.zapytaj("INSERT INTO messages(id,athlete_id,sender,body,sent_at) VALUES ('"+uid(890007)+"','"+ath('ala')+"','athlete',$v$"+body+"$v$,'2026-12-20T08:17:00Z');")
 const {paczka}=s.eksportuj(),katalog=s.nowy()
 await wczytaj({paczka,katalog,wlasciciel:ath('trener'),zegar})
 const o=otworzOne(katalog,{zegar}),db=new DatabaseSync(o.pliki.klub,{readOnly:true})
 try{
  const k=db.prepare('select konto from dawne_osoby where zrodlo=?').get(ath('ala')).konto
  const id=o.p.otworz(k,'biegamy','zawodnik')
  const rows=await o.historia.polecenie(id,o.p.kontekst(id).rewizja,{typ:'lista',rodzaj:'wiadomosc'})
  writeFileSync(resolve(process.env.RESULTS,'voice.json'),JSON.stringify({body,rows},null,2))
  o.p.zamknij(id)
 }finally{db.close();o.zamknij()}
}finally{s.zamknij()}
