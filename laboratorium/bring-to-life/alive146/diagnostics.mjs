// Jedynie dane ujawnione przez port rozmowy. Czasy od wysłania do odbioru tekstu.
const money=value=>Number.isFinite(value)&&value>=0?
 new Intl.NumberFormat('pl-PL',{maximumFractionDigits:9,minimumFractionDigits:2}).format(value)+' USD':'Brak danych'
const names={lokalna:'Lokalnie',symulacja:'Symulacja',awaria:'Odpowiedź awaryjna',Haiku:'Haiku'}
export function diagnostics(panel){
 const list=panel.querySelector('dl')
 function show(rows){
  list.replaceChildren()
  for(const [key,value] of rows){
   const dt=document.createElement('dt'),dd=document.createElement('dd')
   dt.textContent=key
   dd.textContent=value
   list.append(dt,dd)
  }
 }
 return {
  reset(){panel.open=false;panel.hidden=true;list.replaceChildren()},
  update({answer,state={},elapsed,replay}){
   if(!answer?.text||answer.held||answer.stale)return
   const rows=[['Źródło odpowiedzi',Object.hasOwn(names,answer.source)?names[answer.source]:answer.source||'Nie podano']]
   if(answer.evidence?.source)rows.push(['Dane',answer.evidence.source])
   rows.push([replay?'Czas odtworzenia':'Do otrzymania tekstu',Math.round(elapsed)+' ms'])
   if(!replay)rows.push(['Koszt odpowiedzi',money(answer.cost)])
   rows.push([replay?'Koszt odtworzenia':'Koszt rozmowy',money(replay?0:state.spent)])
   if(!replay&&Number.isFinite(state.reserved))rows.push(['Konto z rezerwami',money(state.reserved)])
   show(rows)
   panel.hidden=false
  }
 }
}
