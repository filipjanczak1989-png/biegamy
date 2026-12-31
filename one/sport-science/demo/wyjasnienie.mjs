// Propozycja ekranu. Czyta gotowy opis (wyjasnienie-zmiany.mjs) i tylko go rysuje. Tekst wchodzi wyłącznie przez textContent.
const el=(o,n,t,k)=>{const e=document.createElement(n);if(t!=null)e.textContent=t;if(k)e.className=k;o.append(e);return e}
export function rysuj(root,w){
  root.replaceChildren();el(root,'h1',w.naglowek);el(root,'p',w.powod)
  if(w.trening){const p=el(root,'p',null,'wz-trening');el(p,'s',w.trening.bylo).setAttribute('aria-label','było '+w.trening.bylo);el(p,'strong',w.trening.jest).setAttribute('aria-label','jest '+w.trening.jest)}
  const lista=(o,l)=>{const d=el(o,'dl');for(const x of l){const r=el(d,'div');el(r,'dt',x.co);el(r,'dd','było '+x.bylo);el(r,'dd','jest '+x.jest,'jest');if(x.uwaga)el(r,'small',x.uwaga)}}
  if(w.zmienilo.length){const s=el(root,'section');el(s,'h2','Co się przez to zmieniło');lista(s,w.zmienilo.slice(0,5));if(w.zmienilo.length>5){const d=el(s,'details');el(d,'summary','Pokaż pozostałe: '+(w.zmienilo.length-5));lista(d,w.zmienilo.slice(5))}
    if(w.takze.length)el(s,'p','Przeliczyły się też: '+w.takze.join(', ')+'.')}
  else el(root,'p',w.takze.length?'Przeliczyły się: '+w.takze.join(', ')+'.':'Kilometry, rekordy i odznaki są takie same jak przedtem.')
  const z=el(root,'section');el(z,'h2','Co zostaje');const u=el(z,'ul');for(const t of [...w.zostaje,...w.stale])el(u,'li',t)
}
if(document.getElementById('wz')){
  const m=document.getElementById('wz'),l=await(await fetch('/sport-science/api/wyjasnienia')).json(),o=el(m,'label','Przykład','wz-wybor'),s=el(o,'select'),e=el(m,'article');for(const x of l)el(s,'option',x.tytul)
  const pokaz=()=>rysuj(e,l[s.selectedIndex]);s.onchange=pokaz;pokaz();e.setAttribute('aria-live','polite')
}
