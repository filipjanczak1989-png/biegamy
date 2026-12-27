import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
function modul(nazwa,hash){
 const b=readFileSync(new URL('../../../pf-glos-real/one/'+nazwa,import.meta.url))
 if(createHash('sha256').update(b).digest('hex')!==hash)throw Error('Zmieniony adapter głosu')
 return b.toString().replace(/^import .*$/gm,'').replace(/^export /gm,'')
}
function zamontuj({miejsce,pole,rozmowa,signal}){
 const pisz=miejsce.closest('.cz-pisz'),wyslij=pisz?.querySelector(':scope > button')
 if(!wyslij||!pisz.querySelector('.cz-skroty')||signal.aborted)return
 const el=(p,t,v='',c='')=>{const a=document.createElement(t);a.textContent=v;a.className=c;p.append(a);return a}
 const lektor=panelMowy({el,pisz,pole,wyslij,rozmowa})
 miejsce.hidden=true
 const panel=pisz.querySelector('.wi-audio'),status=panel.querySelector('output')
 const [mikrofon,tekst,glos,trening,stop]=panel.firstElementChild.querySelectorAll('button')
 mikrofon.textContent='🎙️ Naciśnij i mów'
 tekst.textContent='🔇 Wycisz'
 tekst.title='Przerwij głos i przejdź do tekstu'
 panel.querySelector('details').append(trening)
 // Na ekranie 1366×768 podpowiedzi i długa historia spychały mikrofon poza ekran.
 rozmowa.before(panel)
 panel.style.order='-10'
 panel.firstElementChild.style.cssText='display:flex;flex-wrap:wrap;gap:6px'
 panel.firstElementChild.after(status)
 status.style.display='block'

 const pokaz=()=>{
   const t=status.textContent
   const nowy=t.replace(/^Słucham /,'👂 Słucham ').replace(/^Zastanawiam się/,'🧠 Myślę').replace(/^Odpowiadam/,'🔊 Wiesław odpowiada').replace('Brak uprawnień','Zezwól na mikrofon w ustawieniach tej witryny').replace('Brak urządzenia','Podłącz mikrofon i ponów próbę')
   if(t!==nowy)status.textContent=nowy
   if(mikrofon.disabled&&/pakietu/.test(t))panel.querySelector('details').open=true
 }
 document.addEventListener('visibilitychange',()=>{
   if(!document.hidden&&panel.dataset.faza==='Zastanawiam')status.textContent='Wstrzymano głos w tle · możesz powtórzyć odpowiedź'
 },{signal})
 panel.addEventListener('wieslaw-stan',pokaz,{signal})
 pokaz()
 let czytaj
 const obs=new MutationObserver(lista=>{
  if(!rozmowa.isConnected||signal.aborted)return
  for(const z of lista)for(const d of z.addedNodes){
   if(d.dataset?.kto==='czlowiek')czytaj=lektor.pytanie()
   if(d.dataset?.kto==='czeslaw'&&czytaj){
    const koniec=czytaj;czytaj=null
    const tresc=Array.from(d.querySelectorAll(':scope > p,:scope > div:not([class]) > p'),p=>p.textContent).join('. ')
    koniec({tresc,pilne:true})
   }
  }
 })
 obs.observe(rozmowa,{childList:true})
 signal.addEventListener('abort',()=>{lektor.zamknij();obs.disconnect();czytaj=null;panel.remove()},{once:true})
}
export function konfiguracja(origin){
 if(!/^http:\/\/127\.0\.0\.1:\d+$/.test(origin))throw Error('Tylko laboratorium lokalne')
 const kod=modul('wymowa.mjs','e9228778b60a1429c26e020f48fe642b29097eb211d8b1b43ab8c2c6e7fea7d3')+'\n'+modul('mowa.mjs','5e5d25e4e31e5731d12faa250b8e89d23084fdc083ced8f8e12d4921189d4d86')
 return `(()=>{if(top!==self||location.origin!==${JSON.stringify(origin)})return
 const polskie=s=>s?.getVoices().filter(v=>v.localService===true&&/^pl(-PL)?$/i.test(v.lang))??[]
 ${kod}
 globalThis.BM_GLOS_LOKALNY=Object.freeze({stanProby,wersja:'3970ef402273b609bfc28e0f3e7e16aab5786ff3',zamontuj:${zamontuj.toString()}})
 })()`
}