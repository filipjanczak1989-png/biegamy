"""Frozen V report only. Refuses evidence from other releases."""
import csv,json,collections,html,hashlib
from pathlib import Path
from after import notice
A=Path(__file__).resolve().parent
E=A/'evidence'
P='6a4315e289ae2a9e2dde44dfd549f31049bbfd1f'
T='d20eaaaafbe111ba5bf0d4f9d3aeb38c3f3e26ea'
def read(p):return (E/p).read_text()
def obj(p):return json.loads(read(p))
def finish(log,n):
    s=read(log)
    assert all(f'ℹ {k} {v}\n' in s for k,v in dict(tests=n,pass_=n,fail=0,skipped=0,cancelled=0,todo=0).items() for k in [k.rstrip('_')])
with (A.parent/'nr4/evidence/matrix.csv').open(encoding='utf-8-sig') as f:
    first,*old=csv.reader(f,delimiter=';')
rows={r[0]:r+['NOT TESTED','','',''] for r in old}
assert len(rows)==len(old)==453
def mark(i,label,state,path,tools=T):
    assert (E/path).is_file()
    row=rows.setdefault(i,[i,label]+['']*(len(first)-2)+['NOT TESTED','','',''])
    assert row[-4]=='NOT TESTED' and state in ['PASS','BLOCK','INCOMPLETE']
    row[-4:]=[state,path,P,tools]
for path in sorted((E/'releaseV').glob('*.json')):
    r=obj(path)
    assert r['sha']==P and r['overlay'] is False
    k,t=r['id'].split('-')
    label=dict(run='Bieg',pain='Ból',plan='Plan',message='Wiadomość')[k]+' · '+dict(switch='zmiana osoby',tabs='dwie karty',revoke='szkic po cofnięciu zgody',expire='szkic po wygaśnięciu',loss='utrata odpowiedzi i ponowienie')[t]
    mark('V-'+r['id'],label,r['status'],path.relative_to(E).as_posix())
    if k=='run' and t in ('revoke','expire'):mark('V-alert-'+t,'Jednoznaczna odmowa przed wysłaniem biegu',notice(r),'releaseV/'+path.name)
for line in read('typingV.log').splitlines():
    d=json.loads(line)
    assert d['sha']==P and not d.get('overlay')
    mark('V-focus-'+d['kind'],'Treść po cofnięciu podczas edycji · '+d['kind'],d['status'],'typingV.log')
for name,n,ids in [('lifev',3,'SHARED RECOVER LIFE'),('tabsV',1,'TABS'),('teamv',1,'TEAM-51'),('faultsv2',2,'FULL BUSY'),('filters',18,'V-coach'),('performed',6,'V-plan'),('integv',1,'V-cold')]:
    finish(name+'.log',n)
    for i in ids.split():mark(i,dict(teamv='Zespół 51 · ostatnie zgłoszenie bólu',filters='RC XIV i XV · 18 testów',performed='Wykonanie, dostęp i niedostępność · 6 testów',integv='Cofnięcie po restarcie i zgodność dziennika').get(name,name),'PASS',name+'.log')
finish('fulltrans.log',11)
for line in read('fulltrans.log').splitlines():
    if line.startswith('✔ UP-'):mark(line.split()[1],'Aktualizacja i powrót z kopii','PASS','fulltrans.log')
report=obj('rc19v/report.json')
assert report['product']==P
for i,state in report['checks'].items():mark(i,i,state,'rc19v/report.json')
for i,name in [('transfer','Oznaczenie biegu sprzed zgody'),('session','Ponowienie i odmowa po cofnięciu'),('clock','Granica sesji 1800 s'),('year','Rok, sezon i rekord życia przy zmianie roku')]:
    assert '148002, 148002, 148002' in read('smallv.log') and 'blocked: 403' in read('smallv.log') and '1800000 401' in read('smallv.log')
    mark('V-'+i,name,'PASS','smallv.log')
