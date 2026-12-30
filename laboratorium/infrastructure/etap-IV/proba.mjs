// Próba offline z rozpakowanego katalogu wydania.
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,readFileSync,mkdirSync,copyFileSync,rmSync} from 'node:fs'
import {execFileSync,spawn} from 'node:child_process'
import {tmpdir} from 'node:os'
import {basename,join} from 'node:path'
import {once} from 'node:events'
import https from 'node:https'
import net from 'node:net'
import {setTimeout as wait} from 'node:timers/promises'
const sha='9ed3b0cbcf952614b4c6026b0c611b89d56666ab'
assert.equal(basename(process.cwd()),sha)
assert.equal(process.version,'v24.12.0')
const load=p=>import(join(process.cwd(),'one',p))
await load('przygotuj.mjs')
assert.ok(!process.exitCode)
const {gospodarz}=await load('hosting/gospodarz.mjs')
const {wydawcaProbny}=await load('convergence/wydawca-probny.mjs')
const dir=mkdtempSync(join(tmpdir(),'one-iv-')),web=join(dir,'apk'),w=wydawcaProbny([])
const one='one.ruszamy.fun',apk='apk.ruszamy.fun',origin='https://'+one
let app,caddy
try{
  const addr=await w.start()
  app=await gospodarz({tryb:'proba',katalog:join(dir,'db'),kopie:join(dir,'backup'),logowanie:{wydawca:addr,klucz:w.kluczPubliczny},commit:sha,pisz(){}})
  mkdirSync(web)
  const src=n=>join(import.meta.dirname,'szablony',n)
  copyFileSync(src('index.html'),join(web,'index.html'))
  const name='NativeRun-'+'a'.repeat(64)+'.apk'
  writeFileSync(join(web,name),'TEST')
  writeFileSync(join(web,'inne.txt'),'NIE UDOSTEPNIAJ')
  for(const role of ['app','web']){
    const own=role==='app'?join(dir,'db'):web
    for(const n of ['wyniki','radio'])writeFileSync(join(dir,n),'fixture')
    execFileSync(process.execPath,['--permission','--allow-fs-read='+own+'/*',...role==='app'?['--allow-fs-write='+own+'/*']:[],'-e',[
      "const fs=require('node:fs'),a=require('node:assert/strict')",
      "for(const path of ['wyniki','radio',"+JSON.stringify(role==='app'?'apk/index.html':'db/plik')+"]){",
      "a.throws(()=>fs.readFileSync(path),{code:'ERR_ACCESS_DENIED'})",
      "a.throws(()=>fs.writeFileSync(path,'x'),{code:'ERR_ACCESS_DENIED'})}",
      role==='app'?"fs.writeFileSync('db/test','ok')":"a.ok(fs.readFileSync('apk/index.html').length);a.throws(()=>fs.writeFileSync('apk/index.html','x'),{code:'ERR_ACCESS_DENIED'})"
    ].join('\n')],{cwd:dir})
  }
  console.log('PASS uprawnienia plikowe dwóch procesów próbnych')
  const s=net.createServer().listen(0,'127.0.0.1')
  await once(s,'listening')
  const port=s.address().port
  await new Promise(r=>s.close(r))
  for(const role of ['one','apk'])execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN='+role+'.ruszamy.fun','-addext','subjectAltName=DNS:'+role+'.ruszamy.fun','-keyout',role+'.key','-out',role+'.pem'],{cwd:dir,stdio:'ignore'})
  const file=readFileSync(src('Caddyfile'),'utf8').replaceAll('10.77.0.1','127.0.0.1').replaceAll('10.77.0.2 10.77.0.3','127.0.0.1')
    .replaceAll('.ruszamy.fun {','.ruszamy.fun:'+port+' {').replaceAll('/etc/tls/',dir+'/').replace('/srv/ruszamy/current',web).replaceAll(':8291',':'+app.port)
  writeFileSync(join(dir,'Caddyfile'),file)
  caddy=spawn('caddy',['run','--config',join(dir,'Caddyfile')],{cwd:dir,env:{PATH:process.env.PATH,HOME:dir,XDG_DATA_HOME:dir,XDG_CONFIG_HOME:dir},stdio:'ignore'})
  const req=(host,path='/',method='GET',headers={},localAddress='127.0.0.1')=>new Promise((resolve,reject)=>{
    const r=https.request({hostname:'127.0.0.1',localAddress,port,path,method,agent:false,servername:host,ca:readFileSync(join(dir,host.split('.')[0]+'.pem')),headers:{Host:host,...headers}},res=>{
      let text='';res.on('data',x=>text+=x);res.on('end',()=>resolve([res.statusCode,text,res.headers]))
    })
    r.setTimeout(4000,()=>r.destroy(Error('timeout')))
    r.on('error',reject);r.end(method==='POST'?'{"typ":"czyKod"}':undefined)
  })
  for(let i=0;i<60;i++){if(await req(apk).catch(()=>null))break;await wait(100)}
  const status=async(n,...args)=>assert.equal((await req(...args))[0],n,args.join(' '))
  await status(200,one)
  await status(200,apk)
  for(const h of [one,apk])await status(403,h,'/','GET',{'X-Forwarded-For':'127.0.0.1'},'127.0.0.2')
  await status(403,one,'/v1','POST',{Origin:'https://example.invalid'})
  await status(403,one,'/v1','POST')
  await status(200,one,'/v1','POST',{Origin:origin,'Content-Type':'application/json'})
  for(const p of ['/zdrowie','/szczegoly','/v1/zegarek'])await status(404,one,p)
  for(const p of ['/inne.txt','/v1','/index.html'])await status(404,apk,p)
  await status(405,apk,'/','POST')
  const [code,body,h]=await req(apk,'/'+name)
  assert.equal(code,200);assert.equal(body,'TEST');assert.match(h['content-type'],/android.package-archive/)
  const csp=(await req(one,'/world/index.html'))[2]['content-security-policy']
  assert.ok(csp.includes(origin)&&!csp.includes('127.0.0.1'))
  console.log('PASS HTTPS, obie domeny, kontrola źródła, origin, CSP, granice APK i diagnostyki')
}finally{
  if(caddy?.pid&&caddy.exitCode===null&&caddy.signalCode===null){const end=once(caddy,'exit');caddy.kill('SIGTERM');await end}
  await app?.stop();await w.zamknij()
  rmSync(dir,{recursive:true,force:true})
}
