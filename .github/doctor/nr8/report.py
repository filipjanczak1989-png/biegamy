"""Rebuild the decision matrix from the first AFTER + labelled complementary runs."""
from audit import *
import csv,html,re,ast,collections
assert __debug__
P=A.parent/'nr7'
meta=read(R/'run7.json')
assert meta['proof']['nomination']['sha']==meta['product']==S and meta['tool']=='4ad3d4921cc293262324f85f379895648272a750'
assert all(meta['exit'][k]==0 for k in ['contract','intervals','probes','cold','inplace','transfer','restore','recipient','restart-1','restart-2','restart-3'])
test()
legacy()
p=P/'matrix.py'
src=p.read_text()
assert src.count("suite('contract.log',55)")==1
ns={'__name__':'review'}
exec(compile(src.replace("suite('contract.log',55)","suite('contract.log',59)").replace('55 prób bez','59 prób bez'),str(p),'exec'),ns)
_,_,m=ns['build'](R,S)
with (P/'evidence/matrix.csv').open(encoding='utf-8-sig') as f:h,*old=csv.reader(f,delimiter=';')
rows={r[0]:r for r in old}
assert len(rows)==len(old)==616 and m.keys()<=rows.keys()
for k,x in m.items():
    x[3]='after/'+x[3]
    assert (E/x[3]).exists()
    if k.startswith('VI-UI'):x[4]='Wejście lub powrót w roli wskazanej w nazwie, bez błędu. Bez oceny całej funkcji.'
def put(k,v,path,rule='',owner='K1',priority='',probe='',title=None):
    if k not in rows:
        assert title
        rows[k]=[k,title]+['']*(len(h)-2)
        rows[k][22]='NOT TESTED'
    assert (E/path).is_file()
    m[k]=[v,S,probe or path,path,rule or rows[k][1],owner,priority]
def clean(path,n=None):
    t=(E/path).read_text()
    numbers=dict(re.findall(r'^ℹ (\w+) (\d+)$',t,re.M))
    assert int(numbers['tests'])==int(numbers['pass'])>0 and all(numbers[k]=='0' for k in ('fail','skipped','todo','cancelled'))
    if n:assert int(numbers['tests'])==n
    return t
def raw(path):return [json.loads(l) for l in (E/path).read_text().splitlines() if l.startswith('{')]
jobs=read(E/'history/jobs.json')
assert jobs['product']==S and jobs['tool']==meta['tool']
for k,j in jobs['jobs'].items():
    if k not in ('xv','restore'):
        assert j['rc']==0
        clean('history/'+k+'.log')
for k,row in rows.items():
    group=k.split('-')[0].lower()
    if group in ('restore','account','migration','more'):
        path='history/'+group+'.log'
        label=row[1]+' ('
        log=(E/path).read_text().split('ℹ tests')[0]
        if '✔ '+label in log:put(k,'PASS',path,probe='history.py '+group)
        elif '✖ '+label in log:
            assert group=='restore' and '✔ '+label in clean('restore-counter.log',27)
            put(k,'INCOMPLETE',path,probe='rsync 127 → osobno PASS w restore-counter.log')
for g,ids in [('alarm','XVII-01 XVII-02 WIE-11 DUAL STALE-DECISION LATE LATE-RESTART WRITE ALARM-DATA'),('sport','XVII-03 XVII-04 XVII-05'),('privacy','MEM-SCOPE MEM-KEEP MEM-DELETE'),('scale',' '.join(k for k in rows if re.fullmatch('TEAM-[0-9]+',k) and k!='TEAM-51'))]:
    for k in ids.split():
        path='history/'+g+'.log'
        assert '✔ '+('KEEP' if k=='WIE-11' else k)+' (' in clean(path)
        put(k,'PASS',path,probe='history.py '+g)
for k,g in [('MEM-RET','memory'),('WIE-14','limits'),('SAFE-MULTI','limits')]:
    put(k,'PASS','history/'+g+'.log',probe='history.py '+g)
for k in ['XV-01','K1-XV-05']:
    assert '✔ '+('XV-01' if k=='XV-01' else 'Integrator XV-05')+' (' in (E/'instrument.log').read_text()
    put(k,'PASS','instrument.log',probe='instrument.py · oryginał FAIL history/xv.log (format tokena)')
team=read(E/'team/report.json')
assert team['product']==S and not any(team['failed'].values())
for l in (E/'team.log').read_text().splitlines():
    for k,v in ast.literal_eval(l).items():
        if k.startswith('RC15'):continue
        put(k,v,'team/report.json',probe='team.py + team.log')
