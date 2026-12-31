// Serwer ONE BUTTON III: ten sam pokój, ochrona, budżet, kalkulator i sterownik głosu co ONE BUTTON II, z „duszą” (charakter, pamięć,
// dobór źródła odpowiedzi) i ekranem „Co Wiesław o mnie pamięta”. Poprzedni demonstrator działa dalej z katalogu one-button.
//   node serwer.mjs [--live] [--open] [--proba] [--czytnik] [--krotka]
import {readFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {homedir} from 'node:os'
import {serve} from '../lets-talk/server.mjs'
import {lab} from '../lets-talk/lab.mjs'
import {haiku} from '../lets-talk/model.mjs'
import {widok as widok2,portyKalkulatora} from '../one-button/serwer.mjs'
import {czytnikDemonstratora} from '../one-button/czytnik.mjs'
import {dusza,sportZOne} from '../dusza/umysl.mjs'
import {symulator3} from '../dusza/model.mjs'
import {zrodloSyntetyczne} from '../rdzen/dane.mjs'
import {portySportsBrain} from '../sports-brain/most.mjs'
const plik=n=>readFileSync(new URL(n,import.meta.url))
export function widok({proba=false}={}){
  const m=widok2({proba})
  m.set('/rozmowa2.html',m.get('/rozmowa.html'))
  m.set('/rozmowa.html',Buffer.from(plik('./rozmowa.html').toString().replace('LAB_PROBA',proba?'tak':'nie')))
  for(const n of ['rozmowa3.mjs','widok3.css','pamiec.html','pamiec.mjs'])m.set('/'+n,plik('./'+n))
  m.set('/lacze.mjs',plik('../one-button/lacze.mjs'))
  return m
}
// Ekran pamięci czyta i zmienia wyłącznie pamięć konta podanego w żądaniu. Przy aktywnej ochronie wolno tylko usuwać i cofać zgody.
export function pamiecHttp(){
  const TYLKO_BEZ_ALARMU=['style','edit','confirm','share','restore','finish']
  return async({account,action,id,text,name,value,confirm},app)=>{
    const room=app.open(account),p=room.memory,held=room.state().held
    if(!p)return {blad:'brak-pamieci'}
    if(held&&(TYLKO_BEZ_ALARMU.includes(action)||action==='consent'&&value===true))return {blad:'ochrona'}
    switch(action){
      case 'list':break
      // Zgodność z widokiem Astry II (memoryView.read): sam tekst i stan ochrony, bez dopisywania tury do rozmowy.
      case 'summary':{
        if(held)return {text:'',held:true}
        const l=p.wykaz().wpisy.filter(w=>w.rodzaj!=='epizod'&&w.stan==='aktywne')
        return {held:false,text:l.length?'Pamiętam: '+l.slice(0,12).map(w=>w.tresc.replace(/[.!]+$/,'')).join('; ')+'.':'Na razie niczego o Tobie nie pamiętam.'}
      }
      case 'consent':if(!p.ustawZgode(String(name),value===true))return {blad:'zgoda'};break
      case 'edit':{const r=p.popraw(String(id),String(text??''));if(!r.ok)return {blad:r.powod};break}
      case 'delete':p.usun(String(id));break
      case 'restore':p.przywroc(String(id));break
      case 'confirm':p.potwierdz(String(id));break
      case 'share':p.udostepnij(String(id),value===true);break
      case 'style':if(!p.ustawStyl(String(value)))return {blad:'styl'};break
      case 'deleteAll':if(confirm!==true)return {blad:'potwierdz'};p.usunWszystko();break
      case 'finish':await room.finish();break
      case 'export':return {kopia:p.eksport()}
      default:return {blad:'nieznane'}
    }
    let sport=[]
    if(!held)try{sport=sportZOne(room.tool)}catch{}
    return {...p.wykaz(),held,sport}
  }
}
if(import.meta.main){
  const dir=join(process.env.LOCALAPPDATA||homedir(),'.WiechuLab')
  mkdirSync(dir,{recursive:true,mode:0o700})
  const proba=process.argv.includes('--proba'),live=process.argv.includes('--live')&&!proba,engine=live?haiku():symulator3
  const czytnik=live&&process.argv.includes('--czytnik')?czytnikDemonstratora({klucz:process.env.ANTHROPIC_API_KEY,ksiega:join(dir,'czytnik-ksiega.json')}):null
  delete process.env.ANTHROPIC_API_KEY
  // Liczby i fakty sportowe: Sports Brain Cloud II 1.4.6 na tym samym źródle danych co pokój.
  const source=zrodloSyntetyczne(),{ports,kalkulator}=portySportsBrain(source),konfiguracja=process.argv.includes('--krotka')?'krotka':'dluga'
  const app=lab({path:proba?':memory:':join(dir,'synthetic3.db'),engine,source,ports,host:czytnik?{secondReader:czytnik.secondReader}:null,soul:dusza({konfiguracja})})
  const server=serve(app,{extra:widok({proba}),index:'/rozmowa.html',routes:new Map([['/memory',pamiecHttp()]])})
  server.listen(Number(process.env.WIESLAW_PORT)||0,'127.0.0.1',async()=>{
    const address='http://127.0.0.1:'+server.address().port
    console.log(address,live?engine.model:'symulacja bez Haiku','pamięć '+konfiguracja,kalkulator?'Sports Brain Cloud II 1.4.6':'',czytnik?'drugi czytnik włączony':'drugi czytnik wyłączony',proba?'PRÓBA BEZ SPRZĘTU':'')
    if(process.platform==='win32'&&process.argv.includes('--open')){
      const {spawn}=await import('node:child_process')
      spawn('explorer.exe',[address],{stdio:'ignore'}).unref()
    }
  })
}
