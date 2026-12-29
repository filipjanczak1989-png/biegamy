function week(day){
 const d=new Date(day+'T00:00:00Z')
 d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7)
 return d.toISOString().slice(0,10)
}
export function compare(before,after){
 const errors=[]
 const sum=(rows,key)=>Object.entries(rows.reduce((a,r)=>{
  const k=key(r)
  a[k]=(a[k]??0)+r[3]
  return a
 },{})).sort()
 for(const [name,key] of Object.entries({total:()=>'*',day:r=>r[1],week:r=>week(r[1]),month:r=>r[1].slice(0,7),source:r=>r[5]})){
  if(JSON.stringify(sum(before,key))!==JSON.stringify(sum(after,key)))errors.push(name)
 }
 const norm=a=>JSON.stringify(a.map(x=>JSON.stringify(x)).sort())
 if(norm(before)!==norm(after))errors.push('identity')
 if(new Set(after.map(r=>r[0])).size!==after.length)errors.push('duplicate')
 return errors
}
