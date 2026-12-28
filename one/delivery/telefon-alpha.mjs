import {sprawdzBiezace} from './rejestr.mjs'
import {sprawdzDom,katalogDom,hostDom} from './dom.mjs'
import {X509Certificate} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {networkInterfaces} from 'node:os'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {DatabaseSync} from 'node:sqlite'
import {sprawdz,folderII,shaII,archiwum,daneAlpha} from './rc2.mjs'

export function certyfikaty(tls,interfejsy=networkInterfaces()){
  const cert=n=>new X509Certificate(readFileSync(join(tls,n+'.pem')))
  const ca=cert('dom'),leaf=cert('serwer')
  const adresy=Object.values(interfejsy).flat().filter(x=>x.family==='IPv4'&&!x.internal&&
    /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(x.address)&&leaf.checkIP(x.address))
  if(adresy.length!==1)throw Error('Sprawdź adres domowego Wi-Fi i zakres certyfikatu.')
  if(!ca.ca||leaf.ca||!ca.verify(ca.publicKey)||!leaf.checkIssued(ca)||!leaf.verify(ca.publicKey)||
     [ca,leaf].some(x=>!(Date.parse(x.validFrom)<=Date.now()&&Date.now()<Date.parse(x.validTo))))
    throw Error('Sprawdź podpis i ważność certyfikatu.')
  return {adres:adresy[0].address,odcisk:ca.fingerprint256,serwer:leaf.fingerprint256,do:leaf.validTo}
}

export async function kontrolaTelefonu(profil,sha,id){
  const wynik={id,czas:Date.now(),sha}
  if(!['filip','kasia'].includes(id)||!sha||sha!==shaII&&sha!==archiwum.pa)throw Error('Nieobsługiwane wydanie')
  const cwd=fileURLToPath(new URL(sha===shaII?'../../../'+folderII+'/':'../../../pa-'+archiwum.pa.slice(0,8)+'/',import.meta.url))
  const baza=join(profil,'BiegaMy-Delivery')
  const tls=sha===shaII?katalogDom(profil):join(baza,'mobile-alpha','tls-dom-01')
  const studio=join(baza,daneAlpha(sha===shaII))
  let lock
  try{
    await sprawdz(cwd,sha)
    const {adres,...info}=sha===shaII?{adres:hostDom,...sprawdzDom(tls)}:certyfikaty(tls)
    Object.assign(wynik,info)
    const wydanie=join(studio,'wydanie.json')
    const m=JSON.parse(readFileSync(wydanie,'utf8'))
    if(sha===shaII)sprawdzBiezace(m)
    if(m.sha!==sha||m.api!==1||m.database?.migration!=='none'||m.channel!=='personal-alpha')throw Error()
    lock=new DatabaseSync(join(cwd,'one/convergence/centrum-lokalne.sqlite'))
    lock.exec('BEGIN EXCLUSIVE')
    const {stdout}=await promisify(execFile)(process.execPath,['--no-warnings','--import=./one/product-first/para.mjs','--import=./one/product-first/obsada.mjs',
      fileURLToPath(new URL('./proba-pary-alpha.mjs',import.meta.url)),'--director',id],{
      cwd,windowsHide:true,timeout:90000,env:{...process.env,NODE_OPTIONS:'',BM_PARA_SHA:sha,BM_PARA_BIEZACE:sha===shaII?'1':'0',BM_TLS_HOST:adres,BM_TLS_DIR:tls,
        BM_POSTAC:'',BM_ZYWE:join(studio,'studio'),BM_ONE_ALPHA:wydanie,BM_ALPHA_PAKIETY:'',BM_DIRECTOR_OPEN:''}})
    if(!stdout.trim().endsWith('PARA OK '+id+' '+sha))throw Error()
    wynik.blokada=stdout.includes('LAN BLOCK')
    wynik.ok=true
  }catch(e){
    wynik.blad=e.message.startsWith('Sprawdź ')?e.message:'Nie potwierdzono sesji. Sprawdź kopię One, pliki TLS i zamknij aktywną sesję przed próbą.'
  }finally{lock?.close()}
  return wynik
}
