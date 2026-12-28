const e=x=>String(x??'—').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const date=d=>new Date(d).toLocaleString('pl-PL',{hour12:false,timeZone:'Europe/Warsaw'})
export function panel(r,prev){
 const p=r.product
 const table=rows=>'<table>'+rows.map(a=>'<tr>'+a.map(v=>'<td>'+e(v)+'</td>').join('')+'</tr>').join('')+'</table>'
 return `<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>One • Odbiór</title>
<style>body{margin:auto;padding:5vw;max-width:980px;background:#141719;color:#f5f5ee;font:17px/1.5 system-ui;overflow-wrap:anywhere}h1{font-size:clamp(2rem,6vw,4rem);line-height:1.04;margin:.4em 0}b,a,summary{color:#ff9856}table{width:100%;border-collapse:collapse;font-size:.92em}td{padding:10px 5px;border-bottom:1px solid #444}summary{cursor:pointer;padding:1em 0}code{color:#ccc}details{overflow:auto}</style>
<b>BiegaMy One / Release Doctor • ${e(r.mode)}</b><h1>${e(p.version)} · ${e(r.result)}</h1>
<code>${e(p.sha)}</code><p>${date(r.started)} · Warszawa · ${Math.round(r.elapsed/1000)} s</p>
<p>Rejestr Centrum <code>${e(r.registry)}</code>. Odczyt działającego Centrum i zgodność • ${e(r.checks.Centrum)}</p>
<p>Zakres lokalny • ${e(r.result)}. Pełna regresja wymaga tabeli GitHub. Próby laboratoryjne tylko na danych syntetycznych. Instalacja telefonów i rzeczywiste dane bez zgody.</p>
${table(Object.entries(r.checks))}
<h2>Próby</h2>${table(r.rows.map(x=>[x.name,x.status,Math.round(x.ms/1000)+' s',x.file]))}
${r.rows.filter(x=>/^group-\d+\.txt$/.test(x.file)).map(x=>'<a href="'+x.file+'">'+e(x.name)+'</a>').join(' · ')}
<details open><summary>Rejestr problemów i właściciele</summary>${table(r.issues)}</details>
<details><summary>Historia i porównanie</summary>${prev?e(prev.sha+' · '+prev.mode+' · '+date(prev.started)+' · '+prev.elapsed+' ms')+table(r.rows.map(x=>[x.name,prev.rows.find(y=>y.name===x.name)?.status||'NOT TESTED',x.status])):'Nie dostarczono wcześniejszego raportu'}</details>
<details><summary>Środowisko, wersje i dowody</summary><code>${e(JSON.stringify({...r,issues:undefined}))}</code></details></html>`
}
