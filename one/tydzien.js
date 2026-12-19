const _urlRole='athlete'
const _mozeNieZrobil=()=>false
const escapeHtml=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
let currentWeekStart
window._calMeals={}
window.addEventListener('message',e=>{
  if(e.source!==parent||e.origin!==location.origin||e.data?.typ!=='plan')return
  const {plan,tydzien,serie}=e.data
  currentWeekStart=tydzien
  for(const [i,type] of plan.entries()){
    trainings[addDays(tydzien,i)]=[{_id:i+1,type,status:type==='Mobilność'&&serie[i]===16?'done':'planned'}]
  }
  render()
  for(const el of document.querySelectorAll('button,.add-training-btn,.day-kcal-empty,.day-total,.card-main'))el.remove()
  for(const el of document.querySelectorAll('*')){
    for(const a of el.getAttributeNames())if(a.startsWith('on')||a==='draggable')el.removeAttribute(a)
  }
  parent.postMessage({typ:'tydzien',dni:document.querySelectorAll('.day-col').length},location.origin)
})
parent.postMessage({typ:'gotowy'},location.origin)
