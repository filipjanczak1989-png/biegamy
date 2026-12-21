import {isDeepStrictEqual} from 'node:util'
import {wyzwania} from '../odznaki.mjs'
import {DatabaseSync} from 'node:sqlite'
import {createHash} from 'node:crypto'
import {definicje,wymagaj} from './reguly.mjs'

// Projekt przejścia, wyłącznie rekordy oznaczone jako syntetyczne. Bez połączenia z Supabase.
// Oryginalny identyfikator zdarzenia jest częścią klucza. Korekta nie zastępuje historii.
export function probaMigracji(konta,zdarzenia){
  const db=new DatabaseSync(':memory:')
  try{
    db.exec(`CREATE TABLE mapy(org TEXT,uid TEXT,athlete TEXT,PRIMARY KEY(org,uid),UNIQUE(org,athlete));
      CREATE TABLE historia(org TEXT,athlete TEXT,rodzaj TEXT,id TEXT,dane TEXT,
        PRIMARY KEY(org,athlete,rodzaj,id), FOREIGN KEY(org,athlete) REFERENCES mapy(org,athlete));
      CREATE TABLE zgody(uid TEXT,id TEXT,nr INTEGER,dane TEXT,PRIMARY KEY(uid,id));
      CREATE UNIQUE INDEX aktywna ON zgody(uid,nr) WHERE json_extract(dane,'$.cofnieto') IS NULL;
      BEGIN IMMEDIATE`)
    const nazwa=x=>typeof x==='string'&&x.trim().length>0
    const mapy=db.prepare('INSERT INTO mapy VALUES(?,?,?)')
    for(const k of konta){
      wymagaj(k.proba===true&&[k.org,k.uid,k.athlete].every(nazwa))
      mapy.run(k.org,k.uid,k.athlete)
    }
    const uid=db.prepare('SELECT uid FROM mapy WHERE org=? AND athlete=?')
    const zapisz=db.prepare('INSERT OR IGNORE INTO historia VALUES(?,?,?,?,?)')
    const sprawdz=db.prepare('SELECT dane FROM historia WHERE org=? AND athlete=? AND rodzaj=? AND id=?')
    const zgoda=db.prepare('INSERT OR IGNORE INTO zgody VALUES(?,?,?,?)')
    const sprawdzZgode=db.prepare('SELECT dane FROM zgody WHERE uid=? AND id=?')
    const unikalne=new Map()
    const odznaki=new Set(definicje.map(b=>b.id))
    const archiwum=['tablica','wyzwanie','world','próba']
    const slady=new Map()
    for(const z of zdarzenia){
      wymagaj(z.proba===true&&nazwa(z.id)&&nazwa(z.uid)&&uid.get(z.org,z.athlete)?.uid===z.uid)
      wymagaj(['zgoda','aktywność','odznaka','decyzja',...archiwum].includes(z.rodzaj))
      const tekst=JSON.stringify(z.dane)
      wymagaj(isDeepStrictEqual(JSON.parse(tekst),z.dane))
      if(archiwum.includes(z.rodzaj)){
        const d=z.dane
        wymagaj(nazwa(d.klucz)&&Number.isSafeInteger(d.nr)&&d.nr>=1&&Number.isSafeInteger(d.czas))
        const k=JSON.stringify([z.org,z.athlete,z.rodzaj,d.klucz])
        if(!slady.has(k))slady.set(k,new Map())
        const slad=slady.get(k)
        wymagaj(!slad.has(d.nr)||slad.get(d.nr).id===z.id)
        slad.set(d.nr,z)
        if(z.rodzaj==='tablica')wymagaj(d.zasieg==='grupa'&&
          (d.nr===1?d.stan==='publikacja':['reakcja','wsparcie','wycofanie'].includes(d.stan)))
        if(z.rodzaj==='wyzwanie')wymagaj(d.nr===1&&wyzwania.some(w=>w.id===d.klucz&&w.od===d.od&&w.koniec===d.koniec&&w.km===d.km))
        if(z.rodzaj==='world')wymagaj(d.nr===1&&d.stan==='archiwum'&&d.zaliczono===false&&['gra','symulacja'].includes(d.zrodlo))
        if(z.rodzaj==='próba')wymagaj(odznaki.has(d.id)&&['import','mobilność'].includes(d.zrodlo)&&
          ['przyznana','unieważniona'].includes(d.status))
      }
      if(z.rodzaj==='odznaka')wymagaj(odznaki.has(z.dane.id)&&nazwa(z.dane.zrodlo))
      if(z.rodzaj==='zgoda'){
        const {nr,wersja,czas,cofnieto}=z.dane
        wymagaj(Number.isInteger(nr)&&nr>=1&&nr<=7&&nazwa(wersja)&&Number.isSafeInteger(czas)&&
          (cofnieto===null||Number.isSafeInteger(cofnieto)&&cofnieto>=czas))
        zgoda.run(z.uid,z.id,nr,tekst)
        wymagaj(sprawdzZgode.get(z.uid,z.id)?.dane===tekst)
        unikalne.set(JSON.stringify([z.uid,z.id]),tekst)
      }else{
        const args=[z.org,z.athlete,z.rodzaj,z.id]
        zapisz.run(...args,tekst)
        wymagaj(sprawdz.get(...args)?.dane===tekst)
        unikalne.set(JSON.stringify(args),tekst)
      }
    }
    for(const slad of slady.values()){
      for(let i=1;i<=slad.size;i++){
        const d=slad.get(i)?.dane,p=slad.get(i-1)?.dane
        wymagaj(d&&(!p||p.czas<=d.czas&&p.stan!=='wycofanie'))
        if(slad.get(i).rodzaj==='próba'&&p)wymagaj(p.id===d.id&&p.zrodlo===d.zrodlo)
      }
    }
    const kopia=new Map()
    for(const z of db.prepare('SELECT * FROM historia').all())kopia.set(JSON.stringify([z.org,z.athlete,z.rodzaj,z.id]),z.dane)
    for(const z of db.prepare('SELECT * FROM zgody').all())kopia.set(JSON.stringify([z.uid,z.id]),z.dane)
    const podpis=m=>createHash('sha256').update(JSON.stringify([...m].sort(([a],[b])=>a<b?-1:a>b?1:0))).digest('hex')
    const przed=podpis(unikalne),po=podpis(kopia)
    wymagaj(przed===po&&db.prepare('PRAGMA foreign_key_check').all().length===0)
    const bilans=db.prepare('SELECT org,rodzaj,count(*) AS ile FROM historia GROUP BY org,rodzaj ORDER BY org,rodzaj').all()
    db.exec('ROLLBACK')
    const pozostalo=db.prepare('SELECT (SELECT count(*) FROM historia)+(SELECT count(*) FROM zgody)+(SELECT count(*) FROM mapy) AS n').get().n
    wymagaj(pozostalo===0)
    return {przed,po,bilans,unikalne:kopia.size,powtorzenia:zdarzenia.length-kopia.size,pozostalo}
  }finally{db.close()}
}
