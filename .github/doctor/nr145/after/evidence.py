"""Publish a view of one frozen run, without modifying its files."""
import csv,json,html,collections
from pathlib import Path
p=Path(__file__).resolve().parent
f=p/'first'
old=p.parent/'before'
def load(file):
    return json.loads(file.read_text())
def rows(file):
    return list(csv.reader(file.open(encoding='utf-8-sig'),delimiter=';'))
b=load(old/'results.json')
a=load(f/'results.json')
s='9ed3b0cbcf952614b4c6026b0c611b89d56666ab'
assert a['product']==a['nomination']['sha']==s and a['nomination']['wersja']=='1.4.5'
assert a['mode']=='after' and a['status']=='BLOCK'
assert a['checks'].keys()==b['checks'].keys()
assert collections.Counter(a['checks'].values())=={'PASS':18,'BLOCK':6}
h,*data=rows(f/'macierz.csv')
prior=rows(old/'macierz.csv')[1:]
assert len(data)==len(set(r[0] for r in data))==290
assert [r[:12] for r in data]==[r[:12] for r in prior]
assert all(r[12]==s and r[13]==a['checks'].get(r[10],'NOT TESTED') for r in data)
assert sum(bool(r[10]) for r in data)==28
assert all((f/r[14]).is_file() for r in data if r[10])
assert 'ℹ pass 2' in (p/'xv01.txt').read_text()
o=[json.loads(line) for line in (f/'order.txt').read_text().splitlines() if line.startswith('{')]
o=[r for r in o if 'mode'in r]
assert len(o)==12 and all(r['ok'] and r['delta']==4257 and r['stable'] for r in o)
assert sum(not r['sameSource'] for r in o)==4
trust=load(f/'trust/summary.json')
assert trust['sha']==s and not trust['toolDirty']
assert sum(r['blocked'] for g in trust['steps'] if g['name']=='date' for r in g['rows'])==8
def save(name,header,body):
    with (p/name).open('w',encoding='utf-8-sig',newline='') as stream:
        w=csv.writer(stream,delimiter=';',lineterminator='\n')
        w.writerow(header)
        w.writerows(body)
def evidence(k):
    if k in ['XV-01','XVII-03','XVII-04','XVII-05']:return 'sport.txt'
    if k in ('goals14','live14'):return 'rc14/'+k+'.txt'
    if k in {v['name'] for v in trust['steps']}:return 'trust/'+k+'.log'
    return 'order.txt' if k=='order' else 'alarm.txt'
checks=[]
for k,v in a['checks'].items():
    ref='first/'+evidence(k)
    assert (p/ref).is_file()
    checks.append([k,b['checks'][k],v,ref,'Stary kontrakt testu. Osobna próba HTTP w xv01.txt PASS' if k=='XV-01' else ''])
save('bramki.csv',['Bramka','BEFORE','AFTER pierwszy','Log','Interpretacja'],checks)
for r in data:
    r[4]=' '.join('../../xvii/'+x for x in r[4].split())
    if r[14]:r[14]='first/'+r[14]
    r.append('Tylko historia' if not r[10] else 'Powtórzona grupa')
    r.append('RC14-B / XV-02 integratora, nie RC15-02' if r[10]=='live14' else '')
h[2]='1.4.4 historycznie'
h[3]='Dowód wyłącznie BEFORE'
save('macierz.csv',h+['Pokrycie 1.4.5','Numeracja'],data)
print('Pokrycie',collections.Counter(r[15] for r in data),'Grupy przy pozycjach',collections.Counter(r[13] for r in data))
e=html.escape
page="""<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Release Doctor · 1.4.5</title>
<style>body{background:#12171c;color:#eee;font:16px/1.5 system-ui;margin:4vw}a,h1{color:#ffa455}input,select{font:inherit;padding:.5rem}section{overflow:auto}table{border-collapse:collapse;width:100%}td,th{text-align:left;padding:.6rem;border-bottom:1px solid #49535c}code{overflow-wrap:anywhere}tr[data-s=BLOCK]{background:#491d15}tr[data-s=PASS] td:nth-child(4){color:#81db9a}</style>
<h1>1.4.5 · Release Doctor · BLOCK</h1><code>"""+s+"""</code><p>24 bramki · 18 PASS · 6 BLOCK w pierwszym przebiegu, w tym błąd testu XV-01. <a href="xv01.txt">Osobna próba XV-01</a> · <a href="bramki.csv">24 bramki</a> · <a href="macierz.csv">CSV</a> · <a href="README.md">Raport</a></p>
<p>28 pozycji powiązanych z powtórzonymi grupami. Wynik grupy nie oznacza osobnego testu każdej funkcji. 262 pozycje tylko historyczne. RC15-02–05 pozostają otwarte w rejestrze.</p>
<label>Szukaj <input type="search" id="q"></label> <select aria-label="Zakres" id="s"><option value="">Wszystkie</option><option value="run">Powtórzone grupy</option><option>PASS</option><option>BLOCK</option><option>NOT TESTED</option></select> <output>290</output><section><table><thead><tr><th>ID</th><th>Czynność</th><th>1.4.4 historycznie</th><th>Grupa 1.4.5</th><th>Dowód AFTER</th><th>Uwagi</th></tr></thead><tbody>"""
for r in sorted(data,key=lambda x:not bool(x[10])):
    link=f'<a href="{e(r[14])}">{e(r[10])}</a>' if r[10] else '—'
    page+=f'<tr data-s="{e(r[13])}"><td>{e(r[0])}</td><td>{e(r[1])}</td><td>{e(r[2])}</td><td>{e(r[13])}</td><td>{link}</td><td>{e(r[16] or r[15])}</td></tr>'
page+='''</tbody></table></section><script>const rows=[...document.querySelectorAll('tbody tr')],q=document.querySelector('#q'),s=document.querySelector('#s');document.oninput=()=>{let n=0;for(let r of rows){r.hidden=!!((s.value==='run'?r.dataset.s==='NOT TESTED':s.value&&r.dataset.s!==s.value)||!r.textContent.toLowerCase().includes(q.value.toLowerCase()));if(!r.hidden)n++}document.querySelector('output').value=n}</script></html>'''
(p/'index.html').write_text(page)
