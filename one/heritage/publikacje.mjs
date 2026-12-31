import {media} from './media.mjs'
function wymagaj(ok,kod=403){
  if(!ok)throw Object.assign(Error('Niedostępna publikacja'),{kod})
}
const jpeg=b=>Buffer.from(b).toString('base64')

// Jawne upoważnienie operatora laboratorium oprócz bieżącej roli Genesis.
// Brak przydziału lub brak Genesis zamyka kolejkę.
export function nadzor(g,tozsamosc,przydzial,tylkoFoto=false){
  return {...tozsamosc,oslona(p){
    const platforma=tozsamosc.oslona(p)
    return {...platforma,moderator(id){
      const u=platforma.genesis.sprawdz(id)
      const {konto,org,rola}=u
      wymagaj(['wlasciciel','administrator'].includes(rola)&&
        g.moze({konto,org,rola,akcja:rola==='wlasciciel'?'org.zarzadzaj':'org.konfiguruj'}).ok&&przydzial({konto,org,rola})===true)
      return {...u,tylkoFoto}
    }}
  }}
}
export function publikacje(db,p,one,grupa){
  function moderator(s){
    const k=p.kontekst(s.id),u=p.moderator?.(s.id)
    wymagaj(u&&k.rewizja===s.rewizja&&k.org===u.org&&k.konto===u.konto&&k.rola===u.rola&&
      !k.zablokowane&&k.wygasa>Date.now())
    return u
  }
  // Konto pochodzi z bieżącej sesji. Klient nie podaje klucza profilu.
  const awatar=k=>'awatar:'+k
  const profil=db.prepare('SELECT dane FROM hv_osoby WHERE org=? AND id=?')
  const pliki=media(db,{
    istnieje:(org,id)=>id.startsWith('awatar:')?!!profil.get(org,id.slice(7)):!!db.prepare('SELECT 1 FROM hv_wpisy WHERE org=? AND id=?').get(org,id),
    moderator:(s,org)=>moderator(s).org===org,
    dostep(s,wpis){
      const k=one.dostep(s)
      if(wpis===awatar(k.konto)){
        const o=profil.get(k.org,k.konto)
        wymagaj(o)
        return {...k,wpis,autor:k.konto,widoczny:true,publikacja:true,widok:JSON.parse(o.dane).widok}
      }
      const w=grupa.wpis({org:k.org,kto:k.konto},wpis)
      return {...k,wpis,autor:w.autor,widoczny:true,publikacja:!w.ukryty&&w.rodzaj==='tekst',
        wersja:w.rewizja??0,widok:w.widok}
    }
  })
  db.exec(`CREATE TRIGGER IF NOT EXISTS hv_usun_obraz AFTER DELETE ON hv_wpisy BEGIN
    UPDATE hv_media SET obraz=NULL,mini=NULL,hash=NULL,stan='usunięte' WHERE org=OLD.org AND wpis=OLD.id;
    END;`)
  const stan=db.prepare("SELECT id,stan FROM hv_media WHERE org=? AND wpis=? AND stan IN ('oczekuje','zatwierdzone')")
  // Jeden odczyt statusów dla całej widocznej strony, bez pobierania plików.
  const statusy=db.prepare(`SELECT wpis,id,stan FROM hv_media WHERE org=? AND wpis IN
    (SELECT value FROM json_each(?)) AND stan IN ('oczekuje','zatwierdzone')`)
  function oznacz(k,lista){
    // Wyłącznie dla osób z już autoryzowanej strony. Nie ma wyszukiwania po cudzym ID.
    if(lista.osoby?.length||lista.wpisy?.length){
      const osoby=new Map((lista.osoby??[]).map(o=>[o.id,o]))
      const widoczni=new Set([...osoby.keys(),...(lista.wpisy??[]).map(w=>w.autor)])
      const rows=db.prepare(`SELECT autor,id,stan,mini FROM hv_media WHERE org=? AND wpis='awatar:'||autor
        AND autor IN (SELECT value FROM json_each(?))
        AND (stan='zatwierdzone' OR (autor=? AND stan='oczekuje'))`)
        .all(k.org,JSON.stringify([...widoczni]),k.konto)
      for(const r of rows){
        const o=osoby.get(r.autor)
        if(r.stan==='zatwierdzone')for(const w of lista.wpisy??[])if(w.autor===r.autor)w.awatar=jpeg(r.mini)
        if(!o)continue
        o.awatar=jpeg(r.mini)
        if(r.autor===k.konto){o.awatarStan=r.stan;o.awatarId=r.id}
      }
    }
    if(!lista.wpisy?.length)return lista
    const indeks=new Map(statusy.all(k.org,JSON.stringify(lista.wpisy.map(w=>w.id))).map(r=>[r.wpis,r]))
    for(const w of lista.wpisy??[]){
      const r=indeks.get(w.id)
      if(r&&(w.autor===k.konto||r.stan==='zatwierdzone')){
        w.zdjecie=r.stan
        if(w.autor===k.konto)w.fotoId=r.id
      }
    }
    return lista
  }
  // Sprawdzaj bieżącą publikację także po pobraniu kolejki przez moderatora.
  const oczekujace=` FROM hv_media f LEFT JOIN hv_wpisy w ON w.org=f.org AND w.id=f.wpis AND w.autor=f.autor
    WHERE f.org=? AND f.stan='oczekuje' AND (
      (f.wpis='awatar:'||f.autor AND EXISTS(SELECT 1 FROM hv_osoby o WHERE o.org=f.org AND o.id=f.autor))
      OR (json_extract(w.dane,'$.widok') IN ('publiczny','znajomi')
    AND NOT coalesce(json_extract(w.dane,'$.ukryty'),0)))`
  // Historia należy do autora konkretnego obiektu, także komentarza pod cudzym wpisem.
  const historia=` FROM hv_moderacja m
    LEFT JOIN hv_wpisy w ON m.org=w.org AND m.rodzic=w.id
    LEFT JOIN hv_komentarze c ON m.org=c.org AND c.id=json_extract(m.dane,'$.decyzja.komentarz')
    LEFT JOIN hv_media f ON m.org=f.org AND f.id=json_extract(m.dane,'$.foto')
    WHERE m.org=? AND CASE WHEN json_extract(m.dane,'$.foto') IS NOT NULL THEN f.autor
      WHEN json_extract(m.dane,'$.decyzja.komentarz') IS NOT NULL THEN c.autor ELSE w.autor END=?`
  const najnowsza=`NOT EXISTS(SELECT 1 FROM hv_moderacja n WHERE n.org=m.org AND n.rodzic=m.rodzic
    AND n.nr>m.nr AND json_extract(n.dane,'$.decyzja.komentarz') IS json_extract(m.dane,'$.decyzja.komentarz'))`
  function decyzje(s,q){
    const {org,konto}=one.dostep(s)
    const po=q.po??0
    wymagaj(Number.isSafeInteger(po)&&po>=0,400)
    if(q.typ==='odwolanie'){
      wymagaj(typeof q.id==='string'&&['Pomyłka','Pominięty kontekst','Niewłaściwa zasada'].includes(q.powod),400)
      const r=db.prepare(`UPDATE hv_moderacja SET dane=json_set(dane,'$.odwolanie',json(?))
        WHERE nr IN (SELECT m.nr ${historia} AND m.id=? AND ${najnowsza}
          AND json_extract(m.dane,'$.odwolanie') IS NULL
          AND (json_extract(m.dane,'$.tak')=0 OR json_extract(m.dane,'$.decyzja.ukryty')=1)
          AND (f.id IS NOT NULL OR json_extract(w.dane,'$.widok')<>'prywatny'))`)
        .run(JSON.stringify({powod:q.powod,czas:Date.now()}),org,konto,q.id)
      wymagaj(r.changes===1,409)
      return {ok:true}
    }
    return db.prepare(`SELECT m.id,m.dane,${najnowsza} ostatnia,json_extract(w.dane,'$.widok') widok
      ${historia} ORDER BY m.nr DESC LIMIT 20 OFFSET ?`).all(org,konto,po).map(r=>{
      const {decyzja:d,foto,tak,powod,czas,odwolanie}=JSON.parse(r.dane)
      const ukryty=foto?!tak:d.ukryty
      return {id:r.id,typ:foto?'Zdjęcie':d.komentarz?'Komentarz':'Wpis',ukryty,
        czas:czas??d?.czas,powod:powod??d?.powod,odwolanie:odwolanie&&{...odwolanie,
          wynik:odwolanie.wynik&&{uznano:odwolanie.wynik.uznano,powod:odwolanie.wynik.powod,czas:odwolanie.wynik.czas}},
        mozna:!!(r.ostatnia&&ukryty&&!odwolanie&&(foto||r.widok!=='prywatny'))}
    })
  }
  const pola={mojeDecyzje:['po'],odwolanie:['id','powod'],rozpatrzFoto:['id','uznano','powod'],dodajFoto:['id','klucz','jpeg'],usunFoto:['id','foto'],pokazFoto:['id','mini'],
    uprawnienia:[],kolejka:['po'],decyzja:['id','komentarz','nr','ukryty','powod','wersja'],ocenFoto:['id','tak','powod']}
  const dostepne=new Set(Object.keys(pola))
  const aktywne=new Map()
  let dekodery=0
  async function wykonaj(s,q){
    const {typ}=q
    let {id}=q
    wymagaj(Object.keys(q).every(k=>k==='typ'||pola[typ].includes(k)),400)
    if(['mojeDecyzje','odwolanie'].includes(typ))return decyzje(s,q)
    if(typ==='uprawnienia'){
      try{moderator(s);return {moderacja:true}}catch{return {moderacja:false}}
    }
    if(['dodajFoto','usunFoto','pokazFoto'].includes(typ)){
      const k=one.dostep(s)
      wymagaj(typeof id==='string'&&!id.startsWith('awatar:'),400)
      const portret=id==='@awatar'
      if(portret)id=awatar(k.konto)
      if(typ==='dodajFoto'){
        const m=one.odczyt(s)
        wymagaj(grupa.czytaj({org:k.org,kto:k.konto,migawka:m,sprawdz:m.sprawdzAktualnosc}).mozePisac)
        wymagaj(typeof q.jpeg==='string'&&q.jpeg.length<=1398104,413)
        const bytes=Buffer.from(q.jpeg,'base64')
        wymagaj(bytes.toString('base64')===q.jpeg&&bytes.length<=1048576,415)
        wymagaj(dekodery<2,429)
        const foto=pliki.rozpocznij(s,id,q.klucz)
        aktywne.set(foto,(aktywne.get(foto)??0)+1)
        dekodery++
        try{await pliki.wyslij(s,id,foto,'image/jpeg',bytes)}
        finally{
          dekodery--
          if(aktywne.get(foto)>1)aktywne.set(foto,aktywne.get(foto)-1)
          else{
            aktywne.delete(foto)
            db.prepare("DELETE FROM hv_media WHERE org=? AND id=? AND stan='szkic'").run(k.org,foto)
          }
        }
        return {stan:stan.get(k.org,id)?.stan}
      }
      const w=portret?{autor:k.konto}:grupa.wpis({org:k.org,kto:k.konto},id)
      const r=stan.get(k.org,id)
      wymagaj(r,404)
      if(typ==='usunFoto'){
        wymagaj(w.autor===k.konto&&q.foto===r.id)
        pliki.wycofaj(s,id,r.id)
        return {usunieto:true}
      }
      if(w.autor===k.konto&&r.stan==='oczekuje'){
        const kol=q.mini?'mini':'obraz'
        return {jpeg:jpeg(db.prepare('SELECT '+kol+' b FROM hv_media WHERE org=? AND id=?').get(k.org,r.id).b)}
      }
      return {jpeg:jpeg(pliki.czytaj(s,id,q.mini===true).bytes)}
    }
    const {org,konto,tylkoFoto,rola}=moderator(s)
    const powodFoto=q.powod?.trim?.()
    const oczekuje=` FROM hv_moderacja m JOIN hv_media f ON f.org=m.org AND f.id=json_extract(m.dane,'$.foto')
      WHERE m.org=? AND f.autor<>? AND json_extract(m.dane,'$.konto')<>?
      AND json_extract(m.dane,'$.odwolanie.czas') IS NOT NULL AND json_extract(m.dane,'$.odwolanie.wynik') IS NULL`
    if(typ==='rozpatrzFoto'){
      wymagaj(typeof id==='string'&&typeof q.uznano==='boolean'&&powodFoto&&powodFoto.length<=280,400)
      const wynik={uznano:q.uznano,powod:powodFoto,czas:Date.now(),kto:konto}
      wymagaj(db.prepare(`UPDATE hv_moderacja SET dane=json_set(dane,'$.odwolanie.wynik',json(?))
        WHERE nr IN (SELECT m.nr ${oczekuje} AND m.id=?)`).run(JSON.stringify(wynik),org,konto,konto,id).changes===1,409)
      return {ok:true}
    }
    if(typ==='ocenFoto'){
      wymagaj(q.powod===undefined||powodFoto&&powodFoto.length<=280,400)
      wymagaj(typeof q.tak==='boolean'&&typeof id==='string',400)
      const w=db.prepare('SELECT f.autor'+oczekujace+' AND f.id=?').get(org,id)
      wymagaj(w&&w.autor!==konto)
      db.exec('BEGIN IMMEDIATE')
      try{
        if(q.tak)pliki.zatwierdz(s,org,id)
        else db.prepare("UPDATE hv_media SET obraz=NULL,mini=NULL,hash=NULL,stan='usunięte' WHERE org=? AND id=?").run(org,id)
        db.prepare('INSERT INTO hv_moderacja(org,id,rodzic,dane) VALUES(?,?,?,?)')
          .run(org,crypto.randomUUID(),id,JSON.stringify({foto:id,tak:q.tak,powod:powodFoto,konto,rola,czas:Date.now()}))
        moderator(s)
        db.exec('COMMIT')
      }catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
      return {ok:true}
    }
    if(typ==='decyzja'){
      wymagaj(!tylkoFoto)
      const {komentarz=null,ukryty,powod,nr}=q
      const w=db.prepare("SELECT dane FROM hv_wpisy WHERE org=? AND id=?").get(org,id)
      wymagaj(w&&JSON.parse(w.dane).widok!=='prywatny'&&(JSON.parse(w.dane).rewizja??0)===q.wersja,409)
      grupa.moderuj(()=>moderator(s).konto,{org,id,komentarz,ukryty,powod,nr})
      return {ok:true}
    }
    wymagaj(Number.isSafeInteger(q.po??0)&&(q.po??0)>=0,400)
    const zdjecia=db.prepare('SELECT f.id,f.mini,f.wpis'+oczekujace+' AND f.autor<>? ORDER BY f.czas,f.id LIMIT 6')
      .all(org,konto).map(r=>({id:r.id,jpeg:jpeg(r.mini),...(r.wpis.startsWith('awatar:')?{awatar:true}:{})}))
    const odwolania=db.prepare(`SELECT m.id,json_extract(m.dane,'$.powod') powod,json_extract(m.dane,'$.odwolanie.powod') wniosek ${oczekuje} ORDER BY m.nr LIMIT 6`).all(org,konto,konto)
    const wynik={zdjecia,...(odwolania.length?{odwolania}:{})}
    if(tylkoFoto)return {...wynik,zgloszenia:[]}
    const zgloszenia=db.prepare(`SELECT w.id,coalesce(json_extract(w.dane,'$.rewizja'),0) wersja,c.id komentarz,coalesce(c.dane,w.dane) dane,
      group_concat(json_extract(z.dane,'$.powod'),' · ') powody,
      (SELECT count(*) FROM hv_moderacja m WHERE m.org=w.org AND m.rodzic=w.id
        AND json_extract(m.dane,'$.decyzja.komentarz') IS c.id) nr
      FROM hv_zgloszenia z LEFT JOIN hv_komentarze c ON z.t='komentarze' AND c.org=z.org AND c.id=z.id
      JOIN hv_wpisy w ON w.org=z.org AND w.id=CASE WHEN z.t='wpisy' THEN z.id ELSE c.rodzic END
      WHERE z.org=? AND coalesce(c.autor,w.autor)<>? AND json_extract(w.dane,'$.widok')<>'prywatny'
      GROUP BY w.id,c.id ORDER BY nr,w.nr DESC LIMIT 20 OFFSET ?`).all(org,konto,q.po??0)
      .map(({dane,...r})=>({...r,tresc:JSON.parse(dane).tresc,ukryty:!!JSON.parse(dane).ukryty}))
    const ostatnia=db.prepare("SELECT dane FROM hv_moderacja WHERE org=? AND rodzic=? AND json_extract(dane,'$.decyzja.komentarz') IS ? ORDER BY nr DESC LIMIT 1")
    for(const z of zgloszenia)if(z.nr){
      const d=JSON.parse(ostatnia.get(org,z.id,z.komentarz).dane)
      if(d.odwolanie)Object.assign(z,{wniosek:d.odwolanie.powod,powod:d.decyzja.powod,wylaczony:d.decyzja.kto===konto})
    }
    return {...wynik,zgloszenia}
  }
  return {dostepne,wykonaj,oznacz}
}
