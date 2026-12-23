import {spawn} from 'node:child_process'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'

export async function przegladarka(t,s){
  const dir=mkdtempSync(join(tmpdir(),'one-odbior-'))
  console.log(dir)
  const chrome=spawn(process.env.BM_CHROMIUM||join(process.env.ProgramFiles,'Google/Chrome/Application/chrome.exe'),
    ['--headless=new','--remote-debugging-pipe','--no-first-run','--disable-sync','--disable-background-networking',
      '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--user-data-dir='+dir,'about:blank'],
    {windowsHide:true,stdio:['ignore','ignore','ignore','pipe','pipe']})
  let nr=0,buf='',sesja
  const w=new Map()
  chrome.stdio[4].setEncoding('utf8').on('data',d=>{
    buf+=d
    let i
    while((i=buf.indexOf('\0'))>=0){
      const r=JSON.parse(buf.slice(0,i))
      buf=buf.slice(i+1)
      w.get(r.id)?.(r)
    }
  })
  function cdp(method,params={},sessionId=sesja){
    return new Promise((ok,fail)=>{
      const id=++nr
      const timer=setTimeout(()=>{w.delete(id);fail(Error(method))},18000)
      w.set(id,r=>{w.delete(id);clearTimeout(timer);r.error?fail(Error(method)):ok(r.result)})
      chrome.stdio[3].write(JSON.stringify({id,method,params,sessionId:sessionId??undefined})+'\0')
    })
  }
  t.after(()=>cdp('Browser.close',{},null))
  let targetInfos=[]
  for(let i=0;i<30&&!targetInfos.some(t=>t.type==='page');i++){
    await wait(100)
    targetInfos=(await cdp('Target.getTargets')).targetInfos
  }
  sesja=(await cdp('Target.attachToTarget',{targetId:targetInfos.find(t=>t.type==='page').targetId,flatten:true})).sessionId
  await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,mobile:true,deviceScaleFactor:1})
  async function js(expression){
    const r=await cdp('Runtime.evaluate',{expression,returnByValue:true})
    if(r.exceptionDetails)throw Error('Błąd skryptu strony')
    return r.result.value
  }
  async function czekaj(expr,proby=80){
    for(let i=0;i<proby;i++){await wait(150);if(await js(expr))return}
    throw Error(expr+' • '+await js('document.body.innerText.slice(0,410)'))
  }
  async function otworz(token){
    await cdp('Page.navigate',{url:s.adres()+'/odbior'})
    await czekaj("location.pathname==='/odbior' && document.readyState==='complete'")
    await js("sessionStorage.setItem('one-wejscie',"+JSON.stringify(token)+")")
    await cdp('Page.navigate',{url:s.adres()+'/'})
    await czekaj("document.querySelector('main h1') && document.querySelector('main').ariaBusy==='false'")
  }
  const foto=async nazwa=>writeFileSync(join(dir,nazwa+'.png'),Buffer.from((await cdp('Page.captureScreenshot')).data,'base64'))
  return {js,cdp,czekaj,otworz,foto,dir}
}
