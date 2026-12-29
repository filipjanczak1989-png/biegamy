() => {
 const q=s=>[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length&&e.checkVisibility({opacityProperty:true,visibilityProperty:true}))
 const label=e=>(e.getAttribute('aria-label')||e.innerText||e.title||e.placeholder||e.tagName).trim().slice(0,65)
 let h=visualViewport.height,w=visualViewport.width, problems=[],visible=[]
 for(let e of q('button,a,input,textarea,select,h1,h2,h3,header,article,[role=button],dialog')){
 let r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,l=label(e),top=document.elementFromPoint(x,y)
 let add=t=>problems.push([t,l,...[r.x,r.y,r.width,r.height].map(Math.round),top&&label(top)])
 let inView=x>=0&&x<w&&y>=0&&y<h,hit=inView&&e.contains(top)
 if(hit)visible.push(l)
 if(r.left< -2||r.right>w+2)add('poza X')
 if(e.matches('button,a,input,select,textarea,[role=button]')){
 if(Math.min(r.width,r.height)<24)add('cel <24')
 if(inView&&!hit&&(!document.querySelector('dialog[open]')||e.closest('dialog')))add('zasłonięty środek')
 if(/zamknij|^×$/i.test(l)&&!hit)add('zamknięcie poza widokiem')
 if(e.getAttribute('aria-label')&&e.innerText.trim()&&!l.toLowerCase().includes(e.innerText.trim().toLowerCase()))add('etykieta')
 }
 if(e.matches('header')&&r.height>h*.25)add('nagłówek >25%')
 if(e.matches('h1,h2,h3')&&(r.top<0||e.scrollWidth>e.clientWidth+2||e.closest('dialog')&&!hit))add('tytuł')
 if(e.matches('dialog')&&r.top<0)add('początek formularza')
 }
 let a=document.activeElement,t=document.body.innerText
 return {w,h,scroll:scrollY,overflow:document.documentElement.scrollWidth-innerWidth,visible,problems,focus:label(a),focusVisible:a===document.body?null:a.contains(document.elementFromPoint(a.getBoundingClientRect().x+5,a.getBoundingClientRect().y+5)),technical:t.match(/TypeError|undefined|NaN|\[object Object\]|localhost|stack trace/ig),AMPM:t.match(/\d+:\d+\s*[AP]M\b/ig),title:q('h1,h2').map(label),cls:window.jShift||0,text:t}
}
