const usd=x=>Number.isFinite(x)?x.toLocaleString('pl-PL',{minimumFractionDigits:2,maximumFractionDigits:9})+' USD':'Brak danych'
export function diagnostics(panel){
 const list=panel.querySelector('dl')
 const reset=()=>{panel.open=false;panel.hidden=true;list.replaceChildren()}
 function row(label,value){
  if(value==null||value==='')return
  const dt=document.createElement('dt'),dd=document.createElement('dd')
  dt.textContent=label;dd.textContent=value
  list.append(dt,dd)
 }
 return {reset,update({answer,state,elapsed}){
  reset()
  const d=answer?.diag
  if(!d||answer.stale||answer.held)return
  row('Źródło',d.zrodlo)
  row('Dlaczego',d.powod)
  row('Dane',answer.evidence?.source)
  row('Użyta pamięć',d.pamiec?.map(x=>x.rodzaj+' · '+x.skrot).join(' • ')||'Nie użyto')
  const k=d.kontekst
  if(k)row('Kontekst','Wymiany: '+k.wymian+' · wspomnienia: '+k.wspomnien+' · znaki: '+k.znakow+(k.daneOne?' · z One':' · bez One'))
  if(d.tokeny)row(d.tokeny.szacunek?'Tokeny (szacunek)':'Tokeny','Wejście: '+d.tokeny.wejscie+' · wyjście: '+d.tokeny.wyjscie)
  row('Koszt odpowiedzi',usd(d.kosztUSD))
  row('Koszt rozmowy',usd(state.spent))
  row('Konto z rezerwami',usd(state.reserved))
  if(Number.isFinite(d.czasMs))row('Praca silnika',d.czasMs+' ms')
  row('Do odebrania odpowiedzi',Math.round(elapsed)+' ms')
  row('Tryby',d.tryby?.join(', '))
  row('Korekta stylu',d.styl?.join(', '))
  row('Odrzucenie',d.odrzucenie)
  row('Zmiany pamięci',d.zmianyPamieci?.map(x=>x.co+' · '+x.rodzaj).join(', '))
  panel.hidden=false
 }}
}
