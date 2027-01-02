export function listaTygodnia(root,el,dni,treningi,indeks,serie){
  const plan=el(root,'ol','','dni-planu')
  for(const [i,t] of treningi.entries()){
    const w=el(plan,'li')
    if(i===indeks)w.setAttribute('aria-current','date')
    el(w,'b',dni[i])
    el(w,'span',t||'Bez planu')
    if(t==='Mobilność')el(w,'strong',serie[i]+'/16')
  }
}
