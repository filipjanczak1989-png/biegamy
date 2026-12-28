// Certyfikat na czas próby: własny urząd i strona „localhost” w podanym katalogu. Nikt mu nie ufa poza samą próbą i nikt nie instaluje go w systemie.
import {execFileSync} from 'node:child_process'
import {mkdirSync,rmSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
export const maOpenssl=()=>{try{execFileSync('openssl',['version'],{stdio:'ignore'});return true}catch{return false}}
export function certyfikatProbny(katalog,dom='localhost'){
  mkdirSync(katalog,{recursive:true,mode:0o700})
  const p=n=>join(katalog,n),o=(...a)=>execFileSync('openssl',a,{stdio:['ignore','ignore','pipe']})
  writeFileSync(p('strona.cnf'),'subjectAltName=DNS:'+dom+'\nbasicConstraints=critical,CA:FALSE\nextendedKeyUsage=serverAuth\n')
  o('req','-x509','-newkey','rsa:2048','-nodes','-days','2','-subj','/CN=Próba BiegaMy','-utf8','-keyout',p('dom.key'),'-out',p('dom.pem'))
  o('req','-new','-newkey','rsa:2048','-nodes','-subj','/CN='+dom,'-keyout',p('serwer.key'),'-out',p('serwer.csr'))
  o('x509','-req','-days','2','-in',p('serwer.csr'),'-CA',p('dom.pem'),'-CAkey',p('dom.key'),'-CAcreateserial','-extfile',p('strona.cnf'),'-out',p('serwer.pem'))
  for(const n of ['dom.key','serwer.csr','strona.cnf'])rmSync(p(n))
  return katalog
}
if(process.argv[2]==='--katalog')certyfikatProbny(process.argv[3])
