from assemble import *
items=obj('../matrix.json')
head=items[0][:17]+items[0][-17:]
rows2=[r[:17]+r[-17:] for r in items[1:]]
body="""<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>One 1.4.7 · Odbiór XII</title>
<style>body{margin:auto;max-width:1180px;padding:4vw;background:#101316;color:#e9eaed;font:16px/1.5 system-ui}a,small,b{color:#ffa056}label{display:inline-grid;margin:6px 6px 6px 0}input,select{background:#242933;color:white;font:inherit;max-width:75vw;padding:9px;border:1px solid #87909a}summary{cursor:pointer;display:grid;grid-template-columns:16% 18% 1fr;gap:8px;padding:12px 0}details{border-bottom:1px solid #525861;overflow-wrap:anywhere}dl{margin:0;padding:16px;background:#1b2129}dd{margin:0 0 10px}dt{font-weight:bold;color:#a6c2d7}output{display:block;margin:10px 0}strong[data-v=PASS]{color:#8ad9ba}strong{color:#ffb5a3}strong[data-v^=NOT]{color:#bbc6cd}@media(max-width:600px){summary{grid-template-columns:1fr 1fr}summary span{grid-column:span 2}}code{overflow-wrap:anywhere}</style>
<small>BIEGAMY ONE / 24 / NR XII</small><h1>Czy możemy przejść na One?</h1>
<p>Pełne zastąpienie starej aplikacji jest zablokowane. Otwórz pozycję, aby sprawdzić granice próby. PASS dotyczy wyłącznie opisanej asercji. Liczba wierszy nie oznacza liczby niezależnych testów.</p>
<code>SHAHERE</code><p><a href="README.md">Raport A</a> · <a href="matrix.csv">Pełna historia CSV</a> · <a href="metry.csv">Metry</a> · <a href="migration.csv">Wyłączenia</a> · <a href="chromium.csv">Chromium</a></p>
<label>Szukaj<input id="q" type="search" placeholder="ID, obszar lub właściciel"></label>
<label>Wynik<select id="status"></select></label><label>Wpływ<select id="impact"></select></label>
<output aria-live="polite"></output><main></main>
<script>const [labels,all]=DATAHERE
const $=q=>document.querySelector(q),add=(p,n,s)=>p.appendChild(Object.assign(document.createElement(n),{textContent:s}))
for(const [id,col] of [['#status',18],['#impact',29]]){
 $(id).add(new Option('Wszystkie',''))
 for(const val of [...new Set(all.map(r=>r[col]))].sort())$(id).add(new Option(val,val))
}
function show(){
 const q=$('#q').value.toLowerCase(),s=$('#status').value,i=$('#impact').value
 const list=all.filter(r=>(!s||r[18]===s)&&(!i||r[29]===i)&&r.join(' ').toLowerCase().includes(q))
 const counts={},main=$('main');main.replaceChildren()
 for(const r of list){
  counts[r[18]]=(counts[r[18]]||0)+1
  const d=add(main,'details',''),a=add(d,'summary','')
  add(a,'b',r[0]);add(a,'strong',r[18]).dataset.v=r[18];add(a,'span',r[1])
  d.ontoggle=()=>{
   if(!d.open||d.children.length>1)return
   const l=add(d,'dl','')
   for(const j of [18,19,20,32,21,22,23,24,25,26,27,28,29,30,31,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17]){
    if(!r[j])continue
    add(l,'dt',labels[j])
    const val=add(l,'dd',j===20?'':r[j])
    if(j===20)add(val,'a',r[j]).href='evidence/'+r[j]
   }
  }
 }
 $('output').textContent=list.length+' / '+all.length+' · '+Object.entries(counts).map(x=>x.join(' ')).join(' · ')
}
document.oninput=show;show()</script></html>"""
(A/'index.html').write_text(body.replace('SHAHERE',S).replace('DATAHERE',json.dumps([head,rows2],ensure_ascii=False).replace('<','\\u003c')))
