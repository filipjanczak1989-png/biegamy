// Pytanie „tak czy nie” w oknie One. confirm() przeglądarki ma przyciski w jej języku i nie da się ich zmienić.
// Zwraca obietnicę: true tylko po dotknięciu przycisku zgody. Escape, „Anuluj” i zamknięcie strony znaczą „nie”.
let nr=0
export function zapytaj(tekst,{tak='Tak',nie='Anuluj'}={}){
  const d=document.createElement('dialog'),f=document.createElement('form'),p=document.createElement('p'),rzad=document.createElement('div')
  d.className='one-pytanie'
  p.id='one-pytanie-'+(++nr)
  p.textContent=tekst
  p.style.whiteSpace='pre-line'
  d.setAttribute('aria-labelledby',p.id)
  f.method='dialog'
  const guzik=(t,v)=>Object.assign(rzad.appendChild(document.createElement('button')),{textContent:t,value:v})
  const zgoda=guzik(tak,'tak'),anuluj=guzik(nie,'nie')
  zgoda.className='glowny'
  anuluj.autofocus=true
  f.append(p,rzad);d.append(f)
  const wroc=document.activeElement
  document.body.append(d)
  d.showModal()
  return new Promise(ok=>d.addEventListener('close',()=>{
    const r=d.returnValue==='tak'
    d.remove()
    if(wroc?.isConnected)wroc.focus({preventScroll:true})
    ok(r)
  },{once:true}))
}
if(globalThis.document&&!globalThis.__onePytanie){
  globalThis.__onePytanie=true
  const s=new CSSStyleSheet()
  s.replaceSync('.one-pytanie{box-sizing:border-box;width:min(480px,92vw);max-height:86vh;overflow:auto;padding:22px;border-radius:18px;border:1px solid #6a625b;background:#15141a;color:#f6f4f1;font:16px/1.45 system-ui,sans-serif}.one-pytanie::backdrop{background:#000b}.one-pytanie p{margin:0 0 18px;overflow-wrap:anywhere;color:inherit}.one-pytanie form>div{display:flex;flex-wrap:wrap;gap:10px}.one-pytanie button{min-height:46px;padding:10px 22px}@media(prefers-color-scheme:light){html[data-jasny] .one-pytanie{background:#fff;color:#1b1712}}')
  document.adoptedStyleSheets=[...document.adoptedStyleSheets,s]
}
