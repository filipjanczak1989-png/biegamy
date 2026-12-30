// Podpis APK w schemacie v2 (Android 7 i nowsze), sam Node, bez Javy i Android SDK. Opis: source.android.com/docs/security/features/apksigning/v2
// Podpis obejmuje całą paczkę: zawartość, spis i stopkę ZIP. Zmiana jednego bajtu unieważnia go i telefon odmawia instalacji.
// Wynik sprawdza w każdej budowie także apksigner Google i prawdziwa instalacja na emulatorze.
import {createHash,createPublicKey,createPrivateKey,generateKeyPairSync,randomBytes,sign,verify,X509Certificate} from 'node:crypto'
const MAGIA=Buffer.from('APK Sig Block 42'),V2=0x7109871a,RSA_SHA256=0x0103,PORCJA=1<<20
const skrot=(...b)=>{const h=createHash('sha256');for(const x of b)h.update(x);return h.digest()}
const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32LE(n);return b},u64=n=>{const b=Buffer.alloc(8);b.writeBigUInt64LE(BigInt(n));return b}
const dl=(...b)=>{const t=Buffer.concat(b);return Buffer.concat([u32(t.length),t])}
const wymagaj=(ok,opis)=>{if(!ok)throw Error(opis)}

function zip(apk){
  let k=apk.length-22
  for(;k>=Math.max(0,apk.length-65557);k--)if(apk.readUInt32LE(k)===0x06054b50&&apk.readUInt16LE(k+20)===apk.length-k-22)break
  wymagaj(k>=0&&apk.readUInt32LE(k)===0x06054b50,'To nie jest plik APK.')
  const spis=apk.readUInt32LE(k+16),dlugosc=apk.readUInt32LE(k+12)
  wymagaj(spis+dlugosc===k&&apk.readUInt32LE(0)===0x04034b50,'Plik APK jest niepełny albo uszkodzony.')
  let blok=null
  if(spis>=32&&apk.subarray(spis-16,spis).equals(MAGIA)){
    const n=Number(apk.readBigUInt64LE(spis-24)),od=spis-n-8
    wymagaj(n>=24&&od>=0&&Number(apk.readBigUInt64LE(od))===n,'Uszkodzony blok podpisu.')
    blok={od,do:spis}
  }
  return {spis,stopka:k,blok}
}
function skrotPaczki(tresc,spis,stopka){
  const s=[]
  for(const c of [tresc,spis,stopka])for(let i=0;i<c.length;i+=PORCJA){const x=c.subarray(i,i+PORCJA);s.push(skrot(Buffer.from([0xa5]),u32(x.length),x))}
  return skrot(Buffer.from([0x5a]),u32(s.length),...s)
}
export const odciskCertyfikatu=der=>skrot(der).toString('hex')

