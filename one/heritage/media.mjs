import {execFile} from 'node:child_process'
import {createHash,randomUUID} from 'node:crypto'
import {fileURLToPath} from 'node:url'
const limit=1048576
function wymagaj(ok,kod=403){
  if(!ok)throw Object.assign(Error('Zdjęcie niedostępne'),{kod})
}
export function dekoduj(bytes){
  return new Promise((resolve,reject)=>{
    const proces=execFile(process.platform==='win32'?'python.exe':'python3',['-I',fileURLToPath(new URL('jpeg.py',import.meta.url))],
      {timeout:8000,maxBuffer:3*limit},(e,out)=>{
        if(e)return reject(Object.assign(Error('Nieprawidłowy JPEG'),{kod:415}))
        try{resolve(JSON.parse(out))}catch(e){reject(e)}
      })
    proces.stdin.on('error',reject)
    proces.stdin.end(bytes)
  })
}
// Serwer dostarcza bieżące uprawnienia do wpisu i osobne uprawnienia moderatora.
// Brak publicznych ścieżek. Wspólna transakcja SQLite dla obu wariantów pliku.
export function media(db,{dostep,moderator,istnieje,zegar=Date.now}){
  db.exec(`CREATE TABLE IF NOT EXISTS hv_media(org TEXT,id TEXT,autor TEXT,wpis TEXT,klucz TEXT,
    czas INTEGER,stan TEXT,hash TEXT,obraz BLOB,mini BLOB,w INTEGER,h INTEGER,
    PRIMARY KEY(org,id),UNIQUE(org,autor,klucz));
    CREATE INDEX IF NOT EXISTS media_wpis ON hv_media(org,wpis,stan);
    CREATE UNIQUE INDEX IF NOT EXISTS jedno_zdjecie ON hv_media(org,wpis) WHERE stan<>'usunięte'`)
  const pobierz=db.prepare('SELECT id,wpis,autor,stan,hash,w,h FROM hv_media WHERE org=? AND id=?')
  function prawo(s,wpis,zapis=false){
    const k=dostep(s,wpis)
    wymagaj(k?.org&&k.konto&&k.wpis===wpis&&Number.isSafeInteger(k.rewizja)&&k.widoczny===true&&
      (!zapis||k.konto===k.autor&&k.publikacja===true))
    return k
  }
  function rozpocznij(s,wpis,klucz){
    const k=prawo(s,wpis,true)
    wymagaj(typeof klucz==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(klucz),400)
    const id=randomUUID()
    db.prepare(`INSERT OR IGNORE INTO hv_media(org,id,autor,wpis,klucz,czas,stan) VALUES(?,?,?,?,?,?,'szkic')`).run(k.org,id,k.konto,wpis,klucz,zegar())
    const r=db.prepare('SELECT id,wpis,stan FROM hv_media WHERE org=? AND autor=? AND klucz=?').get(k.org,k.konto,klucz)
    wymagaj(r?.wpis===wpis&&r.stan!=='usunięte',409)
    return r.id
  }
  async function wyslij(s,wpis,id,typ,bytes){
    const k=prawo(s,wpis,true)
    wymagaj(typ==='image/jpeg'&&bytes instanceof Uint8Array&&bytes.length>0&&bytes.length<=limit,415)
    const b=Buffer.from(bytes),hash=createHash('sha256').update(b).digest('hex')
    const row=()=>pobierz.get(k.org,id)
    const r=row()
    wymagaj(r&&r.wpis===wpis&&r.autor===k.konto&&r.stan!=='usunięte')
    if(r.hash){wymagaj(r.hash===hash,409);return id}
    const m=await dekoduj(b)
    wymagaj(JSON.stringify(k)===JSON.stringify(prawo(s,wpis,true)))
    const wynik=db.prepare("UPDATE hv_media SET hash=?,obraz=?,mini=?,w=?,h=?,stan='oczekuje' WHERE org=? AND id=? AND stan='szkic'")
      .run(hash,Buffer.from(m.data,'base64'),Buffer.from(m.thumb,'base64'),m.width,m.height,k.org,id)
    wymagaj(wynik.changes===1||row()?.hash===hash,409)
    return id
  }
  function zatwierdz(s,org,id){
    wymagaj(moderator(s,org,id)===true)
    wymagaj(db.prepare("UPDATE hv_media SET stan='zatwierdzone' WHERE org=? AND id=? AND stan='oczekuje'").run(org,id).changes,409)
  }
  function czytaj(s,wpis,mini=false){
    const k=prawo(s,wpis)
    const r=db.prepare("SELECT "+(mini?'mini':'obraz')+" AS bytes FROM hv_media WHERE org=? AND autor=? AND wpis=? AND stan='zatwierdzone'").get(k.org,k.autor,wpis)
    wymagaj(r&&JSON.stringify(k)===JSON.stringify(prawo(s,wpis)))
    return {typ:'image/jpeg',cache:'private, no-store',bytes:r.bytes}
  }
  const usun=db.prepare("UPDATE hv_media SET obraz=NULL,mini=NULL,hash=NULL,stan='usunięte' WHERE org=? AND id=? AND stan<>'usunięte'")
  function wycofaj(s,wpis,id){
    const k=prawo(s,wpis),r=pobierz.get(k.org,id)
    wymagaj(r?.wpis===wpis&&r.autor===k.konto)
    usun.run(k.org,id)
  }
  function porzadki(){
    let n=0
    for(const r of db.prepare("SELECT org,id,wpis,czas,stan FROM hv_media WHERE stan<>'usunięte'").all()){
      if(r.stan==='szkic'&&zegar()-r.czas>=86400000||istnieje(r.org,r.wpis)===false)n+=usun.run(r.org,r.id).changes
    }
    return n
  }
  return {rozpocznij,wyslij,zatwierdz,czytaj,wycofaj,porzadki}
}