assert read('dayv.log').splitlines()==['before 31.12.2026','after 01.01.2027']
mark('V-refresh','Data formularza po odświeżeniu o północy','PASS','dayv.log')
assert P+' 1 Starsze wiadomości' in read('mail-6a4315e2.log') and 'after 0' in read('mail-6a4315e2.log')
mark('V-mail','Licznik i starsza wiadomość po 31 kolejnych','PASS','mail-6a4315e2.log')
r=obj('vtrust/summary.json')
assert r['sha']==P and not r['toolDirty']
for s in r['steps']:
    mark(('METRY-' if 'METRY-'+s['name'] in rows else 'V-')+s['name'],s['book']+' · '+s['name'],s['status'],'vtrust/'+s['name']+'.log',r['tool'])
U='12ca9ad66db5e85ea4999ac21a56303e44370a34'
finish('migrationFinal.log',11)
assert read('migrationFinal.log').count('previousSession 401')==44
assert read('migrationFinal.log').count('"NR5","Kolano","2026-12-23",false')==55
mark('V-rollback','11 kopii · prywatny ból, plan, wiadomość, bieg i stare sesje','PASS','migrationFinal.log',U)
orders=[json.loads(line) for line in read('orderv.log').splitlines() if line.startswith('{') and '"mode"' in line]
assert len(orders)==12 and sum(not row['sameSource'] for row in orders)==4 and all(row['delta']==4257 for row in orders)
mark('METRY-order','Kolejność źródeł','BLOCK','orderv.log')
counts=collections.Counter(r[-4] for r in rows.values())
print(counts,len(rows))
with (E/'matrix.csv').open('w',encoding='utf-8-sig') as f:
    w=csv.writer(f,delimiter=';',lineterminator='\n')
    w.writerow(first+['V robocze','Dowód V','Produkt V','Pakiet testów V'])
    w.writerows(rows.values())
def cell(x):return html.escape(x)
body=''
for r in rows.values():
    i,label,b=r[:3]
    s,path=r[-4:-2]
    link=f'<a href="{cell(path)}">dowód</a>' if path else '—'
    body+=f'<tr data-s="{s}"><td>{cell(i)}</td><td>{cell(label)}</td><td>{b or "—"}</td><td>{s}</td><td>{link}</td></tr>\n'
(E/'index.html').write_text("""<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Release Doctor V</title>
<style>body{font:16px/1.5 system-ui;background:#10171e;color:#eef6fa;margin:auto;max-width:1160px;padding:4vw}a,h1{color:#ffb36e}select,input{font:inherit;padding:.45em;max-width:95%}section{overflow:auto}td,th{padding:.6em;border-bottom:1px solid #485565;text-align:left}tr[data-s=BLOCK] td:nth-child(4){color:#ff968a}tr[data-s=PASS] td:nth-child(4){color:#79e0b0}code{overflow-wrap:anywhere}</style>
<h1>BLOCK · One 1.4.6 robocze</h1><code>"""+P+"""</code>
<p>Nie wyłączać poprzedniej wersji. Utrata tekstu po 401 i rozbieżności starej akcji. AFTER czeka na nominację. Wyniki IV dotyczą 1.4.5. Wiersze obejmują grupy i ich składowe.</p>
<p><a href="matrix.csv">Pełna macierz CSV</a> · <a href="versions.csv">12 wersji</a> · <a href="mutv.log">Samokontrola</a> · <a href="../README.md">Raport</a></p>
<label>Wynik V <select id="state"><option value="">Wszystkie</option>"""+''.join(f'<option value="{k}">{k} ({v})</option>' for k,v in counts.items())+"""</select></label>
<label>Szukaj <input id="q" type="search"></label> <output id="n"></output>
<section><table><thead><tr><th>ID</th><th>Kontrola</th><th>IV</th><th>V</th><th>Log</th></tr></thead><tbody>"""+body+"""</tbody></table></section>
<script>const s=document.querySelector('#state'),f=document.querySelector('#q');function filter(){let n=0;for(const r of document.querySelectorAll('tbody tr')){r.hidden=!!((s.value&&r.dataset.s!==s.value)||!r.textContent.toLowerCase().includes(f.value.toLowerCase()));if(!r.hidden)n++}document.querySelector('output').textContent=n+' pozycji'}s.onchange=f.oninput=filter;filter()</script></html>
""")
