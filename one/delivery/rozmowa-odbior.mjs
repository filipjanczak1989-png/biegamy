import {rozmowa} from './rozmowa.mjs'
import {centrum} from './centrum.mjs'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
if(!process.env.AUDIT)throw Error('Podaj katalog zrzutów w AUDIT')
const profil=mkdtempSync(join(tmpdir(),'sesja-w-')),czat=rozmowa(profil,true),c=await centrum({profil,czat})
const token=(await (await fetch(c.adres)).text()).match(/name="sesja" content="(.*?)"/)[1]
const post=async k=>{const r=await fetch(c.adres+'/'+k,{method:'POST',headers:{Origin:c.adres,'X-Centrum':token,'X-Rev':'0','X-Lab':'0'}});console.log(k,r.status);assert.equal(r.status,200);return r.json()}
try{
for(const k of ['wieslaw','nowa-rozmowa']){
 assert.ok((await post(k)).czat)
 const {js,cdp,czekaj}=await czat.otworz()
 assert.equal(await js("document.querySelectorAll('[data-kto]').length"),0)
 assert.ok(await js("document.body.innerText.includes('Spokojny bieg 8 km')"))
 if(k==='nowa-rozmowa')break
 await czekaj(()=>js("!document.querySelector('[inert]')"))
 await wait(800)
 await js("document.querySelector('.cz-pisz textarea').focus()")
 await cdp('Input.insertText',{text:'Wiesiu,'})
 for(const type of ['keyDown','keyUp'])await cdp('Input.dispatchKeyEvent',{type,modifiers:8,key:'Enter',code:'Enter',text:type==='keyDown'?'\r':'',windowsVirtualKeyCode:13})
 await cdp('Input.insertText',{text:'co mam dziś w planie?'})
 console.log('pole',await js("[document.activeElement.tagName,document.querySelector('.cz-pisz textarea').value,document.querySelector('.cz-pisz button.glowny').innerText]"))
 assert.equal(await js("document.querySelector('.cz-pisz textarea').value.split('\\n').length"),2)
 await js("document.querySelector('.cz-pisz button.glowny').click()")
 await czekaj(()=>js("!!document.querySelector('[data-kto=czeslaw]')"))
 await js("document.querySelector('.wi-styl').click()")
 await wait(1200)
 console.log(await js("[...document.querySelectorAll('[data-preferencja]')].map(e=>[e.dataset.preferencja,e.querySelector('select')?.value])"))
 await js("document.querySelector('#ds-jasny')?.click()")
 await wait(700)
 writeFileSync(join(process.env.AUDIT,'W-styl.png'),Buffer.from((await cdp('Page.captureScreenshot')).data,'base64'))
}
assert.equal((await post('stop-rozmowa')).czat,false)
}finally{await czat.zatrzymaj();c.zamknij()}
