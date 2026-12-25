// Tablica areny. Ten sam rysunek ma panel prowadzącego, telefon klienta i ekran na ścianie. Kolejność torów się nie zmienia,
// a liczy się procent własnego celu, więc nikt nie jest „ostatni”. Wynik z symulatora ma to napisane.
const zegar=s=>Math.floor(Math.max(0,s)/60)+':'+String(Math.max(0,Math.floor(s))%60).padStart(2,'0')
export const metry=m=>m>=10000?(m/1000).toLocaleString('pl-PL',{maximumFractionDigits:1})+' km':m.toLocaleString('pl-PL')+' m'
const STREFY={spokojnie:'spokojnie','w planie':'w planie',mocno:'mocno'}
export function rysujArene(p,a,{przyTorze}={}){
  const el=(r,t,v='',c='')=>{const n=document.createElement(t);if(v!=='')n.textContent=v;if(c)n.className=c;r.append(n);return n}
  const g=el(p,'section','','studio-arena'),h=el(g,'header'),t=el(h,'div')
  g.dataset.stan=a.stan
  el(t,'strong',a.nazwa);el(t,'span',a.opis+' · '+({otwarta:'zajmijcie tory',trwa:'trwa',pauza:'przerwa',koniec:'koniec'})[a.stan])
  const c=el(h,'div','','studio-arena-czas')
  if(a.etap){el(c,'strong',zegar(a.etap.zostalo));el(c,'span',(a.etap.co==='praca'?'Praca ':'Odpoczynek ')+a.etap.nr+' z '+a.etap.z)}
  else{el(c,'strong',zegar(a.razem-a.minelo));el(c,'span','do końca')}
  const w=el(h,'div','','studio-arena-czas');el(w,'strong',a.wspolnie+'%');el(w,'span','wspólnie')
  if(a.druzyny.length){const d=el(g,'div','','studio-arena-druzyny');for(const x of a.druzyny){const k=el(d,'div');k.dataset.druzyna=x.nr;el(k,'b','Drużyna '+x.nr);el(k,'strong',x.procent+'%');el(k,'span',metry(x.metry))}}
  const l=el(g,'ol','','studio-tory')
  for(const u of a.tory){
    const x=el(l,'li','',u.zmiana?'':'czeka'),n=el(x,'div','','kto'),tor=el(x,'div','','tor')
    if(u.druzyna)x.dataset.druzyna=u.druzyna
    el(n,'b',u.kto);el(n,'span',u.stanowisko+(a.rodzaj==='sztafeta'?u.zmiana&&u.procent<100?' · na zmianie':u.procent>=100?' · odcinek gotowy':' · czeka na zmianę':u.strefa?' · '+STREFY[u.strefa]:''))
    const b=el(tor,'i');b.style.width=u.procent+'%'
    el(x,'strong',u.procent+'%')
    el(x,'span',metry(u.metry)+' z '+metry(u.cel),'ile')
    el(x,'span',u.zrodlo==='pomiar'?'pomiar maszyny':u.zrodlo==='symulacja'?'symulacja':'czeka na wynik','zrodlo '+(u.zrodlo??'brak'))
    przyTorze?.(x,u)
  }
  if(!a.tory.length)el(g,'p','Tory są wolne. Zajmij stanowisko i dołącz w aplikacji.')
  return g
}
