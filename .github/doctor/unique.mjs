export function executions(all){
 const unique=new Map()
 for(const j of [...all].sort((a,b)=>a.run_attempt-b.run_attempt)){
  const key=j.completed_at?[j.name,j.started_at,j.completed_at,j.conclusion].join('|'):j.id
  if(!unique.has(key))unique.set(key,j)
 }
 return [...unique.values()]
}
