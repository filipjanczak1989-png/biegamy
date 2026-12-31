import {createCipheriv,createECDH,createHash,createPrivateKey,hkdfSync,randomBytes,randomUUID,sign} from 'node:crypto'

const wymagaj=(ok,kod=400)=>{if(!ok)throw Object.assign(Error('Powiadomienia na telefon niedostępne'),{kod})}
const b64=b=>Buffer.from(b).toString('base64url'),zB64=t=>Buffer.from(t,'base64url')
// Wyłącznie serwery powiadomień przeglądarek. Adres podaje klient, więc bez tej listy serwer dałoby się wysłać pod dowolny adres w sieci.
const HOSTY=[/^fcm\.googleapis\.com$/,/^updates\.push\.services\.mozilla\.com$/,/^[a-z0-9-]+\.push\.apple\.com$/,/^[a-z0-9-]+\.notify\.windows\.com$/]
export function adresOk(adres){
  try{
    const u=new URL(adres)
    return typeof adres==='string'&&adres.length<=1000&&u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&HOSTY.some(h=>h.test(u.hostname))
  }catch{return false}
}
const punkt=t=>typeof t==='string'&&/^[A-Za-z0-9_-]+$/.test(t)&&zB64(t).length===65&&zB64(t)[0]===4
const znakAuth=t=>typeof t==='string'&&/^[A-Za-z0-9_-]+$/.test(t)&&zB64(t).length===16

// Szyfrowanie RFC 8291 (aes128gcm). Pośrednik widzi, że coś przyszło, ale nie widzi co.
export function szyfruj(tresc,{p256dh,auth},{sol=randomBytes(16),prywatny}={}){
  const e=createECDH('prime256v1')
  if(prywatny)e.setPrivateKey(prywatny)
  else e.generateKeys()
  const odbiorca=zB64(p256dh),nadawca=e.getPublicKey(),wspolny=e.computeSecret(odbiorca)
  const ikm=hkdfSync('sha256',wspolny,zB64(auth),Buffer.concat([Buffer.from('WebPush: info\0'),odbiorca,nadawca]),32)
  const klucz=Buffer.from(hkdfSync('sha256',ikm,sol,'Content-Encoding: aes128gcm\0',16)),nonce=Buffer.from(hkdfSync('sha256',ikm,sol,'Content-Encoding: nonce\0',12))
  const c=createCipheriv('aes-128-gcm',klucz,nonce),cialo=Buffer.concat([c.update(Buffer.concat([Buffer.from(tresc),Buffer.from([2])])),c.final(),c.getAuthTag()])
  const naglowek=Buffer.alloc(21)
  sol.copy(naglowek)
  naglowek.writeUInt32BE(4096,16)
  naglowek[20]=65
  return Buffer.concat([naglowek,nadawca,cialo])
}
// Podpis nadawcy RFC 8292. klucze: {publiczny,prywatny} w base64url, kontakt: adres administratora.
export function podpis(adres,{publiczny,prywatny,kontakt},teraz){
  const p=zB64(publiczny),klucz=createPrivateKey({key:{kty:'EC',crv:'P-256',x:b64(p.subarray(1,33)),y:b64(p.subarray(33)),d:prywatny},format:'jwk'})
  const tresc=b64(JSON.stringify({typ:'JWT',alg:'ES256'}))+'.'+b64(JSON.stringify({aud:new URL(adres).origin,exp:Math.floor(teraz/1000)+12*3600,sub:kontakt}))
  return 'vapid t='+tresc+'.'+b64(sign('sha256',Buffer.from(tresc),{key:klucz,dsaEncoding:'ieee-p1363'}))+', k='+publiczny
}

