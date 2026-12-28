import {X509Certificate,createPrivateKey} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {lookup} from 'node:dns/promises'
import {networkInterfaces} from 'node:os'
import {isIP} from 'node:net'
import {qr} from './wydania.mjs'

export const hostDom='biegamy.home.arpa'
export const originDom='https://'+hostDom+':8443'
export const katalogDom=profil=>join(profil,'BiegaMy-Delivery','mobile-alpha','tls-home-arpa-01')

export function sprawdzDom(dir,now=Date.now()){
  const cert=name=>new X509Certificate(readFileSync(join(dir,name)))
  const ca=cert('dom.pem'),leaf=cert('serwer.pem')
  if(!ca.ca||leaf.ca||!ca.verify(ca.publicKey)||!leaf.checkIssued(ca)||!leaf.verify(ca.publicKey)||
     cert('BiegaMy-Dom-01.cer').fingerprint256!==ca.fingerprint256||
     !leaf.checkPrivateKey(createPrivateKey(readFileSync(join(dir,'serwer.key'))))||
     leaf.subjectAltName!=='DNS:'+hostDom||leaf.checkHost(hostDom)!==hostDom||
     ![ca,leaf].every(c=>Date.parse(c.validFrom)<=now&&now<Date.parse(c.validTo)))throw Error('Niezgodny zestaw TLS')
  return {odcisk:ca.fingerprint256,serwer:leaf.fingerprint256,do:leaf.validTo}
}

export function zgodnyDns(records,wifi){
  if(records.length!==1||wifi.length!==1)return false
  const ip=records[0].address
  return isIP(ip)===4&&ip===wifi[0]&&/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip)
}

export async function dom(profil){
  let tls
  try{tls=sprawdzDom(katalogDom(profil))}catch{return 'Brak ważnego certyfikatu dla '+hostDom+' lub niezgodność klucza. Dostęp wyłączony.'}
  const wifi=(networkInterfaces()['Wi-Fi']??[]).filter(i=>i.family==='IPv4'&&!i.internal).map(i=>i.address)
  const records=await lookup(hostDom,{all:true}).catch(()=>[])
  return (zgodnyDns(records,wifi)?'DNS zgodny na komputerze. Sprawdź również na obu telefonach.':'Domowy DNS nie potwierdza jednego adresu Wi-Fi dla '+hostDom+'.')+
    ' Certyfikat do '+new Date(tls.do).toLocaleDateString('pl-PL')+'. Dostęp z telefonów zamknięty. Komputer musi pozostać włączony.'
}

// Zaproszenie nie jest kodowane w QR. Tylko adres i profil, potwierdzenie oddzielnie.
export function kodyDomowe({origin,sha,wersja,gotowa,kontoBezHasla},oczekiwany){
  if(origin!==originDom||gotowa!==true||kontoBezHasla!==true||sha!==oczekiwany||!/^[a-f0-9]{40}$/.test(sha)||wersja!==sha)return []
  return ['filip','kasia'].map(id=>({id,pola:qr(origin+'/para#'+id,true)}))
}

export function bezpieczneWejscie(d){
  // Nawet pojedyncza pozycja laboratoryjnego selektora zawiera dane logowania.
  return Array.isArray(d?.dostawcy)&&d.dostawcy.length>0&&
    d.dostawcy.some(x=>x?.publiczne?.bramaParowania===true)&&
    !d.dostawcy.some(x=>x?.laboratoryjny)&&
    !/"(osobyProbne|haslo|password|kod|totp|access_token|refresh_token)"\s*:/i.test(JSON.stringify(d))
}