export function podpisz(apk,kluczDer,certyfikatDer){
  const z=zip(apk)
  wymagaj(!z.blok,'Ta paczka jest już podpisana. Podpisuje się wersję „niepodpisany”.')
  const klucz=createPrivateKey({key:kluczDer,format:'der',type:'pkcs8'}),publiczny=createPublicKey(klucz).export({type:'spki',format:'der'})
  wymagaj(new X509Certificate(certyfikatDer).publicKey.export({type:'spki',format:'der'}).equals(publiczny),'Certyfikat nie pasuje do klucza.')
  const tresc=apk.subarray(0,z.spis),spis=apk.subarray(z.spis,z.stopka),stopka=apk.subarray(z.stopka)
  const dane=Buffer.concat([dl(dl(u32(RSA_SHA256),dl(skrotPaczki(tresc,spis,stopka)))),dl(dl(certyfikatDer)),dl()])
  const podpisujacy=dl(dl(dane),dl(dl(u32(RSA_SHA256),dl(sign('sha256',dane,klucz)))),dl(publiczny))
  const wartosc=dl(podpisujacy),para=Buffer.concat([u64(4+wartosc.length),u32(V2),wartosc]),n=para.length+24
  const blok=Buffer.concat([u64(n),para,u64(n),MAGIA]),nowa=Buffer.from(stopka)
  nowa.writeUInt32LE(z.spis+blok.length,16)
  const wynik=Buffer.concat([tresc,blok,spis,nowa])
  wymagaj(sprawdz(wynik)===odciskCertyfikatu(certyfikatDer),'Podpis się nie zgadza.')
  return wynik
}
// Oddaje odcisk certyfikatu albo rzuca. Jeden podpisujący, jeden algorytm: niczego więcej sami nie wydajemy.
export function sprawdz(apk){
  const z=zip(apk)
  wymagaj(z.blok,'Paczka nie ma podpisu.')
  let b=null
  for(let i=z.blok.od+8;i<z.blok.do-24;){const n=Number(apk.readBigUInt64LE(i));wymagaj(n>=4&&i+8+n<=z.blok.do-24,'Uszkodzony blok podpisu.');if(apk.readUInt32LE(i+8)===V2){wymagaj(!b,'Dwa podpisy v2.');b=apk.subarray(i+12,i+8+n)}i+=8+n}
  wymagaj(b,'Paczka nie ma podpisu v2.')
  const czytaj=c=>{const l=[];for(let i=0;i<c.length;){wymagaj(i+4<=c.length&&i+4+c.readUInt32LE(i)<=c.length,'Uszkodzony podpis.');const n=c.readUInt32LE(i);l.push(c.subarray(i+4,i+4+n));i+=4+n}return l}
  const jeden=l=>{wymagaj(l.length===1,'Nieznany układ podpisu.');return l[0]}
  const [dane,podpisy,publiczny]=czytaj(jeden(czytaj(jeden(czytaj(b))))),p=jeden(czytaj(podpisy))
  wymagaj(p.readUInt32LE(0)===RSA_SHA256&&verify('sha256',dane,createPublicKey({key:publiczny,format:'der',type:'spki'}),jeden(czytaj(p.subarray(4)))),'Podpis jest nieprawidłowy.')
  const [skroty,certyfikaty]=czytaj(dane),d=jeden(czytaj(skroty)),cert=jeden(czytaj(certyfikaty)),stopka=Buffer.from(apk.subarray(z.stopka))
  // Skrót liczy się tak, jakby bloku podpisu nie było.
  stopka.writeUInt32LE(z.blok.od,16)
  wymagaj(d.readUInt32LE(0)===RSA_SHA256&&jeden(czytaj(d.subarray(4))).equals(skrotPaczki(apk.subarray(0,z.blok.od),apk.subarray(z.spis,z.stopka),stopka)),'Zawartość paczki zmieniła się po podpisaniu.')
  wymagaj(new X509Certificate(cert).publicKey.export({type:'spki',format:'der'}).equals(publiczny),'Certyfikat nie pasuje do podpisu.')
  return odciskCertyfikatu(cert)
}
// Klucz RSA 3072 i certyfikat na 50 lat wystawiony samemu sobie. Android nie sprawdza, kto go wystawił: liczy się, że jest ciągle ten sam.
export function nowyKlucz(nazwa){
  const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:3072})
  const tlv=(t,...b)=>{const c=Buffer.concat(b),n=c.length;return Buffer.concat([Buffer.from(n<128?[t,n]:n<256?[t,0x81,n]:[t,0x82,n>>8,n&255]),c])}
  const seq=(...b)=>tlv(0x30,...b),oid=h=>tlv(6,Buffer.from(h,'hex')),alg=seq(oid('2a864886f70d01010b'),Buffer.from([5,0]))
  const kto=seq(tlv(0x31,seq(oid('550403'),tlv(0x0c,Buffer.from(nazwa))))),nr=randomBytes(16);nr[0]=nr[0]&0x7f|0x40
  const chwila=d=>{const s=d.toISOString().replace(/[-:T]|\.\d+/g,'');return d.getUTCFullYear()<2050?tlv(0x17,Buffer.from(s.slice(2))):tlv(0x18,Buffer.from(s))},od=new Date(Date.now()-86400000),do_=new Date(od);do_.setUTCFullYear(od.getUTCFullYear()+50)
  const tbs=seq(tlv(0xa0,tlv(2,Buffer.from([2]))),tlv(2,nr),alg,kto,seq(chwila(od),chwila(do_)),kto,publicKey.export({type:'spki',format:'der'}))
  const certyfikat=seq(tbs,alg,tlv(3,Buffer.from([0]),sign('sha256',tbs,privateKey)))
  wymagaj(new X509Certificate(certyfikat).verify(publicKey),'Certyfikat się nie zgadza.')
  return {klucz:privateKey.export({type:'pkcs8',format:'der'}),certyfikat}
}
