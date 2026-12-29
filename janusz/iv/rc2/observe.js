(()=>{
let prev,root,ids=new WeakMap(),n=0,mut=0,removed=0;
function id(e){if(!e)return 0;if(!ids.has(e))ids.set(e,++n);return ids.get(e)}
function emit(type,data){window.sample({type,ms:Date.now(),...data}).catch(()=>{})}
new MutationObserver(rs=>{mut+=rs.length;for(const r of rs)for(const e of r.removedNodes)if(e.nodeType===1&&e.textContent.length>=90)removed++}).observe(document,{subtree:true,childList:true,attributes:true,characterData:true})
for(const event of ['focusin','focusout','input','visibilitychange','pageshow','pagehide']){
 addEventListener(event,e=>emit(event,{target:id(e.target),len:e.target.value?.length,hidden:document.hidden}),true)
}
setInterval(()=>{
 let main=document.querySelector('.pf-view')||document.querySelector('main')||document.body
 if(!main)return
 let a=document.activeElement,t=document.body.innerText,v=main.innerText||'',box=main.getBoundingClientRect()
 let value=a&&['INPUT','TEXTAREA'].includes(a.tagName)&&a.type!=='password'?a.value:null
 let hash=0;for(let c of value||'')hash=(hash*31+c.charCodeAt(0))|0
 let row={screen:document.querySelector('[data-ekran]')?.dataset.ekran||'',root:id(main),child:id(main.firstElementChild),length:v.trim().length,visible:main.checkVisibility({opacityProperty:true,visibilityProperty:true})&&box.height>0,focus:id(a),field:value!==null,len:value?.length,hash,y:scrollY,waiting:(t.match(/Czekam na odpowiedź|Ładowanie|Proszę czekać|Aktualizuję…/gi)||[]).length,mut,removed,hidden:document.hidden}
 emit('dom',row);mut=removed=0
},100)
})()