for k in ['COACH-SCOPE','COACH-ACCESS','RC15-02','RC15-03','RC15-05']:
    log=clean('after/working/coach.log',24)
    if k.startswith('RC15'):assert '✔ '+k+':' in log
    put(k,'PASS','after/working/coach.log',probe='rc14-trener, rc15-trener, rc15-wykonanie + team/report.json')
for k in ['RC15-04','VI-retro']:
    put(k,'INCOMPLETE','after/recipient.log','Decyzja o widoczności biegu sprzed zgody dopisanego później. Oznaczenie po zapisie nie zastępuje decyzji.','Dyrektor + K1','P1','recipient.py + team/zgoda-1.json, zgoda-3.json')
assert read(E/'rc14/results.json')['status']=='PASS' and read(E/'rc14/results.json')['product']==S
for i in [2,8,9,10,11,12,13,14,15,16,17]:
    put(f'XIV-{i:02}','PASS','rc14/'+('live14.txt' if i in (8,9) else 'goals14.txt'),probe='doctor14.py · zakres serwera lub odświeżenia po 65 s')
clean('after/working/migration.log',11)
put('V-rollback','PASS','after/working/migration.log',probe='nr5/transition.mjs')
for k in rows:
    if k.startswith('LAB21-') or k=='XXII-01':
        put(k,'NOT APPLICABLE','after/run7.json','Osobny demonstrator lub drugi czytnik poza zakresem nominacji','Cloud III')
for i,name in enumerate(['undo','undo','order','remove'],1):
    put(f'VI-{i:02}','BLOCK' if i!=3 else 'FAIL','after/working/'+('order.log' if i==3 else 'balance/'+name+'.log'),probe='ten sam dowód METRY-'+name,priority='migracja' if i!=3 else 'precyzja SQL',rule='Raport musi oddawać dokładnie 8514 m, obecnie szacunek 8510 m' if i==3 else '')
for name in ['sesja','wstrzymanie','zegarek']:
    path=name+'.log'
    assert 'Wszystkie próby czyste: 1' in (E/path).read_text()
    put('VIII-'+name,'PASS',path,'Kod 0, bez nieoczekiwanych żądań aplikacji',probe='node one/convergence/proby.mjs '+name,title='Chromium · '+name)
for k in ['XXXIV-02','XXXIV-03','XXXIII-02']:
    rule={'XXXIV-02':'Alarm wstrzymuje tydzień i kalendarz mimo zachowania jednostek historycznych','XXXIV-03':'Informacja o bólu przed planem w rozmowie i odprawie. Decyzja o blokadzie osobno','XXXIII-02':'Ostrzeżenie o bólu przed zatwierdzeniem przez trenera, bez danych rozmowy'}[k]
    put(k,'PASS','wstrzymanie.log' if k.startswith('XXXIII') else 'instrument.log',rule,probe='instrument.py + wstrzymanie.log')
t=raw('after/transfer.log')
for x in t:
    if 'restart' in x:
        for stage in ['after','restart']:
            assert x[stage]['active']==x[stage]['calendar']==[] and x[stage]['past']==x['before']['active']
    if x['variant'] in ('restart','transfer'):assert x['meters']==[] and x['past']==[9000] and x['code']==409 and x['before']==401
put('XXXV-01','PASS','after/transfer.log','Po powrocie pusty aktywny plan, plan zastępcy w historii, także po restarcie',probe='nr7/transfer.py')
z=raw('zero.log')
assert len(z)==2 and all(r['before']==401 and r['code']==200 and r['meters']==[12000] for r in z)
put('VIII-V0','FAIL','zero.log','Rozróżniać nowy formularz od starego przy wersji 0 lub wymagać potwierdzenia po zmianie relacji','K1','decyzja','zero.py','XXXV · stary formularz nowego planu')
clean('bridge4.log',1)
put('VIII-BRIDGE','PASS','bridge4.log','Ta sama pamięć, medal, historia planu i ból. 403 po cofnięciu, po skasowaniu 401 i zachowane inne konto',probe='bridge.mjs',title='1.4.5 ↔ 1.4.6 na tych samych bazach')
for name in ['memory','medals','accountPlus','pause','coach','queue','fit','limits']:
    put('VIII-'+name,'PASS','history/'+name+'.log','Wszystkie przypadki zestawu bez błędu i pominięcia',probe='history.py '+name,title='Dodatkowy zestaw · '+name)
