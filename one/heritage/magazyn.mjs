import {randomUUID} from 'node:crypto'
import {kluczDaty} from '../../supabase/functions/_shared/reguly-treningow.mjs'

const tabele=['osoby','relacje','wpisy','komentarze','pojedynki','cele','moderacja']
const warszawa=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Warsaw',year:'numeric',month:'2-digit',day:'2-digit'})
const kod=x=>JSON.stringify(x)
function wymagaj(ok,kod=409){
  if(!ok)throw Object.assign(Error('Niespójna strona lub migracja'),{kod})
}
// Jeden wiersz na obiekt. Pola wyszukiwane mają kolumny wyliczane i indeksy.
// Nie duplikujemy treści komentarzy ani zgłoszeń w rekordzie rodzica.
export function magazyn(db,{zegar,przerwij}){
  const symbolWpis=Symbol()
  const sql=new Map()
  function stmt(s){
    if(!sql.has(s))sql.set(s,db.prepare(s))
    return sql.get(s)
  }
  const get=(s,...a)=>stmt(s).get(...a)
  const run=(s,...a)=>stmt(s).run(...a)
  const wiersze=(s,...a)=>stmt(s).all(...a).map(r=>JSON.parse(r.dane))
  function dodaj(org,t,w,rodzic=null,importuj=false){
    const {komentarze,zgloszenia,...dane}=w
    wymagaj(typeof w.id==='string'&&w.id)
    const dzien=w.kiedy??w.wyslano
    const data=dzien==null?null:warszawa.format(dzien)
    const konflikt=importuj?'':'ON CONFLICT(org,id) DO UPDATE SET dane=excluded.dane,dzien=excluded.dzien'
    run('INSERT INTO hv_'+t+'(org,id,rodzic,dzien,dane) VALUES(?,?,?,?,?) '+konflikt,org,w.id,rodzic,data,kod(dane))
    for(const z of zgloszenia??[])run('INSERT OR IGNORE INTO hv_zgloszenia VALUES(?,?,?,?,?)',org,t,w.id,z.kto,kod(z))
    for(const c of komentarze??[])dodaj(org,'komentarze',c,w.id,importuj)
  }
  const zewnatrz=!db.isTransaction
  db.exec('SAVEPOINT przelacz_v')
  try{
    db.exec(`CREATE TABLE IF NOT EXISTS hv_migracje(org TEXT PRIMARY KEY,czas INTEGER);
      CREATE TABLE IF NOT EXISTS hv_zgloszenia(org TEXT,t TEXT,id TEXT,kto TEXT,dane TEXT,PRIMARY KEY(org,t,id,kto));
      CREATE TABLE IF NOT EXISTS hv_reakcje(org TEXT,wpis TEXT,kto TEXT,kiedy INTEGER,PRIMARY KEY(org,wpis,kto));
      CREATE TABLE IF NOT EXISTS hv_historia(org TEXT,id TEXT,nr INTEGER PRIMARY KEY,dane TEXT);
      CREATE INDEX IF NOT EXISTS hv_hist ON hv_historia(org,id,nr);
      CREATE TABLE IF NOT EXISTS heritage_zadania(org TEXT,kto TEXT,klucz TEXT,podpis TEXT,PRIMARY KEY(org,kto,klucz))`)
    for(const t of tabele)db.exec(`CREATE TABLE IF NOT EXISTS hv_${t}(
      nr INTEGER PRIMARY KEY AUTOINCREMENT,org TEXT NOT NULL,id TEXT NOT NULL,rodzic TEXT,dzien TEXT,
      dane TEXT NOT NULL CHECK(json_valid(dane)),autor TEXT AS (json_extract(dane,'$.autor')),
      od TEXT AS (json_extract(dane,'$.od')),adresat TEXT AS (json_extract(dane,'$.do')),
      typ TEXT AS (json_extract(dane,'$.typ')),stan TEXT AS (json_extract(dane,'$.stan')),
      UNIQUE(org,id));
      CREATE INDEX IF NOT EXISTS hv_${t}_str ON hv_${t}(org,nr)`)
    for(const t of ['wpisy','komentarze','pojedynki','relacje']){
      const a=['pojedynki','relacje'].includes(t)?'od':'autor'
      db.exec(`CREATE INDEX IF NOT EXISTS hv_${t}_dzien ON hv_${t}(org,${a},dzien)`)
      if(a==='od')db.exec(`CREATE INDEX IF NOT EXISTS hv_${t}_od ON hv_${t}(org,od,adresat,typ);
        CREATE INDEX IF NOT EXISTS hv_${t}_do ON hv_${t}(org,adresat,od,typ)`)
    }
    db.exec('CREATE INDEX IF NOT EXISTS hv_watek ON hv_komentarze(org,rodzic,nr)')
    if(get("SELECT 1 FROM sqlite_master WHERE name='heritage_grupy'")){
      for(const {org} of stmt('SELECT org FROM heritage_grupy EXCEPT SELECT org FROM hv_migracje').all()){
        const s=JSON.parse(get('SELECT stan FROM heritage_grupy WHERE org=?',org).stan)
        const ids=new Set(s.osoby.map(o=>o.id))
        for(const t of ['osoby','relacje','wpisy','pojedynki']){
          wymagaj(Array.isArray(s[t]))
          for(const w of t==='wpisy'?s[t].reverse():s[t]){
            if(t==='wpisy')wymagaj(ids.has(w.autor)&&w.komentarze.every(k=>ids.has(k.autor)))
            if(t==='relacje'||t==='pojedynki')wymagaj(ids.has(w.od)&&ids.has(w.do))
            if(t==='relacje'&&!w.id){w.stara=true;w.id=randomUUID()}
            dodaj(org,t,w,null,true)
            przerwij?.(t,w.id)
          }
        }
        for(const [id,c] of Object.entries(s.cele??{}))dodaj(org,'cele',{...c,id},null,true)
        for(const m of s.moderacja??[])dodaj(org,'moderacja',{id:randomUUID(),decyzja:m},m.id,true)
        run('INSERT INTO hv_migracje VALUES(?,?)',org,zegar())
      }
    }
    db.exec('RELEASE przelacz_v')
  }catch(e){db.exec(zewnatrz?'ROLLBACK':'ROLLBACK TO przelacz_v; RELEASE przelacz_v');throw e}

  function zakres({org,kto}){
    wymagaj([org,kto].every(x=>typeof x==='string'&&/^[a-z0-9_-]{1,48}$/.test(x)),403)
    const rekord=(t,id)=>wiersze('SELECT dane FROM hv_'+t+' WHERE org=? AND id=?',org,id??null)[0]
    const moje=(t,warunek='1',...a)=>wiersze('SELECT dane FROM hv_'+t+' WHERE org=? AND (od=? OR adresat=?) AND '+warunek,org,kto,kto,...a)
    const cel=rekord('cele',kto)
    if(cel)delete cel.id
    function stan(){
      return {osoby:[],relacje:[],wpisy:[],pojedynki:[],cele:cel?{[kto]:cel}:{}}
    }
    function uzupelnij(s,ids){
      const osoby=new Set([kto,...ids])
      for(const d of s.pojedynki){osoby.add(d.od);osoby.add(d.do)}
      for(const w of s.wpisy){
        osoby.add(w.autor)
        for(const k of w.komentarze)osoby.add(k.autor)
      }
      for(const id of osoby){
        const o=rekord('osoby',id)
        if(!o)continue
        s.osoby.push(o)
        if(id!==kto)s.relacje.push(...wiersze('SELECT dane FROM hv_relacje WHERE org=? AND od=? AND adresat=?',org,kto,id),
          ...wiersze('SELECT dane FROM hv_relacje WHERE org=? AND od=? AND adresat=?',org,id,kto))
      }
      return s
    }
    function raporty(t,w){
      if(w)w.zgloszenia=wiersze('SELECT dane FROM hv_zgloszenia WHERE org=? AND t=? AND id=?',org,t,w.id)
      return w
    }
    function doZmiany(q){
      const s=stan(),{typ,id}=q
      wymagaj(typeof id==='string'||id==null&&!['blok','przyjmij','anuluj','odrzuc','przelicz','wycofajZgode'].includes(typ),400)
      if(['zglos','usun','cofnij','komentarz','usunKomentarz','edytuj','reakcja','moderuj','poprawWynik','zostawWynik'].includes(typ)){
        const w=raporty('wpisy',rekord('wpisy',id))
        if(w){
          const c=q.komentarz&&raporty('komentarze',rekord('komentarze',q.komentarz))
          w.komentarze=c&&get('SELECT 1 FROM hv_komentarze WHERE org=? AND id=? AND rodzic=?',org,c.id,id)?[c]:[]
          s.wpisy=[w]
        }
      }
      if(typ==='profil'&&q.widok==='prywatny')s.pojedynki=moje('pojedynki',"stan IN ('oczekuje','trwa')")
      if(typ==='blok')s.pojedynki=moje('pojedynki','(od=? OR adresat=?)',id,id)
      if(typ==='pojedynek')s.pojedynki=wiersze("SELECT dane FROM hv_pojedynki WHERE org=? AND od=? AND (stan='oczekuje' OR dzien=?)",org,kto,kluczDaty(new Date(zegar())))
      if(['przyjmij','anuluj','odrzuc','przelicz','wycofajZgode'].includes(typ))s.pojedynki=moje('pojedynki','id=?',id)
      const blok=typ==='odblokuj'?rekord('relacje',id):null
      uzupelnij(s,[blok?.od===kto?blok.do:id])
      if(typ==='blok'&&s.relacje.some(r=>r.od===kto&&r.typ==='blok'&&r.do===id)){
        // Ponowienie pod nowym kluczem nie zmienia uchwytu dotychczasowej blokady.
        return {s,zapisz:()=>{}}
      }
      const przed=structuredClone(s)
      function zapisz(){
        for(const t of ['osoby','relacje','pojedynki','wpisy']){
          const stare=new Map(przed[t].map(x=>[x.id,x]))
          for(const w of s[t]){
            if(kod(stare.get(w.id))!==kod(w)){
              dodaj(org,t,w)
              if(t==='pojedynki')run('INSERT INTO hv_historia(org,id,dane) VALUES(?,?,?)',org,w.id,kod({czas:zegar(),stan:w.stan,a:w.a,b:w.b,wygrana:w.wygrana}))
            }
            stare.delete(w.id)
          }
          for(const id of stare.keys()){
            run('DELETE FROM hv_'+t+' WHERE org=? AND id=?',org,id)
            if(t==='wpisy'){
              run('DELETE FROM hv_komentarze WHERE org=? AND rodzic=?',org,id)
              run('DELETE FROM hv_reakcje WHERE org=? AND wpis=?',org,id)
            }
          }
        }
        if(typ==='usunKomentarz')run('DELETE FROM hv_komentarze WHERE org=? AND rodzic=? AND id=?',org,id,q.komentarz)
        if(typ==='cele')dodaj(org,'cele',{id:kto,...s.cele[kto]})
        if(typ==='reakcja'){
          if(q.brawo)run('INSERT OR IGNORE INTO hv_reakcje VALUES(?,?,?,?)',org,id,kto,zegar())
          else run('DELETE FROM hv_reakcje WHERE org=? AND wpis=? AND kto=?',org,id,kto)
        }
      }
      return {s,zapisz}
    }
    function licz(t){
      return get('SELECT count(*) n FROM hv_'+t+' WHERE org=? AND autor=? AND dzien=?',org,kto,kluczDaty(new Date(zegar()))).n
    }
    // Filtry widoczności oraz kotwica są częścią tego samego zapytania.
    function strona({lista='wpisy',po=null,szukaj='',id,tylkoWpis}={},wszystko=false){
      wymagaj(['osoby','wpisy','komentarze','pojedynki','blokady'].includes(lista)&&typeof szukaj==='string'&&szukaj.length<=64)
      const s=stan(),ids=[]
      const zakres=(alias,autor)=>`(${autor}=:ja OR (
        NOT EXISTS(SELECT 1 FROM hv_relacje r WHERE r.org=:org AND r.typ='blok' AND
         ((r.od=:ja AND r.adresat=${autor}) OR (r.od=${autor} AND r.adresat=:ja)))
        AND (json_extract(${alias}.dane,'$.widok')='publiczny' OR
        (json_extract(${alias}.dane,'$.widok')='znajomi' AND EXISTS(SELECT 1 FROM hv_relacje r WHERE r.org=:org AND r.typ='znajomi' AND
         ((r.od=:ja AND r.adresat=${autor}) OR (r.od=${autor} AND r.adresat=:ja)))))))`
      const profil=a=>`EXISTS(SELECT 1 FROM hv_osoby o WHERE o.org=:org AND o.id=${a} AND ${zakres('o',a)})`
      const tresc=`(x.autor=:ja OR NOT coalesce(json_extract(x.dane,'$.ukryty'),0)) AND ${profil('x.autor')}`
      const wpis=tresc+' AND '+zakres('x','x.autor')
      function okno(t,filtr,params={},odwrotnie=false,kursor=null){
        const args={org,ja:kto,...params}
        const baza=' FROM hv_'+t+' x WHERE x.org=:org AND '+filtr
        const znak=odwrotnie?'<':'>'
        let nr=odwrotnie?Number.MAX_SAFE_INTEGER:0
        if(kursor!=null){
          wymagaj(typeof kursor==='string')
          nr=get('SELECT x.nr'+baza+' AND x.id=:kotwica',{...args,kotwica:kursor})?.nr
          wymagaj(nr)
        }
        return wiersze('SELECT x.dane'+baza+' AND x.nr'+znak+':nr ORDER BY x.nr '+(odwrotnie?'DESC':'ASC')+' LIMIT 13',{...args,nr})
      }
      const fraza=szukaj.trim().toLocaleLowerCase('pl')
      if(wszystko||lista==='osoby'){
        ids.push(...okno('osoby','x.id<>:ja AND '+zakres('x','x.id')+" AND instr(hv_lower(json_extract(x.dane,'$.nazwa')),:f)",{f:fraza},false,po).map(o=>o.id))
      }
      const komentarze=(w,k)=>okno('komentarze',tresc+' AND x.rodzic=:w',{w},false,k)
      if(lista==='komentarze'&&id&&tylkoWpis===symbolWpis){
        wymagaj(typeof id==='string'&&get('SELECT 1 FROM hv_wpisy x WHERE x.org=:org AND x.id=:id AND '+wpis,{org,ja:kto,id}),404)
        return rekord('wpisy',id)
      }
      if(lista==='komentarze'){
        wymagaj(typeof id==='string'&&get('SELECT 1 FROM hv_wpisy x WHERE x.org=:org AND x.id=:id AND '+wpis,{org,ja:kto,id}))
        const w=rekord('wpisy',id)
        w.komentarze=komentarze(id,po)
        s.wpisy=[w]
      }else if(wszystko||lista==='wpisy'){
        s.wpisy=okno('wpisy',wpis+` AND (instr(hv_lower(json_extract(x.dane,'$.tresc')),:f)
          OR EXISTS(SELECT 1 FROM hv_osoby o WHERE o.org=:org AND o.id=x.autor AND instr(hv_lower(json_extract(o.dane,'$.nazwa')),:f)))`,{f:fraza},true,po)
        for(const w of s.wpisy){
          w.komentarze=komentarze(w.id,null)
          w.brawo=!!get('SELECT 1 FROM hv_reakcje WHERE org=? AND wpis=? AND kto=?',org,w.id,kto)
          w.brawa=get('SELECT count(*) n FROM hv_reakcje x WHERE x.org=:org AND x.wpis=:id AND '+profil('x.kto'),{org,id:w.id,ja:kto}).n
        }
      }
      if(wszystko||lista==='pojedynki'){
        s.pojedynki=okno('pojedynki','(x.od=:ja OR x.adresat=:ja) AND '+profil('x.od')+' AND '+profil('x.adresat'),{},true,po).reverse()
      }
      uzupelnij(s,ids)
      s.relacje=s.relacje.filter(r=>r.typ!=='blok')
      if(wszystko||lista==='osoby'||lista==='blokady')s.relacje.push(...okno('relacje',"x.od=:ja AND x.typ='blok'",{},false,lista==='blokady'?po:null))
      return s
    }
    function osobiste(skrzynka){
      const s=stan()
      s.pojedynki=moje('pojedynki')
      if(skrzynka){
        const mapa=new Map()
        for(const c of stmt(`SELECT w.id,w.dane,k.dane AS odp FROM hv_wpisy w JOIN hv_komentarze k
          ON k.org=w.org AND k.rodzic=w.id WHERE w.org=? AND w.autor=? AND k.autor<>?`).all(org,kto,kto)){
          if(!mapa.has(c.id))mapa.set(c.id,{...JSON.parse(c.dane),komentarze:[]})
          mapa.get(c.id).komentarze.push(JSON.parse(c.odp))
        }
        s.wpisy=[...mapa.values()]
      }
      return uzupelnij(s,moje('relacje').map(r=>r.od===kto?r.do:r.od))
    }
    function wygas(){
      const teraz=zegar()
      const lista=moje('pojedynki',"stan='oczekuje' AND json_extract(dane,'$.wygasa')<=?",teraz)
      for(const d of lista){
        d.stan='wygasł'
        dodaj(org,'pojedynki',d)
        run('INSERT INTO hv_historia(org,id,dane) VALUES(?,?,?)',org,d.id,kod({czas:teraz,stan:d.stan}))
      }
    }
    return {wpis:id=>strona({lista:"komentarze",id,tylkoWpis:symbolWpis}),strona,osobiste,doZmiany,licz,wygas}
  }
  db.function('hv_lower',v=>v?.toLocaleLowerCase('pl')??'')
  return zakres
}
