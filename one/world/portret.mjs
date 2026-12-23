// Oryginalny rysunek Next. Oświetlenie i detale pozostają w tej samej hierarchii kości SVG.
export function portret(scena,recepcja=false){
  const svg=scena.querySelector('.cz-postac')
  if(!svg||svg.dataset.wariant)return
  svg.dataset.wariant=recepcja?'recepcja':'trasa'
  const el=(parent,name,attrs,before=null)=>{
    const e=document.createElementNS(svg.namespaceURI,name)
    for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v)
    parent.insertBefore(e,before)
    return e
  }
  const defs=el(svg,'defs',{},svg.firstChild)
  function farba(id,kolory,radial=false){
    const g=el(defs,radial?'radialGradient':'linearGradient',{id,...(radial?{cx:'.36',cy:'.32',r:'.69'}:{x2:'.95',y2:'.34'})})
    kolory.forEach((c,i)=>el(g,'stop',{offset:i/(kolory.length-1),'stop-color':c}))
  }
  farba('twarz',['#ffe1bb','#f5bf95','#d98a65','#ad614d'],true)
  farba('czapka',['#9f261c','#ff6945','#de3b28','#781b26'])
  farba('metal',['#9e5319','#ffd576','#fff2c7','#db8429'])
  farba('kurtka',recepcja?['#243452','#405c7e','#13263e']:['#133574','#3588ec','#142e65'])
  farba('srebro',['#f6eee4','#a3acbb','#687384'])
  const glowa=svg.querySelector('.cz-glowa')
  const kreska=(d,stroke,width=4,parent=glowa)=>el(parent,'path',{d,fill:'none',stroke,'stroke-width':width,'stroke-linecap':'round'})
  const path=(d,fill)=>el(glowa,'path',{d,fill})
  kreska('M287 300Q290 208 367 175M475 300Q468 205 391 175','#ff9477',3)
  kreska('M213 357Q375 321 547 357','#ff7951',5)
  path('M347 263l21-37h9l-21 37zm17 0 21-37h12l-21 37zm20 0 21-37h9l-21 37z','#fff5dc')
  for(const x of [316,444]){
    const oko=glowa.querySelector('ellipse.cz-oko[cx="'+x+'"]')
    if(!oko)continue
    el(glowa,'ellipse',{cx:x,cy:419,rx:23,ry:19,fill:'#fff2dd'},oko)
    el(glowa,'circle',{cx:x-4,cy:413,r:5,fill:'white'},oko.nextSibling)
    kreska('M'+(x-18)+' 446q18 9 35 -1','#bc7357',2.5)
    kreska('M'+(x-27)+' 385q21 -17 51 -3','#ede6d9',5)
  }
  for(const side of [-1,1]){
    const g=el(glowa,'g',{transform:'translate(380 0) scale('+side+' 1)'})
    el(g,'path',{d:'M131 356q26 0 26 19l-7 54-5-13-8 26-7-28z',fill:'url(#srebro)'})
    kreska('M143 368q1 23-5 41M150 365l-4 23','#e9e9eb',3,g)
    kreska('M92 416l12 -5m-13 13 13 2M42 485q19 6 22 32','#b16d56',3,g)
    el(g,'ellipse',{cx:91,cy:466,rx:22,ry:13,fill:'#dc704a',opacity:'.35'})
  }
  kreska('M353 544q27 10 54 0','#bd725a',3)
  const tulow=svg.querySelector('.cz-tulow')
  kreska('M248 697l14 230M507 697l-14 230',recepcja?'#b4d2ec':'#ff7939',6,tulow)
  kreska('M448 737l12-18m0 18 12-18m0 18 12-18','#fff',6,tulow)
}