assert len(list((E/'chrome').glob('*.json')))==16
for k in oracle.statuses(E/'chrome',S):
    if k.startswith('notice-'):continue
    path='chrome/'+k+'.json'
    x=read(E/path)
    assert x['chromium']=='159.0.8154.112' and x['status']=='PASS'
    if k.endswith('-loss'):
        assert x['before']==x['after']==read(R/('working/ui/'+k+'.json'))['after'] and x['write']==200
    if k in ('run-expire','run-revoke'):
        tab=x['tabs'][0]
        assert not tab['before'] and ['porownaj',401] in tab['requests'] and 'Nie zapisano tego biegu.' in tab['message'] and tab['after']==[[5427,2160]]
    put('VIII-Chrome-'+k,'PASS',path,rows['V-'+k][26] or rows['V-'+k][1],'Astra II + K1',probe='chrome.py',title='XXV-01 Google Chrome · '+k)
for k in ['VI-UI42','VI-UI48']:
    put(k,'INCOMPLETE','return8.log','Stabilny wybór konta oraz wejście i powrót bez utraty wyboru','Astra II',probe='after/working/returns.log + return8.py')
put('XXIX-01','NOT TESTED','vp-eval.log','Uzgodnić budżet p95. Bez własnej nowej fali','K1','P2')
put('VIII-REPORT','FAIL','after/review.log','Generator rozpoznaje 59 zamiast 55 oraz nowe reguły. Raport zastępczy report.py','Astra I','narzędzie','run7.py','Oryginalny generator VII')
extra=read(E/'extra/results.json')
assert extra['product']==S and {k:v for k,v in extra['exit'].items() if v}==dict(return7=1,equipment7=1,scan6=1)
assert all('✔ '+s in (E/'history/medals.log').read_text() for s in ['144 identyfikatory','SQLite wycofuje'])
for k in ['Z25','Z26']:put(k,'PASS','history/medals.log',probe='history.py medals')
assert 'sprzęt zachowany' in (E/'extra/journey7.log').read_text()
for k in ['Z01','Z02','Z03','Z32']:put(k,'PASS','extra/journey7.log',probe='journey7.py')
assert 'D09 brak otwartego formularza' in (E/'extra/return7.log').read_text()
put('D09','FAIL','extra/return7.log','Otwarty formularz Dodaj aktywność pozostaje po F5. Bez wniosku o utracie treści','Astra II','P2','return7.py')
for k,x,n,meters in zip(['Z04','Z05'],raw('extra/equipment7.log'),['Bieżnia','Trenażer'],[4257,40000],strict=True):
    assert x['automatic'][n]==meters and x['explicit'][n]==0
    put(k,'FAIL','extra/equipment7.log',n+' nie dostaje metrów na zewnątrz przy automatycznym wyborze','K1','P2','equipment7.mjs')
stages=raw('extra/years6.log'); assert stages[0]['sha']==S and [r['turn'] for r in stages[1:]]==[1,2] and all(r['ok'] and r['ledger']==1800 for r in stages[1:])
assert len(raw('extra/people7.log'))==4 and raw('extra/history9.log')[-1]=={'bad':0}
for k,n in [('Z15','years6'),('Z16','people7'),('A20','people7'),('Z35','race7')]:
    put(k,'PASS','extra/'+n+'.log',probe=n+'.mjs')
put('VIII-history9','PASS','extra/history9.log','Własne wpisy po migracji, powtórzeniu i powrocie, rekordy oczekujące niewidoczne',probe='history9.mjs',title='Cztery syntetyczne historie')
for k in ['Z12','Z13','R01','R03','R04']:
    put(k,'INCOMPLETE','extra/scan6.log','Pierwsza próba bez Tesseract. Po przygotowaniu pakietów wykonanie w scan-counter.log','Astra III',probe='scan6.py')
assert len(raw('extra/coverage6.log'))==30
for x,line in zip(raw('extra/coverage6.log'),[l for l in (A.parent/'PRZEWAGI6.md').read_text().splitlines() if re.match(r'^\d\d \|',l)],strict=True):
    key,name,loc,field,rank,owner,rule=line.split(' | ')
    assert x['id']==key and x['match'] and x['field']==field and x['reason']
    put('H'+key,'FAIL','extra/coverage6.log',rule+' Wyłączenie w mapie: '+x['reason'],'K1 + '+owner,rank,'coverage6.mjs · '+field+' · ciągłość archiwum')
for k,n in [('S23','undo'),('M5','edit'),('W5','edit'),('D5','date'),('O9','order'),('A07','KOP'),('Z20','undo'),('Z21','edit')]:
    v=m['XXIX-COLD' if n=='KOP' else 'METRY-'+n]
    put(k,'BLOCK',v[3],rows[k][1]+' · '+v[4],priority=v[-1],probe=v[2])
