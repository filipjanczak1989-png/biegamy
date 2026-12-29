const e=x=>String(x??'—').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const date=d=>new Date(d).toLocaleString('pl-PL',{hour12:false,timeZone:'Europe/Warsaw'})
export function panel(r,prev){
 const p=r.product
 const github=u=>/^https:\/\/github\.com\/filipjanczak1989-png\/biegamy\/actions\/runs\/\d+(?:\/job\/\d+)?$/.test(u)
 const groups=(r.groups||[]).map(row=>{
  const [,name,result,time,details,link]=row.split('|')
  const url=link?.match(/\((https:[^)]+)\)/)?.[1]
  return '<tr><td>'+e(name)+'</td><td>'+e(result)+'</td><td>'+e(time)+'</td><td>'+e(details)+'</td><td>'+(github(url)?'<a href="'+e(url)+'">Dowód</a>':'—')+'</td></tr>'
 })
 const table=rows=>'<table>'+rows.map(a=>'<tr>'+a.map(v=>'<td>'+e(v)+'</td>').join('')+'</tr>').join('')+'</table>'
 return `<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>One • Odbiór</title>
<style>body{margin:auto;padding:5vw;max-width:980px;background:#141719;color:#f5f5ee;font:17px/1.5 system-ui;overflow-wrap:anywhere}h1{font-size:clamp(2rem,6vw,4rem);line-height:1.04;margin:.4em 0}b,a,summary{color:#ff9856}table{width:100%;border-collapse:collapse;font-size:.92em}td{padding:10px 5px;border-bottom:1px solid #444}summary{cursor:pointer;padding:1em 0}code{color:#ccc}details{overflow:auto}</style>
<b>BiegaMy One / Release Doctor • ${e(r.mode)}</b><h1>${e(p.version)} · ${e(r.mode)} · ${e(r.result)}</h1>
<code>${e(p.sha)}</code><p>${date(r.started)} · Warszawa · ${Math.round(r.elapsed/1000)} s</p>
<p>${e(r.access?.powod)}</p><p>Chromium • ${e(r.coverage?.scheduled)} z ${e(r.coverage?.total)} w bramce integratora. Poza podziałem • ${e(r.coverage?.missing?.join(', ')||'brak')}</p>
<p>Rejestr Centrum <code>${e(r.registry)}</code>. Odczyt działającego Centrum i zgodność • ${e(r.checks.Centrum)}</p>
<p>${groups.length?'Wynik GitHub':'Zakres lokalny'} • ${e(r.result)}. ${groups.length&&['FULL','NIGHT','RELEASE'].includes(r.mode)?'Grupy i powtórki poniżej.':'Bez potwierdzenia pełnej regresji.'} Próby laboratoryjne tylko na danych syntetycznych. Instalacja telefonów i rzeczywiste dane bez zgody.</p>
${r.janusz?.url?'<p>Janusz III • '+(r.janusz.history?'historyczny':'zgodny numer')+' • '+e(r.janusz.product)+' • <a href="'+e(r.janusz.url)+'">'+e(r.janusz.verdict)+'</a></p>':'Brak decyzji PA3'}
${table(Object.entries(r.checks))}
${groups.length?'<h2>Odbiór GitHub</h2><table><tr><th>Obszar</th><th>Stan</th><th>Min</th><th>Problem</th><th>Log</th></tr>'+groups.join('')+'</table>':''}
<h2>Próby</h2>${table(r.rows.map(x=>[x.name,x.status,x.ms==null?'—':Math.round(x.ms/1000)+' s',x.failed?.join(', ')||x.file]))}
${groups.length?'':r.rows.filter(x=>/^group-\d+\.txt$/.test(x.file)).map(x=>'<a href="'+x.file+'">'+e(x.name)+'</a>').join(' · ')}
<details open><summary>Rejestr problemów i właściciele</summary>${table(r.issues)}</details>
<details><summary>Historia i porównanie</summary>${prev?e(prev.sha+' · '+prev.mode+' · '+date(prev.started)+' · '+prev.elapsed+' ms')+table(r.rows.map(x=>[x.name,prev.rows.find(y=>y.name===x.name)?.status||'NOT TESTED',x.status])):'Nie dostarczono wcześniejszego raportu'}</details>
<details><summary>Środowisko, wersje i dowody</summary><code>${e(JSON.stringify({...r,issues:undefined}))}</code></details></html>`
}
