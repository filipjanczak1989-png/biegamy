const _urlRole='athlete'
const _mozeNieZrobil=()=>false
const escapeHtml=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
let currentWeekStart
window._calMeals={}
window.addEventListener('message',e=>{
  if(e.source!==parent||e.origin!==location.origin)return
  if(typeof e.data?.jasny==='boolean')document.documentElement.dataset.motyw=e.data.jasny?'jasny':'ciemny'
  if(e.data?.typ!=='plan')return
  const {plan,tydzien,serie,biegi}=e.data
  if(!Array.isArray(plan)||plan.length!==7||!plan.every(t=>typeof t==='string'&&t.length<=100))return
  if(!Array.isArray(serie)||serie.length!==7||!serie.every(n=>Number.isInteger(n)&&n>=0&&n<=16))return
  if(typeof tydzien!=='string'||!/^20\d{2}-\d{2}-\d{2}$/.test(tydzien))return
  if(!Array.isArray(biegi)||biegi.length!==7||!biegi.every(d=>Array.isArray(d)&&
    d.every(w=>w&&typeof w.typ==='string'&&w.typ.length<=100&&
      (w.opis===undefined||typeof w.opis==='string'&&w.opis.length<=4096)&&(w.sekundy==null||Number.isSafeInteger(w.sekundy)&&w.sekundy>0&&w.sekundy<=172800)&&
      (w.metry===null&&(w.sekundy||w.typ==='Dzień wolny')||Number.isSafeInteger(w.metry)&&w.metry>0&&w.metry<=10000000))))return
  currentWeekStart=tydzien
  for(const [i,type] of plan.entries()){
    const dzien=biegi[i].map((w,j)=>({_id:'b'+i+'-'+j,desc:w.opis??'',type:w.typ+(!w.opis&&w.sekundy?' · '+w.sekundy+' s':''),...(w.metry!==null?{dist:w.metry/1000}:{}),status:w.typ==='Mobilność'&&serie[i]===16?'done':'planned'}))
    if(type&&!dzien.length||type==='Mobilność'&&!biegi[i].some(w=>['Dzień wolny',type].includes(w.typ))){
      dzien.unshift({_id:i+1,type,status:type==='Mobilność'&&serie[i]===16?'done':'planned'})
    }
    trainings[addDays(tydzien,i)]=dzien
  }
  render()
  for(const el of document.querySelectorAll('button,.add-training-btn,.day-kcal-empty,.day-total'))el.remove()
  for(const pole of document.querySelectorAll('.card-main')){
    const km=Number.parseFloat(pole.textContent)
    if(!Number.isFinite(km))pole.remove()
    else pole.textContent=km.toLocaleString('pl-PL')+'\u00a0km'
  }
  for(const el of document.querySelectorAll('*')){
    for(const a of el.getAttributeNames())if(a.startsWith('on')||a==='draggable')el.removeAttribute(a)
  }
  parent.postMessage({typ:'tydzien',dni:document.querySelectorAll('.day-col').length},location.origin)
})
parent.postMessage({typ:'gotowy'},location.origin)
