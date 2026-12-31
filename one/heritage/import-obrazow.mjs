// Port wyłącznie dla zaufanego procesu migracji. Brak URL, ścieżek z żądania i uprawnień sieciowych.
import {createHash,randomUUID} from 'node:crypto'
import {dekoduj} from './media.mjs'

const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/
const hash=b=>createHash('sha256').update(b).digest('hex')

// Czytnik zwraca jedynie pliki z zatwierdzonego eksportu dla danej organizacji.
// Brak pliku nie oznacza cofnięcia. Wycofanie wynika z autorytatywnego wpisu.
export async function przeniesObrazy({db,org,konta,wpisy,odczytaj,teraz}){
  const wynik={zdjecia:0,awatary:0,brakZdjecia:0,pominiete:0,wycofane:0}
  const profil=db.prepare('SELECT 1 FROM hv_osoby WHERE org=? AND id=?')
  const post=db.prepare('SELECT autor,dane FROM hv_wpisy WHERE org=? AND id=?')
  const byl=db.prepare('SELECT 1 FROM hv_media WHERE org=? AND wpis=? LIMIT 1')
  const usun=db.prepare(`UPDATE hv_media SET stan='usunięte',obraz=NULL,mini=NULL,hash=NULL
    WHERE org=? AND autor=? AND wpis=? AND klucz LIKE 'dawne:%' AND klucz<>? AND stan<>'usunięte'`)
  const dodaj=db.prepare(`INSERT INTO hv_media(org,id,autor,wpis,klucz,czas,stan,hash,obraz,mini,w,h)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`)
  async function przenies(ath,w,sciezka){
    const konto=konta.get(ath),id=w?.id??'awatar:'+konto
    if(!konto||!uuid.test(ath)||w&&!uuid.test(id))return
    const klucz='dawne:'+hash(JSON.stringify([id,sciezka]))
    const aktualny=()=>w?post.get(org,id)?.autor===konto:!!profil.get(org,konto)
    if(!aktualny())return
    if(w&&(w.ukryty_at!=null||w.zdjecie_status!=='zatwierdzone'||!sciezka)){
      wynik.wycofane+=usun.run(org,konto,id,'').changes
      return
    }
    // Zmiana nazwy pliku wycofuje poprzednią fotografię. Nie nadpisuj zmian wykonanych w One.
    if(w)wynik.wycofane+=usun.run(org,konto,id,klucz).changes
    // Także tombstone po ręcznym usunięciu lub odrzuceniu blokuje ponowny import.
    if(!odczytaj||byl.get(org,id))return
    const plik=await odczytaj({org,autor:ath,magazyn:w?'wpisy-zdjecia':'biegamy-assets',sciezka,limit:1048576})
    if(plik==null){if(w)wynik.brakZdjecia++;return}
    if(!(plik instanceof Uint8Array)||!plik.length||plik.length>1048576){wynik.pominiete++;return}
    const bytes=Buffer.from(plik)
    let m
    try{m=await dekoduj(bytes)}catch(e){if(e.kod!==415)throw e;wynik.pominiete++;return}
    db.exec('BEGIN IMMEDIATE')
    try{
      if(aktualny()&&!byl.get(org,id)&&(!w||!JSON.parse(post.get(org,id).dane).ukryty)){
        dodaj.run(org,randomUUID(),konto,id,klucz,teraz,w?'zatwierdzone':'oczekuje',hash(bytes),
          Buffer.from(m.data,'base64'),Buffer.from(m.thumb,'base64'),m.width,m.height)
        wynik[w?'zdjecia':'awatary']++
      }
      db.exec('COMMIT')
    }catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
  }
  for(const w of wpisy){
    const s=w.zdjecie_sciezka
    const ok=typeof s==='string'&&s.length===77&&s.startsWith(w.athlete_id+'/')&&s.endsWith('.jpg')&&uuid.test(s.slice(37,-4))
    if(s&&!ok)wynik.pominiete++
    await przenies(w.athlete_id,w,ok?s:null)
  }
  if(odczytaj)for(const ath of konta.keys())await przenies(ath,null,'avatars/'+ath+'.jpg')
  return wynik
}