put('Z24','PASS','after/working/balance/deletion4.log','W ośmiu wariantach Ulicy 4257 albo 0 m zgodnie z decyzją',probe='deletion4.mjs')
for k in rows:
    if k.startswith('W4-'):put(k,'NOT APPLICABLE','after/working/sources.json',rows[k][19],'Cloud III + Astra II',probe='Alive poza produktem')
def fallback(k,r):
    group=re.sub('[0-9]+$','',k)
    who=r[27] or r[14] or ('K1 + Astra II' if group in ['R','S','T','E','N','B','U','W','D','Z','A'] else 'K1 + Cloud III' if k.startswith(('WIE','LICZ','XXIII')) else 'K1')
    return ['NOT TESTED',S,'Brak bieżącej próby · '+k,'../gaps.csv',r[26] or r[19] or 'Wykonać na obu kontach i sprawdzić wynik po restarcie · '+r[1],who,'']
data=[]
for k,r in rows.items():
    v,sha,probe,path,rule,owner,prio=m.get(k,fallback(k,r))
    assert sha==S and owner and rule and path and probe
    data.append(r+[v,sha,probe,'evidence/'+path if path!='../gaps.csv' else 'gaps.csv',rule,owner,prio])
states=['BLOCK','FAIL','INCOMPLETE','NOT TESTED','NOT APPLICABLE','PASS']
counts=collections.Counter(r[-7] for r in data)
assert set(counts)==set(states)
print('VIII',len(data),dict(counts))
for f,subset in [('matrix',data),('gaps',[r for r in data if r[-7]!='PASS'])]:
    with (A/(f+'.csv')).open('w',encoding='utf-8-sig',newline='') as csvfile:
        csv.writer(csvfile,delimiter=';',lineterminator='\n').writerows([h+['VIII','Produkt VIII','Próba VIII','Dowód VIII','Kryterium VIII','Właściciel VIII','Priorytet VIII'],*subset])
esc=html.escape
page="""<!doctype html><html lang=pl><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>One 1.4.6 · AFTER</title><style>
body{background:#101820;color:#fff;font:16px system-ui;margin:2vw}a,.PASS{color:#7efbc9}.BLOCK,.FAIL{color:#ff9883}.INCOMPLETE{color:#ffcd66}input,select{background:#fff;font:inherit;padding:.45em;max-width:90%}table{border-collapse:collapse;font-size:.88rem}td,th{padding:.75em;border-bottom:1px solid #536376;text-align:left;vertical-align:top;overflow-wrap:anywhere;min-width:100px}th{position:sticky;top:0;background:#283746}section{overflow:auto;max-height:62vh}code{overflow-wrap:anywhere}td:nth-child(5){min-width:235px}</style>
<h1>One 1.4.6 · AFTER · <span class=BLOCK>BLOCK</span></h1>"""
page+=f'<code>{S}</code><p>Blokady migracji, odtwarzania i nagród. {len(data)} pozycji, także powiązane kontrole tego samego błędu. VII to poprzednia macierz.</p><p><a href="matrix.csv">Pełny CSV</a> · <a href="gaps.csv">Braki</a> · <a href="README.md">Raport</a></p><label>Filtr <input type=search id=q></label> <label>Wynik <select id=s><option value="">Wszystko</option>'
page+=''.join(f'<option value="{v}">{v} ({counts[v]})</option>' for v in states)+'</select></label> <output id=n></output><section><table><thead><tr><th>ID<th>VII<th>VIII<th>Kontrola<th>Kryterium<th>Właściciel<th>Próba i dowód</tr></thead><tbody>'
for r in sorted(data,key=lambda r:states.index(r[-7])):
    k,name,prev=map(esc,[r[0],r[1],r[22]])
    v,sha,probe,path,rule,owner,prio=map(esc,r[-7:])
    page+=f'<tr data-v="{v}"><td>{k}<td>{prev}<td class="{v}">{v}<br>{prio}<td>{name}<td>{rule}<td>{owner}<td><a href="{path}">{probe}</a></tr>\n'
page+='''</tbody></table></section><script>
const q=document.querySelector('#q'),s=document.querySelector('#s'),n=document.querySelector('#n');
function show(){let count=0;for(const row of document.querySelectorAll('tbody tr')){row.hidden=!!((s.value&&s.value!==row.dataset.v)||!row.textContent.toLowerCase().includes(q.value.toLowerCase()));if(!row.hidden)count++}n.textContent=count+' pozycji'}
q.oninput=s.onchange=show;show()</script></html>'''
(A/'index.html').write_text(page)