export const ODSTEP=15*60000,URZADZEN=5
// Powiadomienia na telefon. Dziś NIEAKTYWNE: bez portu {klucze,wyslij} niczego nie zapisujemy i nic nie wychodzi na zewnątrz.
// Włączenie to osobna decyzja dyrektora: klucze w konfiguracji serwera, adresy przeglądarek w polityce prywatności i zgoda na ruch wychodzący.
// Do telefonu idzie wyłącznie rodzaj zdarzenia. Zdanie na ekranie blokady układa telefon ze stałej listy, bez nazwy osoby i bez treści.
export function push(db,{port=null,wyciszona=()=>false,zegar=Date.now}={}){
  db.exec(`CREATE TABLE IF NOT EXISTS urzadzenia_push(org TEXT NOT NULL,konto TEXT NOT NULL,id TEXT NOT NULL,skrot TEXT NOT NULL,adres TEXT NOT NULL,
    p256dh TEXT NOT NULL,auth TEXT NOT NULL,od INTEGER NOT NULL,bledy INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(org,id),UNIQUE(skrot)) STRICT`)
  const moje=db.prepare('SELECT * FROM urzadzenia_push WHERE org=? AND konto=? ORDER BY od,id'),usun=db.prepare('DELETE FROM urzadzenia_push WHERE org=? AND konto=? AND id=?')
  const ostatnio=new Map()
  function osoba(p,s){
    const k=p.kontekst(s)
    wymagaj(['zawodnik','trener'].includes(k.rola)&&!k.zablokowane,403)
    return k
  }
  async function zdarzenie(org,konto,rodzaj){
    if(!port||wyciszona(org,konto,rodzaj))return 0
    const t=zegar(),znak=JSON.stringify([org,konto,rodzaj])
    if(t-(ostatnio.get(znak)??-Infinity)<ODSTEP)return 0
    const lista=moje.all(org,konto)
    if(!lista.length)return 0
    ostatnio.set(znak,t)
    let ile=0
    for(const u of lista){
      let kod=0
      try{
        kod=await port.wyslij(u.adres,{method:'POST',headers:{ttl:'86400',urgency:'normal',topic:rodzaj,'content-encoding':'aes128gcm','content-type':'application/octet-stream',
          authorization:podpis(u.adres,port.klucze,t)},body:szyfruj(JSON.stringify({rodzaj}),u)})
      }catch{}
      if(kod>=200&&kod<300)ile++
      // Przeglądarka odwołała zgodę albo urządzenie długo milczy: zapominamy je.
      if([404,410].includes(kod)||u.bledy>=9&&!(kod>=200&&kod<300))usun.run(org,konto,u.id)
      else db.prepare('UPDATE urzadzenia_push SET bledy=? WHERE org=? AND id=?').run(kod>=200&&kod<300?0:u.bledy+1,org,u.id)
    }
    return ile
  }
  return {aktywne:!!port,zdarzenie:(...a)=>{zdarzenie(...a).catch(()=>{})},wyslijTeraz:zdarzenie,polecenia:{
    telefon(p,s,q){
      wymagaj(!Object.keys(q).length)
      const k=osoba(p,s)
      return port?{dostepne:true,klucz:port.klucze.publiczny,urzadzenia:moje.all(k.org,k.konto).map(u=>({id:u.id,od:u.od}))}:{dostepne:false}
    },
    dodajTelefon(p,s,q){
      const k=osoba(p,s)
      if(!port)throw Object.assign(Error('Powiadomienia na telefon są na tym serwerze wyłączone.'),{kod:503,odmowa:true})
      wymagaj(Object.keys(q).sort().join()==='adres,auth,p256dh'&&adresOk(q.adres)&&punkt(q.p256dh)&&znakAuth(q.auth))
      const skrot=createHash('sha256').update(q.adres).digest('hex'),id=randomUUID()
      db.exec('BEGIN IMMEDIATE')
      try{
        // Jedna przeglądarka to jedna osoba. Po zmianie konta na wspólnym telefonie poprzednia przestaje tu dostawać powiadomienia.
        db.prepare('DELETE FROM urzadzenia_push WHERE skrot=?').run(skrot)
        const zapisane=moje.all(k.org,k.konto)
        for(const u of zapisane.slice(0,Math.max(0,zapisane.length-URZADZEN+1)))usun.run(k.org,k.konto,u.id)
        db.prepare('INSERT INTO urzadzenia_push(org,konto,id,skrot,adres,p256dh,auth,od) VALUES(?,?,?,?,?,?,?,?)').run(k.org,k.konto,id,skrot,q.adres,q.p256dh,q.auth,zegar())
        db.exec('COMMIT')
      }catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
      return {id}
    },
    usunTelefon(p,s,q){
      wymagaj(Object.keys(q).join()==='id'&&typeof q.id==='string')
      const k=osoba(p,s)
      return {usunieto:usun.run(k.org,k.konto,q.id).changes>0}
    }
  }}
}
